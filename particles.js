// ── EMOJI PARTICLE SYSTEM ────────────────────────────────────

const particlesGrp = document.getElementById('particles-group');

const RISE_PX   = 38;
const LIFE_S    = 2.2;
const SINE_AMP  = 5;
const FONT_SIZE = 13;

// ── SMOKE PHYSICS ─────────────────────────────────────────────
const SMOKE_LIFE_S   = 22;   // very long — clouds linger and slowly fade
const SMOKE_INIT_SPD = 18;   // initial spread speed (SVG units/sec)
const SMOKE_DAMP     = 0.55; // velocity halving rate per second (exponential)
const SMOKE_SIZE     = 22;   // emoji size in SVG units
const SMOKE_REPEL_R  = 28;   // repulsion radius between clouds (SVG units)
const SMOKE_REPEL_F  = 22;   // repulsion force magnitude
const DOOR_PASS_R    = 18;   // distance to open door gap that allows passthrough

const _particles     = [];   // normal emoji particles
const _smoke         = [];   // smoke cloud particles (separate for O(n²) repulsion)
let   _ptLastTime    = null;

// ── CACHED DOOR GEOMETRY ──────────────────────────────────────
// Computed once on first smoke spawn, since doors don't move.
let _doorGeoCache = null;

function _buildDoorGeo() {
  _doorGeoCache = DOORS.map((door, i) => {
    const { hinge: H, swing: S } = door;
    const openAng   = Math.atan2(S.y - H.y, S.x - H.x);
    const closedAng = door.flip ? openAng + Math.PI / 2 : openAng - Math.PI / 2;
    const r         = Math.sqrt((S.x - H.x) ** 2 + (S.y - H.y) ** 2);
    const mid       = { x: H.x + r / 2 * Math.cos(closedAng), y: H.y + r / 2 * Math.sin(closedAng) };

    // find the two rooms on either side via ray-sampling
    const found = [];
    for (const [dx, dy] of [[0,-1],[0,1],[-1,0],[1,0],[-1,-1],[1,-1],[-1,1],[1,1]]) {
      for (const d of [6, 10, 15, 20, 28]) {
        const pt = { x: H.x + dx * d, y: H.y + dy * d };
        const room = ROOMS.find(r => r.points.length >= 3 && _ptInPoly(pt, r.points));
        if (room && !found.includes(room.id)) { found.push(room.id); break; }
      }
      if (found.length === 2) break;
    }
    return { mid, rooms: found };
  });
}

function _ptInPoly(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
    if ((yi > pt.y) !== (yj > pt.y) && pt.x < (xj - xi) * (pt.y - yi) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

// ── NORMAL PARTICLE ───────────────────────────────────────────
function spawnParticle(x, y, emoji) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  el.setAttribute('text-anchor', 'middle');
  el.setAttribute('font-size', FONT_SIZE);
  el.setAttribute('pointer-events', 'none');
  el.setAttribute('user-select', 'none');
  el.textContent = emoji;
  particlesGrp.appendChild(el);
  _particles.push({ el, originX: x, originY: y, phase: Math.random() * Math.PI * 2, age: 0 });
}

// ── SMOKE CLOUD ───────────────────────────────────────────────
function _spawnSmokeCloud(ox, oy, roomId) {
  if (!_doorGeoCache) _buildDoorGeo();
  const angle = Math.random() * Math.PI * 2;
  const speed = SMOKE_INIT_SPD * (0.5 + Math.random() * 1.0);
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  el.setAttribute('text-anchor', 'middle');
  el.setAttribute('font-size', SMOKE_SIZE);
  el.setAttribute('pointer-events', 'none');
  el.setAttribute('user-select', 'none');
  el.textContent = '☁️';
  particlesGrp.appendChild(el);
  _smoke.push({ el, x: ox, y: oy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, roomId });
}

// Trigger a room-filling smoke burst; spawns waves for durationMs
function spawnSmokeActivity(ox, oy, roomId, durationMs) {
  const PER_WAVE = 5;
  const INTERVAL = 1100;

  function wave() {
    for (let i = 0; i < PER_WAVE; i++) setTimeout(() => _spawnSmokeCloud(ox, oy, roomId), i * 90);
  }

  wave();
  let t = INTERVAL;
  while (t < durationMs - 1500) {
    const tt = t;
    setTimeout(wave, tt);
    t += INTERVAL;
  }
}

// ── SMOKE TICK ────────────────────────────────────────────────
function _tickSmoke(dt) {
  const n = _smoke.length;

  // soft repulsion between clouds so they spread and fill the room
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = _smoke[i], b = _smoke[j];
      const dx = a.x - b.x, dy = a.y - b.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < SMOKE_REPEL_R * SMOKE_REPEL_R && d2 > 0.01) {
        const d  = Math.sqrt(d2);
        const f  = SMOKE_REPEL_F * (1 - d / SMOKE_REPEL_R) * dt / d;
        a.vx += dx * f;  a.vy += dy * f;
        b.vx -= dx * f;  b.vy -= dy * f;
      }
    }
  }

  for (let i = _smoke.length - 1; i >= 0; i--) {
    const p = _smoke[i];
    p.age += dt;

    if (p.age >= SMOKE_LIFE_S || !p.el.isConnected) {
      if (p.el.isConnected) p.el.remove();
      _smoke.splice(i, 1);
      continue;
    }

    // exponential velocity damping — clouds slow down naturally
    const dampFactor = Math.pow(1 - SMOKE_DAMP, dt);
    p.vx *= dampFactor;
    p.vy *= dampFactor;

    const nx = p.x + p.vx * dt;
    const ny = p.y + p.vy * dt;

    // ── room containment with door passthrough ─────────────────
    const room = ROOMS.find(r => r.id === p.roomId);
    let newX = p.x, newY = p.y, newRoomId = p.roomId;

    if (room) {
      let passedDoor = false;

      // check if near an open door gap → allow crossing
      for (let di = 0; di < DOORS.length; di++) {
        if (!DOORS[di].open) continue;
        const geo = _doorGeoCache[di];
        if (!geo.rooms.includes(p.roomId)) continue;
        const ddx = p.x - geo.mid.x, ddy = p.y - geo.mid.y;
        if (ddx * ddx + ddy * ddy < DOOR_PASS_R * DOOR_PASS_R) {
          // near an open door — allow free movement, switch room if needed
          const otherId = geo.rooms.find(r => r !== p.roomId);
          const other   = otherId && ROOMS.find(r => r.id === otherId);
          if (other && _ptInPoly({ x: nx, y: ny }, other.points)) {
            newX = nx; newY = ny; newRoomId = otherId;
          } else {
            newX = nx; newY = ny; // still in door zone, accept freely
          }
          passedDoor = true;
          break;
        }
      }

      if (!passedDoor) {
        // standard containment: try full move, then axis-separated bounces
        if (_ptInPoly({ x: nx, y: ny }, room.points)) {
          newX = nx; newY = ny;
        } else if (_ptInPoly({ x: nx, y: p.y }, room.points)) {
          newX = nx; newY = p.y;
          p.vy *= -0.4;
        } else if (_ptInPoly({ x: p.x, y: ny }, room.points)) {
          newX = p.x; newY = ny;
          p.vx *= -0.4;
        } else {
          // fully blocked — bounce back softly
          p.vx *= -0.4;
          p.vy *= -0.4;
        }
      }
    } else {
      newX = nx; newY = ny;
    }

    p.x = newX; p.y = newY; p.roomId = newRoomId;

    // slow linear fade over full lifetime
    const op = Math.max(0, 1 - p.age / SMOKE_LIFE_S);

    p.el.setAttribute('x', p.x.toFixed(2));
    p.el.setAttribute('y', p.y.toFixed(2));
    p.el.setAttribute('opacity', (op * 0.72).toFixed(3));
  }
}

// ── MAIN TICK ─────────────────────────────────────────────────
function _tickParticles(now) {
  if (_ptLastTime === null) _ptLastTime = now;
  const dt = Math.min((now - _ptLastTime) / 1000, 0.1);
  _ptLastTime = now;

  _tickSmoke(dt);

  for (let i = _particles.length - 1; i >= 0; i--) {
    const p = _particles[i];
    p.age += dt;
    if (p.age >= LIFE_S || !p.el.isConnected) {
      if (p.el.isConnected) p.el.remove();
      _particles.splice(i, 1);
      continue;
    }
    const t  = p.age / LIFE_S;
    const y  = p.originY - t * RISE_PX;
    const x  = p.originX + SINE_AMP * Math.sin(p.phase + t * Math.PI * 3);
    const op = t < 0.12 ? t / 0.12 : t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;
    p.el.setAttribute('x', x.toFixed(2));
    p.el.setAttribute('y', y.toFixed(2));
    p.el.setAttribute('opacity', Math.max(0, op).toFixed(3));
  }

  requestAnimationFrame(_tickParticles);
}

requestAnimationFrame(_tickParticles);

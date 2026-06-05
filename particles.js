// ── EMOJI PARTICLE SYSTEM ────────────────────────────────────

const particlesGrp = document.getElementById('particles-group');

const RISE_PX   = 38;
const LIFE_S    = 2.2;
const SINE_AMP  = 5;
const FONT_SIZE = 13;

// ── SMOKE PHYSICS ─────────────────────────────────────────────
const SMOKE_LIFE_S   = 22;   // very long — clouds linger and slowly fade
const SMOKE_INIT_SPD = 18;   // initial spread speed (SVG units/sec)
const SMOKE_DAMP     = 0.55; // velocity damping per second (exponential)
const SMOKE_SIZE     = 22;   // emoji size in SVG units
const SMOKE_REPEL_R  = 28;   // repulsion radius between clouds (SVG units)
const SMOKE_REPEL_F  = 22;   // repulsion force magnitude

const _particles     = [];   // normal emoji particles
const _smoke         = [];   // smoke cloud particles (separate for O(n²) repulsion)
let   _ptLastTime    = null;

// Expose so behavior.js can check proximity to smoke
window._smokeParticles = _smoke;

// Returns true if position (x,y) is within `radius` SVG units of any active smoke cloud
function nearSmoke(x, y, radius) {
  const r2 = radius * radius;
  for (let i = 0; i < _smoke.length; i++) {
    const dx = _smoke[i].x - x, dy = _smoke[i].y - y;
    if (dx * dx + dy * dy < r2) return true;
  }
  return false;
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

// Returns true if pt is inside any room polygon
function _inAnyRoom(pt) {
  return ROOMS.some(r => r.points.length >= 3 && _ptInPoly(pt, r.points));
}

// Midpoint of door gap (where the wall opening is)
function _doorGapMid(doorIdx) {
  const door = DOORS[doorIdx];
  const { hinge: H, swing: S } = door;
  const openAng   = Math.atan2(S.y - H.y, S.x - H.x);
  const closedAng = door.flip ? openAng + Math.PI / 2 : openAng - Math.PI / 2;
  const r = Math.sqrt((S.x - H.x) ** 2 + (S.y - H.y) ** 2);
  return { x: H.x + r / 2 * Math.cos(closedAng), y: H.y + r / 2 * Math.sin(closedAng) };
}

// Returns true if pt is near any open door gap (allows smoke to cross)
function _nearOpenDoor(pt) {
  for (let i = 0; i < DOORS.length; i++) {
    if (!DOORS[i].open) continue;
    const m = _doorGapMid(i);
    const dx = pt.x - m.x, dy = pt.y - m.y;
    if (dx * dx + dy * dy < 22 * 22) return true;
  }
  return false;
}

// Midpoint of a window segment
function _windowMid(win) {
  return { x: (win.a.x + win.b.x) / 2, y: (win.a.y + win.b.y) / 2 };
}

const SMOKE_WIN_PULL_R   = 120; // attraction radius around open window (whole room)
const SMOKE_WIN_PULL_F   = 90;  // powerful suction force
const SMOKE_WIN_ESCAPE   = 10;  // trigger escape when within this distance of window
const SMOKE_WIN_EXIT_SPD = 28;  // speed when launching outward through window
const SMOKE_WIN_EXIT_S   = 2.2; // seconds for escaping cloud to fully fade out

// Returns true if pt is near an open window (lets smoke travel toward it)
function _nearOpenWindow(pt) {
  for (let i = 0; i < WINDOWS.length; i++) {
    if (!WINDOWS[i].open) continue;
    const m = _windowMid(WINDOWS[i]);
    const dx = pt.x - m.x, dy = pt.y - m.y;
    if (dx*dx + dy*dy < (SMOKE_WIN_ESCAPE + 4) * (SMOKE_WIN_ESCAPE + 4)) return true;
  }
  return false;
}

// Passable: inside a room OR near an open door gap OR near an open window
function _canSmokeBe(pt) {
  return _inAnyRoom(pt) || _nearOpenDoor(pt) || _nearOpenWindow(pt);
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
function _spawnSmokeCloud(ox, oy) {
  const angle = Math.random() * Math.PI * 2;
  const speed = SMOKE_INIT_SPD * (0.5 + Math.random() * 1.0);
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  el.setAttribute('text-anchor', 'middle');
  el.setAttribute('font-size', SMOKE_SIZE);
  el.setAttribute('pointer-events', 'none');
  el.setAttribute('user-select', 'none');
  el.textContent = '☁️';
  particlesGrp.appendChild(el);
  _smoke.push({ el, x: ox, y: oy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0 });
}

// Trigger a room-filling smoke burst; spawns waves for durationMs
function spawnSmokeActivity(ox, oy, durationMs) {
  const PER_WAVE = 5;
  const INTERVAL = 1100;

  function wave() {
    for (let i = 0; i < PER_WAVE; i++) setTimeout(() => _spawnSmokeCloud(ox, oy), i * 90);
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

  // open windows suck smoke in and launch escaping clouds outward
  for (let wi = 0; wi < WINDOWS.length; wi++) {
    const win = WINDOWS[wi];
    if (!win.open) continue;
    const m = _windowMid(win);
    // outward direction = perpendicular to window line, pointing away from room center
    const wdx = win.b.x - win.a.x, wdy = win.b.y - win.a.y;
    const wlen = Math.sqrt(wdx*wdx + wdy*wdy) || 1;
    // pick outward perp: whichever side has fewer room points (outside)
    const px = -wdy/wlen, py = wdx/wlen;
    const probe = { x: m.x + px*8, y: m.y + py*8 };
    const outX = _inAnyRoom(probe) ? -px : px;
    const outY = _inAnyRoom(probe) ? -py : py;

    for (let i = _smoke.length - 1; i >= 0; i--) {
      const p = _smoke[i];
      if (p.escaping) continue;
      const dx = m.x - p.x, dy = m.y - p.y;
      const d2 = dx*dx + dy*dy;
      if (d2 < SMOKE_WIN_ESCAPE * SMOKE_WIN_ESCAPE) {
        // launch outward through the window
        p.escaping = true;
        p.escapeAge = 0;
        p.vx = outX * SMOKE_WIN_EXIT_SPD * (0.7 + Math.random() * 0.6);
        p.vy = outY * SMOKE_WIN_EXIT_SPD * (0.7 + Math.random() * 0.6);
        // small random spread so they fan out
        p.vx += (Math.random() - 0.5) * 8;
        p.vy += (Math.random() - 0.5) * 8;
        continue;
      }
      if (d2 < SMOKE_WIN_PULL_R * SMOKE_WIN_PULL_R) {
        const d = Math.sqrt(d2);
        const strength = SMOKE_WIN_PULL_F * (1 - d / SMOKE_WIN_PULL_R) * dt / d;
        p.vx += dx * strength;
        p.vy += dy * strength;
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

    if (p.escaping) {
      p.escapeAge += dt;
      if (p.escapeAge >= SMOKE_WIN_EXIT_S) {
        if (p.el.isConnected) p.el.remove();
        _smoke.splice(i, 1);
        continue;
      }
      // gentle damping outside — keep drifting
      p.vx *= Math.pow(0.82, dt);
      p.vy *= Math.pow(0.82, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      // grow bigger and fade fast
      const t = p.escapeAge / SMOKE_WIN_EXIT_S;
      const size = SMOKE_SIZE * (1 + t * 2.5); // up to 3.5× original size
      const op   = Math.max(0, 1 - t * t);     // quadratic fade (fast near end)
      p.el.setAttribute('font-size', size.toFixed(1));
      p.el.setAttribute('x', p.x.toFixed(2));
      p.el.setAttribute('y', p.y.toFixed(2));
      p.el.setAttribute('opacity', (op * 0.65).toFixed(3));
      continue;
    }

    // exponential velocity damping — clouds slow down naturally
    const dampFactor = Math.pow(1 - SMOKE_DAMP, dt);
    p.vx *= dampFactor;
    p.vy *= dampFactor;

    const nx = p.x + p.vx * dt;
    const ny = p.y + p.vy * dt;

    // ── room containment — bounce off any wall ─────────────────
    if (_canSmokeBe({ x: nx, y: ny })) {
      p.x = nx; p.y = ny;
    } else if (_canSmokeBe({ x: nx, y: p.y })) {
      p.x = nx;
      p.vy *= -0.4;
    } else if (_canSmokeBe({ x: p.x, y: ny })) {
      p.y = ny;
      p.vx *= -0.4;
    } else {
      p.vx *= -0.4;
      p.vy *= -0.4;
    }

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

// ── EMOJI PARTICLE SYSTEM ────────────────────────────────────
// Each room with a resident spawns its emoji upward in a sine
// curve, fading out, then respawns endlessly.

const particlesGrp = document.getElementById('particles-group');

const RISE_PX      = 38;   // total SVG units to rise before fading out
const LIFE_S       = 2.2;  // seconds per particle lifetime
const SPAWN_GAP_S  = 2.0;  // seconds between spawns per room (+ small jitter)
const SINE_AMP     = 5;    // left/right amplitude in SVG units
const FONT_SIZE    = 13;   // emoji size in SVG units

// ── SMOKE CONSTANTS ───────────────────────────────────────────
const SMOKE_LIFE_S   = 7.5;   // long life so clouds linger
const SMOKE_SPEED    = 9;     // SVG units/sec radial drift
const SMOKE_EMOJIS   = ['☁️','🌫️','☁️','💨','☁️','🌫️','☁️'];
const SMOKE_BASE_SIZE = 20;   // starting emoji size
const SMOKE_GROW      = 14;   // extra size gained over lifetime

const _particles  = [];           // live particles
const _nextSpawn  = {};           // roomId → timestamp (ms) of next spawn
let   _ptLastTime = null;

function spawnParticle(x, y, emoji) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  el.setAttribute('text-anchor', 'middle');
  el.setAttribute('font-size', FONT_SIZE);
  el.setAttribute('pointer-events', 'none');
  el.setAttribute('user-select', 'none');
  el.textContent = emoji;
  particlesGrp.appendChild(el);

  _particles.push({
    el,
    originX : x,
    originY : y,
    phase   : Math.random() * Math.PI * 2,
    age     : 0,
    smoke   : false,
  });
}

// Spawn a single smoke cloud drifting outward from (ox, oy)
function _spawnSmokeCloud(ox, oy) {
  const angle = Math.random() * Math.PI * 2;
  const speed = SMOKE_SPEED * (0.6 + Math.random() * 0.8);
  const emoji = SMOKE_EMOJIS[Math.floor(Math.random() * SMOKE_EMOJIS.length)];
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  el.setAttribute('text-anchor', 'middle');
  el.setAttribute('font-size', SMOKE_BASE_SIZE);
  el.setAttribute('pointer-events', 'none');
  el.setAttribute('user-select', 'none');
  el.textContent = emoji;
  particlesGrp.appendChild(el);

  _particles.push({
    el,
    originX : ox,
    originY : oy,
    vx      : Math.cos(angle) * speed,
    vy      : Math.sin(angle) * speed,
    age     : 0,
    smoke   : true,
  });
}

// Trigger a room-filling smoke burst from position (ox, oy)
// Spawns waves of clouds over the activity duration
function spawnSmokeActivity(ox, oy, durationMs) {
  const COUNT_PER_WAVE = 6;
  const WAVE_INTERVAL  = 900; // ms between waves

  function wave() {
    for (let i = 0; i < COUNT_PER_WAVE; i++) {
      setTimeout(() => _spawnSmokeCloud(ox, oy), i * 80);
    }
  }

  wave(); // immediate first burst
  let elapsed = WAVE_INTERVAL;
  while (elapsed < durationMs - 1500) {
    const t = elapsed;
    setTimeout(wave, t);
    elapsed += WAVE_INTERVAL;
  }
}

function _tickParticles(now) {
  // init time on first frame
  if (_ptLastTime === null) _ptLastTime = now;
  const dt = Math.min((now - _ptLastTime) / 1000, 0.1);
  _ptLastTime = now;

  // room-based spawning removed — particles are now driven by activities

  // ── update ───────────────────────────────────────────────────
  for (let i = _particles.length - 1; i >= 0; i--) {
    const p = _particles[i];
    p.age += dt;

    const lifeS = p.smoke ? SMOKE_LIFE_S : LIFE_S;

    if (p.age >= lifeS || !p.el.isConnected) {
      if (p.el.isConnected) p.el.remove();
      _particles.splice(i, 1);
      continue;
    }

    if (p.smoke) {
      // ── smoke cloud: drift outward, grow, slow down, fade ─────
      const t   = p.age / lifeS;                           // 0 → 1
      // decelerate: integrate v * (1 - t^0.5) so clouds slow as they expand
      const slowFactor = 1 - Math.pow(t, 0.45);
      const x = p.originX + p.vx * p.age * slowFactor;
      const y = p.originY + p.vy * p.age * slowFactor;
      const sz = (SMOKE_BASE_SIZE + SMOKE_GROW * t).toFixed(1);
      // fade: in for first 15%, hold, fade out last 30%
      const op = t < 0.15 ? t / 0.15 : t > 0.70 ? 1 - (t - 0.70) / 0.30 : 1;

      p.el.setAttribute('font-size', sz);
      p.el.setAttribute('x', x.toFixed(2));
      p.el.setAttribute('y', y.toFixed(2));
      p.el.setAttribute('opacity', (Math.max(0, op) * 0.82).toFixed(3));
    } else {
      // ── normal emoji: rise upward with sine wobble ─────────────
      const t  = p.age / lifeS;
      const y  = p.originY - t * RISE_PX;
      const x  = p.originX + SINE_AMP * Math.sin(p.phase + t * Math.PI * 3);
      const op = t < 0.12 ? t / 0.12 : t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;

      p.el.setAttribute('x', x.toFixed(2));
      p.el.setAttribute('y', y.toFixed(2));
      p.el.setAttribute('opacity', Math.max(0, op).toFixed(3));
    }
  }

  requestAnimationFrame(_tickParticles);
}

requestAnimationFrame(_tickParticles);

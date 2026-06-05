// ── EMOJI PARTICLE SYSTEM ────────────────────────────────────
// Each room with a resident spawns its emoji upward in a sine
// curve, fading out, then respawns endlessly.

const particlesGrp = document.getElementById('particles-group');

const RISE_PX      = 38;   // total SVG units to rise before fading out
const LIFE_S       = 2.2;  // seconds per particle lifetime
const SPAWN_GAP_S  = 2.0;  // seconds between spawns per room (+ small jitter)
const SINE_AMP     = 5;    // left/right amplitude in SVG units
const FONT_SIZE    = 13;   // emoji size in SVG units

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
  });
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

    if (p.age >= LIFE_S || !p.el.isConnected) {
      if (p.el.isConnected) p.el.remove();
      _particles.splice(i, 1);
      continue;
    }

    const t  = p.age / LIFE_S;                             // 0 → 1
    const y  = p.originY - t * RISE_PX;                   // rise linearly
    const x  = p.originX + SINE_AMP * Math.sin(p.phase + t * Math.PI * 3);
    // fade: in quickly, hold, fade out in last 35%
    const op = t < 0.12 ? t / 0.12 : t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;

    p.el.setAttribute('x', x.toFixed(2));
    p.el.setAttribute('y', y.toFixed(2));
    p.el.setAttribute('opacity', Math.max(0, op).toFixed(3));
  }

  requestAnimationFrame(_tickParticles);
}

requestAnimationFrame(_tickParticles);

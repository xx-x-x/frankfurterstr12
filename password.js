// password.js — emoji code gate

(function () {
  'use strict';

  // ── THE CODE ──────────────────────────────────────────────────
  // 10 emojis in order. User can type anything; we check the last
  // N chars of their input for this exact sequence.
  const CODE = '🏠🔑🚲🔥💦🥷😈🌿💻🎵';

  // Skip gate if already unlocked in this session
  if (sessionStorage.getItem('pw_ok') === '1') return;

  // ── OVERLAY HTML ──────────────────────────────────────────────
  const overlay = document.createElement('div');
  overlay.id = 'pw-overlay';
  overlay.innerHTML = `
    <div id="pw-box">
      <div id="pw-title">frankfurterstr12</div>
      <div id="pw-cells"></div>
      <input id="pw-input" type="text" autocomplete="off" autocorrect="off"
             spellcheck="false" inputmode="text" placeholder=" ">
      <div id="pw-shake-hint">enter the code</div>
    </div>
  `;
  document.body.appendChild(overlay);

  // ── STYLES ────────────────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
    #pw-overlay {
      position: fixed; inset: 0; z-index: 99999;
      background: #13120f;
      display: flex; align-items: center; justify-content: center;
      font-family: 'DM Mono', monospace;
      transition: opacity 0.7s ease;
    }
    #pw-overlay.unlocking { opacity: 0; pointer-events: none; }

    #pw-box {
      display: flex; flex-direction: column; align-items: center; gap: 28px;
      user-select: none;
    }

    #pw-title {
      font-family: 'Unbounded', sans-serif;
      font-size: clamp(1rem, 4vw, 1.6rem);
      font-weight: 200;
      letter-spacing: 0.18em;
      color: #c8b89a;
      text-transform: lowercase;
    }

    #pw-cells {
      display: flex; gap: 8px;
    }

    .pw-cell {
      width: 36px; height: 42px;
      border: 1px solid #3a3a36;
      border-radius: 4px;
      display: flex; align-items: center; justify-content: center;
      font-size: 18px;
      color: #c8b89a;
      background: #1c1b18;
      transition: border-color 0.15s, background 0.15s;
      overflow: hidden;
    }
    .pw-cell.active {
      border-color: #c8b89a;
      background: #232118;
    }
    .pw-cell.correct {
      border-color: #6aaa64;
      background: #1a2a1a;
    }
    .pw-cell.wrong {
      border-color: #c0392b;
      background: #2a1a1a;
      animation: pw-shake 0.35s ease;
    }

    #pw-input {
      position: absolute; opacity: 0; width: 1px; height: 1px;
      pointer-events: none;
    }

    #pw-shake-hint {
      font-size: 0.62rem;
      letter-spacing: 0.18em;
      color: #4a4a44;
      text-transform: uppercase;
      height: 14px;
      transition: color 0.3s;
    }
    #pw-shake-hint.visible { color: #c0392b; }

    @keyframes pw-shake {
      0%,100%{ transform: translateX(0); }
      20%    { transform: translateX(-6px); }
      40%    { transform: translateX(6px); }
      60%    { transform: translateX(-4px); }
      80%    { transform: translateX(4px); }
    }
  `;
  document.head.appendChild(style);

  // ── CELLS ─────────────────────────────────────────────────────
  const CODE_LEN = [...CODE].length; // count grapheme clusters (emoji-safe)
  const codeArr  = [...CODE];
  const cellsEl  = document.getElementById('pw-cells');
  const inputEl  = document.getElementById('pw-input');
  const hintEl   = document.getElementById('pw-shake-hint');

  for (let i = 0; i < CODE_LEN; i++) {
    const c = document.createElement('div');
    c.className = 'pw-cell';
    cellsEl.appendChild(c);
  }

  function cells() { return cellsEl.querySelectorAll('.pw-cell'); }

  // ── INPUT TRACKING ────────────────────────────────────────────
  // We keep a rolling buffer of grapheme clusters (emoji-aware).
  const Seg = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;

  function splitGraphemes(str) {
    if (Seg) return [...Seg.segment(str)].map(s => s.segment);
    // fallback: naive spread (works for BMP emoji)
    return [...str];
  }

  let buffer = []; // last CODE_LEN grapheme clusters typed
  let shakeTimer = null;

  function updateCells() {
    const cs = cells();
    const len = buffer.length;
    cs.forEach((c, i) => {
      const bi = len - CODE_LEN + i; // index into buffer
      c.classList.remove('active', 'correct', 'wrong');
      if (bi < 0 || bi >= len) {
        c.textContent = '';
      } else {
        c.textContent = buffer[bi];
        // Only mark correct/wrong when all 10 are filled
        if (len >= CODE_LEN) {
          c.classList.add(buffer[bi] === codeArr[i] ? 'correct' : 'wrong');
        } else {
          c.classList.add('active');
        }
      }
    });
  }

  function checkCode() {
    if (buffer.length < CODE_LEN) return;
    const last = buffer.slice(-CODE_LEN);
    if (last.join('') === CODE) {
      sessionStorage.setItem('pw_ok', '1');
      overlay.classList.add('unlocking');
      setTimeout(() => overlay.remove(), 750);
    } else if (buffer.length >= CODE_LEN) {
      // Flash wrong state
      hintEl.classList.add('visible');
      if (shakeTimer) clearTimeout(shakeTimer);
      shakeTimer = setTimeout(() => hintEl.classList.remove('visible'), 1200);
    }
  }

  inputEl.addEventListener('input', () => {
    const glyphs = splitGraphemes(inputEl.value);
    buffer = [...buffer, ...glyphs].slice(-CODE_LEN * 3); // keep rolling window
    inputEl.value = ''; // clear so we always capture new input
    updateCells();
    checkCode();
  });

  // Focus input on any interaction
  function focus() { inputEl.focus({ preventScroll: true }); }
  overlay.addEventListener('click', focus);
  overlay.addEventListener('touchstart', focus, { passive: true });
  window.addEventListener('keydown', focus);
  setTimeout(focus, 100);

})();

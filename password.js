// password.js — emoji code gate with numpad

(function () {
  'use strict';

  const CODE = '🔑🔑🔑🎵🎵🎵';

  if (sessionStorage.getItem('pw_ok') === '1') return;

  // 9 pad emojis — 3×3 grid, includes 🔑 and 🎵
  const PAD = ['🌊','⚡','🦋', '🍄','🔑','🌙', '🫧','🎵','🦊'];

  // ── OVERLAY ───────────────────────────────────────────────────
  const overlay = document.createElement('div');
  overlay.id = 'pw-overlay';
  overlay.innerHTML = `
    <div id="pw-box">
      <div id="pw-title">frankfurterstr12</div>
      <div id="pw-cells"></div>
      <div id="pw-pad"></div>
      <button id="pw-del">⌫</button>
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
      display: flex; flex-direction: column; align-items: center; gap: 22px;
      user-select: none;
    }

    #pw-title {
      font-family: 'Unbounded', sans-serif;
      font-size: clamp(1rem, 4vw, 1.5rem);
      font-weight: 200;
      letter-spacing: 0.18em;
      color: #c8b89a;
      text-transform: lowercase;
    }

    /* display cells */
    #pw-cells { display: flex; gap: 7px; }
    .pw-cell {
      width: 38px; height: 44px;
      border: 1px solid #2e2d2a;
      border-radius: 5px;
      display: flex; align-items: center; justify-content: center;
      font-size: 19px;
      background: #1a1917;
      transition: border-color 0.15s, background 0.15s;
    }
    .pw-cell.filled  { border-color: #4a4840; background: #222019; }
    .pw-cell.correct { border-color: #5a9a54; background: #1a2419; }
    .pw-cell.wrong   {
      border-color: #a03030; background: #2a1919;
      animation: pw-shake 0.32s ease;
    }

    /* numpad */
    #pw-pad {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    .pw-btn {
      width: 62px; height: 62px;
      border: 1px solid #2e2d2a;
      border-radius: 8px;
      background: #1a1917;
      font-size: 26px;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: background 0.1s, transform 0.08s, border-color 0.1s;
      -webkit-tap-highlight-color: transparent;
    }
    .pw-btn:hover  { background: #242220; border-color: #4a4840; }
    .pw-btn:active { background: #2e2b26; transform: scale(0.92); }

    #pw-del {
      background: none; border: none;
      color: #4a4840; font-size: 1.1rem;
      cursor: pointer; letter-spacing: 0.05em;
      padding: 2px 8px;
      font-family: 'DM Mono', monospace;
      transition: color 0.15s;
    }
    #pw-del:hover { color: #c8b89a; }

    @keyframes pw-shake {
      0%,100%{ transform: translateX(0); }
      20%    { transform: translateX(-7px); }
      40%    { transform: translateX(7px); }
      60%    { transform: translateX(-4px); }
      80%    { transform: translateX(4px); }
    }
  `;
  document.head.appendChild(style);

  // ── BUILD UI ──────────────────────────────────────────────────
  const CODE_LEN = [...CODE].length;
  const codeArr  = [...CODE];
  const cellsEl  = document.getElementById('pw-cells');
  const padEl    = document.getElementById('pw-pad');
  const delBtn   = document.getElementById('pw-del');

  for (let i = 0; i < CODE_LEN; i++) {
    const c = document.createElement('div');
    c.className = 'pw-cell';
    cellsEl.appendChild(c);
  }

  PAD.forEach(emoji => {
    const btn = document.createElement('button');
    btn.className = 'pw-btn';
    btn.textContent = emoji;
    btn.addEventListener('click', () => pushEmoji(emoji));
    padEl.appendChild(btn);
  });

  // ── BUFFER ────────────────────────────────────────────────────
  let buffer = [];
  let shakeTimer = null;

  function pushEmoji(e) {
    buffer.push(e);
    if (buffer.length > CODE_LEN) buffer.shift();
    updateCells();
    if (buffer.length === CODE_LEN) checkCode();
  }

  delBtn.addEventListener('click', () => {
    buffer.pop();
    updateCells();
  });

  function updateCells() {
    const cs = cellsEl.querySelectorAll('.pw-cell');
    cs.forEach((c, i) => {
      c.classList.remove('filled', 'correct', 'wrong');
      c.textContent = buffer[i] || '';
      if (buffer[i]) c.classList.add('filled');
    });
  }

  function checkCode() {
    if (buffer.join('') === CODE) {
      // mark all correct before fading
      cellsEl.querySelectorAll('.pw-cell').forEach(c => {
        c.classList.remove('filled', 'wrong');
        c.classList.add('correct');
      });
      setTimeout(() => {
        sessionStorage.setItem('pw_ok', '1');
        overlay.classList.add('unlocking');
        setTimeout(() => overlay.remove(), 750);
      }, 400);
    } else {
      cellsEl.querySelectorAll('.pw-cell').forEach(c => {
        c.classList.remove('filled', 'correct');
        c.classList.add('wrong');
      });
      if (shakeTimer) clearTimeout(shakeTimer);
      shakeTimer = setTimeout(() => {
        buffer = [];
        updateCells();
      }, 500);
    }
  }

})();

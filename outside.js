// outside.js — street pedestrians, piss stains, bike thief

(function () {
  'use strict';

  const stainsGrp   = document.getElementById('outside-stains-group');
  const charsGrp    = document.getElementById('outside-chars-group');
  const behaviorGrp = document.getElementById('behavior-group');

  // ── MAP BOUNDS ─────────────────────────────────────────────────
  const STREET_Y   = 200;
  const BLDG_LEFT  = 255;
  const BLDG_RIGHT = 748;
  const BLDG_BOT   = 665;

  // Trash can furniture: x:631, y:630, w:87, h:111
  const TRASH_CX = 631 + 87  / 2;  // 674.5
  const TRASH_CY = 630 + 111 / 2;  // 685.5

  // Garage approach points
  // GARAGE_BEHIND is inside the trash-can sprite bounds (x:631-718, y:630-741)
  // so the ninja (in outside-chars-group) renders UNDER the trash can (furniture-group)
  const GARAGE_RIGHT  = { x: TRASH_CX + 62, y: TRASH_CY };
  const GARAGE_BEHIND = { x: TRASH_CX - 10, y: TRASH_CY - 5 };

  // ── PEDESTRIAN FACE EMOJIS ────────────────────────────────────
  const PEDESTRIAN_EMOJIS = [
    '😊','😂','🤣','😍','🥰','😎','🤓','😏','😒','😌',
    '🙂','😋','🤔','😤','😠','🥺','😢','😭','😱','🤗',
    '😶','🧐','🥳','😴','🤩','😇','🫡','😬','🫠','😮',
    '👨','👩','🧑','👴','👵','🧔','👦','👧','🧒',
  ];

  // ── PISS STAINS ───────────────────────────────────────────────
  function addPissStain(x, y) {
    const cx = x + (Math.random() - 0.5) * 8;
    const cy = y + 5;
    const rx = 6 + Math.random() * 5;
    const ry = 4 + Math.random() * 3;

    const stain = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
    stain.setAttribute('cx', cx);
    stain.setAttribute('cy', cy);
    stain.setAttribute('rx', rx);
    stain.setAttribute('ry', ry);
    stain.setAttribute('fill', '#c9a900');
    stain.setAttribute('opacity', (0.30 + Math.random() * 0.22).toFixed(2));
    stain.setAttribute('pointer-events', 'none');
    stainsGrp.appendChild(stain);

    for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist  = rx + 2 + Math.random() * 7;
      const dot   = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      dot.setAttribute('cx', cx + Math.cos(angle) * dist);
      dot.setAttribute('cy', cy + Math.sin(angle) * dist * 0.55);
      dot.setAttribute('rx', 1 + Math.random() * 2);
      dot.setAttribute('ry', 0.8 + Math.random() * 1.4);
      dot.setAttribute('fill', '#c9a900');
      dot.setAttribute('opacity', (0.16 + Math.random() * 0.18).toFixed(2));
      dot.setAttribute('pointer-events', 'none');
      stainsGrp.appendChild(dot);
    }
  }

  // ── PEDESTRIAN PATH ───────────────────────────────────────────
  // Enter left on street → down left side → across bottom → up right side → exit right
  const LOOP_PATH = [
    { x: -50,        y: STREET_Y },
    { x: BLDG_LEFT,  y: STREET_Y },
    { x: BLDG_LEFT,  y: BLDG_BOT },
    { x: BLDG_RIGHT, y: BLDG_BOT },
    { x: BLDG_RIGHT, y: STREET_Y },
    { x: 1460,       y: STREET_Y },
  ];
  const PISS_SEGS = [1, 2, 3]; // waypoint indices where piss stops can happen

  function spawnPedestrian() {
    const emoji = PEDESTRIAN_EMOJIS[Math.floor(Math.random() * PEDESTRIAN_EMOJIS.length)];
    const speed = 36 + Math.random() * 30;
    const willPiss = Math.random() < 0.25;
    const pissSegIdx = willPiss ? PISS_SEGS[Math.floor(Math.random() * PISS_SEGS.length)] : -1;

    const waypoints = LOOP_PATH.map((pt, i) => {
      const wp = { x: pt.x, y: pt.y };
      if (i > 0 && i === pissSegIdx) {
        const prev = LOOP_PATH[i - 1];
        const t = 0.25 + Math.random() * 0.5;
        wp._pissBefore = {
          x: prev.x + (pt.x - prev.x) * t,
          y: prev.y + (pt.y - prev.y) * t,
        };
      }
      return wp;
    });

    const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    el.setAttribute('text-anchor', 'middle');
    el.setAttribute('font-size', '13');
    el.setAttribute('pointer-events', 'none');
    el.textContent = emoji;
    el.setAttribute('x', LOOP_PATH[0].x);
    el.setAttribute('y', LOOP_PATH[0].y + 5);
    charsGrp.appendChild(el);

    return {
      el,
      pos: { x: LOOP_PATH[0].x, y: LOOP_PATH[0].y },
      waypoints,
      wpIdx: 1,
      speed,
      state: 'moving',
      waitUntil: 0,
      pissedAt: false,
      distMoved: 0,
    };
  }

  const pedestrians = [];
  let _nextSpawn = performance.now() + 3000;

  // ── BIKE THIEF ────────────────────────────────────────────────
  const THIEF_IMG_SRC = 'assets/thief.png';
  const THIEF_IMG_W   = 24;
  const THIEF_IMG_H   = Math.round(THIEF_IMG_W * 517 / 482); // ~26

  let thiefChar     = null;
  let thiefRideGrp  = null;
  let _thiefFirstTime = true; // first visit: close-spawn + stalk; after: full path, no stalk

  // Register fake "thief" room entry so the character parts editor shows him
  function _registerThiefRoom() {
    if (ROOMS.find(r => r.id === 'thief')) return;
    ROOMS.push({
      id: 'thief',
      name: 'Thief',
      resident: '—',
      photo: THIEF_IMG_SRC,
      _imgW: THIEF_IMG_W,
      _imgH: THIEF_IMG_H,
      points: [],
      num: '—',
      area: '—',
    });
    if (!CHARACTER_PARTS['thief']) CHARACTER_PARTS['thief'] = [];
  }

  function _createThiefRideGroup(x, y) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
    g.setAttribute('pointer-events', 'none');
    g.dataset.charId   = 'thief';
    g.dataset.homeRoom = 'thief';

    const imgEl = document.createElementNS('http://www.w3.org/2000/svg', 'image');
    imgEl.setAttribute('href', THIEF_IMG_SRC);
    imgEl.setAttribute('width',  THIEF_IMG_W);
    imgEl.setAttribute('height', THIEF_IMG_H);
    imgEl.setAttribute('x', -THIEF_IMG_W / 2);
    imgEl.setAttribute('y', -THIEF_IMG_H / 2);
    imgEl.classList.add('char-base-img');
    g.appendChild(imgEl);
    behaviorGrp.appendChild(g);
    return g;
  }

  function spawnThief() {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    el.setAttribute('text-anchor', 'middle');
    el.setAttribute('font-size', '15');
    el.setAttribute('pointer-events', 'none');
    el.textContent = '🥷';
    charsGrp.appendChild(el);

    let startPos, waypoints;
    if (_thiefFirstTime) {
      // First visit: spawn right next to trash can, camera stalks
      startPos = { x: GARAGE_RIGHT.x, y: GARAGE_RIGHT.y };
      waypoints = [{ x: GARAGE_BEHIND.x, y: GARAGE_BEHIND.y, _isGarage: true }];
    } else {
      // Subsequent visits: full walk-in from off-screen right, no stalk
      startPos = { x: 1460, y: STREET_Y };
      waypoints = [
        { x: BLDG_RIGHT,      y: STREET_Y          },
        { x: BLDG_RIGHT,      y: BLDG_BOT           },
        { x: GARAGE_RIGHT.x,  y: GARAGE_RIGHT.y     },
        { x: GARAGE_BEHIND.x, y: GARAGE_BEHIND.y, _isGarage: true },
      ];
    }

    el.setAttribute('x', startPos.x);
    el.setAttribute('y', startPos.y + 5);

    thiefChar = {
      el,
      pos: { ...startPos },
      waypoints,
      wpIdx: 0,
      speed: 56,
      state: 'moving',
      waitUntil: 0,
      phase: 'approach',
      distMoved: 0,
    };

    const svgEl = document.getElementById('room-svg');
    if (svgEl) { svgEl.style.transition = 'opacity 0.2s'; svgEl.style.opacity = '1'; }

    window._getThiefPos = () => thiefChar ? thiefChar.pos : null;
    if (_thiefFirstTime && window.startThiefStalk) window.startThiefStalk();
  }

  // Bike emoji zIndex — between hind leg (0) and front body (100000)
  const BIKE_ZINDEX   = 50000;
  const BIKE_PART_ID  = 'bike-auto';

  function _thiefMountBike(now) {
    const t = thiefChar;
    const px = t.pos.x, py = t.pos.y;

    // Hide ninja emoji
    if (t.el && t.el.isConnected) t.el.remove();
    t.el = null;

    // Add bike as an emoji part at the right z-level so it layers between the legs
    if (!CHARACTER_PARTS['thief']) CHARACTER_PARTS['thief'] = [];
    // Remove any stale auto-bike part first
    const existingIdx = CHARACTER_PARTS['thief'].findIndex(p => p.id === BIKE_PART_ID);
    if (existingIdx >= 0) CHARACTER_PARTS['thief'].splice(existingIdx, 1);
    CHARACTER_PARTS['thief'].push({
      id: BIKE_PART_ID,
      name: '🚲',
      animType: 'emoji',
      emoji: '🚲',
      posX: 0.5,
      posY: 0.72,
      fontSize: 20,
      zIndex: BIKE_ZINDEX,
    });

    // Switch to image mode — creates <g data-home-room="thief"> in behavior-group
    thiefRideGrp = _createThiefRideGroup(px, py);
    if (typeof renderCharacterParts === 'function') renderCharacterParts();

    // First visit only: zoom out to apartment after 1.5s riding
    if (_thiefFirstTime) {
      _thiefFirstTime = false;
      setTimeout(() => { if (window.stopThiefStalk) window.stopThiefStalk(); }, 1500);
    }

    // Continue riding LEFT off screen
    t.waypoints = [{ x: -60, y: py }];
    t.wpIdx = 0;
    t.phase = 'riding';
    t.state = 'moving';
    t.speed = 68;
  }

  // ── TICK ──────────────────────────────────────────────────────
  let _lastT        = null;
  let _nextThiefSpawn = 0; // spawn immediately on first tick

  function tick(now) {
    if (_lastT === null) _lastT = now;
    const dt = Math.min((now - _lastT) / 1000, 0.1);
    _lastT = now;

    // Spawn pedestrians
    if (now >= _nextSpawn) {
      const ped = spawnPedestrian();
      if (_thiefOnlyMode) ped.el.style.display = 'none';
      pedestrians.push(ped);
      _nextSpawn = now + 5000 + Math.random() * 12000;
    }

    // Spawn thief
    if (!thiefChar && now >= _nextThiefSpawn) {
      spawnThief();
    }

    // ── Tick pedestrians ──────────────────────────────────────
    for (let i = pedestrians.length - 1; i >= 0; i--) {
      const p = pedestrians[i];

      if (p.state === 'pissing') {
        if (now >= p.waitUntil) {
          p.state = 'moving';
          if (!p.pissedAt) { addPissStain(p.pos.x, p.pos.y); p.pissedAt = true; }
        }
        continue;
      }

      if (p.wpIdx >= p.waypoints.length) {
        if (p.el.isConnected) p.el.remove();
        pedestrians.splice(i, 1);
        continue;
      }

      const wp = p.waypoints[p.wpIdx];

      // Walk to piss-stop first if needed
      if (wp._pissBefore && !wp._pissHandled) {
        const pbx = wp._pissBefore.x, pby = wp._pissBefore.y;
        const dx = pbx - p.pos.x, dy = pby - p.pos.y;
        const d  = Math.sqrt(dx * dx + dy * dy);
        if (d > 1.5) {
          const step = Math.min(p.speed * dt, d);
          p.pos.x += (dx / d) * step;
          p.pos.y += (dy / d) * step;
          p.distMoved += step;
          _setPedPos(p);
          continue;
        }
        wp._pissHandled = true;
        p.state = 'pissing';
        p.waitUntil = now + 1600 + Math.random() * 1200;
        if (typeof spawnParticle === 'function') spawnParticle(p.pos.x, p.pos.y - 8, '💦');
        _setPedPos(p);
        continue;
      }

      const dx = wp.x - p.pos.x, dy = wp.y - p.pos.y;
      const d  = Math.sqrt(dx * dx + dy * dy);
      if (d < 1.5) {
        p.pos.x = wp.x; p.pos.y = wp.y; p.wpIdx++;
      } else {
        const step = Math.min(p.speed * dt, d);
        p.pos.x += (dx / d) * step;
        p.pos.y += (dy / d) * step;
        p.distMoved += step;
      }
      _setPedPos(p);
    }

    // ── Tick thief ────────────────────────────────────────────
    if (thiefChar) {
      const t = thiefChar;

      if (t.state === 'atgarage') {
        if (now >= t.waitUntil) _thiefMountBike(now);
        return requestAnimationFrame(tick);
      }

      if (t.wpIdx >= t.waypoints.length) {
        // Exit — clean up
        if (t.el && t.el.isConnected) t.el.remove();
        if (thiefRideGrp && thiefRideGrp.isConnected) thiefRideGrp.remove();
        // Remove the auto-bike part from CHARACTER_PARTS
        if (CHARACTER_PARTS['thief']) {
          const bi = CHARACTER_PARTS['thief'].findIndex(p => p.id === BIKE_PART_ID);
          if (bi >= 0) CHARACTER_PARTS['thief'].splice(bi, 1);
        }
        thiefRideGrp = null; thiefChar = null;
        window._getThiefPos = () => null;
        if (window.stopThiefStalk) window.stopThiefStalk();
        _nextThiefSpawn = now + 90000 + Math.random() * 120000;
        return requestAnimationFrame(tick);
      }

      const wp = t.waypoints[t.wpIdx];
      const dx = wp.x - t.pos.x, dy = wp.y - t.pos.y;
      const d  = Math.sqrt(dx * dx + dy * dy);

      if (d < 1.5) {
        t.pos.x = wp.x; t.pos.y = wp.y;
        if (wp._isGarage && t.phase === 'approach') {
          t.state = 'atgarage';
          t.waitUntil = now + 1000;
          // Sparkle particles at garage
          ['🔓','🚲','😈'].forEach((em, k) => {
            setTimeout(() => {
              if (typeof spawnParticle === 'function')
                spawnParticle(t.pos.x + (Math.random() - 0.5) * 18, t.pos.y - 5, em);
            }, k * 300);
          });
        } else {
          t.wpIdx++;
        }
      } else {
        const step = Math.min(t.speed * dt, d);
        t.pos.x += (dx / d) * step;
        t.pos.y += (dy / d) * step;
        t.distMoved += step;
      }

      // Update visual positions — no bob while riding (bike stays level)
      const bob = Math.sin(t.distMoved * 0.5) * 1.0;
      if (t.phase === 'riding') {
        if (thiefRideGrp)
          thiefRideGrp.setAttribute('transform', `translate(${t.pos.x.toFixed(1)},${t.pos.y.toFixed(1)})`);
      } else if (t.el) {
        t.el.setAttribute('x', t.pos.x.toFixed(1));
        t.el.setAttribute('y', (t.pos.y + 5 + bob).toFixed(1));
      }
    }

    requestAnimationFrame(tick);
  }

  function _setPedPos(p) {
    const bob = Math.sin(p.distMoved * 0.5) * 1.0;
    p.el.setAttribute('x', p.pos.x.toFixed(1));
    p.el.setAttribute('y', (p.pos.y + 5 + bob).toFixed(1));
  }

  // ── THIEF-ONLY TOGGLE ─────────────────────────────────────────
  let _thiefOnlyMode = true;

  function _applyThiefOnlyMode() {
    stainsGrp.style.display = _thiefOnlyMode ? 'none' : '';
    pedestrians.forEach(p => { if (p.el) p.el.style.display = _thiefOnlyMode ? 'none' : ''; });
    const btn = document.getElementById('cp-thief-only');
    if (btn) btn.textContent = _thiefOnlyMode ? '🥷 Thief only' : '👁 Show all outside';
  }

  window.addEventListener('load', () => {
    const btn = document.getElementById('cp-thief-only');
    if (btn) btn.addEventListener('click', () => {
      _thiefOnlyMode = !_thiefOnlyMode;
      _applyThiefOnlyMode();
    });
  });

  // ── INIT ──────────────────────────────────────────────────────
  window.addEventListener('load', () => {
    _registerThiefRoom();
    setTimeout(() => requestAnimationFrame(tick), 800);
  });

})();

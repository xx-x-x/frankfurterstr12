// ── ACTIVITY LABELS ───────────────────────────────────────────
const ACTIVITY_LABELS = {
  coffee:           { emoji: '☕', label: 'Kaffee holen' },
  fridge:           { emoji: '🥤', label: 'Kühlschrank' },
  tv:               { emoji: '📺', label: 'Fernsehen' },
  bathroom:         { emoji: '🚿', label: 'Duschen' },
  bathroom_bath:    { emoji: '🛁', label: 'Baden' },
  bathroom_shower:  { emoji: '🚿', label: 'Duschen' },
  sleep:            { emoji: '💤', label: 'Schlafen' },
  desk:             { emoji: '💻', label: 'Am Schreibtisch' },
  phone:            { emoji: '📱', label: 'Auf der Couch' },
  dance:            { emoji: '💃', label: 'Tanzen' },
  joint:            { emoji: '🌿', label: 'Joint rauchen' },
};

function activityDisplayName(act) {
  const l = ACTIVITY_LABELS[act.id];
  return l ? `${l.emoji} ${l.label}` : act.id;
}

function findBehaviorChar(roomId) {
  if (!window.behaviorCharacters) return null;
  return window.behaviorCharacters.find(c => c.def.homeRoom === roomId) || null;
}

function buildQueueSection(room, card, corner) {
  const c = findBehaviorChar(room.id);
  if (!c) return;

  const avail = window.getCharActivities ? window.getCharActivities(room.id) : [];

  // ── Activity buttons — stay inside the card ──────────────────
  const btnRow = document.createElement('div');
  btnRow.className = 'rc-act-btn-row';
  avail.forEach(act => {
    const lbl = ACTIVITY_LABELS[act.id];
    const btn = document.createElement('button');
    btn.className = 'rc-act-emoji-btn';
    btn.textContent = lbl ? lbl.emoji : act.id;
    btn.title = lbl ? lbl.label : act.id;
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (act.isSleep) {
        if (window.teleportCharHome) window.teleportCharHome(room.id);
      } else {
        c.activityQueue.push(act);
        if (c.state === 'idle') c.nextActivity = Math.min(c.nextActivity, performance.now() + 800);
      }
    });
    btnRow.appendChild(btn);
  });
  card.appendChild(btnRow);

  // ── Queue list — floats outside the card on the inner side ───
  const float = document.createElement('div');
  float.className = 'rc-act-float';
  float.dataset.corner = corner;

  const curChip = document.createElement('span');
  curChip.className = 'rc-queue-chip rc-queue-chip--current';
  curChip.style.display = 'none';
  curChip.title = 'click to cancel';
  curChip.addEventListener('click', e => {
    e.stopPropagation();
    if (window.cancelCharActivity) window.cancelCharActivity(room.id);
  });
  float.appendChild(curChip);

  let _lastActivityId = null;

  function triggerDoneAnimation(chip) {
    // Spawn a cloud div positioned over the chip, animate it growing + sinus fly-away
    const rect = chip.getBoundingClientRect();
    const cloud = document.createElement('span');
    cloud.className = 'rc-chip-cloud';
    cloud.textContent = '☁️';
    cloud.style.left = (rect.left + rect.width / 2) + 'px';
    cloud.style.top  = rect.top + 'px';
    document.body.appendChild(cloud);
    setTimeout(() => cloud.remove(), 1200);
    // fade out the chip itself
    chip.classList.add('rc-queue-chip--done');
    setTimeout(() => chip.classList.remove('rc-queue-chip--done'), 800);
  }

  function refreshQueue() {
    const cur = c.currentActivity;
    const curId = cur ? cur.id : null;

    if (curId !== _lastActivityId) {
      if (_lastActivityId !== null && curChip.style.display !== 'none') {
        triggerDoneAnimation(curChip);
      }
      _lastActivityId = curId;
      if (curId !== null) {
        const lbl = ACTIVITY_LABELS[curId];
        curChip.dataset.emoji = lbl ? lbl.emoji : curId;
        curChip.style.display = '';
        curChip.classList.remove('rc-queue-chip--entering');
        void curChip.offsetWidth; // reflow to restart animation
        curChip.classList.add('rc-queue-chip--entering');
      } else {
        curChip.style.display = 'none';
      }
    }

    if (cur) {
      const now = performance.now();
      let pct = 0;
      if (c._actWaitStart && c._actWaitEnd) {
        const doing = Math.min(1, (now - c._actWaitStart) / (c._actWaitEnd - c._actWaitStart));
        pct = 50 + doing * 50;
      } else if (c.state === 'moving') {
        pct = 5 + 40 * (0.5 + 0.5 * Math.sin(now / 400));
      }
      curChip.style.setProperty('--progress', `${pct.toFixed(1)}%`);
    }

    const existing = float.querySelectorAll('.rc-queue-chip:not(.rc-queue-chip--current)');
    if (existing.length !== c.activityQueue.length) {
      existing.forEach(el => el.remove());
      c.activityQueue.forEach((act, idx) => {
        const chip = document.createElement('span');
        chip.className = 'rc-queue-chip rc-queue-chip--queued';
        const lbl = ACTIVITY_LABELS[act.id];
        chip.textContent = lbl ? lbl.emoji : act.id;
        chip.title = (lbl ? lbl.label : act.id) + ' — click to remove';
        chip.addEventListener('click', e => {
          e.stopPropagation();
          c.activityQueue.splice(idx, 1);
          refreshQueue();
        });
        float.appendChild(chip);
      });
    }
  }
  refreshQueue();

  residentsGrid.appendChild(float);

  let _rafId = null;
  function startRefreshLoop() {
    function loop() { refreshQueue(); _rafId = requestAnimationFrame(loop); }
    _rafId = requestAnimationFrame(loop);
  }
  function stopRefreshLoop() {
    if (_rafId) { cancelAnimationFrame(_rafId); _rafId = null; }
  }
  const _obs = new MutationObserver(() => {
    if (residentsOverlay.classList.contains('active')) startRefreshLoop();
    else stopRefreshLoop();
  });
  _obs.observe(residentsOverlay, { attributes: true, attributeFilter: ['class'] });
  if (residentsOverlay.classList.contains('active')) startRefreshLoop();
}

// ── RESIDENT AVATARS ON MAP ───────────────────────────────────
const residentsGrp = document.getElementById('residents-group');

function renderResidents(){
  residentsGrp.innerHTML = '';
  if (typeof renderCharacterParts === 'function') renderCharacterParts();
}

// ── CHARACTER OVERVIEW ────────────────────────────────────────
const residentsOverlay = document.getElementById('residents-overlay');
const residentsGrid    = document.getElementById('residents-grid');

const CORNER_ORDER = ['tl', 'tr', 'bl', 'br'];

function buildResidentsGrid() {
  residentsGrid.innerHTML = '';
  const rooms = ROOMS.filter(r => r.emoji && r.resident !== '—');
  rooms.forEach((room, idx) => {
    const card = document.createElement('div');
    card.className = 'rc-card';
    card.dataset.corner = CORNER_ORDER[idx] || 'tl';

    const avatar = room.photo
      ? `<img class="rc-photo-sm rc-stalkable" src="${room.photo}" alt="${room.resident}" title="Folgen">`
      : `<span class="rc-emoji-sm rc-stalkable" title="Folgen">${room.emoji}</span>`;

    card.innerHTML = `<div class="rc-head">${avatar}<span class="rc-name">${room.resident}</span></div>`;
    card.querySelector('.rc-stalkable').addEventListener('click', e => {
      e.stopPropagation();
      if (typeof startStalk === 'function') startStalk(room.id);
      document.getElementById('residents-overlay').classList.remove('active');
    });

    buildQueueSection(room, card, CORNER_ORDER[idx] || 'tl');
    residentsGrid.appendChild(card);
  });
}

document.getElementById('residents-btn').addEventListener('click', () => {
  if (residentsOverlay.classList.contains('active')) {
    residentsOverlay.classList.remove('active');
  } else {
    buildResidentsGrid();
    residentsOverlay.classList.add('active');
  }
});

// ── ACTIVITY LABELS ───────────────────────────────────────────
const ACTIVITY_LABELS = {
  coffee:   { emoji: '☕', label: 'Kaffee holen' },
  fridge:   { emoji: '🥤', label: 'Kühlschrank' },
  tv:       { emoji: '📺', label: 'Fernsehen' },
  bathroom: { emoji: '🚿', label: 'Duschen' },
  sleep:    { emoji: '💤', label: 'Schlafen' },
  desk:     { emoji: '💻', label: 'Am Schreibtisch' },
  phone:    { emoji: '📱', label: 'Auf der Couch' },
  dance:    { emoji: '💃', label: 'Tanzen' },
};

function activityDisplayName(act) {
  const l = ACTIVITY_LABELS[act.id];
  return l ? `${l.emoji} ${l.label}` : act.id;
}

function findBehaviorChar(roomId) {
  if (!window.behaviorCharacters) return null;
  return window.behaviorCharacters.find(c => c.def.homeRoom === roomId) || null;
}

function buildQueueSection(room, card) {
  const c = findBehaviorChar(room.id);
  if (!c) return;

  const avail = window.getCharActivities ? window.getCharActivities(room.id) : [];

  const section = document.createElement('div');
  section.className = 'rc-act-section';

  const btnRow = document.createElement('div');
  btnRow.className = 'rc-act-btn-row';

  const queueList = document.createElement('div');
  queueList.className = 'rc-queue-list';

  // Current-activity chip — shows a progress bar, click to cancel
  const curChip = document.createElement('span');
  curChip.className = 'rc-queue-chip rc-queue-chip--current';
  curChip.style.display = 'none';
  curChip.title = 'click to cancel';
  curChip.addEventListener('click', e => {
    e.stopPropagation();
    if (window.cancelCharActivity) window.cancelCharActivity(room.id);
  });
  queueList.appendChild(curChip);

  function refreshQueue() {
    // Update current-activity chip
    const cur = c.currentActivity;
    if (cur) {
      const lbl = ACTIVITY_LABELS[cur.id];
      curChip.dataset.emoji = lbl ? lbl.emoji : cur.id;
      curChip.style.display = '';

      const now = performance.now();
      let pct = 0;
      if (c._actWaitStart && c._actWaitEnd) {
        // Doing phase: fill from 50→100%
        const doing = Math.min(1, (now - c._actWaitStart) / (c._actWaitEnd - c._actWaitStart));
        pct = 50 + doing * 50;
      } else if (c.state === 'moving') {
        // Walking phase: pulse between 5–45%
        pct = 5 + 40 * (0.5 + 0.5 * Math.sin(now / 400));
      }
      curChip.style.setProperty('--progress', `${pct.toFixed(1)}%`);
    } else {
      curChip.style.display = 'none';
    }

    // Queue chips — rebuild only if count changed (avoids flicker)
    const existing = queueList.querySelectorAll('.rc-queue-chip:not(.rc-queue-chip--current)');
    if (existing.length !== c.activityQueue.length) {
      existing.forEach(el => el.remove());
      c.activityQueue.forEach((act, idx) => {
        const chip = document.createElement('span');
        chip.className = 'rc-queue-chip';
        const lbl = ACTIVITY_LABELS[act.id];
        chip.textContent = lbl ? lbl.emoji : act.id;
        chip.title = (lbl ? lbl.label : act.id) + ' — click to remove';
        chip.addEventListener('click', e => {
          e.stopPropagation();
          c.activityQueue.splice(idx, 1);
          refreshQueue();
        });
        queueList.appendChild(chip);
      });
    }
  }
  refreshQueue();

  // Live update loop while overlay is open
  let _rafId = null;
  function startRefreshLoop() {
    function loop() {
      refreshQueue();
      _rafId = requestAnimationFrame(loop);
    }
    _rafId = requestAnimationFrame(loop);
  }
  function stopRefreshLoop() {
    if (_rafId) { cancelAnimationFrame(_rafId); _rafId = null; }
  }
  // Attach to overlay visibility
  const _obs = new MutationObserver(() => {
    if (residentsOverlay.classList.contains('active')) startRefreshLoop();
    else stopRefreshLoop();
  });
  _obs.observe(residentsOverlay, { attributes: true, attributeFilter: ['class'] });
  if (residentsOverlay.classList.contains('active')) startRefreshLoop();

  // Activity buttons — normal ones queue, sleep (💤) teleports immediately
  avail.forEach(act => {
    const lbl = ACTIVITY_LABELS[act.id];
    const btn = document.createElement('button');
    btn.className = 'rc-act-emoji-btn';
    btn.textContent = lbl ? lbl.emoji : act.id;
    btn.title = lbl ? lbl.label : act.id;
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (act.isSleep) {
        // teleport immediately, queue untouched
        if (window.teleportCharHome) window.teleportCharHome(room.id);
      } else {
        c.activityQueue.push(act);
        if (c.state === 'idle') c.nextActivity = Math.min(c.nextActivity, performance.now() + 800);
        refreshQueue();
      }
    });
    btnRow.appendChild(btn);
  });

  section.appendChild(btnRow);
  section.appendChild(queueList);
  card.appendChild(section);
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
      ? `<img class="rc-photo-sm" src="${room.photo}" alt="${room.resident}">`
      : `<span class="rc-emoji-sm">${room.emoji}</span>`;

    card.innerHTML = `<div class="rc-head">${avatar}<span class="rc-name">${room.resident}</span></div>`;

    buildQueueSection(room, card);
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

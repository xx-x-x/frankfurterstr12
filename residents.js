// ── ACTIVITY LABELS ───────────────────────────────────────────
const ACTIVITY_LABELS = {
  coffee:   { emoji: '☕', label: 'Kaffee holen' },
  fridge:   { emoji: '🥤', label: 'Kühlschrank' },
  tv:       { emoji: '📺', label: 'Fernsehen' },
  bathroom: { emoji: '🚿', label: 'Duschen' },
  sleep:    { emoji: '💤', label: 'Schlafen' },
  desk:     { emoji: '💻', label: 'Am Schreibtisch' },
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

  // current activity status
  const statusRow = document.createElement('div');
  statusRow.className = 'rc-act-status';
  function refreshStatus() {
    const cur = c.currentActivity;
    const isIdle = c.state === 'idle';
    statusRow.innerHTML = cur
      ? `<span class="rc-act-dot busy"></span><span class="rc-act-now">${activityDisplayName(cur)}</span>`
      : `<span class="rc-act-dot idle"></span><span class="rc-act-now">wartet…</span>`;
  }
  refreshStatus();

  // queue list
  const queueList = document.createElement('div');
  queueList.className = 'rc-queue-list';
  function refreshQueue() {
    queueList.innerHTML = '';
    c.activityQueue.forEach((act, idx) => {
      const item = document.createElement('div');
      item.className = 'rc-queue-item';
      item.innerHTML = `<span class="rc-queue-num">${idx + 1}</span><span class="rc-queue-name">${activityDisplayName(act)}</span><button class="rc-queue-rm" data-idx="${idx}">✕</button>`;
      item.querySelector('.rc-queue-rm').addEventListener('click', e => {
        e.stopPropagation();
        c.activityQueue.splice(idx, 1);
        refreshQueue();
      });
      queueList.appendChild(item);
    });
  }
  refreshQueue();

  // add row
  const addRow = document.createElement('div');
  addRow.className = 'rc-act-add-row';
  const sel = document.createElement('select');
  sel.className = 'rc-act-select';
  sel.innerHTML = `<option value="">Aktivität…</option>` +
    avail.map(a => `<option value="${a.id}">${activityDisplayName(a)}</option>`).join('');

  const addBtn = document.createElement('button');
  addBtn.className = 'rc-act-add-btn';
  addBtn.textContent = '+';
  addBtn.addEventListener('click', e => {
    e.stopPropagation();
    const id = sel.value;
    if (!id) return;
    const act = avail.find(a => a.id === id);
    if (!act) return;
    c.activityQueue.push(act);
    // if idle and waiting, make them start sooner
    if (c.state === 'idle') c.nextActivity = Math.min(c.nextActivity, performance.now() + 800);
    sel.value = '';
    refreshQueue();
    refreshStatus();
  });

  addRow.appendChild(sel);
  addRow.appendChild(addBtn);

  section.appendChild(statusRow);
  section.appendChild(queueList);
  section.appendChild(addRow);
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

function buildResidentsGrid(){
  residentsGrid.innerHTML = '';
  ROOMS.filter(r => r.emoji && r.resident !== '—').forEach(room => {
    const card = document.createElement('div');
    card.className = 'rc-card';

    const avatar = room.photo
      ? `<img class="rc-photo" src="${room.photo}" alt="${room.resident}">`
      : `<div class="rc-emoji">${room.emoji}</div>`;

    const tagsHtml = (room.tags || [])
      .map(t => `<span class="rc-tag">${t}</span>`).join('');

    const linksHtml = room.links ? Object.entries(room.links).map(([type, url]) =>
      `<a class="rc-link rc-link-${type}" href="${url}" target="_blank" rel="noopener">
        ${ type === 'soundcloud' ? '☁ SoundCloud' : url }
      </a>`
    ).join('') : '';

    card.innerHTML = `
      ${avatar}
      <div class="rc-name">${room.resident}</div>
      <div class="rc-room">Zimmer ${room.num}</div>
      ${tagsHtml ? `<div class="rc-tags">${tagsHtml}</div>` : ''}
      ${linksHtml ? `<div class="rc-links">${linksHtml}</div>` : ''}
    `;

    buildQueueSection(room, card);

    // navigate on card click (but not link clicks or activity controls)
    card.addEventListener('click', e => {
      if (e.target.closest('.rc-link')) return;
      if (e.target.closest('.rc-act-section')) return;
      residentsOverlay.classList.remove('active');
      const c = centroid(room.points);
      const mapW = document.getElementById('map').offsetWidth  || 1400;
      const mapH = document.getElementById('map').offsetHeight || 930;
      posX = (mapW/2 - c.x) * scale;
      posY = (mapH/2 - c.y) * scale;
      applyTransform(true);
      setTimeout(() => openRoom(room), 350);
    });
    residentsGrid.appendChild(card);
  });
}

document.getElementById('residents-btn').addEventListener('click', () => {
  buildResidentsGrid();
  residentsOverlay.classList.add('active');
  focus.classList.remove('active');
});

document.getElementById('residents-close').addEventListener('click', () => {
  residentsOverlay.classList.remove('active');
});

residentsOverlay.addEventListener('click', e => {
  if (e.target === residentsOverlay) residentsOverlay.classList.remove('active');
});

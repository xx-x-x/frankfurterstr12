// ── CLEANING MODE ─────────────────────────────────────────────

const CLEAN_TASKS = [
  { id: 'bad',    label: 'Bad',              icon: '🛁' },
  { id: 'kueche', label: 'Küche',            icon: '🍳' },
  { id: 'dusche', label: 'Dusche/C',         icon: '🚿' },
  { id: 'flur',   label: 'Flur/Wohnzimmer', icon: '🚪' },
];

function getWeekKey() {
  const d = new Date();
  // ISO week: Monday = day 1
  const day = d.getDay() || 7;
  d.setDate(d.getDate() + 4 - day);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `clean-${d.getFullYear()}-W${week}`;
}

function loadCleanState() {
  const raw = localStorage.getItem(getWeekKey());
  return raw ? JSON.parse(raw) : {};
}

function saveCleanState(state) {
  localStorage.setItem(getWeekKey(), JSON.stringify(state));
}

function getResidents() {
  return ROOMS
    .filter(r => r.resident && r.resident !== '—' && r.emoji)
    .map(r => ({ name: r.resident, emoji: r.emoji }));
}

// ── OVERLAY ───────────────────────────────────────────────────

const cleanOverlay  = document.getElementById('clean-overlay');
const cleanBtn      = document.getElementById('clean-btn');
const cleanClose    = document.getElementById('clean-close');
const cleanReset    = document.getElementById('clean-reset');
const cleanGrid     = document.getElementById('clean-grid');
const pickerOverlay = document.getElementById('clean-picker');
const pickerGrid    = document.getElementById('picker-grid');
const pickerCancel  = document.getElementById('picker-cancel');

let pickerTargetId = null;

function renderCleanGrid() {
  const state = loadCleanState();
  cleanGrid.innerHTML = '';
  CLEAN_TASKS.forEach(task => {
    const assigned = state[task.id];
    const card = document.createElement('div');
    card.className = 'cc-card' + (assigned ? ' cc-done' : '');

    card.innerHTML = `
      <div class="cc-icon">${task.icon}</div>
      <div class="cc-label">${task.label}</div>
      <div class="cc-who">${assigned ? assigned.emoji + ' ' + assigned.name : '—'}</div>
      ${!assigned ? `<button class="cc-claim-btn" data-id="${task.id}">Eintragen</button>` : `<button class="cc-unclaim-btn" data-id="${task.id}">Freigeben</button>`}
    `;
    cleanGrid.appendChild(card);
  });

  cleanGrid.querySelectorAll('.cc-claim-btn').forEach(btn => {
    btn.addEventListener('click', () => openPicker(btn.dataset.id));
  });
  cleanGrid.querySelectorAll('.cc-unclaim-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const state = loadCleanState();
      delete state[btn.dataset.id];
      saveCleanState(state);
      renderCleanGrid();
      renderCleanBadges();
    });
  });
}

function openPicker(taskId) {
  pickerTargetId = taskId;
  const residents = getResidents();
  pickerGrid.innerHTML = '';
  residents.forEach(r => {
    const btn = document.createElement('button');
    btn.className = 'picker-person';
    btn.innerHTML = `<span class="pp-emoji">${r.emoji}</span><span class="pp-name">${r.name}</span>`;
    btn.addEventListener('click', () => {
      const state = loadCleanState();
      state[pickerTargetId] = { name: r.name, emoji: r.emoji };
      saveCleanState(state);
      pickerOverlay.classList.remove('active');
      renderCleanGrid();
      renderCleanBadges();
    });
    pickerGrid.appendChild(btn);
  });
  pickerOverlay.classList.add('active');
}

function renderWeekLabel() {
  const d = new Date();
  const day = d.getDay() || 7;
  const mon = new Date(d); mon.setDate(d.getDate() - day + 1);
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  const fmt = d2 => d2.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
  document.getElementById('clean-week').textContent = `KW ${getWeekKey().split('W')[1]} · ${fmt(mon)} – ${fmt(sun)}`;
}

cleanBtn.addEventListener('click', () => {
  renderWeekLabel();
  renderCleanGrid();
  cleanOverlay.classList.add('active');
  focus.classList.remove('active');
});

cleanClose.addEventListener('click', () => cleanOverlay.classList.remove('active'));

cleanOverlay.addEventListener('click', e => {
  if (e.target === cleanOverlay) cleanOverlay.classList.remove('active');
});

cleanReset.addEventListener('click', () => {
  if (confirm('Putzplan für diese Woche zurücksetzen?')) {
    localStorage.removeItem(getWeekKey());
    renderCleanGrid();
    renderCleanBadges();
  }
});

pickerCancel.addEventListener('click', () => pickerOverlay.classList.remove('active'));
pickerOverlay.addEventListener('click', e => {
  if (e.target === pickerOverlay) pickerOverlay.classList.remove('active');
});

// ── MAP BADGES ────────────────────────────────────────────────
// Shows assigned emoji in the Flur room on the map.
// Matches by room name containing "Flur" or "Wohnzimmer" (case-insensitive).

const cleanBadgesGrp = document.createElementNS('http://www.w3.org/2000/svg', 'g');
cleanBadgesGrp.id = 'clean-badges-group';
document.getElementById('room-svg').appendChild(cleanBadgesGrp);

const TASK_ROOM_KEYWORDS = {
  bad:    ['bad'],
  kueche: ['küche', 'kueche', 'kche'],
  dusche: ['dusche'],
  flur:   ['flur', 'wohnzimmer', 'wohnz'],
};

function roomMatchesTask(room, taskId) {
  const name = (room.name || '').toLowerCase();
  return TASK_ROOM_KEYWORDS[taskId].some(kw => name.includes(kw));
}

function renderCleanBadges() {
  cleanBadgesGrp.innerHTML = '';
  const state = loadCleanState();
  if (Object.keys(state).length === 0) return;

  CLEAN_TASKS.forEach(task => {
    const assigned = state[task.id];
    if (!assigned) return;

    const room = ROOMS.find(r => roomMatchesTask(r, task.id) && r.points.length >= 3);
    if (!room) return;

    const c = centroid(room.points);
    const off = room.labelOffset || { x: 0, y: 0 };
    const cx = c.x + off.x + 18;
    const cy = c.y + off.y + 18;

    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.classList.add('clean-badge');

    const bubble = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    bubble.setAttribute('cx', cx); bubble.setAttribute('cy', cy);
    bubble.setAttribute('r', '11');
    bubble.classList.add('clean-bubble');
    g.appendChild(bubble);

    const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    txt.setAttribute('x', cx); txt.setAttribute('y', cy + 4);
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('font-size', '12');
    txt.setAttribute('pointer-events', 'none');
    txt.textContent = assigned.emoji;
    g.appendChild(txt);

    cleanBadgesGrp.appendChild(g);
  });
}

// ── STATIC BROOM MARKER ───────────────────────────────────────
// Permanent 🧹 in Dusche/WC, left behind the door.
function renderBroomMarker() {
  const room = ROOMS.find(r => (r.name || '').toLowerCase().includes('dusche'));
  if (!room || room.points.length < 3) return;

  const minX = Math.min(...room.points.map(p => p.x));
  const minY = Math.min(...room.points.map(p => p.y));
  const maxY = Math.max(...room.points.map(p => p.y));
  const bx = minX + 10;
  const by = minY + (maxY - minY) * 0.35;

  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.style.cursor = 'pointer';
  g.style.pointerEvents = 'all';
  g.addEventListener('click', () => { if (!configMode && !dragMoved) openRoom(room); });

  // invisible hit area
  const hit = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  hit.setAttribute('x', bx - 4);
  hit.setAttribute('y', by - 20);
  hit.setAttribute('width', '28');
  hit.setAttribute('height', '28');
  hit.setAttribute('fill', 'transparent');
  g.appendChild(hit);

  const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  txt.setAttribute('x', bx);
  txt.setAttribute('y', by);
  txt.setAttribute('font-size', '22');
  txt.setAttribute('pointer-events', 'none');
  txt.setAttribute('opacity', '0.75');
  txt.textContent = '🧹';
  g.appendChild(txt);

  cleanBadgesGrp.appendChild(g);
}

// initial badge render
renderCleanBadges();
renderBroomMarker();

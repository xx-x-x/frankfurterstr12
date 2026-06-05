// ── STATE ─────────────────────────────────────────────────────
// viewBox state: vbX/vbY = top-left corner in SVG coords, zoom = CSS-px per SVG-unit
let vbX = 0, vbY = 0, zoom = 1;
let dragging = false, dragMoved = false, startX, startY, startVbX, startVbY;
let configMode = false;

const map   = document.getElementById('map');
const wrap  = document.getElementById('map-wrap');
const svg   = document.getElementById('room-svg');
const hint  = { classList: { add: () => {} } }; // removed from HTML
const focus = document.getElementById('room-focus');
const cfgBtn = document.getElementById('config-btn');
const panel  = document.getElementById('config-panel');

// ── SVG HELPERS ───────────────────────────────────────────────
function ns(tag){ return document.createElementNS('http://www.w3.org/2000/svg', tag); }
function ptStr(pts){ return pts.map(p => p.x + ',' + p.y).join(' '); }
function centroid(pts){
  return { x: Math.round(pts.reduce((a,p) => a+p.x, 0) / pts.length),
           y: Math.round(pts.reduce((a,p) => a+p.y, 0) / pts.length) };
}
function dist(a, b){ return Math.sqrt((a.x-b.x)**2 + (a.y-b.y)**2); }

// ── TRANSFORM ─────────────────────────────────────────────────
function applyTransform(){
  const vw = window.innerWidth, vh = window.innerHeight;
  svg.setAttribute('viewBox', `${vbX} ${vbY} ${vw / zoom} ${vh / zoom}`);
}

function fitRoomsInView(){
  const allPts = ROOMS.flatMap(r => r.points);
  const minX = Math.min(...allPts.map(p => p.x));
  const maxX = Math.max(...allPts.map(p => p.x));
  const minY = Math.min(...allPts.map(p => p.y));
  const maxY = Math.max(...allPts.map(p => p.y));
  const margin = 80;
  const vw = window.innerWidth, vh = window.innerHeight;
  zoom = Math.min((vw - margin * 2) / (maxX - minX), (vh - margin * 2) / (maxY - minY));
  vbX = (minX + maxX) / 2 - vw / (2 * zoom);
  vbY = (minY + maxY) / 2 - vh / (2 * zoom);
  applyTransform();
}

// Animate viewBox from current state to target — gentle ease-out
let _viewboxAnimRaf = null;
function animateToViewBox(toVbX, toVbY, toZoom, duration){
  if (_viewboxAnimRaf) { cancelAnimationFrame(_viewboxAnimRaf); _viewboxAnimRaf = null; }
  const fromVbX = vbX, fromVbY = vbY, fromZoom = zoom;
  const start = performance.now();
  // smooth ease-in-out cubic — feels direct, no harsh acceleration
  function ease(t){ return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2; }
  function frame(now){
    const t = Math.min(1, (now - start) / duration);
    const e = ease(t);
    zoom = fromZoom + (toZoom - fromZoom) * e;
    vbX  = fromVbX + (toVbX - fromVbX) * e;
    vbY  = fromVbY + (toVbY - fromVbY) * e;
    applyTransform();
    if (t < 1) _viewboxAnimRaf = requestAnimationFrame(frame);
    else _viewboxAnimRaf = null;
  }
  _viewboxAnimRaf = requestAnimationFrame(frame);
}
// Silently kill all running animation loops — does NOT start any new animation.
// Call this on user interaction (drag/wheel) to hand back full control.
function cancelAllAnimations(){
  if (_viewboxAnimRaf){ cancelAnimationFrame(_viewboxAnimRaf); _viewboxAnimRaf = null; }
  // Kill thief stalk without triggering the zoom-to-apartment animation
  _thiefStalkActive = false;
  if (_thiefStalkRaf){ cancelAnimationFrame(_thiefStalkRaf); _thiefStalkRaf = null; }
  // Kill resident stalk
  if (typeof stalkRaf !== 'undefined' && stalkRaf){ cancelAnimationFrame(stalkRaf); stalkRaf = null; }
  if (typeof stalkTarget !== 'undefined') stalkTarget = null;
}

applyTransform();
function applyConfig(cfg) {
  if (!cfg) return;
  // ROOMS: merge geometry + metadata into existing ROOMS array
  if (Array.isArray(cfg.ROOMS)) {
    cfg.ROOMS.forEach(src => {
      const r = ROOMS.find(r => r.id === src.id);
      if (r) Object.assign(r, src);
      else ROOMS.push(src);
    });
  }
  if (Array.isArray(cfg.DOORS))   { DOORS.length = 0;   cfg.DOORS.forEach(d => DOORS.push(d)); }
  if (Array.isArray(cfg.WINDOWS)) { WINDOWS.length = 0; cfg.WINDOWS.forEach(w => WINDOWS.push(w)); }
  if (Array.isArray(cfg.FURNITURE)) { FURNITURE.length = 0; cfg.FURNITURE.forEach(f => FURNITURE.push(f)); }
  if (cfg.CHARACTER_PARTS && typeof cfg.CHARACTER_PARTS === 'object') {
    Object.keys(CHARACTER_PARTS).forEach(k => delete CHARACTER_PARTS[k]);
    Object.assign(CHARACTER_PARTS, cfg.CHARACTER_PARTS);
    saveCharacterParts();
  }
}

window.addEventListener('load', () => {
  document.getElementById('grundriss-img').setAttribute('href', GRUNDRISS_IMG);
  svg.style.opacity = '0'; // hide until config is ready

  const vw = window.innerWidth, vh = window.innerHeight;

  // Compute fit target once so we can start near it
  function computeFit(){
    const allPts = ROOMS.flatMap(r => r.points);
    const minX = Math.min(...allPts.map(p => p.x));
    const maxX = Math.max(...allPts.map(p => p.x));
    const minY = Math.min(...allPts.map(p => p.y));
    const maxY = Math.max(...allPts.map(p => p.y));
    const margin = 80;
    const z = Math.min((vw - margin * 2) / (maxX - minX), (vh - margin * 2) / (maxY - minY));
    return { z, x: (minX + maxX) / 2 - vw / (2 * z), y: (minY + maxY) / 2 - vh / (2 * z) };
  }

  const doStart = () => {
    renderAll();
    // Start already zoomed in on the thief (garage area)
    const THIEF_SVG_X = 736, THIEF_SVG_Y = 685;
    zoom = THIEF_STALK_ZOOM;
    vbX = THIEF_SVG_X - vw / (2 * zoom);
    vbY = THIEF_SVG_Y - vh / (2 * zoom);
    applyTransform();
    // SVG stays hidden — outside.js reveals it once the ninja is in the DOM
  };

  // Load config file if present, then start
  fetch('frankfurterstr12-config.json')
    .then(r => r.ok ? r.json() : null)
    .then(cfg => { applyConfig(cfg); doStart(); })
    .catch(() => doStart());
});

// ── STALK MODE (follow bike thief) ────────────────────────────
const THIEF_STALK_ZOOM = 4.5;
let _thiefStalkActive = false;
let _thiefStalkRaf    = null;

window.startThiefStalk = function() {
  _thiefStalkActive = true;
  // Already zoomed in — start follow loop immediately, no zoom animation
  function follow() {
    if (!_thiefStalkActive) return;
    const p2 = window._getThiefPos && window._getThiefPos();
    if (!p2) { _thiefStalkRaf = requestAnimationFrame(follow); return; }
    const vw2 = window.innerWidth, vh2 = window.innerHeight;
    vbX += (p2.x - vw2 / (2 * THIEF_STALK_ZOOM) - vbX) * 0.03;
    vbY += (p2.y - vh2 / (2 * THIEF_STALK_ZOOM) - vbY) * 0.03;
    applyTransform();
    _thiefStalkRaf = requestAnimationFrame(follow);
  }
  if (_thiefStalkActive) _thiefStalkRaf = requestAnimationFrame(follow);
};

window.stopThiefStalk = function() {
  _thiefStalkActive = false;
  if (_thiefStalkRaf) { cancelAnimationFrame(_thiefStalkRaf); _thiefStalkRaf = null; }
  // Animate back to fit-apartment view
  const allPts = ROOMS.filter(r => r.points && r.points.length >= 3).flatMap(r => r.points);
  if (!allPts.length) return;
  const vw = window.innerWidth, vh = window.innerHeight;
  const minX = Math.min(...allPts.map(p => p.x)), maxX = Math.max(...allPts.map(p => p.x));
  const minY = Math.min(...allPts.map(p => p.y)), maxY = Math.max(...allPts.map(p => p.y));
  const z = Math.min((vw - 160) / (maxX - minX), (vh - 160) / (maxY - minY));
  animateToViewBox((minX + maxX) / 2 - vw / (2 * z), (minY + maxY) / 2 - vh / (2 * z), z, 3200);
};

// ── COORDS ────────────────────────────────────────────────────
function clientToSVG(cx, cy){
  return { x: Math.round(vbX + cx / zoom), y: Math.round(vbY + cy / zoom) };
}

// ── RENDER ────────────────────────────────────────────────────
function renderAll(){ renderRooms(); renderDoors(); renderWindows(); renderFurniture(); renderResidents(); renderEditPoints(); }

// ── MAP DRAG ──────────────────────────────────────────────────
wrap.addEventListener('mousedown', e => {
  if (configMode) return;
  cancelAllAnimations();
  dragging = true; dragMoved = false;
  startX = e.clientX; startY = e.clientY;
  startVbX = vbX; startVbY = vbY;
  document.body.className = (nightMode ? 'night ' : '') + 'grabbing';
});
window.addEventListener('mousemove', e => {
  if (!dragging) return;
  vbX = startVbX - (e.clientX - startX) / zoom;
  vbY = startVbY - (e.clientY - startY) / zoom;
  dragMoved = true; applyTransform();
});
window.addEventListener('mouseup', () => {
  if (dragging){ dragging = false; document.body.className = (nightMode ? 'night ' : '') + (configMode ? 'crosshair' : 'grab'); }
});

wrap.addEventListener('touchstart', e => {
  if (configMode) return;
  cancelAllAnimations();
  const t = e.touches[0]; dragging = true;
  startX = t.clientX; startY = t.clientY;
  startVbX = vbX; startVbY = vbY;
}, { passive: true });
window.addEventListener('touchmove', e => {
  if (!dragging) return;
  const t = e.touches[0];
  vbX = startVbX - (t.clientX - startX) / zoom;
  vbY = startVbY - (t.clientY - startY) / zoom;
  applyTransform();
}, { passive: true });
window.addEventListener('touchend', () => { dragging = false; });

wrap.addEventListener('wheel', e => {
  e.preventDefault();
  cancelAllAnimations();
  const oldZoom = zoom;
  const factor = e.deltaY > 0 ? 0.9 : 1.1;
  zoom = Math.min(40, Math.max(0.1, zoom * factor));
  // zoom toward cursor: keep SVG point under cursor fixed
  const svgX = vbX + e.clientX / oldZoom;
  const svgY = vbY + e.clientY / oldZoom;
  vbX = svgX - e.clientX / zoom;
  vbY = svgY - e.clientY / zoom;
  applyTransform();
}, { passive: false });
document.getElementById('btn-zoom-in').onclick  = () => { zoom = Math.min(40, zoom * 1.2); applyTransform(); };
document.getElementById('btn-zoom-out').onclick = () => { zoom = Math.max(0.1, zoom / 1.2); applyTransform(); };

// ── STALK MODE ────────────────────────────────────────────────
let stalkTarget = null; // behaviorCharacters entry being followed
let stalkRaf = null;

function startStalk(homeRoom){
  const chars = window.behaviorCharacters || [];
  const c = chars.find(ch => ch.def.homeRoom === homeRoom);
  if (!c) return;
  stalkTarget = c;
  focus.classList.remove('active');
  if (stalkRaf) cancelAnimationFrame(stalkRaf);
  const STALK_ZOOM = 4.5;
  const vw = window.innerWidth, vh = window.innerHeight;
  const tx = c.pos.x - vw / (2 * STALK_ZOOM);
  const ty = c.pos.y - vh / (2 * STALK_ZOOM);
  // Use same ease-in animation as the init zoom to get to the character
  animateToViewBox(tx, ty, STALK_ZOOM, 2800);
  // After animation settles, switch to gentle continuous tracking
  setTimeout(() => {
    function follow(){
      if (!stalkTarget) return;
      const vw = window.innerWidth, vh = window.innerHeight;
      const tx = stalkTarget.pos.x - vw / (2 * STALK_ZOOM);
      const ty = stalkTarget.pos.y - vh / (2 * STALK_ZOOM);
      vbX += (tx - vbX) * 0.015;
      vbY += (ty - vbY) * 0.015;
      applyTransform();
      stalkRaf = requestAnimationFrame(follow);
    }
    if (stalkTarget) stalkRaf = requestAnimationFrame(follow);
  }, 2800);
}

function stopStalk(){
  stalkTarget = null;
  if (stalkRaf){ cancelAnimationFrame(stalkRaf); stalkRaf = null; }
}

// Cancel stalk on manual interaction
wrap.addEventListener('mousedown', () => stopStalk(), { capture: true });
wrap.addEventListener('wheel', () => stopStalk(), { capture: true });

// ── ROOM CARD ─────────────────────────────────────────────────
function openRoom(room){
  if (configMode) return;

  const hasResident = room.resident && room.resident !== '—';
  const profile = document.getElementById('fc-profile');
  const plain   = document.getElementById('fc-plain');

  if (hasResident) {
    profile.style.display = '';
    plain.style.display   = 'none';

    // avatar: photo or emoji — click to enter stalk mode
    const avatarEl = document.getElementById('fc-avatar');
    if (room.photo) {
      avatarEl.innerHTML = `<img class="fc-photo fc-stalkable" src="${room.photo}" alt="${room.resident}" title="Folgen">`;
    } else {
      avatarEl.innerHTML = `<span class="fc-emoji-big fc-stalkable" title="Folgen">${room.emoji}</span>`;
    }
    avatarEl.querySelector('.fc-stalkable').onclick = () => startStalk(room.id);

    document.getElementById('fc-resident-name').textContent = room.resident;

    // meta: room + area
    const metaParts = [];
    if (room.num !== '—') metaParts.push('Zimmer ' + room.num);
    if (room.area && room.area !== '—') metaParts.push(room.area);
    document.getElementById('fc-meta').textContent = metaParts.join(' · ');

    // tags
    const tagsEl = document.getElementById('fc-tags');
    if (room.tags && room.tags.length) {
      tagsEl.innerHTML = room.tags.map(t => `<span class="fc-tag">${t}</span>`).join('');
      tagsEl.style.display = '';
    } else { tagsEl.style.display = 'none'; }

    // links — rendered as small emoji icons, absolutely positioned
    const linksEl = document.getElementById('fc-links');
    if (room.links) {
      linksEl.innerHTML = Object.entries(room.links).map(([type, url]) =>
        `<a class="fc-link-icon fc-link-${type}" href="${url}" target="_blank" rel="noopener" title="${type}">${
          type === 'soundcloud' ? '&#x2601;&#xFE0E;' : '&#x1F517;'
        }</a>`
      ).join('');
      linksEl.style.display = '';
    } else { linksEl.style.display = 'none'; }

    // lore
    const loreEl = document.getElementById('fc-lore');
    loreEl.textContent = room.lore || '';
    loreEl.style.display = room.lore ? '' : 'none';

  } else {
    profile.style.display = 'none';
    plain.style.display   = '';
    document.getElementById('fc-num').textContent  = room.num !== '—' ? 'Zimmer ' + room.num : room.name;
    document.getElementById('fc-name').textContent = room.name;
    document.getElementById('fc-area').textContent = room.area !== '—' ? room.area : '';
    const loreEl = document.getElementById('fc-lore-plain');
    if (loreEl) { loreEl.textContent = room.lore || ''; loreEl.style.display = room.lore ? '' : 'none'; }
  }

  focus.classList.add('active');
  hint.classList.add('hidden');
}
document.getElementById('close-btn').onclick = () => focus.classList.remove('active');

// ── NIGHT MODE ────────────────────────────────────────────────
let nightMode = false;
document.getElementById('night-btn').addEventListener('click', () => {
  nightMode = !nightMode;
  document.getElementById('night-btn').classList.toggle('active', nightMode);
  const cursorClass = configMode ? 'crosshair' : 'grab';
  document.body.className = (nightMode ? 'night ' : '') + cursorClass;
});

// ── CONFIG TOGGLE ─────────────────────────────────────────────
cfgBtn.addEventListener('click', () => {
  configMode = !configMode;
  cfgBtn.classList.toggle('active', configMode);
  panel.classList.toggle('visible', configMode);
  svg.classList.toggle('editing', configMode);
  focus.classList.remove('active');
  const night = nightMode ? 'night ' : '';
  if (configMode){
    document.body.className = night + 'crosshair';
    hint.classList.add('hidden');
    onConfigOpen();
  } else {
    document.body.className = night + 'grab';
    onConfigClose();
    renderAll();
  }
});

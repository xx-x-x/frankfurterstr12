// ── CONFIG STATE ──────────────────────────────────────────────
let activeTab = 'rooms';
let activeRoomId = null;
let drawingPoints = [];
let draggingPoint = null;
let doorStep = 0, doorHinge = null, doorClosedEnd = null;
let winStep = 0, winA = null;

const roomsGrp = document.getElementById('rooms-group');
const doorsGrp = document.getElementById('doors-group');
const winsGrp  = document.getElementById('windows-group');
const ptsGrp   = document.getElementById('edit-points-group');
const prevLine = document.getElementById('preview-line');
const prevPoly = document.getElementById('preview-poly');
const doorPreviewArc  = document.getElementById('door-preview-arc');
const doorPreviewLine = document.getElementById('door-preview-line');
const winPreview      = document.getElementById('window-preview');

// called by app.js on config open/close
function onConfigOpen(){ buildRoomList(); setTab('rooms'); }
function onConfigClose(){
  activeRoomId = null; drawingPoints = [];
  prevLine.setAttribute('points',''); prevPoly.setAttribute('points','');
  doorPreviewArc.setAttribute('d','');
  doorStep = 0; doorHinge = null; winStep = 0; winA = null;
}

// ── TABS ──────────────────────────────────────────────────────
function setTab(tab){
  activeTab = tab;
  document.querySelectorAll('.cp-tab').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  ['rooms','doors','windows','furniture','characters'].forEach(t => {
    document.getElementById('panel-' + t).style.display = t === tab ? '' : 'none';
  });
  if (tab === 'characters') buildCharPartsList();
  doorStep = 0; doorHinge = null; doorClosedEnd = null; winStep = 0; winA = null;
  const _dHint = document.getElementById('door-step-hint');
  if (_dHint) _dHint.textContent = '① Click hinge point';
  drawingPoints = [];
  prevLine.setAttribute('points',''); prevPoly.setAttribute('points','');
  doorPreviewArc.setAttribute('d','');
  doorPreviewLine.setAttribute('x1',0); doorPreviewLine.setAttribute('y1',0);
  doorPreviewLine.setAttribute('x2',0); doorPreviewLine.setAttribute('y2',0);
  winPreview.setAttribute('x1',0); winPreview.setAttribute('y1',0);
  winPreview.setAttribute('x2',0); winPreview.setAttribute('y2',0);
  renderEditPoints();
}

document.getElementById('tab-rooms').onclick     = () => setTab('rooms');
document.getElementById('tab-doors').onclick     = () => setTab('doors');
document.getElementById('tab-windows').onclick   = () => setTab('windows');
document.getElementById('tab-furniture').onclick   = () => setTab('furniture');
document.getElementById('tab-characters').onclick  = () => setTab('characters');

// ── DOOR ARC ──────────────────────────────────────────────────
function doorArcPath(hinge, swing){
  const r = dist(hinge, swing);
  const a0 = Math.atan2(swing.y - hinge.y, swing.x - hinge.x);
  const a1 = a0 - Math.PI/2;
  const ex = hinge.x + r * Math.cos(a1);
  const ey = hinge.y + r * Math.sin(a1);
  return `M ${swing.x} ${swing.y} A ${r} ${r} 0 0 0 ${ex} ${ey} L ${hinge.x} ${hinge.y}`;
}

// ── POLYGON INSET ─────────────────────────────────────────────
function shrinkPolygon(pts, d) {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  const sign = area > 0 ? 1 : -1;
  return pts.map((p, i) => {
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    const e1x = p.x - prev.x, e1y = p.y - prev.y;
    const l1 = Math.sqrt(e1x*e1x + e1y*e1y) || 1;
    const n1x = -e1y/l1 * sign, n1y = e1x/l1 * sign;
    const e2x = next.x - p.x, e2y = next.y - p.y;
    const l2 = Math.sqrt(e2x*e2x + e2y*e2y) || 1;
    const n2x = -e2y/l2 * sign, n2y = e2x/l2 * sign;
    const bx = n1x + n2x, by = n1y + n2y;
    const bl = Math.sqrt(bx*bx + by*by) || 1;
    const ux = bx/bl, uy = by/bl;
    const dot = ux*n1x + uy*n1y;
    const miter = Math.abs(dot) < 0.01 ? d : d / dot;
    return { x: p.x + ux * miter, y: p.y + uy * miter };
  });
}

// ── RENDER ROOMS ──────────────────────────────────────────────
function renderRooms(){
  roomsGrp.innerHTML = '';
  let defs = svg.querySelector('defs');
  if (!defs){ defs = ns('defs'); svg.insertBefore(defs, svg.firstChild); }
  Array.from(defs.querySelectorAll('clipPath, pattern[id^="pat-"]')).forEach(n => n.remove());

  ROOMS.forEach(room => {
    if (room.points.length < 3) return;
    const expandedPts = shrinkPolygon(room.points, -4);
    const clipId = 'clip-' + room.id;
    const patId  = 'pat-'  + room.id;

    const clipPath = ns('clipPath'); clipPath.setAttribute('id', clipId);
    const clipPoly = ns('polygon'); clipPoly.setAttribute('points', ptStr(room.points));
    clipPath.appendChild(clipPoly); defs.appendChild(clipPath);

    const pattern = ns('pattern');
    pattern.setAttribute('id', patId);
    pattern.setAttribute('patternUnits', 'userSpaceOnUse');
    pattern.setAttribute('width', '100'); pattern.setAttribute('height', '66');
    const pimg = ns('image');
    pimg.setAttribute('href', FLOOR_IMG);
    pimg.setAttribute('x', '0'); pimg.setAttribute('y', '0');
    pimg.setAttribute('width', '100'); pimg.setAttribute('height', '66');
    pimg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    pattern.appendChild(pimg); defs.appendChild(pattern);

    const g = ns('g');

    // white wall band: fill expanded polygon white, then floor on original
    const wallPoly = ns('polygon');
    wallPoly.setAttribute('points', ptStr(expandedPts));
    wallPoly.setAttribute('fill', 'var(--wall-color)');
    wallPoly.setAttribute('stroke', 'none');
    wallPoly.setAttribute('pointer-events', 'none');
    g.appendChild(wallPoly);

    const fillRect = ns('rect');
    fillRect.setAttribute('x', '0'); fillRect.setAttribute('y', '0');
    fillRect.setAttribute('width', '1400'); fillRect.setAttribute('height', '930');
    fillRect.setAttribute('fill', `url(#${patId})`);
    fillRect.setAttribute('clip-path', `url(#${clipId})`);
    g.appendChild(fillRect);

    const poly = ns('polygon');
    poly.setAttribute('points', ptStr(room.points));
    poly.classList.add('room-poly');
    if (room.id === activeRoomId && configMode) poly.classList.add('selected');
    if (!configMode) poly.addEventListener('click', () => openRoom(room));
    g.appendChild(poly);

    const c = centroid(room.points);
    const off = room.labelOffset || {x:0, y:0};
    const txt = ns('text');
    txt.setAttribute('x', c.x + off.x); txt.setAttribute('y', c.y + off.y);
    txt.classList.add('room-label-txt');
    txt.textContent = room.name;
    g.appendChild(txt);

    roomsGrp.appendChild(g);
  });
}

// ── RENDER DOORS ──────────────────────────────────────────────
function renderDoors(){
  doorsGrp.innerHTML = '';
  const doorFloorsGrp = document.getElementById('door-floors-group');
  if (doorFloorsGrp) doorFloorsGrp.innerHTML = '';

  // Ensure a shared floor pattern exists for doorway fills
  const defs = svg.querySelector('defs');
  if (!defs.querySelector('#pat-door-floor')) {
    const pat = ns('pattern');
    pat.setAttribute('id', 'pat-door-floor');
    pat.setAttribute('patternUnits', 'userSpaceOnUse');
    pat.setAttribute('width', '100'); pat.setAttribute('height', '66');
    const pi = ns('image');
    pi.setAttribute('href', FLOOR_IMG);
    pi.setAttribute('width', '100'); pi.setAttribute('height', '66');
    pi.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    pat.appendChild(pi);
    defs.appendChild(pat);
  }

  DOORS.forEach((door, i) => {
    if (door.open === undefined) door.open = false; // default: closed

    const hinge = door.hinge;
    const swing = door.swing;
    const r     = dist(hinge, swing);
    // line direction = open (panel pushed into room)
    // line - 90°     = closed (panel fills wall gap)
    const openAngle   = Math.atan2(swing.y - hinge.y, swing.x - hinge.x) * 180 / Math.PI;
    // flip=true means door opens in the +90° direction instead of -90°
    const closedAngle = door.flip ? openAngle + 90 : openAngle - 90;
    const t  = 3.5; // panel thickness (half the wall gap)
    const ov = 1;   // 1px overlap into wall
    // CLOSED = openAngle - 90°  →  panel lies flat in the wall gap
    // OPEN   = openAngle        →  panel swings 90° into the room toward swing point

    const g = ns('g');
    g.classList.add('door-g');

    // ── floor texture fill at doorway gap ─────────────────────
    {
      const closedRad  = closedAngle * Math.PI / 180;
      const perpRad    = (closedAngle + 90) * Math.PI / 180;
      const halfThick  = t + 2; // slightly wider than panel
      const ex = hinge.x + r * Math.cos(closedRad);
      const ey = hinge.y + r * Math.sin(closedRad);
      const px = Math.cos(perpRad) * halfThick;
      const py = Math.sin(perpRad) * halfThick;
      const floorPoly = ns('polygon');
      floorPoly.setAttribute('points', [
        `${(hinge.x - px).toFixed(1)},${(hinge.y - py).toFixed(1)}`,
        `${(hinge.x + px).toFixed(1)},${(hinge.y + py).toFixed(1)}`,
        `${(ex + px).toFixed(1)},${(ey + py).toFixed(1)}`,
        `${(ex - px).toFixed(1)},${(ey - py).toFixed(1)}`,
      ].join(' '));
      floorPoly.setAttribute('fill', 'url(#pat-door-floor)');
      floorPoly.setAttribute('pointer-events', 'none');
      // render into separate group so characters draw above floor but below door panels
      if (doorFloorsGrp) doorFloorsGrp.appendChild(floorPoly);
      else g.appendChild(floorPoly);
    }

    if (configMode && activeTab === 'doors') {
      // config mode: click deletes door
      g.classList.add('deletable');
      g.addEventListener('click', () => { DOORS.splice(i, 1); renderDoors(); });
    } else {
      // normal mode: click toggles open/closed
      g.addEventListener('click', e => {
        e.stopPropagation();
        door.open = !door.open;
        const pg = g.querySelector('.door-panel-g');
        if (pg) pg.style.transform = `rotate(${door.open ? openAngle : closedAngle}deg)`;
        // arc never shown in normal mode
      });
    }

    // ── animated door panel ──────────────────────────────────
    const panelG = ns('g');
    panelG.classList.add('door-panel-g');
    panelG.style.transformBox    = 'view-box';
    panelG.style.transformOrigin = `${hinge.x}px ${hinge.y}px`;
    panelG.style.transition      = 'transform 0.38s cubic-bezier(0.4,0,0.2,1)';
    panelG.style.transform       = `rotate(${door.open ? openAngle : closedAngle}deg)`;

    const panel = ns('rect');
    panel.setAttribute('x',      String(hinge.x - ov));
    panel.setAttribute('y',      String(hinge.y - t / 2));
    panel.setAttribute('width',  String(r + ov * 2));
    panel.setAttribute('height', String(t));
    panel.setAttribute('fill',   '#1a1a18');
    panel.setAttribute('rx',     '1.5');
    panel.classList.add('door-panel');
    panelG.appendChild(panel);

    // transparent hit rect so the door-g receives clicks
    const hit = ns('rect');
    hit.setAttribute('x',      String(hinge.x - ov - 4));
    hit.setAttribute('y',      String(hinge.y - t / 2 - 4));
    hit.setAttribute('width',  String(r + ov * 2 + 8));
    hit.setAttribute('height', String(t + 8));
    hit.setAttribute('fill',   'transparent');
    panelG.appendChild(hit);

    g.appendChild(panelG);

    // (gap line removed — caused ghost of closed panel to show when open)

    // ── swing arc — only visible in config mode ──────────────
    const arc = ns('path');
    arc.setAttribute('d', doorArcPath(hinge, swing));
    arc.classList.add('door-arc-path');
    arc.style.opacity = configMode ? (door.open ? '1' : '0.4') : '0';
    arc.setAttribute('pointer-events', 'none');
    g.appendChild(arc);

    // ── hinge dot ────────────────────────────────────────────
    const dot = ns('circle');
    dot.setAttribute('cx', hinge.x); dot.setAttribute('cy', hinge.y);
    dot.setAttribute('r', '3'); dot.setAttribute('fill', '#8a7a60');
    dot.setAttribute('pointer-events', 'none');
    g.appendChild(dot);

    doorsGrp.appendChild(g);
  });
}

// ── RENDER WINDOWS ────────────────────────────────────────────
function renderWindows(){
  winsGrp.innerHTML = '';
  WINDOWS.forEach((win, i) => {
    const g = ns('g');
    g.classList.add('deletable');
    if (!configMode) g.style.cursor = 'pointer';
    g.addEventListener('mousedown', e => { if (!configMode) e.stopPropagation(); });
    g.addEventListener('click', e => {
      e.stopPropagation();
      if (configMode && activeTab === 'windows'){ WINDOWS.splice(i,1); renderWindows(); }
      else if (!configMode) { win.open = !win.open; renderWindows(); }
    });

    const dx = win.b.x - win.a.x, dy = win.b.y - win.a.y;
    const len = Math.sqrt(dx*dx + dy*dy);

    // wide invisible hit area so it's easy to click
    const hit = ns('line');
    hit.setAttribute('x1', win.a.x); hit.setAttribute('y1', win.a.y);
    hit.setAttribute('x2', win.b.x); hit.setAttribute('y2', win.b.y);
    hit.setAttribute('stroke', 'rgba(0,0,0,0)');
    hit.setAttribute('stroke-width', '14');
    hit.style.pointerEvents = 'stroke';
    g.appendChild(hit);

    if (win.open && !configMode) {
      // open: classic floor-plan casement symbol
      // — outer frame line (brighter when open)
      const frame = ns('line');
      frame.setAttribute('x1', win.a.x); frame.setAttribute('y1', win.a.y);
      frame.setAttribute('x2', win.b.x); frame.setAttribute('y2', win.b.y);
      frame.classList.add('window-line', 'window-line--open'); g.appendChild(frame);

      if (len > 0) {
        const px = -dy/len, py = dx/len; // perpendicular unit vector

        // detect which perp direction faces into a room
        const mid = { x: (win.a.x+win.b.x)/2, y: (win.a.y+win.b.y)/2 };
        const probe1 = { x: mid.x + px*6, y: mid.y + py*6 };
        const probe2 = { x: mid.x - px*6, y: mid.y - py*6 };
        const inward = (typeof _ptInPoly === 'function' && ROOMS.some(r => r.points.length>=3 && _ptInPoly(probe2, r.points))) ? -1 : 1;

        const paneLen = len * 0.9; // open pane reaches nearly full window width

        // draw open pane from each endpoint of the frame, going inward
        // (both panes swing open inward — double casement)
        [win.a, win.b].forEach((pt, idx) => {
          const wallDir = idx === 0 ? 1 : -1; // a→b direction for the arc start
          const tipX = pt.x + px * paneLen * inward;
          const tipY = pt.y + py * paneLen * inward;

          const pane = ns('line');
          pane.setAttribute('x1', pt.x); pane.setAttribute('y1', pt.y);
          pane.setAttribute('x2', tipX.toFixed(2)); pane.setAttribute('y2', tipY.toFixed(2));
          pane.classList.add('window-pane-open'); g.appendChild(pane);

          // sweep arc from wall (frame endpoint shifted along wall) to pane tip
          const wallOff = Math.min(paneLen, len * 0.88);
          const sx = pt.x + (dx/len) * wallOff * wallDir;
          const sy = pt.y + (dy/len) * wallOff * wallDir;
          const sweep = (inward * wallDir > 0) ? 1 : 0;
          const arc = ns('path');
          arc.setAttribute('d', `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${paneLen.toFixed(2)} ${paneLen.toFixed(2)} 0 0 ${sweep} ${tipX.toFixed(2)} ${tipY.toFixed(2)}`);
          arc.classList.add('window-arc-open'); g.appendChild(arc);
        });
      }
    } else {
      const outer = ns('line');
      outer.setAttribute('x1', win.a.x); outer.setAttribute('y1', win.a.y);
      outer.setAttribute('x2', win.b.x); outer.setAttribute('y2', win.b.y);
      outer.classList.add('window-line'); g.appendChild(outer);

      const inner = ns('line');
      inner.setAttribute('x1', win.a.x + dx*0.1); inner.setAttribute('y1', win.a.y + dy*0.1);
      inner.setAttribute('x2', win.b.x - dx*0.1); inner.setAttribute('y2', win.b.y - dy*0.1);
      inner.classList.add('window-line-inner'); g.appendChild(inner);
    }

    winsGrp.appendChild(g);
  });
}

// ── RENDER EDIT POINTS ────────────────────────────────────────
function renderEditPoints(){
  ptsGrp.innerHTML = '';
  if (!configMode || activeTab !== 'rooms') return;
  const room = ROOMS.find(r => r.id === activeRoomId);
  if (!room) return;
  room.points.forEach((pt, idx) => {
    const c = ns('circle');
    c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y);
    c.classList.add('edit-point'); c.setAttribute('r','6');
    c.addEventListener('mousedown', e => { e.stopPropagation(); draggingPoint = {roomId: activeRoomId, idx}; });
    ptsGrp.appendChild(c);
  });
  drawingPoints.forEach(pt => {
    const c = ns('circle');
    c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y);
    c.setAttribute('r','5'); c.setAttribute('fill','#c8b89a');
    c.setAttribute('stroke','#1a1a18'); c.setAttribute('stroke-width','1.5');
    c.style.pointerEvents = 'none';
    ptsGrp.appendChild(c);
  });
}

// ── DOOR / WINDOW PREVIEWS ────────────────────────────────────
function updateDoorPreview(mx, my){
  if (!configMode || activeTab !== 'doors'){
    doorPreviewArc.setAttribute('d','');
    doorPreviewLine.setAttribute('x1',0); doorPreviewLine.setAttribute('y1',0);
    doorPreviewLine.setAttribute('x2',0); doorPreviewLine.setAttribute('y2',0);
    return;
  }
  if (doorStep === 1 && doorHinge){
    // step 1: show line from hinge to cursor (= closed end)
    doorPreviewLine.setAttribute('x1', doorHinge.x); doorPreviewLine.setAttribute('y1', doorHinge.y);
    doorPreviewLine.setAttribute('x2', mx); doorPreviewLine.setAttribute('y2', my);
    doorPreviewArc.setAttribute('d','');
  } else if (doorStep === 2 && doorHinge && doorClosedEnd){
    // step 2: show closed panel + arc preview toward cursor (= room side)
    doorPreviewLine.setAttribute('x1', doorHinge.x); doorPreviewLine.setAttribute('y1', doorHinge.y);
    doorPreviewLine.setAttribute('x2', doorClosedEnd.x); doorPreviewLine.setAttribute('y2', doorClosedEnd.y);
    // determine open direction from cursor
    const r = dist(doorHinge, doorClosedEnd);
    const closedAngle = Math.atan2(doorClosedEnd.y - doorHinge.y, doorClosedEnd.x - doorHinge.x);
    // cross product: which side of the closed-door line is the cursor on?
    const dx = doorClosedEnd.x - doorHinge.x, dy = doorClosedEnd.y - doorHinge.y;
    const cross = dx * (my - doorHinge.y) - dy * (mx - doorHinge.x);
    // SVG y-down: cross<0 → cursor visually above/left → CCW open → openAngle = closedAngle - π/2
    //             cross>0 → cursor visually below/right → CW open → openAngle = closedAngle + π/2
    const openAngle = cross < 0 ? closedAngle - Math.PI/2 : closedAngle + Math.PI/2;
    const swingPt = { x: doorHinge.x + r * Math.cos(openAngle), y: doorHinge.y + r * Math.sin(openAngle) };
    doorPreviewArc.setAttribute('d', doorArcPath(doorHinge, swingPt));
  } else {
    doorPreviewArc.setAttribute('d','');
    doorPreviewLine.setAttribute('x1',mx); doorPreviewLine.setAttribute('y1',my);
    doorPreviewLine.setAttribute('x2',mx); doorPreviewLine.setAttribute('y2',my);
  }
}

function updateWinPreview(mx, my){
  if (!configMode || activeTab !== 'windows'){
    winPreview.setAttribute('x1',0); winPreview.setAttribute('y1',0);
    winPreview.setAttribute('x2',0); winPreview.setAttribute('y2',0); return;
  }
  if (winStep === 1 && winA){
    winPreview.setAttribute('x1', winA.x); winPreview.setAttribute('y1', winA.y);
    winPreview.setAttribute('x2', mx); winPreview.setAttribute('y2', my);
  } else {
    winPreview.setAttribute('x1',mx); winPreview.setAttribute('y1',my);
    winPreview.setAttribute('x2',mx); winPreview.setAttribute('y2',my);
  }
}

// ── SVG INTERACTIONS ──────────────────────────────────────────
svg.addEventListener('click', e => {
  if (!configMode || draggingPoint) return;
  const pt = clientToSVG(e.clientX, e.clientY);

  if (activeTab === 'rooms'){
    if (!activeRoomId) return;
    drawingPoints.push({x: pt.x, y: pt.y});
    renderEditPoints();
  } else if (activeTab === 'doors'){
    const _hint = document.getElementById('door-step-hint');
    if (doorStep === 0){
      doorHinge = {x:pt.x, y:pt.y}; doorStep = 1;
      if (_hint) _hint.textContent = '② Click closed end (in wall gap)';
    } else if (doorStep === 1){
      doorClosedEnd = {x:pt.x, y:pt.y}; doorStep = 2;
      if (_hint) _hint.textContent = '③ Click room side (where it opens into)';
    } else {
      // step 3: cursor = room side → compute open direction & flip flag
      const r = dist(doorHinge, doorClosedEnd);
      const closedAngle = Math.atan2(doorClosedEnd.y - doorHinge.y, doorClosedEnd.x - doorHinge.x);
      const dx = doorClosedEnd.x - doorHinge.x, dy = doorClosedEnd.y - doorHinge.y;
      const cross = dx * (pt.y - doorHinge.y) - dy * (pt.x - doorHinge.x);
      // SVG y-down: cross<0 → CCW open (flip=true), cross>0 → CW open (flip=false)
      const flip = cross < 0;
      const openAngle = flip ? closedAngle - Math.PI/2 : closedAngle + Math.PI/2;
      const swing = { x: Math.round(doorHinge.x + r * Math.cos(openAngle)),
                      y: Math.round(doorHinge.y + r * Math.sin(openAngle)) };
      DOORS.push({ hinge: doorHinge, swing, ...(flip ? {flip:true} : {}) });
      doorStep = 0; doorHinge = null; doorClosedEnd = null;
      if (_hint) _hint.textContent = '① Click hinge point';
      doorPreviewArc.setAttribute('d','');
      doorPreviewLine.setAttribute('x1',0); doorPreviewLine.setAttribute('y1',0);
      doorPreviewLine.setAttribute('x2',0); doorPreviewLine.setAttribute('y2',0);
      renderDoors(); autoSave();
    }
  } else if (activeTab === 'windows'){
    if (winStep === 0){ winA = {x:pt.x,y:pt.y}; winStep = 1; }
    else {
      WINDOWS.push({a: winA, b: {x:pt.x,y:pt.y}});
      winStep = 0; winA = null;
      winPreview.setAttribute('x1',0); winPreview.setAttribute('y1',0);
      winPreview.setAttribute('x2',0); winPreview.setAttribute('y2',0);
      renderWindows(); autoSave();
    }
  }
});

svg.addEventListener('mousemove', e => {
  if (!configMode) return;
  const pt = clientToSVG(e.clientX, e.clientY);
  if (draggingPoint){
    const room = ROOMS.find(r => r.id === draggingPoint.roomId);
    room.points[draggingPoint.idx] = {x: pt.x, y: pt.y};
    renderAll(); return;
  }
  if (activeTab === 'rooms' && activeRoomId && drawingPoints.length > 0){
    const last = drawingPoints[drawingPoints.length - 1];
    prevLine.setAttribute('points', `${last.x},${last.y} ${pt.x},${pt.y}`);
    if (drawingPoints.length > 1) prevPoly.setAttribute('points', ptStr([...drawingPoints, pt]));
  }
  updateDoorPreview(pt.x, pt.y);
  updateWinPreview(pt.x, pt.y);
});

svg.addEventListener('mouseup', e => { if (draggingPoint) { draggingPoint = null; autoSave(); } else { draggingPoint = null; } });

// ── ROOM LIST ─────────────────────────────────────────────────
function buildRoomList(){
  const list = document.getElementById('room-list');
  list.innerHTML = '';
  ROOMS.forEach(room => {
    const btn = document.createElement('button');
    btn.className = 'room-btn' + (room.points.length >= 3 ? ' has-points' : '');
    btn.dataset.id = room.id;
    btn.innerHTML = `<span>${room.name}</span><span class="pts-count">${room.points.length} pts</span>`;
    btn.addEventListener('click', () => selectRoom(room.id));
    list.appendChild(btn);
  });
}

function selectRoom(id){
  if (activeRoomId && drawingPoints.length >= 3){
    ROOMS.find(r => r.id === activeRoomId).points = [...drawingPoints];
  }
  drawingPoints = [];
  const room = ROOMS.find(r => r.id === id);
  if (room.points.length >= 3) drawingPoints = [...room.points];
  activeRoomId = id;
  document.querySelectorAll('.room-btn').forEach(b => b.classList.toggle('active', b.dataset.id === id));
  prevLine.setAttribute('points',''); prevPoly.setAttribute('points','');
  renderAll();
}

document.getElementById('cp-undo').addEventListener('click', () => {
  if (!activeRoomId) return;
  if (drawingPoints.length > 0) drawingPoints.pop();
  else { const r = ROOMS.find(r => r.id === activeRoomId); if (r.points.length > 0) r.points.pop(); }
  renderAll(); buildRoomList();
});
document.getElementById('cp-finish').addEventListener('click', () => {
  if (!activeRoomId || drawingPoints.length < 3) return;
  ROOMS.find(r => r.id === activeRoomId).points = [...drawingPoints];
  drawingPoints = []; prevLine.setAttribute('points',''); prevPoly.setAttribute('points','');
  renderAll(); buildRoomList(); autoSave();
});
document.getElementById('cp-clear').addEventListener('click', () => {
  if (!activeRoomId) return;
  ROOMS.find(r => r.id === activeRoomId).points = [];
  drawingPoints = []; renderAll(); buildRoomList();
});
document.getElementById('cp-delete-last-door').addEventListener('click', () => { if (DOORS.length > 0){ DOORS.pop(); renderDoors(); autoSave(); } });
document.getElementById('cp-delete-last-window').addEventListener('click', () => { if (WINDOWS.length > 0){ WINDOWS.pop(); renderWindows(); autoSave(); } });

// ── AUTO-SAVE ─────────────────────────────────────────────────
let _saveTimer = null;
function autoSave() {
  // Persist via server API (use ⬆ Load config / 📋 Copy config in the panel to save/restore)
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    const data = {
      rooms: ROOMS.map(r => ({ id: r.id, points: r.points, labelOffset: r.labelOffset })),
      doors: DOORS,
      windows: WINDOWS,
      furniture: FURNITURE,
      characterParts: CHARACTER_PARTS
    };
    fetch('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(r => r.json()).then(r => {
      if (!r.ok) console.error('Save failed', r);
    }).catch(() => {}); // silently ignore if no server
  }, 800);
}

// ── SAVE / LOAD ───────────────────────────────────────────────
document.getElementById('cp-save').addEventListener('click', () => {
  autoSave();
  // Full config snapshot — paste this to Claude to set as base data
  const fullConfig = {
    ROOMS:           ROOMS,
    DOORS:           DOORS,
    WINDOWS:         WINDOWS,
    FURNITURE:       FURNITURE,
    CHARACTER_PARTS: CHARACTER_PARTS,
  };
  const blob = new Blob([JSON.stringify(fullConfig, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'frankfurterstr12-config.json';
  a.click();
  URL.revokeObjectURL(a.href);
  const btn = document.getElementById('cp-save');
  const orig = btn.textContent;
  btn.textContent = '✓ Saved!';
  setTimeout(() => btn.textContent = orig, 2000);
});
document.getElementById('cp-load').addEventListener('click', () => document.getElementById('cp-file-input').click());
document.getElementById('cp-file-input').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const data = JSON.parse(ev.target.result);
      const roomsData = Array.isArray(data) ? data : (data.rooms || []);
      roomsData.forEach(d => {
        const r = ROOMS.find(r => r.id === d.id);
        if (r){ r.points = d.points; if (d.labelOffset) r.labelOffset = d.labelOffset; }
      });
      if (!Array.isArray(data)){
        DOORS.length = 0; (data.doors || []).forEach(d => {
          // migrate old configs: ensure flip is set correctly
          if (d.flip === undefined) {
            const key = `${d.hinge.x},${d.hinge.y}`;
            if (['510,420','587,421','322,455','330,422'].includes(key)) d.flip = true;
          }
          DOORS.push(d);
        });
        WINDOWS.length = 0; (data.windows || []).forEach(w => WINDOWS.push(w));
        if (data.furniture){ FURNITURE.length = 0; (data.furniture || []).forEach(f => FURNITURE.push(f)); }
        if (data.characterParts){ Object.keys(CHARACTER_PARTS).forEach(k => delete CHARACTER_PARTS[k]); Object.assign(CHARACTER_PARTS, data.characterParts); saveCharacterParts(); }
      }
      renderAll(); buildRoomList(); buildFurnitureList(); buildCharPartsList();
    } catch(err){ alert('Invalid config file'); }
  };
  reader.readAsText(file); e.target.value = '';
});

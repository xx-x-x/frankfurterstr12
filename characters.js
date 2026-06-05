// ── CHARACTER PARTS ────────────────────────────────────────────
// Part: { id, name, clipPoints, animType, anchorX, anchorY, rotateMin, rotateMax, pathPoints, speed }
// clipPoints / anchor / pathPoints: 0-1 fractions of character image

const CHARACTER_PARTS = {
  "zimmer4": [
    {
      "id": "cp-1780646029047",
      "name": "part",
      "clipPoints": [
        {
          "x": 0.2401323742746615,
          "y": 0.24583199097938144
        },
        {
          "x": 0.2401323742746615,
          "y": 0.24583199097938144
        },
        {
          "x": 0.2788170938104449,
          "y": 0.3102649806701031
        },
        {
          "x": 0.2788170938104449,
          "y": 0.3102649806701031
        },
        {
          "x": 0.4374244439071567,
          "y": 0.35923405283505155
        },
        {
          "x": 0.4374244439071567,
          "y": 0.35923405283505155
        },
        {
          "x": 0.5263992988394585,
          "y": 0.43139900128865977
        },
        {
          "x": 0.5263992988394585,
          "y": 0.43139900128865977
        },
        {
          "x": 0.5418731866537717,
          "y": 0.47779075386597936
        },
        {
          "x": 0.5418731866537717,
          "y": 0.47779075386597936
        },
        {
          "x": 0.6231110976789168,
          "y": 0.5087185889175257
        },
        {
          "x": 0.6231110976789168,
          "y": 0.5087185889175257
        },
        {
          "x": 0.7198228965183753,
          "y": 0.503563949742268
        },
        {
          "x": 0.7198228965183753,
          "y": 0.503563949742268
        },
        {
          "x": 0.9229176740812379,
          "y": 0.503563949742268
        },
        {
          "x": 0.9229176740812379,
          "y": 0.503563949742268
        },
        {
          "x": 0.9499969777562862,
          "y": 0.5808835373711341
        },
        {
          "x": 0.9499969777562862,
          "y": 0.5808835373711341
        },
        {
          "x": 0.9499969777562862,
          "y": 0.7071721971649485
        },
        {
          "x": 0.9499969777562862,
          "y": 0.7071721971649485
        },
        {
          "x": 0.9074437862669246,
          "y": 0.8102649806701031
        },
        {
          "x": 0.9074437862669246,
          "y": 0.8102649806701031
        },
        {
          "x": 0.7720472678916828,
          "y": 0.9030484858247423
        },
        {
          "x": 0.7720472678916828,
          "y": 0.9030484858247423
        },
        {
          "x": 0.6115056818181818,
          "y": 0.9262443621134021
        },
        {
          "x": 0.6115056818181818,
          "y": 0.9262443621134021
        },
        {
          "x": 0.5418731866537717,
          "y": 0.9262443621134021
        },
        {
          "x": 0.5418731866537717,
          "y": 0.9262443621134021
        },
        {
          "x": 0.1627629352030948,
          "y": 0.7767598260309279
        },
        {
          "x": 0.1627629352030948,
          "y": 0.7767598260309279
        },
        {
          "x": 0.03703759671179884,
          "y": 0.5551103414948454
        },
        {
          "x": 0.03703759671179884,
          "y": 0.5551103414948454
        },
        {
          "x": 0.031234888781431335,
          "y": 0.43139900128865977
        },
        {
          "x": 0.031234888781431335,
          "y": 0.43139900128865977
        },
        {
          "x": 0.042840304642166344,
          "y": 0.18655364046391754
        },
        {
          "x": 0.042840304642166344,
          "y": 0.18655364046391754
        }
      ],
      "animType": "rotate",
      "speed": 1.5,
      "easing": "smooth",
      "anchorX": 0.13181515957446807,
      "anchorY": 0.3721206507731959,
      "rotateMin": -25,
      "rotateMax": 25
    }
  ]
};

function saveCharacterParts(){
  // no-op: character parts are persisted via the config save/load in the panel
}

// ── HELPERS ────────────────────────────────────────────────────
function charImgDims(room){
  const ph = 472;
  const pw = 630;
  return { pw, ph };
}

// Catmull-Rom → sampled points. Returns [{x,y}] in same units as input.
function catmullRomSample(pts, samplesPerSeg){
  if (pts.length < 2) return [...pts];
  const ext = [pts[0], ...pts, pts[pts.length - 1]];
  const out = [];
  for (let i = 1; i < ext.length - 2; i++){
    const p0 = ext[i-1], p1 = ext[i], p2 = ext[i+1], p3 = ext[i+2];
    const cp1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const cp2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    for (let j = 0; j < samplesPerSeg; j++){
      const t = j / samplesPerSeg;
      const u = 1 - t;
      out.push({
        x: u*u*u*p1.x + 3*u*u*t*cp1.x + 3*u*t*t*cp2.x + t*t*t*p2.x,
        y: u*u*u*p1.y + 3*u*u*t*cp1.y + 3*u*t*t*cp2.y + t*t*t*p2.y,
      });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// Catmull-Rom SVG path string (for editor preview)
function catmullRomPath(pts){
  if (pts.length < 2) return '';
  const sampled = catmullRomSample(pts, 20);
  return 'M ' + sampled.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ');
}

// ── RENDER ─────────────────────────────────────────────────────
// Maps room id to furniture id prefix: zimmer1→z1, zimmer2→z2, …
function _roomPrefix(roomId){ return roomId.replace('zimmer', 'z'); }

// Creates a group of floating symbols (zZZ or ♪♩) above a furniture item
function _floatSymbols(symbols, fx, fy, fw){
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.classList.add('char-part-group');
  const ox = fx + fw / 2;
  const oy = fy;

  symbols.forEach(({ char, dx, delay, dur, rise }) => {
    const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    txt.setAttribute('x', ox + dx);
    txt.setAttribute('y', oy);
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('font-size', '7');
    txt.setAttribute('font-family', 'DM Mono, monospace');
    txt.setAttribute('fill', '#8a7a60');
    txt.setAttribute('pointer-events', 'none');
    txt.textContent = char;

    const aY = document.createElementNS('http://www.w3.org/2000/svg', 'animateTransform');
    aY.setAttribute('attributeName', 'transform');
    aY.setAttribute('type', 'translate');
    aY.setAttribute('values', `0,0; 0,${-rise}`);
    aY.setAttribute('dur', `${dur}s`);
    aY.setAttribute('begin', `${delay}s`);
    aY.setAttribute('repeatCount', 'indefinite');
    aY.setAttribute('calcMode', 'spline');
    aY.setAttribute('keySplines', '0.4 0 0.6 1');
    txt.appendChild(aY);

    const aO = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
    aO.setAttribute('attributeName', 'opacity');
    aO.setAttribute('values', '0; 0.85; 0');
    aO.setAttribute('dur', `${dur}s`);
    aO.setAttribute('begin', `${delay}s`);
    aO.setAttribute('repeatCount', 'indefinite');
    txt.appendChild(aO);

    g.appendChild(txt);
  });
  return g;
}

function renderCharacterParts(){
  // Remove stale part overlays and their clip defs
  document.querySelectorAll('.char-part-group').forEach(el => el.remove());
  const svgEl = document.getElementById('room-svg');
  if (!svgEl) return;
  document.querySelectorAll('[id^="cp-clip-"], [id^="cp-base-hole-"]').forEach(el => el.remove());
  // Also reset any base image clips left from a previous render
  document.querySelectorAll('.char-base-img').forEach(el => el.removeAttribute('clip-path'));

  // easing → SVG calcMode / keySplines
  function easingAttrs(easing){
    if (easing === 'linear') return { calcMode: 'linear', keySplines: null };
    if (easing === 'bounce') return { calcMode: 'spline', keySplines: '0.36 0 0.66 -0.56; 0.36 0 0.66 -0.56' };
    return { calcMode: 'spline', keySplines: '0.45 0 0.55 1; 0.45 0 0.55 1' };
  }

  // Find behavior character groups (created by behavior.js as <g data-home-room="...">)
  const behaviorGrp = document.getElementById('behavior-group');

  ROOMS.forEach(room => {
    if (!room.photo) return;
    const parts = CHARACTER_PARTS[room.id];
    if (!parts || !parts.length) return;

    // Find the walking character's <g> whose homeRoom matches this room
    const charG = behaviorGrp && behaviorGrp.querySelector(`[data-home-room="${room.id}"]`);

    // Find the base image to get rendered dimensions
    const baseImg = charG && charG.querySelector('.char-base-img');
    const pw = baseImg ? parseFloat(baseImg.getAttribute('width'))  : charImgDims(room).pw;
    const ph = baseImg ? parseFloat(baseImg.getAttribute('height')) : charImgDims(room).ph;

    // Half-dims offset: parts are positioned relative to the group origin (character center)
    const ox = -pw / 2;
    const oy = -ph / 2;

    let defs = svgEl.querySelector('defs');
    if (!defs){ defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs'); svgEl.insertBefore(defs, svgEl.firstChild); }

    // Build an inverse-clip for the base image: full rect with all part polygons cut out
    // Uses even-odd fill rule so each polygon becomes a transparent hole
    const baseHoleClipId = 'cp-base-hole-' + room.id;
    const baseHoleClip = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
    baseHoleClip.setAttribute('id', baseHoleClipId);
    const holePathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    holePathEl.setAttribute('fill-rule', 'evenodd');
    holePathEl.setAttribute('clip-rule', 'evenodd');
    // Outer rect covers the full image in group-local coords
    const rectD = `M ${ox},${oy} L ${ox+pw},${oy} L ${ox+pw},${oy+ph} L ${ox},${oy+ph} Z`;
    // Each polygon becomes a sub-path (hole) in the even-odd path
    const holesD = parts.map(part =>
      'M ' + part.clipPoints.map(p => `${(p.x * pw + ox).toFixed(2)},${(p.y * ph + oy).toFixed(2)}`).join(' L ') + ' Z'
    ).join(' ');
    holePathEl.setAttribute('d', rectD + ' ' + holesD);
    baseHoleClip.appendChild(holePathEl);
    defs.appendChild(baseHoleClip);
    if (baseImg) baseImg.setAttribute('clip-path', `url(#${baseHoleClipId})`);

    parts.forEach(part => {
      const clipId = 'cp-clip-' + part.id;

      const clipPathEl = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
      clipPathEl.setAttribute('id', clipId);
      const polyEl = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      polyEl.setAttribute('points', part.clipPoints.map(p => `${p.x * pw + ox},${p.y * ph + oy}`).join(' '));
      clipPathEl.appendChild(polyEl);
      defs.appendChild(clipPathEl);

      // Animated image layer — same position/size as base image inside the group
      const img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      img.setAttribute('href', room.photo);
      img.setAttribute('width', pw);
      img.setAttribute('height', ph);
      img.setAttribute('x', ox);
      img.setAttribute('y', oy);
      img.setAttribute('clip-path', `url(#${clipId})`);
      img.setAttribute('pointer-events', 'none');
      img.classList.add('char-part-group');

      const dur = (part.speed || 1.5) + 's';
      const { calcMode, keySplines } = easingAttrs(part.easing || 'smooth');

      if (part.animType === 'rotate'){
        // Anchor is relative to image top-left → convert to group-origin coords
        const ax = (part.anchorX ?? 0.5) * pw + ox;
        const ay = (part.anchorY ?? 0.5) * ph + oy;
        const rMin = part.rotateMin ?? -25;
        const rMax = part.rotateMax ?? 25;

        const anim = document.createElementNS('http://www.w3.org/2000/svg', 'animateTransform');
        anim.setAttribute('attributeName', 'transform');
        anim.setAttribute('type', 'rotate');
        anim.setAttribute('values', `${rMin} ${ax} ${ay}; ${rMax} ${ax} ${ay}; ${rMin} ${ax} ${ay}`);
        anim.setAttribute('dur', dur);
        anim.setAttribute('repeatCount', 'indefinite');
        anim.setAttribute('calcMode', calcMode);
        if (keySplines) anim.setAttribute('keySplines', keySplines);
        img.appendChild(anim);

      } else if (part.animType === 'path' && part.pathPoints && part.pathPoints.length > 0){
        // Path waypoints are fractions of pw/ph; motion is relative to the image's rest position
        const allPts = [{ x: 0, y: 0 }, ...part.pathPoints.map(p => ({ x: (p.x - 0.5) * pw, y: (p.y - 0.5) * ph }))];
        const sampled = catmullRomSample([...allPts, ...allPts.slice(1, -1).reverse()], 16);
        const motionPath = 'M ' + sampled.map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' L ');

        const anim = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
        anim.setAttribute('path', motionPath);
        anim.setAttribute('dur', dur);
        anim.setAttribute('repeatCount', 'indefinite');
        anim.setAttribute('calcMode', calcMode);
        if (keySplines) anim.setAttribute('keySplines', keySplines);
        img.appendChild(anim);
      }

      // Attach to the walking character group if found, otherwise fall back to SVG root
      if (charG){
        charG.appendChild(img);
      } else {
        // Static fallback: place at room centroid
        const rc = centroid(room.points);
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('transform', `translate(${rc.x},${rc.y})`);
        g.appendChild(img);
        svgEl.appendChild(g);
      }
    });
  });
}

// ── PART EDITOR MODAL ──────────────────────────────────────────
let cpModal       = null;
let cpEditorRoomId  = null;
let cpEditingPartId = null;
let cpModalPts    = [];          // polygon points px
let cpAnchorPt    = null;        // anchor px
let cpPathPts     = [];          // path waypoints px
let cpEditorMode  = 'polygon';   // 'polygon' | 'anchor' | 'path'
let cpAnimType    = 'rotate';    // 'rotate' | 'path'
let cpEasing      = 'smooth';    // 'smooth' | 'linear' | 'bounce'

function cpSetEasing(e){
  cpEasing = e;
  ['smooth','linear','bounce'].forEach(k =>
    document.getElementById('cm-ease-' + k).classList.toggle('active', k === e)
  );
}

function cpSetAnimType(type){
  cpAnimType = type;
  document.getElementById('cm-anim-rotate').classList.toggle('active', type === 'rotate');
  document.getElementById('cm-anim-path').classList.toggle('active', type === 'path');
  document.getElementById('cm-rotate-params').style.display = type === 'rotate' ? '' : 'none';
  // switch second mode button label
  const anchorBtn = document.getElementById('cm-mode-anchor');
  anchorBtn.textContent = type === 'rotate' ? '⊕ Set anchor' : '✦ Path points';
  if (type === 'path' && cpEditorMode === 'anchor') cpEditorMode = 'path';
  if (type === 'rotate' && cpEditorMode === 'path') cpEditorMode = 'anchor';
  cmUpdate();
}

function initCharacterModal(){
  if (cpModal) return;
  cpModal = document.getElementById('char-part-modal');
  if (!cpModal) return;

  document.getElementById('cm-cancel').addEventListener('click', () => cpModal.classList.remove('active'));

  document.getElementById('cm-anim-rotate').addEventListener('click', () => cpSetAnimType('rotate'));
  document.getElementById('cm-anim-path').addEventListener('click',   () => cpSetAnimType('path'));
  ['smooth','linear','bounce'].forEach(k =>
    document.getElementById('cm-ease-' + k).addEventListener('click', () => cpSetEasing(k))
  );

  document.getElementById('cm-undo').addEventListener('click', () => {
    if (cpEditorMode === 'polygon'){ cpModalPts.pop(); cmUpdate(); }
    else if (cpEditorMode === 'path'){ cpPathPts.pop(); cmUpdate(); }
  });
  document.getElementById('cm-reset-poly').addEventListener('click', () => {
    if (cpEditorMode === 'polygon'){ cpModalPts = []; cmUpdate(); }
    else if (cpEditorMode === 'path'){ cpPathPts = []; cmUpdate(); }
    else { cpModalPts = []; cmUpdate(); }
  });

  document.getElementById('cm-mode-poly').addEventListener('click', () => {
    cpEditorMode = 'polygon';
    document.getElementById('cm-mode-poly').classList.add('active');
    document.getElementById('cm-mode-anchor').classList.remove('active');
  });
  document.getElementById('cm-mode-anchor').addEventListener('click', () => {
    cpEditorMode = cpAnimType === 'path' ? 'path' : 'anchor';
    document.getElementById('cm-mode-anchor').classList.add('active');
    document.getElementById('cm-mode-poly').classList.remove('active');
  });
  document.getElementById('cm-confirm').addEventListener('click', cmConfirm);

  const cmSvg = document.getElementById('cm-svg');
  function handleClick(e){
    const rect = document.getElementById('cm-image').getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    if      (cpEditorMode === 'polygon') cpModalPts.push({ x, y });
    else if (cpEditorMode === 'anchor')  cpAnchorPt = { x, y };
    else if (cpEditorMode === 'path')    cpPathPts.push({ x, y });
    cmUpdate();
  }
  document.getElementById('cm-canvas-wrap').addEventListener('click', e => {
    if (e.target.classList.contains('cm-dot') || e.target.classList.contains('cm-path-dot')) return;
    handleClick(e);
  });
  cmSvg.addEventListener('click', e => {
    if (e.target.classList.contains('cm-dot') || e.target.classList.contains('cm-path-dot') || e.target.id === 'cm-anchor-dot') return;
    handleClick(e);
  });
}

function cmUpdate(){
  const cmSvg = document.getElementById('cm-svg');
  const poly  = document.getElementById('cm-poly');
  const dots  = document.getElementById('cm-dots');
  if (!cmSvg) return;

  // Clip polygon
  poly.setAttribute('points', cpModalPts.map(p => `${p.x},${p.y}`).join(' '));
  dots.innerHTML = '';
  cpModalPts.forEach((p, i) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 4);
    c.classList.add('cm-dot');
    c.addEventListener('click', e => { e.stopPropagation(); cpModalPts.splice(i, 1); cmUpdate(); });
    dots.appendChild(c);
  });

  // Anchor dot (rotate mode)
  let anchorDot = document.getElementById('cm-anchor-dot');
  if (!anchorDot){
    anchorDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    anchorDot.setAttribute('id', 'cm-anchor-dot');
    anchorDot.setAttribute('r', 6);
    anchorDot.setAttribute('fill', 'none');
    anchorDot.setAttribute('stroke', '#e07040');
    anchorDot.setAttribute('stroke-width', '2');
    anchorDot.setAttribute('pointer-events', 'none');
    cmSvg.appendChild(anchorDot);
  }
  if (cpAnchorPt && cpAnimType === 'rotate'){
    anchorDot.setAttribute('cx', cpAnchorPt.x); anchorDot.setAttribute('cy', cpAnchorPt.y);
    anchorDot.style.display = '';
  } else {
    anchorDot.style.display = 'none';
  }

  // Path points + curve (path mode)
  cmSvg.querySelectorAll('.cm-path-dot, .cm-path-line, .cm-path-curve').forEach(el => el.remove());
  if (cpAnimType === 'path' && cpPathPts.length > 0){
    // Draw smooth preview curve through image-center + waypoints
    const iw = document.getElementById('cm-image').offsetWidth;
    const ih = document.getElementById('cm-image').offsetHeight;
    const center = { x: iw / 2, y: ih / 2 };
    const allPts = [center, ...cpPathPts];
    if (allPts.length >= 2){
      const pathD = catmullRomPath(allPts);
      const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      pathEl.setAttribute('d', pathD);
      pathEl.setAttribute('fill', 'none');
      pathEl.setAttribute('stroke', '#60a0e0');
      pathEl.setAttribute('stroke-width', '1.5');
      pathEl.setAttribute('stroke-dasharray', '4 3');
      pathEl.setAttribute('pointer-events', 'none');
      pathEl.classList.add('cm-path-curve');
      cmSvg.insertBefore(pathEl, cmSvg.firstChild);
    }
    // Center dot (start/end)
    const cDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    cDot.setAttribute('cx', center.x); cDot.setAttribute('cy', center.y); cDot.setAttribute('r', 5);
    cDot.setAttribute('fill', 'none'); cDot.setAttribute('stroke', '#60a0e0'); cDot.setAttribute('stroke-width', '2');
    cDot.setAttribute('pointer-events', 'none');
    cDot.classList.add('cm-path-dot');
    cmSvg.appendChild(cDot);
    // Waypoint dots (numbered)
    cpPathPts.forEach((p, i) => {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 5);
      c.setAttribute('fill', '#60a0e0'); c.setAttribute('stroke', '#1a1a18'); c.setAttribute('stroke-width', '1');
      c.classList.add('cm-path-dot');
      c.style.cursor = 'pointer';
      c.addEventListener('click', e => { e.stopPropagation(); cpPathPts.splice(i, 1); cmUpdate(); });
      cmSvg.appendChild(c);
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', p.x + 7); t.setAttribute('y', p.y + 4);
      t.setAttribute('font-size', '8'); t.setAttribute('fill', '#60a0e0'); t.setAttribute('pointer-events', 'none');
      t.classList.add('cm-path-dot');
      t.textContent = i + 1;
      cmSvg.appendChild(t);
    });
  }
}

function openCharPartEditor(roomId, partId){
  initCharacterModal();
  cpEditorRoomId  = roomId;
  cpEditingPartId = partId || null;
  cpModalPts = []; cpAnchorPt = null; cpPathPts = [];
  cpEditorMode = 'polygon';

  const room = ROOMS.find(r => r.id === roomId);
  document.getElementById('cm-image').src = room.photo;

  document.getElementById('cm-mode-poly').classList.add('active');
  document.getElementById('cm-mode-anchor').classList.remove('active');

  const restore = () => {
    const iw = document.getElementById('cm-image').offsetWidth;
    const ih = document.getElementById('cm-image').offsetHeight;
    document.getElementById('cm-svg').setAttribute('width',  iw);
    document.getElementById('cm-svg').setAttribute('height', ih);
    if (partId){
      const part = (CHARACTER_PARTS[roomId] || []).find(p => p.id === partId);
      if (part){
        document.getElementById('cm-name-input').value    = part.name;
        document.getElementById('cm-rot-min').value       = part.rotateMin ?? -25;
        document.getElementById('cm-rot-max').value       = part.rotateMax ?? 25;
        document.getElementById('cm-speed').value         = part.speed ?? 1.5;
        cpModalPts = part.clipPoints.map(p => ({ x: p.x * iw, y: p.y * ih }));
        const aType = part.animType || 'rotate';
        if (aType === 'rotate'){
          cpAnchorPt = { x: (part.anchorX ?? 0.5) * iw, y: (part.anchorY ?? 0.5) * ih };
          cpPathPts  = [];
        } else {
          cpAnchorPt = null;
          cpPathPts  = (part.pathPoints || []).map(p => ({ x: p.x * iw, y: p.y * ih }));
        }
        cpSetAnimType(aType);
        cpSetEasing(part.easing || 'smooth');
      }
    } else {
      document.getElementById('cm-name-input').value = '';
      document.getElementById('cm-rot-min').value    = -25;
      document.getElementById('cm-rot-max').value    = 25;
      document.getElementById('cm-speed').value      = 1.5;
      cpSetAnimType('rotate');
      cpSetEasing('smooth');
    }
    cmUpdate();
  };

  // Open modal first so offsetWidth is available, then restore after layout
  cpModal.classList.add('active');
  const img = document.getElementById('cm-image');
  const doRestore = () => requestAnimationFrame(() => {
    const iw = document.getElementById('cm-image').offsetWidth;
    if (!iw){ requestAnimationFrame(doRestore); return; } // wait for layout
    restore();
  });
  if (img.complete && img.naturalWidth) { doRestore(); }
  else { img.onload = doRestore; }
}

function cmConfirm(){
  if (!cpEditorRoomId) return;
  const cmImage = document.getElementById('cm-image');
  const iw = cmImage.offsetWidth, ih = cmImage.offsetHeight;

  if (cpModalPts.length < 3){ alert('Draw at least 3 polygon points.'); return; }
  if (cpAnimType === 'rotate' && !cpAnchorPt){ alert('Set an anchor point.'); return; }
  if (cpAnimType === 'path'   && cpPathPts.length < 1){ alert('Add at least 1 path waypoint.'); return; }

  const name      = document.getElementById('cm-name-input').value.trim() || 'part';
  const speed     = parseFloat(document.getElementById('cm-speed').value) || 1.5;
  const clipPoints = cpModalPts.map(p => ({ x: p.x / iw, y: p.y / ih }));

  let partData = { name, clipPoints, animType: cpAnimType, speed, easing: cpEasing };

  if (cpAnimType === 'rotate'){
    partData.anchorX   = cpAnchorPt.x / iw;
    partData.anchorY   = cpAnchorPt.y / ih;
    partData.rotateMin = parseFloat(document.getElementById('cm-rot-min').value) || -25;
    partData.rotateMax = parseFloat(document.getElementById('cm-rot-max').value) || 25;
  } else {
    partData.pathPoints = cpPathPts.map(p => ({ x: p.x / iw, y: p.y / ih }));
  }

  if (!CHARACTER_PARTS[cpEditorRoomId]) CHARACTER_PARTS[cpEditorRoomId] = [];
  if (cpEditingPartId){
    const idx = CHARACTER_PARTS[cpEditorRoomId].findIndex(p => p.id === cpEditingPartId);
    if (idx >= 0) CHARACTER_PARTS[cpEditorRoomId][idx] = { id: cpEditingPartId, ...partData };
  } else {
    CHARACTER_PARTS[cpEditorRoomId].push({ id: 'cp-' + Date.now(), ...partData });
  }

  cpModal.classList.remove('active');
  saveCharacterParts();
  renderResidents();
  buildCharPartsList();
}

// ── PARTS LIST ────────────────────────────────────────────────
function buildCharPartsList(){
  const list = document.getElementById('char-parts-list');
  if (!list) return;
  list.innerHTML = '';
  ROOMS.filter(r => r.photo).forEach(room => {
    const parts = CHARACTER_PARTS[room.id] || [];
    const sec = document.createElement('div');
    sec.className = 'cp-section-title';
    sec.style.marginBottom = '0.3rem';
    sec.textContent = room.resident || room.name;
    list.appendChild(sec);
    const addBtn = document.createElement('button');
    addBtn.className = 'cp-btn'; addBtn.style.marginBottom = '0.4rem';
    addBtn.textContent = '+ Add part';
    addBtn.addEventListener('click', () => openCharPartEditor(room.id, null));
    list.appendChild(addBtn);
    parts.forEach(part => {
      const row = document.createElement('div');
      row.className = 'char-part-row';
      const tag = part.animType === 'path' ? '→' : '⟳';
      row.innerHTML = `<span>${tag} ${part.name}</span><div class="char-part-actions"><button class="cp-btn-sm" data-edit="${part.id}" data-room="${room.id}">✎</button><button class="cp-btn-sm danger" data-del="${part.id}" data-room="${room.id}">✕</button></div>`;
      list.appendChild(row);
    });
    list.querySelectorAll('[data-edit]').forEach(btn => {
      btn.addEventListener('click', () => openCharPartEditor(btn.dataset.room, btn.dataset.edit));
    });
    list.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const arr = CHARACTER_PARTS[btn.dataset.room];
        if (arr){ const i = arr.findIndex(p => p.id === btn.dataset.del); if (i >= 0) arr.splice(i, 1); }
        saveCharacterParts(); renderResidents(); buildCharPartsList();
      });
    });
  });
}

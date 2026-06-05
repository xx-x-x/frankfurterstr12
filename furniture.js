// ── FURNITURE STATE ───────────────────────────────────────────
// Each item: { id, name, imgSrc, x, y, rotation, w, h, clipPoints? }
// clipPoints: [{x:0-1, y:0-1}, ...] percentages relative to image dimensions
let selectedFurnitureId = null;
let furnitureDrag = null;
let furnitureRotate = null;
let furnitureResize = null; // { id, startPt, startW, startH, startX, startY, cx, cy }

const furnitureGrp = document.getElementById('furniture-group');

// ── RENDER ────────────────────────────────────────────────────
function renderFurniture(){
  furnitureGrp.innerHTML = '';

  // manage clipPath defs
  const defs = svg.querySelector('defs');
  defs.querySelectorAll('clipPath[id^="fclip-"]').forEach(el => el.remove());

  FURNITURE.forEach(item => {
    const g = ns('g');
    g.classList.add('furniture-item');
    if (item.id === selectedFurnitureId) g.classList.add('selected');

    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;
    g.setAttribute('transform', `rotate(${item.rotation}, ${cx}, ${cy})`);

    // clipPath
    const hasClip = item.clipPoints && item.clipPoints.length >= 3;
    if (hasClip){
      const cp = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
      cp.setAttribute('id', 'fclip-' + item.id);
      const poly = ns('polygon');
      poly.setAttribute('points', item.clipPoints
        .map(p => `${item.x + p.x * item.w},${item.y + p.y * item.h}`)
        .join(' '));
      cp.appendChild(poly);
      defs.appendChild(cp);
    }

    const img = ns('image');
    img.setAttribute('href', item.imgSrc);
    img.setAttribute('x', item.x); img.setAttribute('y', item.y);
    img.setAttribute('width', item.w); img.setAttribute('height', item.h);
    img.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    if (hasClip) img.setAttribute('clip-path', 'url(#fclip-' + item.id + ')');
    g.appendChild(img);

    // outline: polygon path if clipped, else rect
    if (hasClip){
      const outline = ns('polygon');
      outline.setAttribute('points', item.clipPoints
        .map(p => `${item.x + p.x * item.w},${item.y + p.y * item.h}`)
        .join(' '));
      outline.classList.add('furniture-outline');
      g.appendChild(outline);
    } else {
      const outline = ns('rect');
      outline.setAttribute('x', item.x); outline.setAttribute('y', item.y);
      outline.setAttribute('width', item.w); outline.setAttribute('height', item.h);
      outline.classList.add('furniture-outline');
      g.appendChild(outline);
    }

    // rotate handle (top-right)
    const rh = ns('circle');
    rh.setAttribute('cx', item.x + item.w); rh.setAttribute('cy', item.y);
    rh.classList.add('furniture-rotate-handle');
    rh.style.display = item.id === selectedFurnitureId ? '' : 'none';
    g.appendChild(rh);

    // resize handle (bottom-right)
    const resH = ns('rect');
    resH.setAttribute('x', item.x + item.w - 5); resH.setAttribute('y', item.y + item.h - 5);
    resH.setAttribute('width', '10'); resH.setAttribute('height', '10');
    resH.setAttribute('fill', '#c8b89a'); resH.setAttribute('stroke', '#1a1a18');
    resH.setAttribute('stroke-width', '1'); resH.setAttribute('cursor', 'nwse-resize');
    resH.style.display = item.id === selectedFurnitureId ? '' : 'none';
    g.appendChild(resH);

    // delete button (hidden for locked items)
    const del = ns('circle');
    del.setAttribute('cx', item.x); del.setAttribute('cy', item.y);
    del.classList.add('furniture-delete-btn');
    del.setAttribute('r', '6');
    del.style.display = (item.id === selectedFurnitureId && !item.locked) ? '' : 'none';
    g.appendChild(del);

    if (item.id === selectedFurnitureId && !item.locked){
      const delTxt = ns('text');
      delTxt.setAttribute('x', item.x); delTxt.setAttribute('y', item.y + 4);
      delTxt.setAttribute('text-anchor', 'middle');
      delTxt.setAttribute('font-size', '8');
      delTxt.setAttribute('fill', '#fff');
      delTxt.setAttribute('pointer-events', 'none');
      delTxt.textContent = '✕';
      g.appendChild(delTxt);
    }


    // interactions
    img.addEventListener('mousedown', e => {
      if (!configMode || activeTab !== 'furniture') return;
      e.stopPropagation();
      selectedFurnitureId = item.id;
      const pt = clientToSVG(e.clientX, e.clientY);
      furnitureDrag = { id: item.id, offX: pt.x - cx, offY: pt.y - cy };
      renderFurniture(); buildFurnitureList();
    });

    rh.addEventListener('mousedown', e => {
      e.stopPropagation();
      const pt = clientToSVG(e.clientX, e.clientY);
      furnitureRotate = {
        id: item.id, cx, cy,
        startAngle: Math.atan2(pt.y - cy, pt.x - cx) * 180 / Math.PI,
        startRotation: item.rotation
      };
    });

    resH.addEventListener('mousedown', e => {
      e.stopPropagation();
      const pt = clientToSVG(e.clientX, e.clientY);
      furnitureResize = {
        id: item.id, cx, cy,
        startPt: pt,
        startW: item.w, startH: item.h,
        startX: item.x, startY: item.y,
        aspect: item.w / item.h
      };
    });

    del.addEventListener('click', e => {
      e.stopPropagation();
      FURNITURE.splice(FURNITURE.findIndex(f => f.id === item.id), 1);
      if (selectedFurnitureId === item.id) selectedFurnitureId = null;
      renderFurniture(); buildFurnitureList();
      if (typeof autoSave === 'function') autoSave();
    });

    g.addEventListener('mousedown', e => {
      if (configMode && activeTab === 'furniture'){
        e.stopPropagation();
        selectedFurnitureId = item.id;
        renderFurniture(); buildFurnitureList();
      }
    });

    furnitureGrp.appendChild(g);
  });
}

// ── DRAG / ROTATE ─────────────────────────────────────────────
svg.addEventListener('mousemove', e => {
  if (furnitureDrag){
    const item = FURNITURE.find(f => f.id === furnitureDrag.id); if (!item) return;
    const pt = clientToSVG(e.clientX, e.clientY);
    item.x = pt.x - furnitureDrag.offX - item.w / 2;
    item.y = pt.y - furnitureDrag.offY - item.h / 2;
    renderFurniture();
  }
  if (furnitureRotate){
    const item = FURNITURE.find(f => f.id === furnitureRotate.id); if (!item) return;
    const pt = clientToSVG(e.clientX, e.clientY);
    const angle = Math.atan2(pt.y - furnitureRotate.cy, pt.x - furnitureRotate.cx) * 180 / Math.PI;
    item.rotation = furnitureRotate.startRotation + (angle - furnitureRotate.startAngle);
    renderFurniture();
  }
  if (furnitureResize){
    const item = FURNITURE.find(f => f.id === furnitureResize.id); if (!item) return;
    const pt = clientToSVG(e.clientX, e.clientY);
    // unrotate delta so resize works correctly even when rotated
    const rad = -item.rotation * Math.PI / 180;
    const dx = pt.x - furnitureResize.startPt.x;
    const dy = pt.y - furnitureResize.startPt.y;
    const rdx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const rdy = dx * Math.sin(rad) + dy * Math.cos(rad);
    // hold shift = free resize, otherwise proportional
    if (e.shiftKey){
      item.w = Math.max(10, furnitureResize.startW + rdx);
      item.h = Math.max(10, furnitureResize.startH + rdy);
    } else {
      const scale = Math.max(0.05, 1 + rdx / furnitureResize.startW);
      item.w = Math.max(10, furnitureResize.startW * scale);
      item.h = Math.max(10, furnitureResize.startH * scale);
    }
    // keep top-left anchored by adjusting position to preserve center
    item.x = furnitureResize.cx - item.w / 2;
    item.y = furnitureResize.cy - item.h / 2;
    renderFurniture();
  }
}, true);

window.addEventListener('mouseup', () => {
  const wasDragging = furnitureDrag || furnitureRotate || furnitureResize;
  furnitureDrag = null; furnitureRotate = null; furnitureResize = null;
  if (wasDragging && typeof autoSave === 'function') autoSave();
});

// ── FURNITURE LIST ────────────────────────────────────────────
function buildFurnitureList(){
  const list = document.getElementById('furniture-list');
  list.innerHTML = '';
  FURNITURE.forEach(item => {
    const div = document.createElement('div');
    div.className = 'furniture-list-item' + (item.id === selectedFurnitureId ? ' active' : '');
    div.innerHTML = `<img src="${item.imgSrc}" alt=""><span>${item.name}</span>${item.locked ? '' : '<button class="fli-delete" title="Delete">✕</button>'}`;
    div.addEventListener('click', () => { selectedFurnitureId = item.id; renderFurniture(); buildFurnitureList(); });
    div.querySelector('.fli-delete').addEventListener('click', e => {
      e.stopPropagation();
      FURNITURE.splice(FURNITURE.findIndex(f => f.id === item.id), 1);
      if (selectedFurnitureId === item.id) selectedFurnitureId = null;
      renderFurniture(); buildFurnitureList();
    });
    list.appendChild(div);
  });
}

// ── POLYGON EDITOR MODAL ──────────────────────────────────────
let modalPts = []; // [{x, y}] in display-px relative to fm-image
let pendingImgSrc = null;
let pendingFileName = '';

const modal     = document.getElementById('furniture-modal');
const fmImage   = document.getElementById('fm-image');
const fmSvg     = document.getElementById('fm-svg');
const fmPoly    = document.getElementById('fm-poly');
const fmDots    = document.getElementById('fm-dots');
const fmNameIn  = document.getElementById('fm-name-input');

function fmUpdatePoly(){
  if (modalPts.length < 1){ fmPoly.setAttribute('points',''); fmDots.innerHTML=''; return; }
  fmPoly.setAttribute('points', modalPts.map(p => p.x+','+p.y).join(' '));
  fmDots.innerHTML = '';
  modalPts.forEach((p, i) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg','circle');
    c.setAttribute('cx', p.x); c.setAttribute('cy', p.y);
    c.setAttribute('r', 4);
    c.classList.add('fm-dot');
    c.addEventListener('click', e => { e.stopPropagation(); modalPts.splice(i,1); fmUpdatePoly(); });
    fmDots.appendChild(c);
  });
}

function openFurnitureModal(imgSrc, fileName){
  pendingImgSrc = imgSrc;
  pendingFileName = fileName;
  modalPts = [];
  fmNameIn.value = fileName.replace(/\.[^.]+$/,'');
  fmImage.src = imgSrc;
  fmPoly.setAttribute('points','');
  fmDots.innerHTML = '';
  modal.classList.add('active');
}

// fit SVG over image once it loads
fmImage.addEventListener('load', () => {
  fmSvg.setAttribute('width',  fmImage.offsetWidth);
  fmSvg.setAttribute('height', fmImage.offsetHeight);
  fmUpdatePoly();
});

// click on canvas-wrap adds a point
document.getElementById('fm-canvas-wrap').addEventListener('click', e => {
  if (e.target === fmImage || e.target === fmSvg || e.target === fmPoly || e.target.classList.contains('fm-dot')) return;
  const rect = fmImage.getBoundingClientRect();
  modalPts.push({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  fmUpdatePoly();
});

fmSvg.addEventListener('click', e => {
  if (e.target.classList.contains('fm-dot')) return;
  const rect = fmImage.getBoundingClientRect();
  modalPts.push({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  fmUpdatePoly();
});

document.getElementById('fm-undo').addEventListener('click', () => { modalPts.pop(); fmUpdatePoly(); });
document.getElementById('fm-reset').addEventListener('click', () => { modalPts = []; fmUpdatePoly(); });
document.getElementById('fm-cancel').addEventListener('click', () => { modal.classList.remove('active'); });

document.getElementById('fm-confirm').addEventListener('click', () => {
  const name = fmNameIn.value.trim() || pendingFileName.replace(/\.[^.]+$/,'') || 'Möbel';
  const iw = fmImage.offsetWidth;
  const ih = fmImage.offsetHeight;
  const natW = fmImage.naturalWidth  || iw;
  const natH = fmImage.naturalHeight || ih;

  // scale factor between natural and displayed
  const scaleX = natW / iw;
  const scaleY = natH / ih;

  // default display size: scale natural image so largest dim = 120px in SVG
  const maxDim = 120;
  const ratio = Math.min(maxDim / natW, maxDim / natH, 1);
  const w = Math.round(natW * ratio);
  const h = Math.round(natH * ratio);

  const allPts = ROOMS.flatMap(r => r.points);
  const cx = (Math.min(...allPts.map(p=>p.x)) + Math.max(...allPts.map(p=>p.x))) / 2;
  const cy = (Math.min(...allPts.map(p=>p.y)) + Math.max(...allPts.map(p=>p.y))) / 2;

  const clipPoints = modalPts.length >= 3
    ? modalPts.map(p => ({ x: (p.x * scaleX) / natW, y: (p.y * scaleY) / natH }))
    : undefined;

  const item = {
    id: 'f-' + Date.now(),
    name,
    imgSrc: pendingImgSrc,
    x: cx - w/2, y: cy - h/2,
    rotation: 0, w, h,
    ...(clipPoints ? { clipPoints } : {})
  };
  FURNITURE.push(item);
  selectedFurnitureId = item.id;
  modal.classList.remove('active');
  renderFurniture(); buildFurnitureList();
  if (typeof autoSave === 'function') autoSave();
});

// ── FILE INPUT ────────────────────────────────────────────────
document.getElementById('furniture-file-input').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => openFurnitureModal(ev.target.result, file.name);
  reader.readAsDataURL(file);
  e.target.value = '';
});

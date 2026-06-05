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

    // navigate on card click (but not link clicks)
    card.addEventListener('click', e => {
      if (e.target.closest('.rc-link')) return;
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

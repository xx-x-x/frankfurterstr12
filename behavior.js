// behavior.js — cozy autonomous character behaviors

(function () {
  'use strict';

  const behaviorGrp = document.getElementById('behavior-group');

  // ── CONFIG ────────────────────────────────────────────────────
  const WALK_SPEED      = 36;   // SVG units / second
  const DOOR_OPEN_DELAY = 430;  // ms to wait for door to swing open

  // ── DOOR STATES ───────────────────────────────────────────────
  function setDoorState(doorIdx, open) {
    const door = DOORS[doorIdx];
    if (!door || door.open === open) return;
    door.open = open;
    const g = doorsGrp.children[doorIdx];
    if (!g) return;
    const pg  = g.querySelector('.door-panel-g');
    const arc = g.querySelector('.door-arc-path');
    const gap = g.querySelector('.door-gap');
    const { hinge: h, swing: s } = door;
    const openAng   = Math.atan2(s.y - h.y, s.x - h.x) * 180 / Math.PI;
    const closedAng = openAng - 90;
    if (pg)  pg.style.transform = `rotate(${open ? openAng : closedAng}deg)`;
    if (arc) arc.style.opacity  = open ? '1' : '0';
    // gap line = wall edge visible when door is open, hidden behind panel when closed
    // match the same logic as renderDoors() and the click handler
    if (gap) {
      // delay re-hiding the frame until panel has swung back to avoid ghost overlap
      gap.style.transition = open ? 'opacity 0s' : 'opacity 0.05s 0.32s';
      gap.style.opacity    = open ? '1' : '0';
    }
  }

  // ── FLOATING ACTIVITY EMOJI ───────────────────────────────────
  // Spawns an emoji that rises along an S-curve (like drawing an 'S')
  function spawnEmoji(x, y, emoji) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `translate(${x},${y})`);
    g.setAttribute('pointer-events', 'none');

    const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('font-size', '13');
    txt.textContent = emoji;

    // Pop-in scale: 0 → 1.4 → 1
    const scAnim = document.createElementNS('http://www.w3.org/2000/svg', 'animateTransform');
    scAnim.setAttribute('attributeName', 'transform');
    scAnim.setAttribute('type', 'scale');
    scAnim.setAttribute('values', '0;1.4;1;1');
    scAnim.setAttribute('keyTimes', '0;0.18;0.35;1');
    scAnim.setAttribute('dur', '2.3s');
    scAnim.setAttribute('fill', 'freeze');
    txt.appendChild(scAnim);

    // Fade: pop in, hold, dissolve
    const fadeAnim = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
    fadeAnim.setAttribute('attributeName', 'opacity');
    fadeAnim.setAttribute('values', '0;1;1;0');
    fadeAnim.setAttribute('keyTimes', '0;0.14;0.65;1');
    fadeAnim.setAttribute('dur', '2.3s');
    fadeAnim.setAttribute('fill', 'remove');
    txt.appendChild(fadeAnim);

    g.appendChild(txt);

    // S-curve upward motion: curves right then left like writing 'S'
    const amp = 8, rise = 34;
    const pathD = `M 0 0 C ${amp} ${-rise * 0.28} ${-amp} ${-rise * 0.72} 0 ${-rise}`;
    const motAnim = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
    motAnim.setAttribute('path', pathD);
    motAnim.setAttribute('dur', '2.3s');
    motAnim.setAttribute('fill', 'freeze');
    motAnim.setAttribute('calcMode', 'spline');
    motAnim.setAttribute('keyTimes', '0;1');
    motAnim.setAttribute('keySplines', '0.2 0 0.8 1');
    g.appendChild(motAnim);

    behaviorGrp.appendChild(g);
    setTimeout(() => g.remove(), 2600);
  }

  // ── DYNAMIC NAVIGATION ───────────────────────────────────────
  // Rooms any point belongs to, doors connect which rooms, BFS path finding.
  // No hardcoded positions — all derived from ROOMS / DOORS at runtime.

  function pointInPolygon(pt, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
      if (((yi > pt.y) !== (yj > pt.y)) && (pt.x < (xj - xi) * (pt.y - yi) / (yj - yi) + xi))
        inside = !inside;
    }
    return inside;
  }

  // Sample around hinge in 8 directions to find the two rooms on either side
  function findRoomsForDoor(doorIdx) {
    const H = DOORS[doorIdx].hinge;
    const found = [];
    const dirs = [[0,-1],[0,1],[-1,0],[1,0],[-1,-1],[1,-1],[-1,1],[1,1]];
    for (const [dx, dy] of dirs) {
      for (const d of [6, 10, 15, 20, 28]) {
        const pt = { x: H.x + dx * d, y: H.y + dy * d };
        const room = ROOMS.find(r => r.points.length >= 3 && pointInPolygon(pt, r.points));
        if (room && !found.includes(room.id)) { found.push(room.id); break; }
      }
      if (found.length === 2) break;
    }
    return found;
  }

  // Approach = move from hinge toward the room's centroid by `dist` pixels
  function approachFromRoom(hinge, roomId, dist) {
    const room = ROOMS.find(r => r.id === roomId);
    if (!room) return hinge;
    const c = centroid(room.points);
    const dx = c.x - hinge.x, dy = c.y - hinge.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: hinge.x + (dx / len) * dist, y: hinge.y + (dy / len) * dist };
  }

  // BFS through door graph to find ordered list of doorIdx from fromRoom to toRoom
  function findDoorPath(fromRoomId, toRoomId) {
    if (fromRoomId === toRoomId) return [];
    const adj = {};
    DOORS.forEach((_, i) => {
      const [a, b] = findRoomsForDoor(i);
      if (!a || !b) return;
      (adj[a] = adj[a] || []).push({ doorIdx: i, neighbor: b });
      (adj[b] = adj[b] || []).push({ doorIdx: i, neighbor: a });
    });
    const visited = new Set([fromRoomId]);
    const queue = [{ room: fromRoomId, path: [] }];
    while (queue.length) {
      const { room, path } = queue.shift();
      for (const { doorIdx, neighbor } of (adj[room] || [])) {
        if (neighbor === toRoomId) return [...path, doorIdx];
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push({ room: neighbor, path: [...path, doorIdx] });
        }
      }
    }
    return null; // no path
  }

  // ── HOME ACTIVITIES (bed / desk, no door traversal) ──────────
  const HOME_ACTIVITIES = {
    zimmer1: [
      { id:'sleep', destPos:{x:302,y:352}, minMs:9000, maxMs:20000, weight:2, isSleep:true },
      { id:'music', destPos:{x:360,y:383}, minMs:5000, maxMs:12000, weight:2, isMusic:true },
    ],
    zimmer2: [
      { id:'sleep', destPos:{x:415,y:338}, minMs:9000, maxMs:20000, weight:2, isSleep:true },
      { id:'music', destPos:{x:448,y:318}, minMs:5000, maxMs:12000, weight:2, isMusic:true },
    ],
    zimmer3: [
      { id:'sleep', destPos:{x:510,y:338}, minMs:9000, maxMs:20000, weight:2, isSleep:true },
      { id:'music', destPos:{x:542,y:378}, minMs:5000, maxMs:12000, weight:2, isMusic:true },
    ],
    zimmer4: [
      { id:'sleep', destPos:{x:638,y:402}, minMs:9000, maxMs:20000, weight:2, isSleep:true },
      { id:'music', destPos:{x:638,y:326}, minMs:5000, maxMs:12000, weight:2, isMusic:true },
    ],
  };

  const MUSIC_EMOJIS = ['🎵','🎶','🎸','🎼','🎵','🎶'];

  // ── ACTIVITIES ────────────────────────────────────────────────
  const ACTIVITIES = [
    { id: 'coffee',   destRoom: 'kueche',  destPos: { x: 337, y: 522 }, emoji: '☕', minMs: 3500,  maxMs: 7000,  weight: 3 },
    { id: 'tv',       destRoom: 'zimmer5', destPos: { x: 624, y: 515 }, emoji: '📺', minMs: 7000,  maxMs: 15000, weight: 3 },
    { id: 'bathroom', destRoom: 'bad',     destPos: { x: 292, y: 480 }, emoji: '🚿', minMs: 2500,  maxMs: 5000,  weight: 2 },
    { id: 'coffee2',  destRoom: 'kueche',  destPos: { x: 337, y: 522 }, emoji: '🍽️', minMs: 4000,  maxMs: 8000,  weight: 2 },
    { id: 'chill',    destRoom: 'zimmer5', destPos: { x: 656, y: 514 }, emoji: '😌', minMs: 5000,  maxMs: 10000, weight: 2 },
  ];

  // ── CHARACTER DEFINITIONS ─────────────────────────────────────
  const CHAR_DEFS = [
    { id: 'nadine', emoji: '👩‍🦰', homeRoom: 'zimmer1', homePos: { x: 332, y: 362 } },
    { id: 'alex',   emoji: '🧑‍💻', homeRoom: 'zimmer2', homePos: { x: 440, y: 347 } },
    { id: 'laura',  emoji: '👩‍🎨', homeRoom: 'zimmer3', homePos: { x: 530, y: 347 } },
    // Emil has no behavior element — his photo+char-parts stay in the room;
    // char-parts only animate during activities
    { id: 'emil',   emoji: '🧔',   homeRoom: 'zimmer4', homePos: { x: 630, y: 390 }, noWalkEl: true },
  ];

  // ── STATIC AVATAR VISIBILITY ──────────────────────────────────
  function setStaticAvatarVisible(roomId, visible) {
    const el = residentsGrp.querySelector(`[data-resident-id="${roomId}"]`);
    if (el) {
      el.style.transition = 'opacity 0.4s';
      el.style.opacity = visible ? '1' : '0';
    }
  }

  // ── CHAR-PARTS ANIMATION TOGGLE ───────────────────────────────
  // Hides/shows the animated body-part overlays for a resident.
  // When hidden they're invisible so the plain photo shows as static.
  function setCharPartsVisible(roomId, visible) {
    document.querySelectorAll(`.char-part-group[data-resident-room="${roomId}"]`).forEach(g => {
      g.style.transition = 'opacity 0.4s';
      g.style.opacity = visible ? '1' : '0';
    });
  }

  // ── WAYPOINT BUILDER ─────────────────────────────────────────
  // Traverse one door: push approach → gap → landing waypoints.
  // Returns the room id on the other side of the door.
  function pushDoorTraversal(wp, doorIdx, fromRoomId) {
    const H = DOORS[doorIdx].hinge;
    const rooms = findRoomsForDoor(doorIdx);
    const toRoomId = rooms.find(id => id !== fromRoomId) || fromRoomId;
    const APPROACH_DIST = 12;

    const approachPos = approachFromRoom(H, fromRoomId, APPROACH_DIST);
    const landingPos  = approachFromRoom(H, toRoomId,   APPROACH_DIST);

    wp.push({
      x: approachPos.x, y: approachPos.y,
      onArrive(c, now) { setDoorState(doorIdx, true); c.state = 'waiting'; c.waitUntil = now + DOOR_OPEN_DELAY; },
    });
    wp.push({ x: H.x, y: H.y });
    wp.push({ x: landingPos.x, y: landingPos.y,
      onArrive() { setDoorState(doorIdx, false); },
    });

    return toRoomId;
  }

  function buildWaypoints(charDef, activity) {
    const doorPath = findDoorPath(charDef.homeRoom, activity.destRoom);
    if (!doorPath) {
      console.warn(`behavior: no door path from ${charDef.homeRoom} to ${activity.destRoom}`);
      return [];
    }

    const wp  = [];
    const dur = activity.minMs + Math.random() * (activity.maxMs - activity.minMs);

    // Outgoing: traverse each door in order
    let curRoom = charDef.homeRoom;
    for (const doorIdx of doorPath) {
      curRoom = pushDoorTraversal(wp, doorIdx, curRoom);
    }

    // Do activity
    wp.push({ x: activity.destPos.x, y: activity.destPos.y });
    wp.push({
      x: activity.destPos.x, y: activity.destPos.y,
      onArrive(c, now) {
        if (c.def.noWalkEl) setCharPartsVisible(c.def.homeRoom, true);
        spawnEmoji(c.pos.x, c.pos.y - 7, activity.emoji);
        c.state = 'waiting';
        c.waitUntil = now + dur;
        let t = 2300;
        while (t < dur - 500) {
          const d = t;
          setTimeout(() => { if (c.state === 'waiting') spawnEmoji(c.pos.x, c.pos.y - 7, activity.emoji); }, d);
          t += 2000 + Math.random() * 600;
        }
      },
    });

    // Return: traverse doors in reverse
    let retRoom = activity.destRoom;
    for (const doorIdx of [...doorPath].reverse()) {
      retRoom = pushDoorTraversal(wp, doorIdx, retRoom);
    }

    // Walk home
    wp.push({
      x: charDef.homePos.x, y: charDef.homePos.y,
      onArrive(c) {
        if (c.el) { c.el.style.transition = 'opacity 0.5s'; c.el.style.opacity = '0'; }
        if (c.def.noWalkEl) setCharPartsVisible(c.def.homeRoom, false);
        setTimeout(() => setStaticAvatarVisible(c.def.homeRoom, true), 300);
      },
    });

    return wp;
  }

  // ── HOME WAYPOINT BUILDER ─────────────────────────────────────
  // Stays entirely within the home room — no door traversal.
  function buildHomeWaypoints(charDef, activity) {
    const wp  = [];
    const dur = activity.minMs + Math.random() * (activity.maxMs - activity.minMs);
    // noWalkEl characters have no visible element; spawn emojis near their static position
    const ex = charDef.noWalkEl ? charDef.homePos.x : activity.destPos.x;
    const ey = charDef.noWalkEl ? charDef.homePos.y : activity.destPos.y;

    // Walk to bed / desk (noWalkEl: c.pos updates silently)
    wp.push({ x: activity.destPos.x, y: activity.destPos.y });

    // Start activity — same timeout-loop pattern as external activities
    wp.push({
      x: activity.destPos.x, y: activity.destPos.y,
      onArrive(c, now) {
        if (activity.isSleep) {
          if (c.el) { c.el.style.transition = 'opacity 0.9s'; c.el.style.opacity = '0'; }
          if (c.def.noWalkEl) {
            setStaticAvatarVisible(c.def.homeRoom, false);
            setCharPartsVisible(c.def.homeRoom, false);
          }
        } else if (activity.isMusic && c.def.noWalkEl) {
          setCharPartsVisible(c.def.homeRoom, true);
        }

        const emoji = activity.isSleep ? '💤' : MUSIC_EMOJIS[0];
        spawnEmoji(ex, ey - 7, emoji);
        c.state = 'waiting';
        c.waitUntil = now + dur;

        let t = 2200;
        let mi = 1;
        while (t < dur - 500) {
          const delay = t;
          const em = activity.isSleep ? '💤' : MUSIC_EMOJIS[mi++ % MUSIC_EMOJIS.length];
          const jx = (Math.random() - 0.5) * 10;
          setTimeout(() => {
            if (c.state === 'waiting') spawnEmoji(ex + jx, ey - 7, em);
          }, delay);
          t += 2000 + Math.random() * 600;
        }
      },
    });

    // Wake-up waypoint (same position, fires instantly after wait)
    wp.push({
      x: activity.destPos.x, y: activity.destPos.y,
      onArrive(c) {
        if (activity.isSleep && c.el) {
          c.el.style.transition = 'opacity 0.6s';
          c.el.style.opacity = '1';
        }
        if (activity.isMusic && c.def.noWalkEl) setCharPartsVisible(c.def.homeRoom, false);
      },
    });

    // Walk back home
    wp.push({
      x: charDef.homePos.x, y: charDef.homePos.y,
      onArrive(c) {
        if (c.el) { c.el.style.transition = 'opacity 0.5s'; c.el.style.opacity = '0'; }
        if (c.def.noWalkEl) setCharPartsVisible(c.def.homeRoom, false);
        setTimeout(() => setStaticAvatarVisible(c.def.homeRoom, true), 300);
      },
    });

    return wp;
  }

  // ── ACTIVITY PICKER ───────────────────────────────────────────
  function pickActivity(charDef) {
    const homeOpts = HOME_ACTIVITIES[charDef.homeRoom] || [];
    const all = [...ACTIVITIES, ...homeOpts];
    const total = all.reduce((s, a) => s + a.weight, 0);
    let r = Math.random() * total;
    for (const a of all) { r -= a.weight; if (r <= 0) return a; }
    return all[0];
  }

  // ── CHARACTER OBJECTS ─────────────────────────────────────────
  let characters = [];

  function initCharacters() {
    CHAR_DEFS.forEach((def, i) => {
      let el = null;
      if (!def.noWalkEl) {
        el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        el.setAttribute('text-anchor', 'middle');
        el.setAttribute('font-size', '15');
        el.setAttribute('x', def.homePos.x);
        el.setAttribute('y', def.homePos.y + 5);
        el.setAttribute('pointer-events', 'none');
        el.textContent = def.emoji;
        el.style.opacity = '0';
        el.style.filter = 'drop-shadow(0 1px 3px rgba(0,0,0,0.35))';
        behaviorGrp.appendChild(el);
      }

      characters.push({
        def,
        el,
        pos: { x: def.homePos.x, y: def.homePos.y },
        waypoints: [],
        wpIdx: 0,
        state: 'idle',
        waitUntil: 0,
        distMoved: 0,
        // stagger first activity so they don't all leave at once
        nextActivity: performance.now() + 3000 + i * 5000 + Math.random() * 4000,
      });
    });
  }

  // ── TICK ──────────────────────────────────────────────────────
  let lastT = 0;

  function tick(now) {
    const dt = Math.min((now - lastT) * 0.001, 0.1);
    lastT = now;

    for (const c of characters) {
      // ── waiting for door / activity ────────────────────────────
      if (c.state === 'waiting') {
        if (now >= c.waitUntil) c.state = 'moving';
        else continue;
      }

      // ── idle: check if it's time to start an activity ─────────
      if (c.state === 'idle') {
        if (now < c.nextActivity) continue;
        const act = pickActivity(c.def);
        c.waypoints = (act.isSleep || act.isMusic)
          ? buildHomeWaypoints(c.def, act)
          : buildWaypoints(c.def, act);
        c.wpIdx = 0;
        c.distMoved = 0;
        setStaticAvatarVisible(c.def.homeRoom, false);
        if (c.el) {
          c.el.style.transition = 'opacity 0.4s';
          c.el.style.opacity = '1';
        }
        c.state = 'moving';
        continue;
      }

      // ── moving toward next waypoint ───────────────────────────
      if (c.state === 'moving') {
        if (c.wpIdx >= c.waypoints.length) {
          c.state = 'idle';
          c.nextActivity = now + 9000 + Math.random() * 18000;
          continue;
        }

        const target = c.waypoints[c.wpIdx];
        const dx = target.x - c.pos.x;
        const dy = target.y - c.pos.y;
        const d  = Math.sqrt(dx * dx + dy * dy);

        if (d < 1.0) {
          // arrived
          c.pos.x = target.x;
          c.pos.y = target.y;
          if (c.el) {
            c.el.setAttribute('x', c.pos.x.toFixed(1));
            c.el.setAttribute('y', (c.pos.y + 5).toFixed(1));
          }
          if (target.onArrive && !target._done) {
            target._done = true;
            target.onArrive(c, now);
          }
          if (c.state === 'moving') c.wpIdx++;
        } else {
          const step = Math.min(WALK_SPEED * dt, d);
          c.pos.x += (dx / d) * step;
          c.pos.y += (dy / d) * step;
          c.distMoved += step;
        }

        // gentle vertical bob while walking
        if (c.el) {
          const bob = Math.sin(c.distMoved * 0.55) * 1.2;
          c.el.setAttribute('x', c.pos.x.toFixed(1));
          c.el.setAttribute('y', (c.pos.y + 5 + bob).toFixed(1));
        }
      }
    }

    requestAnimationFrame(tick);
  }

  // ── INIT ──────────────────────────────────────────────────────
  window.addEventListener('load', () => {
    setTimeout(() => {
      // reset any doors left open from a previous session
      DOORS.forEach((door, i) => { if (door.open) setDoorState(i, false); });
      // hide char-part animations for noWalkEl characters until they do an activity
      CHAR_DEFS.filter(d => d.noWalkEl).forEach(d => setCharPartsVisible(d.homeRoom, false));
      initCharacters();
      lastT = performance.now();
      requestAnimationFrame(tick);
    }, 3200);
  });
})();

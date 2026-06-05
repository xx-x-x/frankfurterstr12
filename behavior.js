// behavior.js — cozy autonomous character behaviors

(function () {
  "use strict";

  const behaviorGrp = document.getElementById("behavior-group");

  // ── CONFIG ────────────────────────────────────────────────────
  const WALK_SPEED = 36; // SVG units / second
  const DOOR_OPEN_DELAY = 430; // ms to wait for door to swing open

  // ── DOOR STATES ───────────────────────────────────────────────
  function setDoorState(doorIdx, open) {
    const door = DOORS[doorIdx];
    if (!door || door.open === open) return;
    door.open = open;
    const g = doorsGrp.children[doorIdx];
    if (!g) return;
    const pg = g.querySelector(".door-panel-g");
    const gap = g.querySelector(".door-gap");
    const { hinge: h, swing: s } = door;
    const openAng = (Math.atan2(s.y - h.y, s.x - h.x) * 180) / Math.PI;
    const closedAng = door.flip ? openAng + 90 : openAng - 90;
    if (pg) pg.style.transform = `rotate(${open ? openAng : closedAng}deg)`;
    // gap line = wall edge visible when door is open, hidden behind panel when closed
    // match the same logic as renderDoors() and the click handler
    if (gap) {
      // delay re-hiding the frame until panel has swung back to avoid ghost overlap
      gap.style.transition = open ? "opacity 0s" : "opacity 0.05s 0.32s";
      gap.style.opacity = open ? "1" : "0";
    }
  }

  // ── DYNAMIC NAVIGATION ───────────────────────────────────────
  // Rooms any point belongs to, doors connect which rooms, BFS path finding.
  // No hardcoded positions — all derived from ROOMS / DOORS at runtime.

  function pointInPolygon(pt, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x,
        yi = poly[i].y,
        xj = poly[j].x,
        yj = poly[j].y;
      if (
        yi > pt.y !== yj > pt.y &&
        pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi
      )
        inside = !inside;
    }
    return inside;
  }

  // Sample around hinge in 8 directions to find the two rooms on either side
  function findRoomsForDoor(doorIdx) {
    const H = DOORS[doorIdx].hinge;
    const found = [];
    const dirs = [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    for (const [dx, dy] of dirs) {
      for (const d of [6, 10, 15, 20, 28]) {
        const pt = { x: H.x + dx * d, y: H.y + dy * d };
        const room = ROOMS.find(
          (r) => r.points.length >= 3 && pointInPolygon(pt, r.points),
        );
        if (room && !found.includes(room.id)) {
          found.push(room.id);
          break;
        }
      }
      if (found.length === 2) break;
    }
    return found;
  }

  // Centre of the wall gap (midpoint of the panel in its CLOSED position)
  function doorMidpoint(doorIdx) {
    const door = DOORS[doorIdx];
    const { hinge: H, swing: S } = door;
    const openAng = Math.atan2(S.y - H.y, S.x - H.x);
    const closedAng = door.flip ? openAng + Math.PI / 2 : openAng - Math.PI / 2;
    const r = Math.sqrt((S.x - H.x) ** 2 + (S.y - H.y) ** 2);
    return {
      x: H.x + (r / 2) * Math.cos(closedAng),
      y: H.y + (r / 2) * Math.sin(closedAng),
    };
  }

  // Position `dist` units perpendicular to the WALL (closed panel), on the side of `roomId`
  function doorApproachPos(doorIdx, roomId, dist) {
    const door = DOORS[doorIdx];
    const { hinge: H, swing: S } = door;
    const M = doorMidpoint(doorIdx);
    // Use the CLOSED panel direction so the perpendicular is truly through the gap
    const openAng = Math.atan2(S.y - H.y, S.x - H.x);
    const closedAng = door.flip ? openAng + Math.PI / 2 : openAng - Math.PI / 2;
    const perp1 = { x: -Math.sin(closedAng), y: Math.cos(closedAng) };
    const perp2 = { x: Math.sin(closedAng), y: -Math.cos(closedAng) };
    const room = ROOMS.find((r) => r.id === roomId);
    const C = room ? centroid(room.points) : H;
    // Choose the perpendicular that points toward the room's centroid
    const dot1 = perp1.x * (C.x - M.x) + perp1.y * (C.y - M.y);
    const perp = dot1 >= 0 ? perp1 : perp2;
    return { x: M.x + perp.x * dist, y: M.y + perp.y * dist };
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
      for (const { doorIdx, neighbor } of adj[room] || []) {
        if (neighbor === toRoomId) return [...path, doorIdx];
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push({ room: neighbor, path: [...path, doorIdx] });
        }
      }
    }
    return null; // no path
  }

  // ── CROSS-ROOM ACTIVITIES (require door traversal) ────────────
  const CROSS_ROOM_ACTIVITIES = [
    {
      id: "coffee",
      destRoom: "kueche",
      destPos: { x: 334.5, y: 510.0 },
      emoji: "☕",
      minMs: 4000,
      maxMs: 9000,
      weight: 2,
    },
    {
      id: "fridge",
      destRoom: "kueche",
      destPos: { x: 340.0, y: 490.0 },
      emoji: "🥤",
      minMs: 3000,
      maxMs: 6000,
      weight: 1,
    },
    {
      id: "tv",
      destRoom: "zimmer5",
      destPos: { x: 610.0, y: 510.0 },
      emoji: "📺",
      minMs: 6000,
      maxMs: 14000,
      weight: 2,
    },
    {
      id: "bathroom",
      destRoom: "bad",
      destPos: { x: 292.0, y: 435.0 },
      emoji: "🚿",
      minMs: 4000,
      maxMs: 8000,
      weight: 1,
    },
  ];

  // ── HOME ACTIVITIES (bed / desk, no door traversal) ──────────
  const HOME_ACTIVITIES = {
    zimmer1: [
      {
        id: "sleep",
        destPos: { x: 313.5, y: 320.0 },
        minMs: 9000,
        maxMs: 20000,
        weight: 2,
        isSleep: true,
      },
      {
        id: "desk",
        destPos: { x: 378.5, y: 394.0 },
        minMs: 5000,
        maxMs: 12000,
        weight: 2,
        isDesk: true,
      },
    ],
    zimmer2: [
      {
        id: "sleep",
        destPos: { x: 417.5, y: 296.0 },
        minMs: 9000,
        maxMs: 20000,
        weight: 2,
        isSleep: true,
      },
      {
        id: "desk",
        destPos: { x: 456.5, y: 283.0 },
        minMs: 5000,
        maxMs: 12000,
        weight: 2,
        isDesk: true,
      },
    ],
    zimmer3: [
      {
        id: "sleep",
        destPos: { x: 512.5, y: 296.0 },
        minMs: 9000,
        maxMs: 20000,
        weight: 2,
        isSleep: true,
      },
      {
        id: "desk",
        destPos: { x: 558.5, y: 393.0 },
        minMs: 5000,
        maxMs: 12000,
        weight: 2,
        isDesk: true,
      },
    ],
    zimmer4: [
      {
        id: "sleep",
        destPos: { x: 668.5, y: 400.0 },
        minMs: 9000,
        maxMs: 20000,
        weight: 2,
        isSleep: true,
      },
      {
        id: "desk",
        destPos: { x: 660.5, y: 324.0 },
        minMs: 5000,
        maxMs: 12000,
        weight: 2,
        isDesk: true,
      },
    ],
  };



  // ── CHARACTER DEFINITIONS ─────────────────────────────────────
  const CHAR_DEFS = [
    {
      id: "nadine",
      emoji: "👩‍🦰",
      homeRoom: "zimmer1",
      homePos: { x: 332, y: 362 },
    },
    {
      id: "alex",
      emoji: "🧑‍💻",
      homeRoom: "zimmer2",
      homePos: { x: 440, y: 347 },
    },
    {
      id: "laura",
      emoji: "👩‍🎨",
      homeRoom: "zimmer3",
      homePos: { x: 530, y: 347 },
    },
    {
      id: "emil",
      emoji: "🧔",
      image: "emil.png",
      imgW: 20,
      imgH: 15,
      homeRoom: "zimmer4",
      homePos: { x: 630, y: 390 },
    },
  ];

  // ── WAYPOINT BUILDER ─────────────────────────────────────────
  // Traverse one door: push approach → gap → landing waypoints.
  // Returns the room id on the other side of the door.
  function pushDoorTraversal(wp, doorIdx, fromRoomId) {
    const rooms = findRoomsForDoor(doorIdx);
    const toRoomId = rooms.find((id) => id !== fromRoomId) || fromRoomId;
    const APPROACH_DIST = 22;

    const M = doorMidpoint(doorIdx);
    const approachPos = doorApproachPos(doorIdx, fromRoomId, APPROACH_DIST);
    const landingPos  = doorApproachPos(doorIdx, toRoomId,   APPROACH_DIST);

    // 1. Walk to centre of door from the approach side; open door and wait
    wp.push({
      x: approachPos.x,
      y: approachPos.y,
      onArrive(c, now) {
        setDoorState(doorIdx, true);
        c.state = "waiting";
        c.waitUntil = now + DOOR_OPEN_DELAY;
      },
    });
    // 2. Walk through the centre of the open doorway
    wp.push({ x: M.x, y: M.y });
    // 3. Land on the other side; close door once clear
    wp.push({
      x: landingPos.x,
      y: landingPos.y,
      onArrive() {
        setDoorState(doorIdx, false);
      },
    });

    return toRoomId;
  }

  function buildWaypoints(charDef, activity) {
    const doorPath = findDoorPath(charDef.homeRoom, activity.destRoom);
    if (!doorPath) {
      console.warn(
        `behavior: no door path from ${charDef.homeRoom} to ${activity.destRoom}`,
      );
      return [];
    }

    const wp = [];
    const dur =
      activity.minMs + Math.random() * (activity.maxMs - activity.minMs);

    // Outgoing: traverse each door in order
    let curRoom = charDef.homeRoom;
    for (const doorIdx of doorPath) {
      curRoom = pushDoorTraversal(wp, doorIdx, curRoom);
    }

    // Do activity
    wp.push({ x: activity.destPos.x, y: activity.destPos.y });
    wp.push({
      x: activity.destPos.x,
      y: activity.destPos.y,
      onArrive(c, now) {
        spawnParticle(c.pos.x, c.pos.y - 7, activity.emoji);
        c.state = "waiting";
        c.waitUntil = now + dur;
        let t = 2300;
        while (t < dur - 500) {
          const d = t;
          setTimeout(() => {
            if (c.state === "waiting")
              spawnParticle(c.pos.x, c.pos.y - 7, activity.emoji);
          }, d);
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
      x: charDef.homePos.x,
      y: charDef.homePos.y,
    });

    return wp;
  }

  // ── HOME WAYPOINT BUILDER ─────────────────────────────────────
  function buildHomeWaypoints(charDef, activity) {
    const wp = [];
    const dur =
      activity.minMs + Math.random() * (activity.maxMs - activity.minMs);
    const ex = activity.destPos.x;
    const ey = activity.destPos.y;

    wp.push({ x: ex, y: ey });
    wp.push({
      x: ex,
      y: ey,
      onArrive(c, now) {
        const DESK_EMOJIS = ["💻", "📖", "✏️", "📝", "💻", "📖"];
        const firstEmoji = activity.isSleep ? "💤" : DESK_EMOJIS[0];
        spawnParticle(ex, ey - 7, firstEmoji);
        c.state = "waiting";
        c.waitUntil = now + dur;
        let t = 2200, mi = 1;
        while (t < dur - 500) {
          const delay = t;
          const em = activity.isSleep
            ? "💤"
            : DESK_EMOJIS[mi++ % DESK_EMOJIS.length];
          const jx = (Math.random() - 0.5) * 10;
          setTimeout(() => {
            if (c.state === "waiting") spawnParticle(ex + jx, ey - 7, em);
          }, delay);
          t += 2000 + Math.random() * 600;
        }
      },
    });

    // Wake-up (fires instantly after wait — nothing to do now that we don't fade out)
    wp.push({ x: ex, y: ey });

    // Walk back home (sleep stays visible at bed; other home activities fade out)
    wp.push({
      x: charDef.homePos.x,
      y: charDef.homePos.y,
    });

    return wp;
  }

  // ── ACTIVITY PICKER ───────────────────────────────────────────
  function pickActivity(charDef) {
    const home = HOME_ACTIVITIES[charDef.homeRoom] || [];
    const all = [...home, ...CROSS_ROOM_ACTIVITIES];
    const total = all.reduce((s, a) => s + a.weight, 0);
    let r = Math.random() * total;
    for (const a of all) {
      r -= a.weight;
      if (r <= 0) return a;
    }
    return all[0];
  }

  // Public helper: all activities available for a given homeRoom
  window.getCharActivities = function(homeRoom) {
    const home = HOME_ACTIVITIES[homeRoom] || [];
    return [...home, ...CROSS_ROOM_ACTIVITIES];
  };

  // ── CHARACTER OBJECTS ─────────────────────────────────────────
  let characters = [];
  window.behaviorCharacters = characters;

  function initCharacters() {
    CHAR_DEFS.forEach((def, i) => {
      let el = null;
      if (!def.noWalkEl) {
        if (def.image) {
          const w = def.imgW, h = def.imgH;
          el = document.createElementNS("http://www.w3.org/2000/svg", "g");
          el.setAttribute("transform", `translate(${def.homePos.x},${def.homePos.y})`);
          el.setAttribute("pointer-events", "none");
          el.dataset.charId  = def.id;
          el.dataset.homeRoom = def.homeRoom || '';
          const imgEl = document.createElementNS("http://www.w3.org/2000/svg", "image");
          imgEl.setAttribute("href", def.image);
          imgEl.setAttribute("width", w);
          imgEl.setAttribute("height", h);
          imgEl.setAttribute("x", -w / 2);
          imgEl.setAttribute("y", -h / 2);
          imgEl.classList.add("char-base-img");
          el.appendChild(imgEl);
        } else {
          el = document.createElementNS("http://www.w3.org/2000/svg", "text");
          el.setAttribute("text-anchor", "middle");
          el.setAttribute("font-size", "15");
          el.setAttribute("x", def.homePos.x);
          el.setAttribute("y", def.homePos.y + 5);
          el.setAttribute("pointer-events", "none");
          el.textContent = def.emoji;
          el.style.filter = "drop-shadow(0 1px 3px rgba(0,0,0,0.35))";
        }
        behaviorGrp.appendChild(el);
      }

      characters.push({
        def,
        el,
        pos: { x: def.homePos.x, y: def.homePos.y },
        waypoints: [],
        wpIdx: 0,
        state: "idle",
        waitUntil: 0,
        distMoved: 0,
        activityQueue: [],
        currentActivity: null,
        // stagger first activity so they don't all leave at once
        nextActivity:
          performance.now() + 3000 + i * 5000 + Math.random() * 4000,
      });
    });
  }

  function setElPos(c, bob) {
    if (c.def.image) {
      c.el.setAttribute("transform", `translate(${c.pos.x.toFixed(1)},${(c.pos.y + bob).toFixed(1)})`);
    } else {
      c.el.setAttribute("x", c.pos.x.toFixed(1));
      c.el.setAttribute("y", (c.pos.y + 5 + bob).toFixed(1));
    }
  }

  // ── TICK ──────────────────────────────────────────────────────
  let lastT = 0;

  function tick(now) {
    const dt = Math.min((now - lastT) * 0.001, 0.1);
    lastT = now;

    for (const c of characters) {
      // ── waiting for door / activity ────────────────────────────
      if (c.state === "waiting") {
        if (now >= c.waitUntil) c.state = "moving";
        else continue;
      }

      // ── idle: check if it's time to start an activity ─────────
      if (c.state === "idle") {
        // spawn yoga/meditation particles while lounging at room centre
        const IDLE_EMOJIS = ["🧘", "🧘‍♀️", "🌿", "✨", "🌸", "🧘‍♂️"];
        if (!c.nextIdleParticle || now >= c.nextIdleParticle) {
          if (c.el && parseFloat(c.el.style.opacity || 1) > 0.5) {
            const em = IDLE_EMOJIS[Math.floor(Math.random() * IDLE_EMOJIS.length)];
            spawnParticle(c.pos.x, c.pos.y - 7, em);
          }
          c.nextIdleParticle = now + 2200 + Math.random() * 800;
        }
        if (now < c.nextActivity) continue;
        const act = c.activityQueue.length ? c.activityQueue.shift() : pickActivity(c.def);
        c.currentActivity = act;
        c.waypoints =
          act.isSleep || act.isDesk
            ? buildHomeWaypoints(c.def, act)
            : buildWaypoints(c.def, act);
        c.wpIdx = 0;
        c.distMoved = 0;
        if (c.el) {
          c.el.style.transition = "opacity 0.4s";
          c.el.style.opacity = "1";
        }
        c.state = "moving";
        continue;
      }

      // ── moving toward next waypoint ───────────────────────────
      if (c.state === "moving") {
        if (c.wpIdx >= c.waypoints.length) {
          c.currentActivity = null;
          c.state = "idle";
          // if there's something queued, start it soon; otherwise random break
          c.nextActivity = c.activityQueue.length
            ? now + 1000
            : now + 9000 + Math.random() * 18000;
          continue;
        }

        const target = c.waypoints[c.wpIdx];
        const dx = target.x - c.pos.x;
        const dy = target.y - c.pos.y;
        const d = Math.sqrt(dx * dx + dy * dy);

        if (d < 1.0) {
          // arrived
          c.pos.x = target.x;
          c.pos.y = target.y;
          if (c.el) setElPos(c, 0);
          if (target.onArrive && !target._done) {
            target._done = true;
            target.onArrive(c, now);
          }
          if (c.state === "moving") c.wpIdx++;
        } else {
          const step = Math.min(WALK_SPEED * dt, d);
          c.pos.x += (dx / d) * step;
          c.pos.y += (dy / d) * step;
          c.distMoved += step;
        }

        // gentle vertical bob while walking
        if (c.el) {
          const bob = Math.sin(c.distMoved * 0.55) * 1.2;
          setElPos(c, bob);
        }
      }
    }

    requestAnimationFrame(tick);
  }

  // ── INIT ──────────────────────────────────────────────────────
  window.addEventListener("load", () => {
    setTimeout(() => {
      // reset any doors left open from a previous session
      DOORS.forEach((door, i) => {
        if (door.open) setDoorState(i, false);
      });
      initCharacters();
      if (typeof renderCharacterParts === 'function') renderCharacterParts();
      lastT = performance.now();
      requestAnimationFrame(tick);
    }, 3200);
  });
})();

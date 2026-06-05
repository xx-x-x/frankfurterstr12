// behavior.js — cozy autonomous character behaviors

(function () {
  "use strict";

  const behaviorGrp = document.getElementById("behavior-group");

  // ── CONFIG ────────────────────────────────────────────────────
  const WALK_SPEED = 36; // SVG units / second
  const DOOR_OPEN_DELAY = 430; // ms to wait for door to swing open
  // Personal space: characters push each other apart when closer than this.
  // ~20-unit "hitbox" with 20% inward margin → 16-unit soft radius.
  const CHAR_MIN_SEP = 16;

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

  // ── ACTIVITY SLOT OCCUPANCY ───────────────────────────────────
  // Each shared activity can have N slots; only N chars may use it simultaneously.
  // Others wait at queuePos until a slot is free.
  const activitySlots = {}; // activityId -> [{ pos, occupant }]

  function initActivitySlots(activities) {
    for (const act of activities) {
      if (act.slots) {
        activitySlots[act.id] = act.slots.map((pos) => ({
          pos,
          occupant: null,
        }));
      }
    }
  }

  function claimSlot(actId, char) {
    const slots = activitySlots[actId];
    if (!slots) return null;
    const free = slots.find((s) => !s.occupant);
    if (free) {
      free.occupant = char;
      return free;
    }
    return null;
  }

  function releaseSlot(actId, char) {
    const slots = activitySlots[actId];
    if (!slots) return;
    const s = slots.find((s) => s.occupant === char);
    if (s) s.occupant = null;
  }

  // ── CROSS-ROOM ACTIVITIES (require door traversal) ────────────
  const CROSS_ROOM_ACTIVITIES = [
    {
      id: "coffee",
      destRoom: "kueche",
      // Stand to the right of the coffee machine (machine at x:334.5, y:520.5)
      slots: [{ x: 356, y: 520 }],
      queuePos: { x: 374, y: 520 },
      emoji: "☕",
      minMs: 4000,
      maxMs: 9000,
      weight: 2,
    },
    {
      id: "fridge",
      destRoom: "kueche",
      // Stand to the right of the fridge (fridge at x:336.5, y:485.6, rotated)
      slots: [{ x: 356, y: 488 }],
      queuePos: { x: 374, y: 488 },
      emoji: "🥤",
      minMs: 3000,
      maxMs: 6000,
      weight: 1,
    },
    {
      id: "tv",
      destRoom: "zimmer5",
      // Couch: x:640, y:505, w:57, h:31, rotation:90 → 31 wide × 57 tall
      // y spans 476.5–533.5; two half-centers at y:491 and y:519
      slots: [
        { x: 670, y: 511 },
        { x: 670, y: 539 },
      ],
      queuePos: { x: 648, y: 525 },
      emoji: "📺",
      minMs: 6000,
      maxMs: 14000,
      weight: 2,
    },
    {
      id: "bathroom_bath",
      destRoom: "bad",
      slots: [{ x: 323, y: 507 }],
      queuePos: { x: 310, y: 450 },
      skipIfFull: true,
      emoji: "🚿",
      minMs: 4000,
      maxMs: 8000,
      weight: 1,
    },
    {
      id: "bathroom_shower",
      destRoom: "dusche",
      // Dusche is L-shaped: door enters top narrow part (~487,487), toilet at ~495,495.
      // extraWaypoints routes left of the toilet and down before turning right to shower.
      extraWaypoints: [{ x: 482, y: 516 }],
      slots: [{ x: 548, y: 528 }],
      queuePos: { x: 493, y: 524 },
      skipIfFull: true,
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
      {
        id: "phone",
        destPos: { x: 315, y: 400 },
        emoji: "📱",
        minMs: 5000,
        maxMs: 12000,
        weight: 1,
      },
      {
        id: "joint",
        destPos: { x: 332, y: 362 },
        minMs: 10000,
        maxMs: 18000,
        weight: 1,
        isJoint: true,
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
      {
        id: "joint",
        destPos: { x: 440, y: 347 },
        minMs: 10000,
        maxMs: 18000,
        weight: 1,
        isJoint: true,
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
      {
        id: "joint",
        destPos: { x: 530, y: 347 },
        minMs: 10000,
        maxMs: 18000,
        weight: 1,
        isJoint: true,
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
        id: "dance",
        destPos: { x: 668, y: 445 },
        emoji: "💃",
        minMs: 4000,
        maxMs: 10000,
        weight: 1,
      },
      {
        id: "desk",
        destPos: { x: 660.5, y: 324.0 },
        minMs: 5000,
        maxMs: 12000,
        weight: 2,
        isDesk: true,
      },
      {
        id: "joint",
        destPos: { x: 630, y: 390 },
        minMs: 10000,
        maxMs: 18000,
        weight: 1,
        isJoint: true,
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
      imgW: 630,
      imgH: 472,
      imgScale: 20 / 630,
      homeRoom: "zimmer4",
      homePos: { x: 630, y: 390 },
    },
  ];

  // ── WAYPOINT BUILDER ─────────────────────────────────────────
  // Traverse one door: push approach → gap → landing waypoints.
  // Returns the room id on the other side of the door.
  // Per-door occupancy: only one character traverses at a time
  const doorOccupant = {}; // doorIdx -> character | null

  function pushDoorTraversal(wp, doorIdx, fromRoomId) {
    const rooms = findRoomsForDoor(doorIdx);
    const toRoomId = rooms.find((id) => id !== fromRoomId) || fromRoomId;
    const APPROACH_DIST = 22;

    const M = doorMidpoint(doorIdx);
    const approachPos = doorApproachPos(doorIdx, fromRoomId, APPROACH_DIST);
    const landingPos = doorApproachPos(doorIdx, toRoomId, APPROACH_DIST);

    // 1. Approach: wait if another character is already using this door
    function makeApproachWp() {
      const awp = {
        x: approachPos.x,
        y: approachPos.y,
        onArrive(c, now) {
          if (doorOccupant[doorIdx] && doorOccupant[doorIdx] !== c) {
            // Door busy — wait briefly then retry
            c.state = "waiting";
            c.waitUntil = now + 600 + Math.random() * 400;
            c.waypoints.splice(c.wpIdx + 1, 0, makeApproachWp());
          } else {
            // Claim door, open it; skip swing delay when near smoke
            doorOccupant[doorIdx] = c;
            setDoorState(doorIdx, true);
            const smokyDoor = typeof nearSmoke === 'function' && nearSmoke(c.pos.x, c.pos.y, 40);
            if (!smokyDoor) {
              c.state = "waiting";
              c.waitUntil = now + DOOR_OPEN_DELAY;
            }
          }
        },
      };
      return awp;
    }
    wp.push(makeApproachWp());

    // 2. Walk through the centre of the open doorway
    wp.push({ x: M.x, y: M.y });

    // 3. Land on the other side; release door lock and close
    wp.push({
      x: landingPos.x,
      y: landingPos.y,
      onArrive(c) {
        if (doorOccupant[doorIdx] === c) doorOccupant[doorIdx] = null;
        setDoorState(doorIdx, false);
        c.currentRoom = toRoomId;
      },
    });

    return toRoomId;
  }

  function buildWaypoints(charDef, activity, fromRoom) {
    const startRoom = fromRoom || charDef.homeRoom;
    const doorPath = findDoorPath(startRoom, activity.destRoom);
    if (!doorPath) {
      console.warn(
        `behavior: no door path from ${startRoom} to ${activity.destRoom}`,
      );
      return [];
    }

    const wp = [];
    const dur =
      activity.minMs + Math.random() * (activity.maxMs - activity.minMs);

    // Outgoing: traverse each door in order
    let curRoom = startRoom;
    for (const doorIdx of doorPath) {
      curRoom = pushDoorTraversal(wp, doorIdx, curRoom);
    }

    // Extra intermediate waypoints to navigate around obstacles
    if (activity.extraWaypoints) {
      for (const ep of activity.extraWaypoints) wp.push({ x: ep.x, y: ep.y });
    }

    // ── Slotted activity: queue at queuePos until a slot is free ──
    if (activity.slots) {
      const qp = activity.queuePos;

      function makeQueueWp() {
        const qwp = {
          x: qp.x,
          y: qp.y,
          onArrive(c, now) {
            const slot = claimSlot(activity.id, c);
            if (slot) {
              // Slot claimed — splice in walk-to-slot + do-activity + release
              const actWps = [
                { x: slot.pos.x, y: slot.pos.y },
                {
                  x: slot.pos.x,
                  y: slot.pos.y,
                  onArrive(c2, now2) {
                    spawnParticle(c2.pos.x, c2.pos.y - 7, activity.emoji);
                    c2._actWaitStart = now2;
                    c2._actWaitEnd = now2 + dur;
                    c2.state = "waiting";
                    c2.waitUntil = now2 + dur;
                    let t = 2300;
                    while (t < dur - 500) {
                      const d2 = t;
                      setTimeout(() => {
                        if (c2.state === "waiting")
                          spawnParticle(c2.pos.x, c2.pos.y - 7, activity.emoji);
                      }, d2);
                      t += 2000 + Math.random() * 600;
                    }
                  },
                },
                {
                  x: slot.pos.x,
                  y: slot.pos.y,
                  onArrive(c2) {
                    releaseSlot(activity.id, c2);
                    c2._actWaitStart = null;
                    c2._actWaitEnd = null;
                    if (c2.activityQueue.length > 0) {
                      const nextAct = c2.activityQueue.shift();
                      c2.currentActivity = nextAct;
                      c2._stuckMs = 0;
                      const newWps = buildWaypoints(
                        c2.def,
                        nextAct,
                        c2.currentRoom || activity.destRoom,
                      );
                      // Replace everything after current waypoint with the new activity path
                      c2.waypoints = c2.waypoints
                        .slice(0, c2.wpIdx + 1)
                        .concat(newWps);
                    } else {
                      // Activity done — clear immediately so UI reacts now, not on home arrival
                      c2.currentActivity = null;
                    }
                  },
                },
              ];
              c.waypoints.splice(c.wpIdx + 1, 0, ...actWps);
            } else if (!activity.skipIfFull) {
              // All slots occupied — wait briefly at queue pos then retry
              const retryWps = [
                {
                  x: qp.x,
                  y: qp.y,
                  onArrive(c2, now2) {
                    c2.state = "waiting";
                    c2.waitUntil = now2 + 1600;
                  },
                },
                makeQueueWp(),
              ];
              c.waypoints.splice(c.wpIdx + 1, 0, ...retryWps);
            }
          },
        };
        return qwp;
      }

      wp.push(makeQueueWp());
    } else {
      // Legacy: no slot management
      const px = activity.destPos.x,
        py = activity.destPos.y;
      wp.push({ x: px, y: py });
      wp.push({
        x: px,
        y: py,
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
    }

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
  function buildHomeWaypoints(charDef, activity, char) {
    const wp = [];
    const dur =
      activity.minMs + Math.random() * (activity.maxMs - activity.minMs);
    // Joint: smoke wherever the character currently stands, no walking
    const ex = (activity.isJoint && char) ? char.pos.x : activity.destPos.x;
    const ey = (activity.isJoint && char) ? char.pos.y : activity.destPos.y;

    wp.push({ x: ex, y: ey });
    wp.push({
      x: ex,
      y: ey,
      onArrive(c, now) {
        if (activity.isJoint) {
          const jx = c.pos.x, jy = c.pos.y;
          spawnParticle(jx, jy - 7, "🌿");
          setTimeout(() => { if (c.state === "waiting") spawnParticle(jx, jy - 7, "🔥"); }, 800);
          setTimeout(() => {
            if (c.state === "waiting") {
              spawnParticle(jx, jy - 7, "😮‍💨");
              spawnSmokeActivity(jx, jy, dur - 2000);
            }
          }, 1600);
          c.state = "waiting";
          c.waitUntil = now + dur;
          return;
        }

        const DESK_EMOJIS = ["💻", "📖", "✏️", "📝", "💻", "📖"];
        const customEmoji = activity.emoji;
        const firstEmoji = activity.isSleep
          ? "💤"
          : customEmoji || DESK_EMOJIS[0];
        spawnParticle(ex, ey - 7, firstEmoji);
        c._actWaitStart = now;
        c._actWaitEnd = now + dur;
        c.state = "waiting";
        c.waitUntil = now + dur;
        let t = 2200,
          mi = 1;
        while (t < dur - 500) {
          const delay = t;
          const em = activity.isSleep
            ? "💤"
            : customEmoji
              ? customEmoji
              : DESK_EMOJIS[mi++ % DESK_EMOJIS.length];
          const jx = (Math.random() - 0.5) * 10;
          setTimeout(() => {
            if (c.state === "waiting") spawnParticle(ex + jx, ey - 7, em);
          }, delay);
          t += 2000 + Math.random() * 600;
        }
      },
    });

    // Wake-up — after joint: activity log goes up in smoke
    wp.push({
      x: ex,
      y: ey,
      onArrive(c, now) {
        if (!activity.isJoint) return;
        // wipe everything that was planned
        c.activityQueue = [];
        // long stoned chill before doing anything again
        c.nextActivity = now + 25000 + Math.random() * 20000;
        // visual: a few clouds drift off them
        spawnParticle(c.pos.x, c.pos.y - 7, '😶‍🌫️');
        spawnSmokeActivity(c.pos.x, c.pos.y, 4000);
      },
    });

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
  window.getCharActivities = function (homeRoom) {
    const home = HOME_ACTIVITIES[homeRoom] || [];
    return [...home, ...CROSS_ROOM_ACTIVITIES];
  };

  // Public: cancel the current activity and either start the next queued one or walk home.
  window.cancelCharActivity = function (roomId) {
    const c = (window.behaviorCharacters || []).find(
      (ch) => ch.def.homeRoom === roomId,
    );
    if (!c || !c.currentActivity) return;

    // Release any held slot
    releaseSlot(c.currentActivity.id, c);

    c.currentActivity = null;
    c._actWaitStart = null;
    c._actWaitEnd = null;
    c._stuckMs = 0;

    if (c.activityQueue.length > 0) {
      // Go straight to next activity from current room
      const nextAct = c.activityQueue.shift();
      c.currentActivity = nextAct;
      c.waypoints = buildWaypoints(
        c.def,
        nextAct,
        c.currentRoom || c.def.homeRoom,
      );
      c.wpIdx = 0;
      c.state = "moving";
    } else {
      // Walk home
      c.waypoints = [{ x: c.def.homePos.x, y: c.def.homePos.y }];
      c.wpIdx = 0;
      c.state = "moving";
      c.nextActivity = performance.now() + 6000 + Math.random() * 10000;
    }
    // Release door lock and close open doors
    Object.keys(doorOccupant).forEach((idx) => {
      if (doorOccupant[idx] === c) doorOccupant[idx] = null;
    });
    DOORS.forEach((door, idx) => {
      if (door.open) setDoorState(idx, false);
    });
  };

  // Public: instantly teleport a character to their bed with a sparkle animation.
  window.teleportCharHome = function (roomId) {
    const c = (window.behaviorCharacters || []).find(
      (ch) => ch.def.homeRoom === roomId,
    );
    if (!c || !c.el) return;

    // Find sleep position for this room
    const sleepAct = (HOME_ACTIVITIES[roomId] || []).find((a) => a.isSleep);
    const bedPos = sleepAct ? sleepAct.destPos : c.def.homePos;

    // Release any held activity slot
    if (c.currentActivity && c.currentActivity.id) {
      releaseSlot(c.currentActivity.id, c);
    }

    // Clear movement state but preserve the activity queue
    c.waypoints = [];
    c.wpIdx = 0;
    c.currentActivity = null;
    c.state = "idle";
    // Resume queue soon, or take a long break if queue is empty
    c.nextActivity = c.activityQueue.length
      ? performance.now() + 1500
      : performance.now() + 12000 + Math.random() * 8000;

    // Release any door lock and close open doors
    Object.keys(doorOccupant).forEach((idx) => {
      if (doorOccupant[idx] === c) doorOccupant[idx] = null;
    });
    DOORS.forEach((door, idx) => {
      if (door.open) setDoorState(idx, false);
    });

    // ── Animation: spin-shrink out → jump → spin-grow in ─────────
    const el = c.el;
    const isImg = !!c.def.image;

    // Phase 1: spin out at current position
    el.style.transition = "none";
    el.style.transformOrigin = "center";
    el.classList.add("teleport-out");

    // Sparkle burst at departure point
    const SPARKS = ["✨", "⭐", "💫", "🌟", "✨", "💫"];
    for (let k = 0; k < 6; k++) {
      setTimeout(
        () =>
          spawnParticle(
            c.pos.x + (Math.random() - 0.5) * 18,
            c.pos.y + (Math.random() - 0.5) * 12,
            SPARKS[k % SPARKS.length],
          ),
        k * 55,
      );
    }

    setTimeout(() => {
      // Phase 2: jump to bed
      el.classList.remove("teleport-out");
      c.pos.x = bedPos.x;
      c.pos.y = bedPos.y;
      c._bob = 0;
      setElPos(c, 0);

      // Phase 3: spin in at bed
      el.classList.add("teleport-in");
      for (let k = 0; k < 5; k++) {
        setTimeout(
          () =>
            spawnParticle(
              bedPos.x + (Math.random() - 0.5) * 16,
              bedPos.y - 4 + (Math.random() - 0.5) * 10,
              SPARKS[k % SPARKS.length],
            ),
          k * 60,
        );
      }
      spawnParticle(bedPos.x, bedPos.y - 10, "💤");

      setTimeout(() => {
        el.classList.remove("teleport-in");
        el.style.opacity = "1";
      }, 500);
    }, 380);
  };

  // ── CHARACTER OBJECTS ─────────────────────────────────────────
  let characters = [];
  window.behaviorCharacters = characters;

  function initCharacters() {
    CHAR_DEFS.forEach((def, i) => {
      let el = null;
      if (!def.noWalkEl) {
        if (def.image) {
          const w = def.imgW,
            h = def.imgH;
          el = document.createElementNS("http://www.w3.org/2000/svg", "g");
          const s = def.imgScale || 1;
          el.setAttribute(
            "transform",
            `translate(${def.homePos.x},${def.homePos.y}) scale(${s})`,
          );
          el.setAttribute("pointer-events", "none");
          el.dataset.charId = def.id;
          el.dataset.homeRoom = def.homeRoom || "";
          const imgEl = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "image",
          );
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
        currentRoom: def.homeRoom,
        // stagger first activity so they don't all leave at once
        nextActivity:
          performance.now() + 3000 + i * 5000 + Math.random() * 4000,
      });
    });
  }

  function setElPos(c, bob) {
    if (c.def.image) {
      const s = c.def.imgScale || 1;
      c.el.setAttribute(
        "transform",
        `translate(${c.pos.x.toFixed(1)},${(c.pos.y + bob).toFixed(1)}) scale(${s})`,
      );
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
            const em =
              IDLE_EMOJIS[Math.floor(Math.random() * IDLE_EMOJIS.length)];
            spawnParticle(c.pos.x, c.pos.y - 7, em);
          }
          c.nextIdleParticle = now + 2200 + Math.random() * 800;
        }
        if (now < c.nextActivity) continue;
        const act = c.activityQueue.length
          ? c.activityQueue.shift()
          : pickActivity(c.def);
        c.currentActivity = act;
        c.waypoints =
          act.isSleep || act.isDesk || act.isJoint
            ? buildHomeWaypoints(c.def, act, c)
            : buildWaypoints(c.def, act);
        c.wpIdx = 0;
        c.distMoved = 0;
        c._stuckMs = 0;
        c._lastTargetDist = Infinity;
        c._actWaitStart = null;
        c._actWaitEnd = null;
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
          c._stuckMs = 0;
          c._lastTargetDist = Infinity;
          if (c.el) setElPos(c, 0);
          if (target.onArrive && !target._done) {
            target._done = true;
            target.onArrive(c, now);
          }
          if (c.state === "moving") c.wpIdx++;
        } else {
          // Stuck detection: if distance to waypoint isn't shrinking, accumulate stuck time
          const progress = (c._lastTargetDist || d) - d;
          c._lastTargetDist = d;
          if (progress < WALK_SPEED * dt * 0.3) {
            c._stuckMs = (c._stuckMs || 0) + dt * 1000;
          } else {
            c._stuckMs = Math.max(0, (c._stuckMs || 0) - dt * 600);
          }

          // After 2.5s stuck, pick a random coping response
          if (c._stuckMs > 2500) {
            c._stuckMs = 0;
            const roll = Math.random();
            if (roll < 0.4) {
              // Push harder: double speed for 1.2s
              c._boostUntil = now + 1200;
            } else if (roll < 0.75) {
              // Retreat briefly: back away then continue
              c._retreatUntil = now + 700;
              c._retreatDx = -(dx / d);
              c._retreatDy = -(dy / d);
            } else {
              // Go passive: stop fighting, let separation push you for a bit
              c.state = "waiting";
              c.waitUntil = now + 900 + Math.random() * 400;
            }
          }

          // Apply retreat or normal/boosted movement
          let speed = WALK_SPEED;
          let mdx = dx / d,
            mdy = dy / d;
          if (c._retreatUntil && now < c._retreatUntil) {
            mdx = c._retreatDx;
            mdy = c._retreatDy;
            speed = WALK_SPEED * 0.8;
          } else if (c._boostUntil && now < c._boostUntil) {
            speed = WALK_SPEED * 2.0;
          }
          const step = Math.min(speed * dt, d);
          c.pos.x += mdx * step;
          c.pos.y += mdy * step;
          c.distMoved += step;
        }

        // gentle vertical bob while walking
        if (c.el) {
          const bob = Math.sin(c.distMoved * 0.55) * 1.2;
          c._bob = bob;
          setElPos(c, bob);
        }
      }
    }

    // ── Separation pass: push overlapping characters apart ────────
    for (let i = 0; i < characters.length; i++) {
      for (let j = i + 1; j < characters.length; j++) {
        const a = characters[i],
          b = characters[j];
        const dx = b.pos.x - a.pos.x;
        const dy = b.pos.y - a.pos.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
        if (!a._cf) a._cf = {};
        if (!b._cf) b._cf = {};
        const eitherNearSmoke = typeof nearSmoke === 'function' &&
          (nearSmoke(a.pos.x, a.pos.y, 35) || nearSmoke(b.pos.x, b.pos.y, 35));
        if (dist < CHAR_MIN_SEP && !eitherNearSmoke) {
          // Count how many frames this pair has been close
          const frames = (a._cf[j] = (a._cf[j] || 0) + 1);
          const push = Math.min(
            (CHAR_MIN_SEP - dist) * 0.45,
            CHAR_MIN_SEP * 0.3,
          );
          const nx = dx / dist,
            ny = dy / dist;
          // Lateral swerve helps on first approach but causes circling when sustained.
          // Fade it out over ~40 frames, then switch to pure strong radial escape.
          const lateralFade = Math.max(0, 1 - frames / 40);
          const lateral = 0.35 * lateralFade;
          const radial = frames > 40 ? 0.9 : 0.5;
          const lx = -ny,
            ly = nx;
          a.pos.x -= (nx * radial - lx * lateral) * push;
          a.pos.y -= (ny * radial - ly * lateral) * push;
          b.pos.x += (nx * radial - lx * lateral) * push;
          b.pos.y += (ny * radial - ly * lateral) * push;
          if (a.el) setElPos(a, a._bob || 0);
          if (b.el) setElPos(b, b._bob || 0);
        } else {
          // Reset close-frame counter once they're far enough apart
          a._cf[j] = 0;
          b._cf[i] = 0;
        }
      }
    }

    // ── Door panel repulsion ──────────────────────────────────────
    // Push characters away from door panels (open or closed).
    const DOOR_REP_DIST = 12; // how close before repulsion kicks in
    for (const c of characters) {
      if (!c.el) continue;
      let pushed = false;
      DOORS.forEach((door) => {
        const { hinge: H, swing: S } = door;
        const openAng = Math.atan2(S.y - H.y, S.x - H.x);
        const r = Math.sqrt((S.x - H.x) ** 2 + (S.y - H.y) ** 2);
        // Current panel tip angle: open = openAng, closed = openAng ± 90°
        const closedAng = door.flip
          ? openAng + Math.PI / 2
          : openAng - Math.PI / 2;
        const tipAng = door.open ? openAng : closedAng;
        const tipX = H.x + r * Math.cos(tipAng);
        const tipY = H.y + r * Math.sin(tipAng);
        // Closest point on panel segment (hinge → tip) to character
        const segDx = tipX - H.x,
          segDy = tipY - H.y;
        const segLen2 = segDx * segDx + segDy * segDy || 0.001;
        const t = Math.max(
          0,
          Math.min(
            1,
            ((c.pos.x - H.x) * segDx + (c.pos.y - H.y) * segDy) / segLen2,
          ),
        );
        const closestX = H.x + t * segDx;
        const closestY = H.y + t * segDy;
        const cdx = c.pos.x - closestX;
        const cdy = c.pos.y - closestY;
        const cdist = Math.sqrt(cdx * cdx + cdy * cdy) || 0.001;
        if (!door.open && cdist < DOOR_REP_DIST) {
          const rep = (DOOR_REP_DIST - cdist) * 0.5;
          c.pos.x += (cdx / cdist) * rep;
          c.pos.y += (cdy / cdist) * rep;
          pushed = true;
        }
      });
      if (pushed && c.el) setElPos(c, c._bob || 0);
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
      initActivitySlots(CROSS_ROOM_ACTIVITIES);
      initCharacters();
      if (typeof renderCharacterParts === "function") renderCharacterParts();
      lastT = performance.now();
      requestAnimationFrame(tick);
    }, 3200);
  });
})();

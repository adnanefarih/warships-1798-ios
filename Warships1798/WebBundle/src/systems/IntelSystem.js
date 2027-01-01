// Shared Optical Vision, Mast Signal Visibility, Gunsmoke Occlusion, Acoustic Triangulation & Belief-Driven Nemesis Memory
// ZERO AI CHEATING: Both fleets obey exact nocturnal optical, acoustic & gunsmoke physics.
window.WW = window.WW || {};

WW.IntelSystem = (function () {
  function normAng(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function angleDiff(a, b) {
    return normAng(a - b);
  }

  function segCircleHit(ax, ay, bx, by, cx, cy, r) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1) return false;
    let t = ((cx - ax) * dx + (cy - ay) * dy) / lenSq;
    t = Math.max(0.06, Math.min(0.94, t));
    const nx = ax + t * dx;
    const ny = ay + t * dy;
    const distSq = (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny);
    return distSq < r * r;
  }

  // Fast AABB-culled gunsmoke occlusion (keeps 32-ship Grand Fleet running at 60 FPS on iPhone!)
  function smokeOcclusion(ax, ay, bx, by, smokes) {
    const minX = ax < bx ? ax : bx;
    const maxX = ax > bx ? ax : bx;
    const minY = ay < by ? ay : by;
    const maxY = ay > by ? ay : by;
    let tau = 0;
    for (let i = 0, len = smokes.length; i < len; i++) {
      const sm = smokes[i];
      if (sm.alpha < 0.22) continue;
      const r = sm.radius * 0.80;
      if (sm.x + r < minX || sm.x - r > maxX || sm.y + r < minY || sm.y - r > maxY) continue;
      if (segCircleHit(ax, ay, bx, by, sm.x, sm.y, r)) {
        tau += sm.alpha * 0.82;
        if (tau >= 1.15) return 1.15;
      }
    }
    return tau;
  }

  // Nocturnal optical signature radii scaled to 3600x2200 sea (~74px per 74-gun hull)
  function lightSignature(target, state) {
    if (target.isDecoy) return 590;
    if (target.ignited || target.fire > 0.35) return 940;
    if ((state.orientBlastFlash || 0) > 0.15) return 1400; // L'Orient blast lights the whole bay like noon!
    if ((target.muzzleGlow || 0) > 0.05) return 850;
    // Hoisting a Night Signal on Vanguard's mizzen mast illuminates the masthead for 7s!
    if ((target.signalHoistTimer || 0) > 0.1) return 720;
    if (state.lightning > 0.32) return 760;
    if (target.darkShip) return 225;
    return target.isFlagship ? 580 : 515;
  }

  function canSee(observer, target, state) {
    const dx = target.x - observer.x;
    const dy = target.y - observer.y;
    const dist = Math.hypot(dx, dy);

    const scoutBonus = observer.isScout ? 1.25 : 1.0;
    const baseVis = lightSignature(target, state) * scoutBonus;

    if (dist > baseVis) return { visible: false, smoked: false, dist };

    const tau = smokeOcclusion(observer.x, observer.y, target.x, target.y, state.smokes);
    if (dist > 115 && tau >= 0.92) {
      return { visible: false, smoked: true, dist };
    }

    const effRange = baseVis * Math.max(0.28, 1.0 - tau * 0.65);
    return { visible: dist <= effRange, smoked: tau > 0.35, dist };
  }

  // Detailed optical Night Signal link between Flagship and an escort (real distance, darkness & gunsmoke!)
  function getSignalLink(flagship, receiver, state) {
    if (!flagship || !receiver || flagship.id === receiver.id) {
      return { delay: 0, reason: "DIRECT", label: "DIRECT QUARTERDECK", smoked: false, dist: 0, tau: 0 };
    }
    const dist = Math.hypot(receiver.x - flagship.x, receiver.y - flagship.y);
    const tau = smokeOcclusion(flagship.x, flagship.y, receiver.x, receiver.y, state.smokes);
    const distExtra = Math.min(2.6, Math.max(0, (dist - 320) / 360));
    const darkExtra = state.darkShip ? 1.4 : 0;

    if (tau >= 0.68) {
      const d = +(4.4 + distExtra * 0.6 + tau * 1.1).toFixed(1);
      return { delay: d, reason: "SMOKE", label: `SMOKE OBSCURED • ${d}s`, smoked: true, dist, tau };
    }
    if (dist > 780) {
      const d = +(1.2 + distExtra + darkExtra * 0.7).toFixed(1);
      return { delay: d, reason: "DISTANT", label: `DISTANT RELAY • ${d}s`, smoked: false, dist, tau };
    }
    if (state.darkShip) {
      const d = +(1.1 + darkExtra + distExtra * 0.6).toFixed(1);
      return { delay: d, reason: "HOODED", label: `HOODED SHUTTER • ${d}s`, smoked: false, dist, tau };
    }
    const d = +(1.1 + distExtra * 0.55).toFixed(1);
    return { delay: d, reason: "CLEAR", label: `CLEAR LOS • ${d}s`, smoked: false, dist, tau };
  }

  function computeSignalDelay(flagship, receiver, state) {
    return getSignalLink(flagship, receiver, state).delay;
  }

  function intersectRays(x1, y1, ang1, x2, y2, ang2) {
    const dx1 = Math.cos(ang1), dy1 = Math.sin(ang1);
    const dx2 = Math.cos(ang2), dy2 = Math.sin(ang2);
    const det = dx1 * dy2 - dy1 * dx2;
    if (Math.abs(det) < 0.22) return null;
    const rx = x2 - x1;
    const ry = y2 - y1;
    const t = (rx * dy2 - ry * dx2) / det;
    const u = (rx * dy1 - ry * dx1) / det;
    if (t < 80 || t > 2800 || u < 80 || u > 2800) return null;
    return { x: x1 + dx1 * t, y: y1 + dy1 * t };
  }

  function registerUKAcoustic(enemy, label, soundPower, state, engine) {
    const listeners = state.ships.filter((s) => s.faction === "UK" && !s.sunk && !s.isFireship && s.active);
    if (!listeners.length) return;

    const hearings = [];
    for (const u of listeners) {
      const dx = u.x - enemy.x;
      const dy = u.y - enemy.y;
      const dist = Math.hypot(dx, dy);
      const downwindDot = (dx * Math.cos(state.windAngle) + dy * Math.sin(state.windAngle)) / Math.max(1, dist);
      const hearRange = (1180 + downwindDot * 520) * soundPower;
      if (dist < hearRange) {
        const trueBrg = Math.atan2(enemy.y - u.y, enemy.x - u.x);
        const err = (u.isScout ? 0.13 : 0.20) * (Math.random() - 0.5);
        const estBrg = normAng(trueBrg + err);
        const distErr = dist * (0.14 * (Math.random() - 0.5));
        hearings.push({
          ship: u,
          x: u.x,
          y: u.y,
          bearing: estBrg,
          estDist: Math.max(180, dist + distErr),
          trueDist: dist,
        });
      }
    }
    if (!hearings.length) return;

    const primary = hearings[0];
    const pan = Math.max(-1, Math.min(1, (enemy.x - state.cam.x) / 760));
    if (label.includes("BELL")) WW.Audio.playDistantBell(0.11, pan);
    else if (label.includes("CAPSTAN") || label.includes("CREAK") || label.includes("CABLE")) WW.Audio.playHullCreak(0.11, pan);

    let ghost = state.ghosts.find((g) => g.targetId === enemy.id);
    if (!ghost) {
      ghost = {
        targetId: enemy.id,
        estX: primary.x + Math.cos(primary.bearing) * primary.estDist,
        estY: primary.y + Math.sin(primary.bearing) * primary.estDist,
        originX: primary.x,
        originY: primary.y,
        bearing: primary.bearing,
        estDist: primary.estDist,
        arcSpread: 0.24,
        estAngle: enemy.angle + (Math.random() - 0.5) * 0.45,
        scale: enemy.scale,
        triangulated: false,
        life: 22.0,
        maxLife: 22.0,
        label,
        heardBy: primary.ship.id,
        prevRay: { x: primary.x, y: primary.y, bearing: primary.bearing, shipId: primary.ship.id, time: state.time },
      };
      state.ghosts.push(ghost);
    } else {
      ghost.life = 22.0;
      ghost.label = label;
      ghost.originX = primary.x;
      ghost.originY = primary.y;
      ghost.bearing = primary.bearing;
      ghost.estDist = primary.estDist;
    }

    let triPt = null;
    if (hearings.length >= 2) {
      for (let i = 0; i < hearings.length && !triPt; i++) {
        for (let j = i + 1; j < hearings.length && !triPt; j++) {
          const h1 = hearings[i], h2 = hearings[j];
          if (Math.hypot(h1.x - h2.x, h1.y - h2.y) > 165) {
            triPt = intersectRays(h1.x, h1.y, h1.bearing, h2.x, h2.y, h2.bearing);
          }
        }
      }
    }
    if (!triPt && ghost.prevRay && ghost.prevRay.shipId !== primary.ship.id && (state.time - ghost.prevRay.time) < 22) {
      triPt = intersectRays(ghost.prevRay.x, ghost.prevRay.y, ghost.prevRay.bearing, primary.x, primary.y, primary.bearing);
    }

    if (triPt) {
      ghost.estX = triPt.x;
      ghost.estY = triPt.y;
      ghost.estAngle = enemy.angle;
      ghost.arcSpread = 0.08;
      ghost.triangulated = true;
      ghost.label = "TRIANGULATED FIX";
      ghost.life = 28.0;
      WW.Audio.playChalkMark();
      if (!state.triangulationNotified) {
        state.triangulationNotified = true;
        engine.pushCodec("bowen", "Cross-bearings from Mutine and Vanguard lock onto a French hull in the mist—chalked her exact fix on the chart, Admiral.", false);
      }
    } else {
      ghost.estX = primary.x + Math.cos(primary.bearing) * primary.estDist;
      ghost.estY = primary.y + Math.sin(primary.bearing) * primary.estDist;
      ghost.arcSpread = 0.22;
      ghost.triangulated = false;
      ghost.prevRay = { x: primary.x, y: primary.y, bearing: primary.bearing, shipId: primary.ship.id, time: state.time };
    }
  }

  function updateFrenchBeliefs(state, engine, dt) {
    const frSensors = state.ships.filter((s) => s.faction === "FR" && !s.sunk && !s.struck && s.active);
    const ukTargets = state.ships.filter((s) => s.faction === "UK" && !s.sunk && s.active);

    for (let i = state.frBeliefs.length - 1; i >= 0; i--) {
      const b = state.frBeliefs[i];
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= Math.pow(0.96, dt);
      b.vy *= Math.pow(0.96, dt);
      b.confidence = Math.max(0, b.confidence - dt * (b.isDecoy ? 0.018 : 0.025));
      if (b.age > 55 || b.confidence <= 0.05) {
        state.frBeliefs.splice(i, 1);
      }
    }

    // If Lantern Cipher Spoof is active, French officers pause in confusion at medium range (> 210px)
    const spoofed = (state.cipherSpoofTimer || 0) > 0;

    function upsertBelief(key, x, y, vx, vy, angle, conf, kind, isFireship, isDecoy, decoyId) {
      let b = state.frBeliefs.find((item) => item.key === key);
      if (!b) {
        b = { key, x, y, vx, vy, angle, confidence: conf, age: 0, kind, isFireship: !!isFireship, isDecoy: !!isDecoy, decoyId: decoyId || null };
        state.frBeliefs.push(b);
      } else {
        b.x = x; b.y = y;
        b.vx = vx; b.vy = vy;
        b.angle = angle;
        b.confidence = Math.max(b.confidence, conf);
        b.age = 0;
        b.kind = kind;
        b.isFireship = !!isFireship;
      }
      return b;
    }

    const seenUKIds = new Set();
    for (const u of ukTargets) {
      u.inSmokeCover = false;
      let sawBy = null;
      let smokedFromAny = false;

      for (const f of frSensors) {
        const res = canSee(f, u, state);
        if (res.smoked && !res.visible && res.dist < 580) smokedFromAny = true;
        if (res.visible) {
          if (u.falseColors && !state.infamy && res.dist > 260) continue;
          if (spoofed && res.dist > 210 && !(u.isFireship && u.ignited)) continue;
          sawBy = f;
          break;
        }
      }

      if (!sawBy && state.fort && state.fort.hp > 0) {
        const fRes = canSee({ x: state.fort.x, y: state.fort.y, isScout: false }, u, state);
        if (fRes.visible && (!u.falseColors || state.infamy || fRes.dist <= 260) && !spoofed) {
          sawBy = { id: "fort", isScout: false, x: state.fort.x, y: state.fort.y };
        }
      }

      if (sawBy) {
        seenUKIds.add(u.id);
        const speedPx = u.speedKts * 2.0;
        upsertBelief(
          u.id,
          u.x, u.y,
          Math.cos(u.angle) * speedPx,
          Math.sin(u.angle) * speedPx,
          u.angle,
          1.0,
          u.muzzleGlow > 0.1 ? "FLASH" : "VISUAL",
          u.isFireship && u.ignited,
          false,
          null
        );

        if (sawBy.isScout && !state.frenchAlerted && sawBy.id !== "fort") {
          engine.triggerFrenchAlert(sawBy, u);
        }
      } else if (smokedFromAny) {
        u.inSmokeCover = true;
        if (u.isFlagship && !state.smokeStealthNotified && state.frBeliefs.some((b) => b.key === u.id)) {
          state.smokeStealthNotified = true;
          engine.pushCodec("bowen", "Powder smoke rolling thick across our quarter—the French have lost our silhouette! A clean moment to alter course or cut a decoy adrift.", false);
        }
      }
    }

    // Optical spotting of Decoy Lantern Rafts
    for (const d of state.decoys) {
      let sawDecoy = null;
      let sawMinDist = 9999;
      for (const f of frSensors) {
        const res = canSee(f, { x: d.x, y: d.y, isDecoy: true }, state);
        if (res.visible) {
          sawDecoy = f;
          sawMinDist = Math.min(sawMinDist, res.dist);
        }
      }
      if (!sawDecoy) continue;

      const vanguard = ukTargets.find((u) => u.isFlagship);
      const vanguardSeen = vanguard && seenUKIds.has(vanguard.id);
      const bustedByProximity = vanguardSeen && Math.hypot(vanguard.x - d.x, vanguard.y - d.y) < 340;

      if (bustedByProximity || sawMinDist < 155) {
        d.exposed = true;
        state.frBeliefs = state.frBeliefs.filter((b) => b.decoyId !== d.id);
        if (!d.exposedNotified) {
          d.exposedNotified = true;
          engine.pushCodec("villeneuve", "A barrel lantern adrift on timber planks. Does the English admiral think us blind? Hold the channel!", true);
        }
      } else if (!d.exposed) {
        const vx = Math.cos(d.driftAngle) * 7.5;
        const vy = Math.sin(d.driftAngle) * 7.5;
        upsertBelief("decoy_" + d.id, d.x, d.y, vx, vy, d.driftAngle, 0.96, "LANTERN", false, true, d.id);

        if (!state.decoyBaitedNotified && state.frenchAlerted) {
          state.decoyBaitedNotified = true;
          engine.pushCodec("hardy", "Our lanterns are hooded and the decoy glows dead on our old bearing—the French are turning after our ghost!", false);
        }
      }
    }
  }

  function step(state, engine, dt) {
    const ukShips = state.ships.filter((s) => s.faction === "UK" && !s.sunk && s.active);
    const frShips = state.ships.filter((s) => s.faction === "FR" && !s.sunk && s.active);

    for (const s of state.ships) {
      s.muzzleGlow = Math.max(0, (s.muzzleGlow || 0) - dt);
      s.signalHoistTimer = Math.max(0, (s.signalHoistTimer || 0) - dt);
      s.answerLanternTimer = Math.max(0, (s.answerLanternTimer || 0) - dt);
    }

    for (const e of frShips) {
      let seen = false;
      for (const u of ukShips) {
        const res = canSee(u, e, state);
        if (res.visible) {
          seen = true;
          break;
        }
      }

      if (seen) {
        e.spotted = true;
        e.spottedTimer = 2.0;
        e.lastKnown = {
          x: e.x,
          y: e.y,
          angle: e.angle,
          speedKts: e.speedKts,
          anchored: !!e.anchored,
          time: state.time,
        };
        state.ghosts = state.ghosts.filter((g) => g.targetId !== e.id);
      } else {
        e.spottedTimer = Math.max(0, e.spottedTimer - dt);
        if (e.spottedTimer <= 0) e.spotted = false;
      }

      if (!e.spotted && !e.struck) {
        e.acousticTimer -= dt;
        if (e.acousticTimer <= 0) {
          e.acousticTimer = 5.0 + Math.random() * 4.0;
          const label = e.anchored
            ? (Math.random() < 0.5 ? "ANCHOR CABLE" : "SHIP'S BELL")
            : (Math.random() < 0.45 ? "SHIP'S BELL" : "TIMBER CREAK");
          registerUKAcoustic(e, label, 1.0, state, engine);
        }
      }
    }

    for (let i = state.ghosts.length - 1; i >= 0; i--) {
      state.ghosts[i].life -= dt;
      if (state.ghosts[i].life <= 0) state.ghosts.splice(i, 1);
    }

    updateFrenchBeliefs(state, engine, dt);
  }

  return { step, canSee, smokeOcclusion, computeSignalDelay, getSignalLink, registerUKAcoustic, normAng, angleDiff };
})();

// WOODEN WALLS 1798 — 1:1 GRAND FLEET DIVISIONAL SEAMANSHIP AI (v10)
// - HMS Vanguard (FLAG) + Any Manual-Helm Ship obeys Binnacle & Canvas Telegraph directly/relayed
// - Foley's Inshore Van Division (Goliath -> Zealous -> Orion -> Audacious -> Theseus) threads the 3½-fm Inshore Passage!
// - Nelson's Seaward Center/Rear Division (Minotaur -> Defence -> Bellerophon -> Majestic -> Leander -> Swiftsure -> Alexander) doubles outside!
// - Signal 48 Auto-Anchor Abreast assigns each British 74 its own unengaged French Ship of the Line down the crescent!
window.WW = window.WW || {};

WW.AdmiralAI = (function () {
  const MAX_SPRING_RAD = 0.49; // ±28 deg spring-cable winching range while anchored

  function normAng(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function angleDiff(target, current) {
    return normAng(target - current);
  }

  function reefProximity(x, y, reefs, pad = 34) {
    let worst = 999;
    let nearest = null;
    for (const r of reefs) {
      const dx = x - r.x;
      const dy = y - r.y;
      const c = Math.cos(-(r.angle || 0));
      const s = Math.sin(-(r.angle || 0));
      const rx = dx * c - dy * s;
      const ry = dy * c + dx * s;
      const q = Math.hypot(rx / (r.rx + pad), ry / (r.ry + pad));
      if (q < worst) {
        worst = q;
        nearest = r;
      }
    }
    return { distNorm: worst, reef: nearest };
  }

  function sampleWakeAtDist(leader, targetBack = 220) {
    const pts = [{ x: leader.x, y: leader.y }];
    if (leader.wake && leader.wake.length > 0) {
      for (let i = leader.wake.length - 1; i >= 0; i--) {
        pts.push(leader.wake[i]);
      }
    }
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      const seg = Math.hypot(dx, dy);
      if (acc + seg >= targetBack && seg > 0.1) {
        const frac = (targetBack - acc) / seg;
        return {
          x: pts[i - 1].x + dx * frac,
          y: pts[i - 1].y + dy * frac,
          heading: Math.atan2(pts[i - 1].y - pts[i].y, pts[i - 1].x - pts[i].x),
        };
      }
      acc += seg;
    }
    return {
      x: leader.x - Math.cos(leader.angle) * targetBack,
      y: leader.y - Math.sin(leader.angle) * targetBack,
      heading: leader.angle,
    };
  }

  function computeWindSafeHeading(ship, desiredAng, windAngle, dt) {
    const upwind = normAng(windAngle + Math.PI);
    const offGoal = angleDiff(desiredAng, upwind);
    const NO_GO = 0.78;
    const TACK_ANG = NO_GO + 0.08;

    if (Math.abs(offGoal) < NO_GO) {
      ship.isTacking = true;
      if (Math.abs(offGoal) > 0.20) {
        ship.tackSide = offGoal >= 0 ? 1 : -1;
        ship.tackTimer = 14.0;
      } else {
        ship.tackTimer = (ship.tackTimer || 0) - dt;
        if (!ship.tackSide || ship.tackTimer <= 0) {
          ship.tackSide = -(ship.tackSide || 1);
          ship.tackTimer = 14.0;
        }
      }
      return normAng(upwind + ship.tackSide * TACK_ANG);
    }

    ship.isTacking = false;
    ship.tackTimer = 0;
    return desiredAng;
  }

  function steerToward(ship, targetAngle, dt) {
    const err = angleDiff(targetAngle, ship.angle);
    const desiredRudder = Math.max(-1, Math.min(1, err * 2.1 - (ship.omega || 0) * 10.5));
    ship.rudder += (desiredRudder - ship.rudder) * Math.min(1, dt * 1.9);
  }

  function avoidHazards(ship, safeAng, reefs, fort, windAngle, ignoreReef, state) {
    let ang = safeAng;
    let avoiding = false;
    const upwind = normAng(windAngle + Math.PI);

    if (!ignoreReef) {
      const probes = [ang, ship.angle];
      for (let p = 0; p < probes.length && !avoiding; p++) {
        const probeAng = probes[p];
        let hitReef = null;
        for (const dist of [105, 195, 290]) {
          const px = ship.x + Math.cos(probeAng) * dist;
          const py = ship.y + Math.sin(probeAng) * dist;
          const rInfo = reefProximity(px, py, reefs, 30);
          if (rInfo.distNorm < 1.03 && rInfo.reef) {
            hitReef = rInfo.reef;
            break;
          }
        }
        if (hitReef) {
          const away = Math.atan2(ship.y - hitReef.y, ship.x - hitReef.x);
          const cw = normAng(away + Math.PI * 0.48);
          const ccw = normAng(away - Math.PI * 0.48);
          const cwPen = Math.abs(angleDiff(cw, upwind)) < 0.72 ? 0.85 : 0;
          const ccwPen = Math.abs(angleDiff(ccw, upwind)) < 0.72 ? 0.85 : 0;
          const sCw = Math.abs(angleDiff(cw, safeAng)) + cwPen;
          const sCcw = Math.abs(angleDiff(ccw, safeAng)) + ccwPen;
          ang = sCw <= sCcw ? cw : ccw;
          avoiding = true;
        }
      }
    }

    if (fort) {
      const fx = ship.x + Math.cos(ang) * 185;
      const fy = ship.y + Math.sin(ang) * 185;
      if (Math.hypot(fx - fort.x, fy - fort.y) < fort.islandRadius + 70) {
        const away = Math.atan2(ship.y - fort.y, ship.x - fort.x);
        ang = normAng(away + (angleDiff(ang, away) >= 0 ? 0.48 : -0.48));
        avoiding = true;
      }
    }

    if (!ship.isConvoyEscape) {
      const maxW = (state.worldHalfW || 1850) - 180;
      const maxH = (state.worldHalfH || 1150) - 160;
      const lookX = ship.x + Math.cos(ang) * 230;
      const lookY = ship.y + Math.sin(ang) * 230;
      if (Math.abs(lookX) > maxW || Math.abs(lookY) > maxH) {
        const toCenter = Math.atan2(20 - ship.y, 120 - ship.x);
        ang = computeWindSafeHeading(ship, toCenter, windAngle, 0);
      }
    }

    return { ang, avoiding };
  }

  function findBestBroadsideTarget(ship, side, enemies, state) {
    const isUK = ship.faction === "UK";
    const usesManualOrdnance = isUK && (ship.isFlagship || ship.manualAmmo);
    const sideAmmo = (ship.sideAmmo && ship.sideAmmo[side]) ? ship.sideAmmo[side] : ship.ammo;
    const ammoCfg = WW.CampaignData.AMMO_TYPES[sideAmmo] || WW.CampaignData.AMMO_TYPES.ROUND;
    const baseMaxRange = ship.isScout ? 445 : (ship.guns >= 80 ? 560 : 525);
    const maxRange = usesManualOrdnance ? (baseMaxRange * ammoCfg.rangeMult) : baseMaxRange;

    const sideAng = normAng(ship.angle + (side === "stbd" ? Math.PI / 2 : -Math.PI / 2));
    let bestTarget = null;
    let bestScore = -1;
    let bestIsRake = false;
    let bestDist = 9999;

    const spoofed = !isUK && (state.cipherSpoofTimer || 0) > 0;

    for (const e of enemies) {
      if (e.sunk || e.struck || !e.active) continue;
      const dx = e.x - ship.x;
      const dy = e.y - ship.y;
      if (Math.abs(dx) > maxRange || Math.abs(dy) > maxRange) continue; // Fast AABB pre-filter!

      const brg = Math.atan2(dy, dx);
      const offArc = Math.abs(angleDiff(brg, sideAng));
      if (offArc > 0.44) continue;

      const vis = WW.IntelSystem.canSee(ship, e, state);
      if (!vis.visible) continue;
      if (!isUK && e.falseColors && !state.infamy && vis.dist > 260) continue;
      if (spoofed && vis.dist > 210) continue;
      if (vis.dist > maxRange) continue;

      const hitAngleRelTarget = Math.abs(angleDiff(Math.atan2(-dy, -dx), e.angle));
      const isRake = hitAngleRelTarget < 0.46 || hitAngleRelTarget > Math.PI - 0.46;

      const score = (680 - vis.dist) + (isRake ? 320 : 0) + (e.isFlagship ? 70 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestTarget = e;
        bestIsRake = isRake;
        bestDist = vis.dist;
      }
    }

    if (isUK && state.fort && state.fort.hp > 0) {
      const fdx = state.fort.x - ship.x;
      const fdy = state.fort.y - ship.y;
      const fDist = Math.hypot(fdx, fdy);
      if (fDist <= maxRange + 55) {
        const fBrg = Math.atan2(fdy, fdx);
        if (Math.abs(angleDiff(fBrg, sideAng)) <= 0.44) {
          const tau = WW.IntelSystem.smokeOcclusion(ship.x, ship.y, state.fort.x, state.fort.y, state.smokes);
          if (tau < 0.95) {
            const fScore = (620 - fDist);
            if (fScore > bestScore) {
              bestScore = fScore;
              bestTarget = { id: "fort", name: state.fort.name, x: state.fort.x, y: state.fort.y, isFort: true, rigging: 0 };
              bestIsRake = false;
              bestDist = fDist;
            }
          }
        }
      }
    }

    return bestTarget ? { target: bestTarget, isRake: bestIsRake, dist: bestDist } : null;
  }

  function updateAnchoredSpring(ship, enemies, state, dt) {
    const base = ship.anchorBaseAngle !== undefined ? ship.anchorBaseAngle : ship.angle;
    let targetHeading = base;

    if (ship.faction === "UK" && (ship.isFlagship || ship.manualHelm)) {
      targetHeading = ship.orderedHeading;
      ship.aiStatus = "ANCHORED • SPRING CAPSTAN";
    } else {
      let bestTarget = null;
      let bestDist = 9999;

      if (ship.faction === "UK") {
        for (const e of enemies) {
          if (!e.spotted) continue;
          const d = Math.hypot(e.x - ship.x, e.y - ship.y);
          if (d < 640 && d < bestDist) { bestDist = d; bestTarget = e; }
        }
      } else {
        for (const b of state.frBeliefs) {
          const d = Math.hypot(b.x - ship.x, b.y - ship.y);
          if (d < 660 && d < bestDist) { bestDist = d; bestTarget = b; }
        }
      }

      if (bestTarget) {
        const toE = Math.atan2(bestTarget.y - ship.y, bestTarget.x - ship.x);
        const opt1 = normAng(toE + Math.PI / 2);
        const opt2 = normAng(toE - Math.PI / 2);
        const bestBroad = Math.abs(angleDiff(opt1, base)) <= Math.abs(angleDiff(opt2, base)) ? opt1 : opt2;
        const clamped = Math.max(-MAX_SPRING_RAD, Math.min(MAX_SPRING_RAD, angleDiff(bestBroad, base)));
        targetHeading = normAng(base + clamped);
        ship.aiStatus = "ANCHORED • SPRINGING";
      } else {
        ship.aiStatus = "ANCHORED ON SPRING";
      }
    }

    const relTarget = Math.max(-MAX_SPRING_RAD, Math.min(MAX_SPRING_RAD, angleDiff(targetHeading, base)));
    const clampedGoal = normAng(base + relTarget);
    const err = angleDiff(clampedGoal, ship.angle);
    const maxWinchRate = 0.062;
    const stepAng = Math.max(-maxWinchRate * dt, Math.min(maxWinchRate * dt, err * 1.5 * dt));
    ship.angle = normAng(ship.angle + stepAng);
    ship.omega = 0;
    ship.rudder = 0;
  }

  function evaluateAIGunnery(ship, enemies, state, engine) {
    if (ship.sunk || ship.struck || ship.isFireship || ship.isTargetHulk || !ship.active) return;

    const isUK = ship.faction === "UK";

    // Compute live Port/Starboard Bearing Locks for commanded ship every tick, or for ready AI batteries!
    if (isUK) {
      const isCmd = ship.id === state.commandShipId || ship.id === state.inspectedShipId;
      const anyReady = ship.reload.port <= 0.1 || ship.reload.stbd <= 0.1;
      if (isCmd || anyReady) {
        ship.bearingLock = {
          port: findBestBroadsideTarget(ship, "port", enemies, state),
          stbd: findBestBroadsideTarget(ship, "stbd", enemies, state),
        };
      }
    }

    if ((state.stunnedSilenceTimer || 0) > 0) return;
    if (isUK && ship.darkShip) return;

    if (isUK) {
      if (!ship.autoFire) return;
      if (ship.falseColors && !state.infamy) return;

      for (const side of ["port", "stbd"]) {
        if (ship.reload[side] > 0) continue;
        const cand = ship.bearingLock && ship.bearingLock[side];
        if (!cand) continue;
        if (!ship.isFlagship && !ship.manualAmmo) {
          if (cand.target.isPriorityTarget && cand.target.rigging > 22) ship.ammo = "CHAIN";
          else if (ship.isScout && cand.target.rigging > 42 && !cand.target.isFort) ship.ammo = "CHAIN";
          else if (cand.isRake && cand.dist < 260 && !cand.target.isFort) ship.ammo = "GRAPE";
          else if (cand.dist < 260 && ship.guns >= 64) ship.ammo = "DOUBLE";
          else ship.ammo = "ROUND";
          if (ship.sideAmmo) ship.sideAmmo[side] = ship.ammo;
        }
        engine.fireBroadside(ship, side, cand.target, cand.isRake);
      }
      return;
    }

    for (const side of ["port", "stbd"]) {
      if (ship.reload[side] > 0) continue;
      const cand = findBestBroadsideTarget(ship, side, enemies, state);
      if (!cand) continue;

      if (ship.isScout && cand.target.rigging > 42) ship.ammo = "CHAIN";
      else if (cand.isRake && cand.dist < 260) ship.ammo = "GRAPE";
      else if (cand.dist < 260 && ship.guns >= 64) ship.ammo = "DOUBLE";
      else ship.ammo = "ROUND";
      if (ship.sideAmmo) ship.sideAmmo[side] = ship.ammo;

      engine.fireBroadside(ship, side, cand.target, cand.isRake);
    }
  }

  function pickFrenchBelief(ship, state) {
    if (!state.frBeliefs.length) return null;
    let best = null;
    let bestScore = -1;
    for (const b of state.frBeliefs) {
      const d = Math.hypot(b.x - ship.x, b.y - ship.y);
      let score = b.confidence * 420 - d * 0.25;
      if (b.isFireship) score += 550;
      if (b.isDecoy) score += 115;
      if (score > bestScore) { bestScore = score; best = b; }
    }
    return best;
  }

  function cycleWaypoints(ship, waypoints, clampAtEnd = false) {
    if (!waypoints || !waypoints.length) return null;
    const rawIdx = ship.wpIndex || 0;
    const idx = clampAtEnd ? Math.min(waypoints.length - 1, rawIdx) : (rawIdx % waypoints.length);
    const wp = waypoints[idx];
    if (Math.hypot(wp.x - ship.x, wp.y - ship.y) < 125) {
      ship.wpIndex = clampAtEnd ? Math.min(waypoints.length - 1, idx + 1) : ((idx + 1) % waypoints.length);
      return waypoints[ship.wpIndex];
    }
    return wp;
  }

  // Follow an immediate sailing predecessor in a multi-ship division column (220px clear wake interval!)
  function steerFollowLeader(ship, leader) {
    const slot = sampleWakeAtDist(leader, 220);
    const lfx = Math.cos(leader.angle), lfy = Math.sin(leader.angle);
    const relX = ship.x - leader.x, relY = ship.y - leader.y;
    const alongAhead = relX * lfx + relY * lfy;
    const distLeader = Math.hypot(relX, relY);
    const distSlot = Math.hypot(slot.x - ship.x, slot.y - ship.y);
    const speedMatch = Math.max(0.32, leader.sailLevel) * (leader.maxSpeed / ship.maxSpeed);

    let wantAng, desiredSail;
    if (alongAhead > -125 && distLeader < 210) {
      const lat = relX * (-lfy) + relY * lfx;
      wantAng = normAng(leader.angle + (lat >= 0 ? 0.26 : -0.26));
      desiredSail = Math.max(0.10, speedMatch * 0.34);
    } else if (distSlot < 48) {
      wantAng = slot.heading;
      desiredSail = speedMatch;
    } else {
      const toSlot = Math.atan2(slot.y - ship.y, slot.x - ship.x);
      const blend = Math.min(1.0, distSlot / 150);
      wantAng = normAng(slot.heading + angleDiff(toSlot, slot.heading) * blend);
      desiredSail = Math.max(0.20, Math.min(0.95, speedMatch * (0.86 + Math.min(0.42, distSlot / 320))));
    }
    return { wantAng, desiredSail };
  }

  // Find the active, non-anchored, non-grounded predecessor ahead of `ship` inside its division chain!
  function findActiveChainPredecessor(ship, ships, vanguard) {
    const sameDiv = ships.filter((s) =>
      s.faction === "UK" && s.active && !s.sunk && !s.isFireship && !s.isScout && s.division === ship.division
    );
    const myIdx = sameDiv.findIndex((s) => s.id === ship.id);
    // Walk forward through our division to find the nearest sailing ship ahead of us!
    for (let i = myIdx - 1; i >= 0; i--) {
      const cand = sameDiv[i];
      if (!cand.anchored && !cand.anchoring && !cand.grounded) return cand;
    }
    // For Seaward CENTER division, the head of the column follows Flagship HMS Vanguard (if Vanguard is under sail)!
    if (ship.division === "CENTER" && vanguard && !vanguard.anchored && !vanguard.anchoring && !vanguard.grounded) {
      return vanguard;
    }
    return null;
  }

  // Signal 48 ("Anchor Abreast Enemy"): Nelson's Leapfrog Nile Anchoring!
  // Each British 74 checks if she has drawn abreast of an anchored/spotted French line ship that doesn't already
  // have a friendly ship anchored on THIS side (inshore vs seaward), and drops her stern anchor automatically!
  function checkAutoAnchorAbreast(ship, enemies, allies, engine) {
    if (!ship.autoAnchorArmed || ship.anchored || ship.anchoring || ship.anchorsLeft <= 0) return false;
    const isInshoreDiv = ship.division === "VAN" && ship.signalOrder === "DOUBLE_INSHORE";

    for (const fr of enemies) {
      if (!fr.spotted || fr.sunk || fr.struck || fr.isScout) continue;
      const d = Math.hypot(fr.x - ship.x, fr.y - ship.y);
      if (d > 205) continue;

      // Check along-axis alignment: wait until we draw nearly abreast of her beam (|along| < 62px)!
      const fx = Math.cos(fr.angle), fy = Math.sin(fr.angle);
      const rx = ship.x - fr.x, ry = ship.y - fr.y;
      const along = rx * fx + ry * fy;
      if (Math.abs(along) > 64) continue;

      // Check if an allied 74 is ALREADY anchored on the same side of this specific French warship!
      const mySideSign = (rx * fy - ry * fx) >= 0 ? 1 : -1;
      const sideTaken = allies.some((a) => {
        if (!a.anchored && !a.anchoring) return false;
        if (Math.hypot(a.x - fr.x, a.y - fr.y) > 225) return false;
        const arx = a.x - fr.x, ary = a.y - fr.y;
        const aSign = (arx * fy - ary * fx) >= 0 ? 1 : -1;
        return aSign === mySideSign || (!fr.anchored && Math.hypot(a.x - ship.x, a.y - ship.y) < 170);
      });
      if (sideTaken) continue;

      // If Inshore Van, prefer anchoring on the inshore (port/south) beam!
      if (isInshoreDiv && ship.y < fr.y + 45) continue;

      ship.autoAnchorArmed = false;
      ship.darkShip = false;
      engine.toggleSternAnchor(ship.id);
      return true;
    }
    return false;
  }

  function updateShipAI(ship, engine, dt) {
    if (ship.sunk || ship.struck || !ship.active) {
      ship.targetSail = 0;
      ship.rudder = 0;
      if (ship.faction === "UK") ship.bearingLock = { port: null, stbd: null };
      return;
    }

    const state = engine.state;
    const { ships, reefs, windAngle, windKts, fort } = state;
    const enemies = ships.filter((s) => s.faction !== ship.faction && !s.sunk && !s.struck && s.active);
    const allies = ships.filter((s) => s.faction === ship.faction && s.id !== ship.id && !s.sunk && s.active);

    if (ship.anchoring) {
      ship.targetSail = 0;
      ship.rudder *= 0.85;
      ship.aiStatus = "SNUBBING CABLE";
      evaluateAIGunnery(ship, enemies, state, engine);
      return;
    }

    if (ship.anchored) {
      ship.targetSail = 0;
      if (ship.faction === "FR" && !ship.isOrient) {
        const fireThreat = state.frBeliefs.find((b) => b.isFireship && Math.hypot(b.x - ship.x, b.y - ship.y) < 520);
        if (fireThreat) {
          engine.cutAnchorCable(ship);
          engine.pushCodec("villeneuve", `${ship.name}, cut your cables at once! The English fireship is bearing down on your bow!`, true);
          return;
        }
      }
      updateAnchoredSpring(ship, enemies, state, dt);
      evaluateAIGunnery(ship, enemies, state, engine);
      return;
    }

    if ((ship.foulTimer || 0) > 0) {
      ship.targetSail = ship.isFlagship ? Math.max(0.38, ship.sailLevel) : 0.38;
      ship.aiStatus = "FOULED • SHOVING OFF";
      if (ship.foulPartner) {
        const away = Math.atan2(ship.y - ship.foulPartner.y, ship.x - ship.foulPartner.x);
        const goal = (ship.isFlagship && Math.abs(angleDiff(ship.orderedHeading, away)) < 1.25)
          ? ship.orderedHeading
          : away;
        steerToward(ship, goal, dt);
      }
      evaluateAIGunnery(ship, enemies, state, engine);
      return;
    }

    if (ship.grounded) {
      ship.targetSail = 0.18;
      ship.aiStatus = ship.id === "culloden" ? "FAST ON REEF • BEACON" : "AGROUND • KEDGING";
      const rInfo = reefProximity(ship.x, ship.y, reefs, 65);
      if (rInfo.reef) {
        const escapeAng = Math.atan2(ship.y - rInfo.reef.y, ship.x - rInfo.reef.x);
        steerToward(ship, escapeAng, dt);
      }
      evaluateAIGunnery(ship, enemies, state, engine);
      return;
    }

    // Check Signal 48 Leapfrog Auto-Anchor Abreast for British Line Ships!
    if (ship.faction === "UK" && !ship.isFlagship && !ship.isScout && !ship.isFireship) {
      if (checkAutoAnchorAbreast(ship, enemies, allies, engine)) return;
    }

    // =========================================================================
    // A. DIRECT OR RELAYED BINNACLE HELM (Flagship + Any Escort/Division Lead under Relayed Helm!)
    // =========================================================================
    if (ship.faction === "UK" && (ship.isFlagship || (ship.manualHelm && !ship.ignited))) {
      const cIdx = ship.canvasIdx !== undefined ? ship.canvasIdx : 2;
      const canvasCfg = WW.CampaignData.CANVAS_STATES[cIdx] || WW.CampaignData.CANVAS_STATES[2];
      ship.targetSail = canvasCfg.sail;

      const aheadReef = reefProximity(
        ship.x + Math.cos(ship.angle) * 210,
        ship.y + Math.sin(ship.angle) * 210,
        reefs, 26
      );
      if (aheadReef.distNorm < 1.05 && (ship.reefWarnCd || 0) <= 0) {
        ship.reefWarnCd = 18;
        engine.pushCodec("bowen", `By the mark three! ${aheadReef.reef ? aheadReef.reef.name : "Shoal water"} dead ahead of ${ship.name}—put the Binnacle over, Admiral!`, false);
      }
      ship.reefWarnCd = Math.max(0, (ship.reefWarnCd || 0) - dt);

      let steerAng = ship.orderedHeading;
      if (!ship.isFlagship) {
        const hazEsc = avoidHazards(ship, steerAng, reefs, fort, windAngle, false, state);
        if (hazEsc.avoiding) steerAng = hazEsc.ang;
      }

      const relWind = Math.abs(angleDiff(steerAng, normAng(windAngle + Math.PI)));
      ship.isTacking = relWind < 0.72;
      ship.aiStatus = ship.takenAback
        ? "TAKEN ABACK!"
        : (ship.isTacking ? "PINCHING WIND" : (ship.isFlagship ? canvasCfg.name.toUpperCase() : `RELAYED • ${canvasCfg.short.toUpperCase()}`));
      steerToward(ship, steerAng, dt);
      evaluateAIGunnery(ship, enemies, state, engine);
      return;
    }

    let wantAng = ship.angle;
    let desiredSail = 0.65;
    let ignoreReef = false;

    // =========================================================================
    // B. ROYAL NAVY MULTI-DIVISION GRAND FLEET AI (VAN, CENTER & SCOUT)
    // =========================================================================
    if (ship.faction === "UK") {
      const vanguard = ships.find((s) => s.id === "vanguard" && !s.sunk);
      const spottedEnemies = enemies.filter((e) => e.spotted);
      const primaryGhost = state.ghosts[0] || null;

      if (ship.isFireship) {
        if (ship.ignited) {
          const prey = spottedEnemies.find((e) => e.isFlagship) || spottedEnemies[0];
          if (prey) wantAng = Math.atan2(prey.y - ship.y, prey.x - ship.x);
          else if (primaryGhost) wantAng = Math.atan2(primaryGhost.estY - ship.y, primaryGhost.estX - ship.x);
          else wantAng = ship.orderedHeading;
          desiredSail = 1.0;
          ignoreReef = true;
          ship.aiStatus = "ABLAZE • HELM LASHED";
        } else if (vanguard) {
          const hx = vanguard.x - Math.cos(vanguard.angle) * 290 - Math.sin(vanguard.angle) * 140;
          const hy = vanguard.y - Math.sin(vanguard.angle) * 290 + Math.cos(vanguard.angle) * 140;
          const dh = Math.hypot(hx - ship.x, hy - ship.y);
          wantAng = dh > 70 ? Math.atan2(hy - ship.y, hx - ship.x) : vanguard.angle;
          desiredSail = dh > 140 ? 0.72 : Math.max(0.25, vanguard.sailLevel * 0.85);
          ship.aiStatus = "WINDWARD STANDBY";
        }
      } else if (ship.isScout) {
        // HMS MUTINE: Acoustic Triangulation, Culloden Reef Beacon, or Flank Harassment
        const spottedE = spottedEnemies[0];
        const wideScout = ship.signalOrder === "SCOUT_TRIANGULATE";

        if (spottedE && !ship.darkShip && !wideScout) {
          const d = Math.hypot(spottedE.x - ship.x, spottedE.y - ship.y);
          const toE = Math.atan2(spottedE.y - ship.y, spottedE.x - ship.x);
          wantAng = d < 350 ? normAng(toE + Math.PI * 0.66) : normAng(toE + Math.PI * 0.42);
          desiredSail = 0.74;
          ship.aiStatus = "HARASSING FLANK";
        } else if (primaryGhost && (!primaryGhost.triangulated || wideScout) && vanguard) {
          const perp = normAng(primaryGhost.bearing + Math.PI / 2);
          const maxW = (state.worldHalfW || 1850) - 320;
          const maxH = (state.worldHalfH || 1150) - 260;
          const px = Math.max(-maxW, Math.min(maxW, vanguard.x + Math.cos(perp) * 410));
          const py = Math.max(-maxH, Math.min(maxH, vanguard.y + Math.sin(perp) * 410));
          const distP = Math.hypot(px - ship.x, py - ship.y);
          wantAng = distP > 65 ? Math.atan2(py - ship.y, px - ship.x) : vanguard.angle;
          desiredSail = distP > 110 ? 0.80 : 0.44;
          ship.aiStatus = "SIGNAL 31 • TRIANGULATING";
        } else if (vanguard) {
          const vfx = Math.cos(vanguard.angle), vfy = Math.sin(vanguard.angle);
          const offDist = wideScout ? 430 : 320;
          const maxW = (state.worldHalfW || 1850) - 280;
          const maxH = (state.worldHalfH || 1150) - 240;
          const sx = Math.max(-maxW, Math.min(maxW, vanguard.x + Math.cos(vanguard.angle - 0.60) * offDist));
          const sy = Math.max(-maxH, Math.min(maxH, vanguard.y + Math.sin(vanguard.angle - 0.60) * offDist));
          const dxS = sx - ship.x, dyS = sy - ship.y;
          const distS = Math.hypot(dxS, dyS);
          const alongS = dxS * vfx + dyS * vfy;
          const vgRatio = Math.max(0.28, (vanguard.sailLevel * vanguard.maxSpeed) / ship.maxSpeed);

          if (alongS < -35 && distS < 230) {
            wantAng = vanguard.angle;
            desiredSail = vgRatio * 0.46;
          } else if (distS < 80) {
            const toS = Math.atan2(dyS, dxS);
            wantAng = normAng(vanguard.angle + angleDiff(toS, vanguard.angle) * (distS / 80));
            desiredSail = vgRatio * (0.88 + distS / 260);
          } else {
            wantAng = Math.atan2(dyS, dxS);
            desiredSail = Math.min(0.94, vgRatio * (1.0 + Math.min(0.38, distS / 380)));
          }
          ship.aiStatus = wideScout ? "SIGNAL 31 • WIDE SCOUT" : "SCREENING VAN";
        }
      } else {
        // SHIPS OF THE LINE IN `VAN` OR `CENTER` DIVISIONS!
        const mode = ship.signalOrder || "LINE_AHEAD";
        const pred = findActiveChainPredecessor(ship, ships, vanguard);

        // Find unengaged or next spotted enemy along the French battle line!
        const spottedLineEnemies = spottedEnemies
          .filter((e) => !e.isScout)
          .sort((a, b) => a.x - b.x);
        const nearestSpotted = spottedEnemies.reduce((best, e) => {
          const d = Math.hypot(e.x - ship.x, e.y - ship.y);
          return (!best || d < best.d) ? { e, d } : best;
        }, null);

        if (pred && mode !== "CLOSE_ACTION") {
          // Follow our division's lead ship in a crisp 220px Line-Ahead column (leapfrogging any ship that anchored!)
          const fol = steerFollowLeader(ship, pred);
          wantAng = fol.wantAng;
          desiredSail = fol.desiredSail;
          ship.aiStatus = mode === "DOUBLE_INSHORE"
            ? `INSHORE COLUMN (${pred.shortName})`
            : `COLUMN ASTERN ${pred.shortName.toUpperCase()}`;
        } else if (mode === "DOUBLE_INSHORE") {
          // LEAD SHIP OF FOLEY'S INSHORE VAN (e.g., HMS Goliath!):
          // Thread 145px south/inshore of the anchored French line from West to East!
          const nextInshoreTarget = spottedLineEnemies.find((e) => e.anchored && e.x > ship.x - 90)
            || spottedLineEnemies[spottedLineEnemies.length - 1];

          if (nextInshoreTarget) {
            const wpX = nextInshoreTarget.x + 80;
            const wpY = nextInshoreTarget.y + 148;
            wantAng = Math.atan2(wpY - ship.y, wpX - ship.x);
            desiredSail = ship.autoAnchorArmed ? 0.58 : 0.70;
            ship.aiStatus = "FOLEY • DOUBLING INSHORE";
          } else if (nearestSpotted) {
            const wpX = nearestSpotted.e.x + 60;
            const wpY = nearestSpotted.e.y + 155;
            wantAng = Math.atan2(wpY - ship.y, wpX - ship.x);
            desiredSail = 0.74;
            ship.aiStatus = "THREADING INSHORE";
          } else if (primaryGhost) {
            wantAng = Math.atan2((primaryGhost.estY + 145) - ship.y, primaryGhost.estX - ship.x);
            desiredSail = 0.74;
            ship.aiStatus = "INSHORE APPROACH";
          } else {
            // Hydrographic 3½-fm Aboukir / Roadstead Inshore Channel entry
            const entryX = state.chapterId === 4 ? -780 : 220;
            const entryY = state.chapterId === 4 ? 490 : 300;
            wantAng = Math.atan2(entryY - ship.y, entryX - ship.x);
            desiredSail = 0.76;
            ship.aiStatus = "MAKING FOR 3½-FM GAP";
          }
        } else if (mode === "SEAWARD_PASS" || (ship.division === "CENTER" && vanguard && (vanguard.anchored || vanguard.anchoring))) {
          // LEAD SHIP OF SEAWARD CENTER/REAR DIVISION (when Vanguard has anchored!):
          // Slide 150px north/seaward along the French line to engage unengaged center/rear French ships!
          const nextSeawardTarget = spottedLineEnemies.find((e) => e.x > ship.x - 60)
            || (nearestSpotted && nearestSpotted.e);

          if (nextSeawardTarget) {
            const wpX = nextSeawardTarget.x + 90;
            const wpY = nextSeawardTarget.y - 150;
            wantAng = Math.atan2(wpY - ship.y, wpX - ship.x);
            desiredSail = ship.autoAnchorArmed ? 0.58 : 0.68;
            ship.aiStatus = "DOUBLING SEAWARD";
          } else if (vanguard) {
            const passX = vanguard.x + 260;
            const passY = vanguard.y - 135;
            wantAng = Math.atan2(passY - ship.y, passX - ship.x);
            desiredSail = 0.66;
            ship.aiStatus = "PASSING FLAGSHIP SEAWARD";
          }
        } else if (mode === "CLOSE_ACTION" && (nearestSpotted || primaryGhost)) {
          // Distribute targets across our fleet using ship index offset so 12 ships don't dogpile 1 hull!
          let chosenE = nearestSpotted ? nearestSpotted.e : null;
          if (spottedEnemies.length > 1) {
            const hash = ship.id.charCodeAt(0) + ship.id.charCodeAt(ship.id.length - 1);
            const nonScout = spottedLineEnemies.length ? spottedLineEnemies : spottedEnemies;
            chosenE = nonScout[hash % nonScout.length];
          }
          if (chosenE) {
            const d = Math.hypot(chosenE.x - ship.x, chosenE.y - ship.y);
            const toE = Math.atan2(chosenE.y - ship.y, chosenE.x - ship.x);
            const sideBias = ship.division === "VAN" ? 145 : -145;
            if (d > 290) {
              wantAng = Math.atan2((chosenE.y + sideBias * 0.65) - ship.y, chosenE.x - ship.x);
              desiredSail = 0.84;
            } else {
              const opt1 = normAng(toE + Math.PI / 2);
              const opt2 = normAng(toE - Math.PI / 2);
              wantAng = Math.abs(angleDiff(opt1, ship.angle)) < Math.abs(angleDiff(opt2, ship.angle)) ? opt1 : opt2;
              desiredSail = 0.56;
            }
          } else if (primaryGhost) {
            wantAng = Math.atan2(primaryGhost.estY - ship.y, primaryGhost.estX - ship.x);
            desiredSail = 0.78;
          }
          ship.aiStatus = "SIGNAL 16 • CLOSE ACTION";
        } else if (vanguard) {
          // Lead of VAN division in default Signal 14 (Form Line Ahead):
          // Either sail in a parallel weather/inshore column abeam/ahead of Vanguard (if >3 UK 74s), or follow Vanguard's wake!
          const ukLineCount = ships.filter((s) => s.faction === "UK" && !s.isScout && !s.isFireship && s.active && !s.sunk).length;
          if (ship.division === "VAN" && ukLineCount >= 5) {
            const vx = vanguard.x + Math.cos(vanguard.angle) * 110 - Math.sin(vanguard.angle) * 195;
            const vy = vanguard.y + Math.sin(vanguard.angle) * 110 + Math.cos(vanguard.angle) * 195;
            const dv = Math.hypot(vx - ship.x, vy - ship.y);
            wantAng = dv > 75 ? Math.atan2(vy - ship.y, vx - ship.x) : vanguard.angle;
            desiredSail = Math.max(0.28, Math.min(0.92, vanguard.sailLevel * (0.92 + Math.min(0.35, dv / 340))));
            ship.aiStatus = "VAN DIVISION LEAD";
          } else {
            const fol = steerFollowLeader(ship, vanguard);
            wantAng = fol.wantAng;
            desiredSail = fol.desiredSail;
            ship.aiStatus = "SIGNAL 14 • LINE AHEAD";
          }
        }
      }
    }

    // =========================================================================
    // C. FRENCH RIVAL COMMANDERS (Strict Belief-Driven AI)
    // =========================================================================
    else {
      const belief = pickFrenchBelief(ship, state);
      const fireBelief = state.frBeliefs.find((b) => b.isFireship && Math.hypot(b.x - ship.x, b.y - ship.y) < 560);

      if (fireBelief) {
        wantAng = Math.atan2(ship.y - fireBelief.y, ship.x - fireBelief.x);
        desiredSail = 1.0;
        ship.aiStatus = "WEARING FROM FIRESHIP";
      } else if (ship.aiRole === "CONVOY") {
        const wp = cycleWaypoints(ship, ship.patrolPts, true);
        if (wp) wantAng = Math.atan2(wp.y - ship.y, wp.x - ship.x);
        desiredSail = state.frenchAlerted ? 0.94 : 0.48;
        ship.aiStatus = state.frenchAlerted ? "FLEEING EAST!" : "CONVOY COURSE";
      } else if (ship.isScout) {
        if (belief) {
          const d = Math.hypot(belief.x - ship.x, belief.y - ship.y);
          const toB = Math.atan2(belief.y - ship.y, belief.x - ship.x);
          if (d > 440) {
            wantAng = normAng(toB + 0.30);
            desiredSail = 0.84;
            ship.aiStatus = "STALKING CONTACT";
          } else if (d < 295) {
            wantAng = normAng(toB + Math.PI * 0.72);
            desiredSail = 0.90;
            ship.aiStatus = "EVADING HEAVY METAL";
          } else {
            const opt1 = normAng(toB + Math.PI / 2);
            const opt2 = normAng(toB - Math.PI / 2);
            wantAng = Math.abs(angleDiff(opt1, ship.angle)) < Math.abs(angleDiff(opt2, ship.angle)) ? opt1 : opt2;
            desiredSail = 0.74;
            ship.aiStatus = "FLANKING SCREEN";
          }
        } else {
          const wp = cycleWaypoints(ship, ship.patrolPts || [{ x: -240, y: -160 }, { x: 120, y: 120 }]);
          if (wp) wantAng = Math.atan2(wp.y - ship.y, wp.x - ship.x);
          desiredSail = 0.64;
          ship.aiStatus = "OUTER PICKET";
        }
      } else {
        if (belief) {
          const predX = belief.x + belief.vx * 8.0;
          const predY = belief.y + belief.vy * 8.0;
          const d = Math.hypot(predX - ship.x, predY - ship.y);
          const toB = Math.atan2(predY - ship.y, predX - ship.x);

          if (belief.isDecoy) {
            wantAng = Math.atan2(belief.y - ship.y, belief.x - ship.x);
            desiredSail = 0.86;
            ignoreReef = true;
            ship.aiStatus = "PURSUING LANTERN";
          } else {
            const relBearing = Math.abs(angleDiff(toB, ship.angle));
            const sternThreat = (relBearing > Math.PI - 0.56 || relBearing < 0.50) && d < 420;
            const reloadingBoth = ship.reload.port > 4.5 && ship.reload.stbd > 4.5;

            if (sternThreat) {
              const opt1 = normAng(toB + Math.PI * 0.52);
              const opt2 = normAng(toB - Math.PI * 0.52);
              wantAng = Math.abs(angleDiff(opt1, ship.angle)) < Math.abs(angleDiff(opt2, ship.angle)) ? opt1 : opt2;
              desiredSail = 0.78;
              ship.aiStatus = "GUARDING STERN";
            } else if (reloadingBoth && d < 360) {
              wantAng = normAng(windAngle + (angleDiff(ship.angle, windAngle) >= 0 ? 0.44 : -0.44));
              desiredSail = 0.68;
              ship.aiStatus = "SCREENING IN SMOKE";
            } else if (d > 350) {
              wantAng = normAng(toB + (ship.isFlagship ? -0.28 : 0.28));
              desiredSail = 0.82;
              ship.aiStatus = "COUNTERATTACKING";
            } else {
              const opt1 = normAng(toB + Math.PI / 2);
              const opt2 = normAng(toB - Math.PI / 2);
              wantAng = Math.abs(angleDiff(opt1, ship.angle)) < Math.abs(angleDiff(opt2, ship.angle)) ? opt1 : opt2;
              desiredSail = 0.60;
              ship.aiStatus = "BROADSIDE DUEL";
            }
          }
        } else {
          const wp = cycleWaypoints(ship, ship.patrolPts || [{ x: 420, y: -140 }, { x: 200, y: -220 }, { x: 640, y: 100 }]);
          if (wp) wantAng = Math.atan2(wp.y - ship.y, wp.x - ship.x);
          desiredSail = 0.66;
          ship.aiStatus = "SWEEPING CHANNEL";
        }
      }
    }

    let safeAng = computeWindSafeHeading(ship, wantAng, windAngle, dt);
    if (ship.isTacking) ship.aiStatus = "BEATING WINDWARD";

    const haz = avoidHazards(ship, safeAng, reefs, fort, windAngle, ignoreReef, state);
    safeAng = haz.ang;
    if (haz.avoiding) ship.aiStatus = "SKIRTING SHOAL";

    const fx = Math.cos(ship.angle), fy = Math.sin(ship.angle);
    for (const a of allies) {
      const rx = a.x - ship.x;
      const ry = a.y - ship.y;
      const d = Math.hypot(rx, ry);
      const ahead = rx * fx + ry * fy;
      if (d < 205 && ahead > 22) {
        const lat = rx * (-fy) + ry * fx;
        const steerAway = lat >= 0 ? -1 : 1;
        safeAng = normAng(safeAng + steerAway * 0.38 * (1 - d / 205));
        if (!ship.isScout) {
          const limitSail = a.anchored ? 0.34 : Math.max(0.18, a.sailLevel * 0.74);
          desiredSail = Math.min(desiredSail, limitSail);
        }
      }
    }
    if (!ship.isFireship) {
      for (const e of enemies) {
        if (ship.faction === "UK" && !e.spotted) continue;
        const rx = e.x - ship.x;
        const ry = e.y - ship.y;
        const d = Math.hypot(rx, ry);
        const ahead = rx * fx + ry * fy;
        if (d < 160 && ahead > 12) {
          const lat = rx * (-fy) + ry * fx;
          const steerAway = lat >= 0 ? -1 : 1;
          safeAng = normAng(safeAng + steerAway * 0.58 * (1 - d / 160));
        }
      }
    }

    const beamSin = Math.abs(Math.sin(windAngle - ship.angle));
    if (windKts > 14 && beamSin > 0.74 && desiredSail > 0.74 && ship.guns >= 64) {
      desiredSail = 0.72;
    }

    ship.targetSail = desiredSail;
    steerToward(ship, safeAng, dt);
    evaluateAIGunnery(ship, enemies, state, engine);
  }

  return { updateShipAI, reefProximity, sampleWakeAtDist, findBestBroadsideTarget, normAng, angleDiff, MAX_SPRING_RAD };
})();

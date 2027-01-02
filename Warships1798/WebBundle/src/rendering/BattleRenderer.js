// Pure Diegetic 1798 Auteur Renderer — Flagship Broadside Bearing Arcs, Mast Signal Lantern Hoists,
// Stern Anchor Hawsers, Floating Wreckage & L'Orient Shockwave Ring
window.WW = window.WW || {};

WW.BattleRenderer = (function () {
  const images = {};
  let canvas = null;
  let ctx = null;
  let dpr = 1;

  function loadAtlas() {
    const data = window.WW_ATLAS_DATA || {};
    Object.keys(data).forEach((key) => {
      const img = new Image();
      img.src = data[key];
      images[key] = img;
    });
    try {
      const saved = JSON.parse(localStorage.getItem("ww1798_custom_art") || "{}");
      Object.keys(saved).forEach((key) => {
        if (saved[key]) setCustomImage(key, saved[key], false);
      });
    } catch (e) {}
  }

  function setCustomImage(key, dataUrl, persist = true) {
    const img = new Image();
    img.src = dataUrl;
    images[key] = img;
    if (persist) {
      try {
        const saved = JSON.parse(localStorage.getItem("ww1798_custom_art") || "{}");
        saved[key] = dataUrl;
        localStorage.setItem("ww1798_custom_art", JSON.stringify(saved));
      } catch (e) {}
    }
  }

  function getImage(key) { return images[key] || null; }

  function init(c) {
    canvas = c;
    ctx = c.getContext("2d");
    loadAtlas();
  }

  function resize(w, h) {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
  }

  function screenToWorld(sx, sy, cam) {
    const lw = canvas.clientWidth || window.innerWidth;
    const lh = canvas.clientHeight || window.innerHeight;
    return {
      x: cam.x + (sx - lw * 0.5) / cam.zoom,
      y: cam.y + (sy - lh * 0.5) / cam.zoom,
    };
  }

  function drawReefSoundings(reefs, chapterId) {
    ctx.save();
    for (const r of reefs) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle || 0);
      ctx.strokeStyle = "rgba(126, 226, 216, 0.22)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.ellipse(0, 0, r.rx, r.ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(235, 198, 120, 0.26)";
      ctx.setLineDash([5, 8]);
      ctx.beginPath();
      ctx.ellipse(0, 0, r.rx * 0.58, r.ry * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.fillStyle = "rgba(234, 224, 202, 0.56)";
      ctx.font = "italic 600 18px 'Palatino Linotype', Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(r.name, r.x, r.y - r.ry * 0.22);

      ctx.font = "italic 14px Georgia, serif";
      ctx.fillStyle = "rgba(154, 232, 222, 0.65)";
      ctx.fillText("2 fm", r.x, r.y + 14);
      ctx.fillText("3½ fm", r.x - r.rx * 0.65, r.y + r.ry * 0.45);
      ctx.fillText("4 fm", r.x + r.rx * 0.65, r.y - r.ry * 0.42);
    }

    if (chapterId === 4) {
      ctx.fillStyle = "rgba(154, 232, 222, 0.52)";
      ctx.font = "italic 14px 'Palatino Linotype', Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("3½ fm • Foley's Inshore Doubling Passage", 380, 390);
    }
    ctx.restore();
  }

  function drawFort(fort, time) {
    if (!fort) return;
    const img = images.fort_aboukir;
    ctx.save();
    ctx.translate(fort.x, fort.y);
    const grad = ctx.createRadialGradient(0, 0, 36, 0, 0, fort.islandRadius);
    grad.addColorStop(0, "rgba(62, 52, 38, 0.95)");
    grad.addColorStop(0.75, "rgba(44, 42, 34, 0.88)");
    grad.addColorStop(1, "rgba(18, 42, 46, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, fort.islandRadius, 0, Math.PI * 2);
    ctx.fill();

    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, -92, -92, 184, 184);
    }
    if (fort.hp > 0) {
      const pulse = 0.7 + 0.3 * Math.sin(time * 9.5);
      ctx.fillStyle = `rgba(255, 145, 45, ${0.35 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, 24 + pulse * 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = fort.hp > 0 ? "rgba(234, 224, 202, 0.72)" : "rgba(160, 152, 138, 0.55)";
    ctx.font = "italic 600 14px 'Palatino Linotype', Georgia, serif";
    ctx.textAlign = "center";
    const fLabel = fort.hp <= 0 ? `${fort.name} — Silenced` : (fort.hp < 50 ? `${fort.name} (Battered)` : fort.name);
    ctx.fillText(fLabel, 0, 106);
    ctx.restore();
  }

  function drawWreckage(wreckage, time) {
    if (!wreckage || !wreckage.length) return;
    ctx.save();
    for (const w of wreckage) {
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(w.angle + Math.sin(time * 0.7 + w.x) * 0.05);
      ctx.fillStyle = "#2b1d12";
      ctx.fillRect(-w.len / 2, -2.5, w.len, 5);
      if (w.glowing) {
        const flick = 0.6 + 0.4 * Math.sin(time * 12 + w.y);
        ctx.fillStyle = `rgba(255, 118, 32, ${0.75 * flick})`;
        ctx.beginPath();
        ctx.arc(w.len * 0.2, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Diegetic Brass Broadside Firing Arcs, Binnacle Heading Tick & Optical Relay Sightlines!
  function drawFlagshipGunneryArcs(state) {
    const vg = WW.BattleEngine.getFlagship();
    const cmd = WW.BattleEngine.getCommandShip();
    const insp = WW.BattleEngine.getInspectedShip();

    // 0. Draw Optical Lantern Relay Sightlines from Vanguard to Escorts while signals are in transit!
    if (vg && !vg.sunk) {
      const inFlightIds = new Map();
      for (const ps of state.pendingSignals || []) {
        inFlightIds.set(ps.shipId, { smoked: !!ps.smoked, color: "#f2cf83" });
      }
      for (const po of state.pendingShipOrders || []) {
        inFlightIds.set(po.shipId, { smoked: po.smoked, color: po.orderColor || "#f2cf83" });
      }
      ctx.save();
      inFlightIds.forEach((info, shipId) => {
        const target = state.ships.find((s) => s.id === shipId && !s.sunk && s.active);
        if (!target) return;
        const pulse = 0.45 + 0.35 * Math.sin(state.time * 10);
        ctx.strokeStyle = info.smoked
          ? `rgba(224, 96, 66, ${pulse})`
          : `rgba(242, 207, 131, ${pulse})`;
        ctx.lineWidth = info.smoked ? 1.8 : 1.5;
        ctx.setLineDash(info.smoked ? [5, 10] : [10, 7]);
        ctx.beginPath();
        ctx.moveTo(vg.x, vg.y - 24);
        ctx.lineTo(target.x, target.y - 18);
        ctx.stroke();
        ctx.setLineDash([]);
      });
      ctx.restore();
    }

    // 0b. Spyglass Brass Reticle around inspected spotted French ship (or friendly ship)
    if (insp && !insp.sunk) {
      ctx.save();
      ctx.translate(insp.x, insp.y);
      ctx.strokeStyle = insp.faction === "FR" ? "rgba(232, 120, 112, 0.72)" : (insp.pendantColor || "rgba(242, 207, 131, 0.72)");
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 44 * insp.scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (!cmd || cmd.sunk) return;

    const baseMax = cmd.isScout ? 445 : (cmd.guns >= 80 ? 560 : 525);

    ctx.save();
    ctx.translate(cmd.x, cmd.y);

    // 1. Subtle Brass Ordered Heading Tick from Binnacle Compass (plus ghost tick if relayed heading is in flight!)
    const showHeading = (cmd.isFlagship || cmd.manualHelm || cmd.pendingHeading !== null);
    if (showHeading) {
      const activeAng = cmd.orderedHeading;
      const ox = Math.cos(activeAng);
      const oy = Math.sin(activeAng);
      const hCol = cmd.anchored ? "#7ee2d8" : (cmd.pendantColor || "#f2cf83");
      ctx.strokeStyle = hCol;
      ctx.globalAlpha = 0.56;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(ox * 40, oy * 40);
      ctx.lineTo(ox * 150, oy * 150);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = hCol;
      ctx.beginPath();
      ctx.moveTo(ox * 160, oy * 160);
      ctx.lineTo(ox * 148 - oy * 5, oy * 148 + ox * 5);
      ctx.lineTo(ox * 148 + oy * 5, oy * 148 - ox * 5);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1.0;

      // Pulsing pending relayed heading preview while lantern hoist is in transit!
      if (cmd.pendingHeading !== null && cmd.pendingHeading !== undefined) {
        const px = Math.cos(cmd.pendingHeading), py = Math.sin(cmd.pendingHeading);
        ctx.strokeStyle = "rgba(255, 130, 72, 0.78)";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(px * 44, py * 44);
        ctx.lineTo(px * 155, py * 155);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // 2. Port & Starboard Diegetic Broadside Bearing Cones (skip for unarmed fireship)
    if (cmd.isFireship) { ctx.restore(); return; }

    for (const side of ["port", "stbd"]) {
      const sAmmo = (cmd.sideAmmo && cmd.sideAmmo[side]) ? cmd.sideAmmo[side] : cmd.ammo;
      const ammoCfg = WW.CampaignData.AMMO_TYPES[sAmmo] || WW.CampaignData.AMMO_TYPES.ROUND;
      const range = baseMax * ammoCfg.rangeMult;
      const lock = cmd.bearingLock && cmd.bearingLock[side];
      const ready = cmd.reload[side] <= 0 && !cmd.darkShip;
      const mid = cmd.angle + (side === "stbd" ? Math.PI / 2 : -Math.PI / 2);
      const halfCone = 0.44;

      let strokeCol = "rgba(201, 156, 74, 0.14)";
      let fillCol = "rgba(201, 156, 74, 0.025)";
      let lw = 1.1;

      if (lock) {
        if (lock.isRake && ready) {
          strokeCol = "rgba(255, 118, 52, 0.62)";
          fillCol = "rgba(255, 118, 52, 0.09)";
          lw = 2.0;
        } else if (ready) {
          strokeCol = "rgba(242, 207, 131, 0.46)";
          fillCol = "rgba(242, 207, 131, 0.055)";
          lw = 1.6;
        } else {
          strokeCol = "rgba(201, 156, 74, 0.25)";
        }
      }

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, range, mid - halfCone, mid + halfCone);
      ctx.closePath();
      ctx.fillStyle = fillCol;
      ctx.fill();

      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = lw;
      ctx.setLineDash(lock ? [] : [8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, range, mid - halfCone, mid + halfCone);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  function drawAnchorsAndSprings(state) {
    ctx.save();
    for (const ca of state.cutAnchors || []) {
      const a = Math.max(0, Math.min(0.55, (ca.life / ca.maxLife) * 0.55));
      ctx.strokeStyle = `rgba(201, 156, 74, ${a})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ca.x - 6, ca.y - 6); ctx.lineTo(ca.x + 6, ca.y + 6);
      ctx.moveTo(ca.x + 6, ca.y - 6); ctx.lineTo(ca.x - 6, ca.y + 6);
      ctx.stroke();
    }

    for (const s of state.ships) {
      if (!s.active || s.sunk || (!s.anchored && !s.anchoring)) continue;
      if (s.faction === "FR" && !s.spotted) continue;

      const endSign = s.faction === "FR" ? 1 : -1;
      const attachX = s.x + Math.cos(s.angle) * (26 * s.scale * endSign);
      const attachY = s.y + Math.sin(s.angle) * (26 * s.scale * endSign);

      ctx.strokeStyle = s.faction === "UK" ? "rgba(242, 207, 131, 0.72)" : "rgba(220, 180, 150, 0.55)";
      ctx.lineWidth = 2.0;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(attachX, attachY);
      ctx.lineTo(s.anchorX, s.anchorY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = s.faction === "UK" ? "#f2cf83" : "#d88a78";
      ctx.beginPath();
      ctx.arc(s.anchorX, s.anchorY, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawAcousticGhosts(ghosts) {
    ctx.save();
    for (const g of ghosts) {
      const alpha = Math.max(0, Math.min(0.84, (g.life / g.maxLife) * 0.88));
      ctx.save();

      if (g.triangulated) {
        ctx.translate(g.estX, g.estY);
        ctx.strokeStyle = `rgba(234, 224, 202, ${alpha})`;
        ctx.fillStyle = `rgba(234, 224, 202, ${alpha * 0.14})`;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.rotate(g.estAngle + Math.PI / 2);
        ctx.ellipse(0, 0, 10 * g.scale, 31 * g.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-(g.estAngle + Math.PI / 2));

        ctx.beginPath();
        ctx.moveTo(-28, 0); ctx.lineTo(-14, 0);
        ctx.moveTo(14, 0); ctx.lineTo(28, 0);
        ctx.moveTo(0, -28); ctx.lineTo(0, -14);
        ctx.moveTo(0, 14); ctx.lineTo(0, 28);
        ctx.stroke();

        ctx.fillStyle = `rgba(242, 207, 131, ${alpha})`;
        ctx.font = "italic 700 13px 'Palatino Linotype', Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("Chalk Fix — Triangulated", 0, 48);
      } else {
        ctx.strokeStyle = `rgba(154, 232, 222, ${alpha * 0.72})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(g.originX, g.originY, g.estDist, g.bearing - g.arcSpread, g.bearing + g.arcSpread);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = `rgba(175, 234, 228, ${alpha * 0.86})`;
        ctx.font = "italic 13px 'Palatino Linotype', Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(`~ ${g.label.toLowerCase()}`, g.estX, g.estY - 14);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawShipWake(ship) {
    if (!ship.wake || ship.wake.length < 2) return;
    ctx.save();
    for (let i = 1; i < ship.wake.length; i++) {
      const p0 = ship.wake[i - 1];
      const p1 = ship.wake[i];
      const t = i / ship.wake.length;
      ctx.strokeStyle = `rgba(185, 224, 232, ${t * 0.22})`;
      ctx.lineWidth = 2 + (1 - t) * (ship.scale * 13);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEnsign(x, y, windAngle, faction, falseColors, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(windAngle + Math.sin(time * 7 + x * 0.05) * 0.14);
    const w = 15, h = 8.5;
    const showFrench = (faction === "FR" && !falseColors) || (faction === "UK" && falseColors);
    if (showFrench) {
      ctx.fillStyle = "#1d3d8c"; ctx.fillRect(0, -h/2, w/3, h);
      ctx.fillStyle = "#efe8d8"; ctx.fillRect(w/3, -h/2, w/3, h);
      ctx.fillStyle = "#c92b27"; ctx.fillRect(2*w/3, -h/2, w/3, h);
    } else {
      ctx.fillStyle = "#f0eadc"; ctx.fillRect(0, -h/2, w, h);
      ctx.fillStyle = "#b82320";
      ctx.fillRect(0, -1.1, w, 2.2);
      ctx.fillRect(w * 0.42, -h/2, 2.2, h);
    }
    ctx.strokeStyle = "rgba(10,8,6,0.65)";
    ctx.lineWidth = 0.7;
    ctx.strokeRect(0, -h/2, w, h);
    ctx.restore();
  }

  function drawShip(ship, state) {
    if (!ship.active) return;
    const { time, windAngle, lightning, started } = state;

    const isTitleView = !started && !state.chapterIntroActive;
    if (isTitleView && (ship.faction === "FR" || (ship.id !== "vanguard" && ship.id !== "orion"))) return;

    if (ship.faction === "FR" && !ship.spotted) {
      if (lightning > 0.30 || state.orientBlastFlash > 0.2) {
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle + Math.PI / 2);
        ctx.globalAlpha = Math.min(0.84, Math.max(lightning, state.orientBlastFlash) * 0.88);
        ctx.fillStyle = "#080f18";
        ctx.strokeStyle = "rgba(195, 224, 255, 0.82)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10 * ship.scale, 32 * ship.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    drawShipWake(ship);

    const hullImg = images[ship.hullSprite];
    const sailKey = ship.rigging < 52 ? "sails_tattered" : (ship.sailLevel >= 0.74 ? "sails_full" : "sails_battle");
    const sailImg = images[sailKey];

    const drawW = 37 * ship.scale;
    const drawH = 74 * ship.scale;

    ctx.save();
    ctx.translate(ship.x, ship.y);

    // Boardable Prize Halo on struck French hulls!
    if (ship.faction === "FR" && ship.struck && !ship.sunk && !ship.boarded) {
      ctx.strokeStyle = "rgba(126, 226, 216, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 52 * ship.scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.rotate(ship.angle + Math.PI / 2);

    if (ship.sunk) ctx.globalAlpha = 0.40;
    else if (ship.darkShip && started) ctx.globalAlpha = 0.88;

    if (hullImg && hullImg.complete && hullImg.naturalWidth) {
      ctx.drawImage(hullImg, -drawW / 2, -drawH / 2, drawW, drawH);
    }

    if (!ship.anchored && ship.sailLevel > 0.08 && !ship.sunk && sailImg && sailImg.complete && sailImg.naturalWidth) {
      const sailScaleY = 0.70 + ship.sailLevel * 0.34;
      const sailW = 45 * ship.scale;
      const sailH = 74 * ship.scale * sailScaleY;
      const heelShift = Math.sin(windAngle - ship.angle) * 3.5 * ship.sailLevel;
      ctx.save();
      ctx.translate(heelShift, 0);
      ctx.drawImage(sailImg, -sailW / 2, -sailH / 2, sailW, sailH);
      ctx.restore();
    }

    if (ship.fire > 0.05 || ship.ignited || ship.hull < 35) {
      const fPow = ship.ignited || ship.isOrient ? 1.0 : Math.max(ship.fire, ship.hull < 35 ? 0.42 : 0);
      const count = ship.ignited || (ship.isOrient && ship.fire > 0.5) ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const fx = (Math.sin(time * 12 + i * 2.1) * 4.5) * ship.scale;
        const fy = (-14 + i * 14) * ship.scale;
        const fr = (6 + fPow * 11 + Math.sin(time * 18 + i) * 2.0) * ship.scale;
        const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, fr);
        fg.addColorStop(0, "rgba(255, 242, 185, 0.92)");
        fg.addColorStop(0.45, "rgba(255, 125, 28, 0.78)");
        fg.addColorStop(1, "rgba(180, 30, 10, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    // Vertical Colored Night Signal Lantern Hoist on Vanguard's Mast!
    if ((ship.signalHoistTimer || 0) > 0 && ship.signalHoistColors) {
      const fade = Math.min(1, ship.signalHoistTimer / 1.2);
      ctx.save();
      ship.signalHoistColors.forEach((col, idx) => {
        const ly = ship.y - 26 - idx * 12;
        const lx = ship.x + 12;
        ctx.globalAlpha = fade;
        const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 15);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.35, col);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, 15, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Escort Answering Lantern Blink when Orion/Mutine reads a Night Signal!
    if ((ship.answerLanternTimer || 0) > 0) {
      const blink = 0.55 + 0.45 * Math.sin(time * 16);
      ctx.save();
      const g = ctx.createRadialGradient(ship.x, ship.y - 28, 1, ship.x, ship.y - 28, 22);
      g.addColorStop(0, `rgba(255, 250, 225, ${blink})`);
      g.addColorStop(0.45, `rgba(126, 226, 216, ${blink * 0.75})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y - 28, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (!ship.sunk && !ship.struck) {
      const sx = ship.x - Math.cos(ship.angle) * (28 * ship.scale);
      const sy = ship.y - Math.sin(ship.angle) * (28 * ship.scale);
      drawEnsign(sx, sy, windAngle, ship.faction, ship.falseColors, time);
    }

    if (started) {
      ctx.save();
      ctx.translate(ship.x, ship.y + 42 * ship.scale);
      ctx.textAlign = "center";
      ctx.globalAlpha = ship.isFlagship ? 0.96 : 0.72;
      ctx.font = "italic 600 13px 'Palatino Linotype', Georgia, serif";
      ctx.fillStyle = ship.faction === "UK" ? "#f2cf83" : "#e87870";
      ctx.shadowColor = "rgba(0,0,0,0.95)";
      ctx.shadowBlur = 5;
      let suffix = "";
      if (ship.sunk) suffix = " †";
      else if (ship.boarded) suffix = " — Prize";
      else if (ship.struck) suffix = " — Struck [Board]";
      else if (ship.grounded) suffix = " — Aground";
      else if (ship.foulTimer > 0) suffix = " — Fouled";
      else if (ship.anchored) suffix = " (Anchored)";
      ctx.fillText(ship.name + suffix, 0, 0);
      ctx.restore();
    }
  }

  function drawDecoys(decoys, time) {
    for (const d of decoys) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle + Math.sin(time * 2.4 + d.id) * 0.12);
      ctx.fillStyle = "#5c3e24";
      ctx.strokeStyle = "#16100a";
      ctx.lineWidth = 1.5;
      ctx.fillRect(-9, -7, 18, 14);
      ctx.strokeRect(-9, -7, 18, 14);

      const flick = 0.8 + 0.2 * Math.sin(time * 16 + d.id * 3);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 26 * flick);
      g.addColorStop(0, "rgba(255, 240, 170, 0.95)");
      g.addColorStop(0.5, "rgba(255, 160, 50, 0.55)");
      g.addColorStop(1, "rgba(255, 110, 20, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * flick, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawShockwavesAndRockets(shockwaves, rockets) {
    ctx.save();
    for (const sw of shockwaves || []) {
      const a = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = `rgba(255, 220, 145, ${a * 0.92})`;
      ctx.lineWidth = 4 + (1 - a) * 14;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const rk of rockets) {
      const a = Math.max(0, Math.min(1, rk.life / rk.maxLife));
      const rx = rk.x;
      const ry = rk.y - rk.z * 0.5;
      ctx.strokeStyle = `rgba(255, 140, 100, ${a * 0.65})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(rk.x, rk.y);
      ctx.lineTo(rx, ry);
      ctx.stroke();

      const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, 46);
      g.addColorStop(0, `rgba(255, 240, 220, ${a})`);
      g.addColorStop(0.35, `rgba(255, 65, 42, ${a * 0.9})`);
      g.addColorStop(1, "rgba(220, 20, 15, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rx, ry, 46, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSmokeClouds(smokes, lights) {
    for (const s of smokes) {
      const img = images[s.sprite] || images.smoke_0;
      if (!img || !img.complete || !img.naturalWidth) continue;

      let fireGlow = 0;
      for (const L of lights) {
        if (!L.isFire) continue;
        const d = Math.hypot(s.x - L.x, s.y - L.y);
        if (d < L.radius * 0.85) {
          fireGlow = Math.max(fireGlow, (1 - d / (L.radius * 0.85)) * L.intensity);
        }
      }

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.globalAlpha = Math.max(0, Math.min(0.88, s.alpha));
      ctx.drawImage(img, -s.radius, -s.radius, s.radius * 2, s.radius * 2);

      if (fireGlow > 0.08) {
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, s.radius * 0.95);
        g.addColorStop(0, `rgba(255, 140, 42, ${Math.min(0.62, fireGlow * 0.55)})`);
        g.addColorStop(1, "rgba(255, 70, 15, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawProjectilesAndFX(projectiles, flashes, splinters) {
    ctx.save();
    for (const p of projectiles) {
      ctx.strokeStyle = p.hotShot ? "rgba(255, 120, 40, 0.9)" : (p.ammo === "CHAIN" ? "rgba(180, 220, 230, 0.78)" : (p.ammo === "DOUBLE" ? "rgba(255, 180, 95, 0.92)" : "rgba(255, 224, 155, 0.84)"));
      ctx.lineWidth = p.hotShot || p.ammo === "DOUBLE" ? 2.8 : 2.0;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      ctx.fillStyle = p.hotShot ? "#ff9238" : "#fff1c9";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.ammo === "DOUBLE" ? 2.9 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const f of flashes) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      const a = Math.max(0, f.life / f.maxLife);
      const r = f.size * (1.2 - a * 0.3);
      const g = ctx.createRadialGradient(8, 0, 1, 10, 0, r);
      g.addColorStop(0, `rgba(255, 250, 215, ${a})`);
      g.addColorStop(0.45, `rgba(255, 148, 42, ${a * 0.85})`);
      g.addColorStop(1, "rgba(220, 45, 15, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(r * 0.45, 0, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const sp of splinters) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot);
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color;
      ctx.fillRect(-sp.len / 2, -1.2, sp.len, 2.4);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawRainAndBlastVeil(state, lw, lh) {
    const { windAngle, time, orientBlastFlash } = state;

    ctx.save();
    ctx.strokeStyle = "rgba(180, 212, 230, 0.13)";
    ctx.lineWidth = 1;
    const dx = Math.cos(windAngle) * 26;
    const dy = Math.sin(windAngle) * 26;
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 197 + time * 420 * Math.cos(windAngle)) % (lw + 80) + (lw + 80)) % (lw + 80) - 40;
      const ry = ((i * 131 + time * 420 * Math.sin(windAngle)) % (lh + 80) + (lh + 80)) % (lh + 80) - 40;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + dx, ry + dy);
      ctx.stroke();
    }

    // Blinding Turner gold-white sky flash when L'Orient detonates!
    if (orientBlastFlash > 0.02) {
      ctx.fillStyle = `rgba(255, 224, 155, ${Math.min(0.88, orientBlastFlash * 0.9)})`;
      ctx.fillRect(0, 0, lw, lh);
    }
    ctx.restore();
  }

  function render(state) {
    if (!ctx) return;
    const lw = canvas.clientWidth || window.innerWidth;
    const lh = canvas.clientHeight || window.innerHeight;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, lw, lh);

    const sx = (Math.random() - 0.5) * state.shake * 2;
    const sy = (Math.random() - 0.5) * state.shake * 2;
    ctx.save();
    ctx.translate(lw * 0.5 + sx, lh * 0.5 + sy);
    ctx.scale(state.cam.zoom, state.cam.zoom);
    ctx.translate(-state.cam.x, -state.cam.y);

    if (state.started) {
      drawReefSoundings(state.reefs, state.chapterId);
      drawFort(state.fort, state.time);
      drawWreckage(state.wreckage, state.time);
      drawAnchorsAndSprings(state);
      drawFlagshipGunneryArcs(state);
      drawAcousticGhosts(state.ghosts);
      drawDecoys(state.decoys, state.time);
    }

    // Fleeting distant French three-decker silhouette on the Title Screen eastern horizon!
    if (!state.started && !state.chapterIntroActive && state.titleHorizonShip && (state.titleHorizonShip.reveal > 0.04 || state.lightning > 0.28)) {
      const hs = state.titleHorizonShip;
      const rev = Math.max(hs.reveal * 0.78, state.lightning * 0.82);
      ctx.save();
      ctx.translate(hs.x, hs.y);
      ctx.rotate(hs.angle + Math.PI / 2);
      ctx.globalAlpha = Math.min(0.84, rev);
      ctx.fillStyle = "#080f18";
      ctx.strokeStyle = hs.reveal > 0.3 ? "rgba(255, 165, 110, 0.72)" : "rgba(195, 224, 255, 0.75)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const ship of state.ships) {
      drawShip(ship, state);
    }

    if (state.started) {
      drawSmokeClouds(state.smokes, state.lights);
      drawProjectilesAndFX(state.projectiles, state.flashes, state.splinters);
      drawShockwavesAndRockets(state.shockwaves, state.rockets);
    } else {
      // Live atmospheric distant gunsmoke, muzzle flashes & crimson signal rockets on the Title Screen!
      drawSmokeClouds(state.smokes, state.lights);
      drawProjectilesAndFX([], state.flashes, []);
      drawShockwavesAndRockets([], state.rockets);
    }

    ctx.restore();
    drawRainAndBlastVeil(state, lw, lh);
    ctx.restore();
  }

  return { init, resize, render, screenToWorld, setCustomImage, getImage };
})();

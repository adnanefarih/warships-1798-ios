// WOODEN WALLS 1798 — LIVING QUARTERDECK INSTRUMENT ENGINE (Kojima Diegetic Physical UI)
// 60 FPS Spring-Damped Gimballed Binnacle • Wet-Glass Raindrops • Wind-Rippled Cloth Pennants
// Live Burning Slow-Match Linstock Fuse Rings • Cannon Recoil Sparks • Flickering Tallow Candle & Swinging Lantern
window.WW = window.WW || {};

WW.LivingHUD = (function () {
  // Spring-damped Binnacle compass physics
  let displayAngle = 0;
  let needleVel = 0;
  let angleInited = false;

  // Wet raindrops sliding across the curved Binnacle glass dome
  const drops = Array.from({ length: 9 }, (_, i) => ({
    x: 24 + ((i * 37) % 112),
    y: 22 + ((i * 29) % 114),
    r: 1.4 + (i % 3) * 0.75,
    spd: 5.5 + (i % 4) * 2.6,
    phase: i * 1.13,
  }));

  // Live Linstock fuse & flintlock spark particles per broadside medallion
  const sparks = { port: [], stbd: [] };
  const recoil = { port: 0, stbd: 0, deckY: 0 };

  // Ambient floating ember motes on Title / Combat
  const candleWisps = Array.from({ length: 5 }, (_, i) => ({
    x: 0, y: i * 8, life: i * 0.2, maxLife: 1.0, vx: (Math.random() - 0.5) * 4,
  }));

  // Living Title Screen Physics: Swinging Hanging Lantern + Animated Shutter + Drifting Foreground Embers
  let titleLanternAng = 0;
  let titleLanternVel = 0;
  let titleShutter = 0; // 0 = open warm flame, 1 = hooded silent running
  const titleEmbers = Array.from({ length: 34 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.9 + (i % 4) * 0.65,
    vx: 0.012 + (i % 5) * 0.006,
    vy: -0.018 - (i % 3) * 0.011,
    phase: i * 0.87,
    depth: 0.4 + (i % 4) * 0.25,
  }));

  function kickTitleLantern() {
    titleLanternVel += (Math.random() < 0.5 ? 1 : -1) * 1.45;
  }

  function normAng(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function triggerRecoil(side, isRake = false) {
    const k = side === "stbd" ? "stbd" : "port";
    recoil[k] = isRake ? 1.0 : 0.72;
    recoil.deckY = Math.max(recoil.deckY, isRake ? 1.0 : 0.55);

    const count = isRake ? 26 : 16;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * (isRake ? 92 : 64);
      sparks[k].push({
        x: 66 + Math.cos(ang) * 42,
        y: 66 + Math.sin(ang) * 42,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        life: 0.32 + Math.random() * 0.42,
        maxLife: 0.74,
        size: 1.4 + Math.random() * 2.2,
        hot: isRake || Math.random() < 0.45,
      });
    }
  }

  // =========================================================================
  // 1. LIVING GIMBALLED BRASS BINNACLE (160×160 Retina + Wet Glass Raindrops)
  // =========================================================================
  function renderBinnacle(st, cmd, dt, flashPower, swellRoll) {
    const c = document.getElementById("binnacle-canvas");
    if (!c) return;
    const ctx = c.getContext("2d");
    const cx = 80, cy = 80, outerR = 76, r = 63;
    const isRelay = !!(cmd && !cmd.isFlagship);
    const t = st.time;
    const dark = cmd ? cmd.darkShip : st.darkShip;

    // Spring-damped liquid compass needle physics!
    if (cmd) {
      if (!angleInited) {
        displayAngle = cmd.angle;
        angleInited = true;
      }
      const swellWobble = Math.sin(t * 1.45) * 0.022 * (st.windKts / 15);
      const err = normAng(cmd.angle + swellWobble - displayAngle);
      needleVel += (err * 22.0 - needleVel * 5.8) * dt;
      displayAngle = normAng(displayAngle + needleVel * dt);
    }

    ctx.clearRect(0, 0, 160, 160);

    // Outer brass gimbal mounting lugs (4 rotating pivot ears)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(swellRoll * 0.45);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI * 0.5);
      ctx.fillStyle = "#5c3d12";
      ctx.fillRect(-5, -outerR - 3, 10, 7);
      ctx.fillStyle = "#d8a852";
      ctx.fillRect(-3.5, -outerR - 2, 7, 4);
      ctx.restore();
    }
    ctx.restore();

    // 3D Hammered Antique Brass Bezel + Dynamic Environmental Flash Reflection!
    const glareShift = Math.sin(t * 0.7) * 14;
    const bezelG = ctx.createLinearGradient(12 + glareShift, 8, 148 + glareShift, 152);
    bezelG.addColorStop(0, flashPower > 0.15 ? "#ffffff" : "#fae3a8");
    bezelG.addColorStop(0.24, "#be8a36");
    bezelG.addColorStop(0.52, "#593a0f");
    bezelG.addColorStop(0.78, "#d9a955");
    bezelG.addColorStop(1, "#3d2608");
    ctx.fillStyle = bezelG;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Engraved beveled step ring
    ctx.strokeStyle = "rgba(255, 240, 195, 0.42)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - 4.5, 0, Math.PI * 2);
    ctx.stroke();

    // 8 Antique Brass Rivets
    for (let i = 0; i < 8; i++) {
      const ra = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const rx = cx + Math.cos(ra) * (outerR - 6.5);
      const ry = cy + Math.sin(ra) * (outerR - 6.5);
      ctx.fillStyle = "#fff1c7";
      ctx.beginPath(); ctx.arc(rx - 0.7, ry - 0.7, 2.0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3f2709";
      ctx.beginPath(); ctx.arc(rx + 0.6, ry + 0.6, 1.4, 0, Math.PI * 2); ctx.fill();
    }

    // Candlelit Compass Bowl (Dims to moonlit indigo-bronze in Silent Running; blooms warm amber when Lit!)
    const lampFlick = 0.88 + 0.12 * Math.sin(t * 15.3) + 0.06 * Math.sin(t * 27.1);
    const bowl = ctx.createRadialGradient(cx, cy - 22, 6, cx, cy, r);
    if (dark) {
      bowl.addColorStop(0, isRelay ? "#26231a" : "#16212c");
      bowl.addColorStop(0.62, "#0c131a");
      bowl.addColorStop(1, "#04070a");
    } else {
      bowl.addColorStop(0, isRelay ? "#462d14" : "#3a2713");
      bowl.addColorStop(0.55, "#191009");
      bowl.addColorStop(1, "#070403");
    }
    ctx.fillStyle = bowl;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Warm Oil Binnacle Hood Lamp Glow at Top of Bowl
    const hoodGlow = ctx.createRadialGradient(cx, cy - r + 8, 2, cx, cy - r + 14, 44);
    const lampAlpha = (dark ? 0.14 : 0.38) * lampFlick;
    hoodGlow.addColorStop(0, dark ? `rgba(128, 198, 224, ${lampAlpha})` : `rgba(255, 206, 112, ${lampAlpha})`);
    hoodGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hoodGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
    ctx.fill();

    // Inner Gimbal Ring
    ctx.strokeStyle = cmd && cmd.anchored ? "#58c7bc" : (isRelay ? (cmd.pendantColor || "#ffaa44") : "rgba(244, 211, 139, 0.75)");
    ctx.lineWidth = isRelay ? 2.5 : 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Antique Engraved 16-Point Compass Star Rose inside Bowl
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const major = i % 4 === 0;
      const len = major ? r - 20 : (i % 2 === 0 ? r - 28 : r - 36);
      ctx.strokeStyle = major ? "rgba(242, 207, 131, 0.24)" : "rgba(201, 156, 74, 0.12)";
      ctx.lineWidth = major ? 1.3 : 0.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();

    if (isRelay) {
      ctx.save();
      ctx.strokeStyle = cmd.pendantColor || "#ffaa44";
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, r - 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 32 Fine Degree Ticks
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const inner = i % 8 === 0 ? r - 10 : (i % 4 === 0 ? r - 6.5 : r - 3.5);
      ctx.strokeStyle = i % 8 === 0 ? "rgba(250, 226, 165, 0.88)" : "rgba(201, 156, 74, 0.35)";
      ctx.lineWidth = i % 8 === 0 ? 1.6 : 0.85;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5));
      ctx.stroke();
    }

    // Cardinals (Crimson Fleur North)
    ctx.font = "700 10.5px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e65b4f";
    ctx.fillText("N", cx, 29);
    ctx.fillStyle = "rgba(246, 218, 152, 0.85)";
    ctx.fillText("S", cx, 131);
    ctx.fillText("E", 131, cy);
    ctx.fillText("W", 29, cy);

    if (cmd) {
      ctx.fillStyle = isRelay ? (cmd.pendantColor || "#ffaa44") : "rgba(246, 218, 152, 0.45)";
      ctx.globalAlpha = isRelay ? 0.94 : 0.58;
      ctx.font = "700 8.5px monospace";
      ctx.fillText(isRelay ? `RELAY:${cmd.shortName.toUpperCase()}` : "VANGUARD", cx, cy + 23);
      ctx.globalAlpha = 1.0;
    }

    // Live Wind Direction Vector
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(st.windAngle);
    ctx.strokeStyle = "rgba(88, 199, 188, 0.62)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-36, 0); ctx.lineTo(34, 0);
    ctx.stroke();
    ctx.fillStyle = "#6ae0d4";
    ctx.beginPath();
    ctx.moveTo(39, 0); ctx.lineTo(29, -4.2); ctx.lineTo(29, 4.2);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    if (cmd) {
      if (cmd.anchored || cmd.anchoring) {
        const base = cmd.anchorBaseAngle;
        const spread = WW.AdmiralAI.MAX_SPRING_RAD;
        ctx.strokeStyle = "rgba(88, 199, 188, 0.68)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, cy, r - 6, base - spread, base + spread);
        ctx.stroke();
      } else {
        const up = st.windAngle + Math.PI;
        ctx.fillStyle = "rgba(217, 59, 50, 0.22)";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r - 3, up - 0.54, up + 0.54);
        ctx.closePath();
        ctx.fill();
      }

      // Spring-Damped Sculpted Gold-and-Blued-Steel Compass Needle
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(displayAngle);
      const needleCol = isRelay ? (cmd.pendantColor || "#ffaa44") : "#fae09b";
      // Forward gilt half
      ctx.fillStyle = needleCol;
      ctx.beginPath();
      ctx.moveTo(49, 0); ctx.lineTo(0, -5.2); ctx.lineTo(0, 5.2);
      ctx.closePath(); ctx.fill();
      // Aft blued-steel counterweight
      ctx.fillStyle = "#3a4c5e";
      ctx.beginPath();
      ctx.moveTo(-21, 0); ctx.lineTo(0, -4.5); ctx.lineTo(0, 4.5);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(18, 12, 6, 0.78)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // Ordered Bearing Jewel Bug
      const ox = cx + Math.cos(cmd.orderedHeading) * (r - 5.5);
      const oy = cy + Math.sin(cmd.orderedHeading) * (r - 5.5);
      ctx.fillStyle = cmd.anchored ? "#7ee2d8" : (cmd.pendantColor || "#ff6c42");
      ctx.beginPath(); ctx.arc(ox, oy, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff8e4"; ctx.lineWidth = 1.5; ctx.stroke();

      // Pending Relayed Heading Pulse Ring
      if (cmd.pendingHeading !== null && cmd.pendingHeading !== undefined) {
        const px = cx + Math.cos(cmd.pendingHeading) * (r - 5.5);
        const py = cy + Math.sin(cmd.pendingHeading) * (r - 5.5);
        const pr = 7.5 + Math.sin(t * 10) * 1.4;
        ctx.strokeStyle = "#ff7842";
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // Center Brass Pivot Cap
    const capG = ctx.createRadialGradient(cx - 2, cy - 2, 0.6, cx, cy, 6);
    capG.addColorStop(0, "#fff8dc");
    capG.addColorStop(0.55, "#c99642");
    capG.addColorStop(1, "#452c0a");
    ctx.fillStyle = capG;
    ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fill();

    // LIVE WET RAINDROPS SLIDING ACROSS THE CURVED GLASS DOME!
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();

    const wdx = Math.cos(st.windAngle);
    const wdy = Math.sin(st.windAngle);
    for (const d of drops) {
      d.x += (wdx * d.spd + Math.sin(t * 2 + d.phase) * 1.2) * dt;
      d.y += (wdy * d.spd + 3.8) * dt;
      if (Math.hypot(d.x - cx, d.y - cy) > r + 4) {
        d.x = cx - wdx * (r - 4) + (Math.random() - 0.5) * 60;
        d.y = cy - r + 4 + Math.random() * 24;
      }
      // Subtle translucent water bead with moon/lamp specular highlight
      ctx.fillStyle = `rgba(185, 224, 240, ${0.16 + flashPower * 0.22})`;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r * 1.15, d.r * 0.85, st.windAngle, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 250, 232, ${0.42 + flashPower * 0.4})`;
      ctx.beginPath();
      ctx.arc(d.x - d.r * 0.35, d.y - d.r * 0.35, d.r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }

    // Curved Glass Specular Crescent Reflection
    const glass = ctx.createLinearGradient(18, 12, 108, 98);
    glass.addColorStop(0, `rgba(255, 248, 228, ${0.24 + flashPower * 0.25})`);
    glass.addColorStop(0.40, "rgba(255, 248, 228, 0.04)");
    glass.addColorStop(0.45, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = glass;
    ctx.fillRect(0, 0, 160, 160);
    ctx.restore();
  }

  // =========================================================================
  // 2. LIVING WIND-RIPPLED CLOTH SQUADRON PENNANTS
  // =========================================================================
  function renderClothPennants(st) {
    const t = st.time;
    const divs = WW.BattleEngine.getDivisionsSummary ? WW.BattleEngine.getDivisionsSummary() : [];
    for (const d of divs) {
      const s = d.leadShip;
      const cv = document.getElementById(`pen-cloth-${d.divId}`);
      if (!cv || !s) continue;
      const ctx = cv.getContext("2d");
      ctx.clearRect(0, 0, 34, 18);

      const waveSpeed = 6.5 + (st.windKts * 0.25) + (s.speedKts * 0.65);
      const amp = 1.6 + Math.min(2.4, (st.windKts + s.speedKts * 2) * 0.07);
      const col = d.meta.color || s.pendantColor || "#f2cf83";
      const hasRelay = d.pendingTimer !== null;

      // Tiny brass halyard pole on left
      ctx.strokeStyle = "#d4a652";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(3, 2); ctx.lineTo(3, 16); ctx.stroke();

      // Draw billowing swallow-tail cloth ribbon via 10 wave segments
      ctx.beginPath();
      const segs = 10;
      const x0 = 4, len = 27;
      for (let i = 0; i <= segs; i++) {
        const f = i / segs;
        const x = x0 + f * len;
        const dy = Math.sin(t * waveSpeed - f * 4.2 + s.x * 0.01) * amp * f;
        const halfH = (1 - f * 0.45) * 5.2;
        if (i === 0) ctx.moveTo(x, 9 + dy - halfH);
        else ctx.lineTo(x, 9 + dy - halfH);
      }
      // Swallow-tail V notch
      const endDy = Math.sin(t * waveSpeed - 4.2 + s.x * 0.01) * amp;
      ctx.lineTo(x0 + len - 6, 9 + endDy * 0.85);
      for (let i = segs; i >= 0; i--) {
        const f = i / segs;
        const x = x0 + f * len;
        const dy = Math.sin(t * waveSpeed - f * 4.2 + s.x * 0.01) * amp * f;
        const halfH = (1 - f * 0.45) * 5.2;
        ctx.lineTo(x, 9 + dy + halfH);
      }
      ctx.closePath();

      ctx.fillStyle = col;
      ctx.globalAlpha = d.selected ? 0.96 : 0.74;
      ctx.fill();
      ctx.strokeStyle = "rgba(18, 10, 4, 0.65)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Relay Morse pulse traveling along pennant halyard!
      if (hasRelay) {
        const px = x0 + ((t * 2.2) % 1) * (len - 4);
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = "#fff8dc";
        ctx.beginPath(); ctx.arc(px, 9, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1.0;
    }
  }

  // =========================================================================
  // 3. LIVING LINSTOCK FUSE & FLINTLOCK SPARK LANYARD RINGS (132×132 Retina)
  // =========================================================================
  function renderLanyardRing(side, st, cmd, dt) {
    const c = document.getElementById(`lanyard-canvas-${side}`);
    if (!c) return;
    const ctx = c.getContext("2d");
    const cx = 66, cy = 66, ringR = 57;
    const t = st.time;

    ctx.clearRect(0, 0, 132, 132);
    if (!cmd) return;

    const rem = cmd.reload[side];
    const storedMax = (cmd.reloadMax && cmd.reloadMax[side]) ? cmd.reloadMax[side] : (cmd.baseReload * (WW.CampaignData.AMMO_TYPES[cmd.ammo]?.reloadMult || 1));
    const maxRel = Math.max(0.1, storedMax, rem);
    const ready = rem <= 0 && st.stunnedSilenceTimer <= 0;
    const portsOpen = !cmd.darkShip;
    const lock = cmd.bearingLock && cmd.bearingLock[side];
    const pct = ready ? 1.0 : Math.max(0, Math.min(1, 1 - rem / maxRel));

    const startA = -Math.PI / 2;
    const endA = startA + pct * Math.PI * 2;

    // Dark recessed fuse channel
    ctx.strokeStyle = "rgba(10, 7, 5, 0.72)";
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Burning Braided Slow-Match Linstock Fuse Arc
    if (pct > 0.01) {
      const isRake = ready && portsOpen && lock && lock.isRake;
      const isBears = ready && portsOpen && lock && !lock.isRake;
      const pulse = 0.72 + 0.28 * Math.sin(t * (isRake ? 14 : 6.5));

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineWidth = isRake ? 5.2 : 4.2;
      if (isRake) {
        ctx.strokeStyle = `rgba(255, 98, 42, ${0.85 + 0.15 * pulse})`;
        ctx.shadowColor = "#ff4e1c";
        ctx.shadowBlur = 14;
      } else if (isBears) {
        ctx.strokeStyle = `rgba(255, 198, 88, ${0.82 + 0.18 * pulse})`;
        ctx.shadowColor = "#ffaa33";
        ctx.shadowBlur = 11;
      } else if (ready) {
        ctx.strokeStyle = portsOpen ? "rgba(218, 174, 92, 0.72)" : "rgba(110, 152, 172, 0.45)";
      } else {
        ctx.strokeStyle = "rgba(225, 146, 56, 0.85)";
        ctx.shadowColor = "#ff7b24";
        ctx.shadowBlur = 7;
      }
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, startA, endA);
      ctx.stroke();
      ctx.restore();

      // Live Burning Coal Tip + Emitting Sparks while Reloading OR Stern Rake Ready!
      if (!ready && pct > 0.02) {
        const tx = cx + Math.cos(endA) * ringR;
        const ty = cy + Math.sin(endA) * ringR;
        const glow = ctx.createRadialGradient(tx, ty, 0.5, tx, ty, 10);
        glow.addColorStop(0, "#ffffff");
        glow.addColorStop(0.35, "#ffae38");
        glow.addColorStop(1, "rgba(255, 70, 15, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(tx, ty, 10, 0, Math.PI * 2); ctx.fill();

        if (Math.random() < dt * 24) {
          const tang = endA + Math.PI / 2 + (Math.random() - 0.5) * 1.2;
          sparks[side].push({
            x: tx, y: ty,
            vx: Math.cos(tang) * (14 + Math.random() * 24),
            vy: Math.sin(tang) * (14 + Math.random() * 24) - 10,
            life: 0.25 + Math.random() * 0.28,
            maxLife: 0.53,
            size: 1.2 + Math.random() * 1.4,
            hot: true,
          });
        }
      } else if (isRake && Math.random() < dt * 16) {
        const ra = Math.random() * Math.PI * 2;
        sparks[side].push({
          x: cx + Math.cos(ra) * ringR,
          y: cy + Math.sin(ra) * ringR,
          vx: Math.cos(ra) * 20,
          vy: Math.sin(ra) * 20 - 12,
          life: 0.22 + Math.random() * 0.24,
          maxLife: 0.46,
          size: 1.3 + Math.random() * 1.4,
          hot: true,
        });
      }

      // Brass Gun-Sight Crosshairs when Bearing Lock Engaged!
      if (ready && portsOpen && lock) {
        ctx.save();
        ctx.strokeStyle = lock.isRake ? "#ffb67a" : "#ffe7a8";
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI / 2 + (lock.isRake ? t * 0.9 : 0);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * (ringR - 8), cy + Math.sin(a) * (ringR - 8));
          ctx.lineTo(cx + Math.cos(a) * (ringR + 4), cy + Math.sin(a) * (ringR + 4));
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Update & render live spark embers
    const arr = sparks[side];
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy += 28 * dt;
      p.life -= dt;
      if (p.life <= 0) { arr.splice(i, 1); continue; }
      const a = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.hot ? `rgba(255, 224, 145, ${a})` : `rgba(255, 130, 48, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // =========================================================================
  // 4. LIVING TALLOW CANDLE FLAME (Vellum Folio) & SWINGING BRASS LANTERN (FAB)
  // =========================================================================
  function renderFolioCandle(st, dt) {
    const c = document.getElementById("folio-candle-canvas");
    if (!c || c.offsetParent === null) return;
    const ctx = c.getContext("2d");
    const t = st.time;
    ctx.clearRect(0, 0, 48, 56);

    const sway = Math.sin(t * 7.8) * 1.8 + Math.sin(t * 16.5) * 0.9 + Math.cos(st.windAngle) * 1.4;
    const stretch = 1.0 + Math.sin(t * 12.2) * 0.09;
    const bx = 24, by = 38;

    // Warm breathing halo across the vellum corner
    const halo = ctx.createRadialGradient(bx + sway * 0.4, by - 10, 2, bx, by - 8, 24);
    halo.addColorStop(0, "rgba(255, 206, 98, 0.56)");
    halo.addColorStop(0.55, "rgba(255, 138, 36, 0.18)");
    halo.addColorStop(1, "rgba(255, 100, 20, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(bx, by - 8, 24, 0, Math.PI * 2); ctx.fill();

    // Melted wax saucer & tallow stub
    ctx.fillStyle = "#5c3d18";
    ctx.beginPath(); ctx.ellipse(bx, 49, 13, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c99c4a"; ctx.lineWidth = 1; ctx.stroke();

    ctx.fillStyle = "#efe2c2";
    ctx.fillRect(bx - 5.5, 38, 11, 10);
    ctx.fillStyle = "#d9c498";
    ctx.fillRect(bx + 1, 38, 4.5, 10);
    // Wick
    ctx.strokeStyle = "#1c120a"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(bx, 38); ctx.lineTo(bx + sway * 0.25, 34); ctx.stroke();

    // Outer amber teardrop flame
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx, 35);
    ctx.bezierCurveTo(bx - 7.5, 29, bx - 4.5, 18, bx + sway, 35 - 21 * stretch);
    ctx.bezierCurveTo(bx + 5.5, 18, bx + 7.5, 29, bx, 35);
    ctx.closePath();
    const fg = ctx.createLinearGradient(bx, 35, bx + sway, 14);
    fg.addColorStop(0, "rgba(255, 110, 24, 0.92)");
    fg.addColorStop(0.45, "rgba(255, 188, 56, 0.95)");
    fg.addColorStop(1, "rgba(255, 248, 205, 0.85)");
    ctx.fillStyle = fg;
    ctx.fill();

    // Bright white-gold core + blue oxygen base
    ctx.beginPath();
    ctx.ellipse(bx + sway * 0.25, 29, 2.7, 5.2 * stretch, sway * 0.04, 0, Math.PI * 2);
    ctx.fillStyle = "#fff9e2";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, 33.5, 2.1, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(95, 172, 245, 0.72)";
    ctx.fill();
    ctx.restore();

    // Subtle rising smoke wisps
    for (const w of candleWisps) {
      w.life += dt * 0.65;
      if (w.life >= 1) { w.life = 0; w.x = bx + sway; w.vx = (Math.random() - 0.5) * 6; }
      const wy = 14 - w.life * 13;
      const wx = w.x + w.vx * w.life;
      ctx.fillStyle = `rgba(210, 198, 178, ${(1 - w.life) * 0.18})`;
      ctx.beginPath(); ctx.arc(wx, wy, 1.5 + w.life * 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function renderSwingingLantern(st) {
    const c = document.getElementById("fab-lantern-canvas");
    if (!c || c.offsetParent === null) return;
    const ctx = c.getContext("2d");
    const t = st.time;
    ctx.clearRect(0, 0, 36, 42);

    const swing = Math.sin(t * 2.1) * 0.14 * (0.6 + st.windKts / 22);
    const flick = 0.85 + 0.15 * Math.sin(t * 14.2);

    ctx.save();
    ctx.translate(18, 4);
    ctx.rotate(swing);

    // Top ring & brass cap
    ctx.strokeStyle = "#f2cf83"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 2, 3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#8a6020";
    ctx.beginPath(); ctx.moveTo(-7, 10); ctx.lineTo(0, 5); ctx.lineTo(7, 10); ctx.closePath(); ctx.fill();

    // Glowing horn-glass pane
    const lg = ctx.createRadialGradient(0, 19, 1, 0, 19, 14);
    lg.addColorStop(0, `rgba(255, 250, 215, ${0.96 * flick})`);
    lg.addColorStop(0.45, `rgba(255, 168, 52, ${0.75 * flick})`);
    lg.addColorStop(1, "rgba(255, 100, 20, 0)");
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(0, 19, 14, 0, Math.PI * 2); ctx.fill();

    // Brass cage bars & base
    ctx.strokeStyle = "#c99c4a"; ctx.lineWidth = 1.6;
    ctx.strokeRect(-6.5, 10, 13, 18);
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 28); ctx.stroke();
    ctx.fillStyle = "#5c3d12";
    ctx.fillRect(-8, 28, 16, 4);
    ctx.restore();
  }


  // =========================================================================
  // 5. LIVING TITLE SCREEN: FOREGROUND EMBERS, INTERACTIVE HANGING LANTERN & CELLO WAVE
  // =========================================================================
  function renderTitleAtmosphere(st, dt) {
    const c = document.getElementById("title-fx-canvas");
    if (!c || c.offsetParent === null) return;
    const w = c.clientWidth || window.innerWidth;
    const h = c.clientHeight || window.innerHeight;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext("2d");
    const t = st.time;
    const hooded = !!st.titleHooded;
    const px = (st.titleParallax ? st.titleParallax.x : 0) * 26;
    const py = (st.titleParallax ? st.titleParallax.y : 0) * 18;

    ctx.clearRect(0, 0, w, h);

    // Subtle drifting warm ember motes (or cool silver mist motes when hooded!)
    for (const m of titleEmbers) {
      m.x += (m.vx * (hooded ? 0.65 : 1.0) + Math.sin(t * 0.8 + m.phase) * 0.004) * dt;
      m.y += (m.vy * (hooded ? 0.5 : 1.0) + Math.cos(t * 1.1 + m.phase) * 0.003) * dt;
      if (m.x > 1.05) m.x = -0.04;
      if (m.y < -0.05) { m.y = 1.04; m.x = Math.random(); }

      const ex = m.x * w + px * m.depth;
      const ey = m.y * h + py * m.depth;
      const flick = 0.45 + 0.55 * Math.sin(t * 4.5 + m.phase * 3.1);
      const rad = m.r * (1.0 + m.depth * 0.6);

      if (hooded) {
        const g = ctx.createRadialGradient(ex, ey, 0.2, ex, ey, rad * 3.8);
        g.addColorStop(0, `rgba(182, 224, 240, ${0.42 * flick})`);
        g.addColorStop(1, "rgba(120, 175, 205, 0)");
        ctx.fillStyle = g;
      } else {
        const g = ctx.createRadialGradient(ex, ey, 0.2, ex, ey, rad * 4.4);
        g.addColorStop(0, `rgba(255, 236, 178, ${0.78 * flick})`);
        g.addColorStop(0.42, `rgba(255, 146, 46, ${0.38 * flick})`);
        g.addColorStop(1, "rgba(220, 70, 15, 0)");
        ctx.fillStyle = g;
      }
      ctx.beginPath();
      ctx.arc(ex, ey, rad * 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderTitleLantern(st, dt) {
    const c = document.getElementById("title-lantern-canvas");
    if (!c || c.offsetParent === null) return;
    const ctx = c.getContext("2d");
    const t = st.time;
    const hooded = !!st.titleHooded;

    // Smooth shutter door glide (0 = open tallow flame, 1 = brass shutter closed!)
    titleShutter += ((hooded ? 1 : 0) - titleShutter) * Math.min(1, dt * 6.5);

    // Physical pendulum swing driven by storm gust + click impulse!
    const gust = Math.sin(t * 1.45) * 0.085 + Math.sin(t * 2.9 + 0.8) * 0.035;
    const acc = -7.5 * (titleLanternAng - gust) - 2.2 * titleLanternVel;
    titleLanternVel += acc * dt;
    titleLanternAng += titleLanternVel * dt;

    ctx.clearRect(0, 0, 116, 168);

    const openAmt = 1.0 - titleShutter;
    const flick = 0.88 + 0.12 * Math.sin(t * 14.5) + 0.05 * Math.sin(t * 26.2);

    ctx.save();
    ctx.translate(58, 0);
    ctx.rotate(titleLanternAng);

    // 1. Iron Hanging Chain Links from Upper Bezel
    for (let i = 0; i < 4; i++) {
      const ly = 5 + i * 10;
      ctx.strokeStyle = i % 2 === 0 ? "#8a6d3b" : "#5c4623";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, ly, i % 2 === 0 ? 3.5 : 2.0, 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Massive Warm Candlelight Aura (shrinks into eerie blue-silver slit glow when hooded!)
    if (openAmt > 0.04) {
      const aura = ctx.createRadialGradient(0, 96, 4, 0, 96, 56);
      aura.addColorStop(0, `rgba(255, 224, 145, ${0.55 * openAmt * flick})`);
      aura.addColorStop(0.45, `rgba(255, 146, 42, ${0.24 * openAmt * flick})`);
      aura.addColorStop(1, "rgba(255, 100, 15, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, 96, 56, 0, Math.PI * 2); ctx.fill();
    }
    if (titleShutter > 0.05) {
      const cool = ctx.createRadialGradient(0, 96, 2, 0, 96, 36);
      cool.addColorStop(0, `rgba(128, 212, 232, ${0.26 * titleShutter})`);
      cool.addColorStop(1, "rgba(60, 130, 165, 0)");
      ctx.fillStyle = cool;
      ctx.beginPath(); ctx.arc(0, 96, 36, 0, Math.PI * 2); ctx.fill();
    }

    // 3. Top Brass Bail Ring & Vent Chimney Cap
    ctx.strokeStyle = "#d9a955"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 48, 7, 0, Math.PI * 2); ctx.stroke();

    const capG = ctx.createLinearGradient(-22, 54, 22, 72);
    capG.addColorStop(0, "#fae2a8"); capG.addColorStop(0.5, "#9c6d24"); capG.addColorStop(1, "#3d2608");
    ctx.fillStyle = capG;
    ctx.beginPath();
    ctx.moveTo(-24, 72); ctx.quadraticCurveTo(-14, 56, 0, 52); ctx.quadraticCurveTo(14, 56, 24, 72);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#3a2307"; ctx.lineWidth = 1.2; ctx.stroke();

    // 4. Horn-Glass Lantern Chamber & Flickering Flame Core
    ctx.fillStyle = "#17110a";
    ctx.fillRect(-19, 72, 38, 48);

    if (openAmt > 0.05) {
      const fG = ctx.createRadialGradient(0, 96, 2, 0, 96, 23);
      fG.addColorStop(0, `rgba(255, 252, 230, ${0.98 * openAmt * flick})`);
      fG.addColorStop(0.42, `rgba(255, 186, 68, ${0.88 * openAmt * flick})`);
      fG.addColorStop(1, `rgba(165, 68, 14, ${0.35 * openAmt})`);
      ctx.fillStyle = fG;
      ctx.fillRect(-18, 73, 36, 46);

      // Flame tongue inside glass
      const fSway = Math.sin(t * 10.5) * 1.8 - titleLanternAng * 12;
      ctx.fillStyle = `rgba(255, 250, 225, ${openAmt})`;
      ctx.beginPath();
      ctx.moveTo(0, 108);
      ctx.bezierCurveTo(-6, 100, -4, 88, fSway, 82);
      ctx.bezierCurveTo(4, 88, 6, 100, 0, 108);
      ctx.closePath(); ctx.fill();
    }

    // 5. Animated Sliding Brass Hood Shutters (close from left & right when hooded!)
    if (titleShutter > 0.01) {
      const doorW = 17.5 * titleShutter;
      const shG = ctx.createLinearGradient(-19, 72, 19, 120);
      shG.addColorStop(0, "#4a361a"); shG.addColorStop(0.5, "#24190c"); shG.addColorStop(1, "#5c421e");
      ctx.fillStyle = shG;
      ctx.fillRect(-18.5, 73, doorW, 46);
      ctx.fillRect(18.5 - doorW, 73, doorW, 46);
      // Thin moonlit-blue shutter seam slit
      if (titleShutter > 0.85) {
        ctx.fillStyle = "rgba(135, 218, 235, 0.72)";
        ctx.fillRect(-0.9, 76, 1.8, 40);
      }
    }

    // 6. Antique Brass Protective Cage Ribs & Heavy Base Pedestal
    ctx.strokeStyle = "#d4a450"; ctx.lineWidth = 2.2;
    ctx.strokeRect(-19, 72, 38, 48);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7, 72); ctx.lineTo(-7, 120);
    ctx.moveTo(7, 72); ctx.lineTo(7, 120);
    ctx.moveTo(-19, 96); ctx.lineTo(19, 96);
    ctx.stroke();

    const baseG = ctx.createLinearGradient(-23, 120, 23, 134);
    baseG.addColorStop(0, "#e2b45e"); baseG.addColorStop(0.5, "#875c1c"); baseG.addColorStop(1, "#3b2408");
    ctx.fillStyle = baseG;
    ctx.beginPath();
    ctx.moveTo(-22, 120); ctx.lineTo(22, 120); ctx.lineTo(17, 133); ctx.lineTo(-17, 133);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#2b1905"; ctx.lineWidth = 1.2; ctx.stroke();

    // Bottom brass finial
    ctx.fillStyle = "#c99c4a";
    ctx.beginPath(); ctx.arc(0, 136, 3.5, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  function renderCelloWave(st) {
    const c = document.getElementById("title-score-wave");
    if (!c || c.offsetParent === null) return;
    const ctx = c.getContext("2d");
    const t = st.time;
    const playing = WW.Music && WW.Music.isRunning && WW.Music.isRunning();
    const hooded = !!st.titleHooded;

    ctx.clearRect(0, 0, 84, 22);
    const amp = playing ? (hooded ? 2.4 : 4.2) : 0.4;

    // 3 Fine Vibrating Gut Cello Strings
    [5.5, 11.0, 16.5].forEach((baseY, idx) => {
      ctx.beginPath();
      for (let x = 2; x <= 82; x += 2) {
        const f = (x - 2) / 80;
        const env = Math.sin(f * Math.PI); // Pinned cleanly at bridge & nut!
        const vib = Math.sin(t * (7.5 + idx * 2.4) + f * (5.0 + idx * 2.0)) * amp * env;
        const y = baseY + vib * (idx === 1 ? 1.0 : 0.65);
        if (x === 2) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = idx === 1
        ? (hooded ? "rgba(126, 226, 216, 0.85)" : "rgba(245, 216, 146, 0.88)")
        : (hooded ? "rgba(126, 226, 216, 0.36)" : "rgba(201, 156, 74, 0.38)");
      ctx.lineWidth = idx === 1 ? 1.4 : 0.9;
      ctx.stroke();
    });
  }

  // =========================================================================
  // MASTER 60 FPS TICK: Environmental Swell, Recoil, Candlelight & All Canvases
  // =========================================================================
  function update(st, dt) {
    const t = st.time;
    const cmd = WW.BattleEngine.getCommandShip();

    // Decay cannon recoil smoothly
    recoil.port = Math.max(0, recoil.port - dt * 3.8);
    recoil.stbd = Math.max(0, recoil.stbd - dt * 3.8);
    recoil.deckY = Math.max(0, recoil.deckY - dt * 4.4);

    // Gentle living ocean swell roll & heave (subtle so taps remain effortless!)
    const windAmp = 0.55 + Math.min(1.0, st.windKts / 20);
    const swellHeave = Math.sin(t * 1.15) * 1.7 * windAmp;
    const swellRoll = Math.sin(t * 0.82 + 0.7) * 0.36 * windAmp;
    const candleFlick = 0.92 + 0.08 * Math.sin(t * 13.7) + 0.04 * Math.sin(t * 23.1);
    const flashPower = Math.min(1.0, Math.max(st.lightning, st.orientBlastFlash, st.flashes.length * 0.25));

    const root = document.documentElement.style;
    root.setProperty("--deck-heave", `${(swellHeave + recoil.deckY * 4.5).toFixed(2)}px`);
    root.setProperty("--deck-roll", `${swellRoll.toFixed(3)}deg`);
    root.setProperty("--recoil-port", `${(-recoil.port * 7.5).toFixed(2)}px`);
    root.setProperty("--recoil-stbd", `${(recoil.stbd * 7.5).toFixed(2)}px`);
    root.setProperty("--candle-flicker", candleFlick.toFixed(3));
    root.setProperty("--env-flash", flashPower.toFixed(3));

    const dock = document.getElementById("hud-bottom-dock");
    if (dock) {
      dock.classList.toggle("silent-hooded", !!(cmd ? cmd.darkShip : st.darkShip));
    }

    if (!st.started) {
      renderTitleAtmosphere(st, dt);
      renderTitleLantern(st, dt);
      renderCelloWave(st);
      return;
    }

    renderBinnacle(st, cmd, dt, flashPower, swellRoll * Math.PI / 180);
    renderClothPennants(st);
    renderLanyardRing("port", st, cmd, dt);
    renderLanyardRing("stbd", st, cmd, dt);
    renderFolioCandle(st, dt);
    renderSwingingLantern(st);
  }

  return { update, triggerRecoil, kickTitleLantern };
})();

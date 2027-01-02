// WOODEN WALLS 1798: SIGNAL & SILENCE — COMPLETE EDITION SIMULATION ENGINE (v3 AAA MASTER)
// Pure Simulation-Time Event Queue • Capsule Ballistics & Impact-Geometry Rakes • Fort Bombardment & Island Collisions
// Taken-Aback Headwind Physics • Split-Crew Dual Reloads • Ammo Worming Delay • Victory Boarding Window
window.WW = window.WW || {};

WW.BattleEngine = (function () {
  const PX_PER_KT = 2.0; // 4.0 kt fighting-topsail pace = 8 px/s -> ~9.3s per 74px hull length

  const FALLEN_POOL = [
    "Midshipman E. Pritchard — 14, lost on the fore-topsail yard",
    "Quartermaster J. Hawes — struck down beside the binnacle",
    "Carpenter's Mate H. Briggs — lost plugging a lower-deck shot hole",
    "Able Seaman T. Calver — swept from the main-top by French chain shot",
    "Marine Private R. Vance — fell defending the quarterdeck rail",
    "Gun Captain W. Mercer — crushed when No. 4 thirty-two pounder dismounted",
    "Powder Monkey S. O'Neill — 13, lost carrying flannel cartridges",
    "Boatswain's Mate D. Kemp — lost cutting away the fouled mizzen shroud",
    "Lieutenant C. Fothergill — fell directing the forecastle carronades",
    "Seaman J. Aldridge — lost overboard cutting clear a fouled spritsail"
  ];

  const state = {
    started: false,
    chapterIntroActive: false,
    titleHooded: false,
    titleParallax: { x: 0, y: 0, tx: 0, ty: 0 },
    titleEventTimer: 5.5,
    titleEventCycle: 0,
    titleHorizonShip: { x: 0, y: 0, angle: 2.86, reveal: 0 },
    inCabin: false,
    paused: false,
    ended: false,
    victoryHoldActive: false,  // Allows boarding final surrendered prizes before ending chapter!
    victoryHoldTimer: 0,
    chapterId: 1,
    chapter: null,
    time: 0,
    timeScale: 1,
    hitStop: 0,
    shake: 0,
    windAngle: 0.38,
    windKts: 15.5,
    lightning: 0,
    lightningTimer: 16,

    worldHalfW: 1850,
    worldHalfH: 1150,
    intelTickAccum: 0,
    cullodenNotified: false,
    cam: { x: -760, y: 20, zoom: 0.58, followFlagship: true },

    // Quarterdeck Command State (Direct on Vanguard; Flagship-Relayed Lantern Orders to Escorts)
    commandShipId: "vanguard",
    inspectedShipId: null,
    activeSignalNum: 14,
    pendingSignals: [],
    pendingShipOrders: [],
    scheduledEvents: [],       // Pure simulation-dt event queue (pause- & reload-safe!)

    darkShip: true,
    falseColors: false,
    infamy: false,
    frenchAlerted: false,
    cipherSpoofTimer: 0,
    cipherSpoofCooldown: 0,
    cipherCapturedThisBattle: false,
    convoyEscaped: false,
    prizesBoarded: 0,

    // L'Orient Catastrophic Magazine Detonation (Chapter IV)
    orientFuseActive: false,
    orientFuseTimer: 0,
    orientDetonated: false,
    orientBlastFlash: 0,
    stunnedSilenceTimer: 0,
    shockwaves: [],
    wreckage: [],

    decoysLeft: 2,
    decoyBaitedNotified: false,
    enemyGroundedNotified: false,
    smokeStealthNotified: false,
    triangulationNotified: false,
    maturinFirstBloodNotified: false,
    doublingNotified: false,
    friendlyFireNotifiedAt: -99,
    foulNotifiedAt: -99,
    shotsFiredUK: 0,
    rakesLanded: 0,
    casualtiesUK: 0,
    fallenLog: [],

    reefs: [],
    fort: null,
    ships: [],
    decoys: [],
    ghosts: [],
    frBeliefs: [],
    rockets: [],
    cutAnchors: [],
    smokes: [],
    projectiles: [],
    flashes: [],
    splinters: [],
    lights: [],

    codecQueue: [],
    activeCodec: null,
    codecTimer: 0,
  };

  let onCodecChange = null;
  let onBattleEnd = null;

  function scheduleSimEvent(delaySec, fn) {
    state.scheduledEvents.push({ timer: Math.max(0.01, delaySec), fn });
  }

  function makeShip(cfg) {
    const scopeDist = cfg.faction === "FR" ? 132 : 112; // Authentic 5:1–7:1 1798 anchor hawser scope (~90–110 yards!)
    const scopeSign = cfg.faction === "FR" ? 1 : -1;
    return {
      id: cfg.id,
      name: cfg.name,
      shortName: cfg.shortName || cfg.name.replace("HMS ", ""),
      shortRole: cfg.shortRole || "",
      faction: cfg.faction,
      isFlagship: !!cfg.isFlagship,
      isScout: !!cfg.isScout,
      isFireship: !!cfg.isFireship,
      isOrient: !!cfg.isOrient,
      isTargetHulk: !!cfg.isTargetHulk,
      isPriorityTarget: !!cfg.isPriorityTarget,
      isConvoyEscape: !!cfg.isConvoyEscape,
      division: cfg.division || (cfg.isFlagship ? "FLAG" : (cfg.isScout || cfg.isFireship ? "SCOUT" : "CENTER")),
      autoAnchorArmed: false,
      arriveAt: cfg.arriveAt || 0,
      lineIdx: cfg.lineIdx || 0,
      aiRole: cfg.aiRole || "LINE_HUNTER",
      patrolPts: cfg.patrolPts || null,
      active: cfg.arriveAt ? false : (cfg.active !== undefined ? cfg.active : true),

      // Stern/Bow Anchor & Long-Scope Spring Cable
      anchored: !!cfg.anchored,
      anchoring: false,
      anchorSnubTimer: 0,
      anchorsLeft: cfg.anchorsLeft !== undefined ? cfg.anchorsLeft : (cfg.faction === "UK" && !cfg.isFireship ? 2 : 1),
      anchorX: cfg.anchored ? cfg.x + Math.cos(cfg.angle) * (scopeDist * scopeSign) : 0,
      anchorY: cfg.anchored ? cfg.y + Math.sin(cfg.angle) * (scopeDist * scopeSign) : 0,
      anchorBaseAngle: cfg.angle,
      landwardSurprised: cfg.faction === "FR" && !!cfg.anchored,

      // Rigid-Body Hydrodynamics
      hullSprite: cfg.hullSprite,
      scale: cfg.scale || 1.0,
      guns: cfg.guns || 74,
      oakArmor: cfg.oakArmor || 1.0,
      mass: cfg.mass || 8.2,
      inertia: cfg.inertia || 4.0,
      rudderTorque: cfg.rudderTorque || 0.054,
      yawLinDamp: cfg.yawLinDamp || 1.55,
      yawQuadDamp: cfg.yawQuadDamp || 16.0,
      maxSpeed: cfg.maxSpeed || 6.6,

      x: cfg.x, y: cfg.y,
      homeX: cfg.x, homeY: cfg.y,
      angle: cfg.angle,
      orderedHeading: cfg.angle,
      speedKts: cfg.anchored ? 0 : (cfg.speedKts || 3.4),
      omega: 0,
      rudder: 0,
      sailLevel: cfg.anchored ? 0 : 0.60,
      targetSail: cfg.anchored ? 0 : 0.60,
      takenAback: false,

      // Night Signal Hoist Visuals, Ship Pendant & Relayed Command State
      captainName: cfg.captainName || (cfg.faction === "UK" ? "Post-Captain" : "Capitaine de Vaisseau"),
      pendantColor: cfg.pendantColor || (cfg.isFlagship ? "#f2cf83" : (cfg.isScout ? "#58c7bc" : (cfg.isFireship ? "#e05a32" : "#ffaa44"))),
      canvasIdx: cfg.canvasIdx !== undefined ? cfg.canvasIdx : 2,
      manualHelm: cfg.isFlagship && cfg.faction === "UK",
      autoFire: cfg.autoFire !== undefined ? cfg.autoFire : !(cfg.isFlagship && cfg.faction === "UK"),
      manualAmmo: false,
      pendingHeading: null,
      signalOrder: cfg.signalOrder || "LINE_AHEAD",
      signalHoistColors: null,
      signalHoistTimer: 0,
      answerLanternTimer: 0,
      bearingLock: { port: null, stbd: null },

      foulTimer: 0,
      foulCooldown: 0,
      foulPartner: null,

      hull: cfg.hull !== undefined ? cfg.hull : 100,
      rigging: cfg.rigging !== undefined ? cfg.rigging : 100,
      crew: cfg.crew !== undefined ? cfg.crew : 100,
      fire: 0,
      ignited: false,
      grounded: false,
      groundTimer: 0,
      groundGraceTimer: 0,
      sunk: false,
      sunkAt: null,
      lastKnown: null,
      lastReportPos: { x: cfg.x, y: cfg.y, angle: cfg.angle, time: 0 },
      struck: false,
      boarded: false,

      darkShip: cfg.faction === "UK" ? !!cfg.startDark : false,
      falseColors: false,
      spotted: cfg.faction === "UK" || !!cfg.isTargetHulk,
      spottedTimer: 0,
      muzzleGlow: 0,
      inSmokeCover: false,
      acousticTimer: 2.6 + Math.random() * 3.0,

      ammo: "ROUND",
      sideAmmo: { port: "ROUND", stbd: "ROUND" },
      loadedAmmo: { port: "ROUND", stbd: "ROUND" },
      worming: { port: false, stbd: false },
      reload: { port: 1.5, stbd: 1.5 },
      reloadMax: { port: cfg.baseReload || 11.4, stbd: cfg.baseReload || 11.4 },
      baseReload: cfg.baseReload || 11.4,

      wake: [],
      wpIndex: 0,
      aiStatus: cfg.anchored ? "ANCHORED ON SPRING" : "STEADY HELM",
      isTacking: false,
      tackSide: 1,
      tackTimer: 0,
    };
  }

  function loadChapter(chapterId = 1, isTitleBoot = false) {
    const ch = WW.CampaignData.getChapter(chapterId);
    const prog = WW.CampaignData.getProgress();

    state.started = false;
    state.chapterIntroActive = !isTitleBoot;
    state.chapterId = ch.id;
    state.chapter = ch;
    state.ended = false;
    state.victoryHoldActive = false;
    state.victoryHoldTimer = 0;
    state.paused = false;
    state.inCabin = false;
    state.time = 0;
    state.timeScale = 1;
    state.hitStop = 0;
    state.shake = 0;
    state.windAngle = ch.windAngle;
    state.windKts = ch.windKts;
    state.lightning = 0;
    state.lightningTimer = 14;

    const startSilent = ch.startSignalMode === "SILENT";
    state.darkShip = startSilent;
    state.falseColors = false;
    state.infamy = !!prog.infamy;
    state.frenchAlerted = ch.id === 5;
    const initCanvas = (ch.id === 0 || startSilent) ? 1 : 2;
    state.commandShipId = "vanguard";
    state.inspectedShipId = null;
    state.activeSignalNum = startSilent ? 0 : 14;
    state.pendingSignals = [];
    state.pendingShipOrders = [];
    state.scheduledEvents = [];

    state.cipherSpoofTimer = 0;
    state.cipherSpoofCooldown = 0;
    state.cipherCapturedThisBattle = false;
    state.convoyEscaped = false;
    state.prizesBoarded = 0;

    state.orientFuseActive = false;
    state.orientFuseTimer = 0;
    state.orientDetonated = false;
    state.orientBlastFlash = 0;
    state.stunnedSilenceTimer = 0;
    state.shockwaves = [];
    state.wreckage = [];

    state.decoysLeft = 2;
    state.decoyBaitedNotified = false;
    state.enemyGroundedNotified = false;
    state.smokeStealthNotified = false;
    state.triangulationNotified = false;
    state.maturinFirstBloodNotified = false;
    state.doublingNotified = false;
    state.friendlyFireNotifiedAt = -99;
    state.foulNotifiedAt = -99;
    state.shotsFiredUK = 0;
    state.rakesLanded = 0;
    state.casualtiesUK = 0;
    state.fallenLog = [];

    if (WW.Music) {
      if (WW.Music.clearAftermath) WW.Music.clearAftermath();
      if (WW.Music.exitCabinDuet) WW.Music.exitCabinDuet();
    }

    state.worldHalfW = ch.worldHalfW || 1850;
    state.worldHalfH = ch.worldHalfH || 1150;
    state.intelTickAccum = 0;
    state.cullodenNotified = false;
    state.reefs = ch.reefs.map((r) => ({ ...r }));
    state.fort = ch.fort ? { ...ch.fort } : null;

    // Build Royal Navy Grand Fleet from UK_ROSTER + Chapter Deployment (respecting permanent campaign scars & losses!)
    const pf = prog.fleet;
    const roster = WW.CampaignData.UK_ROSTER;
    state.ships = [];

    (ch.ukDeployment || []).forEach((dep) => {
      const tmpl = roster[dep.id];
      if (!tmpl) return;
      const saved = (ch.id === 0)
        ? { hull: 100, rigging: 100, crew: 100, anchorsLeft: 2, lost: false }
        : (pf[dep.id] || { hull: 100, rigging: 100, crew: 100, anchorsLeft: 2, lost: false });
      if (!tmpl.isFlagship && saved.lost) return;

      state.ships.push(makeShip({
        ...tmpl,
        faction: "UK",
        canvasIdx: initCanvas,
        autoFire: !tmpl.isFlagship,
        yawLinDamp: tmpl.isScout ? 1.40 : 1.55,
        yawQuadDamp: tmpl.isScout ? 10.0 : 16.0,
        x: dep.x,
        y: dep.y,
        angle: dep.angle,
        arriveAt: dep.arriveAt || 0,
        startDark: startSilent,
        signalOrder: tmpl.isScout ? "SCOUT_TRIANGULATE" : "LINE_AHEAD",
        hull: tmpl.isFlagship ? Math.max(25, saved.hull) : saved.hull,
        rigging: tmpl.isFlagship ? Math.max(25, saved.rigging) : saved.rigging,
        crew: tmpl.isFlagship ? Math.max(35, saved.crew) : saved.crew,
        anchorsLeft: saved.anchorsLeft,
      }));
    });

    if (ch.hasFireship && ch.fireshipStart) {
      state.ships.push(makeShip({
        id: "vulcan", name: "HM Fire-Brig Vulcan", shortName: "Vulcan", shortRole: "FIRE-BRIG",
        captainName: "Lt. J. G. Vashon (Volunteer)", division: "SCOUT", pendantColor: "#e05a32",
        faction: "UK", isFireship: true, canvasIdx: 2, autoFire: false,
        hullSprite: "hull_fireship", scale: 0.76, guns: 8, oakArmor: 0.62,
        mass: 4.8, inertia: 2.1, rudderTorque: 0.072, yawLinDamp: 1.38, yawQuadDamp: 10.0, maxSpeed: 7.8,
        x: ch.fireshipStart.x, y: ch.fireshipStart.y, angle: ch.fireshipStart.angle, baseReload: 99,
        startDark: startSilent, anchorsLeft: 0,
      }));
    }

    ch.enemies.forEach((ec) => {
      state.ships.push(makeShip({ ...ec, faction: "FR" }));
    });

    state.ships.filter((s) => s.faction === "UK" && s.active).forEach((uk) => {
      for (let i = 12; i >= 1; i--) {
        uk.wake.push({
          x: uk.x - Math.cos(uk.angle) * (20 + i * 22),
          y: uk.y - Math.sin(uk.angle) * (20 + i * 22),
        });
      }
    });
    const vg = getFlagship() || state.ships[0];

    if (ch.hasWreckage) {
      for (let i = 0; i < 18; i++) {
        state.wreckage.push({
          x: -180 + (Math.random() - 0.5) * 680,
          y: -40 + (Math.random() - 0.5) * 380,
          angle: Math.random() * Math.PI * 2,
          len: 18 + Math.random() * 24,
          glowing: Math.random() < 0.48,
        });
      }
    }

    state.decoys = [];
    state.ghosts = [];
    state.frBeliefs = [];
    state.rockets = [];
    state.cutAnchors = [];
    state.smokes = [];
    state.projectiles = [];
    state.flashes = [];
    state.splinters = [];
    state.codecQueue = [];
    state.activeCodec = null;
    state.codecTimer = 0;

    const baseZoom = ch.defaultZoom || 0.54;
    state.cam.x = vg.x + (ch.id === 4 ? 360 : 180);
    state.cam.y = vg.y - 10;
    const isPhoneView = window.innerHeight <= 520 || window.innerWidth < 820;
    state.cam.zoom = isPhoneView ? baseZoom * 0.76 : baseZoom;
    state.cam.followFlagship = true;
  }

  function pushOpeningCodec() {
    if (!state.chapter || !state.chapter.openingCodec) return;
    const cipherAlreadyCracked = WW.CampaignData.getProgress().cipherUnlocked;
    state.chapter.openingCodec.forEach((c) => {
      let line = c.text;
      if (state.chapterId === 2 && c.speaker === "maturin" && cipherAlreadyCracked) {
        line = "Listen downwind, Admiral—the dispatch brig Le Mercure is making east through the fog with Bonaparte's Alexandria landing schedules. Shred her canvas with Chain Shot [3] and board her [B] before she slips away!";
      }
      pushCodec(c.speaker, line, c.speaker === "villeneuve");
    });
  }

  function pushCodec(speakerId, text, isEnemy = false) {
    const meta = {
      hardy:      { name: "Capt. Thomas Hardy • Quarterdeck", portrait: "portrait_hardy", freq: "QUARTERDECK" },
      bowen:      { name: "Owen Bowen • Sailing Master", portrait: "portrait_bowen", freq: "BINNACLE & LEADS" },
      maturin:    { name: "Dr. Stephen Maturin • Surgeon", portrait: "portrait_maturin", freq: "ORLOP & CIPHERS" },
      villeneuve: { name: "Contre-Amiral Villeneuve", portrait: "portrait_villeneuve", freq: "INTERCEPTED HAIL" },
    }[speakerId] || { name: "Quarterdeck", portrait: "portrait_hardy", freq: "SIGNAL" };

    if (state.activeCodec && state.activeCodec.text === text) return;
    if (state.codecQueue.some((c) => c.text === text)) return;

    state.codecQueue.push({ ...meta, text, isEnemy });
    if (!state.activeCodec) advanceCodec();
  }

  function advanceCodec() {
    if (state.codecQueue.length === 0) {
      state.activeCodec = null;
      if (onCodecChange) onCodecChange(null);
      return;
    }
    state.activeCodec = state.codecQueue.shift();
    state.codecTimer = window.innerHeight <= 520 ? 4.8 : 7.0;
    WW.Audio.playCodecChime(state.activeCodec.isEnemy);
    if (onCodecChange) onCodecChange(state.activeCodec);
  }

  function getFlagship() {
    return state.ships.find((s) => s.id === "vanguard" && !s.sunk) || null;
  }

  function getCommandShip() {
    const sel = state.ships.find((s) => s.id === state.commandShipId && s.faction === "UK" && !s.sunk && s.active);
    if (sel) return sel;
    state.commandShipId = "vanguard";
    return getFlagship();
  }

  function getInspectedShip() {
    if (!state.inspectedShipId) return null;
    const s = state.ships.find((sh) => sh.id === state.inspectedShipId && sh.active);
    if (!s || (s.faction === "FR" && !s.spotted && !s.sunk)) return null;
    return s;
  }

  function selectCommandShip(shipId, alsoInspect = true) {
    const s = state.ships.find((sh) => sh.id === shipId && sh.faction === "UK" && !sh.sunk && sh.active);
    if (!s) return null;
    state.commandShipId = s.id;
    if (alsoInspect) state.inspectedShipId = s.id;
    return s;
  }

  // Divisional Pennant Selector: cycles through surviving ships in that division (starting with its division leader!)
  function selectDivision(divId, cycleIfSameDiv = false) {
    const members = state.ships.filter((s) => s.faction === "UK" && s.active && !s.sunk && s.division === divId);
    if (!members.length) return null;
    const cur = getCommandShip();
    let pick = members[0];
    if (cycleIfSameDiv && cur && cur.division === divId && members.length > 1) {
      const idx = members.findIndex((m) => m.id === cur.id);
      pick = members[(idx + 1) % members.length];
    }
    state.commandShipId = pick.id;
    state.inspectedShipId = pick.id;
    return { ship: pick, count: members.length, members };
  }

  function getDivisionsSummary() {
    const order = ["FLAG", "VAN", "CENTER", "SCOUT"];
    const out = [];
    for (const dId of order) {
      const meta = WW.CampaignData.DIVISIONS[dId];
      const members = state.ships.filter((s) => s.faction === "UK" && s.active && !s.sunk && s.division === dId);
      if (!members.length) continue;
      const cmd = getCommandShip();
      const activeInDiv = cmd && cmd.division === dId ? cmd : members[0];
      const pend = state.pendingShipOrders.find((o) => members.some((m) => m.id === o.shipId));
      const anyAnchored = members.some((m) => m.anchored);
      out.push({
        divId: dId,
        meta,
        count: members.length,
        leadShip: activeInDiv,
        selected: !!(cmd && cmd.division === dId),
        pendingTimer: pend ? pend.timer : null,
        anyAnchored,
      });
    }
    return out;
  }

  function inspectShip(shipId) {
    if (!shipId) {
      state.inspectedShipId = null;
      return null;
    }
    const s = state.ships.find((sh) => sh.id === shipId && sh.active);
    if (!s) {
      state.inspectedShipId = null;
      return null;
    }
    state.inspectedShipId = s.id;
    if (s.faction === "UK" && !s.sunk) {
      state.commandShipId = s.id;
    }
    return s;
  }

  function formatCompassBearing(rad) {
    const deg = ((rad * 180 / Math.PI) + 90 + 360) % 360;
    const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    return dirs[Math.round(deg / 22.5) % 16];
  }

  function getSpyglassReport(ship) {
    if (!ship) return null;
    const vg = getFlagship();
    const distPx = vg ? Math.hypot(ship.x - vg.x, ship.y - vg.y) : 0;
    const distYds = Math.round(distPx * 1.5);
    const bearingStr = vg ? formatCompassBearing(Math.atan2(ship.y - vg.y, ship.x - vg.x)) : "—";

    if (ship.faction === "UK") {
      const link = WW.IntelSystem.getSignalLink(vg, ship, state);
      const pending = state.pendingShipOrders.filter((o) => o.shipId === ship.id);
      const canvasCfg = WW.CampaignData.CANVAS_STATES[ship.canvasIdx] || WW.CampaignData.CANVAS_STATES[2];
      const bothLoading = ship.reload.port > 0.2 && ship.reload.stbd > 0.2;
      return {
        isFriendly: true,
        id: ship.id,
        name: ship.name,
        subtitle: `${ship.shortRole} • ${ship.captainName}`,
        pendantColor: ship.pendantColor,
        link,
        speedText: ship.anchored ? "Anchored (0.0 kt)" : (ship.takenAback ? "Taken Aback (-0.5 kt)" : `${ship.speedKts.toFixed(1)} kt • ${canvasCfg.name}`),
        headingText: `${formatCompassBearing(ship.angle)} (${ship.manualHelm ? "Relayed/Direct Helm" : ship.aiStatus})`,
        hullPct: Math.round(ship.hull),
        rigPct: Math.round(ship.rigging),
        crewPct: Math.round(ship.crew),
        anchorsLeft: ship.anchorsLeft,
        isFireship: ship.isFireship,
        manualHelm: ship.manualHelm && !ship.isFlagship,
        portStatus: ship.reload.port <= 0 ? "Loaded" : `${ship.reload.port.toFixed(1)}s`,
        stbdStatus: ship.reload.stbd <= 0 ? "Loaded" : `${ship.reload.stbd.toFixed(1)}s`,
        ammoName: (WW.CampaignData.AMMO_TYPES[ship.ammo] || WW.CampaignData.AMMO_TYPES.ROUND).short + (bothLoading ? " • Split Crew" : ""),
        pendingText: pending.length ? `${pending[0].label} (${pending[0].timer.toFixed(1)}s)` : null,
      };
    }

    const hullObs = ship.sunk ? "Foundered"
      : (ship.hull > 76 ? "Intact French Oak"
      : (ship.hull > 46 ? "Splintered Timbers"
      : (ship.hull > 22 ? "Heavy Breaches • Listing" : "Sinking by the Head")));
    const rigObs = ship.rigging > 76 ? "Full Spars & Canvas"
      : (ship.rigging > 46 ? "Riddled Topsails" : "Topmasts Shredded");
    let deckObs = ship.crew > 70 ? "Disciplined Gun Crews"
      : (ship.crew > 40 ? "Heavy Deck Casualties" : "Crew Wavering");
    if (ship.isOrient && state.orientFuseActive) deckObs = `GRAND MAGAZINE CRITICAL (${Math.ceil(state.orientFuseTimer)}s!)`;
    else if (ship.fire > 0.35) deckObs = "Upper Deck Ablaze!";
    else if (state.infamy) deckObs = "Refusing Quarter (Infamy)";

    let posture = ship.sunk ? "Wreck"
      : (ship.boarded ? "Captured Prize"
      : (ship.struck ? "Colors Struck — Boardable [B]"
      : (ship.grounded ? "Fast Aground on Shoal"
      : (ship.anchored ? "Anchored on Long Cable"
      : `Under Sail (~${ship.speedKts.toFixed(1)} kt)`))));

    let tactNote = "Watch her stern arcs and powder smoke.";
    if (ship.struck && !ship.boarded) tactNote = "Sail any British ship within 300 yds and press [B] to seize timber, anchors & ciphers.";
    else if (ship.isOrient) tactNote = "120-gun three-decker. If fire reaches her oil-soaked poop deck, cut cables [K] and clear 600 yds!";
    else if (ship.landwardSurprised && ship.anchored) tactNote = "Inshore port battery appears unready—hoist Signal 22 to double her landward!";
    else if (ship.isPriorityTarget) tactNote = "Carrying Napoleon's Night Cipher! Cripple sails with Chain Shot [3] and BOARD [B]—do not sink her!";
    else if (ship.isFlagship) tactNote = "Enemy Flagship — guards her stern sharply and screens reloads behind gunsmoke.";

    return {
      isFriendly: false,
      id: ship.id,
      name: ship.name,
      subtitle: `${ship.guns}-Gun French Warship • ${ship.shortRole}`,
      rangeBearing: `${distYds} yds • ${bearingStr} of Vanguard`,
      posture,
      hullObs,
      rigObs,
      deckObs,
      tactNote,
    };
  }

  // Authentic 1798 Ordnance Swap: non-stacking worming/double-ramming on loaded barrels & clean revert!
  function applyOrdnanceChange(ship, newAmmoId) {
    const newCfg = WW.CampaignData.AMMO_TYPES[newAmmoId];
    if (!newCfg) return false;
    if (ship.ammo === newAmmoId) return true;
    const prevAmmo = ship.ammo;
    ship.ammo = newAmmoId;

    for (const side of ["port", "stbd"]) {
      const curSideAmmo = ship.sideAmmo[side] || prevAmmo;
      if (curSideAmmo === newAmmoId && !ship.worming[side]) continue;

      if (ship.reload[side] <= 0.2) {
        // Gun was physically loaded: remember what was in the barrel so reverting cancels worming!
        ship.loadedAmmo[side] = curSideAmmo;
        ship.worming[side] = true;
        const ramOnTop = (curSideAmmo === "ROUND" && (newAmmoId === "DOUBLE" || newAmmoId === "GRAPE"));
        const wormTime = ramOnTop ? 2.6 : 4.2;
        ship.reload[side] = wormTime;
        ship.reloadMax[side] = wormTime;
      } else if (ship.worming[side]) {
        // Switching again while worming an already-loaded barrel: NEVER stack +1.6s!
        const origLoaded = ship.loadedAmmo[side] || "ROUND";
        if (newAmmoId === origLoaded) {
          ship.worming[side] = false;
          ship.reload[side] = 0;
        } else {
          const ramOnTop = (origLoaded === "ROUND" && (newAmmoId === "DOUBLE" || newAmmoId === "GRAPE"));
          const wormTime = ramOnTop ? 2.6 : 4.2;
          ship.reload[side] = wormTime;
          ship.reloadMax[side] = wormTime;
        }
      } else {
        // Genuinely mid-reload after firing: scale remaining reload cleanly without stacking!
        const oldCfg = WW.CampaignData.AMMO_TYPES[curSideAmmo] || WW.CampaignData.AMMO_TYPES.ROUND;
        const ratio = newCfg.reloadMult / Math.max(0.5, oldCfg.reloadMult);
        ship.reload[side] = Math.min(ship.baseReload * newCfg.reloadMult * 1.35, Math.max(1.4, ship.reload[side] * ratio + 0.6));
        ship.reloadMax[side] = Math.max(ship.reloadMax[side] || ship.baseReload, ship.reload[side]);
      }
      ship.sideAmmo[side] = newAmmoId;
    }
    return true;
  }

  function executeShipOrderNow(ship, kind, payload, fromRelay = false) {
    if (!ship || ship.sunk || !ship.active) return { ok: false, reason: "NO_SHIP" };

    if (kind === "HEADING") {
      if (ship.anchored || ship.anchoring) {
        const clamped = Math.max(-WW.AdmiralAI.MAX_SPRING_RAD, Math.min(WW.AdmiralAI.MAX_SPRING_RAD, WW.AdmiralAI.angleDiff(payload.angle, ship.anchorBaseAngle)));
        ship.orderedHeading = WW.AdmiralAI.normAng(ship.anchorBaseAngle + clamped);
      } else {
        ship.orderedHeading = WW.AdmiralAI.normAng(payload.angle);
      }
      if (!ship.isFlagship) ship.manualHelm = true;
      ship.pendingHeading = null;
      return { ok: true };
    }

    if (kind === "CANVAS") {
      const clamped = Math.max(0, Math.min(WW.CampaignData.CANVAS_STATES.length - 1, payload.idx));
      ship.canvasIdx = clamped;
      if (!ship.isFlagship) ship.manualHelm = true;
      if (!fromRelay) WW.Audio.playLeverClunk();
      return { ok: true, idx: clamped };
    }

    if (kind === "AMMO") {
      if (!applyOrdnanceChange(ship, payload.ammoId)) return { ok: false };
      if (!ship.isFlagship) ship.manualAmmo = true;
      if (!fromRelay) WW.Audio.playBrassTick();
      return { ok: true };
    }

    if (kind === "AUTOFIRE") {
      ship.autoFire = payload.value !== undefined ? !!payload.value : !ship.autoFire;
      if (!fromRelay) WW.Audio.playSwitchClack();
      return { ok: true, autoFire: ship.autoFire };
    }

    if (kind === "ANCHOR") {
      return toggleSternAnchor(ship.id);
    }

    if (kind === "RESUME_DOCTRINE") {
      ship.manualHelm = false;
      ship.manualAmmo = false;
      ship.pendingHeading = null;
      if (ship.anchored || ship.anchoring) cutAnchorCable(ship);
      if (ship.isScout) ship.signalOrder = "SCOUT_TRIANGULATE";
      else if (ship.division === "VAN" && state.activeSignalNum === 22) ship.signalOrder = "DOUBLE_INSHORE";
      else ship.signalOrder = "LINE_AHEAD";
      return { ok: true };
    }

    if (kind === "FIRE_SIDE") {
      const side = payload.side;
      if (state.stunnedSilenceTimer > 0) return { ok: false, reason: "STUNNED" };
      if (ship.reload[side] > 0) return { ok: false, reason: "RELOADING" };

      // Opening gunports breaks silence on this ship (and flagship if direct)
      ship.darkShip = false;
      if (ship.isFlagship) state.darkShip = false;

      const lock = ship.bearingLock && ship.bearingLock[side];
      if (lock && lock.target) {
        fireBroadside(ship, side, lock.target, lock.isRake);
        return { ok: true, hitLock: true, isRake: lock.isRake, targetName: lock.target.name };
      }
      const sideAng = WW.AdmiralAI.normAng(ship.angle + (side === "stbd" ? Math.PI / 2 : -Math.PI / 2));
      const dummyTarget = { x: ship.x + Math.cos(sideAng) * 320, y: ship.y + Math.sin(sideAng) * 320 };
      fireBroadside(ship, side, dummyTarget, false);
      return { ok: true, hitLock: false, isRake: false };
    }

    return { ok: false };
  }

  function issueShipCommand(kind, payload = {}, explicitShipId = null) {
    const ship = explicitShipId
      ? state.ships.find((s) => s.id === explicitShipId && s.faction === "UK" && !s.sunk && s.active)
      : getCommandShip();
    if (!ship) return { ok: false, reason: "NO_SHIP" };

    const vg = getFlagship();
    if (ship.isFlagship || !vg) {
      const res = executeShipOrderNow(ship, kind, payload, false);
      return { ...res, relayed: false, ship };
    }

    // FIX: Cancel any conflicting older fleet signal in flight for this escort if issuing a manual helm/anchor order!
    if (kind === "HEADING" || kind === "CANVAS" || kind === "ANCHOR" || kind === "RESUME_DOCTRINE") {
      state.pendingSignals = state.pendingSignals.filter((ps) => ps.shipId !== ship.id);
    }

    const link = WW.IntelSystem.getSignalLink(vg, ship, state);
    const orderColors = {
      HEADING: "#fff3cf",
      CANVAS: "#ffe29e",
      ANCHOR: "#ffcf75",
      AMMO: "#ffb85c",
      AUTOFIRE: "#ffe29e",
      FIRE_SIDE: "#ff9442",
      RESUME_DOCTRINE: "#9fd8e6",
    };
    const labels = {
      HEADING: `Course ${formatCompassBearing(payload.angle)}`,
      CANVAS: (WW.CampaignData.CANVAS_STATES[payload.idx] || WW.CampaignData.CANVAS_STATES[2]).short,
      ANCHOR: ship.anchored ? "Cut Cable" : "Drop Anchor",
      AMMO: `Load ${(WW.CampaignData.AMMO_TYPES[payload.ammoId] || WW.CampaignData.AMMO_TYPES.ROUND).short}`,
      AUTOFIRE: payload.value ? "Fire as Bear" : "Hold Lanyards",
      FIRE_SIDE: payload.side === "port" ? "Fire Port!" : "Fire Stbd!",
      RESUME_DOCTRINE: "Resume Doctrine",
    };

    vg.signalHoistColors = [ship.pendantColor, orderColors[kind] || "#fff3cf", "#fff8e8"];
    vg.signalHoistTimer = Math.max(vg.signalHoistTimer || 0, Math.min(8.5, link.delay + 2.4));

    const replaceable = (kind === "HEADING" || kind === "CANVAS" || kind === "AMMO" || kind === "AUTOFIRE");
    const existing = replaceable
      ? state.pendingShipOrders.find((o) => o.shipId === ship.id && o.kind === kind)
      : null;

    if (kind === "HEADING") {
      ship.pendingHeading = WW.AdmiralAI.normAng(payload.angle);
    }

    if (existing) {
      existing.payload = payload;
      existing.label = labels[kind] || kind;
      existing.timer = Math.max(0.7, link.delay);
      existing.maxTimer = existing.timer;
      existing.smoked = link.smoked;
    } else {
      WW.Audio.playSignalLantern();
      state.pendingShipOrders.push({
        id: Date.now() + Math.random(),
        shipId: ship.id,
        kind,
        payload,
        label: labels[kind] || kind,
        orderColor: orderColors[kind] || "#f2cf83",
        timer: link.delay,
        maxTimer: link.delay,
        smoked: link.smoked,
      });
    }

    if (link.smoked && !existing) {
      pushCodec("bowen", `Gunsmoke lies thick between Vanguard and ${ship.name}—she'll need ~${link.delay}s to read our pendant hoist unless you fire a Signal Gun!`, false);
    }

    return { ok: true, relayed: true, delay: link.delay, smoked: link.smoked, label: labels[kind], ship };
  }

  function setFlagshipHeading(angleRad) { return issueShipCommand("HEADING", { angle: angleRad }); }
  function nudgeFlagshipHeading(deltaRad) {
    const s = getCommandShip();
    if (!s) return null;
    const base = (s.pendingHeading !== null && s.pendingHeading !== undefined) ? s.pendingHeading : s.orderedHeading;
    return issueShipCommand("HEADING", { angle: base + deltaRad });
  }
  function setCanvasState(idx) { return issueShipCommand("CANVAS", { idx }); }
  function stepCanvas(delta) {
    const s = getCommandShip();
    if (!s) return null;
    const pendingC = state.pendingShipOrders.find((o) => o.shipId === s.id && o.kind === "CANVAS");
    const cur = pendingC ? pendingC.payload.idx : s.canvasIdx;
    return issueShipCommand("CANVAS", { idx: Math.max(0, Math.min(3, cur + delta)) });
  }
  function setFlagshipAmmo(ammoId) { return issueShipCommand("AMMO", { ammoId }); }
  function toggleAutoFire() {
    const s = getCommandShip();
    if (!s) return null;
    return issueShipCommand("AUTOFIRE", { value: !s.autoFire });
  }
  function fireFlagshipBroadside(side) { return issueShipCommand("FIRE_SIDE", { side }); }
  function triggerCommandAnchor() { return issueShipCommand("ANCHOR", {}); }
  function resumeEscortDoctrine(shipId) { return issueShipCommand("RESUME_DOCTRINE", {}, shipId); }

  // LORD HOWE'S 1798 NIGHT SIGNAL BOOK (Cancels conflicting queued fleet/manual orders cleanly!)
  function hoistNightSignal(signalNum) {
    const sig = WW.CampaignData.NIGHT_SIGNALS[signalNum];
    const vg = getFlagship();
    if (!sig || !vg) return null;

    state.activeSignalNum = signalNum;
    vg.signalHoistColors = sig.colors;
    vg.signalHoistTimer = signalNum === 0 ? 2.5 : 7.5;
    WW.Audio.playSignalLantern();

    // Flagship obeys Signal 00 or 16 immediately; escorts obey ONLY upon reading the optical hoist!
    if (sig.fleetOrder === "SILENT") {
      state.darkShip = true;
      vg.darkShip = true;
      pushCodec("bowen", "Signal 00—blue sulfur shutter flash! Vanguard's lanterns hooded; escorts will douse lights as they read the hoist.", false);
    } else if (sig.fleetOrder === "CLOSE_ACTION") {
      state.darkShip = false;
      vg.darkShip = false;
      pushCodec("hardy", "Signal No. 16 hoisted—four horn lanterns! Engage more closely; horizontal recognition lights rigged!", false);
    }

    const escorts = state.ships.filter((s) => s.faction === "UK" && !s.isFlagship && !s.isFireship && !s.sunk && s.active);
    let maxDelay = 0;
    escorts.forEach((esc) => {
      const affectsEsc = !!sig.fleetOrder
        || (sig.vanOrder && esc.division === "VAN")
        || (sig.centerOrder && esc.division === "CENTER")
        || (sig.mutineOrder && esc.isScout);
      if (!affectsEsc) return;

      // Clear superseded fleet signals & conflicting manual helm / anchor orders for this escort!
      state.pendingSignals = state.pendingSignals.filter((ps) => ps.shipId !== esc.id);
      if (sig.orionOrder || sig.mutineOrder || sig.fleetOrder === "CLOSE_ACTION") {
        state.pendingShipOrders = state.pendingShipOrders.filter((po) =>
          !(po.shipId === esc.id && (po.kind === "HEADING" || po.kind === "CANVAS" || po.kind === "ANCHOR"))
        );
        esc.pendingHeading = null;
      }

      const link = WW.IntelSystem.getSignalLink(vg, esc, state);
      maxDelay = Math.max(maxDelay, link.delay);
      state.pendingSignals.push({ shipId: esc.id, signalNum, timer: link.delay, maxTimer: link.delay, smoked: link.smoked });
    });

    if (maxDelay >= 4.4) {
      pushCodec("bowen", "Powder smoke lies thick across our signal line—escort acknowledgment delayed unless you fire a Signal Gun!", false);
    }
    return { sig, maxDelay };
  }

  function fireSignalGun() {
    const vg = getFlagship();
    if (!vg) return false;
    vg.muzzleGlow = Math.max(vg.muzzleGlow || 0, 2.2);
    WW.Audio.playSignalGun(0);
    state.pendingSignals.forEach((ps) => { ps.timer = Math.min(ps.timer, 0.25); ps.smoked = false; });
    state.pendingShipOrders.forEach((po) => { po.timer = Math.min(po.timer, 0.25); po.smoked = false; });
    return true;
  }

  function applyReceivedSignal(ship, signalNum) {
    const sig = WW.CampaignData.NIGHT_SIGNALS[signalNum];
    if (!sig || ship.sunk) return;

    ship.answerLanternTimer = 3.2;

    if (sig.fleetOrder === "SILENT") {
      ship.darkShip = true;
      ship.autoAnchorArmed = false;
    } else if (sig.fleetOrder === "CLOSE_ACTION") {
      ship.darkShip = false;
      ship.manualHelm = false;
      ship.pendingHeading = null;
      if (!ship.isScout && ship.signalOrder !== "DOUBLE_INSHORE") {
        ship.signalOrder = "CLOSE_ACTION";
      }
      if (ship.isScout) {
        ship.signalOrder = sig.mutineOrder || "HARASS_FLANK";
      }
    } else {
      const divOrder = ship.isScout
        ? sig.mutineOrder
        : (ship.division === "VAN" ? sig.vanOrder : (ship.division === "CENTER" ? sig.centerOrder : null));

      if (divOrder) {
        ship.manualHelm = false;
        ship.pendingHeading = null;
        if (divOrder === "TOGGLE_DIV_ANCHOR") {
          if (ship.anchored || ship.anchoring) {
            ship.autoAnchorArmed = false;
            cutAnchorCable(ship);
          } else {
            // Arm Nelson's Leapfrog Auto-Anchor Abreast (or drop immediately if already within 220px of an enemy)!
            ship.darkShip = false;
            const nearEnemy = state.ships.some((e) => e.faction === "FR" && e.spotted && !e.sunk && !e.struck && Math.hypot(e.x - ship.x, e.y - ship.y) < 220);
            if (nearEnemy && ship.anchorsLeft > 0) {
              ship.autoAnchorArmed = false;
              toggleSternAnchor(ship.id);
            } else {
              ship.autoAnchorArmed = true;
              ship.aiStatus = "ARMED • ANCHOR ABREAST";
            }
          }
        } else {
          ship.autoAnchorArmed = false;
          if (ship.anchored || ship.anchoring) cutAnchorCable(ship);
          ship.signalOrder = divOrder;
          if (divOrder === "DOUBLE_INSHORE" || divOrder === "SEAWARD_PASS") {
            ship.darkShip = false;
          }
        }
      }
    }
  }

  function cutAnchorCable(ship) {
    if (!ship || (!ship.anchored && !ship.anchoring)) return false;
    const pan = Math.max(-1, Math.min(1, (ship.x - state.cam.x) / 760));
    WW.Audio.playCableCut(pan);
    state.cutAnchors.push({ x: ship.anchorX, y: ship.anchorY, life: 55, maxLife: 55 });
    ship.anchored = false;
    ship.anchoring = false;
    ship.anchorSnubTimer = 0;
    ship.orderedHeading = ship.angle;
    ship.sailLevel = 0.25;
    ship.targetSail = 0.60;
    ship.speedKts = Math.max(ship.speedKts, 1.4);
    ship.aiStatus = "CABLE CUT";
    return true;
  }

  function toggleSternAnchor(shipId = "vanguard") {
    const ship = state.ships.find((s) => s.id === shipId && s.faction === "UK" && !s.sunk && s.active);
    if (!ship || ship.isFireship) return { ok: false, reason: "NO_ANCHOR" };

    if (ship.anchored || ship.anchoring) {
      cutAnchorCable(ship);
      pushCodec("hardy", `Axes on the stern hawser! ${ship.name} has cut her cable—${ship.anchorsLeft} combat anchor${ship.anchorsLeft === 1 ? "" : "s"} left.`, false);
      return { ok: true, action: "CUT", ship };
    }

    if (ship.anchorsLeft <= 0) {
      pushCodec("bowen", `No spare stern anchors left aboard ${ship.name}, Admiral—fight her under canvas!`, false);
      return { ok: false, reason: "DEPLETED", ship };
    }

    ship.anchorsLeft--;
    ship.anchoring = true;
    ship.anchorSnubTimer = 3.8;
    // Authentic long stern hawser scope (~110px astern before snubbing forward!)
    ship.anchorX = ship.x - Math.cos(ship.angle) * (96 * ship.scale);
    ship.anchorY = ship.y - Math.sin(ship.angle) * (96 * ship.scale);
    ship.anchorBaseAngle = ship.angle;
    ship.orderedHeading = ship.angle;
    ship.targetSail = 0;
    ship.aiStatus = "SNUBBING CABLE";

    const pan = Math.max(-1, Math.min(1, (ship.x - state.cam.x) / 760));
    WW.Audio.playAnchorDrop(pan);
    pushCodec("hardy", `Let go the stern anchor! ${ship.name} pays out sixty fathoms of hemp—steady decks (+22% reload) and ±28° spring capstan engaged.`, false);
    return { ok: true, action: "DROP", ship };
  }

  function triggerCipherSpoof() {
    const prog = WW.CampaignData.getProgress();
    if (!prog.cipherUnlocked && !state.cipherCapturedThisBattle) return { ok: false, reason: "LOCKED" };
    if (state.cipherSpoofCooldown > 0) return { ok: false, reason: "COOLDOWN" };
    const vg = getFlagship();
    if (!vg) return { ok: false, reason: "NO_SHIP" };

    state.cipherSpoofTimer = 14.0;
    state.cipherSpoofCooldown = 42.0;
    vg.signalHoistColors = ["#fff6de", "#9fd8e6", "#ffb85c"];
    vg.signalHoistTimer = 5.0;
    WW.Audio.playSignalLantern();
    pushCodec("maturin", "Forged French night-challenge hoisted! Their signal officers will spend a dozen precious seconds arguing over the code book before opening fire.", false);
    return { ok: true };
  }

  // Board Struck French Prize [B] (Any active UK ship within 225px can send a boat crew!)
  function findBoardablePrize() {
    const ukBoarders = state.ships.filter((s) => s.faction === "UK" && !s.sunk && !s.isFireship && s.active);
    for (const fr of state.ships) {
      if (fr.faction !== "FR" || !fr.struck || fr.sunk || fr.boarded || !fr.active) continue;
      for (const uk of ukBoarders) {
        if (Math.hypot(fr.x - uk.x, fr.y - uk.y) < 225) {
          return { prize: fr, boarder: uk };
        }
      }
    }
    return null;
  }

  function boardNearestPrize() {
    const pair = findBoardablePrize();
    if (!pair) return { ok: false };
    const { prize, boarder } = pair;

    prize.boarded = true;
    state.prizesBoarded++;
    boarder.crew = Math.max(30, boarder.crew - 9);
    WW.Audio.playBoardingPipe();

    const canCaptureCipher = state.chapterId >= 2;
    const unlockedNow = canCaptureCipher && !WW.CampaignData.getProgress().cipherUnlocked && !state.cipherCapturedThisBattle;
    if (canCaptureCipher) state.cipherCapturedThisBattle = true;
    if (unlockedNow) {
      pushCodec("maturin", `${boarder.name}'s boat crew secured ${prize.name}! We seized their weighted signal book before it went overboard—Lantern Cipher Spoof [X] is now yours!`, false);
    } else {
      pushCodec("hardy", `${boarder.name} has placed a prize crew aboard ${prize.name}! Spare timber and iron salvaged for the Great Cabin.`, false);
    }
    return { ok: true, prize, boarder };
  }

  function finishBattleNow() {
    if (state.ended || !state.victoryHoldActive) return false;
    state.victoryHoldTimer = 0;
    return true;
  }

  function toggleFalseColors() {
    state.falseColors = !state.falseColors;
    state.ships.filter((s) => s.faction === "UK").forEach((s) => { s.falseColors = state.falseColors; });
    WW.Audio.playSwitchClack();
    if (state.falseColors) {
      pushCodec("maturin", "The Tricolor at our peak... a legitimate ruse of war, provided you strike it before pulling a firing lanyard. Otherwise, permanent Infamy follows us.", false);
    } else {
      pushCodec("hardy", "Tricolor struck—Royal Navy White Ensign flying clean. Honor intact, sir.", false);
    }
    return state.falseColors;
  }

  function dropDecoyRaft() {
    if (state.decoysLeft <= 0) return false;
    const vg = getFlagship();
    if (!vg) return false;

    state.decoysLeft--;
    const sx = vg.x - Math.cos(vg.angle) * 44;
    const sy = vg.y - Math.sin(vg.angle) * 44;
    state.decoys.push({
      id: Date.now() + Math.random(),
      x: sx, y: sy,
      angle: vg.angle,
      driftAngle: vg.angle,
      ttl: 110,
      exposed: false,
    });
    WW.Audio.playSwitchClack();
    if (!vg.darkShip && !vg.inSmokeCover) {
      pushCodec("bowen", "Decoy lantern astern—now hoist Signal 00 (Strict Silence) or slip behind powder smoke, sir, or the French will see both lights side by side!", false);
    } else {
      pushCodec("hardy", "Decoy lantern cut adrift on our old bearing. We're dark—let them chase our ghost onto the shoal.", false);
    }
    return true;
  }

  function unleashFireship() {
    const fs = state.ships.find((s) => s.isFireship && !s.sunk && s.active);
    if (!fs || fs.ignited) return false;
    fs.ignited = true;
    fs.darkShip = false;
    fs.fire = 1.0;
    WW.Audio.playBroadside(0.75, 0, false);
    pushCodec("hardy", `${fs.name} is alight! Her volunteers have lashed the helm and dropped into the cutter—may God have mercy on Villeneuve's quarterdeck.`, false);
    // Simulation-dt scheduled Codec reply (pause- & reload-safe!)
    scheduleSimEvent(2.2, () => {
      if (!state.ended) {
        pushCodec("villeneuve", "Brûlot—a fireship on the weather beam! Wear away—all hands clear her wake!", true);
      }
    });
    return true;
  }

  function triggerFrenchAlert(scout) {
    if (state.frenchAlerted) return;
    state.frenchAlerted = true;
    const pan = Math.max(-1, Math.min(1, (scout.x - state.cam.x) / 760));
    WW.Audio.playSignalRocket(pan);
    state.rockets.push({ x: scout.x, y: scout.y, z: 0, vz: 185, life: 3.2, maxLife: 3.2 });
    pushCodec("bowen", `Crimson signal rocket from ${scout.name}! The veil is broken—every French captain in the bay knows we're here!`, false);
  }

  // Rolling Broadside with Simulation-dt Flintlock Hush, Gunport Depletion & Split-Crew Reload Tracking
  function fireBroadside(ship, side, target, isRake) {
    const firedAmmo = (ship.sideAmmo && ship.sideAmmo[side]) ? ship.sideAmmo[side] : ship.ammo;
    const ammoCfg = WW.CampaignData.AMMO_TYPES[firedAmmo] || WW.CampaignData.AMMO_TYPES.ROUND;
    const anchorBonus = ship.anchored ? 0.78 : 1.0;
    let surprisePen = 1.0;
    if (ship.faction === "FR" && ship.landwardSurprised && side === "port") {
      surprisePen = 1.48;
      ship.landwardSurprised = false;
    }
    const crewPen = 1.0 + (100 - ship.crew) * 0.008;
    const fullReload = ship.baseReload * ammoCfg.reloadMult * anchorBonus * surprisePen * crewPen;
    ship.reload[side] = fullReload;
    if (ship.reloadMax) ship.reloadMax[side] = fullReload;
    if (ship.worming) ship.worming[side] = false;
    if (ship.sideAmmo) ship.sideAmmo[side] = ship.ammo;
    if (ship.loadedAmmo) ship.loadedAmmo[side] = ship.ammo;

    if (ship.faction === "UK" && ship.falseColors && !state.infamy) {
      state.infamy = true;
      toggleFalseColors();
      pushCodec("villeneuve", "You fire beneath the flag of France? So much for English honor. No ship of mine will strike her colors to a pirate tonight.", true);
    }

    if (ship.faction === "UK") {
      state.shotsFiredUK++;
      if (!state.frenchAlerted) state.frenchAlerted = true;
    }

    const sideAng = WW.AdmiralAI.normAng(ship.angle + (side === "stbd" ? Math.PI / 2 : -Math.PI / 2));
    const pan = Math.max(-1, Math.min(1, (ship.x - state.cam.x) / 760));

    const executeVolley = () => {
      if (ship.sunk || state.ended) return;
      ship.muzzleGlow = 2.8;

      const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
      const isCloseUKRake = ship.faction === "UK" && isRake && dist < 380;

      WW.Audio.playBroadside(ship.guns >= 64 ? 1.0 : 0.72, pan, isCloseUKRake);
      if (ship.faction === "UK" && ship.id === state.commandShipId && WW.LivingHUD && WW.LivingHUD.triggerRecoil) {
        WW.LivingHUD.triggerRecoil(side, isCloseUKRake);
      }
      if (isCloseUKRake) {
        state.hitStop = 0.075;
        state.shake = Math.max(state.shake, 9.2);
      } else if (dist < 480) {
        state.shake = Math.max(state.shake, 3.6);
      }

      if (ship.faction === "FR" && !ship.spotted) {
        WW.IntelSystem.registerUKAcoustic(ship, "GUN THUNDER", 1.7, state, api);
      }

      const basePellets = ship.guns >= 100 ? 10 : (ship.guns >= 80 ? 8 : (ship.guns >= 64 ? 6 : 4));
      const gunIntegrity = 0.42 + 0.58 * (ship.hull / 100);
      const pellets = Math.max(2, Math.round(basePellets * gunIntegrity * ammoCfg.pelletsMult));
      const spreadScale = ship.anchored ? 0.65 : 1.0;

      for (let i = 0; i < pellets; i++) {
        const along = (i / Math.max(1, pellets - 1) - 0.5) * 38 * ship.scale;
        const mx = ship.x + Math.cos(ship.angle) * along + Math.cos(sideAng) * (15 * ship.scale);
        const my = ship.y + Math.sin(ship.angle) * along + Math.sin(sideAng) * (15 * ship.scale);

        state.flashes.push({
          x: mx, y: my, angle: sideAng + (Math.random() - 0.5) * 0.22,
          size: 26 + Math.random() * 14, life: 0.24, maxLife: 0.24
        });

        const smokeStep = state.ships.length > 16 ? 3 : 2;
        if (i % smokeStep === 0) {
          if (state.smokes.length > 135) state.smokes.shift();
          state.smokes.push({
            x: mx + Math.cos(sideAng) * 22,
            y: my + Math.sin(sideAng) * 22,
            radius: 46 + Math.random() * 24,
            alpha: 0.84,
            rot: Math.random() * Math.PI * 2,
            sprite: Math.random() < 0.5 ? "smoke_0" : "smoke_1",
            life: 20 + Math.random() * 9,
            maxLife: 30,
          });
        }

        const aimAng = Math.atan2(target.y - my, target.x - mx) + (Math.random() - 0.5) * (0.072 + dist * 0.00018) * spreadScale;
        const spd = 540 + Math.random() * 65;
        state.projectiles.push({
          x: mx, y: my, px: mx, py: my,
          vx: Math.cos(aimAng) * spd,
          vy: Math.sin(aimAng) * spd,
          shooter: ship,
          faction: ship.faction,
          ammo: firedAmmo,
          caliber: ship.guns >= 64 ? 32 : 18,
          hotShot: false,
          rakeCounted: false,
          distTraveled: 0,
          maxDist: 650 * ammoCfg.rangeMult,
        });
      }
    };

    const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
    if (ship.faction === "UK" && isRake && dist < 380) {
      WW.Audio.briefHush(240);
      WW.Audio.playFlintlockClick();
      scheduleSimEvent(0.21, executeVolley); // Simulation-dt timer! Respects pause & chapter reloads!
    } else {
      executeVolley();
    }
  }

  function detonateOrient(orient) {
    state.orientDetonated = true;
    state.orientFuseActive = false;
    state.orientBlastFlash = 1.0;
    state.stunnedSilenceTimer = 10.0;
    state.shake = 22.0;
    orient.sunk = true;
    orient.sunkAt = { x: orient.x, y: orient.y, angle: orient.angle, time: state.time, isDetonation: true };
    orient.hull = 0;

    WW.Audio.playMagazineDetonation();
    state.shockwaves.push({ x: orient.x, y: orient.y, radius: 30, maxRadius: 680, life: 2.2, maxLife: 2.2 });
    spawnSplinters(orient.x, orient.y, 64, true);

    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 40 + Math.random() * 210;
      state.wreckage.push({
        x: orient.x + Math.cos(a) * d,
        y: orient.y + Math.sin(a) * d,
        angle: Math.random() * Math.PI * 2,
        len: 18 + Math.random() * 24,
        glowing: true,
      });
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      state.smokes.push({
        x: orient.x + Math.cos(a) * 55,
        y: orient.y + Math.sin(a) * 55,
        radius: 85 + Math.random() * 45,
        alpha: 0.90,
        rot: Math.random() * 6,
        sprite: i % 2 === 0 ? "smoke_1" : "smoke_0",
        life: 36, maxLife: 36,
      });
    }

    for (const s of state.ships) {
      if (s.sunk || !s.active || s.id === orient.id) continue;
      const d = Math.hypot(s.x - orient.x, s.y - orient.y);
      if (d < 380) {
        const power = 1 - d / 380;
        s.hull = Math.max(8, s.hull - power * 26);
        s.rigging = Math.max(12, s.rigging - power * 30);
        s.fire = Math.min(1.0, s.fire + power * 0.55);
      }
    }

    pushCodec("maturin", "Lord have mercy... L'Orient is gone. Every gun in Aboukir Bay has fallen silent. Only burning spars raining from the dark sky.", false);
  }

  function spawnSplinters(x, y, count, fiery = false) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 125;
      state.splinters.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        len: 4 + Math.random() * 6,
        color: fiery ? (Math.random() < 0.5 ? "#ffaa44" : "#ff5522") : (Math.random() < 0.6 ? "#c49a62" : "#6e4e2c"),
        life: 0.55 + Math.random() * 0.55,
        maxLife: 1.1,
      });
    }
  }

  function recordUKCasualty(amount) {
    state.casualtiesUK += amount;
    if (state.fallenLog.length < 5 && Math.random() < 0.45) {
      const pick = FALLEN_POOL[(state.chapterId * 2 + state.fallenLog.length) % FALLEN_POOL.length];
      if (!state.fallenLog.includes(pick)) state.fallenLog.push(pick);
    }
    if (!state.maturinFirstBloodNotified && state.casualtiesUK >= 8) {
      state.maturinFirstBloodNotified = true;
      pushCodec("maturin", "Splinters from the lower deck—three boys carried down to the cockpit already. Give them a swift battle, Admiral, if not a bloodless one.", false);
    }
  }

  // Point-to-segment distance for exact Oriented Capsule Projectile Hitboxes!
  function pointToSegmentDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq > 1e-5 ? ((px - ax) * dx + (py - ay) * dy) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    const nx = ax + t * dx, ny = ay + t * dy;
    return Math.hypot(px - nx, py - ny);
  }

  function closestPtsSegments(ax0, ay0, ax1, ay1, bx0, by0, bx1, by1) {
    const ux = ax1 - ax0, uy = ay1 - ay0;
    const vx = bx1 - bx0, vy = by1 - by0;
    const wx = ax0 - bx0, wy = ay0 - by0;
    const a = ux * ux + uy * uy;
    const b = ux * vx + uy * vy;
    const c = vx * vx + vy * vy;
    const d = ux * wx + uy * wy;
    const e = vx * wx + vy * wy;
    const D = a * c - b * b;
    const EPS = 1e-6;

    let sN = 0, sD = D, tN = 0, tD = D;
    if (D < EPS) { sN = 0; sD = 1; tN = e; tD = c; }
    else {
      sN = b * e - c * d;
      tN = a * e - b * d;
      if (sN < 0) { sN = 0; tN = e; tD = c; }
      else if (sN > sD) { sN = sD; tN = e + b; tD = c; }
    }
    if (tN < 0) {
      tN = 0;
      if (-d < 0) sN = 0;
      else if (-d > a) sN = sD;
      else { sN = -d; sD = a; }
    } else if (tN > tD) {
      tN = tD;
      if ((-d + b) < 0) sN = 0;
      else if ((-d + b) > a) sN = sD;
      else { sN = -d + b; sD = a; }
    }

    const sc = Math.abs(sN) < EPS ? 0 : sN / sD;
    const tc = Math.abs(tN) < EPS ? 0 : tN / tD;
    const px = ax0 + sc * ux, py = ay0 + sc * uy;
    const qx = bx0 + tc * vx, qy = by0 + tc * vy;
    const dx = qx - px, dy = qy - py;
    return { dist: Math.hypot(dx, dy), dx, dy, mx: (px + qx) * 0.5, my: (py + qy) * 0.5 };
  }

  // Oriented Capsule Collisions + Anchor-Cable Snap on Heavy Ram + Island Shelf + Wreckage Fouling!
  function resolveCapsuleCollisions(dt) {
    const activeShips = state.ships.filter((s) => s.active && !s.sunk);

    // 1. Fort Island Solid Rocky Shelf Collision (Players cannot sail through dry land!)
    if (state.fort) {
      const fRad = state.fort.islandRadius + 10;
      for (const s of activeShips) {
        const dx = s.x - state.fort.x;
        const dy = s.y - state.fort.y;
        const d = Math.hypot(dx, dy);
        if (d < fRad && d > 0.1) {
          const overlap = fRad - d;
          s.x += (dx / d) * overlap;
          s.y += (dy / d) * overlap;
          if (!s.grounded && !s.anchored) {
            s.grounded = true;
            s.groundTimer = 14.0;
            s.speedKts = 0;
            s.omega = 0;
            s.hull = Math.max(10, s.hull - 8);
            WW.Audio.playOakImpact(true, 0);
            spawnSplinters(s.x, s.y, 10, false);
          }
        }
      }
    }

    // 2. Floating Wreckage Spar Drag & Ember Scorch (Chapter IV / V tactile hazard!)
    if (state.wreckage.length > 0) {
      for (const s of activeShips) {
        if (s.anchored || s.speedKts < 0.4) continue;
        for (const w of state.wreckage) {
          const d = Math.hypot(s.x - w.x, s.y - w.y);
          if (d < 28 * s.scale) {
            s.speedKts *= Math.pow(0.80, dt);
            // Push floating spar aside
            if (d > 0.5) {
              w.x -= ((s.x - w.x) / d) * 14 * dt;
              w.y -= ((s.y - w.y) / d) * 14 * dt;
            }
            if (w.glowing && !s.ignited) {
              s.fire = Math.min(1.0, s.fire + 0.05 * dt);
            }
          }
        }
      }
    }

    // 3. Ship-to-Ship Capsule Collisions (including Heavy Ram snapping light anchor cables!)
    for (let i = 0; i < activeShips.length; i++) {
      for (let j = i + 1; j < activeShips.length; j++) {
        const a = activeShips[i];
        const b = activeShips[j];
        if ((a.ignited && b.faction === "FR") || (b.ignited && a.faction === "FR")) continue;

        const ah = 24 * a.scale, ar = 14 * a.scale;
        const bh = 24 * b.scale, br = 14 * b.scale;
        const ac = Math.cos(a.angle), as = Math.sin(a.angle);
        const bc = Math.cos(b.angle), bs = Math.sin(b.angle);

        const res = closestPtsSegments(
          a.x - ac * ah, a.y - as * ah, a.x + ac * ah, a.y + as * ah,
          b.x - bc * bh, b.y - bs * bh, b.x + bc * bh, b.y + bs * bh
        );
        const radSum = ar + br;

        if (res.dist < radSum) {
          let nx = res.dx, ny = res.dy, d = res.dist;
          if (d < 0.01) { nx = 1; ny = 0; d = 1; }
          nx /= d; ny /= d;
          const overlap = radSum - d;

          // Heavy momentum check: if a heavy ship at >3.2 kt rams a lighter anchored vessel, snap her anchor cable!
          if (a.anchored && !b.anchored && (b.mass * b.speedKts) > a.mass * 2.8) {
            cutAnchorCable(a);
            pushCodec("bowen", `${b.name}'s momentum parted ${a.name}'s anchor hawser!`, false);
          } else if (b.anchored && !a.anchored && (a.mass * a.speedKts) > b.mass * 2.8) {
            cutAnchorCable(b);
            pushCodec("bowen", `${a.name}'s momentum parted ${b.name}'s anchor hawser!`, false);
          }

          // Smooth separation + fending-spar buffer so hulls physically push clear instead of welding together!
          const push = overlap + 2.2;
          const aFixed = a.anchored || a.grounded;
          const bFixed = b.anchored || b.grounded;
          if (aFixed && !bFixed) { b.x += nx * push; b.y += ny * push; }
          else if (bFixed && !aFixed) { a.x -= nx * push; a.y -= ny * push; }
          else if (!aFixed && !bFixed) {
            const totalMass = a.mass + b.mass;
            a.x -= nx * push * (b.mass / totalMass);
            a.y -= ny * push * (b.mass / totalMass);
            b.x += nx * push * (a.mass / totalMass);
            b.y += ny * push * (a.mass / totalMass);
          }

          // Only trigger a Running Foul crunch once per collision event (never crush speed 0.62x every 60fps tick!)
          const canFoul = (a.foulCooldown <= 0 && b.foulCooldown <= 0);
          if (canFoul) {
            a.speedKts = Math.max(0.95, a.speedKts * 0.72);
            b.speedKts = Math.max(0.95, b.speedKts * 0.72);
            a.foulTimer = 3.2;
            b.foulTimer = 3.2;
            a.foulCooldown = 7.5;
            b.foulCooldown = 7.5;
            a.foulPartner = b;
            b.foulPartner = a;

            a.rigging = Math.max(10, a.rigging - 2.5);
            b.rigging = Math.max(10, b.rigging - 2.5);
            const pan = Math.max(-1, Math.min(1, (res.mx - state.cam.x) / 760));
            WW.Audio.playOakImpact(true, pan);
            spawnSplinters(res.mx, res.my, 7, false);
            if ((a.faction === "UK" || b.faction === "UK") && (state.time - state.foulNotifiedAt) > 16) {
              state.foulNotifiedAt = state.time;
              pushCodec("hardy", `Yards entangled—${a.name} has run foul of ${b.name}! Shove off with boat hooks and swing clear!`, false);
            }
          } else {
            // Gentle continuous boat-hook fending drift while still grazing
            const fend = 6.5 * dt;
            if (!aFixed) { a.x -= nx * fend; a.y -= ny * fend; }
            if (!bFixed) { b.x += nx * fend; b.y += ny * fend; }
          }
        }
      }
    }
  }

  function checkDoublingCrossfire() {
    if (state.doublingNotified) return;
    const ukShips = state.ships.filter((s) => s.faction === "UK" && !s.sunk && !s.isFireship && s.active);
    if (ukShips.length < 2) return;

    for (const fr of state.ships) {
      if (fr.faction !== "FR" || !fr.anchored || fr.sunk || fr.struck) continue;
      let hasSeaward = false, hasInshore = false;
      const fx = Math.cos(fr.angle), fy = Math.sin(fr.angle);
      for (const u of ukShips) {
        const rx = u.x - fr.x, ry = u.y - fr.y;
        if (Math.hypot(rx, ry) > 490) continue;
        const sideCross = rx * fy - ry * fx;
        if (sideCross > 45) hasSeaward = true;
        if (sideCross < -45) hasInshore = true;
      }
      if (hasSeaward && hasInshore) {
        state.doublingNotified = true;
        pushCodec("hardy", `We have doubled ${fr.name}, Admiral! British guns on both her seaward and inshore beams—mind your firing arcs so our overshots clear our own sister ship!`, false);
        return;
      }
    }
  }

  function finalizeChapterEnd(isVictory) {
    if (state.ended) return;
    state.ended = true;
    state.victoryHoldActive = false;
    const ukShips = state.ships.filter((s) => s.faction === "UK" && !s.isFireship);
    const result = {
      chapterId: state.chapterId,
      victory: isVictory,
      convoyEscaped: state.convoyEscaped,
      shots: state.shotsFiredUK,
      rakes: state.rakesLanded,
      casualties: state.casualtiesUK,
      infamy: state.infamy,
      prizesBoarded: state.prizesBoarded,
      cipherCaptured: state.cipherCapturedThisBattle,
      fallen: state.fallenLog.length ? state.fallenLog : [FALLEN_POOL[state.chapterId % FALLEN_POOL.length]],
    };
    WW.CampaignData.recordChapterOutcome(state.chapterId, result, ukShips);
    if (WW.Music && WW.Music.triggerAftermath) WW.Music.triggerAftermath(isVictory, state.infamy);
    if (onBattleEnd) onBattleEnd(result);
  }

  function updatePhysics(dt) {
    state.windAngle += Math.sin(state.time * 0.04) * 0.0014 * dt;

    // Tick simulation-dt scheduled events (flintlock volleys, Codec replies)
    for (let i = state.scheduledEvents.length - 1; i >= 0; i--) {
      const ev = state.scheduledEvents[i];
      ev.timer -= dt;
      if (ev.timer <= 0) {
        const fn = ev.fn;
        state.scheduledEvents.splice(i, 1);
        fn();
      }
    }

    state.cipherSpoofTimer = Math.max(0, state.cipherSpoofTimer - dt);
    state.cipherSpoofCooldown = Math.max(0, state.cipherSpoofCooldown - dt);
    state.orientBlastFlash = Math.max(0, state.orientBlastFlash - dt * 0.48);
    state.stunnedSilenceTimer = Math.max(0, state.stunnedSilenceTimer - dt);

    state.lightningTimer -= dt;
    if (state.lightningTimer <= 0) {
      state.lightning = 1.0;
      state.lightningTimer = 26 + Math.random() * 20;
      WW.Audio.playThunder(0.32);
    }
    state.lightning = Math.max(0, state.lightning - dt * 2.0);

    for (let i = state.pendingSignals.length - 1; i >= 0; i--) {
      const ps = state.pendingSignals[i];
      ps.timer -= dt;
      if (ps.timer <= 0) {
        const ship = state.ships.find((s) => s.id === ps.shipId);
        if (ship) applyReceivedSignal(ship, ps.signalNum);
        state.pendingSignals.splice(i, 1);
      }
    }

    for (let i = state.pendingShipOrders.length - 1; i >= 0; i--) {
      const po = state.pendingShipOrders[i];
      po.timer -= dt;
      if (po.timer <= 0) {
        const ship = state.ships.find((s) => s.id === po.shipId && !s.sunk && s.active);
        if (ship) {
          ship.answerLanternTimer = 3.2;
          WW.Audio.playBrassTick();
          executeShipOrderNow(ship, po.kind, po.payload, true);
        }
        state.pendingShipOrders.splice(i, 1);
      }
    }

    // 0. Historical Night Reinforcements (HMS Swiftsure & HMS Alexander arriving after dark in Chapter IV!)
    for (const s of state.ships) {
      if (!s.active && s.arriveAt > 0 && state.time >= s.arriveAt) {
        s.active = true;
        s.darkShip = false; // Historically carried horizontal battle-lanterns entering Aboukir Bay at night!
        s.signalOrder = "SEAWARD_PASS";
        s.autoAnchorArmed = true;
        for (let i = 10; i >= 1; i--) {
          s.wake.push({ x: s.x - Math.cos(s.angle) * (20 + i * 22), y: s.y - Math.sin(s.angle) * (20 + i * 22) });
        }
        if (s.id === "swiftsure") {
          pushCodec("hardy", "Sail on the western horizon! Capt. Hallowell in HMS Swiftsure and Capt. Ball in HMS Alexander have arrived from Alexandria—bearing straight for the center!", false);
        }
      }
    }

    // 1. Staggered 15 Hz Optical, Gunsmoke & Acoustic Intelligence (4x mobile CPU speedup for 32-ship Grand Fleet!)
    state.intelTickAccum = (state.intelTickAccum || 0) + dt;
    if (state.intelTickAccum >= 0.065) {
      const intelDt = state.intelTickAccum;
      state.intelTickAccum = 0;
      WW.IntelSystem.step(state, api, intelDt);
    }

    // 2. Chapter IV L'Orient Magazine Fire Countdown
    const orient = state.ships.find((s) => s.isOrient && !s.sunk);
    if (orient && !state.orientDetonated) {
      if (!state.orientFuseActive && (orient.hull < 46 || orient.fire > 0.55)) {
        state.orientFuseActive = true;
        state.orientFuseTimer = 11.0;
        orient.fire = 1.0;
        pushCodec("hardy", "BY GOD—L'ORIENT'S MAINMAST IS A CHIMNEY OF FLAME! Her grand magazine is going to blow—cut cables [K] and wear clear of 400 yards!", false);
      } else if (state.orientFuseActive) {
        state.orientFuseTimer -= dt;
        orient.fire = 1.0;
        if (state.orientFuseTimer <= 0) {
          detonateOrient(orient);
        }
      }
    }

    // 3. Update All Warships (Historical Hydrodynamics + Taken-Aback + Split-Crew Dual Reload!)
    for (const s of state.ships) {
      if (s.sunk || !s.active) continue;

      if (s.foulCooldown > 0) s.foulCooldown = Math.max(0, s.foulCooldown - dt);
      if (s.foulTimer > 0) {
        s.foulTimer = Math.max(0, s.foulTimer - dt);
        // Active boat-hook / fending-spar push away from fouled partner so hulls cleanly open water!
        if (s.foulPartner && !s.anchored && !s.grounded) {
          const dxF = s.x - s.foulPartner.x;
          const dyF = s.y - s.foulPartner.y;
          const dF = Math.hypot(dxF, dyF);
          if (dF > 0.5 && dF < 110) {
            s.x += (dxF / dF) * 5.2 * dt;
            s.y += (dyF / dF) * 5.2 * dt;
          }
        }
        if (s.foulTimer <= 0) s.foulPartner = null;
      }

      WW.AdmiralAI.updateShipAI(s, api, dt);

      s.sailLevel += (s.targetSail - s.sailLevel) * Math.min(1, dt * 0.42);

      // AUTHENTIC 1798 SPLIT-CREW RELOAD: If BOTH port and starboard gun decks are reloading simultaneously,
      // gun crews are divided across the ship (~0.58× reload rate per side instead of free 2× DPS!)
      const bothLoading = s.reload.port > 0.05 && s.reload.stbd > 0.05;
      const reloadRate = bothLoading ? 0.58 : 1.0;
      s.reload.port = Math.max(0, s.reload.port - dt * reloadRate);
      s.reload.stbd = Math.max(0, s.reload.stbd - dt * reloadRate);
      if (s.reload.port <= 0 && s.worming) { s.worming.port = false; s.loadedAmmo.port = s.sideAmmo.port; }
      if (s.reload.stbd <= 0 && s.worming) { s.worming.stbd = false; s.loadedAmmo.stbd = s.sideAmmo.stbd; }

      if (s.anchoring) {
        s.anchorSnubTimer -= dt;
        s.speedKts *= Math.pow(0.42, dt);
        s.omega *= Math.pow(0.25, dt);
        const pxPerSec = s.speedKts * PX_PER_KT;
        s.x += Math.cos(s.angle) * pxPerSec * dt;
        s.y += Math.sin(s.angle) * pxPerSec * dt;
        if (s.anchorSnubTimer <= 0 || Math.abs(s.speedKts) < 0.22) {
          s.anchoring = false;
          s.anchored = true;
          s.speedKts = 0;
          s.omega = 0;
          s.anchorBaseAngle = s.angle;
          s.orderedHeading = s.angle;
          s.aiStatus = "ANCHORED ON SPRING";
        }
      } else if (!s.anchored) {
        // TRUE SQUARE-RIGGED WIND POLAR (Cannot motor dead into a headwind! Taken aback < 31 deg!)
        const relWind = Math.abs(WW.AdmiralAI.angleDiff(s.angle, WW.AdmiralAI.normAng(state.windAngle + Math.PI)));
        let windFactor = 0.86;
        s.takenAback = false;
        if (relWind < 0.54) {
          // Pointed dead into the wind's eye: sails back against the mast -> stalls & drifts gently astern (-0.5 kt)!
          s.takenAback = s.sailLevel > 0.15;
          windFactor = -0.14 * (1 - relWind / 0.54);
        } else if (relWind < 0.80) {
          // Pinching edge of close-hauled luff (0 -> 0.56)
          windFactor = ((relWind - 0.54) / 0.26) * 0.56;
        } else if (relWind < 1.15) {
          windFactor = 0.56 + ((relWind - 0.80) / 0.35) * 0.44;
        } else if (relWind < 2.38) {
          windFactor = 1.0;
        }

        const rigMult = 0.28 + 0.72 * (s.rigging / 100);
        // Struck ships furl canvas and drift down to a halt!
        const effSail = s.struck ? 0 : s.sailLevel;
        const vEq = s.grounded ? 0 : s.maxSpeed * effSail * windFactor * rigMult;

        const cDrag = 0.14, cLin = 0.05;
        const thrust = vEq >= 0
          ? (cDrag * vEq * vEq + cLin * vEq)
          : -(cDrag * vEq * vEq - cLin * vEq); // Gentle sternway push when taken aback!
        const turnDrag = Math.abs(s.omega) * 1.15 * Math.abs(s.speedKts);
        const backingBrake = (s.targetSail < s.sailLevel - 0.15) ? 0.14 * s.speedKts : 0;
        const drag = cDrag * s.speedKts * Math.abs(s.speedKts) + cLin * s.speedKts + Math.sign(s.speedKts) * turnDrag + backingBrake;
        s.speedKts = Math.max(-0.75, s.speedKts + ((thrust - drag) / s.mass) * dt);

        // Steerageway authority (maintains boxhauling/spar-fending turn authority when fouled or taken aback!)
        const absSpd = Math.abs(s.speedKts);
        let steerAuth = s.takenAback
          ? 0.42
          : Math.max(0.0, Math.min(1.25, (absSpd - 0.25) / 3.6));
        if (s.foulTimer > 0 || s.foulCooldown > 4.5) {
          steerAuth = Math.max(steerAuth, 0.62); // Crews fending off with spars & backing headsails swing bow clear!
        }
        const alpha = (s.rudder * s.rudderTorque * steerAuth - s.yawLinDamp * s.omega - s.yawQuadDamp * s.omega * Math.abs(s.omega)) / s.inertia;
        s.omega += alpha * dt;
        s.angle = WW.AdmiralAI.normAng(s.angle + s.omega * dt);

        const fwdPx = s.speedKts * PX_PER_KT;
        const beamWind = Math.sin(state.windAngle - s.angle);
        const rigLeeway = 1.0 + (100 - s.rigging) * 0.008;
        const leewayPx = beamWind * (0.32 + effSail * 0.65) * (state.windKts / 15.5) * rigLeeway;
        const perpX = -Math.sin(s.angle), perpY = Math.cos(s.angle);

        s.x += (Math.cos(s.angle) * fwdPx + perpX * leewayPx) * dt;
        s.y += (Math.sin(s.angle) * fwdPx + perpY * leewayPx) * dt;

        const boundW = (state.worldHalfW || 1850) - 90;
        const boundH = (state.worldHalfH || 1150) - 90;
        if (s.isConvoyEscape && !s.struck && !s.sunk && s.x > boundW - 110) {
          state.convoyEscaped = true;
          pushCodec("maturin", "Le Mercure has vanished east into the Cretan mist with Bonaparte's cipher intact...", false);
        }

        s.x = Math.max(-boundW, Math.min(boundW, s.x));
        s.y = Math.max(-boundH, Math.min(boundH, s.y));
      }

      // Reef Grounding & Kedge-Anchor Bow Hauling (Zero Re-Grounding Death-Loop!)
      s.groundGraceTimer = Math.max(0, (s.groundGraceTimer || 0) - dt);
      const rInfo = WW.AdmiralAI.reefProximity(s.x, s.y, state.reefs, -12);
      if (rInfo.distNorm < 0.85 && !s.grounded && !s.anchored && s.groundGraceTimer <= 0) {
        if (s.anchoring) s.anchoring = false; // Prevent simultaneous anchored + grounded state!
        s.grounded = true;
        s.groundTimer = 14.0;
        s.speedKts = 0;
        s.omega = 0;
        s.hull = Math.max(10, s.hull - 9);
        WW.Audio.playOakImpact(true, 0);
        spawnSplinters(s.x, s.y, 12, false);
        if (s.id === "culloden" && !state.cullodenNotified) {
          state.cullodenNotified = true;
          s.groundTimer = 42.0; // Troubridge's historical reef grounding warning beacon!
          pushCodec("bowen", "Capt. Troubridge's HMS Culloden has struck the outer spit of Bequier Shoal! She's hoisting warning lanterns as a living beacon so the rest of our column clears the reef!", false);
        } else if (s.faction === "FR" && s.isFlagship && !state.enemyGroundedNotified) {
          state.enemyGroundedNotified = true;
          pushCodec("hardy", `She's fast on two fathoms! ${s.name} drove straight onto the shoal—her stern is dead to our guns!`, false);
        }
      } else if (s.grounded) {
        s.groundTimer -= dt;
        if (rInfo.reef) {
          const outA = Math.atan2(s.y - rInfo.reef.y, s.x - rInfo.reef.x);
          s.x += Math.cos(outA) * 5.4 * dt;
          s.y += Math.sin(outA) * 5.4 * dt;
          // Kedge boats physically haul the bow around toward deep water so she never re-grounds nose-in!
          const turnErr = WW.AdmiralAI.angleDiff(outA, s.angle);
          const maxKedgeTurn = 0.14 * dt;
          s.angle = WW.AdmiralAI.normAng(s.angle + Math.max(-maxKedgeTurn, Math.min(maxKedgeTurn, turnErr)));
          if (Math.abs(WW.AdmiralAI.angleDiff(s.orderedHeading, outA)) > 1.15) {
            s.orderedHeading = s.angle;
          }
        }
        if (s.groundTimer <= 0 || rInfo.distNorm > 0.99) {
          s.grounded = false;
          s.groundGraceTimer = 5.0;
          s.speedKts = Math.max(s.speedKts, 1.1);
        }
      }

      // Fireship Conflagration & Hull Fire
      if (s.ignited) {
        s.hull -= 2.4 * dt;
        if (Math.random() < dt * 3.2) {
          state.smokes.push({
            x: s.x, y: s.y, radius: 42, alpha: 0.78, rot: Math.random() * 6,
            sprite: "smoke_1", life: 16, maxLife: 16
          });
        }
        for (const e of state.ships) {
          if (e.faction === "FR" && !e.sunk && e.active && Math.hypot(e.x - s.x, e.y - s.y) < 76) {
            e.fire = 1.0;
            e.hull -= 34;
            e.rigging -= 40;
            s.sunk = true;
            s.sunkAt = { x: s.x, y: s.y, angle: s.angle, time: state.time, isDetonation: false };
            state.shake = 12;
            WW.Audio.playBroadside(1.2, 0, true);
            spawnSplinters(e.x, e.y, 32, true);
            pushCodec("hardy", `${s.name} has fouled ${e.name}'s rigging—her mainmast is gone in a sheet of flame!`, false);
            break;
          }
        }
      } else if (s.fire > 0) {
        s.hull -= s.fire * 2.0 * dt;
        s.fire = Math.max(0, s.fire - 0.042 * dt);
      }

      if (s.hull < 45 && !s.ignited && Math.random() < dt * 0.85) {
        state.smokes.push({
          x: s.x + (Math.random() - 0.5) * 20,
          y: s.y + (Math.random() - 0.5) * 20,
          radius: 22 + Math.random() * 14,
          alpha: 0.44,
          rot: Math.random() * 6,
          sprite: "smoke_0",
          life: 8, maxLife: 8
        });
      }

      if (!s.anchored) {
        const sx = s.x - Math.cos(s.angle) * (28 * s.scale);
        const sy = s.y - Math.sin(s.angle) * (28 * s.scale);
        const lastW = s.wake.length ? s.wake[s.wake.length - 1] : null;
        if (!lastW || Math.hypot(sx - lastW.x, sy - lastW.y) >= 22) {
          s.wake.push({ x: sx, y: sy });
          if (s.wake.length > 48) s.wake.shift();
        }
      }

      // L'Orient (120) never quietly founders—catastrophic damage ignites her grand magazine fuse!
      if (s.isOrient && !state.orientDetonated && s.hull <= 2) {
        s.hull = 2;
        if (!state.orientFuseActive) {
          state.orientFuseActive = true;
          state.orientFuseTimer = 3.5;
          s.fire = 1.0;
          pushCodec("hardy", "L'ORIENT'S MAGAZINE IS CATCHING! Stand clear—she's going to blow sky-high!", false);
        }
      }

      if (state.chapterId === 0) {
        if (s.faction === "UK") s.hull = Math.max(48, s.hull);
        if (s.isTargetHulk && !s.sunk) { s.spotted = true; s.spottedTimer = 5.0; }
      }
      if (s.faction === "UK" && !s.sunk) {
        s.lastReportPos = { x: s.x, y: s.y, angle: s.angle, time: state.time };
      }

      if (s.hull <= 0) {
        s.sunk = true;
        s.sunkAt = { x: s.x, y: s.y, angle: s.angle, time: state.time, isDetonation: false };
        s.hull = 0;
        spawnSplinters(s.x, s.y, 26, true);
        WW.Audio.playBroadside(0.95, 0, true);
        if (s.faction === "FR") {
          if (s.isPriorityTarget && !s.boarded) {
            pushCodec("maturin", `${s.name} has sunk with her weighted cipher chest... we can still win the sea, Admiral, or replay to take her alive.`, false);
          } else {
            pushCodec("hardy", `${s.name} is going down by the head—boats away to pull their survivors from the surf.`, false);
          }
        } else {
          pushCodec("maturin", `${s.name} has foundered... God keep her company in the dark.`, false);
        }
      } else if (s.faction === "FR" && !s.struck && !s.isOrient && !state.infamy) {
        // Surrender on severe hull/crew loss OR (for dismasted dispatch brig Le Mercure) crippled rigging (< 24%)!
        const dismastedBrig = s.isPriorityTarget && s.rigging < 24 && s.hull < 82;
        if (s.hull < 24 || (s.hull < 38 && s.crew < 38) || dismastedBrig) {
          s.struck = true;
          s.fire = Math.min(s.fire, 0.08); // Surrendered crew douses small deck fires
          pushCodec("hardy", `${s.name} has hauled down her tricolor! Sail within 300 yards and press [B] to send a prize crew aboard.`, false);
        }
      }
    }

    resolveCapsuleCollisions(dt);
    checkDoublingCrossfire();

    // 4. Coastal Fort Battery
    if (state.fort && state.fort.hp > 0 && state.frenchAlerted && state.stunnedSilenceTimer <= 0) {
      state.fort.reload = Math.max(0, state.fort.reload - dt);
      if (state.fort.reload <= 0) {
        const fortObs = { x: state.fort.x, y: state.fort.y, isScout: false };
        const ukTarget = state.ships.find((s) =>
          s.faction === "UK" && !s.sunk && s.active && (!s.falseColors || state.infamy)
          && WW.IntelSystem.canSee(fortObs, s, state).visible
          && Math.hypot(s.x - state.fort.x, s.y - state.fort.y) < state.fort.range
        );
        if (ukTarget) {
          state.fort.reload = 11.2;
          const ang = Math.atan2(ukTarget.y - state.fort.y, ukTarget.x - state.fort.x) + (Math.random() - 0.5) * 0.14;
          WW.Audio.playBroadside(0.65, 0.5, false);
          state.flashes.push({ x: state.fort.x, y: state.fort.y, angle: ang, size: 38, life: 0.25, maxLife: 0.25 });
          state.projectiles.push({
            x: state.fort.x, y: state.fort.y, px: state.fort.x, py: state.fort.y,
            vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520,
            shooter: null, faction: "FR", ammo: "ROUND", caliber: 36, hotShot: true,
            rakeCounted: false, distTraveled: 0, maxDist: 680
          });
        }
      }
    }

    // 5. Decoys, Rockets, Shockwaves, Cut Anchors
    for (let i = state.decoys.length - 1; i >= 0; i--) {
      const d = state.decoys[i];
      d.driftAngle = WW.AdmiralAI.normAng(d.driftAngle + WW.AdmiralAI.angleDiff(state.windAngle, d.driftAngle) * dt * 0.045);
      d.x += Math.cos(d.driftAngle) * 7.5 * dt;
      d.y += Math.sin(d.driftAngle) * 7.5 * dt;
      d.ttl -= dt;
      if (d.ttl <= 0) {
        state.frBeliefs = state.frBeliefs.filter((b) => b.decoyId !== d.id);
        state.decoys.splice(i, 1);
      }
    }
    for (let i = state.rockets.length - 1; i >= 0; i--) {
      const rk = state.rockets[i];
      rk.z += rk.vz * dt; rk.vz *= 0.96; rk.life -= dt;
      if (rk.life <= 0) state.rockets.splice(i, 1);
    }
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.life -= dt;
      sw.radius = sw.maxRadius * (1 - sw.life / sw.maxLife);
      if (sw.life <= 0) state.shockwaves.splice(i, 1);
    }
    for (let i = state.cutAnchors.length - 1; i >= 0; i--) {
      state.cutAnchors[i].life -= dt;
      if (state.cutAnchors[i].life <= 0) state.cutAnchors.splice(i, 1);
    }

    // 6. Projectiles: Island/Fort Collisions, Capsule Hitboxes, Impact-Geometry Rakes, Armor Bounce & Friendly-Fire Crossfire!
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.px = p.x; p.py = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.distTraveled += Math.hypot(p.vx * dt, p.vy * dt);

      let hit = false;

      // 6a. Check Coastal Fort & Island Collision!
      if (state.fort) {
        const dFort = Math.hypot(p.x - state.fort.x, p.y - state.fort.y);
        if (p.faction === "UK" && state.fort.hp > 0 && dFort < 78) {
          hit = true;
          const ammoCfg = WW.CampaignData.AMMO_TYPES[p.ammo] || WW.CampaignData.AMMO_TYPES.ROUND;
          const fDmg = 2.6 * ammoCfg.hullMult;
          state.fort.hp = Math.max(0, state.fort.hp - fDmg);
          const pan = Math.max(-1, Math.min(1, (state.fort.x - state.cam.x) / 760));
          WW.Audio.playOakImpact(true, pan);
          spawnSplinters(p.x, p.y, 7, true);
          if (state.fort.hp <= 0) {
            pushCodec("hardy", `${state.fort.name} has been silenced! Their hot-shot furnaces are in ruins!`, false);
          }
        } else if (p.faction !== "FR" && dFort < state.fort.islandRadius * 0.82) {
          // Shots cannot fly through solid island rock!
          hit = true;
          spawnSplinters(p.x, p.y, 3, false);
        }
      }

      // 6b. Check Oriented Capsule Hull Collisions (Enemies + Crossfire Friendly-Fire!)
      if (!hit) {
        for (const s of state.ships) {
          if (s.sunk || !s.active || s === p.shooter) continue;
          // Protect surrendered prizes from stray overshots; ignore friendly collision close to muzzle (<135px)
          if (s.struck) continue;
          const sameSide = s.faction === p.faction;
          if (sameSide && p.distTraveled < 135) continue;

          // Oriented Capsule Hitbox (`halfLen = 25 * scale`, `beamRad = 14.5 * scale`)
          const hl = 25 * s.scale;
          const br = 14.5 * s.scale;
          const c = Math.cos(s.angle), sn = Math.sin(s.angle);
          const capDist = pointToSegmentDist(p.x, p.y, s.x - c * hl, s.y - sn * hl, s.x + c * hl, s.y + sn * hl);

          if (capDist <= br) {
            // If friendly ship is in the line of crossfire: horizontal recognition lanterns reduce accidental hits to overshot graze (35%)!
            if (sameSide && Math.random() < 0.55) continue;

            hit = true;
            const ammoCfg = WW.CampaignData.AMMO_TYPES[p.ammo] || WW.CampaignData.AMMO_TYPES.ROUND;
            const pan = Math.max(-1, Math.min(1, (s.x - state.cam.x) / 760));

            // Compute TRUE Impact-Geometry Bow/Stern Rake on the actual struck hull!
            const velAng = Math.atan2(p.vy, p.vx);
            const axisDiff = Math.abs(WW.AdmiralAI.angleDiff(velAng, s.angle));
            const impactIsRake = (axisDiff < 0.48 || axisDiff > Math.PI - 0.48);

            if (!sameSide && p.faction === "UK" && impactIsRake && !p.rakeCounted) {
              p.rakeCounted = true;
              state.rakesLanded++;
            }

            // Universal Armor Penetration Check across ALL shot types (Round, Double, Chain, Grape onto Hull!)
            const penPower = (p.caliber / 24) * (1.30 - p.distTraveled / 720) * (impactIsRake ? 2.15 : 1.0) * ammoCfg.penMult;
            const hullDeflected = penPower < s.oakArmor * 0.72;

            // Chain & Grape still slash exposed rigging/upper-deck crew even when oak hull deflects iron!
            const ffScale = sameSide ? 0.38 : 1.0;
            const rakeMult = impactIsRake ? 2.35 : 1.0;

            let hDmg = hullDeflected ? 0.25 : (3.1 * rakeMult * ammoCfg.hullMult * (p.hotShot ? 1.3 : 1.0));
            let rDmg = 1.6 * ammoCfg.rigMult;
            let cDmg = (hullDeflected && p.ammo !== "GRAPE") ? 0.35 : (1.5 * rakeMult * ammoCfg.crewMult);

            hDmg *= ffScale; rDmg *= ffScale; cDmg *= ffScale;

            if (hullDeflected && (p.ammo === "ROUND" || p.ammo === "DOUBLE")) {
              WW.Audio.playOakImpact(false, pan);
            } else {
              if (!sameSide && (p.hotShot || (s.isOrient && Math.random() < 0.14))) {
                s.fire = Math.min(1.0, s.fire + 0.24);
              }
              s.hull = Math.max(0, s.hull - hDmg);
              s.rigging = Math.max(5, s.rigging - rDmg);
              s.crew = Math.max(5, s.crew - cDmg);
              if (s.faction === "UK") recordUKCasualty(Math.max(1, Math.round(cDmg * 1.3)));

              WW.Audio.playOakImpact(impactIsRake || hDmg > 4.5, pan);
              spawnSplinters(p.x, p.y, impactIsRake ? 12 : 5, p.hotShot);

              if (sameSide && s.faction === "UK" && (state.time - state.friendlyFireNotifiedAt) > 18) {
                state.friendlyFireNotifiedAt = state.time;
                pushCodec("bowen", `Watch your crossfire, Admiral—overshots from ${p.shooter ? p.shooter.shortName : "our line"} just grazed ${s.name}'s planking!`, false);
              }
            }
            break;
          }
        }
      }
      if (hit || p.distTraveled > p.maxDist) state.projectiles.splice(i, 1);
    }

    // 7. Gunsmoke, Flashes & Splinters
    for (let i = state.smokes.length - 1; i >= 0; i--) {
      const sm = state.smokes[i];
      sm.x += Math.cos(state.windAngle) * 10 * dt;
      sm.y += Math.sin(state.windAngle) * 10 * dt;
      sm.radius += 2.8 * dt;
      sm.rot += 0.05 * dt;
      sm.life -= dt;
      sm.alpha = Math.max(0, (sm.life / sm.maxLife) * 0.85);
      if (sm.life <= 0) state.smokes.splice(i, 1);
    }
    for (let i = state.flashes.length - 1; i >= 0; i--) {
      state.flashes[i].life -= dt;
      if (state.flashes[i].life <= 0) state.flashes.splice(i, 1);
    }
    for (let i = state.splinters.length - 1; i >= 0; i--) {
      const sp = state.splinters[i];
      sp.x += sp.vx * dt; sp.y += sp.vy * dt;
      sp.vx *= 0.94; sp.vy *= 0.94;
      sp.rot += sp.vrot * dt;
      sp.life -= dt;
      if (sp.life <= 0) state.splinters.splice(i, 1);
    }

    // 8. Smooth Camera Follow
    const camTarget = getCommandShip() || getFlagship();
    if (camTarget && state.cam.followFlagship) {
      state.cam.x += (camTarget.x - state.cam.x) * Math.min(1, dt * 2.4);
      state.cam.y += (camTarget.y - state.cam.y) * Math.min(1, dt * 2.4);
    }

    // 9. Adaptive Boccherini Suite State
    const spottedAny = state.ships.some((s) => s.faction === "FR" && s.spotted && !s.sunk && !s.struck && s.active);
    const fireshipLit = state.ships.some((s) => s.isFireship && s.ignited && !s.sunk);
    const burningShips = state.ships.filter((s) => !s.sunk && s.fire > 0.3).length;
    const combatHeat = Math.min(1.0,
      0.16 +
      state.flashes.length * 0.16 +
      state.smokes.length * 0.024 +
      burningShips * 0.14 +
      (spottedAny ? 0.28 : 0) +
      (state.chapterId >= 4 ? 0.12 : 0)
    );
    if (WW.Music && WW.Music.updateTacticalState) {
      WW.Music.updateTacticalState({
        heat: combatHeat,
        started: state.started,
        inCabin: state.inCabin,
        stunnedSilence: state.stunnedSilenceTimer > 0,
        signalMode: state.darkShip ? "SILENT" : (state.activeSignalNum === 16 ? "ACTION" : "LINE"),
        spottedAny,
        fireshipLit,
        act: state.chapterId,
      });
    }

    // 10. Chapter Victory / Defeat + Post-Surrender Prize Boarding Window!
    if (!state.ended) {
      const flagshipLost = !state.ships.some((s) => s.id === "vanguard" && !s.sunk);
      const activeUK = state.ships.filter((s) => s.faction === "UK" && !s.sunk && !s.isFireship);
      if (activeUK.length === 0 || flagshipLost || state.convoyEscaped) {
        finalizeChapterEnd(false);
        return;
      }

      const activeFR = state.ships.filter((s) => s.faction === "FR" && !s.sunk && !s.struck);
      const priorityTarget = state.ships.find((s) => s.isPriorityTarget);
      const ch2BoardedWin = state.chapterId === 2 && priorityTarget && priorityTarget.boarded;
      const unboardedPrizes = state.ships.filter((s) => s.faction === "FR" && s.struck && !s.sunk && !s.boarded);

      if (ch2BoardedWin) {
        finalizeChapterEnd(true);
        return;
      }

      // Let L'Orient's magazine explosion, shockwave, burning spars & stunned historical silence breathe before ending Chapter IV!
      const climaxPlaying = state.orientFuseActive || state.shockwaves.length > 0 || state.stunnedSilenceTimer > 3.5;

      if (activeFR.length === 0 && !climaxPlaying) {
        if (unboardedPrizes.length > 0) {
          // Hold battle open for 45 seconds so Admiral can board final struck prizes (or click Secure Waters [J])!
          if (!state.victoryHoldActive) {
            state.victoryHoldActive = true;
            state.victoryHoldTimer = 45.0;
            pushCodec("hardy", "All French guns are silenced! Unboarded prizes lie adrift—sail alongside and press [B] to board them, or Secure Waters [J] to end the watch.", false);
          } else {
            state.victoryHoldTimer -= dt;
            if (state.victoryHoldTimer <= 0) {
              finalizeChapterEnd(true);
            }
          }
        } else {
          finalizeChapterEnd(true);
        }
      }
    }
  }

  function buildLights() {
    const MAX_GL_LIGHTS = 64;
    const t = state.time;

    if (!state.started && !state.chapterIntroActive) {
      const lights = [];
      const vg = state.ships.find((s) => s.id === "vanguard" && s.faction === "UK");
      const ori = state.ships.find((s) => s.id === "orion" && s.faction === "UK")
        || state.ships.find((s) => s.faction === "UK" && !s.isFlagship);
      const hooded = state.titleHooded;

      for (const rk of state.rockets) {
        if (lights.length >= MAX_GL_LIGHTS) break;
        const a = Math.min(1, rk.life / 1.6);
        lights.push({ x: rk.x, y: rk.y - rk.z * 0.45, radius: 520, intensity: 1.38 * a, r: 1.0, g: 0.24, b: 0.16, isFire: true });
      }
      for (const f of state.flashes) {
        if (lights.length >= MAX_GL_LIGHTS) break;
        const a = f.life / f.maxLife;
        lights.push({ x: f.x, y: f.y, radius: 340, intensity: 1.48 * a, r: 1.0, g: 0.56, b: 0.18, isFire: true });
      }

      [vg, ori].forEach((s) => {
        if (!s || lights.length >= MAX_GL_LIGHTS) return;
        const lx = s.x - Math.cos(s.angle) * (24 * s.scale);
        const ly = s.y - Math.sin(s.angle) * (24 * s.scale);
        const flick = 0.92 + 0.08 * Math.sin(t * 10.5 + s.y * 0.1);
        if (hooded) {
          lights.push({ x: s.x, y: s.y, radius: 220, intensity: 0.42, r: 0.46, g: 0.68, b: 0.88, isFire: false });
        } else {
          lights.push({
            x: lx, y: ly,
            radius: s.isFlagship ? 440 : 355,
            intensity: (s.isFlagship ? 1.08 : 0.90) * flick,
            r: 1.0, g: 0.67, b: 0.28, isFire: false
          });
        }
      });

      state.lights = lights;
      return;
    }

    const candidates = [];
    const cx = state.cam.x, cy = state.cam.y;

    for (const rk of state.rockets) {
      const a = Math.min(1, rk.life / 1.6);
      candidates.push({ x: rk.x, y: rk.y - rk.z * 0.45, radius: 540, intensity: 1.45 * a, r: 1.0, g: 0.24, b: 0.16, isFire: true, prio: 900 });
    }
    for (const f of state.flashes) {
      const a = f.life / f.maxLife;
      candidates.push({ x: f.x, y: f.y, radius: 295, intensity: 1.55 * a, r: 1.0, g: 0.56, b: 0.18, isFire: true, prio: 800 });
    }
    for (const d of state.decoys) {
      const flick = 0.92 + 0.12 * Math.sin(t * 14 + d.id);
      candidates.push({ x: d.x, y: d.y, radius: 285, intensity: 1.18 * flick, r: 1.0, g: 0.68, b: 0.24, isFire: true, prio: 720 });
    }

    for (const s of state.ships) {
      if (s.sunk || !s.active) continue;
      if (s.faction === "FR" && !s.spotted && s.fire < 0.3) continue;

      if (s.ignited || s.fire > 0.25 || s.hull < 30) {
        const flick = 0.88 + 0.18 * Math.sin(t * 19 + s.x);
        const intense = s.ignited ? 1.5 : (s.fire > 0.25 ? 1.15 : 0.68);
        candidates.push({
          x: s.x, y: s.y,
          radius: s.ignited || s.isOrient ? 480 : 275,
          intensity: intense * flick,
          r: 1.0, g: 0.42, b: 0.12, isFire: true, prio: s.isOrient ? 950 : 760
        });
      } else if ((s.signalHoistTimer || 0) > 0.1) {
        candidates.push({ x: s.x, y: s.y, radius: 430, intensity: 1.18, r: 1.0, g: 0.82, b: 0.42, isFire: false, prio: 850 });
      } else if (!s.darkShip) {
        const lx = s.x - Math.cos(s.angle) * (24 * s.scale);
        const ly = s.y - Math.sin(s.angle) * (24 * s.scale);
        const flick = 0.93 + 0.08 * Math.sin(t * 11 + s.y);
        const isUK = s.faction === "UK";
        candidates.push({
          x: lx, y: ly,
          radius: isUK ? (s.isFlagship ? 390 : 315) : (s.isFlagship ? 410 : 290),
          intensity: (isUK ? 0.96 : 0.84) * flick,
          r: 1.0, g: 0.68, b: 0.30, isFire: false, prio: s.isFlagship ? 780 : 650
        });
      } else if (s.faction === "UK") {
        candidates.push({ x: s.x, y: s.y, radius: 170, intensity: 0.36, r: 0.48, g: 0.68, b: 0.85, isFire: false, prio: 600 });
      }
    }

    if (state.fort && state.fort.hp > 0) {
      const flick = 0.9 + 0.14 * Math.sin(t * 9);
      candidates.push({ x: state.fort.x, y: state.fort.y, radius: 320, intensity: 0.95 * flick, r: 1.0, g: 0.48, b: 0.16, isFire: true, prio: 640 });
    }
    for (const w of state.wreckage) {
      if (!w.glowing) continue;
      const flick = 0.78 + 0.22 * Math.sin(t * 11 + w.x);
      candidates.push({ x: w.x, y: w.y, radius: 135, intensity: 0.62 * flick, r: 1.0, g: 0.42, b: 0.12, isFire: true, prio: 420 });
    }

    if (candidates.length > MAX_GL_LIGHTS) {
      candidates.sort((a, b) => {
        const da = Math.hypot(a.x - cx, a.y - cy) * 0.25;
        const db = Math.hypot(b.x - cx, b.y - cy) * 0.25;
        return (b.prio - db) - (a.prio - da);
      });
      candidates.length = MAX_GL_LIGHTS;
    }

    state.lights = candidates;
  }

  function step(rawDt) {
    const dt = Math.min(0.05, rawDt);
    state.time += dt;
    state.shake = Math.max(0, state.shake - dt * 20);
    WW.Audio.updateAmbience(dt, state.windKts);

    if (state.chapterIntroActive) {
      // Frozen cleanly during the 3.1s Chapter Title Card—preserves 100% of chapter stealth, zoom & positions!
      buildLights();
      return;
    }

    if (!state.started) {
      const vg = state.ships.find((s) => s.id === "vanguard" && s.faction === "UK");
      const ori = state.ships.find((s) => s.id === "orion" && s.faction === "UK");
      const tp = state.titleParallax;
      tp.x += (tp.tx - tp.x) * Math.min(1, dt * 3.2);
      tp.y += (tp.ty - tp.y) * Math.min(1, dt * 3.2);

      // Reflect interactive Title Lantern hooded state directly on the sea!
      state.darkShip = state.titleHooded;

      if (vg) {
        vg.darkShip = state.titleHooded;
        vg.sailLevel = 0.72;
        vg.speedKts = 4.2;
        vg.angle = -0.14 + Math.sin(state.time * 0.34) * 0.045;
        const fwd = vg.speedKts * PX_PER_KT * 1.35;
        vg.x += Math.cos(vg.angle) * fwd * dt;
        vg.y += Math.sin(vg.angle) * fwd * dt;

        // Endless Mediterranean sea wrap (far outside view so shader stays crisp)
        if (vg.x > 4800) {
          const shiftX = -5600;
          const shiftY = -vg.y + 40;
          vg.x += shiftX; vg.y += shiftY;
          vg.wake.forEach((p) => { p.x += shiftX; p.y += shiftY; });
          if (ori) {
            ori.x += shiftX; ori.y += shiftY;
            ori.wake.forEach((p) => { p.x += shiftX; p.y += shiftY; });
          }
          state.smokes.forEach((sm) => { sm.x += shiftX; sm.y += shiftY; });
          state.rockets.forEach((rk) => { rk.x += shiftX; rk.y += shiftY; });
          state.flashes.forEach((fl) => { fl.x += shiftX; fl.y += shiftY; });
        }

        // Crisp silver-white wake behind Vanguard
        const vsx = vg.x - Math.cos(vg.angle) * (28 * vg.scale);
        const vsy = vg.y - Math.sin(vg.angle) * (28 * vg.scale);
        const vLast = vg.wake.length ? vg.wake[vg.wake.length - 1] : null;
        if (!vLast || Math.hypot(vsx - vLast.x, vsy - vLast.y) >= 16) {
          vg.wake.push({ x: vsx, y: vsy });
          if (vg.wake.length > 52) vg.wake.shift();
        }

        // Sister ship HMS Orion glides gracefully astern in Line Ahead!
        if (ori) {
          ori.darkShip = state.titleHooded;
          ori.sailLevel = 0.70;
          ori.speedKts = 4.1;
          ori.angle = vg.angle + Math.sin(state.time * 0.34 - 1.1) * 0.032;
          const targetOX = vg.x - Math.cos(vg.angle) * 208;
          const targetOY = vg.y - Math.sin(vg.angle) * 208 + 14;
          ori.x += (targetOX - ori.x) * Math.min(1, dt * 1.4);
          ori.y += (targetOY - ori.y) * Math.min(1, dt * 1.4);
          const osx = ori.x - Math.cos(ori.angle) * (28 * ori.scale);
          const osy = ori.y - Math.sin(ori.angle) * (28 * ori.scale);
          const oLast = ori.wake.length ? ori.wake[ori.wake.length - 1] : null;
          if (!oLast || Math.hypot(osx - oLast.x, osy - oLast.y) >= 16) {
            ori.wake.push({ x: osx, y: osy });
            if (ori.wake.length > 46) ori.wake.shift();
          }
        }

        // ASYMMETRIC CINEMA FRAMING: place Vanguard & Orion in the open right two-thirds, free of title typography!
        const isNarrow = window.innerWidth < 860;
        const offsetX = isNarrow ? -85 : -175;
        state.cam.x = vg.x + offsetX + tp.x * 38 + Math.sin(state.time * 0.28) * 10;
        state.cam.y = vg.y + 18 + tp.y * 24 + Math.cos(state.time * 0.22) * 8;
        state.cam.zoom = isNarrow ? 0.72 : 0.90;

        // Distant Night Warfare on the Eastern Horizon (alternates French Signal Rocket & Fog Cannon Flash!)
        state.titleEventTimer -= dt;
        if (state.titleEventTimer <= 0) {
          state.titleEventTimer = 9.5 + Math.random() * 4.5;
          state.titleEventCycle = (state.titleEventCycle + 1) % 2;
          const hx = vg.x + 265 + Math.random() * 140;
          const hy = vg.y - 135 + Math.random() * 190;
          state.titleHorizonShip = { x: hx, y: hy, angle: Math.PI - 0.24 + (Math.random() - 0.5) * 0.35, reveal: 1.0 };

          if (state.titleEventCycle === 0) {
            // Crimson French Signal Rocket streaking above the eastern mist!
            state.rockets.push({ x: hx, y: hy, z: 0, vz: 165, life: 3.0, maxLife: 3.0 });
            if (WW.Audio.getContext()) WW.Audio.playSignalRocket(0.62);
          } else {
            // Distant broadside muzzle flash & drifting gunsmoke bank on the horizon!
            for (let k = 0; k < 3; k++) {
              state.flashes.push({
                x: hx - 12 + k * 12, y: hy + k * 5,
                angle: Math.PI + 0.35 + (Math.random() - 0.5) * 0.2,
                size: 28 + Math.random() * 12, life: 0.34, maxLife: 0.34
              });
            }
            for (let k = 0; k < 3; k++) {
              state.smokes.push({
                x: hx + (k - 1) * 26, y: hy + (Math.random() - 0.5) * 20,
                radius: 48 + Math.random() * 24, alpha: 0.74, rot: Math.random() * 6,
                sprite: k % 2 === 0 ? "smoke_0" : "smoke_1", life: 16, maxLife: 16
              });
            }
            if (WW.Audio.getContext()) WW.Audio.playBroadside(0.32, 0.65, false);
          }
        }
      }

      // Tick title rockets, flashes, drifting horizon smoke & silhouette fade
      state.titleHorizonShip.reveal = Math.max(0, state.titleHorizonShip.reveal - dt * 0.36);
      for (let i = state.rockets.length - 1; i >= 0; i--) {
        const rk = state.rockets[i];
        rk.z += rk.vz * dt; rk.vz *= 0.96; rk.life -= dt;
        if (rk.life <= 0) state.rockets.splice(i, 1);
      }
      for (let i = state.flashes.length - 1; i >= 0; i--) {
        state.flashes[i].life -= dt;
        if (state.flashes[i].life <= 0) state.flashes.splice(i, 1);
      }
      for (let i = state.smokes.length - 1; i >= 0; i--) {
        const sm = state.smokes[i];
        sm.x += Math.cos(state.windAngle) * 11 * dt;
        sm.y += Math.sin(state.windAngle) * 11 * dt;
        sm.radius += 2.6 * dt; sm.rot += 0.05 * dt; sm.life -= dt;
        sm.alpha = Math.max(0, (sm.life / sm.maxLife) * 0.72);
        if (sm.life <= 0) state.smokes.splice(i, 1);
      }

      state.lightningTimer -= dt;
      if (state.lightningTimer <= 0) {
        state.lightning = 0.85;
        state.lightningTimer = 19 + Math.random() * 14;
        if (WW.Audio.getContext()) WW.Audio.playThunder(0.24);
      }
      state.lightning = Math.max(0, state.lightning - dt * 1.9);
      buildLights();
      return;
    }

    if (state.activeCodec) {
      state.codecTimer -= dt;
      if (state.codecTimer <= 0) advanceCodec();
    }

    if (!state.paused && !state.ended && !state.inCabin) {
      if (state.hitStop > 0) {
        state.hitStop -= dt;
      } else {
        const steps = state.timeScale;
        for (let i = 0; i < steps; i++) {
          updatePhysics(dt);
        }
      }
    }

    buildLights();
  }

  const api = {
    state,
    loadChapter,
    pushOpeningCodec,
    step,
    getFlagship,
    getCommandShip,
    getInspectedShip,
    selectCommandShip,
    selectDivision,
    getDivisionsSummary,
    inspectShip,
    getSpyglassReport,
    issueShipCommand,
    triggerCommandAnchor,
    resumeEscortDoctrine,
    setFlagshipHeading,
    nudgeFlagshipHeading,
    setCanvasState,
    stepCanvas,
    setFlagshipAmmo,
    toggleAutoFire,
    fireFlagshipBroadside,
    hoistNightSignal,
    fireSignalGun,
    toggleSternAnchor,
    cutAnchorCable,
    triggerCipherSpoof,
    findBoardablePrize,
    boardNearestPrize,
    finishBattleNow,
    toggleFalseColors,
    dropDecoyRaft,
    unleashFireship,
    triggerFrenchAlert,
    fireBroadside,
    pushCodec,
    toggleTitleLantern: () => {
      state.titleHooded = !state.titleHooded;
      state.darkShip = state.titleHooded;
      WW.Audio.playLeverClunk();
      if (WW.Music && WW.Music.updateTacticalState) {
        WW.Music.updateTacticalState({ started: state.started, titleHooded: state.titleHooded });
      }
      return state.titleHooded;
    },
    setTitleParallax: (nx, ny) => {
      state.titleParallax.tx = Math.max(-1, Math.min(1, nx));
      state.titleParallax.ty = Math.max(-1, Math.min(1, ny));
    },
    setInCabin: (flag) => {
      state.inCabin = !!flag;
      if (!state.inCabin && WW.Music && WW.Music.exitCabinDuet) {
        WW.Music.exitCabinDuet();
      }
      if (WW.Music && WW.Music.updateTacticalState) {
        WW.Music.updateTacticalState({ inCabin: state.inCabin, started: state.started });
      }
    },
    setHandlers: (h) => {
      onCodecChange = h.onCodecChange;
      onBattleEnd = h.onBattleEnd;
    },
  };
  return api;
})();

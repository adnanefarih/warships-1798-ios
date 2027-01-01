// WARSHIPS 1798: SEA BATTLE — INTERACTIVE DIEGETIC QUARTERDECK TUTORIAL ("SEA TRIALS")
// Non-Mandatory • Hands-On Live Instrument Spotlights • Skip/Exit Anytime • Zero Campaign Save Impact
window.WW = window.WW || {};

WW.Tutorial = (function () {
  let active = false;
  let freePlay = false;
  let stepIdx = 0;
  let stepCelebrating = false;
  let celebrateTimer = null;

  // Baseline snapshots per step
  let initialHeading = 0;
  let stepShotsBase = 0;
  let signalHoistedFlag = false;
  let anchorTriggeredFlag = false;
  let currentSpotEl = null;

  let callbacks = {
    onStartCampaign: null,
    onExitToTitle: null,
  };

  const STEPS = [
    {
      id: "BINNACLE",
      officer: "Owen Bowen • Sailing Master",
      title: "1. Steer with the Brass Binnacle",
      body: "Drag around the <b>Brass Compass</b> (bottom-left) to turn HMS Vanguard's bow needle toward the lit Target Hulk.",
      tip: "Stay clear of the red upwind wedge on the compass so your square sails stay full.",
      getSpotSelector: () => ".binnacle-wrap",
      codecDone: { speaker: "bowen", text: "Steady on the helm, sir! Watch the teal wind arrow inside the compass whenever you alter course." },
    },
    {
      id: "CANVAS",
      officer: "Owen Bowen • Sailing Master",
      title: "2. Set Battle or Full Sails",
      body: "Tap <b>Battle</b> or <b>Full</b> on the curved <b>Sail Telegraph</b> beside the compass to unfurl topsails and gather speed.",
      tip: "Drop down to Easy or Heave whenever you need to slow for a tight turn.",
      getSpotSelector: () => ".sail-quadrant",
      codecDone: { speaker: "bowen", text: "Topsails drawing clean! Fighting Topsails give the best balance of speed and gunnery trim." },
    },
    {
      id: "BROADSIDE",
      officer: "Capt. Thomas Hardy • Quarterdeck",
      title: "3. Pull a Broadside Lanyard",
      body: "Turn your side toward the lit <b>Target Hulk</b> until <b>◀ PORT</b> or <b>STBD ▶</b> (bottom-right) glows gold, then tap it to fire!",
      tip: "Crossing an enemy's stern or bow lands a devastating Stern Rake.",
      getSpotSelector: () => ".lanyard-pair",
      codecDone: { speaker: "hardy", text: "Thunderous broadside! Watch the burning slow-match ring around each medallion as our gunners reload." },
    },
    {
      id: "ANCHOR",
      officer: "Capt. Thomas Hardy • Quarterdeck",
      title: "4. Drop Your Stern Anchor",
      body: "Tap <b>⚓ ANCHOR</b> (bottom-left) to drop a stern anchor and steady HMS Vanguard's gun deck.",
      tip: "Anchored ships reload +22% faster and swivel ±28° via the compass. Tap Cut Cable anytime to sail free!",
      getSpotSelector: () => "#btn-anchor",
      codecDone: { speaker: "hardy", text: "Sixty fathoms paid out and snubbed fast! Tap Cut Cable whenever you wish to get back under sail." },
    },
    {
      id: "AMMO",
      officer: "Dr. Stephen Maturin • Intelligence",
      title: "5. Load Rigging-Shredding Chain Shot",
      body: "Select <b>Chain</b> on the cast-iron Shot Coins (bottom-right, or tap the <b>Shot Cycler</b> on iPhone) to load Chain Shot.",
      tip: "Chain Shot shreds enemy sails so they surrender—letting you ⚔ Board Prize for timber, anchors, and ciphers!",
      getSpotSelector: () => ".shot-tray",
      codecDone: { speaker: "maturin", text: "Chain Shot rammed home! Crippling an enemy's canvas lets our boat crews board her intact." },
    },
    {
      id: "SIGNALS",
      officer: "Owen Bowen • Signal Midshipman",
      title: "6. Hoist an Admiralty Night Signal",
      body: "Open the <b>Night Signal Folio</b> (bottom-center) and tap <b>00 Strict Silence</b> to vanish in the dark—or <b>16 Close Action</b>!",
      tip: "Flags 1–2 on the left Halyard let you relay direct compass & lanyard orders to other divisions.",
      getSpotSelector: () => {
        const drawer = document.getElementById("signals-drawer");
        if (drawer && drawer.classList.contains("collapsed")) return "#btn-open-signals";
        return "#signals-drawer";
      },
      codecDone: { speaker: "bowen", text: "Horn lanterns hoisted at the mizzen peak! Escorts execute orders as soon as they read our light through the smoke." },
    },
    {
      id: "CHART",
      officer: "Owen Bowen • Hydrographer",
      title: "7. Unroll the 1798 Hydrographic Chart",
      body: "Tap the <b>Rolled Chart Scroll</b> button at top-right to unroll your copperplate chart (tap twice to unfold across the table!).",
      tip: "Shows shoal depths (2 fm grounds 74s!), wrecks, and chalk marks where enemies vanished into darkness.",
      getSpotSelector: () => "#btn-chart-toggle",
      codecDone: { speaker: "hardy", text: "Quarterdeck Sea Trials complete, Admiral! HMS Vanguard and her Band of Brothers await your orders." },
    },
  ];

  const $ = (id) => document.getElementById(id);

  function clearSpotlight() {
    if (currentSpotEl) {
      currentSpotEl.classList.remove("tut-spotlight");
      currentSpotEl = null;
    }
    document.querySelectorAll(".tut-spotlight").forEach((el) => el.classList.remove("tut-spotlight"));
  }

  function applySpotlight(selector) {
    const nextEl = selector ? document.querySelector(selector) : null;
    if (nextEl === currentSpotEl) return;
    clearSpotlight();
    if (nextEl) {
      nextEl.classList.add("tut-spotlight");
      currentSpotEl = nextEl;
    }
  }

  function snapshotStepBaseline() {
    const st = WW.BattleEngine.state;
    const vg = WW.BattleEngine.getFlagship();
    initialHeading = vg ? vg.orderedHeading : 0;
    stepShotsBase = st.shotsFiredUK || 0;
    signalHoistedFlag = false;
    anchorTriggeredFlag = false;
  }

  function renderPips(doneCount) {
    const pipsEl = $("tut-pips");
    if (!pipsEl) return;
    pipsEl.innerHTML = STEPS.map((_, idx) => {
      const cls = idx < doneCount ? "done" : (idx === doneCount ? "current" : "");
      return `<span class="tut-pip ${cls}"></span>`;
    }).join("");
  }

  function renderCurrentStep() {
    const card = $("tutorial-card");
    if (!card) return;

    if (!active || freePlay) {
      card.classList.remove("open", "celebrating", "graduated");
      clearSpotlight();
      const topExit = $("btn-exit-trials-top");
      if (topExit) topExit.classList.toggle("hidden-tool", !(active && freePlay));
      return;
    }

    const topExit = $("btn-exit-trials-top");
    if (topExit) topExit.classList.add("hidden-tool");

    card.classList.add("open");

    if (stepIdx >= STEPS.length) {
      // Graduation Card!
      clearSpotlight();
      card.classList.remove("celebrating");
      card.classList.add("graduated");
      renderPips(STEPS.length);
      $("tut-step-tag").textContent = "All 7 Sea Trials Completed";
      $("tut-officer").textContent = "Capt. Thomas Hardy • HMS Vanguard";
      $("tut-title").textContent = "Ready for the 1798 Campaign";
      $("tut-body").innerHTML = "You have mastered helm, canvas, broadsides, stern anchoring, chain shot, night signals, and the 1798 dead-reckoning chart.";
      $("tut-tip").textContent = "Sail directly into Chapter I, or stay in Gibraltar Bay for free target & boarding practice.";
      $("tut-live-status").textContent = "✓ Quarterdeck Qualified";
      $("tut-step-actions").classList.add("hidden-tool");
      $("tut-grad-actions").classList.remove("hidden-tool");
      return;
    }

    card.classList.remove("graduated");
    $("tut-step-actions").classList.remove("hidden-tool");
    $("tut-grad-actions").classList.add("hidden-tool");

    const step = STEPS[stepIdx];
    renderPips(stepIdx);
    $("tut-step-tag").textContent = `Lesson ${stepIdx + 1} of ${STEPS.length} • Optional`;
    $("tut-officer").textContent = step.officer;
    $("tut-title").textContent = step.title;
    $("tut-body").innerHTML = step.body;
    $("tut-tip").textContent = step.tip;
    applySpotlight(step.getSpotSelector());
  }

  function completeCurrentStep(skipped = false) {
    if (!active || stepCelebrating || stepIdx >= STEPS.length) return;
    const step = STEPS[stepIdx];

    if (skipped) {
      WW.Audio.playBrassTick();
      stepIdx++;
      snapshotStepBaseline();
      renderCurrentStep();
      return;
    }

    stepCelebrating = true;
    WW.Audio.playChalkMark();
    if (WW.Haptics) WW.Haptics.clunk();

    const card = $("tutorial-card");
    if (card) card.classList.add("celebrating");
    if ($("tut-live-status")) $("tut-live-status").textContent = "✓ Well Done, Admiral!";

    if (step.codecDone && WW.BattleEngine && WW.BattleEngine.pushCodec) {
      WW.BattleEngine.pushCodec(step.codecDone.speaker, step.codecDone.text, false);
    }

    clearTimeout(celebrateTimer);
    celebrateTimer = setTimeout(() => {
      stepCelebrating = false;
      if (card) card.classList.remove("celebrating");
      stepIdx++;
      snapshotStepBaseline();
      renderCurrentStep();
    }, 950);
  }

  function start() {
    clearTimeout(celebrateTimer);
    active = true;
    freePlay = false;
    stepIdx = 0;
    stepCelebrating = false;
    snapshotStepBaseline();
    renderCurrentStep();
  }

  function stop() {
    clearTimeout(celebrateTimer);
    active = false;
    freePlay = false;
    stepCelebrating = false;
    clearSpotlight();
    const card = $("tutorial-card");
    if (card) card.classList.remove("open", "celebrating", "graduated");
    const topExit = $("btn-exit-trials-top");
    if (topExit) topExit.classList.add("hidden-tool");
  }

  function notifySignalHoisted() {
    if (active && !freePlay && STEPS[stepIdx] && STEPS[stepIdx].id === "SIGNALS") {
      signalHoistedFlag = true;
    }
  }

  function notifyAnchorToggled() {
    if (active && !freePlay && STEPS[stepIdx] && STEPS[stepIdx].id === "ANCHOR") {
      anchorTriggeredFlag = true;
    }
  }

  function update() {
    if (!active || freePlay || stepCelebrating || stepIdx >= STEPS.length) return;
    const st = WW.BattleEngine.state;
    if (!st.started) return;

    const vg = WW.BattleEngine.getFlagship();
    if (!vg) return;

    const step = STEPS[stepIdx];
    applySpotlight(step.getSpotSelector());
    const statusEl = $("tut-live-status");

    if (step.id === "BINNACLE") {
      const diffDeg = Math.round(Math.abs(WW.AdmiralAI.angleDiff(vg.orderedHeading, initialHeading)) * 180 / Math.PI);
      if (statusEl) statusEl.textContent = `Course altered: ${Math.min(14, diffDeg)}° / 14°`;
      if (diffDeg >= 14) completeCurrentStep(false);
    } else if (step.id === "CANVAS") {
      const cname = (WW.CampaignData.CANVAS_STATES[vg.canvasIdx] || WW.CampaignData.CANVAS_STATES[1]).short;
      if (statusEl) statusEl.textContent = `Current canvas: ${cname}`;
      if (vg.canvasIdx >= 2) completeCurrentStep(false);
    } else if (step.id === "BROADSIDE") {
      const bearsPort = !!(vg.bearingLock && vg.bearingLock.port);
      const bearsStbd = !!(vg.bearingLock && vg.bearingLock.stbd);
      if (statusEl) {
        statusEl.textContent = (bearsPort || bearsStbd)
          ? `TARGET BEARS ON ${bearsStbd ? "STARBOARD" : "PORT"} — PULL LANYARD!`
          : "Swing side toward lit Target Hulk (or pull lanyard to test)";
      }
      if ((st.shotsFiredUK || 0) > stepShotsBase) completeCurrentStep(false);
    } else if (step.id === "ANCHOR") {
      if (statusEl) statusEl.textContent = "Tap ⚓ Anchor (bottom-left)";
      if (vg.anchoring || vg.anchored || anchorTriggeredFlag) completeCurrentStep(false);
    } else if (step.id === "AMMO") {
      const pendA = st.pendingShipOrders.find((o) => o.shipId === vg.id && o.kind === "AMMO");
      const curA = pendA ? pendA.payload.ammoId : vg.ammo;
      if (statusEl) statusEl.textContent = `Selected shot: ${curA} — tap Chain`;
      if (curA === "CHAIN") completeCurrentStep(false);
    } else if (step.id === "SIGNALS") {
      const drawer = $("signals-drawer");
      const folded = drawer && drawer.classList.contains("collapsed");
      if (statusEl) statusEl.textContent = folded ? "Tap Signal Folio lantern below to open" : "Tap 00 Strict Silence or 16 Close Action";
      if (signalHoistedFlag) completeCurrentStep(false);
    } else if (step.id === "CHART") {
      const m = WW.AdmiraltyChart ? WW.AdmiraltyChart.getMode() : 0;
      if (statusEl) statusEl.textContent = "Tap top-right Chart Scroll icon [M]";
      if (m > 0) completeCurrentStep(false);
    }
  }

  function init(cbs = {}) {
    callbacks = { ...callbacks, ...cbs };
    const skipBtn = $("btn-tut-skip");
    const exitBtn = $("btn-tut-exit");
    const c1Btn = $("btn-tut-start-c1");
    const freeBtn = $("btn-tut-freeplay");
    const homeBtn = $("btn-tut-home");
    const topExitBtn = $("btn-exit-trials-top");

    if (skipBtn) skipBtn.addEventListener("click", () => completeCurrentStep(true));
    if (exitBtn) exitBtn.addEventListener("click", () => {
      stop();
      if (callbacks.onExitToTitle) callbacks.onExitToTitle();
    });
    if (c1Btn) c1Btn.addEventListener("click", () => {
      stop();
      if (callbacks.onStartCampaign) callbacks.onStartCampaign();
    });
    if (freeBtn) freeBtn.addEventListener("click", () => {
      WW.Audio.playBrassTick();
      freePlay = true;
      renderCurrentStep();
    });
    if (homeBtn) homeBtn.addEventListener("click", () => {
      stop();
      if (callbacks.onExitToTitle) callbacks.onExitToTitle();
    });
    if (topExitBtn) topExitBtn.addEventListener("click", () => {
      stop();
      if (callbacks.onExitToTitle) callbacks.onExitToTitle();
    });
  }

  return {
    init,
    start,
    stop,
    update,
    isActive: () => active,
    notifySignalHoisted,
    notifyAnchorToggled,
  };
})();

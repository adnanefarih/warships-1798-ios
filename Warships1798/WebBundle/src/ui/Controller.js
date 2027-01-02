// WOODEN WALLS 1798: SIGNAL & SILENCE — ADAPTIVE iOS / iPadOS & DESKTOP CONTROLLER (v4)
// Two-Thumb Corner Ergonomics • Adaptive Pinned/Pop-Up Night Signal Book • Zero-Overlap Flex HUD
window.WW = window.WW || {};

WW.Controller = (function () {
  const pointers = new Map();
  let pinchStartDist = 0;
  let pinchStartZoom = 1;
  let panStartScreen = null;
  let panStartCam = null;
  let binnacleDragging = false;
  let toastTimer = null;
  let chapterCardTimer = null;
  let flintStruck = false;
  let selectedChartChapterId = 1;
  let lastPendantKey = "";

  // Adaptive Night Signal Book state:
  // Compact iPhone (<980w or <540h) starts collapsed & auto-closes after hoist;
  // Wide iPad / Desktop starts pinned open & can be collapsed/re-pinned anytime!
  function isCompactViewport() {
    return window.innerWidth <= 980 || window.innerHeight <= 540;
  }

  function syncIPhoneCompactClass() {
    const isPhoneLand = window.innerHeight <= 520 && window.innerWidth > window.innerHeight;
    document.body.classList.toggle("iphone-compact-hud", isPhoneLand);
  }
  let signalsOpen = !isCompactViewport();
  let userToggledSignals = false;
  let objOpen = false;

  const ERA_QUOTES = [
    { text: "“Before this time to-morrow I shall have gained a peerage, or Westminster Abbey.”", author: "— Horatio Nelson, 1 August 1798" },
    { text: "“Where there is room for an enemy’s ship to swing, there is room for one of ours to anchor.”", author: "— Capt. Thomas Foley, Aboukir Bay, 1798" },
    { text: "“Victory is not a name strong enough for such a scene.”", author: "— Horatio Nelson, After the Battle of the Nile, 1798" },
    { text: "“I had the happiness to command a Band of Brothers.”", author: "— Horatio Nelson, Dispatch to Earl Howe, 1799" },
    { text: "“In case signals cannot be seen, or perfectly understood, no captain can do very wrong if he places his ship alongside that of an enemy.”", author: "— Horatio Nelson, Memorandum, 1805" },
    { text: "“May humanity after Victory be the predominant feature of the British Fleet.”", author: "— Horatio Nelson, Prayer Before Battle, 1805" },
    { text: "“In this country, it is good to kill an admiral from time to time, to encourage the others.”", author: "— Voltaire, Candide, 1759" },
    { text: "“God is not on the side of the big battalions, but on the side of those who shoot best.”", author: "— Voltaire, Notebooks" },
    { text: "“Life is bristling with thorns, and I know no other remedy than to cultivate one’s garden.”", author: "— Voltaire, Letter, 1769" },
    { text: "“Soldiers, from the summit of yonder pyramids, forty centuries look down upon you.”", author: "— Napoleon Bonaparte, Egypt, 21 July 1798" },
    { text: "“From the sublime to the ridiculous is but a step.”", author: "— Napoleon Bonaparte" },
    { text: "“I never was truly my own master, but was always ruled by circumstances.”", author: "— Napoleon Bonaparte" },
    { text: "“I have seen a trifle decide the most important issues in the gravest affairs.”", author: "— Napoleon Bonaparte" },
    { text: "“I do not say they cannot come; I only say they cannot come by sea.”", author: "— Admiral Earl of St. Vincent, House of Lords, 1804" },
    { text: "“I wish to have no connection with any ship that does not sail fast; for I intend to go in harm’s way.”", author: "— Capt. John Paul Jones, Letter, 1778" },
    { text: "“Being in a ship is being in a jail, with the chance of being drowned.”", author: "— Dr. Samuel Johnson, 1759" },
    { text: "“But the age of chivalry is gone. That of sophisters, economists, and calculators has succeeded.”", author: "— Edmund Burke, Reflections on the Revolution in France, 1790" },
    { text: "“Man is born free; and everywhere he is in chains.”", author: "— Jean-Jacques Rousseau, The Social Contract, 1762" },
    { text: "“History is, indeed, little more than the register of the crimes, follies, and misfortunes of mankind.”", author: "— Edward Gibbon, Decline and Fall of the Roman Empire, 1776" },
    { text: "“These are the times that try men’s souls.”", author: "— Thomas Paine, The American Crisis, 1776" },
    { text: "“England has saved herself by her exertions, and will, as I trust, save Europe by her example.”", author: "— William Pitt the Younger, Guildhall Speech, 1805" },
    { text: "“Necessity is the plea for every infringement of human freedom: it is the argument of tyrants; it is the creed of slaves.”", author: "— William Pitt the Younger, House of Commons, 1783" }
  ];

  let quoteIndex = 0;
  let quoteInterval = null;
  let quoteSwapTimeout = null;

  function cycleTitleQuote(manual = false) {
    const block = $("title-quote-block");
    const txtEl = $("title-quote-text");
    const authEl = $("title-quote-author");
    if (!block || !txtEl || !authEl) return;

    if (manual) {
      WW.Audio.init();
      WW.Audio.playChalkMark();
      restartQuoteTimer();
    }

    block.classList.add("quote-fading");
    clearTimeout(quoteSwapTimeout);
    quoteSwapTimeout = setTimeout(() => {
      quoteIndex = (quoteIndex + 1) % ERA_QUOTES.length;
      const q = ERA_QUOTES[quoteIndex];
      txtEl.textContent = q.text;
      authEl.textContent = q.author;
      block.classList.remove("quote-fading");
    }, 320);
  }

  function restartQuoteTimer() {
    if (quoteInterval) clearInterval(quoteInterval);
    quoteInterval = setInterval(() => {
      if (!WW.BattleEngine.state.started) {
        cycleTitleQuote(false);
      }
    }, 60000);
  }

  const AMMO_ORDER = ["ROUND", "DOUBLE", "CHAIN", "GRAPE"];
  const AMMO_ICONS = {
    ROUND:  '<svg class="shot-svg-sm" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="currentColor"/></svg>',
    DOUBLE: '<svg class="shot-svg-sm" viewBox="0 0 16 16" aria-hidden="true"><circle cx="5.2" cy="8.5" r="3.6" fill="currentColor"/><circle cx="11.2" cy="7.5" r="3.6" fill="currentColor"/></svg>',
    CHAIN:  '<svg class="shot-svg-sm" viewBox="0 0 16 16" aria-hidden="true"><circle cx="3.8" cy="8" r="2.7" fill="currentColor"/><circle cx="12.2" cy="8" r="2.7" fill="currentColor"/><path d="M6.2 8h3.6" stroke="currentColor" stroke-width="1.7" stroke-dasharray="1.5 1"/></svg>',
    GRAPE:  '<svg class="shot-svg-sm" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="4.2" r="2" fill="currentColor"/><circle cx="5.4" cy="8" r="2" fill="currentColor"/><circle cx="10.6" cy="8" r="2" fill="currentColor"/><circle cx="8" cy="11.8" r="2" fill="currentColor"/></svg>',
  };

  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const el = $("order-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function syncSignalsDrawerUI() {
    const drawer = $("signals-drawer");
    const fab = $("btn-open-signals");
    if (!drawer || !fab) return;
    drawer.classList.toggle("collapsed", !signalsOpen);
    fab.classList.toggle("hidden-tool", signalsOpen);
  }

  function setSignalsOpen(open, fromUser = false) {
    if (fromUser) userToggledSignals = true;
    signalsOpen = !!open;
    syncSignalsDrawerUI();
  }

  function updateCodecUI(codec) {
    const panel = $("codec-panel");
    if (!panel) return;
    if (!codec) {
      panel.classList.remove("visible");
      return;
    }
    const img = WW.BattleRenderer.getImage(codec.portrait);
    if (img) $("codec-img").src = img.src;
    $("codec-speaker").textContent = codec.name;
    $("codec-freq").textContent = codec.freq;
    $("codec-text").textContent = `"${codec.text}"`;
    panel.classList.toggle("enemy-codec", !!codec.isEnemy);
    panel.classList.add("visible");
  }

  function showChapterCard(ch, cb) {
    const card = $("chapter-card");
    if (chapterCardTimer) {
      clearTimeout(chapterCardTimer);
      chapterCardTimer = null;
    }
    if (ch) {
      $("chap-num").textContent = ch.roman;
      $("chap-title").textContent = ch.title;
      $("chap-loc").textContent = `${ch.location} — ${ch.date}`;
    }
    WW.Audio.playChapterCello();
    card.classList.add("active");
    chapterCardTimer = setTimeout(() => {
      chapterCardTimer = null;
      card.classList.remove("active");
      if (cb) cb();
    }, 3100);
  }

  function renderBinnacle() {
    if (WW.LivingHUD && WW.LivingHUD.update) {
      WW.LivingHUD.update(WW.BattleEngine.state, 0.016);
    }
  }

  // =========================================================================
  // IN-PLACE PENDANT STRIP & SPYGLASS UPDATERS (Zero 6Hz innerHTML Click Drops!)
  // =========================================================================
  function renderPendantStrip() {
    const strip = $("pendant-strip");
    if (!strip) return;
    const divs = WW.BattleEngine.getDivisionsSummary();
    const key = divs.map((d) => `${d.divId}:${d.count}`).join(",");

    if (key !== lastPendantKey) {
      lastPendantKey = key;
      strip.innerHTML = divs.map((d, idx) => `
        <button class="pen-tab" data-pen-div="${d.divId}" title="${d.meta.name} [F${idx + 1}] — Tap to select / cycle ships">
          <span class="pen-num">${idx + 1}</span>
          <canvas id="pen-cloth-${d.divId}" class="pen-cloth-cv" width="34" height="18"></canvas>
          <span class="pen-slip"></span>
          <span class="pen-relay-dot hidden-tool" title="Lantern signal in flight"></span>
        </button>`).join("");
    }

    divs.forEach((d) => {
      const btn = strip.querySelector(`[data-pen-div="${d.divId}"]`);
      if (!btn) return;
      const s = d.leadShip;
      btn.classList.toggle("selected", d.selected);
      const slipEl = btn.querySelector(".pen-slip");
      if (slipEl) {
        slipEl.textContent = d.count > 1 ? `${s.shortName} (${d.count})` : s.shortName;
      }
      const relEl = btn.querySelector(".pen-relay-dot");
      if (relEl) {
        relEl.classList.toggle("hidden-tool", d.pendingTimer === null);
      }
    });
  }

  function renderSpyglassPanel() {
    const panel = $("spyglass-panel");
    if (!panel) return;
    const insp = WW.BattleEngine.getInspectedShip();
    if (!insp || !WW.BattleEngine.state.started) {
      panel.classList.remove("visible");
      return;
    }

    const rep = WW.BattleEngine.getSpyglassReport(insp);
    if (!rep) { panel.classList.remove("visible"); return; }

    panel.classList.toggle("enemy-spy", !rep.isFriendly);
    panel.classList.add("visible");

    $("spy-kicker").textContent = rep.isFriendly ? "Quartermaster's Slate" : "Owen Bowen's Spyglass";
    $("spy-title").textContent = rep.name;
    $("spy-sub").textContent = rep.subtitle;

    const badge = $("spy-link-badge");
    const docBtn = $("btn-spy-doctrine");

    if (rep.isFriendly) {
      badge.textContent = rep.link.reason === "DIRECT"
        ? "DIRECT FLAGSHIP QUARTERDECK"
        : `LANTERN RELAY • ${rep.link.label}`;
      badge.className = "spy-link-badge " + (rep.link.reason === "DIRECT" ? "" : (rep.link.smoked ? "smoked" : "relay"));

      const hullCls = rep.hullPct > 65 ? "good" : (rep.hullPct > 35 ? "warn" : "danger");
      const rigCls = rep.rigPct > 65 ? "good" : (rep.rigPct > 35 ? "warn" : "danger");

      const newHtml = `
        <div class="spy-row"><span>Way &amp; Canvas</span><b>${rep.speedText}</b></div>
        <div class="spy-row"><span>Helm / Doctrine</span><b>${rep.headingText}</b></div>
        <div class="spy-row"><span>Oak / Rigging</span><b class="${hullCls}">${rep.hullPct}% / <span class="${rigCls}">${rep.rigPct}%</span></b></div>
        <div class="spy-row"><span>Crew &amp; Anchors</span><b>${rep.crewPct}% • ${rep.isFireship ? "0" : rep.anchorsLeft + "/2 Anchors"}</b></div>
        <div class="spy-row"><span>Port / Stbd</span><b>${rep.portStatus} • ${rep.stbdStatus} (${rep.ammoName})</b></div>
        ${rep.pendingText ? `<div class="spy-row"><span>Signal In Flight</span><b class="warn">${rep.pendingText}</b></div>` : ""}
      `;
      const rowsEl = $("spy-rows");
      if (rowsEl._prevHtml !== newHtml) {
        rowsEl.innerHTML = newHtml;
        rowsEl._prevHtml = newHtml;
      }
      $("spy-note").textContent = rep.link.reason === "DIRECT"
        ? "Binnacle, canvas, lanyards & anchor execute instantly on HMS Vanguard."
        : "Orders hoist horn lanterns from Vanguard's mast with real distance/smoke delay.";
      docBtn.classList.toggle("hidden-tool", !rep.manualHelm);
    } else {
      badge.textContent = rep.rangeBearing;
      badge.className = "spy-link-badge enemy";
      const deckCls = rep.deckObs.includes("CRITICAL") || rep.deckObs.includes("Ablaze") ? "danger" : "warn";
      const newHtml = `
        <div class="spy-row"><span>Posture</span><b>${rep.posture}</b></div>
        <div class="spy-row"><span>Oak Hull</span><b>${rep.hullObs}</b></div>
        <div class="spy-row"><span>Spars &amp; Canvas</span><b>${rep.rigObs}</b></div>
        <div class="spy-row"><span>Gun Decks</span><b class="${deckCls}">${rep.deckObs}</b></div>
      `;
      const rowsEl = $("spy-rows");
      if (rowsEl._prevHtml !== newHtml) {
        rowsEl.innerHTML = newHtml;
        rowsEl._prevHtml = newHtml;
      }
      $("spy-note").textContent = rep.tactNote;
      docBtn.classList.add("hidden-tool");
    }
  }

  function updateQuarterdeckHUD() {
    const st = WW.BattleEngine.state;
    const vg = WW.BattleEngine.getCommandShip();
    const flagship = WW.BattleEngine.getFlagship();
    const prog = WW.CampaignData.getProgress();

    if (st.chapter) {
      $("hud-chapter").textContent = `${st.chapter.roman} • ${st.chapter.title}`;
      $("obj-pop-rival").textContent = `Rival: ${st.chapter.rival}`;
      $("tel-objective").textContent = st.chapter.objectiveText;
    }

    const sigEl = $("tel-signal");
    if (st.victoryHoldActive) {
      sigEl.textContent = `PRIZE WINDOW (${Math.ceil(st.victoryHoldTimer)}s)`;
      sigEl.className = "telemetry-pill stealth";
    } else if (st.stunnedSilenceTimer > 0) {
      sigEl.textContent = `SHOCK SILENCE (${Math.ceil(st.stunnedSilenceTimer)}s)`;
      sigEl.className = "telemetry-pill danger";
    } else if (st.cipherSpoofTimer > 0) {
      sigEl.textContent = `CIPHER SPOOF (${Math.ceil(st.cipherSpoofTimer)}s)`;
      sigEl.className = "telemetry-pill stealth";
    } else if (vg && vg.darkShip) {
      sigEl.textContent = "LANTERNS HOODED";
      sigEl.className = "telemetry-pill stealth";
    } else {
      sigEl.textContent = "LANTERNS LIT";
      sigEl.className = "telemetry-pill";
    }
    const lampDot = $("top-lamp-dot");
    if (lampDot) lampDot.classList.toggle("hooded", !!(vg && vg.darkShip));

    const statusEl = $("tel-status");
    const frSpot = st.ships.filter((s) => s.faction === "FR" && s.active && !s.sunk && !s.struck && s.spotted).length;
    if (st.orientFuseActive) {
      statusEl.innerHTML = `L'ORIENT BLOWS <b>${Math.ceil(st.orientFuseTimer)}s</b>`;
      statusEl.className = "telemetry-pill hide-sm danger";
    } else if (st.infamy) {
      statusEl.innerHTML = `INFAMY <b>MARKED</b>`;
      statusEl.className = "telemetry-pill hide-sm danger";
    } else if (st.frenchAlerted) {
      statusEl.innerHTML = `SIGHTED <b>${frSpot}</b>`;
      statusEl.className = "telemetry-pill hide-sm";
    } else {
      statusEl.innerHTML = `VEIL <b>UNBROKEN</b>`;
      statusEl.className = "telemetry-pill hide-sm stealth";
    }

    $("btn-follow").classList.toggle("active", st.cam.followFlagship);

    if (vg) {
      const link = WW.IntelSystem.getSignalLink(flagship, vg, st);
      const pendForShip = st.pendingShipOrders.find((o) => o.shipId === vg.id);
      if (vg.isFlagship) {
        $("binnacle-label").textContent = vg.anchored ? "Spring Capstan • Vanguard" : "Direct • Vanguard";
      } else if (pendForShip) {
        $("binnacle-label").textContent = `Relay → ${vg.shortName} (${pendForShip.timer.toFixed(1)}s)`;
      } else {
        $("binnacle-label").textContent = `Relay → ${vg.shortName} (${link.delay}s)`;
      }
      $("binnacle-label").style.color = vg.pendantColor || "#c99c4a";
      $("binnacle-kts").textContent = vg.anchored ? "ANCHORED" : (vg.takenAback ? "ABACK!" : `${vg.speedKts.toFixed(1)} kt`);

      const ancBtn = $("btn-anchor");
      const ancLbl = $("anchor-label");
      const ancCnt = $("anchor-count");
      if (vg.isFireship) {
        ancBtn.disabled = true;
        ancBtn.classList.remove("active");
        ancLbl.textContent = "None";
        ancCnt.textContent = "0";
      } else if (vg.anchored || vg.anchoring) {
        ancBtn.disabled = false;
        ancBtn.classList.add("active");
        ancLbl.textContent = "Cut Cable";
        ancCnt.textContent = `K·${vg.anchorsLeft}`;
      } else {
        ancBtn.disabled = vg.anchorsLeft <= 0;
        ancBtn.classList.remove("active");
        ancLbl.textContent = "Anchor";
        ancCnt.textContent = `K·${vg.anchorsLeft}`;
      }

      const bothLoading = vg.reload.port > 0.1 && vg.reload.stbd > 0.1;

      for (const side of ["port", "stbd"]) {
        const btn = $(side === "port" ? "btn-fire-port" : "btn-fire-stbd");
        const sub = $(side === "port" ? "port-status" : "stbd-status");
        const rem = vg.reload[side];
        const ready = rem <= 0 && st.stunnedSilenceTimer <= 0;
        const portsOpen = !vg.darkShip;
        const lock = vg.bearingLock && vg.bearingLock[side];

        btn.classList.toggle("bears", ready && portsOpen && !!lock && !lock.isRake);
        btn.classList.toggle("rake-ready", ready && portsOpen && !!lock && lock.isRake);

        if (st.stunnedSilenceTimer > 0) sub.textContent = "Stunned";
        else if (!ready) sub.textContent = `${bothLoading ? "Split " : ""}${rem.toFixed(1)}s`;
        else if (!portsOpen && lock) sub.textContent = `Hooded (${lock.target.shortName || lock.target.name})`;
        else if (!portsOpen) sub.textContent = "Hooded";
        else if (lock && lock.isRake) sub.textContent = `RAKE! ${lock.target.name}`;
        else if (lock) sub.textContent = `BEARS • ${lock.target.name}`;
        else sub.textContent = "Loaded";
      }

      const pendC = st.pendingShipOrders.find((o) => o.shipId === vg.id && o.kind === "CANVAS");
      const showCanvas = pendC ? pendC.payload.idx : vg.canvasIdx;
      const pendA = st.pendingShipOrders.find((o) => o.shipId === vg.id && o.kind === "AMMO");
      const showAmmo = pendA ? pendA.payload.ammoId : vg.ammo;

      document.querySelectorAll("[data-canvas]").forEach((b) => {
        b.classList.toggle("active", parseInt(b.dataset.canvas, 10) === showCanvas);
      });
      document.querySelectorAll("[data-ammo]").forEach((b) => {
        b.classList.toggle("active", b.dataset.ammo === showAmmo);
      });
      const ammoObj = WW.CampaignData.AMMO_TYPES[showAmmo] || WW.CampaignData.AMMO_TYPES.ROUND;
      $("ammo-cycle-label").innerHTML = `${AMMO_ICONS[showAmmo] || AMMO_ICONS.ROUND} ${ammoObj.name}`;
      $("btn-autofire").classList.toggle("active", !!vg.autoFire);
    }

    document.querySelectorAll("[data-night-sig]").forEach((b) => {
      b.classList.toggle("active", parseInt(b.dataset.nightSig, 10) === st.activeSignalNum);
    });
    const sigStr = String(st.activeSignalNum).padStart(2, "0");
    $("fab-active-sig").textContent = sigStr;

    const hasPending = st.pendingSignals.length > 0 || st.pendingShipOrders.length > 0;
    const anySmoked = st.pendingSignals.some((s) => s.smoked) || st.pendingShipOrders.some((o) => o.smoked);
    const delayBadge = $("sig-delay-tag");
    delayBadge.textContent = anySmoked ? "SMOKE DELAY" : (hasPending ? "IN FLIGHT" : "LOS CLEAR");
    delayBadge.className = "sig-los-badge " + (anySmoked ? "smoked" : (hasPending ? "transit" : ""));
    $("btn-sig-gun").classList.toggle("hidden-tool", !hasPending);

    if (st.started) {
      renderPendantStrip();
      renderSpyglassPanel();
    }

    $("decoy-count").textContent = st.decoysLeft;
    $("btn-decoy").disabled = st.decoysLeft <= 0;
    $("btn-false").classList.toggle("active", st.falseColors);

    const cipherReady = prog.cipherUnlocked || st.cipherCapturedThisBattle;
    const spoofBtn = $("btn-spoof");
    spoofBtn.classList.toggle("hidden-tool", !cipherReady);
    spoofBtn.disabled = st.cipherSpoofCooldown > 0;
    spoofBtn.classList.toggle("active", st.cipherSpoofTimer > 0);

    const prizePair = WW.BattleEngine.findBoardablePrize();
    $("btn-board").classList.toggle("hidden-tool", !prizePair);
    $("btn-finish-watch").classList.toggle("hidden-tool", !st.victoryHoldActive);

    const fs = st.ships.find((s) => s.isFireship && s.active && !s.sunk);
    const fsBtn = $("btn-fireship");
    fsBtn.classList.toggle("hidden-tool", !fs);
    if (fs) {
      fsBtn.disabled = fs.ignited;
      fsBtn.classList.toggle("active", fs.ignited);
    }

    renderBinnacle();

    if (WW.Music && WW.Music.getActiveMovement) {
      const mv = WW.Music.getActiveMovement();
      if (mv) {
        if ($("now-playing-title")) $("now-playing-title").textContent = mv.title;
        if ($("now-playing-sub")) $("now-playing-sub").textContent = mv.subtitle;
        if ($("title-now-playing")) $("title-now-playing").textContent = mv.title;
      }
      if (WW.Music.getOverride) {
        const curOv = WW.Music.getOverride();
        document.querySelectorAll("[data-music-mode]").forEach((b) => {
          b.classList.toggle("active", b.dataset.musicMode === curOv);
        });
      }
    }
  }

  // =========================================================================
  // THE GREAT CABIN SANCTUARY & MEDITERRANEAN CAMPAIGN CHART
  // =========================================================================
  function renderSanctuary() {
    const prog = WW.CampaignData.getProgress();

    const pinsEl = $("chart-pins");
    if (pinsEl) {
      pinsEl.innerHTML = WW.CampaignData.CHAPTERS.map((ch) => {
        const done = prog.completedChapters.includes(ch.id);
        const unlocked = ch.id <= prog.unlockedChapter;
        const sel = ch.id === selectedChartChapterId;
        return `<button class="map-pin ${sel ? "selected" : ""} ${done ? "done" : ""} ${!unlocked ? "locked" : ""}"
          style="left:${ch.mapPos.x}%;top:${ch.mapPos.y}%;" data-map-ch="${ch.id}">
          ${done ? "✓ " : ""}${ch.roman}: ${ch.title}
        </button>`;
      }).join("");

      pinsEl.querySelectorAll("[data-map-ch]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedChartChapterId = parseInt(btn.dataset.mapCh, 10);
          WW.Audio.playBrassTick();
          renderSanctuary();
        });
      });
    }

    const ch = WW.CampaignData.getChapter(selectedChartChapterId);
    const isUnlocked = ch.id <= prog.unlockedChapter;
    $("cb-roman").textContent = `${ch.roman} • ${ch.date} • ${ch.location}`;
    $("cb-title").textContent = ch.title;
    $("cb-rival").textContent = `Rival Commander: ${ch.rival}`;
    $("cb-desc").textContent = ch.briefing;
    $("cb-obj").textContent = `Objective: ${ch.objectiveText}`;
    const sailBtn = $("btn-sail-chapter");
    sailBtn.disabled = !isUnlocked;
    sailBtn.textContent = isUnlocked ? `Sail ${ch.roman}` : "Locked (Complete Prior Chapter)";

    $("store-timber").textContent = prog.timber;
    $("store-anchors").textContent = prog.spareAnchors;
    $("store-cipher").textContent = prog.cipherUnlocked ? "CRACKED [X]" : "UNBROKEN";
    $("store-honor").textContent = prog.infamy ? "INFAMY STAINED" : "HONORABLE";
    $("store-honor").style.color = prog.infamy ? "#e03c32" : "#7ee2d8";

    const nextCh = WW.CampaignData.getChapter(selectedChartChapterId);
    const deployedSet = new Set((nextCh.ukDeployment || []).map((d) => d.id));
    const rosterIds = Object.keys(WW.CampaignData.UK_ROSTER).sort((a, b) => {
      const fa = prog.fleet[a], fb = prog.fleet[b];
      const da = deployedSet.has(a) ? 0 : 1, db = deployedSet.has(b) ? 0 : 1;
      if (da !== db) return da - db;
      return (fa.hull + fa.rigging) - (fb.hull + fb.rigging);
    });

    $("refit-fleet-list").innerHTML = rosterIds.map((id) => {
      const tmpl = WW.CampaignData.UK_ROSTER[id];
      const f = prog.fleet[id];
      const inNext = deployedSet.has(id);
      const badge = inNext ? `<span style="color:#7ee2d8;font-size:9px;">• ASSIGNED ${nextCh.roman.toUpperCase()}</span>` : `<span style="opacity:0.55;font-size:9px;">• RESERVE</span>`;
      if (f.lost) {
        return `
          <div class="refit-card" style="opacity:0.55;border-color:#8f221e;">
            <div class="rc-title" style="color:#e06c64;">${tmpl.name} (${tmpl.guns}) — † LOST AT SEA</div>
            <div class="rc-stat">${tmpl.captainName} • Entered in Dr. Maturin's permanent roll.</div>
          </div>`;
      }
      const needsRep = f.hull < 100 || f.rigging < 100;
      const needsAnc = f.anchorsLeft < 2;
      return `
        <div class="refit-card">
          <div class="rc-title">${tmpl.name} (${tmpl.guns}) ${badge}</div>
          <div class="rc-stat" style="font-style:italic;opacity:0.8;">${tmpl.captainName}</div>
          <div class="rc-stat">Oak: <b>${f.hull}%</b> • Rig: <b>${f.rigging}%</b> • Crew: <b>${f.crew}%</b> • Anchors: <b>${f.anchorsLeft}/2</b></div>
          <div class="btn-row" style="margin-top:6px;">
            <button class="brass-switch compact-sw" data-repair-ship="${id}" ${(!needsRep || prog.timber < 15) ? "disabled" : ""}>Repair (-15 Timber)</button>
            <button class="brass-switch teal compact-sw" data-anchor-ship="${id}" ${(!needsAnc || prog.spareAnchors <= 0) ? "disabled" : ""}>+1 Anchor</button>
          </div>
        </div>`;
    }).join("");

    $("refit-fleet-list").querySelectorAll("[data-repair-ship]").forEach((b) => {
      b.addEventListener("click", () => {
        if (WW.CampaignData.repairShip(b.dataset.repairShip)) {
          WW.Audio.playOakImpact(false, 0);
          showToast("Shipwrights patched oak hull (+26%) & spliced rigging (+30%).");
          renderSanctuary();
        }
      });
    });
    $("refit-fleet-list").querySelectorAll("[data-anchor-ship]").forEach((b) => {
      b.addEventListener("click", () => {
        if (WW.CampaignData.restockAnchor(b.dataset.anchorShip)) {
          WW.Audio.playAnchorDrop(0);
          showToast("Spare bower anchor hoisted aboard.");
          renderSanctuary();
        }
      });
    });

    const duetBtn = $("btn-play-duet");
    const duetDone = prog.duetAvailable === false;
    duetBtn.disabled = duetDone;
    duetBtn.textContent = duetDone ? "♪ Duet Played This Watch" : "♪ Play Duet (+18% Morale)";

    $("arch-shots").textContent = prog.totalShots;
    $("arch-rakes").textContent = prog.totalRakes;
    $("arch-dead").textContent = prog.totalCasualties;
    $("archive-roll").innerHTML = prog.fallenArchive.length
      ? prog.fallenArchive.map((l) => `• ${l}`).join("<br>")
      : "No Royal Navy sailors entered in the roll yet. May providence keep it brief.";

    refreshArtPreviews();
  }

  function openSanctuary(defaultTab = "chart") {
    WW.Audio.init();
    WW.Audio.playBrassTick();
    selectedChartChapterId = WW.CampaignData.getProgress().currentChapter;
    WW.BattleEngine.setInCabin(true);
    setSanctuaryTab(defaultTab);
    renderSanctuary();
    $("sanctuary-modal").classList.add("open");
  }

  function closeSanctuary() {
    $("sanctuary-modal").classList.remove("open");
    WW.BattleEngine.setInCabin(false);
    updateQuarterdeckHUD();
  }

  function setSanctuaryTab(tabName) {
    document.querySelectorAll("[data-cabin-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.cabinTab === tabName);
    });
    document.querySelectorAll("[data-pane]").forEach((p) => {
      p.classList.toggle("active", p.dataset.pane === tabName);
    });
  }

  function returnToTitle() {
    closeSanctuary();
    $("casualty-modal").classList.remove("open");
    $("top-bar").classList.add("hud-hidden");
    $("hud-bottom-dock").classList.add("hud-hidden");
    $("codec-panel").classList.remove("visible");
    $("spyglass-panel").classList.remove("visible");
    $("objective-popover").classList.remove("open");
    if (WW.AdmiraltyChart) {
      WW.AdmiraltyChart.close();
      document.body.classList.remove("corner-chart-open");
    }
    if (WW.Tutorial) WW.Tutorial.stop();
    WW.BattleEngine.loadChapter(1, true);
    updateTitleButtons();
    $("title-overlay").classList.remove("hidden");
  }

  function launchChapter(chapterId) {
    document.body.classList.remove("decks-cleared");
    if ($("btn-hud-toggle")) $("btn-hud-toggle").classList.remove("active");
    syncIPhoneCompactClass();
    closeSanctuary();
    $("title-overlay").classList.add("hidden");
    $("casualty-modal").classList.remove("open");
    lastPendantKey = "";
    objOpen = false;
    $("objective-popover").classList.remove("open");
    $("btn-obj-peek").classList.remove("active");
    if (WW.AdmiraltyChart) {
      WW.AdmiraltyChart.close();
      document.body.classList.remove("corner-chart-open");
    }

    // Reset adaptive drawer default for viewport class on chapter launch
    userToggledSignals = false;
    setSignalsOpen(!isCompactViewport(), false);

    WW.BattleEngine.loadChapter(chapterId);
    const ch = WW.BattleEngine.state.chapter;

    if (WW.Tutorial) WW.Tutorial.stop();

    showChapterCard(ch, () => {
      WW.BattleEngine.state.chapterIntroActive = false;
      WW.BattleEngine.state.started = true;
      $("top-bar").classList.remove("hud-hidden");
      $("hud-bottom-dock").classList.remove("hud-hidden");
      updateQuarterdeckHUD();
      WW.BattleEngine.pushOpeningCodec();
      if (chapterId === 0 && WW.Tutorial) {
        WW.Tutorial.start();
      }
    });
  }

  function showCasualtyLedger(res) {
    if (res.chapterId === 0) {
      if (WW.Tutorial) WW.Tutorial.stop();
      $("cas-header").textContent = "Quarterdeck Sea Trials — Gibraltar Roadstead";
      $("cas-outcome").textContent = "SEA TRIALS COMPLETE — READY FOR CAMPAIGN";
      $("cas-epilogue").textContent = "HMS Vanguard's gun crews and helmsmen have completed all nocturnal exercises in Gibraltar Bay. Your campaign log remains untouched—set sail for Chapter I whenever you are ready.";
      $("cas-shots").textContent = res.shots;
      $("cas-rakes").textContent = res.rakes;
      $("cas-dead").textContent = 0;
      $("cas-roll").innerHTML = "• Zero casualties — all hands standing by for the 1798 Mediterranean Campaign.";
      $("btn-next-cabin").textContent = "Begin Chapter I: The Blind Gale";
      $("casualty-modal").classList.add("open");
      return;
    }
    const ch = WW.CampaignData.getChapter(res.chapterId);
    const isFinalVictory = res.victory && res.chapterId === 5;

    $("cas-header").textContent = isFinalVictory
      ? "Campaign Epilogue — Aboukir Bay, 2 August 1798"
      : `Surgeon's Casualty Roll — ${ch.title}`;

    $("cas-outcome").textContent = res.victory
      ? (isFinalVictory
          ? (res.infamy ? "NILE WON — STAINED BY INFAMY" : "DECISIVE VICTORY — MEDITERRANEAN SECURED")
          : `${ch.roman} VICTORY — FRENCH LINE BROKEN`)
      : (res.convoyEscaped ? "CIPHER BRIG ESCAPED INTO THE FOG" : "FLAGSHIP LOST IN THE NIGHT");

    if (isFinalVictory) {
      $("cas-epilogue").textContent = res.infamy
        ? "Villeneuve's tricolor sinks beneath the embers of Aboukir Bay, yet silence hangs heavy across the British quarterdeck. You broke Bonaparte's fleet—but firing under false colors has haunted every captain's logbook."
        : "Dawn breaks pale over Aboukir Bay. Villeneuve's flagship has struck her colors, Bonaparte's army is stranded in Egypt, and from the stern gallery of HMS Vanguard, Dr. Maturin lifts his cello to join your violin in Boccherini's Passa Calle.";
    } else if (res.victory) {
      const cipherNote = (res.chapterId === 2 && !res.cipherCaptured && !WW.CampaignData.getProgress().cipherUnlocked)
        ? " (Le Mercure sank with her cipher chest unboarded—French Cipher remains locked unless you board a future prize.)"
        : (res.cipherCaptured ? " (French Night Signal Cipher captured!)" : "");
      $("cas-epilogue").textContent = `Timber salvaged (+${ch.rewardTimber + (res.prizesBoarded || 0) * 14} timber).${cipherNote} Return to the Great Cabin to repair battle scars, play the Boccherini duet with Dr. Maturin, and chart your next course.`;
    } else if (res.convoyEscaped) {
      $("cas-epilogue").textContent = "Le Mercure slipped past the eastern horizon carrying Bonaparte's destination orders. Use Chain Shot to cripple her canvas and board her before she escapes.";
    } else {
      $("cas-epilogue").textContent = "HMS Vanguard has foundered beneath the swell. Regroup on the quarterdeck and sail this chapter anew.";
    }

    $("cas-shots").textContent = res.shots;
    $("cas-rakes").textContent = res.rakes;
    $("cas-dead").textContent = res.casualties;
    $("cas-roll").innerHTML = res.fallen.map((line) => `• ${line}`).join("<br>");
    $("btn-next-cabin").textContent = res.victory && res.chapterId < 5
      ? "Great Cabin — Refit & Next Chapter"
      : "Open Great Cabin & Campaign Chart";
    $("casualty-modal").classList.add("open");
  }

  function strikeFlint() {
    if (flintStruck) return;
    flintStruck = true;
    WW.Audio.init();
    WW.Audio.playFlintlockClick();

    const flash = $("flint-flash");
    flash.classList.add("spark");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => flash.classList.remove("spark"));
    });

    WW.Music.start();
    updateTitleButtons();
    updateQuarterdeckHUD();

    $("cold-open").classList.add("ignited");
    setTimeout(() => { $("title-overlay").classList.remove("hidden"); }, 240);
  }

  function updateTitleButtons() {
    const hasSave = WW.CampaignData.hasSavedProgress();
    $("btn-continue").classList.toggle("hidden-tool", !hasSave);
    $("btn-new-campaign").classList.toggle("hidden-tool", hasSave);
    $("btn-title-fresh").classList.toggle("hidden-tool", !hasSave);
    if (hasSave) {
      const ch = WW.CampaignData.getChapter(WW.CampaignData.getProgress().currentChapter);
      $("btn-continue-label").textContent = `Continue • ${ch.roman}: ${ch.title}`;
    } else {
      $("btn-new-label").textContent = "Take the Quarterdeck";
    }
  }

  function findShipAtScreen(sx, sy) {
    const st = WW.BattleEngine.state;
    const wp = WW.BattleRenderer.screenToWorld(sx, sy, st.cam);
    const hitRad = Math.max(46, 38 / st.cam.zoom);
    let best = null, bestD = hitRad;
    for (const s of st.ships) {
      if (!s.active) continue;
      if (s.faction === "FR" && !s.spotted && !s.sunk) continue;
      const d = Math.hypot(s.x - wp.x, s.y - wp.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  function initCanvasNavigation(canvas) {
    let draggedPan = false;

    canvas.addEventListener("pointerdown", (e) => {
      if (!WW.BattleEngine.state.started) return;
      e.preventDefault();
      WW.Audio.init();
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      const st = WW.BattleEngine.state;
      if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStartZoom = st.cam.zoom;
        draggedPan = true;
        return;
      }

      draggedPan = false;
      panStartScreen = { x: e.clientX, y: e.clientY };
      panStartCam = { x: st.cam.x, y: st.cam.y };
    });

    canvas.addEventListener("pointermove", (e) => {
      const st = WW.BattleEngine.state;
      if (!st.started) return;

      if (pointers.size === 0) {
        const hov = findShipAtScreen(e.clientX, e.clientY);
        canvas.classList.toggle("hover-ship", !!hov);
        return;
      }

      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (pinchStartDist > 10) {
          st.cam.zoom = Math.max(0.16, Math.min(1.50, pinchStartZoom * (d / pinchStartDist)));
        }
        return;
      }

      if (panStartScreen) {
        const dx = e.clientX - panStartScreen.x;
        const dy = e.clientY - panStartScreen.y;
        if (Math.hypot(dx, dy) > 8) {
          draggedPan = true;
          st.cam.followFlagship = false;
          canvas.classList.add("panning");
        }
        if (draggedPan) {
          const panW = (st.worldHalfW || 1850) - 120;
          const panH = (st.worldHalfH || 1150) - 100;
          st.cam.x = Math.max(-panW, Math.min(panW, panStartCam.x - dx / st.cam.zoom));
          st.cam.y = Math.max(-panH, Math.min(panH, panStartCam.y - dy / st.cam.zoom));
        }
      }
    });

    function endPtr(e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchStartDist = 0;

      if (!draggedPan && panStartScreen && WW.BattleEngine.state.started) {
        // Close pop-up drawers on empty-sea tap on compact iPhone
        if (objOpen) {
          objOpen = false;
          $("objective-popover").classList.remove("open");
          $("btn-obj-peek").classList.remove("active");
        }
        if (isCompactViewport() && signalsOpen) {
          setSignalsOpen(false, false);
        }

        const hit = findShipAtScreen(e.clientX, e.clientY);
        if (hit) {
          WW.BattleEngine.inspectShip(hit.id);
          WW.Audio.playBrassTick();
          if (hit.faction === "UK" && !hit.sunk) {
            const vg = WW.BattleEngine.getFlagship();
            const link = WW.IntelSystem.getSignalLink(vg, hit, WW.BattleEngine.state);
            showToast(hit.isFlagship
              ? "Direct Quarterdeck — HMS Vanguard"
              : `Relay Bound → ${hit.name} (${link.label})`);
          } else {
            showToast(`Spyglass Focus: ${hit.name}`);
          }
          updateQuarterdeckHUD();
        } else {
          WW.BattleEngine.inspectShip(null);
          renderSpyglassPanel();
        }
      }

      panStartScreen = null;
      draggedPan = false;
      canvas.classList.remove("panning");
    }

    canvas.addEventListener("pointerup", endPtr);
    canvas.addEventListener("pointercancel", endPtr);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    canvas.addEventListener("wheel", (e) => {
      if (!WW.BattleEngine.state.started) return;
      e.preventDefault();
      const st = WW.BattleEngine.state;
      const factor = e.deltaY > 0 ? 0.90 : 1.11;
      st.cam.zoom = Math.max(0.16, Math.min(1.50, st.cam.zoom * factor));
    }, { passive: false });
  }

  function initBinnacleInput() {
    const bc = $("binnacle-canvas");
    if (!bc) return;

    function applyPoint(e) {
      const rect = bc.getBoundingClientRect();
      const dx = (e.clientX - rect.left) - rect.width / 2;
      const dy = (e.clientY - rect.top) - rect.height / 2;
      if (Math.hypot(dx, dy) < 6) return;
      const ang = Math.atan2(dy, dx);
      WW.BattleEngine.setFlagshipHeading(ang);
      renderBinnacle();
    }

    bc.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      WW.Audio.init();
      WW.Audio.playBrassTick();
      bc.setPointerCapture(e.pointerId);
      binnacleDragging = true;
      applyPoint(e);
    });
    bc.addEventListener("pointermove", (e) => {
      if (!binnacleDragging) return;
      applyPoint(e);
    });
    bc.addEventListener("pointerup", () => { binnacleDragging = false; });
    bc.addEventListener("pointercancel", () => { binnacleDragging = false; });
  }

  function wireUI() {
    $("cold-open").addEventListener("click", strikeFlint);
    $("btn-flint").addEventListener("click", (e) => { e.stopPropagation(); strikeFlint(); });

    $("btn-dismiss-rotate").addEventListener("click", () => {
      document.body.classList.add("allow-portrait");
    });

    $("btn-continue").addEventListener("click", () => {
      WW.Audio.playFlintlockClick();
      launchChapter(WW.CampaignData.getProgress().currentChapter);
    });
    $("btn-new-campaign").addEventListener("click", () => {
      WW.Audio.playFlintlockClick();
      WW.CampaignData.resetCampaign();
      launchChapter(1);
    });
    $("btn-title-fresh").addEventListener("click", () => {
      WW.Audio.playFlintlockClick();
      WW.CampaignData.resetCampaign();
      launchChapter(1);
    });
    $("btn-title-tutorial").addEventListener("click", () => {
      WW.Audio.playFlintlockClick();
      launchChapter(0);
    });
    $("btn-cabin-tutorial").addEventListener("click", () => {
      WW.Audio.playFlintlockClick();
      launchChapter(0);
    });
    $("btn-title-chart").addEventListener("click", () => openSanctuary("chart"));
    $("btn-title-cabin").addEventListener("click", () => openSanctuary("audio"));

    // Directly Clickable Historical Era Quote (Cycles on Click/Tap + Auto-Rotates Every 60s!)
    const qBlock = $("title-quote-block");
    if (qBlock) {
      qBlock.addEventListener("click", () => cycleTitleQuote(true));
      qBlock.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          cycleTitleQuote(true);
        }
      });
    }
    restartQuoteTimer();

    // Interactive Upper-Right Swinging Brass Ship's Lantern (Signal vs. Silence Live Demo!)
    $("btn-title-lantern").addEventListener("click", () => {
      WW.Audio.init();
      const hooded = WW.BattleEngine.toggleTitleLantern();
      if (WW.LivingHUD && WW.LivingHUD.kickTitleLantern) WW.LivingHUD.kickTitleLantern();
      $("title-overlay").classList.toggle("title-hooded", hooded);
      $("title-lantern-state").textContent = hooded ? "Hooded • Silent" : "Lantern Lit";
      const hintEl = $("btn-title-lantern").querySelector(".tl-hint");
      if (hintEl) hintEl.textContent = hooded ? "Tap to unhood" : "Tap to hood";
    });

    // Subtle Atmospheric Cursor Parallax on the Title Tableau
    window.addEventListener("pointermove", (e) => {
      if (WW.BattleEngine.state.started) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      WW.BattleEngine.setTitleParallax(nx, ny);
    });

    // 1-Tap Mission Objective Popover & Tap-to-Dismiss Codec
    $("btn-obj-peek").addEventListener("click", (e) => {
      e.currentTarget.blur();
      WW.Audio.playBrassTick();
      objOpen = !objOpen;
      $("objective-popover").classList.toggle("open", objOpen);
      $("btn-obj-peek").classList.toggle("active", objOpen);
    });
    $("codec-panel").addEventListener("click", () => {
      WW.BattleEngine.state.codecTimer = 0.01;
      $("codec-panel").classList.remove("visible");
    });

    // Adaptive Night Signal Drawer Toggle (Pin/Collapse on iPad/Desktop; Pop-Up Drawer on iPhone!)
    $("btn-open-signals").addEventListener("click", (e) => {
      e.currentTarget.blur();
      WW.Audio.playBrassTick();
      setSignalsOpen(true, true);
    });
    $("btn-collapse-signals").addEventListener("click", (e) => {
      e.currentTarget.blur();
      WW.Audio.playBrassTick();
      setSignalsOpen(false, true);
    });

    // Event Delegation on Divisional Pennants (#pendant-strip)
    $("pendant-strip").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pen-div]");
      if (!btn) return;
      btn.blur();
      const divId = btn.dataset.penDiv;
      const curCmd = WW.BattleEngine.getCommandShip();
      const sameDiv = !!(curCmd && curCmd.division === divId);
      const res = WW.BattleEngine.selectDivision(divId, sameDiv);
      WW.Audio.playBrassTick();
      if (res && res.ship) {
        const s = res.ship;
        if (sameDiv) {
          WW.BattleEngine.state.cam.x = s.x;
          WW.BattleEngine.state.cam.y = s.y;
        }
        const vg = WW.BattleEngine.getFlagship();
        const link = WW.IntelSystem.getSignalLink(vg, s, WW.BattleEngine.state);
        const divTag = res.count > 1 ? ` [${WW.CampaignData.DIVISIONS[divId].name} • ${res.count} ships]` : "";
        showToast(s.isFlagship
          ? "Direct Quarterdeck — HMS Vanguard"
          : `Relay → ${s.name}${divTag} (${link.label})`);
      }
      updateQuarterdeckHUD();
    });

    // Spyglass / Ship's Slate Buttons
    $("btn-close-spy").addEventListener("click", () => {
      WW.BattleEngine.inspectShip(null);
      renderSpyglassPanel();
    });
    $("btn-spy-center").addEventListener("click", () => {
      const insp = WW.BattleEngine.getInspectedShip();
      if (insp) {
        WW.BattleEngine.state.cam.followFlagship = false;
        WW.BattleEngine.state.cam.x = insp.x;
        WW.BattleEngine.state.cam.y = insp.y;
        WW.Audio.playBrassTick();
      }
    });
    $("btn-spy-doctrine").addEventListener("click", () => {
      const insp = WW.BattleEngine.getInspectedShip();
      if (insp && insp.faction === "UK" && !insp.isFlagship) {
        const res = WW.BattleEngine.resumeEscortDoctrine(insp.id);
        if (res && res.relayed) showToast(`Hoisting Doctrine Return → ${insp.name} (${res.delay}s)`);
        updateQuarterdeckHUD();
      }
    });

    // Left Thumb: Vertical Sail Lever & Stern Anchor
    document.querySelectorAll("[data-canvas]").forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.blur();
        const idx = parseInt(btn.dataset.canvas, 10);
        const res = WW.BattleEngine.setCanvasState(idx);
        const cname = WW.CampaignData.CANVAS_STATES[idx].name;
        if (res && res.relayed) showToast(`Lantern Relay → ${res.ship.shortName}: ${cname} (${res.delay}s)`);
        else showToast(`Canvas Order: ${cname}`);
        updateQuarterdeckHUD();
      });
    });

    $("btn-anchor").addEventListener("click", (e) => {
      e.currentTarget.blur();
      const res = WW.BattleEngine.triggerCommandAnchor();
      if (res && res.ok && WW.Tutorial) WW.Tutorial.notifyAnchorToggled();
      if (res && res.relayed) {
        showToast(`Lantern Relay → ${res.ship.shortName}: ${res.label} (${res.delay}s)`);
      } else if (res && res.ok) {
        showToast(res.action === "DROP"
          ? `${res.ship.name} — Dropping Stern Anchor (Spring Capstan ±28°)`
          : `${res.ship.name} — Anchor Cable Cut! Casting loose under canvas`);
      }
      updateQuarterdeckHUD();
    });

    // Right Thumb: Port & Starboard Firing Lanyards + Wide & Compact Shot Controls
    $("btn-fire-port").addEventListener("click", (e) => {
      e.currentTarget.blur();
      const res = WW.BattleEngine.fireFlagshipBroadside("port");
      if (res && res.relayed) showToast(`Lantern Relay → ${res.ship.shortName}: Fire Port (${res.delay}s)`);
      else if (res && res.ok) showToast(res.isRake ? `PORT STERN RAKE on ${res.targetName}!` : "Port Broadside — FIRE!");
      updateQuarterdeckHUD();
    });
    $("btn-fire-stbd").addEventListener("click", (e) => {
      e.currentTarget.blur();
      const res = WW.BattleEngine.fireFlagshipBroadside("stbd");
      if (res && res.relayed) showToast(`Lantern Relay → ${res.ship.shortName}: Fire Starboard (${res.delay}s)`);
      else if (res && res.ok) showToast(res.isRake ? `STARBOARD STERN RAKE on ${res.targetName}!` : "Starboard Broadside — FIRE!");
      updateQuarterdeckHUD();
    });

    document.querySelectorAll("[data-ammo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.blur();
        const res = WW.BattleEngine.setFlagshipAmmo(btn.dataset.ammo);
        const aname = WW.CampaignData.AMMO_TYPES[btn.dataset.ammo].name;
        if (res && res.relayed) showToast(`Lantern Relay → ${res.ship.shortName}: Load ${aname} (${res.delay}s)`);
        else showToast(`Gunners worming/loading ${aname}`);
        updateQuarterdeckHUD();
      });
    });

    // Compact iPhone Shot Cycle Button (Round -> Double -> Chain -> Grape)
    $("btn-ammo-cycle").addEventListener("click", (e) => {
      e.currentTarget.blur();
      const cmd = WW.BattleEngine.getCommandShip();
      if (!cmd) return;
      const pendA = WW.BattleEngine.state.pendingShipOrders.find((o) => o.shipId === cmd.id && o.kind === "AMMO");
      const cur = pendA ? pendA.payload.ammoId : cmd.ammo;
      const next = AMMO_ORDER[(AMMO_ORDER.indexOf(cur) + 1) % AMMO_ORDER.length];
      const res = WW.BattleEngine.setFlagshipAmmo(next);
      const aname = WW.CampaignData.AMMO_TYPES[next].name;
      if (res && res.relayed) showToast(`Relay → ${res.ship.shortName}: Load ${aname} (${res.delay}s)`);
      else showToast(`Gunners worming/loading ${aname}`);
      updateQuarterdeckHUD();
    });

    $("btn-autofire").addEventListener("click", (e) => {
      e.currentTarget.blur();
      const res = WW.BattleEngine.toggleAutoFire();
      if (res && res.relayed) showToast(`Lantern Relay → ${res.ship.shortName}: ${res.label} (${res.delay}s)`);
      else if (res && res.ok) showToast(res.autoFire ? "Capt. Hardy: Firing automatically as guns bear" : "Manual Broadside Lanyards engaged");
      updateQuarterdeckHUD();
    });

    // Center Dock: Lord Howe's 1798 Night Signal Book (Auto-Closes Drawer on Compact iPhone!)
    document.querySelectorAll("[data-night-sig]").forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.blur();
        const num = parseInt(btn.dataset.nightSig, 10);
        const res = WW.BattleEngine.hoistNightSignal(num);
        if (res && WW.Tutorial) WW.Tutorial.notifySignalHoisted();
        if (res) showToast(`Hoisted Signal No. ${res.sig.num}: ${res.sig.name}`);
        if (isCompactViewport()) setSignalsOpen(false, false);
        updateQuarterdeckHUD();
      });
    });

    $("btn-sig-gun").addEventListener("click", (e) => {
      e.currentTarget.blur();
      WW.BattleEngine.fireSignalGun();
      showToast("9-pdr Signal Gun fired — escorts acknowledge through smoke!");
      updateQuarterdeckHUD();
    });
    $("btn-decoy").addEventListener("click", (e) => {
      e.currentTarget.blur();
      WW.BattleEngine.dropDecoyRaft();
      if (isCompactViewport()) setSignalsOpen(false, false);
      updateQuarterdeckHUD();
    });
    $("btn-false").addEventListener("click", (e) => {
      e.currentTarget.blur();
      WW.BattleEngine.toggleFalseColors();
      if (isCompactViewport()) setSignalsOpen(false, false);
      updateQuarterdeckHUD();
    });
    $("btn-spoof").addEventListener("click", (e) => {
      e.currentTarget.blur();
      const res = WW.BattleEngine.triggerCipherSpoof();
      if (res.ok) showToast("Forged French challenge lanterns hoisted (14s confusion!)");
      if (isCompactViewport()) setSignalsOpen(false, false);
      updateQuarterdeckHUD();
    });
    $("btn-board").addEventListener("click", (e) => {
      e.currentTarget.blur();
      const res = WW.BattleEngine.boardNearestPrize();
      if (res.ok) showToast(`${res.boarder.shortName} boarded ${res.prize.name}! Timber, Anchor & Cipher seized.`);
      updateQuarterdeckHUD();
    });
    $("btn-fireship").addEventListener("click", (e) => {
      e.currentTarget.blur();
      if (WW.BattleEngine.unleashFireship()) updateQuarterdeckHUD();
    });
    $("btn-finish-watch").addEventListener("click", (e) => {
      e.currentTarget.blur();
      WW.BattleEngine.finishBattleNow();
    });

    function syncChartLayoutClass() {
      const m = WW.AdmiraltyChart ? WW.AdmiraltyChart.getMode() : 0;
      document.body.classList.toggle("corner-chart-open", m === 1);
    }

    // 1-Tap Clear Decks / Cinema Ocean Toggle ([U] / Top-Right Eye Watch Bezel)
    $("btn-hud-toggle").addEventListener("click", (e) => {
      e.currentTarget.blur();
      WW.Audio.init();
      WW.Audio.playBrassTick();
      const cleared = document.body.classList.toggle("decks-cleared");
      $("btn-hud-toggle").classList.toggle("active", cleared);
      showToast(cleared ? "Decks Cleared — Pure Sea View [U]" : "Quarterdeck Instruments Restored");
    });

    // Two-Stage 1798 Admiralty Hydrographic Plot Actions ([M] / Top-Right Chart Scroll)
    $("btn-chart-toggle").addEventListener("click", (e) => {
      e.currentTarget.blur();
      WW.Audio.init();
      WW.Audio.playChalkMark();
      const m = WW.AdmiraltyChart.cycleMode();
      syncChartLayoutClass();
      showToast(m === 1 ? "Binnacle Corner Plot unrolled [M]" : (m === 2 ? "Admiralty Hydrographic Table unfolded [M]" : "Chart rolled away"));
    });
    $("btn-chart-expand").addEventListener("click", (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      WW.Audio.playChalkMark();
      WW.AdmiraltyChart.toggleExpand();
      syncChartLayoutClass();
    });
    $("btn-chart-close").addEventListener("click", (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      WW.Audio.playBrassTick();
      WW.AdmiraltyChart.close();
      syncChartLayoutClass();
    });
    $("ac-canvas-wrap").addEventListener("click", () => {
      if (WW.AdmiraltyChart.getMode() === 1) {
        WW.Audio.playChalkMark();
        WW.AdmiraltyChart.setMode(2);
        syncChartLayoutClass();
      }
    });

    // Top Watch Bar Actions
    $("btn-follow").addEventListener("click", (e) => {
      e.currentTarget.blur();
      const st = WW.BattleEngine.state;
      st.cam.followFlagship = !st.cam.followFlagship;
      WW.Audio.playBrassTick();
      updateQuarterdeckHUD();
    });
    $("btn-speed").addEventListener("click", (e) => {
      e.currentTarget.blur();
      WW.Audio.playBrassTick();
      const st = WW.BattleEngine.state;
      st.timeScale = st.timeScale === 1 ? 2 : (st.timeScale === 2 ? 4 : 1);
      $("btn-speed").textContent = `${st.timeScale}×`;
    });
    $("btn-pause").addEventListener("click", (e) => {
      e.currentTarget.blur();
      const st = WW.BattleEngine.state;
      st.paused = !st.paused;
      $("btn-pause").classList.toggle("active", st.paused);
      $("btn-pause").innerHTML = st.paused ? '<svg class="ic-svg" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4.2 2.4L13.2 8l-9 5.6V2.4z"/></svg>' : '<svg class="ic-svg" viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="2.5" width="3.2" height="11" rx="0.6" fill="currentColor"/><rect x="9.3" y="2.5" width="3.2" height="11" rx="0.6" fill="currentColor"/></svg>';
      showToast(st.paused ? "Watch Paused" : "Watch Resumed");
    });
    $("btn-cabin").addEventListener("click", (e) => {
      e.currentTarget.blur();
      openSanctuary("chart");
    });

    // Great Cabin Sanctuary
    document.querySelectorAll("[data-cabin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        WW.Audio.playBrassTick();
        setSanctuaryTab(btn.dataset.cabinTab);
        renderSanctuary();
      });
    });
    $("btn-close-sanctuary").addEventListener("click", closeSanctuary);
    $("btn-sail-chapter").addEventListener("click", () => launchChapter(selectedChartChapterId));
    $("btn-unlock-all").addEventListener("click", () => {
      const prog = WW.CampaignData.getProgress();
      prog.unlockedChapter = 5;
      WW.CampaignData.saveProgress();
      WW.Audio.playSwitchClack();
      showToast("Admiralty Pass granted — all 5 Mediterranean Chapters unlocked!");
      renderSanctuary();
    });
    $("btn-play-duet").addEventListener("click", () => {
      if (WW.CampaignData.performCabinDuet()) {
        if (WW.Music && WW.Music.playCabinDuet) WW.Music.playCabinDuet();
        showToast("Playing Boccherini's Passa Calle with Dr. Maturin (+18% morale)");
        renderSanctuary();
      }
    });
    $("btn-reset-campaign").addEventListener("click", () => {
      WW.CampaignData.resetCampaign();
      selectedChartChapterId = 1;
      updateTitleButtons();
      renderSanctuary();
      showToast("Campaign log erased.");
    });

    document.querySelectorAll("[data-music-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.blur();
        WW.Audio.init();
        WW.Audio.playBrassTick();
        if (WW.Music && WW.Music.setOverride) WW.Music.setOverride(btn.dataset.musicMode);
        updateQuarterdeckHUD();
      });
    });
    $("vol-music").addEventListener("input", (e) => WW.Audio.setVolume("music", parseFloat(e.target.value)));
    $("vol-amb").addEventListener("input", (e) => WW.Audio.setVolume("ambience", parseFloat(e.target.value)));
    $("vol-sfx").addEventListener("input", (e) => WW.Audio.setVolume("sfx", parseFloat(e.target.value)));
    $("btn-mute").addEventListener("click", () => {
      const m = WW.Audio.toggleMute();
      $("btn-mute").textContent = m ? "Unmute All" : "Mute All";
    });
    document.querySelectorAll("[data-art-input]").forEach((inp) => {
      inp.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const key = inp.dataset.artInput;
        const reader = new FileReader();
        reader.onload = () => {
          WW.BattleRenderer.setCustomImage(key, reader.result, true);
          refreshArtPreviews();
          showToast(`Custom painted asset applied: ${key}`);
        };
        reader.readAsDataURL(file);
      });
    });
    $("btn-reset-art").addEventListener("click", () => {
      localStorage.removeItem("ww1798_custom_art");
      location.reload();
    });

    $("btn-replay").addEventListener("click", () => launchChapter(WW.BattleEngine.state.chapterId));
    $("btn-next-cabin").addEventListener("click", () => {
      $("casualty-modal").classList.remove("open");
      if (WW.BattleEngine.state.chapterId === 0) {
        launchChapter(WW.CampaignData.getProgress().currentChapter || 1);
      } else {
        openSanctuary("refit");
      }
    });

    // Desktop Keyboard Shortcuts (automatically tucked away on touchscreens via CSS)
    window.addEventListener("keydown", (e) => {
      if (!flintStruck && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        strikeFlint();
        return;
      }
      const st = WW.BattleEngine.state;
      if (!st.started || st.inCabin) return;
      const k = e.key.toLowerCase();
      if (k === "a" || e.key === "ArrowLeft") { WW.BattleEngine.nudgeFlagshipHeading(-0.18); renderBinnacle(); }
      else if (k === "d" || e.key === "ArrowRight") { WW.BattleEngine.nudgeFlagshipHeading(0.18); renderBinnacle(); }
      else if (k === "w" || e.key === "ArrowUp") { WW.BattleEngine.stepCanvas(1); updateQuarterdeckHUD(); }
      else if (k === "s" || e.key === "ArrowDown") { WW.BattleEngine.stepCanvas(-1); updateQuarterdeckHUD(); }
      else if (k === "q") $("btn-fire-port").click();
      else if (k === "e") $("btn-fire-stbd").click();
      else if (k === "g") $("btn-autofire").click();
      else if (k === "1") { WW.BattleEngine.setFlagshipAmmo("ROUND"); updateQuarterdeckHUD(); }
      else if (k === "2") { WW.BattleEngine.setFlagshipAmmo("DOUBLE"); updateQuarterdeckHUD(); }
      else if (k === "3") { WW.BattleEngine.setFlagshipAmmo("CHAIN"); updateQuarterdeckHUD(); }
      else if (k === "4") { WW.BattleEngine.setFlagshipAmmo("GRAPE"); updateQuarterdeckHUD(); }
      else if (e.key === " " || k === "p") { e.preventDefault(); $("btn-pause").click(); }
      else if (k === "k") $("btn-anchor").click();
      else if (k === "j" && st.victoryHoldActive) $("btn-finish-watch").click();
      else if (k === "r") $("btn-decoy").click();
      else if (k === "c") $("btn-false").click();
      else if (k === "x") $("btn-spoof").click();
      else if (k === "b") $("btn-board").click();
      else if (k === "v") $("btn-fireship").click();
      else if (k === "h") $("btn-follow").click();
      else if (k === "m") $("btn-chart-toggle").click();
      else if (k === "u") $("btn-hud-toggle").click();
      else if (e.key === "Escape" && WW.AdmiraltyChart && WW.AdmiraltyChart.getMode() > 0) $("btn-chart-close").click();
      else if (e.key === "Tab") {
        e.preventDefault();
        const uk = st.ships.filter((s) => s.faction === "UK" && s.active && !s.sunk);
        const curIdx = uk.findIndex((s) => s.id === st.commandShipId);
        const next = uk[(curIdx + 1) % uk.length];
        if (next) {
          WW.BattleEngine.selectCommandShip(next.id, true);
          WW.Audio.playBrassTick();
          updateQuarterdeckHUD();
        }
      } else if (["F1", "F2", "F3", "F4"].includes(e.key)) {
        e.preventDefault();
        const idx = parseInt(e.key.slice(1), 10) - 1;
        const divs = WW.BattleEngine.getDivisionsSummary();
        if (divs[idx]) {
          const curCmd = WW.BattleEngine.getCommandShip();
          const sameDiv = !!(curCmd && curCmd.division === divs[idx].divId);
          const res = WW.BattleEngine.selectDivision(divs[idx].divId, sameDiv);
          if (res && res.ship && sameDiv) {
            st.cam.x = res.ship.x;
            st.cam.y = res.ship.y;
          }
          WW.Audio.playBrassTick();
          updateQuarterdeckHUD();
        }
      }
    });
  }

  function refreshArtPreviews() {
    document.querySelectorAll("[data-art-preview]").forEach((imgEl) => {
      const im = WW.BattleRenderer.getImage(imgEl.dataset.artPreview);
      if (im) imgEl.src = im.src;
    });
  }

  function boot() {
    const cOcean = $("gl-ocean");
    const cBattle = $("battle-canvas");
    const cLight = $("gl-light");

    WW.WebGLAtmosphere.init(cOcean, cLight);
    WW.BattleRenderer.init(cBattle);
    WW.BattleEngine.loadChapter(1, true);
    WW.BattleEngine.setHandlers({
      onCodecChange: updateCodecUI,
      onBattleEnd: showCasualtyLedger,
    });

    function onResize() {
      syncIPhoneCompactClass();
      const w = window.innerWidth, h = window.innerHeight;
      WW.WebGLAtmosphere.resize(w, h);
      WW.BattleRenderer.resize(w, h);
      if (!userToggledSignals) {
        setSignalsOpen(!isCompactViewport(), false);
      }
    }
    window.addEventListener("resize", onResize);
    onResize();

    initCanvasNavigation(cBattle);
    initBinnacleInput();
    wireUI();
    if (WW.Tutorial) {
      WW.Tutorial.init({
        onStartCampaign: () => launchChapter(WW.CampaignData.getProgress().currentChapter || 1),
        onExitToTitle: () => returnToTitle(),
      });
    }
    updateTitleButtons();
    syncSignalsDrawerUI();

    let last = performance.now();
    let uiTick = 0;

    function frame(now) {
      const dt = (now - last) / 1000;
      last = now;

      WW.BattleEngine.step(dt);
      const st = WW.BattleEngine.state;

      WW.WebGLAtmosphere.render({
        camX: st.cam.x,
        camY: st.cam.y,
        zoom: st.cam.zoom,
        time: st.time,
        windAngle: st.windAngle,
        lightning: Math.max(st.lightning, st.orientBlastFlash),
        darkShip: st.darkShip,
        reefs: st.reefs,
        lights: st.lights,
      });

      WW.BattleRenderer.render(st);
      if (WW.LivingHUD && WW.LivingHUD.update) WW.LivingHUD.update(st, Math.min(0.05, dt));
      if (WW.AdmiraltyChart && WW.AdmiraltyChart.render) WW.AdmiraltyChart.render(st);
      if (WW.Tutorial && WW.Tutorial.update) WW.Tutorial.update();

      uiTick += dt;
      if (uiTick > 0.16) {
        uiTick = 0;
        if (st.started) {
          updateQuarterdeckHUD();
        } else if (WW.Music && WW.Music.getActiveMovement) {
          const mv = WW.Music.getActiveMovement();
          if (mv && $("title-now-playing")) $("title-now-playing").textContent = mv.title;
        }
      }

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener("DOMContentLoaded", boot);
  return { boot };
})();

// Isolated Uncompressed Music Bus + Spatialized 1798 Acoustic Warfare & Tactile Brass Foley
window.WW = window.WW || {};

WW.Audio = (function () {
  let ctx = null;
  let masterGain = null;
  let musicBus = null;      // COMPLETELY ISOLATED — never ducked by cannonades or UI clicks!
  let ambienceBus = null;
  let sfxBus = null;
  let sfxCompressor = null;
  let reverbNode = null;

  let surfNode = null;
  let windGain = null;
  let windFilter = null;
  let creakTimer = 0;
  let muted = false;

  const vols = { music: 0.66, ambience: 0.44, sfx: 0.78 };

  function makeImpulse(context, sec = 2.6, decay = 2.4) {
    const rate = context.sampleRate;
    const len = Math.floor(rate * sec);
    const buf = context.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function makeNoiseBuffer(context, sec = 3.0) {
    const len = Math.floor(context.sampleRate * sec);
    const buf = context.createBuffer(1, len, context.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      d[i] = (b0 + b1 + b2 + w * 0.06) * 0.55;
    }
    return buf;
  }

  function init() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    masterGain = ctx.createGain();
    masterGain.gain.value = 1.0;
    masterGain.connect(ctx.destination);

    // 1. Dedicated UNCOMPRESSED music bus
    musicBus = ctx.createGain();
    musicBus.gain.value = vols.music;
    musicBus.connect(masterGain);

    // Warm oak-cabin hall reverb for chamber strings
    reverbNode = ctx.createConvolver();
    reverbNode.buffer = makeImpulse(ctx, 2.5, 2.4);
    const revWet = ctx.createGain();
    revWet.gain.value = 0.30;
    reverbNode.connect(revWet);
    revWet.connect(musicBus);

    // 2. Ambience bus (Mediterranean surf + hemp rigging wind + oak hull creaks)
    ambienceBus = ctx.createGain();
    ambienceBus.gain.value = vols.ambience;
    ambienceBus.connect(masterGain);

    // 3. Dedicated compressed SFX bus
    sfxCompressor = ctx.createDynamicsCompressor();
    sfxCompressor.threshold.value = -14;
    sfxCompressor.knee.value = 18;
    sfxCompressor.ratio.value = 5;
    sfxCompressor.attack.value = 0.004;
    sfxCompressor.release.value = 0.16;

    sfxBus = ctx.createGain();
    sfxBus.gain.value = vols.sfx;
    sfxBus.connect(sfxCompressor);
    sfxCompressor.connect(masterGain);

    startOceanBed();
    return ctx;
  }

  function startOceanBed() {
    if (!ctx || surfNode) return;
    const nbuf = makeNoiseBuffer(ctx, 4.0);
    const src = ctx.createBufferSource();
    src.buffer = nbuf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 320;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 145;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);

    const g = ctx.createGain();
    g.gain.value = 0.28;
    src.connect(lp); lp.connect(g); g.connect(ambienceBus);
    src.start(); lfo.start();
    surfNode = src;

    const wsrc = ctx.createBufferSource();
    wsrc.buffer = nbuf;
    wsrc.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 520;
    windFilter.Q.value = 5.5;
    windGain = ctx.createGain();
    windGain.gain.value = 0.075;
    wsrc.connect(windFilter); windFilter.connect(windGain); windGain.connect(ambienceBus);
    wsrc.start();
  }

  function updateAmbience(dt, windKts) {
    if (!ctx || !windGain) return;
    const t = ctx.currentTime;
    const target = Math.min(0.22, 0.035 + (windKts / 24) * 0.14);
    windGain.gain.setTargetAtTime(target, t, 0.4);
    windFilter.frequency.setTargetAtTime(400 + windKts * 18, t, 0.4);
    creakTimer -= dt;
    if (creakTimer <= 0) {
      creakTimer = 7.0 + Math.random() * 9.0;
      playHullCreak(0.075, (Math.random() - 0.5) * 0.65);
    }
  }

  function makePanner(pan = 0) {
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      p.connect(sfxBus);
      return p;
    }
    return sfxBus;
  }

  function playBrassTick() {
    if (WW.Haptics) WW.Haptics.tick();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(1480, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.032);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    o.connect(g); g.connect(sfxBus);
    o.start(t); o.stop(t + 0.04);
  }

  function playSwitchClack() {
    if (WW.Haptics) WW.Haptics.clunk();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(78, t + 0.05);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 900;
    o.connect(lp); lp.connect(g); g.connect(sfxBus);
    o.start(t); o.stop(t + 0.06);
  }

  // Heavy mechanical brass signal-lever notch clunk
  function playLeverClunk() {
    if (WW.Haptics) WW.Haptics.clunk();
    if (!ctx) return;
    const t = ctx.currentTime;
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = "triangle";
    sub.frequency.setValueAtTime(145, t);
    sub.frequency.exponentialRampToValueAtTime(52, t + 0.09);
    sg.gain.setValueAtTime(0.22, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    sub.connect(sg); sg.connect(sfxBus);
    sub.start(t); sub.stop(t + 0.12);

    const ping = ctx.createOscillator();
    const pg = ctx.createGain();
    ping.type = "sine";
    ping.frequency.setValueAtTime(940, t + 0.025);
    ping.frequency.exponentialRampToValueAtTime(420, t + 0.08);
    pg.gain.setValueAtTime(0.08, t + 0.025);
    pg.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    ping.connect(pg); pg.connect(sfxBus);
    ping.start(t + 0.025); ping.stop(t + 0.10);
  }

  // Crisp charcoal/quill stroke on nautical chart
  function playQuillOrder() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const nbuf = makeNoiseBuffer(ctx, 0.25);
    const s = ctx.createBufferSource(); s.buffer = nbuf;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass";
    bp.frequency.setValueAtTime(2200, t);
    bp.frequency.exponentialRampToValueAtTime(3200, t + 0.14);
    bp.Q.value = 3.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.15, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    s.connect(bp); bp.connect(g); g.connect(sfxBus);
    s.start(t); s.stop(t + 0.20);
  }

  function playChalkMark() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const nbuf = makeNoiseBuffer(ctx, 0.16);
    const s = ctx.createBufferSource(); s.buffer = nbuf;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass";
    bp.frequency.value = 3100; bp.Q.value = 5.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    s.connect(bp); bp.connect(g); g.connect(sfxBus);
    s.start(t); s.stop(t + 0.14);
  }

  function playFlintlockClick() {
    if (WW.Haptics) WW.Haptics.flint();
    if (!ctx) return;
    const t = ctx.currentTime;
    [0, 0.058].forEach((dt, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(idx === 0 ? 2900 : 4200, t + dt);
      o.frequency.exponentialRampToValueAtTime(860, t + dt + 0.028);
      g.gain.setValueAtTime(0.18, t + dt);
      g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.034);
      o.connect(g); g.connect(sfxBus);
      o.start(t + dt); o.stop(t + dt + 0.04);
    });
    // Spark hiss
    const nbuf = makeNoiseBuffer(ctx, 0.18);
    const ns = ctx.createBufferSource(); ns.buffer = nbuf;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 3200;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.14, t + 0.05);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    ns.connect(hp); hp.connect(ng); ng.connect(sfxBus);
    ns.start(t + 0.05); ns.stop(t + 0.18);
  }

  // French Signal Rocket shriek + high-altitude flare burst
  function playSignalRocket(pan = 0) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const dest = makePanner(pan);
    const nbuf = makeNoiseBuffer(ctx, 1.0);
    const ns = ctx.createBufferSource(); ns.buffer = nbuf;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass";
    bp.frequency.setValueAtTime(1100, t);
    bp.frequency.exponentialRampToValueAtTime(2900, t + 0.65);
    bp.Q.value = 6.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    ns.connect(bp); bp.connect(g); g.connect(dest);
    ns.start(t); ns.stop(t + 0.75);

    // Distant flare pop
    const pop = ctx.createOscillator();
    const pg = ctx.createGain();
    pop.type = "sine";
    pop.frequency.setValueAtTime(175, t + 0.66);
    pop.frequency.exponentialRampToValueAtTime(48, t + 0.88);
    pg.gain.setValueAtTime(0.22, t + 0.66);
    pg.gain.exponentialRampToValueAtTime(0.001, t + 0.90);
    pop.connect(pg); pg.connect(dest);
    pop.start(t + 0.66); pop.stop(t + 0.92);
  }

  function playBroadside(intensity = 1.0, pan = 0, isRake = false) {
    if (WW.Haptics) { if (isRake) WW.Haptics.rake(); else WW.Haptics.broadside(intensity); }
    if (!ctx) return;
    const t = ctx.currentTime;
    const dest = makePanner(pan);
    const guns = isRake ? 7 : 5;
    const nbuf = makeNoiseBuffer(ctx, 1.4);

    for (let i = 0; i < guns; i++) {
      const dt = i * (0.045 + Math.random() * 0.04);
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(118 + Math.random() * 26, t + dt);
      sub.frequency.exponentialRampToValueAtTime(28, t + dt + 0.38);
      sg.gain.setValueAtTime(0.28 * intensity, t + dt);
      sg.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.42);
      sub.connect(sg); sg.connect(dest);
      sub.start(t + dt); sub.stop(t + dt + 0.44);

      const ns = ctx.createBufferSource();
      ns.buffer = nbuf;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(isRake ? 1600 : 1200, t + dt);
      lp.frequency.exponentialRampToValueAtTime(160, t + dt + 0.95);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.32 * intensity, t + dt);
      ng.gain.exponentialRampToValueAtTime(0.001, t + dt + 1.15);
      ns.connect(lp); lp.connect(ng); ng.connect(dest);
      ns.start(t + dt); ns.stop(t + dt + 1.2);
    }
  }

  function playOakImpact(heavy = false, pan = 0) {
    if (WW.Haptics && heavy) WW.Haptics.impact(true);
    if (!ctx) return;
    const t = ctx.currentTime;
    const dest = makePanner(pan);
    const nbuf = makeNoiseBuffer(ctx, 0.35);
    const ns = ctx.createBufferSource(); ns.buffer = nbuf;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass";
    bp.frequency.value = heavy ? 680 : 1120;
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.28 : 0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.28 : 0.14));
    ns.connect(bp); bp.connect(g); g.connect(dest);
    ns.start(t); ns.stop(t + 0.3);
  }

  function playHullCreak(vol = 0.12, pan = 0) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const dest = makePanner(pan);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(92 + Math.random() * 25, t);
    o.frequency.linearRampToValueAtTime(64 + Math.random() * 14, t + 0.65);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 260; bp.Q.value = 6.5;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    o.connect(bp); bp.connect(g); g.connect(dest);
    o.start(t); o.stop(t + 0.75);
  }

  function playDistantBell(vol = 0.14, pan = 0) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const dest = makePanner(pan);
    [660, 990, 1480].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime((vol / (i + 1)) * 0.7, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 1.4 - i * 0.25);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 1.5);
    });
  }

  function playThunder(vol = 0.35) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const nbuf = makeNoiseBuffer(ctx, 2.8);
    const ns = ctx.createBufferSource(); ns.buffer = nbuf;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.setValueAtTime(220, t);
    lp.frequency.exponentialRampToValueAtTime(65, t + 2.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.16);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.5);
    ns.connect(lp); lp.connect(g); g.connect(sfxBus);
    ns.start(t); ns.stop(t + 2.6);
  }

  function playCodecChime(isEnemy = false) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const freqs = isEnemy ? [392, 370] : [587.3, 880];
    freqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.065, t + idx * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.22);
      o.connect(g); g.connect(sfxBus);
      o.start(t + idx * 0.08); o.stop(t + idx * 0.08 + 0.24);
    });
  }


  // Heavy iron anchor splash & rushing hemp hawser through stern hawsepipe
  function playAnchorDrop(pan = 0) {
    if (WW.Haptics) WW.Haptics.anchor();
    if (!ctx) return;
    const t = ctx.currentTime;
    const dest = makePanner(pan);
    // Deep water plunge thump
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(115, t + 0.08);
    sub.frequency.exponentialRampToValueAtTime(34, t + 0.48);
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(0.24, t + 0.11);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    sub.connect(sg); sg.connect(dest);
    sub.start(t); sub.stop(t + 0.58);

    // Cable paying out & water spray hiss
    const nbuf = makeNoiseBuffer(ctx, 1.1);
    const ns = ctx.createBufferSource(); ns.buffer = nbuf;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass";
    bp.frequency.setValueAtTime(680, t);
    bp.frequency.exponentialRampToValueAtTime(290, t + 0.95);
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.18, t + 0.14);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
    ns.connect(bp); bp.connect(ng); ng.connect(dest);
    ns.start(t); ns.stop(t + 1.08);
  }

  // Broadaxe chop & snapping taut hemp anchor cable
  function playCableCut(pan = 0) {
    if (WW.Haptics) WW.Haptics.anchor();
    if (!ctx) return;
    const t = ctx.currentTime;
    const dest = makePanner(pan);
    // Sharp axe-on-oak thwack
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(360, t);
    o.frequency.exponentialRampToValueAtTime(72, t + 0.09);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + 0.12);

    // Parting hemp whip crack
    const nbuf = makeNoiseBuffer(ctx, 0.28);
    const ns = ctx.createBufferSource(); ns.buffer = nbuf;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1400;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.24, t + 0.04);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    ns.connect(hp); hp.connect(ng); ng.connect(dest);
    ns.start(t + 0.04); ns.stop(t + 0.26);
  }


  // Crisp brass lantern shutter & halyard pulley creak when hoisting a Night Signal
  function playSignalLantern() {
    if (WW.Haptics) WW.Haptics.clunk();
    if (!ctx) return;
    const t = ctx.currentTime;
    [0, 0.09, 0.19].forEach((dt, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(1120 + i * 240, t + dt);
      o.frequency.exponentialRampToValueAtTime(680 + i * 160, t + dt + 0.06);
      g.gain.setValueAtTime(0.085, t + dt);
      g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.07);
      o.connect(g); g.connect(sfxBus);
      o.start(t + dt); o.stop(t + dt + 0.08);
    });
  }

  // Single sharp 9-pounder Signal Gun report to punch through gunsmoke
  function playSignalGun(pan = 0) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const dest = makePanner(pan);
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(150, t);
    sub.frequency.exponentialRampToValueAtTime(34, t + 0.34);
    sg.gain.setValueAtTime(0.32, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    sub.connect(sg); sg.connect(dest);
    sub.start(t); sub.stop(t + 0.40);

    const nbuf = makeNoiseBuffer(ctx, 0.9);
    const ns = ctx.createBufferSource(); ns.buffer = nbuf;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.setValueAtTime(1850, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + 0.72);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.30, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.80);
    ns.connect(lp); lp.connect(ng); ng.connect(dest);
    ns.start(t); ns.stop(t + 0.85);
  }

  // Boatswain's silver call pipe when boarding a struck French prize!
  function playBoardingPipe() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(1760, t);
    o.frequency.linearRampToValueAtTime(2349, t + 0.22);
    o.frequency.linearRampToValueAtTime(2093, t + 0.48);
    o.frequency.linearRampToValueAtTime(2637, t + 0.75);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.085, t + 0.05);
    g.gain.setValueAtTime(0.08, t + 0.72);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
    o.connect(g); g.connect(sfxBus);
    o.start(t); o.stop(t + 0.96);
  }

  // CATASTROPHIC L'ORIENT MAGAZINE DETONATION (Shockwave + Rolling Sky Thunder + Ear-Ringing Silence!)
  function playMagazineDetonation() {
    if (WW.Haptics) WW.Haptics.detonation();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Deep earth-shaking sub-bass blast
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(92, t);
    sub.frequency.exponentialRampToValueAtTime(20, t + 2.4);
    sg.gain.setValueAtTime(0.70, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 2.8);
    sub.connect(sg); sg.connect(sfxBus);
    sub.start(t); sub.stop(t + 2.9);

    // Massive rolling roar across Aboukir Bay
    const nbuf = makeNoiseBuffer(ctx, 4.5);
    const ns = ctx.createBufferSource(); ns.buffer = nbuf;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.setValueAtTime(2200, t);
    lp.frequency.exponentialRampToValueAtTime(95, t + 3.8);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.65, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 4.2);
    ns.connect(lp); lp.connect(ng); ng.connect(sfxBus);
    ns.start(t); ns.stop(t + 4.3);

    // Subtle shell-shocked ringing tone during the 10-second stunned silence
    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = "sine";
    ring.frequency.value = 2860;
    rg.gain.setValueAtTime(0.0005, t + 0.4);
    rg.gain.linearRampToValueAtTime(0.018, t + 1.0);
    rg.gain.exponentialRampToValueAtTime(0.0004, t + 6.5);
    ring.connect(rg); rg.connect(sfxBus);
    ring.start(t + 0.4); ring.stop(t + 6.6);
  }

  function playChapterCello() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = "sawtooth"; o.frequency.value = 65.41; // Low C2 (matches Boccherini Op. 30 No. 6 in C!)
    o2.type = "triangle"; o2.frequency.value = 130.81; // C3
    lp.type = "lowpass"; lp.frequency.value = 480;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, t + 3.4);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(musicBus); g.connect(reverbNode);
    o.start(t); o2.start(t); o.stop(t + 3.5); o2.stop(t + 3.5);
  }

  function briefHush(ms = 240) {
    if (!ctx || !musicBus || muted) return;
    const t = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setTargetAtTime(vols.music * 0.18, t, 0.025);
    musicBus.gain.setTargetAtTime(vols.music, t + ms / 1000, 0.14);
  }

  function setVolume(kind, v) {
    vols[kind] = Math.max(0, Math.min(1, v));
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    if (kind === "music" && musicBus) musicBus.gain.setTargetAtTime(vols.music, t, 0.06);
    if (kind === "ambience" && ambienceBus) ambienceBus.gain.setTargetAtTime(vols.ambience, t, 0.06);
    if (kind === "sfx" && sfxBus) sfxBus.gain.setTargetAtTime(vols.sfx, t, 0.06);
  }

  function toggleMute() {
    muted = !muted;
    if (!ctx || !masterGain) return muted;
    masterGain.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
    return muted;
  }

  return {
    init,
    getContext: () => ctx,
    getMusicBus: () => musicBus,
    getReverb: () => reverbNode,
    updateAmbience,
    playBrassTick,
    playSwitchClack,
    playLeverClunk,
    playQuillOrder,
    playChalkMark,
    playFlintlockClick,
    playSignalRocket,
    playAnchorDrop,
    playCableCut,
    playSignalLantern,
    playSignalGun,
    playBoardingPipe,
    playMagazineDetonation,
    playBroadside,
    playOakImpact,
    playHullCreak,
    playDistantBell,
    playThunder,
    playCodecChime,
    playChapterCello,
    briefHush,
    setVolume,
    toggleMute,
    isMuted: () => muted,
    getVols: () => ({ ...vols }),
  };
})();

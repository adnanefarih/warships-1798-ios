// Luigi Boccherini Adaptive Chamber & Naval Percussion Suite (Web Audio Lookahead Engine)
// Inspired by "La Musica Notturna delle Strade di Madrid", Op. 30 No. 6 (G. 324, 1780) & "Fandango" (G. 448)
// Public-Domain 18th-Century Compositions — Plays Live from Main Menu Cold Open through Victory/Defeat
window.WW = window.WW || {};

WW.Music = (function () {
  let running = false;
  let schedulerTimer = null;
  let nextStepTime = 0;
  let step = 0; // 6 eighth-note steps per 3/4 bar; 24 steps per 4-bar phrase

  let intensity = 0.16;
  let targetIntensity = 0.16;
  let tactical = {
    started: false,
    titleHooded: false,
    inCabin: false,
    stunnedSilence: false,
    signalMode: "SILENT", // SILENT | LINE | ACTION
    spottedAny: false,
    fireshipLit: false,
    act: 1,
  };

  let aftermathMode = null; // null | "CABIN_DUET" | "LAMENT"
  let aftermathInfamy = false;
  let overrideMode = "AUTO";
  let currentMovement = "AVE_MARIA";
  let pendingMovement = "AVE_MARIA";

  let bodyInput = null;
  let snareNoiseBuf = null;
  let rosinNoiseBuf = null;

  const MOVEMENTS = {
    AVE_MARIA: {
      id: "AVE_MARIA",
      title: "I. Le Campane dell'Ave Maria",
      subtitle: "Main Theme — Twilight Bells, Cello & Watch Drum",
      stepDur: 0.34,
    },
    NOCTURNE: {
      id: "NOCTURNE",
      title: "II. Minuetto dei Ciechi (Nocturne)",
      subtitle: "Op. 30 No. 6 — Silent Running & Reef Stalking",
      stepDur: 0.245,
    },
    PASSA_CALLE: {
      id: "PASSA_CALLE",
      title: "III. Passa Calle (Allegro Vivo)",
      subtitle: "Op. 30 No. 6 — Line of Battle Passacaglia",
      stepDur: 0.204,
    },
    FANDANGO: {
      id: "FANDANGO",
      title: "IV. Fandango Tempest",
      subtitle: "G. 448 × Passacaglia — Close Action & Fireship",
      stepDur: 0.180,
    },
    CABIN_DUET: {
      id: "CABIN_DUET",
      title: "V. Passa Calle — Great Cabin Duet",
      subtitle: "Op. 30 No. 6 — Solo Violin & Cello Victory Reprise",
      stepDur: 0.216,
    },
    LAMENT: {
      id: "LAMENT",
      title: "VI. Largo Lamentoso in C Minor",
      subtitle: "After Boccherini — Surgeon's Solo Cello Elegy",
      stepDur: 0.39,
    },
  };

  const N = {
    G1: 49.00, A1: 55.00, Bb1: 58.27, B1: 61.74,
    C2: 65.41, Cs2: 69.30, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.50, G2: 98.00, Gs2: 103.83, Ab2: 103.83, A2: 110.00, Bb2: 116.54, B2: 123.47,
    C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.00, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77
  };

  function ensureNodes() {
    const ctx = WW.Audio.getContext();
    const bus = WW.Audio.getMusicBus();
    const rev = WW.Audio.getReverb();
    if (!ctx || !bus) return null;

    if (!bodyInput) {
      const chest = ctx.createBiquadFilter();
      chest.type = "peaking";
      chest.frequency.value = 245;
      chest.Q.value = 1.3;
      chest.gain.value = 4.0;

      const bridge = ctx.createBiquadFilter();
      bridge.type = "peaking";
      bridge.frequency.value = 1180;
      bridge.Q.value = 1.6;
      bridge.gain.value = 2.8;

      const nasalCut = ctx.createBiquadFilter();
      nasalCut.type = "peaking";
      nasalCut.frequency.value = 1950;
      nasalCut.Q.value = 2.2;
      nasalCut.gain.value = -2.4;

      chest.connect(bridge);
      bridge.connect(nasalCut);
      nasalCut.connect(bus);
      if (rev) nasalCut.connect(rev);
      bodyInput = chest;

      const sr = ctx.sampleRate;
      snareNoiseBuf = ctx.createBuffer(1, Math.floor(sr * 0.45), sr);
      const sd = snareNoiseBuf.getChannelData(0);
      for (let i = 0; i < sd.length; i++) {
        sd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.14));
      }

      rosinNoiseBuf = ctx.createBuffer(1, Math.floor(sr * 0.06), sr);
      const rd = rosinNoiseBuf.getChannelData(0);
      for (let i = 0; i < rd.length; i++) {
        rd[i] = (Math.random() * 2 - 1) * (1 - i / rd.length);
      }
    }
    return ctx;
  }

  function playBowed(t, freq, dur, vol, opts = {}) {
    const ctx = ensureNodes();
    if (!ctx || !freq || vol <= 0.0005) return;

    const role = opts.role || "violin";
    const spiccato = !!opts.spiccato;
    const bright = opts.bright || (role === "violin" ? 2350 : (role === "cello" ? 980 : 1200));

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = "sawtooth";
    o2.type = role === "pad" ? "triangle" : "sawtooth";
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * (role === "cello" ? 1.0024 : 1.0032), t);

    if (dur >= 0.28 && role !== "pad") {
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      vib.type = "sine";
      vib.frequency.setValueAtTime(role === "violin" ? 5.5 : 4.8, t);
      vibGain.gain.setValueAtTime(0.001, t);
      vibGain.gain.linearRampToValueAtTime(freq * 0.0064, t + Math.min(dur * 0.55, 0.26));
      vib.connect(vibGain);
      vibGain.connect(o1.frequency);
      vibGain.connect(o2.frequency);
      vib.start(t);
      vib.stop(t + dur + 0.06);
    }

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = role === "violin" ? 1.15 : 0.85;
    lp.frequency.setValueAtTime(bright * (spiccato ? 1.15 : 0.68), t);
    lp.frequency.linearRampToValueAtTime(bright, t + Math.min(0.09, dur * 0.3));
    lp.frequency.exponentialRampToValueAtTime(Math.max(260, bright * 0.52), t + dur);

    const g = ctx.createGain();
    const atk = spiccato ? 0.016 : (role === "pad" ? 0.16 : Math.min(0.06, dur * 0.24));
    g.gain.setValueAtTime(0.0006, t);
    g.gain.linearRampToValueAtTime(vol, t + atk);
    if (!spiccato && dur > 0.24) {
      g.gain.setValueAtTime(vol * 0.86, t + dur * 0.72);
    }
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    o1.connect(lp);
    o2.connect(lp);
    lp.connect(g);
    g.connect(bodyInput);

    if (spiccato && rosinNoiseBuf) {
      const rn = ctx.createBufferSource();
      rn.buffer = rosinNoiseBuf;
      const rbp = ctx.createBiquadFilter();
      rbp.type = "bandpass";
      rbp.frequency.value = role === "violin" ? 2900 : 1450;
      rbp.Q.value = 2.4;
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(vol * 0.22, t);
      rg.gain.exponentialRampToValueAtTime(0.0005, t + 0.038);
      rn.connect(rbp);
      rbp.connect(rg);
      rg.connect(bodyInput);
      rn.start(t);
    }

    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  function playPizzNote(t, freq, vol, dur = 0.28) {
    const ctx = ensureNodes();
    if (!ctx || !freq || vol <= 0.0005) return;

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = "sawtooth";
    o2.type = "triangle";
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * 1.0018, t);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 1.4;
    lp.frequency.setValueAtTime(Math.min(2800, freq * 6.5), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.5), t + dur * 0.78);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0007, t + dur);

    o1.connect(lp);
    o2.connect(lp);
    lp.connect(g);
    g.connect(bodyInput);

    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.03);
    o2.stop(t + dur + 0.03);
  }

  function playGuitarStrum(t, chord, vol, spread = 0.019, dur = 0.30) {
    if (!chord || !chord.length) return;
    for (let i = 0; i < chord.length; i++) {
      playPizzNote(t + i * spread, chord[i], vol * (i === chord.length - 1 ? 1.06 : 0.92), dur);
    }
  }

  function playAveBell(t, freq, vol = 0.085) {
    const ctx = ensureNodes();
    const rev = WW.Audio.getReverb();
    const bus = WW.Audio.getMusicBus();
    if (!ctx || !bus) return;

    [1.0, 2.0, 2.41, 3.02].forEach((mult, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(freq * mult, t);
      const amp = (vol / (idx + 1.15)) * (idx === 0 ? 1.0 : 0.62);
      const decay = 2.5 - idx * 0.4;
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0006, t + decay);
      o.connect(g);
      g.connect(bus);
      if (rev) g.connect(rev);
      o.start(t);
      o.stop(t + decay + 0.05);
    });
  }

  function playSnare(t, vol = 0.09, style = "tap") {
    const ctx = ensureNodes();
    const bus = WW.Audio.getMusicBus();
    const rev = WW.Audio.getReverb();
    if (!ctx || !bus || !snareNoiseBuf) return;

    function hit(ht, hvol) {
      const ns = ctx.createBufferSource();
      ns.buffer = snareNoiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1680;
      bp.Q.value = 1.15;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(hvol, ht);
      ng.gain.exponentialRampToValueAtTime(0.0008, ht + 0.14);
      ns.connect(bp);
      bp.connect(ng);
      ng.connect(bus);
      if (rev) ng.connect(rev);
      ns.start(ht);
      ns.stop(ht + 0.16);

      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = "triangle";
      body.frequency.setValueAtTime(192, ht);
      body.frequency.exponentialRampToValueAtTime(118, ht + 0.065);
      bg.gain.setValueAtTime(hvol * 0.72, ht);
      bg.gain.exponentialRampToValueAtTime(0.0008, ht + 0.075);
      body.connect(bg);
      bg.connect(bus);
      body.start(ht);
      body.stop(ht + 0.085);
    }

    if (style === "flam") {
      hit(t, vol * 0.44);
      hit(t + 0.026, vol);
    } else if (style === "ruff") {
      hit(t, vol * 0.34);
      hit(t + 0.032, vol * 0.48);
      hit(t + 0.064, vol * 0.92);
    } else {
      hit(t, vol);
    }
  }

  function playTimpani(t, freq = N.D2, vol = 0.18) {
    const ctx = ensureNodes();
    const bus = WW.Audio.getMusicBus();
    const rev = WW.Audio.getReverb();
    if (!ctx || !bus) return;

    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq * 1.24, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.055);
    o.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 0.38);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.40);

    o.connect(g);
    g.connect(bus);
    if (rev) g.connect(rev);
    o.start(t);
    o.stop(t + 0.43);
  }

  function playCastanet(t, vol = 0.06, doubleClick = false) {
    const ctx = ensureNodes();
    const bus = WW.Audio.getMusicBus();
    if (!ctx || !bus || !rosinNoiseBuf) return;

    function clack(ct, cvol) {
      const ns = ctx.createBufferSource();
      ns.buffer = rosinNoiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2650;
      bp.Q.value = 4.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(cvol, ct);
      g.gain.exponentialRampToValueAtTime(0.0006, ct + 0.032);
      ns.connect(bp);
      bp.connect(g);
      g.connect(bus);
      ns.start(ct);
    }
    clack(t, vol);
    if (doubleClick) clack(t + 0.042, vol * 0.76);
  }

  // Main Menu Cantabile Solo Cello & Violin Answer over Ave Maria Twilight Bells (48 steps = 8 bars of 3/4)
  const AVE_CELLO_THEME = [
    N.G3, 0, 0, N.E3, 0, N.G3,
    N.A3, 0, 0, N.E3, 0, 0,
    N.F3, 0, N.A3, N.G3, 0, N.F3,
    N.E3, 0, 0, N.D3, 0, 0,
    N.G3, 0, N.C4, N.B3, 0, N.G3,
    N.A3, 0, N.C4, N.E3, 0, 0,
    N.F3, 0, N.D3, N.G3, 0, N.B2,
    N.C3, 0, 0, 0, 0, 0
  ];
  const AVE_VIOLIN_ECHO = [
    0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, N.C5, N.B4,
    N.A4, 0, 0, N.G4, 0, 0,
    N.G4, 0, 0, 0, 0, 0,
    0, 0, N.E5, N.D5, 0, N.B4,
    N.C5, 0, 0, N.A4, 0, 0,
    N.A4, 0, N.F4, N.D4, 0, N.G4,
    N.E4, 0, 0, 0, 0, 0
  ];

  // Passa Calle (Op. 30 No. 6) 4-Bar 3/4 Cycle: C -> F -> G7 -> C
  const PC_CHORDS = [
    [N.G3, N.C4, N.E4],
    [N.A3, N.C4, N.F4],
    [N.G3, N.B3, N.D4, N.F4],
    [N.G3, N.C4, N.E4],
  ];
  const PC_BASS = [
    [N.C2, 0, N.G2, 0, N.C3, N.E2],
    [N.F2, 0, N.C3, 0, N.F2, N.Fs2],
    [N.G2, 0, N.D3, 0, N.G2, N.B2],
    [N.C3, 0, N.G2, 0, N.E2, N.G2],
  ];

  const PC_VIOLIN_VARS = [
    [
      0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0,
      0, 0, N.G4, 0, N.B4, N.D5,
      N.C5, 0, N.E5, 0, N.G5, 0
    ],
    [
      N.E5, 0, N.E5, N.F5, N.G5, 0,
      N.A5, 0, N.F5, N.D5, N.C5, 0,
      N.D5, N.E5, N.F5, N.D5, N.B4, N.G4,
      N.C5, 0, N.E5, 0, N.C5, 0
    ],
    [
      N.G5, 0, N.E5, N.D5, N.C5, N.E5,
      N.F5, 0, N.D5, N.C5, N.A4, N.C5,
      N.B4, N.C5, N.D5, N.E5, N.F5, N.D5,
      N.E5, N.D5, N.C5, 0, N.G4, 0
    ],
    [
      N.E5, N.G4, N.E5, N.G4, N.G5, N.E5,
      N.F5, N.A4, N.F5, N.A4, N.A5, N.F5,
      N.G5, N.F5, N.E5, N.D5, N.C5, N.B4,
      N.C5, N.G4, N.E5, N.C5, N.C5, 0
    ]
  ];

  const PC_CELLO_VARS = [
    [
      N.C3, 0, N.E3, 0, N.G3, 0,
      N.A3, 0, N.F3, 0, N.C3, 0,
      N.B2, 0, N.D3, 0, N.G3, N.F3,
      N.E3, 0, N.C3, 0, N.G2, 0
    ],
    [
      N.C4, 0, N.C4, N.D4, N.E4, 0,
      N.F4, 0, N.A3, N.B3, N.C4, 0,
      N.B3, N.C4, N.D4, N.B3, N.G3, N.F3,
      N.E3, 0, N.G3, 0, N.E3, 0
    ],
    [
      N.E4, 0, N.C4, 0, N.G3, N.C4,
      N.A3, 0, N.F3, 0, N.C4, N.A3,
      N.G3, N.A3, N.B3, N.C4, N.D4, N.B3,
      N.C4, 0, N.E3, 0, N.C3, 0
    ],
    [
      N.C3, N.G3, N.C4, N.G3, N.E3, N.C3,
      N.F3, N.C4, N.A3, N.F3, N.C3, N.A3,
      N.G3, N.D4, N.B3, N.G3, N.D3, N.G2,
      N.C3, 0, N.G3, 0, N.C3, 0
    ]
  ];

  // Fandango Tempest (G. 448 in D Minor)
  const FAN_CHORDS_A = [
    [N.A3, N.D4, N.F4],
    [N.G3, N.Cs4, N.E4, N.A4],
    [N.A3, N.D4, N.F4],
    [N.G3, N.Cs4, N.E4, N.A4]
  ];
  const FAN_CHORDS_B = [
    [N.Bb3, N.D4, N.G4],
    [N.A3, N.D4, N.F4],
    [N.G3, N.Cs4, N.E4, N.A4],
    [N.A3, N.D4, N.F4]
  ];
  const FAN_BASS_A = [N.D2, N.A1, N.D2, N.A1];
  const FAN_BASS_B = [N.G2, N.D2, N.A1, N.D2];
  const FAN_VIOLIN_A = [
    N.D5, N.F5, N.A5, N.F5, N.D5, N.A4,
    N.Cs5, N.E5, N.G5, N.E5, N.Cs5, N.A4,
    N.D5, N.E5, N.F5, N.G5, N.A5, N.F5,
    N.E5, N.D5, N.Cs5, N.B4, N.A4, 0
  ];
  const FAN_VIOLIN_B = [
    N.Bb5, 0, N.G5, N.E5, N.D5, N.Bb4,
    N.A5, 0, N.F5, N.D5, N.A4, N.F4,
    N.G4, N.Bb4, N.Cs5, N.E5, N.G5, N.E5,
    N.D5, 0, N.A4, N.D5, N.D5, 0
  ];

  // Nocturne Stealth (A Minor / C Major)
  const NOC_PIZZ_BASS = [
    N.A2, 0, N.E2, 0, N.A2, 0,
    N.F2, 0, N.C3, 0, N.F2, 0,
    N.E2, 0, N.B2, 0, N.E2, N.Gs2,
    N.A2, 0, N.E2, 0, 0, 0
  ];
  const NOC_INNER_PLUCK = [
    0, N.C4, N.E4, 0, N.C4, 0,
    0, N.A3, N.C4, 0, N.A3, 0,
    0, N.Ab3, N.B3, 0, N.D4, 0,
    0, N.C4, N.A3, 0, N.E3, 0
  ];
  const NOC_WHISPER = [
    N.E5, 0, 0, 0, 0, 0,
    0, 0, 0, N.F5, 0, 0,
    N.E5, 0, 0, N.D5, 0, 0,
    N.C5, 0, 0, 0, 0, 0
  ];

  // Largo Lamentoso (Defeat Solo Cello Elegy in C Minor)
  const LAM_CELLO = [
    N.G3, 0, 0, N.Eb3, 0, N.C3,
    N.Ab3, 0, 0, N.F3, 0, N.D3,
    N.G3, 0, N.F3, N.Eb3, 0, N.D3,
    N.C3, 0, 0, 0, 0, 0
  ];
  const LAM_BASS = [
    N.C2, 0, 0, 0, N.G2, 0,
    N.F2, 0, 0, 0, N.Ab2, 0,
    N.G2, 0, 0, 0, N.G1, 0,
    N.C2, 0, 0, N.G2, 0, 0
  ];

  function chooseTargetMovement() {
    if (overrideMode && overrideMode !== "AUTO" && MOVEMENTS[overrideMode]) return overrideMode;
    if (tactical.inCabin) return "CABIN_DUET";
    if (aftermathMode && MOVEMENTS[aftermathMode]) return aftermathMode;
    if (!tactical.started) return tactical.titleHooded ? "NOCTURNE" : "AVE_MARIA";
    if (tactical.fireshipLit || (tactical.signalMode === "ACTION" && intensity >= 0.56) || intensity >= 0.72) {
      return "FANDANGO";
    }
    if (tactical.signalMode === "SILENT" && intensity < 0.52) {
      return "NOCTURNE";
    }
    if (!tactical.spottedAny && tactical.act === 1 && intensity < 0.34) {
      return "NOCTURNE";
    }
    return "PASSA_CALLE";
  }

  function scheduleAveMaria(t, s, sd) {
    const barStep = s % 6;
    const phraseStep = s % 24;
    const p48 = s % 48;

    // Warm con-sordino C-major / A-minor twilight chamber bed + distant bronze bells
    if (phraseStep === 0) {
      playBowed(t, N.C3, sd * 5.8, 0.075, { role: "pad", bright: 640 });
      playBowed(t, N.G3, sd * 5.8, 0.055, { role: "pad", bright: 740 });
      playBowed(t, N.E4, sd * 5.8, 0.048, { role: "pad", bright: 880 });
      playAveBell(t, N.C5, 0.085);
    } else if (phraseStep === 6) {
      playBowed(t, N.A2, sd * 5.8, 0.075, { role: "pad", bright: 620 });
      playBowed(t, N.E3, sd * 5.8, 0.055, { role: "pad", bright: 720 });
      playBowed(t, N.C4, sd * 5.8, 0.048, { role: "pad", bright: 860 });
      playAveBell(t, N.E5, 0.055);
    } else if (phraseStep === 12) {
      playBowed(t, N.F2, sd * 5.8, 0.075, { role: "pad", bright: 620 });
      playBowed(t, N.C3, sd * 5.8, 0.055, { role: "pad", bright: 720 });
      playBowed(t, N.A3, sd * 5.8, 0.050, { role: "pad", bright: 840 });
      playAveBell(t, N.A4, 0.065);
    } else if (phraseStep === 18) {
      playBowed(t, N.G2, sd * 5.8, 0.075, { role: "pad", bright: 640 });
      playBowed(t, N.D3, sd * 5.8, 0.055, { role: "pad", bright: 740 });
      playBowed(t, N.B3, sd * 5.8, 0.050, { role: "pad", bright: 880 });
      playAveBell(t, N.G4, 0.072);
    }

    // Haunting Main Theme Solo Baroque Cello Cantilena (enters after first 6-step bell toll)
    if (s >= 6) {
      const cNote = AVE_CELLO_THEME[p48];
      if (cNote) {
        let span = 1;
        while (p48 + span < 48 && !AVE_CELLO_THEME[p48 + span] && span < 4) span++;
        playBowed(t, cNote, sd * span * 0.94, 0.125, { role: "cello", bright: 1040 });
      }
      const vNote = AVE_VIOLIN_ECHO[p48];
      if (vNote) {
        let span = 1;
        while (p48 + span < 48 && !AVE_VIOLIN_ECHO[p48 + span] && span < 3) span++;
        playBowed(t, vNote, sd * span * 0.92, 0.072, { role: "violin", bright: 1850 });
      }
    }

    // Gentle plucked continuo heartbeat
    if (barStep === 0 || barStep === 4) {
      const root = phraseStep < 6 ? N.C2 : (phraseStep < 12 ? N.A2 : (phraseStep < 18 ? N.F2 : N.G2));
      playPizzNote(t, root, 0.072, 0.44);
    }

    // Distant naval watch drum tattoo
    if (phraseStep === 20) playSnare(t, 0.036, "ruff");
    if (phraseStep === 22) playSnare(t, 0.028, "tap");
  }

  function scheduleNocturne(t, s, sd) {
    const p = s % 24;
    if (NOC_PIZZ_BASS[p]) playPizzNote(t, NOC_PIZZ_BASS[p], 0.115, 0.34);
    if (NOC_INNER_PLUCK[p]) playPizzNote(t, NOC_INNER_PLUCK[p], 0.078, 0.24);
    if (NOC_WHISPER[p] && Math.floor(s / 24) % 2 === 1) {
      playBowed(t, NOC_WHISPER[p], sd * 2.7, 0.052, { role: "violin", bright: 1850 });
    }
    if (p === 0) playBowed(t, N.A2, sd * 5.4, 0.065, { role: "cello", bright: 520 });
    if (p === 12) playBowed(t, N.E2, sd * 5.4, 0.068, { role: "cello", bright: 520 });
  }

  function schedulePassaCalle(t, s, sd, isCabinDuet = false) {
    const cycle96 = s % 96;
    const varIdx = isCabinDuet ? ((Math.floor(cycle96 / 24) % 3) + 1) : Math.floor(cycle96 / 24);
    const p = s % 24;
    const bar = Math.floor(p / 6);
    const barStep = p % 6;
    const accent = barStep === 0 ? 1.15 : (barStep === 2 || barStep === 4 ? 0.92 : 0.80);

    if (barStep === 0 || barStep === 2 || barStep === 4) {
      const strumVol = (isCabinDuet ? 0.072 : 0.088) * accent;
      playGuitarStrum(t, PC_CHORDS[bar], strumVol, barStep === 0 ? 0.021 : 0.015, 0.30);
    }

    const bassNote = PC_BASS[bar][barStep];
    if (bassNote) {
      if (isCabinDuet) {
        if (barStep === 0) playPizzNote(t, bassNote * 2, 0.085, 0.32);
      } else {
        playPizzNote(t, bassNote, 0.115 * accent, 0.28);
        if (barStep === 0) {
          playBowed(t, bassNote, sd * 2.2, 0.085 + intensity * 0.04, { role: "cello", bright: 680 });
        }
      }
    }

    const vNote = PC_VIOLIN_VARS[varIdx][p];
    if (vNote) {
      const nextEmpty = (p + 1 < 24) && !PC_VIOLIN_VARS[varIdx][p + 1];
      const noteDur = nextEmpty ? sd * 1.92 : sd * 0.94;
      const toneBright = (isCabinDuet && aftermathInfamy) ? 1750 : 2450;
      const vVol = (isCabinDuet ? 0.125 : 0.115 + intensity * 0.035) * accent;
      playBowed(t, vNote, noteDur, vVol, {
        role: "violin",
        spiccato: varIdx === 3 && !nextEmpty,
        bright: toneBright
      });
    }

    const cNote = PC_CELLO_VARS[varIdx][p];
    if (cNote) {
      const nextEmpty = (p + 1 < 24) && !PC_CELLO_VARS[varIdx][p + 1];
      const cDur = nextEmpty ? sd * 1.95 : sd * 0.95;
      const cVol = (isCabinDuet ? 0.122 : 0.095) * accent;
      playBowed(t, cNote, cDur, cVol, {
        role: "cello",
        spiccato: varIdx === 3 && !nextEmpty,
        bright: isCabinDuet ? 1150 : 980
      });
    }

    if (!isCabinDuet && (varIdx >= 1 || intensity > 0.42)) {
      const sVol = 0.036 + Math.max(0, intensity - 0.30) * 0.075;
      if (barStep === 0) playSnare(t, sVol, bar === 0 ? "flam" : "tap");
      else if (barStep === 4 && bar === 3) playSnare(t, sVol * 0.85, "ruff");
      else if (barStep === 3 && intensity > 0.52) playSnare(t, sVol * 0.55, "tap");
    }
  }

  function scheduleFandango(t, s, sd) {
    const isSecB = (s % 48) >= 24;
    const p = s % 24;
    const bar = Math.floor(p / 6);
    const barStep = p % 6;

    const chords = isSecB ? FAN_CHORDS_B : FAN_CHORDS_A;
    const basses = isSecB ? FAN_BASS_B : FAN_BASS_A;
    const melody = isSecB ? FAN_VIOLIN_B : FAN_VIOLIN_A;
    const accent = barStep === 0 ? 1.2 : (barStep === 3 ? 1.05 : 0.86);

    if (barStep === 0 || barStep === 2 || barStep === 4) {
      playGuitarStrum(t, chords[bar], 0.095 * accent, 0.013, 0.24);
    }
    const root = basses[bar];
    playBowed(t, barStep % 2 === 0 ? root * 2 : root * 3, sd * 0.88, 0.095 * accent, {
      role: "cello",
      spiccato: true,
      bright: 1180
    });
    if (barStep === 0) {
      playBowed(t, root, sd * 2.4, 0.135, { role: "cello", bright: 820 });
      playTimpani(t, root, 0.14 + (intensity - 0.5) * 0.10);
    } else if (barStep === 3 && bar === 3) {
      playTimpani(t, N.A1, 0.12);
    }

    const vNote = melody[p];
    if (vNote) {
      const nextEmpty = (p + 1 < 24) && !melody[p + 1];
      const dur = nextEmpty ? sd * 1.85 : sd * 0.90;
      playBowed(t, vNote, dur, 0.132 * accent, {
        role: "violin",
        spiccato: !nextEmpty,
        bright: 2680
      });
      if (barStep === 0 || nextEmpty) {
        playBowed(t, vNote * 0.5, dur, 0.075, { role: "cello", bright: 1250 });
      }
    }

    if (barStep === 0) playSnare(t, 0.078, "flam");
    else if (barStep === 2 || barStep === 4) playCastanet(t, 0.052, barStep === 4);
    else if (barStep === 5 && bar % 2 === 1) playSnare(t, 0.068, "ruff");
  }

  function scheduleLament(t, s, sd) {
    const p = s % 24;
    if (LAM_BASS[p]) {
      playPizzNote(t, LAM_BASS[p], 0.095, 0.65);
      if (p % 6 === 0) playBowed(t, LAM_BASS[p] * 2, sd * 5.2, 0.058, { role: "pad", bright: 540 });
    }
    if (LAM_CELLO[p]) {
      let span = 1;
      while (p + span < 24 && !LAM_CELLO[p + span]) span++;
      playBowed(t, LAM_CELLO[p], sd * span * 0.95, 0.135, { role: "cello", bright: 920 });
    }
  }

  function scheduleStep(t, s) {
    if (tactical.stunnedSilence) return; // Historical 10-second shock silence after L'Orient explodes!
    intensity += (targetIntensity - intensity) * 0.12;
    pendingMovement = chooseTargetMovement();
    if (currentMovement !== pendingMovement && s % 6 === 0) {
      currentMovement = pendingMovement;
    }

    const mv = MOVEMENTS[currentMovement] || MOVEMENTS.PASSA_CALLE;
    const sd = mv.stepDur;

    if (currentMovement === "AVE_MARIA") scheduleAveMaria(t, s, sd);
    else if (currentMovement === "NOCTURNE") scheduleNocturne(t, s, sd);
    else if (currentMovement === "PASSA_CALLE") schedulePassaCalle(t, s, sd, false);
    else if (currentMovement === "FANDANGO") scheduleFandango(t, s, sd);
    else if (currentMovement === "CABIN_DUET") schedulePassaCalle(t, s, sd, true);
    else if (currentMovement === "LAMENT") scheduleLament(t, s, sd);
  }

  function schedulerTick() {
    if (!running) return;
    const ctx = WW.Audio.getContext();
    if (!ctx) return;

    if (nextStepTime < ctx.currentTime - 0.30) {
      nextStepTime = ctx.currentTime + 0.03;
    }

    while (nextStepTime < ctx.currentTime + 0.12) {
      scheduleStep(nextStepTime, step);
      const mv = MOVEMENTS[currentMovement] || MOVEMENTS.PASSA_CALLE;
      nextStepTime += mv.stepDur;
      step++;
    }
  }

  function start() {
    WW.Audio.init();
    const ctx = ensureNodes();
    if (running) return;
    running = true;
    step = 0;
    currentMovement = chooseTargetMovement();
    nextStepTime = ctx ? ctx.currentTime + 0.04 : 0;
    schedulerTimer = setInterval(schedulerTick, 35);
  }

  function stop() {
    running = false;
    if (schedulerTimer) { clearInterval(schedulerTimer); schedulerTimer = null; }
  }

  function setIntensity(v) {
    targetIntensity = Math.max(0.08, Math.min(1.0, v));
  }

  function updateTacticalState(st) {
    if (!st) return;
    if (typeof st.heat === "number") setIntensity(st.heat);
    if (typeof st.started === "boolean") tactical.started = st.started;
    if (typeof st.titleHooded === "boolean") tactical.titleHooded = st.titleHooded;
    if (typeof st.inCabin === "boolean") tactical.inCabin = st.inCabin;
    if (typeof st.stunnedSilence === "boolean") tactical.stunnedSilence = st.stunnedSilence;
    if (typeof st.signalMode === "string") tactical.signalMode = st.signalMode;
    if (typeof st.spottedAny === "boolean") tactical.spottedAny = st.spottedAny;
    if (typeof st.fireshipLit === "boolean") tactical.fireshipLit = st.fireshipLit;
    if (typeof st.act === "number") tactical.act = st.act;
  }

  function triggerAftermath(isVictory, isInfamy = false) {
    aftermathInfamy = !!isInfamy;
    aftermathMode = isVictory ? "CABIN_DUET" : "LAMENT";
    if (overrideMode === "AUTO") {
      currentMovement = aftermathMode;
      step = 24;
    }
  }

  function clearAftermath() {
    aftermathMode = null;
    aftermathInfamy = false;
  }

  let tempDuetActive = false;

  function setOverride(mode) {
    tempDuetActive = false;
    overrideMode = (mode && (mode === "AUTO" || MOVEMENTS[mode])) ? mode : "AUTO";
    const next = chooseTargetMovement();
    if (next !== currentMovement) {
      currentMovement = next;
      step = currentMovement === "CABIN_DUET" ? 24 : 0;
    }
    if (!running) start();
  }

  function playCabinDuet() {
    tempDuetActive = true;
    tactical.inCabin = true;
    if (overrideMode === "AUTO") {
      currentMovement = "CABIN_DUET";
      step = 24;
    }
    if (!running) start();
  }

  function exitCabinDuet() {
    tactical.inCabin = false;
    if (tempDuetActive) {
      tempDuetActive = false;
      if (overrideMode === "CABIN_DUET") overrideMode = "AUTO";
    }
  }

  return {
    start,
    stop,
    setIntensity,
    updateTacticalState,
    triggerAftermath,
    clearAftermath,
    setOverride,
    playCabinDuet,
    exitCabinDuet,
    getOverride: () => overrideMode,
    getActiveMovement: () => MOVEMENTS[currentMovement] || MOVEMENTS.PASSA_CALLE,
    getMovements: () => ({ ...MOVEMENTS }),
    isRunning: () => running,
  };
})();

// WOODEN WALLS 1798: SIGNAL & SILENCE — COMPLETE 1:1 HISTORICAL GRAND FLEET EDITION (v10)
// Historical 1798 Fleet Scaling: 3 Ships of the Line in Ch. I -> Reinforced Convoy & Alexandria ->
// FULL 14-SHIP ROYAL NAVY ("BAND OF BROTHERS") vs. 17-SHIP FRENCH LINE AT ABOUKIR BAY -> VILLENEUVE'S 4-SHIP REAR!
window.WW = window.WW || {};

WW.CampaignData = (function () {
  const SAVE_KEY = "ww1798_grand_fleet_campaign_v10";

  // Historical Royal Navy Divisional Pennants (Keeps iPhone/iPad Two-Thumb HUD Razor-Clean!)
  const DIVISIONS = {
    FLAG:   { id: "FLAG",   name: "Flagship",      short: "Vanguard", color: "#f2cf83", leaderIds: ["vanguard"] },
    VAN:    { id: "VAN",    name: "Inshore Van",   short: "Van Div",  color: "#ffaa44", leaderIds: ["goliath", "orion", "zealous", "audacious", "theseus"] },
    CENTER: { id: "CENTER", name: "Seaward Line",  short: "Seaward",  color: "#d98c5f", leaderIds: ["minotaur", "defence", "bellerophon", "majestic", "leander", "swiftsure", "alexander", "culloden"] },
    SCOUT:  { id: "SCOUT",  name: "Scout & Fire",  short: "Mutine",   color: "#58c7bc", leaderIds: ["mutine", "vulcan"] },
  };

  // Full 15-Ship Royal Navy 1798 Mediterranean "Band of Brothers" Roster
  const UK_ROSTER = {
    vanguard:    { id: "vanguard",    name: "HMS Vanguard",    shortName: "Vanguard",    shortRole: "FLAG 74",       captainName: "Rear-Adm. Nelson & Capt. Edward Berry", division: "FLAG",   isFlagship: true,  guns: 74, scale: 1.00, oakArmor: 1.18, mass: 8.2, inertia: 4.0, rudderTorque: 0.056, maxSpeed: 6.6, baseReload: 10.6, hullSprite: "hull_uk_74",   pendantColor: "#f2cf83" },
    goliath:     { id: "goliath",     name: "HMS Goliath",     shortName: "Goliath",     shortRole: "VAN LEAD 74",   captainName: "Capt. Thomas Foley",                    division: "VAN",    isFlagship: false, guns: 74, scale: 0.99, oakArmor: 1.15, mass: 8.3, inertia: 4.0, rudderTorque: 0.055, maxSpeed: 6.6, baseReload: 10.8, hullSprite: "hull_uk_74",   pendantColor: "#ffaa44" },
    zealous:     { id: "zealous",     name: "HMS Zealous",     shortName: "Zealous",     shortRole: "VAN 74",        captainName: "Capt. Samuel Hood",                     division: "VAN",    isFlagship: false, guns: 74, scale: 0.98, oakArmor: 1.14, mass: 8.3, inertia: 4.1, rudderTorque: 0.054, maxSpeed: 6.5, baseReload: 10.9, hullSprite: "hull_uk_74",   pendantColor: "#ffaa44" },
    orion:       { id: "orion",       name: "HMS Orion",       shortName: "Orion",       shortRole: "VAN 74",        captainName: "Capt. Sir James Saumarez",              division: "VAN",    isFlagship: false, guns: 74, scale: 0.99, oakArmor: 1.15, mass: 8.4, inertia: 4.1, rudderTorque: 0.054, maxSpeed: 6.5, baseReload: 10.8, hullSprite: "hull_uk_74",   pendantColor: "#ffaa44" },
    audacious:   { id: "audacious",   name: "HMS Audacious",   shortName: "Audacious",   shortRole: "VAN 74",        captainName: "Capt. Davidge Gould",                   division: "VAN",    isFlagship: false, guns: 74, scale: 0.98, oakArmor: 1.12, mass: 8.4, inertia: 4.1, rudderTorque: 0.053, maxSpeed: 6.4, baseReload: 11.2, hullSprite: "hull_uk_74",   pendantColor: "#ffaa44" },
    theseus:     { id: "theseus",     name: "HMS Theseus",     shortName: "Theseus",     shortRole: "VAN 74",        captainName: "Capt. Ralph Willett Miller",            division: "VAN",    isFlagship: false, guns: 74, scale: 0.99, oakArmor: 1.14, mass: 8.3, inertia: 4.0, rudderTorque: 0.055, maxSpeed: 6.5, baseReload: 10.9, hullSprite: "hull_uk_74",   pendantColor: "#ffaa44" },
    minotaur:    { id: "minotaur",    name: "HMS Minotaur",    shortName: "Minotaur",    shortRole: "CENTER 74",     captainName: "Capt. Thomas Louis",                    division: "CENTER", isFlagship: false, guns: 74, scale: 0.99, oakArmor: 1.15, mass: 8.4, inertia: 4.1, rudderTorque: 0.054, maxSpeed: 6.5, baseReload: 11.0, hullSprite: "hull_uk_74",   pendantColor: "#d98c5f" },
    defence:     { id: "defence",     name: "HMS Defence",     shortName: "Defence",     shortRole: "CENTER 74",     captainName: "Capt. John Peyton",                     division: "CENTER", isFlagship: false, guns: 74, scale: 0.98, oakArmor: 1.12, mass: 8.4, inertia: 4.1, rudderTorque: 0.053, maxSpeed: 6.4, baseReload: 11.2, hullSprite: "hull_uk_74",   pendantColor: "#d98c5f" },
    bellerophon: { id: "bellerophon", name: "HMS Bellerophon", shortName: "Bellerophon", shortRole: "CENTER 74",     captainName: "Capt. Henry D'Esterre Darby",           division: "CENTER", isFlagship: false, guns: 74, scale: 0.99, oakArmor: 1.14, mass: 8.4, inertia: 4.1, rudderTorque: 0.054, maxSpeed: 6.4, baseReload: 11.1, hullSprite: "hull_uk_74",   pendantColor: "#d98c5f" },
    majestic:    { id: "majestic",    name: "HMS Majestic",    shortName: "Majestic",    shortRole: "CENTER 74",     captainName: "Capt. George Blagdon Westcott",         division: "CENTER", isFlagship: false, guns: 74, scale: 0.98, oakArmor: 1.13, mass: 8.4, inertia: 4.1, rudderTorque: 0.053, maxSpeed: 6.4, baseReload: 11.2, hullSprite: "hull_uk_74",   pendantColor: "#d98c5f" },
    leander:     { id: "leander",     name: "HMS Leander (50)",shortName: "Leander",     shortRole: "FOURTH-RATE 50",captainName: "Capt. Thomas Boulden Thompson",         division: "CENTER", isFlagship: false, guns: 50, scale: 0.90, oakArmor: 0.96, mass: 6.8, inertia: 3.2, rudderTorque: 0.064, maxSpeed: 7.1, baseReload: 9.8,  hullSprite: "hull_uk_74",   pendantColor: "#d98c5f" },
    culloden:    { id: "culloden",    name: "HMS Culloden",    shortName: "Culloden",    shortRole: "REAR 74",       captainName: "Capt. Thomas Troubridge",               division: "CENTER", isFlagship: false, guns: 74, scale: 0.99, oakArmor: 1.15, mass: 8.4, inertia: 4.1, rudderTorque: 0.054, maxSpeed: 6.5, baseReload: 10.9, hullSprite: "hull_uk_74",   pendantColor: "#d98c5f" },
    alexander:   { id: "alexander",   name: "HMS Alexander",   shortName: "Alexander",   shortRole: "RESERVE 74",    captainName: "Capt. Alexander John Ball",             division: "CENTER", isFlagship: false, guns: 74, scale: 0.98, oakArmor: 1.14, mass: 8.4, inertia: 4.1, rudderTorque: 0.054, maxSpeed: 6.5, baseReload: 11.0, hullSprite: "hull_uk_74",   pendantColor: "#d98c5f" },
    swiftsure:   { id: "swiftsure",   name: "HMS Swiftsure",   shortName: "Swiftsure",   shortRole: "RESERVE 74",    captainName: "Capt. Benjamin Hallowell",              division: "CENTER", isFlagship: false, guns: 74, scale: 0.99, oakArmor: 1.15, mass: 8.3, inertia: 4.0, rudderTorque: 0.055, maxSpeed: 6.6, baseReload: 10.9, hullSprite: "hull_uk_74",   pendantColor: "#d98c5f" },
    mutine:      { id: "mutine",      name: "HMS Mutine",      shortName: "Mutine",      shortRole: "BRIG-SLOOP 16", captainName: "Lt. Thomas Bladen Capel",               division: "SCOUT",  isScout: true,     guns: 16, scale: 0.78, oakArmor: 0.72, mass: 4.9, inertia: 2.2, rudderTorque: 0.080, maxSpeed: 8.5, baseReload: 8.4,  hullSprite: "hull_frigate", pendantColor: "#58c7bc" },
  };

  // Lord Howe's 1798 Admiralty Night Signal Book (Divisional Grand-Fleet Doctrine!)
  const NIGHT_SIGNALS = {
    14: {
      num: "14",
      name: "Form Line Ahead",
      short: "Line Ahead",
      colors: ["#fff3cf", "#ffe29e", "#fff3cf"],
      desc: "All divisions form disciplined Line Ahead columns; Mutine screens the van.",
      vanOrder: "LINE_AHEAD",
      centerOrder: "LINE_AHEAD",
      mutineOrder: "SCREEN_VAN",
    },
    22: {
      num: "22",
      name: "Double Inshore (Van)",
      short: "Double Inshore",
      colors: ["#ffe29e", "#fff8e6", "#ffb85c", "#ffe29e"],
      desc: "Foley's Inshore Van Division threads the 3½-fathom inshore passage to double the French line while Seaward Division engages outside!",
      vanOrder: "DOUBLE_INSHORE",
      centerOrder: "SEAWARD_PASS",
    },
    31: {
      num: "31",
      name: "Scout & Triangulate",
      short: "Scout Flank",
      colors: ["#fff6de", "#9fd8e6"],
      desc: "Brig HMS Mutine sweeps wide to sound shoals and cross-triangulate French bells.",
      mutineOrder: "SCOUT_TRIANGULATE",
    },
    48: {
      num: "48",
      name: "Anchor Abreast Enemy",
      short: "Anchor Fleet",
      colors: ["#ffcf75", "#ff9d47", "#ffcf75"],
      desc: "Divisions drop stern anchors automatically as each 74 draws abreast of an unengaged French ship (or cut cables if already anchored).",
      vanOrder: "TOGGLE_DIV_ANCHOR",
      centerOrder: "TOGGLE_DIV_ANCHOR",
    },
    16: {
      num: "16",
      name: "Engage More Closely",
      short: "Close Action",
      colors: ["#fff8e8", "#ffd47e", "#ff9442", "#fff8e8"],
      desc: "Lights battle lanterns & horizontal recognition lights across all 74s; fleet presses closely at will.",
      fleetOrder: "CLOSE_ACTION",
      mutineOrder: "HARASS_FLANK",
    },
    0: {
      num: "00",
      name: "Douse All Lights",
      short: "Strict Silence",
      colors: ["#7fb2cc", "#2d4c5e"],
      desc: "Every ship hoods stern lanterns and holds fire upon reading the shutter signal.",
      fleetOrder: "SILENT",
    },
  };

  // 4 Historical 1798 Shot Types
  const AMMO_TYPES = {
    ROUND:  { id: "ROUND",  name: "Round Shot",     short: "Round",  key: "1", reloadMult: 1.00, rangeMult: 1.00, penMult: 1.00, hullMult: 1.00, rigMult: 1.00, crewMult: 1.00, pelletsMult: 1.0 },
    DOUBLE: { id: "DOUBLE", name: "Double-Shotted", short: "Double", key: "2", reloadMult: 1.38, rangeMult: 0.60, penMult: 1.30, hullMult: 1.85, rigMult: 0.85, crewMult: 1.30, pelletsMult: 1.35 },
    CHAIN:  { id: "CHAIN",  name: "Chain Shot",     short: "Chain",  key: "3", reloadMult: 1.14, rangeMult: 0.82, penMult: 0.72, hullMult: 0.30, rigMult: 2.95, crewMult: 0.55, pelletsMult: 0.9 },
    GRAPE:  { id: "GRAPE",  name: "Grape Shot",     short: "Grape",  key: "4", reloadMult: 1.06, rangeMult: 0.58, penMult: 0.58, hullMult: 0.22, rigMult: 0.65, crewMult: 2.85, pelletsMult: 1.45 },
  };

  const CANVAS_STATES = [
    { id: "HEAVE_TO", name: "Heave To",          short: "Heave To", sail: 0.06, ktsHint: "Back Sails" },
    { id: "EASY",     name: "Easy Topsails",     short: "Easy",     sail: 0.42, ktsHint: "~2.6 kt" },
    { id: "BATTLE",   name: "Fighting Topsails", short: "Battle",   sail: 0.68, ktsHint: "~4.5 kt" },
    { id: "FULL",     name: "Full Press",        short: "Full",     sail: 0.96, ktsHint: "~6.4 kt" },
  ];

  // THE 5 COMPLETE HISTORICAL CHAPTERS (Escalating 1:1 from Nelson's 3-74 Detached Squadron to the 31-Ship Battle of the Nile!)
  // OPTIONAL INTERACTIVE TUTORIAL (CHAPTER 0: GIBRALTAR NIGHT SEA TRIALS — Isolated from Campaign Save!)
  const SEA_TRIALS_CHAPTER = {
    id: 0,
    isTutorial: true,
    roman: "Sea Trials",
    title: "Quarterdeck Gunnery & Seamanship",
    date: "14 May 1798 • 21:30 Hours",
    location: "Bay of Gibraltar — Royal Navy Practice Roadstead",
    mapPos: { x: 8, y: 36 },
    worldHalfW: 1650,
    worldHalfH: 1050,
    defaultZoom: 0.62,
    rival: "Moored Target Hulk L'Épreuve & Practice Brig La Cible",
    objectiveText: "Optional interactive walkthrough of the Brass Binnacle, Sail Telegraph, Broadside Lanyards, Stern Anchor, Night Signals, and 1798 Chart.",
    briefing: "A calm moonlit evening in Gibraltar Bay before sailing into the Mediterranean storm. Step through seven quick, hands-on lessons at your own pace—skip any step or exit whenever you are ready.",
    windAngle: 0.10,
    windKts: 14.0,
    rewardTimber: 0,
    rewardAnchors: 0,
    startSignalMode: "LINE",
    hasFireship: false,
    reefs: [
      { name: "Europa Point Shoal", x: 340, y: 460, rx: 380, ry: 135, angle: -0.14 },
      { name: "Algeciras Bank", x: -460, y: -490, rx: 300, ry: 125, angle: 0.22 },
    ],
    fort: null,
    ukDeployment: [
      { id: "vanguard", x: -740, y: 10,   angle: 0.02 },
      { id: "orion",    x: -975, y: 24,   angle: 0.02 },
      { id: "mutine",   x: -640, y: -200, angle: 0.04 },
    ],
    enemies: [
      {
        id: "epreuve", name: "L'Épreuve (Target Hulk)", shortRole: "MOORED HULK (0)", anchored: true, isTargetHulk: true,
        hullSprite: "hull_frigate", scale: 0.90, guns: 12, oakArmor: 0.70, maxSpeed: 0,
        mass: 6.0, inertia: 3.0, rudderTorque: 0.05, x: -340, y: 185, angle: 3.06,
        aiRole: "ANCHORED_LINE",
      },
      {
        id: "cible", name: "La Cible (Practice Brig)", shortRole: "PRACTICE BRIG (12)", isPriorityTarget: true, isScout: true,
        hullSprite: "hull_fireship", scale: 0.82, guns: 12, oakArmor: 0.62, maxSpeed: 5.2,
        mass: 4.6, inertia: 2.1, rudderTorque: 0.072, x: 240, y: -55, angle: Math.PI - 0.15,
        patrolPts: [{ x: 40, y: -60 }, { x: 320, y: 40 }, { x: 160, y: -140 }],
        aiRole: "STALKER", baseReload: 18.0,
      },
    ],
    openingCodec: [
      { speaker: "bowen", text: "Welcome aboard HMS Vanguard, Admiral! Follow the glowing gold ring on each instrument—or skip and exit Sea Trials whenever you wish." },
    ],
  };

  const CHAPTERS = [
    // =========================================================================
    // CHAPTER I: 21 MAY 1798 — NELSON'S HISTORICAL 3-SHIP DETACHED SQUADRON
    // (Vanguard 74, Orion 74, Alexander 74 + Mutine 16 vs. 3 French Raiders)
    // =========================================================================
    {
      id: 1,
      roman: "Chapter I",
      title: "The Blind Gale",
      date: "21 May 1798 • 23:10 Hours",
      location: "Gulf of Lion — Sardinian Approaches",
      mapPos: { x: 17, y: 26 },
      worldHalfW: 1850,
      worldHalfH: 1150,
      defaultZoom: 0.56,
      rival: "Capitaine Armand de Kerguelen (La Junon, 40) & Toulon Picket Division",
      objectiveText: "Lead Nelson's original 3-ship detached 74 squadron (Vanguard, Orion, Alexander) & Mutine to hunt down Kerguelen's night raiders.",
      briefing: "May 1798: Rear-Admiral Nelson enters the Mediterranean with his historical detached vanguard of three 74-gun ships—HMS Vanguard, HMS Orion, and HMS Alexander—before Troubridge's ten-ship reinforcement arrives in June. A fierce Mistral gale off Sardinia has scattered your frigates, leaving only 16-gun brig Mutine as your eyes against three stalking French raiders.",
      windAngle: 0.48,
      windKts: 18.5,
      rewardTimber: 20,
      rewardAnchors: 1,
      startSignalMode: "SILENT",
      hasFireship: false,
      reefs: [
        { name: "Asinara Shoal", x: 180, y: 410, rx: 420, ry: 155, angle: -0.26 },
        { name: "Capo Testa Rocks", x: -420, y: -480, rx: 330, ry: 145, angle: 0.30 },
      ],
      fort: null,
      ukDeployment: [
        { id: "vanguard",  x: -860,  y: 40,   angle: -0.08 },
        { id: "orion",     x: -1085, y: 58,   angle: -0.08 },
        { id: "alexander", x: -1310, y: 76,   angle: -0.08 },
        { id: "mutine",    x: -720,  y: -210, angle: -0.05 },
      ],
      enemies: [
        {
          id: "junon", name: "La Junon", shortRole: "KERGUELEN (40)", isFlagship: true, isScout: true,
          hullSprite: "hull_frigate", scale: 0.88, guns: 40, oakArmor: 0.80, maxSpeed: 8.3,
          mass: 5.5, inertia: 2.4, rudderTorque: 0.076, x: 90, y: -90, angle: Math.PI - 0.35,
          patrolPts: [{ x: -180, y: -150 }, { x: 240, y: -260 }, { x: 120, y: 70 }],
          aiRole: "STALKER",
        },
        {
          id: "justice_c1", name: "La Justice", shortRole: "FRENCH FRIGATE (40)", isScout: true,
          hullSprite: "hull_frigate", scale: 0.84, guns: 40, oakArmor: 0.76, maxSpeed: 8.1,
          mass: 5.3, inertia: 2.3, rudderTorque: 0.075, x: 420, y: 120, angle: Math.PI + 0.25,
          patrolPts: [{ x: 460, y: -60 }, { x: 180, y: 120 }, { x: 520, y: 190 }],
          aiRole: "STALKER",
        },
        {
          id: "corcyre", name: "La Badine", shortRole: "PICKET CORVETTE (24)", isScout: true,
          hullSprite: "hull_frigate", scale: 0.78, guns: 24, oakArmor: 0.68, maxSpeed: 8.4,
          mass: 4.7, inertia: 2.1, rudderTorque: 0.078, x: 260, y: -290, angle: Math.PI - 0.15,
          patrolPts: [{ x: 60, y: -280 }, { x: 460, y: -240 }, { x: 240, y: -120 }],
          aiRole: "STALKER",
        },
      ],
      openingCodec: [
        { speaker: "bowen", text: "Mistral blowing eighteen knots, Admiral. Vanguard leads the deck; Orion holds our Van Pennant [F2] and Capt. Ball in Alexander holds our Seaward Line [F3], with Mutine [F4] out on our weather bow." },
        { speaker: "hardy", text: "Tap any Divisional Pennant to relay Binnacle or Lanyard orders to that division's lead ship—or tap any individual hull on the water to command her personally." },
      ],
    },

    // =========================================================================
    // CHAPTER II: 22 JUNE 1798 — REINFORCED SQUADRON CROSSES BONAPARTE'S ARMADA
    // (6 Royal Navy Warships vs. 7-Ship French Convoy Wing off Crete)
    // =========================================================================
    {
      id: 2,
      roman: "Chapter II",
      title: "Two Ghosts off Crete",
      date: "22 June 1798 • 01:15 Hours",
      location: "Cretan Sea — The Midnight Crossing",
      mapPos: { x: 64, y: 61 },
      worldHalfW: 2200,
      worldHalfH: 1350,
      defaultZoom: 0.50,
      rival: "Chef de Division Perrée (La Diane, 36), Escort Screen & Dispatch Brig Le Mercure",
      objectiveText: "Cripple dispatch brig Le Mercure with Chain Shot [3] and BOARD her [B] for the French Night Cipher before she escapes east!",
      briefing: "Troubridge's reinforcements have joined us! On the fog-shrouded night of June 22 off Cape Matapan and Crete, our advance divisions brush straight through the outer wing of Bonaparte's 400-ship invasion convoy. Intercept dispatch brig Le Mercure with Chain Shot and board her [B] to crack the French Night Cipher—while fending off Perrée's escort screen.",
      windAngle: 0.26,
      windKts: 12.5,
      rewardTimber: 25,
      rewardAnchors: 1,
      requiresBoardingCipher: true,
      startSignalMode: "SILENT",
      hasFireship: false,
      reefs: [
        { name: "Gavdos Bank", x: 380, y: 620, rx: 480, ry: 165, angle: -0.14 },
        { name: "Suda Shelf", x: -380, y: -640, rx: 390, ry: 155, angle: 0.20 },
      ],
      fort: null,
      ukDeployment: [
        { id: "vanguard",  x: -1020, y: 120,  angle: -0.14 },
        { id: "goliath",   x: -940,  y: -70,  angle: -0.12 },
        { id: "zealous",   x: -1165, y: -45,  angle: -0.12 },
        { id: "orion",     x: -1390, y: -20,  angle: -0.12 },
        { id: "minotaur",  x: -1245, y: 152,  angle: -0.14 },
        { id: "mutine",    x: -760,  y: -240, angle: -0.08 },
      ],
      enemies: [
        {
          id: "mercure", name: "Le Mercure (Dispatch)", shortRole: "CIPHER BRIG (18)", isPriorityTarget: true, isConvoyEscape: true, isScout: true,
          hullSprite: "hull_fireship", scale: 0.80, guns: 18, oakArmor: 0.64, maxSpeed: 5.4,
          mass: 4.5, inertia: 2.0, rudderTorque: 0.072, x: -120, y: 25, angle: 0.08,
          patrolPts: [{ x: 420, y: 55 }, { x: 1180, y: 90 }, { x: 2040, y: 60 }],
          aiRole: "CONVOY",
        },
        {
          id: "transport_1", name: "L'Égyptienne (Flûte)", shortRole: "TROOP TRANSPORT (20)", isScout: true,
          hullSprite: "hull_fireship", scale: 0.86, guns: 20, oakArmor: 0.72, maxSpeed: 5.0,
          mass: 5.4, inertia: 2.5, rudderTorque: 0.062, x: 180, y: 110, angle: 0.08,
          patrolPts: [{ x: 740, y: 125 }, { x: 1480, y: 140 }, { x: 1900, y: 110 }],
          aiRole: "CONVOY",
        },
        {
          id: "transport_2", name: "La Durance (Flûte)", shortRole: "TROOP TRANSPORT (20)", isScout: true,
          hullSprite: "hull_fireship", scale: 0.86, guns: 20, oakArmor: 0.72, maxSpeed: 4.9,
          mass: 5.4, inertia: 2.5, rudderTorque: 0.062, x: 40, y: -95, angle: 0.10,
          patrolPts: [{ x: 640, y: -80 }, { x: 1380, y: -65 }, { x: 1860, y: -85 }],
          aiRole: "CONVOY",
        },
        {
          id: "diane_c2", name: "La Diane", shortRole: "PERRÉE ESCORT (36)", isFlagship: true, isScout: true,
          hullSprite: "hull_frigate", scale: 0.86, guns: 36, oakArmor: 0.76, maxSpeed: 8.2,
          mass: 5.2, inertia: 2.3, rudderTorque: 0.076, x: -60, y: -220, angle: 0.15,
          patrolPts: [{ x: 260, y: -190 }, { x: 860, y: -140 }, { x: 40, y: -130 }],
          aiRole: "ESCORT",
        },
        {
          id: "artemise_c2", name: "L'Artémise", shortRole: "ESCORT FRIGATE (36)", isScout: true,
          hullSprite: "hull_frigate", scale: 0.84, guns: 36, oakArmor: 0.75, maxSpeed: 8.0,
          mass: 5.2, inertia: 2.3, rudderTorque: 0.074, x: 260, y: 245, angle: 0.08,
          patrolPts: [{ x: 740, y: 230 }, { x: 280, y: 190 }, { x: 1080, y: 200 }],
          aiRole: "ESCORT",
        },
        {
          id: "alceste_c2", name: "L'Alceste", shortRole: "ESCORT FRIGATE (36)", isScout: true,
          hullSprite: "hull_frigate", scale: 0.85, guns: 36, oakArmor: 0.78, maxSpeed: 8.0,
          mass: 5.3, inertia: 2.3, rudderTorque: 0.074, x: 460, y: -180, angle: 2.95,
          patrolPts: [{ x: 140, y: -160 }, { x: 680, y: -210 }, { x: 420, y: -30 }],
          aiRole: "ESCORT",
        },
        {
          id: "courageuse", name: "La Courageuse", shortRole: "CONVOY FRIGATE (32)", isScout: true,
          hullSprite: "hull_frigate", scale: 0.82, guns: 32, oakArmor: 0.74, maxSpeed: 7.9,
          mass: 5.1, inertia: 2.2, rudderTorque: 0.075, x: 540, y: 180, angle: 3.02,
          patrolPts: [{ x: 220, y: 165 }, { x: 840, y: 205 }, { x: 520, y: 40 }],
          aiRole: "ESCORT",
        },
      ],
      openingCodec: [
        { speaker: "maturin", text: "Foley's Van Division—Goliath, Zealous, and Orion—sails to windward of us! Dispatch brig Le Mercure is fleeing east among the troop flûtes; cripple her rigging with Chain Shot [3] and board her [B]." },
        { speaker: "hardy", text: "Hoist False Colors [C] if you wish to close unchallenged—our divisions hold automatic fire under the Tricolor until you pull a lanyard." },
      ],
    },

    // =========================================================================
    // CHAPTER III: 29 JULY 1798 — ALEXANDRIA OUTER ROADSTEAD RECONNAISSANCE
    // (7 Royal Navy Warships vs. 6 French Roadstead Defenders + Pharos Battery)
    // =========================================================================
    {
      id: 3,
      roman: "Chapter III",
      title: "The Scorched Harbor",
      date: "29 July 1798 • 20:45 Hours",
      location: "Alexandria Approaches — Marabout Roadstead",
      mapPos: { x: 76, y: 78 },
      worldHalfW: 2300,
      worldHalfH: 1450,
      defaultZoom: 0.48,
      rival: "Contre-Amiral Perrée & Rear-Guard 64s Le Causse & Le Dubois",
      objectiveText: "Rehearse Nelson's divisional doubling & stern-anchor doctrine against Alexandria's outer guard squadron.",
      briefing: "Alexandria's inner harbor bristles with hundreds of empty French troop transports—yet Brueys's main battle fleet is gone! Anchored across the Marabout channel beneath the Pharos hot-shot battery lie the Venetian-built 64-gun ships Le Causse and Le Dubois with four escort frigates. Practice Signal 22 (Divisional Doubling) and Signal 48 (Divisional Stern Anchors) before Aboukir Bay.",
      windAngle: 0.34,
      windKts: 14.5,
      rewardTimber: 28,
      rewardAnchors: 1,
      startSignalMode: "SILENT",
      hasFireship: false,
      reefs: [
        { name: "Pharos Reef", x: 340, y: 540, rx: 620, ry: 185, angle: -0.16 },
        { name: "Marabout Shoal", x: -560, y: -560, rx: 360, ry: 150, angle: 0.25 },
      ],
      fort: { name: "Pharos Sea Battery", x: 1180, y: -540, islandRadius: 140, hp: 100, maxHp: 100, reload: 6.8, range: 620 },
      ukDeployment: [
        { id: "vanguard",    x: -1060, y: 95,   angle: -0.10 },
        { id: "goliath",     x: -920,  y: -55,  angle: -0.08 },
        { id: "zealous",     x: -1145, y: -35,  angle: -0.08 },
        { id: "orion",       x: -1370, y: -15,  angle: -0.08 },
        { id: "minotaur",    x: -1285, y: 118,  angle: -0.10 },
        { id: "bellerophon", x: -1510, y: 140,  angle: -0.10 },
        { id: "mutine",      x: -780,  y: -235, angle: -0.06 },
      ],
      enemies: [
        {
          id: "railleur", name: "Le Railleur", shortRole: "PICKET CORVETTE (24)", isScout: true,
          hullSprite: "hull_frigate", scale: 0.80, guns: 24, oakArmor: 0.70, maxSpeed: 8.4,
          mass: 4.8, inertia: 2.1, rudderTorque: 0.078, x: -220, y: -115, angle: Math.PI - 0.3,
          patrolPts: [{ x: -300, y: -170 }, { x: -140, y: 110 }, { x: 180, y: -210 }],
          aiRole: "SCOUT",
        },
        {
          id: "causse", name: "Le Causse (64)", shortRole: "ANCHORED GUARD (64)", isFlagship: true, anchored: true,
          hullSprite: "hull_uk_74", scale: 0.96, guns: 64, oakArmor: 1.15, maxSpeed: 6.1,
          mass: 8.2, inertia: 4.0, rudderTorque: 0.050, x: 180, y: 175, angle: 2.88,
          aiRole: "ANCHORED_LINE",
        },
        {
          id: "dubois", name: "Le Dubois (64)", shortRole: "ANCHORED GUARD (64)", anchored: true,
          hullSprite: "hull_uk_74", scale: 0.96, guns: 64, oakArmor: 1.14, maxSpeed: 6.1,
          mass: 8.2, inertia: 4.0, rudderTorque: 0.050, x: 460, y: 125, angle: 2.90,
          aiRole: "ANCHORED_LINE",
        },
        {
          id: "alceste", name: "L'Alceste", shortRole: "HEAVY FRIGATE (36)", anchored: false, isScout: true,
          hullSprite: "hull_frigate", scale: 0.88, guns: 36, oakArmor: 0.84, maxSpeed: 7.9,
          mass: 5.6, inertia: 2.5, rudderTorque: 0.070, x: 640, y: -165, angle: 2.95,
          patrolPts: [{ x: 420, y: -210 }, { x: 780, y: -90 }, { x: 320, y: -170 }],
          aiRole: "LINE_HUNTER",
        },
        {
          id: "leoben", name: "La Léoben", shortRole: "HARBOR FRIGATE (26)", anchored: false, isScout: true,
          hullSprite: "hull_frigate", scale: 0.82, guns: 26, oakArmor: 0.74, maxSpeed: 8.0,
          mass: 5.0, inertia: 2.2, rudderTorque: 0.075, x: 820, y: 35, angle: 3.00,
          patrolPts: [{ x: 640, y: -40 }, { x: 940, y: 95 }, { x: 580, y: 60 }],
          aiRole: "LINE_HUNTER",
        },
      ],
      openingCodec: [
        { speaker: "maturin", text: "Alexandria holds only transports—Brueys's thirteen Ships of the Line are anchored fifteen leagues east in Aboukir Bay! Smash this rear-guard before word reaches him." },
        { speaker: "bowen", text: "Hoist Signal 22 to send Foley's entire Van Division threading inside Le Causse and Le Dubois while Vanguard leads Minotaur and Bellerophon down their seaward side!" },
      ],
    },

    // =========================================================================
    // CHAPTER IV: 1 AUGUST 1798 — THE FULL 1:1 HISTORICAL BATTLE OF THE NILE!
    // 15 ROYAL NAVY VESSELS vs. 17 FRENCH MARINE NATIONALE VESSELS (32 SHIPS!)
    // Vast 6800 × 4200 Aboukir Bay • All 13 French Ships of the Line + 4 Frigates!
    // =========================================================================
    {
      id: 4,
      roman: "Chapter IV",
      title: "The Lantern of Aboukir",
      date: "1 August 1798 • 18:30 – 22:05 Hours",
      location: "Aboukir Bay — The Full 1:1 Battle of the Nile",
      mapPos: { x: 82, y: 76 },
      worldHalfW: 3400,
      worldHalfH: 2100,
      defaultZoom: 0.38,
      rival: "Vice-Amiral Brueys (13 Ships of the Line & 4 Frigates — Flagship L'Orient, 120)",
      objectiveText: "Command Nelson's full 14-ship 'Band of Brothers' to double Brueys's 13-ship anchored battle line and survive L'Orient's detonation!",
      briefing: "August 1, 1798: the complete historical Battle of the Nile. Stretched across two miles of Aboukir Reef lie all thirteen French Ships of the Line—from Le Guerrier in the van to towering 120-gun L'Orient in the center and Villeneuve's Le Guillaume Tell in the rear—screened by four frigates. Hoist Signal 22 so Capt. Foley leads Goliath, Zealous, Orion, Audacious, and Theseus inside the 3½-fathom inshore passage while Vanguard leads the Seaward Division outside. At nightfall, Swiftsure and Alexander will arrive from the west!",
      windAngle: 0.38,
      windKts: 15.5,
      rewardTimber: 45,
      rewardAnchors: 2,
      startSignalMode: "SILENT",
      hasFireship: false,
      cullodenShoalEvent: true,
      reefs: [
        { name: "Aboukir Reef", x: 680, y: 760, rx: 2050, ry: 285, angle: -0.075 },
        { name: "Culloden Spit (Bequier Shoal)", x: -1520, y: -720, rx: 460, ry: 175, angle: 0.24 },
      ],
      fort: { name: "Aboukir Island Battery", x: 2420, y: -880, islandRadius: 155, hp: 100, maxHp: 100, reload: 6.2, range: 660 },
      ukDeployment: [
        // FOLEY'S INSHORE VAN DIVISION (5 × 74s approaching the French Van!)
        { id: "goliath",     x: -1420, y: 210,  angle: -0.05 },
        { id: "zealous",     x: -1650, y: 222,  angle: -0.05 },
        { id: "orion",       x: -1880, y: 234,  angle: -0.05 },
        { id: "audacious",   x: -2110, y: 246,  angle: -0.05 },
        { id: "theseus",     x: -2340, y: 258,  angle: -0.05 },

        // NELSON'S SEAWARD CENTER DIVISION (Flagship Vanguard + 5 Warships + Culloden near the outer spit!)
        { id: "vanguard",    x: -1540, y: -20,  angle: -0.04 },
        { id: "minotaur",    x: -1770, y: -32,  angle: -0.04 },
        { id: "defence",     x: -2000, y: -44,  angle: -0.04 },
        { id: "bellerophon", x: -2230, y: -56,  angle: -0.04 },
        { id: "majestic",    x: -2460, y: -68,  angle: -0.04 },
        { id: "leander",     x: -2680, y: -80,  angle: -0.04 },
        // Historical detail: Troubridge's HMS Culloden cutting close to Bequier Shoal in the NW!
        { id: "culloden",    x: -1840, y: -480, angle: 0.14 },

        // NIGHT REINFORCEMENTS (Ball's Alexander & Hallowell's Swiftsure arriving from Alexandria reconnaissance at t=50s!)
        { id: "swiftsure",   x: -3180, y: -120, angle: 0.02, arriveAt: 48 },
        { id: "alexander",   x: -3360, y: 60,   angle: 0.02, arriveAt: 52 },

        // CAPEL'S 16-GUN BRIG-SLOOP HMS MUTINE
        { id: "mutine",      x: -1320, y: -320, angle: 0.04 },
      ],
      enemies: [
        // ALL 13 HISTORICAL FRENCH SHIPS OF THE LINE (Anchored Van-to-Rear along Aboukir Crescent!)
        { id: "guerrier",   name: "Le Guerrier",         shortRole: "VAN #1 (74)",           anchored: true, hullSprite: "hull_uk_74", scale: 0.98, guns: 74,  oakArmor: 1.12, maxSpeed: 6.2, mass: 8.6,  inertia: 4.2, rudderTorque: 0.050, x: -860, y: 351, angle: 2.94, aiRole: "ANCHORED_LINE", lineIdx: 1 },
        { id: "conquerant", name: "Le Conquérant",       shortRole: "VAN #2 (74)",           anchored: true, hullSprite: "hull_uk_74", scale: 0.98, guns: 74,  oakArmor: 1.08, maxSpeed: 6.1, mass: 8.5,  inertia: 4.2, rudderTorque: 0.050, x: -605, y: 298, angle: 2.95, aiRole: "ANCHORED_LINE", lineIdx: 2 },
        { id: "spartiate",  name: "Le Spartiate",        shortRole: "VAN #3 (74)",           anchored: true, hullSprite: "hull_uk_74", scale: 1.00, guns: 74,  oakArmor: 1.16, maxSpeed: 6.2, mass: 8.6,  inertia: 4.2, rudderTorque: 0.050, x: -350, y: 255, angle: 2.96, aiRole: "ANCHORED_LINE", lineIdx: 3 },
        { id: "aquilon",    name: "L'Aquilon",           shortRole: "VAN #4 (74)",           anchored: true, hullSprite: "hull_uk_74", scale: 0.99, guns: 74,  oakArmor: 1.14, maxSpeed: 6.2, mass: 8.6,  inertia: 4.2, rudderTorque: 0.050, x: -95,  y: 218, angle: 2.98, aiRole: "ANCHORED_LINE", lineIdx: 4 },
        { id: "peuple",     name: "Le Peuple Souverain", shortRole: "VAN #5 (74)",           anchored: true, hullSprite: "hull_uk_74", scale: 1.00, guns: 74,  oakArmor: 1.15, maxSpeed: 6.2, mass: 8.6,  inertia: 4.2, rudderTorque: 0.050, x: 160,  y: 187, angle: 3.00, aiRole: "ANCHORED_LINE", lineIdx: 5 },
        { id: "franklin",   name: "Le Franklin (80)",    shortRole: "BLANQUET #6 (80)",      anchored: true, hullSprite: "hull_fr_90", scale: 1.10, guns: 80,  oakArmor: 1.34, maxSpeed: 6.1, mass: 9.8,  inertia: 4.6, rudderTorque: 0.048, x: 415,  y: 162, angle: 3.02, aiRole: "ANCHORED_LINE", lineIdx: 6 },
        { id: "orient",     name: "L'Orient (120)",      shortRole: "BRUEYS FLAG #7 (120)",  anchored: true, isFlagship: true, isOrient: true, hullSprite: "hull_fr_90", scale: 1.24, guns: 120, oakArmor: 1.56, maxSpeed: 5.5, mass: 13.0, inertia: 6.0, rudderTorque: 0.042, x: 670,  y: 140, angle: 3.04, aiRole: "ANCHORED_LINE", lineIdx: 7 },
        { id: "tonnant",    name: "Le Tonnant (80)",     shortRole: "DUPETIT-THOUARS #8 (80)",anchored: true, hullSprite: "hull_fr_90", scale: 1.10, guns: 80,  oakArmor: 1.36, maxSpeed: 6.1, mass: 9.8,  inertia: 4.6, rudderTorque: 0.048, x: 925,  y: 124, angle: 3.06, aiRole: "ANCHORED_LINE", lineIdx: 8 },
        { id: "heureux",    name: "L'Heureux",           shortRole: "CENTER-REAR #9 (74)",   anchored: true, hullSprite: "hull_uk_74", scale: 0.98, guns: 74,  oakArmor: 1.12, maxSpeed: 6.2, mass: 8.6,  inertia: 4.2, rudderTorque: 0.050, x: 1180, y: 112, angle: 3.08, aiRole: "ANCHORED_LINE", lineIdx: 9 },
        { id: "mercure74",  name: "Le Mercure (74)",     shortRole: "REAR #10 (74)",         anchored: true, hullSprite: "hull_uk_74", scale: 0.98, guns: 74,  oakArmor: 1.12, maxSpeed: 6.2, mass: 8.6,  inertia: 4.2, rudderTorque: 0.050, x: 1435, y: 104, angle: 3.10, aiRole: "ANCHORED_LINE", lineIdx: 10 },
        { id: "guillaume",  name: "Le Guillaume Tell",   shortRole: "VILLENEUVE #11 (80)",   anchored: true, hullSprite: "hull_fr_90", scale: 1.14, guns: 80,  oakArmor: 1.44, maxSpeed: 6.1, mass: 10.6, inertia: 5.0, rudderTorque: 0.048, x: 1690, y: 103, angle: 3.12, aiRole: "ANCHORED_LINE", lineIdx: 11 },
        { id: "genereux",   name: "Le Généreux",         shortRole: "REAR #12 (74)",         anchored: true, hullSprite: "hull_uk_74", scale: 1.00, guns: 74,  oakArmor: 1.16, maxSpeed: 6.3, mass: 8.6,  inertia: 4.2, rudderTorque: 0.050, x: 1945, y: 108, angle: 3.13, aiRole: "ANCHORED_LINE", lineIdx: 12 },
        { id: "timoleon",   name: "Le Timoléon",         shortRole: "REAR #13 (74)",         anchored: true, hullSprite: "hull_uk_74", scale: 0.98, guns: 74,  oakArmor: 1.12, maxSpeed: 6.2, mass: 8.6,  inertia: 4.2, rudderTorque: 0.050, x: 2200, y: 122, angle: 3.14, aiRole: "ANCHORED_LINE", lineIdx: 13 },

        // ALL 4 HISTORICAL FRENCH FRIGATES (La Sérieuse, L'Artémise, La Diane, La Justice)
        {
          id: "diane", name: "La Diane (36)", shortRole: "OUTER PICKET (36)", isScout: true,
          hullSprite: "hull_frigate", scale: 0.82, guns: 36, oakArmor: 0.74, maxSpeed: 8.2,
          mass: 5.2, inertia: 2.3, rudderTorque: 0.075, x: -1080, y: -180, angle: Math.PI - 0.30,
          patrolPts: [{ x: -1150, y: -220 }, { x: -1020, y: 90 }, { x: -780, y: -280 }],
          aiRole: "SCOUT",
        },
        {
          id: "serieuse", name: "La Sérieuse (36)", shortRole: "INSHORE FRIGATE (36)", anchored: true, isScout: true,
          hullSprite: "hull_frigate", scale: 0.82, guns: 36, oakArmor: 0.74, maxSpeed: 8.0,
          mass: 5.1, inertia: 2.2, rudderTorque: 0.074, x: -470, y: 545, angle: 2.96,
          aiRole: "ANCHORED_LINE",
        },
        {
          id: "artemise", name: "L'Artémise (36)", shortRole: "INSHORE FRIGATE (36)", anchored: true, isScout: true,
          hullSprite: "hull_frigate", scale: 0.82, guns: 36, oakArmor: 0.74, maxSpeed: 8.0,
          mass: 5.1, inertia: 2.2, rudderTorque: 0.074, x: 540, y: 435, angle: 3.03,
          aiRole: "ANCHORED_LINE",
        },
        {
          id: "justice", name: "La Justice (40)", shortRole: "REAR FRIGATE (40)", anchored: false, isScout: true,
          hullSprite: "hull_frigate", scale: 0.84, guns: 40, oakArmor: 0.78, maxSpeed: 8.2,
          mass: 5.3, inertia: 2.3, rudderTorque: 0.075, x: 1820, y: 380, angle: 3.10,
          patrolPts: [{ x: 1580, y: 350 }, { x: 2050, y: 360 }, { x: 1820, y: -120 }],
          aiRole: "LINE_HUNTER",
        },
      ],
      openingCodec: [
        { speaker: "bowen", text: "All thirteen French Ships of the Line lie at anchor across two miles of Aboukir Reef! Hoist Signal 22 so Capt. Foley leads all five 74s of our Van Division inside their port quarter while Vanguard leads the Seaward Line outside!" },
        { speaker: "hardy", text: "Hoist Signal 48 when our divisions draw level with the French van so captains drop stern anchors ship-by-ship—and watch L'Orient (120) in the center! Swiftsure and Alexander are racing to join us after dark." },
      ],
    },

    // =========================================================================
    // CHAPTER V: 2 AUGUST 1798 — VILLENEUVE'S HISTORICAL 4-SHIP REAR BREAKOUT
    // (Le Guillaume Tell 80, Le Généreux 74, La Diane 40, La Justice 40 vs. Battered UK Division)
    // =========================================================================
    {
      id: 5,
      roman: "Chapter V",
      title: "The Ghost of Trafalgar",
      date: "2 August 1798 • 02:30 Hours",
      location: "Lee of Aboukir Bay — After the Detonation",
      mapPos: { x: 86, y: 78 },
      worldHalfW: 2400,
      worldHalfH: 1500,
      defaultZoom: 0.48,
      rival: "Contre-Amiral Villeneuve's Rear Division (Guillaume Tell 80, Généreux 74, Diane & Justice)",
      objectiveText: "Intercept Villeneuve's intact 4-ship French rear division before they break out of Aboukir Bay!",
      briefing: "L'Orient is ash on the tide and Brueys's van and center have struck—yet in the eastern lee, Contre-Amiral Pierre-Charles Villeneuve has cut cables with the intact French rear division: 80-gun Le Guillaume Tell, 74-gun Le Généreux, and heavy frigates La Diane and La Justice. Rally Samuel Hood's HMS Zealous alongside Vanguard, Orion, Swiftsure, Alexander, Mutine, and fire-brig Vulcan to seal the bay.",
      windAngle: 0.36,
      windKts: 15.0,
      rewardTimber: 40,
      rewardAnchors: 2,
      startSignalMode: "LINE",
      hasFireship: true,
      hasWreckage: true,
      reefs: [
        { name: "Aboukir Reef", x: 220, y: 520, rx: 620, ry: 195, angle: -0.16 },
        { name: "Bequier Shoal", x: -640, y: -600, rx: 340, ry: 145, angle: 0.24 },
      ],
      fort: { name: "Aboukir Island Battery", x: 1260, y: -560, islandRadius: 145, hp: 65, maxHp: 100, reload: 7.5, range: 620 },
      ukDeployment: [
        { id: "vanguard",  x: -820,  y: 40,   angle: -0.06 },
        { id: "zealous",   x: -580,  y: -95,  angle: -0.04 }, // Historically Samuel Hood's Zealous charged Villeneuve solo at dawn!
        { id: "orion",     x: -810,  y: -115, angle: -0.04 },
        { id: "swiftsure", x: -1045, y: 58,   angle: -0.06 },
        { id: "alexander", x: -1270, y: 76,   angle: -0.06 },
        { id: "mutine",    x: -660,  y: -260, angle: -0.02 },
      ],
      fireshipStart: { x: -1180, y: -160, angle: -0.04 },
      enemies: [
        {
          id: "guillaume", name: "Le Guillaume Tell", shortRole: "VILLENEUVE (80)", isFlagship: true, anchored: false,
          hullSprite: "hull_fr_90", scale: 1.16, guns: 80, oakArmor: 1.46, maxSpeed: 6.1,
          mass: 10.8, inertia: 5.0, rudderTorque: 0.048, x: 640, y: 75, angle: 2.95,
          patrolPts: [{ x: 260, y: -110 }, { x: 740, y: 120 }, { x: 120, y: -200 }],
          aiRole: "NEMESIS",
        },
        {
          id: "genereux", name: "Le Généreux", shortRole: "LEJOILLE (74)", anchored: false,
          hullSprite: "hull_uk_74", scale: 1.00, guns: 74, oakArmor: 1.18, maxSpeed: 6.4,
          mass: 8.5, inertia: 4.1, rudderTorque: 0.052, x: 460, y: -155, angle: 3.05,
          patrolPts: [{ x: 90, y: -210 }, { x: 560, y: -160 }, { x: 200, y: -30 }],
          aiRole: "LINE_HUNTER",
        },
        {
          id: "diane_c5", name: "La Diane", shortRole: "DECRÈS REAR (40)", anchored: false, isScout: true,
          hullSprite: "hull_frigate", scale: 0.85, guns: 40, oakArmor: 0.78, maxSpeed: 8.2,
          mass: 5.3, inertia: 2.3, rudderTorque: 0.075, x: 780, y: -230, angle: 3.00,
          patrolPts: [{ x: 320, y: -260 }, { x: 820, y: -190 }, { x: 420, y: -90 }],
          aiRole: "LINE_HUNTER",
        },
        {
          id: "justice_c5", name: "La Justice", shortRole: "VILLENEUVE SCREEN (40)", anchored: false, isScout: true,
          hullSprite: "hull_frigate", scale: 0.84, guns: 40, oakArmor: 0.78, maxSpeed: 8.1,
          mass: 5.3, inertia: 2.3, rudderTorque: 0.075, x: 840, y: 235, angle: 2.90,
          patrolPts: [{ x: 380, y: 195 }, { x: 880, y: 240 }, { x: 520, y: 40 }],
          aiRole: "LINE_HUNTER",
        },
      ],
      openingCodec: [
        { speaker: "villeneuve", text: "L'Orient is ash on the tide, Admiral. Brueys is dead—and I will not die swinging on hemp. Guillaume Tell, Généreux, Diane, Justice—make all sail and cut through the English line!" },
        { speaker: "hardy", text: "Capt. Hood in Zealous is already charging their van! Lead our divisions to seal the eastern channel—and unleash fire-brig Vulcan [V] when Villeneuve commits." },
      ],
    },
  ];

  function createFreshFleetMap() {
    const map = {};
    Object.keys(UK_ROSTER).forEach((id) => {
      map[id] = { hull: 100, rigging: 100, crew: 100, anchorsLeft: 2, lost: false };
    });
    return map;
  }

  function createFreshCampaign() {
    return {
      currentChapter: 1,
      unlockedChapter: 1,
      completedChapters: [],
      timber: 40,
      spareAnchors: 2,
      cipherUnlocked: false,
      infamy: false,
      duetAvailable: true,
      duetPlayedForChapter: 0,
      totalShots: 0,
      totalRakes: 0,
      totalCasualties: 0,
      fallenArchive: [],
      fleet: createFreshFleetMap(),
    };
  }

  let progress = loadProgress();

  function loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.fleet && parsed.fleet.vanguard) {
          const base = createFreshCampaign();
          const mergedFleet = { ...base.fleet };
          Object.keys(base.fleet).forEach((id) => {
            if (parsed.fleet[id]) mergedFleet[id] = { ...base.fleet[id], ...parsed.fleet[id] };
          });
          return { ...base, ...parsed, fleet: mergedFleet };
        }
      }
    } catch (e) {}
    return createFreshCampaign();
  }

  function saveProgress() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch (e) {}
  }

  function resetCampaign() {
    progress = createFreshCampaign();
    saveProgress();
    return progress;
  }

  function getChapter(id) {
    if (id === 0) return SEA_TRIALS_CHAPTER;
    return CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
  }

  function recordChapterOutcome(chapterId, result, ukShips) {
    if (chapterId === 0) return progress; // Sea Trials never modifies campaign progress!
    const ch = getChapter(chapterId);
    progress.totalShots += result.shots || 0;
    progress.totalRakes += result.rakes || 0;
    progress.totalCasualties += result.casualties || 0;
    if (result.infamy) progress.infamy = true;
    if (result.cipherCaptured) progress.cipherUnlocked = true;

    (result.fallen || []).forEach((entry) => {
      const tagged = `[${ch.roman}] ${entry}`;
      if (!progress.fallenArchive.includes(tagged)) {
        progress.fallenArchive.push(tagged);
      }
    });

    if (result.victory) {
      const firstClear = !progress.completedChapters.includes(chapterId);
      const isFrontier = firstClear || chapterId >= progress.currentChapter;
      if (firstClear) {
        progress.completedChapters.push(chapterId);
      }
      progress.unlockedChapter = Math.max(progress.unlockedChapter, Math.min(5, chapterId + 1));
      progress.currentChapter = Math.max(progress.currentChapter, Math.min(5, chapterId + 1));
      progress.duetAvailable = true;

      if (firstClear) {
        progress.timber += ch.rewardTimber + (result.prizesBoarded || 0) * 14;
        progress.spareAnchors += ch.rewardAnchors + (result.prizesBoarded > 0 ? 1 : 0);
      } else if (result.prizesBoarded > 0 && isFrontier) {
        progress.timber += (result.prizesBoarded || 0) * 8;
      }

      if (isFrontier) {
        ukShips.forEach((s) => {
          if (!progress.fleet[s.id]) return;
          if (s.sunk) {
            progress.fleet[s.id] = { hull: 0, rigging: 0, crew: 0, anchorsLeft: 0, lost: true };
          } else {
            progress.fleet[s.id] = {
              hull: Math.max(20, Math.round(s.hull)),
              rigging: Math.max(24, Math.round(s.rigging)),
              crew: Math.max(32, Math.round(s.crew)),
              anchorsLeft: Math.max(0, Math.min(2, s.anchorsLeft)),
              lost: false,
            };
          }
        });
      }
    }
    saveProgress();
    return progress;
  }

  function repairShip(shipId) {
    const st = progress.fleet[shipId];
    if (!st || st.lost || progress.timber < 15) return false;
    if (st.hull >= 100 && st.rigging >= 100) return false;
    progress.timber -= 15;
    st.hull = Math.min(100, st.hull + 26);
    st.rigging = Math.min(100, st.rigging + 30);
    saveProgress();
    return true;
  }

  function restockAnchor(shipId) {
    const st = progress.fleet[shipId];
    if (!st || st.lost || progress.spareAnchors <= 0 || st.anchorsLeft >= 2) return false;
    progress.spareAnchors--;
    st.anchorsLeft++;
    saveProgress();
    return true;
  }

  function performCabinDuet() {
    if (progress.duetAvailable === false) return false;
    progress.duetAvailable = false;
    progress.duetPlayedForChapter = progress.currentChapter;
    Object.keys(progress.fleet).forEach((id) => {
      if (!progress.fleet[id].lost) {
        progress.fleet[id].crew = Math.min(100, progress.fleet[id].crew + 18);
      }
    });
    saveProgress();
    return true;
  }

  return {
    DIVISIONS,
    UK_ROSTER,
    CHAPTERS,
    NIGHT_SIGNALS,
    AMMO_TYPES,
    CANVAS_STATES,
    getProgress: () => progress,
    hasSavedProgress: () => progress.completedChapters.length > 0 || progress.totalShots > 0,
    getChapter,
    saveProgress,
    resetCampaign,
    recordChapterOutcome,
    repairShip,
    restockAnchor,
    performCabinDuet,
  };
})();

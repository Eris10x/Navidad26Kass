/* Two-Zone 3D Solid Mesh Christmas Scene:
   Zone 1 (left): Tall Green Tree with Pink Decor, 8 Gifts, Animated Train on Track
   Zone 2 (right): Decorated Christmas Table with Candles & Snow Globe on top
   Inside Globe: Couple (dark brown hair for her + pink scarf, winter beanie for him) + Kiss + 3D Heart */
(function (global) {
  'use strict';

  const M = Math3D;

  // Layout coordinates
  const FLOOR_Y = -1.0;
  const TREE_POS = [-1.42, FLOOR_Y, 0.0];
  const TRACK_R = 1.06;

  const TABLE_POS = [1.46, FLOOR_Y, 0.24];
  const TABLE_TOP_Y = -0.18;
  const GLOBE_BASE_Y = TABLE_TOP_Y + 0.045;
  const GLOBE_FLOOR_Y = GLOBE_BASE_Y + 0.25;
  const GLOBE_CENTER = [TABLE_POS[0], GLOBE_FLOOR_Y + 0.34, TABLE_POS[2]];
  const GLOBE_R = 0.62;

  const C = {
    floorWood: [78, 50, 36],
    floorSnow: [204, 218, 240],
    tableWood: [148, 86, 52],
    tableDark: [104, 58, 34],
    runnerPink: [255, 134, 188],
    runnerCream: [255, 240, 246],
    gold: [255, 214, 128],
    goldBright: [255, 244, 188],
    candleWax: [255, 238, 218],
    flame: [255, 212, 92],

    // Tree & pink decor
    bark: [112, 68, 42],
    pineDark: [18, 108, 52],
    pineMid: [34, 152, 76],
    pineBright: [58, 188, 98],
    snow: [236, 244, 255],
    pinkHot: [255, 68, 148],
    pinkPastel: [255, 168, 212],
    pinkGlow: [255, 118, 184],
    pearl: [255, 240, 248],
    starPink: [255, 138, 198],

    // Train
    rail: [198, 210, 228],
    trainRed: [218, 46, 86],
    trainDark: [56, 62, 78],
    trainGreen: [32, 144, 84],
    windowWarm: [255, 226, 132],

    // Glass dome
    glass: [212, 236, 255],

    // Couple colors (she has VERY DARK BROWN hair!)
    skinHer: [250, 206, 182],
    skinHim: [242, 194, 168],
    blush: [255, 136, 166],
    lips: [238, 72, 114],
    eyeDark: [22, 16, 18],
    eyeWhite: [255, 255, 255],
    hairHerDark: [44, 24, 18],     // Café muy oscuro
    hairHerShade: [30, 16, 12],    // Sombra espresso
    hairHim: [28, 26, 34],
    shirtWhite: [250, 250, 255],
    denim: [76, 132, 212],
    denimDark: [56, 98, 166],
    jacketBlack: [54, 58, 74],
    pantsDark: [62, 68, 86],
    beanieBlue: [76, 134, 224],
    beanieCuff: [250, 252, 255],
    scarfPink: [255, 108, 180],
    scarfWhite: [255, 244, 250],
    bootBrown: [118, 74, 48],

    // Heart
    heartCore: [255, 58, 132],
    heartRim: [255, 158, 204],
  };

  function buildStaticWorld() {
    const mb = new M.MeshBuilder();
    const rng = M.mulberry32(251224);

    // 1. Wide cozy floor / snowy rug uniting both the tree zone and the Christmas table
    mb.addCylinder([0.05, FLOOR_Y - 0.08, 0.1], [0.05, FLOOR_Y, 0.1], 3.35, 3.35, 56, (s) => {
      return s > 0.7 ? C.floorSnow : C.floorWood;
    }, { capEnd: true });
    // Soft plush circular rug beneath the tree & gifts
    mb.addCylinder([TREE_POS[0], FLOOR_Y, TREE_POS[2]], [TREE_POS[0], FLOOR_Y + 0.015, TREE_POS[2]], 1.48, 1.48, 48, C.runnerCream, { capEnd: true });
    mb.addCylinder([TREE_POS[0], FLOOR_Y + 0.002, TREE_POS[2]], [TREE_POS[0], FLOOR_Y + 0.018, TREE_POS[2]], 1.32, 1.32, 48, [188, 66, 114], { capEnd: true });

    // 2. === ZONE 1: TALL GREEN CHRISTMAS TREE WITH PINK DECORATIONS ===
    const tx = TREE_POS[0];
    const tz = TREE_POS[2];
    mb.addCylinder([tx, FLOOR_Y, tz], [tx, FLOOR_Y + 0.36, tz], 0.14, 0.1, 16, C.bark, { capEnd: true });

    const tiers = [
      { y0: FLOOR_Y + 0.30, y1: FLOOR_Y + 1.02, r0: 0.88, r1: 0.28 },
      { y0: FLOOR_Y + 0.78, y1: FLOOR_Y + 1.44, r0: 0.72, r1: 0.22 },
      { y0: FLOOR_Y + 1.22, y1: FLOOR_Y + 1.82, r0: 0.56, r1: 0.16 },
      { y0: FLOOR_Y + 1.62, y1: FLOOR_Y + 2.12, r0: 0.39, r1: 0.10 },
      { y0: FLOOR_Y + 1.96, y1: FLOOR_Y + 2.38, r0: 0.22, r1: 0.00 },
    ];
    for (let ti = 0; ti < tiers.length; ti++) {
      const tr = tiers[ti];
      const profile = [
        [0.08, tr.y0],
        [tr.r0, tr.y0 + 0.04],
        [M.lerp(tr.r0, tr.r1, 0.52), M.lerp(tr.y0, tr.y1, 0.54)],
        [tr.r1, tr.y1],
      ];
      mb.addRevolve(tx, 0, tz, profile, 28, (k) => {
        if (k === 0) return C.pineDark;
        if (k === 1) return ti % 2 === 0 ? C.pineMid : C.pineBright;
        return C.snow; // frosted upper snow tips
      }, { waveAmp: 0.055, waveFreq: 9 });
    }

    // Spiral pink & pearl garland wrapping around the tree
    const gSegs = 68;
    for (let i = 0; i < gSegs; i++) {
      const u = i / gSegs;
      const y = M.lerp(FLOOR_Y + 0.40, FLOOR_Y + 2.08, u);
      const rCone = M.lerp(0.86, 0.18, u) + 0.045;
      const a = u * 4.2 * M.TWO_PI;
      const gx = tx + Math.cos(a) * rCone;
      const gz = tz + Math.sin(a) * rCone;
      const isPearl = i % 3 === 0;
      mb.addSphere(gx, y + Math.sin(u * 26) * 0.03, gz, isPearl ? 0.032 : 0.026, isPearl ? 0.032 : 0.026, isPearl ? 0.032 : 0.026, 8, 6,
        isPearl ? C.pearl : C.pinkPastel, { emissive: 0.42 });
    }

    // Big clearly visible pink, hot-pink & pearl Christmas baubles
    for (let i = 0; i < 34; i++) {
      const u = 0.06 + (i / 34) * 0.84;
      const y = M.lerp(FLOOR_Y + 0.38, FLOOR_Y + 2.05, u);
      const rCone = M.lerp(0.85, 0.19, u) + 0.04;
      const a = i * 2.39996 + rng() * 0.25;
      const pick = i % 3;
      const col = pick === 0 ? C.pinkHot : pick === 1 ? C.pinkPastel : C.pearl;
      const rad = 0.052 + (1 - u) * 0.022;
      mb.addSphere(tx + Math.cos(a) * rCone, y, tz + Math.sin(a) * rCone, rad, rad, rad, 10, 8, col, { emissive: 0.35 });
    }

    // Warm golden & pink twinkling tree fairy lights
    for (let i = 0; i < 40; i++) {
      const u = rng() * 0.88;
      const y = M.lerp(FLOOR_Y + 0.36, FLOOR_Y + 2.15, u);
      const rCone = M.lerp(0.86, 0.16, u) + 0.05;
      const a = rng() * M.TWO_PI;
      const col = rng() > 0.45 ? C.goldBright : C.pinkGlow;
      mb.addSphere(tx + Math.cos(a) * rCone, y, tz + Math.sin(a) * rCone, 0.026, 0.026, 0.026, 6, 4, col, { emissive: 1.0 });
    }

    // Glowing pink 5-point star topper (single point straight UP in +Y)
    const starY = FLOOR_Y + 2.50;
    mb.addSphere(tx, starY, tz, 0.1, 0.1, 0.06, 12, 8, C.pearl, { emissive: 1.0 });
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * M.TWO_PI + Math.PI * 0.5;
      mb.addCylinder(
        [tx, starY, tz],
        [tx + Math.cos(a) * 0.23, starY + Math.sin(a) * 0.23, tz],
        0.055,
        0.008,
        8,
        C.starPink,
        { emissive: 1.0, capEnd: true }
      );
    }

    // 8 Wrapped 3D Gifts with crossed ribbons & bows under the green tree
    const gifts = [
      { dx: -0.52, dz: 0.48, w: 0.32, h: 0.24, d: 0.28, box: C.pinkPastel, rib: C.goldBright },
      { dx: -0.02, dz: 0.62, w: 0.34, h: 0.21, d: 0.28, box: C.pearl, rib: C.pinkHot },
      { dx: 0.48, dz: 0.44, w: 0.28, h: 0.3, d: 0.26, box: C.pinkHot, rib: C.pearl },
      { dx: 0.64, dz: -0.08, w: 0.26, h: 0.2, d: 0.26, box: C.gold, rib: C.pinkHot },
      { dx: 0.44, dz: -0.52, w: 0.3, h: 0.26, d: 0.26, box: C.trainRed, rib: C.goldBright },
      { dx: -0.18, dz: -0.62, w: 0.32, h: 0.22, d: 0.26, box: C.pinkGlow, rib: C.pearl },
      { dx: -0.64, dz: -0.16, w: 0.28, h: 0.25, d: 0.26, box: C.goldBright, rib: C.pinkHot },
      { dx: -0.34, dz: 0.14, w: 0.2, h: 0.18, d: 0.2, box: C.pearl, rib: C.gold },
    ];
    for (const g of gifts) {
      const gx = tx + g.dx;
      const gz = tz + g.dz;
      const gy = FLOOR_Y + 0.018 + g.h * 0.5;
      mb.addBox(gx, gy, gz, g.w, g.h, g.d, g.box);
      // Crossed ribbons
      mb.addBox(gx, gy + 0.005, gz, g.w + 0.014, g.h + 0.012, 0.045, g.rib, { emissive: 0.12 });
      mb.addBox(gx, gy + 0.005, gz, 0.045, g.h + 0.012, g.d + 0.014, g.rib, { emissive: 0.12 });
      // Double-loop bow on top
      mb.addSphere(gx - 0.045, gy + g.h * 0.5 + 0.032, gz, 0.042, 0.028, 0.028, 8, 6, g.rib);
      mb.addSphere(gx + 0.045, gy + g.h * 0.5 + 0.032, gz, 0.042, 0.028, 0.028, 8, 6, g.rib);
    }

    // Circular double-rail train track with wooden sleepers
    mb.addTorus(tx, FLOOR_Y + 0.025, tz, TRACK_R - 0.07, 0.018, 56, 8, C.rail);
    mb.addTorus(tx, FLOOR_Y + 0.025, tz, TRACK_R + 0.07, 0.018, 56, 8, C.rail);
    const sleepers = 32;
    for (let i = 0; i < sleepers; i++) {
      const a = (i / sleepers) * M.TWO_PI;
      const ca = Math.cos(a), sa = Math.sin(a);
      mb.addCylinder(
        [tx + ca * (TRACK_R - 0.12), FLOOR_Y + 0.014, tz + sa * (TRACK_R - 0.12)],
        [tx + ca * (TRACK_R + 0.12), FLOOR_Y + 0.014, tz + sa * (TRACK_R + 0.12)],
        0.02, 0.02, 6, C.tableDark
      );
    }

    // 3. === ZONE 2: CHRISTMAS WOODEN TABLE + RUNNER + CANDLES + SNOW GLOBE PEDESTAL ===
    const tbx = TABLE_POS[0];
    const tbz = TABLE_POS[2];
    const tw = 1.62;
    const td = 1.18;

    // Tabletop
    mb.addBox(tbx, TABLE_TOP_Y, tbz, tw, 0.09, td, (f) => (f === 4 ? C.tableWood : C.tableDark));
    // Decorative lower apron frame
    mb.addBox(tbx, TABLE_TOP_Y - 0.08, tbz, tw - 0.16, 0.09, td - 0.16, C.tableDark);
    // 4 turned wooden legs down to FLOOR_Y
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const lx = tbx + sx * (tw * 0.5 - 0.14);
        const lz = tbz + sz * (td * 0.5 - 0.14);
        mb.addCylinder([lx, FLOOR_Y, lz], [lx, TABLE_TOP_Y - 0.04, lz], 0.055, 0.068, 12, C.tableDark, { capStart: true });
        mb.addTorus(lx, FLOOR_Y + 0.34, lz, 0.068, 0.018, 12, 8, C.tableWood);
      }
    }

    // Pink festive Christmas table runner draped front-to-back with gold trim
    mb.addBox(tbx, TABLE_TOP_Y + 0.05, tbz, 0.72, 0.016, td + 0.04, C.runnerPink);
    mb.addBox(tbx, TABLE_TOP_Y + 0.052, tbz, 0.76, 0.012, td + 0.02, C.gold);
    // Front & back hanging runner flaps
    mb.addBox(tbx, TABLE_TOP_Y - 0.12, tbz + td * 0.5 + 0.015, 0.72, 0.34, 0.016, C.runnerPink);
    mb.addBox(tbx, TABLE_TOP_Y - 0.28, tbz + td * 0.5 + 0.018, 0.72, 0.035, 0.018, C.goldBright);
    mb.addBox(tbx, TABLE_TOP_Y - 0.12, tbz - td * 0.5 - 0.015, 0.72, 0.34, 0.016, C.runnerPink);

    // Small festive pine garland & pink baubles along front edge of table
    for (let i = -3; i <= 3; i++) {
      if (Math.abs(i) === 0) continue;
      const gx = tbx + i * 0.2;
      const gz = tbz + td * 0.42;
      mb.addSphere(gx, TABLE_TOP_Y + 0.065, gz, 0.055, 0.035, 0.045, 8, 6, C.pineMid);
      if (i % 2 !== 0) {
        mb.addSphere(gx, TABLE_TOP_Y + 0.085, gz + 0.025, 0.032, 0.032, 0.032, 8, 6, C.pinkHot, { emissive: 0.32 });
      }
    }

    // Two cozy glowing candles on brass holders flanking the Snow Globe
    for (const side of [-1, 1]) {
      const cx = tbx + side * 0.62;
      const cz = tbz - 0.18;
      mb.addCylinder([cx, TABLE_TOP_Y + 0.045, cz], [cx, TABLE_TOP_Y + 0.08, cz], 0.085, 0.072, 14, C.gold, { capEnd: true });
      const ch = side < 0 ? 0.24 : 0.18;
      mb.addCylinder([cx, TABLE_TOP_Y + 0.08, cz], [cx, TABLE_TOP_Y + 0.08 + ch, cz], 0.048, 0.045, 14, C.candleWax, { capEnd: true });
      mb.addSphere(cx, TABLE_TOP_Y + 0.08 + ch + 0.048, cz, 0.024, 0.052, 0.024, 8, 6, C.flame, { emissive: 1.0 });
    }

    // Snow globe carved wooden pedestal sitting in the center of the Christmas table
    const pedProfile = [
      [0.54, GLOBE_BASE_Y],
      [0.54, GLOBE_BASE_Y + 0.06],
      [0.45, GLOBE_BASE_Y + 0.10],
      [0.43, GLOBE_BASE_Y + 0.21],
      [0.49, GLOBE_BASE_Y + 0.25],
      [0.0, GLOBE_BASE_Y + 0.25],
    ];
    mb.addRevolve(tbx, 0, tbz, pedProfile, 36, (k) => {
      if (k === 1 || k === 3) return C.gold;
      if (k >= 4) return C.snow;
      return C.tableWood;
    });
    // Small golden nameplate on front of pedestal
    mb.addBox(tbx, GLOBE_BASE_Y + 0.14, tbz + 0.44, 0.28, 0.08, 0.03, C.goldBright, { emissive: 0.18 });

    // Snowy floor mound inside the snow globe
    mb.addSphere(tbx, GLOBE_FLOOR_Y - 0.03, tbz, 0.46, 0.065, 0.46, 26, 12, C.snow, { vMax: Math.PI * 0.52 });

    // Interior side decorations (pushed outward so the center behind the couple stays super CLEAN!)
    // Tiny cabin on back-left
    const cabX = tbx - 0.25;
    const cabZ = tbz - 0.24;
    mb.addBox(cabX, GLOBE_FLOOR_Y + 0.08, cabZ, 0.18, 0.14, 0.14, (f) => (f === 0 ? C.tableWood : C.tableDark));
    mb.addBox(cabX, GLOBE_FLOOR_Y + 0.075, cabZ + 0.072, 0.055, 0.05, 0.01, C.windowWarm, { emissive: 0.95 });
    mb.addCylinder([cabX - 0.11, GLOBE_FLOOR_Y + 0.15, cabZ], [cabX + 0.11, GLOBE_FLOOR_Y + 0.15, cabZ], 0.095, 0.095, 4, C.snow, { capStart: true, capEnd: true });

    // Tiny snowy pine on back-right
    const mpX = tbx + 0.27;
    const mpZ = tbz - 0.22;
    mb.addCylinder([mpX, GLOBE_FLOOR_Y, mpZ], [mpX, GLOBE_FLOOR_Y + 0.09, mpZ], 0.025, 0.02, 8, C.bark);
    mb.addCylinder([mpX, GLOBE_FLOOR_Y + 0.05, mpZ], [mpX, GLOBE_FLOOR_Y + 0.25, mpZ], 0.11, 0.005, 12, C.pineMid, { capStart: true });
    mb.addCylinder([mpX, GLOBE_FLOOR_Y + 0.14, mpZ], [mpX, GLOBE_FLOOR_Y + 0.32, mpZ], 0.08, 0.004, 12, C.snow, { capStart: true });

    return mb.build();
  }

  function buildGlassDome() {
    const mb = new M.MeshBuilder();
    mb.addSphere(0, 0, 0, GLOBE_R, GLOBE_R, GLOBE_R, 42, 26, C.glass, {
      vMax: Math.PI * 0.67,
    });
    return mb.build();
  }

  function buildLocomotive() {
    const mb = new M.MeshBuilder();
    mb.addBox(0, 0.08, 0, 0.38, 0.06, 0.16, C.trainDark);
    mb.addCylinder([-0.05, 0.17, 0], [0.18, 0.17, 0], 0.074, 0.074, 16, C.trainRed, { capEnd: true });
    mb.addBox(-0.11, 0.21, 0, 0.15, 0.2, 0.16, (f) => (f === 0 || f === 1 ? C.trainRed : C.trainRed));
    mb.addBox(-0.11, 0.22, 0.082, 0.07, 0.075, 0.01, C.windowWarm, { emissive: 0.9 });
    mb.addBox(-0.11, 0.22, -0.082, 0.07, 0.075, 0.01, C.windowWarm, { emissive: 0.9 });
    mb.addBox(-0.11, 0.32, 0, 0.18, 0.03, 0.19, C.gold);
    mb.addCylinder([0.11, 0.22, 0], [0.11, 0.36, 0], 0.026, 0.042, 12, C.trainDark, { capEnd: true });
    mb.addSphere(0.19, 0.17, 0, 0.036, 0.036, 0.036, 10, 8, C.goldBright, { emissive: 1.0 });
    for (const wx of [-0.12, 0, 0.12]) {
      mb.addCylinder([wx, 0.05, 0.082], [wx, 0.05, 0.098], 0.046, 0.046, 12, C.gold, { capEnd: true });
      mb.addCylinder([wx, 0.05, -0.082], [wx, 0.05, -0.098], 0.046, 0.046, 12, C.gold, { capEnd: true });
    }
    return mb.build();
  }

  function buildCar(bodyCol, giftCol, ribCol) {
    const mb = new M.MeshBuilder();
    mb.addBox(0, 0.07, 0, 0.28, 0.05, 0.15, C.trainDark);
    mb.addBox(0, 0.15, 0, 0.26, 0.12, 0.15, bodyCol);
    mb.addBox(0, 0.24, 0, 0.15, 0.11, 0.11, giftCol);
    mb.addBox(0, 0.242, 0, 0.156, 0.115, 0.03, ribCol);
    for (const wx of [-0.08, 0.08]) {
      mb.addCylinder([wx, 0.045, 0.076], [wx, 0.045, 0.09], 0.038, 0.038, 12, C.gold, { capEnd: true });
      mb.addCylinder([wx, 0.045, -0.076], [wx, 0.045, -0.09], 0.038, 0.038, 12, C.gold, { capEnd: true });
    }
    return mb.build();
  }

  // ELLA (left): VERY DARK BROWN hair, pink scarf with white stripes, white shirt, blue denim overalls
  function buildGirl() {
    const body = new M.MeshBuilder();
    const head = new M.MeshBuilder();

    // Boots & legs
    body.addCylinder([-0.032, 0.01, 0], [-0.032, 0.14, 0], 0.025, 0.028, 14, C.denimDark);
    body.addCylinder([0.032, 0.01, 0], [0.032, 0.14, 0], 0.025, 0.028, 14, C.denimDark);
    body.addSphere(-0.032, 0.014, 0.014, 0.028, 0.018, 0.042, 12, 8, C.bootBrown);
    body.addSphere(0.032, 0.014, 0.014, 0.028, 0.018, 0.042, 12, 8, C.bootBrown);

    // Torso: white top + blue denim overalls
    body.addSphere(0, 0.215, 0, 0.078, 0.092, 0.056, 22, 16, (x, y, z) => {
      if (y < -0.02) return C.denim;
      if (Math.abs(z) > 0.35 && Math.abs(x) < 0.56 && y < 0.55) return C.denim;
      if (Math.abs(x) > 0.32 && Math.abs(x) < 0.52 && y >= 0.4) return C.denim;
      return C.shirtWhite;
    });
    // Overall gold buttons
    body.addSphere(-0.028, 0.26, 0.052, 0.008, 0.008, 0.008, 8, 6, C.goldBright);
    body.addSphere(0.028, 0.26, 0.052, 0.008, 0.008, 0.008, 8, 6, C.goldBright);

    // Arms & cute hands
    body.addCylinder([-0.076, 0.265, 0], [-0.098, 0.165, 0.022], 0.022, 0.018, 12, C.shirtWhite, { capEnd: true });
    body.addCylinder([0.076, 0.265, 0], [0.095, 0.175, 0.034], 0.022, 0.018, 12, C.shirtWhite, { capEnd: true });
    body.addSphere(-0.098, 0.158, 0.024, 0.019, 0.019, 0.019, 10, 8, C.skinHer);
    body.addSphere(0.095, 0.168, 0.038, 0.019, 0.019, 0.019, 10, 8, C.skinHer);

    // Cozy PINK knitted scarf with white stripes + hanging ends
    body.addTorus(0, 0.305, 0.005, 0.058, 0.024, 24, 12, (u) => {
      return Math.sin(u * 10) > 0.52 ? C.scarfWhite : C.scarfPink;
    });
    body.addCylinder([-0.032, 0.295, 0.058], [-0.044, 0.175, 0.068], 0.018, 0.015, 10, C.scarfPink, { capEnd: true });
    body.addCylinder([0.026, 0.295, 0.056], [0.036, 0.195, 0.068], 0.017, 0.014, 10, C.scarfWhite, { capEnd: true });

    // HEAD (relative to neck pivot) — VERY DARK BROWN hair & clear facial features
    const hy = 0.082;
    head.addSphere(0, hy, 0, 0.084, 0.088, 0.08, 28, 20, C.skinHer);
    // Cute tiny nose so the kissing profile is super clear!
    head.addSphere(0, hy - 0.008, 0.08, 0.013, 0.011, 0.016, 10, 8, C.skinHer);
    // Eyes with sparkling highlight
    head.addSphere(-0.028, hy + 0.008, 0.072, 0.013, 0.015, 0.009, 10, 8, C.eyeDark);
    head.addSphere(0.028, hy + 0.008, 0.072, 0.013, 0.015, 0.009, 10, 8, C.eyeDark);
    head.addSphere(-0.024, hy + 0.014, 0.079, 0.005, 0.005, 0.004, 6, 4, C.eyeWhite, { emissive: 0.7 });
    head.addSphere(0.032, hy + 0.014, 0.079, 0.005, 0.005, 0.004, 6, 4, C.eyeWhite, { emissive: 0.7 });
    // Rosy cheeks & puckered lips
    head.addSphere(-0.046, hy - 0.014, 0.064, 0.018, 0.012, 0.009, 10, 6, C.blush);
    head.addSphere(0.046, hy - 0.014, 0.064, 0.018, 0.012, 0.009, 10, 6, C.blush);
    head.addSphere(0, hy - 0.032, 0.075, 0.017, 0.01, 0.012, 10, 6, C.lips);

    // VERY DARK BROWN HAIR cap, side-swept bangs & flowing back locks
    head.addSphere(0, hy + 0.015, -0.012, 0.092, 0.092, 0.085, 24, 18, (x, y, z) => {
      if (z > 0.36 && y < 0.38 && Math.abs(x) < 0.72) return null; // open face
      return y < -0.15 ? C.hairHerShade : C.hairHerDark;
    });
    // Long dark brown flowing hair down shoulders & back
    head.addSphere(0, hy - 0.082, -0.042, 0.102, 0.135, 0.052, 20, 14, C.hairHerDark);
    head.addCylinder([-0.074, hy + 0.01, 0.01], [-0.085, hy - 0.145, 0.005], 0.025, 0.019, 12, C.hairHerShade, { capEnd: true });
    head.addCylinder([0.074, hy + 0.01, 0.01], [0.085, hy - 0.145, 0.005], 0.025, 0.019, 12, C.hairHerShade, { capEnd: true });

    return { body: body.build(), head: head.build() };
  }

  // HIM (right): knitted blue winter beanie with white cuff & pom-pom, open black jacket over white shirt
  function buildBoy() {
    const body = new M.MeshBuilder();
    const head = new M.MeshBuilder();

    // Boots & legs (slightly taller)
    body.addCylinder([-0.035, 0.01, 0], [-0.035, 0.155, 0], 0.027, 0.031, 14, C.pantsDark);
    body.addCylinder([0.035, 0.01, 0], [0.035, 0.155, 0], 0.027, 0.031, 14, C.pantsDark);
    body.addSphere(-0.035, 0.015, 0.016, 0.031, 0.019, 0.046, 12, 8, C.jacketBlack);
    body.addSphere(0.035, 0.015, 0.016, 0.031, 0.019, 0.046, 12, 8, C.jacketBlack);

    // Torso: white t-shirt inside open black jacket
    body.addSphere(0, 0.242, 0, 0.086, 0.104, 0.06, 22, 16, (x, y, z) => {
      if (z > 0.35 && Math.abs(x) < 0.35) return C.shirtWhite;
      if (z > 0.2 && x > 0.56 && x < 0.72) return C.scarfPink; // subtle burgundy backpack strap
      return C.jacketBlack;
    });

    // Arms & hands
    body.addCylinder([-0.086, 0.295, 0], [-0.102, 0.185, 0.032], 0.025, 0.02, 12, C.jacketBlack, { capEnd: true });
    body.addCylinder([0.086, 0.295, 0], [0.108, 0.185, 0.024], 0.025, 0.02, 12, C.jacketBlack, { capEnd: true });
    body.addSphere(-0.102, 0.175, 0.036, 0.02, 0.02, 0.02, 10, 8, C.skinHim);
    body.addSphere(0.108, 0.175, 0.026, 0.02, 0.02, 0.02, 10, 8, C.skinHim);

    // HEAD (relative to neck pivot)
    const hy = 0.086;
    head.addSphere(0, hy, 0, 0.086, 0.092, 0.082, 28, 20, C.skinHim);
    // Nose for clear kissing profile
    head.addSphere(0, hy - 0.008, 0.083, 0.015, 0.013, 0.018, 10, 8, C.skinHim);
    // Eyes & eyebrows
    head.addSphere(-0.028, hy + 0.008, 0.074, 0.013, 0.014, 0.009, 10, 8, C.eyeDark);
    head.addSphere(0.028, hy + 0.008, 0.074, 0.013, 0.014, 0.009, 10, 8, C.eyeDark);
    head.addSphere(-0.024, hy + 0.013, 0.081, 0.0045, 0.0045, 0.003, 6, 4, C.eyeWhite, { emissive: 0.7 });
    head.addSphere(0.032, hy + 0.013, 0.081, 0.0045, 0.0045, 0.003, 6, 4, C.eyeWhite, { emissive: 0.7 });
    // Smile
    head.addBox(0, hy - 0.032, 0.076, 0.036, 0.01, 0.01, C.shirtWhite);

    // Short dark hair underneath the beanie
    head.addSphere(0, hy + 0.012, -0.014, 0.09, 0.084, 0.082, 20, 14, (x, y, z) => {
      if (z > 0.34 && y < 0.3) return null;
      return C.hairHim;
    });

    // Knitted winter BEANIE (gorro) with crisp white cuff & fluffy white pom-pom
    head.addSphere(0, hy + 0.045, -0.006, 0.094, 0.082, 0.09, 24, 14, C.beanieBlue, { vMax: Math.PI * 0.56 });
    head.addTorus(0, hy + 0.028, -0.004, 0.089, 0.021, 26, 12, C.beanieCuff);
    head.addSphere(0, hy + 0.132, -0.008, 0.03, 0.03, 0.03, 14, 10, C.beanieCuff);

    return { body: body.build(), head: head.build() };
  }

  function buildHeart() {
    const mb = new M.MeshBuilder();
    mb.addHeart(0, 0, 0, 0.16, C.heartCore, C.heartRim, 0.96);
    return mb.build();
  }

  class ChristmasScene {
    constructor(renderer) {
      this.worldMesh = renderer.uploadMesh(buildStaticWorld());
      this.glassMesh = renderer.uploadMesh(buildGlassDome());
      this.locoMesh = renderer.uploadMesh(buildLocomotive());
      this.car1Mesh = renderer.uploadMesh(buildCar(C.pinkPastel, C.goldBright, C.pinkHot));
      this.car2Mesh = renderer.uploadMesh(buildCar(C.trainGreen, C.pearl, C.pinkHot));
      const girl = buildGirl();
      this.girlBody = renderer.uploadMesh(girl.body);
      this.girlHead = renderer.uploadMesh(girl.head);
      const boy = buildBoy();
      this.boyBody = renderer.uploadMesh(boy.body);
      this.boyHead = renderer.uploadMesh(boy.head);
      this.heartMesh = renderer.uploadMesh(buildHeart());

      // Snow particles (exterior + interior of globe)
      const rng = M.mulberry32(888123);
      this.extSnow = [];
      for (let i = 0; i < 190; i++) {
        this.extSnow.push({
          x: (rng() - 0.5) * 8.2,
          y: rng() * 4.4 - 0.9,
          z: (rng() - 0.5) * 5.6,
          speed: 0.28 + rng() * 0.32,
          phase: rng() * M.TWO_PI,
          size: 0.045 + rng() * 0.045,
          isPink: rng() > 0.82,
        });
      }
      this.inSnow = [];
      for (let i = 0; i < 80; i++) {
        this.inSnow.push({
          a: rng() * M.TWO_PI,
          r: Math.pow(rng(), 0.5) * (GLOBE_R - 0.08),
          y: GLOBE_FLOOR_Y + 0.05 + rng() * (GLOBE_R * 1.35),
          speed: 0.08 + rng() * 0.1,
          spin: (rng() - 0.5) * 0.4,
          size: 0.025 + rng() * 0.02,
        });
      }
      this.smoke = [];
      this.lastSmokeT = 0;
    }

    update(dt, time) {
      for (const s of this.extSnow) {
        s.y -= s.speed * dt;
        s.x += Math.sin(time * 0.9 + s.phase) * 0.09 * dt;
        if (s.y < FLOOR_Y + 0.05) s.y = 3.2;
      }
      for (const s of this.inSnow) {
        s.y -= s.speed * dt;
        s.a += s.spin * dt;
        if (s.y < GLOBE_FLOOR_Y + 0.04) s.y = GLOBE_CENTER[1] + GLOBE_R * 0.72;
      }
      if (time - this.lastSmokeT > 0.18) {
        this.lastSmokeT = time;
        const a = time * 0.55;
        this.smoke.push({
          x: TREE_POS[0] + Math.cos(a) * TRACK_R,
          y: FLOOR_Y + 0.38,
          z: TREE_POS[2] + Math.sin(a) * TRACK_R,
          life: 0,
          maxLife: 1.9,
        });
      }
      for (let i = this.smoke.length - 1; i >= 0; i--) {
        const p = this.smoke[i];
        p.life += dt;
        p.y += 0.28 * dt;
        p.x += Math.sin(time * 2.2 + i) * 0.04 * dt;
        if (p.life >= p.maxLife) this.smoke.splice(i, 1);
      }
    }

    render(renderer, time, kissProgress, camDistToGlobe) {
      const id = M.mat4Identity();
      renderer.drawMesh(this.worldMesh, id);

      // Animated train circling around the green Christmas tree & gifts
      const trainA = time * 0.55;
      const cars = [
        { mesh: this.locoMesh, off: 0 },
        { mesh: this.car1Mesh, off: -0.35 },
        { mesh: this.car2Mesh, off: -0.65 },
      ];
      for (const c of cars) {
        const a = trainA + c.off;
        const cx = TREE_POS[0] + Math.cos(a) * TRACK_R;
        const cz = TREE_POS[2] + Math.sin(a) * TRACK_R;
        const heading = Math.atan2(-Math.cos(a), -Math.sin(a));
        renderer.drawMesh(c.mesh, M.mat4TRS(cx, FLOOR_Y + 0.015, cz, 0, heading, 0, 1, 1, 1));
      }

      // Couple inside the snow globe on top of the Christmas table
      const turnT = M.smoothstep(0.0, 0.72, kissProgress);
      const leanT = M.smoothstep(0.28, 1.0, kissProgress);
      const closeT = M.smoothstep(0.1, 1.0, kissProgress);

      const gx = TABLE_POS[0];
      const gy = GLOBE_FLOOR_Y;
      const gz = TABLE_POS[2] + 0.08;
      const sep = M.lerp(0.145, 0.102, closeT); // crisp clean side-profile kiss gap (never overlaps!)

      const girlX = gx - sep;
      const boyX = gx + sep;
      const girlYaw = M.lerp(0.18, 1.38, turnT);
      const boyYaw = M.lerp(-0.18, -1.38, turnT);
      const girlLean = M.lerp(0, -0.15, leanT);
      const boyLean = M.lerp(0, 0.15, leanT);

      renderer.drawMesh(this.girlBody, M.mat4TRS(girlX, gy, gz, 0, girlYaw, girlLean * 0.4, 1, 1, 1), { doubleSided: true });
      renderer.drawMesh(this.girlHead, M.mat4TRS(girlX + leanT * 0.02, gy + 0.312, gz, 0, girlYaw, girlLean, 1, 1, 1), { doubleSided: true });

      renderer.drawMesh(this.boyBody, M.mat4TRS(boyX, gy, gz, 0, boyYaw, boyLean * 0.4, 1, 1, 1), { doubleSided: true });
      renderer.drawMesh(this.boyHead, M.mat4TRS(boyX - leanT * 0.02, gy + 0.34, gz, 0, boyYaw, boyLean, 1, 1, 1), { doubleSided: true });

      // Glowing 3D pink heart rising cleanly above their heads!
      const heartT = M.smoothstep(0.32, 0.96, kissProgress);
      if (heartT > 0.02) {
        const beat = 1 + 0.08 * Math.pow(Math.sin(time * 4.2), 2);
        const hScale = heartT * beat * 0.95;
        const hY = gy + 0.72 + Math.sin(time * 2.1) * 0.014;
        renderer.drawMesh(
          this.heartMesh,
          M.mat4TRS(gx, hY, gz + 0.01, 0, Math.sin(time * 1.4) * 0.2, 0, hScale, hScale, hScale),
          { emissiveBoost: 1.15 }
        );
      }

      // Particles: snow outside + snow inside + train smoke
      const totalP = this.extSnow.length + this.inSnow.length + this.smoke.length;
      const pPos = new Float32Array(totalP * 3);
      const pCol = new Float32Array(totalP * 3);
      const pSize = new Float32Array(totalP);
      let idx = 0;

      for (const s of this.extSnow) {
        pPos[idx * 3] = s.x; pPos[idx * 3 + 1] = s.y; pPos[idx * 3 + 2] = s.z;
        if (s.isPink) {
          pCol[idx * 3] = 1.0; pCol[idx * 3 + 1] = 0.72; pCol[idx * 3 + 2] = 0.88;
        } else {
          pCol[idx * 3] = 0.92; pCol[idx * 3 + 1] = 0.95; pCol[idx * 3 + 2] = 1.0;
        }
        pSize[idx] = s.size;
        idx++;
      }
      for (const s of this.inSnow) {
        pPos[idx * 3] = TABLE_POS[0] + Math.cos(s.a) * s.r;
        pPos[idx * 3 + 1] = s.y;
        pPos[idx * 3 + 2] = TABLE_POS[2] + Math.sin(s.a) * s.r;
        pCol[idx * 3] = 0.96; pCol[idx * 3 + 1] = 0.97; pCol[idx * 3 + 2] = 1.0;
        pSize[idx] = s.size;
        idx++;
      }
      for (const p of this.smoke) {
        const fade = Math.max(0, 1 - p.life / p.maxLife);
        pPos[idx * 3] = p.x; pPos[idx * 3 + 1] = p.y; pPos[idx * 3 + 2] = p.z;
        pCol[idx * 3] = fade * 0.85; pCol[idx * 3 + 1] = fade * 0.88; pCol[idx * 3 + 2] = fade * 0.96;
        pSize[idx] = 0.06 + (1 - fade) * 0.08;
        idx++;
      }
      renderer.drawParticles(pPos, pCol, pSize);

      // Glass dome fades smoothly when camera enters the snow globe during the zoom
      const glassAlpha = M.smoothstep(0.75, 1.85, camDistToGlobe);
      if (glassAlpha > 0.02) {
        renderer.drawMesh(
          this.glassMesh,
          M.mat4TRS(GLOBE_CENTER[0], GLOBE_CENTER[1], GLOBE_CENTER[2], 0, 0, 0, 1, 1, 1),
          { isGlass: true, glassAlpha }
        );
      }
    }

    getTreeFocus() {
      return [TREE_POS[0], FLOOR_Y + 1.15, TREE_POS[2]];
    }

    getTableGlobeFocus() {
      return [TABLE_POS[0], GLOBE_CENTER[1] - 0.14, TABLE_POS[2]];
    }

    getCoupleFocus() {
      return [TABLE_POS[0], GLOBE_FLOOR_Y + 0.36, TABLE_POS[2] + 0.08];
    }

    getGlobeCenter() {
      return GLOBE_CENTER;
    }
  }

  global.ChristmasScene = ChristmasScene;
})(window);

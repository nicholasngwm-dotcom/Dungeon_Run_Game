// The Robot Factory's sprites: the robots' bodies (js/gfx/enemies/factory.js) built into frames, the
// parts drawn at runtime (the pounder's gauntlets, the wall's shield), weapons and projectiles, the
// factory's cover (steel crates, columns with warning lights, a stamping press, steel barrier walls
// and a generator) and its set dressing (FactoryDecor), and B0mb3R.

const ROBO_BIG_ANCHOR = { x: 40, y: 66 };       // 80x80
const ROBO_GIANT_ANCHOR = { x: 48, y: 82 };     // 96x96
const DRONE_FACTORY_ANCHOR = { x: 32, y: 44 };  // 64x56
const DRONE_ANCHOR = { x: 16, y: 14 };          // 32x24
const BOMB3R_SPRITE = { w: 128, h: 112, ax: 64, ay: 100 };

function buildFactorySprites() {
  const frame = (img) => ({ img, flash: PixelArt.silhouette(img) });
  const make = (w, h, fn) => PixelArt.make(w, h, fn, OUTLINE, 0.5);
  const walker = (fn, size = 64) => buildPoseFrames(fn, size, {
    idle: [{ bob: 0 }, { bob: 1 }],
    walk: [{ step: 0 }, { step: 1, bob: 1 }, { step: 2 }, { step: 3, bob: 1 }],
  }, 0.5);
  const sized = (w, h, fn, poses) => {
    const out = {};
    for (const [name, list] of Object.entries(poses)) out[name] = list.map((P) => frame(make(w, h, (p) => fn(p, P))));
    return out;
  };

  Object.assign(Sprites.enemies, {
    roboGuard: walker(drawRoboGuard),
    roboGunner: walker(drawRoboGunner),
    roboWall: walker(drawRoboWall),
    roboTank: sized(80, 80, drawRoboTank, {
      idle: [{ tread: 0 }], walk: [{ tread: 0 }, { tread: 1 }], vent: [{ tread: 0, vent: true }],
    }),
    metalnaser: sized(64, 64, drawMetalnaser, { idle: [0, 1, 2, 3].map((wave) => ({ wave })), open: [0, 1, 2, 3].map((wave) => ({ wave, open: true })) }),
    droneFactory: sized(64, 56, drawDroneFactory, { idle: [{}], open: [{ open: true }] }),
    drone: sized(32, 24, drawDrone, { idle: [{ spin: 0 }, { spin: 1 }] }),
    jeffery: walker(drawJeffery, 96),
    teslaBot: walker(drawTeslaBot),
    defenceTurret: sized(64, 64, drawDefenceTurret, { idle: [{}], hot: [{ hot: true }] }),
    // frames by look (-1, 0, 1), two jet flickers each
    allSeeingEye: sized(64, 64, drawAllSeeingEye, {
      idle: [-1, 0, 1].flatMap((look) => [{ look }, { look, jet: 1 }]),
      open: [-1, 0, 1].flatMap((look) => [{ look, open: true }, { look, jet: 1, open: true }]),
    }),
    roboPounder: walker(drawRoboPounder, 96),
    // her hair floats: four idle frames of it swaying, and the walk's with it
    stealth: buildPoseFrames(drawStealth, 80, {
      idle: [0, 1, 2, 3].map((wave) => ({ wave, bob: wave % 2 })),
      walk: [0, 1, 2, 3].map((step) => ({ step, wave: step, bob: step % 2 })),
    }, 0.5),
    gasEnigma: sized(64, 64, drawGasEnigma, { idle: [{ bob: 0 }, { bob: 1 }] }),
  });

  Sprites.factory = {
    fist: make(26, 20, drawPounderFist),
  };
  buildFactoryWeapons();
  buildFactoryProjectiles();
  buildFactoryCover();
  buildFactoryDecor();
  buildBomb3rSprites();
}

function buildFactoryWeapons() {
  const weapon = (w, h, pivotX, pivotY, fn) => ({ img: PixelArt.make(w, h, fn, OUTLINE, 0.5), pivotX, pivotY });
  const S = FA.steel;
  const G = FA.gun;
  const H = FA.hot;
  Object.assign(Sprites.weapons, {
    // the robo guard's spear: a steel haft, a long head of molten metal, white-hot at its point
    moltenSpear: weapon(64, 12, 16, 6, (p) => {
      p.rect(1, 5, 44, 2, S[3]);
      p.rect(1, 5, 44, 1, S[5]);
      for (const x of [10, 28]) p.rect(x, 4, 3, 4, G[2]);
      p.rect(44, 3, 4, 6, S[2]);
      p.poly([[48, 2], [60, 4], [63, 6], [60, 8], [48, 10]], H[1]);
      p.poly([[48, 4], [60, 5], [62, 6], [60, 7], [48, 8]], H[2]);
      p.rect(49, 5, 10, 2, H[3]);
      p.rect(53, 6, 8, 1, H[4]);
      p.px(62, 6, H[5]);
    }),
    // the robo gunner's sniper: a long barrel, a scope with a red lens, a stock
    sniperRifle: weapon(58, 14, 12, 8, (p) => {
      p.rect(0, 7, 12, 5, G[2]);
      p.rect(0, 7, 12, 1, G[4]);
      p.rect(10, 6, 16, 5, S[2]);
      p.rect(10, 6, 16, 1, S[4]);
      p.rect(24, 8, 32, 2, S[3]);
      p.rect(24, 8, 32, 1, S[5]);
      p.rect(54, 7, 4, 4, G[1]);
      p.rect(14, 1, 12, 4, G[1]);
      p.rect(25, 2, 2, 2, FA.red[4]);
      p.rect(16, 11, 3, 3, G[2]);
    }),
    // the robo tank's machine guns (one each side): a ribbed barrel
    tankGun: weapon(34, 10, 4, 5, (p) => {
      p.rect(0, 2, 10, 6, S[2]);
      p.rect(0, 2, 10, 1, S[4]);
      p.rect(9, 3, 22, 4, G[2]);
      p.rect(9, 3, 22, 1, G[4]);
      for (let x = 12; x < 28; x += 4) p.rect(x, 3, 1, 4, G[0]);
      p.rect(30, 2, 4, 6, S[3]);
    }),
    // Jeffery's arm-gun: a heavy rotary barrel block
    jefferyGun: weapon(46, 18, 8, 9, (p) => {
      p.round(0, 2, 16, 14, S[3], 3);
      p.rect(1, 3, 14, 1, S[5]);
      p.rect(14, 4, 28, 10, G[2]);
      for (const y of [5, 8, 11]) { p.rect(14, y, 30, 2, S[2]); p.rect(14, y, 30, 1, S[4]); }
      p.rect(42, 4, 4, 10, G[1]);
      p.rect(4, 7, 4, 4, FA.red[3]);
    }),
    // Jeffery's arm-blade: a heavy cleaver, its edge glowing red-hot
    jefferyBlade: weapon(56, 20, 6, 10, (p) => {
      p.round(0, 6, 10, 8, S[2], 2);
      p.poly([[8, 4], [48, 2], [55, 8], [50, 18], [8, 16]], S[3]);
      p.poly([[8, 4], [48, 2], [52, 6], [8, 9]], S[5]);
      p.line(10, 16, 50, 17, H[2], 2);
      p.line(14, 17, 48, 18, H[4]);
      for (const x of [14, 26, 38]) p.px(x, 9, S[1]);
    }),
    // the robo wall's shield: a slab of riveted steel plate, warning stripes along its foot (seen face on; 30x44)
    wallShield: weapon(30, 44, 15, 22, (p) => {
      faPlate(p, 0, 0, 30, 44, S, 3);
      p.rect(4, 4, 22, 30, S[4]);
      p.rect(4, 4, 22, 1, S[6]);
      for (let y = 10; y < 32; y += 7) p.rect(6, y, 18, 1, S[2]);
      faStripes(p, 2, 36, 26, 5, 3);
      p.rect(13, 14, 4, 3, G[1]);   // a view slit
      p.rect(14, 15, 2, 1, FA.red[4]);
    }),
  });
}

function buildFactoryProjectiles() {
  const sprite = (w, h, fn) => PixelArt.make(w, h, fn, OUTLINE);
  const R = FA.red;
  const S = FA.steel;
  Object.assign(Sprites.projectiles, {
    // a red tracer round (pointing right)
    tracer: sprite(14, 5, (p) => {
      p.rect(0, 2, 8, 1, R[2]);
      p.rect(4, 1, 8, 3, R[4]);
      p.rect(10, 2, 4, 1, R[6]);
    }),
    // the sniper's slug: a long white-hot streak
    sniperRound: sprite(24, 5, (p) => {
      p.rect(0, 2, 14, 1, R[3]);
      p.rect(8, 1, 14, 3, R[5]);
      p.rect(16, 2, 8, 1, '#ffffff');
    }),
    // a small red energy orb (the bullet hell, the pounder's fist bullets)
    redOrb: sprite(10, 10, (p) => {
      p.circle(5, 5, 4, R[3]);
      p.circle(4, 4, 2, R[5]);
      p.px(3, 3, '#ffffff');
    }),
    // B0mb3R's bombshell: a finned black bomb, a red band
    bombShell: sprite(20, 20, (p) => {
      p.circle(10, 11, 7, FA.gun[2]);
      p.circle(9, 10, 5, S[2]);
      p.px(7, 8, S[5]);
      p.rect(3, 10, 14, 2, R[3]);
      p.rect(8, 1, 4, 4, S[3]);
      p.px(9, 0, R[5]);
    }),
    // the cluster shell: a big bomb, studded with the shells it bursts into
    clusterShell: sprite(30, 30, (p) => {
      p.circle(15, 16, 12, FA.gun[2]);
      p.circle(14, 15, 10, S[2]);
      p.ellipse(11, 11, 4, 3, S[4]);
      for (let a = 0; a < 6; a++) { const x = Math.round(15 + Math.cos(a * 1.05) * 8); const y = Math.round(16 + Math.sin(a * 1.05) * 8); p.rect(x - 1, y - 1, 3, 3, R[3]); p.px(x - 1, y - 1, R[5]); }
      p.rect(12, 1, 6, 4, S[3]);
    }),
  });
}

/** The factory's cover: what the fight rooms' obstacle patterns are built from (CONFIG.themes.factory.layout). */
function buildFactoryCover() {
  const S = FA.steel;
  const G = FA.gun;
  const R = FA.red;
  const make = (w, h, fn) => PixelArt.bevel(PixelArt.make(w, h, fn, OUTLINE), { light: 0.16, shade: 0.8 });
  /** A steel crate: a riveted box, braced corners, a stencilled red mark. */
  const crate = (p, x, y, w, h, mark = true) => {
    faPlate(p, x, y, w, h, S, 2);
    p.rect(x + 3, y + 3, w - 6, h - 6, S[2]);
    p.line(x + 3, y + 3, x + w - 4, y + h - 4, S[4], 2);
    p.rect(x, y + Math.floor(h / 2), w, 1, S[1]);
    if (mark) { p.rect(x + w / 2 - 3, y + 4, 6, 3, R[3]); p.px(x + w / 2 - 3, y + 4, R[5]); }
  };
  Sprites.cover = Object.assign(Sprites.cover || {}, {
    factCrates: [
      make(34, 40, (p) => {
        p.rect(1, 36, 32, 3, G[0]);
        crate(p, 2, 18, 30, 19);
        crate(p, 6, 2, 22, 17, false);
      }),
      make(34, 40, (p) => {
        p.rect(1, 36, 32, 3, G[0]);
        crate(p, 1, 14, 20, 23);
        // a drum of oil beside it
        p.round(20, 18, 13, 19, S[3], 3);
        p.rect(21, 18, 11, 2, S[5]);
        for (const y of [24, 31]) p.rect(20, y, 13, 1, S[1]);
        p.rect(23, 26, 7, 3, R[3]);
      }),
    ],
    factPillar: [
      // a steel column, a caged red warning lamp near its top, stripes at the foot
      make(30, 62, (p) => {
        p.rect(2, 54, 26, 6, S[2]);
        p.rect(2, 54, 26, 1, S[4]);
        faStripes(p, 3, 48, 24, 6, 3);
        p.rect(6, 8, 18, 40, S[3]);
        p.rect(6, 8, 4, 40, S[5]);
        p.rect(20, 8, 4, 40, S[2]);
        for (let y = 14; y < 46; y += 10) p.rect(6, y, 18, 1, S[1]);
        p.rect(3, 2, 24, 7, S[4]);
        p.rect(3, 2, 24, 1, S[6]);
        p.round(10, 16, 10, 10, G[1], 2);
        p.circle(15, 21, 3, R[3]);
        p.px(14, 20, R[6]);
      }),
      // a column of pipes bundled together, a valve wheel on it
      make(30, 62, (p) => {
        p.rect(2, 54, 26, 6, S[2]);
        p.rect(2, 54, 26, 1, S[4]);
        for (const [x, c] of [[5, S[3]], [12, S[4]], [19, S[3]]]) { p.rect(x, 4, 6, 50, c); p.rect(x, 4, 1, 50, S[6]); }
        for (const y of [12, 30, 46]) p.rect(4, y, 22, 3, S[2]);
        p.circle(15, 24, 6, R[2]);
        p.circle(15, 24, 4, G[1]);
        p.line(11, 24, 19, 24, R[3]);
        p.line(15, 20, 15, 28, R[3]);
      }),
    ],
    factPress: [
      // a stamping press: a heavy frame, the die hanging over its bed, warning stripes on the ram
      make(70, 50, (p) => {
        p.rect(4, 40, 62, 8, S[2]);
        p.rect(4, 40, 62, 1, S[4]);
        p.rect(8, 4, 8, 38, S[3]);
        p.rect(8, 4, 2, 38, S[5]);
        p.rect(54, 4, 8, 38, S[2]);
        p.rect(4, 2, 62, 8, S[3]);
        p.rect(4, 2, 62, 1, S[5]);
        faStripes(p, 20, 12, 30, 12, 4);
        p.rect(18, 24, 34, 6, S[4]);
        p.rect(18, 24, 34, 1, S[6]);
        p.rect(20, 34, 30, 6, G[2]);
        p.rect(30, 35, 10, 2, R[3]);
      }),
      // a conveyor belt on its frame, robot parts riding it
      make(70, 50, (p) => {
        p.rect(4, 42, 62, 6, S[1]);
        for (const x of [8, 58]) p.rect(x, 30, 4, 14, S[2]);
        p.round(2, 20, 66, 12, G[1], 5);
        p.rect(4, 22, 62, 2, G[3]);
        for (let x = 6; x < 64; x += 5) p.rect(x, 24, 2, 6, G[2]);
        for (const x of [6, 64]) { p.circle(x, 26, 5, S[3]); p.px(x - 1, 25, S[6]); }
        // parts: a robot head, an arm
        p.round(20, 12, 10, 9, S[4], 3);
        p.rect(22, 15, 6, 2, R[4]);
        p.rect(38, 15, 14, 4, S[3]);
        p.rect(38, 15, 14, 1, S[5]);
      }),
    ],
    factWallH: [make(96, 64, (p) => {
      // a steel barrier: plates on a frame, warning stripes along its top, a hazard light at each end
      p.rect(0, 58, 96, 4, G[0]);
      p.rect(2, 16, 92, 42, S[2]);
      for (let x = 2; x < 94; x += 23) faPlate(p, x, 18, 22, 38, S, 2);
      faStripes(p, 2, 10, 92, 7, 4);
      p.rect(0, 9, 96, 2, S[5]);
      for (const x of [6, 86]) { p.round(x, 2, 6, 8, R[3], 2); p.px(x + 1, 3, R[6]); }
    })],
    factWallV: [make(34, 128, (p) => {
      p.rect(1, 120, 32, 6, G[0]);
      p.rect(1, 2, 32, 96, S[1]);
      p.rect(1, 2, 2, 96, S[4]);
      for (let y = 6; y < 94; y += 12) { p.rect(4, y, 26, 1, S[3]); faRivet(p, 6, y + 4); faRivet(p, 26, y + 4); }
      for (let y = 20; y < 94; y += 30) faStripes(p, 6, y, 22, 4, 3);
      faPlate(p, 1, 96, 32, 24, S, 2);
      p.round(13, 104, 8, 8, R[3], 2);
      p.px(14, 105, R[6]);
    })],
    factMachine: [make(66, 92, (p) => {
      // a generator: a great steel housing, cooling fins, a red core showing through its window, cables at its foot
      p.rect(1, 84, 64, 6, G[0]);
      faPlate(p, 1, 10, 64, 76, S, 4);
      for (let y = 16; y < 40; y += 4) { p.rect(6, y, 54, 2, S[2]); p.rect(6, y, 54, 1, S[5]); }
      p.round(17, 44, 32, 24, G[1], 4);
      p.round(19, 46, 28, 20, R[2], 4);
      p.ellipse(33, 56, 9, 6, R[3]);
      p.ellipse(32, 55, 5, 3, R[5]);
      p.px(31, 54, R[6]);
      faStripes(p, 4, 72, 58, 6, 4);
      p.rect(8, 2, 10, 10, S[3]);
      p.rect(48, 2, 10, 10, S[3]);
      p.rect(8, 2, 10, 1, S[5]);
      p.rect(48, 2, 10, 1, S[5]);
    })],
  });
}

/** Set dressing for FactoryDecor: warning lamps, scrap and spare parts, control panels, steam vents, deactivated robots. */
function buildFactoryDecor() {
  const S = FA.steel;
  const G = FA.gun;
  const R = FA.red;
  const make = (w, h, fn) => PixelArt.bevel(PixelArt.make(w, h, fn, OUTLINE), { light: 0.18, shade: 0.82 });
  Sprites.factoryDecor = {
    // a warning lamp on a post (its turning beam is drawn live)
    warnLamp: make(16, 46, (p) => {
      p.rect(6, 14, 4, 30, S[3]);
      p.rect(6, 14, 1, 30, S[5]);
      p.rect(2, 42, 12, 4, S[2]);
      faStripes(p, 6, 30, 4, 10, 2);
      p.round(3, 4, 10, 11, G[1], 3);
      p.round(4, 5, 8, 8, R[3], 3);
      p.rect(5, 6, 2, 2, R[6]);
      p.rect(3, 3, 10, 2, S[4]);
    }),
    // a heap of scrap: plates, a gear, a bent pipe
    scrap: make(36, 22, (p) => {
      p.poly([[2, 20], [8, 10], [18, 6], [28, 9], [34, 20]], S[2]);
      p.poly([[6, 18], [10, 12], [18, 9], [18, 18]], S[3]);
      p.circle(24, 13, 5, S[4]);
      p.circle(24, 13, 2, S[1]);
      for (let a = 0; a < 6; a++) p.px(Math.round(24 + Math.cos(a) * 6), Math.round(13 + Math.sin(a) * 6), S[5]);
      p.line(4, 16, 14, 8, S[5], 2);
      p.rect(28, 16, 6, 3, R[2]);
    }),
    // a stack of spare gears
    gears: make(26, 20, (p) => {
      for (const [x, y, r] of [[9, 13, 6], [18, 12, 5], [13, 6, 4]]) {
        p.circle(x, y, r, S[3]);
        for (let a = 0; a < 8; a++) p.rect(Math.round(x + Math.cos(a * 0.785) * r) - 1, Math.round(y + Math.sin(a * 0.785) * r) - 1, 2, 2, S[4]);
        p.circle(x, y, Math.max(1, r - 3), S[1]);
      }
    }),
    // a control panel against the wall: a screen glowing red, buttons and a lever
    panel: make(30, 34, (p) => {
      faPlate(p, 1, 6, 28, 28, S, 2);
      p.rect(4, 9, 22, 12, G[0]);
      p.rect(5, 10, 20, 10, R[1]);
      for (let y = 11; y < 20; y += 3) p.rect(6, y, 6 + ((y * 7) % 11), 1, R[3]);
      for (const [x, c] of [[6, R[4]], [12, S[5]], [18, R[3]]]) p.rect(x, 24, 4, 3, c);
      p.rect(23, 22, 2, 8, S[5]);
      p.rect(22, 21, 4, 2, R[4]);
      p.rect(2, 2, 26, 5, S[2]);
    }),
    // a steam vent in the floor (its puffs are drawn live)
    vent: make(30, 14, (p) => {
      p.ellipse(15, 7, 13, 6, S[2]);
      p.ellipse(15, 7, 11, 5, G[1]);
      for (let x = 7; x < 24; x += 3) p.rect(x, 3, 1, 8, S[3]);
      p.rect(4, 6, 22, 1, S[4]);
    }),
    // a deactivated robot slumped against the wall, its eye dark
    husk: make(30, 34, (p) => {
      p.rect(4, 26, 9, 5, S[2]);
      p.rect(18, 27, 10, 4, S[3]);
      faPlate(p, 6, 12, 16, 16, S, 3);
      p.round(9, 2, 12, 11, S[3], 3);
      p.rect(11, 6, 8, 2, G[1]);
      p.px(13, 6, R[1]);
      p.line(21, 16, 27, 25, S[4], 2);
      p.px(5, 30, R[2]);
    }),
    // a coil of cable on a drum
    cable: make(26, 22, (p) => {
      p.ellipse(13, 12, 11, 9, S[2]);
      p.ellipse(13, 12, 9, 7, R[2]);
      for (let i = 0; i < 4; i++) p.ellipse(13, 12, 8 - i * 2, 6 - i * 1.5, i % 2 ? R[1] : R[2]);
      p.ellipse(13, 12, 2, 2, S[4]);
      p.line(22, 14, 26, 20, R[2], 2);
    }),
  };
}

/** B0mb3R's frames: its body (eye dim / bright), the guns' recoil, and a dark husk for when it's destroyed. */
function buildBomb3rSprites() {
  const make = (P) => {
    const img = PixelArt.make(BOMB3R_SPRITE.w, BOMB3R_SPRITE.h, (p) => drawBomb3r(p, P), OUTLINE, 0.5);
    return { img, flash: PixelArt.silhouette(img) };
  };
  Sprites.bomb3r = {
    idle: [make({ eye: 0 }), make({ eye: 1 })],
    fire: make({ eye: 1, recoil: 3 }),             // the cannons kicked back
    lob: make({ eye: 1, lob: 3 }),                 // the mortars
    both: make({ eye: 1, recoil: 3, lob: 3 }),
  };
}

// The Robot Factory's machines: war robots still rolling off a line no one runs any more. Grey steel
// and gunmetal, lit from the top-left like the heroes, with red in their eyes, cores, warning lights
// and hot seams. 64x64 (feet on row 58, anchor 32, 50) unless noted; the big ones are 80 or 96 square
// (feet 6 rows from the bottom). Weapons that aim or swing (spears, rifles, guns, blades, fists,
// shields), beams and sparks are drawn by the robot at runtime, not baked in.

const FA = {
  steel: ['#0e0f12', '#1c1e24', '#2c2f37', '#41454f', '#5a5f6b', '#7c828f', '#a6acb8', '#d4d8e0'],   // darkest first
  gun: ['#08090b', '#131519', '#1e2127', '#2b2f37', '#3c414b'],                                    // gunmetal, darkest first
  red: ['#2a0608', '#5a0c10', '#8c1418', '#c41e22', '#ee3a32', '#ff7a6a', '#ffd0c8'],             // warning red to white-hot
  hot: ['#5a0a04', '#a8200e', '#e84a14', '#ff8a2a', '#ffd060', '#fff4d0'],                         // metal heated to glowing
  hazard: ['#c41e22', '#1c1e24'],                                                                   // red and black warning stripes
  gas: ['#1e3a14', '#3a6a22', '#6aa83a', '#a8e060', '#e0ffb0'],                                     // the enigma's poison
  glass: ['#1a2a18', '#2e4a26', '#4a7a3a'],
};
const FACT_RED = '255, 40, 40';        // the robots' red glow (rgb)
const FACT_HOT = '255, 110, 40';       // red-hot metal's glow
const FACT_GAS = '140, 230, 80';       // poison gas glow
const FACT_SPARK = ['#ffffff', '#ffd0c8', '#ff7a6a', '#ee3a32'];
const FACT_HOT_FLAME = ['#5a0a04', '#a8200e', '#e84a14', '#ff8a2a', '#ffd060', '#fff4d0'];

// ---------- shared parts ----------

/** A riveted steel plate lit from the top-left: a base, a lit top and left edge, a shaded bottom and right. */
function faPlate(p, x, y, w, h, R = FA.steel, r = 2, rivets = true) {
  p.round(x, y, w, h, R[3], r);
  p.rect(x + r, y, w - r * 2, 1, R[5]);
  p.rect(x, y + r, 1, h - r * 2, R[5]);
  p.rect(x + r, y + h - 1, w - r * 2, 1, R[2]);
  p.rect(x + w - 1, y + r, 1, h - r * 2, R[2]);
  if (rivets && w >= 8 && h >= 8) {
    for (const [rx, ry] of [[x + 2, y + 2], [x + w - 3, y + 2], [x + 2, y + h - 3], [x + w - 3, y + h - 3]]) faRivet(p, rx, ry, R);
  }
}

/** A rivet: a lit pixel over a dark one. */
function faRivet(p, x, y, R = FA.steel) {
  p.px(x, y, R[6]);
  p.px(x + 1, y + 1, R[1]);
}

/** A painter that draws everything shifted by (dx, dy): for sprites drawn in a bigger frame than their layout. */
function faShifted(p, dx, dy) {
  return {
    rect: (x, y, w, h, c) => p.rect(x + dx, y + dy, w, h, c),
    px: (x, y, c) => p.px(x + dx, y + dy, c),
    round: (x, y, w, h, c, r) => p.round(x + dx, y + dy, w, h, c, r),
    line: (x0, y0, x1, y1, c, w) => p.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, c, w),
    poly: (pts, c) => p.poly(pts.map(([x, y]) => [x + dx, y + dy]), c),
    circle: (x, y, r, c) => p.circle(x + dx, y + dy, r, c),
    ellipse: (x, y, rx, ry, c) => p.ellipse(x + dx, y + dy, rx, ry, c),
  };
}

/** A red light (a 2x2 with a white-hot glint), or a slit visor when w > 2. */
function faLight(p, x, y, w = 2, h = 2) {
  p.rect(x, y, w, h, FA.red[4]);
  p.rect(x, y, Math.max(1, Math.floor(w / 3)), 1, FA.red[6]);
  if (w > 3) p.rect(x + w - 1, y, 1, h, FA.red[3]);
}

/** Red and black warning stripes over a rect (diagonal, `size` px wide bands). */
function faStripes(p, x, y, w, h, size = 3) {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const band = Math.floor((i + j) / size) % 2;
      p.px(x + i, y + j, FA.hazard[band]);
    }
  }
}

/** A pair of jointed robot legs, walking: P.step (0-3) swings them, feet on `foot`. */
function faLegs(p, P, { x = 32, gap = 4, foot = 58, top = 44, w = 4, R = FA.steel } = {}) {
  const swing = [0, 2, 0, -2][P.step || 0];
  for (const side of [-1, 1]) {
    const dx = side * swing;
    const lx = x + side * gap - (side < 0 ? w : 0) + dx;
    const near = side > 0;
    p.rect(lx, top, w, foot - top - 3, near ? R[3] : R[2]);
    p.rect(lx, top, 1, foot - top - 3, near ? R[5] : R[3]);
    // the knee joint, a red light in it
    p.rect(lx - 1, top + Math.round((foot - top) * 0.45), w + 2, 3, R[4]);
    p.px(lx + Math.floor(w / 2), top + Math.round((foot - top) * 0.45) + 1, FA.red[4]);
    // the foot: a wedge
    p.rect(lx - 1, foot - 3, w + 4, 3, R[2]);
    p.rect(lx - 1, foot - 3, w + 4, 1, R[4]);
  }
}

/** A boxy robot head: steel, a red visor slit, an antenna. hb: its bob. */
function faHead(p, x, y, w, h, { visor = true, antenna = true, R = FA.steel } = {}) {
  faPlate(p, x, y, w, h, R, 2, false);
  if (visor) {
    p.rect(x + 2, y + Math.round(h * 0.38), w - 3, 4, FA.gun[1]);
    faLight(p, x + 4, y + Math.round(h * 0.38) + 1, w - 7, 2);
  }
  if (antenna) {
    p.rect(x + 3, y - 5, 1, 5, R[4]);
    p.px(x + 3, y - 6, FA.red[4]);
  }
}

/** A robot's torso: a chest plate with a red core light glowing in the middle. */
function faTorso(p, x, y, w, h, R = FA.steel, core = true) {
  faPlate(p, x, y, w, h, R, 3);
  p.rect(x + 3, y + h - 4, w - 6, 1, R[2]);   // the waist seam
  if (core) {
    const cx = x + Math.floor(w / 2) - 2;
    const cy = y + Math.floor(h / 2) - 3;
    p.round(cx - 1, cy - 1, 6, 6, FA.gun[1], 1);
    p.rect(cx, cy, 4, 4, FA.red[3]);
    p.rect(cx, cy, 2, 2, FA.red[5]);
    p.px(cx, cy, FA.red[6]);
  }
}

/** An arm of stacked steel segments hanging from (x, y), `len` long, ending in a claw-hand. */
function faArm(p, x, y, len, R = FA.steel, near = true) {
  for (let i = 0; i < len; i += 4) {
    p.rect(x, y + i, 4, 3, near ? R[4] : R[3]);
    p.px(x, y + i, near ? R[6] : R[5]);
  }
  p.rect(x - 1, y + len, 6, 3, R[2]);
  p.px(x - 1, y + len + 3, R[3]);
  p.px(x + 4, y + len + 3, R[3]);
}

// ---------- the line ----------

/** Robo guard: a lean guard robot in plated steel, a red visor, a coolant tank on its back (the molten spear is drawn live). */
function drawRoboGuard(p, P) {
  const b = P.bob || 0;
  const S = FA.steel;
  // the coolant tank on its back, a hot glow at the valve
  p.round(20, 24 + b, 6, 14, S[2], 2);
  p.rect(21, 25 + b, 1, 12, S[4]);
  p.px(23, 23 + b, FA.hot[3]);
  faLegs(p, P, { x: 32, gap: 3, top: 42 });
  faArm(p, 24, 26 + b, 12, S, false);
  faTorso(p, 24, 22 + b, 17, 20);
  // shoulder pads: angular, a red stripe on each
  p.poly([[22, 22 + b], [30, 21 + b], [29, 27 + b], [22, 27 + b]], S[4]);
  p.rect(23, 23 + b, 5, 1, FA.red[3]);
  p.poly([[35, 21 + b], [43, 22 + b], [43, 27 + b], [36, 27 + b]], S[4]);
  p.rect(37, 23 + b, 5, 1, FA.red[3]);
  p.rect(35, 21 + b, 8, 1, S[6]);
  // the head: a narrow helm with a slit visor and a crest fin
  faHead(p, 26, 8 + b, 14, 13, { antenna: false });
  p.poly([[30, 8 + b], [36, 4 + b], [37, 8 + b]], S[4]);
  p.line(31, 7 + b, 36, 4 + b, S[6]);
  p.rect(27, 18 + b, 12, 1, S[2]);
  faArm(p, 39, 26 + b, 12, S, true);
}

/** Robo gunner: a squat sniper robot, a long scope-eye on its head, an ammo drum at its hip (the rifle is drawn live). */
function drawRoboGunner(p, P) {
  const b = P.bob || 0;
  const S = FA.steel;
  faLegs(p, P, { x: 32, gap: 4, top: 44, w: 5 });
  faArm(p, 23, 30 + b, 10, S, false);
  faTorso(p, 23, 27 + b, 19, 18, S, false);
  // a chest plate with a targeting grid
  p.rect(27, 31 + b, 11, 8, FA.gun[2]);
  for (let x = 28; x < 38; x += 3) p.rect(x, 32 + b, 1, 6, FA.red[1]);
  p.rect(28, 35 + b, 9, 1, FA.red[2]);
  p.px(32, 35 + b, FA.red[5]);
  // the ammo drum at its hip
  p.round(20, 38 + b, 7, 7, S[2], 2);
  p.rect(21, 39 + b, 5, 1, S[5]);
  // the head: a round dome with one great scope-eye reaching forward
  p.round(25, 12 + b, 15, 15, S[3], 5);
  p.round(26, 12 + b, 8, 6, S[5], 3);
  p.rect(33, 17 + b, 12, 6, S[2]);
  p.rect(33, 17 + b, 12, 1, S[5]);
  p.round(42, 15 + b, 6, 10, FA.gun[1], 2);
  p.rect(43, 17 + b, 4, 6, FA.red[3]);
  p.rect(43, 17 + b, 2, 2, FA.red[6]);
  p.rect(26, 24 + b, 13, 2, S[1]);
  faArm(p, 40, 30 + b, 10, S, true);
}

/** Robo wall: a short, broad bulldozer of a robot on stubby legs, a heavy jaw and a grille face (its wall shield is drawn live). */
function drawRoboWall(p, P) {
  const b = P.bob || 0;
  const S = FA.steel;
  faLegs(p, P, { x: 32, gap: 6, top: 46, w: 6 });
  // a broad, low body: almost all armour
  faPlate(p, 17, 22 + b, 30, 26, S, 4);
  p.rect(19, 30 + b, 26, 2, S[2]);
  faStripes(p, 20, 42 + b, 24, 3, 3);
  // the face: a grille under a heavy brow, two red eyes
  p.rect(22, 25 + b, 20, 4, S[2]);
  faLight(p, 25, 26 + b, 3, 2);
  faLight(p, 36, 26 + b, 3, 2);
  p.round(24, 33 + b, 16, 8, FA.gun[2], 2);
  for (let x = 26; x < 39; x += 3) p.rect(x, 34 + b, 1, 6, S[1]);
  // great shoulders like a wall's own buttresses
  p.round(12, 20 + b, 9, 14, S[4], 3);
  p.rect(13, 21 + b, 7, 1, S[6]);
  p.round(43, 20 + b, 9, 14, S[3], 3);
  p.rect(44, 21 + b, 7, 1, S[5]);
  faRivet(p, 15, 26 + b);
  faRivet(p, 47, 26 + b);
}

/**
 * Robo tank (80x80, anchor 40, 66): a hull on tank treads, a domed turret with a red eye. Its two machine guns are
 * drawn live. P.tread (0-1) rolls the treads; P.vent: the heat vents glowing (overheated).
 */
function drawRoboTank(p, P) {
  const S = FA.steel;
  const G = FA.gun;
  const t = P.tread || 0;
  // the treads: a long rounded belt, its links rolling
  for (const [y, R] of [[56, [G[1], G[2], G[3]]], [60, [G[2], G[3], G[4]]]]) {
    p.round(10, y, 60, 14, R[0], 6);
    p.round(11, y + 1, 58, 12, R[1], 5);
    for (let x = 13 + t * 3; x < 68; x += 6) p.rect(x, y + 1, 2, 12, R[2]);
    for (const wx of [18, 30, 42, 54, 63]) { p.circle(wx, y + 7, 3, S[3]); p.px(wx - 1, y + 6, S[5]); }
  }
  // the hull
  p.poly([[14, 56], [20, 42], [60, 42], [66, 56]], S[3]);
  p.poly([[14, 56], [20, 42], [40, 42], [40, 56]], S[4]);
  p.rect(20, 42, 40, 1, S[6]);
  faStripes(p, 18, 52, 44, 3, 3);
  for (const x of [24, 34, 46, 56]) faRivet(p, x, 46);
  // heat vents on the hull's sides: glowing when it has overheated
  for (const x of [22, 52]) {
    p.rect(x, 46, 6, 4, G[1]);
    for (let i = 0; i < 3; i++) p.rect(x + i * 2, 46, 1, 4, P.vent ? FA.hot[3] : S[2]);
  }
  // the turret: a dome, a gun mount on each side, the red eye
  p.round(24, 22, 32, 22, S[3], 9);
  p.round(25, 22, 18, 10, S[5], 6);
  p.rect(26, 38, 28, 3, S[2]);
  p.round(32, 28, 16, 8, G[1], 3);
  p.rect(34, 30, 12, 4, FA.red[3]);
  p.rect(34, 30, 5, 2, FA.red[5]);
  p.px(35, 30, FA.red[6]);
  for (const x of [20, 56]) { p.round(x, 30, 6, 9, S[2], 2); p.rect(x + 1, 31, 4, 1, S[5]); }
  p.rect(38, 14, 2, 8, S[4]);
  p.px(38, 13, FA.red[4]);
}

/**
 * Metalnaser: a floating steel eye, a great red lens in an iris of plates, and a skirt of cables hanging under it like
 * tentacles, swaying. P.wave (0-3) sways them; P.open: the lens wide (charging).
 */
function drawMetalnaser(p, P) {
  const S = FA.steel;
  const w = P.wave || 0;
  // the cables, hanging and curling, a spark at each tip
  for (let i = 0; i < 5; i++) {
    const x0 = 22 + i * 5;
    let x = x0;
    for (let y = 36; y < 56; y++) {
      x = x0 + Math.round(Math.sin(y * 0.35 + w * 1.6 + i * 1.3) * 2.5);
      p.rect(x, y, 2, 1, i % 2 ? FA.gun[3] : S[2]);
      if (y % 5 === 0) p.px(x, y, S[4]);
    }
    p.px(x, 56, FA.red[4]);
  }
  // the eye: a steel ball ringed with plates
  p.circle(32, 26, 15, S[2]);
  p.circle(31, 25, 14, S[3]);
  p.ellipse(28, 19, 8, 5, S[5]);
  p.px(24, 17, S[7]);
  for (let a = 0; a < 8; a++) {
    const x = Math.round(32 + Math.cos(a * 0.785) * 13);
    const y = Math.round(26 + Math.sin(a * 0.785) * 13);
    p.rect(x - 1, y - 1, 2, 2, S[1]);
  }
  // the lens: an iris of plates round a red pupil (wider while it charges)
  const r = P.open ? 8 : 6;
  p.circle(33, 27, r + 2, FA.gun[1]);
  p.circle(33, 27, r, FA.red[2]);
  p.circle(33, 27, r - 2, FA.red[3]);
  p.circle(33, 27, Math.max(1, r - 4), FA.red[4]);
  p.rect(31, 24, 2, 2, FA.red[6]);
}

/** Drone factory (64x56, anchor 32, 46): a squat machine, a launch hatch on top, a red beacon, warning stripes round its base. P.open: the hatch open. */
function drawDroneFactory(p, P) {
  const S = FA.steel;
  const G = FA.gun;
  p.rect(6, 44, 52, 8, S[1]);
  faStripes(p, 8, 44, 48, 4, 3);
  faPlate(p, 10, 20, 44, 25, S, 4);
  p.rect(14, 26, 36, 14, G[2]);
  // a conveyor slot down the front, drone parts ready on it
  p.rect(16, 30, 32, 6, G[1]);
  for (let x = 18; x < 46; x += 7) { p.rect(x, 31, 4, 3, S[4]); p.px(x + 1, 31, FA.red[4]); }
  // pipes up the sides
  for (const x of [8, 52]) { p.rect(x, 18, 4, 26, S[2]); p.rect(x, 18, 1, 26, S[4]); p.rect(x - 1, 24, 6, 2, S[3]); }
  // the hatch on top
  p.round(18, 12, 28, 10, S[3], 3);
  p.rect(19, 12, 26, 1, S[5]);
  if (P.open) {
    p.round(20, 13, 24, 7, OUTLINE, 2);
    p.rect(22, 15, 20, 3, FA.red[2]);
    p.rect(26, 16, 12, 1, FA.red[4]);
  } else {
    p.rect(31, 13, 2, 8, S[1]);
    for (const x of [22, 40]) faRivet(p, x, 15);
  }
  // the beacon
  p.rect(30, 6, 4, 6, S[2]);
  p.round(29, 2, 6, 5, FA.red[3], 2);
  p.px(30, 3, FA.red[6]);
}

/** Drone (32x24): a little quadrotor, a red light under its body. P.spin 0/1: its rotors. */
function drawDrone(p, P) {
  const S = FA.steel;
  for (const [x, y] of [[4, 6], [22, 6]]) {
    p.rect(x + 2, y + 2, 2, 3, S[2]);
    if (P.spin) p.rect(x - 1, y, 9, 1, S[5]);
    else { p.rect(x + 1, y, 3, 1, S[5]); p.rect(x + 4, y + 1, 3, 1, S[4]); }
  }
  p.rect(6, 9, 20, 2, S[2]);
  p.round(10, 8, 12, 9, S[3], 3);
  p.rect(11, 8, 9, 1, S[5]);
  p.rect(13, 12, 6, 3, FA.red[3]);
  p.px(14, 12, FA.red[6]);
  p.rect(14, 17, 4, 2, S[1]);
}

/**
 * Jeffery (96x96, anchor 48, 84): a giant war robot, a tall plated body on thick legs, a domed head with a broad red
 * visor, smokestacks on its back. Its arm-gun and arm-blade are drawn live.
 */
function drawJeffery(p, P) {
  const b = P.bob || 0;
  const S = FA.steel;
  const G = FA.gun;
  // smokestacks on its back
  for (const [x, h] of [[30, 16], [37, 12]]) {
    p.rect(x, 20 + b - h, 5, h + 6, S[2]);
    p.rect(x, 20 + b - h, 1, h + 6, S[4]);
    p.rect(x - 1, 20 + b - h, 7, 2, S[1]);
  }
  // legs: thick pistons and great feet
  const swing = [0, 3, 0, -3][P.step || 0];
  for (const side of [-1, 1]) {
    const lx = 48 + side * 9 - 5 + side * swing;
    p.rect(lx, 62, 10, 20, side > 0 ? S[3] : S[2]);
    p.rect(lx, 62, 2, 20, side > 0 ? S[5] : S[3]);
    p.rect(lx + 3, 66, 4, 8, G[2]);
    p.rect(lx + 4, 66, 2, 8, S[5]);
    p.round(lx - 3, 82, 16, 7, S[2], 2);
    p.rect(lx - 3, 82, 16, 1, S[4]);
  }
  // the hips and the great chest
  p.rect(34, 58 + b, 28, 7, G[2]);
  faPlate(p, 28, 26 + b, 40, 34, S, 5);
  p.poly([[30, 30 + b], [48, 28 + b], [48, 56 + b], [30, 54 + b]], S[4]);
  faStripes(p, 32, 54 + b, 32, 3, 3);
  // the reactor in its chest
  p.circle(48, 42 + b, 7, G[1]);
  p.circle(48, 42 + b, 5, FA.red[3]);
  p.circle(47, 41 + b, 3, FA.red[4]);
  p.px(46, 40 + b, FA.red[6]);
  for (const a of [0, 1.57, 3.14, 4.71]) p.rect(Math.round(48 + Math.cos(a) * 9) - 1, Math.round(42 + b + Math.sin(a) * 9) - 1, 2, 2, S[6]);
  // shoulders
  p.round(20, 24 + b, 14, 14, S[3], 4);
  p.rect(21, 25 + b, 12, 1, S[5]);
  p.round(62, 24 + b, 14, 14, S[3], 4);
  p.rect(63, 25 + b, 12, 1, S[5]);
  // the head: a dome sunk between the shoulders, a broad visor
  p.round(38, 10 + b, 22, 18, S[3], 7);
  p.round(39, 10 + b, 12, 7, S[5], 4);
  p.rect(39, 18 + b, 20, 5, G[1]);
  faLight(p, 41, 19 + b, 16, 3);
  p.rect(41, 25 + b, 16, 2, S[2]);
}

/**
 * Tesla bot: a slender lady robot. A tall tesla coil rises off the back of her helmet like a high ponytail (copper
 * windings between porcelain collars, a steel ball on top), copper braids fall past her shoulders, and two lashed eye
 * lenses glow in a smooth faceplate. A fitted chest plate with a glowing capacitor heart, a narrow waist, a flared
 * skirt of insulator plates, long legs in heeled boots, and a copper-wound gauntlet on her near arm ending in two
 * prongs (the bolt leaps from between them). Her electricity is drawn live. P.bob, P.step (walking).
 */
function drawTeslaBot(p, P) {
  const b = P.bob || 0;
  const S = FA.steel;
  const G = FA.gun;
  const R = FA.red;
  const C = ['#4a2012', '#7a3a1e', '#a8582c', '#d88a4a', '#f4c08a'];   // copper, darkest first
  const I = ['#8a8070', '#d8ccbc', '#f4ece0'];                         // porcelain insulators
  // the coil ponytail: a cable from the back of her helmet up into a tall wound coil, the ball on top
  p.rect(26, 15 + b, 3, 5, G[3]);
  p.rect(23, 6 + b, 5, 13, S[2]);
  for (let y = 7; y < 18; y += 2) { p.rect(22, y + b, 7, 1, C[2]); p.px(22, y + b, C[4]); p.px(28, y + b, C[1]); }
  p.rect(21, 18 + b, 9, 2, I[1]); p.rect(21, 18 + b, 9, 1, I[2]);
  p.rect(22, 5 + b, 7, 1, I[1]);
  p.circle(25, 3 + b, 4, S[4]);
  p.circle(24, 2 + b, 2, S[6]);
  p.px(23, 1 + b, '#ffffff');
  // long legs: slim thighs under the skirt, knee pads, heeled boots, a red seam down each
  const swing = [0, 2, 0, -2][P.step || 0];
  for (const side of [-1, 1]) {
    const near = side > 0;
    const lx = 32 + side * 2 - (side < 0 ? 3 : 0) + side * swing;
    p.rect(lx, 42, 4, 6, near ? S[3] : S[2]);
    p.rect(lx, 42, 1, 6, near ? S[5] : S[3]);
    p.rect(lx - 1, 47, 5, 3, near ? C[3] : C[2]);              // copper knee caps
    p.px(lx, 47, C[4]);
    p.rect(lx, 50, 3, 5, near ? G[3] : G[2]);
    p.px(lx + 1, 52, R[4]);
    p.rect(lx - 1, 55, 5, 3, near ? S[4] : S[3]);              // the boot
    p.rect(lx + 3, 56, 2, 2, G[1]);                            // its pointed toe
    p.px(lx - 1, 58, G[2]);                                    // the heel
  }
  // the far arm, behind
  p.rect(25, 23 + b, 3, 7, S[2]); p.rect(25, 30 + b, 3, 5, G[3]); p.rect(24, 35 + b, 4, 2, C[1]);
  // the flared skirt: insulator plates fanning out from the waist, a copper hem
  p.poly([[28, 34 + b], [37, 34 + b], [42, 43 + b], [23, 43 + b]], S[3]);
  p.poly([[28, 34 + b], [32, 34 + b], [31, 43 + b], [23, 43 + b]], S[5]);
  for (const [x0, x1] of [[29, 26], [32, 32], [35, 38]]) p.line(x0, 35 + b, x1, 42 + b, S[2]);
  p.rect(23, 42 + b, 20, 2, C[2]); p.rect(23, 42 + b, 20, 1, C[4]);
  for (const x of [25, 30, 35, 40]) p.px(x, 43 + b, I[2]);
  p.rect(28, 33 + b, 9, 2, G[2]);                              // the belt
  p.rect(31, 33 + b, 3, 2, R[4]); p.px(31, 33 + b, R[6]);
  // a narrow waist and a fitted chest plate, copper traces running down to the capacitor heart
  p.poly([[27, 22 + b], [38, 22 + b], [38, 26 + b], [36, 33 + b], [29, 33 + b], [27, 26 + b]], S[3]);
  p.poly([[27, 22 + b], [32, 22 + b], [32, 33 + b], [29, 33 + b], [27, 26 + b]], S[5]);
  p.round(28, 23 + b, 5, 4, S[6], 2); p.round(33, 23 + b, 5, 4, S[4], 2);   // the shaped bust plates
  p.line(30, 27 + b, 31, 30 + b, C[3]); p.line(36, 27 + b, 34, 30 + b, C[2]);
  p.round(30, 28 + b, 5, 5, G[1], 2);
  p.rect(31, 29 + b, 3, 3, R[4]); p.px(31, 29 + b, R[6]); p.px(33, 31 + b, R[3]);
  // small rounded shoulder caps, insulator rings on them
  p.round(24, 21 + b, 5, 4, S[4], 2); p.rect(25, 24 + b, 3, 1, I[1]);
  p.round(36, 21 + b, 5, 4, S[5], 2); p.rect(37, 24 + b, 3, 1, I[2]);
  // the neck, in rings
  p.rect(31, 19 + b, 4, 3, G[3]); p.rect(31, 20 + b, 4, 1, C[3]);
  // the head: a rounded helmet, a smooth faceplate, lashed eye lenses, a hint of lips
  p.round(28, 8 + b, 12, 12, S[4], 5);
  p.round(29, 8 + b, 7, 5, S[6], 3);
  p.round(32, 11 + b, 8, 8, S[5], 3);
  p.rect(33, 14 + b, 2, 2, R[4]); p.px(33, 14 + b, R[6]);
  p.rect(37, 14 + b, 2, 2, R[4]); p.px(37, 14 + b, R[6]);
  p.rect(33, 13 + b, 3, 1, G[0]); p.px(35, 12 + b, G[0]);     // lashes
  p.rect(37, 13 + b, 3, 1, G[0]); p.px(39, 12 + b, G[0]);
  p.rect(36, 17 + b, 2, 1, R[3]);
  // a coil earpiece, and copper braids falling from under the helmet past her shoulders
  p.round(28, 12 + b, 4, 5, I[1], 1); p.rect(29, 13 + b, 2, 3, C[2]); p.px(29, 13 + b, C[4]);
  for (let y = 17; y < 27; y++) {
    const x = 27 + ((y >> 1) % 2);
    p.px(x, y + b, y % 2 ? C[1] : C[3]);
    p.px(x + 1, y + b, y % 2 ? C[3] : C[2]);
  }
  p.px(28, 27 + b, R[4]);
  // the near arm: a slim upper arm, then the copper-wound gauntlet held out, two prongs at its end
  p.rect(37, 24 + b, 3, 5, S[4]); p.rect(37, 24 + b, 1, 5, S[6]);
  p.rect(39, 28 + b, 9, 6, S[3]);
  p.rect(39, 28 + b, 9, 1, S[5]);
  for (let x = 40; x < 47; x += 2) { p.rect(x, 29 + b, 1, 4, C[2]); p.px(x, 29 + b, C[4]); }
  p.rect(47, 28 + b, 2, 6, I[1]); p.rect(47, 28 + b, 1, 6, I[2]);
  p.rect(49, 28 + b, 3, 2, S[5]); p.rect(49, 32 + b, 3, 2, S[4]);
  p.px(51, 28 + b, C[4]); p.px(51, 33 + b, C[4]);
  p.px(50, 31 + b, '#ffffff');
}

/**
 * The factory defence system (64x64): a squat armoured pedestal bolted to the floor, a turning head on top (its two
 * opposed laser barrels are drawn live). P.hot: the head's seam glowing (firing).
 */
function drawDefenceTurret(p, P) {
  const S = FA.steel;
  const G = FA.gun;
  p.rect(10, 52, 44, 6, S[1]);
  faStripes(p, 12, 52, 40, 3, 3);
  p.poly([[14, 52], [20, 34], [44, 34], [50, 52]], S[3]);
  p.poly([[14, 52], [20, 34], [32, 34], [32, 52]], S[4]);
  for (const x of [18, 44]) faRivet(p, x, 48);
  // the turning head: a squat drum
  p.round(16, 20, 32, 18, S[3], 6);
  p.round(17, 20, 18, 8, S[5], 4);
  p.rect(18, 30, 28, 2, P.hot ? FA.red[4] : FA.red[2]);
  p.round(26, 24, 12, 7, G[1], 2);
  p.rect(28, 26, 8, 3, FA.red[3]);
  p.px(28, 26, FA.red[6]);
}

/**
 * The All Seeing Eye (64x64, anchor 32, 58): a floating robot eye. A steel ball held up by a hover jet, stabiliser
 * fins either side and an antenna on top, all round one big camera lens: a focus ring, dark glass and a shutter iris
 * round a glowing red sensor core. P.look -1/0/1: where the lens turns; P.jet 0/1: the jet's flicker; P.open: the
 * iris wide (latched on).
 */
function drawAllSeeingEye(p, P) {
  const S = FA.steel;
  const G = FA.gun;
  const look = P.look || 0;
  // the hover jet under it, its flame flickering
  p.rect(28, 41, 8, 4, S[2]); p.rect(28, 41, 8, 1, S[4]);
  p.rect(29, 45, 6, 2, G[2]);
  p.rect(30, 47, 4, P.jet ? 4 : 3, FA.hot[2]);
  p.rect(31, 47, 2, P.jet ? 6 : 4, FA.hot[4]);
  // the stabiliser fins, red lights at their tips
  for (const side of [-1, 1]) {
    const x = side < 0 ? 9 : 49;
    p.poly(side < 0 ? [[18, 20], [9, 24], [9, 34], [18, 32]] : [[46, 20], [55, 24], [55, 34], [46, 32]], S[side < 0 ? 4 : 2]);
    p.rect(x, 25, 6, 1, S[6]);
    p.rect(side < 0 ? 9 : 54, 28, 1, 4, FA.red[4]);
  }
  // the antenna, and its blinking tip
  p.rect(31, 5, 2, 8, S[3]); p.rect(31, 5, 1, 8, S[5]);
  p.rect(30, 3, 4, 3, FA.red[3]); p.px(31, 3, FA.red[6]);
  // the body: a steel ball with a seam round it and rivets
  p.circle(32, 27, 15, S[2]);
  p.circle(31, 26, 14, S[3]);
  p.ellipse(27, 19, 7, 4, S[5]);
  p.px(23, 17, S[7]);
  p.rect(18, 36, 28, 1, S[1]);
  for (const [x, y] of [[20, 16], [44, 16], [18, 31], [46, 31]]) { p.px(x, y, S[6]); p.px(x + 1, y + 1, S[1]); }
  // the camera lens: a steel focus ring with grip notches round dark glass
  const lx = 32 + look * 3;
  p.circle(lx, 28, 10, G[1]);
  p.circle(lx, 28, 9, S[5]);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    p.px(Math.round(lx + Math.cos(a) * 9), Math.round(28 + Math.sin(a) * 9), S[7]);
  }
  p.circle(lx, 28, 7, G[0]);
  p.circle(lx, 28, 6, '#1a0a0e');
  // the shutter iris: six blades closing round the sensor core (wider open once it has latched on)
  const r = P.open ? 5 : 4;
  const blade = [];
  for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + 0.26; blade.push([Math.round(lx + Math.cos(a) * r), Math.round(28 + Math.sin(a) * r)]); }
  p.poly(blade, G[3]);
  for (const [x, y] of blade) p.line(x, y, Math.round(lx + (x - lx) * 0.35), Math.round(28 + (y - 28) * 0.35), G[4]);
  const cr = P.open ? 2 : 1;
  p.rect(lx - cr, 28 - cr, cr * 2 + 1, cr * 2 + 1, FA.red[3]);
  p.rect(lx - cr + 1, 28 - cr + 1, Math.max(1, cr * 2 - 1), Math.max(1, cr * 2 - 1), FA.red[5]);
  p.px(lx, 28, FA.red[6]);
  // targeting ticks either side of the core, and a glint off the glass
  p.rect(lx - 6, 28, 2, 1, FA.red[2]); p.rect(lx + 5, 28, 2, 1, FA.red[2]);
  p.rect(lx - 4, 24, 2, 1, '#9aa4b4'); p.px(lx - 5, 25, '#9aa4b4');
}

/**
 * Robo pounder (96x96, anchor 48, 82): a hulking, buff robot. Huge striped pauldrons, a broad armoured chest with pec
 * plates and a glowing reactor in the sternum, a narrow plated waist, thick legs, and heavy forearms ending in rocket
 * launch sockets at the wrists (the fists are drawn live: on its wrists, loading in, or flying). P.step / P.bob: walking.
 */
function drawRoboPounder(p, P) {
  const b = P.bob || 0;
  const S = FA.steel;
  const G = FA.gun;
  const swing = [0, 3, 0, -3][P.step || 0];
  // thick legs, knee guards, heavy feet
  for (const side of [-1, 1]) {
    const lx = 48 + side * 9 - 6 + side * swing;
    const near = side > 0;
    p.round(lx - 1, 60, 14, 10, near ? S[3] : S[2], 3);           // the thigh
    p.rect(lx, 70, 12, 10, near ? S[3] : S[2]);                     // the shin
    p.rect(lx, 70, 2, 10, near ? S[5] : S[3]);
    p.round(lx + 1, 66, 10, 6, near ? S[5] : S[4], 2);              // the knee guard
    p.px(lx + 6, 68, FA.red[4]);
    p.round(lx - 3, 79, 19, 6, S[2], 2);                            // the foot
    p.rect(lx - 3, 79, 19, 1, S[4]);
  }
  // the hips and a narrow plated waist (abs)
  p.round(34, 54 + b, 28, 9, S[2], 3);
  faStripes(p, 37, 58 + b, 22, 3, 3);
  p.poly([[38, 44 + b], [58, 44 + b], [56, 56 + b], [40, 56 + b]], S[3]);
  for (const [x, y] of [[41, 46], [49, 46], [41, 51], [49, 51]]) { p.rect(x, y + b, 6, 4, S[4]); p.rect(x, y + b, 6, 1, S[6]); }
  // the broad V of the chest
  p.poly([[20, 24 + b], [76, 24 + b], [64, 46 + b], [32, 46 + b]], S[3]);
  p.poly([[20, 24 + b], [48, 24 + b], [48, 46 + b], [32, 46 + b]], S[4]);
  // pec plates
  p.round(28, 27 + b, 19, 12, S[5], 4); p.rect(30, 27 + b, 15, 1, S[7]);
  p.round(49, 27 + b, 19, 12, S[4], 4); p.rect(51, 27 + b, 15, 1, S[6]);
  // the reactor in the sternum
  p.round(43, 36 + b, 10, 9, G[1], 3);
  p.rect(45, 38 + b, 6, 5, FA.hot[2]); p.rect(46, 39 + b, 4, 3, FA.hot[4]); p.px(47, 39 + b, FA.hot[5]);
  // the traps rising to a small head sunk low between them
  p.poly([[30, 25 + b], [42, 14 + b], [54, 14 + b], [66, 25 + b]], S[2]);
  p.round(41, 12 + b, 15, 13, S[3], 4);
  p.rect(42, 12 + b, 13, 2, S[5]);
  p.rect(43, 17 + b, 11, 4, G[1]);
  faLight(p, 44, 18 + b, 9, 2);
  p.rect(46, 22 + b, 5, 1, G[3]);   // the jaw grille
  // the arms: huge pauldrons, thick biceps, heavy forearms ending in launch sockets at the wrists
  for (const [x, near] of [[12, false], [66, true]]) {
    const R0 = near ? S[3] : S[2];
    p.round(x + 1, 34 + b, 16, 14, R0, 5);                         // the bicep
    p.rect(x + 3, 35 + b, 3, 11, near ? S[5] : S[3]);
    p.rect(x + 2, 47 + b, 14, 3, G[2]);                            // the elbow
    p.round(x, 49 + b, 18, 9, near ? S[4] : S[3], 3);              // the forearm, flaring to the wrist
    p.rect(x + 2, 50 + b, 14, 1, near ? S[6] : S[4]);
    faStripes(p, x + 3, 52 + b, 12, 2, 2);
    p.round(x + 2, 57 + b, 14, 4, G[1], 1);                        // the launch socket
    p.rect(x + 4, 58 + b, 10, 2, FA.hot[1]);
    p.round(x - 2, 18 + b, 22, 17, near ? S[4] : S[3], 7);         // the pauldron over the shoulder
    p.round(x, 18 + b, 16, 6, near ? S[6] : S[5], 4);
    faStripes(p, x + 2, 29 + b, 18, 3, 3);
    faRivet(p, x + 3, 25 + b); faRivet(p, x + 15, 25 + b);
  }
  // exhaust stacks over its back, glowing
  for (const x of [26, 64]) { p.rect(x, 10 + b, 5, 10, G[2]); p.rect(x, 10 + b, 5, 1, S[4]); p.rect(x + 1, 11 + b, 3, 2, FA.hot[2]); }
}

/**
 * A robo pounder's rocket fist (26x20), pointing right: a booster cuff with its nozzle at the back (x 0-6), a heavy
 * steel hand, four fingers curled tight with lit knuckles at the front, a thumb folded across them.
 */
function drawPounderFist(p) {
  const S = FA.steel;
  const G = FA.gun;
  // the booster cuff, its nozzle glowing
  p.rect(0, 6, 2, 8, G[2]);
  p.rect(0, 8, 1, 4, FA.hot[4]);
  p.round(1, 4, 6, 12, G[3], 2);
  p.rect(2, 4, 4, 1, S[4]);
  faStripes(p, 2, 7, 4, 6, 2);
  p.rect(7, 3, 1, 14, S[1]);   // the wrist collar
  // the back of the hand
  p.round(8, 2, 10, 16, S[3], 3);
  p.round(9, 2, 7, 6, S[5], 2);
  faRivet(p, 10, 10);
  // four fingers curled into a fist, knuckles forward
  for (let i = 0; i < 4; i++) {
    const y = 2 + i * 4;
    p.round(16, y, 9, 4, i < 2 ? S[4] : S[3], 1);
    p.rect(22, y + 1, 2, 2, S[6]);   // the knuckle's lit edge
    p.rect(17, y + 3, 7, 1, S[1]);   // the gap between fingers
  }
  // the thumb folded across the bottom fingers
  p.round(11, 14, 10, 4, S[4], 1);
  p.rect(12, 14, 8, 1, S[6]);
}

// Stealth's own glow: the red of her USB plugs, seams and cloak
const STEALTH_RED = ['#4a0a0e', '#941a1e', '#e83a32', '#ff9a8a', '#fff0ec'];
const STEALTH_GLOW = '255, 60, 50';

/**
 * Stealth (80x80, anchor 40, 66; drawn in a 64x64 frame of it shifted 8 right and 16 down, the room above for her
 * hair): a slender infiltrator robot. A sleek helmet with a glowing visor and a port in her
 * ear, a bodysuit of fitted plates traced with red seams, a forearm blade, long legs in heeled boots, and hair of
 * USB cables that rises off her head and floats as if underwater, a plug glowing at each tip.
 * P.bob, P.step (walking), P.wave (0-3): the hair's sway.
 */
function drawStealth(p0, P) {
  const p = faShifted(p0, 8, 16);
  const b = P.bob || 0;
  const S = FA.steel;
  const G = FA.gun;
  const C = STEALTH_RED;
  const w = (P.wave || 0) + (P.step || 0) * 0.5;
  // the hair: USB cables rising from the back of her head, swaying, a plug at each tip
  const cables = [
    { x: 27, len: 20, lean: -0.95, col: G[3] }, { x: 29, len: 25, lean: -0.6, col: S[2] }, { x: 31, len: 27, lean: -0.28, col: FA.red[2] },
    { x: 33, len: 26, lean: 0.02, col: G[3] }, { x: 35, len: 21, lean: 0.35, col: S[2] }, { x: 28, len: 15, lean: -1.5, col: FA.red[2] },
    { x: 36, len: 14, lean: 0.8, col: G[3] },
  ];
  cables.forEach((cb, i) => {
    let x = cb.x;
    let y = 10 + b;
    for (let j = 0; j < cb.len; j++) {
      const k = j / cb.len;
      x = Math.round(cb.x + cb.lean * j + Math.sin(j * 0.28 + w * 1.57 + i * 1.3) * (0.5 + k * 3));
      y = 10 + b - Math.round(j * (0.9 - k * 0.25));
      p.rect(x, y, 2, 1, cb.col);
      if (j % 6 === 3) p.px(x, y, S[5]);
    }
    // the USB plug: a steel shell, the dark slot, a glowing contact
    p.rect(x - 1, y - 4, 4, 4, S[6]);
    p.rect(x - 1, y - 4, 4, 1, S[7]);
    p.rect(x, y - 3, 2, 2, G[0]);
    p.px(x, y - 3, C[3]);
    p.rect(x - 1, y, 4, 1, G[2]);   // the plug's collar
  });
  // long legs: thigh plates, knee pads, heeled boots, a seam glowing down each
  const swing = [0, 2, 0, -2][P.step || 0];
  for (const side of [-1, 1]) {
    const near = side > 0;
    const lx = 32 + side * 2 - (side < 0 ? 3 : 0) + side * swing;
    p.rect(lx, 40, 4, 8, near ? S[3] : S[2]);                 // the thigh
    p.rect(lx, 40, 1, 8, near ? S[5] : S[3]);
    p.rect(lx - 1, 47, 5, 3, near ? S[5] : S[4]);             // the knee pad
    p.rect(lx, 50, 3, 5, near ? G[3] : G[2]);                 // the shin
    p.px(lx + 2, 42, C[2]); p.px(lx + 2, 44, C[2]); p.px(lx + 1, 52, C[2]);
    p.rect(lx - 1, 55, 5, 3, near ? S[3] : S[2]);             // the boot
    p.rect(lx + 3, 56, 2, 2, G[1]);                           // its pointed toe
    p.px(lx - 1, 58, G[2]);                                   // the heel
  }
  // the hips, a belt with a glowing buckle, and hip blades
  p.poly([[27, 37 + b], [38, 37 + b], [39, 42 + b], [26, 42 + b]], S[3]);
  p.rect(27, 37 + b, 11, 2, G[2]);
  p.rect(31, 37 + b, 3, 2, C[2]);
  p.poly([[25, 38 + b], [28, 39 + b], [26, 45 + b]], S[5]);
  // the far arm, behind
  p.rect(25, 24 + b, 3, 7, S[2]); p.rect(25, 31 + b, 3, 6, G[3]); p.rect(25, 37 + b, 3, 2, S[3]);
  // a narrow waist and a fitted chest plate, red seams traced over it
  p.poly([[27, 22 + b], [38, 22 + b], [37, 30 + b], [35, 37 + b], [30, 37 + b], [28, 30 + b]], S[3]);
  p.poly([[27, 22 + b], [32, 22 + b], [32, 37 + b], [30, 37 + b], [28, 30 + b]], S[5]);
  p.line(30, 24 + b, 32, 31 + b, C[2]); p.line(35, 24 + b, 33, 31 + b, C[2]);
  p.rect(32, 31 + b, 1, 5, C[1]);
  p.rect(31, 27 + b, 3, 2, C[3]); p.px(32, 27 + b, C[4]);   // the core
  // small angled shoulder plates
  p.poly([[25, 22 + b], [30, 21 + b], [29, 25 + b], [25, 25 + b]], S[4]);
  p.poly([[35, 21 + b], [40, 22 + b], [40, 25 + b], [36, 25 + b]], S[5]);
  // the neck, in rings
  p.rect(31, 19 + b, 4, 3, G[3]); p.rect(31, 20 + b, 4, 1, S[4]);
  // the head: a sleek helmet, a visor sweeping round, a port in the ear, a faceplate
  p.round(28, 8 + b, 12, 12, S[4], 4);
  p.round(29, 8 + b, 7, 5, S[6], 3);
  p.poly([[31, 12 + b], [41, 11 + b], [41, 15 + b], [32, 16 + b]], G[0]);
  p.rect(33, 13 + b, 7, 1, C[3]);
  p.px(39, 13 + b, C[4]);
  p.rect(35, 16 + b, 4, 3, S[5]); p.rect(36, 17 + b, 3, 1, G[2]);   // the faceplate's mouth grille
  p.round(28, 12 + b, 4, 5, G[2], 1); p.rect(29, 13 + b, 2, 2, G[0]); p.px(29, 13 + b, C[2]);   // the ear port
  // the near arm: slim plates, a long blade along the forearm with a glowing edge
  p.rect(37, 24 + b, 3, 7, S[4]); p.rect(37, 24 + b, 1, 7, S[6]);
  p.rect(38, 31 + b, 3, 6, S[3]); p.px(40, 33 + b, C[2]);
  p.rect(38, 37 + b, 3, 2, S[2]);
  p.poly([[40, 28 + b], [46, 33 + b], [43, 41 + b], [41, 33 + b]], S[6]);
  p.line(41, 29 + b, 44, 39 + b, FA.red[4]);
  p.px(45, 33 + b, '#ffffff');
}

/**
 * Gas enigma (64x64, anchor 32, 50): a hooded robot that hovers, a gas-mask face with two round red lenses, a glass tank
 * of churning poison on its chest, vents along its robe of plates leaking gas (the gas is drawn live).
 */
function drawGasEnigma(p, P) {
  const b = P.bob || 0;
  const S = FA.steel;
  const Gs = FA.gas;
  // the robe of plates, tapering to a point it hovers on
  p.poly([[20, 24 + b], [44, 24 + b], [46, 46 + b], [32, 54 + b], [18, 46 + b]], S[2]);
  p.poly([[20, 24 + b], [32, 24 + b], [32, 54 + b], [18, 46 + b]], S[3]);
  for (const y of [32, 40]) p.line(20, y + b, 44, y + b, S[1]);
  // vents leaking gas along its hem
  for (const x of [22, 30, 38]) { p.rect(x, 44 + b, 4, 2, OUTLINE); p.rect(x + 1, 44 + b, 2, 1, Gs[2]); }
  // the tank on its chest: glass, churning green
  p.round(26, 28 + b, 12, 12, FA.gun[1], 3);
  p.round(27, 29 + b, 10, 10, Gs[1], 3);
  p.ellipse(31, 34 + b, 3, 2, Gs[2]);
  p.ellipse(34, 32 + b, 2, 1, Gs[3]);
  p.px(28, 30 + b, '#ffffff');
  // the hood
  p.poly([[22, 26 + b], [24, 10 + b], [32, 4 + b], [40, 10 + b], [42, 26 + b]], S[2]);
  p.poly([[22, 26 + b], [24, 10 + b], [32, 4 + b], [32, 26 + b]], S[3]);
  p.line(25, 10 + b, 32, 5 + b, S[5]);
  // the mask: two round lenses, a filter canister for a mouth
  p.round(25, 12 + b, 14, 13, S[4], 4);
  for (const x of [28, 35]) { p.circle(x, 17 + b, 3, FA.gun[1]); p.circle(x, 17 + b, 2, FA.red[3]); p.px(x - 1, 16 + b, FA.red[6]); }
  p.round(29, 21 + b, 7, 5, S[2], 2);
  p.rect(30, 22 + b, 5, 1, Gs[2]);
  p.rect(30, 24 + b, 5, 1, Gs[1]);
}

// ---------- B0mb3R ----------

/**
 * B0mb3R (128x112, anchor 64, 100): a squat elite war mech in factory steel. A broad armoured hull with a vented
 * grille and a hazard band rides on one big jet engine (its flame is drawn live), a domed turret head sits on top
 * behind a visor brim, one red eye glaring out. A bomb mortar rises off each shoulder, angled up and out, fed by an
 * ammo drum of red-banded bombs, and a heavy cannon at each side of the hull points forwards, its muzzle end-on.
 * P.eye: the eye's glow (0 dim, 1 bright); P.recoil: the cannons kicked back; P.lob: the mortars kicked back.
 */
function drawBomb3r(p, P) {
  const S = FA.steel;
  const G = FA.gun;
  const R = FA.red;
  const k = P.lob || 0;
  const kc = P.recoil || 0;
  // ---- the mortars (drawn first: the shoulders sit over their bases) ----
  for (const side of [-1, 1]) {
    const bx = 64 + side * 32;
    const by = 52;
    let mx = 64 + side * 46;
    let my = 20;
    const len = Math.hypot(mx - bx, my - by);
    const dx = (mx - bx) / len;
    const dy = (my - by) / len;
    mx -= dx * k;
    my -= dy * k;
    const nx = -dy;
    const ny = dx;
    const quad = (t0, t1, hw, c) => {
      const ax = bx + (mx - bx) * t0, ay = by + (my - by) * t0;
      const cx = bx + (mx - bx) * t1, cy = by + (my - by) * t1;
      p.poly([[ax + nx * hw, ay + ny * hw], [cx + nx * hw, cy + ny * hw], [cx - nx * hw, cy - ny * hw], [ax - nx * hw, ay - ny * hw]], c);
    };
    quad(0, 1, 7, S[2]);
    quad(0, 1, 4, side < 0 ? S[4] : S[3]);
    quad(0.05, 0.95, 1, side < 0 ? S[6] : S[5]);
    for (const t of [0.35, 0.6]) quad(t, t + 0.06, 7.5, R[3]);
    quad(0.82, 1, 8.5, G[2]);                 // the muzzle brake
    quad(0.84, 0.98, 8.5, S[3]);
    p.ellipse(Math.round(mx), Math.round(my), 7, 4, G[0]);   // its mouth, a bomb's red nose inside
    p.ellipse(Math.round(mx), Math.round(my) + 1, 4, 2, R[2]);
    p.px(Math.round(mx) - 1, Math.round(my), R[4]);
  }
  // ---- the jet engine under it ----
  p.poly([[42, 76], [86, 76], [80, 96], [48, 96]], S[2]);
  p.poly([[42, 76], [64, 76], [64, 96], [48, 96]], S[3]);
  p.rect(44, 77, 40, 1, S[5]);
  for (const x of [50, 57, 64, 71, 78]) { p.rect(x - 1, 80, 2, 12, S[1]); p.px(x - 1, 80, S[4]); }
  p.round(46, 93, 36, 8, G[1], 3);
  p.rect(50, 95, 28, 4, FA.hot[1]);
  p.rect(52, 96, 24, 2, FA.hot[2]);
  p.rect(56, 96, 16, 1, FA.hot[4]);
  faRivet(p, 46, 80); faRivet(p, 81, 80);
  // ---- the hull ----
  p.poly([[28, 46], [100, 46], [110, 62], [100, 80], [28, 80], [18, 62]], S[2]);
  p.poly([[28, 46], [100, 46], [106, 56], [22, 56]], S[4]);
  p.rect(30, 47, 68, 1, S[6]);
  p.poly([[22, 56], [64, 56], [64, 80], [28, 80], [18, 62]], S[3]);
  // its belly plates, tapering down to the engine
  p.poly([[28, 80], [100, 80], [88, 84], [40, 84]], S[2]);
  // the vented grille in its front, red light seeping through the slats
  p.round(46, 58, 36, 16, G[1], 3);
  for (let x = 49; x < 80; x += 4) { p.rect(x, 60, 2, 12, S[3]); p.px(x, 60, S[5]); p.rect(x + 2, 66, 2, 4, R[1]); }
  faStripes(p, 30, 76, 68, 4, 4);
  for (const [x, y] of [[30, 50], [97, 50], [34, 70], [93, 70]]) faRivet(p, x, y);
  // ---- the cannons: heavy barrels at the hull's sides, pointing forwards (at the viewer): a ball mount, a short
  // foreshortened barrel coming towards us, and its muzzle seen end-on, a dark bore glowing red ----
  for (const side of [-1, 1]) {
    const cx = 64 + side * 45;
    const tip = 75 - kc;                       // the muzzle's centre (kicked back up into the mount on recoil)
    // its ball mount in the hull
    p.circle(cx, 61, 8, S[2]);
    p.circle(cx - 1, 60, 6, side < 0 ? S[4] : S[3]);
    p.px(cx - 4, 57, S[6]);
    // the barrel, coming out towards us: lit on its left, a red band round it
    p.rect(cx - 6, 61, 12, tip - 61, S[2]);
    p.rect(cx - 5, 61, 5, tip - 61, S[4]);
    p.rect(cx - 4, 61, 1, tip - 61, S[6]);
    p.rect(cx - 6, 64 - Math.round(kc / 2), 12, 2, R[3]);
    // the muzzle, end-on: a thick ring round a dark bore
    p.ellipse(cx, tip, 8, 6, G[2]);
    p.ellipse(cx, tip - 1, 7, 4, S[5]);
    p.ellipse(cx, tip, 5, 4, G[0]);
    p.ellipse(cx, tip + 1, 3, 2, R[2]);
    p.px(cx - 1, tip, R[4]);
    faRivet(p, cx - side * 4, 58);
  }
  // ---- the shoulders: ammo drums of bombs feeding the mortars ----
  for (const side of [-1, 1]) {
    const cx = 64 + side * 34;
    p.round(cx - 11, 38, 22, 18, S[side < 0 ? 4 : 3], 6);
    p.rect(cx - 8, 39, 16, 1, S[6]);
    p.rect(cx - 11, 46, 22, 2, S[1]);
    // the bombs' noses poking out of the drum, red-banded
    for (const bx of [-6, 0, 6]) {
      p.circle(cx + bx, 52, 3, G[2]);
      p.rect(cx + bx - 3, 52, 6, 1, R[3]);
      p.px(cx + bx - 1, 51, S[5]);
    }
    faRivet(p, cx - side * 7, 42);
  }
  // ---- the turret head ----
  p.rect(48, 40, 32, 8, S[1]);                  // the collar it turns on
  p.rect(48, 42, 32, 1, S[3]);
  p.round(44, 14, 40, 30, S[3], 13);
  p.round(45, 14, 30, 16, S[4], 10);
  p.ellipse(56, 21, 8, 4, S[5]);
  p.px(52, 19, S[7]);
  for (const side of [-1, 1]) for (const y of [32, 35, 38]) p.rect(64 + side * 17 - 2, y, 4, 1, S[1]);   // cheek vents
  // the visor brim over its eye
  p.poly([[42, 27], [86, 27], [82, 31], [46, 31]], S[2]);
  p.rect(43, 27, 42, 1, S[6]);
  // the eye: a steel socket, a red lens
  p.circle(64, 36, 8, G[1]);
  p.circle(64, 36, 6, R[1]);
  p.circle(64, 36, 5, R[2]);
  p.circle(64, 36, 3, P.eye ? R[4] : R[3]);
  p.circle(64, 36, 1, P.eye ? R[6] : R[5]);
  p.rect(60, 33, 2, 1, '#ffffff');
  // an antenna off the back of the dome, a warning light on its tip
  p.rect(77, 6, 2, 10, S[4]);
  p.rect(77, 6, 1, 10, S[6]);
  p.rect(76, 3, 4, 3, R[3]);
  p.px(76, 3, R[6]);
}

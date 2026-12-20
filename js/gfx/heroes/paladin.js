// Paladin: a holy knight in light grey plate with worn gold trim: a closed, crested helm under a pale hood,
// a tabard with the sun on it and a ragged, dusty blue cape. A round, ringed shield is strapped to his off arm (gone
// while it's thrown: the `bare` frames); his mace, a spiked ball of light on a chain, is drawn separately.
// The colours are kept muted on purpose: grey rather than white, nothing strongly saturated but the mace's light.

const PALADIN_LOOK = {
  plate: ['#363a43', '#5c626d', '#868c96', '#abb0b7', '#ced1d4'],   // light grey steel, darkest first
  cloth: ['#5f5e60', '#8b8984', '#b0ada5', '#cbc8bf'],              // the hood and the cape's lining
  blue: ['#1d2534', '#303e57', '#485c7c', '#7086a4'],
  gold: ['#43341a', '#7c6636', '#ab9555', '#d6c58c'],
  light: ['#c9a65a', '#ead48e', '#fbf3d0'],                         // the mace's head
};

/** The round shield, centred on (cx, cy): a gold rim, rings of grey steel and blue, a star on the boss. */
function drawSunShield(p, cx, cy, r) {
  const { blue: B, gold: G, plate: W } = PALADIN_LOOK;
  p.circle(cx, cy, r, G[2]);
  p.circle(cx, cy, r - 1, W[3]);
  p.circle(cx, cy, r * 0.76, B[2]);
  p.circle(cx, cy, r * 0.58, W[3]);
  const boss = r * 0.42;
  p.circle(cx, cy, boss, B[1]);
  // the light across its curve: bright at the top left, shaded at the bottom right
  for (let a = 0; a < TAU; a += 0.5 / r) {
    const lit = Math.cos(a + Math.PI * 0.75);
    if (Math.abs(lit) < 0.6) continue;
    const put = (d, c) => p.px(cx + Math.cos(a) * d, cy + Math.sin(a) * d, c);
    put(r - 0.4, lit > 0 ? G[3] : G[1]);
    put(r * 0.88, lit > 0 ? W[4] : W[2]);
    put(r * 0.68, lit > 0 ? B[3] : B[1]);
  }
  if (r < 6) { p.rect(cx - 1, cy - 1, 2, 2, G[3]); return; }
  const star = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? boss * 0.5 : boss * 1.15;
    star.push([cx + 0.5 + Math.cos(a) * d, cy + 0.5 + Math.sin(a) * d]);
  }
  p.poly(star, G[3]);
}

/** The mace's head, centred on (cx, cy): a ball full of light in a gold band, steel spikes all round it. */
function drawMaceBall(p, cx, cy, r) {
  const { plate: W, gold: G, light: T } = PALADIN_LOOK;
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const tip = r + Math.max(2, r * 0.65);
    const w = r * 0.38;
    p.poly([[cx + 0.5 + c * r * 0.7 - s * w, cy + 0.5 + s * r * 0.7 + c * w], [cx + 0.5 + c * tip, cy + 0.5 + s * tip], [cx + 0.5 + c * r * 0.7 + s * w, cy + 0.5 + s * r * 0.7 - c * w]], W[2]);
    p.line(cx + c * r * 0.8, cy + s * r * 0.8, cx + c * (tip - 1), cy + s * (tip - 1), W[4]);
  }
  p.circle(cx, cy, r, T[0]);
  p.circle(cx - 0.6, cy - 0.6, r - 1, T[1]);
  p.circle(cx - r * 0.3, cy - r * 0.35, r * 0.36, T[2]);
  p.rect(cx - r + 1, cy, r * 2 - 1, 1, G[1]);
  p.rect(cx, cy - r + 1, 1, r * 2 - 1, G[1]);
}

/** A chain from (x0, y0) to (x1, y1), hanging `sag` px in the middle (or bowed `bow` px to its left): links turned flat and edge-on by turns. */
function drawMaceChain(ctx, x0, y0, x1, y1, sag = 0, bow = 0) {
  const { plate: W } = PALADIN_LOOK;
  const len = dist(x0, y0, x1, y1) || 1;
  const n = Math.max(1, Math.round((len + sag) / 4));
  const bx = ((y1 - y0) / len) * bow;
  const by = sag - ((x1 - x0) / len) * bow;
  const at = (i) => { const k = i / n; const m = 4 * k * (1 - k); return [Math.round(lerp(x0, x1, k) + bx * m), Math.round(lerp(y0, y1, k) + by * m)]; };
  ctx.fillStyle = OUTLINE;
  for (let i = 0; i <= n; i++) { const [x, y] = at(i); ctx.fillRect(x - 2, y - 2, 5, 5); }
  for (let i = 0; i <= n; i++) {
    const [x, y] = at(i);
    ctx.fillStyle = i % 2 ? W[2] : W[3];
    if (i % 2) ctx.fillRect(x, y - 1, 1, 3); else ctx.fillRect(x - 1, y - 1, 3, 3);
    if (i % 2) continue;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x, y, 1, 1);
  }
}

const FLAIL_TIP = 17;   // px from the hand to the ring at the end of the mace's handle

/** His mace whole: the handle from the hand at (x, y) along angle a, and its chain out to the ball at (bx, by). */
function drawFlail(ctx, x, y, a, bx, by, { sag = 0, turn = 0 } = {}) {
  const h = Sprites.weapons.sunMace;
  const ball = Sprites.projectiles.sunMaceBall;
  drawMaceChain(ctx, x + Math.cos(a) * FLAIL_TIP, y + Math.sin(a) * FLAIL_TIP, bx, by, sag);
  drawRotated(ctx, h.img, x, y, h.pivotX, h.pivotY, a);
  drawRotated(ctx, ball, bx, by, ball.width / 2, ball.height / 2, turn);
}

/**
 * His mace arm while he swings (drawPaladin's `swinging` frames leave it off): from the shoulder at (sx, sy) to the fist
 * at (hx, hy), bent at the elbow. Drawn as it looks facing right.
 */
function drawPaladinArm(ctx, sx, sy, hx, hy) {
  const { plate: W, gold: G } = PALADIN_LOOK;
  const bone = 9;   // px: the upper arm, and the forearm
  const d = Math.max(1, dist(sx, sy, hx, hy));
  const out = Math.sqrt(Math.max(0, bone * bone - (d * d) / 4));
  // the elbow drops below the line from shoulder to fist
  const side = hx >= sx ? 1 : -1;
  const ex = (sx + hx) / 2 - ((hy - sy) / d) * out * side;
  const ey = (sy + hy) / 2 + ((hx - sx) / d) * out * side;
  const limb = (x0, y0, x1, y1, w, color, dy = 0) => {
    ctx.fillStyle = color;
    for (let i = 0; i <= 10; i++) ctx.fillRect(Math.round(lerp(x0, x1, i / 10) - w / 2), Math.round(lerp(y0, y1, i / 10) - w / 2) + dy, w, w);
  };
  const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  limb(sx, sy, ex, ey, 6, OUTLINE);
  limb(ex, ey, hx, hy, 6, OUTLINE);
  box(hx - 4, hy - 4, 7, 7, OUTLINE);
  limb(sx, sy, ex, ey, 4, W[1]);
  limb(sx, sy, ex, ey, 2, W[2]);
  limb(ex, ey, hx, hy, 4, W[2]);
  limb(ex, ey, hx, hy, 2, W[3], -1);
  box(ex - 2, ey - 2, 4, 4, G[1]);   // the elbow cop
  box(ex - 2, ey - 2, 3, 2, G[2]);
  // the gauntlet, closed round the handle
  box(hx - 3, hy - 3, 5, 5, W[1]);
  box(hx - 3, hy - 3, 5, 2, W[3]);
  box(hx - 1, hy - 1, 1, 3, W[0]);
}

/** The closed helm, over the hood: a grey dome, a gold cross over the face, slits for eyes, a crest of spikes. */
function drawPaladinHelm(p, P) {
  const { b, hb } = P;
  const { plate: W, cloth: C, gold: G } = PALADIN_LOOK;
  // the hood round it, falling onto the shoulders behind
  p.poly([[26, 24 + b], [25, 13 + b], [28, 8 + b], [33, 6 + b], [38, 7 + b], [41, 11 + b], [41, 15 + b], [31, 15 + b], [31, 24 + b]], C[2]);
  p.poly([[25, 14 + b], [28, 14 + b], [28, 23 + b], [26 + P.sw, 27 + hb], [23 + P.sw, 26 + hb]], C[1]);
  p.line(27, 10 + b, 32, 7 + b, C[3]);
  p.line(26, 14 + b, 25 + P.sw, 23 + hb, C[2]);
  p.line(29, 13 + b, 28, 23 + b, C[0]);
  // the helm, set into it
  p.round(29, 9 + b, 12, 15, W[2], 3);
  p.rect(30, 11 + b, 4, 11, W[3]);
  p.rect(31, 10 + b, 5, 1, W[4]);
  p.rect(30, 12 + b, 1, 5, W[4]);
  p.rect(39, 12 + b, 2, 9, W[1]);
  p.rect(32, 23 + b, 7, 1, W[1]);
  // eye slits in the dark either side of the nose bar
  p.rect(31, 16 + b, 10, 2, '#0e0f14');
  if (P.eyes !== 'blink') {
    p.rect(33, 16 + b, 2, 1, '#e6d08a');
    p.rect(38, 16 + b, 2, 1, '#e6d08a');
  }
  // gold brow and nose bar, the cross of it
  p.rect(30, 14 + b, 11, 2, G[2]);
  p.rect(30, 14 + b, 7, 1, G[3]);
  p.rect(36, 9 + b, 1, 15, G[3]);
  p.rect(37, 9 + b, 1, 14, G[1]);
  // breathing slots
  for (const x of [32, 34, 39]) p.rect(x, 19 + b, 1, 3, W[0]);
  // crest: three spikes, the middle one tallest
  p.rect(34, 8 + b, 6, 1, G[1]);
  p.rect(36, 2 + b, 1, 7, G[3]);
  p.rect(37, 4 + b, 1, 5, G[1]);
  p.rect(34, 5 + b, 1, 3, G[2]);
  p.rect(39, 5 + b, 1, 3, G[2]);
}

function drawPaladin(p, P) {
  const { b, s } = P;
  const { plate: W, cloth: C, blue: B, gold: G } = PALADIN_LOOK;
  const L = RAMP.leather;
  const f = P.cf;

  // the cape: dusty blue, a pale lining down its edge, the hem torn to points
  p.poly([[28, 24 + b], [34, 24 + b], [33, 34 + b], [32, 50], [30, 47], [28, 53], [25 + f, 49], [22 + f, 54], [19 + f, 49], [15 + f, 52], [13 + f, 47], [9 + f, 48], [15 + f, 37 + b], [24, 26 + b]], B[1]);
  p.line(24, 27 + b, 15 + f, 37 + b, C[1]);
  p.line(15 + f, 37 + b, 10 + f, 47, C[1]);
  p.line(17 + f, 37 + b, 12 + f, 46, B[2]);
  p.line(21 + f, 46, 20 + f, 49, B[0]);
  p.line(29, 31 + b, 27 + f, 48, B[0]);

  // greaves with worn gold knee cops
  const xb = cuteLeg(p, 29, 29 - s, P.lb, [W[0], W[0], W[1]], [W[0], W[1], W[2]], 55, null, 4);
  const xf = cuteLeg(p, 35, 35 + s, P.lf, [W[1], W[2], W[3]], [W[1], W[2], W[3]], 55, null, 4);
  if (!CUTE_SITTING) {
    for (const [xAt, lift, c, hi] of [[xb, P.lb, G[1], G[2]], [xf, P.lf, G[2], G[3]]]) {
      p.rect(xAt(49), 48 - lift, 4, 2, c);
      p.px(xAt(49), 48 - lift, hi);
    }
  }

  // hip plates, and the long tabard: pale cloth with a blue panel and the sun on it
  const hem = Math.round(s / 3);
  p.poly([[28, 34 + b], [40, 34 + b], [41 + hem, 41 + b], [27 + hem, 41 + b]], W[1]);
  p.poly([[28, 34 + b], [31, 34 + b], [30 + hem, 41 + b], [27 + hem, 41 + b]], W[2]);
  p.rect(28 + hem, 38 + b, 12, 1, W[0]);
  p.poly([[31, 35 + b], [38, 35 + b], [39 + hem, 48 + b], [36 + hem, 46 + b], [34 + hem, 49 + b], [30 + hem, 47 + b]], C[2]);
  p.line(31, 35 + b, 30 + hem, 46 + b, C[3]);
  p.poly([[33, 35 + b], [37, 35 + b], [37 + hem, 45 + b], [32 + hem, 45 + b]], B[2]);
  p.rect(33 + hem, 39 + b, 3, 3, G[2]);
  p.px(34 + hem, 40 + b, G[3]);
  for (const [dx, dy] of [[0, -2], [0, 3]]) p.px(34 + hem + dx, 40 + b + dy, G[2]);

  // breastplate with a sun and sword on it, a leather belt
  p.poly([[27, 24 + b], [41, 24 + b], [41, 29 + b], [40, 34 + b], [28, 34 + b], [27, 29 + b]], W[2]);
  p.rect(29, 26 + b, 3, 5, W[3]);
  p.rect(38, 26 + b, 2, 8, W[1]);
  p.circle(35, 28 + b, 2, G[2]);
  p.rect(35, 26 + b, 1, 7, G[3]);
  p.rect(28, 33 + b, 12, 2, L[1]);
  p.rect(28, 33 + b, 12, 1, L[2]);
  p.rect(34, 33 + b, 3, 2, G[2]);
  p.px(34, 33 + b, G[3]);
  // the hood's collar, wrapped round his neck
  p.poly([[26, 23 + b], [40, 23 + b], [41, 25 + b], [36, 27 + b], [29, 26 + b]], C[2]);
  p.line(28, 25 + b, 36, 26 + b, C[1]);

  drawPaladinHelm(p, P);

  // off arm: pauldron, forearm, and the round shield strapped to it
  const o = P.ba;
  p.rect(24 + Math.round(o / 2), 27 + b, 4, 7, W[1]);
  if (P.bare) p.round(23 + o, 34 + b, 5, 4, W[1], 1);
  p.round(23, 23 + b, 8, 6, W[2], 2);
  p.rect(24, 24 + b, 5, 1, W[4]);
  p.rect(24, 28 + b, 6, 1, G[2]);
  if (!P.bare) drawSunShield(p, 23 + o, 36 + b, 11);

  if (P.swinging) return;   // (drawPaladinArm draws the other one)

  // mace arm: pauldron, upper arm, vambrace and gauntlet, the hand ahead of his hip
  p.poly([[38, 28 + b], [42, 28 + b], [44, 35 + b], [40, 35 + b]], W[2]);
  p.line(41, 28 + b, 43, 34 + b, W[1]);
  p.rect(39, 32 + b, 5, 1, G[1]);
  p.round(40, 35 + b, 5, 4, W[1], 1);
  p.rect(41, 35 + b, 3, 1, W[3]);
  p.round(36, 23 + b, 8, 6, W[2], 2);
  p.rect(37, 24 + b, 5, 1, W[4]);
  p.rect(37, 28 + b, 6, 1, G[2]);
}

/** His frames, plus `bare`: the same without the shield, for while it's out flying. */
function buildPaladinFrames() {
  const frames = buildCuteHero(drawPaladin);
  frames.bare = buildCuteHero((p, P) => drawPaladin(p, { ...P, bare: true }));
  return frames;
}

/**
 * His frame while he swings the mace, without that arm. `lean` (-2 to 2) is how far ahead of him the ball is: the shield
 * arm and cape are thrown the other way. Painted the first time each is needed.
 */
const PALADIN_SWING_FRAMES = new Map();
function paladinSwingFrame(moving, time, lean, bare) {
  const anim = moving ? 'walk' : 'idle';
  const i = Math.floor(time * CUTE.fps[anim]) % CUTE_POSES[anim].length;
  const key = `${anim}${i},${lean},${bare}`;
  let frame = PALADIN_SWING_FRAMES.get(key);
  if (!frame) {
    const P = CUTE_POSES[anim][i];
    const img = PixelArt.make(64, 64, (p) => drawPaladin(p, { ...P, bare, swinging: true, ba: -lean, cf: P.cf - lean, sw: P.sw - Math.sign(lean) }), OUTLINE, 0.5);
    frame = { img, flash: PixelArt.silhouette(img) };
    PALADIN_SWING_FRAMES.set(key, frame);
  }
  return frame;
}

/** His mace, thrown shield, the WAR SHOUT buff's icon and the HUD icons (Sprites.icons.paladin). */
function buildPaladinSprites() {
  const { plate: W, blue: B, gold: G } = PALADIN_LOOK;
  const L = RAMP.leather;
  // his mace in two parts (drawFlail puts them together): the handle, lying along +x, and the spiked ball on its chain
  Sprites.weapons.sunMace = { pivotX: 6, pivotY: 4, img: PixelArt.make(24, 9, (p) => {
    p.poly([[1, 4.5], [4, 2], [4, 7]], G[2]);
    p.rect(4, 3, 14, 3, L[1]);
    p.rect(4, 3, 14, 1, L[3]);
    for (let i = 6; i < 14; i += 2) p.rect(i, 3, 1, 3, B[1]);
    p.rect(17, 2, 4, 5, G[2]);
    p.rect(17, 2, 4, 1, G[3]);
    p.rect(17, 6, 4, 1, G[1]);
    p.rect(21, 4, 2, 1, W[3]);   // the ring its chain hangs from
  }, OUTLINE, 0.5) };
  Sprites.projectiles.sunMaceBall = PixelArt.make(19, 19, (p) => drawMaceBall(p, 9, 9, 5), OUTLINE, 0.5);
  Sprites.projectiles.sunShield = PixelArt.make(31, 31, (p) => drawSunShield(p, 15, 15, 13), OUTLINE, 0.5);

  const horn = (p, x, y) => {   // a war horn, its bell to the right
    p.poly([[x, y + 7], [x + 2, y + 9], [x + 8, y + 7], [x + 12, y + 10], [x + 12, y - 1], [x + 8, y + 3], [x + 3, y + 6]], G[2]);
    p.line(x + 2, y + 6, x + 11, y + 1, G[3]);
    p.rect(x + 11, y, 2, 10, W[4]);
  };
  Sprites.pickups.buff_shout = PixelArt.make(18, 18, (p) => {
    p.circle(9, 9, 8, B[0]);
    p.circle(9, 9, 7, B[2]);
    horn(p, 2, 4);
  }, OUTLINE);

  const icon = (fn) => PixelArt.bevel(PixelArt.make(28, 28, fn, OUTLINE));
  const arc = (p, cx, cy, rx, ry, from, to, color, size = 2) => {
    for (let a = from; a < to; a += 0.08) p.rect(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, size, size, color);
  };
  const links = (p, pts) => pts.forEach(([x, y], i) => { p.rect(x - 1, y - 1, 3, 3, W[i % 2 ? 2 : 4]); p.px(x, y, W[0]); });
  Sprites.icons.paladin = {
    // the mace, light wheeling round it
    primary: icon((p) => {
      arc(p, 13, 13, 12, 12, 0.6, 2.9, G[2]);
      arc(p, 13, 13, 12, 12, 3.7, 6.0, G[3]);
      p.line(5, 22, 12, 15, L[1], 3);
      p.line(5, 22, 12, 15, L[3], 1);
      p.rect(11, 13, 4, 4, G[2]);
      links(p, [[14, 11], [16, 9], [18, 9]]);
      drawMaceBall(p, 20, 14, 4);
    }),
    // the shield flying off, speed lines behind it
    secondary: icon((p) => {
      for (const [y, w] of [[7, 5], [13, 7], [19, 5]]) p.rect(0, y, w, 2, G[3]);
      drawSunShield(p, 16, 14, 11);
    }),
    // the dome
    e: icon((p) => {
      p.ellipse(14, 21, 13, 4, B[1]);
      for (let y = 4; y <= 21; y++) {
        const w = 12 * Math.sqrt(1 - ((21 - y) / 18) ** 2);
        p.rect(14 - w, y, w * 2, 1, 'rgba(112, 134, 164, 0.85)');
      }
      arc(p, 13, 21, 12, 18, Math.PI, TAU, G[3]);
      arc(p, 13, 21, 12, 3, 0, Math.PI, G[2]);
      drawSunShield(p, 14, 15, 6);
    }),
    // the war horn blowing
    f: icon((p) => {
      horn(p, 2, 10);
      for (const r of [5, 9, 13]) arc(p, 13, 14, r, r, -0.7, 0.75, r === 9 ? G[2] : G[3], 2);
    }),
    // the mace driven into the ground, cracks running out
    q: icon((p) => {
      for (const pts of [[[13, 19], [7, 21], [4, 26]], [[13, 19], [12, 23], [14, 27]], [[13, 19], [20, 21], [24, 26]], [[13, 19], [22, 18], [27, 20]], [[13, 19], [5, 18], [0, 20]]]) {
        for (let i = 1; i < pts.length; i++) { p.line(...pts[i - 1], ...pts[i], G[1], 3); p.line(...pts[i - 1], ...pts[i], G[3], 1); }
      }
      links(p, [[14, 1], [14, 4], [14, 7], [14, 10]]);
      drawMaceBall(p, 14, 16, 5);
    }),
  };
}

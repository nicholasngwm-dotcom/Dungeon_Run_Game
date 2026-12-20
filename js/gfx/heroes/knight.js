// Knight: a stout young knight in a closed great helm (eyes glinting through
// the slit), red plume and cape, steel plate, red tabard with a gold cross
// and a red heater shield on his off arm. The greatblade is drawn separately.
// P.guard: the shield is up. The shield itself is then drawn by the hero
// (Sprites.heroes.warrior.shield, so it can follow the aim): his off arm
// reaches forward to it and the sword arm is drawn back at his hip.

/** The red heater shield, top centre at (cx, y): steel rim, gold cross with a ruby boss. hw = half width. */
function drawKnightShield(p, cx, y, hw, h) {
  const S = RAMP.steel;
  const R = RAMP.red;
  const G = CUTE.brass;
  const straight = Math.round(h * 0.5);
  const half = (j) => (j < straight ? hw : Math.max(1, Math.round(hw * Math.sqrt(1 - ((j - straight + 1) / (h - straight + 1)) ** 1.7))));
  for (let j = 0; j < h; j++) {
    const w = half(j);
    p.rect(cx - w, y + j, w * 2, 1, S[3]);
    p.px(cx - w, y + j, S[4]);                          // rim catching the light
    p.px(cx + w - 1, y + j, S[1]);                      // rim in shadow
    if (j === 0 || j >= h - 2) continue;
    p.rect(cx - w + 1, y + j, w - 1, 1, R[3]);
    p.rect(cx, y + j, w - 1, 1, R[2]);
  }
  p.rect(cx - hw, y, hw * 2 - 1, 1, S[5]);
  const bar = y + Math.round(h * 0.3);
  p.rect(cx - 1, y + 2, 2, h - 5, G[2]);
  p.rect(cx - 1, y + 2, 1, h - 5, G[3]);
  p.rect(cx - hw + 2, bar, hw * 2 - 4, 2, G[2]);
  p.rect(cx - hw + 2, bar, hw * 2 - 4, 1, G[3]);
  p.rect(cx - 1, bar, 2, 2, '#d0303a');
  p.px(cx - 1, bar, '#ff9a8a');
}

function drawKnight(p, P) {
  const { b, hb, s } = P;
  const S = RAMP.steel;
  const R = RAMP.red;
  const G = CUTE.brass;
  const L = RAMP.leather;
  const f = P.cf;

  // both hands on the sword: the shield goes on his back
  if (P.bothless) drawKnightShield(p, 23 + Math.round(f / 2), 25 + b, 6, 16);

  // red cape
  p.poly([[28, 24 + b], [34, 24 + b], [33, 34 + b], [32, 48], [28, 51], [23 + f, 51],
    [20 + f, 49], [22, 38 + b], [25, 28 + b]], R[2]);
  p.line(26, 28 + b, 22 + f, 48, R[3]);
  p.line(29, 31 + b, 27 + f, 49, R[1]);

  // plate greaves with knee cops and sabatons, square under the hips
  const xb = cuteLeg(p, 29, 29 - s, P.lb, [S[0], S[1], S[2]], [S[0], S[1], S[2]], 55, null, 4);
  const xf = cuteLeg(p, 35, 35 + s, P.lf, [S[1], S[3], S[4]], [S[1], S[2], S[4]], 55, null, 4);
  if (!CUTE_SITTING) {
    for (const [xAt, lift, c, hi] of [[xb, P.lb, S[2], S[3]], [xf, P.lf, S[4], S[5]]]) {
      p.rect(xAt(49), 48 - lift, 4, 2, c);
      p.px(xAt(49), 48 - lift, hi);
    }
  }

  // faulds (hip plates), close to the body, and the red tabard down the middle
  const hem = Math.round(s / 3);
  p.poly([[28, 34 + b], [40, 34 + b], [41 + hem, 42 + b], [27 + hem, 42 + b]], S[2]);
  p.poly([[28, 34 + b], [31, 34 + b], [30 + hem, 42 + b], [27 + hem, 42 + b]], S[3]);
  p.rect(28, 37 + b, 12, 1, S[1]);
  p.rect(28 + hem, 40 + b, 12, 1, S[1]);
  p.poly([[32, 35 + b], [37, 35 + b], [38 + hem, 45 + b], [31 + hem, 45 + b]], R[2]);
  p.line(32, 35 + b, 31 + hem, 43 + b, R[3]);
  p.rect(31 + hem, 44 + b, 7, 1, G[2]);
  p.rect(34 + hem, 37 + b, 1, 5, G[3]);
  p.rect(33 + hem, 38 + b, 3, 1, G[3]);

  // breastplate with a centre ridge, narrowing to the belt
  p.poly([[27, 24 + b], [41, 24 + b], [41, 29 + b], [40, 34 + b], [28, 34 + b], [27, 29 + b]], S[3]);
  p.rect(29, 26 + b, 3, 5, S[4]);
  p.rect(38, 26 + b, 2, 8, S[2]);
  p.rect(34, 25 + b, 1, 8, S[5]);
  p.rect(35, 25 + b, 1, 8, S[1]);
  p.rect(28, 33 + b, 12, 2, L[2]);
  p.rect(28, 33 + b, 12, 1, L[3]);
  p.rect(34, 33 + b, 2, 2, G[3]);

  // red plume rising from a gold holder and falling behind the helm
  const hs = P.hs;
  p.poly([[35, 7 + b], [34, 3 + b], [30, 2 + b], [25, 4 + b], [22 + hs, 8 + hb], [20 + hs, 14 + hb],
    [22 + hs, 17 + hb], [25 + hs, 13 + hb], [28, 9 + b]], R[2]);
  p.line(32, 3 + b, 26, 4 + b, R[4]);
  p.line(25, 5 + b, 22 + hs, 11 + hb, R[3]);
  p.line(29, 7 + b, 23 + hs, 14 + hb, R[1]);

  // great helm: a big round bucket like the other heroes' heads, eye slit, nose ridge, breathing holes
  p.round(29, 22 + b, 10, 3, S[1], 1);              // gorget in its shadow
  p.round(26, 7 + b, 15, 16, S[3], 4);
  p.rect(27, 11 + b, 4, 9, S[4]);
  p.rect(29, 9 + b, 5, 1, S[5]);
  p.rect(28, 11 + b, 1, 5, S[5]);
  p.rect(39, 11 + b, 2, 8, S[2]);
  p.rect(30, 22 + b, 7, 1, S[1]);
  p.rect(28, 20 + b, 11, 1, S[2]);
  p.rect(29, 14 + b, 12, 1, G[2]);                  // brass brow band
  p.rect(29, 14 + b, 4, 1, G[3]);
  p.rect(30, 15 + b, 11, 3, '#0b0a10');             // eye slit
  if (P.eyes !== 'blink') {
    for (const x of [32, 37]) {                     // eyes glinting in the dark
      p.rect(x, 16 + b, 2, 1, '#9ad0ff');
      p.px(x, 16 + b, '#e8f6ff');
    }
  }
  p.rect(35, 8 + b, 1, 6, S[5]);                    // nose ridge
  p.rect(35, 15 + b, 1, 6, S[4]);
  for (const [x, y] of [[37, 19], [39, 19], [38, 21], [33, 19], [31, 19], [32, 21]]) p.px(x, y + b, S[0]);
  p.rect(33, 5 + b, 4, 2, G[2]);                    // plume holder
  p.rect(33, 5 + b, 2, 1, G[3]);

  if (P.guard) {
    // off arm held out in front, its gauntlet behind the shield
    p.poly([[37, 25 + b], [41, 25 + b], [46, 28 + b], [46, 32 + b], [42, 32 + b], [37, 29 + b]], S[2]);
    p.line(40, 25 + b, 45, 28 + b, S[4]);
    p.round(36, 23 + b, 6, 6, S[3], 2);
    p.rect(37, 24 + b, 3, 1, S[5]);
    // sword arm drawn back: elbow out behind, gauntlet on the grip by his hip
    p.poly([[25, 27 + b], [29, 27 + b], [27, 34 + b], [23, 34 + b]], S[2]);
    p.line(25, 28 + b, 23, 33 + b, S[4]);
    p.round(23, 34 + b, 5, 4, S[1], 1);
    p.rect(24, 34 + b, 3, 1, S[4]);
    p.round(24, 23 + b, 7, 6, S[3], 2);
    p.rect(25, 24 + b, 4, 1, S[5]);
    p.rect(25, 28 + b, 5, 1, S[1]);
    return;
  }

  if (P.bothless) return;

  // off arm: pauldron, then the shield strapped over the forearm
  const o = P.ba;
  p.rect(24 + Math.round(o / 2), 27 + b, 4, 5, S[2]);
  p.round(24, 23 + b, 7, 6, S[3], 2);
  p.rect(25, 24 + b, 4, 1, S[5]);
  p.rect(25, 28 + b, 5, 1, S[1]);
  drawKnightShield(p, 24 + o, 28 + b, 6, 16);
  if (P.armless) return;

  // sword arm: pauldron, upper arm, vambrace and gauntlet in one line, the hand ahead of his hip
  p.poly([[38, 28 + b], [42, 28 + b], [44, 35 + b], [40, 35 + b]], S[3]);
  p.line(38, 29 + b, 40, 34 + b, S[4]);
  p.line(41, 28 + b, 43, 34 + b, S[1]);
  p.rect(39, 31 + b, 4, 1, S[1]);
  p.round(40, 35 + b, 5, 4, S[2], 1);
  p.rect(41, 35 + b, 3, 1, S[4]);
  p.round(36, 23 + b, 7, 6, S[3], 2);
  p.rect(37, 24 + b, 4, 1, S[5]);
  p.rect(37, 28 + b, 5, 1, S[1]);
}

/** A heavy man in plate: slow, planted strides that sink as each foot lands. */
const KNIGHT_POSES = cutePoses({ ib: [0, 0, 0, 1, 1, 1, 1, 0], wb: [2, 1, -1, 0, 2, 1, -1, 0], trail: 1 });
const KNIGHT_FPS = { idle: 7, walk: 15 };

/**
 * The knight's frames, plus `guard` (idle / walk with the shield up) and the raised `shield` itself. For moving his arms
 * (Warrior.armPose): `armless` (no sword arm), `bothless` (neither, the shield on his back) and the `pauldron` over each shoulder.
 */
function buildKnightFrames() {
  const build = (extra) => buildCuteHero((p, P) => drawKnight(p, { ...P, ...extra }), null, KNIGHT_POSES, KNIGHT_FPS);
  const frames = build({});
  frames.guard = build({ guard: true });
  frames.armless = build({ armless: true });
  frames.bothless = build({ bothless: true });
  frames.pauldron = PixelArt.make(11, 10, (p) => {
    const S = RAMP.steel;
    p.round(2, 2, 7, 6, S[3], 2);
    p.rect(3, 3, 4, 1, S[5]);
    p.rect(3, 7, 5, 1, S[1]);
  }, OUTLINE, 0.5);
  const img = PixelArt.make(20, 26, (p) => drawKnightShield(p, 10, 2, 8, 22), OUTLINE, 0.5);
  frames.shield = { img, flash: PixelArt.silhouette(img), pivotX: 10, pivotY: 12 };
  return frames;
}

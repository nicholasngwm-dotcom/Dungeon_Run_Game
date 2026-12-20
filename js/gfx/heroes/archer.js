// Archer: a medieval longbow archer in a green hood with a dagged capelet,
// laced leather jerkin, chestnut braid, brown hose and tall folded boots,
// and a quiver of red-fletched arrows. The longbow is drawn separately.

function drawArcher(p, P) {
  const { b, hb, s } = P;
  const GR = ['#121e10', '#22361a', '#345226', '#4a6e32', '#6a8e44'];   // forest green
  const LN = ['#7a6a4a', '#b8a67e', '#e0d2aa', '#f8f0d8'];              // linen
  const BR = ['#1e1612', '#33261e', '#4c3a2c', '#6a523e'];              // brown hose
  const HA = ['#3a1a0e', '#66301a', '#944a26', '#bc6a36', '#dc9050'];   // chestnut hair
  const L = RAMP.leather;
  const G = CUTE.brass;
  const Sk = RAMP.skin;
  const FL = '#c84040';

  // quiver on the back with arrows
  p.poly(shift([[19, 21], [24, 19], [28, 35], [23, 36]], b), L[2]);
  p.line(20, 22 + b, 24, 35 + b, L[3]);
  p.line(23, 20 + b, 27, 34 + b, L[1]);
  p.round(18, 19 + b, 7, 3, L[1], 1);
  for (const [x0, x1, tip] of [[20, 16, FL], [22, 19, LN[2]], [24, 23, FL]]) {
    p.line(x0, 19 + b, x1, 12 + b, L[4]);
    p.rect(x1 - 1, 9 + b, 2, 3, tip);
  }

  // pointed hood tail hanging down the back
  p.poly([[26, 13 + b], [30, 13 + b], [28, 21 + b], [23 + P.sw, 31 + hb], [21 + P.sw, 30 + hb], [25, 20 + b]], GR[1]);
  p.line(27, 15 + b, 22 + P.sw, 30 + hb, GR[2]);

  // back arm in a linen sleeve
  if (!P.armless) {
    const ba = P.ba;
    p.poly([[28, 24 + b], [31, 25 + b], [30 + ba, 32 + b], [26 + ba, 33 + b]], LN[1]);
    p.rect(26 + ba, 32 + b, 3, 2, Sk[1]);
  }

  // brown hose, tall folded boots
  cuteLeg(p, 29, 29 - s, P.lb, [BR[0], BR[1], BR[2]], [L[0], L[1], L[2]], 50, L[2]);
  cuteLeg(p, 34, 34 + s, P.lf, [BR[1], BR[2], BR[3]], [L[1], L[2], L[3]], 50, L[4]);

  // green tunic skirt with a dagged hem
  const hem = Math.round(s / 2);
  p.poly([[28, 33 + b], [38, 33 + b], [41 + hem, 44 + b], [25 + hem, 44 + b]], GR[2]);
  p.poly([[28, 33 + b], [31, 33 + b], [28 + hem, 44 + b], [25 + hem, 44 + b]], GR[3]);
  p.poly([[36, 33 + b], [38, 33 + b], [41 + hem, 44 + b], [38 + hem, 44 + b]], GR[1]);
  for (let x = 25; x <= 39; x += 3) {
    const c = x < 36 ? GR[2] : GR[1];
    p.rect(x + hem, 44 + b, 2, 1, c);
    p.px(x + hem, 45 + b, c);
  }
  p.line(33, 36 + b, 33 + hem, 43 + b, GR[1]);

  // leather jerkin with front lacing and the quiver strap
  p.round(29, 24 + b, 10, 11, L[3], 1);
  p.rect(29, 25 + b, 3, 8, L[4]);
  p.rect(37, 26 + b, 2, 8, L[2]);
  for (let y = 26; y <= 31; y += 2) { p.px(34, y + b, LN[2]); p.px(35, y + 1 + b, LN[1]); }
  p.line(29, 24 + b, 38, 33 + b, L[1]);
  // belt and pouch
  p.rect(28, 33 + b, 11, 2, L[1]);
  p.rect(28, 33 + b, 11, 1, L[2]);
  p.rect(31, 33 + b, 2, 2, G[2]);
  p.round(36, 34 + b, 4, 5, L[2], 1);
  p.rect(36, 34 + b, 4, 1, L[4]);
  p.px(38, 36 + b, G[2]);

  // neck and linen collar
  p.rect(32, 22 + b, 4, 3, Sk[1]);
  p.rect(31, 23 + b, 6, 2, LN[2]);
  p.px(32, 23 + b, LN[3]);

  // hooded capelet with a dagged edge
  p.poly(shift([[27, 22], [40, 22], [41, 26], [39, 27], [38, 26], [36, 27], [35, 26],
    [33, 27], [32, 26], [30, 27], [29, 26], [27, 27]], b), GR[2]);
  p.rect(28, 22 + b, 12, 1, GR[3]);
  p.px(29, 23 + b, GR[4]);
  p.line(38, 23 + b, 40, 25 + b, GR[1]);

  // face, fringe, hood, braid over the shoulder
  cuteFace(p, P, ['#1e3a1a', '#3a6a2a', '#6a9a3a', '#a8cc6a']);
  cuteBangs(p, P, HA);
  cuteHood(p, P, GR);
  for (let y = 22; y <= 31; y++) {
    p.rect(29, y + (y > 26 ? hb : b), 2, 1, y % 2 === 0 ? HA[3] : HA[2]);
  }
  p.rect(29, 32 + hb, 2, 1, GR[3]);
  p.px(29, 33 + hb, HA[2]);
  p.px(30, 34 + hb, HA[1]);

  if (P.armless) return;   // (drawArcherShot draws both arms)

  // bow arm: linen sleeve, leather bracer, bare hand; held out in front with the bow (by her side when she sits)
  p.round(36, 26 + b, 5, 5, LN[2], 1);
  p.rect(37, 27 + b, 2, 1, LN[3]);
  if (CUTE_SITTING) {
    p.rect(38, 30 + b, 4, 4, L[2]);
    p.rect(38, 30 + b, 4, 1, L[4]);
    p.rect(38, 32 + b, 4, 1, L[1]);
    p.rect(39, 34 + b, 3, 3, Sk[2]);
    p.px(39, 34 + b, Sk[3]);
  } else {
    p.rect(40, 28 + b, 4, 4, L[2]);
    p.rect(40, 28 + b, 4, 1, L[4]);
    p.rect(42, 28 + b, 1, 4, L[1]);
    p.rect(44, 29 + b, 3, 3, Sk[2]);
    p.px(44, 29 + b, Sk[3]);
  }
}

/** Her frames, plus `armless`: the same without either arm, for while she's shooting (drawArcherShot draws them). */
function buildArcherFrames() {
  const frames = buildCuteHero(drawArcher);
  frames.armless = buildCuteHero((p, P) => drawArcher(p, { ...P, armless: true }));
  return frames;
}

// Shooting, all measured from her feet as it looks facing right
const ARCHER_SHOT = {
  bowShoulder: [6, -22], drawShoulder: [-3, -24],
  restHand: [13, -20], restAngle: 0.25, restDrawHand: [-4, -17],   // where her hands are when she isn't shooting
  quiver: [-9, -38],
  reach: 10,      // px from her shoulder to the bow, held out
  draw: 8,        // px the string is pulled back at full draw
  bends: 4,       // how many steps the stave bends through
  bows: [],       // the stave, without its string, at each of them (painted when first needed)
};

/** The longbow bent by k (0 slack, 1 full draw), without its string: { img, back, half } (the nocks: px behind the grip, and above / below it). */
function archerBow(k) {
  const i = Math.round(clamp(k, 0, 1) * ARCHER_SHOT.bends);
  if (ARCHER_SHOT.bows[i]) return ARCHER_SHOT.bows[i];
  const bend = i / ARCHER_SHOT.bends;
  const back = 7 + Math.round(bend * 3);
  const half = 20 - Math.round(bend * 2);
  const L = RAMP.leather;
  const YEW = ['#3a2412', '#6a4420', '#9a6a34', '#c8965a'];
  const img = PixelArt.make(18, 43, (p) => {
    for (let y = -half; y <= half; y++) {
      const x = 12 - back + Math.round(back * Math.cos((y / half) * (Math.PI / 2)));
      const grip = Math.abs(y) < 4;
      const w = Math.abs(y) > half - 4 ? 2 : 3;
      p.rect(x, 21 + y, w, 1, grip ? L[1] : YEW[2]);
      p.px(x, 21 + y, grip ? L[3] : YEW[3]);
      if (w === 3) p.px(x + 2, 21 + y, grip ? L[0] : YEW[1]);
    }
    p.rect(12, 17, 3, 1, '#c84040');
    p.rect(12, 25, 3, 1, '#c84040');
    for (const y of [21 - half, 20 + half]) p.rect(12 - back, y, 2, 2, '#e8dcc0');
  }, OUTLINE, 0.5);
  return (ARCHER_SHOT.bows[i] = { img, back, half });
}

/**
 * Where everything is at one moment of a shot. `dir` is the way she's aiming (as it looks facing right) and `ready` how far
 * she has raised the bow (0-1). `k` is how far she is through getting the next arrow off (0 the last one has just left,
 * 1 she's ready to loose); `quick` skips the reach to the quiver. `pull` (0-1) is how far back the string comes.
 */
function archerShotPose({ dir, ready, k, pull, quick = false }) {
  const A = ARCHER_SHOT;
  const ease = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
  const [cos, sin] = [Math.cos(dir), Math.sin(dir)];
  const up = ease(ready);
  const bow = lerpPoint(A.restHand, [A.bowShoulder[0] + cos * A.reach, A.bowShoulder[1] + sin * A.reach], up);
  const angle = lerp(A.restAngle, dir, up);
  const behind = (d) => [bow[0] - Math.cos(angle) * d, bow[1] - Math.sin(angle) * d];
  const slack = archerBow(0).back;
  // let go; back to the quiver; an arrow out of it and onto the string; and drawn
  const [gone, got, nocked] = quick ? [0.18, 0.18, 0.5] : [0.14, 0.36, 0.6];
  let hand;
  let arrow = null;   // { at, angle }
  let string = null;  // where the string is held, if it is
  let bend = 0;
  if (k < gone) {
    hand = behind(slack + A.draw + 3 * ease((k / gone) * 2));   // her hand flicks back off the string
  } else if (k < got) {
    hand = lerpPoint(behind(slack + A.draw + 3), A.quiver, ease((k - gone) / (got - gone)));
  } else if (k < nocked) {
    const t = ease((k - got) / (nocked - got));
    hand = lerpPoint(quick ? behind(slack + A.draw + 3) : A.quiver, behind(slack), t);
    arrow = { at: hand, angle: quick ? angle : lerp(2, angle, t) };   // it comes out head down, and swings up level
  } else {
    bend = pull;
    hand = behind(slack + A.draw * pull);
    arrow = { at: hand, angle };
    string = hand;
  }
  return { bow, angle, hand: lerpPoint(A.restDrawHand, hand, up), arrow, string: string && lerpPoint(A.restDrawHand, string, up), bend, twang: k < gone ? 1 - k / gone : 0 };
}

/** One of her arms: a linen sleeve (and a leather bracer, on the bow arm) from the shoulder to the hand, the elbow out behind her. */
function drawArcherArm(ctx, [sx, sy], [hx, hy], bracer) {
  const LN = ['#7a6a4a', '#b8a67e', '#e0d2aa', '#f8f0d8'];
  const L = RAMP.leather;
  const Sk = RAMP.skin;
  // the bow arm's elbow drops a little; the other one sticks out behind her as she pulls
  const side = (bracer ? hx >= sx : hy > sy) ? 1 : -1;
  heroArm(ctx, [sx, sy], [hx, hy], {
    upper: [LN[1], LN[2]], fore: bracer ? [L[2], L[4]] : [LN[1], LN[3]], hand: [Sk[2], Sk[3]], bone: bracer ? 5.5 : 8, side,
  });
}

/** Her arms, the bow, its string and the arrow in `pose` (archerShotPose), over an `armless` frame. ctx: at her feet, facing right. */
function drawArcherShot(ctx, pose, bob = 0, arrowImg = Sprites.projectiles.arrow) {
  const A = ARCHER_SHOT;
  const down = ([x, y]) => [x, y + bob];
  const bow = down(pose.bow);
  const hand = down(pose.hand);
  const { img, back, half } = archerBow(pose.bend);
  const [cos, sin] = [Math.cos(pose.angle), Math.sin(pose.angle)];
  const on = (along, off) => [bow[0] + cos * along - sin * off, bow[1] + sin * along + cos * off];
  const arrow = () => {
    if (!pose.arrow) return;
    const [x, y] = down(pose.arrow.at);
    drawRotated(ctx, arrowImg, x, y, 1, arrowImg.height / 2, pose.arrow.angle);
  };
  drawRotated(ctx, img, bow[0], bow[1], 12, 21, pose.angle);
  // the string: to her fingers, or humming where it has sprung back to
  const mid = pose.string ? down(pose.string) : on(-back + Math.sin(pose.twang * 22) * 2.5 * pose.twang, 0);
  for (const end of [on(-back, -half), on(-back, half)]) PFX.line(ctx, end[0], end[1], mid[0], mid[1], '#efe6d2', 1);
  drawArcherArm(ctx, down(A.bowShoulder), bow, true);
  arrow();   // (resting on her bow hand)
  drawArcherArm(ctx, down(A.drawShoulder), hand, false);
}

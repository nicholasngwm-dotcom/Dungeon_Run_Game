// The heroes' moving parts, on top of their painted frames. Looks only: nothing here changes a hit, a speed or a cooldown.
//  - heroArm: an arm drawn live from the shoulder to wherever the hand is, bending at the elbow
//  - HERO_DETAILS / drawHeroDetails: the little things always going on about each hero (a shine up a blade, notes off a lute)

const MOTION = {
  stopFps: 14,                    // the cape and hair swinging on after a stop
  habitAfter: 4, habitEvery: 7,   // s standing still before an idle habit, and between them
  habits: { warrior: 1.9, rogue: 1.5 },   // s each hero's habit lasts
};

/** 0-1, easing in and out. */
const easeInOut = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

/**
 * One arm from the shoulder to the hand. look: { upper, fore, hand } as [base, light] colours, w (thickness), bone (how long each
 * half is) and side (which way the elbow points: 1 or -1). white: drawn as a hit flash.
 */
function heroArm(ctx, [sx, sy], [hx, hy], look, white = false) {
  const { w = 4, side = 1 } = look;
  const tint = (pair) => (white ? ['#ffffff', '#ffffff'] : pair);
  const [upper, fore, glove] = [tint(look.upper), tint(look.fore), tint(look.hand)];
  const edge = white ? '#ffffff' : OUTLINE;
  const d = Math.max(1, dist(sx, sy, hx, hy));
  const bone = Math.max(look.bone, d / 2);
  const out = Math.sqrt(bone * bone - (d * d) / 4) * side;
  const ex = (sx + hx) / 2 - ((hy - sy) / d) * out;
  const ey = (sy + hy) / 2 + ((hx - sx) / d) * out;
  const limb = (x0, y0, x1, y1, t, color, dy = 0) => {
    ctx.fillStyle = color;
    for (let i = 0; i <= 8; i++) ctx.fillRect(Math.round(lerp(x0, x1, i / 8) - t / 2), Math.round(lerp(y0, y1, i / 8) - t / 2) + dy, t, t);
  };
  limb(sx, sy, ex, ey, w + 2, edge);
  limb(ex, ey, hx, hy, w + 1, edge);
  limb(sx, sy, ex, ey, w, upper[0]);
  limb(sx, sy, ex, ey, w - 2, upper[1], -1);
  limb(ex, ey, hx, hy, w - 1, fore[0]);
  limb(ex, ey, hx, hy, w - 3, fore[1], -1);
  const [x, y] = [Math.round(hx), Math.round(hy)];
  ctx.fillStyle = edge;
  ctx.fillRect(x - 2, y - 2, 5, 5);
  ctx.fillStyle = glove[0];
  ctx.fillRect(x - 1, y - 1, 3, 3);
  ctx.fillStyle = glove[1];
  ctx.fillRect(x - 1, y - 1, 2, 1);
}

/** Draws fn(ctx) as one picture at the alpha ctx is set to, so overlapping parts don't show through each other. Centred on the origin. */
function drawFaded(ctx, fn) {
  if (ctx.globalAlpha >= 1) return fn(ctx);
  const layer = (drawFaded.layer ??= Object.assign(document.createElement('canvas'), { width: 160, height: 160 }));
  const c = layer.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, 160, 160);
  c.imageSmoothingEnabled = false;
  c.translate(80, 100);
  fn(c);
  ctx.drawImage(layer, -80, -100);
}

/**
 * What's always going on about each hero. Points are [x, y] px from the feet, facing right; with weapon: true they're
 * [along, up] px from the hand along the weapon instead, so they follow it. every / at: s between showings, and when in that.
 *  shine: a sparkle running from one point to another over `time` s       glint: one that opens and shuts on the spot
 *  motes: `n` bits drifting off a point by `drift`, over `life` s         orbit: `n` lights circling a point at radius r
 *  glow:  soft light breathing round a point
 */
const HERO_DETAILS = {
  warrior: [
    { shine: [[12, 0], [46, 0]], weapon: true, every: 3.2, time: 0.45, color: '#9ad0ff', big: true },
    { glint: [-8, -18], every: 4.6, at: 1.8, color: '#fbe796', armed: true },            // the gold cross on his shield
    { glint: [4, -44], every: 6.1, at: 3.4, color: '#e4e7ee' },                           // his helm
  ],
  rogue: [
    { shine: [[6, 0], [16, 0]], weapon: true, every: 2.7, time: 0.25, color: '#adb2c0' },
    { glint: [6, -31], every: 4.4, at: 1.5, color: '#f0c040' },                           // amber eyes
  ],
  ranger: [
    { shine: [[2, 17], [2, -17]], weapon: true, every: 3.8, time: 0.5, color: '#f0d890' },
    { motes: [-7, -26], n: 3, drift: [-16, 24], life: 2.8, colors: ['#6a8e44', '#4a6e32', '#a8cc6a'], kind: 'leaf' },
    { glint: [-11, -41], every: 5.3, at: 2.1, color: '#ff9a8a' },                         // the arrows in her quiver
  ],
  mage: [
    { glow: [22, 0], weapon: true, r: 11, rgb: '63, 194, 168' },
    { orbit: [22, 0], weapon: true, n: 3, r: 8, speed: 2.6, colors: ['#9cf0d8', '#3fc2a8', '#f0fff8'] },
    { glint: [1, -41], every: 3.7, at: 0.8, color: '#e0c47a' },                           // the star on her hat
    { glint: [-13, -41], every: 3.7, at: 1.3, color: '#e0c47a' },                         // and the one hanging off it
  ],
  priestess: [
    { shine: [[-4, -46], [7, -46]], every: 2.4, time: 0.5, color: '#fbe796' },            // round her halo
    { glint: [23, 0], weapon: true, every: 3.3, at: 1.6, color: '#8aa8ff', big: true },
    { motes: [1, -4], n: 4, spread: 13, drift: [0, -34], life: 2.4, colors: ['#fff6c8', '#fbe796', '#ffffff'], kind: 'dot' },
  ],
  bard: [
    { shine: [[0, 0], [26, 0]], weapon: true, every: 2.9, time: 0.4, color: '#f8e088' },  // along the strings
    { motes: [4, 4], weapon: true, n: 2, drift: [12, -30], life: 2.2, colors: ['#c8b8ff', '#ffd34a'], kind: 'note' },
    { glint: [-3, -41], every: 5, at: 2.4, color: '#fbe796' },                            // the clasp of her feather
  ],
  rocketeer: [
    { shine: [[-2, -40], [8, -40]], every: 3.3, time: 0.4, color: '#e6f6ff' },            // across his goggles
    { motes: [-13, -45], n: 3, spread: 6, drift: [-5, -11], life: 0.7, colors: ['#fff2a0', '#ff8a1e', '#ffd34a'], kind: 'dot' },   // fuses fizzing
    { motes: [33, 3], weapon: true, n: 2, drift: [4, -18], life: 1.8, colors: ['#9a94a0', '#c8c2cc'], kind: 'puff' },
  ],
  baker: [
    { motes: [15, -3], weapon: true, n: 3, spread: 16, drift: [0, 20], life: 1.5, colors: ['#f4ecf0', '#ffffff'], kind: 'dot' },    // flour
    { motes: [1, -50], n: 2, spread: 8, drift: [-5, -14], life: 2, colors: ['#ffffff', '#f4ecf0'], kind: 'puff' },
    { motes: [-8, -28], n: 1, drift: [-8, -22], life: 2.6, colors: ['#f08aa0'], kind: 'heart' },
  ],
  cardmaster: [
    { glow: [0, 0], weapon: true, r: 12, rgb: '220, 180, 76' },
    { shine: [[13, -26], [27, -17]], every: 3, time: 0.4, color: '#fbe796' },             // across his cards
    { motes: [0, 4], weapon: true, n: 3, spread: 8, drift: [0, -20], life: 1.7, kind: 'dot', suit: true },
    { glint: [0, 8], weapon: true, every: 4.2, at: 2, color: '#fff2a0', big: true },
  ],
  paladin: [
    { orbit: [0, 0], weapon: true, n: 3, r: 11, speed: 2, colors: ['#fbf3d0', '#ead48e', '#c9a65a'] },
    { glint: [-9, -13], every: 3.9, at: 1.2, color: '#fbf3d0', armed: true, big: true },  // the sun on his shield
    { shine: [[6, -40], [6, -54]], every: 4.8, time: 0.4, color: '#ead48e' },             // up his crest
  ],
};

// little shapes for the motes, as [x, y] pixels round their middle
const MOTE_SHAPES = {
  dot: [[0, 0], [1, 0], [0, 1], [1, 1]],
  leaf: [[-1, 0], [0, 0], [1, 0], [0, -1], [1, -1], [2, -1]],
  note: [[0, 1], [1, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [2, -1], [2, -2], [2, -3], [3, -3], [4, -2]],
  heart: [[-2, -1], [-1, -1], [1, -1], [2, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]],
  puff: [[-1, -2], [0, -2], [-2, -1], [-1, -1], [0, -1], [1, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1]],
};

/** Draws a hero's HERO_DETAILS at their feet: spot is where the weapon is ({ x, y, a }, null while it can't be seen). */
function drawHeroDetails(ctx, hero, spot) {
  const list = HERO_DETAILS[hero.classId];
  if (!list) return;
  const t = hero.animTime;
  const alpha = ctx.globalAlpha;
  const bob = hero.bob;
  ctx.save();
  ctx.translate(Math.round(hero.x), Math.round(hero.y));
  if (hero.facing < 0) ctx.scale(-1, 1);
  for (const d of list) {
    if (d.weapon ? !spot : d.armed && !hero.shieldAtSide) continue;
    const at = ([u, v]) => {
      if (!d.weapon) return [u, v + bob];
      const [cos, sin] = [Math.cos(spot.a), Math.sin(spot.a)];
      return [spot.x + cos * u + sin * v, spot.y + sin * u - cos * v];
    };
    const spark = ([x, y], size) => {
      if (size >= 1) PFX.star(ctx, Math.round(x), Math.round(y), Math.round(size), d.color, '#ffffff', d.big ? 2 : 1);
    };
    if (d.shine) {
      const k = (t % d.every) / d.time;
      if (k < 1 && hero.habit === null) spark(at(lerpPoint(d.shine[0], d.shine[1], k)), d.big ? 1 + Math.sin(k * Math.PI) * 2 : 1 + Math.sin(k * Math.PI) * 2.4);
    } else if (d.glint) {
      const k = ((t + d.every - d.at) % d.every) / 0.4;
      if (k < 1) spark(at(d.glint), Math.sin(k * Math.PI) * (d.big ? 2.4 : 3.4));
    } else if (d.motes) {
      const colors = d.suit ? CARD_SUITS[hero.trick].colors.slice(1) : d.colors;
      const [x0, y0] = at(d.motes);
      for (let i = 0; i < d.n; i++) {
        const age = t / d.life + i / d.n;
        const k = age % 1;
        const turn = Math.floor(age) * 2.4 + i * 1.7;   // (each one sets off from somewhere a little different)
        const x = x0 + Math.sin(turn) * (d.spread || 0) / 2 + d.drift[0] * k + Math.sin(k * 7 + turn) * 2;
        const y = y0 + d.drift[1] * k;
        ctx.globalAlpha = alpha * Math.min(1, k * 6, (1 - k) * 2.5) * (d.kind === 'puff' ? 0.5 : 0.9);
        ctx.fillStyle = colors[(i + Math.floor(age)) % colors.length];
        for (const [px, py] of MOTE_SHAPES[d.kind]) ctx.fillRect(Math.round(x) + (hero.facing < 0 && d.kind === 'note' ? 2 - px : px), Math.round(y) + py, 1, 1);
      }
      ctx.globalAlpha = alpha;
    } else if (d.orbit) {
      const [x, y] = at(d.orbit);
      for (let i = 0; i < d.n; i++) {
        const a = t * d.speed + (i * TAU) / d.n;
        ctx.fillStyle = d.colors[i % d.colors.length];
        ctx.fillRect(Math.round(x + Math.cos(a) * d.r), Math.round(y + Math.sin(a) * d.r * 0.6), 2, 2);
      }
    } else if (d.glow) {
      const [x, y] = at(d.glow);
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, x, y, d.r, d.rgb, 0.35 + Math.sin(t * 3) * 0.2);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  ctx.restore();
}

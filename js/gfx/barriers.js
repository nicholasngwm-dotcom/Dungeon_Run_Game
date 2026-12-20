// The heroes' barriers: a closed shell of light all round a hero, panelled in a pattern that turns with it, a
// shine sliding down it. The Paladin's Radiant Shield first; the Knight's Tanker block, the Priestess's Aegis and
// the Bard's War Song shield are the same shell, each in its own style. Spawn protection (Player.spawnProtect) is
// blue for everyone, so it's never mistaken for one of theirs. One loop of BARRIER.frames pictures per style, each painted the first time it's needed.

const BARRIER = { rx: 27, ry: 33, up: 18, frames: 24, fps: 14, panels: 10, cache: {} };   // up: its middle, px above the feet

const BARRIER_LINES = (() => {
  const mod = (v, m) => ((v % m) + m) % m;
  const row = Math.sqrt(3);
  const far = (dx, dy) => Math.max(Math.abs(dx), Math.abs(dx) * 0.5 + (Math.abs(dy) * row) / 2);
  /** The middle of a staggered tile (1 wide, h tall): where (x, y) is from it. */
  const tile = (x, y, h) => {
    const r = Math.floor(y / h);
    return [mod(x + mod(r, 2) * 0.5, 1) - 0.5, y - (r + 0.5) * h];
  };
  // Each: is (x, y) on a line of the pattern? One panel is 1 wide, and every pattern repeats every 1 across, so it can turn.
  return {
    hexagons: (x, y) => Math.min(far(mod(x, 1) - 0.5, mod(y, row) - row / 2), far(mod(x - 0.5, 1) - 0.5, mod(y - row / 2, row) - row / 2)) > 0.43,
    bricks: (x, y) => { const [u, v] = tile(x, y, 0.6); return Math.abs(u) > 0.43 || Math.abs(v) > 0.23; },
    crosses: (x, y) => { const [u, v] = tile(x, y, 0.9); return (Math.abs(u) < 0.08 && Math.abs(v) < 0.33) || (Math.abs(v + 0.08) < 0.08 && Math.abs(u) < 0.25); },
    staves: (x, y) => mod(y + 0.16 * Math.sin(x * TAU), 0.34) < 0.1,
  };
})();

// spawn protection's, then each hero's who has a barrier or casts one: the pattern, the light's body, its lines, and its rim (lit, middle, shaded)
const BARRIER_STYLES = {
  spawn:     { lines: 'hexagons', body: [70, 140, 255],  line: [150, 206, 255], rim: [[236, 248, 255], [110, 176, 255], [38, 84, 200]] },
  paladin:   { lines: 'hexagons', body: [236, 212, 142], line: [255, 236, 170], rim: [[255, 255, 246], [246, 224, 150], [196, 164, 92]] },
  warrior:   { lines: 'bricks', body: [168, 180, 204], line: [226, 84, 76],   rim: [[255, 255, 255], [206, 214, 230], [176, 58, 58]] },
  priestess: { lines: 'crosses',  body: [255, 178, 208], line: [255, 255, 255], rim: [[255, 255, 255], [255, 206, 224], [222, 128, 170]] },
  bard:      { lines: 'staves', body: [246, 150, 62],  line: [255, 206, 110], rim: [[255, 246, 214], [255, 176, 84], [184, 92, 34]] },
};

const barrierStyle = (id) => BARRIER_STYLES[id] || BARRIER_STYLES.paladin;

/** A style's sparks, light to dark. */
const barrierSparks = (id) => barrierStyle(id).rim.map((c) => `rgb(${c.join(', ')})`);

function barrierFrame(id, i) {
  const frames = (BARRIER.cache[id] ??= []);
  if (frames[i]) return frames[i];
  const { rx, ry, panels } = BARRIER;
  const style = barrierStyle(id);
  const onLine = BARRIER_LINES[style.lines];
  const [rimLit, rimMid, rimDark] = style.rim;
  const img = document.createElement('canvas');
  img.width = rx * 2 + 2;
  img.height = ry * 2 + 2;
  const ctx = img.getContext('2d');
  const data = ctx.createImageData(img.width, img.height);
  const k = i / BARRIER.frames;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const u = (x + 0.5 - img.width / 2) / rx;
      const v = (y + 0.5 - img.height / 2) / ry;
      const d = Math.hypot(u, v);
      if (d > 1) continue;
      const lit = (-u - v) / Math.SQRT2;   // 1 at the top left, -1 at the bottom right
      let color = style.body;
      let a;
      if (d > 0.955) {   // the rim
        color = lit > 0.45 ? rimLit : lit > -0.5 ? rimMid : rimDark;
        a = 0.95;
      } else {
        // clear in the middle, so the hero's easy to see through it, thickening towards the rim
        a = 0.07 + 0.42 * d ** 4;
        const lon = Math.atan2(u, Math.sqrt(1 - d * d));
        const shine = Math.max(0, 1 - Math.abs(v + u * 0.35 - (k * 3.4 - 1.7)) / 0.3);
        if (onLine((lon / TAU) * panels + k, ((Math.asin(v) * ry) / rx / TAU) * panels)) { a += 0.2 + shine * 0.35; color = style.line; }
        a += shine * 0.14;
        // a glint on its shoulder
        if (d > 0.8 && d < 0.88 && lit > 0.66) { a = 0.85; color = rimLit; }
      }
      data.data.set([...color, Math.round(Math.min(1, a) * 255)], (y * img.width + x) * 4);
    }
  }
  ctx.putImageData(data, 0, 0);
  return (frames[i] = img);
}

/** A barrier in style `id` (BARRIER_STYLES) round someone whose feet are at (x, y), at `time`, `size` times as big. */
function drawBarrier(ctx, id, x, y, time, alpha = 1, size = 1) {
  const img = barrierFrame(id, Math.floor(time * BARRIER.fps) % BARRIER.frames);
  const w = Math.round(img.width * size);
  const h = Math.round(img.height * size);
  const cy = Math.round(y) - BARRIER.up;
  ctx.save();
  ctx.globalAlpha *= alpha * 0.5;
  ctx.globalCompositeOperation = 'lighter';
  PFX.glow(ctx, x, cy, 40 * size, barrierStyle(id).body.join(', '), 0.35);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(img, Math.round(x - w / 2), Math.round(cy - h / 2), w, h);
  ctx.restore();
}

/** The same, `age` seconds after it went up: it swells out of the hero, a touch too far, and settles. */
function drawBarrierRising(ctx, id, x, y, time, age, alpha = 1) {
  const k = clamp(age / 0.28, 0, 1);
  const size = k < 0.7 ? lerp(0.45, 1.1, k / 0.7) : lerp(1.1, 1, (k - 0.7) / 0.3);
  drawBarrier(ctx, id, x, y, time, Math.min(1, k * 1.6) * alpha, size);
}

/** The barrier bursts outwards, its light breaking up. */
function burstBarrier(world, id, x, feet) {
  const color = barrierSparks(id)[1];
  world.effects.burst(x, feet - BARRIER.up, { count: 22, colors: barrierSparks(id), speed: [80, 220], life: [0.2, 0.5] });
  world.effects.add(0.35, (ctx, t) => {
    const size = 1 + t * 0.6;
    drawBarrier(ctx, id, x, feet, 0, (1 - t) * 0.8, size);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - t;
    PFX.ring(ctx, x, feet - BARRIER.up, BARRIER.rx * size + 4, BARRIER.ry * size + 4, color, 2, { thick: t < 0.4 ? 3 : 1, dash: [5, 2], spin: t });
    ctx.restore();
  });
}

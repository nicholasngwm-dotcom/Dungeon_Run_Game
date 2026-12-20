// The Paladin's Earthshaker: a fan of floor broken into plates by a wave racing out from the mace. The broken ground
// and the light in its fissures are painted once, as it lands, at half size (so they come out in chunky 2px pixels);
// after that each frame only uncovers more of them. Looks only: nothing here decides who is hit.

const QUAKE = {
  wave: 0.32,     // s for the wave to reach the end of the fan
  life: 3.4,      // s the broken ground stays
  stone: ['#2e262a', '#544a4c', '#7d7170', '#a59a94', '#d0c6ba'],
  rings: [0.06, 0.17, 0.31, 0.47, 0.64, 0.82, 1],   // where the fan breaks across, as parts of its length
  splits: [4, 4, 2, 2, 1, 1],                       // how many of the 12 sectors each band's plates span
  sectors: 12,
};

/**
 * Breaks the fan from (x, y) along `aim`, `half` radians to either side and `range` px long, with the mace coming down
 * at (mx, my). open(x, y) says whether there's floor there (nothing breaks over a wall).
 * Returns { ground, glow (canvases, half size), left, top, plates, spikes, vents }; everything thrown up has its `at`, the
 * second the wave gets there.
 */
function buildQuake(x, y, mx, my, aim, half, range, open) {
  const { stone, rings, splits, sectors, wave } = QUAKE;
  const pad = 24;
  const size = Math.ceil(range + pad);   // (canvas pixels: half of twice the range)
  const left = Math.round(x) - size;
  const top = Math.round(y) - size;
  const ground = new PixelArt(size, size);
  const glow = new PixelArt(size, size);
  const on = ([px, py]) => [(px - left) / 2, (py - top) / 2];
  const when = (px, py) => (dist(x, y, px, py) / range) * wave;

  // the corners of the plates: a fan-shaped grid, knocked about
  const corner = rings.map((k, r) => Array.from({ length: sectors + 1 }, (_, i) => {
    const gap = r ? k - rings[r - 1] : 0.06;
    const side = i === 0 || i === sectors ? 0 : vrand(-0.3, 0.3);
    const a = aim + (((i + side) / sectors) * 2 - 1) * half;
    const d = range * (k - (r === rings.length - 1 ? vrand(0, 0.11) : vrand(-0.25, 0.25) * gap));
    return [x + Math.cos(a) * d, y + Math.sin(a) * d];
  }));
  // every edge is bent once in the middle; plates either side of it share the bend
  const bends = new Map();
  const bend = (r0, i0, r1, i1) => {
    const key = `${r0},${i0},${r1},${i1}`;
    if (!bends.has(key)) {
      const [a, b] = [corner[r0][i0], corner[r1][i1]];
      const off = vrand(-0.16, 0.16);
      bends.set(key, [(a[0] + b[0]) / 2 - (b[1] - a[1]) * off, (a[1] + b[1]) / 2 + (b[0] - a[0]) * off]);
    }
    return bends.get(key);
  };

  const plates = [];
  const spikes = [];
  const vents = [];
  const cracks = [];   // { pts, w }: w 3 a fissure running out from the mace, 2 a crack, 1 a hairline
  for (let r = 0; r < rings.length - 1; r++) {
    const n = splits[r];
    for (let i = 0; i < sectors; i += n) {
      const pts = [corner[r][i]];
      for (let j = i; j < i + n; j++) pts.push(bend(r, j, r, j + 1), corner[r][j + 1]);
      pts.push(bend(r, i + n, r + 1, i + n), corner[r + 1][i + n]);
      for (let j = i + n; j > i; j--) pts.push(bend(r + 1, j - 1, r + 1, j), corner[r + 1][j - 1]);
      pts.push(bend(r, i, r + 1, i));
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      if (!open(cx, cy)) continue;
      // each plate has settled at its own tilt: some catch the light, some have sunk into shadow
      const tilt = vrand(0, 1);
      ground.poly(pts.map(on), tilt < 0.6 ? `rgba(14, 8, 14, ${(0.16 + tilt * 0.5).toFixed(2)})` : `rgba(255, 240, 214, ${((tilt - 0.55) * 0.4).toFixed(2)})`);
      // its edges: the side it starts on, and the one nearest him; the fan's far edge is left to fray
      const main = i % 4 === 0 && i > 0;
      cracks.push({ pts: [corner[r][i], bend(r, i, r + 1, i), corner[r + 1][i]], w: main ? 3 : 2 });
      if (i + n === sectors) cracks.push({ pts: [corner[r][sectors], bend(r, sectors, r + 1, sectors), corner[r + 1][sectors]], w: 2 });
      if (r) for (let j = i; j < i + n; j++) cracks.push({ pts: [corner[r][j], bend(r, j, r, j + 1), corner[r][j + 1]], w: 2 });
      if (r === rings.length - 2 && vrand(0, 1) < 0.6) cracks.push({ pts: [corner[r + 1][i], bend(r + 1, i, r + 1, i + 1), corner[r + 1][i + 1]], w: 1 });
      // hairlines across the plate from its middle
      for (let j = 0; j < 2; j++) cracks.push({ pts: [[cx, cy], vchoose(pts)].map(([px, py], e) => (e ? [lerp(cx, px, 0.8), lerp(cy, py, 0.8)] : [px, py])), w: 1 });

      const at = when(cx, cy);
      if (r && vrand(0, 1) < 0.62) plates.push({ ...quakePlate(pts, cx, cy), x: cx, y: cy, at, h: vrand(16, 40), time: vrand(0.42, 0.62), turn: vrand(-0.5, 0.5), drift: vrand(4, 16) });
      if (main || vrand(0, 1) < 0.3) {
        const [sx, sy] = lerpPoint(corner[r][i], corner[r + 1][i], vrand(0.2, 0.8));
        if (open(sx, sy)) spikes.push({ img: quakeSpike(vrand(0.7, 1) + r * 0.09, Math.cos(aim)), x: sx, y: sy, at: when(sx, sy), hold: vrand(0.55, 0.95) });
      }
      if (main) vents.push({ x: corner[r + 1][i][0], y: corner[r + 1][i][1], at: when(...corner[r + 1][i]), h: vrand(34, 64) });
    }
  }

  // lit lips first, then the dark of the cracks over them, then (on its own picture) the light down inside
  const draw = (art, pts, w, color, dx = 0, dy = 0) => {
    const c = Math.floor(w / 2);
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [on(pts[i - 1]), on(pts[i])];
      art.line(a[0] - c + dx, a[1] - c + dy, b[0] - c + dx, b[1] - c + dy, color, w);
    }
  };
  for (const { pts, w } of cracks) if (w > 1) draw(ground, pts, w, 'rgb(112, 99, 92)', 1, 1);
  for (const { pts, w } of cracks) draw(ground, pts, w, w > 1 ? '#150e14' : '#2a2026');
  for (const { pts, w } of cracks) if (w > 1) draw(glow, pts, w + 2, '#4e2a0c');
  for (const { pts, w } of cracks) if (w > 1) draw(glow, pts, w, '#e0902c');
  for (const { pts, w } of cracks) if (w > 2) draw(glow, pts, 1, '#fff3cc');

  // the pit the mace has punched, stone starred all round it
  const [px, py] = on([mx, my]);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + vrand(-0.2, 0.2);
    const d = vrand(15, 23);
    ground.line(px, py, px + Math.cos(a) * d, py + Math.sin(a) * d * 0.75, '#150e14', i % 2 ? 1 : 2);
  }
  const rim = (k) => Array.from({ length: 12 }, (_, i) => {
    const d = (i % 2 ? 10 : 13) * k;
    return [px + Math.cos((i / 12) * TAU) * d, py + Math.sin((i / 12) * TAU) * d * 0.7];
  });
  ground.poly(rim(1.12), stone[2]);
  ground.poly(rim(1).map(([a, b]) => [a, b - 0.5]), stone[0]);
  ground.poly(rim(0.72), '#150e14');
  glow.poly(rim(0.6), '#b07c2c');
  glow.poly(rim(0.34), '#fff3cc');

  plates.sort((a, b) => a.y - b.y);
  spikes.sort((a, b) => a.y - b.y);
  return { ground: ground.canvas, glow: glow.canvas, left, top, plates, spikes, vents };
}

/** A broken plate of floor with the corners `pts`, as a lump of stone to throw up (half size): { img, w, h }. */
function quakePlate(pts, cx, cy) {
  const { stone } = QUAKE;
  const small = pts.map(([px, py]) => [(px - cx) * 0.34, (py - cy) * 0.3]);
  const reach = Math.ceil(Math.max(...small.map(([a, b]) => Math.max(Math.abs(a), Math.abs(b))))) + 5;
  const at = (dy) => small.map(([a, b]) => [a + reach, b + reach + dy]);
  const img = PixelArt.make(reach * 2, reach * 2, (p) => {
    for (let d = 3; d > 0; d--) p.poly(at(d), d === 3 ? stone[0] : stone[1]);
    p.poly(at(0), stone[2]);
    p.poly(at(0).map(([a, b]) => [lerp(reach, a, 0.7) - 0.6, lerp(reach, b, 0.7) - 0.6]), stone[3]);
  }, OUTLINE);
  return { img };
}

/** A jagged spike of rock to burst out of the ground, `k` times the usual size, raked the way the wave runs (half size). */
function quakeSpike(k, way) {
  const { stone } = QUAKE;
  const h = Math.round(15 * k);
  const w = Math.round(5 * k);
  const lean = way * 5 * k + vrand(-1.5, 1.5);
  const cx = 14;
  return PixelArt.make(28, h + 3, (p) => {
    const base = h + 3;
    const tip = [cx + lean, 2];
    const notch = [cx + lean * 0.4 + w * 0.7, 2 + h * 0.45];
    p.poly([[cx - w, base], tip, notch, [cx + w + 1, base]], stone[1]);
    p.poly([[cx - w, base], tip, [cx + lean * 0.3 + 0.5, base - h * 0.35], [cx - 0.5, base]], stone[3]);
    p.line(cx - w + 1, base - 2, tip[0], tip[1] + 1, stone[4]);
  }, OUTLINE);
}

/** The broken ground, `secs` after the mace landed: uncovered as the wave runs out, its light pulsing and dying down. */
function drawQuakeGround(ctx, q, x, y, aim, range, secs) {
  const run = clamp(secs / QUAKE.wave, 0, 1);
  const heat = clamp(1.15 - secs / 1.9, 0, 1) * (0.82 + Math.sin(secs * 14) * 0.18);
  const fade = clamp((QUAKE.life - secs) / 0.7, 0, 1);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (run < 1) {
    ctx.beginPath();
    ctx.arc(x, y, 70 + run * (range - 40), 0, TAU);
    ctx.clip();
  }
  const { width: w, height: h } = q.ground;
  ctx.globalAlpha *= fade;
  ctx.drawImage(q.ground, q.left, q.top, w * 2, h * 2);
  if (heat > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= heat;
    ctx.drawImage(q.glow, q.left, q.top, w * 2, h * 2);
  }
  ctx.restore();
}

/** Everything thrown up over it: light out of the fissures, spikes, flying plates, and the front of the wave itself. */
function drawQuakeDebris(ctx, q, x, y, aim, half, range, secs) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // light bursting up out of the fissures as the wave passes
  ctx.globalCompositeOperation = 'lighter';
  const alpha = ctx.globalAlpha;
  for (const v of q.vents) {
    const k = (secs - v.at) / 0.4;
    if (k <= 0 || k >= 1) continue;
    const h = v.h * Math.min(1, k * 5);
    for (let i = 0; i < 4; i++) {
      const w = (4 - i) * 3 * (1 - k * 0.6);
      ctx.globalAlpha = alpha * (1 - k) * 0.28;
      ctx.fillStyle = i > 1 ? '#fff0c0' : '#d8a445';
      ctx.fillRect(Math.round(v.x - w / 2), Math.round(v.y - h * (0.4 + i * 0.2)), Math.round(w), Math.round(h * (0.4 + i * 0.2)));
    }
  }
  // the front: an arc of light racing out, leaving fainter ones behind it
  const run = secs / QUAKE.wave;
  if (run < 1.25) {
    for (const [lag, color, thick] of [[0, '#fff3cc', 3], [0.09, '#d8a445', 3], [0.2, '#7a5624', 2]]) {
      const r = (run - lag) * range;
      if (r < 40 || r > range) continue;
      ctx.globalAlpha = alpha * clamp((1.25 - run) * 2, 0, 1) * 0.8;
      PFX.ring(ctx, x, y, r, r, color, 2, { from: aim - half, to: aim + half, thick });
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha;
  for (const s of q.spikes) {
    const k = secs - s.at;
    if (k <= 0) continue;
    const up = k < 0.07 ? k / 0.07 : clamp(1 - (k - s.hold) / 0.25, 0, 1);   // out in a blink, then it sinks back
    const rows = Math.round(s.img.height * up);
    if (rows < 2) continue;
    ctx.drawImage(s.img, 0, 0, s.img.width, rows, Math.round(s.x) - s.img.width, Math.round(s.y) - rows * 2 + 2, s.img.width * 2, rows * 2);
  }
  for (const p of q.plates) {
    const k = (secs - p.at) / p.time;
    if (k <= 0 || k >= 1) continue;
    const up = 4 * k * (1 - k) * p.h;
    const px = p.x + Math.cos(aim) * p.drift * k;
    const py = p.y + Math.sin(aim) * p.drift * k;
    const r = p.img.width;
    PFX.disc(ctx, px, py + 4, r * 0.6, r * 0.28, 'rgba(10, 6, 12, 0.3)', 2);
    ctx.save();
    ctx.globalAlpha = alpha * clamp((1 - k) * 6, 0, 1);
    ctx.translate(Math.round(px), Math.round(py - up));
    ctx.rotate(p.turn * k);
    ctx.drawImage(p.img, -r, -r, r * 2, r * 2);
    ctx.restore();
  }
  ctx.restore();
}

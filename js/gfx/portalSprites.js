// The portals: an arch of dark rune stone on two steps, a whirlpool of light turning inside it.
// Every portal in the game is drawn here, so within a game mode they all look the same; each mode
// has its own colour (PORTAL_STYLES). The loading screen (PortalScreen) is the same portal, up close.

const PORTAL_STYLES = {
  // the set, random and test dungeons
  dungeon: { rgb: '180, 90, 255', text: '#e0c0ff', burst: ['#b45aff', '#e0c0ff', '#ffffff'],
    ramp: ['#14062a', '#2c0f58', '#54209c', '#8a3fe0', '#c084ff', '#f0dcff'] },
  endless: { rgb: '50, 220, 180', text: '#a8ffe4', burst: ['#32dcb4', '#a8ffe4', '#ffffff'],
    ramp: ['#03191c', '#07383a', '#0d6a62', '#1fae94', '#62ecc4', '#dcfff2'] },
  // the practice range and its boss arenas
  practice: { rgb: '80, 160, 255', text: '#bfe0ff', burst: ['#50a0ff', '#bfe0ff', '#ffffff'],
    ramp: ['#061230', '#0e2a62', '#1c50a8', '#3a86ea', '#84c0ff', '#e2f2ff'] },
};

const PORTAL_STONE = ['#0e0b16', '#231d33', '#352d4a', '#4a4064', '#655a82', '#8478a0'];
const portalNoise = (x, y) => ((x * 374761 + y * 668265) ^ (x * y * 2147)) & 7;
const rimLight = (style, a) => `rgba(${PORTAL_STYLES[style].rgb}, ${a})`;

const PortalArt = {
  W: 84, H: 112,
  cx: 42, cy: 52,      // the middle of the whirlpool
  feet: 104,           // the row that stands on the spot it's drawn at
  rx: 24, ry: 36, band: 9,
  FRAMES: 32,          // one turn of the whirlpool
  FPS: 16,
  cache: {},

  /** A canvas of the sprite's size painted pixel by pixel: at(x, y) gives a colour or null. */
  paint(key, at, w = this.W, h = this.H) {
    if (this.cache[key]) return this.cache[key];
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const col = at(x, y);
        if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
      }
    }
    return (this.cache[key] = c);
  },

  /** Frame i of the whirlpool: three arms winding into a white heart, dithered between six shades. */
  vortex(style, i) {
    const ramp = PORTAL_STYLES[style].ramp;
    const turn = (i / this.FRAMES) * TAU;
    return this.paint(`${style}${i}`, (x, y) => {
      const nx = (x + 0.5 - this.cx) / (this.rx + 1);
      const ny = (y + 0.5 - this.cy) / (this.ry + 1);
      const r = Math.hypot(nx, ny);
      return r > 1 ? null : this.swirl(ramp, nx, ny, r, r, turn, (x + y) % 2);
    });
  },

  /** The whirlpool's colour at (nx, ny), r from its middle; edge: 1 at the stone (it's brightest against it). */
  swirl(ramp, nx, ny, r, edge, turn, odd) {
    const a = Math.atan2(ny, nx);
    const arms = Math.sin(a * 3 + Math.log(r + 0.12) * 5.5 - turn);
    const thin = Math.sin(a * 5 + r * 13 + turn);
    let v = 1.5 + arms * 1.35 + thin * 0.4 + Math.max(0, 0.42 - r) * 8;   // the heart
    if (edge > 0.86) v += (edge - 0.86) * 12;
    v += odd ? 0.22 : -0.22;
    return ramp[clamp(Math.round(v), 0, 5)];
  },

  /** Which block of the arch a pixel is in: { k (0-15), off (from the block's middle, -0.5 to 0.5), d (0 inner - 1 outer edge) }, or null. */
  block(x, y) {
    const dx = x + 0.5 - this.cx;
    const dy = y + 0.5 - this.cy;
    const inner = Math.hypot(dx / this.rx, dy / this.ry);
    const outer = Math.hypot(dx / (this.rx + this.band), dy / (this.ry + this.band));
    if (inner < 1 || outer > 1) return null;
    const turn = ((Math.atan2(dy / this.ry, dx / this.rx) / TAU) * 16 + 16.5) % 16;
    return { k: Math.floor(turn), off: (turn % 1) - 0.5, d: (inner - 1) / (inner - 1 + (1 - outer) + 0.001), outer };
  },

  /** The arch and its steps. */
  stone() {
    const S = PORTAL_STONE;
    const noise = portalNoise;
    return this.paint('stone', (x, y) => {
      // two worn steps it stands on
      for (const [top, bottom, half] of [[93, 99, 27], [99, 106, 36]]) {
        const dx = Math.abs(x + 0.5 - this.cx);
        if (y < top || y >= bottom || dx > half) continue;
        if (dx > half - 1 || y === bottom - 1) return S[0];
        if (y === top) return S[5];
        if (y === top + 1) return S[4];
        if ((x + (top === 93 ? 5 : 0)) % 14 === 0) return S[1];
        return noise(x, y) === 0 ? S[2] : S[3];
      }
      // a little pillar either side, a crystal floating over each (see crystals)
      const px = Math.abs(Math.abs(x + 0.5 - this.cx) - 31.5);
      if (y >= 83 && y < 99 && px < (y < 86 || y > 95 ? 4 : 3)) {
        if (px > (y < 86 || y > 95 ? 3 : 2) || y === 83 || y === 98) return S[0];
        return y === 84 ? S[5] : y === 86 || y === 95 ? S[1] : (x + 0.5 - this.cx + 100) % 100 < 31.5 && x > this.cx ? S[4] : x < this.cx - 31.5 ? S[4] : S[2];
      }
      const b = this.block(x, y);
      if (!b) return null;
      if (b.outer > 0.965 || b.d < 0.06) return S[0];
      if (Math.abs(b.off) > 0.44) return S[0];                       // the joints between the blocks
      const light = -(x - this.cx) / 60 - (y - this.cy) / 55;       // lit from the top left
      let v = 2.6 + light * 1.5 + (b.k % 2 ? 0.35 : -0.15);
      if (b.d > 0.72) v += light > 0 ? 1 : -0.8;
      if (b.d < 0.25) v -= 1;
      if (noise(x, y) === 0) v -= 0.8;
      return S[clamp(Math.round(v), 1, 5)];
    });
  },

  /** The runes cut into every other block, in the mode's light. */
  runes(style) {
    const ramp = PORTAL_STYLES[style].ramp;
    const glyphs = ['101010101', '010111010', '110010011', '011010110', '010101010', '111010111', '100111001', '001111100'];
    const at = new Map();
    for (let k = 0; k < 16; k += 2) {
      const a = (k / 16) * TAU;
      const x = Math.round(this.cx + Math.cos(a) * (this.rx + this.band / 2) - 1.5);
      const y = Math.round(this.cy + Math.sin(a) * (this.ry + this.band / 2) - 1.5);
      [...glyphs[k / 2]].forEach((on, i) => { if (on === '1') at.set(`${x + (i % 3)},${y + Math.floor(i / 3)}`, i === 4 ? ramp[5] : ramp[4]); });
    }
    return this.paint(`runes${style}`, (x, y) => at.get(`${x},${y}`));
  },

  /** The whirlpool's light caught on the arch's inner edge and the top step (laid over the stone). */
  rim(style) {
    return this.paint(`rim${style}`, (x, y) => {
      if (y === 93 && Math.abs(x + 0.5 - this.cx) < 20) return rimLight(style, 0.75);
      const b = this.block(x, y);
      if (!b || b.d < 0.06 || Math.abs(b.off) > 0.44) return null;
      return b.d < 0.22 ? rimLight(style, 0.85) : b.d < 0.5 ? rimLight(style, 0.3) : null;
    });
  },

  // ---------- magic in the air (every portal, and the lobby's great gate) ----------

  /** A cut crystal hanging in the air, its middle at (x, y), h pixels tall, glinting now and then. */
  crystal(ctx, x, y, h, style, t, scale = 1) {
    const { ramp } = PORTAL_STYLES[style];
    const half = Math.max(2, Math.round(h * 0.28));
    const up = Math.round(h * 0.4);
    for (let j = -1; j <= h; j++) {
      const w = j < up ? Math.ceil(((j + 1) / up) * half) : Math.ceil(((h - j) / (h - up)) * half);
      const top = y + (j - Math.floor(h / 2)) * scale;
      ctx.fillStyle = PORTAL_STONE[0];
      ctx.fillRect(x - (w + 1) * scale, top, (w * 2 + 2) * scale, scale);
      if (j < 0 || j >= h || w < 1) continue;
      ctx.fillStyle = ramp[j < up ? 4 : 3];        // the lit face, the shaded one
      ctx.fillRect(x - w * scale, top, w * scale, scale);
      ctx.fillStyle = ramp[j < up ? 3 : 2];
      ctx.fillRect(x, top, w * scale, scale);
      ctx.fillStyle = ramp[5];
      if (j > 0 && j < up + 1) ctx.fillRect(x - scale, top, scale, scale);
    }
    const glint = (t * 0.45 + x * 0.013) % 1;
    if (glint < 0.12) {
      const s = glint < 0.04 || glint > 0.08 ? 1 : 2;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - (s + 1) * scale, y - Math.round(h * 0.2) * scale, (s * 2 + 1) * scale, scale);
      ctx.fillRect(x - scale, y - (Math.round(h * 0.2) + s) * scale, scale, (s * 2 + 1) * scale);
    }
  },

  /** Sparks caught in the whirlpool, winding in to its heart. */
  sparks(ctx, x, y, rx, ry, style, t, n, scale = 1) {
    const { ramp } = PORTAL_STYLES[style];
    const alpha = ctx.globalAlpha;
    for (let i = 0; i < n; i++) {
      const k = (t * (0.28 + (i % 3) * 0.07) + i * 0.618) % 1;
      ctx.globalAlpha = alpha * Math.min(1, k * 5) * (1 - k * 0.3);
      for (let j = 0; j < 4; j++) {                 // (each with a short tail)
        const b = Math.max(0, k - j * 0.02);
        const r = (1 - b) ** 0.8 * 0.92;
        const a = i * 2.39996 + b * 7;
        ctx.fillStyle = ramp[j ? 4 : 5];
        const s = (j ? 1 : 2) * scale;
        ctx.fillRect(PFX.snap(x + Math.cos(a) * r * rx, scale), PFX.snap(y + Math.sin(a) * r * ry, scale), s, s);
      }
    }
    ctx.globalAlpha = alpha;
  },

  /** Lightning crackling round the edge (rx by ry), in short bursts. */
  lightning(ctx, x, y, rx, ry, style, t, scale = 1) {
    const { ramp } = PORTAL_STYLES[style];
    const rnd = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    for (let b = 0; b < 2; b++) {
      const beat = Math.floor(t * 1.3 + b * 0.5);
      const k = (t * 1.3 + b * 0.5) % 1;
      if (k > 0.28) continue;
      const jag = beat * 13 + b * 7 + Math.floor(t * 20);
      const from = rnd(beat + b * 31) * TAU;
      const span = 0.7 + rnd(beat * 3 + b) * 0.7;
      let last = null;
      for (let i = 0; i <= 9; i++) {
        const a = from + (i / 9) * span;
        const r = 0.94 + (rnd(jag + i * 5) - 0.5) * 0.2;
        const at = [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r];
        if (last) {
          const n = Math.max(1, Math.ceil(Math.max(Math.abs(at[0] - last[0]), Math.abs(at[1] - last[1])) / scale));
          for (let j = 0; j < n; j++) {
            const px = PFX.snap(lerp(last[0], at[0], j / n), scale);
            const py = PFX.snap(lerp(last[1], at[1], j / n), scale);
            ctx.fillStyle = ramp[4];
            ctx.fillRect(px - scale, py, scale * 3, scale);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(px, py, scale, scale);
          }
        }
        last = at;
      }
    }
  },

  /** Chips of rune stone circling the arch. front: the half passing in front of it, or the half behind. */
  shards(ctx, x, y, r, style, t, front, scale = 1) {
    const { ramp } = PORTAL_STYLES[style];
    for (let i = 0; i < 6; i++) {
      const a = t * 0.55 + (i / 6) * TAU;
      if (Math.sin(a) > 0 !== front) continue;
      const px = PFX.snap(x + Math.cos(a) * r * scale, scale);
      const py = PFX.snap(y + (Math.sin(a) * 24 + Math.sin(t * 1.7 + i * 2) * 2 + (i % 2 ? 3 : -3)) * scale, scale);
      const w = i % 2 ? 3 : 4;
      const h = i % 3 ? 5 : 4;
      ctx.fillStyle = PORTAL_STONE[0];
      ctx.fillRect(px - scale, py, (w + 2) * scale, h * scale);
      ctx.fillRect(px, py - scale, w * scale, (h + 2) * scale);
      ctx.fillStyle = PORTAL_STONE[front ? 4 : 2];
      ctx.fillRect(px, py, w * scale, h * scale);
      ctx.fillStyle = PORTAL_STONE[front ? 5 : 3];
      ctx.fillRect(px, py, w * scale, scale);
      ctx.fillStyle = ramp[front ? 5 : 3];
      ctx.fillRect(px + scale, py + scale * 2, scale, (h - 3) * scale);
    }
  },

  // ---------- drawing ----------

  /**
   * The portal standing at (x, y). t: seconds (turns it). open: 0-1 as it appears (the arch rises out
   * of the floor, then the whirlpool opens in it). scale: the loading screen's is bigger.
   */
  draw(ctx, x, y, style, t, { open = 1, scale = 1 } = {}) {
    const P = PORTAL_STYLES[style];
    const { W, H, cx, cy, feet } = this;
    const rise = clamp(open / 0.5, 0, 1);
    const whirl = clamp((open - 0.5) / 0.5, 0, 1);
    const left = x - cx * scale;
    const top = y - feet * scale;
    const mid = top + cy * scale;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (whirl > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, x, mid, 52 * scale * whirl, P.rgb, 0.3 + 0.05 * Math.sin(t * 3), 2, 66 * scale * whirl);
      ctx.restore();
      ctx.globalAlpha = whirl;
      this.shards(ctx, x, mid, 42, style, t, false, scale);   // (the ones round the back)
      ctx.globalAlpha = 1;
      const f = Math.floor(t * this.FPS) % this.FRAMES;
      const w = W * scale * whirl;
      const h = H * scale * whirl;
      ctx.drawImage(this.vortex(style, f), x - cx * scale * whirl, mid - cy * scale * whirl, w, h);
      if (whirl === 1) this.sparks(ctx, x, mid, this.rx * scale, this.ry * scale, style, t, 10, scale);
    }
    // (rising: only what's above the floor line shows)
    const shown = Math.max(1, Math.round(H * rise));
    ctx.drawImage(this.stone(), 0, 0, W, shown, left, top + (H - shown) * scale, W * scale, shown * scale);
    if (whirl > 0) {
      ctx.globalAlpha = whirl * (0.8 + 0.2 * Math.sin(t * 3));
      ctx.drawImage(this.rim(style), left, top, W * scale, H * scale);
      ctx.globalAlpha = whirl * (0.65 + 0.35 * Math.sin(t * 2.4));
      ctx.drawImage(this.runes(style), left, top, W * scale, H * scale);
      ctx.globalAlpha = whirl;
      if (whirl === 1) this.lightning(ctx, x, mid, this.rx * scale, this.ry * scale, style, t, scale);
      // the crystals: one over the arch, one over each pillar
      const bob = (i) => Math.round(Math.sin(t * 2 + i * 2) * 1.4) * scale;
      this.crystal(ctx, x, top + 4 * scale + bob(0), 13, style, t, scale);
      for (const s of [-1, 1]) this.crystal(ctx, x + s * 31 * scale + (s > 0 ? scale : 0), top + 75 * scale + bob(s), 11, style, t, scale);
      this.shards(ctx, x, mid, 42, style, t, true, scale);
      // motes of light drifting up out of it
      for (let i = 0; i < 9; i++) {
        const k = (t * 0.35 + i * 0.37) % 1;
        const mx = x + Math.sin(i * 2.4 + t * 0.8) * (14 + (i % 4) * 8) * scale;
        const my = y - (6 + k * 96) * scale;
        ctx.globalAlpha = whirl * Math.sin(k * Math.PI) * 0.9;
        ctx.fillStyle = P.ramp[i % 3 ? 4 : 5];
        const s = (i % 3 ? 1 : 2) * scale;
        ctx.fillRect(PFX.snap(mx, scale), PFX.snap(my, scale), s, s);
      }
    }
    ctx.restore();
  },

  /** Its light on the floor in front of it (under everyone's feet). */
  drawGround(ctx, x, y, style, t, open = 1) {
    const P = PORTAL_STYLES[style];
    drawShadow(ctx, x, y + 1, 40, 9, 0.35 * open);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, x, y + 4, 58 * open, P.rgb, 0.5, 2, 24 * open);
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.45 + i / 2) % 1;
      PFX.ring(ctx, x, y + 4, (40 + k * 22) * open, (14 + k * 10) * open, `rgba(${P.rgb}, ${(0.5 * (1 - k)).toFixed(2)})`, 2, { dash: [4, 2], spin: t * 0.4 });
    }
    ctx.restore();
  },
};

/**
 * The lobby's great gate: the same rune stone and whirlpool as PortalArt, built into the keep's wall as a tall
 * doorway - an arch of stones on two jambs, a step in front, a great crystal for a keystone.
 */
const GreatGate = {
  W: 116, H: 124,
  cx: 58, spring: 50,   // where the arch starts to curve
  floor: 112,           // the row on the wall's floor line
  rx: 32, ry: 36, band: 11,
  heart: 66,            // the middle of the whirlpool

  /** How far out a pixel is: { inner (1 at the opening's edge), outer (1 at the stone's) }. */
  at(x, y) {
    const dx = Math.abs(x + 0.5 - this.cx);
    const dy = Math.min(0, y + 0.5 - this.spring);
    return {
      inner: Math.hypot(dx / this.rx, dy / this.ry),
      outer: Math.hypot(dx / (this.rx + this.band), dy / (this.ry + this.band)),
    };
  },

  paint(key, at) { return PortalArt.paint(`gate${key}`, at, this.W, this.H); },

  vortex(style, i) {
    const { ramp } = PORTAL_STYLES[style];
    const turn = (i / PortalArt.FRAMES) * TAU;
    return this.paint(`${style}${i}`, (x, y) => {
      const { inner } = this.at(x, y);
      if (inner > 1.03 || y >= this.floor) return null;
      const nx = (x + 0.5 - this.cx) / 34;
      const ny = (y + 0.5 - this.heart) / 50;
      return PortalArt.swirl(ramp, nx, ny, Math.hypot(nx, ny), Math.max(inner, 1 - (this.floor - y) / 40), turn, (x + y) % 2);
    });
  },

  /** Which stone of the arch or jambs a pixel is in: { k, off (from its middle, -0.5 to 0.5), d (0 inner - 1 outer edge), outer }, or null. */
  block(x, y) {
    const { inner, outer } = this.at(x, y);
    if (inner < 1 || outer > 1 || y >= this.floor) return null;
    const d = (inner - 1) / (inner - 1 + (1 - outer) + 0.001);
    if (y < this.spring) {
      const a = (Math.atan2((y + 0.5 - this.spring) / this.ry, (x + 0.5 - this.cx) / this.rx) / Math.PI + 1) * 9;   // nine stones, the fifth the keystone
      return { k: Math.floor(a), off: (a % 1) - 0.5, d, outer };
    }
    const row = (y - this.spring) / 12.4;
    return { k: 10 + Math.floor(row), off: (row % 1) - 0.5, d, outer };
  },

  stone() {
    const S = PORTAL_STONE;
    return this.paint('stone', (x, y) => {
      const dx = Math.abs(x + 0.5 - this.cx);
      // the step in front, and the jambs' capitals and feet
      if (y >= this.floor - 1) {
        const low = y >= this.floor + 5;
        const half = low ? 54 : 48;
        if (dx > half || y >= this.floor + 11) return null;
        if (dx > half - 1 || y === this.floor + 10 || y === this.floor + 4) return S[0];
        if (y === this.floor - 1 || y === this.floor + 5) return S[5];
        return (x + (low ? 7 : 0)) % 16 === 0 ? S[1] : portalNoise(x, y) === 0 ? S[2] : S[low ? 3 : 4];
      }
      for (const [top, bottom] of [[this.spring - 4, this.spring + 3], [this.floor - 10, this.floor - 1]]) {
        if (y < top || y >= bottom || dx < this.rx - 2 || dx > this.rx + this.band + 3) continue;
        if (y === top || y === bottom - 1 || dx < this.rx - 1 || dx > this.rx + this.band + 2) return S[0];
        return y === top + 1 ? S[5] : y === bottom - 2 ? S[2] : x < this.cx ? S[4] : S[3];
      }
      const b = this.block(x, y);
      if (!b) return null;
      if (b.outer > 0.975 || b.d < 0.08 || Math.abs(b.off) > 0.455) return S[0];
      const light = -(x - this.cx) / 80 - (y - this.heart) / 90;
      let v = 2.8 + light * 1.4 + (b.k % 2 ? 0.3 : -0.2);
      if (b.d > 0.75) v += light > 0 ? 1 : -0.8;
      if (b.d < 0.25) v -= 1;
      if (portalNoise(x, y) === 0) v -= 0.8;
      return S[clamp(Math.round(v), 1, 5)];
    });
  },

  rim(style) {
    return this.paint(`rim${style}`, (x, y) => {
      if (y === this.floor - 1 && Math.abs(x + 0.5 - this.cx) < 31) return rimLight(style, 0.8);
      const b = this.block(x, y);
      if (!b || b.d < 0.08 || Math.abs(b.off) > 0.455 || (y >= this.spring - 4 && y < this.spring + 3) || y >= this.floor - 10) return null;
      return b.d < 0.22 ? rimLight(style, 0.85) : b.d < 0.5 ? rimLight(style, 0.28) : null;
    });
  },

  /** A rune on every stone but the keystone. */
  runes(style) {
    const { ramp } = PORTAL_STYLES[style];
    const glyphs = ['10101010101', '01111001010', '11001001101', '01101011010', '11101011101', '01001110010', '10110101101', '00111110001'];
    const at = new Map();
    const cut = (x, y, g) => [...`${g}0000`].slice(0, 15).forEach((on, i) => {
      if (on === '1') at.set(`${Math.round(x) - 1 + (i % 3)},${Math.round(y) - 2 + Math.floor(i / 3)}`, ramp[i % 4 ? 4 : 5]);
    });
    for (let k = 0; k < 9; k++) {
      if (k === 4) continue;
      const a = ((k + 0.5) / 9 - 1) * Math.PI;
      cut(this.cx + Math.cos(a) * (this.rx + this.band * 0.55), this.spring + Math.sin(a) * (this.ry + this.band * 0.55), glyphs[k % 8]);
    }
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) cut(this.cx - 0.5 + s * (this.rx + this.band * 0.55), this.spring + 6.5 + k * 12.4, glyphs[(k * 2 + (s > 0 ? 1 : 0)) % 8]);
    return this.paint(`runes${style}`, (x, y) => at.get(`${x},${y}`));
  },

  /** The gate, its floor line at y, centred on x. */
  draw(ctx, x, y, style, t) {
    const P = PORTAL_STYLES[style];
    const left = x - this.cx;
    const top = y - this.floor;
    const mid = top + this.heart;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, x, mid - 4, 78, P.rgb, 0.26 + 0.05 * Math.sin(t * 3), 2, 82);
    PFX.glow(ctx, x, y + 14, 74, P.rgb, 0.42 + 0.05 * Math.sin(t * 3), 2, 26);   // its light on the floor
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.vortex(style, Math.floor(t * PortalArt.FPS) % PortalArt.FRAMES), left, top);
    PortalArt.sparks(ctx, x, mid, this.rx, 42, style, t, 16);
    ctx.drawImage(this.stone(), left, top);
    ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 3);
    ctx.drawImage(this.rim(style), left, top);
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 2.4);
    ctx.drawImage(this.runes(style), left, top);
    ctx.globalAlpha = 1;
    PortalArt.lightning(ctx, x, mid, this.rx, 44, style, t);
    PortalArt.crystal(ctx, x, top + 9 + Math.round(Math.sin(t * 2) * 1.4), 19, style, t);
    for (const s of [-1, 1]) PortalArt.crystal(ctx, x + s * 38, top + 34 + Math.round(Math.sin(t * 2 + s * 2) * 1.4), 13, style, t);
    // motes drifting out over the floor
    for (let i = 0; i < 12; i++) {
      const k = (t * 0.28 + i * 0.37) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9;
      ctx.fillStyle = P.ramp[i % 3 ? 4 : 5];
      const s = i % 3 ? 1 : 2;
      ctx.fillRect(Math.round(x + Math.sin(i * 2.4 + t * 0.7) * (16 + (i % 4) * 12)), Math.round(y + 14 - k * 110), s, s);
    }
    ctx.restore();
  },
};

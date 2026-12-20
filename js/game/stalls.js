// The shop's stalls: a keeper behind a counter under a striped awning, each with their trade going on
// round them. Mira's potions bubble and hop, Bram's enchantments circle him, coins drop onto Tobin's
// stack. Drawn from the bottom centre (x, y) of the counter; all of it is visual only.

const STALLS = {
  shopkeeper: { npc: 'shopkeeper', flip: false, awning: ['#ff8aa0', '#c85a74'], wood: ['#3b2416', '#5b3922', '#7d532f', '#9c6c3e', '#c8925a'], cloth: ['#8a3a52', '#b4566e', '#f4ead7'], light: '255, 170, 150' },
  enchanter: { npc: 'enchanter', flip: true, awning: ['#8ab8ff', '#4a6ab8'], wood: ['#141e3e', '#22325e', '#2e4478', '#3e5a96', '#6a88d0'], cloth: ['#2a1a52', '#46308a', '#d4ac4c'], light: '140, 200, 255' },
  pawn: { npc: 'trader', flip: true, awning: ['#ffd34a', '#b8862a'], wood: ['#3b2416', '#5b3922', '#7d532f', '#9c6c3e', '#c8925a'], cloth: ['#1e3a24', '#2e5a34', '#d4ac4c'], light: '255, 200, 100' },
  chef: { npc: 'chef', flip: true, awning: ['#f07a5a', '#b04432'], wood: ['#3b2416', '#5b3922', '#7d532f', '#9c6c3e', '#c8925a'], cloth: ['#7a1e1a', '#c0302a', '#f4ead7'], light: '255, 180, 100' },
};

const Stalls = {
  /** stock: the potions on Mira's counter (their ids). */
  draw(ctx, kind, x, y, t, stock = []) {
    const S = STALLS[kind];
    const R = (c, rx, ry, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + rx), Math.round(y + ry), w, h); };
    drawGlow(ctx, x, y - 34, 52, S.light, 0.1 + Math.sin(t * 2) * 0.03);
    if (kind === 'enchanter') this.orbs(ctx, x, y, t, false);
    const pose = NpcAnim.draw(ctx, S.npc, x, y - 8, t, { flip: S.flip, routine: kind === 'chef' ? [['idle', 1]] : undefined });
    this.counter(R, S, kind, t);
    this.awning(R, S, kind, t);
    for (const side of [-1, 1]) this.lantern(ctx, x + side * 33, y - 60, t + side, S.light);
    this[`${kind}Wares`](ctx, R, x, y, t, stock, pose);
  },

  /** The counter: planks under a worn top, a fringed cloth over the front stirring in the draught. */
  counter(R, S, kind, t) {
    const W = S.wood;
    R(OUTLINE, -31, -20, 62, 22);
    R(W[1], -29, -14, 58, 15);
    for (let i = 0; i < 5; i++) { R(W[2], -29 + i * 12, -14, 10, 14); R(W[0], -19 + i * 12, -14, 1, 14); }
    R(W[3], -30, -19, 60, 5);
    R(W[4], -30, -19, 60, 1);
    R(W[0], -30, -14, 60, 1);
    // the cloth, its hem rippling
    const C = S.cloth;
    for (let i = 0; i < 20; i++) {
      const dip = Math.round(Math.sin(t * 2.2 + i * 0.6) * 0.8);
      R(C[0], -20 + i * 2, -14, 2, 11 + dip);
      R(C[1], -20 + i * 2, -14, 2, 9 + dip);
      if (i % 2 === 0) R(C[2], -20 + i * 2, -4 + dip, 1, 2);
    }
    if (kind === 'enchanter') {
      // runes on it, lighting one after another
      for (let i = 0; i < 4; i++) {
        const k = Math.max(0, Math.sin(t * 2.5 - i * 0.9));
        const c = `rgba(${Math.round(110 + k * 130)}, ${Math.round(150 + k * 100)}, 255, ${0.5 + k * 0.5})`;
        R(c, -17 + i * 10, -10, 4, 1);
        R(c, -16 + i * 10 + (i % 2), -12, 1, 5);
        R(c, -17 + i * 10 + (i % 2) * 3, -8, 1, 1);
      }
    } else {
      // an emblem: a bottle, a coin or a cooking pot
      const c = C[2];
      if (kind === 'shopkeeper') { R(c, -1, -13, 2, 2); R(c, -3, -11, 6, 5); R('#ff8aa0', -2, -9, 4, 2); }
      else if (kind === 'pawn') { R(c, -2, -12, 5, 7); R(c, -3, -11, 7, 5); R('#fff2a0', -1, -11, 1, 5); R(C[0], 1, -10, 1, 3); }
      else { R(c, -4, -11, 8, 5); R(c, -5, -10, 10, 1); R(c, -1, -12, 2, 1); }
    }
  },

  /** Two posts and the striped awning, its scalloped edge lifting in a breeze that runs along it. */
  awning(R, S, kind, t) {
    const W = S.wood;
    for (const px of [-28, 25]) { R(OUTLINE, px - 1, -66, 5, 47); R(W[1], px, -66, 3, 47); R(W[3], px, -66, 1, 47); }
    R(OUTLINE, -33, -74, 66, 3);
    for (let i = 0; i < 9; i++) {
      const [c, shade] = i % 2 ? ['#f4ead7', '#c8b898'] : S.awning;
      const px = -31 + i * 7;
      const dip = Math.round(Math.sin(t * 2.6 - i * 0.75) * 1.2);
      R(OUTLINE, px - 1, -73, 9, 12 + dip);
      R(OUTLINE, px + 1, -61 + dip, 5, 3);
      R(c, px, -72, 7, 9 + dip);
      R(shade, px, -64 + dip, 7, 2);
      R(c, px + 2, -62 + dip, 3, 2);
      R('rgba(255, 255, 255, 0.35)', px, -72, 7, 1);
    }
    if (kind === 'enchanter') {
      // stars coming out on it
      for (let i = 0; i < 6; i++) {
        const a = Math.max(0, Math.sin(t * 1.8 + i * 2.1));
        R(`rgba(255, 246, 190, ${a})`, -27 + i * 10 + (i % 2) * 2, -70 + (i * 5) % 4, 2, 2);
      }
    }
  },

  /** A little lantern swinging from the end of the awning. */
  lantern(ctx, x, y, t, rgb) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(Math.sin(t * 1.7) * 0.16);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(0, -8, 1, 11);
    ctx.fillRect(-3, 2, 7, 9);
    ctx.fillStyle = '#a07a24';
    ctx.fillRect(-2, 3, 5, 1);
    ctx.fillRect(-2, 9, 5, 1);
    ctx.fillStyle = `rgb(${rgb})`;
    ctx.fillRect(-2, 4, 5, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 5 + (Math.sin(t * 11) > 0 ? 1 : 0), 1, 3);
    ctx.restore();
    drawGlow(ctx, x - Math.sin(t * 1.7), y + 6, 17, rgb, 0.28 + Math.sin(t * 9) * 0.04);
  },

  // ---------- what's on each counter ----------

  /** The potions actually in stock, fizzing and giving a hop now and then; herbs drying under the awning. */
  shopkeeperWares(ctx, R, x, y, t, stock) {
    for (const [dx, c, light, i] of [[-20, '#4a8a3a', '#7ab85a', 0], [-8, '#8a6a3a', '#b8925a', 1], [8, '#6a9a4a', '#9aca6a', 2], [18, '#9a4a6a', '#d07a9a', 3]]) {
      const sway = Math.round(Math.sin(t * 1.9 + i * 1.3));
      R('#5b3922', dx, -60, 1, 3);
      R(c, dx - 2, -57, 5, 4);
      R(light, dx - 2, -57, 2, 2);
      R(c, dx - 1 + sway, -53, 3, 3);
    }
    stock.slice(0, 4).forEach((id, i) => {
      const beat = (t * 0.45 + i * 0.27) % 1;
      const hop = beat < 0.12 ? Math.round(Math.sin((beat / 0.12) * Math.PI) * 3) : 0;
      ctx.drawImage(Sprites.potions[id], x - 26 + i * 13, y - 32 - hop, 16, 16);
      // fizz rising out of the neck
      for (let n = 0; n < 2; n++) {
        const k = (t * 0.7 + n / 2 + i * 0.31) % 1;
        R(`rgba(${['255, 170, 190', '170, 220, 255', '190, 255, 190', '255, 230, 150'][i]}, ${(1 - k) * 0.8})`, -18 + i * 13 + Math.sin(k * 7 + i) * 2, -33 - k * 13, k < 0.5 ? 2 : 1, k < 0.5 ? 2 : 1);
      }
    });
    drawGlints(ctx, stock.slice(0, 4).map((_, i) => [x - 21 + i * 13, y - 25]), t);
  },

  /** A spellbook open on the counter, its pages turning by themselves, a candle, and the orbs going round. */
  enchanterWares(ctx, R, x, y, t, stock, pose) {
    R(OUTLINE, -9, -23, 19, 5);
    R('#6a2a3a', -8, -20, 17, 1);
    R('#f4ead7', -8, -22, 8, 2);
    R('#f4ead7', 1, -22, 8, 2);
    R('#8a6a9a', -6, -21, 5, 1);
    R('#8a6a9a', 3, -21, 4, 1);
    const turn = (t * 0.5) % 1;
    if (turn < 0.22) {
      const a = (turn / 0.22) * Math.PI;
      for (let i = 1; i < 8; i++) R('#ffffff', Math.cos(a) * i, -22 - Math.sin(a) * i, 1, 2);
    }
    // glyphs lifting off the page, more of them while he's casting
    const casting = pose.anim === 'cast';
    for (let i = 0; i < (casting ? 7 : 3); i++) {
      const k = (t * 0.5 + i * 0.37) % 1;
      R(`rgba(170, 220, 255, ${(1 - k) * 0.9})`, -7 + ((i * 5) % 15) + Math.sin(k * 6 + i) * 2, -24 - k * 24, i % 2 ? 1 : 2, i % 2 ? 2 : 1);
    }
    R('#e8dcc0', 22, -25, 3, 6);
    R('#a07a24', 20, -20, 7, 1);
    drawFlame(ctx, x + 23, y - 25, t, 2);
    if (casting) drawGlow(ctx, x, y - 34, 46, '140, 200, 255', 0.22 + Math.sin(t * 8) * 0.06);
    this.orbs(ctx, x, y, t, true);
  },

  /** Three rune stones circling Bram, one per enchantment on offer: the ones in front of him, or the ones behind. */
  orbs(ctx, x, y, t, front) {
    [['#e84a4a', '#8a1e26', '255, 110, 110'], ['#9ad0ff', '#3a6ab0', '140, 200, 255'], ['#ffd34a', '#a07a24', '255, 220, 110']].forEach(([c, dark, rgb], i) => {
      const at = (lag) => {
        const a = t * 1.1 - lag + (i * TAU) / 3;
        return [x + Math.cos(a) * 24, y - 31 + Math.sin(a) * 5 + Math.sin(t * 2.4 + i * 2) * 1.5, Math.sin(a) > 0];
      };
      const [ox, oy, near] = at(0);
      if (near !== front) return;
      for (let n = 4; n > 0; n--) {   // its trail
        const [tx, ty] = at(n * 0.13);
        ctx.fillStyle = `rgba(${rgb}, ${0.5 - n * 0.1})`;
        ctx.fillRect(Math.round(tx) - 1, Math.round(ty) - 1, 2, 2);
      }
      const px = Math.round(ox);
      const py = Math.round(oy);
      drawGlow(ctx, px, py, 14, rgb, 0.38);
      const B = (col, rx, ry, w, h) => { ctx.fillStyle = col; ctx.fillRect(px + rx, py + ry, w, h); };
      B(OUTLINE, -4, -5, 8, 10); B(OUTLINE, -5, -4, 10, 8);
      B(dark, -4, -4, 8, 8);
      B(c, -3, -4, 6, 7);
      B('#ffffff', -2, -3, 2, 2);
      B(dark, 0, -1, 1, 3); B(dark, -1, 0, 3, 1);   // its rune
    });
  },

  /** A brass balance tipping, a potion weighed against a coin, and a stack of coins growing one at a time. */
  pawnWares(ctx, R, x, y, t) {
    const tip = Math.round(Math.sin(t * 1.6) * 2);
    R(OUTLINE, -15, -31, 3, 13);
    R(OUTLINE, -26, -32 + tip, 13, 3);
    R(OUTLINE, -14, -32 - tip, 13, 3);
    R('#d4ac4c', -14, -33, 1, 14);
    R('#d4ac4c', -19, -20, 11, 2);
    R('#d4ac4c', -25, -31 + tip, 11, 1);
    R('#d4ac4c', -13, -31 - tip, 11, 1);
    for (const [px, py] of [[-27, -26 + tip], [-5, -26 - tip]]) {
      R(OUTLINE, px - 1, py - 1, 9, 5);
      R('#d4ac4c', px, py, 7, 3);
      R('#fff2a0', px, py, 7, 1);
    }
    ctx.drawImage(Sprites.potions['health-potion'], x - 30, y - 38 + tip, 13, 13);
    R('#ffd34a', -4, -28 - tip, 5, 2);
    // the stack: a coin drops on it every so often, and once it's high enough he pockets it and starts again
    const beat = (t * 0.55) % 8;
    const n = Math.min(6, 1 + Math.floor(beat));
    for (let i = 0; i < n; i++) {
      R(OUTLINE, 11, -21 - i * 3, 11, 4);
      R(i % 2 ? '#d4ac4c' : '#ffd34a', 12, -20 - i * 3, 9, 2);
      R('#fff2a0', 12, -20 - i * 3, 2, 1);
    }
    const k = beat % 1;
    if (beat < 5 && k > 0.65) {
      const u = (k - 0.65) / 0.35;
      const top = -21 - n * 3;
      R(OUTLINE, 11, top - 26 * (1 - u * u), 11, 4);
      R('#ffd34a', 12, top + 1 - 26 * (1 - u * u), 9, 2);
    } else if (beat >= 1 && beat < 6 && k < 0.15) drawGlints(ctx, [[x + 11, y - 19 - n * 3], [x + 22, y - 19 - n * 3]], 0.2);
    drawGlints(ctx, [[x + 13, y - 21], [x - 24, y - 32 + tip], [x - 1, y - 28 - tip]], t);
  },

  /** A pot on the boil, its lid rattling. */
  chefWares(ctx, R, x, y, t) {
    const lid = Math.sin(t * 17) > 0.3 ? 1 : 0;
    R(OUTLINE, -12, -30, 24, 12);
    R('#545a6a', -11, -29, 22, 10);
    R('#80869a', -11, -29, 4, 9);
    R(OUTLINE, -12, -34 - lid, 24, 4);
    R('#6a7084', -11, -33 - lid, 22, 2);
    R('#d4ac4c', -2, -36 - lid, 4, 2);
    drawPuffs(ctx, x, y - 36, t, '240, 240, 240', 3, 18, 2);
  },
};

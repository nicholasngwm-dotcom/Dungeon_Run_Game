// The game's logo (Sprites.logo) and its small icon (Sprites.logoIcon, the browser tab's: the gate
// with eyes glowing in its dark), painted in code like the rest of the art, to sit on the main menu's scene:
// "DUNGEON" cut from the tower's stone, cracked and mossy and lit cyan from above by the vortex, and under it "RUN"
// in gold that burns like the gate, streaks of fire trailing off it, over a greatsword lying along the bottom.
// The lettering is the game's Alagard font, turned into hard pixels (no blur), filled with a ramp lit from the top,
// with a lit top edge, a 1px dark outline and a drop shadow. Built once the font has loaded (see App.init); drawn
// small and shown at twice the size, the size of the scene's own pixels.

const LOGO_W = 176;
const LOGO_H = 94;
const LOGO_FRAMES = 12;   // of the fire, a loop

function buildLogo() {
  const STONE = ['#3e3c4c', '#56546a', '#74738a', '#9694ac', '#c0bed2', '#b8f0ff'];   // (the last is the vortex's light)
  const MOSS = ['#2e4a30', '#4e6e44', '#6a8e58'];
  const GOLD = ['#7a4a14', '#a07a24', '#dcb44c', '#f2cf62', '#fbe796', '#fff6c8'];
  const FIRE = ['#e0461e', '#ff8a1e', '#ffd34a', '#fff6c8'];

  /** Text as a hard-edged mask (alpha 0 or 255) at the font's own pixel size. */
  const mask = (text, px) => {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    ctx.font = `${px}px Alagard`;
    c.width = Math.ceil(ctx.measureText(text).width) + 2;
    c.height = Math.ceil(px * 1.25);
    ctx.font = `${px}px Alagard`;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fff';
    ctx.fillText(text, 1, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height);
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] >= 110 ? 255 : 0;
    ctx.putImageData(d, 0, 0);
    return c;
  };

  /**
   * Lettering from a mask: filled with `ramp` lit from the top (lightest rows first), each letter's
   * top edge picked out brighter and its bottom edge darker, a 1px dark outline, and a drop shadow.
   */
  const letters = (m, ramp, shadow) => {
    const w = m.width + 4;
    const h = m.height + 4;
    const src = m.getContext('2d').getImageData(0, 0, m.width, m.height).data;
    const on = (x, y) => x >= 0 && y >= 0 && x < m.width && y < m.height && src[(y * m.width + x) * 4 + 3] > 0;
    // where the letters sit, top to bottom (for the ramp)
    let top = m.height;
    let bottom = 0;
    for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (on(x, y)) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const px = (x, y, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, 1, 1); };
    // the drop shadow (2px down and right), then the outline round the letters
    for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (on(x, y)) { px(x + 3, y + 3, shadow); px(x + 2, y + 3, shadow); }
    for (let y = -1; y <= m.height; y++) {
      for (let x = -1; x <= m.width; x++) {
        if (on(x, y)) continue;
        if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || on(x - 1, y - 1) || on(x + 1, y - 1) || on(x - 1, y + 1) || on(x + 1, y + 1)) px(x + 1, y + 1, OUTLINE);
      }
    }
    // the fill: the ramp down the letters, brighter on each top edge, darker on each bottom edge
    for (let y = 0; y < m.height; y++) {
      for (let x = 0; x < m.width; x++) {
        if (!on(x, y)) continue;
        const k = bottom > top ? (y - top) / (bottom - top) : 0;
        let i = Math.round((1 - k) * (ramp.length - 3)) + 1;
        if (!on(x, y - 1)) i = ramp.length - 1;
        else if (!on(x, y + 1)) i = 0;
        else if (!on(x - 1, y)) i = Math.min(ramp.length - 1, i + 1);   // lit from the left too
        px(x + 1, y + 1, ramp[i]);
      }
    }
    return c;
  };

  // ---------- the lettering ----------
  const dungeonMask = mask('DUNGEON', 32);
  const dungeon = letters(dungeonMask, STONE, '#0c0814');
  const runMask = mask('RUN', 48);
  const run = letters(runMask, GOLD, '#7a1e10');

  // age on the stone: cracks running down it and moss along its feet, only where there's stone already
  const age = dungeon.getContext('2d');
  age.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 8; i++) {
    let x = Math.round(MenuArt.hash(i, 41) * dungeon.width);
    const from = MenuArt.hash(i, 42) * 12;
    for (let y = 4 + from; y < 13 + from; y++) {
      x += Math.round((MenuArt.hash(i, y) - 0.5) * 2);
      age.fillStyle = STONE[0];
      age.fillRect(x, Math.round(y), 1, 1);
    }
  }
  const foot = (() => {   // the letters' bottom row
    const d = dungeonMask.getContext('2d').getImageData(0, 0, dungeonMask.width, dungeonMask.height).data;
    for (let i = d.length - 1; i >= 0; i -= 4) if (d[i]) return Math.floor(i / 4 / dungeonMask.width);
    return 0;
  })();
  for (let x = 0; x < dungeon.width; x++) {
    const grow = Math.round(MenuArt.hash(Math.floor(x / 3), 43) * 5 - 1.6);
    if (grow <= 0) continue;
    age.fillStyle = MOSS[x % 3 ? 1 : 2];
    age.fillRect(x, foot + 2 - grow, 1, grow);
  }

  // ---------- the sword lying under it all, pommel left, point right ----------
  const sword = PixelArt.make(170, 17, (p) => {
    const S = RAMP.steel;
    p.poly([[26, 5], [158, 5], [167, 8], [158, 11], [26, 11]], S[3]);
    p.rect(26, 5, 132, 1, S[5]);
    p.rect(26, 6, 134, 1, S[4]);
    p.rect(26, 10, 132, 1, S[1]);
    p.rect(30, 8, 112, 1, '#a63036');                      // the red fuller, like the Knight's
    p.rect(30, 7, 112, 1, S[2]);
    p.rect(7, 7, 17, 3, RAMP.leather[2]);
    for (let x = 8; x < 23; x += 3) p.rect(x, 7, 1, 3, RAMP.leather[4]);
    p.round(2, 5, 6, 7, GOLD[2], 2);
    p.rect(3, 6, 3, 1, GOLD[4]);
    p.round(22, 1, 5, 15, GOLD[2], 1);
    p.rect(22, 2, 1, 12, GOLD[4]);
    p.rect(26, 3, 1, 12, GOLD[0]);
    p.rect(23, 7, 3, 3, '#d0303a');
    p.px(23, 7, '#ff9a8a');
  }, OUTLINE, 0.4);

  // where the gold's tops are, column by column: the fire stands on them
  const tops = (() => {
    const { width: w, height: h } = runMask;
    const d = runMask.getContext('2d').getImageData(0, 0, w, h).data;
    return Array.from({ length: w }, (_, x) => { for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3]) return y; return -1; });
  })();

  /** One frame of the logo, k (0-1) of the way round the fire's loop. */
  const frame = (k) => {
    const c = document.createElement('canvas');
    c.width = LOGO_W;
    c.height = LOGO_H;
    const ctx = c.getContext('2d');
    const turn = k * TAU;
    const rx = LOGO_W - run.width - 12;
    const ry = 28;
    // the fire's light behind the gold
    ctx.globalCompositeOperation = 'lighter';
    MenuArt.glow(ctx, rx + run.width / 2, ry + 28, 78, '255, 110, 30', 0.5 + Math.sin(turn * 2) * 0.06, 34);
    ctx.globalCompositeOperation = 'source-over';
    // streaks of fire trailing off the left of RUN: it's dashing off to the right
    [[16, 34, FIRE[1]], [23, 44, FIRE[2]], [30, 38, FIRE[0]], [37, 22, FIRE[1]]].forEach(([y, len, color], i) => {
      const l = Math.round(len + Math.sin(turn + i * 1.7) * 4);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(rx - l - 1, ry + y - 1, l + 8, 4);
      ctx.fillStyle = color;
      ctx.fillRect(rx - l, ry + y, l + 6, 2);
      ctx.fillStyle = FIRE[3];
      ctx.fillRect(rx - 8, ry + y, 12, 1);
    });
    // tongues of flame standing on the gold, swaying (whole turns a loop, so it joins up)
    for (const [tall, color] of [[1, FIRE[0]], [0.68, FIRE[1]], [0.36, FIRE[2]]]) {
      ctx.fillStyle = color;
      tops.forEach((top, x) => {
        if (top < 0) return;
        const h = (5 + 4 * Math.sin(x * 0.55 + turn) + 3 * Math.sin(x * 1.3 - turn * 2) + 2 * Math.sin(x * 0.23 + turn * 3)) * tall;
        if (h >= 1) ctx.fillRect(rx + x + 1, ry + top + 2 - Math.round(h), 1, Math.round(h) + 2);
      });
    }
    ctx.drawImage(dungeon, Math.round((LOGO_W - dungeon.width) / 2), 0);
    ctx.drawImage(run, rx, ry);
    ctx.drawImage(sword, 3, LOGO_H - 18);
    // sparks off the gold, and a glint running down the blade
    for (let i = 0; i < 7; i++) {
      const u = (k + i / 7) % 1;
      ctx.globalAlpha = Math.min(1, (1 - u) * 2);
      ctx.fillStyle = FIRE[u < 0.4 ? 3 : u < 0.7 ? 2 : 1];
      ctx.fillRect(Math.round(rx + MenuArt.hash(i, 51) * run.width + Math.sin(u * 5 + i) * 3), Math.round(ry + 8 - u * 26), u < 0.5 ? 2 : 1, u < 0.5 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
    if (k < 0.5) PFX.star(ctx, 30 + k * 2 * 130, LOGO_H - 12, 2 + Math.round(Math.sin(k * TAU) * 2), '#9ad0ff');
    return c;
  };
  Sprites.logoFrames = Array.from({ length: LOGO_FRAMES }, (_, i) => frame(i / LOGO_FRAMES));
  Sprites.logo = Sprites.logoFrames[0];   // (doubles as the still logo)

  // ---------- the icon: the gate with its watching eyes, gold-rimmed (browser tab, 32x32) ----------
  Sprites.logoIcon = PixelArt.bevel(PixelArt.make(32, 32, (p) => {
    p.round(1, 1, 30, 30, GOLD[1], 6);
    p.round(2, 2, 28, 28, '#2e1f17', 5);
    p.rect(9, 14, 14, 15, '#0c0812');
    p.ellipse(16, 14, 7, 7, '#0c0812');
    for (const s of [-1, 1]) { p.rect(16 + s * 3 - 1, 18, 2, 2, '#ffd34a'); }
    for (let x = 10; x < 23; x += 4) p.rect(x, 9, 1, 18, '#3e3c4c');
    for (const s of [-1, 1]) p.rect(s < 0 ? 4 : 23, 12, 5, 17, '#6e6c80');
    p.poly([[4, 13], [9, 13], [12, 6], [16, 4], [20, 6], [23, 13], [28, 13], [24, 4], [16, 1], [8, 4]], '#6e6c80');
    p.rect(14, 2, 4, 4, '#aeacc0');
    p.rect(3, 28, 26, 2, MOSS[1]);
  }, OUTLINE));
}

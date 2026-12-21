// Emotes: hold the emote key (G) for a wheel of animated pixel emoji, point the mouse at one and let go
// (or click it) to show it over your hero's head. A quick tap of the key leaves the wheel open until a click.
// The pick goes out as a command (App.command), so in multiplayer every screen sees it on the same tick.
// The wheel itself is this screen's alone: it swallows the mouse while it's open, so nothing gets attacked.

// Clockwise from the top.
const EMOTES = [
  { id: 'hi', name: 'HI' },
  { id: 'smile', name: 'SMILE' },
  { id: 'yes', name: 'YES' },
  { id: 'laugh', name: 'LOL' },
  { id: 'love', name: 'LOVE' },
  { id: 'cry', name: 'CRY' },
  { id: 'no', name: 'NO' },
  { id: 'angry', name: 'ANGRY' },
];
const EMOTE_IDS = new Set(EMOTES.map((e) => e.id));

const EMOTE_LIFE = 2.6;       // seconds an emote stays over a hero's head
const EMOTE_COOLDOWN = 0.8;   // seconds between emotes from this screen

// the emoji palette
const EMO = {
  face: '#ffd23e', faceD: '#f0a81e', faceL: '#fff2a0', ink: '#3a2010', cheek: '#ff8a8a',
  tear: '#5ab8ff', tearL: '#c8ecff', mouth: '#7a1e2a', tongue: '#ff6a7a',
  red: '#ff4a4a', redD: '#c82838', redL: '#ffa0a0', angry: '#ff7a3a', angryD: '#d8482a',
  green: '#4ad86a', sleeve: '#4a7ad8', sleeveD: '#2e52a0', steam: '#f4ead7',
};

// pixel bitmaps ('#' = fill, '+' = highlight, '-' = shade)
const EMOTE_HEART = [
  '.##...##.',
  '#+##.####',
  '#+#######',
  '#########',
  '.#######.',
  '..####-..',
  '...#--...',
  '....-....',
];

const Emotes = {
  wheel: null,   // open: { t, sticky, pick, ox, oy }
  lastSent: -99,

  // ---------- drawing an emoji ----------

  /**
   * One emoji, centred on (x, y), u screen px per pixel, t seconds into its animation. About 16 pixels across.
   */
  draw(ctx, id, x, y, u, t) {
    const P = (px, py, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + px * u, y + py * u, w * u, h * u); };
    const fn = this.art[id];
    if (fn) fn.call(this, P, t, ctx, x, y, u);
  },

  /** A round face of radius r at (cx, cy) pixels: outline, base, shade low right, a shine up left. */
  face(P, cx, cy, { r = 7, base = EMO.face, shade = EMO.faceD, light = EMO.faceL } = {}) {
    const span = (rr) => (py) => Math.round(Math.sqrt(Math.max(0, rr * rr - (py + 0.5) * (py + 0.5))));
    const disc = (rr, c, dx = 0, dy = 0) => {
      const s = span(rr);
      for (let py = -Math.ceil(rr); py < Math.ceil(rr); py++) {
        const hw = s(py);
        if (hw > 0) P(cx + dx - hw, cy + dy + py, hw * 2, 1, c);
      }
    };
    disc(r + 1, OUTLINE);
    disc(r, shade);
    disc(r - 0.6, base, -0.5, -0.6);
    P(cx - r + 2, cy - r + 2, 2, 1, light);
    P(cx - r + 2, cy - r + 3, 1, 1, light);
  },

  /** A bitmap with a 1-pixel outline round it; map: char -> colour. */
  bitmap(P, rows, ox, oy, map) {
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) if (rows[j][i] !== '.') P(ox + i - 1, oy + j - 1, 3, 3, OUTLINE);
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const c = map[rows[j][i]];
      if (c) P(ox + i, oy + j, 1, 1, c);
    }
  },

  /** Rects [x, y, w, h, colour] with a 1-pixel outline round all of them. */
  parts(P, list, dx = 0, dy = 0) {
    for (const [px, py, w, h] of list) P(dx + px - 1, dy + py - 1, w + 2, h + 2, OUTLINE);
    for (const [px, py, w, h, c] of list) P(dx + px, dy + py, w, h, c);
  },

  art: {
    // a hand waving hello, with swish lines either side
    hi(P, t, ctx, x, y, u) {
      const a = Math.sin(t * 11) * 0.45;
      ctx.save();
      ctx.translate(x, y + 6 * u);
      ctx.rotate(a);
      ctx.translate(-x, -(y + 6 * u));
      const S = EMO.face, D = EMO.faceD;
      this.parts(P, [
        [-3, -4, 1, 3, S], [-1, -6, 1, 5, S], [1, -6, 1, 5, S], [3, -4, 1, 4, S],   // fingers
        [-6, 0, 3, 2, S],                                                            // thumb
        [-3, -1, 7, 6, S],                                                           // palm
        [-2, 5, 5, 2, EMO.sleeve],                                                   // cuff
      ]);
      P(3, -1, 1, 6, D); P(-3, 4, 7, 1, D); P(-2, 6, 5, 1, EMO.sleeveD);
      P(-1, -6, 1, 1, EMO.faceL); P(1, -6, 1, 1, EMO.faceL);
      ctx.restore();
      if (Math.floor(t * 4) % 2 === 0) {
        P(-8, -4, 1, 3, OUTLINE); P(-9, -2, 1, 2, OUTLINE);
        P(8, -4, 1, 3, OUTLINE); P(9, -2, 1, 2, OUTLINE);
      }
    },

    // a happy face bouncing, rosy cheeks, blinking now and then
    smile(P, t) {
      const b = -Math.round(Math.abs(Math.sin(t * 5)) * 2);
      this.face(P, 0, b);
      const blink = t % 2.2 > 2.05;
      if (blink) { P(-4, b - 1, 2, 1, EMO.ink); P(2, b - 1, 2, 1, EMO.ink); }
      else { P(-4, b - 3, 2, 3, EMO.ink); P(2, b - 3, 2, 3, EMO.ink); P(-4, b - 3, 1, 1, '#ffffff'); P(2, b - 3, 1, 1, '#ffffff'); }
      P(-6, b + 1, 2, 1, EMO.cheek); P(4, b + 1, 2, 1, EMO.cheek);
      P(-4, b + 2, 1, 1, EMO.ink); P(3, b + 2, 1, 1, EMO.ink); P(-3, b + 3, 6, 1, EMO.ink);
    },

    // thumbs up, pumping, with sparkles popping round it
    yes(P, t) {
      const b = -Math.round(Math.max(0, Math.sin(t * 7)) * 2);
      const S = EMO.face, D = EMO.faceD;
      this.parts(P, [
        [-3, -7, 3, 6, S],     // the thumb
        [-4, -1, 8, 7, S],     // the fist
        [4, 0, 2, 6, EMO.sleeve],
      ], 0, b);
      P(-1, -7 + b, 1, 6, D);
      for (let i = 0; i < 3; i++) P(-1, 1 + i * 2 + b, 5, 1, D);   // the curled fingers
      P(-3, -7 + b, 1, 1, EMO.faceL);
      P(5, b, 1, 6, EMO.sleeveD);
      const k = Math.floor(t * 3) % 3;
      const spark = [[-8, -5], [7, -6], [-7, 4]][k];
      P(spark[0], spark[1] - 1, 1, 3, '#ffffff'); P(spark[0] - 1, spark[1], 3, 1, '#ffffff');
      P(spark[0], spark[1], 1, 1, EMO.green);
    },

    // laughing till it cries: shaking, squeezed eyes, big open mouth, tears flying off
    laugh(P, t) {
      const b = Math.floor(t * 12) % 2 ? -1 : 0;
      this.face(P, 0, b);
      // ^ ^ eyes
      for (const ex of [-4, 2]) { P(ex, b - 2, 1, 1, EMO.ink); P(ex + 1, b - 3, 1, 1, EMO.ink); P(ex + 2, b - 2, 1, 1, EMO.ink); }
      P(-4, b + 1, 8, 1, EMO.ink); P(-4, b + 2, 8, 2, EMO.mouth); P(-3, b + 4, 6, 1, EMO.mouth);
      P(-2, b + 3, 4, 1, EMO.tongue); P(-4, b + 1, 8, 1, '#ffffff');
      // tears of joy squirting out
      const k = (t * 2.2) % 1;
      const dx = Math.round(2 + k * 5), dy = Math.round(-2 + k * k * 8);
      for (const s of [-1, 1]) { P(s * (4 + dx) - (s < 0 ? 1 : 0), b + dy, 1, 2, EMO.tear); P(s * (4 + dx) - (s < 0 ? 1 : 0), b + dy, 1, 1, EMO.tearL); }
    },

    // a heart beating (lub-dub), little hearts rising off it
    love(P, t, ctx, x, y, u) {
      const ph = t % 1;
      const beat = ph < 0.12 ? 1.18 : ph < 0.22 ? 1.02 : ph < 0.32 ? 1.12 : 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(beat, beat);
      ctx.translate(-x, -y);
      this.bitmap(P, EMOTE_HEART, -4.5, -4, { '#': EMO.red, '+': EMO.redL, '-': EMO.redD });
      ctx.restore();
      for (let i = 0; i < 2; i++) {
        const k = (t * 0.8 + i * 0.5) % 1;
        const hx = (i ? 6 : -7) + Math.round(Math.sin(k * 6) * 1);
        const hy = Math.round(2 - k * 10);
        if (k < 0.85) { P(hx, hy, 1, 1, EMO.red); P(hx + 2, hy, 1, 1, EMO.red); P(hx, hy + 1, 3, 1, EMO.red); P(hx + 1, hy + 2, 1, 1, EMO.red); }
      }
    },

    // sobbing: shut eyes, a wobbling wail, two streams of tears running down and dripping off
    cry(P, t) {
      const jx = Math.floor(t * 9) % 2 ? 1 : 0;
      this.face(P, jx, 0);
      P(jx - 5, -3, 1, 1, EMO.ink); P(jx - 4, -2, 2, 1, EMO.ink);   // sad brows / shut eyes
      P(jx + 4, -3, 1, 1, EMO.ink); P(jx + 2, -2, 2, 1, EMO.ink);
      const open = Math.floor(t * 5) % 2;
      P(jx - 2, 2, 4, 1, EMO.ink); P(jx - 2, 3, 4, 1 + open, EMO.mouth); P(jx - 3, 3, 1, 1, EMO.ink); P(jx + 2, 3, 1, 1, EMO.ink);
      // the streams: down each cheek, light running down them
      for (const sx of [-4, 3]) {
        P(jx + sx, -1, 2, 7, EMO.tear);
        const k = Math.floor(t * 10) % 7;
        P(jx + sx, -1 + k, 1, 1, EMO.tearL);
      }
      // drops falling off the chin
      for (let i = 0; i < 2; i++) {
        const k = (t * 1.6 + i * 0.5) % 1;
        P(jx + (i ? 3 : -4), 6 + Math.round(k * 5), 1, 2, EMO.tear);
      }
    },

    // shaking its head, a red cross by it
    no(P, t) {
      const sh = t % 1.4 < 0.9 ? Math.round(Math.sin(t * 22) * 2) : 0;
      this.face(P, sh, 0);
      P(sh - 5, -4, 3, 1, EMO.ink); P(sh + 2, -4, 3, 1, EMO.ink);                     // flat brows
      P(sh - 4, -2, 2, 2, EMO.ink); P(sh + 2, -2, 2, 2, EMO.ink);
      P(sh - 3, 3, 6, 1, EMO.ink);                                                     // a flat mouth
      // a red badge with a white cross, popping
      const big = t % 1.4 < 0.15 ? 1 : 0;
      this.face(P, 7, -6, { r: 3.6 + big, base: EMO.red, shade: EMO.redD, light: EMO.redL });
      for (const [i, j] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) P(7 + i, -6 + j, 1, 1, '#ffffff');
    },

    // red and fuming: frowning brows, gritted teeth, steam puffing off
    angry(P, t) {
      const jx = Math.floor(t * 14) % 2 ? 1 : 0;
      this.face(P, jx, 0, { base: EMO.angry, shade: EMO.angryD, light: '#ffb08a' });
      P(jx - 5, -4, 1, 1, EMO.ink); P(jx - 4, -3, 2, 1, EMO.ink); P(jx + 4, -4, 1, 1, EMO.ink); P(jx + 2, -3, 2, 1, EMO.ink);
      P(jx - 4, -2, 2, 2, EMO.ink); P(jx + 2, -2, 2, 2, EMO.ink);
      P(jx - 4, 2, 8, 3, EMO.ink); P(jx - 3, 3, 6, 1, '#ffffff');
      P(jx - 2, 2, 1, 3, EMO.ink); P(jx + 1, 2, 1, 3, EMO.ink);
      for (let i = 0; i < 2; i++) {
        const k = (t * 1.5 + i * 0.5) % 1;
        if (k > 0.8) continue;
        const sx = i ? 6 + Math.round(k * 3) : -8 - Math.round(k * 3);
        const sy = -6 - Math.round(k * 5);
        const s = k < 0.4 ? 2 : 3;
        P(sx, sy, s, s, EMO.steam); P(sx + (i ? 1 : -1), sy - 1, 2, 1, EMO.steam);
      }
    },
  },

  // ---------- over heroes' heads (world space) ----------

  /** A hero starts an emote (shared simulation: from Game.applyCommand). */
  start(game, hero, id) {
    if (!hero || !EMOTE_IDS.has(id)) return;
    hero.emote = { id, t: game.time };
    const cam = game.camera;
    const seen = hero.x > cam.x - 40 && hero.x < cam.x + cam.width + 40 && hero.y > cam.y - 40 && hero.y < cam.y + cam.height + 80;
    if (hero === game.localPlayer || seen) Sound.play('emotePop', 0.05);
  },

  /** Every hero's emote, popping in over their head, floating a little and fading out. */
  drawBubbles(ctx, game) {
    for (const p of game.players) {
      const e = p.emote;
      if (!e) continue;
      const age = game.time - e.t;
      if (age > EMOTE_LIFE || age < 0 || p.dead) { p.emote = null; continue; }
      // above the name tag on teammates' heroes, just over the head on your own
      const tag = game.multiplayer && p !== game.localPlayer;
      const x = Math.round(p.x);
      const y = Math.round(p.y - (tag ? 86 : 72) - Math.min(4, age * 3));
      const pop = age < 0.12 ? age / 0.12 * 1.25 : age < 0.24 ? 1.25 - ((age - 0.12) / 0.12) * 0.25 : 1;
      ctx.save();
      ctx.globalAlpha = clamp((EMOTE_LIFE - age) / 0.35, 0, 1);
      ctx.translate(x, y);
      ctx.scale(pop, pop);
      // a soft dark backing so it reads on any floor
      ctx.fillStyle = 'rgba(16, 10, 24, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, TAU);
      ctx.fill();
      this.draw(ctx, e.id, 0, 0, 2, age);
      ctx.restore();
    }
  },

  // ---------- the wheel (this screen only) ----------

  RADIUS: 118,
  INNER: 40,

  get center() { return { x: CONFIG.screen.width / 2, y: CONFIG.screen.height / 2 }; },

  /** Emote slice under direction (dx, dy) from the wheel's middle, or -1 in the dead middle. */
  sliceAt(dx, dy) {
    if (Math.hypot(dx, dy) < 22) return -1;
    const a = Math.atan2(dy, dx) + Math.PI / 2;   // 0 = up, clockwise
    const n = EMOTES.length;
    return ((Math.round(a / (TAU / n)) % n) + n) % n;
  },

  /**
   * Every frame, before the hero reads its input. game: the game being played on this screen, or null
   * (closes the wheel). Opens on the emote key, picks by where the mouse points, sends on release or a click.
   */
  handleInput(game) {
    const W = this.wheel;
    if (!game || Touch.enabled) { this.close(); return; }
    const m = Input._mouse;
    const c = this.center;
    if (!W) {
      if (!Input.pressed('emote')) return;
      Input.consume('emote');
      this.wheel = { t: performance.now(), sticky: false, pick: -1 };
      // the locked crosshair jumps to the wheel's middle, so it can point the whole way round
      if (Input.locked && !Input.lockCenter) { this.wheel.back = { x: m.x, y: m.y }; m.x = c.x; m.y = c.y; }
      Sound.play('uiHover');
      return;
    }
    // point with the mouse: from the wheel's middle (or, with the crosshair lock on, the way it points from the hero)
    const o = Input.lockCenter || c;
    if (Input.locked && !Input.lockCenter) {
      const d = Math.hypot(m.x - c.x, m.y - c.y);
      if (d > this.RADIUS) { m.x = c.x + ((m.x - c.x) / d) * this.RADIUS; m.y = c.y + ((m.y - c.y) / d) * this.RADIUS; }
    }
    const pick = this.sliceAt(m.x - o.x, m.y - o.y);
    if (pick !== W.pick && pick >= 0) Sound.play('uiHover', 0.04);
    W.pick = pick;
    const held = Input.down('emote');
    let choose = false, shut = false;
    if (m.leftPressed) { choose = pick >= 0; shut = true; }
    else if (m.rightPressed) shut = true;
    else if (W.sticky && Input.pressed('emote')) { Input.consume('emote'); shut = true; }
    else if (!W.sticky && !held) {
      // a quick tap leaves it open until a click; letting go after pointing sends it
      if (pick < 0 && performance.now() - W.t < 260) W.sticky = true;
      else { choose = pick >= 0; shut = true; }
    }
    // the wheel has the mouse while it's open: no attacking
    m.leftPressed = m.rightPressed = false;
    m.left = m.right = false;
    if (choose) this.send(EMOTES[pick].id);
    if (shut) this.close();
  },

  close() {
    const W = this.wheel;
    if (!W) return;
    if (W.back && Input.locked) { Input._mouse.x = W.back.x; Input._mouse.y = W.back.y; }
    this.wheel = null;
  },

  send(id) {
    const now = performance.now() / 1000;
    if (now - this.lastSent < EMOTE_COOLDOWN) { Sound.play('denied'); return; }
    this.lastSent = now;
    App.command({ type: 'emote', id });
  },

  /** The open wheel, over everything (screen space). */
  drawWheel(ctx) {
    const W = this.wheel;
    if (!W) return;
    const { x: cx, y: cy } = this.center;
    const n = EMOTES.length;
    const R = this.RADIUS, r = this.INNER;
    const t = performance.now() / 1000;
    const open = clamp((performance.now() - W.t) / 120, 0, 1);
    const step = TAU / n;
    ctx.save();
    ctx.globalAlpha = open;
    ctx.translate(cx, cy);
    ctx.scale(0.85 + 0.15 * open, 0.85 + 0.15 * open);
    // the ring, a slice for each emote
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + (i - 0.5) * step + 0.025, a1 = a0 + step - 0.05;
      const hot = i === W.pick;
      ctx.beginPath();
      ctx.arc(0, 0, hot ? R + 8 : R, a0, a1);
      ctx.arc(0, 0, r, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = hot ? 'rgba(92, 70, 32, 0.92)' : 'rgba(24, 16, 34, 0.82)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = hot ? '#ffd34a' : '#5a4a6e';
      ctx.stroke();
    }
    // each emote, playing, with its name under it
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * step;
      const hot = i === W.pick;
      const d = (R + r) / 2 + (hot ? 4 : 0);
      const ex = Math.round(Math.cos(a) * d), ey = Math.round(Math.sin(a) * d) - 4;
      this.draw(ctx, EMOTES[i].id, ex, ey, 2, hot ? t * 1.3 : t * 0.6 + i * 0.37);
      HUD.text(ctx, EMOTES[i].name, ex, ey + 20, { size: 6, align: 'center', color: hot ? '#ffe680' : '#d8c8a0' });
    }
    // the middle: the one pointed at, or how to use it
    ctx.beginPath();
    ctx.arc(0, 0, r - 6, 0, TAU);
    ctx.fillStyle = 'rgba(16, 10, 24, 0.9)';
    ctx.fill();
    const label = W.pick >= 0 ? EMOTES[W.pick].name : 'EMOTE';
    HUD.text(ctx, label, 0, -5, { size: 8, align: 'center', color: W.pick >= 0 ? '#ffe680' : '#f4ead7' });
    ctx.restore();
  },
};

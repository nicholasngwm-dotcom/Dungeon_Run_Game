// The main menu's backdrop: the dungeon, a tower stacked out of all four themes, under a turning vortex and an
// aurora. One hero at a time (shuffled, so every visit opens on somebody else) walks up in the front, their
// weapon alive with their own magic, takes a look at the place, then goes in through
// the gate, the torches along the path catching as they pass. Then comes the next one.
// Clicking the scene sends the hero in (or, on the way in, brings on the next); a dot picks a hero. The menu's
// Play buttons send them in too. No game runs behind it: only pictures (painted in js/gfx/menuSceneArt.js).

const MENU_SCENE = {
  groundY: 210,                 // where the path meets the gate
  stand: 0.72,                  // how far down the path the hero waits (0 = the gate, 1 = the bottom of the screen)
  size: [0.9, 3],               // the hero's size at the gate, and where they wait
  torches: [0.5, 0.26, 0.08],   // the path's torches, in the order the hero passes them
  time: { arrive: 2, stand: 11, walk: 5.2, gone: 1.5 },
  flourish: [2.6, 6.8],         // s into the wait when they show off their weapon
};

// a hero's frame while it's being posed: small, then drawn three times the size (MenuArt.scale3x); feet at (ax, ay)
const MENU_HERO = { w: 128, h: 104, ax: 52, ay: 82 };

/**
 * What's alive about each hero. Bits come off their weapon between `from` and `to` (px along it from the hand), `rate` a
 * second: kind (a MOTE_SHAPES shape, or 'flame'), colors, drift [x, y] px/s. rgb: the light it all gives off.
 * extra: a bigger piece of magic, drawn by MenuShowcase.drawExtra.
 */
const MENU_FX = {
  warrior: { from: 10, to: 46, rate: 110, kind: 'flame', colors: ['#fff6c8', '#ffd34a', '#ff8a1e', '#e0461e'], drift: [-8, -44], rgb: '255, 130, 40' },
  ranger: { from: -2, to: 8, rate: 9, kind: 'leaf', colors: ['#a8e06a', '#6ac05a', '#e8ffb0'], drift: [-34, 6], rgb: '130, 240, 110', extra: 'wind' },
  mage: { from: 20, to: 24, rate: 26, kind: 'dot', colors: ['#f0fff8', '#9cf0d8', '#3fc2a8'], drift: [0, -30], rgb: '70, 235, 205', extra: 'orbs' },
  rogue: { from: 4, to: 17, rate: 24, kind: 'puff', colors: ['#5a1226', '#8a1c34', '#2a0c1c'], drift: [-18, -20], rgb: '255, 50, 70' },
  priestess: { from: 18, to: 26, rate: 16, kind: 'dot', colors: ['#ffffff', '#fff6c8', '#fbe796'], drift: [0, -26], rgb: '255, 225, 130', extra: 'rays' },
  bard: { from: 4, to: 26, rate: 7, kind: 'note', colors: ['#ffd34a', '#c8b8ff', '#ff9ac8'], drift: [18, -34], rgb: '190, 150, 255', extra: 'song' },
  rocketeer: { from: 30, to: 34, rate: 30, kind: 'flame', colors: ['#ffffff', '#fff2a0', '#ffb02e'], drift: [26, -26], rgb: '255, 180, 60', extra: 'smoke' },
  baker: { from: 6, to: 26, rate: 9, kind: 'heart', colors: ['#ff9ab0', '#ffd0dc', '#fff6c8'], drift: [-6, -28], rgb: '255, 160, 170' },
  cardmaster: { from: 0, to: 0, rate: 14, kind: 'dot', colors: ['#fbe796', '#dcb44c', '#ff5a5a'], drift: [0, -24], rgb: '255, 200, 80', extra: 'cards' },
  paladin: { from: 0, to: 0, rate: 16, kind: 'dot', colors: ['#fffbe0', '#fbe796', '#d9c281'], drift: [0, -22], rgb: '255, 215, 120', extra: 'rays' },
  gunslinger: { from: 15, to: 19, rate: 10, kind: 'puff', colors: ['#c8c0b0', '#8a8070', '#5a524a'], drift: [10, -22], rgb: '255, 200, 120' },
  engineer: { from: 14, to: 20, rate: 22, kind: 'dot', colors: ['#ffffff', '#ffe680', '#ffb02e'], drift: [14, -30], rgb: '255, 200, 90' },
};

const MenuShowcase = {
  w: 0,              // the scene's width in menu pixels (it's MENU_H tall)
  time: 0,
  phase: 'arrive',   // arrive | stand | walk | gone
  at: 0,             // seconds into it
  k: 1,              // where the hero is on the path (see path)
  hero: null,
  order: [],         // heroes still to come before the next shuffle
  bits: [],          // everything small that flies: { kind, x, y, vx, vy, t, life, color, size }
  lit: [0, 0, 0],    // how well each of the path's torches burns
  surge: 0,          // the weapon's flare, fading from 1
  flare: 0,          // the gate's, as it takes somebody in
  look: { x: 0, y: 0 },   // the view leaning after the mouse, -1 to 1

  get fx() { return MENU_FX[this.hero.classId]; },

  // ---------- who's up ----------

  /** Brings on a hero: classId, or the next of the shuffle. Called first while loading, to paint the scene. */
  start(classId = this.next()) {
    this.wire();
    this.layout();
    this.hero = createHero(classId, MENU_HERO.ax, MENU_HERO.ay);
    this.hero.facing = 1;
    // her bow upright (enlarged, a tilted string is a zigzag) and held further out, so the string is clear of her face
    if (classId === 'ranger') Object.defineProperty(this.hero, 'hold', { value: { ...this.hero.hold, hand: [16, -20], rest: 0, attack: 0, lean: 0 } });
    this.order = this.order.filter((id) => id !== classId);
    this.enter('arrive');
    this.k = 1.12;
    this.taken = false;
    this.lit = [0, 0, 0];
    this.surge = 0;
    this.poseAt = -1;
    this.bits = this.bits.filter((b) => b.kind === 'ember');
    this.showTitle();
  },

  next() {
    if (!this.order.length) {
      this.order = Object.keys(MENU_FX);
      for (let i = this.order.length - 1; i > 0; i--) {
        const j = randInt(0, i);
        [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
      }
      if (this.order[0] === this.hero?.classId) this.order.push(this.order.shift());   // (never the same one twice running)
    }
    return this.order[0];
  },

  enter(phase) {
    this.phase = phase;
    this.at = 0;
  },

  /** Off into the dungeon. */
  send() {
    if (this.phase !== 'arrive' && this.phase !== 'stand') return;
    this.startK = this.k;
    this.enter('walk');
  },

  // ---------- where things are ----------

  /** The path k of the way from the gate (0) to the bottom of the screen (1): its middle, and half its width. */
  path(k) {
    const near = this.w * (this.touch ? 0.25 : 0.42);
    return { x: lerp(this.gateX, near, Math.max(0, k) ** 0.9), y: MENU_SCENE.groundY + k * (MENU_H - MENU_SCENE.groundY), half: 20 + k * 72 };
  },

  sizeAt(k) { return Math.max(0.5, lerp(MENU_SCENE.size[0], MENU_SCENE.size[1], k / MENU_SCENE.stand)); },

  /** Paints everything that stands still for this window's shape (again only when that changes). */
  layout() {
    const w = Math.round((MENU_H * CONFIG.screen.width) / CONFIG.screen.height);
    if (this.w === w && this.touch === Touch.enabled) return;
    const canvas = (cw, ch) => Object.assign(document.createElement('canvas'), { width: cw, height: ch });
    this.w = w;
    this.touch = Touch.enabled;
    // the big buttons are bottom right with the touch controls, so there the tower stands further left
    this.gateX = Math.round(w * (this.touch ? 0.56 : 0.77));
    this.canvas = canvas(w, MENU_H);
    this.sky = MenuArt.sky(w + 8);   // (a little over at each side, for the view's lean)
    this.ground = MenuArt.ground(w, this.gateX, (k) => this.path(k), MENU_SCENE.groundY);
    this.aurora = canvas(Math.ceil(w / 2), 100);
    this.skyAt = -1;
    this.paintAurora(this.time);
    if (this.tower) return;

    this.tower = MenuArt.tower();
    this.farClouds = MenuArt.clouds(420, 64, 3, ['#2a1844', '#4a2460', '#7e3674', '#d8608c']);
    this.nearClouds = MenuArt.clouds(380, 44, 11, ['#122038', '#1c3c58', '#2e6a7c', '#7cc8c4']);
    // k along the path, and how many half-widths off its middle
    this.graves = [['stone', 0.2, -1.45, 1], ['cross', 0.13, 2.5, -1], ['stone', 0.1, -3.1, 1], ['stone', 0.34, 2.9, -1], ['cross', 0.44, -1.4, 1], ['stone', 0.62, 2.7, -1]]
      .map(([kind, k, off, side]) => ({ img: MenuArt.grave(kind, side), k, off }));
    this.makeVortex();
    // the canvas a hero is posed on, and the one that's three times the size
    this.smallCtx = canvas(MENU_HERO.w, MENU_HERO.h).getContext('2d', { willReadFrequently: true });
    this.smallCtx.imageSmoothingEnabled = false;
    this.big = canvas(MENU_HERO.w * 3, MENU_HERO.h * 3);
    this.bigData = this.big.getContext('2d').createImageData(this.big.width, this.big.height);
    this.bigPx = new Uint32Array(this.bigData.data.buffer);
    this.plainPx = new Uint32Array(this.bigPx.length);
  },

  // ---------- time ----------

  update(dt) {
    dt = Math.min(dt, 0.05);
    this.layout();
    this.time += dt;
    this.at += dt;
    this.hero.animTime += dt;
    this.move(dt);
    this.hero.moving = this.phase === 'arrive' || this.phase === 'walk';
    this.hero.updateMotion(dt);
    this.showOff(dt);
    this.surge = Math.max(0, this.surge - dt * 0.9);
    this.flare = Math.max(0, this.flare - dt * 0.7);

    // the torches catch as the hero comes by, and burn down once they're gone
    MENU_SCENE.torches.forEach((k, i) => {
      const on = this.phase === 'walk' && this.k < k + 0.05;
      if (on && !this.lit[i]) for (const s of [-1, 1]) this.sparks(this.torchAt(i, s), 10);
      this.lit[i] = clamp(this.lit[i] + dt * (on ? 3 : this.phase === 'gone' ? -0.8 : 0), 0, 1);
    });

    const m = Input.mouse;
    const k = 1 - 0.04 ** dt;
    this.look.x = lerp(this.look.x, this.touch ? 0 : clamp((m.x / CONFIG.screen.width) * 2 - 1, -1, 1), k);
    this.look.y = lerp(this.look.y, this.touch ? 0 : clamp((m.y / CONFIG.screen.height) * 2 - 1, -1, 1), k);
    this.moveBits(dt);
  },

  /** The hero along the path, from one phase to the next. */
  move(dt) {
    const { time, stand } = MENU_SCENE;
    if (this.phase === 'arrive') {
      const u = Math.min(1, this.at / time.arrive);
      this.k = lerp(1.12, stand, u * (2 - u));
      if (u >= 1) this.enter('stand');
    } else if (this.phase === 'stand') {
      if (this.at >= time.stand) this.send();
    } else if (this.phase === 'walk') {
      // even strides into the distance look shorter the further off they are. It ends a little way in, past the arch
      const u = Math.min(1, this.at / time.walk);
      const from = this.startK + 0.2;
      this.k = from * (0.06 / from) ** u - 0.2;
      if (this.k < 0.02 && !this.taken) { this.taken = true; this.flare = 1; this.gateBurst(); }
      if (u >= 1) this.enter('gone');
    } else if (this.at >= time.gone) {
      this.start();
    }
  },

  /** Now and then while they wait: the weapon levelled at the dungeon, flaring, then back to rest. */
  showOff(dt) {
    let reach = 0;
    if (this.phase === 'stand') {
      for (const f of MENU_SCENE.flourish) {
        const t = this.at - f;
        if (t >= 0 && t < dt) this.burst();
        if (t > -0.15 && t < 1.3) reach = Math.min(clamp((t + 0.15) / 0.15, 0, 1), clamp((1.3 - t) / 0.4, 0, 1));
      }
    }
    this.hero.recoil = (reach - 1) * 0.25;   // (Player.attackEase eases over the 0.25 s below 0)
  },

  // ---------- bits flying about ----------

  add(b) {
    if (this.bits.length < 320) this.bits.push({ t: 0, size: 1, ...b });
  },

  moveBits(dt) {
    const often = (rate) => Math.random() < rate * (Settings.gfx.glow ? 1 : 0.5) * dt;
    // embers on the wind: out of the gate, and up past the screen
    if (often(9)) this.add({ kind: 'ember', x: this.gateX + rand(-18, 18), y: MENU_SCENE.groundY - rand(4, 50), vx: rand(-22, 4), vy: rand(-30, -12), life: rand(2, 4.5), color: choose(['#ffd34a', '#ff8a1e', '#ff5a2a']) });
    if (often(4)) this.add({ kind: 'ember', x: rand(0, this.w), y: MENU_H + 2, vx: rand(-10, 6), vy: rand(-26, -10), life: rand(4, 7), color: choose(['#ffb04a', '#ff8a1e', '#ff6a9a']) });
    // off the weapon
    if (this.phase !== 'gone' && this.k > 0) {
      const { from, to, rate, kind, colors, drift } = this.fx;
      const s = this.sizeAt(this.k) / 3;
      const n = Math.floor(rate * (Settings.gfx.glow ? 1 : 0.5) * dt * (1 + this.surge * 1.5) + Math.random());
      for (let i = 0; i < n; i++) {
        const p = this.weaponAt(rand(from, to));
        if (!p) break;
        this.add({
          kind, colors, color: choose(colors), size: s, x: p.x + rand(-4, 4) * s, y: p.y + rand(-4, 4) * s,
          vx: (drift[0] + rand(-8, 8)) * s, vy: drift[1] * rand(0.6, 1.3) * s, life: kind === 'flame' ? rand(0.25, 0.6) : rand(0.8, 1.8),
        });
      }
    }
    for (const b of this.bits) {
      b.t += dt;
      b.x += (b.vx + Math.sin(this.time * 2 + b.life * 9) * 5) * dt;
      b.y += b.vy * dt;
      if (b.fall) b.vy += b.fall * dt;
    }
    this.bits = this.bits.filter((b) => b.t < b.life);
  },

  /** A torch catching. */
  sparks([x, y], n) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      this.add({ kind: 'ember', x, y, vx: Math.cos(a) * rand(10, 50), vy: Math.sin(a) * rand(10, 50) - 25, fall: 90, life: rand(0.4, 1), color: choose(['#fff6c8', '#ffd34a', '#ff8a1e']) });
    }
  },

  /** The flourish: the weapon flares and throws a ring of its bits out. */
  burst() {
    this.surge = 1;
    const { from, to, kind, colors } = this.fx;
    const p = this.weaponAt((from + to) / 2);
    if (!p) return;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU;
      const v = rand(40, 95);
      this.add({ kind, colors, color: choose(colors), x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, life: rand(0.5, 1.1) });
    }
  },

  /** The gate taking them in. */
  gateBurst() {
    for (let i = 0; i < 40; i++) {
      const a = rand(-Math.PI, 0);
      const v = rand(20, 90);
      this.add({ kind: 'ember', x: this.gateX, y: MENU_SCENE.groundY - 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, life: rand(0.6, 1.8), color: i % 3 ? `rgb(${this.fx.rgb})` : '#fff6c8' });
    }
  },

  // ---------- the hero ----------

  /** From px round the hero's anchor (as posed, the soles 8 below it) to the scene. */
  toScene(u, v) {
    const p = this.path(this.k);
    const s = this.sizeAt(this.k);
    return { x: p.x + u * s, y: p.y + (v - 8) * s };
  },

  /** A point `along` px up the weapon from the hand, in the scene (null: it isn't in their hand). */
  weaponAt(along) {
    const w = this.hero.weaponSpot;
    return w && this.toScene(w.x + Math.cos(w.a) * along, w.y + Math.sin(w.a) * along);
  },

  /** Poses the hero at their own size, enlarges that, and lights it. */
  pose() {
    const tick = Math.floor(this.time * 15);
    if (this.poseAt === tick) return;
    this.poseAt = tick;
    const { w, h, ax, ay } = MENU_HERO;
    const hero = this.hero;
    const c = this.smallCtx;
    c.clearRect(0, 0, w, h);
    // body and weapon, without the rest of what Player.draw shows in play
    hero.posing = true;
    hero.drawFrame(c, hero.currentFrame(), HERO_ANCHOR, 1);
    hero.drawWeapon(c);
    hero.posing = false;
    MenuArt.scale3x(new Uint32Array(c.getImageData(0, 0, w, h).data.buffer), w, h, this.plainPx);
    this.light(w * 3);
    this.big.getContext('2d').putImageData(this.bigData, 0, 0);
  },

  /**
   * plainPx to bigPx: night over the whole hero, then the edges that face a light catch it: the gate's fire from the
   * right, the sky from the left. Walking in, they darken to a shape against the fire.
   */
  light(w) {
    const src = this.plainPx;
    const out = this.bigPx;
    const dim = 0.88 - (this.phase === 'walk' ? clamp(1 - this.k / 0.35, 0, 1) * 0.72 : 0);
    const gate = 0.8 + Math.sin(this.time * 11) * 0.08;
    const own = this.fx.rgb.split(',').map(Number);
    out.fill(0);
    for (let i = w * 3; i < src.length - w * 3; i++) {
      const v = src[i];
      const a = v >>> 24;
      if (!a) continue;
      let r = (v & 255) * dim;
      let g = ((v >> 8) & 255) * dim * 0.96;
      let b = Math.min(255, ((v >> 16) & 255) * dim + 6);
      const open = (j) => src[j] >>> 24 === 0;
      const right = open(i + 1) ? 1 : open(i + 3) ? 0.55 : 0;
      const left = open(i - 1) ? 1 : open(i - 2) ? 0.5 : 0;
      const top = open(i - w) ? 1 : 0;
      const catchLight = (tr, tg, tb, k) => { r += (tr - r) * k; g += (tg - g) * k; b += (tb - b) * k; };
      if (right) catchLight(255, 160, 70, right * gate);
      else if (left) catchLight(255, 120, 150, left * 0.5);
      else if (top) catchLight(255, 160, 70, 0.36);
      if (this.surge > 0 && (right || top)) catchLight(own[0], own[1], own[2], this.surge * 0.7);
      out[i] = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
  },

  // ---------- drawing ----------

  render(ctx) {
    const g = this.canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    this.drawScene(g, this.time);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.canvas, 0, 0, CONFIG.screen.width, CONFIG.screen.height);
    const dark = 1 - this.time / 1.2;   // up out of the dark the first time
    if (dark > 0) {
      ctx.fillStyle = `rgba(8, 5, 14, ${dark})`;
      ctx.fillRect(0, 0, CONFIG.screen.width, CONFIG.screen.height);
    }
    ctx.restore();
  },

  drawScene(g, t) {
    const towerX = this.gateX - MENU_TOWER.cx;
    const lean = (depth) => Math.round(-this.look.x * depth);
    const leanY = Math.round(-this.look.y * 1.5);

    // the sky moves in steps, like the rest of the pixel art (and it's cheaper)
    const step = Math.floor(t * (Settings.gfx.glow ? 12 : 6));
    if (step !== this.skyAt) {
      this.skyAt = step;
      if (step % 3) this.paintVortex(t);   // (never both in one frame; the aurora is the slower of the two)
      else this.paintAurora(t);
    }
    g.drawImage(this.sky, -4 + lean(1), 0);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(this.aurora, lean(2), 0, this.aurora.width * 2, 200);
    g.globalCompositeOperation = 'source-over';
    this.twinkle(g, t);
    g.drawImage(this.vortex, this.gateX - this.vortex.width / 2 + lean(2), -26 + leanY);
    this.drawVisitors(g, t, lean(2));
    this.tile(g, this.farClouds, -t * 4 + lean(3), 158 + leanY);
    this.tile(g, this.nearClouds, t * 6 + lean(5), 182 + leanY);

    this.drawGate(g, t);
    if (this.phase === 'walk' && this.k < 0) this.drawHero(g, t);   // in under the arch: the wall hides what's past it
    g.drawImage(this.tower, towerX, MENU_SCENE.groundY + 4 - MENU_TOWER.h);
    this.drawTowerLife(g, t);
    g.drawImage(this.ground, 0, 0);
    this.drawGateLight(g, t);

    // graves, torches and the hero, the far ones first
    const things = this.graves.map((gr) => [gr.k, () => this.drawGrave(g, gr)]);
    MENU_SCENE.torches.forEach((k, i) => { for (const s of [-1, 1]) things.push([k, () => this.drawTorch(g, t, i, s)]); });
    if (this.phase !== 'gone' && this.k >= 0) things.push([this.k, () => this.drawHero(g, t)]);
    for (const [, draw] of things.sort((a, b) => a[0] - b[0])) draw();

    this.drawBits(g);
    this.drawForeground(g, t, lean(9));
  },

  /** A wide picture going round and round across the scene. */
  tile(g, img, x, y) {
    for (let X = (((x % img.width) + img.width) % img.width) - img.width; X < this.w; X += img.width) g.drawImage(img, Math.round(X), y);
  },

  twinkle(g, t) {
    for (let i = 0; i < 16; i++) {
      const k = Math.sin(t * (0.7 + (i % 5) * 0.2) + i * 2.1);
      if (k > 0.6) PFX.star(g, Math.floor(MenuArt.hash(i, 31) * this.w), Math.floor(MenuArt.hash(i, 32) * 120), k > 0.9 ? 2 : 1, 'rgba(200, 210, 255, 0.6)', '#ffffff');
    }
  },

  /** Curtains of light sweeping in from both sides, up towards the vortex (painted half size). */
  paintAurora(t) {
    const { width, height } = this.aurora;
    const g = this.aurora.getContext('2d');
    g.clearRect(0, 0, width, height);
    for (const [color, base, speed, ph] of [['#ff3c82', 74, 1, 0], ['#c832be', 56, -0.7, 2.4], ['#28c8c8', 88, 0.5, 4.2]]) {
      g.fillStyle = color;
      for (let x = 0; x < width; x++) {
        const rise = Math.exp(-(((x - this.gateX / 2) / 62) ** 2)) * 42;
        const y = base - rise + Math.sin(x * 0.045 + t * 0.25 * speed + ph) * 9 + Math.sin(x * 0.11 - t * 0.4 * speed + ph) * 4;
        const bright = 0.5 + 0.3 * Math.sin(x * 0.07 + t * 0.5 * speed + ph * 2) + 0.2 * Math.sin(x * 0.31 + t * 0.9 + ph);
        const h = 16 + bright * 26;
        for (let s = 0; s < 7; s++) {
          g.globalAlpha = bright * (1 - s / 7) ** 1.6 * 0.34;
          g.fillRect(x, Math.round(y - (h * (s + 1)) / 7), 1, Math.ceil(h / 7));
        }
        g.globalAlpha = bright * 0.6;
        g.fillRect(x, Math.round(y), 1, 1);
      }
    }
    g.globalAlpha = 1;
  },

  makeVortex() {
    const [w, h] = [260, 104];
    this.vortex = Object.assign(document.createElement('canvas'), { width: w, height: h });
    this.vortexData = this.vortex.getContext('2d').createImageData(w, h);
    // each pixel's angle and distance (how far that has wound in), and how bright it is anyway: a grain to dither by, and
    // the lip round the hole. Worked out once
    this.vortexMap = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x - w / 2 + 0.5) / (w / 2);
        const dy = (y - h / 2 + 0.5) / (h / 2);
        const r = Math.hypot(dx, dy);
        if (r < 0.97) this.vortexMap.push([(y * w + x) * 4, Math.atan2(dy, dx), Math.log(r + 0.04), r, ((x + y) % 2) * 0.1 + MenuArt.hash(x, y) * 0.08 + Math.exp(-(((r - 0.26) / 0.13) ** 2)) * 0.75]);
      }
    }
  },

  /** The hole in the sky: spiral arms winding into a bright lip round the dark. It flares with the gate. */
  paintVortex(t) {
    const d = this.vortexData.data;
    const R = [[10, 14, 50, 150], [18, 44, 110, 180], [32, 100, 190, 210], [80, 190, 240, 235], [214, 250, 255, 255]];
    const boost = this.flare * 0.5 + this.surge * 0.12;
    for (const [i, a, wound, r, base] of this.vortexMap) {
      const arms = Math.sin(a * 2 + wound * 5 + t * 1.1) * 0.5 + Math.sin(a * 5 + wound * 9 + t * 1.7) * 0.28;
      const n = Math.floor(((arms + 0.35 + boost) * (1 - r) * 1.15 + base) * 4.6);
      const c = r < 0.15 ? [3, 4, 16, 255] : n < 1 ? [0, 0, 0, 0] : R[Math.min(4, n - 1)];
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = c[3];
    }
    this.vortex.getContext('2d').putImageData(this.vortexData, 0, 0);
  },

  /** Who else is about up there: two bosses' shapes adrift in the sky, bats round the tower, and now and then the dragon. */
  drawVisitors(g, t, dx) {
    const gx = this.gateX;
    const pick = (frames, fps) => frames[Math.floor(t * fps) % frames.length];
    const shape = (frame, color) => (frame.menuShape ??= PixelArt.silhouette(frame.img, color));   // (made once per frame and kept)
    const float = (img, x, y, h) => {
      const w = (img.width * h) / img.height;
      g.drawImage(img, Math.round(x - w / 2) + dx, Math.round(y), Math.round(w), h);
    };
    for (const [frame, x, y, h, rgb, night] of [
      [pick(Sprites.phantom.idle, 5), gx + (this.touch ? 138 : 82), 88 + Math.sin(t * 0.9) * 5, 46, '150, 170, 255', 0.15],
      [pick(Sprites.deathbringer.body, 4), gx + (this.touch ? 96 : -100), 44 + Math.sin(t * 0.7 + 2) * 4, 52, '190, 60, 200', 0.45],
    ]) {
      g.globalCompositeOperation = 'lighter';
      MenuArt.glow(g, x + dx, y + h / 2, h, rgb, 0.5);
      g.globalCompositeOperation = 'source-over';
      float(frame.img, x, y, h);
      g.globalAlpha = night;
      float(shape(frame, '#150a24'), x, y, h);
      g.globalAlpha = 1;
    }

    const pass = (t % 34) - 12;
    if (pass > 0 && pass < 11) {
      const img = shape(pick(Sprites.dragonLord.fly, 6), '#0c0618');
      const w = 84;
      const h = Math.round((img.height * w) / img.width);
      g.drawImage(img, Math.round(lerp(this.w, -w, pass / 11)) + dx, Math.round(40 + Math.sin(pass * 1.3) * 10 - h / 2), w, h);
    }
    g.fillStyle = '#0c0618';
    for (let i = 0; i < 9; i++) {
      const a = t * (0.35 + (i % 3) * 0.1) + i * 1.9;
      const x = Math.round(gx + Math.cos(a) * (62 + (i % 4) * 17)) + dx;
      const y = Math.round(62 + i * 9 + Math.sin(a * 2.3) * 9);
      const up = (Math.floor(t * 9 + i) % 3) - 1;
      for (const [bx, by, bw, bh] of [[-1, 0, 3, 2], [2, up, 2, 1], [-3, up, 2, 1], [4, up * 2, 2, 1], [-5, up * 2, 2, 1]]) g.fillRect(x + bx, y + by, bw, bh);
    }
  },

  /** What burns inside the gate: fire down a tunnel, and eyes in the dark over it. */
  drawGate(g, t) {
    const gx = this.gateX;
    const floor = MENU_SCENE.groundY;
    const { half } = MENU_TOWER.gate;
    const top = floor + 4 - MENU_TOWER.h + MENU_TOWER.gate.top;
    const f = 1 + Math.sin(t * 9) * 0.03 + Math.sin(t * 23) * 0.02 + this.flare * 0.5;
    g.save();
    g.beginPath();
    g.rect(gx - half, top, half * 2, floor + 4 - top);
    g.clip();
    g.fillStyle = '#1c0810';
    g.fillRect(gx - half, top, half * 2, 80);
    for (const [rx, ry, c] of [[26, 52, '#5a1414'], [22, 43, '#a8300e'], [17, 34, '#e0661e'], [12, 25, '#ffa63a'], [7, 16, '#ffe07a'], [4, 9, '#fffbe0']]) PFX.disc(g, gx, floor, rx * f, ry * f, c, 1);
    g.restore();
    g.fillStyle = '#ff3a26';
    for (const [x, y, ph] of [[-10, 22, 0], [9, 24, 2.2], [-1, 20, 4.1]]) {
      if (Math.sin(t * 0.8 + ph) < 0.1 || Math.sin(t * 3 + ph) > 0.97) continue;   // (gone for a while, or blinking)
      g.fillRect(gx + x - 2, top + y, 1, 1);
      g.fillRect(gx + x + 1, top + y, 1, 1);
    }
  },

  /** The keep's banners, the lit windows, the fortress' lava, and the fires either side of the gate. */
  drawTowerLife(g, t) {
    const gx = this.gateX;
    const ox = gx - MENU_TOWER.cx;
    const oy = MENU_SCENE.groundY + 4 - MENU_TOWER.h;
    for (const [x, ph] of [[-19, 0], [14, 1.5]]) {
      for (let j = 0; j < 26; j++) {
        const X = gx + x + Math.round(Math.sin(t * 2.2 + j * 0.22 + ph) * (j / 26) * 2);
        const cut = Math.max(0, j - 22);   // down to a point
        g.fillStyle = '#7c1f2a';
        g.fillRect(X + cut, oy + 76 + j, 8 - cut * 2, 1);
        if (cut) continue;
        g.fillStyle = '#cc5046';
        g.fillRect(X, oy + 76 + j, 2, 1);
        g.fillStyle = '#dcb44c';
        if (j > 7 && j < 14) g.fillRect(X + 3, oy + 76 + j, 2, 1);
        if (j === 10) g.fillRect(X + 1, oy + 76 + j, 6, 1);
      }
    }
    g.globalCompositeOperation = 'lighter';
    MENU_TOWER.windows.forEach(([x, y, w, h, color], i) => {
      const k = 0.55 + Math.sin(t * (1.3 + (i % 4) * 0.5) + i * 1.9) * 0.25 - (Math.sin(t * 13 + i * 5) > 0.93 ? 0.25 : 0) + this.flare * 0.5;
      MenuArt.glow(g, ox + x + w / 2, oy + y + h / 2, 8 + Math.max(w, h) * 1.2, hexToRgb(color).join(', '), k);
    });
    for (const x of [-9, 11]) MenuArt.glow(g, gx + x, oy + 50, 17, '255, 90, 20', 0.5 + Math.sin(t * 1.7) * 0.25 + this.flare * 0.4, 24);
    g.globalCompositeOperation = 'source-over';
    for (const s of [-1, 1]) {
      const x = gx + s * 34;
      const y = MENU_SCENE.groundY - 14;
      g.fillStyle = OUTLINE;
      g.fillRect(x - 6, y, 12, 5);
      g.fillRect(x - 2, y, 4, 14);
      g.fillStyle = '#9a6e26';
      g.fillRect(x - 5, y + 1, 10, 1);
      g.fillStyle = '#4a3c3c';
      g.fillRect(x - 4, y + 2, 8, 2);
      this.drawFire(g, x, y, 8, 17, t + s, 1, 24);
    }
  },

  /** A fire standing on (x, y): its flames (k = how well it burns), and the light it gives r px round. */
  drawFire(g, x, y, w, h, t, k, r) {
    g.globalCompositeOperation = 'lighter';
    MenuArt.glow(g, x, y - h * 0.4, r * (0.95 + Math.sin(t * 12) * 0.05), '255, 140, 50', 0.75 * k);
    g.globalCompositeOperation = 'source-over';
    PFX.flame(g, x, y, w, h * (0.9 + Math.sin(t * 7) * 0.1) * k, t * 0.55, FIRE_COLORS, 1);
  },

  /** The gate's light: a warm pool down the path, and rays fanning out as it flares. */
  drawGateLight(g, t) {
    const { groundY } = MENU_SCENE;
    g.globalCompositeOperation = 'lighter';
    MenuArt.glow(g, this.gateX, groundY - 14, 72 + this.flare * 50, '255, 120, 40', 0.42 + this.flare * 0.4 + Math.sin(t * 9) * 0.04);
    for (let y = groundY; y < MENU_H; y++) {
      const k = (y - groundY) / (MENU_H - groundY);
      const p = this.path(k);
      g.fillStyle = `rgba(255, 140, 50, ${((1 - k) ** 1.5 * (0.2 + this.flare * 0.4 + Math.sin(t * 8 + k * 9) * 0.02)).toFixed(3)})`;
      g.fillRect(Math.round(p.x - p.half * 0.8), y, Math.round(p.half * 1.6), 1);
    }
    for (let i = 0; i < 9 && this.flare > 0; i++) {
      const a = -Math.PI + (i + 0.5) * (Math.PI / 9) + Math.sin(t + i) * 0.05;
      this.ray(g, this.gateX, groundY - 24, a, 60 + this.flare * 90, 14, `rgba(255, 190, 90, ${(this.flare * 0.2).toFixed(3)})`);
    }
    g.globalCompositeOperation = 'source-over';
  },

  /** A ray of light widening from (x, y) to `width` at its end. */
  ray(g, x, y, a, len, width, color) {
    const spread = width / 2 / len;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a - spread) * len, y + Math.sin(a - spread) * len);
    g.lineTo(x + Math.cos(a + spread) * len, y + Math.sin(a + spread) * len);
    g.fill();
  },

  drawGrave(g, { img, k, off }) {
    const p = this.path(k);
    const s = 0.5 + k * 1.3;
    g.drawImage(img, Math.round(p.x + p.half * off - 13 * s), Math.round(p.y - 30 * s), Math.round(26 * s), Math.round(32 * s));
  },

  /** Torch i on side s of the path: [x, y of its head, size, y of its foot]. */
  torchAt(i, s) {
    const k = MENU_SCENE.torches[i];
    const p = this.path(k);
    const size = this.sizeAt(k) / 3;
    const x = s < 0 ? p.x - p.half - 5 : Math.max(p.x + p.half + 5, this.gateX + 34 + k * 70);   // (the right hand ones clear of the gate)
    return [Math.round(x), Math.round(p.y - 62 * size), size, Math.round(p.y)];
  },

  drawTorch(g, t, i, s) {
    const [x, y, size, foot] = this.torchAt(i, s);
    const w = Math.max(1, Math.round(2.5 * size));
    const cup = Math.max(3, Math.round(7 * size));
    const lit = this.lit[i];
    for (const [bx, by, bw, bh, color] of [
      [x - w - 1, y, w * 2 + 2, foot - y + 1, OUTLINE], [x - w, y, w * 2, foot - y, '#3b2416'], [x - w, y, 1, foot - y, '#7d532f'],
      [x - cup, y - 2, cup * 2, cup, OUTLINE], [x - cup + 1, y - 1, cup * 2 - 2, cup - 2, '#4a4858'], [x - cup + 1, y - 1, cup * 2 - 2, 1, '#8e8ca2'],
    ]) {
      g.fillStyle = color;
      g.fillRect(bx, by, bw, bh);
    }
    if (lit > 0) this.drawFire(g, x, y - 2, 15 * size, 32 * size, t + i * 1.7 + s, lit, (60 * size + 6) * lit);
    else {
      g.fillStyle = Math.sin(t * 2 + i + s) > 0 ? '#ff6a2a' : '#8a2410';   // a last ember
      g.fillRect(x - 1, y - 3, 2, 1);
    }
  },

  drawHero(g, t) {
    const inside = this.k < 0;
    const { fx } = this;
    const p = this.path(Math.max(this.k, 0));
    const s = this.sizeAt(this.k);
    const alpha = inside ? clamp(1 + this.k / 0.13, 0, 1) : this.phase === 'arrive' ? Math.min(1, this.at / 0.7) : 1;
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    const near = 0.2 + 0.8 * clamp(this.k / 0.4, 0, 1);   // their own lights pale beside the gate's
    this.pose();

    if (!inside) {
      // their shadow, thrown towards us by the gate, and the light they stand in
      g.globalAlpha = alpha * 0.45;
      PFX.disc(g, x - 5 * s, y + 1, 18 * s, 4 * s, '#05030a', 1);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'lighter';
      MenuArt.glow(g, x - 4 * s, y, 34 * s, '255, 140, 50', 0.5 * alpha * near, 10 * s);
      MenuArt.glow(g, x, y, 32 * s, fx.rgb, (0.25 + this.surge * 0.7) * alpha * near, 9 * s);
      if (this.surge > 0) {
        const r = ((1 - this.surge) * 62 + 12) * (s / 3);
        PFX.ring(g, x, y, r * 1.5, r * 0.42, `rgba(${fx.rgb}, ${(this.surge * 0.8).toFixed(3)})`, 1, { thick: 2 });
      }
      g.globalCompositeOperation = 'source-over';
    }

    g.globalAlpha = alpha;
    if (!inside) this.drawExtra(g, t, s, false);
    g.drawImage(this.big, Math.round(x - MENU_HERO.ax * s), Math.round(y - (MENU_HERO.ay + 8) * s), Math.round(MENU_HERO.w * s), Math.round(MENU_HERO.h * s));
    if (!inside) {
      const w = this.weaponAt((fx.from + fx.to) / 2);
      if (w) {
        g.globalCompositeOperation = 'lighter';
        MenuArt.glow(g, w.x, w.y, (16 + this.surge * 14) * s, fx.rgb, (0.28 + Math.sin(t * 3) * 0.06 + this.surge * 0.4) * alpha * near);
        g.globalCompositeOperation = 'source-over';
      }
      this.drawExtra(g, t, s, true);
    }
    g.globalAlpha = 1;
  },

  /** The bigger piece of a hero's magic (MENU_FX extra), the half that's behind them or (front) before them. s = their size. */
  drawExtra(g, t, s, front) {
    const { extra, rgb, from, to } = this.fx;
    const tip = this.weaponAt((from + to) / 2);
    const body = this.toScene(0, -24);
    const alpha = g.globalAlpha;
    const tint = (a) => `rgba(${rgb}, ${a.toFixed(3)})`;
    if (extra === 'orbs' && tip) {
      // three lights circling the staff's moon (magic, fire and frost), each with a tail
      [['#f0fff8', '#9cf0d8', '#3fc2a8'], ['#fff6c8', '#ffb04a', '#ff6a2a'], ['#ffffff', '#b0e4ff', '#5ab0ff']].forEach((colors, i) => {
        for (let j = 5; j >= 0; j--) {
          const a = t * 2.6 + (i * TAU) / 3 - j * 0.14;
          if (Math.sin(a) > 0 !== front) continue;
          const size = Math.max(1, Math.round(((6 - j) / 6) * 1.5 * s));
          g.fillStyle = colors[j >> 1];
          g.fillRect(Math.round(tip.x + Math.cos(a) * 13 * s - size / 2), Math.round(tip.y + Math.sin(a) * 5 * s - size / 2), size, size);
        }
      });
    } else if (extra === 'cards') {
      // a ring of cards turning round him
      const img = Sprites.projectiles.cards.held;
      for (let i = 0; i < 9; i++) {
        const a = t * 0.9 + (i * TAU) / 9;
        if (Math.sin(a) > 0 !== front) continue;
        const flat = Math.cos(t * 1.7 + i * 1.3);
        const cs = s * (0.72 + Math.sin(a) * 0.16);
        g.save();
        g.translate(Math.round(body.x + Math.cos(a) * 34 * s), Math.round(body.y + (6 + Math.sin(a) * 9 + Math.sin(t * 2 + i) * 2) * s));
        g.rotate(Math.cos(a) * 0.3);
        g.scale(cs * Math.max(0.2, Math.abs(flat)), cs);
        g.globalAlpha = alpha * (front ? 1 : 0.75);
        g.drawImage(img, -img.width / 2, -img.height / 2);
        g.restore();
      }
    } else if (extra === 'rays' && !front) {
      // a sunburst turning behind their head
      const halo = this.toScene(1, -32);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const len = (i % 2 ? 24 : 34) * s * (1 + this.surge * 0.5 + Math.sin(t * 2 + i) * 0.06);
        // (in lengths laid over each other, so it fades out towards its end)
        for (let j = 1; j <= 5; j++) this.ray(g, halo.x, halo.y, t * 0.22 + (i * TAU) / 12, (len * j) / 5, (7 * s * j) / 5, tint(0.035 + this.surge * 0.05));
      }
      g.globalCompositeOperation = 'source-over';
    } else if (extra === 'song' && front && tip) {
      // a stave of light running off the strings
      const len = Math.round(26 * s);
      g.globalCompositeOperation = 'lighter';
      for (let l = 0; l < 4; l++) {
        for (let i = 0; i < len; i++) {
          const u = i / len;
          g.fillStyle = tint((1 - u) * (0.5 + this.surge * 0.4));
          g.fillRect(Math.round(tip.x + 4 * s + i), Math.round(tip.y + ((l - 1.5) * 3 * (0.5 + u) + Math.sin(u * 6 - t * 4) * 5 * u) * s), 1, 1);
        }
      }
      g.globalCompositeOperation = 'source-over';
    } else if (extra === 'wind') {
      // ribbons of wind winding round her
      g.globalCompositeOperation = 'lighter';
      for (let r = 0; r < 3; r++) {
        const R = (20 + r * 5) * s;
        for (let j = 0; j < 46; j++) {
          const a = t * (2.2 + r * 0.3) + r * 2.1 - j * 0.05;
          if (Math.sin(a) > 0 !== front) continue;
          g.fillStyle = tint((1 - j / 46) * (0.5 + this.surge * 0.4));
          g.fillRect(Math.round(body.x + Math.cos(a) * R), Math.round(body.y + (14 - r * 13) * s + Math.sin(a) * R * 0.28), 2, Math.max(1, Math.round(s / 2)));
        }
      }
      g.globalCompositeOperation = 'source-over';
    } else if (extra === 'smoke' && front && tip) {
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.45 + i / 4) % 1;
        g.globalAlpha = alpha * (1 - k) * 0.5;
        PFX.smokeBlob(g, tip.x + (4 + k * 10) * s, tip.y - k * 26 * s, (2 + k * 5) * s, ['#3a3440', '#5c5664', '#8a8494'], t * 0.3, i, 1 - k * 0.5, 1);
      }
      g.globalAlpha = alpha;
    }
  },

  drawBits(g) {
    for (const b of this.bits) {
      const k = b.t / b.life;
      const x = Math.round(b.x);
      const y = Math.round(b.y);
      g.fillStyle = b.color;
      g.globalAlpha = Math.min(1, (1 - k) * 2.5, k * 12) * (b.kind === 'puff' ? 0.6 : 1);
      if (b.kind === 'ember') {
        const size = k < 0.5 ? 2 : 1;
        if (Math.sin(this.time * 9 + b.life * 40) > -0.5) g.fillRect(x, y, size, size);
      } else if (b.kind === 'flame') {
        const size = Math.max(1, Math.round((1 - k) * 5 * b.size));
        g.globalAlpha = 1;
        g.fillStyle = b.colors[Math.floor(k * b.colors.length)];
        g.fillRect(x - (size >> 1), y - (size >> 1), size, size);
      } else {
        const size = b.size > 0.6 ? 2 : 1;
        for (const [px, py] of MOTE_SHAPES[b.kind]) g.fillRect(x + px * size, y + py * size, size, size);
      }
    }
    g.globalAlpha = 1;
  },

  /** Nearest of all: dark grass and a broken fence along the bottom, moving the most as the view leans. */
  drawForeground(g, t, dx) {
    g.fillStyle = '#07060f';
    for (let x = -12; x < this.w + 12; x += 3) {
      const side = Math.abs(x / this.w - 0.45) * 2;   // thin in the middle, thick at the sides
      const h = Math.round(3 + MenuArt.hash(x, 77) * 5 + side * 13);
      const sway = Math.round(Math.sin(t * 1.4 + x * 0.06) * (1 + h / 14));
      g.fillRect(x + dx, MENU_H - Math.round(h * 0.55), 3, h);
      g.fillRect(x + dx + Math.round(sway / 2), MENU_H - Math.round(h * 0.85), 2, h);
      g.fillRect(x + dx + sway, MENU_H - Math.round(h * 1.2), 1, h);
    }
    for (const i of [0, 1, 2, 4, 5]) {   // (a post is missing)
      const x = this.w - 8 - i * 15 + dx;
      const h = 34 - i * 3 + (i % 2) * 4;
      g.fillRect(x, MENU_H - h, 3, h);
      g.fillRect(x - 1, MENU_H - h + 3, 5, 2);
      g.fillRect(x + 1, MENU_H - h - 3, 1, 3);
    }
    g.fillRect(this.w - 60 + dx, MENU_H - 20, 80, 2);
  },

  // ---------- the menu's side of it ----------

  /** The corner of the menu: whose turn it is, and a dot for every hero. */
  showTitle() {
    const dots = document.getElementById('menu-scene-dots');
    if (!dots) return;
    dots.innerHTML = Object.keys(MENU_FX).map((id) => `<i data-scene="${id}" title="${CONFIG.classes[id].name}" class="${id === this.hero.classId ? 'on' : ''}"></i>`).join('');
    document.getElementById('menu-scene-name').textContent = CONFIG.classes[this.hero.classId].name;
  },

  /** Clicks on the menu screen. Hooked up once, with the first hero. */
  wire() {
    const screen = document.getElementById('screen-menu');
    if (this.wired || !screen) return;
    this.wired = true;
    screen.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-scene]');
      if (dot) { this.start(dot.dataset.scene); Sound.play('uiClick'); return; }
      // off to play: the hero goes on ahead while the next screen opens
      if (e.target.closest('[data-action="play"], [data-action="multiplayer"]')) { this.send(); return; }
      if (e.target.closest('.menu-panel, button, a, input')) return;
      if (this.phase === 'arrive' || this.phase === 'stand') this.send();
      else this.start();
      Sound.play('uiClick');
    });
  },
};

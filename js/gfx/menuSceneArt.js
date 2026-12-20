// The painted parts of the main menu's scene (js/ui/menuShowcase.js moves them): the night sky, the dungeon
// tower stacked out of all four dungeons (the graveyard's crypt gate, the jungle ruins, the castle keep and the
// fiery fortress on top), the cobbled path up to its gate, and the clouds. Everything is in "menu pixels": the
// scene is always MENU_H of them tall and as wide as the window's shape makes it.

const MENU_H = 270;

// the tower's canvas, and where things are on it
const MENU_TOWER = {
  w: 230, h: 214, cx: 115,
  gate: { half: 21, top: 146 },    // the opening: half its width, the top of its arch
  windows: [],                     // everything that glows: [x, y, w, h, colour]
};

// the menu's links, by action: [icon, big, what its cracks glow with: edge, middle, core]
const MENU_FIRE = ['#a8300e', '#ff8a1e', '#ffe07a'];
const MENU_LINKS = {
  continueRun: ['skull', true, ['#1c5a8a', '#4ac0f0', '#d6faff']],   // (the vortex's light: you've been in already)
  startGame: ['sword', true, MENU_FIRE],
  play: ['solo', true, MENU_FIRE],
  multiplayer: ['party', true, MENU_FIRE],
  menuBack: ['door', false, MENU_FIRE],
  settings: ['gear', false, MENU_FIRE],
  controls: ['pad', false, MENU_FIRE],
  // paused, and the end of a run
  resume: ['sword', false, MENU_FIRE],
  retry: ['sword', false, MENU_FIRE],
  resync: ['party', false, ['#1c5a8a', '#4ac0f0', '#d6faff']],
  lobby: ['keep', false, MENU_FIRE],
  quit: ['door', false, ['#6a1018', '#e03a34', '#ffc8b0']],
};
const MENU_ICONS = {
  keep: ['X.XX.XX.X..', 'XXXXXXXXX..', '.XXXXXXX...', '.XXoXoXX...', '.XXXXXXX...', '.XXXXXXX...', '.XXoooXX...', '.XXoooXX...', '.XXoooXX...'],
  door: ['oooooo.....', 'o....o..X..', 'o....o..XX.', 'o..XXXXXXXX', 'o..XXXXXXXX', 'o....o..XX.', 'o....o..X..', 'oooooo.....'],
  skull: ['..XXXXXXX..', '.XXXXXXXXX.', 'XXXXXXXXXXX', 'XX...X...XX', 'XX...X...XX', 'XXX.XXX.XXX', '.XXXX.XXXX.', '..XXXXXXX..', '..X.X.X.X..', '..o.o.o.o..'],
  sword: ['..........XXX', '.........XXXX', '........XXXo.', '.......XXXo..', '......XXXo...', '.....XXXo....', 'o...XXXo.....', 'oo.XXXo......', '.oooXo.......', '..ooo........', '.XXooo.......', 'XXX..oo......', 'XX...........'],
  solo: ['...XXX...', '..XXXXX..', '..XXXXX..', '...XXX...', '.........', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XXXXXXXXX'],
  party: ['...XX..oo..', '..XXXXoooo.', '..XXXXoooo.', '...XX..oo..', '.XXXXXXooo.', 'XXXXXXXXooo', 'XXXXXXXXooo', 'XXXXXXXXooo'],
  gear: ['....XXX....', '.XX.XXX.XX.', '.XXXXXXXXX.', '..XXX.XXX..', 'XXXX...XXXX', 'XXX.....XXX', 'XXXX...XXXX', '..XXX.XXX..', '.XXXXXXXXX.', '.XX.XXX.XX.', '....XXX....'],
  pad: ['.XXX...XXX.', 'XXXXXXXXXXX', 'XX.XXXXX.XX', 'X...XXX.X.X', 'XX.XXXXX.XX', 'XXXXXXXXXXX', 'XXX.....XXX', 'XX.......XX'],
};

const MenuArt = {
  /** A fixed 0-1 scatter for (x, y): the same stones every time. */
  hash(x, y) {
    const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return h - Math.floor(h);
  },

  mix(a, b, k) {
    const [p, q] = [hexToRgb(a), hexToRgb(b)];
    return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join(',')})`;
  },

  // ---------- sky ----------

  /** The night sky: stepped bands of colour with dithered seams, stars, and far mountains along the bottom. */
  sky(w) {
    const c = new PixelArt(w, MENU_H);
    const bands = ['#070818', '#0a0a22', '#100c2e', '#180f3a', '#221244', '#30164c', '#421b52', '#582256'];
    const step = 25;
    for (let y = 0; y < MENU_H; y++) {
      const b = Math.min(bands.length - 1, Math.floor(y / step));
      c.rect(0, y, w, 1, bands[b]);
      const into = y % step;
      if (into >= step - 6 && b + 1 < bands.length) {
        for (let x = (y * 3) % 4; x < w; x += into >= step - 3 ? 2 : 4) c.px(x, y, bands[b + 1]);
      }
    }
    for (let i = 0; i < w * 0.45; i++) {
      c.px(Math.floor(this.hash(i, 1) * w), Math.floor(this.hash(i, 2) ** 1.4 * 170), ['#4a4a7a', '#8a8ac0', '#d8dcff', '#6a5a9a'][i % 4]);
    }
    // two ranges of mountains, the near one darker
    for (const [base, amp, f, color, lit] of [[176, 26, 0.021, '#2c1844', '#4c2658'], [196, 22, 0.034, '#180f2c', '#2c1a44']]) {
      let last = null;
      for (let x = 0; x < w; x++) {
        const y = Math.round(base - Math.abs(Math.sin(x * f + amp)) * amp - Math.abs(Math.sin(x * f * 2.7)) * amp * 0.35);
        c.rect(x, y, 1, MENU_H - y, color);
        c.rect(x, y, 1, last !== null && y < last ? 3 : 1, lit);
        last = y;
      }
    }
    return c.canvas;
  },

  // ---------- the tower ----------

  /**
   * A stretch of wall from y0 to y1 round the middle cx, its half width going from h0 to h1: courses of stones, each its
   * own shade, rounded (lit a little left of the middle, dark at the sides). R = ramp, mortar first.
   */
  masonry(p, cx, y0, y1, h0, h1, R, bw = 10, bh = 6) {
    for (let y = y0; y < y1; y++) {
      const half = Math.round(lerp(h0, h1, (y - y0) / Math.max(1, y1 - y0 - 1)));
      const row = Math.floor((y - y0) / bh);
      const inRow = (y - y0) % bh;
      for (let x = -half; x < half; x++) {
        const along = x + 1000 + (row % 2) * Math.floor(bw / 2);
        const col = Math.floor(along / bw);
        const inCol = along % bw;
        let shade = 3.1 - Math.abs(x / half + 0.2) * 2.2 + (this.hash(col, row + cx) - 0.5) * 1.3;
        if (inRow === 1) shade += 0.8;
        if (inRow === bh - 1 || inCol === bw - 1) shade -= 0.8;
        p.px(cx + x, y, R[inRow === 0 || inCol === 0 ? 0 : clamp(Math.round(shade), 1, R.length - 1)]);
      }
    }
  },

  /** A ledge sticking out at the top of a wall, with battlements on it. */
  ledge(p, cx, y, half, R, teeth = 8) {
    p.rect(cx - half, y, half * 2, 4, R[2]);
    p.rect(cx - half, y, half * 2, 1, R[4]);
    p.rect(cx - half, y + 4, half * 2, 2, R[0]);
    for (let x = -half; x + teeth / 2 <= half; x += teeth) {
      p.rect(cx + x, y - 5, teeth - 3, 5, R[x < half * 0.4 ? 3 : 1]);
      p.rect(cx + x, y - 5, teeth - 3, 1, R[4]);
    }
  },

  /** A round side turret with a pointed roof and one lit window. */
  turret(p, cx, y0, y1, half, R, roof, glow) {
    this.masonry(p, cx, y0, y1, half, half, R, 7, 5);
    p.rect(cx - half - 1, y0 - 2, half * 2 + 2, 3, R[3]);
    p.poly([[cx, y0 - half * 3], [cx + half + 3, y0 - 1], [cx - half - 3, y0 - 1]], roof[1]);
    p.poly([[cx, y0 - half * 3], [cx - 1, y0 - 1], [cx - half - 3, y0 - 1]], roof[2]);
    p.poly([[cx + 1, y0 - half * 2], [cx + half + 3, y0 - 1], [cx + half - 2, y0 - 1]], roof[0]);
    for (let y = y0 - half * 2; y < y0 - 2; y += 4) {
      const reach = (y - y0 + half * 3) * 0.3;
      p.line(cx - reach, y, cx + reach, y, roof[0]);
    }
    this.window(p, cx - 2, y0 + 7, 4, 7, glow);
  },

  /** Something that glows (a window, an eye): painted plain here, lit by the scene. */
  window(p, x, y, w, h, color) {
    p.round(x - 1, y - 1, w + 2, h + 2, '#0c0814', 1);
    p.round(x, y, w, h, color, 1);
    MENU_TOWER.windows.push([x, y, w, h, color]);
  },

  tower() {
    const { w, h, cx, gate } = MENU_TOWER;
    MENU_TOWER.windows.length = 0;
    const p = new PixelArt(w, h);
    const CRYPT = ['#16151f', '#2a2936', '#3e3d4e', '#56556a', '#74738a', '#9694ac'];
    const JUNGLE = ['#121a18', '#24302a', '#3a4a3c', '#526450', '#708468', '#94a684'];
    const KEEP = ['#180f24', '#2c1e3e', '#443058', '#5e4474', '#7c5e92', '#a084b4'];
    const FORT = ['#0e080c', '#1e1216', '#301c20', '#44282a', '#5e3834', '#7c4a3e'];
    const MOSS = ['#2c4a2e', '#4a7040', '#74984e'];
    const SLATE = ['#1a1430', '#2e2450', '#4c3c78'];

    // ----- the fiery fortress, right under the vortex: black rock, horns, veins of lava -----
    for (const [x, y, lean] of [[-13, 24, -6], [13, 22, 7], [-6, 14, -2], [7, 12, 3], [0, 2, 0]]) {
      p.poly([[cx + x - 5, 34], [cx + x + lean, y], [cx + x + 5, 34]], FORT[2]);
      p.line(cx + x - 4, 33, cx + x + lean, y + 1, FORT[4]);
    }
    this.masonry(p, cx, 30, 66, 17, 23, FORT, 9, 6);
    this.ledge(p, cx, 30, 21, FORT, 7);
    for (const vein of [[[-9, 36], [-6, 44], [-11, 52], [-7, 65]], [[10, 34], [13, 42], [9, 50], [14, 65]], [[2, 54], [-1, 60], [3, 65]]]) {
      for (let i = 1; i < vein.length; i++) {
        const [a, b] = [vein[i - 1], vein[i]];
        p.line(cx + a[0], a[1], cx + b[0], b[1], '#8a2410', 2);
        p.line(cx + a[0], a[1], cx + b[0], b[1], '#ff8a1e');
      }
    }
    this.window(p, cx - 3, 40, 6, 10, '#ff6a2a');

    // ----- the castle keep: violet stone and slate roofs (its red banners are hung by the scene) -----
    this.turret(p, cx - 33, 70, 110, 8, KEEP, SLATE, '#ffd27a');
    this.turret(p, cx + 36, 62, 110, 8, KEEP, SLATE, '#ffd27a');
    this.masonry(p, cx + 1, 66, 110, 28, 32, KEEP, 10, 6);
    this.ledge(p, cx + 1, 66, 32, KEEP, 8);
    this.window(p, cx - 3, 76, 7, 12, '#ffe6a0');
    p.rect(cx, 76, 1, 12, '#6a3a1c');
    p.rect(cx - 3, 81, 7, 1, '#6a3a1c');

    // ----- the jungle ruins: green stone under vines, a carved guardian's face with lit eyes -----
    this.masonry(p, cx - 2, 108, 150, 45, 50, JUNGLE, 13, 8);
    this.ledge(p, cx - 2, 108, 50, JUNGLE, 11);
    p.round(cx - 15, 117, 28, 25, JUNGLE[2], 3);
    p.rect(cx - 13, 118, 23, 1, JUNGLE[5]);
    p.rect(cx - 14, 120, 2, 17, JUNGLE[4]);
    p.rect(cx - 12, 122, 22, 3, JUNGLE[1]);               // heavy brow
    for (const x of [-11, 3]) this.window(p, cx + x, 126, 6, 3, '#46f0d2');
    p.rect(cx - 3, 124, 4, 9, JUNGLE[4]);                 // nose
    p.rect(cx - 10, 135, 18, 4, JUNGLE[0]);               // a mouthful of square teeth
    for (let x = -9; x < 7; x += 4) p.rect(cx + x, 135, 3, 2, JUNGLE[4]);
    for (const x of [-37, 29]) this.window(p, cx + x, 120, 5, 9, '#46f0d2');

    // ----- the crypt at the bottom: mossy grey stone, buttresses, the great gate -----
    this.masonry(p, cx, 146, h, 66, 70, CRYPT, 12, 7);
    this.ledge(p, cx, 146, 70, CRYPT, 10);
    for (const s of [-1, 1]) {
      this.masonry(p, cx + s * 62, 158, h, 8, 11, CRYPT, 9, 7);
      p.poly([[cx + s * 62 - 9, 158], [cx + s * 62, 148], [cx + s * 62 + 9, 158]], CRYPT[3]);
      p.line(cx + s * 62 - 8, 157, cx + s * 62, 149, CRYPT[5]);
    }
    // the arch: big pale stones round a hole cut right through (the scene's fire shows in it)
    const spring = gate.top + gate.half;
    const archHalf = (y, r) => (y >= spring ? r : Math.round(Math.sqrt(Math.max(0, r * r - (spring - y) ** 2))));
    for (let y = gate.top - 8; y < h; y++) {
      const o = archHalf(y, gate.half + 8);
      for (let x = -o; x < o; x++) {
        const turn = (Math.atan2(spring - y, x) / Math.PI) * 11;
        const a = y >= spring ? Math.floor((y - spring) / 8) + 20 : Math.floor(turn);
        const joint = y >= spring ? (y - spring) % 8 === 0 : turn - a < 0.1;
        p.px(cx + x, y, CRYPT[joint ? 0 : clamp(3 + Math.round((this.hash(a, x < 0 ? 1 : 2) - 0.4) * 2) + (x < 0 ? 1 : 0), 2, 5)]);
      }
    }
    for (let y = gate.top; y < h; y++) {
      const o = archHalf(y, gate.half);
      if (o) p.ctx.clearRect(cx - o, y, o * 2, 1);
    }
    // the raised portcullis' teeth
    for (let x = -18; x <= 18; x += 6) {
      const top = spring - Math.round(Math.sqrt(gate.half ** 2 - x * x));
      p.rect(cx + x - 1, top, 2, gate.top + 15 - top, '#1c1a26');
      p.rect(cx + x - 1, top, 1, gate.top + 15 - top, '#4a4858');
      p.poly([[cx + x - 2, gate.top + 15], [cx + x + 2, gate.top + 15], [cx + x, gate.top + 20]], '#1c1a26');
    }
    p.rect(cx - 17, gate.top + 10, 34, 2, '#2a2836');
    // the skull on the keystone
    const sy = gate.top - 12;
    p.round(cx - 8, sy, 16, 12, '#d8c8a8', 3);
    p.rect(cx - 6, sy + 1, 9, 1, '#f4ead7');
    p.round(cx - 5, sy + 11, 10, 5, '#bfae94', 1);
    p.rect(cx + 5, sy + 3, 2, 7, '#9a8a70');
    for (const x of [-6, 2]) this.window(p, cx + x, sy + 5, 4, 3, '#ff8a1e');
    p.rect(cx - 1, sy + 9, 2, 2, '#3a2e2a');
    for (let x = -4; x < 5; x += 2) p.rect(cx + x, sy + 13, 1, 3, '#3a2e2a');

    // moss and vines hanging off the ledges, thickest on the ruins
    for (const [y0, half, n, len] of [[114, 49, 46, 24], [152, 68, 40, 12], [72, 31, 9, 8]]) {
      for (let i = 0; i < n; i++) {
        const x = Math.round((this.hash(i, y0) * 2 - 1) * half);
        const l = 2 + Math.floor(this.hash(i, y0 + 5) ** 2 * len);
        if (y0 !== 72 && Math.abs(x) < 24 && l > 5) continue;   // (clear of the face, and of the skull)
        for (let j = 0; j < l; j++) p.px(cx + x + Math.round(Math.sin(j * 0.6 + i)), y0 - 5 + j, MOSS[j % 5 === 2 ? 2 : j < l * 0.4 ? 1 : 0]);
      }
    }
    p.outline(OUTLINE, 0.3);
    // the vortex lights the top edges cyan, the aurora the left ones rose
    this.rim(p.canvas, 0, -1, 1, [110, 220, 255], (x, y) => 0.75 * (1 - y / h));
    this.rim(p.canvas, -1, 0, 2, [255, 90, 160], () => 0.4);
    return p.canvas;
  },

  /** Tints a sprite's pixels that have nothing beside them within `width` px towards (dx, dy): light coming from that side. */
  rim(canvas, dx, dy, width, [r, g, b], strength) {
    const ctx = canvas.getContext('2d');
    const { width: w, height: h } = canvas;
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 90;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!solid(x, y)) continue;
        for (let k = 1; k <= width; k++) {
          if (solid(x + dx * k, y + dy * k)) continue;
          const i = (y * w + x) * 4;
          const s = strength(x, y);
          d[i] += (r - d[i]) * s;
          d[i + 1] += (g - d[i + 1]) * s;
          d[i + 2] += (b - d[i + 2]) * s;
          break;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  },

  // ---------- the ground ----------

  /** The hilltop and the cobbled path, from the bottom of the screen up to the gate. at(k): the path's middle (x) and half width. */
  ground(w, gateX, at, groundY) {
    const p = new PixelArt(w, MENU_H);
    const GRASS = ['#0c1220', '#12202a', '#1a3234', '#26483e'];
    const STONE = ['#100d18', '#221d2e', '#352e44', '#4a425c', '#665c78'];
    const deep = MENU_H - groundY;
    const hill = (x) => Math.round(groundY - 4 + Math.abs(x - gateX) * 0.045 + Math.sin(x * 0.07) * 2 + Math.sin(x * 0.23));
    for (let x = 0; x < w; x++) {
      const top = hill(x);
      for (let y = top; y < MENU_H; y++) {
        const n = this.hash(Math.floor(x / 3), Math.floor(y / 2));
        p.px(x, y, GRASS[y === top ? 3 : clamp(Math.round(2.2 - (y - top) / 34 + (n - 0.5) * 1.6), 0, 3)]);
      }
    }
    // the path: rows of cobbles, bigger the nearer they are, warm where the gate's light falls
    const rowAt = (k) => Math.floor(Math.log(0.16 + k) * 7.5);
    for (let y = groundY; y < MENU_H; y++) {
      const k = (y - groundY) / deep;
      const { x: mid, half } = at(k);
      const row = rowAt(k);
      const seam = rowAt(k + 1 / deep) !== row;
      for (let x = Math.round(mid - half); x < mid + half; x++) {
        const side = Math.abs((x - mid) / half);
        if (side > 0.9 && this.hash(x, y) > 0.45) continue;   // ragged edges
        const u = ((x - mid) / half) * 4.4 + (row & 1) * 0.5 + this.hash(row, 3) * 0.3 + 20;
        const col = Math.floor(u);
        const gap = Math.max(1, 1 + k * 1.6) * (4.4 / half);   // (1 to 2 px)
        const joint = seam || u - col < gap;
        const c = STONE[joint ? 0 : clamp(1 + Math.round(this.hash(col, row) * 2.2 + (u - col < gap * 2 || rowAt(k - 1 / deep) !== row ? 0.9 : 0)), 1, 4)];
        const warm = Math.max(0, 0.62 - k * 0.75) * (joint ? 0.25 : 1) * (1 - side * 0.5);
        p.px(x, y, warm > 0 ? this.mix(c, '#ff9a3a', Math.round(warm * 8) / 8) : c);
      }
    }
    // tufts of grass
    for (let i = 0; i < w * 0.5; i++) {
      const x = Math.floor(this.hash(i, 8) * w);
      const y = hill(x) + 3 + Math.floor(this.hash(i, 9) * (deep - 4));
      const { x: mid, half } = at(clamp((y - groundY) / deep, 0, 1));
      if (Math.abs(x - mid) < half + 3) continue;
      for (const [dx, l] of [[-2, 3], [0, 5], [2, 3]]) p.line(x + dx, y, x + dx * 1.5, y - l, GRASS[3]);
    }
    return p.canvas;
  },

  /** A gravestone or cross, the gate's light on one side of it (side: -1 left, 1 right). */
  grave(kind, side) {
    const S = ['#1e1c2a', '#343244', '#4e4c62', '#6e6c84'];
    const img = PixelArt.make(26, 32, (p) => {
      if (kind === 'cross') {
        p.rect(11, 4, 5, 27, S[2]);
        p.rect(5, 10, 17, 5, S[2]);
        p.rect(11, 4, 1, 27, S[3]);
        p.rect(5, 10, 17, 1, S[3]);
        p.rect(15, 15, 1, 16, S[1]);
      } else {
        p.round(5, 7, 16, 24, S[2], 4);
        p.rect(6, 12, 1, 18, S[3]);
        p.rect(19, 12, 1, 19, S[1]);
        p.rect(9, 14, 8, 1, S[0]);
        p.rect(10, 18, 6, 1, S[0]);
        p.line(16, 8, 13, 13, S[0]);
      }
      for (let i = 0; i < 9; i++) p.px(5 + i * 2, 30 - (i % 3), '#2c4a2e');
    }, OUTLINE, 0.3);
    this.rim(img, side, 0, 1, [255, 150, 60], () => 0.7);
    return img;
  },

  // ---------- the menu's links ----------

  /**
   * A slab of the tower's stone for a menu link, w x h menu pixels, its icon (MENU_ICONS) cut into the left end.
   * lit: hot, the cracks and the icon glowing in `fire` ([edge, middle, core]). seed: its own cracks, chips and moss.
   */
  slab(w, h, icon, seed, fire, lit) {
    const R = ['#16151f', '#2a2936', '#3e3d4e', '#4a495c', '#5e5d73', '#8e8ca2'];
    return PixelArt.make(w, h, (p) => {
      const [x0, y0, x1, y1] = [1, 1, w - 2, h - 2];
      // the face, its ends chipped; a lip of shadow along the bottom gives it thickness
      for (let y = y0; y <= y1; y++) {
        const corner = Math.max(0, 2 - (y - y0), 2 - (y1 - y));
        const a = x0 + corner + (this.hash(y >> 1, seed) > 0.72 ? 1 : 0);
        const b = x1 - corner - Math.floor(this.hash(y >> 1, seed + 9) * 2.4);
        for (let x = a; x <= b; x++) {
          const n = this.hash(Math.floor(x / 5) + (y >> 2) * 7, seed + (y >> 2));
          let i = y >= y1 - 2 ? 1 : n > 0.75 ? 4 : n < 0.22 ? 2 : 3;
          if (y === y0 || x === a) i = 5;
          else if (y === y1 - 3 || x === b) i = 2;
          p.px(x, y, R[i]);
        }
      }
      // cracks, running in from the edges (past the end of the words)
      for (let i = 0; i < 4; i++) {
        let x = Math.round(w * (0.76 + this.hash(i, seed + 20) * 0.18));
        const down = i % 2 === 0;
        const len = 5 + Math.floor(this.hash(i, seed + 21) * (h - 10));
        for (let j = 0; j < len; j++) {
          const y = down ? y0 + j : y1 - 3 - j;
          x = Math.min(x1 - 4, x + Math.round((this.hash(j, seed + i * 5) - 0.4) * 2.6));
          if (lit) { p.rect(x - 1, y, 3, 1, fire[0]); p.px(x, y, j < len * 0.6 ? fire[2] : fire[1]); } else p.px(x, y, R[0]);
        }
      }
      // the icon, in a sunken square
      const s = h - 8;
      p.rect(4, 3, s + 1, s, R[0]);
      p.rect(5, 4, s, s, lit ? this.mix('#16151f', fire[0], 0.4) : R[1]);
      const art = MENU_ICONS[icon];
      const ix = 5 + Math.floor((s - art[0].length) / 2);
      const iy = 4 + Math.floor((s - art.length) / 2);
      art.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch !== '.') p.px(ix + x, iy + y, lit ? fire[ch === 'o' ? 1 : 2] : ch === 'o' ? '#8e8ca2' : '#d8d2e4');
      }));
      // moss over the top edge and hanging off the bottom
      for (let x = x0 + 2; x < x1 - 4; x++) {
        const g = this.hash(x >> 2, seed + 30);
        if (g > 0.74) p.rect(x, y0, 1, 1 + Math.floor(this.hash(x, seed) * 3), ['#2c4a2e', '#4a7040', '#74984e'][x % 3]);
        if (g < 0.16) p.rect(x, y1 - 2, 1, 1 + Math.floor(this.hash(x, seed) * 2), ['#2c4a2e', '#4a7040'][x % 2]);
      }
      if (lit) {
        p.rect(x0 + 3, y0, x1 - x0 - 7, 1, fire[2]);
        p.rect(x0 + 3, y1 - 3, x1 - x0 - 7, 1, fire[0]);
      }
    });
  },

  /** A strip of n frames of a torch's flame, each w x h. */
  flameStrip(w, h, n) {
    const p = new PixelArt(w * n, h);
    for (let i = 0; i < n; i++) PFX.flame(p.ctx, w * i + w / 2, h - 2, w - 4, h - 3, 0.2 + i * 0.075, FIRE_COLORS, 1);
    return p.canvas;
  },

  /**
   * A stone frame for border-image: 9 px corners (chipped, with cracks), edges that repeat, and a plain middle.
   * R = [shadow, dark edge, face, light edge, lip]. fire ([ember, flame, spark]): heated, its cracks alight.
   */
  frame(seed, R, { fire = null, moss = false } = {}) {
    const n = 42;
    return PixelArt.make(n, n, (p) => {
      const a = 1;
      const b = n - 2;
      const line = [R[4], R[3]];
      for (let y = a; y <= b; y++) {
        for (let x = a; x <= b; x++) {
          const far = Math.min(x - a, b - x) + Math.min(y - a, b - y);   // steps in from the nearest corner
          if (far < 2) continue;
          const d = Math.min(x - a, y - a);
          const e = Math.min(b - x, b - y);
          p.px(x, y, e === 0 ? R[0] : e === 1 ? R[1] : d < 2 ? line[d] : far === 2 ? R[3] : R[2]);
        }
      }
      // joints between the stones along the edges
      for (const at of [14, 27]) {
        p.rect(at, a, 1, 2, R[1]); p.rect(a, at - 2, 2, 1, R[1]);
        p.rect(at + 3, b - 1, 1, 2, R[0]); p.rect(b - 1, at + 2, 2, 1, R[0]);
      }
      // cracks running in from two of the corners
      for (const [x0, y0, dx, dy] of [[a + 2, a + 1, 1, 1], [b - 2, b - 1, -1, -1]]) {
        let x = x0;
        let y = y0;
        for (let i = 0; i < 6; i++) {
          p.px(x, y, fire ? fire[i < 2 ? 2 : i < 4 ? 1 : 0] : R[0]);
          if (this.hash(i, seed) > 0.45) x += dx; else y += dy;
        }
      }
      if (moss) {
        for (const [x, len] of [[4, 2], [5, 3], [6, 1], [20, 1], [21, 2], [33, 2], [34, 3], [35, 2], [36, 1]]) p.rect(x, a, 1, len, ['#2c4a2e', '#4a7040', '#74984e'][x % 3]);
      }
      if (fire) { p.rect(a + 4, a, n - 10, 1, fire[1]); p.rect(a + 4, b, n - 10, 1, fire[0]); }
    });
  },

  /** A branching crack in from the top left corner, white, twice its size: a mask for a card's own colour to shine through. */
  cracks(flip) {
    const n = 26;
    const c = Object.assign(document.createElement('canvas'), { width: n * 2, height: n * 2 });
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    const px = (x, y) => g.fillRect((flip ? n - 1 - x : x) * 2, (flip ? n - 1 - y : y) * 2, 2, 2);
    for (const [seed, across, len] of [[3, true, 22], [8, false, 18]]) {
      let x = 2;
      let y = 2;
      for (let i = 0; i < len; i++) {
        px(x, y);
        const turn = this.hash(i, seed + (flip ? 40 : 0)) > 0.8;
        if (across !== turn) x++; else y++;
      }
    }
    return c;
  },

  /** Paints the stone every panel, card and button without a look of its own is cut from (CSS variables; see style.css). */
  dressStone() {
    const root = document.documentElement.style;
    const set = (name, img) => root.setProperty(name, `url(${img.toDataURL()})`);
    const stone = ['#1e1d28', '#2f2e3c', '#474659', '#5e5d73', '#8e8ca2'];
    const tint = (color, k) => stone.map((c) => this.mix(c, color, k));
    set('--stone-panel', this.frame(5, ['#191822', '#22212d', '#262533', '#4a495c', '#74738a'], { moss: true }));
    for (const [name, rgb, k, fire] of [['', '#ff6a1e', 0, MENU_FIRE], ['-green', '#3aa04a', 0.4, ['#1a6a2a', '#6cff7a', '#eaffe0']], ['-red', '#b02a2a', 0.45, ['#8a1a1a', '#ff5a4a', '#ffe0d0']]]) {
      set(`--stone-btn${name}`, this.frame(11, tint(rgb, k)));
      set(`--stone-btn${name}-lit`, this.frame(11, tint(this.mix('#16151f', rgb, 0.55), 0.6), { fire }));
    }
    set('--cracks-a', this.cracks(false));
    set('--cracks-b', this.cracks(true));
    set('--flame', this.flameStrip(14, 24, 8));
  },

  /** Cuts a slab for each of the menu's links (cold and lit, as CSS variables), on the title screen and in the run menus. */
  dressLinks() {
    const url = (img) => `url(${img.toDataURL()})`;
    document.querySelectorAll('.menu-link').forEach((link, i) => {
      const [icon, big, fire] = MENU_LINKS[link.dataset.action];
      const size = big ? [134, 27] : [link.closest('.run-links') ? 145 : 120, 21];
      link.style.setProperty('--cold', url(this.slab(...size, icon, i * 13 + 3, fire, false)));
      link.style.setProperty('--lit', url(this.slab(...size, icon, i * 13 + 3, fire, true)));
    });
  },

  // ---------- clouds ----------

  /** A long bank of cloud, w wide and tiling sideways: puffs of four tones, lit on top. R = [shadow, body, light, edge]. */
  clouds(w, h, seed, R) {
    const p = new PixelArt(w, h);
    const puffs = [];
    for (let i = 0; i < w / 9; i++) {
      puffs.push([Math.round(this.hash(i, seed + 1) * w), Math.round(h * 0.62 + (this.hash(i, seed + 2) - 0.5) * h * 0.34), Math.round(h * (0.16 + this.hash(i, seed) * 0.26))]);
    }
    for (const [tone, lift, shrink] of [[3, 1, 0], [2, 0, 0], [1, -2, 2], [0, -5, 5]]) {
      for (const [x, y, r] of puffs) {
        if (r - shrink < 2) continue;
        for (const wrap of [-w, 0, w]) p.ellipse(x + wrap, y - lift, Math.round((r - shrink) * 1.7), r - shrink, R[tone]);
      }
    }
    p.rect(0, Math.round(h * 0.74), w, h, R[0]);
    return p.canvas;
  },

  // ---------- light ----------

  glows: {},

  /** Soft light r px round (x, y) (ry: squashed), in fine steps. rgb = 'r, g, b'. For 'lighter'; painted once a colour. */
  glow(g, x, y, r, rgb, alpha, ry = r) {
    let img = this.glows[rgb];
    if (!img) {
      const p = new PixelArt(96, 96);
      for (let i = 16; i >= 1; i--) {
        // each disc adds to the ones round it, so the light climbs evenly towards the middle
        p.ctx.fillStyle = `rgba(${rgb}, ${(0.015 + (1 - i / 16) * 0.13).toFixed(3)})`;
        p.ctx.beginPath();
        p.ctx.arc(48, 48, i * 3, 0, TAU);
        p.ctx.fill();
      }
      img = this.glows[rgb] = p.canvas;
    }
    const was = g.globalAlpha;
    g.globalAlpha = was * clamp(alpha, 0, 1);
    g.drawImage(img, Math.round(x - r), Math.round(y - ry), Math.round(r * 2), Math.round(ry * 2));
    g.globalAlpha = was;
  },

  // ---------- enlarging the heroes ----------

  /**
   * Scale3x: a sprite three times the size with its stair-steps drawn in, so a 64px hero stands big in the front
   * of the scene at the scene's own pixel size. src, out: Uint32Arrays (w x h, and 3w x 3h).
   */
  scale3x(src, w, h, out) {
    out.fill(0);
    const W = w * 3;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const E = src[i];
        const B = src[i - w];
        const D = src[i - 1];
        const F = src[i + 1];
        const H = src[i + w];
        if (!E && !B && !D && !F && !H) continue;
        const o = (y * W + x) * 3;
        if (B === H || D === F) {
          for (let r = o; r < o + W * 3; r += W) { out[r] = E; out[r + 1] = E; out[r + 2] = E; }
          continue;
        }
        const A = src[i - w - 1];
        const C = src[i - w + 1];
        const G = src[i + w - 1];
        const I = src[i + w + 1];
        out[o] = D === B ? D : E;
        out[o + 1] = (D === B && E !== C) || (B === F && E !== A) ? B : E;
        out[o + 2] = B === F ? F : E;
        out[o + W] = (D === B && E !== G) || (D === H && E !== A) ? D : E;
        out[o + W + 1] = E;
        out[o + W + 2] = (B === F && E !== I) || (H === F && E !== C) ? F : E;
        out[o + W * 2] = D === H ? D : E;
        out[o + W * 2 + 1] = (D === H && E !== I) || (H === F && E !== G) ? H : E;
        out[o + W * 2 + 2] = H === F ? F : E;
      }
    }
  },
};

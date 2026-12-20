// The pictures on the dungeon gate's mode cards: little living scenes put together from the game's own
// sprites. Each scene has a still backdrop (painted once) and a draw(g, t) for what moves on top of it.
// Menus.drawPreviews runs it every frame while the modes are on show; a hovered card plays faster.

const MODE_ART_W = 172;
const MODE_ART_H = 164;

const ModeArt = {
  clocks: {},       // each scene's own time, so a hovered one can run ahead
  backs: {},        // painted backdrops
  last: 0,

  // ---------- helpers ----------

  /** The frame of an animation at time t (frames are canvases, or { img }). */
  frame(frames, t, fps = 6) {
    const f = Array.isArray(frames) ? frames[Math.floor(t * fps) % frames.length] : frames;
    return f.img || f;
  },

  /** A sprite standing with its bottom centre at (x, y), optionally mirrored, resized and shadowed. */
  put(g, img, x, y, { flip = false, s = 1, shadow = 0 } = {}) {
    if (shadow) this.shadow(g, x, y - 4 * s, shadow);
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.scale(flip ? -s : s, s);
    g.drawImage(img, -Math.round(img.width / 2), -img.height);
    g.restore();
  },

  shadow(g, x, y, rx) {
    g.fillStyle = 'rgba(0, 0, 0, 0.4)';
    g.beginPath();
    g.ellipse(x, y, rx, rx * 0.3, 0, 0, TAU);
    g.fill();
  },

  glow(g, x, y, r, color, alpha = 1) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.save();
    g.globalAlpha = alpha;
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    g.restore();
  },

  /** A brick wall from y0 to y1, then flagstones down to the bottom. colours: [mortar, brick, lit edge, floor, floor joint] */
  room(g, floorY, [mortar, brick, lit, floor, joint], x0 = 0, w = MODE_ART_W) {
    g.fillStyle = mortar;
    g.fillRect(x0, 0, w, floorY);
    for (let y = 0, row = 0; y < floorY; y += 9, row++) {
      for (let x = x0 - (row % 2) * 9; x < x0 + w; x += 18) {
        g.fillStyle = brick;
        g.fillRect(x, y, 17, 8);
        g.fillStyle = lit;
        g.fillRect(x, y, 17, 1);
      }
    }
    g.fillStyle = floor;
    g.fillRect(x0, floorY, w, MODE_ART_H - floorY);
    g.fillStyle = joint;
    for (let y = floorY, row = 0; y < MODE_ART_H; y += 10, row++) {
      g.fillRect(x0, y, w, 1);
      for (let x = x0 + (row % 2) * 12; x < x0 + w; x += 24) g.fillRect(x, y, 1, 10);
    }
  },

  /** Little lights drifting upward, looping: n of them, in a colour. */
  motes(g, t, n, color, speed = 14) {
    g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const life = (t * speed + i * 47) % MODE_ART_H;
      const x = ((i * 61) % MODE_ART_W) + Math.sin(t * 1.5 + i) * 5;
      g.globalAlpha = 0.8 * (1 - life / MODE_ART_H);
      g.fillRect(Math.round(x), Math.round(MODE_ART_H - life), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
    }
    g.globalAlpha = 1;
  },

  /** A campfire's flame, flickering in four steps. */
  fire(g, x, y, t) {
    const k = Math.floor(t * 8);
    for (const [w, h, c] of [[13, 20, '#e0461e'], [9, 14, '#ff8a1e'], [5, 8, '#ffd34a']]) {
      for (let j = 0; j < h; j++) {
        const half = (w / 2) * Math.sin(Math.PI * Math.min(1, 0.35 + (1 - j / h) * 0.6)) * (1 - j / h);
        const sway = Math.round(Math.sin(k * 1.7 + j * 0.45) * (j / h) * 2);
        g.fillStyle = c;
        g.fillRect(Math.round(x - half + sway), y - j, Math.max(1, Math.round(half * 2)), 1);
      }
    }
  },

  /** A felled log to sit on, lying along the ground: its top left corner, and its length. */
  log(g, x, y, w) {
    this.shadow(g, x + w / 2, y + 12, w / 2 + 4);
    g.fillStyle = '#1c100c';
    g.fillRect(x + 1, y - 1, w - 2, 14);
    g.fillRect(x - 1, y + 1, w + 2, 10);
    for (const [dy, h, c] of [[0, 2, '#8a5c36'], [2, 4, '#6b4426'], [6, 4, '#54331d'], [10, 2, '#3b2416']]) {
      g.fillStyle = c;
      g.fillRect(x + (dy % 10 ? 0 : 1), y + dy, w - (dy % 10 ? 0 : 2), h);
    }
    g.fillStyle = '#3b2416';   // bark
    for (let i = 0; i < w - 14; i += 7) g.fillRect(x + 3 + i, y + 3 + ((i * 3) % 5), 5, 1);
    g.fillStyle = '#c89a62';   // the sawn end, with its rings
    g.fillRect(x + w - 7, y + 1, 5, 10);
    g.fillRect(x + w - 8, y + 3, 7, 6);
    g.fillStyle = '#93663a';
    g.fillRect(x + w - 6, y + 3, 3, 6);
    g.fillStyle = '#c89a62';
    g.fillRect(x + w - 5, y + 5, 1, 2);
  },

  // ---------- the scenes ----------

  scenes: {
    // one dungeon to its end: the King waiting on his throne, two heroes come for him
    set: {
      back(g, A) {
        A.room(g, 104, ['#1a1424', '#352c44', '#463a58', '#2a2436', '#1c1826']);
        g.fillStyle = '#5c1a28';
        g.fillRect(58, 104, 56, 60);
        g.fillStyle = '#c89a3c';
        g.fillRect(58, 104, 2, 60);
        g.fillRect(112, 104, 2, 60);
        for (const x of [18, 154]) A.put(g, Sprites.castleDecor.banner, x, 76);
        A.put(g, Sprites.royal.throne, 86, 132);
        A.glow(g, 86, 60, 80, 'rgba(255, 190, 90, 0.35)');
      },
      draw(g, t, A) {
        A.put(g, A.frame(Sprites.king.sit, t, 4), 86, 122);
        A.put(g, A.frame(Sprites.heroes.warrior.idle, t), 32, 162, { shadow: 13 });
        A.put(g, A.frame(Sprites.heroes.priestess.idle, t + 0.4), 142, 162, { flip: true, shadow: 13 });
        A.motes(g, t, 8, '#ffd98a', 8);
      },
    },

    // three slices, each turning to another dungeon (and who haunts it) every so often
    random: {
      themes: [
        { room: ['#10141c', '#26303a', '#34424e', '#22301f', '#172215'], glow: 'rgba(120, 90, 255, 0.5)', who: () => Sprites.phantom.idle, y: 128 },
        { room: ['#1a1424', '#3a3048', '#4e4260', '#4a1a28', '#34121c'], glow: 'rgba(255, 190, 90, 0.4)', who: () => Sprites.queen.idle, y: 134 },
        { room: ['#1a2018', '#4a4a34', '#62624a', '#3a4028', '#282c1c'], glow: 'rgba(70, 240, 210, 0.4)', who: () => Sprites.guardian.idle, y: 148 },
        { room: ['#120808', '#3a1614', '#54201a', '#2a1210', '#e0461e'], glow: 'rgba(255, 90, 30, 0.6)', who: () => Sprites.enemies.eliteDemon.idle, y: 130 },
      ],
      back() {},
      draw(g, t, A) {
        const slant = 14;
        for (let i = 0; i < 3; i++) {
          const beat = t / 2.4 + i * 0.33;
          const since = beat - Math.floor(beat);
          const T = this.themes[(Math.floor(beat) + i) % 4];
          const x0 = i * 58 - (i ? 2 : 14);
          const x1 = i === 2 ? MODE_ART_W + slant : (i + 1) * 58 - 2;
          g.save();
          g.beginPath();
          g.moveTo(x0 + slant, 0);
          g.lineTo(x1 + slant, 0);
          g.lineTo(x1 - slant, MODE_ART_H);
          g.lineTo(x0 - slant, MODE_ART_H);
          g.clip();
          const cx = [27, 85, 144][i];
          A.room(g, 112, T.room, cx - 56, 112);
          A.glow(g, cx, 84, 62, T.glow);
          A.put(g, A.frame(T.who(), t + i, 5), cx, T.y, { shadow: 18 });
          if (since < 0.12) {
            g.fillStyle = `rgba(255, 244, 214, ${0.85 * (1 - since / 0.12)})`;
            g.fillRect(x0 - slant, 0, 100, MODE_ART_H);
          }
          g.restore();
        }
        for (const x of [56, 114]) {
          for (let y = 0; y < MODE_ART_H; y++) {
            const dx = Math.round(slant - (y / MODE_ART_H) * slant * 2);
            g.fillStyle = OUTLINE;
            g.fillRect(x + dx - 1, y, 4, 1);
            g.fillStyle = '#f2a541';
            g.fillRect(x + dx, y, 2, 1);
          }
        }
      },
    },

    // the floor plan with every kind of room, and the workshop's robot looking after it
    test: {
      rooms: [['start', 0, 2], ['combat', 1, 2], ['defend', 1, 1], ['survival', 1, 0], ['puzzle', 2, 2], ['shop', 2, 1], ['special', 2, 0], ['secret', 3, 0], ['boss', 3, 1], ['vault', 3, 2]],
      at: (c, r) => [12 + c * 40, 32 + r * 27],   // (clear of the info bubble in the corner)
      back(g) {
        g.fillStyle = '#12284a';
        g.fillRect(0, 0, MODE_ART_W, MODE_ART_H);
        for (let i = 0; i < MODE_ART_W; i += 8) {
          g.fillStyle = i % 32 ? '#18335c' : '#214474';
          g.fillRect(i, 0, 1, MODE_ART_H);
          if (i < MODE_ART_H) g.fillRect(0, i, MODE_ART_W, 1);
        }
        g.fillStyle = '#7ab0e8';
        for (let r = 0; r < 3; r++) g.fillRect(r === 2 ? 26 : 66, 41 + r * 27, r === 2 ? 120 : 80, 2);
        for (let c = 1; c < 4; c++) g.fillRect(25 + c * 40, 42, 2, 54);
        for (const [type, c, r] of this.rooms) {
          const [x, y] = this.at(c, r);
          g.fillStyle = '#bfe0ff';
          g.fillRect(x - 1, y - 1, 30, 22);
          g.fillStyle = '#2c3a5c';
          g.fillRect(x, y, 28, 20);
          drawRoomIcon(g, type, x + 6, y + 2, 2);
        }
      },
      draw(g, t, A) {
        // a scan hopping from room to room
        const [, c, r] = this.rooms[Math.floor(t * 1.6) % this.rooms.length];
        const [x, y] = this.at(c, r);
        g.strokeStyle = '#ffe680';
        g.lineWidth = 2;
        g.strokeRect(x - 2, y - 2, 32, 24);
        const P = Sprites.props;
        A.put(g, A.frame(P.goldPile, t), 132, 160, { shadow: 18 });
        A.put(g, A.frame(P.dummy, t), 40, 160, { shadow: 12 });
        A.put(g, A.frame(P.robot, t), 86, 160 + Math.round(Math.sin(t * 3)), { shadow: 14 });
      },
    },

    // one hero before the portal, and a horde that never stops coming out of it
    endless: {
      horde: [['skeleton', 24, 112, 0.75], ['demonWarrior', 148, 112, 0.75], ['reaper', 52, 108, 0.75], ['clayGuard', 120, 108, 0.75], ['undeadKnight', 14, 136, 0.9], ['eliteDemon', 160, 138, 0.9], ['zombie', 44, 134, 0.9], ['jester', 130, 134, 0.9]],
      back(g, A) {
        A.room(g, 92, ['#0c0818', '#1e1636', '#2a2048', '#1a1230', '#100a20']);
        A.glow(g, 86, 60, 100, 'rgba(50, 220, 180, 0.4)');
      },
      draw(g, t, A) {
        PortalArt.draw(g, 86, 112, 'endless', t);
        this.horde.forEach(([id, x, y, s], i) => {
          const f = Sprites.enemies[id];
          A.put(g, A.frame(f.idle || f, t + i * 0.3), x, y + Math.round(Math.abs(Math.sin(t * 4 + i * 1.3)) * -2), { flip: x > 86, s, shadow: 13 });
        });
        A.glow(g, 86, 140, 34, 'rgba(255, 220, 150, 0.4)');
        A.put(g, A.frame(Sprites.heroes.mage.idle, t), 86, 163, { shadow: 14 });
        A.motes(g, t, 14, '#62ecc4', 20);
      },
    },

    // the saved run: a hero resting by a campfire under the stars
    continue: {
      back(g, A) {
        const sky = g.createLinearGradient(0, 0, 0, 112);
        sky.addColorStop(0, '#0a1230');
        sky.addColorStop(1, '#2a3c6a');
        g.fillStyle = sky;
        g.fillRect(0, 0, MODE_ART_W, 112);
        g.fillStyle = '#dfe9ff';
        for (let i = 0; i < 34; i++) g.fillRect((i * 67) % MODE_ART_W, (i * 29) % 84, i % 7 ? 1 : 2, i % 7 ? 1 : 2);
        g.beginPath();
        g.arc(36, 28, 12, 0, TAU);
        g.fill();
        g.fillStyle = '#16204a';
        for (let x = 0; x < MODE_ART_W; x++) g.fillRect(x, Math.round(92 - Math.abs(Math.sin(x / 19)) * 16 - Math.sin(x / 7) * 2), 1, 30);
        g.fillStyle = '#1e3a2c';
        g.fillRect(0, 110, MODE_ART_W, MODE_ART_H - 110);
        g.fillStyle = '#2a4e38';
        for (let i = 0; i < 60; i++) g.fillRect((i * 41) % MODE_ART_W, 112 + ((i * 23) % 50), 3, 1);
        A.put(g, A.frame(Sprites.props.tent, 0), 124, 132, { s: 1.4 });
        A.log(g, 22, 144, 36);
      },
      draw(g, t, A) {
        A.glow(g, 84, 138, 66, 'rgba(255, 140, 50, 0.6)', 0.85 + Math.sin(t * 9) * 0.15);
        A.put(g, A.frame(Sprites.heroes.ranger.sit, t, 2), 40, 160);
        g.fillStyle = '#3b2416';
        g.fillRect(74, 150, 22, 4);
        g.fillStyle = '#5b3922';
        g.fillRect(77, 147, 16, 4);
        A.fire(g, 85, 148, t);
        A.put(g, A.frame(Sprites.props.bookStack, 0), 124, 160, { shadow: 12 });
        A.motes(g, t, 7, '#ffb04a', 18);
      },
    },
  },

  // ---------- drawing ----------

  /** Paints every mode card on show. now: seconds. */
  draw(now) {
    const dt = clamp(now - this.last, 0, 0.1);
    this.last = now;
    for (const canvas of document.querySelectorAll('#dungeon-modes canvas[data-mode]')) {
      const id = canvas.dataset.mode;
      const card = canvas.closest('.mode-card');
      if (card.classList.contains('hidden')) continue;
      const scene = this.scenes[id];
      this.clocks[id] = (this.clocks[id] || 0) + dt * (card.matches(':hover') ? 1.8 : 1);
      if (!this.backs[id]) {
        const b = document.createElement('canvas');
        b.width = MODE_ART_W;
        b.height = MODE_ART_H;
        const bg = b.getContext('2d');
        bg.imageSmoothingEnabled = false;
        scene.back(bg, this);
        this.backs[id] = b;
      }
      const g = canvas.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(this.backs[id], 0, 0);
      scene.draw(g, this.clocks[id], this);
    }
  },
};

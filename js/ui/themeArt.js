// The pictures on Set Dungeon's theme cards: each theme's room with its monsters prowling the floor and its
// bosses taking turns at the back (the late ones too: the Deathbringer rising, the Dragon Lord flying over).
// Built from the game's own sprites with ModeArt's helpers; enemies are stand-ins drawing themselves (as in
// the bestiary) so their weapons and gear look as in a fight. Menus.drawPreviews runs it while the themes
// are on show; a hovered card plays faster.

const THEME_ART_W = 152;
const THEME_ART_H = 112;
const THEME_FLOOR = 60;   // where the back wall meets the floor

const ThemeArt = {
  clocks: {},
  backs: {},
  walkers: {},      // per theme: stand-in enemies
  last: 0,

  /** A boss frame standing with its bottom centre at (x, y), at scale s, faded by alpha. */
  boss(g, img, x, y, s, alpha, flip = false) {
    if (alpha <= 0) return;
    g.save();
    g.globalAlpha = alpha;
    ModeArt.put(g, img, x, y, { s, flip, shadow: Math.round(img.width * s * 0.3) });
    g.restore();
  },

  /** Which of a theme's bosses is up at time t, and how faded in it is (they swap every `hold` seconds). */
  turn(list, t, hold = 3.4, fade = 0.4) {
    const i = Math.floor(t / hold) % list.length;
    const into = t % hold;
    const alpha = Math.min(1, into / fade, (hold - into) / fade);
    return { who: list[i], alpha: clamp(alpha, 0, 1), into };
  },

  /** Lava along the bottom edge, rolling. */
  lava(g, t, y) {
    g.fillStyle = '#5a1206';
    g.fillRect(0, y, THEME_ART_W, THEME_ART_H - y);
    for (let x = 0; x < THEME_ART_W; x += 2) {
      const h = Math.round(2 + Math.sin(x / 9 + t * 2.4) * 1.5 + Math.sin(x / 4 - t * 3.1));
      g.fillStyle = '#e0461e';
      g.fillRect(x, y + 2 - h, 2, h + 3);
      g.fillStyle = '#ff8a1e';
      g.fillRect(x, y + 3, 2, 2);
    }
    g.fillStyle = '#ffd34a';
    for (let i = 0; i < 7; i++) {
      const x = (i * 37 + Math.floor(t * 9) * 3) % THEME_ART_W;
      g.fillRect(x, y + 5 + (i % 3), 2, 1);
    }
  },

  /** A small flame on a brazier: bottom centre (x, y). */
  flame(g, x, y, t) {
    const k = Math.floor(t * 9);
    for (const [w, h, c] of [[7, 10, '#e0461e'], [5, 7, '#ff8a1e'], [3, 4, '#ffd34a']]) {
      for (let j = 0; j < h; j++) {
        const half = (w / 2) * (1 - j / h);
        const sway = Math.round(Math.sin(k * 1.7 + j * 0.5) * (j / h) * 1.5);
        g.fillStyle = c;
        g.fillRect(Math.round(x - half + sway), y - j, Math.max(1, Math.round(half * 2)), 1);
      }
    }
  },

  // ---------- the themes ----------

  scenes: {
    graveyard: {
      room: ['#10141c', '#26303a', '#34424e', '#22301f', '#172215'],
      // [enemy, lane y, centre x, range, speed, phase]
      walkers: [['zombie', 90, 22, 9, 0.5, 0], ['skeleton', 92, 130, 9, 0.7, 1.4], ['candlehead', 106, 52, 34, 0.35, 2.2], ['reaper', 112, 104, 34, 0.3, 0.6], ['wraith', 66, 128, 8, 0.8, 3]],
      back(g, A) {
        A.room(g, THEME_FLOOR, this.room);
        g.drawImage(Sprites.manor.window, 54, 4, 44, 52);
        A.glow(g, 76, 30, 60, 'rgba(120, 90, 255, 0.45)');
        for (const [x, i] of [[10, 0], [142, 2], [36, 1]]) A.put(g, Sprites.deathbringerRoom.graves[i].img || Sprites.deathbringerRoom.graves[i], x, THEME_FLOOR + 10, { s: 0.75 });
        A.put(g, Sprites.cover.headstone[0], 104, THEME_FLOOR + 12, { s: 0.75 });
      },
      draw(g, t, A, S) {
        // the Phantom King most of the time; now and then the Deathbringer rises from a dark portal in his place
        const { who, alpha, into } = S.turn(['phantom', 'phantom', 'deathbringer'], t);
        if (who === 'phantom') S.boss(g, A.frame(Sprites.phantom.idle, t, 8), 76, 84 + Math.round(Math.sin(t * 2.5) * 2), 0.6, alpha);
        else {
          g.save();
          g.globalAlpha = alpha;
          g.fillStyle = '#05020a';
          g.beginPath();
          g.ellipse(76, 82, 24, 6, 0, 0, TAU);
          g.fill();
          A.glow(g, 76, 74, 40, 'rgba(150, 40, 220, 0.6)');
          g.restore();
          const rise = Math.min(1, into / 0.8);
          g.save();
          g.beginPath();
          g.rect(0, 0, THEME_ART_W, 82);
          g.clip();
          S.boss(g, A.frame(Sprites.deathbringer.body, t, 6), 76, 82 + Math.round((1 - rise) * 60), 0.75, alpha);
          g.restore();
        }
        S.fog(g, t);
      },
      motes: ['#b8a8ff', 6, 6],
    },

    castle: {
      room: ['#1a1424', '#3a3048', '#4e4260', '#4a1a28', '#34121c'],
      walkers: [['executioner', 92, 22, 8, 0.35, 0], ['castleArcher', 90, 130, 8, 0.5, 1.2], ['jester', 106, 52, 34, 0.45, 2.5], ['castleKnight', 112, 104, 34, 0.3, 0.4], ['squire', 102, 140, 4, 0.6, 3.3]],
      back(g, A) {
        A.room(g, THEME_FLOOR, this.room);
        g.fillStyle = '#5c1a28';   // the red carpet up to the throne
        g.fillRect(58, THEME_FLOOR, 36, THEME_ART_H - THEME_FLOOR);
        g.fillStyle = '#c89a3c';
        g.fillRect(58, THEME_FLOOR, 1, THEME_ART_H - THEME_FLOOR);
        g.fillRect(93, THEME_FLOOR, 1, THEME_ART_H - THEME_FLOOR);
        for (const x of [16, 136]) A.put(g, Sprites.castleDecor.banner, x, THEME_FLOOR - 2, { s: 0.75 });
        for (const x of [40, 112]) A.put(g, Sprites.castleDecor.armor, x, THEME_FLOOR + 4, { s: 0.75 });
        A.glow(g, 76, 40, 64, 'rgba(255, 190, 90, 0.35)');
      },
      draw(g, t, A, S) {
        // the royal family, one stage each: the Prince or the Princess, the Queen, then the King on his throne
        const { who, alpha } = S.turn(['prince', 'princess', 'queen', 'king'], t);
        const bob = Math.round(Math.sin(t * 3) * 1);
        if (who === 'king') {
          g.save();
          g.globalAlpha = alpha;
          A.put(g, Sprites.royal.throne, 76, 88, { s: 0.6 });
          g.restore();
          S.boss(g, A.frame(Sprites.king.sit, t, 4), 76, 82, 0.6, alpha);
        } else if (who === 'queen') S.boss(g, A.frame(Sprites.queen.idle, t, 5), 76, 86 + bob, 0.75, alpha);
        else S.boss(g, A.frame(Sprites.enemies[who].idle, t, 6), 76, 90, 1.5, alpha);
      },
      motes: ['#ffd98a', 6, 8],
    },

    ruins: {
      room: ['#1a2018', '#4a4a34', '#62624a', '#3a4028', '#282c1c'],
      walkers: [['clayGuard', 90, 22, 9, 0.5, 0], ['rockWizard', 92, 130, 8, 0.45, 1], ['rockmite', 106, 52, 34, 0.5, 2], ['claySlime', 110, 104, 34, 0.35, 0.5], ['clayBud', 102, 10, 4, 0.7, 2.8]],
      back(g, A) {
        A.room(g, THEME_FLOOR, this.room);
        A.put(g, Sprites.ruinsDecor.tree, 14, THEME_FLOOR + 6, { s: 0.75 });
        A.put(g, Sprites.ruinsDecor.column, 136, THEME_FLOOR + 4, { s: 0.75 });
        A.put(g, Sprites.ruinsDecor.runeStone, 110, THEME_FLOOR + 2, { s: 0.75 });
        for (const x of [42, 96, 140]) A.put(g, Sprites.ruinsDecor.fern, x, THEME_FLOOR + 8, { s: 0.75 });
        A.glow(g, 76, 44, 64, 'rgba(70, 240, 210, 0.35)');
      },
      draw(g, t, A, S) {
        // the Clay Golem and the Guardian, never the same one twice in a row
        const { who, alpha } = S.turn(['golem', 'guardian'], t);
        const bob = Math.round(Math.sin(t * 2) * 2);
        if (who === 'golem') {
          // its body, and its head floating just over it
          S.boss(g, A.frame(Sprites.golem.body.walk, t, 4), 76, 88, 0.55, alpha);
          g.save();
          g.globalAlpha = alpha;
          A.put(g, A.frame(Sprites.golem.head, 0), 76, 44 + bob, { s: 0.55 });
          g.restore();
        }
        else S.boss(g, A.frame(Sprites.guardian.idle, t, 3), 76, 84 + bob, 0.5, alpha);
        // loose stones floating in the magic
        for (const [x, y, k] of [[34, 26, 0], [118, 20, 1.7], [96, 40, 3]]) {
          g.drawImage(Sprites.ruinsDecor.floatRockSmall, x, Math.round(y + Math.sin(t * 1.6 + k) * 3));
        }
      },
      motes: ['#62ecc4', 9, 10],
    },

    fortress: {
      room: ['#120808', '#3a1614', '#54201a', '#2a1210', '#1a0a08'],
      walkers: [['demonWarrior', 90, 22, 9, 0.55, 0], ['magicDemon', 92, 130, 8, 0.5, 2.3], ['skeleflame', 104, 52, 34, 0.45, 1.1], ['moltenKnight', 104, 104, 34, 0.3, 0.5], ['magmaBat', 30, 120, 18, 0.8, 1.9]],
      back(g, A) {
        A.room(g, THEME_FLOOR, this.room);
        for (const x of [16, 136]) A.put(g, Sprites.fortressDecor.banner, x, THEME_FLOOR - 4, { s: 0.75 });
        for (const x of [38, 114]) A.put(g, Sprites.fortressDecor.brazier, x, THEME_FLOOR + 6, { s: 0.75 });
        A.put(g, Sprites.fortressDecor.bones, 128, THEME_FLOOR + 16, { s: 0.75 });
      },
      draw(g, t, A, S) {
        A.glow(g, 76, 100, 80, 'rgba(255, 90, 30, 0.45)', 0.85 + Math.sin(t * 5) * 0.15);
        for (const x of [38, 114]) S.flame(g, x, THEME_FLOOR - 15, t + x);
        // the Flameworm reared up out of its hole, swaying
        const W = Sprites.flameworm;
        g.fillStyle = '#0a0404';
        g.beginPath();
        g.ellipse(76, 86, 20, 5, 0, 0, TAU);
        g.fill();
        g.save();
        g.beginPath();
        g.rect(0, 0, THEME_ART_W, 86);
        g.clip();
        const rear = (Math.sin(t * 0.9) + 1) / 2;   // rising and sinking a little
        for (let i = 0; i < 3; i++) {
          const seg = W.segments[i % W.segments.length];
          A.put(g, seg.img || seg, 76 + Math.sin(t * 2 + i * 0.7) * 3 * (i / 2), 96 - i * 13 - rear * 4, { s: 0.5 });
        }
        A.put(g, A.frame(W.head, 0), 76 + Math.sin(t * 2 + 2) * 3, 64 - rear * 4, { s: 0.55 });
        g.restore();
        // now and then the Blazing Dragon Lord sweeps across the sky over the fortress
        const pass = (t % 9) / 2.6;
        if (pass < 1) {
          const x = -70 + pass * (THEME_ART_W + 140);
          S.boss(g, A.frame(Sprites.dragonLord.fly, t, 8), x, 44 + Math.sin(pass * Math.PI) * -6, 0.32, 1);
        }
        S.lava(g, t, THEME_ART_H - 6);
      },
      motes: ['#ffb04a', 10, 18],
    },

    factory: {
      room: ['#0e0f12', '#2a2d34', '#3e424b', '#1c1e24', '#121317'],
      walkers: [['roboGuard', 90, 22, 9, 0.55, 0], ['roboGunner', 92, 130, 8, 0.45, 2.3], ['teslaBot', 104, 52, 34, 0.4, 1.1], ['metalnaser', 100, 104, 30, 0.35, 0.5], ['drone', 40, 120, 22, 0.9, 1.9]],
      back(g, A) {
        A.room(g, THEME_FLOOR, this.room);
        A.put(g, Sprites.factoryDecor.panel, 18, THEME_FLOOR - 2, { s: 0.75 });
        A.put(g, Sprites.factoryDecor.husk, 136, THEME_FLOOR - 2, { s: 0.75 });
        for (const x of [40, 112]) A.put(g, Sprites.factoryDecor.warnLamp, x, THEME_FLOOR + 6, { s: 0.75 });
        A.put(g, Sprites.factoryDecor.scrap, 128, THEME_FLOOR + 16, { s: 0.75 });
      },
      draw(g, t, A, S) {
        // the warning lamps' beacons turning, the room washed red as they pass
        A.glow(g, 76, 60, 80, 'rgba(255, 40, 30, 0.3)', 0.7 + Math.max(0, Math.sin(t * 3)) * 0.3);
        for (const x of [40, 112]) A.glow(g, x, THEME_FLOOR - 22, 10, 'rgba(255, 60, 40, 0.8)', 0.4 + Math.max(0, Math.sin(t * 3 + x)) * 0.6);
        // B0MB3R hovering on its jet
        const bob = Math.round(Math.sin(t * 2.2) * 2);
        const jet = 6 + Math.round(Math.sin(t * 30) * 1.5);
        g.fillStyle = '#ff8a3a';
        g.fillRect(74, 68 + bob, 4, jet);
        g.fillStyle = '#ffe8c0';
        g.fillRect(75, 68 + bob, 2, Math.round(jet * 0.6));
        S.boss(g, A.frame(Sprites.bomb3r.idle, t, 3), 76, 70 + bob, 0.5, 1);
      },
      motes: ['#ff5a4a', 8, 14],
    },
  },

  /** The graveyard's low mist, drifting. */
  fog(g, t) {
    g.save();
    for (let i = 0; i < 6; i++) {
      const x = ((i * 41 + t * 6) % (THEME_ART_W + 60)) - 30;
      const y = 92 + (i % 3) * 7;
      const grad = g.createRadialGradient(x, y, 0, x, y, 28);
      grad.addColorStop(0, 'rgba(150, 170, 190, 0.16)');
      grad.addColorStop(1, 'rgba(150, 170, 190, 0)');
      g.fillStyle = grad;
      g.fillRect(x - 28, y - 28, 56, 56);
    }
    g.restore();
  },

  /** A theme's stand-in enemies, made once. */
  crowd(id) {
    if (!this.walkers[id]) {
      this.walkers[id] = this.scenes[id].walkers.map(([type, y, x, range, speed, phase]) => {
        const e = createEnemy(type, 0, 0);
        e.age = 5;   // (fully faded in)
        return { e, y, x, range, speed, phase };
      });
    }
    return this.walkers[id];
  },

  // ---------- drawing ----------

  /** Paints every theme card. now: seconds. */
  draw(now) {
    const dt = clamp(now - this.last, 0, 0.1);
    this.last = now;
    for (const canvas of document.querySelectorAll('#dungeon-themes canvas[data-theme]')) {
      const id = canvas.dataset.theme;
      const scene = this.scenes[id];
      const card = canvas.closest('.dungeon-card');
      this.clocks[id] = (this.clocks[id] || 0) + dt * (card.matches(':hover') ? 1.8 : 1);
      const t = this.clocks[id];
      if (!this.backs[id]) {
        const b = document.createElement('canvas');
        b.width = THEME_ART_W;
        b.height = THEME_ART_H;
        const bg = b.getContext('2d');
        bg.imageSmoothingEnabled = false;
        scene.back(bg, ModeArt);
        this.backs[id] = b;
      }
      const g = canvas.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.imageSmoothingEnabled = false;
      g.drawImage(this.backs[id], 0, 0);
      scene.draw(g, t, ModeArt, this);
      // the monsters pacing the floor, the nearest drawn last
      const crowd = this.crowd(id).map((w) => {
        const a = t * w.speed + w.phase;
        return { ...w, at: w.x + Math.sin(a) * w.range, dir: Math.cos(a) };
      }).sort((p, q) => p.y - q.y);
      for (const w of crowd) {
        const e = w.e;
        e.animTime = t + w.phase;
        e.moving = !!e.frames?.walk;
        e.facing = w.dir >= 0 ? 1 : -1;
        if (w.y > THEME_FLOOR) ModeArt.shadow(g, w.at, w.y - 1, 9);
        g.save();
        g.translate(Math.round(w.at), w.y);
        e.draw(g);
        g.restore();
      }
      const [color, n, speed] = scene.motes;
      ModeArt.motes(g, t, n, color, speed);
    }
  },
};

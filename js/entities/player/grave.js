// A fallen hero's grave. Going down, the hero pops into smoke and a headstone drops out of the air
// onto the spot. While a teammate revives them, light gathers around the stone; once they're up, a
// holy beam comes down on it: the Priestess's light, but dawn-green at its edges, with two ribbons
// winding round it, halos climbing it and feathers drifting off.
//
// hero.grave = { t, landed } while they're down (t: seconds since they fell). Looks only: nothing here
// changes the outcome, and its random numbers are the visual ones (vrand), so multiplayer stays in sync.

const HERO_GRAVE = {
  dropAt: 0.28,      // seconds after the fall: the stone appears overhead...
  landAt: 0.56,      // ...and hits the ground
  height: 250,       // how high it drops from
  beamTime: 1.15,
  beamHeight: 340,
  beam: ['#3fae86', '#9cf0c4', '#fff6c8', '#ffffff'],   // edge to core
  smoke: ['#4a4a60', '#9494ac', '#dcdcea'],
  dirt: ['#2e241a', '#4a3426', '#6a4c36'],
  // the ribbon tied round the stone: [dark, light] in each hero's colour
  ribbons: {
    warrior: ['#8a1e2a', '#d8404a'], ranger: ['#2e6a34', '#5cb85a'], mage: ['#1f7a72', '#3fc2a8'],
    rogue: ['#4a2a78', '#8a5ad0'], priestess: ['#3a62a8', '#7ab0f0'], bard: ['#a05a1a', '#f0a83a'],
    rocketeer: ['#46562c', '#8aa050'], baker: ['#b05a78', '#ffa8c0'], cardmaster: ['#2a2a3a', '#d03a4a'],
    paladin: ['#a07a24', '#fbe796'],
    gunslinger: ['#5e3c22', '#c0342a'],
    engineer: ['#1e5a62', '#ffc030'],
  },
};

const HeroGrave = {
  sprites: {},

  /** The headstone (feet at 22, 49), with the hero's ribbon round it: { img, light } (light: its white shape). */
  sprite(classId) {
    if (this.sprites[classId]) return this.sprites[classId];
    const S = ['#4a4a5e', '#6c6c84', '#9090a8', '#b4b4c8', '#dcdcea'];
    const G = ['#7a5a1c', '#dcb44c', '#fbe796'];
    const D = HERO_GRAVE.dirt;
    const [dark, light] = HERO_GRAVE.ribbons[classId] || HERO_GRAVE.ribbons.warrior;
    const img = PixelArt.make(44, 54, (p) => {
      // the heap of fresh earth
      p.ellipse(22, 48, 19, 4, D[1]);
      p.rect(8, 45, 28, 1, D[2]);
      p.rect(7, 50, 30, 1, D[0]);
      // the stone: round-topped, lit from the top left
      p.round(8, 5, 28, 40, S[1], 10);
      p.round(9, 5, 25, 39, S[2], 10);
      p.rect(8, 30, 28, 16, S[1]);   // (straight down to the earth: only the top is round)
      p.rect(9, 30, 25, 16, S[2]);
      p.rect(10, 14, 2, 28, S[3]);
      p.round(14, 6, 13, 4, S[3], 2);
      p.rect(16, 6, 8, 1, S[4]);
      p.rect(32, 15, 2, 28, S[1]);
      // a golden cross set into it
      p.rect(19, 12, 6, 17, S[0]);
      p.rect(14, 16, 16, 6, S[0]);
      p.rect(20, 13, 4, 15, G[1]);
      p.rect(15, 17, 14, 4, G[1]);
      p.rect(20, 13, 1, 15, G[2]);
      p.rect(15, 17, 14, 1, G[2]);
      p.rect(23, 21, 1, 7, G[0]);
      // the ribbon, knotted at the side with its ends hanging
      p.rect(8, 32, 28, 4, dark);
      p.rect(8, 32, 28, 2, light);
      p.poly([[27, 34], [31, 34], [30, 44], [26, 42]], dark);
      p.poly([[30, 34], [33, 34], [35, 42], [32, 43]], light);
      p.rect(28, 31, 5, 5, light);
      p.rect(30, 33, 2, 2, dark);
      // earth and grass banked against its foot
      p.ellipse(22, 46, 16, 2, D[1]);
      for (const [x, h] of [[6, 4], [8, 6], [10, 3], [34, 5], [36, 3], [15, 3]]) p.rect(x, 47 - h, 1, h, '#5c8a48');
    }, OUTLINE);
    return (this.sprites[classId] = { img, light: PixelArt.silhouette(img) });
  },

  // ---------- the simulation side ----------

  /** Every tick, for every hero: notices them fall (whatever did it), then drops the stone. */
  update(p, dt, world) {
    if (!p.dead) { p.grave = null; return; }
    if (!p.grave) {
      p.grave = { t: 0, landed: false };
      this.asWorld(world, () => this.poof(p, world));
      return;
    }
    const g = p.grave;
    g.t += dt;
    if (!g.landed && g.t >= HERO_GRAVE.landAt) {
      g.landed = true;
      this.asWorld(world, () => this.land(p, world));
    }
  },

  /** Runs fn with nobody acting, so a teammate's grave and beam aren't faded like their attacks are. */
  asWorld(world, fn) {
    const actor = world.actor;
    world.actor = null;
    fn();
    world.actor = actor;
  },

  /** The hero pops into smoke. */
  poof(p, world) {
    const { x, y } = p;
    world.effects.smoke(x, y - 18, { count: 11, radius: 24, life: 0.8, rise: 26, colors: HERO_GRAVE.smoke });
    world.effects.add(0.16, (ctx, t) => {   // the pop itself
      ctx.save();
      ctx.globalAlpha = 1 - t;
      PFX.ring(ctx, x, y - 18, 10 + t * 30, 10 + t * 30, '#ffffff', 2, { thick: 2 });
      ctx.restore();
    });
    Sound.play('gravePoof');
  },

  /** The stone hits the ground: dust rolling out, clods of earth, a thud. */
  land(p, world) {
    const { x, y } = p;
    for (const side of [-1, 1]) world.effects.smoke(x + side * 18, y + 1, { count: 4, radius: 12, life: 0.5, rise: 8, colors: ['#4a3e34', '#7a6a58', '#a89880'] });
    world.effects.burst(x, y, { count: 18, colors: HERO_GRAVE.dirt, speed: [50, 150], life: [0.3, 0.6], up: 110, gravity: 480, size: [2, 4] });
    world.effects.add(0.3, (ctx, t) => {
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.6;
      PFX.ring(ctx, x, y + 2, 18 + t * 30, (18 + t * 30) * 0.42, '#cbbca4', 2);
      ctx.restore();
    }, true);
    if (p === world.localPlayer) world.shake(5, 0.2);
    Sound.play('graveLand');
  },

  /** The hero gets up somewhere else (the practice range): the stone crumbles away. */
  crumble(p, world) {
    this.asWorld(world, () => world.effects.smoke(p.x, p.y - 14, { count: 7, radius: 18, life: 0.6, rise: 14, colors: HERO_GRAVE.smoke }));
  },

  /** Revived: the beam comes down, and the stone breaks up into light inside it. */
  raise(p, world) { this.asWorld(world, () => this.beam(p, world)); },

  beam(p, world) {
    const { x, y } = p;
    const { img, light } = this.sprite(p.classId);
    const H = HERO_GRAVE.beamHeight;
    const C = HERO_GRAVE.beam;
    const feathers = Array.from({ length: 9 }, () => ({
      x: vrand(-34, 34), y: vrand(40, 110), fall: vrand(30, 60), sway: vrand(5, 11), phase: vrand(0, TAU), from: vrand(0.1, 0.35),
    }));
    // the pool of light on the floor
    world.effects.add(HERO_GRAVE.beamTime, (ctx, t) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 - t;
      PFX.glow(ctx, x, y, 54, '156, 240, 196', 0.9, 2, 24);
      const out = 1 - (1 - t) ** 3;
      PFX.ring(ctx, x, y, 14 + out * 58, (14 + out * 58) * 0.45, C[1], 2, { thick: 2 });
      PFX.ring(ctx, x, y, 30, 13, C[2], 2, { dash: [4, 3], spin: t * 5 });
      ctx.restore();
    }, true);
    world.effects.add(HERO_GRAVE.beamTime, (ctx, t) => {
      const down = clamp(t / 0.1, 0, 1);                  // strikes down from above...
      const gone = clamp((t - 0.55) / 0.45, 0, 1);        // ...holds, then thins and lifts away
      const bottom = y + 2 - gone * gone * H * 0.5;
      const top = y - H;
      const foot = top + (bottom - top) * down;
      const width = (34 + Math.sin(t * 40) * 2) * (1 - gone * 0.85);
      ctx.save();
      // the stone, going white and breaking up as the light takes it
      const left = 1 - t / 0.3;
      if (left > 0) {
        ctx.globalAlpha = left;
        ctx.drawImage(img, Math.round(x) - 22, Math.round(y) - 49);
        ctx.globalAlpha = Math.min(1, left * 1.2);
        ctx.drawImage(light, Math.round(x) - 22, Math.round(y) - 49);
      }
      ctx.globalCompositeOperation = 'lighter';
      // two ribbons of light winding round the beam, the far half of each drawn behind it
      const ribbon = (front) => {
        for (let s = 0; s < 2; s++) {
          for (let h = 0; h < 190; h += 3) {
            const a = h * 0.055 - t * 13 + s * Math.PI;
            if (Math.sin(a) > 0 !== front || bottom - h > foot) continue;
            ctx.globalAlpha = (1 - gone) * (1 - h / 190) * (front ? 1 : 0.45);
            ctx.fillStyle = s ? C[1] : C[2];
            ctx.fillRect(PFX.snap(x + Math.cos(a) * (width * 0.5 + 9), 2), PFX.snap(bottom - h + Math.sin(a) * 5, 2), 4, 4);
          }
        }
      };
      ribbon(false);
      [1, 0.7, 0.42, 0.18].forEach((k, i) => {
        const half = Math.max(1, PFX.snap((width * k) / 2, 2));
        ctx.globalAlpha = (1 - gone) * [0.3, 0.35, 0.5, 0.8][i];
        ctx.fillStyle = C[i];
        ctx.fillRect(PFX.snap(x, 2) - half, top, half * 2, Math.max(0, foot - top));
      });
      ribbon(true);
      // halos climbing it
      for (let i = 0; i < 3; i++) {
        const u = (t - 0.1 - i * 0.14) / 0.5;
        if (u <= 0 || u >= 1) continue;
        ctx.globalAlpha = Math.sin(u * Math.PI);
        PFX.ring(ctx, x, y - 6 - u * 120, 28 - u * 8, 10 - u * 3, C[2], 2);
      }
      // feathers of light rocking down
      for (const f of feathers) {
        const u = (t - f.from) / (1 - f.from);
        if (u <= 0) continue;
        const sw = Math.sin(f.phase + u * 7);
        const fx = PFX.snap(x + f.x + sw * f.sway, 2);
        const fy = PFX.snap(y - f.y + u * f.fall, 2);
        const lean = sw > 0 ? 2 : -2;
        ctx.globalAlpha = Math.sin(u * Math.PI);
        ctx.fillStyle = C[2];
        ctx.fillRect(fx - 2, fy, 4, 2);
        ctx.fillRect(fx - 2 + lean, fy - 2, 4, 2);
        ctx.fillStyle = C[1];
        ctx.fillRect(fx - 2 - lean, fy + 2, 2, 2);
      }
      ctx.restore();
    });
    world.effects.burst(x, y - 18, { count: 26, colors: ['#b4b4c8', '#ffffff', ...C.slice(1)], speed: [40, 170], life: [0.4, 0.9], up: 70 });
    Sound.play('reviveBeam');
  },

  // ---------- drawing ----------

  /** On the floor: the stone's shadow, and the ring that fills as they're revived. helpable: someone could revive them. */
  drawGround(ctx, p, time, helpable) {
    const g = p.grave;
    if (!g) return;
    const near = clamp((g.t - HERO_GRAVE.dropAt) / (HERO_GRAVE.landAt - HERO_GRAVE.dropAt), 0, 1);
    if (near > 0) drawShadow(ctx, p.x, p.y + 1, 8 + near * 14, 3 + near * 4, 0.15 + near * 0.2);
    if (!g.landed || !helpable) return;
    const k = this.progress(p);
    if (k > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, p.x, p.y, 30 + k * 18, '156, 240, 196', 0.3 + k * 0.6, 2, 13 + k * 8);
      ctx.restore();
    }
    PFX.ring(ctx, p.x, p.y, 30, 13, `rgba(140, 255, 154, ${0.25 + Math.sin(time * 4) * 0.12})`, 2, { dash: [3, 3], spin: time * 0.8 });
    if (k > 0) PFX.ring(ctx, p.x, p.y, 30, 13, '#8cff9a', 2, { from: -Math.PI / 2, to: -Math.PI / 2 + TAU * k, thick: 2 });
  },

  progress(p) { return clamp(p.reviveProgress / CONFIG.multiplayer.revive.time, 0, 1); },

  /** The stone itself (sorted among the characters): dropping in, squashing as it lands, trembling as light fills it. */
  draw(ctx, p, time) {
    const g = p.grave;
    if (!g || g.t < HERO_GRAVE.dropAt) return;
    const { img, light } = this.sprite(p.classId);
    const u = clamp((g.t - HERO_GRAVE.dropAt) / (HERO_GRAVE.landAt - HERO_GRAVE.dropAt), 0, 1);
    const lift = HERO_GRAVE.height * (1 - u * u);
    const since = g.t - HERO_GRAVE.landAt;
    const squash = since >= 0 && since < 0.3 ? Math.cos(since * 30) * (1 - since / 0.3) * 0.16 : 0;
    const k = this.progress(p);
    const shake = k > 0.6 ? Math.round(Math.sin(time * 50) * (k - 0.6) * 3) : 0;
    ctx.save();
    ctx.translate(Math.round(p.x) + shake, Math.round(p.y - lift));
    ctx.scale(1 + squash, 1 - squash);
    ctx.globalAlpha = Math.min(1, u * 6);
    ctx.drawImage(img, -22, -49);
    if (k > 0) {
      ctx.globalAlpha = k * 0.55;
      ctx.drawImage(light, -22, -49);
    }
    ctx.restore();
  },

  /** Over the dungeon's darkness: motes of light streaming in and circling up the stone, a thread of the beam to come. */
  drawLight(ctx, p, time) {
    const k = p.grave?.landed ? this.progress(p) : 0;
    if (k <= 0) return;
    const C = HERO_GRAVE.beam;
    const { x, y } = p;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, x, y - 22, 18 + k * 20, '255, 246, 200', k * 0.6);
    if (k > 0.35) {
      const w = PFX.snap(2 + (k - 0.35) * 12, 2);
      const len = 260 * (k - 0.35) / 0.65;
      ctx.globalAlpha = 0.25 + k * 0.35;
      ctx.fillStyle = C[1];
      ctx.fillRect(PFX.snap(x, 2) - w, y - 300, w * 2, len);
      ctx.fillStyle = C[3];
      ctx.fillRect(PFX.snap(x, 2) - w / 2, y - 300, w, len);
    }
    const shown = 10 + k * 20;
    for (let i = 0; i < shown; i++) {
      const u = (time * 0.75 + i * 0.618) % 1;
      const a = i * 1.7 + u * 3.6;
      const r = 8 + 62 * (1 - u) ** 1.4;
      const size = i % 3 ? 2 : 4;
      for (let j = 0; j < 3; j++) {       // each with a short tail
        const b = a - j * 0.12;
        const q = r + j * 4;
        ctx.globalAlpha = Math.min(1, u * 4) * (1 - j * 0.3) * (0.55 + k * 0.45);
        ctx.fillStyle = j ? C[1] : C[i % 2 ? 2 : 3];
        ctx.fillRect(PFX.snap(x + Math.cos(b) * q, 2), PFX.snap(y - u * u * 34 + Math.sin(b) * q * 0.45, 2), size, size);
      }
    }
    // a halo forming over the stone
    ctx.globalAlpha = k;
    PFX.ring(ctx, x, y - 54 + Math.sin(time * 3) * 2, 15, 5, C[2], 2, { to: TAU * k, spin: time * 2 });
    ctx.restore();
  },
};

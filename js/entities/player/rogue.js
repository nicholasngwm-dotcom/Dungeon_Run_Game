// Rogue: spends energy. LMB throws three daggers, RMB swift strike (dash
// slash, bleeds wounded enemies, marks everything it hits; killing a marked
// enemy resets it), E parry, F dagger storm, Q clone surprise.

// pixel effect colours: the rogue's red scarf, charcoal smoke and amber eyes
const ROGUE_FX = {
  slash: ['#6a1622', '#c43a44', '#ff9a8a', '#ffffff'],
  smoke: ['#2c2c3a', '#3e3e52', '#56566e'],
  blood: ['#ffffff', '#c43a44', '#6a1622'],
  amber: '240, 176, 48',
  red: '#c43a44',
  cloud: ['#14141c', '#2c2c3a', '#4a4a60'],     // smoke-bomb puffs: rim, body, light
};

/** Steel streak behind a thrown dagger. colors = edge first. */
function daggerStreak(colors, len = 16) {
  return (ctx, p) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.6;
    PFX.beam(ctx, p.x, p.y, Math.atan2(p.vy, p.vx) + Math.PI, len, 4, colors, 2);
    ctx.restore();
  };
}

/** Smoke bomb: a billowing cloud with red sparks flicking out of it. */
function smokeBomb(world, x, y, size = 1) {
  world.effects.smoke(x, y, { count: Math.round(9 * size), radius: 18 * size, life: 0.75, rise: 18, colors: ROGUE_FX.cloud });
  world.effects.burst(x, y - 4, { count: Math.round(10 * size), colors: ['#9a2230', '#c43a44', '#56566e'], speed: [60, 160], life: [0.2, 0.45], size: [2, 3] });
}

/** Red X cut flashing across a struck enemy. */
function crossCut(world, x, y, angle) {
  world.effects.add(0.22, (ctx, t) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - t;
    const len = 26 * Math.min(1, t * 6 + 0.3);
    for (const off of [0.7, -0.7]) {
      const a = angle + off;
      PFX.beam(ctx, x - Math.cos(a) * len / 2, y - Math.sin(a) * len / 2, a, len, 5 * (1 - t), ROGUE_FX.slash, 1);
    }
    ctx.restore();
  });
}

// Throwing, in seconds at the normal attack speed: the hand is out by `out`, down at his belt by `belt`, up with a dagger by `drawn`
const THROW = { out: 0.07, belt: 0.21, drawn: 0.3, ear: [1, -31], hip: [-1, -13] };

class Rogue extends Player {
  constructor(x, y) {
    super('rogue', x, y);
    const c = this.cfg;
    this.weapon = Sprites.weapons.dagger;
    this.maxCooldowns = {
      primary: c.dagger.cooldown, secondary: c.strike.cooldown, e: c.parry.cooldown,
      f: c.storm.cooldown, dodge: this.dodgeCooldown,
    };
    this.icons = { primary: 'DAGGERS', secondary: 'STRIKE', e: 'PARRY', f: 'STORM', q: 'CLONE' };
    this.dash = null;
    // looks only: seconds since the last throw (at the attack's own pace), and how far the next dagger is drawn back to throw (0-1)
    this.sinceThrow = Infinity;
    this.cocked = 0;
    this.parryTime = 0;
    this.haste = 0;
    this.stormReady = false;
    this.storm = null;
    this.vanish = 0;
    this.streak = 0;       // Killing Streak passive
    this.streakTime = 0;
    this.marks = new Map(); // swift strike marks: target -> world.time the mark expires
  }

  /** A marked enemy dying (to anything the rogue does) resets swift strike. */
  onDamageDealt(target, dmg, world) {
    if (!target.dead || !this.marks.has(target)) return;
    const live = this.marks.get(target) > world.time;
    this.marks.delete(target);
    if (live) this.resetStrike(world, target);
  }

  /** Swift strike is ready again at once: a marked enemy died, or the strike itself killed one. */
  resetStrike(world, target) {
    this.cooldowns.secondary = 0;
    world.effects.text(this.hx, this.hy - 30, 'STRIKE RESET', { color: '#ff6060', size: 7 });
    world.effects.burst(target.hx, target.hy, { count: 14, colors: ['#ff6060', '#ffffff', '#9a2230'], speed: [60, 180], life: [0.2, 0.45] });
    Sound.play('markKill');
  }

  updateMarks(world) {
    for (const [t, until] of this.marks) {
      if (t.dead || until <= world.time) this.marks.delete(t);
    }
  }

  get moveMultiplier() { return this.haste > 0 ? this.cfg.parry.speedMultiplier : 1; }
  get invisible() { return this.vanish > 0; }
  get ignoresContact() { return !!this.dash; }
  get bodyAlpha() { return this.vanish > 0 ? 0.15 : 1; }

  onKill(world) {
    this.gainResource(this.cfg.resource.perKill * Upgrades.energyScale(this));
    // passive: Killing Streak
    const c = this.cfg.passive;
    const was = this.streak;
    this.streak = Math.min(c.maxStreak, this.streak + 1);
    this.streakTime = c.duration;
    if (this.streak !== was) {
      world.effects.text(this.hx, this.hy - 40, this.streak === c.maxStreak ? 'MAX STREAK!' : `STREAK x${this.streak}`, { color: '#f0c040', size: this.streak === c.maxStreak ? 9 : 7 });
    }
  }

  // ---------- passive: Killing Streak ----------

  get damageMultiplier() { return 1 + this.streak * this.cfg.passive.damagePerStreak; }

  updateStreak(dt, world) {
    if (this.streak <= 0) return;
    this.streakTime -= dt;
    if (this.streakTime > 0) return;
    world.effects.text(this.hx, this.hy - 40, 'STREAK LOST', { color: '#a99bbd', size: 7 });
    this.streak = 0;
  }

  get passiveInfo() {
    const c = this.cfg.passive;
    const on = this.streak > 0;
    return {
      name: 'KILL STREAK', color: '#f0c040', pips: this.streak, maxPips: c.maxStreak, ready: this.streak === c.maxStreak,
      text: on ? `x${this.streak}  +${Math.round(this.streak * c.damagePerStreak * 100)}% DMG` : 'KILL TO START',
      bar: on ? this.streakTime / c.duration : null,
    };
  }

  /** Streak counter over the rogue's head, with a ring that drains as the streak runs out. */
  drawPassive(ctx) {
    if (this.streak <= 0 || this.dead) return;
    const x = Math.round(this.x);
    const y = Math.round(this.y - 54);
    const k = clamp(this.streakTime / this.cfg.passive.duration, 0, 1);
    ctx.save();
    PFX.ring(ctx, x, y, 11, 11, OUTLINE, 2, { thick: 2 });
    if (k > 0) {
      PFX.ring(ctx, x, y, 10, 10, k < 0.3 && Math.floor(this.animTime * 10) % 2 ? '#ff6040' : '#f0c040', 2,
        { from: -Math.PI / 2, to: -Math.PI / 2 + TAU * k });
    }
    ctx.font = uiFont(7);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = OUTLINE;
    ctx.fillText(`${this.streak}`, x + 1, y + 1);
    ctx.fillStyle = '#ffe680';
    ctx.fillText(`${this.streak}`, x, y);
    ctx.restore();
  }

  handleMouse(world) {
    if (this.storm) {
      if (Input.mouse.rightPressed) this.tryAbility('secondary', world, () => this.secondary(world));
      return;
    }
    super.handleMouse(world);
  }

  throwDagger(world, angle, damage, opts = {}) {
    world.playerProjectiles.push(new Projectile({
      x: this.pivotX + Math.cos(angle) * 12,
      y: this.pivotY + Math.sin(angle) * 12,
      vx: Math.cos(angle) * this.cfg.dagger.speed,
      vy: Math.sin(angle) * this.cfg.dagger.speed,
      radius: 5, damage, life: 0.9, knockback: 70,
      sprite: Sprites.weapons.dagger.img,
      aura: daggerStreak(['#56566e', '#adb2c0', '#ffffff']),
      ...opts,
    }));
  }

  // ---------- LMB: dagger fan (or start the storm) ----------

  primary(world) {
    const c = this.cfg.dagger;
    if (this.stormReady) {
      this.stormReady = false;
      this.storm = { t: 0, next: 0 };
      this.mimic('storm', world);
      Sound.play('daggerFan');
      return;
    }
    this.cooldowns.primary = c.cooldown;
    // Throwing Stamina: the dagger fan costs no energy
    if (!Upgrades.has(this, 'throwingStamina') && !this.spend(c.cost, world)) return;
    this.sinceThrow = 0;
    const spread = c.spreadDegrees * DEG;
    for (let i = 0; i < c.count; i++) {
      this.throwDagger(world, this.aim + (i / (c.count - 1) - 0.5) * spread, c.damage);
    }
  }

  updateStorm(dt, world) {
    const s = this.storm;
    const c = this.cfg.storm;
    s.t += dt;
    s.next -= dt;
    while (s.next <= 0) {
      s.next += c.interval;
      for (let i = 0; i < 2; i++) {
        this.throwDagger(world, this.aim + rand(-0.5, 0.5) * c.spreadDegrees * DEG, c.damage, {
          trail: ['#f0c040'], glow: ROGUE_FX.amber, aura: daggerStreak(['#a07a24', '#f0c040', '#fff2a0'], 22),
        });
      }
      Sound.play('daggerStorm', 0.08);
    }
    // the whirlwind kicks up dust round her feet
    if (Math.random() < dt * 30) {
      const a = rand(0, TAU);
      world.effects.burst(this.x + Math.cos(a) * 14, this.y + 8 + Math.sin(a) * 5, { count: 1, colors: ['#b8a888', '#8a7a66', '#d8d0c0'], speed: [40, 90], life: [0.2, 0.4], up: 30 });
    }
    if (s.t >= c.duration) this.storm = null;
  }

  /**
   * Dagger storm: she spins like a top (her sprite narrowing and turning round) inside a
   * little tornado of wind and amber streaks, daggers whirling round in it. The far side of
   * the tornado is drawn behind her, the near side in front.
   */
  drawFrame(ctx, frame, anchor, alpha = 1, flip = this.facing < 0) {
    const s = this.storm;
    if (!s) return super.drawFrame(ctx, frame, anchor, alpha, flip);
    const k = clamp(Math.min(s.t / 0.15, (this.cfg.storm.duration - s.t) / 0.2), 0, 1);
    this.drawTornado(ctx, s.t, k, false);
    const turn = Math.cos(s.t * TAU * 3.5);
    const sx = Math.max(0.25, Math.round(Math.abs(turn) * 4) / 4);
    const x = Math.round(this.x);
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(sx, 1);
    ctx.translate(-x, 0);
    super.drawFrame(ctx, frame, anchor, alpha, turn < 0);
    ctx.restore();
    this.drawTornado(ctx, s.t, k, true);
  }

  /** One half of the dagger storm's tornado (front: the near half), k = how far it has spun up. */
  drawTornado(ctx, t, k, front) {
    const x = this.x;
    const y = this.y + 8;
    const from = front ? 0 : Math.PI;
    const to = front ? Math.PI : TAU;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // bands of wind, wider towards the top, each turning at its own speed and swaying
    for (let i = 0; i < 6; i++) {
      const h = i / 5;
      const r = (8 + h * 20) * (0.6 + 0.4 * k);
      const by = y - h * 46 * (0.5 + 0.5 * k) + Math.sin(t * 9 + i) * 1.5;
      const sway = Math.sin(t * 5 + h * 3) * h * 4;
      const col = i % 2 ? `rgba(${ROGUE_FX.amber}, ${0.55 * k})` : `rgba(225, 225, 240, ${0.55 * k})`;
      PFX.ring(ctx, x + sway, by, r, r * 0.32, col, 2, { dash: [4, 3], spin: -t * (16 - i), from, to });
    }
    ctx.restore();
    // daggers whirling round in it
    const d = Sprites.weapons.dagger;
    for (let i = 0; i < 4; i++) {
      const a = -t * 11 + (i * TAU) / 4;
      if ((Math.sin(a) > 0) !== front) continue;
      const r = (14 + (i % 2) * 8) * k;
      const dx = x + Math.cos(a) * r;
      const dy = y - 14 - i * 7 + Math.sin(a) * r * 0.32;
      ctx.globalAlpha = k;
      drawRotated(ctx, d.img, dx, dy, d.pivotX, d.pivotY, a + Math.PI / 2, Math.cos(a) > 0);
      ctx.globalAlpha = 1;
    }
  }

  drawWeapon(ctx) {
    if (!this.storm) super.drawWeapon(ctx);   // spinning: the daggers are all in the tornado
  }

  // ---------- RMB: swift strike ----------

  secondary(world) {
    const c = this.cfg.strike;
    if (!this.spend(c.cost, world)) return;
    this.cooldowns.secondary = c.cooldown;
    const angle = this.aim;
    this.dash = { t: 0, angle, hit: new Set(), ghostTimer: 0 };
    this.busy = c.duration;
    this.iframes = Math.max(this.iframes, c.invulnerability);
    this.facing = Math.cos(angle) >= 0 ? 1 : -1;
    Sound.play('swiftStrike');
    this.mimic('strike', world);
    world.effects.burst(this.x, this.y, { count: 10, colors: ROGUE_FX.smoke, speed: [40, 100], life: [0.2, 0.4] });
    world.effects.smoke(this.x, this.y - 6, { count: 5, radius: 11, life: 0.5, rise: 10, colors: ROGUE_FX.cloud });
    // a red slash streak along the dash path
    const x0 = this.pivotX;
    const y0 = this.pivotY;
    world.effects.add(0.3, (ctx, t) => {
      ctx.save();
      ctx.globalAlpha = 1 - t;
      const len = c.distance * Math.min(1, t / 0.55 + 0.1);
      PFX.beam(ctx, x0, y0, angle, len, 10 * (1 - t * 0.6), ROGUE_FX.slash);
      ctx.restore();
    });
  }

  updateDash(dt, world) {
    const d = this.dash;
    const c = this.cfg.strike;
    d.t += dt;
    const speed = c.distance / c.duration;
    world.dungeon.move(this, Math.cos(d.angle) * speed * dt, Math.sin(d.angle) * speed * dt);

    for (const t of world.getTargets()) {
      if (d.hit.has(t)) continue;
      if (dist(this.hx, this.hy, t.hx, t.hy) > this.radius + t.radius + 10) continue;
      d.hit.add(t);
      const wounded = t.hp / t.maxHp < c.bleedBelow;
      world.damageTarget(t, c.damage, { angle: d.angle, knockback: 200 });
      if (t.dead) this.resetStrike(world, t);   // cut down by the strike itself: ready again
      else this.marks.set(t, world.time + c.markDuration);
      if (wounded && !t.dead) {
        world.addDot(t, c.bleedDps, c.bleedDuration, undefined, 'bleed');
        world.effects.text(t.hx, t.hy - 34, 'BLEED', { color: '#ff6060', size: 7 });
      }
      world.effects.burst(t.hx, t.hy, { count: 8, colors: ROGUE_FX.blood, speed: [80, 180] });
      crossCut(world, t.hx, t.hy, d.angle);
    }

    d.ghostTimer -= dt;
    if (d.ghostTimer <= 0) {
      d.ghostTimer = 0.03;
      this.afterimage(world, 0.25, 0.45);
    }
    if (d.t >= c.duration) {
      this.dash = null;
      world.effects.smoke(this.x, this.y - 6, { count: 4, radius: 9, life: 0.4, rise: 8, colors: ROGUE_FX.cloud });
    }
  }

  // ---------- E: parry ----------

  abilityE(world) {
    const c = this.cfg.parry;
    this.cooldowns.e = c.cooldown;
    this.parryTime = c.window;
    this.mimic('parry', world);
    Sound.play('parryReady');
  }

  absorb(amount, world) {
    if (this.parryTime <= 0) return amount;
    const c = this.cfg.parry;
    this.parryTime = 0;
    this.gainResource(c.energy);
    this.haste = c.speedDuration;
    world.effects.text(this.hx, this.hy - 30, 'PARRY!', { color: '#f0c040', size: 9 });
    world.effects.burst(this.hx, this.hy - 10, { count: 16, colors: ['#ffffff', '#f0c040'], speed: [80, 200], life: [0.15, 0.35] });
    // an amber ring flashing out from the blocked blow
    const x = this.hx;
    const y = this.hy - 10;
    world.effects.add(0.3, (ctx, t) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const r = 10 + t * 30;
      PFX.ring(ctx, x, y, r, r, `rgba(${ROGUE_FX.amber}, ${1 - t})`, 2, { thick: Math.max(1, Math.round(3 * (1 - t))) });
      PFX.star(ctx, x, y, Math.round(6 * (1 - t)) + 1, '#f0c040', '#ffffff', 2);
      ctx.restore();
    });
    world.shake(3, 0.1);
    Sound.play('parry');
    return 0;
  }

  /** Energy per slot (LMB is free while the storm is readied; F does nothing then). */
  abilityCost(slot) {
    const c = this.cfg;
    const ready = this.stormReady || this.storm;
    return { primary: ready || Upgrades.has(this, 'throwingStamina') ? 0 : c.dagger.cost, secondary: c.strike.cost, f: ready ? 0 : c.storm.cost }[slot] || 0;
  }

  /** Mimicking Clones: every clone out copies the ability she just used (at 40% of its damage). */
  mimic(kind, world) {
    if (!Upgrades.has(this, 'mimicClones')) return;
    const clones = world.clones.filter((c) => c.owner === this && !c.dead && c.mimic);
    for (const c of clones) c.mimic(kind, world);
    if (clones.length) Upgrades.state(this).flash.mimicClones = world.time;
  }

  // ---------- F: dagger storm ----------

  abilityF(world) {
    const c = this.cfg.storm;
    if (this.stormReady || this.storm) return;
    if (!this.spend(c.cost, world)) return;
    this.cooldowns.f = c.cooldown;
    this.stormReady = true;
    world.effects.text(this.hx, this.hy - 30, 'STORM READY', { color: '#f0c040', size: 7 });
    Sound.play('bladesDrawn');
  }

  // ---------- Q: clone surprise ----------

  ultimate(world) {
    const c = this.cfg.ult;
    this.vanish = c.vanish;
    this.iframes = Math.max(this.iframes, c.vanish);
    // vanishes into a smoke bomb...
    smokeBomb(world, this.x, this.hy + 6, 1.4);
    Sound.play('cloneSummon');
    world.after(c.vanish, () => {
      if (this.dead) return;
      const start = rand(0, TAU);
      // ...and every clone (and the rogue) steps out of a puff of its own
      for (let i = 0; i < c.clones; i++) {
        const slot = start + (i / c.clones) * TAU;
        const pt = world.dungeon.freePoint(this.x + Math.cos(slot) * 34, this.y + Math.sin(slot) * 24, 9, 6);
        const clone = new RogueClone(this, pt.x, pt.y, slot);
        world.clones.push(clone);
        smokeBomb(world, clone.x, clone.hy + 6);
      }
      smokeBomb(world, this.x, this.hy + 6);
    });
  }

  updateAbility(dt, world) {
    this.world = world; // for drawing marks
    this.updateStreak(dt, world);
    this.updateMarks(world);
    this.sinceThrow += dt * this.primaryRate;
    const ready = Input.mouse.left && this.sinceThrow > THROW.drawn && !this.stormReady;
    this.cocked = clamp(this.cocked + (ready ? dt / 0.08 : -dt / 0.15), 0, 1);
    this.parryTime -= dt;
    this.haste -= dt;
    this.vanish -= dt;
    if (this.haste > 0 && Math.random() < 0.3) {
      world.effects.burst(this.x, this.y, { count: 1, colors: ['#f0c040'], speed: [5, 15], life: [0.2, 0.3] });
    }
    if (this.dash) this.updateDash(dt, world);
    if (this.storm) this.updateStorm(dt, world);
  }

  drawExtras(ctx) {
    // red crosshair mark over every marked enemy, blinking as it runs out
    if (this.world) {
      for (const [t, until] of this.marks) {
        const left = until - this.world.time;
        if (left < 1 && Math.floor(left * 8) % 2) continue;
        const x = Math.round(t.hx);
        const y = Math.round(t.hy - t.radius - 20);
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(x - 5, y - 1, 11, 3);
        ctx.fillRect(x - 1, y - 5, 3, 11);
        ctx.fillStyle = '#ff4a4a';
        ctx.fillRect(x - 4, y, 9, 1);
        ctx.fillRect(x, y - 4, 1, 9);
        ctx.fillStyle = '#ffd0c0';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    if (this.stormReady || this.storm) {
      // a ring of little blades circling the rogue
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const a = 0.55 + Math.sin(this.animTime * 15) * 0.2;
      PFX.ring(ctx, this.x, this.hy, 22, 22, `rgba(${ROGUE_FX.amber}, ${a})`, 2, { dash: [2, 3], spin: this.animTime * 6 });
      ctx.restore();
    }
    if (this.parryTime > 0) {
      // parry stance: an amber guard arc in front
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.ring(ctx, this.x, this.hy, 20, 20, `rgba(${ROGUE_FX.amber}, 0.8)`, 2, { thick: 2, from: this.aim - 1.1, to: this.aim + 1.1 });
      ctx.restore();
    }
  }

  /** Ability outlines while a key is held: the parry's guard arc, the dagger storm's cone, where the clones appear. */
  /** Strike: a red dash. Parry: a short guard arc. Storm: a violet fan of daggers. Clone: round herself. */
  abilityPreview(slot) {
    if (slot === 'secondary') return { lane: { x: this.x, y: this.y, angle: this.aim, length: this.cfg.strike.distance, width: 24, arrow: true }, rgb: '255, 96, 96' };   // (touch: while its button is held)
    if (slot === 'e') return { cone: { x: this.x, y: this.hy, angle: this.aim, arc: 2.2, range: 34 }, rgb: '230, 230, 240' };
    if (slot === 'f') {
      const d = this.cfg.dagger;
      return { cone: { x: this.pivotX, y: this.pivotY, angle: this.aim, arc: this.cfg.storm.spreadDegrees * DEG, range: d.speed * 0.9 }, rgb: '200, 150, 255' };
    }
    if (slot === 'q') return { circle: { x: this.x, y: this.y, r: 40, self: true }, rgb: '220, 80, 90' };
    return null;
  }

  /** (For drawing him without live arms: armPose moves the dagger otherwise.) */
  heldAngle() { return this.hold.rest; }

  get armsLive() { return !this.storm && super.armsLive; }
  get twoHanded() { return this.parryTime > 0; }
  get weaponSpot() { return this.storm ? null : super.weaponSpot; }

  /**
   * Throws from behind his ear with a flick of the wrist, then takes the next dagger off his belt. Parrying, he crosses two in
   * front of him; striking, he goes in point first; with nothing to do he tosses one and catches it.
   */
  armPose() {
    const { rest: restAngle, arm } = this.hold;
    const rest = this.restHand;
    const [sx, sy] = arm.shoulder;
    const out = (a, r) => [sx + Math.cos(a) * r, sy + Math.sin(a) * r];
    if (this.dash) {
      const a = Math.atan2(Math.sin(this.dash.angle), Math.cos(this.dash.angle) * this.facing);
      return { hand: out(a, 14), angle: a };
    }
    if (this.parryTime > 0) {
      const k = easeInOut((this.cfg.parry.window - this.parryTime) / 0.07);
      return { hand: lerpPoint(rest, [13, -20], k), angle: lerp(restAngle, -2.1, k), off: lerpPoint([-2, -14], [8, -19], k), offAngle: lerp(0, -1, k) };
    }
    const habit = this.habit;
    if (habit !== null) {
      const up = easeInOut(Math.min(habit, 1 - habit) / 0.12);
      const hand = lerpPoint(rest, [12, -18], up);
      const toss = (clamp((habit - 0.14) / 0.72, 0, 1) * 2) % 1;   // up and over, twice
      const air = 4 * toss * (1 - toss);
      return { hand: [hand[0], hand[1] + (air > 0.2 ? 1 : -1) * up], angle: restAngle + toss * TAU * 2, at: [hand[0], hand[1] - air * 17] };
    }
    const t = this.sinceThrow;
    const { ear, hip } = THROW;
    const aim = clamp(this.localAim, -1.35, 1.35);
    if (t < THROW.out) return { hand: lerpPoint(ear, out(aim, 14), 1 - (1 - t / THROW.out) ** 2), angle: aim, bare: true, side: -1 };
    if (t < THROW.belt) {
      const k = easeInOut((t - THROW.out * 1.6) / (THROW.belt - THROW.out * 1.6));
      return { hand: lerpPoint(out(aim + 0.25, 13), hip, k), angle: 0, bare: true };
    }
    const k = easeInOut((t - THROW.belt) / (THROW.drawn - THROW.belt));
    const cock = easeInOut(this.cocked);
    return {
      hand: lerpPoint(lerpPoint(hip, rest, k), ear, cock),
      angle: lerp(lerp(1.2, restAngle, k), -2.5, cock),
      side: cock > 0.5 ? -1 : 1,
    };
  }
}

/**
 * Rogue clone: hunts the nearest enemy on its own, circling it from its own
 * side (`slot` angle) and throwing weaker daggers. Enemies may target it; it
 * takes extra damage and explodes into daggers when it dies or its time runs out.
 */
// Mimicking Clones: a clone's copy of an ability does this share of its damage (60% less)
const MIMIC_DAMAGE = 0.4;

class RogueClone extends Entity {
  constructor(owner, x, y, slot = 0) {
    super(x, y);
    this.owner = owner;
    this.cfg = owner.cfg.ult;
    // the shop's follower upgrades: Stronger Buddies (more hp, bigger), Total Loyalty (faster attacks, fights up close)
    this.buddy = Upgrades.has(owner, 'strongerBuddies');
    this.loyal = Upgrades.has(owner, 'totalLoyalty');
    this.maxHp = this.cfg.cloneHp * (this.buddy ? 1.6 : 1);
    this.hp = this.maxHp;
    this.life = this.cfg.cloneLife;
    this.size = this.buddy ? 1.25 : 1;
    this.radius = 12 * this.size;
    this.dash = null;          // Mimicking Clones: a copied swift strike in progress { t, angle, hit }
    this.storm = 0;            // ...seconds left of a copied dagger storm
    this.stormNext = 0;
    this.parryTime = 0;        // ...a copied parry window
    this.hw = 9;
    this.hh = 6;
    this.frames = owner.frames;
    this.fireTimer = 0.3;
    this.invulnerable = 0;
    this.moving = false;
    this.aim = 0;
    this.slot = slot;
  }

  update(dt, world) {
    this.animTime += dt;
    this.flashTime -= dt;
    this.invulnerable -= dt;
    this.life -= dt;
    if (this.life <= 0) return this.die(world);
    this.updateKnockback(dt, world);
    this.parryTime -= dt;
    if (this.dash) return this.updateMimicDash(dt, world);
    if (this.storm > 0) this.updateMimicStorm(dt, world);

    // hunt the nearest enemy: move to this clone's side of it, at throwing range
    const o = this.owner;
    const target = nearestTarget(world, this.x, this.hy, 900);
    this.moving = false;
    if (target) {
      const range = this.cfg.cloneRange * (this.loyal ? 0.6 : 1);   // loyal clones get right in
      const tx = target.x + Math.cos(this.slot) * range;
      const ty = target.y + Math.sin(this.slot) * range * 0.7;
      if (dist(this.x, this.y, tx, ty) > 12) {
        this.moving = true;
        const a = angleTo(this.x, this.y, tx, ty);
        const s = o.speed * (this.loyal ? 1.15 : 0.95) * dt;
        world.dungeon.move(this, Math.cos(a) * s, Math.sin(a) * s);
        this.facing = Math.cos(a) >= 0 ? 1 : -1;
      }
    }
    if (target) {
      this.aim = angleTo(this.x, this.hy, target.hx, target.hy);
      this.facing = Math.cos(this.aim) >= 0 ? 1 : -1;
    }
    this.fireTimer -= dt;
    if (target && this.fireTimer <= 0 && dist(this.x, this.hy, target.hx, target.hy) < 320) {
      this.fireTimer = this.cfg.cloneFireInterval / (this.loyal ? 1.5 : 1);
      const d = o.cfg.dagger;
      const spread = d.spreadDegrees * DEG;
      for (let i = 0; i < d.count; i++) {
        const a = this.aim + (i / (d.count - 1) - 0.5) * spread;
        world.playerProjectiles.push(new Projectile({
          x: this.x + Math.cos(a) * 12, y: this.hy + 2 + Math.sin(a) * 12,
          vx: Math.cos(a) * d.speed, vy: Math.sin(a) * d.speed,
          radius: 5, damage: d.damage * this.cfg.cloneDamageDealt, life: 0.9, knockback: 50,
          sprite: Sprites.weapons.dagger.img, fromUlt: true, aura: daggerStreak(['#4a1a24', '#9a2230', '#ff9a8a']),
        }));
      }
      Sound.play('daggerFan', 0.1);
    }
  }

  get invisible() { return false; }

  hurt(amount, world, fromX, fromY) {
    if (this.dead || this.invulnerable > 0) return false;
    if (this.parryTime > 0) {
      // a copied parry: the blow glances off
      this.parryTime = 0;
      this.invulnerable = 0.3;
      world.effects.text(this.hx, this.hy - 30, 'PARRY!', { color: '#f0c040', size: 7 });
      world.effects.burst(this.hx, this.hy - 10, { count: 10, colors: ['#ffffff', '#f0c040'], speed: [80, 200], life: [0.15, 0.35] });
      Sound.play('parry', 0.1);
      return true;
    }
    const dmg = Math.round(amount * this.cfg.cloneDamageTaken);
    this.hp -= dmg;
    this.invulnerable = 0.3;
    this.flashTime = 0.1;
    world.effects.text(this.hx, this.hy - 24, `-${dmg}`, { color: '#ff8a8a', size: 8 });
    if (fromX !== undefined) this.knockback(angleTo(fromX, fromY, this.x, this.y), 140);
    if (this.hp <= 0) this.die(world);
    return true;
  }

  /**
   * Mimicking Clones: the clone copies one of its rogue's abilities at MIMIC_DAMAGE of its damage.
   * 'strike': a swift strike dash at its target; 'storm': a short dagger storm; 'parry': a parry window.
   */
  mimic(kind, world) {
    const o = this.owner.cfg;
    if (kind === 'parry') { this.parryTime = o.parry.window; return; }
    if (kind === 'storm') { this.storm = o.storm.duration * 0.6; this.stormNext = 0; return; }
    const target = nearestTarget(world, this.x, this.hy, 400);
    const angle = target ? angleTo(this.x, this.hy, target.hx, target.hy) : this.aim;
    this.dash = { t: 0, angle, hit: new Set() };
    this.facing = Math.cos(angle) >= 0 ? 1 : -1;
    smokeBomb(world, this.x, this.hy + 6, 0.6);
  }

  updateMimicDash(dt, world) {
    const d = this.dash;
    const c = this.owner.cfg.strike;
    d.t += dt;
    const speed = c.distance / c.duration;
    world.dungeon.move(this, Math.cos(d.angle) * speed * dt, Math.sin(d.angle) * speed * dt);
    for (const t of world.getTargets()) {
      if (d.hit.has(t) || dist(this.hx, this.hy, t.hx, t.hy) > this.radius + t.radius + 10) continue;
      d.hit.add(t);
      world.damageTarget(t, c.damage * MIMIC_DAMAGE, { angle: d.angle, knockback: 140, fromUlt: true });
      crossCut(world, t.hx, t.hy, d.angle);
    }
    if (vrand(0, 1) < 0.5) world.effects.burst(this.x, this.y - 10, { count: 1, colors: ROGUE_FX.slash, speed: [5, 20], life: [0.15, 0.3] });
    if (d.t >= c.duration) this.dash = null;
  }

  updateMimicStorm(dt, world) {
    const c = this.owner.cfg.storm;
    const d = this.owner.cfg.dagger;
    this.storm -= dt;
    this.stormNext -= dt;
    while (this.stormNext <= 0) {
      this.stormNext += c.interval * 1.5;
      const a = this.aim + rand(-0.5, 0.5) * c.spreadDegrees * DEG;
      world.playerProjectiles.push(new Projectile({
        x: this.x + Math.cos(a) * 12, y: this.hy + 2 + Math.sin(a) * 12,
        vx: Math.cos(a) * d.speed, vy: Math.sin(a) * d.speed,
        radius: 5, damage: c.damage * MIMIC_DAMAGE, life: 0.9, knockback: 40,
        sprite: Sprites.weapons.dagger.img, fromUlt: true, aura: daggerStreak(['#a07a24', '#f0c040', '#fff2a0'], 18),
      }));
    }
  }

  /** Bursts into a ring of piercing daggers; each stuns the first enemy it hits. */
  die(world) {
    if (this.dead) return;
    this.dead = true;
    const c = this.cfg;
    for (let i = 0; i < c.burstDaggers; i++) {
      const a = (i / c.burstDaggers) * TAU;
      world.playerProjectiles.push(new Projectile({
        x: this.x, y: this.hy,
        vx: Math.cos(a) * 520, vy: Math.sin(a) * 520,
        radius: 6, damage: c.burstDamage, pierce: c.burstPierce, life: 0.8, knockback: 90,
        sprite: Sprites.weapons.dagger.img, trail: ['#c43a44', '#ffffff'], fromUlt: true,
        glow: '196, 58, 68', aura: daggerStreak(ROGUE_FX.slash, 24),
        onStrike: (p, w, t) => {
          if (p.stunned) return;
          p.stunned = true;
          t.stun?.(c.burstStun);
        },
      }));
    }
    world.effects.burst(this.hx, this.hy, { count: 30, colors: ['#3e3e52', '#9a2230', '#c43a44', '#ffffff'], speed: [80, 220], life: [0.3, 0.6] });
    // gone in a cloud of smoke, with a red flash ringing out
    smokeBomb(world, this.x, this.hy + 6, 1.2);
    const { x, hy: y } = this;
    world.effects.add(0.3, (ctx, t) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 - t;
      PFX.ring(ctx, x, y, 8 + t * 40, 8 + t * 40, '#c43a44', 2, { thick: t < 0.5 ? 2 : 1 });
      ctx.restore();
    });
    world.shake(6, 0.25);
    Sound.play('cloneBurst');
  }

  drawGround(ctx) {
    drawShadow(ctx, this.x, this.y + 9, 13, 5, 0.25);
  }

  draw(ctx) {
    if (this.dead) return;
    const frame = heroFrame(this.frames, this.moving, this.animTime);
    const fade = Math.min(1, this.life * 2);
    // Stronger Buddies: drawn bigger round its feet
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.size, this.size);
    ctx.translate(-this.x, -this.y);
    if (this.loyal) {
      // Total Loyalty: a gold ring turning round its feet
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.ring(ctx, this.x, this.y + 6, 14, 6, 'rgba(255, 184, 74, 0.6)', 2, { dash: [2, 2], spin: this.animTime * 3 });
      ctx.restore();
    }
    this.drawFrame(ctx, frame, HERO_ANCHOR, 0.7 * fade);
    // shadowy red sheen (red silhouettes are made once per frame and kept)
    frame.redSheen ??= PixelArt.silhouette(frame.img, ROGUE_FX.red);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawSprite(ctx, frame.redSheen, this.x, this.y, HERO_ANCHOR.x, HERO_ANCHOR.y, this.facing < 0, 0.25 * fade);
    ctx.restore();
    ctx.restore();
    const w = 24;
    const x = Math.round(this.x - w / 2);
    const y = Math.round(this.y - 50 * this.size);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 1, y - 1, w + 2, 4);
    ctx.fillStyle = '#c43a44';
    ctx.fillRect(x, y, Math.round(w * clamp(this.hp / this.maxHp, 0, 1)), 2);
  }
}

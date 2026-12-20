// Paladin: LMB (hold) spins his mace round him, winding it up; letting go launches it (a tap: a short throw).
// RMB throws his round shield, which ricochets off walls and enemies, stuns, and comes back to him like a boomerang; E casts Fortify, a dome that halves
// all damage to everyone inside; F is a war shout (speed and overhealth for the team); Q is Earthshaker, a slam that
// crushes what the mace lands on and cracks the ground open in a fan, knocking down and suppressing (even bosses).
// Passive: every ability used raises a radiant shield that blocks the next hit.
// Upgrades: Power Throw (the shield) and Follow Me! (the dome moves with him and heals).

const REEL_TIME = 0.22;   // seconds for the launched mace's chain to pull it back in
const PALADIN_FX = {
  gold: '236, 212, 142',
  sparks: ['#f8f4e6', '#e6d498', '#ab9555'],
  trail: ['#f8f4e6', '#e6d498', '#ab9555', '#7c92b2'],
  trailGlow: ['#5a4a26', '#303e57'],
};

class Paladin extends Player {
  constructor(x, y) {
    super('paladin', x, y);
    const c = this.cfg;
    this.weapon = Sprites.weapons.sunMace;
    this.maxCooldowns = { primary: c.mace.cooldown, secondary: c.shield.cooldown, e: c.fortify.cooldown, f: c.shout.cooldown, dodge: this.dodgeCooldown };
    this.icons = { primary: 'MACE', secondary: 'SHIELD', e: 'FORTIFY', f: 'SHOUT', q: 'QUAKE' };
    this.recoil = 0;
    this.spin = null;       // the mace going round: { t (s held), a (its angle), turn (how far round this turn), lapped (been right round), hit, aim }
    this.mace = null;       // the launched mace (a Projectile), while it's out
    this.thrown = null;     // the thrown shield (a Projectile), while it's out
    this.dome = null;       // Fortify: { x, y, t (s left), life }
    this.reel = null;       // the launched mace's ball being pulled back in: { x, y (from where), t, bx, by (how far it's got), damage, radius, basic (its Forge tag), hit }
    this.swing = 0;         // the ball hanging from its chain: its angle off straight down, and how fast that's changing
    this.swingSpeed = 0;
    this.slam = null;       // Earthshaker under way: { t, aim, landed, front (the wave's dust) }
    this.radiant = false;   // the passive's shield is up
    this.radiantAge = 0;
  }

  // ---------- passive: radiant shield ----------

  raiseRadiant(world) {
    if (!this.radiant) this.radiantAge = 0;
    this.radiant = true;
    world.effects.burst(this.hx, this.hy - 4, { count: 10, colors: PALADIN_FX.sparks, speed: [20, 80], life: [0.25, 0.5], up: 30 });
  }

  passiveBlock(world) {
    if (!this.radiant) return false;
    this.radiant = false;
    this.invulnerable = CONFIG.player.hurtInvulnerability;
    world.effects.text(this.hx, this.hy - 34, 'BLOCKED!', { color: '#ffe680', size: 9, life: 0.9 });
    burstBarrier(world, 'paladin', this.x, this.y);
    Sound.play('radiantBlock');
    return true;
  }

  get passiveInfo() {
    return { name: 'RADIANT SHIELD', color: '#ffe680', ready: this.radiant, text: this.radiant ? 'NEXT HIT BLOCKED' : 'USE AN ABILITY' };
  }

  /** The barrier of light all round him while the shield is up (the blue spawn barrier is drawn instead while it's up). */
  drawPassive(ctx) {
    if (this.radiant && !this.dead && !(this.spawnShield > 0)) drawBarrierRising(ctx, 'paladin', this.x, this.y, this.animTime, this.radiantAge);
  }

  // ---------- LMB: mace spin and launch ----------

  /** How wound up the mace is, 0 to 1 (its cap). */
  get windUp() { return this.spin ? clamp(this.spin.t / this.cfg.mace.chargeTime, 0, 1) : 0; }

  /** The autopilots hold their attack down: they let go for a moment once it's fully wound up. */
  get lettingGo() { return !!this.spin && this.spin.t >= this.cfg.mace.chargeTime + 0.3; }

  /** The launched mace is still flying, or being reeled back in: he has nothing to swing until it's home. */
  get maceOut() { return !!(this.mace || this.reel); }

  slotHeld(slot) { return slot === 'primary' && !!this.spin; }

  handleMouse(world) {
    const m = Input.mouse;
    if ((m.left || m.leftPressed) && !this.spin && !this.maceOut && this.cooldowns.primary <= 0) {
      const back = this.aim + Math.PI;   // it swings up from behind him
      this.spin = { t: 0, a: back, turn: 0, hit: false, aim: this.aim };
    }
    if (m.rightPressed) this.tryAbility('secondary', world, () => this.secondary(world));
  }

  updateSpin(dt, world) {
    const s = this.spin;
    if (this.stunTime > 0) {   // knocked out of it
      this.spin = null;
      this.cooldowns.primary = this.cfg.mace.cooldown;
      return;
    }
    if (!Input.mouse.left) { this.primary(world); return; }
    const c = this.cfg.mace;
    const before = s.t;
    s.aim = this.aim;   // (a phone's aim is gone by the time the stick is let go)
    s.t += dt;
    if (before < c.chargeTime && s.t >= c.chargeTime) {
      world.effects.burst(this.hx, this.hy, { count: 14, colors: PALADIN_FX.sparks, speed: [60, 150], life: [0.2, 0.4] });
      Sound.play('pickup', 0.1);
    }
    const pace = lerp(1 / c.turnTime[0], 1 / c.turnTime[1], this.windUp);   // turns a second: faster and faster until it's wound up
    const step = TAU * pace * this.primaryRate * dt;
    this.sweep(step, world);
    s.a += step;
    s.turn += step;
    if (s.turn < TAU) return;
    // once round: each turn is a basic attack of its own
    s.turn -= TAU;
    s.lapped = true;
    this.basicAttacks = (this.basicAttacks || 0) + 1;
    Upgrades.basicAttack(this, world);
    if (s.hit) Upgrades.meleeHit(this, world);
    s.hit = false;
    Sound.play('maceSpin', 0.06);
  }

  /** Hits whatever the mace passes over as it turns `step` further: everything in reach once a turn. */
  sweep(step, world) {
    const c = this.cfg.mace;
    const s = this.spin;
    const range = c.radius * Upgrades.reach(this);
    const damage = c.damage * Upgrades.meleeScale(this);
    const was = world.basicHit;
    world.basicHit = { owner: this, n: this.basicAttacks || 0 };
    for (const t of world.getTargets()) {
      if (dist(this.pivotX, this.pivotY, t.hx, t.hy) > range + t.radius) continue;
      const a = angleTo(this.pivotX, this.pivotY, t.hx, t.hy);
      const ahead = (((a - s.a) % TAU) + TAU) % TAU;
      if (ahead >= step) continue;
      if (!world.damageTarget(t, damage, { angle: a, knockback: c.knockback })) continue;
      s.hit = true;
      world.effects.burst(t.hx, t.hy, { count: 6, colors: PALADIN_FX.sparks, speed: [60, 160], life: [0.12, 0.28], angle: s.a + Math.PI / 2, spread: 1.4 });
    }
    world.basicHit = was;
  }

  /** Lets the mace fly (through Forge.attack, like every basic attack): the longer it was wound up, the further, faster and harder. */
  primary(world) {
    const c = this.cfg.mace;
    const k = this.windUp;
    const a = this.spin ? this.spin.aim : this.aim;
    this.spin = null;
    this.cooldowns.primary = c.cooldown;
    this.recoil = 0.2;
    const speed = lerp(c.speed[0], c.speed[1], k);
    const range = lerp(c.range[0], c.range[1], k);
    this.mace = new Projectile({
      x: this.pivotX + Math.cos(a) * 16, y: this.pivotY + Math.sin(a) * 16,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      radius: 13, damage: lerp(c.launch[0], c.launch[1], k), life: range / speed, pierce: c.pierce, knockback: lerp(120, 320, k),
      sprite: Sprites.projectiles.sunMaceBall, scale: 1.2 + k * 0.3, spin: 8 + k * 6, glow: PALADIN_FX.gold, trail: PALADIN_FX.sparks,
      // the chain pays out behind it, and reels it back in when it stops
      aura: (ctx, p) => { const tip = this.weaponPoint(FLAIL_TIP); drawMaceChain(ctx, tip.x, tip.y, p.x, p.y, 3); },
      onHit: (p, w) => {
        this.reel = { x: p.x, y: p.y, t: 0, bx: p.x, by: p.y, damage: p.damage * c.returnDamage, radius: p.radius, basic: p.basic || null, hit: new Set() };
        w.effects.burst(p.x, p.y, { count: 8 + Math.round(k * 10), colors: PALADIN_FX.sparks, speed: [50, 170], life: [0.15, 0.35] });
      },
    });
    world.playerProjectiles.push(this.mace);
    if (k >= 1 && this === world.localPlayer) world.shake(2.5, 0.1);
    Sound.play('maceLaunch', 0.05);
  }

  /** The launched mace on its way home: it hits everyone it's dragged through, once each, pulling them after it. */
  updateReel(dt, world) {
    const r = this.reel;
    r.t += dt;
    const k = Math.min(1, r.t / REEL_TIME) ** 2;
    const x = lerp(r.x, this.pivotX, k);
    const y = lerp(r.y, this.pivotY, k);
    const angle = angleTo(r.x, r.y, this.pivotX, this.pivotY);
    const was = [world.basicHit, world.rangedHit];
    world.basicHit = r.basic;
    world.rangedHit = true;
    for (const t of world.getTargets()) {
      if (r.hit.has(t) || pointSegmentDistance(t.hx, t.hy, r.bx, r.by, x, y) > r.radius + t.radius) continue;
      r.hit.add(t);
      if (!world.damageTarget(t, r.damage, { angle, knockback: this.cfg.mace.returnKnockback })) continue;
      world.effects.burst(t.hx, t.hy, { count: 6, colors: PALADIN_FX.sparks, speed: [60, 160], life: [0.12, 0.28], angle, spread: 1.4 });
    }
    [world.basicHit, world.rangedHit] = was;
    r.bx = x;
    r.by = y;
  }

  /** The ball swings on its chain as he moves: a pendulum dragged along by its top. Looks only. */
  updateChain(dt) {
    if (this.reel && this.reel.t >= REEL_TIME) {
      this.reel = null;
      this.swingSpeed += this.facing * 7;   // it arrives with some swing left in it
    }
    const v = dt > 0 ? (this.x - (this.chainX ?? this.x)) / dt : 0;
    const pull = clamp(v - (this.chainV || 0), -220, 220);
    this.chainX = this.x;
    this.chainV = v;
    this.swingSpeed += -Math.sin(this.swing) * 70 * dt - this.swingSpeed * 2.6 * dt - pull * 0.022;
    this.swing = clamp(this.swing + this.swingSpeed * dt, -1.3, 1.3);
  }

  /** Where the ball is while it's neither going round him nor flying. */
  ballAt() {
    const tip = this.weaponPoint(FLAIL_TIP);
    const hang = { x: tip.x + Math.sin(this.swing) * 23, y: tip.y + Math.cos(this.swing) * 23 };
    if (this.reel) {
      const k = (this.reel.t / REEL_TIME) ** 2;
      return { x: lerp(this.reel.x, hang.x, k), y: lerp(this.reel.y, hang.y, k) };
    }
    if (!this.slam) return hang;
    // Earthshaker: flung up over his head, then whipped down at the end of its chain
    const c = this.cfg.ult;
    const up = clamp(this.slam.t / (c.windup * 0.4), 0, 1);
    const a = this.weaponAngle();
    const reach = lerp(20, 32, clamp((this.slam.t - c.windup * 0.75) / (c.windup * 0.25), 0, 1));
    return { x: lerp(hang.x, tip.x + Math.cos(a) * reach, up), y: lerp(hang.y, tip.y + Math.sin(a) * reach, up) };
  }

  /** A streak of light (or `img`) flying back to him from (x, y). Looks only. */
  homeFx(world, x, y, img) {
    world.effects.add(0.22, (ctx, t) => {
      const px = lerp(x, this.hx, t * t);
      const py = lerp(y, this.hy, t * t);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, px, py, 14, PALADIN_FX.gold, 0.9);
      PFX.star(ctx, px, py, 3, '#e6d498', '#ffffff', 2);
      ctx.restore();
      if (img) drawRotated(ctx, img, px, py, img.width / 2, img.height / 2, t * 12);
    });
  }

  // ---------- RMB: shield throw ----------

  secondary(world) {
    const c = this.cfg.shield;
    const u = Upgrades.has(this, 'powerThrow') ? UPGRADE_BY_ID.powerThrow : null;
    const speed = c.speed * (u ? u.speed : 1);
    const stun = c.stun + (u ? u.stun : 0);
    const a = this.aim;
    this.cooldowns.secondary = c.cooldown;
    this.recoil = 0.15;
    const struck = new Map();   // enemy -> when it was last hit: it can be hit again after c.again s
    let hits = c.hits + (u ? u.hits : 0);
    this.thrown = new Projectile({
      x: this.pivotX + Math.cos(a) * 14, y: this.pivotY + Math.sin(a) * 14,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      radius: 13, damage: c.damage, life: 8, pierce: Infinity, bounces: c.bounces + 1, knockback: c.knockback,
      sprite: Sprites.projectiles.sunShield, spin: 22, glow: PALADIN_FX.gold, trail: PALADIN_FX.sparks,
      homing: (p, dt, w) => {
        if (p.back) { this.flyHome(p, dt, w, speed * c.returnSpeed); return; }
        for (const [t, at] of struck) if (p.age - at > c.again) { p.hitSet.delete(t); struck.delete(t); }
        if (p.age > c.out || p.bounces <= 1) this.turnBack(p);
      },
      onStrike: (p, w, t) => {
        struck.set(t, p.age);
        if (!t.dead && !t.prop) t.stun?.(stun);
        this.clangFx(w, p.x, p.y);
        Sound.play('shieldRicochet', 0.05);
        if (!p.back && (--hits <= 0 || !this.ricochet(p, w, t, speed))) this.turnBack(p, true);
      },
      onHit: (p, w) => this.homeFx(w, p.x, p.y, p.sprite),
    });
    world.playerProjectiles.push(this.thrown);
    this.raiseRadiant(world);
    Sound.play('shieldThrow');
  }

  /** Off an enemy and on to the nearest one it hasn't just hit. False if there's nobody. */
  ricochet(p, world, hit, speed) {
    let best = null;
    let bestD = this.cfg.shield.seek;
    for (const t of world.getTargets()) {
      if (t === hit || t.dead || t.prop || p.hitSet.has(t)) continue;
      const d = dist(p.x, p.y, t.hx, t.hy);
      if (d < bestD) { bestD = d; best = t; }
    }
    if (!best) return false;
    const a = angleTo(p.x, p.y, best.hx, best.hy);
    p.vx = Math.cos(a) * speed;
    p.vy = Math.sin(a) * speed;
    return true;
  }

  /** The boomerang's way home: it can hit everyone once more, whatever it struck going out. */
  turnBack(p, rebound = false) {
    p.back = 0.001;   // seconds it has been on its way back
    p.ghost = true;
    if (rebound) {   // off the last one it struck: sent back his way, a little wide so that it arcs in
      const v = Math.hypot(p.vx, p.vy);
      const a = angleTo(p.x, p.y, this.pivotX, this.pivotY) + 0.4;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v;
    }
    const last = [...p.hitSet].pop();
    p.hitSet.clear();
    if (last) p.hitSet.add(last);   // (but not the one it's bouncing off right now)
  }

  /** Curves round towards him, tighter and tighter so that it can't circle him, until he catches it. */
  flyHome(p, dt, world, speed) {
    p.back += dt;
    const d = dist(p.x, p.y, this.pivotX, this.pivotY);
    if (d < Math.max(18, speed * dt)) {
      p.dead = true;
      world.effects.burst(this.pivotX, this.pivotY, { count: 10, colors: PALADIN_FX.sparks, speed: [40, 130], life: [0.15, 0.3] });
      Sound.play('shieldCatch', 0.05);
      return;
    }
    const now = Math.atan2(p.vy, p.vx);
    const turn = (6 + p.back * 22) * dt;
    const a = now + clamp(angleDiff(now, angleTo(p.x, p.y, this.pivotX, this.pivotY)), -turn, turn);
    p.vx = Math.cos(a) * speed;
    p.vy = Math.sin(a) * speed;
  }

  clangFx(world, x, y) {
    world.effects.burst(x, y, { count: 12, colors: PALADIN_FX.sparks, speed: [80, 200], life: [0.15, 0.35] });
    world.effects.add(0.2, (ctx, t) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 - t;
      PFX.ring(ctx, x, y, 8 + t * 18, 8 + t * 18, '#e6d498', 2, { thick: 2 });
      ctx.restore();
    });
  }

  // ---------- E: fortify ----------

  abilityE(world) {
    const c = this.cfg.fortify;
    this.cooldowns.e = c.cooldown;
    this.dome = { x: this.x, y: this.y, t: c.duration, life: c.duration };
    this.raiseRadiant(world);
    world.effects.text(this.hx, this.hy - 40, 'FORTIFY', { color: '#a6b6cc', size: 8 });
    world.effects.burst(this.x, this.y, { count: 26, colors: ['#ffffff', '#e6d498', '#7c92b2'], speed: [80, 220], life: [0.3, 0.6], up: 30 });
    Sound.play('fortify');
  }

  /** True if (x, y) on the floor is inside his dome. */
  shelters(x, y) {
    const d = this.dome;
    if (!d || this.dead) return false;
    const r = this.cfg.fortify.radius;
    return Math.hypot(x - d.x, (y - d.y) / PALADIN_DOME_SY) <= r;
  }

  updateDome(dt, world) {
    const d = this.dome;
    d.t -= dt;
    if (d.t <= 0) { this.dome = null; return; }
    if (!Upgrades.has(this, 'followMe')) return;
    // Follow Me!: it goes where he goes, and everyone inside slowly heals
    d.x = this.x;
    d.y = this.y;
    for (const a of [...world.heroes, ...mercenaries(world)]) {
      if (!this.shelters(a.x, a.y)) continue;
      a.heal(UPGRADE_BY_ID.followMe.heal * dt, world, true);
      if (a.hp < a.maxHp && vrand(0, 1) < dt * 4) healCross(world, a.x + vrand(-10, 10), a.y - vrand(6, 26));
    }
  }

  // ---------- F: war shout ----------

  abilityF(world) {
    const c = this.cfg.shout;
    this.cooldowns.f = c.cooldown;
    this.raiseRadiant(world);
    const { x, y } = this;
    for (const a of world.heroes) {
      if (a !== this && dist(a.x, a.y, x, y) > c.radius) continue;
      a.buffs.shout = a.buffMax.shout = CONFIG.buffs.shout.duration;
      a.overHp = { hp: c.overhealth, hold: c.hold, decay: c.decay };
      world.effects.text(a.hx, a.hy - 30, `+${c.overhealth} OVERHEALTH`, { color: '#ffe680', size: 7, life: 1 });
      world.effects.burst(a.hx, a.hy, { count: 14, colors: ['#ffffff', '#e6d498', '#7c92b2'], speed: [30, 110], life: [0.3, 0.6], up: 50 });
    }
    world.effects.text(this.hx, this.hy - 44, 'FOR THE LIGHT!', { color: '#ffffff', size: 9, life: 1.1 });
    world.effects.add(0.55, (ctx, t) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const k = clamp(t * 1.5 - i * 0.18, 0, 1);
        if (k <= 0 || k >= 1) continue;
        ctx.globalAlpha = 1 - k;
        PFX.ring(ctx, x, y - 4, c.radius * k, c.radius * k, i === 1 ? '#7c92b2' : '#e6d498', 2, { thick: 2, dash: [8, 2], spin: i });
      }
      ctx.restore();
    }, true);
    if (this === world.localPlayer) world.shake(3, 0.2);
    Sound.play('warShout');
  }

  // ---------- Q: earthshaker ----------

  ultimate(world) {
    this.spin = null;
    this.slam = { t: 0, aim: this.aim, landed: false };
    this.busy = this.cfg.ult.windup + this.cfg.ult.recover;
    this.facing = Math.cos(this.aim) >= 0 ? 1 : -1;
    this.raiseRadiant(world);
    Sound.play('worldCutterCharge');
  }

  updateSlam(dt, world) {
    const c = this.cfg.ult;
    const s = this.slam;
    s.t += dt;
    this.busy = Math.max(this.busy, 0.05);
    if (!s.landed && s.t >= c.windup) { s.landed = true; this.quake(world, s.aim); }
    if (s.front) this.updateFront(world, s.t - c.windup);
    if (s.t >= c.windup + c.recover) this.slam = null;
  }

  quake(world, aim) {
    const c = this.cfg.ult;
    const { x, y } = this;
    const mx = x + Math.cos(aim) * c.reach;
    const my = y + Math.sin(aim) * c.reach;
    const half = (c.arcDegrees * DEG) / 2;
    for (const t of world.getTargets()) {
      const direct = dist(mx, my, t.hx, t.hy) <= c.maceRadius + t.radius || dist(mx, my, t.x, t.y) <= c.maceRadius;
      if (!direct) {
        const d = dist(x, y, t.x, t.y);
        const r = t.radius || 0;
        if (d > c.range + r) continue;
        // (a wide body counts as soon as its edge is over the cracks)
        if (d > r && Math.abs(angleDiff(aim, angleTo(x, y, t.x, t.y))) > half + Math.asin(Math.min(1, r / d))) continue;
      }
      world.damageTarget(t, direct ? c.direct : c.damage, { angle: aim, knockback: direct ? 60 : 160, fromUlt: true, sound: direct ? 'crit' : 'hit', color: direct ? '#ffe680' : '#ffffff' });
      if (!t.dead) world.suppress(t, c.suppress);
    }
    this.quakeFx(world, x, y, mx, my, aim, half);
  }

  /** The floor shattering in a fan, in a wave racing out from the mace (js/gfx/heroes/earthshaker.js). Looks only. */
  quakeFx(world, x, y, mx, my, aim, half) {
    const c = this.cfg.ult;
    const open = (px, py) => !world.dungeon.blocksShotAt(px, py);
    const q = buildQuake(x, y, mx, my, aim, half, c.range, open);
    world.effects.add(QUAKE.life, (ctx, t) => drawQuakeGround(ctx, q, x, y, aim, c.range, t * QUAKE.life), true);
    const up = 1.8;   // s until the last of it is down again
    world.effects.add(up, (ctx, t) => drawQuakeDebris(ctx, q, x, y, aim, half, c.range, t * up));
    world.effects.add(0.4, (ctx, t) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= 1 - t;
      PFX.glow(ctx, mx, my - 4, c.maceRadius * (0.8 + t), PALADIN_FX.gold, 1.2);
      PFX.ring(ctx, mx, my, c.maceRadius * (0.4 + t), c.maceRadius * 0.6 * (0.4 + t), '#ffffff', 2, { thick: 3 });
      ctx.restore();
    });
    world.effects.burst(mx, my, { count: 34, colors: ['#e6d498', '#ffffff', ...QUAKE.stone.slice(1, 4)], speed: [90, 300], life: [0.3, 0.7], up: 90, gravity: 320, size: [2, 5] });
    this.slam.front = { x, y, aim, half, open, done: 0 };
    world.shake(13, 0.6);
    Sound.play('earthshaker');
  }

  /** Dust and grit thrown up along the front of the wave as it runs out. Looks only. */
  updateFront(world, secs) {
    const f = this.slam.front;
    const steps = 6;
    while (f.done < steps && secs >= (f.done / steps) * QUAKE.wave) {
      f.done++;
      const d = (this.cfg.ult.range * f.done) / steps;
      const n = 1 + Math.ceil(f.done / 2);
      for (let i = 0; i < n; i++) {
        const a = f.aim + (((i + vrand(0.2, 0.8)) / n) * 2 - 1) * f.half;
        const x = f.x + Math.cos(a) * d;
        const y = f.y + Math.sin(a) * d;
        if (!f.open(x, y)) continue;
        world.effects.smoke(x, y, { count: 3, radius: 15, life: 0.8, rise: 16, colors: ['#3a3028', '#6a5a48', '#9a8a72'] });
        world.effects.burst(x, y, { count: 6, colors: ['#e6d498', ...QUAKE.stone.slice(1, 4)], speed: [40, 150], life: [0.3, 0.6], up: 110, gravity: 380, size: [2, 4], angle: f.aim, spread: 2 });
      }
    }
  }

  // ---------- update ----------

  updateAbility(dt, world) {
    this.recoil -= dt;
    this.radiantAge += dt;
    if (this.thrown && !world.playerProjectiles.includes(this.thrown)) this.thrown = null;   // caught, or cleared away with the room
    if (this.mace && !world.playerProjectiles.includes(this.mace)) this.mace = null;
    if (this.reel) this.updateReel(dt, world);
    this.updateChain(dt);
    if (this.slam) this.updateSlam(dt, world);
    if (this.spin) this.updateSpin(dt, world);
    if (this.dome) this.updateDome(dt, world);
  }

  revive(...args) {
    this.spin = this.slam = this.dome = this.reel = null;
    super.revive(...args);
  }

  abilityPreview(slot) {
    if (slot === 'secondary') return { lane: { x: this.pivotX, y: this.pivotY, angle: this.aim, length: 260, width: 24, arrow: true }, rgb: PALADIN_FX.gold };
    if (slot === 'e') return { circle: { x: this.x, y: this.y, r: this.cfg.fortify.radius, sy: PALADIN_DOME_SY, self: true }, rgb: '166, 182, 204' };
    if (slot === 'f') return { circle: { x: this.x, y: this.y, r: this.cfg.shout.radius, self: true }, rgb: PALADIN_FX.gold };
    if (slot === 'q') return { cone: { x: this.x, y: this.y, angle: this.aim, arc: this.cfg.ult.arcDegrees * DEG, range: this.cfg.ult.range }, rgb: PALADIN_FX.gold };
    return null;
  }

  // ---------- drawing ----------

  /** Without the shield on his arm while it's out; swinging the mace, without that arm too (drawSwingArm draws it). */
  currentFrame() {
    const bare = !!this.thrown && !this.thrown.dead;
    if (this.spin && !this.seat) return paladinSwingFrame(this.moving && !this.riding, this.animTime, Math.round(Math.cos(this.spin.a) * this.facing * 2), bare);
    return bare ? this.bodyFrame(this.frames.bare) : super.currentFrame();
  }

  heldAngle() {
    // the handle follows the ball while that's out on its chain
    const out = this.mace && !this.mace.dead ? this.mace : this.reel;
    if (out && !this.slam) {
      const a = angleTo(this.x + this.facing * this.hold.hand[0], this.y + this.hold.hand[1], out.x, out.y);
      return this.facing < 0 ? Math.PI - a : a;
    }
    if (!this.slam) return super.heldAngle();
    const c = this.cfg.ult;
    const t = this.slam.t;
    if (t < c.windup * 0.75) return lerp(this.hold.rest, -2.5, Math.min(1, t / (c.windup * 0.5)));   // hauled up over his head
    return lerp(-2.5, 0.75, clamp((t - c.windup * 0.75) / (c.windup * 0.25), 0, 1));                  // and brought down
  }

  get shieldAtSide() { return !this.thrown || !!this.thrown.dead; }

  /** The ball on its chain. */
  get weaponSpot() {
    if (this.spin || (this.mace && !this.mace.dead)) return null;
    const ball = this.ballAt();
    return { x: (ball.x - this.x) * this.facing, y: ball.y - this.y, a: 0 };
  }

  drawWeapon(ctx) {
    if (this.spin) return;
    if (!this.mace || this.mace.dead) {
      const ball = this.ballAt();
      const tip = this.weaponPoint(FLAIL_TIP);
      const power = this.slam ? clamp(this.slam.t / this.cfg.ult.windup, 0, 1) : 0;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, ball.x, ball.y, 13 + power * 16, PALADIN_FX.gold, 0.35 + power * 0.7);
      ctx.restore();
      drawMaceChain(ctx, tip.x, tip.y, ball.x, ball.y);
      const img = Sprites.projectiles.sunMaceBall;
      drawRotated(ctx, img, ball.x, ball.y, img.width / 2, img.height / 2, angleTo(tip.x, tip.y, ball.x, ball.y) - Math.PI / 2);
    }
    super.drawWeapon(ctx);
  }

  /**
   * Swinging: his arm cranks the handle round in front of his shoulder, the ball whirling after it. The mace is behind
   * him while it passes his back, in front otherwise; the arm is always in front. He leans away from the ball's pull.
   */
  drawFrame(ctx, frame, anchor, alpha = 1, flip = this.facing < 0) {
    if (!this.spin || this.seat) return super.drawFrame(ctx, frame, anchor, alpha, flip);
    const behind = Math.sin(this.spin.a) < 0;
    const lean = -Math.round(Math.cos(this.spin.a) * 1.4);
    if (behind) this.drawSpin(ctx, alpha, lean);
    ctx.save();
    ctx.translate(lean, 0);
    super.drawFrame(ctx, frame, anchor, alpha, flip);
    ctx.restore();
    if (!behind) this.drawSpin(ctx, alpha, lean);
    this.drawSwingArm(ctx, alpha, lean);
  }

  /** Where his fist is as he swings, from his feet, as it looks facing right: a small circle, a little ahead of the ball. */
  swingFist() {
    const a = this.spin.a + 0.35;
    return { x: 11 + Math.cos(a) * this.facing * 8, y: -24 + this.bob + Math.sin(a) * 9 };
  }

  drawSwingArm(ctx, alpha, lean) {
    const fist = this.swingFist();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(this.x) + lean, Math.round(this.y));
    if (this.facing < 0) ctx.scale(-1, 1);
    drawPaladinArm(ctx, 8, -24 + this.bob, fist.x, fist.y);
    ctx.restore();
  }

  drawSpin(ctx, alpha, lean) {
    const s = this.spin;
    const r = this.cfg.mace.radius * Upgrades.reach(this);
    const x = this.pivotX;
    const y = this.pivotY;
    const k = this.windUp;
    const tail = Math.min(s.turn + (s.lapped ? TAU : 0), 1.5 + k * 1.6);
    ctx.save();
    ctx.globalAlpha = alpha * 0.5;
    ctx.globalCompositeOperation = 'lighter';
    if (tail > 0.1) PFX.slash(ctx, x, y, r, s.a - tail, s.a, 20, PALADIN_FX.trailGlow, 2, true);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha * (0.55 + k * 0.35);
    if (tail > 0.1) PFX.slash(ctx, x, y, r, s.a - tail, s.a, 6 + k * 5, PALADIN_FX.trail, 2, true);
    // the ball is flung out to the end of its chain as he starts; the handle leads it round, the chain bowed out behind
    const out = lerp(26, r - 8, clamp(s.t / 0.1, 0, 1));
    const bx = x + Math.cos(s.a) * out;
    const by = y + Math.sin(s.a) * out;
    const fist = this.swingFist();
    const fx = this.x + lean + this.facing * fist.x;
    const fy = this.y + fist.y;
    const a = angleTo(fx, fy, bx, by) + 0.45;
    const h = this.weapon;
    for (const [back, fade] of [[0.6, 0.16], [0.3, 0.32]]) {   // the handle's blur
      ctx.globalAlpha = alpha * fade;
      drawRotated(ctx, h.img, fx, fy, h.pivotX, h.pivotY, a - back);
    }
    ctx.globalAlpha = alpha;
    drawMaceChain(ctx, fx + Math.cos(a) * FLAIL_TIP, fy + Math.sin(a) * FLAIL_TIP, bx, by, 0, -4);
    drawRotated(ctx, h.img, fx, fy, h.pivotX, h.pivotY, a);
    const ball = Sprites.projectiles.sunMaceBall;
    drawRotated(ctx, ball, bx, by, ball.width / 2, ball.height / 2, s.a);
    ctx.restore();
  }

  /** The floor under the dome, and the wind-up ring at his feet (bright and steady once it's at its cap). */
  drawGroundExtras(ctx) {
    if (this.spin && this.spin.t > 0.12) {
      const k = this.windUp;
      PFX.ring(ctx, this.x, this.y + 4, 22, 10, 'rgba(20, 14, 24, 0.6)', 2, { thick: 2 });
      PFX.ring(ctx, this.x, this.y + 4, 22, 10, k >= 1 && Math.floor(this.animTime * 10) % 2 ? '#ffffff' : '#d9c281', 2, { from: -Math.PI / 2, to: -Math.PI / 2 + TAU * k, thick: 2 });
    }
    if (!this.dome) return;
    const { x, y } = this.dome;
    const r = this.domeSize;
    ctx.save();
    ctx.globalAlpha = this.domeFade;
    PFX.disc(ctx, x, y, r, r * PALADIN_DOME_SY, 'rgba(104, 126, 160, 0.16)', 3);
    PFX.ring(ctx, x, y, r, r * PALADIN_DOME_SY, '#e6d498', 2, { thick: 2 });
    PFX.ring(ctx, x, y, r * 0.86, r * 0.86 * PALADIN_DOME_SY, 'rgba(166, 182, 204, 0.8)', 2, { dash: [5, 4], spin: this.animTime * 0.7 });
    // the sun laid out on the floor: eight rays turning slowly
    for (let i = 0; i < 8; i++) {
      const a = this.animTime * 0.35 + (i * TAU) / 8;
      const [c, s] = [Math.cos(a), Math.sin(a) * PALADIN_DOME_SY];
      PFX.line(ctx, x + c * r * 0.3, y + s * r * 0.3, x + c * r * (i % 2 ? 0.55 : 0.76), y + s * r * (i % 2 ? 0.55 : 0.76), 'rgba(226, 210, 156, 0.55)', 2);
    }
    ctx.restore();
  }

  get domeSize() { return this.cfg.fortify.radius * (1 - (1 - clamp((this.dome.life - this.dome.t) / 0.2, 0, 1)) ** 2); }
  get domeFade() { return clamp(this.dome.t / 0.35, 0, 1); }

  /** The dome itself, over him: panes of light arching up from the ring. */
  drawExtras(ctx) {
    if (!this.dome) return;
    const { x, y } = this.dome;
    const r = this.domeSize;
    const h = r * 0.95;
    const t = this.animTime;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = this.domeFade * 0.11;
    ctx.fillStyle = '#7c92b2';
    ctx.beginPath();
    ctx.ellipse(x, y, r, h, 0, Math.PI, TAU);
    ctx.ellipse(x, y, r, r * PALADIN_DOME_SY, 0, 0, Math.PI);
    ctx.fill();
    ctx.globalAlpha = this.domeFade * 0.75;
    PFX.ring(ctx, x, y, r, h, '#e6d498', 2, { from: Math.PI, to: TAU });
    ctx.globalAlpha = this.domeFade * 0.3;
    for (const k of [0.35, 0.72]) PFX.ring(ctx, x, y, r * k, h, '#a6b6cc', 2, { from: Math.PI, to: TAU });
    PFX.ring(ctx, x, y - h * 0.55, r * 0.83, r * 0.2, '#a6b6cc', 2, { from: 0, to: Math.PI });
    // a glint sliding over it
    const g = Math.PI + ((t * 0.6) % 1) * Math.PI;
    ctx.globalAlpha = this.domeFade;
    PFX.star(ctx, x + Math.cos(g) * r, y + Math.sin(g) * h, 3, '#e6d498', '#ffffff', 2);
    ctx.restore();
  }
}

const PALADIN_DOME_SY = 0.7;   // the dome's footprint is squashed vertically (floor perspective)

/** How much of any damage reaches someone standing at (x, y): less inside a Paladin's Fortify (two don't add up). */
function fortifyScale(world, x, y) {
  let k = 1;
  for (const p of world?.players || []) if (p.dome && p.shelters?.(x, y)) k = Math.min(k, 1 - p.cfg.fortify.reduction);
  return k;
}

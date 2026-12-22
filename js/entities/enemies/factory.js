// Robot Factory enemies (dungeon runs): war robots still rolling off a line no one runs any more. Bodies are
// drawn in js/gfx/enemies/factory.js; their weapons, the wall's shield, the pounder's gauntlets, beams, bolts
// and gas are drawn here. Uses the other themes' helpers (kite, enemyShot, enemyBlast, hitAround, groundZone,
// holdWeapon, stageDamage, castBeam, hitLine, setAlight).
//
// Lasers and electricity are red and white, to sit with the factory's steel and warning lights; poison gas
// stays green so it reads at a glance.

const FACT_GIBS = ['#3a3e46', '#8a909a', '#ff2828'];
const FACT_SPARKS = ['#ffffff', '#ffb0a0', '#ff3a2a'];
const FACT_GAS_COLORS = ['#2a4a1a', '#4a7a2a', '#7ab84a', '#a8e070'];

/** A red tracer round (the guns' bullets), sparking where it stops. */
/** A robot struck: a spray of sparks off its plating (a few, and not on every hit of a fast stream). */
function robotHitFx(e, world) {
  if (world.time - (e.lastSparkAt || -9) < 0.07) return;
  e.lastSparkAt = world.time;
  world.effects.burst(e.hx + vrand(-6, 6), e.hy + vrand(-8, 4), { count: 4, colors: FACT_SPARKS, speed: [60, 160], life: [0.08, 0.2], up: 30, gravity: 300, size: [1, 2] });
}

/**
 * A robot's wear as it's beaten down: under half health it spits sparks now and then; under a quarter it smokes and
 * its sparks come faster. (Not while Stealth is cloaked.)
 */
function robotWear(e, dt, world) {
  if (e.dead || e.cloaked || !e.maxHp) return;
  const k = e.hp / e.maxHp;
  if (k > 0.5) return;
  const top = e.hy - (e.hitOffY || 20) * 0.6;
  const w = (e.hw || e.radius || 12) * 0.8;
  if (vrand(0, 1) < dt * (k < 0.25 ? 5 : 1.5)) {
    world.effects.burst(e.x + vrand(-w, w), top + vrand(0, 10), { count: 3, colors: FACT_SPARKS, speed: [40, 120], life: [0.08, 0.2], up: 40, gravity: 300, size: [1, 2] });
  }
  if (k < 0.25 && vrand(0, 1) < dt * 4) {
    world.effects.smoke(e.x + vrand(-w, w), top, { count: 1, radius: 5, life: 0.8, rise: 24, colors: ['#2a2c30', '#4a4e56', '#6a6e76'] });
  }
}

function factShot(world, x, y, angle, speed, opts) {
  enemyShot(world, x, y, angle, speed, {
    radius: 4, sprite: Sprites.projectiles.tracer, glow: FACT_RED, trail: ['#ff6a5a', '#c81612'],
    onHit: (pr, w) => w.effects.burst(pr.x, pr.y, { count: 6, colors: FACT_SPARKS, speed: [40, 130], life: [0.1, 0.25] }),
    ...opts,
  });
}

/** A red laser flashing along a line (visual only): a white core inside red light, fading. */
function redBeamFx(world, x1, y1, x2, y2, width, life = 0.25) {
  const angle = angleTo(x1, y1, x2, y2);
  const len = dist(x1, y1, x2, y2);
  world.effects.add(life, (ctx, t) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - t;
    PFX.beam(ctx, x1, y1, angle, len, width * (1.4 - t * 0.6), ['#5a0606', '#c81612', '#ff4a3a', '#ffffff'], 2, false);
    PFX.glow(ctx, x2, y2, 14, FACT_RED, 0.8 * (1 - t));
    ctx.restore();
  });
  world.effects.burst(x2, y2, { count: 8, colors: FACT_SPARKS, speed: [40, 140], life: [0.15, 0.35] });
}

/** A live red laser drawn this frame (beams that sweep or hold): a white core in red, a glow where it ends. */
function drawRedBeam(ctx, x1, y1, x2, y2, width, alpha = 1) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  PFX.beam(ctx, x1, y1, angleTo(x1, y1, x2, y2), dist(x1, y1, x2, y2), width, ['#5a0606', '#c81612', '#ff4a3a', '#ffffff'], 2, false);
  PFX.glow(ctx, x2, y2, width + 6, FACT_RED, 0.7 * alpha);
  PFX.glow(ctx, x1, y1, width + 4, FACT_RED, 0.8 * alpha);
  ctx.restore();
}

/** A crackling bolt of electricity from (x1, y1) to (x2, y2) (visual only): jagged, red round a white core. */
function boltFx(world, x1, y1, x2, y2, life = 0.3, jitter = 14) {
  const paths = [zigzag(x1, y1, x2, y2, jitter, 16), zigzag(x1, y1, x2, y2, jitter * 0.6, 12)];
  world.effects.add(life, (ctx, t) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - t;
    PFX.path(ctx, paths[0], '#ff3a2a', 2);
    PFX.path(ctx, paths[1], '#ffffff', 2);
    PFX.glow(ctx, x2, y2, 18, FACT_RED, 0.9 * (1 - t));
    ctx.restore();
  });
  world.effects.burst(x2, y2, { count: 12, colors: FACT_SPARKS, speed: [60, 180], life: [0.15, 0.35] });
}

/** A rolling cloud of poison gas (k: fade 0-1, secs: its age): green puffs churning round the middle. */
function drawGasCloud(ctx, x, y, r, k, secs, seed = 0) {
  ctx.save();
  ctx.globalAlpha = 0.28 * k;
  PFX.disc(ctx, x, y, r, r * 0.55, '#3a6a1e');
  ctx.globalAlpha = 0.55 * k;
  for (let i = 0; i < 6; i++) {
    const a = secs * 0.6 + i * 1.05 + seed;
    const d = r * (0.25 + (i % 3) * 0.2);
    PFX.smokeBlob(ctx, x + Math.cos(a) * d, y - 6 + Math.sin(a) * d * 0.5, r * 0.38, FACT_GAS_COLORS, secs * 2 + i, i + seed, 0.8);
  }
  ctx.globalAlpha = 0.7 * k;
  PFX.ring(ctx, x, y, r, r * 0.55, '#a8e070', 2, { dash: [3, 4], spin: secs * 0.4 });
  ctx.restore();
}

/** A cloud of poison gas left at (x, y): whoever stands in it is poisoned. */
function gasCloud(world, x, y, r, life, c) {
  const dps = stageDamage(world, c.poisonDps);
  const seed = x * 0.013;
  groundZone(world, {
    x, y, r, life, every: 0.4,
    tick: (w, px, py, pr) => {
      for (const a of w.heroes) if (!a.dead && dist(a.x, a.y, px, py) < pr + a.radius * 0.4) a.poison?.(dps, c.poisonTime, w);
    },
    draw: (ctx, px, py, pr, t) => {
      const k = t < 0.06 ? t / 0.06 : t < 0.9 ? 1 : (1 - t) / 0.1;
      drawGasCloud(ctx, px, py, pr * (0.6 + Math.min(1, t * 12) * 0.4), k, t * life, seed);
    },
    light: { r: r * 1.8, rgb: FACT_GAS, s: 0.4 },
  });
}

// ---------------------------------------------------------------

/** Robo guard: fragile, but its molten spear stabs hard and sets you on fire. */
class RoboGuard extends Enemy {
  constructor(x, y) {
    super('roboGuard', x, y);
    this.attackAngle = 0;
    this.gibColors = FACT_GIBS;
  }

  think(dt, world) {
    const c = this.cfg;
    const p = this.target(world);
    switch (this.state) {
      case 'chase':
        if (p.dead) return;
        this.moveToward(world, p.x, p.y, this.speed, dt);
        this.attackAngle = angleTo(this.x, this.y, p.x, p.y);
        if (this.attackCooldown <= 0 && this.distanceTo(p) < c.attackRange) {
          this.setState('windup');
          this.faceToward(p.x);
          Sound.play('windup');
        }
        break;
      case 'windup':
        if (this.stateTime < c.windup * 0.6 && !p.dead) { this.attackAngle = angleTo(this.x, this.y, p.x, p.y); this.faceToward(p.x); }
        if (this.stateTime >= c.windup) {
          const end = castBeam(world, this.hx, this.hy, this.attackAngle, c.thrustReach);
          hitLine(world, this.hx, this.hy, end, c.thrustWidth, c.damage, { onHit: (a) => setAlight(world, a, c) });
          world.effects.burst(end.x, end.y, { count: 8, colors: ['#ffe0a0', '#ff8a3a', '#ff3a2a'], speed: [40, 120], life: [0.15, 0.3] });
          Sound.play('swordStab');
          this.setState('recover');
        }
        break;
      case 'recover':
        if (this.stateTime >= c.recovery) { this.setState('chase'); this.attackCooldown = c.cooldown + rand(0, 0.4); }
        break;
    }
  }

  drawTelegraph(ctx) {
    if (this.state !== 'windup') return;
    const a = this.attackAngle;
    const r = this.cfg.thrustReach;
    Telegraph.line(ctx, this.x, this.y, this.x + Math.cos(a) * r, this.y + Math.sin(a) * r, this.cfg.thrustWidth, this.stateTime / this.cfg.windup);
  }

  draw(ctx) {
    const a = this.attackAngle;
    // drawn back as it winds up, lunging out on the stab
    const reach = this.state === 'windup' ? -6 * Math.min(1, this.stateTime / 0.2) : this.state === 'recover' ? 20 * Math.max(0, 1 - this.stateTime / 0.25) : 0;
    const w = Sprites.weapons.moltenSpear;
    const behind = Math.sin(a) < -0.4;
    const spear = () => {
      ctx.globalAlpha = this.spawnAlpha;
      drawRotated(ctx, w.img, this.hx + Math.cos(a) * (6 + reach), this.hy + 4 + Math.sin(a) * (4 + reach * 0.7), w.pivotX, w.pivotY, a, Math.cos(a) < 0);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, this.hx + Math.cos(a) * (50 + reach), this.hy + 4 + Math.sin(a) * (44 + reach), 9, FACT_HOT, 0.6 * this.spawnAlpha);
      ctx.restore();
      ctx.globalAlpha = 1;
    };
    if (behind) spear();
    this.drawFrame(ctx, this.currentFrame(), this.anchor, this.spawnAlpha);
    if (!behind) spear();
    this.drawHealthBar(ctx);
  }
}

/** Robo gunner: fragile, keeps its distance, and lines up long, hard-hitting sniper shots. */
class RoboGunner extends Enemy {
  constructor(x, y) {
    super('roboGunner', x, y);
    this.aim = 0;
    this.gibColors = FACT_GIBS;
  }

  update(dt, world) {
    super.update(dt, world);
    if (this.state === 'windup') this.aimEnd = world.dungeon.raycast(this.hx, this.hy, this.aim, 1100);
  }

  think(dt, world) {
    const c = this.cfg;
    const p = this.target(world);
    if (p.dead) return;
    switch (this.state) {
      case 'chase':
        kite(this, world, p, dt);
        this.aim = angleTo(this.hx, this.hy, p.hx, p.hy);
        if (this.attackCooldown <= 0 && this.distanceTo(p) < c.preferredMax + 160) { this.setState('windup'); Sound.play('aim', 0.1); }
        break;
      case 'windup':
        if (this.stateTime < c.windup - c.aimLockAt) { this.aim = angleTo(this.hx, this.hy, p.hx, p.hy); this.faceToward(p.x); }
        if (this.stateTime >= c.windup) {
          factShot(world, this.hx + Math.cos(this.aim) * 30, this.hy + Math.sin(this.aim) * 24, this.aim, c.bulletSpeed, {
            radius: 5, damage: c.damage, life: 2, sprite: Sprites.projectiles.sniperRound,
          });
          world.effects.burst(this.hx + Math.cos(this.aim) * 34, this.hy + Math.sin(this.aim) * 26, { count: 8, colors: FACT_SPARKS, speed: [60, 160], life: [0.1, 0.2] });
          Sound.play('musket', 0.1);
          this.setState('recover');
        }
        break;
      case 'recover':
        if (this.stateTime >= 0.4) { this.setState('chase'); this.attackCooldown = c.cooldown + rand(0, 0.6); }
        break;
    }
  }

  drawTelegraph(ctx) {
    if (this.state !== 'windup') return;
    const end = this.aimEnd || { x: this.hx, y: this.hy };
    // a thin red sight line, flickering just before the shot
    Telegraph.line(ctx, this.hx, this.hy, end.x, end.y, 3, this.stateTime / this.cfg.windup);
  }

  draw(ctx) {
    const behind = Math.sin(this.aim) < -0.4;
    const kick = this.state === 'recover' ? -5 * Math.max(0, 1 - this.stateTime / 0.15) : 0;
    const gun = () => {
      ctx.globalAlpha = this.spawnAlpha;
      const w = Sprites.weapons.sniperRifle;
      drawRotated(ctx, w.img, this.hx + Math.cos(this.aim) * (6 + kick), this.hy + 4 + Math.sin(this.aim) * (4 + kick), w.pivotX, w.pivotY, this.aim, Math.cos(this.aim) < 0);
      ctx.globalAlpha = 1;
    };
    if (behind) gun();
    this.drawFrame(ctx, this.currentFrame(), this.anchor, this.spawnAlpha);
    if (!behind) gun();
    this.drawHealthBar(ctx);
  }
}

/**
 * Robo wall: never attacks, but walks into you (contact damage) behind a slab of steel that soaks every hit
 * straight on (shots into its face, swings from in front). Lobbed and ground attacks and blasts go round it;
 * so do hits from the side or behind. Its shield turns slowly to face you, and breaks once it's soaked enough.
 */
class RoboWall extends Enemy {
  constructor(x, y) {
    super('roboWall', x, y);
    this.guard = 0;
    this.plateHp = this.cfg.shieldHp;
    this.hw = 13;
    this.barOffset = 52;
    this.gibColors = FACT_GIBS;
  }

  /** Whether a hit right now meets the shield (see the class comment). */
  blocks(world) {
    if (this.plateHp <= 0) return false;
    const half = (this.cfg.shieldArcDegrees * DEG) / 2;
    const shot = world.shotHit;
    if (shot) {
      // a shot flying into the shield's face (against the way it faces)
      return Math.abs(angleDiff(Math.atan2(-shot.vy, -shot.vx), this.guard)) <= half;
    }
    if (world.rangedHit) return false;   // blasts, lobs, burns: round or over it
    const a = world.actor;
    if (!a || dist(a.x, a.y, this.x, this.y) > this.cfg.meleeReach) return false;   // far off: something on the floor
    return Math.abs(angleDiff(angleTo(this.x, this.y, a.x, a.y), this.guard)) <= half;
  }

  takeDamage(amount, world) {
    if (this.dead) return false;
    if (!this.blocks(world)) return super.takeDamage(amount, world);
    this.plateHp -= amount;
    this.shieldFlash = 0.1;
    const sx = this.x + Math.cos(this.guard) * 16;
    const sy = this.hy + Math.sin(this.guard) * 8;
    world.effects.burst(sx, sy, { count: 6, colors: ['#ffffff', '#c8ccd4', '#ff8a3a'], speed: [60, 160], life: [0.1, 0.25] });
    if (this.plateHp <= 0) {
      world.effects.text(this.hx, this.hy - 30, 'SHIELD BROKEN', { color: '#ffb0a0', size: 7 });
      world.effects.shards?.(sx, sy, { count: 10, speed: [80, 200], life: 0.5, len: [5, 9], width: 4, colors: ['#8a909a', '#c8ccd4', '#3a3e46'] });
      world.effects.burst(sx, sy, { count: 18, colors: FACT_GIBS, speed: [60, 200], life: [0.3, 0.6], size: [2, 4] });
      world.shake(3, 0.15);
      Sound.play('barrierBreak', 0.1);
    } else {
      world.effects.text(sx, sy - 20, 'BLOCKED', { color: '#c8ccd4', size: 7 });
      Sound.play('blockClang', 0.08);
    }
    return false;
  }

  think(dt, world) {
    const p = this.target(world);
    if (p.dead) return;
    const want = angleTo(this.x, this.y, p.x, p.y);
    const turn = this.cfg.turnRate * dt;
    this.guard += clamp(angleDiff(this.guard, want), -turn, turn);
    this.moveToward(world, p.x, p.y, this.speed, dt);
    this.faceToward(this.x + Math.cos(this.guard));
    this.shieldFlash = (this.shieldFlash || 0) - dt;
  }

  draw(ctx) {
    const behind = Math.sin(this.guard) < -0.3;
    const shield = () => {
      if (this.plateHp <= 0) return;
      const w = Sprites.weapons.wallShield;
      const sx = this.x + Math.cos(this.guard) * 16;
      const sy = this.hy + 2 + Math.sin(this.guard) * 9;
      // squashed side-on as it turns across you (a slab seen edge-on is narrow)
      const wide = 0.35 + 0.65 * Math.abs(Math.sin(this.guard)) ** 0.6;
      ctx.save();
      ctx.globalAlpha = this.spawnAlpha;
      ctx.translate(Math.round(sx), Math.round(sy));
      ctx.scale(Math.max(0.35, wide), 1);
      ctx.drawImage(w.img, -w.pivotX, -w.pivotY);
      if (this.shieldFlash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.6;
        ctx.drawImage(w.img, -w.pivotX, -w.pivotY);
      }
      ctx.restore();
    };
    if (behind) shield();
    this.drawFrame(ctx, this.currentFrame(), this.anchor, this.spawnAlpha);
    if (!behind) shield();
    this.drawHealthBar(ctx);
    // how much the shield has left: a steel bar over its health
    if (this.plateHp > 0 && this.plateHp < this.cfg.shieldHp) {
      const w = 26;
      const x = Math.round(this.x - w / 2);
      const y = Math.round(this.y - this.barOffset - 5);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x - 1, y - 1, w + 2, 4);
      ctx.fillStyle = '#c8ccd4';
      ctx.fillRect(x, y, Math.round(w * this.plateHp / this.cfg.shieldHp), 2);
    }
  }
}

/** Robo tank: slow, tough, on treads. Opens up with both machine guns for 3s, then overheats and has to cool for 5s. */
class RoboTank extends Enemy {
  constructor(x, y) {
    super('roboTank', x, y);
    this.anchor = ROBO_BIG_ANCHOR;
    this.hw = 22;
    this.hh = 10;
    this.hitOffY = 22;
    this.barOffset = 62;
    this.aim = 0;
    this.gunSide = 1;
    this.gibColors = FACT_GIBS;
  }

  /** Its two guns' mounts (either side of the turret). */
  mount(side) { return { x: this.x + side * 19, y: this.y - 30 }; }

  think(dt, world) {
    const c = this.cfg;
    const p = this.target(world);
    if (p.dead) return;
    // the turret turns at its own pace: run across its fire and it can't keep up
    const want = angleTo(this.x, this.y - 30, p.hx, p.hy);
    const turn = c.turnRate * dt * (this.state === 'fire' ? 1 : 2);
    this.aim += clamp(angleDiff(this.aim, want), -turn, turn);
    switch (this.state) {
      case 'chase':
        if (this.distanceTo(p) > c.range * 0.7) this.moveToward(world, p.x, p.y, this.speed, dt);
        this.faceToward(p.x);
        if (this.attackCooldown <= 0 && this.distanceTo(p) < c.range) { this.setState('windup'); Sound.play('burstCharge', 0.1); }
        break;
      case 'windup':
        if (this.stateTime >= c.windup) { this.setState('fire'); this.shotTimer = 0; }
        break;
      case 'fire':
        this.shotTimer -= dt;
        while (this.shotTimer <= 0) {
          this.shotTimer += c.fireEvery;
          this.gunSide = -this.gunSide;
          const m = this.mount(this.gunSide);
          const a = this.aim + rand(-1, 1) * c.spreadDegrees * DEG * 0.5;
          factShot(world, m.x + Math.cos(a) * 30, m.y + Math.sin(a) * 24, a, c.bulletSpeed, { damage: c.damage, life: 2 });
          this.recoil = 0.05;
          Sound.play('revolverShot', 0.05);
        }
        if (this.stateTime >= c.fireTime) {
          this.setState('overheat');
          world.effects.smoke(this.x, this.y - 30, { count: 8, radius: 16, life: 1, rise: 30, colors: ['#5a5e66', '#8a909a', '#c8ccd4'] });
          Sound.play('splash', 0.1);
        }
        break;
      case 'overheat':
        // venting heat: it crawls on, guns silent
        if (this.distanceTo(p) > c.range * 0.5) this.moveToward(world, p.x, p.y, this.speed * 0.6, dt);
        if (vrand(0, 1) < dt * 8) world.effects.smoke(this.x + vrand(-18, 18), this.y - 24, { count: 1, radius: 7, life: 0.8, rise: 34, colors: ['#8a909a', '#c8ccd4', '#e8ecf0'] });
        if (this.stateTime >= c.overheat) { this.setState('chase'); this.attackCooldown = 0.8; }
        break;
    }
    this.recoil = (this.recoil || 0) - dt;
  }

  currentFrame() {
    if (this.state === 'overheat') return this.frames.vent[0];
    return this.moving ? this.frames.walk[Math.floor(this.animTime * 8) % 2] : this.frames.idle[0];
  }

  drawTelegraph(ctx) {
    if (this.state !== 'windup') return;
    Telegraph.cone(ctx, this.x, this.y, this.aim, (this.cfg.spreadDegrees + 12) * DEG, 260, this.stateTime / this.cfg.windup);
  }

  draw(ctx) {
    const behind = Math.sin(this.aim) < -0.3;
    const guns = () => {
      ctx.globalAlpha = this.spawnAlpha;
      const w = Sprites.weapons.tankGun;
      for (const side of [-1, 1]) {
        const m = this.mount(side);
        const kick = this.recoil > 0 && side === this.gunSide ? -3 : 0;
        drawRotated(ctx, w.img, m.x + Math.cos(this.aim) * kick, m.y + Math.sin(this.aim) * kick, w.pivotX, w.pivotY, this.aim, Math.cos(this.aim) < 0);
        if (this.state === 'fire' && side === this.gunSide && this.recoil > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          PFX.glow(ctx, m.x + Math.cos(this.aim) * 32, m.y + Math.sin(this.aim) * 26, 10, FACT_HOT, 0.9);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    };
    if (behind) guns();
    this.drawFrame(ctx, this.currentFrame(), this.anchor, this.spawnAlpha);
    if (!behind) guns();
    if (this.state === 'overheat') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, this.x, this.y - 18, 26, FACT_HOT, (0.35 + Math.sin(this.animTime * 8) * 0.1) * this.spawnAlpha, 2, 12);
      ctx.restore();
    }
    this.drawHealthBar(ctx);
  }
}

/** Metalnaser: a floating eye trailing wire tentacles; it opens its lens and holds a laser on where you were. */
class Metalnaser extends Enemy {
  constructor(x, y) {
    super('metalnaser', x, y);
    this.flying = true;
    this.anchor = { x: 32, y: 58 };
    this.hitOffY = 31;
    this.barOffset = 58;
    this.aim = 0;
    this.gibColors = FACT_GIBS;
  }

  get eye() { return { x: this.x + this.facing, y: this.y - 31 }; }

  think(dt, world) {
    const c = this.cfg;
    const p = this.target(world);
    if (p.dead) return;
    const e = this.eye;
    switch (this.state) {
      case 'chase':
        kite(this, world, p, dt);
        this.aim = angleTo(e.x, e.y, p.hx, p.hy);
        if (this.attackCooldown <= 0 && this.distanceTo(p) < c.preferredMax + 100) { this.setState('windup'); Sound.play('laserCharge', 0.12); }
        break;
      case 'windup':
        if (this.stateTime < c.windup - c.aimLockAt) { this.aim = angleTo(e.x, e.y, p.hx, p.hy); this.faceToward(p.x); }
        this.beamEnd = castBeam(world, e.x, e.y, this.aim, c.range);
        if (this.stateTime >= c.windup) { this.setState('beam'); this.beamHit = new Set(); Sound.play('eyeLaser', 0.1); }
        break;
      case 'beam':
        this.beamEnd = castBeam(world, e.x, e.y, this.aim, c.range);
        hitLine(world, e.x, e.y, this.beamEnd, c.beamWidth, c.damage, { hit: this.beamHit });
        if (vrand(0, 1) < 0.6) world.effects.burst(this.beamEnd.x, this.beamEnd.y, { count: 2, colors: FACT_SPARKS, speed: [40, 120], life: [0.1, 0.25] });
        if (this.stateTime >= c.beamTime) { this.setState('chase'); this.attackCooldown = c.cooldown + rand(0, 0.6); }
        break;
    }
  }

  currentFrame() {
    const f = Math.floor(this.animTime * 6) % 4;
    return (this.state === 'windup' || this.state === 'beam' ? this.frames.open : this.frames.idle)[f];
  }

  drawGround(ctx) {
    drawShadow(ctx, this.x, this.y + 6, 12, 4, 0.25);
    if (this.state === 'windup') {
      const end = this.beamEnd || this.eye;
      Telegraph.line(ctx, this.x, this.y, end.x, end.y + 31, this.cfg.beamWidth, this.stateTime / this.cfg.windup);
    }
  }

  draw(ctx) {
    const bob = Math.round(Math.sin(this.animTime * 3) * 2);
    ctx.save();
    ctx.translate(0, bob);
    this.drawFrame(ctx, this.currentFrame(), this.anchor, this.spawnAlpha);
    ctx.restore();
    const e = this.eye;
    const charge = this.state === 'windup' ? this.stateTime / this.cfg.windup : this.state === 'beam' ? 1 : 0;
    if (charge > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, e.x, e.y + bob, 6 + charge * 10, FACT_RED, 0.4 + charge * 0.6);
      ctx.restore();
    }
    if (this.state === 'beam' && this.beamEnd) {
      const k = 1 - this.stateTime / this.cfg.beamTime;
      drawRedBeam(ctx, e.x, e.y + bob, this.beamEnd.x, this.beamEnd.y, this.cfg.beamWidth * (0.6 + 0.4 * k));
    }
    this.drawHealthBar(ctx);
  }
}

/** Drone factory: a machine that never moves; its hatch opens every few seconds and a swarm of three drones flies out. */
class DroneFactory extends Enemy {
  constructor(x, y) {
    super('droneFactory', x, y);
    this.anchor = DRONE_FACTORY_ANCHOR;
    this.hw = 26;
    this.hh = 12;
    this.hitOffY = 14;
    this.barOffset = 50;
    this.summonTimer = this.cfg.summonEvery * rand(0.3, 0.55);
    this.gibColors = FACT_GIBS;
  }

  think(dt, world) {
    const c = this.cfg;
    if (this.state === 'open') {
      if (this.stateTime >= c.openTime) { this.launch(world); this.setState('chase'); }
      return;
    }
    this.summonTimer -= dt;
    if (this.summonTimer > 0) return;
    const alive = world.enemies.filter((e) => e.owner === this && !e.dead).length;
    const room = Math.min(c.summonMax - alive, world.summonRoom(this));
    if (room <= 0) { this.summonTimer = 2; return; }
    this.summonTimer = c.summonEvery;
    this.launchCount = Math.min(c.swarm, room);
    this.setState('open');
    Sound.play('gateCreak', 0.12);
  }

  launch(world) {
    for (let i = 0; i < this.launchCount; i++) {
      const a = -Math.PI / 2 + (i - (this.launchCount - 1) / 2) * 0.9;
      const d = createEnemy('drone', this.x + Math.cos(a) * 10, this.y - 4);
      d.owner = this;
      d.knockback(a, 220);
      d.attackCooldown = 0.3 + i * 0.15;
      world.countSummon(this);
      world.addEnemy(d);
    }
    world.effects.burst(this.x, this.y - 30, { count: 16, colors: FACT_SPARKS, speed: [40, 140], life: [0.2, 0.45], up: 50 });
    world.effects.smoke(this.x, this.y - 30, { count: 5, radius: 12, life: 0.7, rise: 26, colors: ['#3a3e46', '#5a5e66', '#8a909a'] });
    Sound.play('rocketLaunch', 0.12);
  }

  currentFrame() { return this.state === 'open' ? this.frames.open[0] : this.frames.idle[0]; }

  drawGround(ctx) {
    drawShadow(ctx, this.x, this.y + 6, 30, 8, 0.35);
  }

  draw(ctx) {
    this.drawFrame(ctx, this.currentFrame(), this.anchor, this.spawnAlpha, false);
    // its beacon turning, faster as the hatch opens
    const open = this.state === 'open' ? clamp(this.stateTime / this.cfg.openTime, 0, 1) : 0;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, this.x, this.y - 40, 6 + open * 10, FACT_RED, (0.4 + Math.max(0, Math.sin(this.animTime * (4 + open * 12))) * 0.5) * this.spawnAlpha);
    ctx.restore();
    this.drawHealthBar(ctx);
  }
}

/** Drone: tiny and quick; it chases you down, blinks, and blows itself up. Shoot it before it gets there. */
class Drone extends Enemy {
  constructor(x, y) {
    super('drone', x, y);
    this.flying = true;
    this.anchor = { x: DRONE_ANCHOR.x, y: DRONE_ANCHOR.y + 18 };
    this.hw = 6;
    this.hh = 4;
    this.hitOffY = 18;
    this.barOffset = 36;
    this.wander = rand(0, TAU);
    this.gibColors = FACT_GIBS;
  }

  think(dt, world) {
    const c = this.cfg;
    const p = this.target(world);
    if (this.state === 'fuse') {
      if (this.stateTime >= c.fuse) this.explode(world);
      return;
    }
    if (p.dead) return;
    this.wander += dt * rand(-5, 5);
    const toward = angleTo(this.x, this.y, p.x, p.y);
    this.moveAngle(world, toward + Math.sin(this.wander) * 0.5, this.speed, dt);
    if (this.attackCooldown <= 0 && this.distanceTo(p) < c.fuseRange) { this.setState('fuse'); Sound.play('pulse', 0.08); }
  }

  explode(world) {
    if (this.dead) return;
    const c = this.cfg;
    this.dead = true;
    enemyBlast(world, this.x, this.y, c.blastRadius, c.damage, FACT_SPARKS);
  }

  drawGround(ctx) {
    drawShadow(ctx, this.x, this.y + 4, 7, 3, 0.25);
    if (this.state === 'fuse') Telegraph.circle(ctx, this.x, this.y, this.cfg.blastRadius, this.stateTime / this.cfg.fuse);
  }

  draw(ctx) {
    const f = this.frames.idle[Math.floor(this.animTime * 20) % 2];
    this.drawFrame(ctx, f, this.anchor, this.spawnAlpha);
    const blink = this.state === 'fuse' ? Math.floor(this.stateTime * 20) % 2 : Math.floor(this.animTime * 3) % 2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, this.x, this.y - 14, this.state === 'fuse' ? 12 : 5, FACT_RED, blink ? 0.9 : 0.3);
    ctx.restore();
    this.drawHealthBar(ctx);
  }
}

/** Jeffery: a giant robot. Out of reach it fires bursts of five from its arm-gun; up close it slashes with a red-hot blade. */
class Jeffery extends Enemy {
  constructor(x, y) {
    super('jeffery', x, y);
    this.anchor = ROBO_GIANT_ANCHOR;
    this.hw = 20;
    this.hh = 10;
    this.hitOffY = 36;
    this.barOffset = 90;
    this.aim = 0;
    this.attackAngle = 0;
    this.burstTimer = this.cfg.burstEvery * rand(0.4, 0.8);
    this.gibColors = FACT_GIBS;
  }

  think(dt, world) {
    const c = this.cfg;
    const p = this.target(world);
    this.burstTimer -= dt;
    switch (this.state) {
      case 'chase':
        if (p.dead) return;
        this.moveToward(world, p.x, p.y, this.speed, dt);
        this.aim = angleTo(this.hx, this.hy, p.hx, p.hy);
        if (this.attackCooldown <= 0 && this.distanceTo(p) < c.slashRange) {
          this.setState('slashWindup');
          this.attackAngle = angleTo(this.x, this.y, p.x, p.y);
          this.faceToward(p.x);
          Sound.play('windup');
        } else if (this.burstTimer <= 0 && this.distanceTo(p) > c.slashRange) {
          this.setState('aim');
          this.faceToward(p.x);
          Sound.play('aim', 0.1);
        }
        break;
      case 'aim':
        if (!p.dead) { this.aim = angleTo(this.hx, this.hy, p.hx, p.hy); this.faceToward(p.x); }
        if (this.stateTime >= c.aimTime) { this.setState('burst'); this.shots = c.burst; this.shotTimer = 0; }
        break;
      case 'burst':
        this.shotTimer -= dt;
        if (this.shotTimer <= 0) {
          this.shotTimer += c.burstGap;
          if (!p.dead) this.aim = angleTo(this.hx, this.hy, p.hx, p.hy);
          const g = this.gunTip;
          factShot(world, g.x, g.y, this.aim + rand(-0.05, 0.05), c.bulletSpeed, { radius: 5, damage: c.damage, life: 2.5 });
          this.recoil = 0.06;
          Sound.play('revolverShot', 0.04);
          if (--this.shots <= 0) { this.setState('chase'); this.burstTimer = c.burstEvery + rand(0, 0.8); }
        }
        break;
      case 'slashWindup':
        if (this.stateTime < c.slashWindup * 0.5 && !p.dead) { this.attackAngle = angleTo(this.x, this.y, p.x, p.y); this.faceToward(p.x); }
        if (this.stateTime >= c.slashWindup) {
          const dmg = stageDamage(world, c.slashDamage);
          for (const a of world.allies) {
            const d = this.distanceTo(a);
            const inArc = Math.abs(angleDiff(this.attackAngle, angleTo(this.x, this.y, a.x, a.y))) <= (c.attackArcDegrees * DEG) / 2;
            if (d <= c.attackReach + a.radius && (inArc || d < a.radius + this.radius) && a.hurt(dmg, world, this.x, this.y)) setAlight(world, a, c);
          }
          this.swipeFx(world, '255, 90, 40');
          world.shake(3, 0.12);
          Sound.play('greatswordSweep');
          this.setState('recover');
        }
        break;
      case 'recover':
        if (this.stateTime >= c.recovery) { this.setState('chase'); this.attackCooldown = c.cooldown; }
        break;
    }
    this.recoil = (this.recoil || 0) - dt;
  }

  /** The end of its arm-gun. */
  get gunTip() {
    const x = this.x + this.facing * 18;
    const y = this.hy + 4;
    return { x: x + Math.cos(this.aim) * 40, y: y + Math.sin(this.aim) * 32 };
  }

  drawTelegraph(ctx) {
    const c = this.cfg;
    if (this.state === 'slashWindup') Telegraph.cone(ctx, this.x, this.y, this.attackAngle, c.attackArcDegrees * DEG, c.attackReach, this.stateTime / c.slashWindup);
    if (this.state === 'aim') {
      const g = this.gunTip;
      Telegraph.line(ctx, g.x, g.y + 40, g.x + Math.cos(this.aim) * 260, g.y + 40 + Math.sin(this.aim) * 260, 10, this.stateTime / c.aimTime, Telegraph.orange);
    }
  }

  draw(ctx) {
    const f = this.facing;
    const W = Sprites.weapons;
    // the blade on its back arm, raised for the swing, sweeping through after
    const swing = this.state === 'slashWindup' ? -1.6 : this.state === 'recover' ? 1.1 : 0.5;
    ctx.globalAlpha = this.spawnAlpha;
    drawRotated(ctx, W.jefferyBlade.img, this.x - f * 18, this.hy + 2, W.jefferyBlade.pivotX, W.jefferyBlade.pivotY, (f > 0 ? 0 : Math.PI) + swing * f, f < 0);
    ctx.globalAlpha = 1;
    this.drawFrame(ctx, this.currentFrame(), this.anchor, this.spawnAlpha);
    // the arm-gun on its front arm
    const gunAim = this.state === 'aim' || this.state === 'burst' ? this.aim : (f > 0 ? 0.35 : Math.PI - 0.35);
    const kick = this.recoil > 0 ? -4 : 0;
    ctx.globalAlpha = this.spawnAlpha;
    drawRotated(ctx, W.jefferyGun.img, this.x + f * 18 + Math.cos(gunAim) * kick, this.hy + 4 + Math.sin(gunAim) * kick, W.jefferyGun.pivotX, W.jefferyGun.pivotY, gunAim, Math.cos(gunAim) < 0);
    ctx.globalAlpha = 1;
    if (this.recoil > 0) {
      const g = this.gunTip;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, g.x, g.y, 12, FACT_HOT, 0.9);
      ctx.restore();
    }
    // the blade's hot edge glowing
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, this.x - f * 40, this.hy + 6, 10, FACT_HOT, 0.3 * this.spawnAlpha);
    ctx.restore();
    this.drawHealthBar(ctx);
  }
}

/** A frame's silhouette tinted electric red (made once per frame, kept on it): the Tesla bot's charged sheen. */
function teslaSheen(frame) {
  if (frame.sheen) return frame.sheen;
  const src = frame.flash;
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = 'rgb(255, 70, 50)';
  x.fillRect(0, 0, c.width, c.height);
  frame.sheen = c;
  return c;
}

/** The Tesla bot's bolt: a thick forked arc with branches splitting off it, a flash and a ring where it lands. */
function teslaBoltFx(world, x1, y1, x2, y2) {
  const main = zigzag(x1, y1, x2, y2, 16, 14);
  const paths = [main, zigzag(x1, y1, x2, y2, 9, 12), zigzag(x1, y1, x2, y2, 5, 18)];
  const forks = [];
  for (let i = 0; i < 4; i++) {
    const [fx, fy] = main[1 + Math.floor(vrand(0, main.length - 2))];
    const a = angleTo(x1, y1, x2, y2) + vrand(-1.2, 1.2);
    const len = vrand(18, 42);
    forks.push(zigzag(fx, fy, fx + Math.cos(a) * len, fy + Math.sin(a) * len, 6, 8));
  }
  world.effects.add(0.4, (ctx, t) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flick = Math.floor(t * 30) % 2 ? 0.75 : 1;
    ctx.globalAlpha = (1 - t) * flick;
    PFX.path(ctx, paths[0], '#c81612', 4);
    PFX.path(ctx, paths[1], '#ff5a4a', 2);
    PFX.path(ctx, paths[2], '#ffffff', 2);
    for (const f of forks) PFX.path(ctx, f, t < 0.5 ? '#ffb0a0' : '#ff3a2a', 1);
    PFX.glow(ctx, x1, y1, 14, FACT_RED, 1 - t);
    PFX.glow(ctx, x2, y2, 26, FACT_RED, 1 - t);
    PFX.ring(ctx, x2, y2 + 4, 8 + t * 34, 4 + t * 16, '#ff7a6a', 2, { dash: [2, 1], spin: t * 3 });
    ctx.restore();
  });
  world.effects.burst(x2, y2, { count: 22, colors: FACT_SPARKS, speed: [80, 240], life: [0.15, 0.45], up: 30, gravity: 300 });
}

/**
 * Tesla bot: a lady robot crackling with electricity. Her coil charges for 1.5s, arcs leaping off it and running
 * over her, then a forked bolt leaps at you from her gauntlet, hitting hard and stunning you for 2s.
 */
class TeslaBot extends Enemy {
  constructor(x, y) {
    super('teslaBot', x, y);
    this.aim = 0;
    this.surge = 0;        // s left of the flash over her as she fires
    this.arcs = [];        // the live crackle over her, remade 20 times a second
    this.arcTick = -1;
    this.gibColors = [...FACT_GIBS, '#d88a4a'];
  }

  /** The prongs on her gauntlet. */
  get tip() { return { x: this.x + this.facing * 19, y: this.y - 19 }; }
  get coil() { return { x: this.x - this.facing * 7, y: this.y - 47 }; }

  /** A point on her sprite (64x64, anchor 32, 50) in the world, mirrored with her facing. */
  at(sx, sy) { return { x: this.x + (sx - 32) * this.facing, y: this.y + sy - 50 }; }

  think(dt, world) {
    const c = this.cfg;
    this.surge = Math.max(0, this.surge - dt);
    const p = this.target(world);
    if (p.dead) return;
    switch (this.state) {
      case 'chase':
        kite(this, world, p, dt);
        if (this.attackCooldown <= 0 && this.distanceTo(p) < c.range) { this.setState('charge'); this.faceToward(p.x); Sound.play('thunderCharge', 0.15); }
        break;
      case 'charge': {
        if (this.stateTime < c.chargeTime - c.aimLockAt) { this.faceToward(p.x); this.aim = angleTo(this.tip.x, this.tip.y, p.hx, p.hy); }
        const t = this.tip;
        this.boltEnd = castBeam(world, t.x, t.y, this.aim, c.range + 60);
        // sparks crawling up the coil and spitting off her, faster as the charge builds
        const k = this.stateTime / c.chargeTime;
        if (vrand(0, 1) < dt * (20 + k * 40)) world.effects.burst(this.coil.x + vrand(-4, 4), this.coil.y + vrand(0, 16), { count: 1, colors: FACT_SPARKS, speed: [20, 70], life: [0.1, 0.25] });
        if (vrand(0, 1) < dt * k * 18) world.effects.burst(this.x + vrand(-10, 10), this.y - vrand(4, 40), { count: 2, colors: FACT_SPARKS, speed: [40, 120], life: [0.08, 0.2], up: 20, gravity: 200, size: [1, 2] });
        if (this.stateTime >= c.chargeTime) {
          hitLine(world, t.x, t.y, this.boltEnd, c.beamWidth, c.damage, { onHit: (a) => a.stun?.(c.stun, world) });
          teslaBoltFx(world, t.x, t.y, this.boltEnd.x, this.boltEnd.y);
          boltFx(world, this.coil.x, this.coil.y, t.x, t.y, 0.25, 6);
          this.surge = 0.3;
          world.shake(4, 0.15);
          Sound.play('thunderStrike', 0.12);
          this.setState('recover');
        }
        break;
      }
      case 'recover':
        if (vrand(0, 1) < dt * 14) world.effects.burst(this.tip.x, this.tip.y, { count: 1, colors: FACT_SPARKS, speed: [20, 60], life: [0.1, 0.3], up: 20, gravity: 120 });
        if (this.stateTime >= 0.6) { this.setState('chase'); this.attackCooldown = c.cooldown + rand(0, 0.8); }
        break;
    }
  }

  drawTelegraph(ctx) {
    if (this.state !== 'charge' || !this.boltEnd) return;
    const t = this.tip;
    Telegraph.line(ctx, t.x, t.y + 19, this.boltEnd.x, this.boltEnd.y + 19, this.cfg.beamWidth, this.stateTime / this.cfg.chargeTime);
  }

  /** How charged she is: 0 at rest, rising to 1 over a charge, fading off after she fires. */
  get charge() {
    if (this.state === 'charge') return this.stateTime / this.cfg.chargeTime;
    if (this.state === 'recover') return Math.max(0, 0.5 - this.stateTime);
    return 0;
  }

  /** Remakes the arcs crackling over her (20 times a second): a few at rest, a storm of them as she charges. */
  remakeArcs() {
    const k = this.charge;
    const arcs = [];
    const ball = this.coil;
    const z = (a, b, j, color, w = 1) => arcs.push({ pts: zigzag(a.x, a.y, b.x, b.y, j, 4), color, w });
    // off the coil ball, into the air
    const n = (vrand(0, 1) < 0.35 ? 1 : 0) + Math.round(k * 4);
    for (let i = 0; i < n; i++) {
      const a = vrand(0, TAU);
      const len = 7 + k * vrand(6, 16);
      z(ball, { x: ball.x + Math.cos(a) * len, y: ball.y + Math.sin(a) * len * 0.8 }, 2 + k * 2, i % 2 ? '#ffffff' : '#ff9a8a');
    }
    // running over her body: coil to shoulders, heart to gauntlet, down the skirt to her knees
    const routes = [
      [[25, 19], [38, 23]], [[32, 30], [45, 30]], [[25, 19], [25, 23]], [[32, 30], [26, 42]],
      [[32, 30], [39, 42]], [[30, 42], [30, 48]], [[35, 42], [35, 48]], [[38, 23], [32, 30]], [[29, 14], [32, 30]],
    ];
    const m = (vrand(0, 1) < 0.25 ? 1 : 0) + Math.round(k * 5);
    for (let i = 0; i < m; i++) {
      const [a, b] = routes[Math.floor(vrand(0, routes.length))];
      z(this.at(...a), this.at(...b), 2 + k * 2, vrand(0, 1) < 0.5 ? '#ffd0c8' : '#ff5a4a');
    }
    // and, charged, from the coil down to her gauntlet's prongs, ready to fire
    if (k > 0.5) z(ball, this.tip, 5, '#ffffff', k > 0.85 ? 2 : 1);
    this.arcs = arcs;
  }

  draw(ctx) {
    const frame = this.currentFrame();
    this.drawFrame(ctx, frame, this.anchor, this.spawnAlpha);
    const k = this.charge;
    const coil = this.coil;
    const tip = this.tip;
    const tick = Math.floor(this.animTime * 20);
    if (tick !== this.arcTick) { this.arcTick = tick; this.remakeArcs(); }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // an electric sheen over her as she charges (flickering), and a white flash as she fires
    const sheen = (k * 0.28 * (tick % 2 ? 1 : 0.6)) + this.surge * 2;
    if (sheen > 0.02) drawSprite(ctx, teslaSheen(frame), this.x, this.y, this.anchor.x, this.anchor.y, this.facing < 0, Math.min(1, sheen) * this.spawnAlpha);
    // the coil ball, her eyes and the capacitor heart glowing, brighter as she charges
    const pulse = 0.85 + Math.sin(this.animTime * 9) * 0.15;
    PFX.glow(ctx, coil.x, coil.y, 6 + k * 14, FACT_RED, (0.35 + k * 0.6) * pulse * this.spawnAlpha);
    const heart = this.at(32, 30);
    PFX.glow(ctx, heart.x, heart.y, 4 + k * 4, FACT_RED, (0.3 + k * 0.4) * pulse * this.spawnAlpha);
    const eye = this.at(36, 14);
    PFX.glow(ctx, eye.x, eye.y, 3 + k * 2, FACT_RED, (0.35 + k * 0.4) * this.spawnAlpha);
    // a ball of charge gathering between her prongs
    if (k > 0) {
      PFX.glow(ctx, tip.x, tip.y, 4 + k * 10, '255, 200, 190', k * 0.9);
      PFX.disc(ctx, tip.x, tip.y, 1 + k * 3, 1 + k * 3, '#ffffff');
    }
    // a ring of static closing in round her as the charge builds
    if (this.state === 'charge') {
      const r = 34 - k * 18;
      ctx.globalAlpha = 0.3 + k * 0.5;
      PFX.ring(ctx, this.x, this.y - 24, r, r * 1.2, '#ff5a4a', 2, { dash: [1, 2], spin: this.animTime * 6 });
      ctx.globalAlpha = 1;
    }
    // the crackle
    ctx.globalAlpha = this.spawnAlpha;
    for (const a of this.arcs) PFX.path(ctx, a.pts, a.color, a.w);
    ctx.restore();
    this.drawHealthBar(ctx);
  }
}

/**
 * Factory defence system (stage 2+): a turret bolted to the floor. It charges, then fires lasers out of both sides of
 * its head and turns, sweeping them round the room (clockwise or anticlockwise), then rests.
 */
class DefenceTurret extends Enemy {
  constructor(x, y) {
    super('defenceTurret', x, y);
    this.hw = 18;
    this.hh = 10;
    this.hitOffY = 20;
    this.barOffset = 58;
    this.rot = rand(0, Math.PI);
    this.spinDir = 1;
    this.ends = [];
    this.attackCooldown = this.cfg.rest * rand(0.5, 1);
    this.gibColors = FACT_GIBS;
  }

  get headY() { return this.y - 22; }

  /** Both lasers' ends (to a wall or a raised shield), measured along the ground at chest height. */
  aimEnds(world) {
    const lift = 14;
    this.ends = [0, 1].map((k) => {
      const wall = world.dungeon.raycast(this.x, this.y, this.rot + k * Math.PI, this.cfg.range);
      const end = world.stopBeam(this.x, this.y - lift, { x: wall.x, y: wall.y - lift });
      return { ...end, y: end.y + lift };
    });
  }

  think(dt, world) {
    const c = this.cfg;
    const p = this.target(world);
    switch (this.state) {
      case 'chase':
        if (p.dead) return;
        // turns to put a laser across you before it fires
        {
          const want = angleTo(this.x, this.y, p.x, p.y);
          const d = angleDiff(this.rot, want);
          const d2 = angleDiff(this.rot + Math.PI, want);
          const turn = Math.abs(d) < Math.abs(d2) ? d : d2;
          this.rot += clamp(turn, -1.2 * dt, 1.2 * dt);
        }
        if (this.attackCooldown <= 0 && this.distanceTo(p) < c.range) {
          this.setState('windup');
          this.spinDir = Math.random() < 0.5 ? 1 : -1;
          Sound.play('laserCharge', 0.15);
        }
        break;
      case 'windup':
        this.aimEnds(world);
        if (this.stateTime >= c.windup) { this.setState('fire'); this.tick = 0; Sound.play('guardianBeam', 0.2); }
        break;
      case 'fire':
        this.rot += this.spinDir * c.spin * dt;
        this.aimEnds(world);
        this.tick -= dt;
        if (this.tick <= 0) {
          this.tick += c.beamTick;
          const hit = new Set();
          for (const end of this.ends) hitLine(world, this.x, this.y - 14, { ...end, y: end.y - 14 }, c.beamWidth, c.damage, { hit });
        }
        for (const end of this.ends) if (vrand(0, 1) < 0.5) world.effects.burst(end.x, end.y - 22, { count: 1, colors: FACT_SPARKS, speed: [40, 120], life: [0.1, 0.25] });
        if (this.stateTime >= c.fireTime) { this.setState('chase'); this.attackCooldown = c.rest + rand(0, 0.8); }
        break;
    }
  }

  drawTelegraph(ctx) {
    if (this.state !== 'windup') return;
    const k = this.stateTime / this.cfg.windup;
    for (const end of this.ends) Telegraph.line(ctx, this.x, this.y, end.x, end.y, this.cfg.beamWidth, k);
    // which way it will turn: a dashed arc of arrows round its base
    ctx.save();
    ctx.globalAlpha = 0.6;
    PFX.ring(ctx, this.x, this.y + 4, 34, 18, '#ff6a5a', 2, { dash: [4, 4], spin: this.spinDir * this.animTime * 4 });
    ctx.restore();
  }

  currentFrame() { return this.state === 'fire' ? this.frames.hot[0] : this.frames.idle[0]; }

  draw(ctx) {
    this.drawFrame(ctx, this.currentFrame(), this.anchor, this.spawnAlpha, false);
    const charge = this.state === 'windup' ? this.stateTime / this.cfg.windup : this.state === 'fire' ? 1 : 0.1;
    // its two barrels, turning with the head
    const hy = this.headY;
    ctx.globalAlpha = this.spawnAlpha;
    for (const k of [0, 1]) {
      const a = this.rot + k * Math.PI;
      const ex = Math.cos(a) * 20;
      const ey = Math.sin(a) * 10;
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(Math.round(this.x + ex - 4), Math.round(hy + ey - 4), 8, 8);
      ctx.fillStyle = '#6a6e76';
      ctx.fillRect(Math.round(this.x + ex - 3), Math.round(hy + ey - 3), 6, 6);
      ctx.fillStyle = charge > 0.5 ? '#ff4a3a' : '#7a1010';
      ctx.fillRect(Math.round(this.x + ex - 1), Math.round(hy + ey - 1), 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const k of [0, 1]) {
      const a = this.rot + k * Math.PI;
      PFX.glow(ctx, this.x + Math.cos(a) * 20, hy + Math.sin(a) * 10, 4 + charge * 8, FACT_RED, 0.2 + charge * 0.6);
    }
    ctx.restore();
    if (this.state === 'fire') {
      for (const end of this.ends) {
        const a = angleTo(this.x, this.y, end.x, end.y);
        drawRedBeam(ctx, this.x + Math.cos(a) * 20, hy + Math.sin(a) * 10, end.x, end.y - 22, this.cfg.beamWidth * (0.85 + Math.sin(this.animTime * 30) * 0.15));
      }
    }
    this.drawHealthBar(ctx);
  }
}

/**
 * The All Seeing Eye (stage 2+): a floating robot eye that flies over cover. It roams the room, its lens sweeping a
 * cone of sight ahead of it, until someone wanders into that cone: it latches on (a red tether that slowly drains and
 * slows them, until they break its line of sight or get out of its cone's reach), latching onto as many as it can
 * catch at once. From then on it's aggro on them, chasing them down to latch on again; go loseAfter s without being
 * tethered and it gives up and goes back to roaming.
 */
class AllSeeingEye extends Enemy {
  constructor(x, y) {
    super('allSeeingEye', x, y);
    this.flying = true;
    this.anchor = { x: 32, y: 58 };
    this.hitOffY = 30;
    this.barOffset = 60;
    this.look = Math.PI / 2;
    this.sweep = rand(0, TAU);
    this.tethers = [];       // { a: the hero it has latched onto, drain: s to the next drain }
    this.relatchAt = new Map();   // hero -> animTime it may latch onto them again
    this.gibColors = FACT_GIBS;
  }

  /** Its sensor core, where the tether and the shots come from (it turns with the lens, and bobs). */
  get lens() { return { x: this.x + this.lookFrame() * 3, y: this.y - 30 + this.bob }; }

  get bob() { return Math.round(Math.sin(this.animTime * 3) * 2); }

  /** The lens's turn in the sprite: -1 left, 0 ahead, 1 right. */
  lookFrame() {
    const lx = Math.cos(this.look);
    return lx < -0.35 ? -1 : lx > 0.35 ? 1 : 0;
  }

  /** Whether `a` is within its latch reach, measured the way the cone is drawn on the floor (squashed to 0.8 tall). */
  inLatchReach(a) {
    return Math.hypot(a.x - this.x, (a.y - this.y) / 0.8) <= this.cfg.latchRange;
  }

  /** Whether it can see `a`: in range, and nothing solid in between. */
  sees(world, a, range) {
    const l = this.lens;
    const d = dist(this.x, this.y, a.x, a.y);
    if (d > range) return false;
    const hit = world.dungeon.raycast(this.x, this.y, angleTo(this.x, this.y, a.x, a.y), d + 4);
    return dist(this.x, this.y, hit.x, hit.y) >= d - 2 && !world.barrierOnSegment(l.x, l.y, a.hx, a.hy);
  }

  /** Whether it has latched onto anyone. */
  get latched() { return this.tethers.length > 0; }

  think(dt, world) {
    const c = this.cfg;
    const half = (c.coneDegrees * DEG) / 2;
    this.sweep += dt * c.sweepSpeed;
    this.holdTethers(dt, world);
    // it roams until it first latches onto someone. Then it's aggro on them: it keeps after them wherever they go,
    // staring straight at them to latch on again, and only gives up (back to roaming) after loseAfter s without a
    // tether on anyone
    if (this.latched) { this.hunting = this.tethers[0].a; this.lostTime = 0; }
    else if (this.hunting && (this.hunting.dead || (this.lostTime += dt) >= c.loseAfter)) this.hunting = null;
    const p = this.hunting;
    if (p) {
      // slower while it holds a tether, its gaze sweeping a little round its catch so it can catch more; chasing,
      // faster, and staring right at them
      kite(this, world, p, dt, this.latched ? 0.5 : c.aggroSpeed);
      this.look = angleTo(this.x, this.y, p.x, p.y) + Math.sin(this.sweep) * c.sweepArc * DEG / (this.latched ? 4 : 10);
    } else this.roam(dt, world);
    // latch onto whoever wanders into its sight close enough
    for (const h of world.heroes) {
      if (h.dead || this.tethers.some((t) => t.a === h) || (this.relatchAt.get(h) ?? 0) > this.animTime) continue;
      if (Math.abs(angleDiff(this.look, angleTo(this.x, this.y, h.x, h.y))) > half) continue;
      if (!this.inLatchReach(h) || !this.sees(world, h, Infinity)) continue;
      this.tethers.push({ a: h, drain: c.drainEvery * 0.5 });
      this.hunting ??= h;
      this.lostTime = 0;
      Sound.play('eyeLaser', 0.15);
    }
  }

  /** Its tethers: each drains and slows its catch until they break its sight or get out of reach. */
  holdTethers(dt, world) {
    const c = this.cfg;
    for (let i = this.tethers.length - 1; i >= 0; i--) {
      const t = this.tethers[i];
      const a = t.a;
      if (a.dead || !this.inLatchReach(a) || !this.sees(world, a, Infinity)) {
        this.tethers.splice(i, 1);
        this.relatchAt.set(a, this.animTime + c.relatch);
        continue;
      }
      a.chill?.(c.slow, 0.25);
      t.drain -= dt;
      if (t.drain <= 0) {
        t.drain += c.drainEvery;
        a.hurt(c.damage, world, undefined, undefined, { projectile: true });
        world.effects.burst(a.hx, a.hy, { count: 4, colors: ['#ff3a2a', '#c81612'], speed: [20, 60], life: [0.2, 0.4] });
      }
    }
  }

  /** Nobody to hunt: it drifts about the room on a slowly wandering heading, its lens sweeping ahead of it. */
  roam(dt, world) {
    const c = this.cfg;
    this.heading ??= rand(0, TAU);
    this.roamTurn = (this.roamTurn ?? rand(1.5, 3.5)) - dt;
    if (this.roamTurn <= 0) { this.roamTurn = rand(1.5, 3.5); this.heading += rand(-1.6, 1.6); }
    const x0 = this.x;
    const y0 = this.y;
    this.moveAngle(world, this.heading, this.speed * c.roamSpeed, dt);
    if (dist(x0, y0, this.x, this.y) < this.speed * c.roamSpeed * dt * 0.3) {   // bumped into a wall: turn away
      this.heading += Math.PI * rand(0.6, 1.4);
      this.roamTurn = rand(1.5, 3.5);
    }
    this.look = this.heading + Math.sin(this.sweep) * c.sweepArc * DEG / 2;
  }

  drawGround(ctx) {
    // its cone of sight on the floor, fading out with distance
    const c = this.cfg;
    const half = (c.coneDegrees * DEG) / 2;
    const r = c.latchRange;
    drawShadow(ctx, this.x, this.y + 6, 13, 4, 0.25);
    ctx.save();
    ctx.globalAlpha = (this.latched ? 0.12 : 0.18) * this.spawnAlpha;
    ctx.fillStyle = '#ff2a1a';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    for (let i = 0; i <= 12; i++) {
      const a = this.look - half + (i / 12) * half * 2;
      ctx.lineTo(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r * 0.8);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.5 * this.spawnAlpha;
    ctx.strokeStyle = '#ff4a3a';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  currentFrame() {
    const i = (this.lookFrame() + 1) * 2 + (Math.floor(this.animTime * 10) % 2);
    return (this.latched ? this.frames.open : this.frames.idle)[i];
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(0, this.bob);
    this.drawFrame(ctx, this.currentFrame(), this.anchor, this.spawnAlpha, false);
    ctx.restore();
    const l = this.lens;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, l.x, l.y, this.latched ? 14 : 8, FACT_RED, (this.latched ? 0.9 : 0.45) * this.spawnAlpha);
    ctx.restore();
    const pulse = 0.6 + Math.sin(this.animTime * 12) * 0.25;
    for (const { a } of this.tethers) drawRedBeam(ctx, l.x, l.y, a.hx, a.hy, 4, pulse);
    this.drawHealthBar(ctx);
  }
}

/**
 * Robo pounder (stage 2+): a hulking robot that fires its fists like rockets, one at a time. A fist flies straight,
 * speeding up, and explodes on whatever it meets (a hero, cover, a wall) or at the end of its reach: the blast hurts
 * everyone near and knocks down the cover round it. Fists never come back: a new one loads into the empty socket.
 */
class RoboPounder extends Enemy {
  constructor(x, y) {
    super('roboPounder', x, y);
    this.anchor = ROBO_GIANT_ANCHOR;
    this.hw = 22;
    this.hh = 10;
    this.hitOffY = 34;
    this.barOffset = 88;
    this.aim = 0;
    this.nextSide = 1;
    // a fist per wrist: home (on it), empty (loading a new one, `load` s left), or flying (in this.rockets)
    this.fists = [-1, 1].map((side) => ({ side, state: 'home', load: 0 }));
    this.rockets = [];       // fists in flight: { x, y, angle, speed, travelled, smoke }
    this.gibColors = FACT_GIBS;
  }

  get bodyBob() { return this.moving && Math.floor(this.animTime * 7) % 2 ? 1 : 0; }

  /** Where fist `side` (-1 back / 1 front) sits: hanging from its wrist socket. */
  wrist(side) {
    return { x: this.x + this.facing * side * 27, y: this.y - 22 + this.bodyBob };
  }

  update(dt, world) {
    super.update(dt, world);
    this.updateFists(dt, world);
  }

  think(dt, world) {
    const c = this.cfg;
    const p = this.target(world);
    switch (this.state) {
      case 'chase':
        if (p.dead) return;
        if (this.distanceTo(p) > 140) this.moveToward(world, p.x, p.y, this.speed, dt);
        this.faceToward(p.x);
        if (this.attackCooldown <= 0 && this.distanceTo(p) < c.fistReach) {
          const fist = this.fists.find((fi) => fi.side === this.nextSide && fi.state === 'home') || this.fists.find((fi) => fi.state === 'home');
          if (!fist) break;
          this.readyFist = fist;
          this.setState('windup');
          Sound.play('fistCharge', 0.1);
        }
        break;
      case 'windup': {
        const fi = this.readyFist;
        const w = this.wrist(fi.side);
        if (!p.dead && this.stateTime < c.punchWindup - c.aimLockAt) { this.faceToward(p.x); this.aim = angleTo(w.x, w.y + 22, p.x, p.y); }
        // the booster lighting up before launch
        if (vrand(0, 1) < 0.6) world.effects.burst(w.x, w.y + 2, { count: 1, colors: ROCKET_FX.exhaust, speed: [10, 40], life: [0.1, 0.25], up: -20 });
        if (this.stateTime >= c.punchWindup) this.launch(world, fi);
        break;
      }
    }
  }

  launch(world, fi) {
    const c = this.cfg;
    const w = this.wrist(fi.side);
    this.rockets.push({ x: w.x, y: w.y, angle: this.aim, speed: c.fistSpeed, travelled: 0, smoke: 0 });
    fi.state = 'empty';
    fi.load = c.reloadTime;
    this.nextSide = -fi.side;
    world.shake(4, 0.15);
    // a kick of fire and smoke out of the socket
    world.effects.burst(w.x, w.y, { count: 12, colors: ROCKET_FX.exhaust, speed: [40, 140], life: [0.15, 0.35] });
    world.effects.smoke(w.x, w.y, { count: 4, radius: 8, life: 0.6, rise: 14, colors: ROCKET_FX.smoke });
    Sound.play('fistLaunch');
    this.setState('chase');
    this.attackCooldown = c.punchEvery;
  }

  updateFists(dt, world) {
    const c = this.cfg;
    // empty sockets loading a new fist; it clamps into place with a clunk and a puff of steam
    for (const fi of this.fists) {
      if (fi.state !== 'empty' || this.dead) continue;
      fi.load -= dt;
      if (fi.load > 0) continue;
      fi.state = 'home';
      const w = this.wrist(fi.side);
      world.effects.burst(w.x, w.y - 2, { count: 8, colors: FACT_SPARKS, speed: [40, 120], life: [0.1, 0.25] });
      world.effects.smoke(w.x, w.y - 4, { count: 3, radius: 6, life: 0.5, rise: 18, colors: ['#c8ccd4', '#8a909a'] });
      Sound.play('rocketReload', 0.05);
    }
    for (const r of this.rockets) {
      r.speed = Math.min(c.fistMaxSpeed, r.speed + c.fistAccel * dt);
      const step = r.speed * dt;
      r.x += Math.cos(r.angle) * step;
      r.y += Math.sin(r.angle) * step;
      r.travelled += step;
      // a trail of fire and smoke behind it
      r.smoke -= dt;
      if (r.smoke <= 0) {
        r.smoke = 0.03;
        const bx = r.x - Math.cos(r.angle) * 13;
        const by = r.y - Math.sin(r.angle) * 13;
        world.effects.burst(bx, by, { count: 2, colors: ROCKET_FX.exhaust, speed: [10, 50], life: [0.1, 0.25], size: [1, 3] });
        world.effects.smoke(bx, by, { count: 1, radius: 5, life: 0.5, rise: 8, colors: ROCKET_FX.smoke });
      }
      const gy = r.y + 22;   // the point on the floor under it
      const hitHero = world.allies.some((a) => dist(a.hx ?? a.x, a.hy ?? a.y, r.x, r.y) < c.fistRadius + a.radius);
      const hitSolid = world.dungeon.isSolidAt(r.x, gy) || world.barrierAt(r.x, r.y, c.fistRadius * 0.6);
      if (hitHero || hitSolid || r.travelled >= c.fistReach) this.explode(world, r);
    }
    removeDead(this.rockets);
  }

  /** A fist goes off: everyone near is hurt and thrown back, and the cover round it is blown apart. */
  explode(world, r) {
    const c = this.cfg;
    r.dead = true;
    const x = r.x;
    const y = r.y + 22;
    const b = world.barrierAt(r.x, r.y, c.fistRadius);
    if (b) b.absorb(c.damage, world, r.x, r.y);
    for (const a of world.allies) {
      if (dist(a.x, a.y, x, y) < c.blastRadius + a.radius && a.knockback) a.knockback(angleTo(x, y, a.x, a.y), 240);
    }
    enemyBlast(world, x, y, c.blastRadius, c.damage);
    rocketBlastFx(world, x, y, c.blastRadius);
    world.run?.destroyObstacles(x, y, c.destroyRadius);
    world.shake(6, 0.25);
    Sound.play('rocketBoom', 0.05);
  }

  drawTelegraph(ctx) {
    if (this.state !== 'windup' || !this.readyFist) return;
    const w = this.wrist(this.readyFist.side);
    const c = this.cfg;
    const k = this.stateTime / c.punchWindup;
    const x0 = w.x;
    const y0 = w.y + 22;
    const ex = x0 + Math.cos(this.aim) * c.fistReach;
    const ey = y0 + Math.sin(this.aim) * c.fistReach;
    Telegraph.line(ctx, x0, y0, ex, ey, c.fistRadius * 2, k);
    Telegraph.circle(ctx, ex, ey, c.blastRadius, k);
  }

  drawGround(ctx) {
    super.drawGround(ctx);
    for (const r of this.rockets) drawShadow(ctx, r.x, r.y + 22, 14, 5, 0.3);
  }

  /** A fist hanging from its wrist: shaking and glowing at the booster as it's about to launch. */
  drawHomeFist(ctx, fi) {
    const img = Sprites.factory.fist;
    const w = this.wrist(fi.side);
    const charging = this.state === 'windup' && this.readyFist === fi;
    const shake = charging ? Math.round(Math.sin(this.animTime * 50) * 1.5) : 0;
    ctx.globalAlpha = this.spawnAlpha;
    drawRotated(ctx, img, w.x + shake, w.y, 2, 10, Math.PI / 2, this.facing < 0);
    ctx.globalAlpha = 1;
    if (charging) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, w.x, w.y, 6 + this.stateTime / this.cfg.punchWindup * 8, FACT_HOT, 0.8);
      ctx.restore();
    }
  }

  /** A new fist sliding down out of the socket in the last moments of loading. */
  drawLoadingFist(ctx, fi) {
    const w = this.wrist(fi.side);
    const slide = this.cfg.loadSlide;
    const k = clamp(1 - fi.load / slide, 0, 1);
    // the empty socket glows
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, w.x, w.y - 1, 6, FACT_HOT, 0.5 + Math.sin(this.animTime * 10) * 0.2);
    ctx.restore();
    if (k <= 0) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(w.x - 20, w.y - 1, 40, 50);   // only what's out of the socket shows
    ctx.clip();
    ctx.globalAlpha = this.spawnAlpha;
    drawRotated(ctx, Sprites.factory.fist, w.x, w.y - (1 - easeInOut(k)) * 24, 2, 10, Math.PI / 2, this.facing < 0);
    ctx.restore();
  }

  drawRocket(ctx, r) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const bx = r.x - Math.cos(r.angle) * 13;
    const by = r.y - Math.sin(r.angle) * 13;
    PFX.glow(ctx, bx, by, 12, ROCKET_FX.hot, 0.9);
    PFX.flame(ctx, bx, by, 8, 10 + Math.sin(this.animTime * 40) * 3, this.animTime * 10, ROCKET_FX.exhaust);
    ctx.restore();
    drawRotated(ctx, Sprites.factory.fist, r.x, r.y, 13, 10, r.angle, Math.cos(r.angle) < 0);
  }

  draw(ctx) {
    // the back fist behind the body, the front one in front
    const drawFist = (fi) => (fi.state === 'home' ? this.drawHomeFist(ctx, fi) : this.drawLoadingFist(ctx, fi));
    for (const fi of this.fists) if (fi.side < 0) drawFist(fi);
    this.drawFrame(ctx, this.currentFrame(), this.anchor, this.spawnAlpha);
    for (const fi of this.fists) if (fi.side > 0) drawFist(fi);
    for (const r of this.rockets) this.drawRocket(ctx, r);
    this.drawHealthBar(ctx);
  }
}

/** A frame's silhouette tinted Stealth's red (made once per frame, kept on it): her cloak's shimmer and afterimages. */
function stealthGhost(frame) {
  if (frame.ghost) return frame.ghost;
  const src = frame.flash;
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = 'rgb(255, 90, 80)';
  x.fillRect(0, 0, c.width, c.height);
  frame.ghost = c;
  return c;
}

/**
 * Draws `img` as horizontal bands, each shifted sideways by offset(i, bandY) px: a glitch, or the ripple of her cloak
 * bending the light. Anchored and flipped like drawSprite.
 */
function drawSliced(ctx, img, x, y, ax, ay, flip, alpha, band, offset) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(Math.round(x), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  for (let sy = 0, i = 0; sy < img.height; sy += band, i++) {
    const h = Math.min(band, img.height - sy);
    ctx.drawImage(img, 0, sy, img.width, h, -ax + Math.round(offset(i, sy)), -ay + sy, img.width, h);
  }
  ctx.restore();
}

/**
 * Stealth (stage 3): cloaked, she can't be seen (only the ripple of light bending round her, a flicker of data bits,
 * and now and then a glitch that shows her for a blink) or hurt. Near you she
 * decloaks and dashes through you (damage and bleeding); after a dash she chases you until you're in reach to dash
 * again, and after two, she cloaks again.
 */
class Stealth extends Enemy {
  constructor(x, y) {
    super('stealth', x, y);
    this.anchor = { x: 40, y: 66 };   // (an 80x80 frame: room above her for her floating hair)
    this.cloak = 1;          // 0 seen .. 1 fully cloaked (drawing; `cloaked` decides hits)
    this.cloaked = true;
    this.dashesLeft = this.cfg.dashes;
    this.attackAngle = 0;
    this.setState('stalk');
    this.attackCooldown = rand(0.8, 1.5);
    this.gibColors = FACT_GIBS;
    this.trail = [];         // afterimages of her dash: { x, y, frame, flip, t }
    this.trailGap = 0;
    this.glitch = 0;         // s left of a glitch showing her while cloaked
    this.glitchIn = rand(1, 2.5);
    this.revealT = 9;        // s since she decloaked (the scan-in)
  }

  /** Her hair floats even standing still: a quicker idle than most. */
  currentFrame() {
    if (this.moving) return this.frames.walk[Math.floor(this.animTime * 8) % 4];
    return this.frames.idle[Math.floor(this.animTime * 5) % 4];
  }

  takeDamage(amount, world) {
    if (this.cloaked) return false;
    return super.takeDamage(amount, world);
  }

  /** Stuns and confusion don't stick while cloaked (there's nothing there to hit). */
  stun(duration) {
    if (this.cloaked) return;
    super.stun(duration);
    if (this.stunTime > 0 && this.state === 'reveal') this.setState('hunt');
  }

  confuse(duration, world) { if (!this.cloaked) super.confuse(duration, world); }

  update(dt, world) {
    super.update(dt, world);
    // her cloak fading in and out (drawing), bits of data flickering off her while she's hidden
    const want = this.state === 'stalk' || this.state === 'cloaking' ? 1 : 0;
    this.cloak += clamp(want - this.cloak, -dt * 5, dt * 2);
    this.revealT += dt;
    if (this.cloak > 0.5 && vrand(0, 1) < dt * 10) {
      world.effects.burst(this.x + vrand(-10, 10), this.y - vrand(4, 44), { count: 1, colors: STEALTH_RED.slice(2), speed: [4, 14], life: [0.3, 0.7], up: 14, gravity: -20, size: [1, 2] });
    }
    // now and then the cloak glitches, showing her for a blink
    if (this.cloaked && this.cloak > 0.9) {
      this.glitch -= dt;
      this.glitchIn -= dt;
      if (this.glitchIn <= 0) { this.glitch = rand(0.06, 0.14); this.glitchIn = rand(1.2, 2.8); }
    } else this.glitch = 0;
    // afterimages while she dashes
    this.trailGap -= dt;
    if (this.state === 'dash' && this.trailGap <= 0) {
      this.trailGap = 0.025;
      this.trail.push({ x: this.x, y: this.y, frame: this.currentFrame(), flip: this.facing < 0, t: 0 });
    }
    for (const t of this.trail) t.t += dt;
    while (this.trail.length && this.trail[0].t > 0.3) this.trail.shift();
  }

  think(dt, world) {
    const c = this.cfg;
    const p = this.target(world);
    switch (this.state) {
      case 'stalk':
        // hidden: creeping up on you
        if (p.dead) return;
        this.moveToward(world, p.x, p.y, c.cloakSpeed, dt);
        if (this.attackCooldown <= 0 && this.distanceTo(p) < c.dashRange) this.reveal(world, p);
        break;
      case 'chase':   // (back from a stun or confusion)
      case 'hunt':
        // seen, chasing you down for the next dash
        if (p.dead) return;
        this.moveToward(world, p.x, p.y, this.speed, dt);
        if (this.stateTime > 0.35 && this.distanceTo(p) < c.dashRange) this.reveal(world, p);
        break;
      case 'reveal':
        if (this.stateTime < c.dashWindup * 0.6 && !p.dead) { this.attackAngle = angleTo(this.x, this.y, p.x, p.y); this.faceToward(p.x); }
        if (this.stateTime >= c.dashWindup) {
          this.dashTime = (Math.min(this.distanceTo(p), c.dashRange) + c.dashOver) / c.dashSpeed;
          this.dashHit = new Set();
          this.setState('dash');
          Sound.play('dash', 0.08);
        }
        break;
      case 'dash': {
        const x0 = this.x;
        const y0 = this.y;
        world.dungeon.move(this, Math.cos(this.attackAngle) * c.dashSpeed * dt, Math.sin(this.attackAngle) * c.dashSpeed * dt);
        this.moving = true;
        for (const a of world.allies) {
          if (this.dashHit.has(a) || pointSegmentDistance(a.x, a.y, x0, y0, this.x, this.y) > c.dashWidth / 2 + a.radius) continue;
          this.dashHit.add(a);
          if (a.hurt(c.damage, world, x0, y0)) a.bleed?.(stageDamage(world, c.bleedDps), c.bleedTime, world);
        }
        // an afterimage streak behind her
        if (vrand(0, 1) < 0.8) world.effects.burst(this.x, this.y - 20, { count: 2, colors: ['#c8ccd4', '#ff5a4a'], speed: [5, 20], life: [0.15, 0.3] });
        const stuck = dist(x0, y0, this.x, this.y) < c.dashSpeed * dt * 0.3;
        if (this.stateTime >= this.dashTime || stuck) {
          this.dashesLeft--;
          if (this.dashesLeft > 0) this.setState('hunt');
          else { this.setState('cloaking'); Sound.play('phantomVanish', 0.15); }
        }
        break;
      }
      case 'cloaking':
        if (this.stateTime >= c.cloakTime) {
          this.cloaked = true;
          this.dashesLeft = c.dashes;
          this.attackCooldown = c.cooldown;
          this.setState('stalk');
        }
        break;
    }
  }

  reveal(world, p) {
    this.cloaked = false;
    this.attackAngle = angleTo(this.x, this.y, p.x, p.y);
    this.faceToward(p.x);
    this.setState('reveal');
    if (this.cloak > 0.5) {
      this.revealT = 0;
      world.effects.burst(this.x, this.y - 22, { count: 18, colors: STEALTH_RED.slice(2), speed: [30, 120], life: [0.2, 0.45], size: [1, 2] });
      Sound.play('phantomAppear', 0.1);
    }
  }

  drawTelegraph(ctx) {
    if (this.state !== 'reveal') return;
    const r = this.cfg.dashRange + this.cfg.dashOver;
    Telegraph.line(ctx, this.x, this.y, this.x + Math.cos(this.attackAngle) * r, this.y + Math.sin(this.attackAngle) * r, this.cfg.dashWidth, this.stateTime / this.cfg.dashWindup);
  }

  drawGround(ctx) {
    if (this.cloak < 0.8) drawShadow(ctx, this.x, this.y + 9, this.radius, this.radius * 0.4, 0.3 * (1 - this.cloak));
    this.drawTelegraph(ctx);
  }

  draw(ctx) {
    const f = this.currentFrame();
    const A = this.anchor;
    const flip = this.facing < 0;
    const t = this.animTime;
    // her dash's afterimages, fading red ghosts behind her
    if (this.trail.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const g of this.trail) drawSprite(ctx, stealthGhost(g.frame), g.x, g.y, A.x, A.y, g.flip, 0.35 * (1 - g.t / 0.3));
      ctx.restore();
    }
    if (this.preview) {
      this.drawFrame(ctx, f, A, this.spawnAlpha * 0.6);
    } else if (this.cloak >= 0.98) {
      // fully cloaked: the light bending round her, a faint rippling outline...
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawSliced(ctx, stealthGhost(f), this.x, this.y, A.x, A.y, flip, 0.07 + Math.sin(t * 5) * 0.025, 3, (i) => Math.sin(t * 7 + i * 0.9) * 1.5);
      ctx.restore();
      // ...and in a glitch, her for a blink, torn into shifted bands
      if (this.glitch > 0) {
        drawSliced(ctx, f.img, this.x, this.y, A.x, A.y, flip, 0.45 * this.spawnAlpha, 4, (i) => ((i * 7 + Math.floor(t * 40)) % 5 - 2) * 2);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawSliced(ctx, stealthGhost(f), this.x + 2, this.y, A.x, A.y, flip, 0.3, 4, (i) => ((i * 3 + Math.floor(t * 40)) % 5 - 2) * 3);
        ctx.restore();
      }
    } else if (this.cloak > 0.02) {
      // fading in or out: torn into bands that drift apart the more cloaked she is, a red scan line over her
      const k = this.cloak;
      drawSliced(ctx, f.img, this.x, this.y, A.x, A.y, flip, this.spawnAlpha * (1 - k * 0.9), 2, (i) => Math.sin(t * 30 + i * 1.7) * k * 6);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawSliced(ctx, stealthGhost(f), this.x, this.y, A.x, A.y, flip, 0.5 * Math.sin(k * Math.PI), 2, (i) => Math.sin(t * 30 + i * 1.7 + 1) * k * 8);
      const sy = this.y - 44 + 52 * (this.state === 'cloaking' ? 1 - k : k);
      ctx.fillStyle = `rgba(${STEALTH_GLOW}, ${0.8 * Math.sin(k * Math.PI)})`;
      ctx.fillRect(Math.round(this.x - 14), Math.round(sy), 28, 1);
      ctx.restore();
    } else {
      this.drawFrame(ctx, f, A, this.spawnAlpha);
      // just decloaked: a scan line sweeping down her, the light settling
      if (this.revealT < 0.35) {
        const k = this.revealT / 0.35;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawSprite(ctx, stealthGhost(f), this.x, this.y, A.x, A.y, flip, 0.6 * (1 - k));
        ctx.fillStyle = `rgba(${STEALTH_GLOW}, ${1 - k})`;
        ctx.fillRect(Math.round(this.x - 16), Math.round(this.y - 44 + 52 * k), 32, 2);
        ctx.restore();
      }
    }
    // the glow of her visor and plugs, always faintly there: the tell that gives her away
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const hidden = this.cloak;
    PFX.glow(ctx, this.x + this.facing * 4, this.y - 37, 4, STEALTH_GLOW, (0.5 - hidden * 0.35) * this.spawnAlpha);
    if (this.state === 'dash') PFX.glow(ctx, this.x, this.y - 22, 18, STEALTH_GLOW, 0.45);
    if (this.state === 'reveal') PFX.glow(ctx, this.x + this.facing * 10, this.y - 24, 6 + this.stateTime / this.cfg.dashWindup * 8, FACT_RED, 0.7);
    ctx.restore();
    if (!this.cloaked) this.drawHealthBar(ctx);
  }
}

/**
 * Gas enigma (stage 3): a hooded robot that hovers in a swirl of its own poison gas (standing near it poisons you),
 * and fills the floor round you with clouds of it: up to three at once, each lasting 10s.
 */
class GasEnigma extends Enemy {
  constructor(x, y) {
    super('gasEnigma', x, y);
    this.flying = true;
    this.hitOffY = 22;
    this.barOffset = 58;
    this.clouds = [];
    this.castTimer = this.cfg.castEvery * rand(0.3, 0.6);
    this.auraTimer = 0;
    this.gibColors = ['#3a3e46', '#8a909a', '#7ab84a'];
  }

  think(dt, world) {
    const c = this.cfg;
    const p = this.target(world);
    // the gas round it poisons anyone standing close
    this.auraTimer -= dt;
    if (this.auraTimer <= 0) {
      this.auraTimer = 0.4;
      for (const a of world.heroes) if (!a.dead && dist(a.x, a.y, this.x, this.y) < c.auraRadius + a.radius * 0.4) a.poison?.(stageDamage(world, c.poisonDps), c.poisonTime, world);
    }
    if (vrand(0, 1) < dt * 6) {
      const a = vrand(0, TAU);
      world.effects.smoke(this.x + Math.cos(a) * c.auraRadius * 0.7, this.y + Math.sin(a) * c.auraRadius * 0.35, { count: 1, radius: 8, life: 0.9, rise: 10, colors: FACT_GAS_COLORS });
    }
    if (p.dead) return;
    switch (this.state) {
      case 'chase':
        kite(this, world, p, dt);
        this.castTimer -= dt;
        this.clouds = this.clouds.filter((t) => t > world.time);
        if (this.castTimer <= 0 && this.clouds.length < c.maxClouds && this.distanceTo(p) < c.castRange) {
          // a spot beside you, so the cloud catches you unless you move
          const a = rand(0, TAU);
          const pt = world.dungeon.freePoint(p.x + Math.cos(a) * rand(10, 40), p.y + Math.sin(a) * rand(6, 24), 8, 6);
          this.castAt = pt;
          this.setState('cast');
          Sound.play('magic', 0.12);
        }
        break;
      case 'cast':
        if (this.stateTime >= c.castTime) {
          gasCloud(world, this.castAt.x, this.castAt.y, c.cloudRadius, c.cloudLife, c);
          this.clouds.push(world.time + c.cloudLife);
          world.effects.smoke(this.castAt.x, this.castAt.y, { count: 8, radius: 22, life: 0.9, rise: 14, colors: FACT_GAS_COLORS });
          Sound.play('splash', 0.1);
          this.castTimer = c.castEvery + rand(0, 0.8);
          this.setState('chase');
        }
        break;
    }
  }

  drawGround(ctx) {
    drawShadow(ctx, this.x, this.y + 8, 12, 4, 0.25);
    drawGasCloud(ctx, this.x, this.y, this.cfg.auraRadius, 0.75 * this.spawnAlpha, this.animTime, 3);
    if (this.state === 'cast' && this.castAt) Telegraph.circle(ctx, this.castAt.x, this.castAt.y, this.cfg.cloudRadius, this.stateTime / this.cfg.castTime, FACT_GAS);
  }

  draw(ctx) {
    const bob = Math.round(Math.sin(this.animTime * 2.5) * 2) - 4;
    ctx.save();
    ctx.translate(0, bob);
    this.drawFrame(ctx, this.frames.idle[Math.floor(this.animTime * 3) % 2], this.anchor, this.spawnAlpha);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const k = this.state === 'cast' ? this.stateTime / this.cfg.castTime : 0;
    PFX.glow(ctx, this.x, this.y - 16 + bob, 8 + k * 10, FACT_GAS, (0.35 + k * 0.5) * this.spawnAlpha);
    ctx.restore();
    this.drawHealthBar(ctx);
  }
}

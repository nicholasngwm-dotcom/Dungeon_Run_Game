// =============================================================
//  B0MB3R (the Robot Factory's boss, any stage)
//
//  An elite war mech: a squat armoured hull on one big jet, a domed turret head with one red eye,
//  a bomb mortar on each shoulder and a heavy cannon at each side of the hull, pointing forwards (see drawBomb3r). It drifts round the hero over everything, and
//  takes turns between its attacks (CONFIG.bomb3r):
//    Bombard: its mortars fire bombs straight up out of sight, again and again; each comes raining
//             back down on a spot marked on the floor round the hero.
//    Cluster: two big shells (four in phase 2's Barrage) from its cannons, fired straight one after another; each explodes where it was aimed
//             (or on whatever it hits first) and bursts into a ring of smaller shots.
//  If the hero gets far from it, it jets up out of sight and comes down on them (it can't be hurt
//  while it's up, or on the way up or down); landing blasts the floor round it.
//  Phase 2 (below half hp): it bombards and lobs cluster shells at once (Barrage), and adds:
//    Lasers:      a laser from each cannon, one sweeping clockwise and one anticlockwise across the
//                 hero, the second firing a moment after the first.
//    Bullet hell: both cannons spin out spirals of shots.
//  (x, y) is the ground point under it; it hovers above it.
// =============================================================

const BOMB3R_INTRO = 2.6;
const SKY_BOMB_HEIGHT = 560;   // how far up a mortar bomb climbs out of sight before it falls      // seconds it takes to jet down into its bay
const BOMB3R_HIGH = 460;       // how far up it goes when it jets out of sight

/**
 * A bomb fired straight up from (x0, y0): it climbs out of sight over `up` s, then falls straight down onto the floor
 * at (x1, y1) over `fall` s, the spot marked (and its shadow growing) the whole time, and lands with onLand(world).
 */
function skyBomb(world, x0, y0, x1, y1, { up, fall, radius, rgb, onLand }) {
  const total = up + fall;
  const img = Sprites.projectiles.bombShell;
  world.effects.add(total, (ctx, t) => {
    Telegraph.circle(ctx, x1, y1, radius, t, rgb);
    const k = clamp((t * total - up) / fall, 0, 1);
    if (k > 0) drawShadow(ctx, x1, y1, 3 + k * 9, 1 + k * 4, 0.1 + k * 0.3);
  }, true);
  world.effects.add(total, (ctx, t) => {
    const s = t * total;
    if (s < up) {
      // climbing out of the mortar, nose up, a smoke trail behind it
      const k = s / up;
      const y = y0 - SKY_BOMB_HEIGHT * k * (0.6 + 0.4 * k);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.beam(ctx, x0, y + 8, Math.PI / 2, 14, 4, ['#7a1a0a', '#ff4a1a', '#ffe8c0'], 2, true);
      ctx.restore();
      drawRotated(ctx, img, x0, y, img.width / 2, img.height / 2, Math.PI);
      return;
    }
    // falling straight down, speeding up, a glint of its light as it comes
    const k = (s - up) / fall;
    const y = y1 - 20 - SKY_BOMB_HEIGHT * (1 - k * k);
    drawRotated(ctx, img, x1, y, img.width / 2, img.height / 2, Math.sin(s * 14) * 0.12);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, x1, y + 1, 6, FACT_RED, 0.4 + k * 0.4);
    ctx.restore();
  });
  const stage = world.run ? world.run.stage : 0;
  world.after(total, () => { if (!world.run || world.run.stage === stage) onLand(world); });
}

class Bomb3r {
  constructor(x, y) {
    const c = CONFIG.bomb3r;
    this.cfg = c;
    this.x = x;
    this.y = y;
    this.maxHp = c.hp;
    this.hp = c.hp;
    this.radius = 34;
    this.time = 0;
    this.phase = 1;
    this.intro = BOMB3R_INTRO;
    this.introAt = 0;
    this.dying = 0;
    this.dead = false;
    this.flashTime = 0;
    this.lift = BOMB3R_HIGH;   // how high above its hover it is (jetting up and down)

    this.state = 'float';      // float | jetUp | air | jetDown | bombard | cluster | barrage | lasers | hell
    this.t = 0;
    this.attackTimer = 1.8;
    this.attackStep = 0;
    this.jetCooldown = c.jet.cooldown;
    this.orbit = rand(0, TAU);
    this.orbitDir = Math.random() < 0.5 ? 1 : -1;
    this.beams = [];           // phase 2 lasers: { side, angle, dir, start, end, live, tick }
    this.recoil = [0, 0];      // per cannon (left, right): drawing only
    this.lobKick = [0, 0];     // per mortar
    this.spin = 0;
  }

  get name() { return 'B0MB3R'; }
  get title() { return 'Elite of the Robot Factory'; }
  get defeatText() { return 'B0MB3R goes down in a ball of fire.'; }

  get bob() { return Math.sin(this.time * 2.2) * 3; }
  get drawY() { return this.y - this.cfg.hover + this.bob - this.lift; }
  get hx() { return this.x; }
  get hy() { return this.drawY - 50; }
  /** The red eye in its turret head. */
  get eye() { return { x: this.x, y: this.drawY - 64 }; }
  /** The muzzle of cannon `side` (-1 left, 1 right): the cluster shells, the lasers and the bullet hell. */
  muzzle(side) { return { x: this.x + side * 45, y: this.drawY - 25 }; }
  /** The mouth of mortar `side`: the bombs it fires up into the sky. */
  mortar(side) { return { x: this.x + side * 46, y: this.drawY - 80 }; }

  /** In the air (jetting up, out of sight, or coming down): nothing can touch it. */
  get jetting() { return this.state === 'jetUp' || this.state === 'air' || this.state === 'jetDown'; }
  get targetable() { return this.intro <= 0 && this.dying <= 0 && !this.dead && !this.jetting; }
  getTargets() { return this.targetable ? [this] : []; }

  get bars() {
    if (this.intro > 0 || this.dying > 0 || this.dead) return [];
    return [{ part: this, x: this.x, y: this.drawY - BOMB3R_SPRITE.ay - 6, w: 110, color: '#ff4a3a', marker: this.cfg.phase2At, locked: this.jetting, lockedText: 'AIRBORNE' }];
  }

  knockback() {}
  stun() {}

  takeDamage(amount, world) {
    if (!this.targetable) return false;
    this.hp -= amount;
    this.flashTime = 0.1;
    if (this.hp <= 0) {
      this.hp = 0;
      this.die(world);
      return true;
    }
    if (this.phase === 1 && this.hp <= this.maxHp * this.cfg.phase2At) this.enterPhase2(world);
    return true;
  }

  // ---------------------------------------------------------
  //  UPDATE
  // ---------------------------------------------------------

  update(dt, world) {
    this.time += dt;
    this.flashTime -= dt;
    this.recoil = this.recoil.map((r) => Math.max(0, r - dt));
    this.lobKick = this.lobKick.map((r) => Math.max(0, r - dt));
    this.spin += dt * 30;
    if (this.intro > 0) return this.updateIntro(dt, world);
    if (this.dying > 0) return this.updateDeath(dt, world);
    this.t += dt;
    this.jetCooldown -= dt;
    this.exhaust(world);
    switch (this.state) {
      case 'float': this.updateFloat(dt, world); break;
      case 'jetUp': this.updateJetUp(dt, world); break;
      case 'air': this.updateAir(dt, world); break;
      case 'jetDown': this.updateJetDown(dt, world); break;
      case 'bombard': this.drift(dt, world, 0.6); this.updateBombard(dt, world, this.cfg.bombard.time); break;
      case 'cluster': this.drift(dt, world, 0.4); this.updateCluster(dt, world); break;
      case 'barrage': this.drift(dt, world, 0.4); this.updateBarrage(dt, world); break;
      case 'lasers': this.updateLasers(dt, world); break;
      case 'hell': this.drift(dt, world, 0.3); this.updateHell(dt, world); break;
    }
    this.contactDamage(world);
  }

  setState(s) {
    this.state = s;
    this.t = 0;
  }

  /** Clamps a ground point into the room, leaving headroom for its tall body under the north wall. */
  clampToFloor(world, x, y) {
    const b = world.dungeon.floorBounds;
    return { x: clamp(x, b.left + 60, b.right - 60), y: clamp(y, b.top + 110, b.bottom - 30) };
  }

  driftToward(tx, ty, speed, dt) {
    const d = dist(this.x, this.y, tx, ty);
    if (d < 1) return;
    const s = Math.min(d, speed * dt);
    this.x += ((tx - this.x) / d) * s;
    this.y += ((ty - this.y) / d) * s;
  }

  /** Circles the hero at its orbit radius (`k`: how fast, of its full speed). */
  drift(dt, world, k = 1) {
    const c = this.cfg;
    const p = world.player;
    this.orbit += dt * 0.45 * this.orbitDir;
    const t = this.clampToFloor(world, p.x + Math.cos(this.orbit) * c.orbitRadius, p.y + Math.sin(this.orbit) * c.orbitRadius * 0.6);
    this.driftToward(t.x, t.y, c.speed * k, dt);
  }

  /** The jet's exhaust: sparks and smoke dropping from under it. Visual only. */
  exhaust(world) {
    if (vrand(0, 1) > 0.5) return;
    world.effects.burst(this.x + vrand(-5, 5), this.drawY + 2, { count: 1, colors: ['#ffe0a0', '#ff8a3a', '#ff3a2a'], speed: [20, 60], life: [0.15, 0.3], gravity: 200, size: [1, 2] });
  }

  updateFloat(dt, world) {
    const c = this.cfg;
    const p = world.player;
    this.drift(dt, world);
    if (p.dead) return;
    // too far from the hero: it jets up and comes down on them
    if (this.jetCooldown <= 0 && dist(this.x, this.y, p.x, p.y) > c.farRange) return this.startJet(world);
    this.attackTimer -= dt;
    if (this.attackTimer > 0) return;
    if (this.phase === 1) {
      this.setState(this.attackStep++ % 2 === 0 ? 'bombard' : 'cluster');
    } else {
      this.setState(['barrage', 'lasers', 'hell'][this.attackStep++ % 3]);
    }
    this.bombTimer = 0;
    this.bombQueue = null;
    this.shellsLeft = c.cluster.shells[this.phase - 1];
    this.shellTimer = c.cluster.windup;
    this.beams = [];
    if (this.state === 'lasers') this.startLasers(world);
    if (this.state === 'hell') Sound.play('burstCharge');
    if (this.state === 'cluster' || this.state === 'barrage') Sound.play('fistCharge', 0.1);
  }

  toFloat() {
    this.setState('float');
    this.beams = [];
    this.attackTimer = this.cfg.attackInterval[this.phase - 1];
    if (vrand(0, 1) < 0.35) this.orbitDir *= -1;
  }

  // ---------- jetting up and coming down ----------

  startJet(world) {
    this.setState('jetUp');
    this.beams = [];
    Sound.play('rocketJump');
    world.effects.smoke(this.x, this.y, { count: 10, radius: 26, life: 1, rise: 20, colors: ['#3a3e46', '#5a5e66', '#8a909a'] });
  }

  updateJetUp(dt, world) {
    const J = this.cfg.jet;
    const k = clamp(this.t / J.upTime, 0, 1);
    this.lift = BOMB3R_HIGH * k * k;
    if (this.t < J.upTime) return;
    // out of sight: picks a spot near the hero to come down on
    const p = world.player;
    const a = rand(0, TAU);
    const spot = this.clampToFloor(world, p.x + Math.cos(a) * J.near, p.y + Math.sin(a) * J.near * 0.6);
    this.x = spot.x;
    this.y = spot.y;
    this.setState('air');
  }

  updateAir(dt, world) {
    if (this.t >= this.cfg.jet.airTime) { this.setState('jetDown'); Sound.play('rocketLaunch'); }
  }

  updateJetDown(dt, world) {
    const J = this.cfg.jet;
    const k = clamp(this.t / J.downTime, 0, 1);
    this.lift = BOMB3R_HIGH * (1 - k) * (1 - k);
    if (this.t < J.downTime) return;
    this.lift = 0;
    this.landBlast(world, J.landRadius, J.landDamage);
    this.jetCooldown = J.cooldown;
    this.toFloat();
    this.attackTimer = Math.min(this.attackTimer, 0.8);
  }

  /** Touching down: a blast of jet fire round it. */
  landBlast(world, r, damage) {
    if (damage > 0) hitAround(world, this.x, this.y, r, damage, 220);
    const { x, y } = this;
    world.effects.add(0.45, (ctx, t) => {
      ctx.save();
      ctx.globalAlpha = 1 - t;
      PFX.ring(ctx, x, y, r * (0.3 + t * 0.9), r * 0.55 * (0.3 + t * 0.9), '#ffb0a0', 2, { thick: 2 });
      ctx.restore();
    }, true);
    world.effects.flames(x, y, { count: 8, spread: r * 0.6, height: 28, width: 12, life: 0.5, colors: ENEMY_FIRE_COLORS });
    world.effects.smoke(x, y, { count: 12, radius: r * 0.5, life: 1, rise: 24, colors: ['#3a3e46', '#5a5e66', '#8a909a'] });
    world.shake(9, 0.35);
    Sound.play('explosion');
  }

  // ---------- bombard ----------

  /**
   * Its mortars take turns firing bombs straight up out of sight; each volley comes raining back down round one hero,
   * scattered round where they're heading. The heroes take turns being the target (a shuffled round of everyone standing, each getting the same random number of bombs, then another), so with
   * several heroes the bombs are shared out evenly.
   */
  nextBombTarget(world) {
    const alive = world.players.filter((h) => !h.dead);
    if (!alive.length) return null;
    this.bombQueue = (this.bombQueue || []).filter((h) => alive.includes(h));
    if (!this.bombQueue.length) {
      const q = alive.slice();
      for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(rand(0, i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
      this.bombQueue = q;
      this.bombCount = randInt(this.cfg.bombard.bombs[0], this.cfg.bombard.bombs[1]);   // the same for everyone this round
    }
    return this.bombQueue.shift();
  }

  updateBombard(dt, world, time) {
    const B = this.cfg.bombard;
    this.bombTimer -= dt;
    const p = this.bombTimer <= 0 ? this.nextBombTarget(world) : null;
    if (p) {
      this.bombTimer += B.every;
      const side = (this.bombSide = -(this.bombSide || 1));
      const m = this.mortar(side);
      // scattered round where they're heading, spread round the circle so they don't stack
      const cx = p.x + (p.vx || 0) * B.lead;
      const cy = p.y + (p.vy || 0) * B.lead;
      const n = this.bombCount;
      const a0 = rand(0, TAU);
      const spots = [];
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * TAU + rand(-0.8, 0.8);
        const r = rand(B.scatter[0], B.scatter[1]);
        spots.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.7 });
      }
      spots.forEach((s, i) => {
        const spot = this.clampToFloor(world, s.x, s.y);
        skyBomb(world, m.x, m.y, spot.x, spot.y, {
          up: B.up, fall: B.fall + i * 0.1, radius: B.radius, rgb: Telegraph.red,
          onLand: (w) => enemyBlast(w, spot.x, spot.y, B.radius, B.damage, FACT_SPARKS),
        });
      });
      this.lobKick[side < 0 ? 0 : 1] = 0.12;
      world.effects.burst(m.x, m.y - 4, { count: 6, colors: FACT_SPARKS, speed: [30, 110], life: [0.1, 0.25], up: 60 });
      world.effects.smoke(m.x, m.y - 6, { count: 2, radius: 6, life: 0.6, rise: 30, colors: ['#3a3e46', '#5a5e66', '#8a909a'] });
      Sound.play('catapult', 0.06);
    }
    if (this.t >= time && this.state === 'bombard') this.toFloat();
  }

  // ---------- cluster shells ----------

  /**
   * A big shell fired straight at (x, y) (a point on the floor): it explodes there, or on whatever it hits first,
   * and a ring of smaller shots flies out of the blast.
   */
  fireCluster(world, side, x, y) {
    const C = this.cfg.cluster;
    const m = this.muzzle(side);
    const p = world.player;
    const lift = Math.max(0, p.y - p.hy);   // shots fly at chest height: aim at the chest over the spot
    const spot = this.clampToFloor(world, x, y);
    const a = angleTo(m.x, m.y, spot.x, spot.y - lift);
    const life = dist(m.x, m.y, spot.x, spot.y - lift) / C.speed;
    const burst = (w, bx, by) => {
      enemyBlast(w, bx, by, C.radius, C.damage, FACT_SPARKS);
      const a0 = Math.random() * TAU;
      for (let i = 0; i < C.shards; i++) {
        const sa = a0 + (i / C.shards) * TAU;
        enemyShot(w, bx + Math.cos(sa) * 12, by - lift + Math.sin(sa) * 8, sa, C.shardSpeed, {
          radius: 5, damage: C.shardDamage, sprite: Sprites.projectiles.redOrb, glow: FACT_RED, trail: ['#ff6a5a', '#c81612'], life: 2.4,
        });
      }
    };
    enemyShot(world, m.x + Math.cos(a) * 10, m.y + Math.sin(a) * 10, a, C.speed, {
      radius: 12, damage: C.damage, sprite: Sprites.projectiles.clusterShell, spin: 6, glow: FACT_RED,
      trail: ['#8a909a', '#5a5e66', '#ff6a5a'], life,
      onHit: (shot, w) => burst(w, shot.x, shot.y + lift),
    });
    this.recoil[side < 0 ? 0 : 1] = 0.25;
    world.effects.burst(m.x, m.y, { count: 10, colors: FACT_SPARKS, speed: [40, 140], life: [0.15, 0.3] });
    world.shake(3, 0.12);
    Sound.play('rocketLaunch', 0.1);
  }

  /** Fires the next cluster shell when it's due: the first at the hero, the next where they're likely to dodge to. */
  clusterStep(dt, world) {
    const C = this.cfg.cluster;
    const p = world.player;
    if (this.shellsLeft <= 0) return false;
    this.shellTimer -= dt;
    if (this.shellTimer > 0 || p.dead) return true;
    this.shellTimer = C.gap;
    const n = C.shells[this.phase - 1] - this.shellsLeft;
    const a = rand(0, TAU);
    const off = n === 0 ? 0 : C.spread;
    this.fireCluster(world, n % 2 ? 1 : -1, p.x + Math.cos(a) * off, p.y + Math.sin(a) * off * 0.6);
    this.shellsLeft--;
    return true;
  }

  updateCluster(dt, world) {
    const busy = this.clusterStep(dt, world);
    if (!busy && this.t >= this.cfg.cluster.windup + this.cfg.cluster.settle) this.toFloat();
  }

  /** Phase 2: bombarding and lobbing cluster shells at once. */
  updateBarrage(dt, world) {
    const B = this.cfg.bombard;
    this.updateBombard(dt, world, B.time);
    // a second pair of cluster shells halfway through
    if (this.shellsLeft <= 0 && !this.secondPair && this.t > B.time * 0.5) { this.secondPair = true; this.shellsLeft = this.cfg.cluster.shells[1]; this.shellTimer = 0.2; }
    this.clusterStep(dt, world);
    if (this.t >= B.time) { this.secondPair = false; this.toFloat(); }
  }

  // ---------- lasers ----------

  /**
   * A laser from each cannon across the hero: the left one starts on one side of them and sweeps clockwise, the right
   * one starts on the other side and sweeps anticlockwise; the second fires a moment after the first.
   */
  startLasers(world) {
    const L = this.cfg.lasers;
    const p = world.player;
    const aim = angleTo(this.x, this.drawY - 20, p.hx, p.hy);   // (both cannons sweep across this line)
    const first = Math.random() < 0.5 ? -1 : 1;
    this.beams = [-1, 1].map((side) => ({
      side,
      angle: aim + (side < 0 ? -L.sweep / 2 : L.sweep / 2),
      dir: side < 0 ? 1 : -1,   // (screen angles: + turns clockwise)
      start: L.charge + (side === first ? 0 : L.delay),
      end: null, live: false, tick: 0,
    }));
    Sound.play('guardianCharge');
  }

  updateLasers(dt, world) {
    const L = this.cfg.lasers;
    for (const b of this.beams) {
      const m = this.muzzle(b.side);
      const on = this.t - b.start;
      if (on >= 0 && on < L.time) {
        if (!b.live) { b.live = true; Sound.play('guardianBeam', 0.1); world.shake(6, 0.3); this.recoil[b.side < 0 ? 0 : 1] = 0.2; }
        b.angle += b.dir * (L.sweep / L.time) * dt;
        b.end = castBeam(world, m.x, m.y, b.angle, L.length);
        b.tick -= dt;
        if (b.tick <= 0) {
          b.tick += L.tick;
          hitLine(world, m.x, m.y, b.end, L.width, L.damage, { targets: world.allies.filter((a) => !a.dead && !a.prop) });
        }
        if (vrand(0, 1) < 0.7) world.effects.burst(b.end.x, b.end.y, { count: 2, colors: FACT_SPARKS, speed: [60, 180], life: [0.15, 0.3] });
      } else {
        b.live = false;
        b.end = castBeam(world, m.x, m.y, b.angle, L.length);
      }
    }
    if (this.t >= L.charge + L.delay + L.time) this.toFloat();
  }

  // ---------- bullet hell ----------

  /** Both cannons spin out spirals of shots, turning opposite ways. */
  updateHell(dt, world) {
    const H = this.cfg.hell;
    if (this.t < H.windup) return;
    this.hellTimer = (this.hellTimer || 0) - dt;
    while (this.hellTimer <= 0) {
      this.hellTimer += H.every;
      const spin = (this.t - H.windup) * H.spin;
      for (const side of [-1, 1]) {
        const m = this.muzzle(side);
        for (let i = 0; i < H.arms; i++) {
          const a = side * spin + (i / H.arms) * TAU + (side > 0 ? Math.PI / H.arms : 0);
          enemyShot(world, m.x + Math.cos(a) * 8, m.y + 14 + Math.sin(a) * 6, a, H.speed, {
            radius: 5, damage: H.damage, sprite: Sprites.projectiles.redOrb, glow: FACT_RED, life: 4,
          });
        }
        this.recoil[side < 0 ? 0 : 1] = 0.06;
      }
      Sound.play('revolverShot', 0.05);
    }
    if (this.t >= H.windup + H.time) { this.hellTimer = 0; this.toFloat(); }
  }

  contactDamage(world) {
    if (this.jetting) return;
    for (const p of world.heroes) {
      if (dist(this.x, this.y, p.x, p.y) < this.cfg.contactRadius + p.hw) p.hurt(this.cfg.contactDamage, world, this.x, this.y, { contact: true });
    }
  }

  // ---------------------------------------------------------
  //  EVENTS
  // ---------------------------------------------------------

  enterPhase2(world) {
    this.phase = 2;
    world.banner('B0MB3R OVERCLOCKS', 'Every gun at once');
    Sound.play('bossRoar');
    world.shake(10, 0.6);
    world.effects.burst(this.eye.x, this.eye.y, { count: 50, colors: FACT_SPARKS, speed: [100, 320], life: [0.4, 0.9] });
  }

  die(world) {
    this.dying = 2.8;
    this.beams = [];
    this.lift = 0;
    Sound.play('bossRoar');
    world.banner('B0MB3R DESTROYED!', '');
  }

  /** Blowing apart: explosions all over its chassis, sinking as its jet sputters out, then one last blast. */
  updateDeath(dt, world) {
    this.dying -= dt;
    this.burstT = (this.burstT || 0) - dt;
    if (this.burstT <= 0) {
      this.burstT = 0.2;
      this.flashTime = 0.08;
      const x = this.x + rand(-40, 40);
      const y = this.hy + rand(-36, 30);
      world.effects.burst(x, y, { count: 14, colors: [...FACT_GIBS, '#ff8a3a', '#ffe0a0'], speed: [60, 200], life: [0.3, 0.7], gravity: 380, size: [2, 5] });
      world.effects.flames(x, y + 10, { count: 3, spread: 10, height: 20, width: 10, life: 0.4, colors: ENEMY_FIRE_COLORS });
      world.shake(5, 0.2);
      Sound.play('explosion', 0.1);
    }
    if (this.dying <= 0) {
      this.dead = true;
      world.effects.burst(this.hx, this.hy, { count: 100, colors: [...FACT_GIBS, '#5a5e66', '#ff8a3a', '#ffe0a0'], speed: [100, 360], life: [0.6, 1.4], gravity: 380, size: [3, 6] });
      world.effects.flames(this.x, this.y, { count: 10, spread: 50, height: 40, width: 16, life: 0.8, colors: ENEMY_FIRE_COLORS });
      world.effects.smoke(this.x, this.y - 10, { count: 16, radius: 56, life: 1.6, rise: 34, colors: ['#2a2c30', '#3a3e46', '#5a5e66'] });
      if (world.run) world.run.rubble.push(...Array.from({ length: 6 }, (_, i) => ({ x: this.x + (i - 2.5) * 14, y: this.y + (i % 2) * 8, material: 'stone', seed: i * 7 + 1 })));
      world.shake(16, 0.8);
      Sound.play('rocketBoom');
      world.onBossDefeated();
    }
  }

  /** The entrance: it jets down out of the dark into its bay, and touches down with a blast. */
  updateIntro(dt, world) {
    const before = this.introAt;
    this.introAt += dt;
    this.intro = Math.max(0, BOMB3R_INTRO - this.introAt);
    const fall = BOMB3R_INTRO - 0.6;
    const k = clamp(this.introAt / fall, 0, 1);
    this.lift = BOMB3R_HIGH * (1 - k) * (1 - k);
    if (before < 0.05 && this.introAt >= 0.05) Sound.play('rocketLaunch');
    if (k < 1) world.shake(0.6 + k * 2, 0.1);
    if (before < fall && this.introAt >= fall) this.landBlast(world, this.cfg.jet.landRadius, 0);
    if (this.intro > 0) this.exhaust(world);
  }

  // ---------------------------------------------------------
  //  DRAWING
  // ---------------------------------------------------------

  drawGround(ctx) {
    if (this.dead) return;
    // its shadow, small and faint while it's high up
    const up = clamp(this.lift / BOMB3R_HIGH, 0, 1);
    drawShadow(ctx, this.x, this.y + 4, (34 - this.bob) * (1 - up * 0.7), 10 * (1 - up * 0.7), 0.35 * (1 - up * 0.6));
    // where it's coming down: a target closing in
    if (this.state === 'air' || this.state === 'jetDown') {
      const J = this.cfg.jet;
      const k = this.state === 'air' ? this.t / (J.airTime + J.downTime) : (J.airTime + this.t) / (J.airTime + J.downTime);
      Telegraph.circle(ctx, this.x, this.y, J.landRadius, k);
    }
    // the hot glow of its jet on the floor
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, this.x, this.y + 2, 32, FACT_HOT, 0.28 * (1 - up), 2, 10);
    ctx.restore();
  }

  getDrawables() {
    if (this.dead) return [];
    return [{ y: this.y, draw: (ctx) => this.drawBody(ctx) }];
  }

  drawBody(ctx) {
    if (this.state === 'air') return;
    const S = BOMB3R_SPRITE;
    const charging = (this.state === 'lasers' && this.t < this.cfg.lasers.charge) || (this.state === 'hell' && this.t < this.cfg.hell.windup);
    const shake = charging ? vrand(-1, 1) : 0;
    const x = this.x + shake;
    const y = this.drawY;
    const dying = this.dying > 0;
    const fade = dying ? 0.6 + 0.4 * Math.abs(Math.sin(this.time * 25)) : 1;
    const drop = dying ? (1 - this.dying / 2.8) * 30 : 0;
    // the big jet's flame under it: longer while it's jetting
    const thrust = this.jetting || this.intro > 0 ? 1.8 : 1;
    const flick = 1 + Math.sin(this.time * 40) * 0.15;
    if (!dying || Math.floor(this.time * 10) % 2) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.beam(ctx, x, y + drop - 2, Math.PI / 2, 28 * thrust * flick, 24, ['#7a1a0a', '#ff4a1a', '#ff9a3a', '#ffe8c0'], 2, true);
      PFX.glow(ctx, x, y + drop + 8, 24 * thrust, FACT_HOT, 0.75);
      ctx.restore();
    }
    const f = Sprites.bomb3r;
    const firing = this.recoil[0] > 0 || this.recoil[1] > 0;
    const lobbing = this.lobKick[0] > 0 || this.lobKick[1] > 0;
    const frame = firing && lobbing ? f.both : firing ? f.fire : lobbing ? f.lob : f.idle[Math.floor(this.time * 3) % 2];
    drawSprite(ctx, frame.img, x, y + drop, S.ax, S.ay, false, fade);
    if (this.flashTime > 0) drawSprite(ctx, frame.flash, x, y + drop, S.ax, S.ay, false, 0.8);
    if (dying) return;
    // the eye, and the cannons' mouths glowing as they charge and fire
    const e = this.eye;
    const hot = this.phase === 2 ? 1 : 0;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, e.x + shake, e.y, 10 + hot * 5 + Math.sin(this.time * 5) * 2, FACT_RED, 0.55 + hot * 0.25);
    for (const side of [-1, 1]) {
      const m = this.muzzle(side);
      const r = this.recoil[side < 0 ? 0 : 1];
      const k = charging ? 0.6 + Math.sin(this.time * 30) * 0.3 : r > 0 ? 1 : 0.15;
      PFX.glow(ctx, m.x + shake, m.y, 6 + k * 10, FACT_RED, 0.3 + k * 0.6);
      const lob = this.lobKick[side < 0 ? 0 : 1];
      if (lob > 0) { const mo = this.mortar(side); PFX.glow(ctx, mo.x + shake, mo.y, 14, FACT_HOT, lob * 6); }
    }
    ctx.restore();
  }

  drawOverlay(ctx) {
    if (this.dead || this.dying > 0 || this.state !== 'lasers') return;
    const L = this.cfg.lasers;
    for (const b of this.beams) {
      if (!b.end) continue;
      const m = this.muzzle(b.side);
      if (b.live) {
        const on = this.t - b.start;
        const fade = Math.min(1, on * 8, (L.time - on) * 5);
        drawRedBeam(ctx, m.x, m.y, b.end.x, b.end.y, L.width + 4 + Math.sin(this.time * 40) * 2, fade);
        continue;
      }
      if (this.t > b.start) continue;
      // charging: a dashed aim line where it starts, an arrow-arc showing which way it will sweep
      const k = clamp(this.t / b.start, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.line(ctx, m.x, m.y, b.end.x, b.end.y, `rgba(255, 80, 60, ${0.25 + k * 0.5})`, 2, [6, 6], -this.time * 40 * b.dir);
      const r = 46;
      PFX.ring(ctx, m.x, m.y, r, r, `rgba(255, 120, 100, ${0.3 + k * 0.4})`, 2, { from: Math.min(b.angle, b.angle + b.dir * 0.9), to: Math.max(b.angle, b.angle + b.dir * 0.9), thick: 1 });
      ctx.restore();
    }
  }
}

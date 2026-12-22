// Engineer: LMB a nail gun (nails may make enemies bleed), RMB a hammer that knocks enemies
// about and works on her builds (repairs them, and pays for their upgrades swing by swing),
// F a scrap trap (two charges) that holds one enemy down (bosses too) and spits out scrap, E her blueprints:
// a turret, a projectile shield and a healing station, each built where she points and upgraded
// to level 3 with the hammer, or packed up to carry along. Q (Overclock): her builds work faster
// and can't be hurt, and she runs faster. Passive (Scrap Metal): kills give scrap, which pays
// for everything she builds. Settings: CONFIG.classes.engineer.

const BUILD_TYPES = ['turret', 'shield', 'heal'];
// where each blueprint floats round her while she picks (angles from her: up-left, up, up-right)
const BLUEPRINT_SPOTS = { turret: -Math.PI / 2 - 0.95, shield: -Math.PI / 2, heal: -Math.PI / 2 + 0.95 };
const BUILD_COLORS = { turret: '255, 170, 80', shield: '120, 200, 255', heal: '120, 255, 150' };
// how she holds the hammer while it swings (the nail gun's grip is WEAPON_HOLDS.engineer)
const HAMMER_HOLD = { hand: [8, -15], grip: [3, 14], rest: -1.7, attack: 0.9, lean: 0, glove: ['#6a4a2a', '#9a7040'] };

class Engineer extends Player {
  constructor(x, y) {
    super('engineer', x, y);
    const c = this.cfg;
    this.resource.value = c.resource.start;
    this.weapon = Sprites.weapons.nailGun;
    this.maxCooldowns = { primary: c.nails.cooldown, secondary: c.swapCooldown, e: 0.25, f: c.trap.cooldown, dodge: this.dodgeCooldown };
    this.icons = { primary: 'NAIL GUN', secondary: 'HAMMER', e: 'BLUEPRINTS', f: 'SCRAP TRAP', q: 'OVERCLOCK' };
    this.tool = 'nails';         // in her hand: 'nails' (the nail gun) or 'hammer' (RMB swaps)
    this.recoil = 0;
    this.swing = 0;              // s left of a hammer swing (looks)
    this.builds = { turret: null, shield: null, heal: null };   // what's standing (EngineerBuild), by type
    this.packed = { turret: null, shield: null, heal: null };   // what she carries packed up: { level, hp (share), hits }
    this.blueprints = null;      // F open: { t }
    this.placing = null;         // a blueprint picked, following the cursor: its type
    this.traps = [];             // scrap traps: { x0, y0, x1, y1, t, time, landed, wait, caught, held, tick }
    this.trapCharges = c.trap.charges;   // F traps stored up
    this.trapRecharge = 0;               // s until the next one refills
    this.overclock = 0;          // s left of Overclock
  }

  // ---------- what the HUD and the bots ask ----------

  /** The bots leave her blueprints alone (building needs someone to point). */
  get botSkips() { return ['e']; }

  slotHeld(slot) { return slot === 'e' ? !!(this.blueprints || this.placing) : slot === 'q' && this.overclock > 0; }

  /** The HUD: LMB shows the tool in her hand, RMB the one she'd swap to. */
  slotIcon(slot) {
    const I = Sprites.icons.engineer;
    const other = this.tool === 'hammer' ? I.primary : I.secondary;
    return slot === 'primary' ? (this.tool === 'hammer' ? I.secondary : I.primary) : slot === 'secondary' ? other : null;
  }

  /** The HUD tooltip's entry in heroGuide: the tool in hand for LMB, the swap for RMB. */
  slotGuide(slot) { return slot === 'primary' ? (this.tool === 'hammer' ? 'hammer' : 'primary') : slot; }

  /** Overclock, and with Hammer Time the hammer in her hand, make her quicker on her feet. */
  get moveMultiplier() {
    return (this.overclock > 0 ? this.cfg.ult.speed : 1) * (this.hammerOut && Upgrades.has(this, 'hammerTime') ? 1 + UPGRADE_BY_ID.hammerTime.speed : 1);
  }

  /** The hammer is in her hand (instead of the nail gun). */
  get hammerOut() { return this.tool === 'hammer'; }

  get passiveInfo() {
    const r = this.resource;
    const up = BUILD_TYPES.filter((t) => this.builds[t]);
    const short = { turret: 'TURRET', shield: 'SHIELD', heal: 'HEALER' };
    return {
      name: 'SCRAP METAL', color: r.color, ready: r.value >= this.cfg.blueprints.cost,
      text: this.placing ? `PLACE ${short[this.placing]}` : up.length ? up.map((t) => `${short[t]} ${this.builds[t].level}`).join(' ') : 'KILLS GIVE SCRAP',
    };
  }

  get hold() { return this.hammerOut ? HAMMER_HOLD : super.hold; }

  /** The hammer swings down through its arc; the nail gun kicks up as it fires. */
  heldAngle() {
    if (this.swing > 0) {
      const k = 1 - this.swing / 0.22;
      return lerp(HAMMER_HOLD.rest, HAMMER_HOLD.attack, k * k);
    }
    if (this.hammerOut) return HAMMER_HOLD.rest;
    return super.heldAngle();
  }

  get muzzleX() { return this.pivotX + Math.cos(this.aim) * 18; }
  get muzzleY() { return this.pivotY + 1 + Math.sin(this.aim) * 13; }

  // ---------- input ----------

  handleMouse(world) {
    const m = Input.mouse;
    if (this.blueprints) {
      if (m.rightPressed) this.closeBlueprints();
      else if (m.leftPressed) this.pickBlueprint(world);
      return;
    }
    if (this.placing) {
      if (m.rightPressed) { this.placing = null; Sound.play('uiClick'); }
      else if (m.leftPressed) this.place(world);
      return;
    }
    if (m.left && this.cooldowns.primary <= 0) this.primary(world);
    if (m.rightPressed) this.tryAbility('secondary', world, () => this.secondary(world));
  }

  // ---------- RMB: swap tools ----------

  /** RMB: the nail gun goes on her belt and the hammer comes out, or back again. */
  secondary(world) {
    this.cooldowns.secondary = this.cfg.swapCooldown;
    this.tool = this.tool === 'hammer' ? 'nails' : 'hammer';
    this.icons.primary = this.tool === 'hammer' ? 'HAMMER' : 'NAIL GUN';
    this.icons.secondary = this.tool === 'hammer' ? 'NAIL GUN' : 'HAMMER';
    this.maxCooldowns.primary = this.tool === 'hammer' ? this.cfg.hammer.cooldown : this.cfg.nails.cooldown;
    this.cooldowns.primary = Math.min(this.cooldowns.primary, 0.1);
    this.swing = 0;
    world.effects.burst(this.pivotX, this.pivotY, { count: 5, colors: ['#c8c2cc', '#ffe680'], speed: [20, 60], life: [0.1, 0.25] });
    Sound.play('rocketReload', 0.05);
  }

  // ---------- LMB: the tool in her hand ----------

  primary(world) {
    if (this.tool === 'hammer') return this.hammerSwing(world);
    const c = this.cfg.nails;
    this.cooldowns.primary = c.cooldown;
    this.recoil = 0.08;
    const a = this.aim + rand(-c.jitter, c.jitter) * DEG;
    world.playerProjectiles.push(new Projectile({
      x: this.muzzleX, y: this.muzzleY, vx: Math.cos(a) * c.speed, vy: Math.sin(a) * c.speed,
      radius: 4, damage: c.damage, life: c.range / c.speed, knockback: c.knockback, sprite: Sprites.projectiles.nail,
      hitSound: 'nailHit',
      onStrike: (p, w, t) => {
        if (Math.random() < c.bleedChance) {
          // one bleed per target: another bleeding nail adds a second to it instead of stacking
          const d = w.dots.find((x) => x.target === t && x.nailBleed && x.source === this && !x.dead);
          if (d) d.t += 1;
          else {
            w.addDot(t, c.bleedDps, c.bleedTime, '#ff5a6a', 'bleed');
            w.dots[w.dots.length - 1].nailBleed = true;
          }
        }
        // Pin: some nails pin their target in place for a moment
        const pin = UPGRADE_BY_ID.pin;
        if (Upgrades.has(this, 'pin') && Math.random() < pin.chance) t.stun?.(pin.stun);
      },
    }));
    world.effects.burst(this.muzzleX, this.muzzleY, { count: 2, colors: ['#fff2a0', '#c8c2cc'], speed: [30, 90], life: [0.06, 0.14], angle: a, spread: 0.5 });
    Sound.play('nailShot', 0.04);
  }

  /** LMB with the hammer in hand: a swing that knocks enemies about and works on her build in reach. */
  hammerSwing(world) {
    const c = this.cfg.hammer;
    this.cooldowns.primary = c.cooldown;
    this.swing = 0.22;
    const cx = this.pivotX + Math.cos(this.aim) * c.reach * 0.55;
    const cy = this.pivotY + Math.sin(this.aim) * c.reach * 0.55;
    let hit = false;
    for (const t of world.getTargets()) {
      if (dist(this.pivotX, this.pivotY, t.hx, t.hy) > c.reach + t.radius) continue;
      if (Math.abs(angleDiff(this.aim, angleTo(this.pivotX, this.pivotY, t.hx, t.hy))) > c.arc / 2) continue;
      const dmg = c.damage * (Upgrades.has(this, 'hammerTime') ? 1 + UPGRADE_BY_ID.hammerTime.damage : 1);   // (Hammer Time)
      world.damageTarget(t, dmg, { angle: this.aim, knockback: c.knockback, sound: null });
      hit = true;
    }
    // her build nearest the swing, if it's in reach: mended or upgraded
    let build = null;
    let best = c.reach + 20;
    for (const t of BUILD_TYPES) {
      const b = this.builds[t];
      if (!b || b.dead) continue;
      const d = dist(cx, cy, b.x, b.y - 12);
      if (d < best) { best = d; build = b; }
    }
    if (build) this.work(build, world);
    else Sound.play(hit ? 'hammerHit' : 'swing', 0.04);
  }

  /** A hammer swing on one of her builds: hurt, it's mended (for scrap); whole, it's a step on its next upgrade. */
  work(b, world) {
    const c = this.cfg.hammer;
    world.effects.burst(b.x, b.y - 16, { count: 8, colors: ['#ffffff', '#ffe680', '#c8c2cc'], speed: [60, 160], life: [0.12, 0.3], up: 40 });
    if (!b.built) { Sound.play('hammerHit', 0.04); return; }
    if (b.hp < b.maxHp) {
      if (!this.spend(c.repairCost, world)) return;
      b.hp = Math.min(b.maxHp, b.hp + b.maxHp * c.repair);
      b.flash = 0.15;
      world.effects.burst(b.x, b.y - 20, { count: 10, colors: ['#8cff9a', '#e0ffe0'], speed: [20, 70], life: [0.3, 0.6], up: 40 });
      Sound.play('buildRepair', 0.04);
      return;
    }
    const L = b.lv;
    if (!L.upgrade) { Sound.play('hammerHit', 0.04); return; }   // (top level)
    if (!this.spend(L.upgrade[b.hits], world)) return;
    b.hits++;
    b.flash = 0.15;
    if (b.hits >= L.upgrade.length) b.levelUp(world);
    else Sound.play('buildUpgradeHit', 0.04);
  }

  // ---------- F: the scrap trap ----------

  /** Where a thrown trap comes down: at the cursor (up to range), pulled back off walls. */
  trapTarget(world) {
    const c = this.cfg.trap;
    const a = angleTo(this.x, this.y, this.cursor.x, this.cursor.y);
    let reach = Math.min(c.range, dist(this.x, this.y, this.cursor.x, this.cursor.y));
    while (reach > 0 && world.dungeon.boxHitsWall(this.x + Math.cos(a) * reach, this.y + Math.sin(a) * reach, 6, 4, true)) reach -= 4;
    return { x: this.x + Math.cos(a) * Math.max(0, reach), y: this.y + Math.sin(a) * Math.max(0, reach) };
  }

  abilityF(world) {
    const c = this.cfg.trap;
    if (this.trapCharges <= 0) return;
    this.trapCharges--;
    if (this.trapRecharge <= 0) this.trapRecharge = c.cooldown;
    this.cooldowns.f = this.trapCharges > 0 ? 0 : this.trapRecharge;
    const to = this.trapTarget(world);
    const d = dist(this.x, this.y, to.x, to.y);
    this.traps.push({ x0: this.pivotX, y0: this.pivotY, x1: to.x, y1: to.y, t: 0, time: 0.15 + d / c.speed, height: 20 + d * 0.25, landed: false, wait: c.wait, caught: null, held: 0, tick: c.tick, x: to.x, y: to.y });
    Sound.play('cakeThrow', 0.04);
  }

  updateTraps(dt, world) {
    const c = this.cfg.trap;
    for (const tr of this.traps) {
      tr.t += dt;
      if (!tr.landed) {
        if (tr.t < tr.time) continue;
        tr.landed = true;
        world.effects.burst(tr.x, tr.y, { count: 8, colors: ['#8a8070', '#c8c2cc', '#5a524a'], speed: [30, 90], life: [0.2, 0.4], up: 20 });
        Sound.play('trapLand', 0.04);
      }
      if (!tr.caught) {
        tr.wait -= dt;
        if (tr.wait <= 0) { tr.dead = true; world.effects.smoke(tr.x, tr.y, { count: 4, radius: 8, life: 0.5, rise: 10 }); continue; }
        // the nearest enemy that comes close enough is caught
        let best = null;
        let bestD = c.grab;
        for (const t of world.getTargets()) {
          if (t.prop || t.dummy === false) continue;
          const d = dist(tr.x, tr.y, t.x, t.y) - (t.radius || 0) * 0.5;
          if (d < bestD) { bestD = d; best = t; }
        }
        if (!best) continue;
        tr.caught = best;
        tr.held = c.hold;
        world.suppress(best, c.hold);
        world.shake(3, 0.15);
        Sound.play('trapSnap');
        world.effects.burst(best.hx, best.hy, { count: 16, colors: ['#ffffff', '#c8c2cc', '#ffd34a'], speed: [60, 180], life: [0.2, 0.4] });
        continue;
      }
      // holding it: it's ground at, and every tick spits out scrap for her
      const t = tr.caught;
      tr.held -= dt;
      tr.x = t.x;
      tr.y = t.y;
      if (t.dead || tr.held <= 0) { tr.dead = true; continue; }
      tr.tick -= dt;
      if (tr.tick > 0) continue;
      tr.tick += c.tick;
      world.damageTarget(t, c.damage, { angle: -Math.PI / 2, knockback: 0, sound: null });
      world.pickups.push(new ScrapPickup(t.x, t.y - 4, this, c.scrap, 1.5));
      world.effects.burst(t.x, t.y - 2, { count: 6, colors: ['#ffffff', '#fff2a0', '#ffb02e'], speed: [80, 180], life: [0.08, 0.2], up: 60, gravity: 400, size: [1, 2] });   // grinding sparks
      world.effects.burst(t.x, t.y - 6, { count: 5, colors: ['#c8a46a', '#8a8070', '#e8e4dc'], speed: [60, 150], life: [0.3, 0.6], up: 90, gravity: 400, size: [2, 3] });
      Sound.play('trapGrind', 0.05);
    }
    removeDead(this.traps);
  }

  /** Traps refill one at a time; F is only on cooldown once both are thrown. */
  updateTrapCharges(dt) {
    const c = this.cfg.trap;
    if (this.trapCharges < c.charges) {
      this.trapRecharge -= dt * this.abilityHaste;
      if (this.trapRecharge <= 0) {
        this.trapCharges++;
        this.trapRecharge = this.trapCharges < c.charges ? c.cooldown : 0;
      }
    }
    this.cooldowns.f = this.trapCharges > 0 ? Math.min(this.cooldowns.f, 0) : this.trapRecharge;
  }

  /** Trap count for the HUD's F slot. */
  get slotCharges() {
    const c = this.cfg.trap;
    return { f: { count: this.trapCharges, max: c.charges, refill: this.trapCharges < c.charges ? 1 - this.trapRecharge / c.cooldown : 1 } };
  }

  // ---------- E: the blueprints ----------

  abilityE(world) {
    this.cooldowns.e = 0.25;
    if (this.blueprints || this.placing) { this.closeBlueprints(); return; }
    this.blueprints = { t: 0 };
    Sound.play('blueprintOpen');
  }

  closeBlueprints() {
    this.blueprints = null;
    this.placing = null;
    Sound.play('uiClick');
  }

  /** The blueprint she is pointing at: whichever floats nearest that way. */
  get pointedBlueprint() {
    const off = (t) => Math.abs(angleDiff(this.aim, BLUEPRINT_SPOTS[t]));
    return BUILD_TYPES.reduce((best, t) => (off(t) < off(best) ? t : best));
  }

  /** A click on a blueprint: a build of hers that's standing is packed up; otherwise she gets ready to put it down. */
  pickBlueprint(world) {
    const type = this.pointedBlueprint;
    this.blueprints = null;
    const b = this.builds[type];
    if (b && !b.dead) {
      this.packed[type] = b.pack(world);
      this.builds[type] = null;
      return;
    }
    this.placing = type;
    Sound.play('blueprintOpen');
  }

  /** Where a blueprint being placed would go: the cursor, up to `reach` from her. */
  get placeSpot() {
    const c = this.cfg.blueprints;
    const a = angleTo(this.x, this.y, this.cursor.x, this.cursor.y);
    const d = Math.min(c.reach, dist(this.x, this.y, this.cursor.x, this.cursor.y));
    return { x: this.x + Math.cos(a) * d, y: this.y + Math.sin(a) * d };
  }

  /** True if a build can stand at (x, y): open floor, inside a room or hall, not on top of another build. */
  canPlace(world, x, y) {
    if (world.dungeon.boxHitsWall(x, y, 14, 9)) return false;
    if (world.dungeon.nearLava?.(x, y, 20)) return false;
    return !world.barriers.some((b) => !b.dead && b.build && dist(b.x, b.y, x, y) < 34);
  }

  place(world) {
    const type = this.placing;
    const at = this.placeSpot;
    if (!this.canPlace(world, at.x, at.y)) { Sound.play('denied'); return; }
    const kept = this.packed[type];
    if (!kept && !this.spend(this.cfg.blueprints.cost, world)) return;   // (a packed one was paid for already)
    const b = new EngineerBuild(this, type, at.x, at.y, kept);
    this.builds[type] = b;
    this.packed[type] = null;
    this.placing = null;
    world.barriers.push(b);
    world.effects.burst(at.x, at.y - 10, { count: 14, colors: ['#6ab8ff', '#c8e8ff', '#ffffff'], speed: [40, 120], life: [0.2, 0.5], up: 30 });
    Sound.play('buildStart');
  }

  /** Everything she has standing is packed up (between floors: it comes along). */
  packAll(world) {
    for (const t of BUILD_TYPES) {
      const b = this.builds[t];
      if (b && !b.dead) this.packed[t] = b.pack(world, true);
      this.builds[t] = null;
    }
    this.placing = null;
    this.blueprints = null;
  }

  // ---------- Q: Overclock ----------

  ultimate(world) {
    this.overclock = this.cfg.ult.time;
    this.gainResource(this.cfg.ult.scrap);
    for (const t of BUILD_TYPES) {
      const b = this.builds[t];
      if (!b || b.dead) continue;
      b.powerUp(world, this);
    }
    world.effects.burst(this.x, this.y - 16, { count: 18, colors: ['#ffffff', '#ffe680', '#ff9a3a'], speed: [60, 200], life: [0.2, 0.5], up: 40 });
    Sound.play('overclock');
  }

  // ---------- passive ----------

  /** Every kill leaves a pile of scrap where it fell, for her to go and pick up. */
  onKill(world, e) {
    if (!e) return this.gainResource(this.cfg.passive.perKill);
    world.pickups.push(new ScrapPickup(e.x, e.y, this, this.cfg.passive.perKill));
    world.effects.burst(e.x, e.y - 8, { count: 6, colors: ['#c8a46a', '#8a8070', '#e8e4dc'], speed: [40, 120], life: [0.3, 0.5], up: 70, gravity: 300, size: [2, 3] });
  }

  // ---------- update & drawing ----------

  updateAbility(dt, world) {
    this.world = world;
    this.recoil -= dt;
    this.swing -= dt;
    const wasOver = this.overclock > 0;
    this.overclock -= dt;
    // Overclock running out: her builds wind down with a hiss of steam
    if (wasOver && this.overclock <= 0) {
      for (const t of BUILD_TYPES) {
        const b = this.builds[t];
        if (b && !b.dead) world.effects.smoke(b.x, b.y - 14, { count: 5, radius: 9, life: 0.7, rise: 22 });
      }
      Sound.play('shieldOverheat', 0.05);
    }
    this.weapon = this.hammerOut ? Sprites.weapons.engHammer : Sprites.weapons.nailGun;
    if (this.blueprints) this.blueprints.t += dt;
    for (const t of BUILD_TYPES) if (this.builds[t]?.dead) this.builds[t] = null;
    this.updateTrapCharges(dt);
    this.updateTraps(dt, world);
  }

  abilityPreview(slot) {
    if (slot === 'f' && this.lastWorld) {
      const to = this.trapTarget(this.lastWorld);
      return { blast: { fromX: this.pivotX, fromY: this.pivotY, x: to.x, y: to.y, r: this.cfg.trap.grab, rgb: '200, 180, 140', arc: true } };
    }
    if (slot === 'q') return { circle: { x: this.x, y: this.y + 4, r: 40, sy: 0.5, self: true }, rgb: '255, 200, 90' };
    return null;
  }

  drawGroundExtras(ctx) {
    // traps on the floor: jaws open waiting, or clamped shut on what they caught
    for (const tr of this.traps) {
      if (!tr.landed) continue;
      const img = tr.caught ? Sprites.items.engTrapShut : Sprites.items.engTrap;
      drawShadow(ctx, tr.x, tr.y + 2, 12, 4, 0.3);
      ctx.drawImage(img, Math.round(tr.x - img.width / 2), Math.round(tr.y - img.height + 4));
      if (!tr.caught) {
        PFX.ring(ctx, tr.x, tr.y, this.cfg.trap.grab, this.cfg.trap.grab * 0.5, 'rgba(200, 180, 140, 0.35)', 1, { dash: [3, 3], spin: this.animTime });
        // a glint running along its open teeth now and then
        const k = (tr.t % 1.8) / 0.3;
        if (k < 1) PFX.star(ctx, Math.round(tr.x - 10 + k * 20), Math.round(tr.y - 7), 1 + Math.round(Math.sin(k * Math.PI) * 2), '#e8f0ff', '#ffffff', 1);
      } else {
        // its red lamp blinks while it grinds
        if (Math.floor(tr.t * 8) % 2) { ctx.fillStyle = '#ff4a3a'; ctx.fillRect(Math.round(tr.x), Math.round(tr.y) - 2, 1, 1); }
      }
    }
    // her own screen: the reach of a build's healing area, and the spot a blueprint would go
    if (this.isLocal && this.placing && this.world && !this.dead) {
      const at = this.placeSpot;
      const ok = this.canPlace(this.world, at.x, at.y);
      const rgb = ok ? BUILD_COLORS[this.placing] : '255, 80, 70';
      const L = this.packedLevel(this.placing);
      const r = this.placing === 'turret' ? L.range : this.placing === 'shield' ? L.range : L.radius;
      PFX.ring(ctx, at.x, at.y, r, r * 0.55, `rgba(${rgb}, 0.5)`, 1, { dash: [4, 3], spin: this.animTime * 0.6 });
      PFX.disc(ctx, at.x, at.y, 18, 9, `rgba(${rgb}, 0.25)`, 2);
    }
  }

  /** The level settings a build of this type would have if put down now (a packed one keeps its own). */
  packedLevel(type) { return this.cfg.builds[type].levels[(this.packed[type]?.level || 1) - 1]; }

  drawExtras(ctx) {
    // traps in the air
    for (const tr of this.traps) {
      if (tr.landed) continue;
      const k = clamp(tr.t / tr.time, 0, 1);
      const x = lerp(tr.x0, tr.x1, k);
      const y = lerp(tr.y0, tr.y1, k) - Math.sin(k * Math.PI) * tr.height;
      drawRotated(ctx, Sprites.items.engTrap, x, y, Sprites.items.engTrap.width / 2, Sprites.items.engTrap.height / 2, k * TAU);
    }
    // a blueprint being placed: a see-through ghost of the build at the spot
    if (this.isLocal && this.placing && !this.dead) {
      const at = this.placeSpot;
      const L = this.packed[this.placing]?.level || 1;
      const img = Sprites.items.engBuilds[this.placing][L - 1];
      ctx.save();
      ctx.globalAlpha = 0.45 + Math.sin(this.animTime * 6) * 0.1;
      ctx.drawImage(img, Math.round(at.x - img.width / 2), Math.round(at.y - img.height + 4));
      ctx.restore();
      const kept = this.packed[this.placing];
      HUD.text(ctx, kept ? `LV${kept.level} PACKED` : `${this.cfg.blueprints.cost} SCRAP`, at.x, at.y + 8, { size: 6, align: 'center', color: kept || this.resource.value >= this.cfg.blueprints.cost ? '#c8e8ff' : '#ff6a5a' });
    }
    if (this.blueprints) this.drawBlueprints(ctx);
    // Overclock: sparks crackling off her
    if (this.overclock > 0 && vrand(0, 1) < 0.4) {
      this.world?.effects.burst(this.x + vrand(-10, 10), this.y - vrand(4, 30), { count: 1, colors: ['#ffe680', '#ff9a3a', '#ffffff'], speed: [20, 60], life: [0.1, 0.25], size: [1, 2] });
    }
  }

  /** Her three blueprints floating round her while she picks one (everyone sees them; only her screen shows where she points). */
  drawBlueprints(ctx) {
    const open = Math.min(1, this.blueprints.t / 0.15);
    const hot = this.isLocal ? this.pointedBlueprint : null;
    const img = Sprites.items.blueprint;
    ctx.save();
    for (const type of BUILD_TYPES) {
      const a = BLUEPRINT_SPOTS[type];
      const s = type === hot ? 1.25 : 1;
      const w = Math.round(img.width * s);
      const h = Math.round(img.height * s);
      const cx = this.x + Math.cos(a) * 74 * open;
      const cy = this.y - 22 + Math.sin(a) * 58 * open + Math.sin(this.animTime * 3 + a) * 1.5;
      const x = Math.round(cx - w / 2);
      const y = Math.round(cy - h / 2);
      ctx.globalAlpha = open * (type === hot ? 1 : 0.85);
      if (type === hot) {
        ctx.globalCompositeOperation = 'lighter';
        PFX.glow(ctx, cx, cy, 34, BUILD_COLORS[type], 0.6);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.drawImage(img, x, y, w, h);
      // the build drawn on it, small, in white lines
      const pic = Sprites.items.blueprintPics[type];
      ctx.drawImage(pic, Math.round(cx - pic.width / 2), Math.round(cy - pic.height / 2) - 3);
      const standing = this.builds[type];
      const kept = this.packed[type];
      const name = this.cfg.builds[type].name.toUpperCase();
      HUD.text(ctx, name, cx, y - 9, { size: 6, align: 'center', color: '#c8e8ff' });
      const sub = standing ? 'PACK UP' : kept ? `LV${kept.level} - FREE` : `${this.cfg.blueprints.cost} SCRAP`;
      const subColor = standing ? '#ffd34a' : kept || this.resource.value >= this.cfg.blueprints.cost ? '#ffffff' : '#ff6a5a';
      HUD.text(ctx, sub, cx, y + h + 3, { size: 5, align: 'center', color: subColor });
    }
    ctx.restore();
  }
}

/**
 * One of the Engineer's builds (a turret, a projectile shield or a healing station). It's a barrier
 * (world.barriers), so enemy shots that reach it are soaked by it, and an ally (world.allies) that some
 * enemies go after (CONFIG.classes.engineer.huntChance). For its first buildTime s it's going up:
 * it can't be hurt and does nothing. Its level (1-3) and the hammer swings paid on the next one (hits)
 * come from a packed-up build when there is one.
 */
/** A build's sprite filled solid orange (cached), laid over it while Overclock runs. */
const OVERCLOCK_TINTS = new WeakMap();
function overclockTint(img) {
  let t = OVERCLOCK_TINTS.get(img);
  if (!t) OVERCLOCK_TINTS.set(img, (t = PixelArt.silhouette(img, '#ff9a3a')));
  return t;
}

class EngineerBuild {
  constructor(owner, type, x, y, kept = null) {
    this.owner = owner;
    this.type = type;
    this.cfg = owner.cfg.builds[type];
    this.x = x;
    this.y = y;
    this.level = kept?.level || 1;
    this.hits = kept?.hits || 0;
    this.hp = this.maxHp * (kept?.hp ?? 1);
    this.progress = 0;           // s spent going up (built at buildTime)
    this.t = 0;
    this.flash = 0;
    this.dead = false;
    this.build = true;           // (Game.targetFor: only some enemies go after builds)
    this.ally = true;
    this.radius = this.cfg.radius;
    this.invuln = 0;
    this.aim = -Math.PI / 2;     // the turret's barrels, the shield's emitter
    this.timer = 0.5;            // to the next shot / zap / bolt
    this.rocketTimer = 1;
    this.heat = 0;               // the shield's: s of firing since it last cooled
    this.cooling = 0;            // s left overheated
    this.beams = [];             // lines to draw for a moment: { x, y, t, rgb, kind }
    this.fired = 0;              // s left of the turret's muzzle flash
    this.pulse = 0;              // the healing station's ring rolling out over its area (0-1)
  }

  /** This level's settings. */
  get lv() { return this.cfg.levels[this.level - 1]; }
  /** Builds are her followers: Stronger Buddies gives them more health (and draws them bigger)... */
  get buddy() { return Upgrades.has(this.owner, 'strongerBuddies'); }
  get maxHp() { return (this.lv.hp + (this.level - 1) * this.owner.cfg.upgradeHp) * (this.buddy ? 1.6 : 1); }
  /** ...and Total Loyalty makes them shoot (and the healer send its bolts) 50% faster. */
  get loyalty() { return Upgrades.has(this.owner, 'totalLoyalty') ? 1.5 : 1; }
  get built() { return this.progress >= this.owner.cfg.blueprints.buildTime; }
  get hx() { return this.x; }
  get hy() { return this.y - 18; }
  get raised() { return true; }
  /** Overclock: nothing hurts it. Going up: nothing reaches it yet. */
  get untouchable() { return !this.built || this.owner.overclock > 0; }

  hurt(amount, world, fromX, fromY, opts = {}) {
    if (this.dead || this.invuln > 0 || this.untouchable) return false;
    // enemies crowd a build that can't step away, so bodies bumping it wait as long between hits as on a hero
    this.invuln = opts.contact ? CONFIG.player.hurtInvulnerability : 0.2;
    this.absorb(amount, world, fromX, fromY);
    return true;
  }

  touches(x, y, r) { return this.built && dist(x, y, this.x, this.hy) <= r + this.radius; }
  crossesSegment(x1, y1, x2, y2) { return this.built && pointSegmentDistance(this.x, this.hy, x1, y1, x2, y2) <= this.radius; }
  beamStop(x1, y1, x2, y2) {
    if (!this.crossesSegment(x1, y1, x2, y2)) return null;
    const len = dist(x1, y1, x2, y2) || 1;
    const along = ((this.x - x1) * (x2 - x1) + (this.hy - y1) * (y2 - y1)) / len;
    return clamp((along - this.radius) / len, 0, 1);
  }

  absorb(amount, world, x, y) {
    if (this.dead) return;
    world.effects.burst(x ?? this.x, y ?? this.hy, { count: 6, colors: ['#c8c2cc', '#ffe680', '#ffffff'], speed: [60, 160], life: [0.12, 0.25] });
    if (this.untouchable) return;
    this.hp -= amount;
    this.flash = 0.12;
    Sound.play('ovenHit', 0.06);
    if (this.hp <= 0) this.destroy(world);
  }

  /** Wrecked: it falls apart in a shower of scrap. */
  destroy(world) {
    this.dead = true;
    for (let i = 0; i < 5; i++) world.effects.burst(this.x, this.hy, { count: 3, colors: ['#5a524a', '#8a8070', '#c8c2cc'], speed: [100, 260], life: [0.4, 0.8], up: 110, gravity: 500, size: [2, 4] });
    world.effects.smoke(this.x, this.y - 8, { count: 6, radius: 14, life: 0.6, rise: 14 });
    world.shake(4, 0.25);
    Sound.play('buildBreak');
  }

  /** Packed up (into her pack, to be put down again): its level, health and the swings paid on its next level are kept. */
  pack(world, quiet = false) {
    this.dead = true;
    if (!quiet) {
      world.effects.burst(this.x, this.y - 14, { count: 14, colors: ['#6ab8ff', '#c8e8ff', '#ffffff'], speed: [40, 120], life: [0.2, 0.5], up: 30 });
      Sound.play('buildPack');
    }
    return { level: this.level, hits: this.hits, hp: this.built ? clamp(this.hp / this.maxHp, 0.05, 1) : 1 };
  }

  /**
   * Overclock reaching it: a crackling arc of lightning from her to it, a ring of sparks bursting off it,
   * and its wrench buff popping up (the pop: see drawOverclock).
   */
  powerUp(world, from) {
    this.overPop = 0;
    const seed = vrand(0, 100);
    const [x0, y0, x1, y1] = [from.x, from.y - 18, this.x, this.hy];
    world.effects.add(0.35, (ctx, t) => {
      const pts = this.zigzag(x0, y0, x1, y1, seed + Math.floor(t * 6), 8);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.path(ctx, pts, `rgba(255, 170, 60, ${0.6 * (1 - t)})`, 3);
      PFX.path(ctx, pts, `rgba(255, 245, 200, ${1 - t})`, 1);
      ctx.restore();
    });
    world.effects.add(0.45, (ctx, t) => PFX.ring(ctx, this.x, this.y, 14 + 34 * t, (14 + 34 * t) * 0.55, `rgba(255, 190, 80, ${1 - t})`, 2, { thick: 2 }));
    world.effects.burst(this.x, this.y - 20, { count: 20, colors: ['#ffffff', '#ffe680', '#ff9a3a'], speed: [60, 200], life: [0.2, 0.5], up: 40 });
  }

  /** The third paid swing: up a level, whole again. */
  levelUp(world) {
    this.level++;
    this.hits = 0;
    this.hp = this.maxHp;
    world.effects.burst(this.x, this.y - 20, { count: 28, colors: ['#ffd34a', '#fff2a0', '#ffffff', `rgb(${BUILD_COLORS[this.type]})`], speed: [80, 220], life: [0.3, 0.7], up: 50 });
    world.effects.add(0.5, (ctx, t) => PFX.ring(ctx, this.x, this.y, 20 + 40 * t, (20 + 40 * t) * 0.5, `rgba(255, 211, 74, ${1 - t})`, 2));
    Sound.play('buildLevelUp');
  }

  update(dt, world) {
    // she's down: with no one to keep them running, her builds fall apart
    if (this.owner.dead) { this.destroy(world); return; }
    this.t += dt;
    this.flash -= dt;
    this.invuln -= dt;
    this.fired -= dt;
    for (const b of this.beams) b.t += dt;
    this.beams = this.beams.filter((b) => b.t < 0.14);
    if (!this.built) {
      const was = this.built;
      this.progress += dt;
      if (Math.floor(this.progress * 4) !== Math.floor((this.progress - dt) * 4)) Sound.play('buildTick', 0.05);
      // welding sparks spitting off the line where it's being put together
      if (vrand(0, 1) < dt * 14) {
        const img = Sprites.items.engBuilds[this.type][this.level - 1];
        const k = clamp(this.progress / this.owner.cfg.blueprints.buildTime, 0, 1);
        world.effects.burst(this.x + vrand(-img.width / 2, img.width / 2), this.y + 4 - img.height * k, { count: 2, colors: ['#ffffff', '#fff2a0', '#8ad8ff'], speed: [40, 110], life: [0.1, 0.25], up: 40, gravity: 300, size: [1, 2] });
      }
      if (!was && this.built) {
        world.effects.burst(this.x, this.y - 16, { count: 18, colors: ['#ffffff', '#c8e8ff', '#6ab8ff'], speed: [60, 160], life: [0.2, 0.5], up: 40 });
        Sound.play('buildDone');
      }
      return;
    }
    const over = this.owner.overclock > 0 ? this.owner.cfg.ult.rate : 1;
    const rate = over * this.loyalty;
    this.ambience(dt, world);
    world.setActor(this.owner);
    if (this.type === 'turret') this.updateTurret(dt * rate, world);
    else if (this.type === 'shield') this.updateShield(dt, rate, world);
    else this.updateHealer(dt * over, dt * rate, world);
    world.setActor(null);
  }

  /** Little things always going on: the healer's crosses drifting up, a hurt build smoking and sparking, the shield's vents steaming while it cools. */
  ambience(dt, world) {
    const img = Sprites.items.engBuilds[this.type][this.level - 1];
    const top = this.y - img.height + 4;
    if (this.type === 'heal') {
      this.pulse = (this.pulse + dt / 1.6) % 1;
      if (vrand(0, 1) < dt * (2 + this.level)) {
        world.effects.burst(this.x + vrand(-10, 10), top + vrand(4, 16), { count: 1, colors: ['#8cff9a', '#e0ffe0'], speed: [4, 12], life: [0.6, 1], up: 30, gravity: -30, size: [2, 2] });
      }
    }
    if (this.hp / this.maxHp < 0.4 && vrand(0, 1) < dt * 3) {
      world.effects.smoke(this.x + vrand(-6, 6), top + 6, { count: 1, radius: 5, life: 0.7, rise: 18 });
      if (vrand(0, 1) < 0.4) world.effects.burst(this.x + vrand(-8, 8), top + 8, { count: 2, colors: ['#ffe680', '#ff9a3a'], speed: [40, 100], life: [0.1, 0.2], up: 40, gravity: 300, size: [1, 2] });
    }
    // overclocked: sparks crackling off it, and a little heat haze rising
    if (this.owner.overclock > 0) {
      this.overPop = (this.overPop ?? 1) + dt;
      if (vrand(0, 1) < dt * 14) world.effects.burst(this.x + vrand(-11, 11), top + vrand(2, img.height - 4), { count: 2, colors: ['#ffffff', '#ffe680', '#ff9a3a'], speed: [40, 120], life: [0.08, 0.2], up: 50, gravity: 300, size: [1, 2] });
      if (vrand(0, 1) < dt * 4) world.effects.smoke(this.x + vrand(-6, 6), top + 2, { count: 1, radius: 3, life: 0.5, rise: 26 });
    }
    if (this.type === 'shield' && this.cooling > 0 && vrand(0, 1) < dt * 8) {
      world.effects.smoke(this.x + vrand(-5, 5), top + 4, { count: 1, radius: 4, life: 0.5, rise: 22 });
    }
  }

  /** The nearest enemy within range that it can see (nothing between in the way). */
  nearestEnemy(world, range) {
    let best = null;
    let bestD = range;
    for (const t of world.getTargets()) {
      if (t.prop || t.dummy === false) continue;
      const d = dist(this.x, this.hy, t.hx, t.hy);
      if (d >= bestD) continue;
      if (world.dungeon.raycast(this.x, this.hy, angleTo(this.x, this.hy, t.hx, t.hy), d) < d - 6) continue;
      bestD = d;
      best = t;
    }
    return best;
  }

  // ---------- the turret ----------

  updateTurret(dt, world) {
    const L = this.lv;
    this.timer -= dt;
    this.rocketTimer -= dt;
    const target = this.nearestEnemy(world, L.range);
    if (!target) return;
    this.aim = angleTo(this.x, this.hy, target.hx, target.hy);
    if (L.rockets && this.rocketTimer <= 0) {
      this.rocketTimer = L.rocketEvery;
      this.fireRockets(world, target, L);
    }
    if (this.timer > 0) return;
    this.timer = L.rate;
    for (let i = 0; i < L.barrels; i++) {
      // (the twin miniguns sit a little low on their mount: see the turret heads in gfx/heroes/engineer.js)
      const side = L.barrels < 2 ? 0 : L.spread ? (i === 0 ? -3 : 5) : (i === 0 ? -4 : 4);
      const a = this.aim + (L.spread ? rand(-L.spread, L.spread) * DEG : 0);
      const ox = this.x + Math.cos(this.aim) * 14 - Math.sin(this.aim) * side;
      const oy = this.hy + Math.sin(this.aim) * 14 + Math.cos(this.aim) * side;
      world.playerProjectiles.push(new Projectile({
        x: ox, y: oy, vx: Math.cos(a) * 820, vy: Math.sin(a) * 820, radius: 4, damage: L.damage, life: (L.range + 40) / 820,
        knockback: 20, sprite: Sprites.projectiles.turretBullet, owner: this.owner, hitSound: 'nailHit',
      }));
      world.effects.burst(ox, oy, { count: 2, colors: ['#fff2a0', '#ffb02e'], speed: [30, 90], life: [0.05, 0.12], angle: a, spread: 0.6 });
    }
    this.fired = 0.06;
    // a spent brass casing flicked out of the side
    world.effects.burst(this.x - Math.cos(this.aim) * 2, this.hy - 2, { count: 1, colors: ['#f0d88a', '#c8a046'], speed: [40, 80], life: [0.3, 0.45], up: 90, gravity: 500, size: [1, 2], angle: this.aim + Math.PI + (Math.cos(this.aim) < 0 ? -1.2 : 1.2), spread: 0.6 });
    Sound.play(L.spread ? 'minigunShot' : 'turretShot', L.spread ? 0.06 : 0.04);
  }

  /** Level 3's rocket pod: a few small rockets, each at one of the enemies in range (the nearest first). */
  fireRockets(world, first, L) {
    const others = world.getTargets().filter((t) => !t.prop && t !== first && dist(this.x, this.y, t.x, t.y) < L.range);
    const picks = [first, ...others.sort(() => Math.random() - 0.5)];
    for (let i = 0; i < L.rockets; i++) {
      let t = picks[i % picks.length];
      // fanned out at launch, then they curl round onto their marks
      const a = angleTo(this.x, this.hy - 8, t.hx, t.hy) + rand(-0.6, 0.6);
      world.playerProjectiles.push(new Projectile({
        x: this.x, y: this.hy - 8, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, radius: 5, damage: L.rocketDamage, life: 2,
        knockback: 60, sprite: Sprites.projectiles.miniRocket, owner: this.owner, trail: ['#ffb02e', '#8a8070'],
        homing: (p, dt, w) => {
          // heat-seeking: if its mark falls, it locks onto the nearest enemy still standing
          if (!t || t.dead) {
            t = null;
            let best = Infinity;
            for (const e of w.getTargets()) {
              if (e.prop || e.dead) continue;
              const d = dist(p.x, p.y, e.x, e.y);
              if (d < best) { best = d; t = e; }
            }
            if (!t) return;
          }
          // the turn tightens as it flies, so it can't orbit a target forever
          const turn = (6 + p.age * 10) * dt;
          const want = angleTo(p.x, p.y, t.hx, t.hy);
          const now = Math.atan2(p.vy, p.vx);
          const na = now + clamp(angleDiff(now, want), -turn, turn);
          p.vx = Math.cos(na) * 420;
          p.vy = Math.sin(na) * 420;
        },
        onHit: (p, w, hit) => {
          this.owner.hitCircle(w, p.x, p.y, L.rocketRadius, L.rocketDamage * 0.5, { knockback: 80, sound: null, exclude: hit ? new Set([hit]) : null });
          rocketBlastFx(w, p.x, p.y, L.rocketRadius * 0.7);
          Sound.play('rocketBoom', 0.06);
        },
      }));
    }
    Sound.play('rocketLaunch', 0.05);
  }

  // ---------- the projectile shield ----------

  updateShield(dt, rate, world) {
    const L = this.lv;
    if (this.cooling > 0) {
      this.cooling -= dt;
      if (this.cooling <= 0) this.heat = 0;
      return;
    }
    this.timer -= dt * rate;
    // the nearest enemy shot coming within range: zapped out of the air
    let shot = null;
    let bestD = L.range;
    for (const p of world.enemyProjectiles) {
      if (p.dead || p.friendly) continue;
      const d = dist(this.x, this.hy, p.x, p.y);
      if (d < bestD) { bestD = d; shot = p; }
    }
    const enemy = !shot && L.slow ? this.nearestEnemy(world, L.range) : null;
    const busy = !!(shot || enemy);
    // levels 1 and 2: every zap heats it up (by one shot's worth of firing time); with nothing to zap it slowly cools
    if (L.heat && !busy) this.heat = Math.max(0, this.heat - dt * 0.5);
    if (!busy || this.timer > 0) return;
    this.timer = L.rate;
    if (L.heat) {
      this.heat += L.rate;
      if (this.heat >= L.heat) {
        this.cooling = L.cool;
        world.effects.smoke(this.x, this.hy - 10, { count: 5, radius: 8, life: 0.7, rise: 18 });
        Sound.play('shieldOverheat');
      }
    }
    if (shot) {
      this.aim = angleTo(this.x, this.hy, shot.x, shot.y);
      shot.dead = true;
      this.beams.push({ x: shot.x, y: shot.y, t: 0, rgb: '140, 220, 255', kind: 'zap', seed: vrand(0, 100) });
      world.effects.burst(shot.x, shot.y, { count: 6, colors: ['#ffffff', '#8ad8ff'], speed: [40, 120], life: [0.1, 0.2] });
      Sound.play('shieldZap', 0.04);
      return;
    }
    this.aim = angleTo(this.x, this.hy, enemy.hx, enemy.hy);
    this.beams.push({ x: enemy.hx, y: enemy.hy, t: 0, rgb: this.level === 3 ? '180, 140, 255' : '140, 220, 255', kind: 'zap', seed: vrand(0, 100) });
    if (L.damage) world.damageTarget(enemy, L.damage, { angle: this.aim, knockback: 0, sound: null });
    if ('speedBoost' in enemy && !enemy.dead) {
      enemy.scrapSlow = Math.max(enemy.scrapSlow || 0, L.slowTime);
      enemy.scrapSlowBy = Math.max(enemy.scrapSlow > 0 && enemy.scrapSlowBy || 0, L.slow);
    }
    Sound.play('shieldZap', 0.04);
  }

  // ---------- the healing station ----------

  /** dt: for the area's healing (Overclock speeds it); boltDt: for its bolts (Total Loyalty too). */
  updateHealer(dt, boltDt, world) {
    const L = this.lv;
    for (const p of world.heroes) {
      if (dist(p.x, p.y, this.x, this.y) < L.radius) p.heal(p.maxHp * L.heal * dt, world, true);   // quiet: batched into one +N a second
    }
    // level 3: the other builds standing in its area are mended too (anyone's, once they're up)
    if (L.healsBuilds) {
      for (const b of world.barriers) {
        if (b === this || !(b instanceof EngineerBuild) || b.dead || !b.built || dist(b.x, b.y, this.x, this.y) >= L.radius) continue;
        b.hp = Math.min(b.maxHp, b.hp + b.maxHp * L.heal * dt);
      }
    }
    if (!L.boltEvery) return;
    this.timer -= boltDt;
    if (this.timer > 0) return;
    // the most hurt hero in reach gets a bolt of healing
    let best = null;
    for (const p of world.heroes) {
      if (p.hp >= p.maxHp || dist(p.x, p.y, this.x, this.y) > L.boltRange) continue;
      if (!best || p.hp / p.maxHp < best.hp / best.maxHp) best = p;
    }
    if (!best) { this.timer = 0.3; return; }
    this.timer = L.boltEvery;
    best.heal(best.maxHp * L.bolt, world);
    this.beams.push({ x: best.hx, y: best.hy, t: -0.1, rgb: '120, 255, 150', kind: 'bolt' });
    world.effects.burst(best.hx, best.hy, { count: 12, colors: ['#8cff9a', '#e0ffe0', '#ffffff'], speed: [30, 90], life: [0.3, 0.6], up: 40 });
    Sound.play('healBolt', 0.05);
  }

  // ---------- drawing ----------

  /** A jagged lightning path from one point to another, the same for the same seed. */
  zigzag(x0, y0, x1, y1, seed, n) {
    const len = dist(x0, y0, x1, y1) || 1;
    const [nx, ny] = [-(y1 - y0) / len, (x1 - x0) / len];
    const pts = [[x0, y0]];
    for (let i = 1; i < n; i++) {
      const k = i / n;
      const off = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453 % 1 * Math.min(10, len * 0.12);
      pts.push([lerp(x0, x1, k) + nx * off, lerp(y0, y1, k) + ny * off]);
    }
    pts.push([x1, y1]);
    return pts;
  }

  draw(ctx) {
    const sprites = Sprites.items.engBuilds[this.type];
    const img = sprites[this.level - 1];
    const x = Math.round(this.x);
    const y = Math.round(this.y);
    const L = this.lv;
    // the healing area on the floor
    if (this.type === 'heal' && this.built) {
      const pulse = 0.5 + Math.sin(this.t * 3) * 0.15;
      PFX.disc(ctx, x, y, L.radius, L.radius * 0.55, 'rgba(120, 255, 150, 0.07)', 3);
      PFX.ring(ctx, x, y, L.radius, L.radius * 0.55, `rgba(120, 255, 150, ${pulse})`, 1, { dash: [4, 3], spin: this.t * 0.5 });
      // a soft ring rolling out from the station to the edge of its area, again and again
      const r = L.radius * easeInOut(this.pulse);
      PFX.ring(ctx, x, y, r, r * 0.55, `rgba(140, 255, 170, ${0.45 * (1 - this.pulse)})`, 2);
    }
    drawShadow(ctx, x, y + 2, 16, 5, 0.35);
    if (!this.built) {
      // going up: the blueprint's ghost, filling in from the bottom
      const k = clamp(this.progress / this.owner.cfg.blueprints.buildTime, 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.drawImage(img, x - Math.round(img.width / 2), y - img.height + 4);
      ctx.restore();
      const h = Math.round(img.height * k);
      ctx.drawImage(img, 0, img.height - h, img.width, h, x - Math.round(img.width / 2), y + 4 - h, img.width, h);
      PFX.line(ctx, x - img.width / 2, y + 4 - h, x + img.width / 2, y + 4 - h, 'rgba(140, 210, 255, 0.9)', 2);
      // the unbuilt part is a flickering blue hologram, scanlines rolling down it
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(110, 190, 255, ${0.16 + Math.sin(this.t * 30) * 0.05})`;
      const top = y - img.height + 4;
      for (let ly = top + (Math.floor(this.t * 20) % 3); ly < y + 4 - h; ly += 3) ctx.fillRect(x - Math.round(img.width / 2), ly, img.width, 1);
      ctx.restore();
      const fy = y - img.height - 6;
      PFX.ring(ctx, x, fy, 7, 7, 'rgba(20, 30, 50, 0.7)', 2);
      PFX.ring(ctx, x, fy, 7, 7, '#8ad8ff', 2, { from: -Math.PI / 2, to: -Math.PI / 2 + TAU * k });
      return;
    }
    if (this.buddy) {
      // (Stronger Buddies: a size bigger)
      ctx.save();
      ctx.translate(x, y + 4);
      ctx.scale(1.15, 1.15);
      ctx.drawImage(img, -Math.round(img.width / 2), -img.height);
      ctx.restore();
    } else ctx.drawImage(img, x - Math.round(img.width / 2), y - img.height + 4);
    const top = { x, y: y - img.height + 8 };
    const blink = Math.floor(this.t * 2.5) % 2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (this.type === 'shield') {
      // the emitter (the dish's horn, or the crystal) breathing light, brighter the hotter it runs
      const hot = L.heat ? clamp(this.heat / L.heat, 0, 1) : 0;
      const rgb = this.level === 3 ? '190, 150, 255' : '120, 210, 255';
      PFX.glow(ctx, x, y - img.height + 10, 10 + Math.sin(this.t * 4) * 1.5, rgb, 0.45 + Math.sin(this.t * 4) * 0.15);
      if (hot > 0.3) PFX.glow(ctx, x, y - img.height + 10, 9, '255, 120, 50', (hot - 0.3) * 0.9);
      if (this.level >= 2) for (const cy of [14, 19, 24]) if (Math.floor(this.t * 6 + cy) % 3 === 0) PFX.glow(ctx, x, y - img.height + 4 + cy + 1, 6, '255, 210, 120', 0.35, 1, 2);
    } else if (this.type === 'heal' && this.level >= 2) {
      PFX.glow(ctx, x, y - img.height + 8, 11 + Math.sin(this.t * 3) * 2, '120, 255, 150', 0.5);
      if (this.level === 3) for (const sx of [-11, 11]) PFX.glow(ctx, x + sx, y - img.height + 21, 6, '120, 255, 150', 0.3 + Math.sin(this.t * 3 + sx) * 0.1, 2, 12);
    }
    ctx.restore();
    // a status lamp blinking on it (red and quick when it's badly hurt)
    const hurt = this.hp / this.maxHp < 0.4;
    if (blink || hurt && Math.floor(this.t * 8) % 2) {
      const lamp = this.type === 'heal' ? [x + 8, y - img.height + 21] : this.type === 'shield' ? [x - 12, y - 4] : [x - 5, y - img.height + 11];
      ctx.fillStyle = hurt ? '#ff4a3a' : this.type === 'shield' ? '#6ad8ff' : '#8cff9a';
      ctx.fillRect(lamp[0], lamp[1], 1, 1);
    }
    if (this.type === 'turret') {
      // the gun on top, turned to its target
      const head = Sprites.items.engTurretHeads[this.level - 1];
      const left = Math.cos(this.aim) < 0;
      ctx.save();
      ctx.translate(x, y - img.height + 10);
      if (left) ctx.scale(-1, 1);
      const a = left ? Math.PI - this.aim : this.aim;
      const turn = clamp(a, -1.3, 1.3);
      drawRotated(ctx, head, 0, 0, 6, Math.round(head.height / 2), turn);
      if (this.fired > 0) {
        // a muzzle flash at the end of the barrels
        const len = head.width - 6;
        ctx.globalCompositeOperation = 'lighter';
        const fx = Math.cos(turn) * len;
        const fy = Math.sin(turn) * len;
        PFX.glow(ctx, fx, fy, 7, '255, 200, 90', 1);
        PFX.beam(ctx, fx, fy, turn, 7, 5, ['#ff9a3a', '#ffe680', '#ffffff'], 1);
      }
      ctx.restore();
    }
    if (this.type === 'shield' && this.cooling > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, x, y - img.height + 8, 12, '255, 90, 40', 0.5 + Math.sin(this.t * 20) * 0.2);
      ctx.restore();
    }
    // beams: the shield's zaps (forked lightning), the healer's bolts (a wavy ribbon of light)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.beams) {
      if (b.t < 0) continue;
      const fade = 1 - b.t / 0.14;
      if (b.kind === 'zap') {
        const pts = this.zigzag(top.x, top.y, b.x, b.y, b.seed + Math.floor(b.t * 40), 5);
        PFX.path(ctx, pts, `rgba(${b.rgb}, ${0.45 * fade})`, 3);
        PFX.path(ctx, pts, `rgba(255, 255, 255, ${fade})`, 1);
        PFX.glow(ctx, b.x, b.y, 8, b.rgb, fade);
      } else {
        const n = 10;
        const len = dist(top.x, top.y, b.x, b.y) || 1;
        const [nx, ny] = [-(b.y - top.y) / len, (b.x - top.x) / len];
        const pts = [];
        for (let i = 0; i <= n; i++) {
          const k = i / n;
          const w = Math.sin(k * Math.PI) * Math.sin(k * 12 - this.t * 30) * 4;
          pts.push([lerp(top.x, b.x, k) + nx * w, lerp(top.y, b.y, k) + ny * w]);
        }
        PFX.path(ctx, pts, `rgba(${b.rgb}, ${0.5 * fade})`, 3);
        PFX.path(ctx, pts, `rgba(230, 255, 235, ${fade})`, 1);
        PFX.star(ctx, b.x, b.y - 6, 2, '#8cff9a', '#ffffff', 1);
      }
    }
    ctx.restore();
    if (this.owner.overclock > 0) this.drawOverclock(ctx, img, x, y);
    if (this.flash > 0) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.drawImage(PixelArt.silhouette(img), x - Math.round(img.width / 2), y - img.height + 4);
      ctx.restore();
    }
    // health bar, level pips, and the upgrade swings paid (small squares under the pips)
    const w = 30;
    const bx = x - w / 2;
    const by = y - img.height - 4;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(bx - 1, by - 1, w + 2, 5);
    ctx.fillStyle = this.hp / this.maxHp < 0.35 ? '#ff6a3a' : `rgb(${BUILD_COLORS[this.type]})`;
    ctx.fillRect(bx, by, Math.round(w * clamp(this.hp / this.maxHp, 0, 1)), 3);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x - 10 + i * 7, by - 7, 5, 5);
      ctx.fillStyle = i < this.level ? '#ffd34a' : '#3a3440';
      ctx.fillRect(x - 9 + i * 7, by - 6, 3, 3);
    }
    if (L.upgrade && this.hits > 0) {
      for (let i = 0; i < L.upgrade.length; i++) {
        ctx.fillStyle = i < this.hits ? '#ffffff' : '#5a5a6a';
        ctx.fillRect(x - 5 + i * 4, by + 5, 2, 2);
      }
    }
    if (this.owner.overclock > 0) this.drawWrenchBuff(ctx, x, by - 12);
  }

  /** Overclocked: it throbs orange-hot, a ring of energy spins round its feet, and arcs flicker over it. */
  drawOverclock(ctx, img, x, y) {
    const beat = 0.5 + Math.sin(this.t * 14) * 0.5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, x, y - img.height / 2, 28, '255, 170, 60', 0.2 + beat * 0.12);
    PFX.ring(ctx, x, y, 22, 12, `rgba(255, 190, 80, ${0.5 + beat * 0.3})`, 1, { dash: [5, 4], spin: this.t * 4 });
    PFX.ring(ctx, x, y, 17, 9, `rgba(255, 240, 180, ${0.35})`, 1, { dash: [2, 6], spin: -this.t * 6 });
    // the whole build lit up from within, in time with the beat
    ctx.globalAlpha = 0.06 + beat * 0.12;
    ctx.drawImage(overclockTint(img), x - Math.round(img.width / 2), y - img.height + 4);
    ctx.globalAlpha = 1;
    // now and then a little arc of lightning skitters over it
    const step = Math.floor(this.t * 10);
    if (step % 3 === 0) {
      const s = step * 7.31;
      const ax = x + Math.sin(s) * img.width * 0.4;
      const ay = y - img.height * (0.3 + 0.5 * Math.abs(Math.cos(s * 1.7)));
      const pts = this.zigzag(ax, ay, ax + Math.cos(s * 3) * 10, ay + Math.sin(s * 3) * 6, s, 4);
      PFX.path(ctx, pts, 'rgba(255, 245, 210, 0.9)', 1);
    }
    ctx.restore();
  }

  /**
   * The Overclock buff over a boosted build: a wrench that pops up, bobs and rocks, in a ring that runs
   * down with the time left (blinking in its last 1.5 s).
   */
  drawWrenchBuff(ctx, x, y) {
    const o = this.owner;
    const left = o.overclock;
    if (left < 1.5 && Math.floor(left * 8) % 2) return;
    const img = Sprites.items.engWrench;
    const pop = clamp((this.overPop ?? 1) / 0.25, 0, 1);
    const s = 0.4 + pop * 0.6 + Math.sin(pop * Math.PI) * 0.35;   // pops up past full size, then settles
    const cy = Math.round(y - 6 + Math.sin(this.t * 4) * 1.5);
    const k = clamp(left / o.cfg.ult.time, 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, x, cy, 12, '255, 190, 80', 0.5);
    ctx.globalCompositeOperation = 'source-over';
    PFX.ring(ctx, x, cy, 10, 10, 'rgba(40, 30, 20, 0.8)', 1, { thick: 2 });
    PFX.ring(ctx, x, cy, 10, 10, '#ffc030', 1, { thick: 2, from: -Math.PI / 2, to: -Math.PI / 2 + TAU * k });
    ctx.translate(x, cy);
    ctx.rotate(Math.sin(this.t * 5) * 0.25);
    ctx.scale(s, s);
    ctx.drawImage(img, -Math.round(img.width / 2), -Math.round(img.height / 2));
    ctx.restore();
  }
}

// ---------------------------------------------------------------
//  Scrap on the floor (Scrap Metal, the scrap trap)
// ---------------------------------------------------------------

/**
 * A pile of scrap: it pops out with a hop (`fling` times further for the trap's spat-out bits),
 * then lies there for its Engineer to walk over. Only she can take it, and only with room for it.
 * Bigger values are drawn as a bigger heap.
 */
class ScrapPickup extends Pickup {
  constructor(x, y, owner, value, fling = 1) {
    super(x, y);
    const c = owner.cfg.passive;
    this.owner = owner;
    this.value = value;
    this.magnet = c.magnet;
    this.pullSpeed = 200;
    this.pullBoost = 1;
    this.lifetime = c.life;
    this.soundGap = 0.06;
    const a = rand(0, TAU);
    const sp = rand(20, 60) * fling;
    this.vx = Math.cos(a) * sp;
    this.vy = Math.sin(a) * sp * 0.6;
    this.hop = 0;
    this.hopV = rand(110, 160) * Math.sqrt(fling);
    this.seed = Math.floor(rand(0, 4));
  }

  get hw() { return 3; }
  get hh() { return 3; }

  takers() { return [this.owner]; }

  wanted(p) { return p === this.owner && this.hopV === null && p.resource.value < p.resource.max; }

  update(dt, world) {
    if (this.owner.dead && !world.players.includes(this.owner)) { this.dead = true; return; }
    // fly out, land, then lie there like any pickup
    if (this.hopV !== null) {
      world.dungeon.move(this, this.vx * dt, this.vy * dt);
      this.hop += this.hopV * dt;
      this.hopV -= 600 * dt;
      if (this.hop <= 0) { this.hop = 0; this.hopV = null; }
      this.age += dt;
      return;
    }
    super.update(dt, world);
  }

  collect(p, world) {
    p.gainResource(this.value);
    world.effects.burst(p.x, p.y - 8, { count: 4, colors: ['#c8a46a', '#e8e4dc'], speed: [20, 60], life: [0.15, 0.3], up: 30, size: [1, 2] });
  }

  /**
   * Drawn from a cached sprite: a kill's heap is a big brass cog and a small steel one with a bolt, a nut and a
   * spring tangled in (two heaps to choose from); the trap's bits are one cog and a bolt. A soft brass glow
   * breathes under it so it's easy to spot on the floor.
   */
  draw(ctx) {
    if (this.age > this.lifetime - 3 && Math.floor(this.age * 8) % 2) return;   // blinking before it rusts away
    const big = this.value >= 20;
    const set = scrapSprites();
    const img = big ? set.heaps[this.seed % set.heaps.length] : set.bits[this.seed % set.bits.length];
    const x = Math.round(this.x);
    const y = Math.round(this.y - this.hop + (this.hopV === null ? Math.sin(this.age * 3 + this.seed) * 1.5 : 0));
    drawShadow(ctx, x, this.y + 2, big ? 11 : 7, 3, 0.3);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, x, y - img.height / 2, (big ? 16 : 11) + Math.sin(this.age * 3 + this.seed) * 1.5, '255, 190, 100', 0.4 + Math.sin(this.age * 3 + this.seed) * 0.1);
    ctx.restore();
    if (this.seed % 2) {
      ctx.save();
      ctx.translate(x, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -Math.round(img.width / 2), y - img.height + 2);
      ctx.restore();
    } else ctx.drawImage(img, x - Math.round(img.width / 2), y - img.height + 2);
    // a glint catching on a cog's teeth now and then
    const k = ((this.age + this.seed * 0.7) % 2.4) / 0.35;
    if (k < 1) PFX.star(ctx, x + (big ? 3 : 1), y - img.height + 4, 1 + Math.round(Math.sin(k * Math.PI) * 2), '#fff2c0', '#ffffff', 1);
  }
}

/** The scrap pickups' sprites, made the first time one is drawn: { heaps: [img], bits: [img] }. */
function scrapSprites() {
  if (Sprites.items.scrap) return Sprites.items.scrap;
  const M = ENGINEER_COLORS.metal;
  const BR = ENGINEER_COLORS.brass;
  const CU = ['#4a2410', '#7a4220', '#a86a3a', '#d8985a'];   // copper
  // a cog centred at (cx, cy): `teeth` square teeth round a rim of radius r, a hub, a hole; R is a ramp darkest first
  const cog = (p, cx, cy, r, teeth, R, turn = 0) => {
    for (let i = 0; i < teeth; i++) {
      const a = turn + (i * TAU) / teeth;
      const tx = Math.round(cx + Math.cos(a) * (r + 1));
      const ty = Math.round(cy + Math.sin(a) * (r + 1));
      p.rect(tx - 1, ty - 1, 2, 2, Math.sin(a) < 0 ? R[2] : R[1]);
    }
    p.circle(cx, cy, r, R[1]);
    p.circle(cx - 0.5, cy - 0.5, r - 1, R[2]);
    p.circle(cx, cy, Math.max(1, r - 3), R[1]);
    p.px(Math.round(cx - r + 1), Math.round(cy - 1), R[3]);
    p.px(Math.round(cx - 1), Math.round(cy - r + 1), R[3]);
    if (r >= 4) for (let i = 0; i < 4; i++) {   // spokes' holes
      const a = turn + 0.4 + (i * TAU) / 4;
      p.px(Math.round(cx + Math.cos(a) * (r - 2)), Math.round(cy + Math.sin(a) * (r - 2)), R[0]);
    }
    p.circle(cx, cy, 1, R[0]);
    p.px(Math.round(cx), Math.round(cy), '#1a1418');
  };
  const bolt = (p, x, y) => {
    p.rect(x, y, 4, 2, M[3]);  p.rect(x, y, 4, 1, M[4]);    // the head
    p.rect(x + 1, y + 2, 2, 4, M[2]);
    for (let j = 0; j < 4; j += 2) p.px(x + 2, y + 3 + j, M[1]);   // the thread
  };
  const nut = (p, x, y) => {
    p.rect(x, y + 1, 5, 3, M[2]); p.rect(x + 1, y, 3, 5, M[2]);
    p.rect(x + 1, y + 1, 3, 1, M[4]);
    p.px(x + 2, y + 2, '#1a1418');
  };
  const spring = (p, x, y, n) => { for (let i = 0; i < n; i++) { p.rect(x + i * 2, y, 1, 4, BR[2]); p.px(x + i * 2 + 1, y + 3 - (i % 2) * 3, BR[1]); } };
  const make = (w, h, fn) => PixelArt.bevel(PixelArt.make(w, h, fn, OUTLINE), { light: 0.2, shade: 0.8 });
  Sprites.items.scrap = {
    heaps: [
      make(24, 18, (p) => {
        spring(p, 1, 12, 4);
        cog(p, 15, 9, 6, 9, BR, 0.2);
        cog(p, 6, 10, 4, 7, M.slice(1), 0.5);
        nut(p, 18, 12);
        bolt(p, 2, 3);
      }),
      make(24, 18, (p) => {
        p.poly([[1, 13], [10, 11], [12, 16], [2, 16]], M[1]);   // a bent plate under it all
        p.line(2, 13, 10, 11, M[3]);
        cog(p, 9, 8, 6, 10, CU, 0.1);
        cog(p, 18, 11, 4, 7, BR, 0.6);
        bolt(p, 17, 1);
        nut(p, 1, 6);
      }),
    ],
    bits: [
      make(14, 12, (p) => { cog(p, 6, 6, 4, 7, BR, 0.3); bolt(p, 9, 4); }),
      make(14, 12, (p) => { cog(p, 7, 6, 4, 7, M.slice(1), 0.1); nut(p, 0, 6); }),
    ],
  };
  return Sprites.items.scrap;
}

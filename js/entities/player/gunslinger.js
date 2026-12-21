// Gunslinger: a gunslinger girl with three guns and her paint mare, Dahlia.
//   LMB  fire the gun in her hand: the Six Shooter fans every bullet left in it, the Shotgun blasts a shell,
//        the Lever-Action Rifle puts a shot through every enemy in its line
//   RMB  swap to the next gun (six shooter, shotgun, rifle, round again)
//        Her guns reload themselves, twirling in her hand: the six-shooter all at once after each fan, the shotgun and
//        rifle a round at a time (like the Rocketeer's rockets). One left in its holster for a few seconds is loaded to
//        the full. Ammo upgrades and potions work on all three
//   E    Dahlia gallops in from the cursor's side, running down every enemy on the way; reaching her, she rides
//        for a while, faster, the mare taking her hits
//   F    Bounty Hunt: marks the enemy nearest her; it takes more damage from her and drops more gold if it dies marked
//   Q    the ult of the gun in her hand. Each gun charges its own ult with the damage it deals (the passive):
//        Burning Onslaught (six shooter), TNT Blast (shotgun), Deadeye (rifle)
// Upgrades: Killing Shot (the last bullet in the cylinder always crits), Shrapnel Shells (buckshot breaks into
// bleeding shrapnel) and The 4th Bullet (hit with all three rifle shots and a fourth is loaded; rifle damage +10%).
// The forge makes her a Grenade Attachment: any trigger pull may also lob a grenade.

const GUNS = ['pistol', 'shotgun', 'rifle'];
const GUN_INFO = {
  pistol: { weapon: 'revolver', name: 'SIX SHOOTER', ult: 'BURNING ONSLAUGHT', short: 'ONSLAUGHT', color: '#ff8a3a', muzzle: 15, round: '#e0c47a', loaded: 'revolverReload' },
  shotgun: { weapon: 'shotgun', name: 'SHOTGUN', ult: 'TNT BLAST', short: 'TNT', color: '#e05a44', muzzle: 21, round: '#c8342a', loaded: 'shotgunPump' },
  rifle: { weapon: 'leverRifle', name: 'RIFLE', ult: 'DEADEYE', short: 'DEADEYE', color: '#9ad0ff', muzzle: 25, round: '#e0c47a', loaded: 'rifleLever' },
};
const GUN_ROUNDS = { pistol: 'shots', shotgun: 'shells', rifle: 'shots' };   // which of the gun's config entries is its load
// how each gun sits in her hand (see WEAPON_HOLDS): one hand for the revolver, the long guns held level
const GUN_HOLDS = {
  pistol: { hand: [8, -15], grip: [4, 6], rest: -0.45, attack: 0, lean: 0.8, glove: ['#7d532f', '#9c6c3e'] },
  shotgun: { hand: [8, -15], grip: [10, 6], rest: -0.25, attack: 0, lean: 0.6, glove: ['#7d532f', '#9c6c3e'] },
  rifle: { hand: [8, -15], grip: [13, 6], rest: -0.2, attack: 0, lean: 0.6, glove: ['#7d532f', '#9c6c3e'] },
};
const GUN_FX = {
  flash: ['#fff6c8', '#ffd34a', '#ff8a1e'],
  brass: ['#e0c47a', '#b08a3e', '#fbe796'],
  smoke: ['#5a524a', '#8a8070', '#c8c0b0'],
  fire: ['#e0461e', '#ff8a1e', '#ffd34a', '#fff6c8'],
};

class Gunslinger extends Player {
  constructor(x, y) {
    super('gunslinger', x, y);
    const c = this.cfg;
    this.maxCooldowns = { primary: c.pistol.interval * c.pistol.shots, secondary: 0.2, e: c.steed.cooldown, f: c.bounty.cooldown, dodge: this.dodgeCooldown };
    this.icons = { primary: 'SIX SHOOTER', secondary: 'SWAP', e: 'DAHLIA', f: 'BOUNTY', q: '' };
    this.gun = 'pistol';
    this.ults ??= { pistol: 0, shotgun: 0, rifle: 0 };
    this.mags = { pistol: c.pistol.shots, shotgun: c.shotgun.shells, rifle: c.rifle.shots };   // rounds in each gun
    this.holster = { pistol: 0, shotgun: 0, rifle: 0 };   // seconds each gun has sat in its holster
    this.reloading = null;    // the gun in hand being loaded: { gun, t, dur, one } (one: a single round, not the lot)
    this.sinceShot = 9;       // seconds since she last fired (the shotgun and rifle wait a moment before loading)
    this.fillGuns = false;    // load every gun to the full next update (Bigger Magazine just came)
    this.ammoShow = 0;        // seconds the rounds stay shown over her head after they last changed
    this.steed = null;        // Dahlia, called with E (a DahliaMare)
    this.fan = null;          // the hammer being fanned: { left, t, n, tag, ult }
    this.onslaught = null;    // Burning Onslaught's waves still to come: { left, t }
    this.deadeye = null;      // Deadeye: { t, left, cd }
    this.rifleRound = { id: 0, fired: 0, hits: 0, bonus: false };   // this load of the rifle (The 4th Bullet)
    this.mark = null;         // Bounty Hunt: { target, until }
    this.grenades = [];       // lobbed by the Grenade Attachment: { x, y, vx, vy, t, big }
    this.recoil = 0;
    this.twirling = null;         // the gun twirled in her hand as it reloads (looks only): { t, dur, turns }
    this.equip('pistol');
  }

  // ---------- the three ult meters (the passive) ----------

  /** The base class's one ult meter is the gun in his hand's. */
  get ult() { return this.ults ? this.ults[this.gun || 'pistol'] : 0; }
  set ult(v) {
    this.ults ??= { pistol: 0, shotgun: 0, rifle: 0 };
    this.ults[this.gun || 'pistol'] = v;
  }

  /** Damage charges the ult of the gun it came from (`gun`; untagged damage charges the one in her hand). */
  gainUlt(damage, gun = this.gun) {
    const was = this.ults[gun] >= this.ultMax;
    this.ults[gun] = Math.min(this.ultMax, this.ults[gun] + damage * (this.cfg.ult.rate?.[gun] ?? 1));
    if (was || this.ults[gun] < this.ultMax) return;
    Sound.play('pickup');
  }

  /** Takes a gun in hand (the one shown, the one LMB fires and R loads, and the one Q fires the ult of). */
  equip(gun, world = null) {
    const swap = this.gun !== gun;
    if (swap && this.holster) this.holster[this.gun] = 0;   // the old one goes in its holster (its own reload starts)
    this.gun = gun;
    this.weapon = Sprites.weapons[GUN_INFO[gun].weapon];
    this.icons.q = GUN_INFO[gun].short;
    this.icons.primary = GUN_INFO[gun].name;
    this.reloading = null;
    this.ammoShow = 2;
    if (swap) this.twirl(0.3, 1);   // she flips the new gun into her hand
    if (swap && world) {
      Sound.play('gunSwap', 0.05);
      world.effects.burst(this.hx + this.facing * 8, this.hy, { count: 4, colors: GUN_FX.brass, speed: [20, 60], life: [0.15, 0.3] });
    }
  }

  /** Twirl the gun in her hand: `turns` spins over `dur` seconds, slowing to settle back in the grip. */
  twirl(dur, turns) {
    this.twirling = { t: 0, dur, turns };
  }

  /** The held angle, plus the twirl while reloading. */
  heldAngle() {
    const a = super.heldAngle();
    if (!this.twirling) return a;
    const k = Math.min(1, this.twirling.t / this.twirling.dur);
    return a + this.twirling.turns * TAU * (1 - (1 - k) ** 3);
  }

  /** How the gun in her hand sits in it. */
  get hold() { return GUN_HOLDS[this.gun]; }

  /** How far the camera pulls back (1: not at all): the rifle sees further, Deadeye further still. */
  get viewScale() {
    if (this.deadeye) return this.cfg.ult.deadeye.view;
    return this.gun === 'rifle' ? this.cfg.rifle.view : 1;
  }

  /** Rooted to the spot while lining up Deadeye's shots. */
  get moveMultiplier() { return this.deadeye ? 0 : 1; }

  /** In Dahlia's saddle, she's the mount under her (see Player.mount). */
  get mount() { return this.steed?.ridden ? this.steed : super.mount; }

  /** The next gun RMB swaps to. */
  get nextGun() { return GUNS[(GUNS.indexOf(this.gun) + 1) % GUNS.length]; }

  /** Rounds a gun holds when full: Bigger Magazine gives 30% more (rounded up). */
  magSize(gun) {
    const n = this.cfg[gun][GUN_ROUNDS[gun]];
    return Upgrades.has(this, 'biggerMagazine') ? Math.ceil(n * 1.3) : n;
  }

  /** An ammo potion: `n` rounds into every gun. False if they're all full. */
  loadRounds(n, world) {
    let any = false;
    for (const g of GUNS) {
      const room = this.magSize(g) - this.mags[g];
      if (room <= 0) continue;
      this.mags[g] += Math.min(n, room);
      any = true;
    }
    if (any) {
      this.ammoShow = 3;
      Sound.play(GUN_INFO[this.gun].loaded);
    }
    return any;
  }

  /** Rifle shots hit harder with The 4th Bullet. */
  rifleDamage(dmg) { return Upgrades.has(this, 'fourthBullet') ? dmg * (1 + UPGRADE_BY_ID.fourthBullet.damage) : dmg; }

  // ---------- what the HUD asks ----------

  slotIcon(slot) {
    const I = Sprites.icons.gunslinger;
    if (slot === 'q' || slot === 'ult') return I[`q_${this.gun}`];
    if (slot === 'primary') return I[`gun_${this.gun}`];
    if (slot === 'secondary') return I[`gun_${this.nextGun}`];   // (what RMB swaps to)
    return null;
  }

  /** The HUD tooltip's entry in heroGuide: LMB is the gun in hand, Q its ult. */
  slotGuide(slot) {
    if (slot === 'q') return `q_${this.gun}`;
    if (slot === 'primary') return `gun_${this.gun}`;
    return slot;
  }

  slotHeld(slot) {
    if (slot === 'q' || slot === 'ult') return !!this.deadeye;
    if (slot === 'e') return !!this.steed && !this.steed.leaving;
    return false;
  }

  /** Rounds in the gun in hand over LMB ("6/6", its reload filling the bar), the next gun's over RMB (its holster reload). */
  get slotCharges() {
    const charge = (g, refill) => {
      const n = this.mags[g];
      const max = this.magSize(g);
      return { count: n, max: Math.max(max, n), refill, label: `${n}/${max}` };
    };
    const r = this.reloading;
    const out = {
      primary: charge(this.gun, r ? r.t / r.dur : 0),
      secondary: charge(this.nextGun, this.holster[this.nextGun] / this.cfg.holsterReload),
    };
    const st = this.steed;
    if (st && st.ridden) out.e = { count: 1, max: 1, refill: 1, label: `${Math.ceil(st.t)}s` };
    return out;
  }

  /** The two guns not in hand: their ults small over the ult slot (icon, charge, percentage). */
  get miniUlts() {
    return GUNS.filter((g) => g !== this.gun).map((g) => ({ icon: Sprites.icons.gunslinger[`q_${g}`], fill: this.ults[g] / this.ultMax, color: GUN_INFO[g].color }));
  }

  get passiveInfo() {
    const ready = this.ults[this.gun] >= this.ultMax;
    return {
      name: 'THREE OF A KIND', color: GUN_INFO[this.gun].color, ready,
      text: ready ? `${GUN_INFO[this.gun].short} READY` : GUN_INFO[this.gun].ult,
      meters: GUNS.map((g) => ({ fill: this.ults[g] / this.ultMax, color: GUN_INFO[g].color, on: g === this.gun })),
    };
  }

  // ---------- input ----------

  handleMouse(world) {
    const m = Input.mouse;
    if (this.deadeye) {
      if (m.left && this.deadeye.cd <= 0) this.deadeyeShot(world);
      return;
    }
    // after Deadeye, the button has to come up before the gun fires again (its last shot isn't followed by a normal one)
    if (this.holdFire) {
      if (m.left && !m.leftPressed) return;
      this.holdFire = false;
    }
    if (m.left) this.pull(world, m.leftPressed);
    if (m.rightPressed) this.swap(world);
  }

  /** Nothing but Deadeye's shots while she lines them up. E in Dahlia's saddle: off (her cooldown's held while she's out). */
  tryAbility(slot, world, fn) {
    if (this.deadeye) return Sound.play('denied');
    if (slot === 'e' && this.steed?.ridden) { this.steed.launch(world); return; }
    return super.tryAbility(slot, world, fn);
  }

  /** RMB: the next gun into her hand (any reload in progress is dropped; the gun put away starts its holster reload). */
  swap(world) {
    if (this.deadeye || this.fan || this.onslaught) return Sound.play('denied');   // (not mid-fan)
    this.equip(this.nextGun, world);
  }

  /** LMB: fire the gun in her hand. Held down, each gun keeps firing as fast as it can, until it's empty. */
  pull(world, pressed) {
    if ((this.reloading && !this.reloading.one) || this.fan || this.onslaught || this.cooldowns.primary > 0) return;
    if (this.mags[this.gun] <= 0) {
      if (pressed) this.dryFire(world);
      return;
    }
    if (this.gun === 'pistol') this.primary(world);
    else if (this.gun === 'shotgun') this.fireShotgun(world);
    else this.fireRifle(world);
  }

  /** The hammer clicks on an empty chamber (it's reloading itself). */
  dryFire(world) {
    Sound.play('denied');
    this.ammoShow = 3;
  }

  /** The gun in hand starts loading: the lot (the six-shooter) or one round (the shotgun, the rifle). */
  startReload(world) {
    const g = this.gun;
    const one = g !== 'pistol';
    const dur = this.cfg[g].reload;
    this.reloading = { gun: g, t: 0, dur, one };
    this.twirl(dur / (1 + this.brew('manaRegen')), 1);   // the gun spins once round her finger as it loads
    if (one) return;
    // the spent cases tipped out of the cylinder
    const at = this.weaponPoint(4, 3);
    world.effects.burst(at.x, at.y, { count: 6, colors: GUN_FX.brass, speed: [30, 80], life: [0.3, 0.5], up: 50, gravity: 400, size: [2, 2] });
    Sound.play('gunSwap', 0.05);
  }

  /** A gun loaded: one more round (`one`), or to the full (the six-shooter, or after sitting in its holster). */
  loaded(gun, world, inHand, one = false) {
    this.mags[gun] = one ? Math.min(this.magSize(gun), this.mags[gun] + 1) : this.magSize(gun);
    if (gun === 'rifle' && this.mags.rifle >= this.magSize('rifle')) this.rifleRound = { id: this.rifleRound.id + 1, fired: 0, hits: 0, bonus: false };
    this.ammoShow = 3;
    if (!inHand) return;
    Sound.play(one ? (gun === 'shotgun' ? 'shotgunPump' : 'rifleLever') : GUN_INFO[gun].loaded, 0.05);
    const at = this.weaponPoint(6, 0);
    world.effects.add(0.25, (ctx, t) => PFX.star(ctx, at.x, at.y, Math.round(4 * (1 - t)) + 1, '#ffe680', '#ffffff', 1));
  }

  castSlot(slot, world) {
    if (this.deadeye && slot !== 'q') return Sound.play('denied');
    if (slot === 'q' && this.deadeye) return Sound.play('denied');
    super.castSlot(slot, world);
  }

  /** Q again during Deadeye: she lowers the rifle and can move again (the shots not taken are lost). */
  ultAgain(world) {
    if (!this.deadeye) return false;
    this.endDeadeye(world);
    Sound.play('rifleLever');
    return true;
  }

  /** A dodge breaks off Deadeye (the shots not taken are lost). */
  startDodge(world, aimed) {
    const was = this.cooldowns.dodge;
    super.startDodge(world, aimed);
    if (this.cooldowns.dodge === was) return;   // (no dodge: still on cooldown)
    // a dodge breaks off Deadeye (the shots not taken are lost); otherwise she reloads the gun in hand as she rolls
    if (this.deadeye) { this.endDeadeye(world); return; }
    if (this.mags[this.gun] >= this.magSize(this.gun)) return;
    this.reloading = null;
    this.loaded(this.gun, world, true);
  }

  // ---------- shooting ----------

  /** Where the gun in his hand fires from, and a muzzle flash and smoke there. */
  muzzle(world, angle, big = false) {
    this.twirling = null;   // (a shot cuts any twirl short)
    const along = GUN_INFO[this.gun].muzzle;
    const at = this.weaponPoint(along, 1);
    world.effects.add(big ? 0.12 : 0.07, (ctx, t) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, at.x, at.y, big ? 18 : 11, '255, 200, 90', 1.2 * (1 - t));
      PFX.star(ctx, at.x, at.y, big ? 4 : 3, '#ffd34a', '#ffffff', 1);
      ctx.restore();
    });
    world.effects.burst(at.x, at.y, { count: big ? 8 : 4, colors: GUN_FX.flash, speed: [60, 180], life: [0.06, 0.15], angle, spread: 0.5 });
    world.effects.smoke(at.x, at.y, { count: big ? 3 : 1, radius: big ? 5 : 3, life: 0.5, rise: 10, colors: GUN_FX.smoke });
    return at;
  }

  /** A spent case kicked out of the gun (looks only). */
  ejectCase(world) {
    const at = this.weaponPoint(4, 3);
    world.effects.burst(at.x, at.y, { count: 1, colors: GUN_FX.brass, speed: [40, 90], life: [0.3, 0.5], up: 60, gravity: 400, size: [2, 2], angle: this.aim + Math.PI + this.facing * 0.8, spread: 0.4 });
  }

  /** A bullet out of the gun in hand along `angle`. opts: Projectile options on top of the gun's own. */
  bullet(world, angle, opts) {
    const { speed, range } = opts;
    world.playerProjectiles.push(new Projectile({
      x: this.pivotX + Math.cos(angle) * 14, y: this.pivotY + Math.sin(angle) * 14,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: range / speed, radius: 4, gun: this.gun,
      ...opts,
    }));
  }

  /** Every trigger pull may lob a grenade with the forge's Grenade Attachment. */
  triggerPulled(world) {
    this.recoil = 0.12;
    const f = this.forged;
    if (f?.item !== 'grenade' || Math.random() >= Forge.value(f)) return;
    const a = this.aim;
    const v = FORGE_ITEMS.grenade.throw;
    this.grenades.push({ x: this.pivotX + Math.cos(a) * 12, y: this.pivotY + Math.sin(a) * 12 + 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, big: f.rarity === 'mythical' });
    Sound.play('grenadeBounce');
  }

  // ---------- LMB: Six Shooter ----------

  /** Fans the hammer: every bullet left in the cylinder goes out in a quick burst. */
  primary(world) {
    const c = this.cfg.pistol;
    const n = this.mags.pistol;
    if (this.fan || this.onslaught || this.gun !== 'pistol' || n <= 0) return;   // (Burning Onslaught's waves aren't cut short)
    this.cooldowns.primary = this.maxCooldowns.primary = c.interval * n + 0.12;
    this.fan = { left: n, t: 0, n: 0, tag: world.basicHit, ult: false };
    this.fanShot(world);
    this.triggerPulled(world);
  }

  /** One bullet of the fan (the last one in the cylinder is the Killing Shot's sure crit). */
  fanShot(world) {
    const c = this.cfg.pistol;
    const fan = this.fan;
    const o = this.cfg.ult.onslaught;
    fan.left--;
    fan.n++;
    fan.t = c.interval;
    if (!fan.ult) this.mags.pistol = Math.max(0, this.mags.pistol - 1);
    this.ammoShow = 3;
    const angle = this.aim + rand(-c.jitter, c.jitter) * DEG;   // (the shared random: where a bullet goes is part of the game)
    const last = fan.ult ? fan.n === c.shots : this.mags.pistol === 0;
    const sure = last && Upgrades.has(this, 'killingShot');
    if (fan.ult) {
      this.bullet(world, angle, {
        speed: c.speed * o.speed, range: c.range * 1.3, damage: Math.round(c.damage * o.damage), knockback: c.knockback, pierce: o.pierce,
        fromUlt: true, fire: true, crit: sure ? true : null, sprite: Sprites.projectiles.fireSlug, glow: '255, 140, 60', trail: GUN_FX.fire.slice(0, 3),
        onStrike: (p, w, t) => this.ignite(w, t),
      });
    } else {
      this.bullet(world, angle, {
        speed: c.speed, range: c.range, damage: c.damage, knockback: c.knockback, basic: fan.tag || null,
        crit: sure ? true : null, sprite: Sprites.projectiles.slug, glow: sure ? '255, 90, 70' : '255, 230, 160',
      });
    }
    this.recoil = 0.1;
    this.muzzle(world, angle);
    this.ejectCase(world);
    Sound.play('revolverShot', 0.02);
    if (fan.left <= 0) this.fan = null;
  }

  /** Burning Onslaught's bullets set what they hit alight (one burn, refreshed). */
  ignite(world, t) {
    const o = this.cfg.ult.onslaught;
    if (t.prop || t.dead) return;
    const d = world.dots.find((x) => x.target === t && x.kind === 'burn' && x.source === this && !x.dead);
    if (d) { d.t = Math.max(d.t, o.burnTime); return; }
    world.addDot(t, o.burnDps, o.burnTime, '#ff8a3a', 'burn');
    world.dots[world.dots.length - 1].fromUlt = true;
  }

  // ---------- RMB: Shotgun ----------

  secondary(world) { this.swap(world); }

  fireShotgun(world) {
    const c = this.cfg.shotgun;
    if (this.mags.shotgun <= 0) return Sound.play('denied');
    this.mags.shotgun--;
    this.ammoShow = 3;
    this.sinceShot = 0;
    this.reloading = null;
    this.blastShell(world, this.aim, c.pellets, c.damage, false);
    this.triggerPulled(world);
    this.cooldowns.primary = this.maxCooldowns.primary = c.interval;
    if (this.mags.shotgun > 0) world.after?.(0.18, () => Sound.play('shotgunPump'));
  }

  /** A shell's buckshot: `n` pellets in the spread, each `damage`. ult: TNT Blast's (no shrapnel, no ult charge). */
  blastShell(world, aim, n, damage, ult) {
    const c = this.cfg.shotgun;
    const spread = c.spreadDegrees * DEG * (ult ? 1.25 : 1);
    const shrapnel = !ult && Upgrades.has(this, 'shrapnelShells');
    for (let i = 0; i < n; i++) {
      const a = aim + (i / (n - 1) - 0.5) * spread + rand(-2, 2) * DEG;
      this.bullet(world, a, {
        speed: c.speed * rand(0.9, 1.1), range: c.range * (ult ? 1.2 : 1) * rand(0.85, 1.05), radius: 5, damage, knockback: c.knockback / 2,
        fromUlt: ult, sprite: Sprites.projectiles.pellet, trail: ult ? GUN_FX.fire.slice(0, 2) : null,
        onStrike: shrapnel ? (p, w, t) => this.shrapnel(w, p, t) : null,
      });
    }
    this.recoil = 0.2;
    this.muzzle(world, aim, true);
    world.effects.burst(this.pivotX + Math.cos(aim) * 30, this.pivotY + Math.sin(aim) * 30, { count: 14, colors: GUN_FX.flash, speed: [120, 300], life: [0.08, 0.2], angle: aim, spread: spread / 2 });
    if (this === world.localPlayer) world.shake(3, 0.12);
    Sound.play('shotgunBlast', 0.03);
  }

  /** Shrapnel Shells: a pellet that hits breaks into shrapnel that flies on and makes whoever it cuts bleed. */
  shrapnel(world, pellet, hit) {
    const u = UPGRADE_BY_ID.shrapnelShells;
    const along = Math.atan2(pellet.vy, pellet.vx);
    const hitSet = new Set([hit]);
    for (let i = 0; i < u.pieces; i++) {
      const a = along + (i / (u.pieces - 1) - 0.5) * u.spread * DEG;
      world.playerProjectiles.push(new Projectile({
        x: hit.hx, y: hit.hy, vx: Math.cos(a) * u.speed, vy: Math.sin(a) * u.speed, life: u.range / u.speed, radius: 4,
        damage: u.damage, knockback: 20, hitSet, gun: 'shotgun', sprite: Sprites.projectiles.shrapnel, owner: this,
        onStrike: (p, w, t) => this.bleed(w, t),
      }));
    }
    this.bleed(world, hit);
  }

  bleed(world, t) {
    const u = UPGRADE_BY_ID.shrapnelShells;
    if (t.prop || t.dead) return;
    const d = world.dots.find((x) => x.target === t && x.kind === 'bleed' && x.source === this && !x.dead);
    if (d) { d.t = Math.max(d.t, u.bleedTime); return; }
    world.addDot(t, u.bleedDps, u.bleedTime, '#ff5a6a', 'bleed');
    world.effects.text(t.hx, t.hy - 34, 'BLEEDING', { color: '#ff5a6a', size: 7 });
  }

  // ---------- the Lever-Action Rifle ----------

  fireRifle(world) {
    const c = this.cfg.rifle;
    if (this.mags.rifle <= 0) return Sound.play('denied');
    this.mags.rifle--;
    this.ammoShow = 3;
    this.sinceShot = 0;
    this.reloading = null;
    const round = this.rifleRound;
    round.fired++;
    const id = round.id;
    let struck = false;
    this.bullet(world, this.aim, {
      speed: c.speed, range: c.range, radius: 5, damage: Math.round(this.rifleDamage(c.damage)), knockback: c.knockback, pierce: 99,
      sprite: Sprites.projectiles.rifleRound, glow: '255, 236, 190',
      // each shot that hits someone counts once toward The 4th Bullet
      onStrike: (p, w, t) => {
        if (struck || t.prop) return;
        struck = true;
        if (round.id === id) { round.hits++; this.fourthBullet(w); }
      },
    });
    this.muzzle(world, this.aim, true);
    this.triggerPulled(world);
    if (this === world.localPlayer) world.shake(2, 0.1);
    Sound.play('rifleShot', 0.03);
    this.cooldowns.primary = this.maxCooldowns.primary = c.interval;
    if (this.mags.rifle > 0) world.after?.(0.16, () => { Sound.play('rifleLever'); this.ejectCase(world); });
  }

  /** The 4th Bullet: all three shots of a load hit, so a fourth slides in (once a load). */
  fourthBullet(world) {
    const r = this.rifleRound;
    const c = this.cfg.rifle;
    if (!Upgrades.has(this, 'fourthBullet') || r.bonus || r.hits < c.shots) return;
    r.bonus = true;
    this.mags.rifle++;
    this.ammoShow = 3;
    Upgrades.proc(this, world, 'fourthBullet', '4TH BULLET');
    Sound.play('rifleLever');
  }

  /** The gun in hand reloading itself, and the guns sitting in their holsters loading themselves. */
  updateReloads(dt, world) {
    const c = this.cfg;
    this.sinceShot += dt;
    if (this.fillGuns) {
      this.fillGuns = false;
      for (const g of GUNS) this.mags[g] = Math.max(this.mags[g], this.magSize(g));
    }
    // (an ammo upgrade taken away: no more rounds than the gun holds, bar the 4th Bullet's)
    for (const g of GUNS) {
      const most = this.magSize(g) + (g === 'rifle' && this.rifleRound.bonus ? 1 : 0);
      if (this.mags[g] > most) this.mags[g] = most;
    }
    const g = this.gun;
    let r = this.reloading;
    if (r && (r.gun !== g || this.dead)) r = this.reloading = null;
    // short of rounds: the six-shooter reloads once the fan's done; the others a moment after the last shot
    const busy = this.dead || this.fan || this.onslaught || this.deadeye;
    if (!r && !busy && this.mags[g] < this.magSize(g) && (g === 'pistol' || this.sinceShot >= c[g].reloadDelay)) {
      this.startReload(world);
      r = this.reloading;
    }
    if (r && (r.t += dt * (1 + this.brew('manaRegen'))) >= r.dur) {
      this.reloading = null;
      this.loaded(g, world, true, r.one);
    }
    for (const g of GUNS) {
      if (g === this.gun) { this.holster[g] = 0; continue; }
      this.holster[g] += dt;
      if (this.holster[g] >= c.holsterReload && this.mags[g] < this.magSize(g)) this.loaded(g, world, false);
    }
    this.icons.primary = GUN_INFO[this.gun].name;
  }

  // ---------- E: Dahlia ----------

  /**
   * Calls Dahlia: she canters in from `from` px off on the cursor's side (short of a wall), straight through where she stands
   * now; step into her path to swing up. E again in the saddle launches her at the enemies.
   */
  abilityE(world) {
    const st = this.steed;
    if (st && st.ridden) { st.launch(world); return; }
    if (st) return Sound.play('denied');
    const c = this.cfg.steed;
    const a = angleTo(this.x, this.y, this.cursor.x, this.cursor.y);
    // out along the cursor's side to `from`, or to just short of the first wall (so her way in is clear)
    let r = 0;
    while (r + 12 <= c.from && !world.dungeon.blocksShotAt(this.x + Math.cos(a) * (r + 12), this.y + Math.sin(a) * (r + 12))) r += 12;
    r = Math.max(r - 16, 40);
    this.steed = new DahliaMare(this, this.x + Math.cos(a) * r, this.y + Math.sin(a) * r);
    this.cooldowns.e = this.maxCooldowns.e = c.cooldown;   // (held full until she's gone again: see updateSteed)
    world.effects.smoke(this.steed.x, this.steed.y, { count: 8, radius: 14, life: 0.6, rise: 12, colors: ['#c8b89a', '#a89878', '#e8dcc0'] });
    Sound.play('whistle', 0.05);
  }

  updateSteed(dt, world) {
    const st = this.steed;
    if (!st) return;
    st.update(dt, world);
    if (st.dead) { this.steed = null; return; }
    if (!st.leaving) this.cooldowns.e = this.maxCooldowns.e;   // the cooldown runs once she's gone
  }

  /** In Dahlia's saddle: sitting astride (her own riding frames), the body raised to the saddle. */
  currentFrame() {
    if (!this.steed?.ridden || !this.frames.ride) return super.currentFrame();
    return this.frames.ride[Math.floor(this.animTime * 2) % this.frames.ride.length];
  }

  get bob() {
    if (!this.steed?.ridden || !this.frames.ride) return super.bob;
    return this.currentFrame().b;
  }

  /** Dahlia, when she isn't under her, sorted in with everyone else. */
  drawables() {
    const st = this.steed;
    return st && !st.ridden ? [{ y: st.y, draw: (c) => st.draw(c) }] : [];
  }

  // ---------- F: Bounty Hunt ----------

  abilityF(world) {
    const c = this.cfg.bounty;
    let best = null;
    let bestD = c.range;
    for (const t of world.getTargets()) {
      if (t.prop || t.dead) continue;
      const d = dist(this.x, this.y, t.x, t.y);
      if (d < bestD) { bestD = d; best = t; }
    }
    if (!best) {
      world.effects.text(this.hx, this.hy - 40, 'NO TARGET IN RANGE', { color: '#d8c8a0', size: 7 });
      return Sound.play('denied');
    }
    this.cooldowns.f = c.cooldown;
    this.mark = { target: best, until: world.time + c.time };
    best.bounty = { by: this, until: world.time + c.time };
    world.effects.burst(best.hx, best.hy - 10, { count: 12, colors: ['#ffd34a', '#e0302a', '#fff6c8'], speed: [40, 120], life: [0.2, 0.45] });
    Sound.play('bountyMark');
  }

  /** The marked enemy (or any part of a marked boss) takes more from her; every other hit is as normal. */
  damageAgainst(target, world) {
    const m = this.mark;
    if (!m || world.time > m.until || m.target.dead) return 1;
    const on = target === m.target || (world.isBossTarget(target) && world.isBossTarget(m.target));
    return on ? 1 + this.cfg.bounty.damage : 1;
  }

  // ---------- Q: the ult of the gun in hand ----------

  ultimate(world) {
    this[`${this.gun}Ult`](world);
  }

  /** Burning Onslaught: three fans of burning bullets, faster and harder, each piercing two enemies. */
  pistolUlt(world) {
    const o = this.cfg.ult.onslaught;
    this.onslaught = { left: o.waves, t: 0 };
  }

  /**
   * TNT Blast: a fan-shaped blast out of the barrels, hurling enemies away and her back, and a fan of dynamite shells
   * flying twice as far as buckshot, each one blowing up where it stops.
   */
  shotgunUlt(world) {
    const o = this.cfg.ult.tnt;
    const c = this.cfg.shotgun;
    const a = this.aim;
    const arc = c.spreadDegrees * DEG * o.spreadScale;
    const x0 = this.pivotX;
    const y0 = this.pivotY;
    // the blast: everyone in the fan in front of her
    for (const t of world.getTargets()) {
      const d = dist(x0, y0, t.hx, t.hy);
      if (d > o.coneRange + (t.radius || 0)) continue;
      if (d > (t.radius || 0) + 8 && Math.abs(angleDiff(a, angleTo(x0, y0, t.hx, t.hy))) > arc / 2) continue;
      world.damageTarget(t, o.damage, { angle: angleTo(x0, y0, t.hx, t.hy), knockback: o.knockback, fromUlt: true, sound: 'hit' });
    }
    this.tntFanFx(world, x0, y0, a, arc, o.coneRange);
    // the shells
    for (let i = 0; i < o.pellets; i++) {
      const sa = a + (i / (o.pellets - 1) - 0.5) * arc + rand(-2, 2) * DEG;
      this.bullet(world, sa, {
        speed: c.speed * rand(0.9, 1.05), range: c.range * o.rangeScale * rand(0.9, 1.05), radius: 5, damage: o.pelletDamage, knockback: 40,
        fromUlt: true, sprite: Sprites.projectiles.pellet, scale: 1.5, glow: '255, 150, 60', trail: GUN_FX.fire.slice(0, 3),
        onHit: (p, w) => this.shellBlast(w, p.x, p.y),
      });
    }
    this.recoil = 0.25;
    this.muzzle(world, a, true);
    this.knockback(a + Math.PI, o.recoil);
    if (this === world.localPlayer) world.shake(10, 0.4);
    Sound.play('shotgunBlast');
    Sound.play('rocketBoom');
  }

  /** One of TNT Blast's shells going off: everyone round it hurt and thrown, the obstacles near it knocked down. */
  shellBlast(world, x, y) {
    const o = this.cfg.ult.tnt;
    for (const t of world.getTargets()) {
      if (dist(x, y, t.hx, t.hy) > o.shellRadius + (t.radius || 0)) continue;
      world.damageTarget(t, o.shellDamage, { angle: angleTo(x, y, t.hx, t.hy), knockback: o.shellKnockback, fromUlt: true, sound: null });
    }
    world.run?.destroyObstacles(x, y, o.destroyRadius);
    rocketBlastFx(world, x, y, o.shellRadius);
    world.shake(3, 0.12);
    Sound.play('rocketBoom', 0.12);
  }

  /** The fan of fire out of the barrels (looks only): a flash spreading across the arc and fading. */
  tntFanFx(world, x, y, a, arc, range) {
    world.effects.add(0.3, (ctx, t) => {
      const r = range * (0.4 + 0.6 * (1 - (1 - t) ** 2));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.75 * (1 - t);
      ctx.fillStyle = '#ff8a2a';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, r, a - arc / 2, a + arc / 2);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.9 * (1 - t);
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, r * 0.55, a - arc / 3, a + arc / 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    world.effects.burst(x + Math.cos(a) * 20, y + Math.sin(a) * 20, { count: 26, colors: GUN_FX.fire, speed: [160, 380], life: [0.15, 0.35], angle: a, spread: arc / 2 });
    world.effects.smoke(x + Math.cos(a) * 30, y + Math.sin(a) * 30, { count: 6, radius: 14, life: 0.8, rise: 16, colors: GUN_FX.smoke });
  }

  /** Deadeye: she plants her feet, a laser line out of the rifle, and LMB fires its three great shots. */
  rifleUlt(world) {
    const d = this.cfg.ult.deadeye;
    this.equip('rifle', world);
    this.deadeye = { t: d.time, left: d.shots, cd: 0.25 };
    this.fan = null;
    this.reloading = null;
    Sound.play('aim');
  }

  deadeyeShot(world) {
    const d = this.cfg.ult.deadeye;
    const e = this.deadeye;
    e.left--;
    e.cd = d.interval;
    this.bullet(world, this.aim, {
      speed: d.speed, range: d.range, radius: 7, damage: Math.round(this.rifleDamage(d.damage)), knockback: 200, pierce: 99, fromUlt: true,
      sprite: Sprites.projectiles.deadeyeRound, glow: '154, 208, 255', trail: ['#e6f6ff', '#9ad0ff'],
      onStrike: (p, w, t) => this.execute(w, t),
    });
    this.recoil = 0.25;
    this.muzzle(world, this.aim, true);
    if (this === world.localPlayer) world.shake(2, 0.12);   // (a light kick: the view stays steady to aim the next one)
    Sound.play('rifleShot');
    if (e.left <= 0) this.endDeadeye(world);
    else world.after?.(0.2, () => Sound.play('rifleLever'));
  }

  /** A Deadeye shot leaves an enemy below half its health: executed. Bosses aren't: they took bossLowScale x the hit instead. */
  execute(world, t) {
    const d = this.cfg.ult.deadeye;
    if (t.prop || t.dead) return;
    const boss = world.isBossTarget(t);
    const foe = boss && world.boss.maxHp > 0 ? world.boss : t;
    if (!(foe.maxHp > 0) || foe.hp / foe.maxHp >= d.executeBelow) return;
    if (boss) {
      world.damageTarget(t, this.rifleDamage(d.damage) * (d.bossLowScale - 1), { fromUlt: true, sound: null, noCrit: true });
      return;
    }
    Endless.executeFx(this, t, world);
    world.effects.text(t.hx, t.hy - 38, 'EXECUTED', { color: '#ff5a5a', size: 9, life: 1 });
    Sound.play('execute', 0.1);
    t.lastHitBy = this;
    t.takeDamage(t.hp + 1, world);
  }

  endDeadeye() {
    this.deadeye = null;
    this.holdFire = true;
  }

  // ---------- update ----------

  updateAbility(dt, world) {
    this.world = world;   // for drawing
    this.recoil -= dt;
    if (this.twirling && (this.twirling.t += dt) >= this.twirling.dur) this.twirling = null;
    if (this.fan) {
      this.fan.t -= dt;
      if (this.fan.t <= 0) this.fanShot(world);
    }
    if (this.onslaught && !this.fan) {
      this.onslaught.t -= dt;
      if (this.onslaught.t <= 0) {
        this.fan = { left: this.cfg.pistol.shots, t: 0, n: 0, tag: null, ult: true };
        this.fanShot(world);
        this.onslaught.t = this.cfg.ult.onslaught.every;
        if (--this.onslaught.left <= 0) this.onslaught = null;
      }
    }
    if (this.deadeye) {
      this.deadeye.t -= dt;
      this.deadeye.cd -= dt;
      if (this.deadeye.t <= 0 || this.dead) this.endDeadeye(world);
    }
    this.ammoShow -= dt;
    this.updateReloads(dt, world);
    this.updateSteed(dt, world);
    if (this.mark && (world.time > this.mark.until || this.mark.target.dead)) this.mark = null;
    this.updateGrenades(dt, world);
  }

  /** The Grenade Attachment's grenades: they skid to a stop, then go off a moment later. */
  updateGrenades(dt, world) {
    const I = FORGE_ITEMS.grenade;
    for (const g of this.grenades) {
      g.t += dt;
      const nx = g.x + g.vx * dt;
      const ny = g.y + g.vy * dt;
      if (world.dungeon.blocksShotAt(nx, ny)) { g.vx *= -0.4; g.vy *= -0.4; }
      else { g.x = nx; g.y = ny; }
      const drag = Math.max(0, 1 - I.drag * dt);
      g.vx *= drag;
      g.vy *= drag;
      if (g.t < I.fuse) continue;
      g.dead = true;
      const r = I.radius * (g.big ? I.mythicRadius : 1);
      this.hitCircle(world, g.x, g.y, r, I.damage, { knockback: 160, sound: null });
      rocketBlastFx(world, g.x, g.y, r);
      world.shake(3, 0.15);
      Sound.play('rocketBoom', 0.05);
    }
    removeDead(this.grenades);
  }

  // ---------- drawing ----------

  drawGroundExtras(ctx) {
    // the grenades on the floor, their fuses fizzing (a quick blink just before they go)
    const fuse = FORGE_ITEMS.grenade.fuse;
    for (const g of this.grenades) {
      const img = Sprites.projectiles.grenade;
      drawShadow(ctx, g.x, g.y + 3, 5, 2);
      drawSprite(ctx, img, g.x, g.y, img.width / 2, img.height, false);
      const hot = g.t > fuse - 0.6 && Math.floor(g.t * 12) % 2;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, g.x + 2, g.y - img.height, hot ? 10 : 5, hot ? '255, 90, 60' : '255, 200, 90', 0.9);
      ctx.restore();
    }
    // Deadeye: a thin red line from the rifle out to the end of its reach
    if (this.deadeye && !this.dead) {
      const d = this.cfg.ult.deadeye;
      const at = this.weaponPoint(GUN_INFO.rifle.muzzle, 1);
      const end = this.world ? this.world.clipShot?.(at.x, at.y, this.aim, d.range) : null;
      const ex = end ? end.x : at.x + Math.cos(this.aim) * d.range;
      const ey = end ? end.y : at.y + Math.sin(this.aim) * d.range;
      const pulse = 0.55 + Math.sin(this.animTime * 14) * 0.2;
      PFX.line(ctx, at.x, at.y, ex, ey, `rgba(255, 60, 60, ${pulse})`, 1);
      PFX.ring(ctx, this.x, this.y + 6, 18, 7, 'rgba(154, 208, 255, 0.8)', 2, { dash: [3, 2], spin: this.animTime * 2 });
    }
  }

  // ---------- the guns she isn't holding, worn on her ----------

  /** Draws `fn` in her own frame: x from her feet towards the way she faces, y from her feet (bobbing with her body). */
  onBody(ctx, fn) {
    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y + this.bob));
    if (this.facing < 0) ctx.scale(-1, 1);
    fn(ctx);
    ctx.restore();
  }

  /** The long guns not in her hand, slung across her back: barrels up past her back shoulder, stocks down by her hip. */
  drawBehind(ctx) {
    const slung = [['rifle', -2.2, -1, -19], ['shotgun', -1.8, 1, -20]].filter(([g]) => g !== this.gun);
    if (!slung.length) return;
    this.onBody(ctx, (c) => {
      for (const [g, a, x, y] of slung) {
        const w = Sprites.weapons[GUN_INFO[g].weapon];
        drawRotated(c, w.img, x, y, w.pivotX, w.pivotY, a);
      }
      // the sling's strap across her chest shows at the front shoulder
      c.fillStyle = OUTLINE;
      c.fillRect(3, -27, 3, 2);
      c.fillStyle = '#5a3a1e';
      c.fillRect(4, -27, 2, 1);
    });
  }

  /** The revolver, when it isn't in her hand: in a long holster tied down on her thigh, its grip standing out over the belt. */
  drawHolstered(ctx) {
    if (this.gun === 'pistol') return;
    const w = Sprites.weapons.revolver;
    const L = RAMP.leather;
    this.onBody(ctx, (c) => {
      drawRotated(c, w.img, 6, -16, w.pivotX, w.pivotY, Math.PI / 2);
      // the holster over the barrel: tooled leather, a darker seam, the tie-down round her thigh
      c.fillStyle = OUTLINE;
      c.fillRect(5, -14, 7, 14);
      c.fillRect(6, 0, 5, 2);
      c.fillStyle = L[2];
      c.fillRect(6, -13, 5, 13);
      c.fillRect(7, 0, 3, 1);
      c.fillStyle = L[3];
      c.fillRect(6, -13, 1, 10);
      c.fillStyle = L[1];
      c.fillRect(10, -13, 1, 11);
      c.fillStyle = RAMP.gold[2];
      c.fillRect(8, -11, 1, 1);
      c.fillStyle = L[0];
      c.fillRect(5, -6, 7, 1);   // the tie-down
    });
  }

  /** The holstered revolver goes on before the gun in her hand. */
  drawWeapon(ctx) {
    this.drawHolstered(ctx);
    super.drawWeapon(ctx);
  }

  /** The rounds in the gun in her hand over her head (like the Rocketeer's rockets): while it isn't full, and a moment after. */
  drawRounds(ctx) {
    const g = this.gun;
    const max = this.magSize(g);
    const n = this.mags[g];
    if (this.dead || !(n < max || this.ammoShow > 0)) return;
    const shell = g === 'shotgun';
    const w = shell ? 4 : 3;
    const h = shell ? 7 : 8;
    const total = Math.max(max, n);
    const x0 = Math.round(this.x - (total * (w + 2) - 2) / 2);
    const y = Math.round(this.y - 66 + (this.mount ? -8 : 0));
    const r = this.reloading;
    const loading = r ? clamp(r.t / r.dur, 0, 1) : 0;
    for (let i = 0; i < total; i++) {
      const x = x0 + i * (w + 2);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = '#2a1a14';
      ctx.fillRect(x, y, w, h);
      // the six-shooter fills them all at once; the shotgun and rifle the next one in, like the Rocketeer's rockets
      const fill = i < n ? 1 : r && r.one ? (i === n ? loading : 0) : loading;
      if (fill <= 0) continue;
      const fh = Math.round(h * fill);
      ctx.fillStyle = i < n ? GUN_INFO[g].round : 'rgba(224, 196, 122, 0.55)';
      ctx.fillRect(x, y + h - fh, w, fh);
      if (fill < 1) continue;
      if (shell) { ctx.fillStyle = '#e0c47a'; ctx.fillRect(x, y + h - 2, w, 2); }   // the brass base of a shell
      else { ctx.fillStyle = '#b08a3e'; ctx.fillRect(x, y, w, 2); ctx.fillStyle = '#fbe796'; ctx.fillRect(x, y + 2, 1, h - 2); }   // a lead nose
    }
  }

  /** The bounty's mark over its target: a turning red crosshair and a gold star (everyone sees it); her rounds over her head. */
  drawExtras(ctx) {
    this.drawRounds(ctx);
    const m = this.mark;
    if (!m || m.target.dead) return;
    const t = m.target;
    const r = (t.radius || 12) + 8;
    const spin = this.animTime * 2;
    const x = t.hx;
    const y = t.hy;
    ctx.save();
    PFX.ring(ctx, x, y, r, r, 'rgba(224, 48, 42, 0.9)', 2, { dash: [4, 3], spin });
    for (let i = 0; i < 4; i++) {
      const a = spin + (i * Math.PI) / 2;
      PFX.line(ctx, x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4), x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), '#e0302a', 2);
    }
    PFX.star(ctx, x, Math.round(t.hy - (t.radius || 12) - 22 + Math.sin(this.animTime * 4) * 2), 3, '#ffd34a', '#fff6c8', 2);
    ctx.restore();
  }

  /** What each slot will do, for its outline while the key is held (and the phone's held buttons). */
  abilityPreview(slot) {
    const c = this.cfg;
    if (slot === 'e' && !this.steed) {
      // Dahlia's run: from out on the cursor's side, straight through her and on
      const a = angleTo(this.x, this.y, this.cursor.x, this.cursor.y);
      return { lane: { x: this.x + Math.cos(a) * c.steed.from, y: this.y + Math.sin(a) * c.steed.from, angle: a + Math.PI, length: c.steed.run, width: c.steed.trample * 2 }, rgb: '255, 90, 110' };
    }
    if (slot === 'e' && this.steed?.ridden) {
      // the launch: a charge off toward the cursor
      return { lane: { x: this.x, y: this.y, angle: this.aim, length: c.steed.launchRange, width: c.steed.trample * 2 }, rgb: '255, 90, 110' };
    }
    if (slot !== 'q') return null;
    if (this.gun === 'shotgun') {
      // the fan of shells, out to where they blow up
      const o = c.ult.tnt;
      return { cone: { x: this.pivotX, y: this.pivotY, angle: this.aim, arc: c.shotgun.spreadDegrees * DEG * o.spreadScale, range: c.shotgun.range * o.rangeScale }, rgb: '255, 120, 80' };
    }
    if (this.gun === 'pistol') return { cone: { x: this.pivotX, y: this.pivotY, angle: this.aim, arc: c.pistol.jitter * 2 * DEG, range: c.pistol.range * 1.3 }, rgb: '255, 150, 70' };
    return { self: true, rgb: '154, 208, 255' };
  }
}

// ---------------------------------------------------------------
//  Dahlia, the Gunslinger's own mare (E)
// ---------------------------------------------------------------

/**
 * Called, she canters in a straight line from where she was called, through where the Gunslinger stood, and on: she
 * doesn't turn. Every enemy in her way is run down. If the Gunslinger is within reach as she passes, she swings up and
 * rides (Player.mount: faster, the mare taking her hits on her own hp). In the saddle, E launches her: a charge toward
 * the cursor that rams everything in its way, leaving the Gunslinger on foot. Out of time or hp she bolts off.
 * states: 'coming' -> 'ridden' -> 'charging' | 'leaving' -> gone (dead).
 */
class DahliaMare {
  constructor(owner, x, y) {
    const c = owner.cfg.steed;
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.state = 'coming';
    this.maxHp = c.hp;
    this.hp = c.hp;
    this.t = 0;              // ridden: seconds left; otherwise seconds in that state
    this.went = 0;           // px run in this state (coming, charging)
    this.hit = new Set();    // enemies run down in this run
    this.heading = angleTo(x, y, owner.x, owner.y);
    this.facing = Math.cos(this.heading) >= 0 ? 1 : -1;
    this.animTime = 0;
    this.flashTime = 0;
    this.alpha = 1;
    this.dead = false;
  }

  get cfg() { return this.owner.cfg.steed; }
  get ridden() { return this.state === 'ridden'; }
  get leaving() { return this.state === 'leaving'; }
  get resting() { return false; }
  get speedScale() { return this.cfg.speedScale; }

  update(dt, world) {
    const o = this.owner;
    const c = this.cfg;
    this.animTime += dt;
    this.flashTime -= dt;
    if (this.state === 'coming') return this.comeIn(dt, world);
    if (this.state === 'charging') return this.charge(dt, world);
    if (this.state === 'ridden') {
      this.x = o.x;
      this.y = o.y;
      this.facing = o.facing;
      this.t -= dt;
      if (o.moving && vrand(0, 1) < dt * 14) world.effects.smoke(o.x - o.facing * 14, o.y + 16, { count: 1, radius: 4, life: 0.4, rise: 4, colors: ['#c8b89a', '#a89878'] });
      if (this.t <= 0 || o.dead || !o.riding) this.leave(world);
      return;
    }
    // leaving: on the way she's going, fading out
    this.t += dt;
    this.x += Math.cos(this.heading) * c.speed * 1.5 * dt;
    this.y += Math.sin(this.heading) * c.speed * 1.5 * dt;
    this.alpha = Math.max(0, 1 - this.t / 0.7);
    if (this.t >= 0.7) this.dead = true;
  }

  /** On along her line; returns false where a wall stops her. */
  step(dt, speed) {
    const nx = this.x + Math.cos(this.heading) * speed * dt;
    const ny = this.y + Math.sin(this.heading) * speed * dt;
    this.went += speed * dt;
    this.x = nx;
    this.y = ny;
    return !this.owner.lastWorld?.dungeon?.blocksShotAt?.(nx, ny);
  }

  /** Running her enemies down: a hit each this run, flung off to the side she struck them on. */
  trample(world, damage, knockback) {
    const c = this.cfg;
    for (const t of world.getTargets()) {
      if (t.prop || t.dead || this.hit.has(t)) continue;
      if (dist(this.x, this.y, t.x, t.y) > c.trample + (t.radius || 12)) continue;
      this.hit.add(t);
      const side = Math.sign(-(t.x - this.x) * Math.sin(this.heading) + (t.y - this.y) * Math.cos(this.heading)) || 1;
      world.damageTarget(t, damage, { angle: this.heading + side * 0.6, knockback, sound: 'hit' });
      world.effects.burst(t.hx, t.hy, { count: 8, colors: ['#e8dcc0', '#ffffff', '#c8b89a'], speed: [60, 160], life: [0.2, 0.4] });
      if (this.owner === world.localPlayer) world.shake(3, 0.12);
    }
  }

  dust(dt, world, rate) {
    if (vrand(0, 1) < dt * rate) world.effects.smoke(this.x - this.facing * 20, this.y + 4, { count: 1, radius: 6, life: 0.5, rise: 6, colors: ['#c8b89a', '#a89878', '#e8dcc0'] });
  }

  /** Cantering in along her line (she doesn't turn); the Gunslinger has to be in her way to swing up. */
  comeIn(dt, world) {
    const o = this.owner;
    const c = this.cfg;
    this.t += dt;
    const clear = this.step(dt, c.speed);
    this.dust(dt, world, 18);
    this.trample(world, c.damage, c.knockback);
    if (!o.dead && !o.riding && dist(this.x, this.y, o.x, o.y) <= c.meet) return this.mountUp(world);
    if (this.went >= c.run || !clear) this.leave(world);
  }

  /** Launched: a charge toward the cursor, ramming everything in the way; then she's off. */
  charge(dt, world) {
    const c = this.cfg;
    this.t += dt;
    const clear = this.step(dt, c.launchSpeed);
    this.dust(dt, world, 40);
    this.trample(world, c.launchDamage, c.launchKnockback);
    if (this.went >= c.launchRange || !clear) {
      if (!clear) { world.effects.burst(this.x, this.y - 16, { count: 12, colors: ['#e8dcc0', '#8a8070', '#ffffff'], speed: [60, 160], life: [0.2, 0.4] }); world.shake(4, 0.15); }
      this.leave(world);
    }
  }

  /** She reaches her rider, who swings up into the saddle. */
  mountUp(world) {
    const o = this.owner;
    this.state = 'ridden';
    this.t = this.cfg.ride;
    o.riding = true;
    this.x = o.x;
    this.y = o.y;
    this.facing = o.facing;
    world.effects.smoke(o.x, o.y + 10, { count: 6, radius: 12, life: 0.5, rise: 12, colors: ['#c8b89a', '#a89878', '#e8dcc0'] });
    world.effects.burst(o.x, o.y - 10, { count: 14, colors: ['#ff4a6a', '#ffd34a', '#ffffff'], speed: [40, 120], life: [0.3, 0.6], up: 40 });
    Sound.play('neigh');
  }

  /** Her rider hops down. */
  dismount(world) {
    const o = this.owner;
    if (!o.riding) return;
    o.riding = false;
    world.effects.smoke(o.x, o.y + 6, { count: 5, radius: 10, life: 0.4, rise: 10 });
    Sound.play('stomp', 0.1);
  }

  /** E in the saddle: her rider jumps down and sends her charging off toward the cursor. */
  launch(world) {
    const o = this.owner;
    if (!this.ridden) return;
    this.dismount(world);
    o.knockback(o.aim + Math.PI, 90);   // (she drops off the back)
    this.state = 'charging';
    this.t = 0;
    this.went = 0;
    this.hit = new Set();
    this.heading = o.aim;
    this.facing = Math.cos(this.heading) >= 0 ? 1 : -1;
    Sound.play('neigh');
    Sound.play('gallop', 0.1);
  }

  /** Off she goes: out of time, out of hp, done charging, or missed. */
  leave(world) {
    if (this.state === 'leaving') return;
    const o = this.owner;
    if (this.ridden) {
      this.dismount(world);
      this.heading = o.facing >= 0 ? 0 : Math.PI;
    }
    this.state = 'leaving';
    this.t = 0;
    if (this.hp <= 0) world.effects.text(o.hx, o.hy - 44, 'DAHLIA BOLTS!', { color: '#ff8a9a', size: 7, life: 1.2 });
    Sound.play('gallop', 0.1);
  }

  /** Her rider was hit: she takes it. Out of hp she bolts, and the rest of the hit goes through. */
  soak(amount, world) {
    const o = this.owner;
    const took = Math.min(this.hp, amount);
    this.hp -= took;
    this.flashTime = 0.12;
    world.effects.text(o.hx + 14, o.hy - 4, `-${Math.round(took)}`, { color: '#ff9aaa', size: 8 });
    world.effects.burst(o.x, o.y + 8, { count: 6, colors: ['#f8f4ea', '#a24e24', '#ffffff'], speed: [40, 120], life: [0.15, 0.3] });
    if (this.hp > 0) return 0;
    this.hp = 0;
    this.leave(world);
    o.knockback(Math.PI / 2, 120);
    return amount - took;
  }

  frame() {
    const F = Sprites.npcs.dahlia;
    const o = this.owner;
    if (this.state === 'ridden' && !(o.moving || o.dodge)) return F.idle[Math.floor(this.animTime * 1.5) % F.idle.length];
    const fps = this.state === 'charging' ? 16 : this.state === 'coming' ? 8 : 12;   // a canter coming in, a flat-out gallop launched
    return F.gallop[Math.floor(this.animTime * fps) % F.gallop.length];
  }

  drawGround(ctx, lift = 0) {
    drawShadow(ctx, this.x, this.y + 9 + lift, 28, 6, 0.3 * this.alpha);
  }

  drawBody(ctx, lift = 0) {
    const f = this.frame();
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * this.alpha;
    drawSprite(ctx, f.img, this.x, this.y + 8 + lift, 40, 58, this.facing < 0);
    if (this.flashTime > 0) drawSprite(ctx, f.flash, this.x, this.y + 8 + lift, 40, 58, this.facing < 0, 0.8);
    ctx.globalAlpha = a;
  }

  /** On her own (coming in, charging, or going): her line ahead while she comes, a rosy streak behind a charge. */
  draw(ctx) {
    this.drawGround(ctx);
    if (this.state === 'coming') {
      // where she's headed, faintly on the floor, so her rider can step into her way
      const left = Math.max(0, this.cfg.run - this.went);
      ctx.save();
      ctx.globalAlpha = 0.35;
      PFX.line(ctx, this.x, this.y + 6, this.x + Math.cos(this.heading) * left, this.y + 6 + Math.sin(this.heading) * left, 'rgba(255, 120, 140, 0.8)', 2);
      ctx.restore();
    }
    if (this.state === 'charging') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const back = this.heading + Math.PI;
      PFX.line(ctx, this.x + Math.cos(back) * 10, this.y - 20 + Math.sin(back) * 10, this.x + Math.cos(back) * 50, this.y - 20 + Math.sin(back) * 50, 'rgba(255, 120, 140, 0.45)', 3);
      ctx.restore();
    }
    this.drawBody(ctx);
  }

  drawBar(ctx, y) {
    const w = 30;
    const x = Math.round(this.x - w / 2);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 1, Math.round(y) - 1, w + 2, 6);
    ctx.fillStyle = ALLY_BAR_BACK;
    ctx.fillRect(x, Math.round(y), w, 2);
    ctx.fillStyle = '#ff6a8a';
    ctx.fillRect(x, Math.round(y), Math.round(w * clamp(this.hp / this.maxHp, 0, 1)), 2);
    // and how long the ride has left, under it
    ctx.fillStyle = '#ffd34a';
    ctx.fillRect(x, Math.round(y) + 3, Math.round(w * clamp(this.t / this.cfg.ride, 0, 1)), 1);
  }
}

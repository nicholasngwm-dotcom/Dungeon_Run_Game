// Card Master: LMB throws three magic cards in a spread, each bursting on whatever it hits; RMB performs the
// card trick he has chosen for one magic card; E flips between the tricks of his two decks; F swaps the decks
// themselves (2 of the 4 suits) once he has been out of the fight for a moment; Q is the Royal Flush (the full
// charge and 2 cards), which empowers himself or an ally. Tricks:
//   spade    a heavy staff slash that executes enemies below half health (never bosses)
//   club     one explosive shot that knocks back and stuns
//   diamond  three volleys of cards that weaken and bleed
//   heart    cards bursting all round him that cleanse and heal (they never hurt anyone)
// Upgrades: Magic Replenishment (basic hits may bring a card back) and Staff Slam (a new ability on V).

const CARD_TRICKS = {
  spade: { label: 'SPADE SLASH', short: 'SLASH' },
  club: { label: 'CLUB SHOT', short: 'CLUB SHOT' },
  heart: { label: 'HEART BURST', short: 'HEARTS' },
  diamond: { label: 'DIAMOND VOLLEY', short: 'DIAMONDS' },
};

// where each deck floats round him while he picks (the direction he points in picks it)
const DECK_SPOTS = { spade: -Math.PI * 3 / 4, club: -Math.PI / 4, heart: Math.PI * 3 / 4, diamond: Math.PI / 4 };

/** A card's burst (visual only): a flash, a small ring and scraps of card flying off. */
function cardBurstFx(world, x, y, r, suit, big = false) {
  const { colors, rgb } = CARD_SUITS[suit];
  world.effects.add(big ? 0.45 : 0.25, (ctx, t) => {
    const e = 1 - (1 - t) ** 3;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PFX.glow(ctx, x, y, r * (0.6 + e * 0.5), rgb, 1.1 * (1 - t));
    PFX.disc(ctx, x, y, r * 0.35 * (1 - t), r * 0.35 * (1 - t), '#ffffff', 2);
    ctx.globalAlpha = 1 - t;
    PFX.ring(ctx, x, y, r * e, r * e * (big ? 0.7 : 1), colors[2], 2, { thick: t < 0.4 ? (big ? 3 : r > 40 ? 2 : 1) : 1 });
    ctx.restore();
  });
  world.effects.burst(x, y, { count: big ? 34 : r > 40 ? 12 : 7, colors: ['#fffaf0', colors[1], colors[2]], speed: big ? [80, 260] : [40, 130], life: [0.15, big ? 0.6 : 0.35], size: [2, big ? 4 : 3] });
}

/** A suit's pip drifting up from (x, y) and fading (visual only). */
function suitMote(world, x, y, suit, color) {
  const drift = vrand(-8, 8);
  world.effects.add(0.7, (ctx, t) => {
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    const px = Math.round(x + drift * t - 3);
    const py = Math.round(y - t * 26 - 3);
    ctx.fillStyle = color;
    CARD_SUITS[suit].pip.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'X') ctx.fillRect(px + i, py + j, 1, 1); }));
    ctx.restore();
  });
}

/** Whoever holds the Royal Flush (any hero): a gold crown over them, a turning crimson ring and cards circling. */
function drawRoyalFlush(ctx, p) {
  const a = Math.min(1, p.buffs.royal * 2);
  const t = p.animTime;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = 'lighter';
  PFX.glow(ctx, p.x, p.hy, 26, '230, 44, 62', 0.4 + Math.sin(t * 6) * 0.08);
  PFX.ring(ctx, p.x, p.y + 6, 20, 8, 'rgba(230, 60, 66, 0.95)', 2, { dash: [3, 2], spin: t * 2, thick: 2 });
  ctx.globalCompositeOperation = 'source-over';
  CARD_SUIT_IDS.forEach((suit, i) => {
    const k = t * 2.4 + (i * TAU) / 4;
    const img = Sprites.projectiles.cards[suit];
    ctx.globalAlpha = a * (Math.sin(k) > 0 ? 1 : 0.45);
    ctx.drawImage(img, Math.round(p.x + Math.cos(k) * 24 - img.width / 2), Math.round(p.y - 14 + Math.sin(k) * 8 - img.height / 2));
  });
  ctx.globalAlpha = a;
  const crown = Sprites.items.royalCrown;
  ctx.drawImage(crown, Math.round(p.x - crown.width / 2), Math.round(p.y - 70 + Math.sin(t * 3) * 2));
  ctx.restore();
}

class CardMaster extends Player {
  constructor(x, y) {
    super('cardmaster', x, y);
    const c = this.cfg;
    this.maxCooldowns = { primary: c.throw.cooldown, secondary: c.tricks.cooldown, e: c.select.cooldown, f: c.swap.cooldown, dodge: this.dodgeCooldown };
    this.icons = { primary: 'CARDS', secondary: '', e: 'TRICK', f: 'DECKS', q: 'R. FLUSH' };
    this.decks = ['spade', 'heart'];   // the two decks he brought
    this.held = 0;                     // which of them is in hand
    this.sinceAttack = 99;             // seconds since he last attacked (he can swap decks after a calm moment)
    this.sinceHurt = 99;
    this.choosingDecks = null;         // F pressed: { picked: [suits], t } (LMB picks, RMB / F cancels)
    this.choosingFlush = false;        // Q pressed with teammates up: LMB himself, RMB the ally at the cursor
    this.volleys = null;               // the diamond trick under way: { left, t }
    this.heartBursts = [];             // heart cards on their way out: { x, y, t }
    // what his hands are doing (looks only, see drawArms): { kind, t, dur, dir }, or null at rest
    this.staffAct = null;              // 'slash' | 'thrust' | 'slam'
    this.cardAct = null;               // 'throw' | 'scatter' | 'raise' | 'shuffle'
    this.posing = false;               // being drawn in play: the body without its arms, then the arms
    this.slamCooldown = 0;             // Staff Slam (the upgrade's V ability)
    this.showTrick();
  }

  /** The suit of the trick in hand. */
  get trick() { return this.decks[this.held]; }
  /** The other deck's suit (what E brings up). */
  get otherTrick() { return this.decks[1 - this.held]; }

  showTrick() {
    this.weapon = Sprites.weapons[`cardStaff_${this.trick}`];
    this.icons.secondary = CARD_TRICKS[this.trick].short;
  }

  /** Starts a hand's animation: which = 'staffAct' | 'cardAct'. dir: which way it sweeps. */
  act(which, kind, dur, dir = 1) { this[which] = { kind, dur, dir, t: 0 }; }

  /** The bots leave his decks alone (picking them needs someone to point). */
  get botSkips() { return ['f']; }

  // ---------- what the HUD asks ----------

  slotIcon(slot) {
    const I = Sprites.icons.cardmaster;
    return slot === 'secondary' ? I[this.trick] : slot === 'e' ? I[`next_${this.otherTrick}`] : null;
  }

  /** The HUD tooltip's entry in heroGuide: the trick in hand for RMB. */
  slotGuide(slot) { return slot === 'secondary' ? this.trick : slot; }

  /** F's slot counts down the calm he still needs before he can swap decks. */
  slotTimer(slot) {
    const left = slot === 'f' && !this.choosingDecks ? this.calmLeft : 0;
    return left > 0 ? { cd: left, max: this.cfg.swap.calm } : null;
  }

  slotHeld(slot) { return slot === 'f' ? !!this.choosingDecks : (slot === 'q' || slot === 'ult') && this.choosingFlush; }

  abilityCost(slot) {
    if (slot === 'secondary') return this.cfg.tricks.cost;
    return slot === 'q' && !this.choosingFlush ? this.cfg.ult.cost : 0;
  }

  /** Cards each slot always costs, shown over the PC's ability boxes. */
  cardCost(slot) { return { secondary: this.cfg.tricks.cost, q: this.cfg.ult.cost }[slot] || 0; }

  get extraSlots() {
    if (!Upgrades.has(this, 'staffSlam')) return [];
    const u = UPGRADE_BY_ID.staffSlam;
    return [{ after: 'f', key: Settings.label('v'), name: 'SLAM', cd: this.slamCooldown, max: u.cooldown, icon: Sprites.icons.cardmaster.slam, guide: 'slam', tip: [u.name, u.desc] }];
  }

  get passiveInfo() {
    const r = this.resource;
    const full = r.value >= r.max;
    return {
      name: 'CARD MAGIC', color: r.color, ready: full, maxPips: r.max, pips: Math.floor(r.value + 1e-6), bar: full ? 1 : r.value % 1,
      text: this.decks.map((d) => CARD_SUITS[d].name.toUpperCase()).join(' + '),
    };
  }

  // ---------- input ----------

  handleMouse(world) {
    const m = Input.mouse;
    if (this.choosingDecks) {
      if (m.rightPressed) this.closeDecks();
      else if (m.leftPressed) this.pickDeck(world);
      return;
    }
    if (this.choosingFlush) {
      if (m.leftPressed) this.royalFlush(world, this);
      else if (m.rightPressed) {
        const ally = this.allyAtCursor(world);
        if (ally) this.royalFlush(world, ally);
        else {   // nobody there: nothing is spent, and he can choose again
          world.effects.text(this.hx, this.hy - 40, 'NO ALLY THERE', { color: '#d8c8a0', size: 7 });
          Sound.play('denied');
        }
      }
      return;
    }
    if (Input.pressed('v') && Upgrades.has(this, 'staffSlam')) {
      if (this.slamCooldown > 0) Sound.play('denied');
      else this.staffSlam(world);
    }
    super.handleMouse(world);
  }

  castSlot(slot, world) {
    if (slot !== 'q') { super.castSlot(slot, world); return; }
    if (this.choosingFlush) { this.choosingFlush = false; Sound.play('uiClick'); return; }
    if (this.riding) { this.noUltRiding(world); return; }
    if (!this.ultReady) { Sound.play('denied'); return; }
    if (!this.canAfford('q')) { this.spend(this.cfg.ult.cost, world); return; }   // (refused; the charge is kept)
    this.choosingDecks = null;
    // nobody else up: it's for him
    if (world.heroes.length < 2) { this.royalFlush(world, this); return; }
    this.choosingFlush = true;
    Sound.play('aim');
  }

  // ---------- LMB: card throw ----------

  primary(world) {
    const c = this.cfg.throw;
    this.cooldowns.primary = c.cooldown;
    this.sinceAttack = 0;
    this.act('cardAct', 'throw', Math.min(0.42, c.cooldown / this.attackSpeed), this.cardAct?.dir === 1 ? -1 : 1);
    for (let i = 0; i < c.count; i++) {
      const a = this.aim + (i - (c.count - 1) / 2) * c.spreadDegrees * DEG;
      const suit = CARD_SUIT_IDS[(i + Math.floor(this.animTime * 3)) % 4];
      const { colors, rgb } = CARD_SUITS[suit];
      // the forge's Magic Gloves: the middle card (all of them at mythical) hits harder and bursts wider.
      // Rounded up, so every rarity is worth at least a point more than the last
      const boost = Forge.cardBoost(this, i, c.count);
      const hard = (dmg) => (boost ? Math.ceil(dmg * (1 + boost.damage)) : dmg);
      const burst = c.splashRadius * (1 + (boost?.radius || 0));
      world.playerProjectiles.push(new Projectile({
        x: this.pivotX + Math.cos(a) * 16, y: this.pivotY + Math.sin(a) * 16,
        vx: Math.cos(a) * c.speed, vy: Math.sin(a) * c.speed,
        radius: 7, damage: hard(c.damage), life: c.range / c.speed, knockback: c.knockback,
        sprite: Sprites.projectiles.cards[suit], scale: boost ? 1.4 : 1, spin: 18, glow: boost ? '255, 120, 70' : rgb, trail: colors.slice(1),
        // it goes off on an enemy or a wall, catching whoever is beside it; one that hits nothing just flutters out
        onHit: (p, w, hit) => {
          if (!hit && p.life <= 0) {
            w.effects.burst(p.x, p.y, { count: 3, colors: ['#fffaf0', colors[2]], speed: [10, 40], life: [0.15, 0.3] });
            return;
          }
          this.hitCircle(w, p.x, p.y, burst, hard(c.splash), { knockback: 40, sound: null, exclude: hit ? new Set([hit]) : null });
          cardBurstFx(w, p.x, p.y, burst, suit);
          Sound.play('cardPop', 0.05);
        },
      }));
    }
    Sound.play('cardThrow', 0.04);
  }

  // ---------- RMB: the trick in hand ----------

  secondary(world) {
    const c = this.cfg.tricks;
    if (!this.spend(c.cost, world)) return;
    this.cooldowns.secondary = c.cooldown;
    this.sinceAttack = 0;
    const suit = this.trick;
    world.effects.text(this.hx, this.hy - 40, CARD_TRICKS[suit].label, { color: CARD_SUITS[suit].colors[2], size: 8 });
    this[`${suit}Trick`](world);
  }

  /** Spades: the staff blazes with black and crimson magic and carves the air in front of him. */
  spadeTrick(world) {
    const c = this.cfg.tricks.spade;
    const range = c.range * Upgrades.reach(this);
    const arc = (c.arcDegrees * DEG) / 2;
    const x = this.pivotX;
    const y = this.pivotY;
    const aim = this.aim;
    const dir = this.facing;
    this.act('staffAct', 'slash', 0.44);
    for (const t of world.getTargets()) {
      const d = dist(x, y, t.hx, t.hy);
      const a = angleTo(x, y, t.hx, t.hy);
      if (d > range + t.radius) continue;
      if (d > t.radius + 14 && Math.abs(angleDiff(aim, a)) > arc) continue;   // (right up against him counts as in front)
      const boss = world.isBossTarget(t);
      const foe = boss && world.boss.maxHp > 0 ? world.boss : t;   // (the golem's health is in its parts)
      const low = !t.prop && foe.maxHp > 0 && foe.hp / foe.maxHp < c.executeBelow;
      const dealt = world.damageTarget(t, c.damage * (boss && low ? c.bossLowScale : 1), { angle: a, knockback: c.knockback, sound: 'crit' });
      // the execution: anything below half health but a boss (if the slash reached it at all)
      if (!low || boss || !dealt) continue;
      Endless.executeFx(this, t, world);
      world.effects.text(t.hx, t.hy - 38, 'EXECUTED', { color: '#ff5a5a', size: 9, life: 1 });
      Sound.play('execute', 0.1);
      if (!t.dead) {
        t.lastHitBy = this;
        t.takeDamage(t.hp + 1, world);
      }
    }
    const { colors } = CARD_SUITS.spade;
    world.effects.add(0.34, (ctx, t) => {
      const head = aim - dir * arc + dir * arc * 2 * Math.min(1, t * 2.4);
      const tail = aim - dir * arc + dir * arc * 2 * Math.max(0, t * 1.6 - 0.6);
      ctx.save();
      ctx.globalAlpha = 1 - t * t;
      // a black crescent with a burning crimson edge and a thin white-hot line along it
      PFX.slash(ctx, x, y, range + 4, tail, head, 32, [colors[1], '#6e121e', colors[0], colors[0]], 3, true);
      PFX.slash(ctx, x, y, range + 1, tail, head, 5, [colors[2], '#ff5a5a'], 2, true);
      ctx.restore();
    });
    for (let i = 0; i < 7; i++) {
      const a = aim + (i / 6 - 0.5) * arc * 2;
      suitMote(world, x + Math.cos(a) * range * 0.75, y + Math.sin(a) * range * 0.75, 'spade', colors[2]);
    }
    world.effects.burst(x + Math.cos(aim) * range * 0.6, y + Math.sin(aim) * range * 0.6, { count: 22, colors: [colors[1], '#ff5a5a', colors[0], colors[2]], speed: [80, 240], life: [0.2, 0.5], angle: aim, spread: arc });
    if (this === world.localPlayer) world.shake(6, 0.2);
    Sound.play('spadeSlash');
  }

  /** Clubs: one ball of black magic thrust off the staff; it blows up on whatever it meets (or at the end of its flight). */
  clubTrick(world) {
    const c = this.cfg.tricks.club;
    const a = this.aim;
    const { colors, rgb } = CARD_SUITS.club;
    this.act('staffAct', 'thrust', 0.42);
    world.playerProjectiles.push(new Projectile({
      x: this.pivotX + Math.cos(a) * 20, y: this.pivotY + Math.sin(a) * 20, vx: Math.cos(a) * c.speed, vy: Math.sin(a) * c.speed,
      radius: 11, damage: 0, life: c.range / c.speed, knockback: 0,
      sprite: Sprites.projectiles.clubOrb, spin: 7, glow: rgb, trail: colors.slice(1),
      onHit: (p, w) => {
        this.hitCircle(w, p.x, p.y, c.radius, c.damage, { knockback: c.knockback, stun: c.stun });
        cardBurstFx(w, p.x, p.y, c.radius, 'club', true);
        for (let i = 0; i < 6; i++) suitMote(w, p.x + vrand(-c.radius, c.radius) * 0.6, p.y + vrand(-c.radius, c.radius) * 0.4, 'club', colors[2]);
        w.effects.burst(p.x, p.y, { count: 16, colors: ['#ff5a5a', '#a01c2a', '#17141a'], speed: [90, 280], life: [0.25, 0.55], size: [2, 4] });
        w.effects.smoke(p.x, p.y, { count: 6, radius: c.radius * 0.4, life: 0.6, rise: 20, colors: ['#17141a', '#3c0a12', '#3d3540'] });
        w.shake(5, 0.2);
        Sound.play('clubBoom', 0.05);
      },
    }));
    world.effects.burst(this.tipX, this.tipY, { count: 12, colors: [colors[1], colors[2], '#ffffff'], speed: [60, 180], life: [0.15, 0.35], angle: a, spread: 0.8 });
    Sound.play('magic');
  }

  /** Diamonds: three volleys one after another, following his aim. */
  diamondTrick() { this.volleys = { left: this.cfg.tricks.diamond.volleys, t: 0 }; }

  diamondVolley(world) {
    const c = this.cfg.tricks.diamond;
    const { colors, rgb } = CARD_SUITS.diamond;
    this.act('cardAct', 'throw', this.volleys.left > 1 ? c.interval + 0.1 : 0.4, this.volleys.left % 2 ? 1 : -1);
    this.sinceAttack = 0;
    for (let i = 0; i < c.count; i++) {
      const a = this.aim + (i - (c.count - 1) / 2) * c.spreadDegrees * DEG;
      world.playerProjectiles.push(new Projectile({
        x: this.pivotX + Math.cos(a) * 16, y: this.pivotY + Math.sin(a) * 16,
        vx: Math.cos(a) * c.speed, vy: Math.sin(a) * c.speed,
        radius: 7, damage: c.damage, life: c.range / c.speed, knockback: 40,
        sprite: Sprites.projectiles.cards.diamond, spin: 22, glow: rgb, trail: colors.slice(1),
        onStrike: (p, w, t) => this.diamondHit(w, t),
      }));
    }
    Sound.play('cardVolley', 0.03);
  }

  /** A diamond card cut someone: weakened (like the Bard's screech) and bleeding. Landing more refreshes both. */
  diamondHit(world, t) {
    const c = this.cfg.tricks.diamond;
    if (t.prop || t.dead) return;
    if (!(t.weakenUntil > world.time)) world.effects.text(t.hx, t.hy - 34, 'WEAKENED', { color: '#ff9a8a', size: 7 });
    const until = world.time + c.weaken;
    t.weakenUntil = Math.max(t.weakenUntil || 0, until);
    if (world.isBossTarget(t)) world.boss.weakenUntil = Math.max(world.boss.weakenUntil || 0, until);
    const cut = world.dots.find((d) => d.target === t && d.diamond && d.source === this && !d.dead);
    if (cut) { cut.t = c.bleedTime; return; }
    world.addDot(t, c.bleedDps, c.bleedTime, '#ff5a6a', 'bleed');
    world.dots[world.dots.length - 1].diamond = true;
  }

  /** Hearts: healing cards thrown out all round him. They only ever help. */
  heartTrick(world) {
    const c = this.cfg.tricks.heart;
    const { x, y } = this;
    this.heartBursts.push({ x, y, t: 0 });
    this.act('cardAct', 'scatter', 0.6);
    const img = Sprites.projectiles.cards.heart;
    world.effects.add(c.flight, (ctx, t) => {
      const e = 1 - (1 - t) ** 2;
      ctx.save();
      for (const [cx, cy, a] of CardMaster.heartSpots(x, y, c.radius * e, t * 1.2)) {
        ctx.globalCompositeOperation = 'lighter';
        PFX.glow(ctx, cx, cy, 14, CARD_SUITS.heart.rgb, 0.7);
        ctx.globalCompositeOperation = 'source-over';
        drawRotated(ctx, img, cx, cy, img.width / 2, img.height / 2, a * 2 + t * 10);
      }
      ctx.restore();
    });
    Sound.play('cardVolley');
  }

  /** Where the heart trick's cards are, reaching `r` out from (x, y) and turned by `turn`: [x, y, angle] each. */
  static heartSpots(x, y, r, turn) {
    return Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * TAU + turn;
      const k = r * (i % 2 ? 0.9 : 0.55);
      return [x + Math.cos(a) * k, y - 12 + Math.sin(a) * k, a];
    });
  }

  updateHearts(dt, world) {
    const c = this.cfg.tricks.heart;
    for (const h of this.heartBursts) {
      h.t += dt;
      if (h.t < c.flight) continue;
      h.dead = true;
      const reached = (a) => a === this || dist(a.x, a.y, h.x, h.y) <= c.radius;
      for (const a of world.heroes) {
        if (!reached(a)) continue;
        a.cleanse();
        delete a.buffs.sickness;
        a.heal(c.heal, world);
        a.buffs.mend = a.buffMax.mend = CONFIG.buffs.mend.duration;   // (the slow part)
        for (let i = 0; i < 5; i++) healCross(world, a.x + vrand(-12, 12), a.y - vrand(4, 28));
        world.effects.burst(a.hx, a.hy, { count: 12, colors: ['#ff7a7a', '#fbf4e6', '#8cf0a0'], speed: [30, 110], life: [0.3, 0.6], up: 40 });
      }
      // hired followers can't hold the slow part: they get it all at once
      for (const m of mercenaries(world)) if (reached(m)) m.heal(c.heal + CONFIG.buffs.mend.perSecond * CONFIG.buffs.mend.duration, world);
      // the cards going off where they landed, and a wave of warm light over the floor
      CardMaster.heartSpots(h.x, h.y, c.radius, 1.2).forEach(([cx, cy], i) => {
        cardBurstFx(world, cx, cy, 24, 'heart');
        if (i % 2) suitMote(world, cx, cy - 4, 'heart', '#ff7a7a');
      });
      world.effects.add(0.5, (ctx, t) => {
        const e = 1 - (1 - t) ** 3;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - t;
        PFX.disc(ctx, h.x, h.y, c.radius * e, c.radius * e, 'rgba(220, 40, 56, 0.18)', 4);
        PFX.ring(ctx, h.x, h.y, c.radius * e, c.radius * e, '#ff5a5a', 2, { thick: 2 });
        ctx.restore();
      }, true);
      Sound.play('heartBurst');
    }
    removeDead(this.heartBursts);
  }

  // ---------- E: trick selection ----------

  abilityE(world) {
    if (this.choosingDecks) { Sound.play('denied'); return; }
    this.cooldowns.e = this.cfg.select.cooldown;
    this.held = 1 - this.held;
    this.showTrick();
    this.act('cardAct', 'shuffle', 0.32);
    const { name, colors } = CARD_SUITS[this.trick];
    suitMote(world, this.tipX, this.tipY - 4, this.trick, colors[2]);
    world.effects.burst(this.tipX, this.tipY, { count: 10, colors: colors.slice(1), speed: [30, 110], life: [0.2, 0.4] });
    world.effects.text(this.hx, this.hy - 34, name.toUpperCase(), { color: colors[2], size: 8 });
    Sound.play('cardFlip');
  }

  // ---------- F: swap decks ----------

  /** Seconds of calm (no attacking, no health lost) he still needs before he can swap decks. */
  get calmLeft() {
    if (this.lastWorld?.cheats?.noCooldowns) return 0;
    return Math.max(0, this.cfg.swap.calm - Math.min(this.sinceHurt, this.sinceAttack));
  }

  abilityF(world) {
    if (this.choosingDecks) { this.closeDecks(); return; }
    if (this.calmLeft > 0) {
      Sound.play('denied');
      world.effects.text(this.hx, this.hy - 34, `STAY OUT OF THE FIGHT ${this.calmLeft.toFixed(1)}S`, { color: '#d8c8a0', size: 7 });
      return;
    }
    this.choosingFlush = false;
    this.choosingDecks = { picked: [], t: 0 };
    Sound.play('cardFlip');
  }

  closeDecks() {
    this.choosingDecks = null;
    Sound.play('uiClick');
  }

  /** The deck he is pointing at: whichever floats nearest that way. */
  get pointedDeck() {
    const off = (s) => Math.abs(angleDiff(this.aim, DECK_SPOTS[s]));
    return CARD_SUIT_IDS.reduce((best, s) => (off(s) < off(best) ? s : best));
  }

  /** A click: takes the deck he points at (or puts it back); the second one taken closes the choice. */
  pickDeck(world) {
    const { picked } = this.choosingDecks;
    const suit = this.pointedDeck;
    const at = picked.indexOf(suit);
    if (at >= 0) { picked.splice(at, 1); Sound.play('uiClick'); return; }
    picked.push(suit);
    Sound.play('cardFlip');
    if (picked.length < 2) return;
    this.decks = picked;
    this.held = 0;
    this.showTrick();
    this.choosingDecks = null;
    this.act('cardAct', 'shuffle', 0.45);
    this.cooldowns.f = this.cfg.swap.cooldown;
    this.cooldowns.primary = Math.max(this.cooldowns.primary, 0.25);   // so the choosing click doesn't also throw
    world.effects.text(this.hx, this.hy - 36, picked.map((d) => CARD_SUITS[d].name.toUpperCase()).join(' + '), { color: '#ffe680', size: 8, life: 1.1 });
    for (const d of picked) world.effects.burst(this.hx, this.hy, { count: 12, colors: ['#fffaf0', ...CARD_SUITS[d].colors.slice(1)], speed: [50, 160], life: [0.3, 0.6], up: 30 });
    Sound.play('cardShuffle');
  }

  // ---------- Q: royal flush ----------

  /** The teammate nearest the cursor, or null if nobody is close to it. */
  allyAtCursor(world) {
    const m = this.cursor;
    let best = null;
    let bestD = this.cfg.ult.selectRadius;
    for (const a of world.heroes) {
      if (a === this) continue;
      const d = dist(m.x, m.y, a.hx, a.hy);
      if (d < bestD) { bestD = d; best = a; }
    }
    return best;
  }

  royalFlush(world, target) {
    this.choosingFlush = false;
    this.cooldowns.primary = Math.max(this.cooldowns.primary, 0.25);   // so the choosing click doesn't also throw
    if (!this.ultReady || !this.spend(this.cfg.ult.cost, world)) return;
    this.ult = 0;
    this.act('cardAct', 'raise', 0.8);
    target.buffs.royal = target.buffMax.royal = CONFIG.buffs.royal.duration;
    world.effects.text(target.hx, target.hy - 48, 'ROYAL FLUSH!', { color: '#ff5a5a', size: 10, life: 1.2 });
    world.effects.burst(target.hx, target.hy - 6, { count: 40, colors: ['#c01c2c', '#ff5a5a', '#fbf4e6', '#e0c47a'], speed: [60, 220], life: [0.4, 0.8], up: 60 });
    // his two cards fly over to them, and a pillar of crimson light goes up
    if (target !== this) {
      const from = { x: this.hx, y: this.hy };
      world.effects.add(0.3, (ctx, t) => {
        for (const side of [-1, 1]) {
          const img = Sprites.projectiles.cards[side < 0 ? 'heart' : 'spade'];
          const lift = Math.sin(t * Math.PI) * 26 * side;
          drawRotated(ctx, img, lerp(from.x, target.hx, t), lerp(from.y, target.hy, t) + lift, img.width / 2, img.height / 2, t * 12 * side);
        }
      });
    }
    const { x, y } = target;
    world.effects.add(0.7, (ctx, t) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 - t;
      PFX.beam(ctx, x, y + 6, -Math.PI / 2, 130, 30 * (1 - t * 0.5), ['#6e121e', '#d42a30', '#ffe0c8'], 2, false);
      PFX.ring(ctx, x, y + 6, 14 + t * 44, (14 + t * 44) * 0.45, '#ff5a5a', 2, { thick: 2 });
      ctx.restore();
    });
    if (this === world.localPlayer || target === world.localPlayer) world.shake(4, 0.2);
    Sound.play('royalFlush');
  }

  // ---------- upgrades ----------

  /** Magic Replenishment: a basic attack's hit may bring a magic card back, then it rests. */
  replenish(world) {
    const u = UPGRADE_BY_ID.magicReplenishment;
    const r = this.resource;
    if (r.value >= r.max || Upgrades.cd(this, u.id) > 0 || Math.random() >= u.chance) return;
    Upgrades.state(this).cd[u.id] = u.cooldown;
    this.gainResource(1);
    Upgrades.proc(this, world, u.id, '+1 CARD');
    Sound.play('cardFlip');
  }

  /** Staff Slam (V): the staff's butt into the floor; enemies are thrown back and everyone on his side is healed. */
  staffSlam(world) {
    const u = UPGRADE_BY_ID.staffSlam;
    this.slamCooldown = u.cooldown;
    this.act('staffAct', 'slam', 0.5);
    this.sinceAttack = 0;
    const { x, y } = this;
    for (const t of world.getTargets()) {
      if (dist(x, y, t.x, t.y) > u.radius + (t.radius || 0)) continue;
      world.damageTarget(t, u.damage, { angle: angleTo(x, y, t.x, t.y), knockback: u.knockback });
    }
    for (const a of [...world.heroes, ...mercenaries(world)]) {
      if (a !== this && dist(a.x, a.y, x, y) > u.radius) continue;
      a.heal(u.heal, world);
      for (let i = 0; i < 3; i++) healCross(world, a.x + vrand(-10, 10), a.y - vrand(4, 24));
    }
    Upgrades.state(this).flash.staffSlam = world.time;
    world.effects.add(0.45, (ctx, t) => {
      const e = 1 - (1 - t) ** 3;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.globalCompositeOperation = 'lighter';
      PFX.disc(ctx, x, y + 4, u.radius * e, u.radius * e * 0.6, 'rgba(200, 30, 46, 0.2)', 4);
      PFX.ring(ctx, x, y + 4, u.radius * e, u.radius * e * 0.6, '#e0303a', 2, { thick: 3 });
      PFX.ring(ctx, x, y + 4, u.radius * e * 0.7, u.radius * e * 0.42, '#fbf4e6', 2, { dash: [4, 3], spin: t * 3 });
      ctx.restore();
    }, true);
    world.effects.burst(x, y + 4, { count: 26, colors: ['#e0303a', '#fbf4e6', '#3d3540', '#8a8070'], speed: [70, 200], life: [0.25, 0.5], up: 40, gravity: 260 });
    if (this === world.localPlayer) world.shake(5, 0.2);
    Sound.play('staffSlam');
  }

  // ---------- update & drawing ----------

  updateAbility(dt, world) {
    this.world = world;   // for drawing
    this.sinceAttack += dt;
    for (const k of ['staffAct', 'cardAct']) if (this[k] && (this[k].t += dt) >= this[k].dur) this[k] = null;
    this.slamCooldown = world.cheats?.noCooldowns ? 0 : this.slamCooldown - dt * this.abilityHaste;
    if (this.choosingDecks) {
      this.choosingDecks.t += dt;
      if (this.sinceHurt < 0.1) this.closeDecks();   // back in the fight: the cards snap shut
    }
    if (this.volleys) {
      this.volleys.t -= dt;
      if (this.volleys.t <= 0) {
        this.diamondVolley(world);
        this.volleys.t = this.cfg.tricks.diamond.interval;
        if (--this.volleys.left <= 0) this.volleys = null;
      }
    }
    this.updateHearts(dt, world);
    // the staff's head sheds sparks in its suit's colour
    if (vrand(0, 1) < dt * 3) {
      world.effects.burst(this.tipX + vrand(-4, 4), this.tipY + vrand(-4, 4), { count: 1, colors: CARD_SUITS[this.trick].colors.slice(1), speed: [4, 16], life: [0.4, 0.7], up: 18, size: [1, 2] });
    }
  }

  // ---------- his two hands (looks only) ----------
  // Everything here is measured from his feet's anchor (x, y) facing right; drawArms mirrors it when he faces left.

  /** The staff: where the hand holds it { x, y }, its angle, and how far up the shaft the grip is. */
  staffPose() {
    const R = CARD_MASTER_ARMS;
    const lift = this.riding ? -8 : 0;
    const rest = { x: R.staffHand[0], y: R.staffHand[1] + this.bob + lift, a: R.staffAngle, grip: R.staffGrip };
    const act = this.staffAct;
    if (!act) return rest;
    const { t, dur, kind } = act;
    const la = this.localAim;
    let pose;
    let hold;   // seconds the move itself takes; the rest of `dur` brings the staff back to his side
    if (kind === 'slash') {
      // swept from over his shoulder right across the front
      const arc = (this.cfg.tricks.spade.arcDegrees * DEG) / 2;
      const a = la - arc + arc * 2 * (1 - (1 - Math.min(1, t / 0.16)) ** 2);
      pose = { x: 3 + Math.cos(a) * 11, y: -17 + Math.sin(a) * 9, a, grip: 9 };
      hold = 0.24;
    } else if (kind === 'thrust') {
      // levelled at the target, kicking back as the shot leaves
      const kick = t < 0.05 ? t / 0.05 : Math.max(0, 1 - (t - 0.05) / 0.14);
      pose = { x: 3 + Math.cos(la) * (14 - kick * 8), y: -17 + Math.sin(la) * (12 - kick * 6), a: la, grip: 13 };
      hold = 0.26;
    } else {
      // driven butt first into the floor in front of him
      const up = Math.max(0, 1 - t / 0.06);
      pose = { x: 13, y: -13 - up * 14, a: -Math.PI / 2, grip: 21 };
      hold = 0.3;
    }
    const k = clamp((t - hold) / (dur - hold), 0, 1);
    const e = k * k * (3 - 2 * k);
    return { x: lerp(pose.x, rest.x, e), y: lerp(pose.y, rest.y, e), a: pose.a + angleDiff(pose.a, rest.a) * e, grip: lerp(pose.grip, rest.grip, e) };
  }

  /** The card hand: where it is { x, y }, the fan's turn (0 = upright), its cards and how wide they're spread (0-1). */
  cardPose() {
    const la = this.localAim;
    const [hx, hy] = CARD_MASTER_ARMS.cardHand;
    const rest = { x: hx, y: hy + this.bob, rot: 0.3, n: 5, spread: 1 };   // (held still, whatever he aims at)
    const raised = { x: 11, y: -36 + this.bob, rot: 0.15, n: 5, spread: 1.3 };
    const act = this.cardAct;
    if (!act) return this.choosingDecks || this.choosingFlush ? raised : rest;
    const u = act.t / act.dur;
    const back = clamp((u - 0.45) / 0.55, 0, 1);   // the hand coming home, dealing itself new cards
    const e = back * back * (3 - 2 * back);
    const home = (x, y, rot) => ({ x: lerp(x, rest.x, e), y: lerp(y, rest.y, e), rot: lerp(rot, rest.rot, e), n: Math.floor(back * 5.99), spread: back });
    if (act.kind === 'throw') {
      // a flick of the wrist across the aim, empty-handed as the cards fly
      const a = la + act.dir * (-0.75 + 1.3 * (1 - (1 - Math.min(1, u / 0.35)) ** 2));
      return home(6 + Math.cos(a) * 17, -20 + Math.sin(a) * 15, a + Math.PI / 2);
    }
    if (act.kind === 'scatter') {
      // flung out in a great circle over his head
      const a = -Math.PI * 0.95 + Math.PI * 1.1 * (1 - (1 - Math.min(1, u / 0.45)) ** 2);
      return home(6 + Math.cos(a) * 16, -24 + Math.sin(a) * 17, a + Math.PI / 2);
    }
    if (act.kind === 'raise') {
      const k = Math.min(1, u / 0.15) * (1 - clamp((u - 0.75) / 0.25, 0, 1));
      return { x: lerp(rest.x, raised.x, k), y: lerp(rest.y, raised.y - 3, k), rot: lerp(rest.rot, 0, k), n: 5, spread: 1 + k * 0.5 };
    }
    // shuffle: the fan snaps shut, turns over and opens again
    const shut = Math.abs(u * 2 - 1);
    return { ...rest, y: rest.y - (1 - shut) * 5, rot: rest.rot + u * TAU, spread: shut };
  }

  /** Where the staff's head is in the world (its sparks, the Club trick's flash). */
  get tip() {
    const s = this.staffPose();
    const d = this.weapon.headX - s.grip;
    return { x: this.x + this.facing * (s.x + Math.cos(s.a) * d), y: this.y + s.y + Math.sin(s.a) * d };
  }
  get tipX() { return this.tip.x; }
  get tipY() { return this.tip.y; }

  /** In play the body is drawn without its arms (drawFrame adds them, posed); everything else gets the full frames. */
  currentFrame() {
    return this.posing ? this.bodyFrame(this.frames.body) : super.currentFrame();
  }

  drawWeapon() {}   // (drawArms holds it)

  /** The head of the staff. */
  get weaponSpot() {
    const s = this.staffPose();
    const d = this.weapon.headX - s.grip;
    return { x: s.x + Math.cos(s.a) * d, y: s.y + Math.sin(s.a) * d, a: 0 };
  }

  drawFrame(ctx, frame, anchor, alpha = 1, flip = this.facing < 0) {
    super.drawFrame(ctx, frame, anchor, alpha, flip);
    if (this.posing) this.drawArms(ctx, alpha);
  }

  /** The staff in one hand, the cards in the other, each where its move has got to. */
  drawArms(ctx, alpha) {
    const R = CARD_MASTER_ARMS;
    const b = this.bob;
    const white = this.flashTime > 0;
    const rect = (x, y, w, h, color) => {
      ctx.fillStyle = white && color !== OUTLINE ? '#ffffff' : color;
      ctx.fillRect(x, y, w, h);
    };
    const shoulder = ([x, y]) => [x, y + b];
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(this.x), Math.round(this.y));
    if (this.facing < 0) ctx.scale(-1, 1);

    const s = this.staffPose();
    if (this.staffAct) {
      // the head burns while the staff is working
      const d = this.weapon.headX - s.grip;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, s.x + Math.cos(s.a) * d, s.y + Math.sin(s.a) * d, 20, CARD_SUITS[this.trick].rgb, 1 - this.staffAct.t / this.staffAct.dur);
      ctx.restore();
    }
    drawRotated(ctx, this.weapon.img, s.x, s.y, Math.round(s.grip), this.weapon.pivotY, s.a);
    cardMasterArm(rect, shoulder(R.staffShoulder), [s.x, s.y], this.staffAct ? 1 : 2, true);
    cardMasterPauldron(rect, R.staffShoulder[0], R.staffShoulder[1] + b, true, true);

    const c = this.cardPose();
    const img = Sprites.projectiles.cards.held;
    for (let i = 0; i < c.n; i++) {
      const turn = c.rot + (i - (c.n - 1) / 2) * 0.3 * c.spread;
      drawRotated(ctx, img, c.x, c.y, img.width / 2, img.height + 1, turn);
    }
    // at rest the elbow tucks in under the fan, so the arm doesn't cover the cards
    cardMasterArm(rect, shoulder(R.cardShoulder), [c.x, c.y], this.cardAct || this.choosingDecks || this.choosingFlush ? -2 : 3, true);
    cardMasterPauldron(rect, R.cardShoulder[0] + 1, R.cardShoulder[1] + b, false, true);
    ctx.restore();
  }

  /** What RMB would reach, for the phone's held secondary button. */
  abilityPreview(slot) {
    if (slot !== 'secondary') return null;
    const c = this.cfg.tricks[this.trick];
    const rgb = CARD_SUITS[this.trick].rgb;
    if (this.trick === 'heart') return { circle: { x: this.x, y: this.y, r: c.radius, self: true }, rgb };
    if (this.trick === 'club') return { lane: { x: this.pivotX, y: this.pivotY, angle: this.aim, length: c.range, width: 24 }, rgb };
    const arc = this.trick === 'spade' ? c.arcDegrees : c.spreadDegrees * c.count;
    return { cone: { x: this.pivotX, y: this.pivotY, angle: this.aim, arc: arc * DEG, range: c.range }, rgb };
  }

  drawGroundExtras(ctx) {
    if (!this.choosingFlush || !this.world || !this.isLocal) return;
    const a = this.allyAtCursor(this.world);
    if (a) PFX.ring(ctx, a.x, a.y + 4, 22, 10, 'rgba(255, 211, 74, 0.9)', 2, { dash: [2, 2], spin: this.animTime * 3, thick: 2 });
  }

  /** The four decks floating round him while he picks two (everyone sees them; only his screen shows where he points). */
  drawExtras(ctx) {
    if (!this.choosingDecks) return;
    const open = Math.min(1, this.choosingDecks.t / 0.15);
    const hot = this.isLocal ? this.pointedDeck : null;
    ctx.save();
    for (const suit of CARD_SUIT_IDS) {
      const { name, rgb, colors } = CARD_SUITS[suit];
      const a = DECK_SPOTS[suit];
      const on = this.choosingDecks.picked.includes(suit);
      const s = suit === hot ? 2 : 1.5;
      const img = Sprites.cards[suit];
      const w = Math.round(img.width * s);
      const h = Math.round(img.height * s);
      const x = Math.round(this.x + Math.cos(a) * 66 * open - w / 2);
      const y = Math.round(this.y - 18 + Math.sin(a) * 62 * open + Math.sin(this.animTime * 3 + a) * 1.5 - h / 2);
      if (on || suit === hot) {
        ctx.globalCompositeOperation = 'lighter';
        PFX.glow(ctx, x + w / 2, y + h / 2, 34, rgb, on ? 1 : 0.6);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.globalAlpha = open * (on || suit === hot ? 1 : 0.8);
      ctx.drawImage(img, x, y, w, h);
      if (on) {
        ctx.strokeStyle = '#ffd34a';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
      }
      HUD.text(ctx, name.toUpperCase(), x + Math.round(w / 2), y + h + 4, { size: 6, align: 'center', color: on ? '#ffd34a' : colors[2] });
    }
    ctx.restore();
  }
}

// The Endless Dungeon's own upgrades and shop (see docs/endless-mode.md and CONFIG.endless):
//   - ENDLESS_RARITIES: Common, Uncommon, Rare, Super Rare, Legendary, Mythical (class cards). Legendary
//     and Mythical cards are one-time; the rest stack (each copy adds again, up to `max`).
//   - ENDLESS_UPGRADES: the card pool. A card's level is p.endlessLevels[id]. Cards marked `carry` are the
//     main game's upgrade of that id: their first copy also switches it on (p.upgradeLevels), so its own
//     hooks in Upgrades work; `icon` borrows a main-game upgrade's picture.
//   - Endless (below): the hooks the hero, the game and the run call, the break's shop (each hero's three
//     cards, buying, rerolling, prices) and the permanent flask (H).
// Everything that changes the game runs inside the shared simulation (cards are bought by commands, rolled
// with the seeded Math.random), so it stays in sync in multiplayer. Drawing uses the visual random.

const ENDLESS_RARITIES = {
  common: { name: 'Common', color: '#e8e2d4', weight: 40, price: 1 },
  uncommon: { name: 'Uncommon', color: '#6ae06a', weight: 28, price: 1.4 },
  rare: { name: 'Rare', color: '#5aa8ff', weight: 17, price: 2 },
  superRare: { name: 'Super Rare', color: '#c07aff', weight: 9, price: 3 },
  legendary: { name: 'Legendary', color: '#ffc83a', weight: 5, price: 4.5, oneTime: true },
  mythical: { name: 'Mythical', color: '#ff3a4a', weight: 1, price: 6, oneTime: true },
};
const RARITY_ORDER = ['common', 'uncommon', 'rare', 'superRare', 'legendary', 'mythical'];

// helpers for the cards' effects
const redoDodge = (p) => { p.maxCooldowns.dodge = Upgrades.has(p, 'burstDodging') ? Upgrades.burstCooldown(p) : p.dodgeCooldown; };

/**
 * The card pool. desc: what one copy does; more: what each extra copy adds (stacking cards); max: most
 * copies (one-time rarities are always 1). apply(p, n): runs as copy n is bought. needs(p): only offered
 * to heroes it can help. Effects without an apply live in the Endless hooks below.
 */
const ENDLESS_UPGRADES = [
  // ---------- common ----------
  { id: 'sharpenedEdge', name: 'Sharpened Edge', rarity: 'common', glyph: 'blade', desc: '+6% damage.', more: '+6% damage', apply(p) { p.upgradeDamage *= 1.06; } },
  { id: 'quickHands', name: 'Quick Hands', rarity: 'common', glyph: 'hands', desc: '+6% attack speed.', more: '+6% attack speed', apply(p) { p.attackSpeed *= 1.06; } },
  { id: 'ironSkin', name: 'Iron Skin', rarity: 'common', glyph: 'shield', desc: '+30 max HP.', more: '+30 max HP', apply(p) { p.maxHp += 30; p.hp += 30; } },
  { id: 'keenEye', name: 'Keen Eye', rarity: 'common', glyph: 'eye', max: 10, desc: '+3% crit chance.', more: '+3% crit chance', apply(p) { p.bonusCrit += 0.03; } },
  { id: 'quickFeet', name: 'Quick Feet', rarity: 'common', glyph: 'boot', max: 6, desc: '+5% move speed.', more: '+5% move speed', apply(p) { p.speed *= 1.05; } },
  { id: 'bountyHunter', name: 'Bounty Hunter', rarity: 'common', glyph: 'coin', max: 5, desc: '+1 coin for every enemy you defeat.', more: '+1 coin per kill' },
  { id: 'coinSiphon', carry: 'coinSiphon', rarity: 'common', max: 1, desc: 'Enemies you defeat have a 30% chance to drop 3-5 extra coins.' },
  { id: 'potionDosage', carry: 'potionDosage', rarity: 'common', max: 4, desc: 'Health potions and your flask heal 25% more.', more: '+25% healing' },
  { id: 'lifeLeech', carry: 'lifeLeech', rarity: 'common', max: 1, desc: 'Enemies you defeat are much more likely to drop a heart (+15%).' },
  { id: 'bouncy', carry: 'bouncy', rarity: 'common', max: 1, desc: 'Your projectiles bounce off walls up to 2 times.' },
  { id: 'longerReach', carry: 'longerReach', rarity: 'common', max: 1, desc: 'Melee attacks reach 25% further.' },
  { id: 'energyDrink', carry: 'energyDrink', rarity: 'common', max: 1, desc: 'Energy comes back 50% faster.', needs: (p) => p.resource?.name === 'ENERGY' },

  // ---------- uncommon ----------
  { id: 'brutalCrits', name: 'Brutal Crits', rarity: 'uncommon', glyph: 'skull', desc: '+20% crit damage.', more: '+20% crit damage', apply(p) { p.critDmgBonus = (p.critDmgBonus || 0) + 0.2; } },
  { id: 'vitalHeart', name: 'Vital Heart', icon: 'vitalHeart', rarity: 'uncommon', desc: '+100 max HP.', more: '+100 max HP', apply(p) { p.maxHp += 100; p.hp += 100; } },
  { id: 'fightingSpirit', name: 'Fighting Spirit', icon: 'fightingSpirit', rarity: 'uncommon', max: 4, desc: '+10% attack speed and +10% move speed.', more: '+10% attack speed, +5% move speed',
    apply(p, n) { p.attackSpeed *= 1.1; p.speed *= n === 1 ? 1.1 : 1.05; } },
  { id: 'focus', name: 'Focus', rarity: 'uncommon', glyph: 'hourglass', max: 5, desc: 'Ability cooldowns are 8% shorter.', more: '8% shorter', apply(p) { p.abilityHaste /= 0.92; } },
  { id: 'secondWind', name: 'Second Wind', rarity: 'uncommon', glyph: 'wind', max: 4, desc: 'Your dodge recharges 10% faster.', more: '10% faster',
    apply(p) { p.dodgeCut += (p.cfg.passive?.dodgeCooldown ?? CONFIG.player.dodge.cooldown) * 0.1; redoDodge(p); } },
  { id: 'firstStrike', name: 'First Strike', rarity: 'uncommon', glyph: 'star', max: 4, desc: 'Hits on enemies above 80% HP deal 40% more damage.', more: '+20% more' },
  { id: 'waveBreaker', name: 'Wave Breaker', rarity: 'uncommon', glyph: 'wave', max: 5, desc: 'Clearing a wave heals 4% of your max HP.', more: '+4%' },
  { id: 'revitalisingBlood', name: 'Revitalising Blood', icon: 'revitalisingBlood', rarity: 'uncommon', max: 4, desc: 'Regenerate 2 HP per second, even in battle.', more: '+2 HP per second', apply(p) { p.bonusRegen += 2; } },
  { id: 'thickHide', name: 'Thick Hide', rarity: 'uncommon', glyph: 'hide', max: 3, desc: 'Take 5% less damage.', more: '5% less' },
  { id: 'premiumMilk', name: 'Premium Milk', rarity: 'uncommon', glyph: 'milk', desc: 'Take 1% less damage.', more: '1% less' },
  { id: 'freeReroll', name: 'Free Reroll', icon: 'freeReroll', rarity: 'uncommon', max: 3, desc: 'Your first reroll at every break is free.', more: '+1 free reroll' },
  { id: 'strongerBuddies', carry: 'strongerBuddies', rarity: 'uncommon', max: 1, desc: 'Your pet has 60% more HP and is bigger.' },
  { id: 'totalLoyalty', carry: 'totalLoyalty', rarity: 'uncommon', max: 1, desc: 'Your pet attacks 50% faster and fights up close more eagerly.' },

  // ---------- rare ----------
  { id: 'radialBlast', name: 'Radial Blast', rarity: 'rare', glyph: 'blast', max: 5, desc: 'Every 10 hits, a small blue shockwave knocks back and hurts the enemies right around you (60 damage).', more: '1 fewer hit, +30 damage' },
  { id: 'revitalize', name: 'Revitalize', rarity: 'rare', glyph: 'leaf', max: 4, desc: 'Stand still for a second and a healing field grows under you: 2% of your max HP per second while you stay in it.', more: '+1% per second, bigger field' },
  { id: 'teslaArmour', carry: 'teslaArmour', rarity: 'rare', max: 1, desc: '+25 max HP. When you\'re hit, a static shock zaps whoever hit you: stunned for 1 second, even bosses. 10s cooldown.' },
  { id: 'lastHurrah', carry: 'lastHurrah', rarity: 'rare', max: 1, desc: 'Enemies you kill have a 25% chance to blow up a moment later, hurting the enemies around them.' },
  { id: 'adrenalineRush', carry: 'adrenalineRush', rarity: 'rare', max: 1, desc: 'Taking damage gives you 40% faster attacks for 4 seconds. 7s cooldown.' },
  { id: 'blazeborn', carry: 'blazeborn', rarity: 'rare', max: 1, desc: 'Immune to burning. Your fire attacks deal 30% more damage.' },
  { id: 'heartOfFrost', carry: 'heartOfFrost', rarity: 'rare', max: 1, desc: 'Immune to chills and freezing. Freezes you cause last 50% longer.' },
  { id: 'piercingCrit', carry: 'piercingCrit', rarity: 'rare', max: 1, desc: 'Critical projectiles pierce through up to 5 enemies.' },
  { id: 'beatdown', carry: 'beatdown', rarity: 'rare', max: 1, desc: 'Each melee basic attack that lands adds a stack (up to 20): +2% melee damage per stack.' },
  { id: 'discountCards', carry: 'discountCards', rarity: 'rare', max: 3, desc: 'Upgrades, rerolls and potions cost you 10% less.', more: '10% less' },
  { id: 'backpack', carry: 'backpack', rarity: 'rare', max: 1, desc: 'Your bag holds 2 more potions (7 slots).' },

  // ---------- super rare ----------
  { id: 'glassCannon', name: 'Glass Cannon', rarity: 'superRare', glyph: 'glass', max: 3, desc: '+25% damage, but you take 15% more damage.', more: 'the same again', apply(p) { p.upgradeDamage *= 1.25; } },
  { id: 'executionersMark', name: 'Executioner\'s Mark', rarity: 'superRare', glyph: 'axe', max: 4, desc: 'Hitting an enemy (not a boss) below 12% HP kills it outright.', more: '+4% threshold' },
  { id: 'vampireFang', name: 'Vampire Fang', rarity: 'superRare', glyph: 'fang', max: 3, desc: 'Heal 2% of the damage you deal (at most 10 HP per second).', more: '+2%' },
  { id: 'deadlyPrecision', carry: 'deadlyPrecision', rarity: 'superRare', max: 1, desc: 'While standing still, your crit chance and crit damage are doubled.' },
  { id: 'burstDodging', carry: 'burstDodging', rarity: 'superRare', max: 1, desc: '2 dodges in a row, but each takes 60% longer to come back.' },

  // ---------- legendary (one-time) ----------
  { id: 'phoenixFeather', name: 'Phoenix Feather', rarity: 'legendary', glyph: 'feather', desc: 'Once per stage, a hit that would kill you leaves you at 30% HP instead.' },
  { id: 'thunderGod', name: 'Thunder God', rarity: 'legendary', glyph: 'bolt', desc: 'Every 3 seconds, lightning strikes the nearest enemy for 150 damage (grows with your damage).' },
  { id: 'berserkersPact', name: 'Berserker\'s Pact', rarity: 'legendary', glyph: 'rage', desc: 'Below 40% HP: +50% damage and +50% attack speed.' },
  { id: 'timeSlip', name: 'Time Slip', rarity: 'legendary', glyph: 'clock', desc: 'Every dodge takes 2 seconds off your ability cooldowns.' },
  { id: 'solarShield', name: 'Solar Shield', rarity: 'legendary', glyph: 'sun', desc: 'Taking a hit releases a wave of solar fire: 80 damage to every enemy around you, setting them all on fire. 10s cooldown.' },
  { id: 'dragonsBreath', name: 'Dragon\'s Breath', rarity: 'legendary', glyph: 'dragon', desc: 'Every 3 seconds you breathe a fan of flames ahead of you, burning and damaging every enemy in it.' },
  { id: 'gambling', name: 'Gambling', rarity: 'legendary', glyph: 'seven', desc: 'A slot machine spins every 10 seconds of fighting (each kill takes 0.5s off the wait). 777: 30 seconds of overpowering buffs. Every 25 kills improves your luck, until you hit it. Careful: it might flip you off.' },
  { id: 'midasTouch', name: 'Midas Touch', rarity: 'legendary', glyph: 'crown', desc: '+50% coins from everything, and rerolls cost half.' },
];
for (const u of ENDLESS_UPGRADES) {
  const main = u.carry && UPGRADE_BY_ID[u.carry];
  if (main) u.name = u.name || main.name;
  u.color = ENDLESS_RARITIES[u.rarity].color;
  if (ENDLESS_RARITIES[u.rarity].oneTime) u.max = 1;
}
const ENDLESS_BY_ID = Object.fromEntries(ENDLESS_UPGRADES.map((u) => [u.id, u]));

const Endless = {
  level(p, id) { return p?.endlessLevels?.[id] || 0; },
  /** Every hero, whatever mode: the endless state they carry (flask, counters). */
  state(p) { return p.endless || (p.endless = { flask: 0, hits: 0, vampT: 0, vampBudget: 0, phoenix: 0, thunder: 0, nova: 0, breath: 0, field: 0, coinRest: 0, kills: 0, luck: 0, spins: [], jackpot: 0 }); },

  // ---------- cards ----------

  /** Copies of a card this hero can still take (0: maxed, or not for them). */
  canTake(p, u) {
    if (u.hero && u.hero !== p.classId) return false;
    if (u.needs && !u.needs(p)) return false;
    return this.level(p, u.id) < (u.max || Infinity);
  },

  /** A card is bought: one more copy, its effect applied (the main game's upgrade switched on with the first copy). */
  grant(p, u) {
    p.endlessLevels = p.endlessLevels || {};
    const n = (p.endlessLevels[u.id] || 0) + 1;
    p.endlessLevels[u.id] = n;
    if (u.carry && n === 1 && !p.upgradeLevels[u.carry]) {
      p.upgradeLevels[u.carry] = 1;
      UPGRADE_BY_ID[u.carry].apply?.(p);
    }
    u.apply?.(p, n);
  },

  /** The rarity weights at this stage: every stage moves some of Common's weight up to the rarer cards. */
  rarityWeights(run) {
    const S = CONFIG.endless.shop.rarityShift;
    const k = Math.max(0, run.endless.stage - 1);
    const w = Object.fromEntries(RARITY_ORDER.map((r) => [r, ENDLESS_RARITIES[r].weight]));
    let moved = 0;
    for (const [r, per] of Object.entries(S.per)) {
      const add = Math.min(per * k, S.cap[r] ?? Infinity);
      w[r] += add;
      moved += add;
    }
    w.common = Math.max(S.commonMin, w.common - moved);
    return w;
  },

  /** One new card for a hero's table: a rarity by weight, then a card of it they can take (not already on the table). */
  rollCard(run, p, exclude = []) {
    const weights = this.rarityWeights(run);
    const open = (r) => ENDLESS_UPGRADES.filter((u) => u.rarity === r && this.canTake(p, u) && !exclude.includes(u.id));
    let roll = Math.random() * RARITY_ORDER.reduce((s, r) => s + weights[r], 0);
    let rarity = RARITY_ORDER[0];
    for (const r of RARITY_ORDER) if ((roll -= weights[r]) < 0) { rarity = r; break; }
    // nothing of that rarity left for this hero (or none made yet): the nearest rarity below it, then above
    const i = RARITY_ORDER.indexOf(rarity);
    const tries = [...RARITY_ORDER.slice(0, i + 1).reverse(), ...RARITY_ORDER.slice(i + 1)];
    for (const r of tries) {
      const list = open(r);
      if (list.length) return choose(list).id;
    }
    return null;
  },

  /** A hero's table at this break: { slots: [3 card ids or null], rerolls }. */
  table(run, p) {
    const key = p.netId || 'solo';
    run.endlessShop = run.endlessShop || {};
    return run.endlessShop[key] || (run.endlessShop[key] = this.newTable(run, p));
  },

  /**
   * A fresh table of three cards. keep: the table it replaces (a reroll, or the last break's): its bound
   * cards stay where they are (still bound), as long as the hero can still take them; the rest are new.
   */
  newTable(run, p, keep = null) {
    const locked = [false, false, false];
    const slots = [null, null, null];
    if (keep) {
      for (let i = 0; i < 3; i++) {
        const id = keep.slots[i];
        if (keep.locked?.[i] && id && ENDLESS_BY_ID[id] && this.canTake(p, ENDLESS_BY_ID[id])) { slots[i] = id; locked[i] = true; }
      }
    }
    for (let i = 0; i < 3; i++) if (!slots[i]) slots[i] = this.rollCard(run, p, slots.filter(Boolean));
    return { slots, locked, rerolls: 0 };
  },

  /** A break begins: the shop arrives with fresh tables for everyone (keeping their bound cards) and a fresh shelf of potions. */
  openShop(run) {
    const old = run.endlessShop || {};
    run.endlessShop = {};
    for (const p of run.world.players) {
      const key = p.netId || 'solo';
      run.endlessShop[key] = this.newTable(run, p, old[key]);
    }
    run.potionStock = rollPotionStock();
  },

  /** Binds the card in slot i to the table (or unbinds it): a bound card stays through rerolls and breaks until it's bought or unbound. */
  bind(run, p, i) {
    const t = this.table(run, p);
    if (!(run.endless.breakLeft > 0) || !t.slots[i]) return;
    t.locked = t.locked || [false, false, false];
    t.locked[i] = !t.locked[i];
    run.world.events.onPurchase?.(p, t.locked[i] ? 'bind' : 'unbind', true);
  },

  /** Stage price: every price here goes up by stageStep with each stage (the same all through a stage). */
  stageScale(run) { return 1 + CONFIG.endless.shop.stageStep * (run.endless.stage - 1); },

  price(run, p, u, full = false) {
    const S = CONFIG.endless.shop;
    return Math.round(S.base * ENDLESS_RARITIES[u.rarity].price * this.stageScale(run) * (full ? 1 : Upgrades.priceScale(p)));
  },

  rerollPrice(run, p, full = false) {
    const R = CONFIG.endless.shop.reroll;
    const t = this.table(run, p);
    if (!full && t.rerolls < this.level(p, 'freeReroll')) return 0;
    const half = this.level(p, 'midasTouch') && !full ? 0.5 : 1;
    return Math.round((R.base + R.step * t.rerolls) * this.stageScale(run) * half * (full ? 1 : Upgrades.priceScale(p)));
  },

  /** Buys the card in slot i (still `id`): its copy goes on, and a new card takes its place. */
  buy(run, p, i, id) {
    const t = this.table(run, p);
    const u = ENDLESS_BY_ID[id];
    const ok = !!u && t.slots[i] === id && run.endless.breakLeft > 0 && this.canTake(p, u) && p.coins >= this.price(run, p, u);
    if (ok) {
      p.coins -= this.price(run, p, u);
      this.grant(p, u);
      t.slots[i] = this.rollCard(run, p, t.slots.filter((s, k) => k !== i));
      if (t.locked) t.locked[i] = false;   // (bought: the binding is spent)
    }
    run.world.events.onPurchase?.(p, ok ? `endless:${i}` : 'endless', ok);
  },

  reroll(run, p) {
    const t = this.table(run, p);
    const price = this.rerollPrice(run, p);
    const free = t.slots.some((id, i) => !t.locked?.[i]);
    const ok = run.endless.breakLeft > 0 && p.coins >= price && free;
    if (ok) {
      p.coins -= price;
      t.rerolls++;
      const fresh = this.newTable(run, p, t);   // (bound cards stay put)
      t.slots = fresh.slots;
      t.locked = fresh.locked;
    }
    run.world.events.onPurchase?.(p, 'reroll', ok);
  },

  /** Total damage taken off by Thick Hide and Premium Milk, capped (CONFIG.endless.maxReduction). */
  reduction(p) {
    return Math.min(CONFIG.endless.maxReduction, 0.05 * this.level(p, 'thickHide') + 0.01 * this.level(p, 'premiumMilk'));
  },

  /** Every card a hero owns, rarest first (then by name): [{ u, n }] (n: copies). */
  owned(p) {
    const order = (u) => RARITY_ORDER.indexOf(u.rarity);   // (higher: rarer)
    return Object.entries(p?.endlessLevels || {})
      .filter(([id, n]) => n > 0 && ENDLESS_BY_ID[id])
      .map(([id, n]) => ({ u: ENDLESS_BY_ID[id], n }))
      .sort((a, b) => order(b.u) - order(a.u) || a.u.name.localeCompare(b.u.name));
  },

  /** The 20x20 picture of a card (for canvas drawing: the scoreboard). */
  iconOf(u) {
    const borrowed = u.carry || u.icon;
    return (borrowed && Sprites.upgrades[borrowed]) || endlessGlyph(u);
  },

  // ---------- hooks ----------

  /** A hit on a hero, before it lands: Glass Cannon makes it hurt more, then Thick Hide / Premium Milk take some off. */
  incoming(p, amount) {
    if (!p.endlessLevels) return amount;
    return amount * 1.15 ** this.level(p, 'glassCannon') * (1 - this.reduction(p));
  },

  /** A hit that would have killed: Phoenix Feather (once per stage) leaves them at 30% instead. True if it saved them. */
  cheatDeath(p, world) {
    if (!this.level(p, 'phoenixFeather')) return false;
    const s = this.state(p);
    if (s.phoenix >= 1) return false;
    s.phoenix++;
    p.hp = Math.max(1, Math.round(p.maxHp * 0.3));
    p.invulnerable = 1.5;
    world.effects.text(p.hx, p.hy - 46, 'PHOENIX FEATHER!', { color: '#ffc83a', size: 9, life: 1.4 });
    // reborn in fire: a column of flame, and two great wings of it sweeping up and out
    const { x, y } = p;
    world.effects.add(1, (ctx, k) => {
      const f = 1 - k;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const col = ctx.createLinearGradient(0, y - 150, 0, y);
      col.addColorStop(0, 'rgba(255, 120, 30, 0)');
      col.addColorStop(0.5, `rgba(255, 170, 50, ${0.5 * f})`);
      col.addColorStop(1, `rgba(255, 240, 180, ${0.8 * f})`);
      ctx.fillStyle = col;
      const w = 26 * (0.6 + k);
      ctx.fillRect(x - w / 2, y - 150, w, 150);
      for (const side of [-1, 1]) {
        for (const [sc, c] of [[1, `rgba(255, 90, 20, ${0.55 * f})`], [0.7, `rgba(255, 180, 50, ${0.7 * f})`], [0.4, `rgba(255, 245, 200, ${0.8 * f})`]]) {
          const spread = (40 + 50 * Math.min(1, k * 2)) * sc;
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(x, y - 24);
          ctx.quadraticCurveTo(x + side * spread * 0.6, y - 70 * sc, x + side * spread, y - 90 * sc);
          ctx.quadraticCurveTo(x + side * spread * 0.8, y - 50 * sc, x + side * spread * 1.05, y - 30 * sc);
          ctx.quadraticCurveTo(x + side * spread * 0.5, y - 30, x, y - 14);
          ctx.closePath();
          ctx.fill();
        }
      }
      PFX.ring(ctx, x, y + 2, 20 + 70 * k, (20 + 70 * k) * 0.55, `rgba(255, 200, 80, ${f})`, 2, { thick: 2 });
      ctx.restore();
    });
    if (p === world.localPlayer) world.shake(5, 0.3);
    world.effects.burst(p.hx, p.hy, { count: 40, colors: ['#ff6a1e', '#ffc83a', '#fff2a0', '#ffffff'], speed: [80, 240], life: [0.4, 0.9], up: 60 });
    Sound.play('magic');
    return true;
  },

  /** A hit got through: Solar Shield's wave of fire, burning everything around the hero. */
  afterHurt(p, world) {
    if (!this.level(p, 'solarShield') || p.dead) return;
    const s = this.state(p);
    if (s.nova > 0) return;
    s.nova = 10;
    this.shockwave(p, world, 80, 300, 220, ['#ffb02e', '#ff6a1e', '#fff2a0'], 'SOLAR SHIELD!', { burn: [24, 4], fx: false });
    this.solarWave(p, world, 300);
  },

  /**
   * Solar Shield's look: a white-hot flash, then a ring of fire rolling out over the floor - a band of
   * flame licking up all round its edge, a scorched glow behind it - with embers flung out and smoke left.
   */
  solarWave(p, world, radius) {
    const { x, y } = p;
    const n = 64;
    const tongues = Array.from({ length: n }, (_, i) => ({ a: (i / n) * TAU + vrand(-0.04, 0.04), h: vrand(18, 42), w: vrand(6, 11), ph: vrand(0, TAU), lag: vrand(0, 1) < 0.35 ? vrand(0.8, 0.9) : 1 }));
    const puffs = Array.from({ length: 10 }, (_, i) => ({ a: (i / 10) * TAU + vrand(-0.2, 0.2), at: vrand(0.5, 0.8), done: false }));
    world.effects.add(0.75, (ctx, t) => {
      const e = 1 - (1 - t) ** 2.4;
      const r = radius * e;
      // smoke left behind where the ring has rolled through (visual only: spawned from the drawing)
      for (const f of puffs) {
        if (f.done || e < f.at) continue;
        f.done = true;
        world.effects.smoke(x + Math.cos(f.a) * radius * f.at, y + Math.sin(f.a) * radius * f.at * 0.55, { count: 3, radius: 14, life: 0.8, rise: 30, colors: ['#3a1a10', '#5a2a14', '#2a1a14'] });
      }
      const fade = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // the scorched glow the ring leaves behind it, and the band of fire at its edge
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.55);
      const g = ctx.createRadialGradient(0, 0, Math.max(1, r * 0.35), 0, 0, Math.max(2, r));
      g.addColorStop(0, 'rgba(160, 20, 0, 0)');
      g.addColorStop(0.55, `rgba(170, 30, 0, ${0.12 * fade})`);
      g.addColorStop(0.8, `rgba(230, 60, 10, ${0.35 * fade})`);
      g.addColorStop(0.93, `rgba(255, 120, 20, ${0.55 * fade})`);
      g.addColorStop(0.985, `rgba(255, 210, 90, ${0.7 * fade})`);
      g.addColorStop(1, 'rgba(255, 120, 30, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, r), 0, TAU);
      ctx.fill();
      ctx.restore();
      // tongues of flame licking up all round the edge (fire rises: they point up whichever side they're on)
      for (const f of tongues) {
        const fx = x + Math.cos(f.a) * r * f.lag;
        const fy = y + Math.sin(f.a) * r * 0.55 * f.lag;
        const flick = 0.75 + Math.sin(t * 40 + f.ph) * 0.25;
        const h = f.h * flick * (0.6 + 0.4 * fade) * Math.min(1, e * 3);
        for (const [k, col] of [[1, `rgba(200, 30, 10, ${0.75 * fade})`], [0.78, `rgba(255, 90, 20, ${0.85 * fade})`], [0.5, `rgba(255, 180, 40, ${0.9 * fade})`], [0.22, `rgba(255, 250, 210, ${fade})`]]) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(fx - f.w * k, fy);
          ctx.quadraticCurveTo(fx - f.w * k * 0.4, fy - h * k * 0.6, fx + Math.sin(t * 30 + f.ph) * 2, fy - h * k);
          ctx.quadraticCurveTo(fx + f.w * k * 0.4, fy - h * k * 0.6, fx + f.w * k, fy);
          ctx.closePath();
          ctx.fill();
        }
      }
      // the white-hot flash it bursts out of
      if (t < 0.3) PFX.glow(ctx, x, y - 14, 90 * (1 - t / 0.3) + 20, '255, 170, 60', 1 - t / 0.3);
      ctx.restore();
      // embers rising off the ring as it rolls
      if (vrand(0, 1) < 0.9 && fade > 0.2) {
        const a = vrand(0, TAU);
        world.effects.burst(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55, { count: 2, colors: ['#ff4a1e', '#ffc83a', '#fff2a0'], speed: [20, 60], life: [0.3, 0.7], up: 70, size: [1, 2] });
      }
    });
    // embers flung outwards, and a fireball at the hero
    world.effects.burst(p.hx, p.hy, { count: 40, colors: ['#ff4a1e', '#ff8a1e', '#ffc83a', '#fff2a0'], speed: [180, 460], life: [0.35, 0.8], up: 30 });
    world.effects.burst(p.hx, p.hy, { count: 20, colors: ['#ffffff', '#fff2a0', '#ffc83a'], speed: [40, 140], life: [0.2, 0.45], up: 60 });
    if (p === world.localPlayer) world.shake(6, 0.3);
    Sound.play('fireImpact');
    Sound.play('dragonBreath', 0.2);
  },

  /** Sets a target burning (this hero's flames: refreshed, never stacked). */
  burn(p, t, world, dps, time) {
    if (t.dead) return;
    const d = world.dots.find((x) => x.target === t && x.kind === 'burn' && x.source === p && !x.dead);
    if (d) { d.t = Math.max(d.t, time); d.dps = Math.max(d.dps, dps); return; }
    world.addDot(t, dps, time, '#ff8a1e', 'burn');
    world.dots[world.dots.length - 1].source = p;
  },

  /** A dodge: Time Slip takes time off the ability cooldowns. */
  onDodge(p) {
    if (!this.level(p, 'timeSlip')) return;
    for (const k of ['secondary', 'e', 'f']) p.cooldowns[k] = Math.max(0, (p.cooldowns[k] || 0) - 2);
  },

  /** On top of a hero's other damage multipliers, against this target: First Strike, Berserker's Pact. */
  damageScale(src, target) {
    if (!src?.endlessLevels) return 1;
    let k = 1;
    const fs = this.level(src, 'firstStrike');
    if (fs && target.maxHp > 0 && target.hp / target.maxHp > 0.8) k *= 1.4 + 0.2 * (fs - 1);
    if (this.level(src, 'berserkersPact') && src.hp < src.maxHp * 0.4) k *= 1.5;
    if (this.jackpotOn(src)) k *= 1 + CONFIG.endless.gambling.buff;
    return k;
  },

  /** Attack speed on top (Berserker's Pact, below 40% hp). */
  attackScale(p) { return this.level(p, 'berserkersPact') && p.hp < p.maxHp * 0.4 ? 1.5 : 1; },

  /** A hero's hit landed: Executioner's Mark, Vampire Fang, Radial Blast's count. */
  onDealt(src, target, dmg, world) {
    if (!src?.endlessLevels || target.prop) return;
    const s = this.state(src);
    const ex = this.level(src, 'executionersMark');
    if (ex && !target.dead && target.hp > 0 && target.maxHp > 0 && !world.isBossTarget(target) && target.hp / target.maxHp < 0.12 + 0.04 * (ex - 1)) {
      target.lastHitBy = src;
      this.executeFx(src, target, world);   // (before the kill: it takes a picture of the body)
      target.takeDamage(target.hp + 1, world);
    }
    const vf = this.level(src, 'vampireFang');
    if (vf && s.vampBudget > 0) {
      const heal = Math.min(s.vampBudget, dmg * 0.02 * vf);
      s.vampBudget -= heal;
      if (heal >= 0.5) src.heal(heal, world, true);
    }
    const rb = this.level(src, 'radialBlast');
    if (rb && !this.blasting && ++s.hits >= Math.max(5, 10 - (rb - 1))) {
      s.hits = 0;
      this.shockwave(src, world, 60 + 30 * (rb - 1), 72, 240, ['#3a8aff', '#9ad0ff', '#e6f6ff']);
    }
  },

  /**
   * Executioner's Mark's kill: a red blade-slash streaks across the enemy, its body flashes white and red,
   * then falls apart in two halves along the cut while red sparks spray off it. Visual only (the visual random).
   */
  executeFx(src, target, world) {
    const frame = target.currentFrame?.();
    const body = frame?.img && { img: frame.img, flash: frame.flash, red: frame.flash && redSilhouette(frame.flash), ax: target.anchor?.x ?? 0, ay: target.anchor?.y ?? 0, flip: target.facing < 0, x: target.x, y: target.y };
    const cx = target.hx;
    const cy = target.hy;
    const ang = -0.75 + vrand(-0.25, 0.25);   // top-left to bottom-right, a little different each time
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const len = Math.max(96, (target.radius || 14) * 6);
    const draw = (ctx, ox, oy, a = 1) => drawSprite(ctx, body.img, body.x + ox, body.y + oy, body.ax, body.ay, body.flip, a);
    world.effects.add(0.75, (ctx, t) => {
      ctx.save();
      // the body: hit (0-0.12), flashing white and red (to 0.3), then cut in two halves sliding apart and falling
      if (body) {
        if (t < 0.3) {
          draw(ctx, 0, 0);
          const sil = Math.floor(t / 0.045) % 2 ? body.red : body.flash;
          if (sil) drawSprite(ctx, sil, body.x, body.y, body.ax, body.ay, body.flip, t < 0.12 ? 0.9 : 1);
        } else {
          const u = (t - 0.3) / 0.7;
          for (const side of [-1, 1]) {
            const nx = -dy * side;
            const ny = dx * side;
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(cx + dx * 400, cy + dy * 400);
            ctx.lineTo(cx - dx * 400, cy - dy * 400);
            ctx.lineTo(cx - dx * 400 + nx * 400, cy - dy * 400 + ny * 400);
            ctx.lineTo(cx + dx * 400 + nx * 400, cy + dy * 400 + ny * 400);
            ctx.closePath();
            ctx.clip();
            const slide = 3 + u * 16;
            const ox = nx * slide + dx * side * u * 6;
            const oy = ny * slide + u * u * 26;
            draw(ctx, ox, oy, 1 - u);
            if (body.red) drawSprite(ctx, body.red, body.x + ox, body.y + oy, body.ax, body.ay, body.flip, (1 - u) * 0.5);
            ctx.restore();
          }
        }
      }
      // the slash: a blade-shaped streak (thick in the middle, tapering to points) drawn across in a blink,
      // a red glow round a white-hot core, a burst of red light and a ring where it cut, lingering as it fades
      const grow = Math.min(1, t / 0.08);
      const fade = t < 0.22 ? 1 : Math.max(0, 1 - (t - 0.22) / 0.45);
      if (fade > 0) {
        const x0 = cx - dx * len / 2;
        const y0 = cy - dy * len / 2;
        const l = len * grow;
        const blade = (w) => {
          const mx = x0 + dx * l * 0.55;
          const my = y0 + dy * l * 0.55;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(mx - dy * w, my + dx * w, x0 + dx * l, y0 + dy * l);
          ctx.quadraticCurveTo(mx + dy * w, my - dx * w, x0, y0);
          ctx.closePath();
          ctx.fill();
        };
        ctx.globalCompositeOperation = 'lighter';
        const pop = t < 0.1 ? 1.35 : 1;
        if (t < 0.22) PFX.glow(ctx, cx, cy, (70 + 20 * (1 - t / 0.22)) * pop, '255, 30, 40', 0.9 * (1 - t / 0.22));
        for (const [w, col] of [[16, `rgba(255, 20, 30, ${0.45 * fade})`], [9, `rgba(255, 50, 50, ${0.9 * fade})`], [4, `rgba(255, 190, 190, ${fade})`], [1.6, `rgba(255, 255, 255, ${fade})`]]) {
          ctx.fillStyle = col;
          blade(w * pop);
        }
        const k = Math.min(1, t / 0.35);
        PFX.ring(ctx, cx, cy + 6, 14 + 46 * k, (14 + 46 * k) * 0.55, `rgba(255, 60, 60, ${1 - k})`, 2, { thick: 2 });
      }
      ctx.restore();
    });
    // red sparks sprayed along the cut, and a jolt
    for (let i = 0; i < 5; i++) {
      const k = (i / 4 - 0.5) * len * 0.8;
      world.effects.burst(cx + dx * k, cy + dy * k, { count: 6, colors: ['#ff1e2e', '#ff5a5a', '#ffd0d0', '#ffffff'], speed: [60, 200], life: [0.2, 0.5] });
    }
    if (src === world.localPlayer) world.shake(6, 0.2);
    Sound.play('swordSwing', 0.05);
    Sound.play('crit', 0.05);
  },

  /** A ring blast round the hero: hurts and hurls back everything in reach (their damage multipliers apply). */
  shockwave(p, world, damage, radius, knockback, colors, text = null, { burn = null, thick = false, fx = true } = {}) {
    const { x, y } = p;
    this.blasting = true;   // (a blast's own hits don't count towards Radial Blast)
    for (const t of world.getTargets()) {
      if (t.prop || t.dead || dist(x, y, t.x, t.y) > radius + (t.radius || 0)) continue;
      world.damageTarget(t, damage, { source: p, angle: angleTo(x, y, t.x, t.y), knockback, noCrit: true, sound: null, color: colors[0], fire: !!burn });
      if (burn) this.burn(p, t, world, burn[0], burn[1]);
    }
    this.blasting = false;
    if (text) world.effects.text(p.hx, p.hy - 46, text, { color: colors[0], size: 8, life: 1 });
    if (!fx) return;   // (the caller draws its own)
    world.effects.add(0.45, (ctx, t) => {
      const e = 1 - (1 - t) ** 3;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (thick) PFX.disc(ctx, x, y, radius * e, radius * 0.55 * e, `rgba(255, 120, 30, ${0.22 * (1 - t)})`, 2);
      ctx.strokeStyle = colors[0];
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = thick ? 5 : 3;
      ctx.beginPath();
      ctx.ellipse(x, y, radius * e, radius * 0.55 * e, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = colors[1];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, radius * e * 0.7, radius * 0.38 * e, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    });
    world.effects.burst(x, y - 10, { count: thick ? 34 : 14, colors, speed: thick ? [100, 280] : [60, 170], life: [0.2, 0.5] });
    Sound.play(thick ? 'fireImpact' : 'stomp', 0.1);
  },

  /** An enemy died: Bounty Hunter pays the killer straight into their purse. */
  onKill(run, e) {
    const k = e.lastHitBy;
    if (!k || !run.world.players.includes(k) || e.exploded || e.owner) return;
    const n = this.level(k, 'bountyHunter');
    if (n) run.addCoins(n, k);
    if (this.level(k, 'gambling')) this.gambleKill(k);
  },

  // ---------- Gambling: the slot machine ----------

  /** A kill with Gambling: the next spin comes killCut s sooner, and every 25th kill adds to the luck. */
  gambleKill(p) {
    const G = CONFIG.endless.gambling;
    const s = this.state(p);
    s.kills++;
    if (s.kills % G.luckEvery === 0) s.luck += G.luckStep;
    s.spinT = (s.spinT ?? G.spinEvery) - G.killCut;
  },

  /** The machine spins: the result is rolled now (shared random) and lands when the reels stop (see updateGambling). */
  gambleSpin(p) {
    const G = CONFIG.endless.gambling;
    const s = this.state(p);
    const r = Math.random();
    const jackpot = G.jackpot + s.luck;
    const result = r < jackpot ? 'jackpot' : r < jackpot + G.finger ? 'finger' : 'none';
    if (result === 'jackpot') s.luck = 0;   // the extra luck is spent
    s.spins.push({ t: 0, result, reels: this.reelsFor(result) });
  },

  /** What the three reels stop on: 7 7 7, a middle finger in the middle, or anything that isn't three 7s. */
  reelsFor(result) {
    const faces = SLOT_FACES.filter((f) => f !== 'finger');
    if (result === 'jackpot') return ['seven', 'seven', 'seven'];
    if (result === 'finger') return [choose(faces), 'finger', choose(faces)];
    const reels = [choose(faces), choose(faces), choose(faces)];
    if (reels.every((f) => f === 'seven')) reels[2] = 'cherry';
    return reels;
  },

  /** The reels stopped: the jackpot's buffs, or the finger's sting. */
  landSpin(p, spin, world) {
    const G = CONFIG.endless.gambling;
    const s = this.state(p);
    if (spin.result === 'jackpot') {
      s.jackpot = G.jackpotTime;
      world.effects.text(p.hx, p.hy - 50, 'JACKPOT! 777', { color: '#ffc83a', size: 12, life: 2 });
      world.effects.burst(p.hx, p.hy, { count: 60, colors: ['#ffc83a', '#fff2a0', '#ff6a1e', '#ffffff'], speed: [80, 300], life: [0.5, 1.2], up: 80 });
      if (p === world.localPlayer) { world.banner('JACKPOT!', `${G.jackpotTime} seconds of pure power`, 2.2); world.shake(6, 0.4); }
      Sound.play('victory');
    } else if (spin.result === 'finger') {
      if (!p.dead) p.hp = Math.max(1, p.hp - G.fingerDamage);   // (it stings, but it never kills)
      p.flashTime = 0.12;
      world.effects.text(p.hx, p.hy - 40, `-${G.fingerDamage} RUDE!`, { color: '#ff5050', size: 9, life: 1.2 });
      Sound.play('denied');
    }
  },

  /** The jackpot's buffs, while they last. */
  jackpotOn(p) { return (p?.endless?.jackpot || 0) > 0; },
  speedScale(p) { return this.jackpotOn(p) ? 1 + CONFIG.endless.gambling.buff : 1; },

  /** Every frame with Gambling: the reels turning, and the jackpot's regen and 1 s cooldowns. */
  updateGambling(p, s, dt, world) {
    const G = CONFIG.endless.gambling;
    // the countdown to the next spin runs while there's a fight on (kills cut it short too: gambleKill)
    if (this.level(p, 'gambling')) {
      s.spinT = s.spinT ?? G.spinEvery;
      if (world.run?.active && !p.dead) s.spinT -= dt;
      while (s.spinT <= 0) {
        s.spinT += G.spinEvery;
        this.gambleSpin(p);
      }
    }
    const spin = s.spins[0];
    if (spin) {
      spin.t += dt;
      if (spin.t >= G.spinTime) {
        s.spins.shift();
        s.last = spin;
        s.lastAt = world.time;
        this.landSpin(p, spin, world);
      }
    }
    if (s.jackpot > 0) {
      s.jackpot -= dt;
      if (!p.dead) {
        p.heal(p.maxHp * G.regen * dt, world, true);
        for (const k of ['secondary', 'e', 'f']) if (p.cooldowns[k] > G.cooldown) p.cooldowns[k] = G.cooldown;
      }
      if (vrand(0, 1) < dt * 30) world.effects.burst(p.x + vrand(-12, 12), p.y - vrand(4, 32), { count: 1, colors: ['#ffc83a', '#fff2a0', '#ffffff'], speed: [10, 40], life: [0.3, 0.7], up: 50, size: [1, 2] });
    }
  },

  // ---------- Dragon's Breath ----------

  /** Every 3 s (with an enemy in reach): a fan of flames out the way the hero faces, burning everything in it. */
  dragonsBreath(p, s, dt, world) {
    const B = CONFIG.endless.dragonsBreath;
    s.breath -= dt;
    if (s.breath > 0) return;
    const targets = world.getTargets().filter((t) => !t.prop && !t.dead && dist(p.x, p.y, t.x, t.y) < B.range + (t.radius || 0));
    if (!targets.length) { s.breath = 0.25; return; }
    s.breath = B.every;
    const a = p.aim;
    const half = B.angle / 2;
    for (const t of targets) {
      const off = Math.abs(((angleTo(p.x, p.y - 10, t.x, t.y) - a + Math.PI * 3) % TAU) - Math.PI);
      if (off > half && dist(p.x, p.y, t.x, t.y) > (t.radius || 0) + 16) continue;
      world.damageTarget(t, B.damage, { source: p, angle: a, knockback: 60, noCrit: false, sound: null, color: '#ffb02e', fire: true });
      this.burn(p, t, world, B.burnDps, B.burnTime);
    }
    // the flames: puffs of fire billowing out along the fan, white-hot at the mouth and red at the edges,
    // each growing and rising as it rolls out, smoke curling off the far end
    const x = p.pivotX;
    const y = p.pivotY;
    const puffs = Array.from({ length: 46 }, () => ({ a: a + vrand(-half, half) * vrand(0.3, 1), d: vrand(0.15, 1), at: vrand(0, 0.25), sz: vrand(0.7, 1.3), ph: vrand(0, TAU) }));
    world.effects.add(0.6, (ctx, k) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const f of puffs) {
        const u = clamp((k - f.at) / (1 - f.at), 0, 1);
        if (u <= 0 || u >= 1) continue;
        const d = B.range * f.d * Math.min(1, u * 1.8);
        const px = x + Math.cos(f.a) * d;
        const py = y + Math.sin(f.a) * d - u * 14;
        const rr = (6 + 16 * f.d) * f.sz * (0.6 + u * 0.7);
        const al = (1 - u) * (0.6 + 0.4 * Math.sin(u * 20 + f.ph) ** 2);
        const hot = 1 - f.d;   // near the mouth: hotter
        const gr = ctx.createRadialGradient(px, py, 0, px, py, rr);
        gr.addColorStop(0, `rgba(255, ${200 + 55 * hot | 0}, ${120 + 120 * hot | 0}, ${0.85 * al})`);
        gr.addColorStop(0.45, `rgba(255, ${110 + 60 * hot | 0}, 20, ${0.6 * al})`);
        gr.addColorStop(1, 'rgba(200, 30, 0, 0)');
        ctx.fillStyle = gr;
        ctx.fillRect(px - rr, py - rr, rr * 2, rr * 2);
      }
      if (k < 0.25) PFX.glow(ctx, x + Math.cos(a) * 10, y + Math.sin(a) * 10, 26, '255, 200, 90', 1 - k / 0.25);
      ctx.restore();
    });
    for (let i = 0; i < 18; i++) {
      const ang = a + vrand(-half, half);
      const d = vrand(30, B.range);
      world.effects.burst(x + Math.cos(ang) * d, y + Math.sin(ang) * d, { count: 2, colors: ['#ff4a1e', '#ffc83a', '#fff2a0'], speed: [30, 90], life: [0.25, 0.6], up: 50, size: [1, 2] });
    }
    world.effects.smoke(x + Math.cos(a) * B.range * 0.85, y + Math.sin(a) * B.range * 0.85, { count: 5, radius: 22, life: 0.8, rise: 26, colors: ['#3a1a10', '#4a2414', '#2a1a14'] });
    Sound.play('dragonBreath', 0.2);
  },

  /** Midas Touch: coins going into a purse come to half as many again (the odd half coin is kept for the next). */
  coins(p, n) {
    if (!this.level(p, 'midasTouch')) return n;
    const s = this.state(p);
    const total = n * 1.5 + s.coinRest;
    const whole = Math.floor(total);
    s.coinRest = total - whole;
    return whole;
  },

  /** Every wave cleared in the arena: Wave Breaker heals. */
  onWaveCleared(run) {
    for (const p of run.world.players) {
      const n = this.level(p, 'waveBreaker');
      if (n && !p.dead) p.heal(p.maxHp * 0.04 * n, run.world);
    }
  },

  /** A new stage: Phoenix Feather is back. */
  onStage(run) {
    for (const p of run.world.players) this.state(p).phoenix = 0;
  },

  /** Every frame of an endless run, for every hero: the flask's cooldown, Revitalize, Thunder God, Vampire Fang's budget, Nova's cooldown. */
  update(run, dt) {
    const w = run.world;
    for (const p of w.players) {
      const s = this.state(p);
      s.flask = Math.max(0, s.flask - dt);
      s.nova = Math.max(0, s.nova - dt);
      // Vampire Fang: at most 10 hp a second (the budget refills, never past one second's worth)
      s.vampBudget = Math.min(10, s.vampBudget + 10 * dt);
      if (p.dead) { s.field = 0; continue; }
      // Revitalize: a field grows under a hero who stands still, healing whoever stands in it
      const rv = this.level(p, 'revitalize');
      if (rv) {
        const still = !(p.moving || p.dodge || p.jump || p.dash);
        s.stillT = still ? (s.stillT || 0) + dt : 0;
        s.field = s.stillT >= 1 ? Math.min(1, s.field + dt * 2) : Math.max(0, s.field - dt * 3);
        if (s.field > 0) {
          if (!s.fieldAt) s.fieldAt = { x: p.x, y: p.y };   // (it stays where it grew, fading once they move off)
          const r = 36 + 8 * rv;
          for (const h of w.players) {
            if (!h.dead && dist(h.x, h.y, s.fieldAt.x, s.fieldAt.y) < r) h.heal(h.maxHp * (0.02 + 0.01 * (rv - 1)) * dt * s.field, w, true);
          }
        } else s.fieldAt = null;
      }
      if (this.level(p, 'dragonsBreath')) this.dragonsBreath(p, s, dt, w);
      if (this.level(p, 'gambling') || s.spins.length || s.jackpot > 0) this.updateGambling(p, s, dt, w);
      // Thunder God: every 3 s, lightning on the nearest enemy (only while there's a fight)
      if (this.level(p, 'thunderGod')) {
        s.thunder -= dt;
        if (s.thunder <= 0) {
          let best = null;
          let bd = 420;
          for (const t of w.getTargets()) {
            if (t.prop || t.dead) continue;
            const d = dist(p.x, p.y, t.x, t.y);
            if (d < bd) { bd = d; best = t; }
          }
          s.thunder = best ? 3 : 0.5;
          if (best) this.thunder(p, best, w);
        }
      }
    }
  },

  /** Thunder God's bolt: a jagged streak of light from the sky onto the target. */
  thunder(p, t, world) {
    world.damageTarget(t, 150, { source: p, sound: null, color: '#ffc83a' });
    const x = t.hx;
    const y = t.hy;
    const jag = (x0, y0, x1, y1, steps, amp) => {
      const pts = [[x0, y0]];
      for (let i = 1; i < steps; i++) pts.push([x0 + (x1 - x0) * (i / steps) + vrand(-amp, amp), y0 + (y1 - y0) * (i / steps)]);
      pts.push([x1, y1]);
      return pts;
    };
    const main = jag(x + vrand(-30, 30), y - 260, x, y, 10, 12);
    const mid = main[5];
    const fork = jag(mid[0], mid[1], mid[0] + vrand(-60, 60), mid[1] + vrand(50, 90), 5, 8);
    const stroke = (ctx, pts) => { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke(); };
    world.effects.add(0.35, (ctx, k) => {
      const flick = k < 0.5 ? 1 : (Math.sin(k * 60) > 0 ? 1 : 0.4);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = 'round';
      for (const [wd, col] of [[12, `rgba(255, 170, 40, ${0.25 * (1 - k) * flick})`], [6, `rgba(255, 220, 90, ${0.6 * (1 - k) * flick})`], [2.5, `rgba(255, 255, 240, ${(1 - k) * flick})`]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = wd;
        stroke(ctx, main);
        ctx.lineWidth = wd * 0.6;
        stroke(ctx, fork);
      }
      // where it struck: a flash on the ground and a ring of light
      PFX.glow(ctx, x, y, 34 * (1 - k) + 8, '255, 220, 120', 1 - k);
      PFX.ring(ctx, x, t.y + 2, 10 + 30 * k, (10 + 30 * k) * 0.55, `rgba(255, 230, 140, ${1 - k})`, 2);
      ctx.restore();
    });
    world.effects.burst(x, y, { count: 18, colors: ['#ffc83a', '#fff2a0', '#ffffff'], speed: [80, 220], life: [0.2, 0.45] });
    if (p === world.localPlayer) world.shake(2.5, 0.12);
    Sound.play('thunderStrike', 0.1);
  },

  /** Revitalize's fields under the heroes, and the jackpot's golden glow (drawn on the floor). */
  drawFields(ctx, run) {
    for (const p of run.world.players) {
      if (this.jackpotOn(p) && !p.dead) {
        const pulse = 0.85 + Math.sin(run.time * 8) * 0.15;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        PFX.glow(ctx, p.x, p.y, 34 * pulse, '255, 200, 60', 0.55, 2, 18 * pulse);
        PFX.ring(ctx, p.x, p.y + 2, 24 * pulse, 13 * pulse, 'rgba(255, 220, 110, 0.9)', 2, { dash: [3, 2], spin: run.time * 2 });
        ctx.restore();
      }
      const s = p.endless;
      const rv = this.level(p, 'revitalize');
      if (!s || !rv || !(s.field > 0) || !s.fieldAt) continue;
      const r = (36 + 8 * rv) * s.field;
      const { x, y } = s.fieldAt;
      const pulse = 0.9 + Math.sin(run.time * 4) * 0.1;
      ctx.save();
      // a soft green pool of light, a turning ring of leaves at its edge and a second ring rippling inwards
      PFX.disc(ctx, x, y, r, r * 0.55, `rgba(60, 200, 90, ${0.22 * s.field})`, 2);
      ctx.globalCompositeOperation = 'lighter';
      PFX.glow(ctx, x, y, r * 0.9, '90, 230, 120', 0.35 * s.field, 2, r * 0.5);
      PFX.ring(ctx, x, y, r * pulse, r * 0.55 * pulse, `rgba(150, 255, 160, ${0.85 * s.field})`, 2, { dash: [5, 3], spin: run.time, thick: 2 });
      const k = (run.time * 0.8) % 1;
      PFX.ring(ctx, x, y, r * (1 - k), r * 0.55 * (1 - k), `rgba(200, 255, 200, ${0.5 * k * s.field})`, 2);
      // little crosses of healing light drifting up out of it
      for (let i = 0; i < 6; i++) {
        const u = (run.time * 0.6 + i / 6) % 1;
        const a = i * 2.4 + Math.floor(run.time * 0.6 + i / 6) * 1.7;
        const px = Math.round(x + Math.cos(a) * r * 0.6);
        const py = Math.round(y + Math.sin(a) * r * 0.3 - u * 34);
        ctx.fillStyle = `rgba(170, 255, 180, ${(1 - u) * s.field})`;
        ctx.fillRect(px - 1, py - 3, 2, 6);
        ctx.fillRect(px - 3, py - 1, 6, 2);
      }
      ctx.restore();
    }
  },

  // ---------- the flask (H): a small health potion that never runs out ----------

  /** H in the endless dungeon: drinks the flask, if it has refilled. */
  drinkFlask(p, world) {
    const F = CONFIG.endless.flask;
    const s = this.state(p);
    if (p.dead) return;
    if (s.flask > 0) {
      world.effects.text(p.hx, p.hy - 34, `FLASK ${Math.ceil(s.flask)}s`, { color: '#d8c8a0', size: 7 });
      return Sound.play('denied');
    }
    if (p.hp >= p.maxHp) {
      world.effects.text(p.hx, p.hy - 34, 'ALREADY AT FULL HEALTH', { color: '#d8c8a0', size: 7 });
      return Sound.play('denied');
    }
    s.flask = F.cooldown;
    p.heal(F.heal * Upgrades.potionScale(p), world);
    Sound.play('healRune');
    world.effects.burst(p.hx, p.hy - 6, { count: 12, colors: ['#ff6a7a', '#ffb0b8', '#ffffff'], speed: [30, 90], life: [0.3, 0.6], up: 40 });
  },
};

// =============================================================
//  The shop's endless window (Bram's three cards), added onto Shop
// =============================================================

Object.assign(Shop, {
  /**
   * Bram at an endless break: three enchanted cards floating over his rune circle. Click a card to buy it
   * (a bought card is replaced: the new one is summoned in its place); reroll, ready and the countdown
   * sit underneath. The cards only re-render when they change; coins and affordability update every
   * frame (tickEndless), so the floating never jumps.
   */
  renderEndless(grid, p) {
    const run = this.run;
    const t = Endless.table(run, p);
    const summon = this.summonCards;   // 'all' (opened, rerolled) or a slot (just bought)
    const flare = this.justChose;
    this.justChose = null;
    this.summonCards = null;
    // (a reroll summons the new cards in; the bound ones just stay where they are)
    const tilts = [-3, 0, 3];
    const motes = Array.from({ length: 18 }, (_, k) => `<i class="ench-mote" style="left:${4 + ((k * 53) % 92)}%;--d:${(k % 9) * 0.55}s;--s:${0.7 + (k % 4) * 0.25}"></i>`).join('');
    const cards = t.slots.map((id, i) => {
      const u = id && ENDLESS_BY_ID[id];
      const bound = !!t.locked?.[i] && !!id;
      const fresh = (summon === 'all' && !(bound && this.rerolled)) || summon === i || flare === i;
      if (!u) return `<div class="ench-slot" style="--i:${i};--tilt:${tilts[i]}deg"><div class="ench-card empty"><div class="ench-face"><p class="ench-desc">Nothing left to offer here.</p></div></div></div>`;
      const R = ENDLESS_RARITIES[u.rarity];
      const price = Endless.price(run, p, u);
      const full = Endless.price(run, p, u, true);
      const n = Endless.level(p, u.id);
      const capped = u.max && u.max !== Infinity;
      const stack = R.oneTime ? 'ONE TIME'
        : n ? `OWNED ${n}${capped ? `/${u.max}` : ''}${u.more ? ` - NEXT ${u.more}` : ''}`
          : u.more ? `STACKS${capped ? ` x${u.max}` : ''}: ${u.more}` : '';
      return `<div class="ench-slot" style="--i:${i};--tilt:${tilts[i]}deg">
        <div class="ench-card rarity-${u.rarity}${fresh ? ' summon' : ''}${bound ? ' bound' : ''}${p.coins < price ? ' cant' : ''}" data-action="endlessBuy:${i}:${u.id}" data-price="${price}" style="--glow:${R.color};--d:${summon === 'all' ? i * 0.12 : 0}s">
          <button class="ench-bind${bound ? ' on' : ''}" data-action="endlessBind:${i}" title="${bound ? 'Unbind: let this card go at the next reroll or break' : 'Bind: keep this card through rerolls and breaks until you buy it'}"><i class="ench-lock"></i>${bound ? 'BOUND' : 'BIND'}</button>
          ${bound ? '<i class="ench-chain tl"></i><i class="ench-chain tr"></i><i class="ench-chain bl"></i><i class="ench-chain br"></i>' : ''}
          <div class="ench-face">
            <span class="ench-rarity">${R.name}</span>
            <div class="ench-sigil"><i class="ring a"></i><i class="ring b"></i><canvas data-endless="${u.id}"></canvas></div>
            <b class="ench-name">${u.name}</b>
            <p class="ench-desc">${u.desc}</p>
            <em class="ench-stack">${stack}</em>
            <div class="ench-price">${full > price ? `<s>${full}</s>` : ''}<span>${price}</span><i class="ench-coin"></i></div>
          </div>
          ${fresh ? this.sparks() : ''}
        </div>
      </div>`;
    }).join('');
    grid.innerHTML = `<div class="ench-circle"><i></i><i></i></div><div class="ench-motes">${motes}</div>${cards}`;
    for (const c of grid.querySelectorAll('canvas[data-endless]')) drawEndlessIcon(c, c.dataset.endless);
    const rp = Endless.rerollPrice(run, p);
    const ready = run.isReady(p);
    this.rerolled = false;
    const allBound = t.slots.every((id, i) => !id || t.locked?.[i]);
    document.getElementById('shop-extra').innerHTML = `<div class="ench-bar">
      <button class="ench-btn reroll${allBound ? ' cant' : ''}" data-action="endlessReroll" ${allBound ? '' : `data-price="${rp}"`} title="${allBound ? 'Every card is bound' : 'New cards (bound ones stay)'}">Reroll <b>${rp > 0 ? rp : 'FREE'}</b>${rp > 0 ? '<i class="ench-coin"></i>' : ''}</button>
      <div class="ench-timer"><b>0</b><span>NEXT ROUND</span><small></small></div>
      <button class="ench-btn ready${ready ? ' on' : ''}" data-action="endlessReady">${ready ? 'Ready!' : 'Ready'}</button>
    </div>`;
    document.getElementById('shop-hint').textContent = 'Click a card to buy it (a new one takes its place). BIND keeps a card through rerolls and breaks until you buy it.';
    this.tickEndless();
  },

  /** Every frame: the break's countdown, who's ready, the purse, and which cards and reroll can be afforded. */
  tickEndless() {
    const run = this.run;
    const E = run?.endless;
    if (!E) return;
    const p = this.hero;
    const el = document.querySelector('#shop-extra .ench-timer');
    if (el) {
      const up = run.world.players.filter((h) => !h.dead);
      const n = up.filter((h) => run.isReady(h)).length;
      const secs = Math.ceil(E.breakLeft);
      el.querySelector('b').textContent = secs;
      el.querySelector('span').textContent = run.portal?.next || 'NEXT ROUND';
      el.querySelector('small').textContent = up.length > 1 ? `READY ${n}/${up.length}` : '';
      el.classList.toggle('urgent', secs <= 5);
    }
    document.getElementById('shop-coins').textContent = p.coins;
    for (const c of document.querySelectorAll('#shop-items .ench-card[data-price], #shop-extra .ench-btn[data-price]')) {
      c.classList.toggle('cant', p.coins < Number(c.dataset.price));
    }
  },
});

/**
 * An endless card's picture: a main-game upgrade's own icon (carried-over cards, or `icon`), or for the new
 * cards a rune tile in the rarity's colour with the card's glyph on it.
 */
function drawEndlessIcon(canvas, id) {
  const u = ENDLESS_BY_ID[id];
  const borrowed = u.carry || u.icon;
  if (borrowed && Sprites.upgrades[borrowed]) return drawUpgradeIcon(canvas, borrowed);
  const img = endlessGlyph(u);
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, img.width, img.height);
  ctx.drawImage(img, 0, 0);
}

/** A 20x20 rune tile for a new endless card (cached): rarity-coloured stone, a glyph cut into it. */
function endlessGlyph(u) {
  endlessGlyph.cache = endlessGlyph.cache || {};
  if (endlessGlyph.cache[u.id]) return endlessGlyph.cache[u.id];
  const c = document.createElement('canvas');
  c.width = 20;
  c.height = 20;
  const g = c.getContext('2d');
  const col = ENDLESS_RARITIES[u.rarity].color;
  g.fillStyle = '#1c1428';
  g.fillRect(2, 1, 16, 18);
  g.fillRect(1, 2, 18, 16);
  g.fillStyle = col;
  g.globalAlpha = 0.25;
  g.fillRect(3, 3, 14, 14);
  g.globalAlpha = 1;
  g.fillStyle = col;
  const px = (pts) => { for (const [x, y] of pts) g.fillRect(x, y, 1, 1); };
  const rect = (x, y, w, h) => g.fillRect(x, y, w, h);
  // each glyph a few strokes on the 20x20 tile
  const glyphs = {
    blade: () => { for (let i = 0; i < 9; i++) rect(5 + i, 13 - i, 2, 2); rect(4, 13, 4, 1); rect(5, 15, 1, 2); },
    hands: () => { rect(5, 8, 3, 7); rect(12, 8, 3, 7); rect(4, 6, 1, 3); rect(15, 6, 1, 3); rect(8, 11, 4, 1); },
    shield: () => { rect(5, 4, 10, 7); rect(6, 11, 8, 2); rect(8, 13, 4, 2); rect(9, 15, 2, 1); },
    eye: () => { rect(4, 9, 12, 2); rect(6, 7, 8, 1); rect(6, 12, 8, 1); g.fillStyle = '#ffffff'; rect(9, 8, 2, 4); },
    boot: () => { rect(7, 4, 4, 9); rect(7, 12, 8, 3); rect(15, 13, 1, 2); },
    coin: () => { rect(6, 5, 8, 10); rect(5, 6, 10, 8); g.fillStyle = '#1c1428'; rect(9, 7, 2, 6); },
    skull: () => { rect(5, 4, 10, 8); rect(7, 12, 6, 3); g.fillStyle = '#1c1428'; rect(7, 7, 2, 2); rect(11, 7, 2, 2); },
    hourglass: () => { rect(5, 4, 10, 2); rect(5, 14, 10, 2); rect(7, 6, 6, 2); rect(9, 8, 2, 4); rect(7, 12, 6, 2); },
    wind: () => { rect(4, 6, 9, 1); rect(13, 5, 2, 1); rect(3, 10, 12, 1); rect(15, 9, 2, 1); rect(5, 14, 8, 1); rect(13, 13, 2, 1); },
    star: () => { rect(9, 3, 2, 14); rect(3, 9, 14, 2); rect(6, 6, 2, 2); rect(12, 6, 2, 2); rect(6, 12, 2, 2); rect(12, 12, 2, 2); },
    wave: () => { for (let i = 0; i < 14; i++) rect(3 + i, 10 + Math.round(Math.sin(i / 2) * 3), 1, 2); },
    hide: () => { rect(5, 5, 10, 10); g.fillStyle = '#1c1428'; rect(7, 7, 2, 2); rect(11, 9, 2, 2); rect(8, 12, 2, 1); },
    milk: () => { rect(7, 3, 6, 3); rect(6, 6, 8, 11); g.fillStyle = '#ffffff'; rect(7, 10, 6, 6); },
    blast: () => { px([[10, 2], [10, 17], [2, 10], [17, 10]]); rect(8, 8, 4, 4); g.globalAlpha = 0.7; rect(5, 5, 2, 2); rect(13, 5, 2, 2); rect(5, 13, 2, 2); rect(13, 13, 2, 2); },
    leaf: () => { rect(8, 4, 4, 10); rect(6, 6, 8, 6); rect(9, 14, 2, 3); g.fillStyle = '#1c1428'; rect(10, 5, 1, 9); },
    glass: () => { rect(6, 3, 8, 2); rect(7, 5, 6, 6); rect(9, 11, 2, 4); rect(6, 15, 8, 2); g.fillStyle = '#1c1428'; px([[8, 6], [11, 8], [9, 9]]); },
    axe: () => { rect(9, 3, 2, 14); rect(11, 4, 4, 6); rect(15, 5, 1, 4); },
    fang: () => { rect(5, 4, 4, 5); rect(11, 4, 4, 5); rect(6, 9, 2, 5); rect(12, 9, 2, 5); px([[7, 14], [13, 14]]); },
    feather: () => { for (let i = 0; i < 12; i++) { rect(5 + i, 15 - i, 1, 1); rect(6 + i, 12 - i, 2, 2); } },
    bolt: () => { rect(10, 2, 3, 6); rect(7, 7, 6, 2); rect(8, 9, 3, 5); rect(7, 13, 2, 4); },
    rage: () => { rect(4, 6, 12, 2); rect(6, 8, 2, 4); rect(12, 8, 2, 4); rect(7, 14, 6, 2); },
    clock: () => { rect(5, 4, 10, 12); g.fillStyle = '#1c1428'; rect(6, 5, 8, 10); g.fillStyle = col; rect(9, 6, 2, 5); rect(10, 10, 3, 1); },
    nova: () => { rect(8, 8, 4, 4); for (const [dx, dy] of [[0, -6], [0, 6], [-6, 0], [6, 0], [-4, -4], [4, 4], [-4, 4], [4, -4]]) rect(9 + dx, 9 + dy, 2, 2); },
    crown: () => { rect(4, 9, 12, 6); rect(4, 5, 2, 4); rect(9, 4, 2, 5); rect(14, 5, 2, 4); },
    sun: () => { rect(7, 7, 6, 6); rect(6, 8, 8, 4); rect(8, 6, 4, 8); for (const [dx, dy] of [[0, -5], [0, 5], [-5, 0], [5, 0]]) rect(9 + dx, 9 + dy, 2, 2); px([[5, 5], [14, 5], [5, 14], [14, 14]]); },
    dragon: () => { rect(4, 8, 6, 5); rect(9, 7, 3, 3); px([[5, 7], [7, 7]]); g.fillStyle = '#ff8a1e'; rect(12, 9, 3, 2); rect(14, 7, 3, 2); rect(14, 11, 3, 2); rect(16, 9, 2, 2); },
    seven: () => { rect(5, 4, 10, 3); rect(12, 7, 3, 3); rect(10, 10, 3, 3); rect(8, 13, 3, 4); },
  };
  (glyphs[u.glyph] || glyphs.star)();
  endlessGlyph.cache[u.id] = c;
  return c;
}

Object.assign(Shop, {
  endlessBuy(i, id) {
    const p = this.hero;
    const u = ENDLESS_BY_ID[id];
    if (!u) return;
    if (p.coins < Endless.price(this.run, p, u)) {
      this.say('You will need more coin than that.');
      Sound.play('denied');
      return;
    }
    App.command({ type: 'endlessBuy', slot: i, id });
  },

  endlessBind(i) {
    if (!Number.isInteger(i)) return;
    App.command({ type: 'endlessBind', slot: i });
  },

  endlessReroll() {
    const p = this.hero;
    const t = Endless.table(this.run, p);
    if (t.slots.every((id, i) => !id || t.locked?.[i])) {
      this.say('Every card is bound to you. Unbind one if you want to see others.');
      Sound.play('denied');
      return;
    }
    if (p.coins < Endless.rerollPrice(this.run, p)) {
      this.say('A reroll costs coin, friend.');
      Sound.play('denied');
      return;
    }
    App.command({ type: 'endlessReroll' });
  },
});

// =============================================================
//  Gambling's slot machine (drawn at the left of the screen), and typed cheat words
// =============================================================

const SLOT_FACES = ['seven', 'cherry', 'bell', 'bar', 'star', 'finger'];

/** Each face on a 16x16 grid: [colour, [x, y, w, h]...] layers. */
const SLOT_ART = {
  seven: [['#7a1010', [[3, 2, 11, 4], [10, 6, 4, 3], [8, 9, 4, 3], [6, 12, 4, 3]]], ['#ff3a3a', [[4, 3, 9, 2], [11, 5, 2, 3], [9, 8, 2, 3], [7, 11, 2, 3]]]],
  cherry: [['#3a7a2a', [[8, 2, 2, 2], [7, 4, 2, 3], [10, 3, 2, 4]]], ['#a81e2a', [[3, 8, 5, 5], [9, 8, 5, 5]]], ['#ff5a5a', [[4, 9, 3, 3], [10, 9, 3, 3]]], ['#ffd0d0', [[4, 9, 1, 1], [10, 9, 1, 1]]]],
  bell: [['#a07a24', [[6, 2, 4, 2], [4, 4, 8, 7], [3, 11, 10, 2], [7, 13, 2, 2]]], ['#ffd34a', [[5, 5, 6, 6], [4, 11, 8, 1]]], ['#fff2a0', [[6, 5, 1, 4]]]],
  bar: [['#1c1428', [[2, 5, 12, 6]]], ['#e8e2d4', [[3, 6, 10, 4]]], ['#1c1428', [[4, 7, 1, 2], [6, 7, 2, 2], [9, 7, 1, 2], [11, 7, 1, 2]]]],
  star: [['#a07a24', [[7, 1, 2, 14], [1, 7, 14, 2], [4, 4, 8, 8]]], ['#ffe680', [[7, 3, 2, 10], [3, 7, 10, 2], [5, 5, 6, 6]]]],
  finger: [['#7a4a2a', [[6, 0, 4, 9], [3, 7, 10, 8], [2, 9, 2, 5]]], ['#f0b88a', [[7, 1, 2, 8], [4, 8, 2, 2], [10, 8, 2, 2], [4, 10, 8, 4], [3, 10, 1, 3]]], ['#c08a5a', [[6, 9, 1, 1], [9, 9, 1, 1], [5, 10, 1, 2], [10, 10, 1, 2], [7, 13, 3, 1]]], ['#ffe0c8', [[7, 1, 2, 1]]]],
};

/** A sprite's white flash silhouette recoloured blood red (cached). */
function redSilhouette(flash) {
  redSilhouette.cache = redSilhouette.cache || new WeakMap();
  let c = redSilhouette.cache.get(flash);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = flash.width;
  c.height = flash.height;
  const g = c.getContext('2d');
  g.drawImage(flash, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#ff2a32';
  g.fillRect(0, 0, c.width, c.height);
  redSilhouette.cache.set(flash, c);
  return c;
}

function drawSlotFace(ctx, face, x, y, k = 2) {
  for (const [col, rects] of SLOT_ART[face]) {
    ctx.fillStyle = col;
    for (const [rx, ry, rw, rh] of rects) ctx.fillRect(x + rx * k, y + ry * k, rw * k, rh * k);
  }
}

Object.assign(Endless, {
  /** Typed words that hand out a card (testing): letters typed while playing an endless run. */
  cheatWords: { gambling: 'gambling' },

  /** A cheat word's card, free (if the hero can still take it). */
  cheat(world, p, id) {
    const u = ENDLESS_BY_ID[id];
    if (!u) return;
    const ok = this.canTake(p, u);
    if (ok) this.grant(p, u);
    world.effects.text(p.hx, p.hy - 50, ok ? `${u.name.toUpperCase()}!` : `${u.name.toUpperCase()}: ALREADY YOURS`, { color: u.color, size: 9, life: 1.6 });
    if (ok) Sound.play('magic');
  },

  /**
   * Gambling's slot machine at the left of the screen (this screen's hero): three reels that spin and stop one
   * by one, the result glowing (gold for 777, red for the finger), the luck so far, kills to the next spin, and
   * the jackpot's time left.
   */
  drawSlots(ctx, p) {
    const s = p?.endless;
    if (!p || (!this.level(p, 'gambling') && !(s?.jackpot > 0))) return;
    const G = CONFIG.endless.gambling;
    const x = 14;
    const y = 112;
    const w = 132;
    const h = s.jackpot > 0 ? 92 : 80;
    const now = performance.now() / 1000;
    const spin = s.spins[0];
    const shown = spin ? null : s.last;
    HUD.panel(ctx, x, y, w, h);
    HUD.text(ctx, 'SLOTS', x + 8, y + 5, { size: 6, color: '#ffc83a' });
    HUD.text(ctx, `LUCK ${((G.jackpot + s.luck) * 100).toFixed(1)}%`, x + w - 8, y + 5, { size: 5, align: 'right', color: '#d8c8a0' });
    // the reels
    const glow = shown && p.lastWorld && p.lastWorld.time - s.lastAt < 2.5 ? shown.result : null;
    for (let i = 0; i < 3; i++) {
      const rx = x + 10 + i * 38;
      const ry = y + 16;
      ctx.fillStyle = '#0c0816';
      ctx.fillRect(rx, ry, 34, 34);
      ctx.fillStyle = glow === 'jackpot' ? `rgba(255, 200, 58, ${0.3 + Math.sin(now * 12) * 0.2})` : glow === 'finger' ? 'rgba(255, 50, 50, 0.3)' : '#f4ead7';
      ctx.fillRect(rx + 1, ry + 1, 32, 32);
      let face;
      if (spin) {
        const stopAt = G.spinTime * (0.45 + i * 0.25);
        face = spin.t >= stopAt ? spin.reels[i] : SLOT_FACES[Math.floor(now * 14 + i * 2) % (SLOT_FACES.length - 1)];
        if (spin.t < stopAt) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(rx + 1, ry + 1, 32, 32);
          ctx.clip();
          drawSlotFace(ctx, face, rx + 1, ry + 1 + ((now * 160) % 32) - 16);
          ctx.restore();
          continue;
        }
      } else face = shown ? shown.reels[i] : ['seven', 'bell', 'cherry'][i];
      drawSlotFace(ctx, face, rx + 1, ry + 1);
    }
    const next = Math.max(0, s.spinT ?? G.spinEvery);
    const line = spin ? 'SPINNING...' : glow === 'jackpot' ? 'JACKPOT!' : glow === 'finger' ? 'OUCH. RUDE.' : `NEXT SPIN IN ${next.toFixed(1)}s`;
    HUD.text(ctx, line, x + w / 2, y + 56, { size: 6, align: 'center', color: glow === 'jackpot' ? '#ffc83a' : glow === 'finger' ? '#ff6a5a' : '#bfa8e8' });
    if (s.spins.length > 1) HUD.text(ctx, `+${s.spins.length - 1}`, x + w - 8, y + 56, { size: 5, align: 'right', color: '#ffe680' });
    HUD.text(ctx, `KILLS ${s.kills}`, x + 8, y + 67, { size: 5, color: '#8a7660' });
    if (s.jackpot > 0) {
      HUD.text(ctx, `777 POWER ${Math.ceil(s.jackpot)}s`, x + w / 2, y + 75, { size: 6, align: 'center', color: '#ffc83a' });
      HUD.bar(ctx, x + 10, y + 85, w - 20, 3, s.jackpot / G.jackpotTime, '#ffc83a', '#1c1410');
    }
  },
});

// letters typed while playing an endless run: a cheat word sends its card (as a command, so multiplayer stays in sync)
(() => {
  let typed = '';
  window.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if (typeof App === 'undefined' || !App.game?.run?.endless || (App.state !== 'playing' && App.state !== 'panel')) return;
    if (!/^[a-z]$/i.test(e.key)) return;
    typed = (typed + e.key.toLowerCase()).slice(-24);
    for (const [word, id] of Object.entries(Endless.cheatWords)) {
      if (!typed.endsWith(word)) continue;
      typed = '';
      App.command({ type: 'endlessCheat', id });
    }
  });
})();

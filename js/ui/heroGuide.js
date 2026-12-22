// What each hero is and does, for the lobby's hero panel. Numbers are read
// from CONFIG, so the descriptions stay right when the balance changes.
//
// heroGuide(id) -> { role, difficulty (1-3), blurb, abilities: [{ key, icon, name, tags, desc }] }
// icon is the HUD icon slot (Sprites.icons[id][icon]) or null for the passive.

const sec = (s) => `${Math.round(s * 10) / 10}s`;
const pct = (f) => `${Math.round(f * 100)}%`;

const HERO_GUIDE = {
  warrior: (c) => ({
    role: 'Tank - Melee',
    difficulty: 1,
    blurb: 'A sturdy front-liner who soaks hits, blocks shots with a shield and stuns crowds.',
    abilities: [
      { key: 'PASSIVE', name: c.passive.name, tags: [],
        desc: `After you take ${c.passive.hits} hits, a barrier of steel goes up round you and the next hit, or the next poison, burn, melting or bleed, is blocked completely. The bar under your health shows the count. Touching enemies also does ${pct(c.passive.contactReduction)} less damage.` },
      { key: 'LMB', icon: 'primary', name: 'Sword Swings', tags: [`${c.combo.damage} dmg`, `every ${sec(c.combo.cooldown)}`],
        desc: 'Hold to keep swinging your sword in wide arcs, sweeping from left to right and back again, hitting everything in front of you.' },
      { key: 'RMB', icon: 'secondary', name: 'Barrier Shield', tags: [`${c.barrier.hp} shield hp`],
        desc: `Hold to raise a shield that stops enemy arrows, fireballs and lasers, and ground shockwaves rolling at you from the front (not melee). You move at ${pct(c.barrier.moveMultiplier)} speed. It refills when lowered, but if it breaks it is gone for ${sec(c.barrier.breakCooldown)}.` },
      { key: 'RMB+LMB', icon: 'bash', name: 'Shield Bash', tags: [`${c.bash.damage} dmg`, `${sec(c.bash.stun)} stun`, `${sec(c.bash.cooldown)} cd`],
        desc: 'While holding up the shield, press LMB to lunge forward with it, hitting and stunning every enemy in front of you and knocking them back. Its slot glows when it is ready to use.' },
      { key: 'E', icon: 'e', name: 'Slash Wave', tags: [`${c.wave.damage} dmg`, `${sec(c.wave.cooldown)} cd`],
        desc: `Swing a wide wave of steel off your blade. It flies straight ahead through every enemy in its way, hitting each once and slowing them by ${pct(c.wave.slow.amount)} for ${sec(c.wave.slow.time)}. Walls stop it.` },
      { key: 'F', icon: 'f', name: 'Charge', tags: [`${c.charge.charges} charges`, `${sec(c.charge.cooldown)} each`],
        desc: `Rush in a straight line towards your aim, dealing ${c.charge.damage} damage to enemies in your way and stunning them for ${sec(c.charge.stun)}. Running straight into a wall ends it, and so does pressing F again. You hold ${c.charge.charges} charges; each one refills on its own.` },
      { key: 'Q', icon: 'q', name: 'World Cutter', tags: [`charge: deal ${c.ult.charge} dmg`, `up to ${c.ult.damage} dmg`],
        desc: `Power up for up to ${sec(c.ult.powerTime)} (you move slowly), then bring down a huge strike along your aim. Press LMB to release early for less damage. Fills as you deal damage.` },
    ],
  }),

  ranger: (c) => ({
    role: 'Damage - Ranged',
    difficulty: 2,
    blurb: 'The fastest hero. Kites enemies with piercing arrows and slips away unseen.',
    abilities: [
      { key: 'PASSIVE', name: c.passive.name, tags: [],
        desc: `The fastest hero (speed ${c.speed}), and your dodge recharges in ${sec(c.passive.dodgeCooldown)} instead of ${sec(CONFIG.player.dodge.cooldown)}.` },
      { key: 'LMB', icon: 'primary', name: 'Arrow', tags: [`${c.arrow.damage} dmg`, `every ${sec(c.arrow.cooldown)}`],
        desc: `Fire an arrow at the cursor. It pierces through ${c.arrow.pierce} enemy and keeps flying.` },
      { key: 'RMB', icon: 'secondary', name: 'Swift Camo', tags: [`${sec(c.camo.cooldown)} cd`, `${sec(c.camo.duration)}`],
        desc: `Turn invisible and clear harmful effects, moving ${pct(c.camo.speedMultiplier - 1)} faster. Enemies can only spot you from very close. Attacking with anything drops the camo straight away.` },
      { key: 'E', icon: 'e', name: 'Rapid Fire', tags: [`${sec(c.rapidFire.cooldown)} cd`],
        desc: `Your next ${c.rapidFire.arrows} arrows fire much faster, deal ${pct(c.rapidFire.damageBonus)} more damage and pierce further.` },
      { key: 'F', icon: 'f', name: 'Fire / Ice Arrow', tags: [`${sec(c.elemental.cooldown)} cd`],
        desc: `Press F, then choose: LMB fires a fire arrow (${c.elemental.fire.damage} damage, pierces everything, burns for ${sec(c.elemental.fire.burnDuration)}); RMB fires an ice arrow that freezes every enemy near where it lands for ${sec(c.elemental.ice.freeze)}. F again puts the arrow away.` },
      { key: 'Q', icon: 'q', name: 'Volley', tags: [`charge: deal ${c.ult.charge} dmg`, `${c.ult.arrows} arrows`],
        desc: `Press Q to show the target circle, LMB to place it (Q again or RMB cancels). Arrows rain down on the area for ${sec(c.ult.duration)}, ${c.ult.damage} damage each.` },
    ],
  }),

  mage: (c) => ({
    role: 'Damage - Caster',
    difficulty: 3,
    blurb: 'Huge burst damage from range, paid for with mana. Fragile, so keep your distance.',
    abilities: [
      { key: 'PASSIVE', name: c.passive.name, tags: [],
        desc: `Picking up a blue mana orb (dropped by enemies) gives +${pct(c.passive.damageMultiplier - 1)} damage for ${sec(c.passive.duration)}, even when your mana is full.` },
      { key: 'LMB', icon: 'primary', name: 'Magic Missile', tags: [`${c.bolt.damage} dmg`, `${c.bolt.cost} mana`],
        desc: 'Hold to fire homing orbs that curve toward the nearest enemy. Cheap, so it is your main way to deal steady damage.' },
      { key: 'RMB', icon: 'secondary', name: 'Frostfire Ball', tags: [`${c.fireball.damage} dmg`, `${c.fireball.cost} mana`, `${sec(c.fireball.cooldown)} cd`],
        desc: `Throw a ball that explodes where it lands. Every enemy in the blast is ignited with frostfire for ${sec(c.fireball.burnTime)}: it burns for ${c.fireball.burnDps} damage a second and is slowed by ${pct(c.fireball.slow)} at the same time.` },
      { key: 'E', icon: 'e', name: 'Lightning', tags: [`${c.lightning.damage} dmg`, `${c.lightning.cost} mana`],
        desc: `Press E, then click an enemy. After ${sec(c.lightning.delay)} lightning strikes it, then jumps to up to ${c.lightning.arcCount} nearby enemies for ${c.lightning.arcDamage} each.` },
      { key: 'F', icon: 'f', name: 'Bird Form', tags: [`${c.bird.cost} mana`, `${sec(c.bird.cooldown)} cd`],
        desc: `Turn into a tiny, very fast bird for ${sec(c.bird.duration)} to escape or reposition. It flies over obstacles (crates, pillars, tombs, furniture, hedges) and spike traps; walls and doors still stop it. You can't attack as a bird. Press F again to land early. The cooldown starts once you land.` },
      { key: 'Q', icon: 'q', name: 'Mana Drain', tags: [`charge: deal ${c.ult.charge} dmg`, `${c.ult.dps} dmg/s`],
        desc: `Press Q, then LMB to place a magic circle (RMB cancels). For ${sec(c.ult.duration)} it damages every enemy inside and turns ${pct(c.ult.manaSteal)} of it into mana. The fewer enemies caught, the harder it drains each (up to ${c.ult.focus}x on a lone target), and your RMB, E and F recharge in at most ${sec(c.ult.activeCooldown)}.` },
    ],
  }),

  rogue: (c) => ({
    role: 'Damage - Assassin',
    difficulty: 3,
    blurb: 'Fast and fragile. Chains kills to grow stronger and dashes in and out of danger.',
    abilities: [
      { key: 'PASSIVE', name: c.passive.name, tags: [],
        desc: `Each kill adds +${pct(c.passive.damagePerStreak)} damage, up to ${c.passive.maxStreak} kills (+${pct(c.passive.damagePerStreak * c.passive.maxStreak)}). The streak ends after ${sec(c.passive.duration)} without a kill. Kills also give energy.` },
      { key: 'LMB', icon: 'primary', name: 'Dagger Fan', tags: [`${c.dagger.count} x ${c.dagger.damage} dmg`, `${c.dagger.cost} energy`],
        desc: `Throw ${c.dagger.count} daggers in a small spread. Up close every dagger can hit the same enemy.` },
      { key: 'RMB', icon: 'secondary', name: 'Swift Strike', tags: [`${c.strike.damage} dmg`, `${c.strike.cost} energy`],
        desc: `Dash toward the cursor, slashing everything you pass and taking no damage during the dash. Kill an enemy with it and Swift Strike is ready again at once. Enemies it hits are marked for ${sec(c.strike.markDuration)}: if one of them dies, it's ready again too. Enemies under half health start to bleed.` },
      { key: 'E', icon: 'e', name: 'Parry', tags: [`${sec(c.parry.cooldown)} cd`],
        desc: `Raise your guard for ${sec(c.parry.window)}. If an attack hits you then, it is blocked and you gain ${c.parry.energy} energy and move ${pct(c.parry.speedMultiplier - 1)} faster for ${sec(c.parry.speedDuration)}.` },
      { key: 'F', icon: 'f', name: 'Dagger Storm', tags: [`${c.storm.cost} energy`, `${sec(c.storm.cooldown)} cd`],
        desc: `Press F to ready it: your next LMB unleashes a ${sec(c.storm.duration)} storm of daggers in a wide cone (${c.storm.damage} damage each).` },
      { key: 'Q', icon: 'q', name: 'Clone Surprise', tags: [`charge: deal ${c.ult.charge} dmg`, `${c.ult.clones} clones`],
        desc: `Vanish for a moment, then ${c.ult.clones} shadow clones appear and hunt enemies on their own for ${sec(c.ult.cloneLife)}. When a clone dies or its time runs out it bursts into ${c.ult.burstDaggers} daggers that stun.` },
    ],
  }),

  priestess: (c) => ({
    role: 'Support - Healer',
    difficulty: 2,
    blurb: 'Heals and shields the team, marks enemies with light, and stuns with a holy bomb.',
    abilities: [
      { key: 'PASSIVE', name: c.passive.name, tags: [],
        desc: `Hitting an enemy marked by your Light Missiles has a ${pct(c.passive.orbChance)} chance to drop a light orb, and killing one always drops one. Light orbs (max ${c.resource.max}) never refill on their own; this is how you get them back.` },
      { key: 'LMB', icon: 'primary', name: 'Ray of Light', tags: [`${c.ray.damage} dmg`, `every ${sec(c.ray.cooldown)}`],
        desc: `A beam of light falls on the cursor after ${sec(c.ray.delay)}, hitting every enemy in a small circle. Aim where enemies will be.` },
      { key: 'RMB', icon: 'secondary', name: 'Light Missiles', tags: [`${c.missiles.count} x ${c.missiles.damage} dmg`, `${sec(c.missiles.cooldown)} cd`],
        desc: `Fire ${c.missiles.count} homing missiles that each seek a different enemy and mark it for ${sec(c.missiles.markDuration)}. Marked enemies can drop light orbs (see passive).` },
      { key: 'E', icon: 'e', name: 'Healing Rune', tags: [`${c.rune.cost} light`, `${sec(c.rune.cooldown)} cd`],
        desc: `Press E and a healing rune appears at your feet straight away. Allies standing in it heal ${c.rune.heal} hp per second for ${sec(c.rune.duration)}.` },
      { key: 'F', icon: 'f', name: 'Guardian Aegis', tags: [`${c.aegis.cost} light`, `${sec(c.aegis.cooldown)} cd`],
        desc: `Press F, then LMB to shield the ally nearest the cursor or RMB to shield yourself. On a teammate the shield absorbs ${c.aegis.allyHp} damage, on yourself ${c.aegis.selfHp}; it lasts ${sec(c.aegis.duration)}. It also soaks poison, burning, melting and bleeding ticks.` },
      { key: 'Q', icon: 'q', name: 'Light Bomb', tags: [`${c.ult.cost} light`, `charge: deal ${c.ult.charge} dmg`, `up to ${c.ult.damage} dmg`],
        desc: `Charge for up to ${sec(c.ult.powerTime)} (LMB throws early), then hurl a bomb at the cursor. The longer you charge, the bigger the blast, the damage and the stun (up to ${sec(c.ult.stun)}).` },
    ],
  }),
};

HERO_GUIDE.bard = (c) => ({
  role: 'Support - Buffer',
  difficulty: 2,
  blurb: 'Plays tunes that speed up or heal the team, inspires everyone around her, lulls enemies to sleep and weakens them with a screech.',
  abilities: [
    { key: 'PASSIVE', name: c.passive.name, tags: [],
      desc: `Your tune plays for every hero within ${c.passive.radius} px of you, yourself included. Stay close to your team. It shapes your own notes too: Energetic notes fly fast and you strum ${pct(c.tunes.energetic.attackSpeed)} faster; Calming notes drift slowly and deal ${pct(1 - c.tunes.calming.noteDamage)} less damage.` },
    { key: 'LMB', icon: 'primary', name: 'Magical Strumming', tags: [`${c.strum.count} x ${c.strum.damage} dmg`, `every ${sec(c.strum.cooldown)}`],
      desc: `Strum ${c.strum.count} magic notes in a small fan. They bob side to side as they fly, in the colour of your current tune.` },
    { key: 'RMB', icon: 'secondary', name: 'Switch Tunes', tags: [`${sec(c.tunes.cooldown)} cd`],
      desc: `Swap between two tunes. Energetic: everyone in your ensemble moves ${pct(c.tunes.energetic.speed)} faster, and your notes fly ${pct(c.tunes.energetic.noteSpeed - 1)} faster and you strum ${pct(c.tunes.energetic.attackSpeed)} faster (just you). Calming: everyone in it heals ${c.tunes.calming.heal} hp per second, but your notes fly ${pct(1 - c.tunes.calming.noteSpeed)} slower and deal ${pct(1 - c.tunes.calming.noteDamage)} less damage.` },
    { key: 'E', icon: 'e', name: 'Inspire', tags: [`${sec(c.morale.duration)}`, `${sec(c.morale.cooldown)} cd`],
      desc: `Inspire every hero in your ensemble: ${pct(c.morale.attackSpeed)} faster attacks and ${pct(c.morale.damage)} more damage for ${sec(c.morale.duration)}. Your tune swells too: Energetic gives ${pct(c.morale.boostSpeed)} speed, Calming heals ${c.morale.boostHeal} hp per second.` },
    { key: 'F', icon: 'f', name: 'Lullaby', tags: [`${sec(c.lullaby.duration)} song`, `${sec(c.lullaby.cooldown)} cd`],
      desc: `Play a lullaby for ${sec(c.lullaby.duration)} - you can walk around while you play. Enemies within ${c.lullaby.radius} px fill a sleep meter while they hear it; after ${sec(c.lullaby.exposure)} they fall asleep for ${sec(c.lullaby.sleep)} (bosses ${sec(c.lullaby.bossSleep)}). A hit wakes a sleeper, but it takes ${sec(c.lullaby.wake)} to come round.` },
    { key: 'Q', icon: 'q', name: 'Screeching Tuning', tags: [`charge: deal ${c.ult.charge} dmg`, `${c.ult.damage} dmg`],
      desc: `Launch a wave of ${c.ult.notes} piercing notes that hit each enemy once, knock it back and weaken it for ${sec(c.ult.weaken)}: it deals ${pct(c.ult.weakenDamage)} less damage and takes ${pct(c.ult.weakenTaken)} more.` },
  ],
});

HERO_GUIDE.baker = (c) => ({
  role: 'Support - Control',
  difficulty: 2,
  blurb: 'Pelts enemies with cake, flours them senseless, feeds the team pastries and drops a cake the size of a house.',
  abilities: [
    { key: 'PASSIVE', name: c.passive.name, tags: [],
      desc: `Every cake splat leaves sticky icing on the floor for ${sec(c.passive.time)}: enemies walking through it move ${pct(c.passive.slow)} slower.` },
    { key: 'LMB', icon: 'primary', name: 'Cake Toss', tags: [`${c.cake.damage} dmg`, `every ${sec(c.cake.cooldown)}`],
      desc: `Lob a cake high in an arc onto the cursor (a small ring shows where it'll land). Whoever it lands right on takes the full hit, everyone else in the gooey splat ${c.cake.splash}.` },
    { key: 'RMB', icon: 'secondary', name: 'Flour Bomb', tags: [`${sec(c.flour.confuse)} confuse`, `${sec(c.flour.cooldown)} cd`],
      desc: `Throw a sack of flour at the cursor. It bursts into a big cloud for ${sec(c.flour.cloudTime)}: every enemy in it is confused for ${sec(c.flour.confuse)}, staggering about at random and attacking nobody. Bosses shrug it off.` },
    { key: 'E', icon: 'e', name: 'Fresh Pastries', tags: [`${c.pastries.count} x ${c.pastries.heal} hp`, `${sec(c.pastries.cooldown)} cd`],
      desc: `Your next left click throws ${c.pastries.count} pastries round the cursor instead of a cake: shortcake, pancakes, macarons, crêpes and more. Anyone (you too) can pick one up to heal ${c.pastries.heal} hp and get a sugar rush: ${pct(CONFIG.buffs.sugar.speed - 1)} faster movement and ${pct(CONFIG.buffs.sugar.attackSpeed - 1)} faster attacks for ${sec(CONFIG.buffs.sugar.duration)}.` },
    { key: 'F', icon: 'f', name: 'Oven', tags: [`${c.oven.hp} hp`, `${sec(c.oven.cooldown)} cd`],
      desc: `Set an oven down in front of you. It stops enemy shots, and every enemy within ${c.oven.taunt} px (the pink ring) goes after it instead of your team. After ${sec(c.oven.life)}, or when it's broken, it blows up: fire everywhere for ${sec(c.oven.fireTime)} (burning enemies) and ${c.oven.food} pastries flung out.` },
    { key: 'Q', icon: 'q', name: 'Mega Cake', tags: [`charge: deal ${c.ult.charge} dmg`, `${c.ult.damage} dmg`],
      desc: `Drop a massive cake from the sky on the cursor. Its shadow grows for ${sec(c.ult.fall)}, then it squashes every enemy under it flat (${sec(c.ult.stun)} stun) and melts into a huge patch of sticky icing.` },
  ],
});

HERO_GUIDE.cardmaster = (c) => ({
  role: 'Hybrid - Magician',
  difficulty: 3,
  blurb: 'A gambler-sorcerer with four decks up his sleeves. Bring two, and spend magic cards on a killing slash, an explosive shot, crippling volleys or a burst of healing.',
  abilities: [
    { key: 'PASSIVE', name: c.passive.name, tags: [`${c.resource.max} cards`, `1 per ${sec(1 / c.resource.regen)}`],
      desc: `Every trick costs a magic card. You hold ${c.resource.max} and one comes back every ${sec(1 / c.resource.regen)}; potions can't restore them. You bring 2 of your 4 decks, and each deck is one trick.` },
    { key: 'LMB', icon: 'primary', name: 'Card Throw', tags: [`${c.throw.count} x ${c.throw.damage} dmg`, `every ${sec(c.throw.cooldown)}`],
      desc: `Throw ${c.throw.count} magic cards in a spread. Each one bursts on the enemy or wall it hits, dealing ${c.throw.splash} damage to everyone beside it. Up close, all of them land.` },
    { key: 'RMB', icon: 'spade', name: 'Trick: Spades', tags: ['1 card', `${c.tricks.spade.damage} dmg`],
      desc: `Fill your staff with magic and slash in front of you. Enemies below ${pct(c.tricks.spade.executeBelow)} HP are executed. It does not execute bosses: below ${pct(c.tricks.spade.executeBelow)} HP they take ${c.tricks.spade.bossLowScale}x its damage instead.` },
    { key: 'RMB', icon: 'club', name: 'Trick: Clubs', tags: ['1 card', `${c.tricks.club.damage} dmg`, `${sec(c.tricks.club.stun)} stun`],
      desc: `Fire one magic shot that explodes on the first thing it hits, knocking back every enemy in the blast and stunning them for ${sec(c.tricks.club.stun)}. Bosses shrug off the stun.` },
    { key: 'RMB', icon: 'heart', name: 'Trick: Hearts', tags: ['1 card', `${c.tricks.heart.heal} + ${CONFIG.buffs.mend.perSecond * CONFIG.buffs.mend.duration} hp`],
      desc: `Healing cards burst all around you. You and every ally within ${c.tricks.heart.radius} px are cleansed of harmful effects, heal ${c.tricks.heart.heal} hp at once and ${CONFIG.buffs.mend.perSecond * CONFIG.buffs.mend.duration} more over ${sec(CONFIG.buffs.mend.duration)}. It does not hurt enemies.` },
    { key: 'RMB', icon: 'diamond', name: 'Trick: Diamonds', tags: ['1 card', `${c.tricks.diamond.volleys * c.tricks.diamond.count} x ${c.tricks.diamond.damage} dmg`],
      desc: `Fire ${c.tricks.diamond.volleys} volleys of ${c.tricks.diamond.count} diamond cards that follow your aim. Each hit weakens for ${sec(c.tricks.diamond.weaken)} (deals ${pct(CONFIG.classes.bard.ult.weakenDamage)} less damage, takes ${pct(CONFIG.classes.bard.ult.weakenTaken)} more) and bleeds for ${c.tricks.diamond.bleedDps} a second over ${sec(c.tricks.diamond.bleedTime)}.` },
    { key: 'E', icon: 'e', name: 'Trick Selection', tags: ['free'],
      desc: 'Switch between the tricks of your two decks. The head of your staff shows the suit in hand.' },
    { key: 'F', icon: 'f', name: 'Swap Decks', tags: ['free', `${sec(c.swap.calm)} of calm`],
      desc: `Choose which 2 of your 4 decks to carry: point at a deck and left click to take it. You must go ${sec(c.swap.calm)} without attacking or losing health first.` },
    { key: 'Q', icon: 'q', name: 'Royal Flush', tags: [`${c.ult.cost} cards`, `charge: deal ${c.ult.charge} dmg`, sec(CONFIG.buffs.royal.duration)],
      desc: `Spend ${c.ult.cost} cards and the full charge to empower yourself (LMB; alone, it goes straight to you) or an ally (RMB, the one nearest the cursor): ${pct(CONFIG.buffs.royal.damage)} more damage dealt and ${pct(CONFIG.buffs.royal.reduction)} less taken for ${sec(CONFIG.buffs.royal.duration)}.` },
  ],
});

HERO_GUIDE.paladin = (c) => ({
  role: 'Tank - Support',
  difficulty: 2,
  blurb: 'A holy champion who shields his whole team. Spin and launch his mace, ricochet his shield through a crowd, and crack the earth open under a boss.',
  abilities: [
    { key: 'PASSIVE', name: c.passive.name, tags: [],
      desc: 'Using any ability (RMB, E, F or Q) raises a radiant shield around you that blocks the next hit, or the next poison, burn, melting or bleed, completely. You can hold one at a time.' },
    { key: 'LMB', icon: 'primary', name: 'Mace Spin', tags: [`${c.mace.damage} dmg a turn`, `launch ${c.mace.launch[0]}-${c.mace.launch[1]} dmg`],
      desc: `Hold to swing your mace around you on its chain, hitting everything near you. Let go to launch it at the cursor; a tap is a short throw. The longer you spin (up to ${sec(c.mace.chargeTime)}), the faster it whirls, and the further, faster and harder it flies. Its chain then pulls it back, hitting everyone in the way again for ${pct(c.mace.returnDamage)} of the launch's damage.` },
    { key: 'RMB', icon: 'secondary', name: 'Shield Throw', tags: [`${c.shield.damage} dmg`, `${sec(c.shield.stun)} stun`, `${sec(c.shield.cooldown)} cd`],
      desc: `Throw your shield. It bounces off walls and from enemy to enemy, up to ${c.shield.hits} hits, damaging each one and stunning it for ${sec(c.shield.stun)}. Then it curves back to you like a boomerang, hitting everything in its way again. Bosses shrug off the stun.` },
    { key: 'E', icon: 'e', name: 'Fortify', tags: [`-${pct(c.fortify.reduction)} damage taken`, sec(c.fortify.duration), `${sec(c.fortify.cooldown)} cd`],
      desc: `Raise a dome of light where you stand for ${sec(c.fortify.duration)}. You and every ally inside take ${pct(c.fortify.reduction)} less damage of any kind.` },
    { key: 'F', icon: 'f', name: 'War Shout', tags: [`+${c.shout.overhealth} overhealth`, `+${pct(CONFIG.buffs.shout.speed - 1)} speed`, `${sec(c.shout.cooldown)} cd`],
      desc: `You and nearby allies move ${pct(CONFIG.buffs.shout.speed - 1)} faster for ${sec(CONFIG.buffs.shout.duration)} and gain ${c.shout.overhealth} overhealth, which takes hits before your health does. It starts to drain away after ${sec(c.shout.hold)}.` },
    { key: 'Q', icon: 'q', name: 'Earthshaker', tags: [`charge: deal ${c.ult.charge} dmg`, `${c.ult.direct} direct`, `${c.ult.damage} cracks`],
      desc: `Slam your mace down in front of you. Whatever it lands on takes ${c.ult.direct} damage, and the ground cracks open in a wide fan for ${c.ult.damage}. Every enemy hit is knocked down and suppressed for ${sec(c.ult.suppress)}: they can't move or attack. It works on bosses.` },
  ],
});

HERO_GUIDE.gunslinger = (c) => ({
  role: 'Damage - Marksman',
  difficulty: 3,
  blurb: 'A gunslinger girl with three guns, an ultimate for each, and a paint mare of her own. Fan the six-shooter, blast up close, pick enemies off down a line, reload on the move, and ride Dahlia through the crowd.',
  abilities: [
    { key: 'PASSIVE', name: c.passive.name, tags: ['3 ults', `charge: deal ${c.ult.charge} dmg each`],
      desc: 'Each gun charges its own ultimate with the damage it deals. Q fires the ultimate of the gun in your hand.' },
    { key: 'LMB', icon: 'gun_pistol', name: 'Six Shooter', tags: [`${c.pistol.shots} x ${c.pistol.damage} dmg`, `${sec(c.pistol.reload)} reload`],
      desc: `LMB fires the gun in your hand. Fan the six-shooter's hammer and every bullet left in it flies out in a quick burst, then it reloads itself in ${sec(c.pistol.reload)}. A dodge loads the gun in your hand to the full.` },
    { key: 'LMB', icon: 'gun_shotgun', name: 'Shotgun', tags: [`${c.shotgun.pellets} x ${c.shotgun.damage} dmg`, `${c.shotgun.shells} shells`, `${sec(c.shotgun.reload)} reload`],
      desc: `Blast a spray of ${c.shotgun.pellets} pellets, one shell a click, that knocks enemies back. Deadly up close. Holds ${c.shotgun.shells} shells.` },
    { key: 'LMB', icon: 'gun_rifle', name: 'Lever-Action Rifle', tags: [`${c.rifle.damage} dmg`, 'pierces all', `${c.rifle.shots} shots`, `${sec(c.rifle.reload)} reload`],
      desc: `One long shot a click that goes straight through every enemy in its line. Holds ${c.rifle.shots}. With the rifle in hand your view pulls back, so you can pick enemies off from further away.` },
    { key: 'RMB', icon: 'secondary', name: 'Swap', tags: ['six shooter > shotgun > rifle'],
      desc: 'Swap to your next gun: six shooter, shotgun, rifle, and round again. Swapping drops a reload you were in the middle of. The RMB slot shows the gun you\'d swap to and its rounds.' },
    { key: 'E', icon: 'e', name: 'Dahlia', tags: [`${c.steed.damage} trample`, `${c.steed.launchDamage} launch`, `${sec(c.steed.ride)} ride`, `${c.steed.hp} HP`, `${sec(c.steed.cooldown)} cd`],
      desc: `Whistle for your paint mare. She canters in from the side your cursor is on, in a straight line through where you stood, running down every enemy in her way for ${c.steed.damage} damage. She doesn't turn: be in her path as she passes to swing up, or she runs on without you. In the saddle for up to ${sec(c.steed.ride)} you move faster, can still shoot and use your ultimates, and she takes your hits on her own ${c.steed.hp} HP. Press E again to launch her: you jump down and she charges toward your cursor, ramming everything in her way for ${c.steed.launchDamage} damage and throwing them aside. Her cooldown starts when she leaves.` },
    { key: 'F', icon: 'f', name: 'Bounty Hunt', tags: [`+${pct(c.bounty.damage)} your dmg`, `+${pct(c.bounty.gold)} gold`, sec(c.bounty.time), `${sec(c.bounty.cooldown)} cd`],
      desc: `Mark the enemy closest to you for ${sec(c.bounty.time)}. It takes ${pct(c.bounty.damage)} more damage from you (only you), and if it dies while marked it drops ${pct(c.bounty.gold)} more gold.` },
    { key: 'Q', icon: 'q_pistol', name: 'Burning Onslaught', tags: ['six shooter', `${c.ult.onslaught.waves} waves`, 'burns'],
      desc: `Fire ${c.ult.onslaught.waves} waves of your Six Shooter. The bullets fly so fast they catch fire: they deal ${c.ult.onslaught.damage}x damage, pierce ${c.ult.onslaught.pierce} enemies and set everything they hit burning.` },
    { key: 'Q', icon: 'q_shotgun', name: 'TNT Blast', tags: ['shotgun', `${c.ult.tnt.damage} fan blast`, `${c.ult.tnt.pellets} x ${c.ult.tnt.shellDamage} shells`, 'breaks cover'],
      desc: `Your shotgun goes off with dynamite: a fan-shaped blast in front of you for ${c.ult.tnt.damage} damage hurls enemies away and you back, and ${c.ult.tnt.pellets} explosive shells fan out twice as far as buckshot. Each one blows up where it stops, on an enemy, a wall or at the end of its flight, for ${c.ult.tnt.shellDamage} damage around it, knocking down the obstacles nearby.` },
    { key: 'Q', icon: 'q_rifle', name: 'Deadeye', tags: ['rifle', `${c.ult.deadeye.shots} x ${c.ult.deadeye.damage} dmg`, `executes < ${pct(c.ult.deadeye.executeBelow)}`],
      desc: `Plant your feet and line up ${c.ult.deadeye.shots} enhanced rifle shots, fired with LMB (up to ${sec(c.ult.deadeye.time)}). They reach much further, go through everything and execute enemies left below ${pct(c.ult.deadeye.executeBelow)} HP. Bosses aren't executed: below ${pct(c.ult.deadeye.executeBelow)} they take ${c.ult.deadeye.bossLowScale}x damage instead. Your view pulls back further still while you aim. Press Q again (or dodge) to stop early and move again: the shots you didn't fire are lost.` },
  ],
});

HERO_GUIDE.engineer = (c) => {
  const B = c.builds;
  const ups = (t) => B[t].levels.filter((l) => l.upgrade).map((l) => l.upgrade.join('/')).join(', then ');
  return {
    role: 'Support - Builder',
    difficulty: 3,
    blurb: 'A tinkerer girl who turns scrap into a fortress. Nail enemies down, trap the big ones, and build a turret, a projectile shield and a healing station, then hammer them up to level 3.',
    abilities: [
      { key: 'PASSIVE', name: c.passive.name, tags: [`${c.passive.perKill} scrap a kill`, `${c.resource.max} max`],
        desc: `Every kill drops ${c.passive.perKill} scrap where the enemy fell: walk over it to pick it up before it rusts away (you hold up to ${c.resource.max} and start with ${c.resource.start}). Scrap pays for building, repairing and upgrading.` },
      { key: 'LMB', icon: 'primary', name: 'Nail Gun', tags: [`${c.nails.damage} dmg`, `${pct(c.nails.bleedChance)} bleed`],
        desc: `With the nail gun in hand, hold LMB to spray nails. Each one has a ${pct(c.nails.bleedChance)} chance to make its target bleed for ${c.nails.bleedDps * c.nails.bleedTime} damage over ${sec(c.nails.bleedTime)}.` },
      { key: 'LMB', icon: 'secondary', name: 'Hammer', tags: [`${c.hammer.damage} dmg`, `repair: ${c.hammer.repairCost} scrap`],
        desc: `With the hammer in hand, LMB swings it: it knocks enemies back, and works on your build in reach. A hurt build is repaired (${c.hammer.repairCost} scrap a swing, ${pct(c.hammer.repair)} of its health). A whole one moves toward its next level: 3 swings, each costing scrap. Not enough scrap and the swing is refused.` },
      { key: 'RMB', icon: 'secondary', name: 'Swap', tags: ['nail gun > hammer'],
        desc: 'Swap the tool in your hand: the nail gun or the hammer. The RMB slot shows the one you would swap to.' },
      { key: 'F', icon: 'f', name: 'Scrap Trap', tags: [`${sec(c.trap.hold)} hold`, 'works on bosses', `+${c.trap.scrap} scrap a tick`, `${c.trap.charges} charges`, `${sec(c.trap.cooldown)} each`],
        desc: `Throw a trap at the cursor. The first enemy to come near is caught and held for ${sec(c.trap.hold)}, bosses included. While it's held the trap grinds it for ${c.trap.damage} damage every ${sec(c.trap.tick)}, and every tick spits ${c.trap.scrap} scrap out onto the floor for you to pick up.` },
      { key: 'E', icon: 'e', name: 'Blueprints', tags: [`${c.blueprints.cost} scrap`, `${sec(c.blueprints.buildTime)} to build`, 'one of each'],
        desc: `Your three blueprints float out. Point at one and left click, then left click where it should go (right click or E cancels). It takes ${sec(c.blueprints.buildTime)} to build and costs ${c.blueprints.cost} scrap. Pick the blueprint of a build that's standing to pack it up: it keeps its level and health, and putting it down again is free. Some enemies go after builds. They count as your followers.` },
      { key: 'BUILD', icon: 'e', name: B.turret.name, tags: ['3 levels', `upgrades: ${ups('turret')}`],
        desc: `Shoots the nearest enemy from two barrels. Level 2 becomes a minigun that fires incredibly fast. Level 3 mounts two miniguns and a rocket pod that fires ${B.turret.levels[2].rockets} heat-seeking rockets every few seconds.` },
      { key: 'BUILD', icon: 'e', name: B.shield.name, tags: ['3 levels', `upgrades: ${ups('shield')}`],
        desc: `Zaps enemy shots out of the air, but overheats after ${sec(B.shield.levels[0].heat)} of firing. Level 2 fires faster and also zaps enemies, a little damage that slows them. Level 3 never overheats, reaches farther, and its zaps slow enemies drastically.` },
      { key: 'BUILD', icon: 'e', name: B.heal.name, tags: ['3 levels', `upgrades: ${ups('heal')}`],
        desc: `Heals heroes standing near it. Level 2 also shoots a bolt at the most hurt hero every ${sec(B.heal.levels[1].boltEvery)}, healing ${pct(B.heal.levels[1].bolt)} of their max health. Level 3 heals a far wider area, and also mends your other builds standing in it.` },
      { key: 'Q', icon: 'q', name: 'Overclock', tags: [`charge: deal ${c.ult.charge} dmg`, sec(c.ult.time), `builds x${c.ult.rate} speed`],
        desc: `For ${sec(c.ult.time)} every build works ${pct(c.ult.rate - 1)} faster and can't be hurt, and you run ${pct(c.ult.speed - 1)} faster. You also get ${c.ult.scrap} scrap at once.` },
    ],
  };
};

HERO_GUIDE.rocketeer = (c) => ({
  role: 'Damage - Demolition',
  difficulty: 2,
  blurb: 'Blows everything up. Splash damage from range, rocket jumps out of trouble, and a giant rocket that flattens walls.',
  abilities: [
    { key: 'PASSIVE', name: c.passive.name, tags: [],
      desc: `Your own rockets never hurt you or your allies, and your blasts knock enemies ${pct(c.passive.knockback - 1)} further. And if you go down, the three rockets on your back go off: a ${c.passive.lastStand.damage} damage blast round you that leaves the ground burning. The panel under your health shows the rockets loaded.` },
    { key: 'LMB', icon: 'primary', name: 'Old Rocket Launcher', tags: [`${c.rocket.damage + c.rocket.splash} direct`, `${c.rocket.splash} splash`, `${c.resource.max} ammo`],
      desc: `Fire a rocket that explodes on whatever it hits, hurting every enemy nearby. You hold ${c.resource.max} rockets; a moment after you stop firing they reload one at a time (one every ${sec(c.resource.reload)}).` },
    { key: 'RMB', icon: 'secondary', name: 'Rocket Jump', tags: [`${c.jump.damage} dmg`, `${sec(c.jump.cooldown)} cd`],
      desc: `Hold to charge, aiming with the cursor: a ring shows where you'll land and a red ring the blast at your feet. Let go to fire a rocket into the floor (hurting enemies around you) and fly up to ${c.jump.maxDistance} px, over obstacles. The longer you charge, the longer you stay up (${sec(c.jump.flightTime[0])} to ${sec(c.jump.flightTime[1])}), and nothing can hurt you in the air. You can call in a Barrage while you're up there.` },
    { key: 'E', icon: 'e', name: 'Barrage', tags: [`${c.barrage.damage} dmg each`, `${sec(c.barrage.cooldown)} cd`],
      desc: 'Press E, then left click an area to rain rockets on it (right click or E cancels): one rocket for every rocket in your launcher (it empties it), spread evenly over the area. Works mid rocket jump.' },
    { key: 'F', icon: 'f', name: 'Ammo Pack', tags: [`${c.ammoPack.charges} packs`, `${sec(c.ammoPack.cooldown)} each`],
      desc: `Drop an ammo pack at your feet that refills your launcher on the spot. You carry ${c.ammoPack.charges}; each one restocks on its own.` },
    { key: 'Q', icon: 'q', name: 'IBFR', tags: [`charge: deal ${c.ult.charge} dmg`, `${c.ult.damage} dmg`],
      desc: `The Insanely Big F*cking Rocket. It weaves toward the cursor and goes off on whatever it hits: a massive blast that knocks down every wall and obstacle near it and leaves the ground burning for ${sec(c.ult.fireTime)}, setting enemies alight.` },
  ],
});

/** The guide for a hero class. */
/** One short line per ability for the in-game hover tooltip: HERO_TIPS[id][icon]. */
const HERO_TIPS = {
  warrior: {
    primary: 'Wide sword swings, side to side.',
    secondary: 'Hold: shield blocks shots and shockwaves.',
    bash: 'Shield up + LMB: lunge, stun enemies.',
    e: 'Piercing wave that slows enemies.',
    f: 'Rush straight ahead, stunning. F stops.',
    q: 'Charge up, then a huge line strike.',
  },
  ranger: {
    primary: 'Piercing arrow.',
    secondary: 'Turn invisible and faster.',
    e: 'Next arrows fire faster and harder.',
    f: 'Then LMB fire arrow (burns), RMB ice arrow (freezes).',
    q: 'Place a circle; arrows rain on it.',
  },
  mage: {
    primary: 'Homing magic orbs.',
    secondary: 'Exploding ball, wide area.',
    e: 'Click an enemy: lightning strikes and chains.',
    f: 'Become a fast bird. Can\'t attack.',
    q: 'Place a circle that drains enemies for mana.',
  },
  rogue: {
    primary: 'Throw a fan of daggers.',
    secondary: 'Dash through enemies, untouchable.',
    e: 'Block the next hit for energy and speed.',
    f: 'Next LMB: a storm of daggers.',
    q: 'Vanish; shadow clones hunt enemies.',
  },
  priestess: {
    primary: 'Beam of light at the cursor.',
    secondary: 'Homing missiles that mark enemies.',
    e: 'Healing rune at your feet.',
    f: 'Shield an ally (LMB) or yourself (RMB).',
    q: 'Costs light orbs. Charge, then throw a stunning light bomb.',
  },
  bard: {
    primary: 'Strum a fan of magic notes.',
    secondary: 'Swap tune: speed or healing.',
    e: 'Allies attack faster and harder.',
    f: 'Lullaby puts nearby enemies to sleep.',
    q: 'Wave of notes that weakens enemies.',
  },
  rocketeer: {
    primary: 'Exploding rocket. Reloads one at a time.',
    secondary: 'Hold to charge, release to rocket jump.',
    e: 'Pick an area, click: rain your rockets on it.',
    f: 'Refill your rockets.',
    q: 'Giant rocket: destroys obstacles, leaves fire.',
  },
  baker: {
    primary: 'Lob a cake. Splats leave slowing icing.',
    secondary: 'Flour cloud: enemies wander confused.',
    e: 'Next throw: pastries that heal + sugar rush.',
    f: 'Oven: draws enemies, blocks shots, blows up in 5s.',
    q: 'Drop a massive cake: squashes and stuns.',
  },
  cardmaster: {
    primary: 'Three cards that burst on what they hit.',
    spade: 'Heavy slash. Executes enemies below half HP, but not bosses.',
    club: 'Explosive shot: knocks back and stuns.',
    heart: 'Cleanse and heal everyone around you.',
    diamond: 'Three volleys that weaken and bleed.',
    e: 'Switch to your other deck\'s trick.',
    f: 'Pick 2 of 4 decks, after 3s out of the fight.',
    q: 'Costs 2 cards. Ally or you: more damage, far less taken.',
  },
  paladin: {
    primary: 'Hold: spin. Let go: launch. Longer spin, further throw.',
    secondary: 'Bounces off walls and enemies, stuns, flies back.',
    e: 'Dome: everyone inside takes half damage.',
    f: 'Team speed boost and 50 overhealth.',
    q: 'Slam: cracks knock down and hold all enemies, even bosses.',
  },
  gunslinger: {
    gun_pistol: 'Fans every bullet in the six-shooter, then reloads itself.',
    gun_shotgun: 'Close-range buckshot. Reloads a shell at a time.',
    gun_rifle: 'Pierces every enemy in its line. Reloads a round at a time.',
    secondary: 'Swap to the next gun. Holstered guns reload in 5s.',
    e: 'Dahlia runs in a straight line: step in her path to ride. E again launches her.',
    f: 'Nearest enemy takes more from you, drops more gold.',
    q_pistol: 'Six shooter ult: 3 waves of fast burning bullets.',
    q_shotgun: 'Shotgun ult: a fan blast, then explosive shells that fly twice as far.',
    q_rifle: 'Rifle ult: stand still, 3 huge shots that execute below half HP. Q again to stop.',
  },
  engineer: {
    primary: 'Hold: nails. Some make enemies bleed.',
    hammer: 'Hit enemies; repair and upgrade your builds (costs scrap).',
    secondary: 'Swap between the nail gun and the hammer.',
    e: 'Blueprints: pick one, click to build it (50 scrap). Pick again to pack it up.',
    f: 'A trap that holds one enemy (even bosses) and makes scrap. 2 charges.',
    q: 'Builds work faster and can\'t be hurt; you run faster; +100 scrap.',
  },
};

function heroGuide(id) {
  return HERO_GUIDE[id](CONFIG.classes[id]);
}

/**
 * Stats shown in the hero panel, with the first `enhancements` of CONFIG.enhancements taken on
 * (the same sums as applyEnhancements): key, label, value text, and a 0-1 bar (null = no bar).
 * The bars are scaled against the toughest base hero, so an enhanced one can run past it a little.
 */
function heroStats(id, enhancements = 0) {
  const c = CONFIG.classes[id];
  const all = Object.values(CONFIG.classes);
  const maxHp = Math.max(...all.map((k) => k.hp));
  const maxSpeed = Math.max(...all.map((k) => k.speed));
  let hp = c.hp;
  let speed = c.speed;
  let dodge = c.passive.dodgeCooldown || CONFIG.player.dodge.cooldown;
  let critRate = c.crit?.chance ?? CONFIG.player.critChance;
  let cooldowns = 1;   // ability cooldowns, as a share of their normal length
  for (const t of CONFIG.enhancements.slice(0, enhancements)) {
    if (t.hp) hp += t.hp;
    if (t.speed) speed += t.speed;
    if (t.crit) critRate += t.crit;
    if (t.dodge) dodge = Math.max(0.3, dodge - t.dodge);
    if (t.cooldowns) cooldowns *= 1 - t.cooldowns;
  }
  const critDamage = c.crit?.multiplier ?? CONFIG.player.critMultiplier;
  const stats = [
    { key: 'hp', label: 'HEALTH', value: `${hp}`, bar: hp / maxHp, color: '#e84a4a' },
    { key: 'speed', label: 'SPEED', value: `${speed}`, bar: speed / maxSpeed, color: '#6cff7a' },
    { key: 'crit', label: 'CRIT RATE', value: pct(critRate), bar: critRate / 0.3, color: '#ffd34a' },
    { key: 'critDamage', label: 'CRIT DAMAGE', value: `x${critDamage}`, bar: (critDamage - 1) / 1.5, color: '#ff9a2a' },
    { key: 'dodge', label: 'DODGE', value: `${sec(Math.round(dodge * 100) / 100)} cd`, bar: CONFIG.player.dodge.cooldown / dodge / 1.6, color: '#8ad8ff' },
    { key: 'cooldowns', label: 'ABILITY CD', value: pct(cooldowns), bar: null, color: '#c8a0ff' },
  ];
  if (c.resource) {
    const regen = c.resource.reload ? `1 per ${sec(c.resource.reload)}` : c.resource.regen ? `+${c.resource.regen}/s` : 'no regen';
    stats.push({ key: 'resource', label: c.resource.name, value: `${c.resource.max} (${regen})`, bar: null, color: c.resource.color });
  }
  stats.push({ key: 'ult', label: 'ULTIMATE', value: `deal ${c.ult.charge} dmg`, bar: null, color: '#c08aff' });
  return stats;
}

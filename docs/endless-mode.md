# Endless Dungeon (design notes)

Status: **Phase 1 (the baseline mode) and Phase 2 (the shop break) are built.** Phases 3-7 are still to do. Open questions are at the bottom.

## Core loop

1. **Round** (changed 2026-12-22): the party is in a **huge arena** (75x51 tiles, about 4.5x the old
   33x21), cut into 3x3 blocks that each get their own obstacle pattern, spikes or lava, and barrels.
   A round is a **60 s timed fight**: enemies **keep spawning** the whole time (kill as many as you can,
   or just survive). Only the clock is shown. When it runs out, whatever is left vanishes and the round
   is won. New enemies appear 300-620 px from a hero, so they don't take ages to walk over. Once
   **10 or fewer** enemies are up, small red arrows at the screen's edge point to the ones off screen.
   Boss rounds are unchanged. Settings: `CONFIG.endless.timed`, `arena`, `arenaZones`.
2. **Shop break**: once the round is cleared, a **portal appears in the centre of the room** and the
   shop opens. The break lasts **80 s**, or **5 s** once every player has pressed **Ready**.
3. **Next room**: the portal takes the party to a new room for the next round, through the portal loading
   screen (2.4 s, `js/game/portalScreen.js`). The stage's song starts from the beginning each round.
4. Repeat until the party falls. The goal is to reach the highest level you can.

## Levels and stages

- Levels are shown as `stage-round`: `1-1 ... 1-5`, `2-1 ... 2-5`, and so on.
- Every `X-5` round is a **boss** round.
- Each stage rolls a **random theme** (Graveyard, Castle, Ancient Ruins, Fiery Fortress).
- A theme always uses its **stage 3 roster**: every one of its enemies can appear, stage-exclusives
  included, with no exceptions.
- **Health is restored to full after every stage** (after the X-5 boss). Between rounds inside a
  stage it is not; potions are the way to heal.

## Bosses

- Picked **at random** from every boss of the stage's theme, deeper bosses included:
  - Graveyard: Phantom King, Deathbringer
  - Castle: Prince, Princess, Queen, King
  - Ruins: Clay Golem, Guardian
  - Fortress: Flameworm, Dragon Lord
- The party arrives **straight in the boss's room**; after the 2.5 s countdown the boss makes its entrance.
- **A swarm of weak monsters keeps coming during the fight** (made bigger 2026-12-22: bosses were too
  weak, and the answer is more monsters, not a stronger boss). They come from a short list of the
  theme's simple enemies (40% HP, 45% damage, 85% speed), in groups: the first after 4 s, then a group of
  2 every 3.5 s with up to 7 up (second phase: every 4.5 s, up to 6). Each stage after the first adds
  +0.5 to the group (up to 5 / 4) and +1.5 to the cap (up to 16 / 14). The boss's own minions count
  towards that cap. They vanish when the boss dies and rarely drop coins (no farming).
  Bosses also call fewer minions of their own here (`bossAdds.own`).
- To make room for them, bosses are **easier than in the dungeons** (x0.75 HP and damage on the round's
  scale). All of it is in `CONFIG.endless.boss` and `CONFIG.endless.bossAdds`.
- Their stats are **normalised so each is about equally hard**. Some bosses are designed easier than
  others (for example the Prince vs the King), so each boss gets its own endless hp and damage
  multipliers on top of the stage scaling.

## Coins and the shop

- Coins come from killing monsters. More kills means more coins.
- The shop shows **3 cards** at a time.
  - Buy **as many as you like**; a bought card is **replaced** by a new one.
  - **Reroll** all three for coins if none of them appeal.
  - Keep shopping until you press **Ready** (or the break ends).
- Cards are:
  - upgrades from **the endless upgrade pool** (below)
  - potions
- **Upgrades stack.** The same upgrade can be bought again to make it stronger.

## The endless upgrade pool

- Endless has **its own upgrade pool**. It does **not** use the main dungeons' upgrade list.
- Most cards are **new upgrades made for this mode**. Cards marked * are **carried over** from the
  main game, reworked to stack.
- Common to Super Rare cards stack: each one states what one copy gives and what each extra copy
  adds. Some have a stack cap.
- **Legendary and Mythical cards are one-time.** Once you own one, it is never offered to you again.
- **All damage reduction together is capped at 30%** (Premium Milk, Thick Hide and any later
  sources), so enemy hits always matter.
- **Mythical cards are class cards.** They are only offered to their own hero, and each one changes
  how one of that hero's abilities works.

### Rarity

| Rarity | Colour | Base chance per card | Price | Feel |
| --- | --- | --- | --- | --- |
| Common | white | 40% | x1 | steady stat growth |
| Uncommon | green | 28% | x1.4 | solid boosts and sustain |
| Rare | blue | 17% | x2 | changes how you play |
| Super Rare | purple | 9% | x3 | a build starts to form |
| Legendary | gold | 5% | x4.5 | a big power spike |
| Mythical | shining red | 1% | x6 | your hero's signature move, transformed |

- The weights shift toward rarer cards each stage, for example +1% Legendary and +0.5% Mythical per
  stage, taken from Common, with a cap. A run should start seeing Legendaries around stage 3-4 and
  Mythicals around stage 5+.
- Prices are `base x rarity x stage price`: base 15, so 15 / 21 / 30 / 45 / 68 / 90 at stage 1, +25% per
  stage after that (the same all through a stage). Rerolls: 5, then +3 each time, back to 5 every break.
- The card frame, glow and reveal sound scale with rarity. A Mythical gets a red shine and a fanfare.

### Common

| Upgrade | 1 copy | Each extra copy | Cap |
| --- | --- | --- | --- |
| Sharpened Edge | +6% damage | +6% | - |
| Quick Hands | +6% attack speed | +6% | - |
| Iron Skin | +30 max HP | +30 | - |
| Keen Eye | +3% crit chance | +3% | 10 |
| Quick Feet | +5% move speed | +5% | 6 |
| Bounty Hunter | +1 coin per kill | +1 | 5 |
| Coin Siphon* | kills: 15% chance of +3-5 coins | +10% | 4 |
| Higher Potion Dosage* | healing potions +25% | +25% | 4 |
| Life Leech* | +8% heart drop chance | +6% | 4 |
| Bouncy!* | projectiles bounce off walls once | +1 bounce | 4 |
| Longer Reach* | melee reach +12% | +12% | 3 |
| Energy Drink* | energy regen +25% | +25% | 4 |

### Uncommon

| Upgrade | 1 copy | Each extra copy | Cap |
| --- | --- | --- | --- |
| Brutal Crits | +20% crit damage | +20% | - |
| Vital Heart* | +100 max HP | +100 | - |
| Fighting Spirit* | +10% attack and move speed | +10% attack, +5% move | 4 |
| Focus | ability cooldowns 8% shorter | +8% | 5 |
| Second Wind | dodge recharges 10% faster | +10% | 4 |
| First Strike | hits on enemies above 80% HP deal +40% damage | +20% | 4 |
| Wave Breaker | clearing a wave heals 4% max HP | +4% | 5 |
| Revitalising Blood* | regenerate 2 HP/s | +2 HP/s | 4 |
| Thick Hide | take 5% less damage | +5% | 3 |
| Premium Milk | take 1% less damage | +1% | - (counts toward the 30% cap) |
| Free Reroll* | 1 free reroll each break | +1 | 3 |
| Stronger Buddies* | pet +60% HP and bigger | +40% HP | - |
| Total Loyalty* | pet attacks 50% faster | +25% | 4 |

### Rare

| Upgrade | 1 copy | Each extra copy | Cap |
| --- | --- | --- | --- |
| Perfect Dodge | dodging through an attack gives +30% damage for 3 s | +15%, +1 s | 4 |
| Afterimage | a dodge leaves a burst where you started (40 damage) | +30 damage, bigger | 5 |
| Killing Spree | each kill gives +3% attack speed for 4 s, up to 5 stacks | +5 max stacks | 4 |
| Chain Spark | every 5th hit arcs lightning to 2 nearby enemies | +1 target, +damage | 5 |
| Bleeding Edge | crits make enemies bleed for 30% of the hit over 3 s | +20% | 4 |
| Momentum | each second on the move gives +4% damage (up to 20%); lost when hit | +10% max | 3 |
| Revitalize | stand still for 1 s and a healing field grows under you: heals 2% max HP per second while you stay in it | +1% per second, bigger field | 4 |
| Radial Blast | every 10 hits, a small blue shockwave knocks back and damages the enemies right around you (60 damage) | 1 fewer hit needed (at least 5), +30 damage | 5 |
| Tesla Armour* | +25 HP; zap whoever hits you (10 s cooldown) | +25 HP, -2 s cooldown | 4 |
| Last Hurrah* | kills: 25% chance to explode | +10%, +15 damage | 5 |
| Adrenaline Rush* | hit: +40% attack speed for 4 s | +20%, +1 s | 3 |
| Blazeborn* | burn immunity, +30% fire damage | +30% fire | - |
| Heart of Frost* | chill/freeze immunity, freezes +50% longer | +50% | 3 |
| Piercing Crit* | crit shots pierce 5 enemies | +3 | - |
| Beatdown* | melee hits stack +2% melee damage (up to 20 stacks) | +10 max stacks | 3 |
| Discount Cards* | shop 10% cheaper | +10% | 3 |
| Backpack* | +2 potion slots | +1 | 3 |

### Super Rare

| Upgrade | 1 copy | Each extra copy | Cap |
| --- | --- | --- | --- |
| Glass Cannon | +25% damage, but take +15% damage | same again | 3 |
| Twin Strike | 15% chance a basic attack strikes twice | +10% | 5 |
| Overcharge | ultimate charges 25% faster | +25% | 4 |
| Executioner's Mark | hitting a non-boss enemy under 12% HP kills it outright | +4% | 4 (24%) |
| Orbiting Blades | 2 blades circle you, 20 damage each touch | +1 blade, +5 damage | 5 |
| Vampire Fang | heal 2% of damage dealt (at most 10 HP/s) | +2% | 3 |
| Blazing Boots | leave a trail of fire behind you while moving; enemies in it burn | +50% burn damage, longer trail | 4 |
| Lucky Meteor | each attack has an 8% chance to call a meteor down on an enemy (big hit, small blast) | +4% chance | 4 |
| Deadly Precision* | standing still doubles crit chance and crit damage | +50% more | 3 |
| Burst Dodging* | 2 dodges in a row, each recharging 60% slower | +1 dodge | 3 |

### Legendary (one-time)

| Upgrade | Effect |
| --- | --- |
| Phoenix Feather | once per stage, a fatal hit leaves you at 30% HP instead |
| Thunder God | every 3 s, lightning strikes the nearest enemy for 150 (scales with your damage) |
| Berserker's Pact | below 40% HP: +50% damage and attack speed |
| Time Slip | each dodge takes 2 s off every ability cooldown |
| Solar Shield | taking a hit releases a wave of solar fire: 80 damage to every enemy within 300px, setting them all on fire (10 s cooldown). Was Nova Heart. |
| Dragon's Breath | every 3 s (with an enemy in reach), breathe a fan of flames ahead of you: 60 damage and a burn to every enemy in it |
| Midas Touch | +50% coins from everything, and rerolls cost half |
| Phantom Dash | your dodge becomes a teleport: same distance, 2 charges, the same cooldown each. Where you land you burst into a cloud of darkness that confuses enemies in it. (With Burst Dodging, its extra dodges add to the 2 charges.) |
| Gambling | a slot machine at the side of the screen spins every 10 s of fighting, each kill taking 0.5 s off the wait (see below) |

#### Gambling: the slot machine (decided 2026-12-20)

- **Spins**: one spin every **10 seconds** of fighting; **each kill takes 0.5 s off** the wait (changed
  2026-12-20; it was every 10 kills). The timer pauses between rounds, so a jackpot is never wasted on
  a break. The machine rolls at the side of the screen. Kill counts (for luck) carry across rounds and stages.
- **Three results:**
  - **777 (jackpot)**: 0.1% base chance. For **30 seconds**: +50% damage, +50% move speed, fast
    healing regen (about 5% max HP per second, to tune) and every ability cooldown is cut to 1 second.
  - **Middle finger (unlucky)**: a flat 1% chance that luck never changes. Deals 20 damage to you.
    Assumed it can't take you below 1 HP.
  - **Anything else**: no win.
- **Luck**: every 25 kills adds +0.2% to the jackpot chance, with **no cap**. Hitting a jackpot resets
  the extra luck to 0.

### Mythical (class cards, 2 per hero, one-time)

Only offered to their own hero. One-time, like Legendaries.

| Hero | Upgrade | Effect |
| --- | --- | --- |
| Knight | Echoing Slash (built) | Slash Wave sends a second wave 0.25 s after the first: 45% less damage, 30% smaller, still pierces and slows |
| Knight | Unbreakable Bulwark | Barrier Shield sends 50% of the damage it blocks back out as a shockwave; Shield Bash stuns 1 s longer and hits in an arc |
| Archer | Storm of Arrows | Rapid Fire arrows split into 3 on hit |
| Archer | Elemental Mastery | Fire / Ice Arrow fires both at once and leaves a burning and freezing zone |
| Mage | Arcane Overflow | after Lightning, Magic Missiles cost no mana for 3 s and home in |
| Mage | Frostfire Cataclysm | Frostfire Ball bursts twice (fire, then ice) with double the radius |
| Rogue | Thousand Daggers | Dagger Fan throws 3 more daggers, and they fly back to you, hitting again |
| Rogue | Shadow Parry | a successful Parry makes you invisible for 2 s, and your next Swift Strike deals triple damage |
| Priestess | Sacred Prism | Ray of Light splits into 3 beams (the side ones at 50%) |
| Priestess | Aegis of Dawn | Guardian Aegis also heals 20% max HP and bursts with light when it ends |
| Bard | Encore | Inspire lasts twice as long and also gives +20% damage |
| Bard | Sonic Resonance | Magical Strumming notes bounce to 2 more enemies |
| Rocketeer | Cluster Payload | rockets split into 4 bomblets on impact |
| Rocketeer | Overclocked Ammo Pack | Ammo Pack also gives 4 s of free shots and 30% faster fire |
| Baker | Triple-Tier Toss | Cake Toss throws 3 cakes in a fan |
| Baker | Haunted Oven | the Oven shoots hot buns at enemies and explodes when destroyed |

### Left out of the endless pool

Chests of Alchemy, Mimic Sense, Silver Shield, The Last Defence, First Encounter (replaced by First
Strike), and the dark trader's three. The main game's gold-framed hero upgrades are replaced by the
Mythical class cards.
## What carries over from the main game

- **Pets** come along.
- Nothing else does: no forge, mount, hirelings, special rooms or blessings.

## Multiplayer

- Players can revive downed teammates, as in normal runs.
- **Solo and multiplayer are separate modes with separate leaderboards.**

## Rewards

- **Gems** are awarded based on how deep the run got, with more the deeper it goes.
- Each run gets a **score**, recorded on a leaderboard. Solo and multiplayer each have their own
  board.

## Saving

- An endless run is **saved every round**.
- If a player quits in the middle of a round, the run continues from the start of that round
  (enemies reset, and coins earned during that round are lost).

## Balance goals (separate from the main dungeons)

- The player should keep getting stronger and **feel powerful, even overpowered**, but stay
  **vulnerable to enemy attacks**. Dodging must stay important.
- Enemies scale too, but **avoid HP sponges**. Enemy HP must never grow to the point where enemies
  are a slog or impossible to kill.
- Lean scaling toward **enemy damage, attack pressure and numbers**, not health. Getting hit late
  should hurt a lot, so dodging is what keeps you alive.
- These numbers are tuned for this mode only; the set and random dungeons keep their own balance.

### Scaling sketch (to tune)

- 1-1 starts with the full stage 3 roster but at softer stats than the main dungeon's stage 3,
  because the player has no upgrades yet.
- Enemy damage grows steadily every round.
- Enemy HP grows slowly and is soft-capped, so the time to kill stays about the same as the player's
  damage grows from upgrades.
- A small speed increase, capped so attacks stay readable.
- Later rounds add pressure through **more enemies** (2026-12-22): faster spawns (every 1.6 s at 1-1,
  down to 0.55 s), more per spawn (2, up to 7), more up at once (10, up to 48) and a bigger opening lot
  (6, up to 22), not through more HP. Wave Breaker now heals every 15 s of a fight (there are no waves).
- **Faster scaling with hidden surges** (2026-12-22): damage grows +0.08 a round (was 0.07), spawn
  pacing grows faster, and at certain rounds (2-2, 3-3, 4-3, 5-2, 6-1, then every 4 rounds) there is a
  **surge the player is never told about**. Each one compounds with the ones before: enemy damage x1.18,
  numbers x1.15, time between spawns x0.9, +0.02 speed (still capped), hp only x1.04. So the curve turns
  exponential (damage at 5-2: about x4.8, vs x2.3 before). To keep it fair, each surge also quietly gives
  every hero +30% coins from kills, +25% flask healing and one more stage's worth of shop rarity shift.
  Settings: `CONFIG.endless.surges`; the hard limits on numbers are `timed.*.hard`.
- Coin income vs stage prices sets how fast the player gets stronger. This is the main dial for
  the "overpowered" feeling.

## Build plan

### Phase 1: the mode skeleton (DONE, 2026-12-20)

What was built:
- **Endless Dungeon** card at the gate (it replaces the old "???" card). Dev URL:
  `index.html?run=endless&class=mage&level=2-3`.
- `DungeonRun` mode `'endless'` (`js/game/run.js`, the `// ---------- endless ----------` section).
  `run.stage` stays 3, so every content lookup gives stage 3 content; `run.endless` holds
  `{ stage, round, theme, roundsCleared, bossesBeaten, countdown, breakLeft, ready }`.
- `FloorMap` option `endless: 'arena' | 'boss'` (`js/world/floor.js`). The arena is one 33x21 combat
  room with a mirrored obstacle pattern, spikes (or lava in the Fortress) and barrels. The boss round
  is just the boss's room.
- A 2.5 s countdown, then 4-7 waves. When the round is clear, a portal appears in the middle. Step into
  it (E) to ready up; once everyone standing is ready the break (80 s) drops to 5 s, and when the break
  ends everyone goes through.
- Boss on every X-5, picked at random from all of the theme's bosses, with `bossNormalise` factors.
  The next stage rolls a new theme (never the same one twice in a row), revives the downed and heals
  everyone to full.
- All settings are in `CONFIG.endless` (`js/config.js`).
- The HUD shows `ENDLESS <THEME> 2-3`, and the end screen says "Fell in the Castle, round 1-2".
- Gems on death: `perRound` x rounds cleared + `perBoss` x bosses beaten (a placeholder until Phase 5).
- Tested headless by stepping the game through 1-1 to 6-2 (five boss rounds, every theme) and a death.
  No errors.

Known gaps (later phases):
- Coins drop but there is no shop yet (Phase 2).
- Endless runs aren't saved. Starting one ends a saved normal run, as any new run does (Phase 5).
- Pets read `run.stage`, so they get the stage 3 damage bonus from 1-1. Revisit in the balance pass.
- Multiplayer starts through the same code path but is untested (Phase 6).

Original plan:
- An **Endless** option at the dungeon gate (solo) and a `?run=endless&level=2-3` dev URL.
- An endless run with its own **round counter** and scaling. Content lookups (`byStage`, enemy lists,
  `.stage` reads in about 90 places) are pinned to tier 3. Today's runs are hard-wired to 3 stages
  in `js/game/run.js`.
- An **arena room generator**: one big room per round with a predefined obstacle pattern in the
  theme's pieces (extending `ROOM_LAYOUTS`). Practice-boss mode already builds a small two-room
  floor, so the same approach can work here.
- A **wave spawner** that sends 4-7 waves drawn from the theme's full stage 3 roster, using the
  existing per-wave limits on heavy enemies and summons.
- When the round is clear, a **portal** appears in the centre and leads to the next room.
- The HUD shows `1-1`. A new theme is rolled for each stage. Running out of HP leads to a game-over
  screen.

### Phase 2: the shop break (DONE, 2026-12-20)

What was built (`js/game/endless.js`, settings in `CONFIG.endless.shop` and `CONFIG.endless.flask`):
- When a round is cleared, **Mira (potions) and Bram (upgrades) teleport in** above the portal: a
  pillar of light, a flash, and they're standing there. `DungeonRun.shopSpot` picks open floor near
  the portal, away from cover and lava. Talking to them opens their window straight away, without the
  usual dialogue.
- **Bram's window** (redesigned 2026-12-20): three floating, fanned-out enchanted cards over a turning
  rune circle, with drifting motes of magic. Cards are summoned in with a flash when the window opens,
  on a reroll, and in a bought card's place. Click a card to buy it. Each hero has their own 3 cards. Buy as many as you like; a bought card is
  replaced. Reroll costs 5, then +3 each time, and goes back to 5 at the next break. Prices are
  x the stage price, which rises +25% per stage and is the same through a stage. A **Ready** button
  and the break countdown are in the window. The window closes itself when the break ends.
- **Binding** (added 2026-12-20): each card has a **BIND** button in its corner. A bound card is chained to
  the table: rerolls leave it in place and it's still there at the next break, until you buy it (the binding
  is spent) or unbind it. Binding is free. If all three cards are bound, reroll is refused.
- **Mira's window**: the normal potion shelf, with a fresh stock every break, at the stage price.
- **Rarity**: card frames and tags use the rarity colours. Legendary gets a gold outline; Mythical
  pulses red. Rarity weights shift toward rarer cards each stage (`rarityShift`).
- **The flask**: a permanent small health potion (heals 40, more with Higher Potion Dosage), drunk
  with **H**, refilling 20 s after each use. It has its own slot right of the bag, with the key and
  the refill timer. In normal dungeons H still drinks bag potions.
- The break timer moved under the minimap, so it doesn't cover the shop.
- In solo the game keeps running while a shop window is open, so the 80 s break really counts down.
  The hero stands still meanwhile.
- New buy/reroll/ready commands go through `App.command`, so they work in multiplayer lockstep.

**Cards implemented now (49):**
- Common: Sharpened Edge, Quick Hands, Iron Skin, Keen Eye, Quick Feet, Bounty Hunter, Higher
  Potion Dosage (stacks), Coin Siphon*, Life Leech*, Bouncy!*, Longer Reach*, Energy Drink*
- Uncommon: Brutal Crits, Vital Heart, Fighting Spirit, Focus, Second Wind, First Strike, Wave
  Breaker, Revitalising Blood, Thick Hide, Premium Milk, Free Reroll, Stronger Buddies*, Total Loyalty*
- Rare: Radial Blast, Revitalize, Discount Cards (stacks), Tesla Armour*, Last Hurrah*, Adrenaline
  Rush*, Blazeborn*, Heart of Frost*, Piercing Crit*, Beatdown*, Backpack*
- Super Rare: Glass Cannon, Executioner's Mark, Vampire Fang, Deadly Precision*, Burst Dodging*
- Legendary: Phoenix Feather, Thunder God, Berserker's Pact, Time Slip, Solar Shield, Dragon's Breath,
  Midas Touch, Gambling (the slot machine sits at the left of the screen, under the hero panel)
- Testing: type **gambling** during an endless run to get Gambling free (`Endless.cheatWords`; it goes
  through a command, so it also works in multiplayer).

\* These use the main game's upgrade as-is, so **for now they're one copy only** (their stacking
rules come in Phase 4).

**Still to make (Phase 4)**: Perfect Dodge, Afterimage, Killing Spree, Chain Spark, Bleeding Edge,
Momentum, Twin Strike, Overcharge, Orbiting Blades, Blazing Boots, Lucky Meteor, Phantom Dash,
the other 15 Mythical class cards (the Knight's Echoing Slash is built), and stacking for the carried-over cards. (Every
card has its own painted icon, in `js/gfx/upgradeSprites.js`.) Until a hero has Mythicals, their Mythical roll
falls back to the nearest rarity that has cards.

Original plan:
- Coins from kills, tuned for this mode.
- A **3-card shop UI**: buy several, bought cards are replaced, paid reroll, potions mixed in.
- **The endless upgrade pool**: a separate list (for example `ENDLESS_UPGRADES`) with stack counts
  (`upgradeLevels[id] = n`). Carried-over upgrades get endless versions, so the main dungeons'
  upgrades stay unchanged. Start with a first batch of about 15-20 cards; the rest come in Phase 4.
- Prices by stage.
- The break (now 80 s), the Ready button, and the 5 s countdown once everyone is ready.

### Phase 3: bosses and stages
- An X-5 boss room that reuses the existing boss arenas.
- A random boss from the theme, with a **per-boss normalisation table**.
- A full heal after each stage.

### Phase 4: the full upgrade pool
- The rest of the new endless upgrades, plus the carried-over ones, all balanced to stack.

### Phase 5: rewards and saving
- Gems by depth, the score formula, and local leaderboards (solo and multiplayer).
- Saving every round and **Continue** from the menu.

### Phase 6: multiplayer
- An Endless (multiplayer) mode.
- Shop rolls, purchases, ready votes and the break timer go through the lockstep input path.
- Revives, and party-size scaling.

### Phase 7: balance pass
- Time-to-kill and damage-taken curves by level, and boss normalisation checks.

## Decisions (2026-12-20)

1. **Leaderboard**: local to this device for now (on the profile). Score data is kept in a shape
   that could be uploaded later if an online board is ever added.
2. **Score**: `rounds cleared x 1000 + kills x 10 + bosses beaten x 2500` (first draft, to tune).
3. **Shop and portal**: the portal appears in the centre when the round is cleared. When the break
   ends (80 s, or 5 s once everyone is ready) it pulls the whole party through together.
4. **Quitting mid-round**: the run resumes at the start of that round. Enemies reset, and coins
   earned during that round are lost.
5. **Multiplayer downed players**: teammates can revive them, and anyone still down gets back up at
   the start of the next stage.
6. **Carry-overs**: the list above.
7. **Hero cards**: replaced by the Mythical class cards (2026-12-20).
8. **Rarity**: six tiers: Common, Uncommon, Rare, Super Rare, Legendary, Mythical (class cards).

## Open questions

- Review the upgrade pool (six rarities, Mythical class cards): keep, cut, change, or add your own ideas.
- Gambling: can the middle finger kill you, or does it stop at 1 HP (assumed it stops at 1 HP)?

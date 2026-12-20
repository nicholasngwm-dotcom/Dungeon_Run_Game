# Card Master

Status: **in the game.** Class id `cardmaster`; try him with `index.html?class=cardmaster&practice`.

- Rules: `js/entities/player/cardmaster.js`
- Art: `js/gfx/heroes/cardmaster.js`
- Numbers: `CONFIG.classes.cardmaster`, `CONFIG.buffs.royal` and `CONFIG.buffs.mend` in `js/config.js`

## Look

![The Card Master](card-master.png)

A gambler-sorcerer: a wide-brimmed black hat, long dark hair and a short beard, antique gold on his shoulders and
collar, a black leather coat and a short black cape lined in crimson. Everything he owns and casts is black, crimson, ivory
and old gold, like a real deck. Colour doesn't tell the four suits apart, so the suit in hand is shown by its **symbol
on the head of his staff** (and on the HUD).

He holds the staff in one hand and a fan of cards in the other. Both arms are posed every frame
(`CardMaster.drawArms`), so only the hand doing the work moves:

| Hand | Moves |
|---|---|
| Staff | Spade slash (swung across the front), Club shot (thrust at the target), Staff Slam (driven into the floor) |
| Cards | Card Throw and Diamond volleys (flicked, then the fan refills), Heart (flung in a circle overhead), Royal Flush (fan held high), E and F (the fan shuts and reopens) |

## Kit

225 HP, speed 190, 4 magic cards. He starts with the spade and heart decks.

| Key | Ability | What it does |
|---|---|---|
| LMB | Card Throw | 3 cards in a shotgun spread, free; each bursts on enemies and walls. 16 damage a card, small splash, every 0.55 s |
| RMB | Card Trick | Performs the selected trick for 1 card. 0.6 s between tricks |
| E | Trick Selection | Switches between the tricks of his 2 decks |
| F | Swap Decks | Picks 2 of the 4 decks, even mid-fight, after 3 s without attacking or taking damage. Getting hurt closes the choice |
| Q | Royal Flush | Needs a full ultimate charge and 2 cards: he (left click) or the ally at the cursor (right click) deals 40% more damage and takes 60% less for 8 s |

| Trick | What it does |
|---|---|
| Spade | A staff slash in front of him: 280 damage, and it executes enemies below 50% HP. **It does not execute bosses:** below 50% HP they take 1.5x its damage instead |
| Club | One shot that explodes for 120 damage, knocks back and stuns for 2 s |
| Diamond | 3 volleys of 5 cards, 18 damage each; weakens for 4 s and bleeds 10 a second for 3 s |
| Heart | Healing cards burst all round him (reach 150): cleanses, heals 30 at once and 50 over 5 s. Never hurts enemies |

## Magic cards

One card comes back every 10 s. Mana potions and mana regeneration do nothing for him; the only other way to get a
card is Magic Replenishment.

## Hero upgrades

- **Magic Replenishment**: basic attacks that hit have a 25% chance to restore a card, at most once every 10 s.
- **Staff Slam**: new ability on V. A small shockwave: 70 damage and knockback to enemies, 35 healing to him and nearby
  allies, 8 s cooldown.

## Elsewhere in the game

- The blacksmith forges him **Magic Gloves**: the middle card of Card Throw deals more damage and bursts wider.
  Rare +5% damage and +50% radius, epic +10% and +100%, legendary +15% and +150%. Mythical is legendary's boost on all
  3 cards. Damage is rounded up, so a 16 damage card hits for 17, 18 or 19.
- His nook is at the west end of the hall of heroes' third row (the hall holds four heroes to a row and grows south).
- He has no hero-statue blessing yet.

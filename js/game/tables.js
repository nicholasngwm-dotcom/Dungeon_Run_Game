// The enchanting table and the alchemy table, in the lobby's library and the practice range's: free
// upgrades and potions to try out; and, in the range, the blacksmith's weapon attachments. Heroes are made afresh for every run, so nothing taken here goes
// into a game. Everything arrives as a 'table' command (see Game.applyCommand), applied on the same
// tick on every machine.

/** Upgrades that only do something in a dungeon (shops, chests, coins, stages): shown in the tome, not bound here. */
const DUNGEON_ONLY_UPGRADES = new Set(['chestsOfAlchemy', 'coinSiphon', 'discountCards', 'mimicSense', 'freeReroll', 'soulreap']);

const Tables = {
  /** Why this hero can't bind upgrade u here ('' if they can). */
  refusal(hero, u) {
    if (u.hero && u.hero !== hero.classId) return `${CONFIG.classes[u.hero].name.toUpperCase()} ONLY`;
    if (DUNGEON_ONLY_UPGRADES.has(u.id)) return 'ONLY WORKS IN A DUNGEON';
    if (u.id === 'resurrect' && !App.game?.practice) return 'TRY IT ON THE PRACTICE RANGE';   // (its ally dummy can be knocked down)
    return '';
  },

  /** Upgrades this hero can bind at the table. */
  stock(hero) { return SHOP_UPGRADES.filter((u) => !this.refusal(hero, u)); },

  /**
   * cmd.do: 'upgrade' (binds cmd.id, or takes it off again) | 'all' | 'clear' | 'drink' | 'take' (potion cmd.id)
   * | 'forge' (fits the hero's attachment in rarity cmd.id, or takes it off again: practice range only).
   */
  apply(world, hero, cmd) {
    const mine = hero === world.localPlayer;
    const deny = (text) => {
      if (!mine) return;
      Sound.play('denied');
      world.events.onToast?.(text);
    };
    switch (cmd.do) {
      case 'upgrade': {
        const u = Object.hasOwn(UPGRADE_BY_ID, cmd.id) ? UPGRADE_BY_ID[cmd.id] : null;
        if (!u || this.refusal(hero, u)) return;
        if (hero.upgradeLevels[u.id]) {
          if (!this.unbind(hero, u)) deny('EMPTY THE EXTRA BAG SLOTS FIRST');
          else if (mine) Sound.play('uiClick');
        } else {
          this.bind(hero, u);
          Upgrades.bindFx(world, hero, u);
          if (mine) Sound.play('pickup');
        }
        break;
      }
      case 'all':
        for (const u of this.stock(hero)) if (!hero.upgradeLevels[u.id]) this.bind(hero, u);
        Upgrades.bindFx(world, hero, { name: 'Every enchantment', color: '#c8a0ff' });
        if (mine) Sound.play('pickup');
        break;
      case 'clear': {
        const stuck = Object.keys(hero.upgradeLevels).filter((id) => !this.unbind(hero, UPGRADE_BY_ID[id]));
        if (stuck.length) deny('EMPTY THE EXTRA BAG SLOTS FIRST');
        else if (mine) Sound.play('uiClick');
        break;
      }
      case 'drink': {
        const pot = Object.hasOwn(POTIONS, cmd.id) ? POTIONS[cmd.id] : null;
        if (!pot) return;
        if (!hero.drink(pot, world)) deny("THAT WON'T DO ANYTHING RIGHT NOW");
        break;
      }
      case 'take': {
        if (!Object.hasOwn(POTIONS, cmd.id)) return;
        if (!hero.addItem(cmd.id)) deny('YOUR BAG IS FULL');
        else if (mine) Sound.play('pickup');
        break;
      }
      case 'forge': {
        if (!world.practice || !Object.hasOwn(FORGE_RARITIES, cmd.id)) return;
        const had = hero.forged?.rarity;
        Forge.unequip(hero);
        if (had === cmd.id) {
          if (mine) Sound.play('uiClick');
          break;
        }
        const f = { item: Forge.itemFor(hero.classId), rarity: cmd.id };
        Forge.equip(hero, f);
        Upgrades.bindFx(world, hero, { name: Forge.title(f), color: FORGE_RARITIES[f.rarity].color });
        if (mine) Sound.play('blockClang');
        break;
      }
      default: return;
    }
    if (mine) world.events.onTable?.();
  },

  bind(hero, u) {
    hero.upgradeLevels[u.id] = 1;
    u.apply?.(hero);
  },

  /** Takes an upgrade's effect off again. False if it can't come off yet (a Backpack with its extra slots in use). */
  unbind(hero, u) {
    if (u.canSell && !u.canSell(hero)) return false;
    delete hero.upgradeLevels[u.id];
    u.remove?.(hero);
    return true;
  },

  /** A hero swapped or got back up (lobby, practice range): the new one keeps the bag, every enchantment it can use and its attachment's rarity. */
  carry(old, fresh) {
    for (const id of Object.keys(old.upgradeLevels)) {
      if (!this.refusal(fresh, UPGRADE_BY_ID[id])) this.bind(fresh, UPGRADE_BY_ID[id]);
    }
    if (old.forged) Forge.equip(fresh, { item: Forge.itemFor(fresh.classId), rarity: old.forged.rarity });
    fresh.hp = fresh.maxHp;
    fresh.inventory = old.inventory.map((s) => s && { ...s });
  },
};

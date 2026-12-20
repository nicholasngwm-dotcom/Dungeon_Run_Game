// Borin's forge in the practice range: the attachment he makes for your hero's weapon, in all four
// rarities. Fit any of them for free to try it out (in a dungeon you pay, and the rarity is up to the
// anvil). It's gone once a game starts (see Tables).

const ForgeGuide = {
  open() {
    this.render();
    Menus.show('smith');
  },

  /** Something was fitted or taken off: redraw it, if it's open. */
  refresh() { if (!document.getElementById('screen-smith').classList.contains('hidden')) this.render(); },

  render() {
    const hero = App.game.localPlayer;
    const id = Forge.itemFor(hero.classId);
    const item = FORGE_ITEMS[id];
    document.getElementById('smith-item').textContent = `${item.name.toUpperCase()}: ${item.blurb}`;
    document.getElementById('smith-list').innerHTML = FORGE_ORDER.map((rarity) => {
      const R = FORGE_RARITIES[rarity];
      const f = { item: id, rarity };
      const on = hero.forged?.rarity === rarity;
      return `
        <div class="tome-card${on ? ' bound' : ''}" style="--glow:${R.color}">
          <canvas></canvas>
          <b style="color:${R.color}">${Forge.title(f)}</b>
          <span>${item.stat(Forge.value(f))}${rarity === 'mythical' ? ` ${item.perk}` : ''}</span>
          <button class="table-btn${on ? ' on' : ''}" data-action="table:forge:${rarity}">${on ? 'REMOVE' : 'FIT'}</button>
        </div>`;
    }).join('');
    const img = Sprites.forge[id];
    for (const c of document.querySelectorAll('#smith-list canvas')) {
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
    }
  },
};

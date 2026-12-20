// The enchantment tome on its enchanting table in the lobby's library: every upgrade Bram can bind
// to a hero in the dungeon shops (SHOP_UPGRADES), with its icon, what it does and its cooldown.
// The general ones any hero can be offered come first, then each hero's own. Chips narrow it to the
// ones your hero can use, the general upgrades or one hero's. Each can be bound to your hero for free,
// and taken off again, to try it out: it's gone once a game starts (see Tables).

const UpgradeGuide = {
  filter: 'mine',

  open() {
    this.render();
    Menus.show('tome');
  },

  setFilter(f) {
    this.filter = f;
    this.render();
    document.getElementById('tome-list').scrollTop = 0;
  },

  /** Something was bound or taken off: redraw it, if it's open. */
  refresh() { if (!document.getElementById('screen-tome').classList.contains('hidden')) this.render(); },

  /** [title, color, upgrades] sections: the general ones, then each hero's (the filter picks which). */
  get sections() {
    const out = [];
    const mine = this.filter === 'mine';
    if (mine || this.filter === 'all' || this.filter === 'general') out.push(['GENERAL - ANY HERO', '#c8a0ff', SHOP_UPGRADES.filter((u) => !u.hero && !u.dark)]);
    for (const [id, c] of Object.entries(CONFIG.classes)) {
      if (mine ? App.game.localPlayer.classId !== id : this.filter !== 'all' && this.filter !== id) continue;
      const list = SHOP_UPGRADES.filter((u) => u.hero === id);
      if (list.length) out.push([`${c.name.toUpperCase()} ONLY`, '#ffd34a', list]);
    }
    // the dark trader's own: never in the shops
    if (mine || this.filter === 'all' || this.filter === 'general') out.push([`ONLY FROM THE DARK TRADER (FOR ${CONFIG.run.darkTrader.maxHp} MAX HP)`, '#b45aff', SHOP_UPGRADES.filter((u) => u.dark)]);
    return out;
  },

  render() {
    const hero = App.game.localPlayer;
    const listEl = document.getElementById('tome-list');
    const scroll = listEl.scrollTop;
    const chips = [['mine', 'YOURS'], ['all', 'ALL'], ['general', 'GENERAL'], ...Object.entries(CONFIG.classes).map(([id, c]) => [id, c.name.toUpperCase()])];
    document.getElementById('tome-filters').innerHTML = chips
      .map(([f, label]) => `<button class="chip${this.filter === f ? ' on' : ''}" data-action="tomeFilter:${f}">${label}</button>`).join('');
    const total = SHOP_UPGRADES.length;
    document.getElementById('tome-count').textContent = `${total} enchantments: ${SHOP_UPGRADES.filter((u) => !u.hero && !u.dark).length} general, ${SHOP_UPGRADES.filter((u) => u.hero).length} for one hero only, ${SHOP_UPGRADES.filter((u) => u.dark).length} only the dark trader deals in.`;
    document.getElementById('tome-bound').textContent = `BOUND TO YOU: ${Object.keys(hero.upgradeLevels).length}`;
    // each section: a heading, then its upgrades as cards filling the rows left to right
    listEl.innerHTML = this.sections.map(([title, color, list]) => {
      const cards = list.map((u) => {
        const cd = u.cooldown ? `<em>COOLDOWN ${u.cooldown >= 60 ? `${u.cooldown / 60} MIN` : `${u.cooldown}s`}</em>` : '';
        const mp = u.id === 'resurrect' ? '<em>MULTIPLAYER ONLY</em>' : '';
        const no = Tables.refusal(hero, u);
        const on = !!hero.upgradeLevels[u.id];
        const bind = no ? `<i>${no}</i>` : `<button class="table-btn${on ? ' on' : ''}" data-action="table:upgrade:${u.id}">${on ? 'REMOVE' : 'BIND'}</button>`;
        return `
        <div class="tome-card${on ? ' bound' : ''}" style="--glow:${u.color}">
          <canvas data-icon="${u.id}"></canvas>
          <b style="color:${u.color}">${u.name}</b>
          <span>${u.desc}</span>${cd}${mp}${bind}
        </div>`;
      }).join('');
      return `<div class="tome-section" style="--fam:${color}"><h4>${title}</h4><div class="tome-cards">${cards}</div></div>`;
    }).join('');
    listEl.scrollTop = scroll;
    for (const c of document.querySelectorAll('#tome-list canvas[data-icon]')) drawUpgradeIcon(c, c.dataset.icon);
  },
};

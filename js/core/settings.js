// Player settings: mouse sensitivity, audio, window mode and key bindings. Saved in the
// browser (localStorage) so they survive reloads; falls back to defaults if
// storage is unavailable.

// Rebindable actions, in the order the settings screen lists them.
// LMB / RMB (primary / secondary) stay on the mouse buttons.
const KEY_ACTIONS = [
  ['up', 'Move up'],
  ['down', 'Move down'],
  ['left', 'Move left'],
  ['right', 'Move right'],
  ['e', 'Ability E'],
  ['f', 'Ability F'],
  ['ult', 'Ultimate'],
  ['v', 'Extra ability (from an upgrade)'],
  ['dodge', 'Dodge'],
  ['item1', 'Inventory slot 1'],
  ['item2', 'Inventory slot 2'],
  ['item3', 'Inventory slot 3'],
  ['item4', 'Inventory slot 4'],
  ['item5', 'Inventory slot 5'],
  ['item6', 'Inventory slot 6 (Backpack)'],
  ['item7', 'Inventory slot 7 (Backpack)'],
  ['quickHeal', 'Quick heal (strongest health potion)'],
  ['mount', 'Mount / dismount your horse'],
  ['interact', 'Interact / revive'],
  ['music', 'Toggle music'],
  ['cursor', 'Mouse / crosshair'],
  ['scoreboard', 'Scoreboard (hold)'],
  ['emote', 'Emote wheel (hold, point, let go)'],
];

// The aiming crosshair's styles, in the order the settings screen lists them.
const CROSSHAIR_TYPES = [
  ['cross', 'Crosshair'],
  ['dot', 'Dot'],
  ['circle', 'Circle'],
  ['both', 'Circle + cross'],
];

// How the game is played, in the order the settings screen lists them (auto: touch on phones and tablets).
// the touch buttons' names, for prompts like "[USE] OPEN" on a phone (Settings.prompt)
const TOUCH_PROMPTS = { interact: 'USE', scoreboard: 'SCORE', quickHeal: 'HEAL', dodge: 'DODGE', ult: 'ULT', mount: 'HORSE' };

// Graphics presets, sharpest first (the settings screen lists them in this order). Looks only: none
// of it touches the shared simulation, so teammates can each pick their own.
//   res: the most canvas pixels per game pixel (sharper text and effects; sprites look the same)
//   particles: x every spray of sparks and puff of smoke; lightRes: the darkness layer's resolution
//   (x the game's); bloom: lamps' coloured glow; fog: billows per bank of graveyard mist (0 = none);
//   glow: torch glows and full glow rings; vignette: the darkened screen edges; fps: frame cap (0 = none)
const GRAPHICS_PRESETS = [
  ['superQuality', 'Super quality', { res: 3, particles: 1.5, lightRes: 2, bloom: true, fog: 3, glow: true, vignette: true, fps: 0 }],
  ['quality', 'Quality', { res: 2, particles: 1, lightRes: 1, bloom: true, fog: 3, glow: true, vignette: true, fps: 0 }],
  ['balanced', 'Balanced', { res: 1.5, particles: 0.7, lightRes: 0.5, bloom: true, fog: 1, glow: true, vignette: true, fps: 0 }],
  ['performance', 'Performance', { res: 1, particles: 0.45, lightRes: 0.5, bloom: false, fog: 1, glow: false, vignette: true, fps: 0 }],
  ['superPerformance', 'Super performance', { res: 1, particles: 0.25, lightRes: 0.25, bloom: false, fog: 0, glow: false, vignette: false, fps: 30 }],
];
const GRAPHICS_BY_ID = Object.fromEntries(GRAPHICS_PRESETS.map(([id, , g]) => [id, g]));

const CONTROL_MODES = [
  ['auto', 'Auto'],
  ['touch', 'Touch'],
  ['mouse', 'Mouse + keys'],
];

const Settings = {
  defaults: {
    sensitivity: 0.6,    // mouse speed multiplier while the game has the pointer locked
    sensV: 2,            // saves still on the old 1.0x default are moved down to 0.6x once (see load)
    music: true,
    musicVolume: 0.7,
    themeRepeat: true,   // the jukebox: the song repeats; off, the next one plays after it
    themeShuffle: false, // ...and Next picks any song
    themeSong: 'chill',  // the song in the main menu and lobby, picked on the jukebox - see JUKEBOX_SONGS
    sfxVolume: 0.8,
    minimapSize: 1.4,    // dungeon minimap scale
    crosshair: 'both',   // cross | dot | circle | both (a circle with a crosshair) - see CROSSHAIR_TYPES
    crosshairSize: 1,    // crosshair scale
    crosshairLock: 0,    // 0 = off; else the crosshair stays this many px from the hero, the mouse turning it round them
    display: 'fullscreen',   // fullscreen | default (see Display)
    displayV: 2,         // saves from before fullscreen was the default are moved onto it once (see load)
    graphics: 'quality', // graphics preset - see GRAPHICS_PRESETS
    shakeOn: true,       // camera shake on / off
    screenShake: 1,      // ...and how strong it is while on (0.25 - 2)
    borderFx: 1,         // the low health and ailment screen borders' strength (0 = off; see StatusFx)
    othersFx: 1,         // multiplayer: how strongly teammates' effects show (0 = hidden); yours, enemies' and text stay full
    controls: 'auto',    // auto | touch | mouse - see CONTROL_MODES and Touch
    autoFire: true,      // touch: dragging the aim stick attacks; off, letting go of it fires one shot
    fixedStick: false,   // touch: the movement stick stays in one spot (the layout editor moves it) instead of following the thumb
    touchSize: 1,        // touch buttons' scale
    touchOpacity: 0.85,  // touch buttons' opacity
    uiScale: 1.35,       // touch: interface size (HUD, buttons, text and menus), x a PC's
    touchLayout: {},     // touch: buttons moved / resized in the layout editor: { id: { x, y, s } } (offsets from the default spot, scale)
    keys: {
      up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD',
      e: 'KeyE', f: 'KeyF', ult: 'KeyQ', v: 'KeyV', dodge: 'ShiftLeft',
      interact: 'KeyE', music: 'KeyM', cursor: 'KeyC', scoreboard: 'Tab',
      item1: 'Digit1', item2: 'Digit2', item3: 'Digit3', item4: 'Digit4', item5: 'Digit5', item6: 'Digit6', item7: 'Digit7',
      quickHeal: 'KeyH', mount: 'KeyR', emote: 'KeyG',
    },
    heroKeys: {},        // keys changed for one hero only: { classId: { action: code } }; the rest follow `keys`
  },
  data: null,
  heroNow: () => null,   // the hero on this screen (its classId), or null in the menus; set by App
  storageKey: 'dungeonRun.settings',

  load() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(this.storageKey)) || {}; } catch (e) { saved = {}; }
    this.data = { ...this.defaults, ...saved, keys: { ...this.defaults.keys, ...(saved.keys || {}) } };
    // drop saved bindings for actions that no longer exist (the old free potion)
    for (const k of Object.keys(this.data.keys)) if (!(k in this.defaults.keys)) delete this.data.keys[k];
    // each hero's own keys, without any hero or action that no longer exists
    this.data.heroKeys = {};
    for (const [hero, own] of Object.entries(saved.heroKeys || {})) {
      const kept = Object.entries(own || {}).filter(([k, code]) => k in this.defaults.keys && typeof code === 'string');
      if (CONFIG.classes[hero] && kept.length) this.data.heroKeys[hero] = Object.fromEntries(kept);
    }
    // a save from when the window was the default: fullscreen now is
    if (!saved.displayV) this.data.display = 'fullscreen';
    // a save still on the old, twitchier 1.0x default sensitivity: the new default
    if (!saved.sensV && this.data.sensitivity === 1) this.data.sensitivity = this.defaults.sensitivity;
    // a save from when shake was one slider with 0 for off: off, with the strength back at 100%
    if (!('shakeOn' in saved) && saved.screenShake === 0) { this.data.shakeOn = false; this.data.screenShake = 1; }
  },

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.data)); } catch (e) { /* storage blocked: keep in memory */ }
  },

  /** Stores one setting's live value without also storing other unsaved edits. */
  saveOne(key) {
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey)) || {};
      saved[key] = this.data[key];
      localStorage.setItem(this.storageKey, JSON.stringify(saved));
    } catch (e) { /* storage blocked: keep in memory */ }
  },

  /** Back to defaults; save = false leaves it as an unsaved edit (settings screen). */
  reset(save = true) {
    this.data = this.copy(this.defaults);
    if (save) this.save();
  },

  /** Deep copy of a settings object (for the settings screen's undo snapshot). */
  copy(d = this.data) { return JSON.parse(JSON.stringify(d)); },

  /** True if the live settings differ from a snapshot. */
  differsFrom(snapshot) { return JSON.stringify(this.data) !== JSON.stringify(snapshot); },

  /** Every action's key for `hero`: their own where they have one, else the one for all heroes (hero null: just those). */
  keysFor(hero) { return { ...this.data.keys, ...(this.data.heroKeys[hero] || {}) }; },

  /** The key for one action, for the hero being played (or `hero`). */
  keyFor(action, hero = this.heroNow()) { return this.data.heroKeys[hero]?.[action] ?? this.data.keys[action]; },

  /** The keys in use right now: those of the hero being played. */
  get keys() { return this.keysFor(this.heroNow()); },

  /** True if `hero` has a key of their own for this action. */
  hasOwnKey(action, hero) { return this.data.heroKeys[hero]?.[action] !== undefined; },

  /** `hero` goes back to the keys for all heroes. */
  clearHeroKeys(hero) { delete this.data.heroKeys[hero]; },

  /** The chosen graphics preset's values (GRAPHICS_PRESETS). */
  get gfx() { return GRAPHICS_BY_ID[this.data.graphics] || GRAPHICS_BY_ID.quality; },

  /**
   * Binds an action to a key. If another action already uses that key it gets
   * this action's old key instead (a swap), so nothing ends up unbound.
   * Interact may share a key with anything: it only fires next to a lobby station.
   * With a `hero`, only that hero's keys change; without one, everybody's who hasn't their own.
   * Not saved until the settings screen's Save.
   */
  bind(action, code, hero = null) {
    const before = this.keysFor(hero);
    const changed = { [action]: code };
    if (action !== 'interact') {
      for (const [other] of KEY_ACTIONS) {
        if (other !== action && other !== 'interact' && before[other] === code) changed[other] = before[action];
      }
    }
    if (hero) {
      this.setHeroKeys(hero, changed);
      return;
    }
    const was = { ...this.data.keys };
    Object.assign(this.data.keys, changed);
    // a hero whose own keys would now clash with the new ones keeps the old ones for these actions
    for (const id of Object.keys(this.data.heroKeys)) {
      const now = this.keysFor(id);
      const clash = Object.keys(changed).some((a) => a !== 'interact'
        && KEY_ACTIONS.some(([o]) => o !== a && o !== 'interact' && now[o] === now[a]));
      const kept = Object.keys(changed).filter((a) => clash && !this.hasOwnKey(a, id));
      this.setHeroKeys(id, Object.fromEntries(kept.map((a) => [a, was[a]])));
    }
  },

  /** Gives `hero` these keys; any that match the ones for all heroes aren't their own any more. */
  setHeroKeys(hero, keys) {
    const own = { ...(this.data.heroKeys[hero] || {}), ...keys };
    for (const a of Object.keys(own)) if (own[a] === this.data.keys[a]) delete own[a];
    if (Object.keys(own).length) this.data.heroKeys[hero] = own;
    else delete this.data.heroKeys[hero];
  },

  /** Short label for a key code: KeyE -> E, ShiftLeft -> SHIFT, Digit1 -> 1, ArrowUp -> UP. */
  keyName(code) {
    if (!code) return '?';
    const special = { Space: 'SPACE', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
      Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', CapsLock: 'CAPS', Enter: 'ENTER' };
    if (special[code]) return special[code];
    return code.replace(/^Key|^Digit|^Numpad/, '').replace(/Left$|Right$/, '').replace(/^Arrow/, '')
      .replace('Control', 'CTRL').toUpperCase();
  },

  /** Label for an action's key, for the hero being played (or `hero`; null: the one for all heroes). */
  label(action, hero = this.heroNow()) { return this.keyName(this.keyFor(action, hero)); },

  /** What to press for an action in on-screen prompts: its key, or on a phone the touch button's name. */
  prompt(action) { return (Touch.enabled && TOUCH_PROMPTS[action]) || this.label(action); },
};

Settings.load();

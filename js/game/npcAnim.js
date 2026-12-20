// What the friendly NPCs do with themselves (their frames: npcSprites.js). Each has a routine of idling
// and gestures it loops through; when this screen's hero comes up to them they turn to face them and
// greet them once. It's all for show, driven by the scene's time and kept out of the shared simulation.

const NpcAnim = {
  // [animation, how many times over], looped. Anyone not listed just idles.
  routines: {
    shopkeeper: [['idle', 3], ['shake', 1], ['idle', 2], ['wipe', 2], ['idle', 2]],
    enchanter: [['idle', 2], ['cast', 2], ['idle', 2], ['ponder', 2]],
    trader: [['idle', 2], ['toss', 3], ['idle', 3]],
    wren: [['idle', 3], ['juggle', 3], ['idle', 2]],
    chef: [['stir', 6], ['taste', 1]],
    petKeeper: [['idle', 3], ['feed', 1], ['idle', 2], ['feed', 1]],
    librarian: [['read', 3], ['glasses', 1]],
    tinkerer: [['idle', 1], ['think', 1]],
    darkTrader: [['idle', 3], ['conjure', 2]],
    mountTrader: [['idle', 3], ['lasso', 3], ['idle', 2]],
    hiredKnight: [['idle', 5], ['wave', 1]],
    hiredArcher: [['idle', 6], ['wave', 1]],
    hiredPriest: [['idle', 4], ['wave', 1]],
  },

  // frames per second, where it isn't the idle's
  fps: { juggle: 14, toss: 14, lasso: 14, shake: 10, wipe: 10, cast: 10, conjure: 10, stir: 10 },

  seen: new Map(),   // by NPC and spot: { near, since (when the hero came up), flip }

  rate(anim) { return this.fps[anim] || CUTE.fps.idle; },

  /**
   * What an NPC standing at (x, y) is doing at time t: { img, arm, ang, b, anim, i, flip }.
   * opts: flip (the way they face when nobody's there), turn: false to keep facing that way,
   * routine (instead of their usual one).
   */
  pose(name, x, y, t, { flip = false, turn = true, routine = this.routines[name] } = {}) {
    const frames = Sprites.npcs[name];
    const s = this.watch(name, x, y, t, flip);
    const out = (anim, i) => ({ ...frames[anim][i], anim, i, flip: turn ? s.flip : flip });
    if (s.near && frames.wave) {
      const i = Math.floor((t - s.since) * this.rate('wave'));
      if (i < frames.wave.length) return out('wave', i);
    }
    const list = routine || [['idle', 1]];
    const length = ([anim, n]) => (frames[anim].length * n) / this.rate(anim);
    let u = (t + Math.abs(x) * 0.013) % list.reduce((sum, step) => sum + length(step), 0);   // (no two in step)
    for (const step of list) {
      const len = length(step);
      if (u < len) return out(step[0], Math.floor(u * this.rate(step[0])) % frames[step[0]].length);
      u -= len;
    }
    return out('idle', 0);
  },

  /** Keeps track of this screen's hero coming up to the NPC and leaving again, and which side they're on. */
  watch(name, x, y, t, flip) {
    const key = `${name}|${Math.round(x)}|${Math.round(y)}`;
    let s = this.seen.get(key);
    if (!s || t < s.t) {   // (a new place: its clock started again)
      if (this.seen.size > 60) this.seen.clear();
      this.seen.set(key, (s = { near: false, since: 0, flip, t }));
    }
    s.t = t;
    const hero = App.game?.localPlayer;
    const d = hero ? dist(hero.x, hero.y, x, y) : Infinity;
    const near = d < (s.near ? 130 : 100);
    if (near && !s.near) s.since = t;
    s.near = near;
    if (!near) s.flip = flip;
    else if (Math.abs(hero.x - x) > 12) s.flip = hero.x < x;
    return s;
  },

  /** Draws them (their feet's shadow is up to the caller) and returns the pose, for what goes with it. */
  draw(ctx, name, x, y, t, opts) {
    const f = this.pose(name, x, y, t, opts);
    drawSprite(ctx, f.img, x, y, HERO_ANCHOR.x, HERO_ANCHOR.y, f.flip);
    return f;
  },
};

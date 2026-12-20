// The practice range's ally dummy: a straw teammate to try ally abilities on. It's a hero underneath
// (world.heroes and world.allies include it, world.players doesn't), so heals, shields, tunes, pastries
// and the rest work on it just as on a real teammate. It stands still, rests at half health so there's
// something to heal, and shows what is on it under its feet. Enemies go for it; knocked down, it can be
// picked up like a teammate, or gets up by itself after a while.

const ALLY_DUMMY = {
  hp: 400,
  rest: 0.5,          // share of its hp it settles back to...
  settleAfter: 4,     // ...once this long has passed without a heal or a hit
  settleSpeed: 80,    // hp per second
  downTime: 10,       // seconds before it gets up on its own
};

class AllyDummy extends Player {
  constructor(x, y) {
    super('warrior', x, y);   // (a hero has to be of some class; nothing of the Knight's is used)
    this.name = 'Ally dummy';
    this.home = { x, y };
    this.maxHp = ALLY_DUMMY.hp;
    this.hp = this.maxHp * ALLY_DUMMY.rest;
    this.frames = { idle: [Sprites.items.allyDummy], walk: [Sprites.items.allyDummy] };
    this.calm = 0;            // seconds since its hp last changed
    this.seenHp = this.hp;
    this.downFor = 0;
  }

  /** Planted in the ground. */
  knockback() {}

  update(dt, world) {
    if (this.dead) {
      this.downFor += dt;
      if (this.downFor > ALLY_DUMMY.downTime && !(this.reviveProgress > 0)) this.revive(ALLY_DUMMY.rest, world);
      return;
    }
    this.downFor = 0;
    this.x = this.home.x;
    this.y = this.home.y;
    this.updateConditions(dt, world);
    this.busy -= dt;
    this.updateRegen(dt, world);
    this.updateHealPopup(dt, world);
    this.settle(dt);
  }

  /** Only what it's given heals it: no passive regen. */
  get regenerating() { return false; }

  /** Left alone for a while, its hp drifts back to the resting level. */
  settle(dt) {
    this.calm = this.hp === this.seenHp ? this.calm + dt : 0;
    if (this.calm >= ALLY_DUMMY.settleAfter) {
      const rest = this.maxHp * ALLY_DUMMY.rest;
      const step = ALLY_DUMMY.settleSpeed * dt;
      this.hp += clamp(rest - this.hp, -step, step);
    }
    this.seenHp = this.hp;
  }

  /** What's on it right now: [text, color] lines. */
  get conditions() {
    const out = [];
    const secs = (t) => `${Math.ceil(t)}s`;
    if (this.tuneSpeed > 0) out.push([`TUNE +${Math.round(this.tuneSpeedAmount * 100)}% SPEED`, '#ffd34a']);
    if (this.inspired > 0) out.push([`INSPIRED ${secs(this.inspired)}`, '#ffe680']);
    if (this.aegis) out.push([`AEGIS ${Math.ceil(this.aegis.hp)} HP ${secs(this.aegis.t)}`, '#fff2a0']);
    if (this.songShield) out.push([`SONG SHIELD ${Math.ceil(this.songShield.hp)} HP ${secs(this.songShield.t)}`, '#ffb07a']);
    if (this.overHp) out.push([`OVERHEALTH ${Math.ceil(this.overHp.hp)}`, '#ffe680']);
    if (fortifyScale(this.lastWorld, this.x, this.y) < 1) out.push(['FORTIFIED', '#9ab8ff']);
    for (const [k, t] of Object.entries(this.buffs)) {
      const b = CONFIG.buffs[k];
      const stacks = k === 'sugar' && this.sugarStacks > 1 ? ` x${this.sugarStacks}` : '';
      out.push([`${b.name}${stacks} ${b.stacks ? '' : secs(t)}`.trim(), b.color]);
    }
    return out;
  }

  draw(ctx) {
    super.draw(ctx);
    if (this.dead) return;
    const x = Math.round(this.x);
    const y = Math.round(this.y);
    HUD.text(ctx, `ALLY DUMMY ${Math.round(this.hp)}/${this.maxHp}`, x, y - 74, { size: 6, align: 'center', color: '#8cff9a' });
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 19, y - 63, 38, 5);
    ctx.fillStyle = ALLY_BAR;
    ctx.fillRect(x - 18, y - 62, Math.round(36 * clamp(this.hp / this.maxHp, 0, 1)), 3);
    this.conditions.forEach(([text, color], i) => HUD.text(ctx, text, x, y + 14 + i * 9, { size: 6, align: 'center', color }));
  }
}

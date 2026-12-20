// The practice range: the lobby's training grounds grown into a place of their own. A wide yard of worn
// grass to fight in (sparring ring, archery lane, scorched corner), and off it through open archways a
// library with the enchanting and alchemy tables, and the blacksmith's forge.
// Built like the castle keep (see CastleKeep); furnished by PracticeHub.

const PRACTICE_ROOMS = {
  library: { x0: 2,  y0: 6,  x1: 13, y1: 19, floor: 'wood' },
  smithy:  { x0: 2,  y0: 23, x1: 13, y1: 28, floor: 'flag' },
  yard:    { x0: 17, y0: 6,  x1: 47, y1: 28, floor: 'grass', outdoor: true },
};

// (the hedge is extra wide on the right, so the practice panel covers hedge rather than yard)
const PRACTICE_PLAN = {
  cols: 56, rows: 32, rooms: PRACTICE_ROOMS,
  doors: [
    [14, 11, 16, 14],   // library <-> yard
    [14, 24, 16, 26],   // smithy <-> yard
  ],
  center: [33, 17], start: [22, 14],
};

// how the yard has been worn (see CastleKeep.drawYardWear), in tiles
const PRACTICE_WEAR = {
  paths: [[[17, 12.8], [22, 14], [33, 17]], [[17, 25.3], [21, 24], [25, 23]], [[33, 17], [40, 14]], [[33, 17], [42, 25]]],
  earth: [[25, 23, 125, 58, '#6a563c'], [45.6, 14, 40, 100, '#6e5a40'], [33, 17, 90, 44, '#6a563c']],
  ring: [25, 23], line: [39.8, 9.6, 18.6],
  scorch: [[42.6, 25.4, 24], [44.8, 26.6, 18], [40.6, 27, 14], [36.4, 10.2, 13]], frost: [[45.4, 23.6]],
  arrows: [43, 8.4, 4.4, 11], prints: [22, 21, 6, 4],
};

class PracticeGrounds extends CastleKeep {
  constructor() { super(PRACTICE_PLAN); }

  /** Enemies appear (and blink about) in the yard, never in the rooms. */
  get floorBounds() {
    const T = this.T;
    const r = PRACTICE_ROOMS.yard;
    return { left: r.x0 * T, top: r.y0 * T, right: (r.x1 + 1) * T, bottom: (r.y1 + 1) * T };
  }

  isOutdoorWall(tx, ty) { return tx >= 48 || (ty >= 29 && tx >= 17); }

  drawRugs(p) {
    const T = this.T;
    Castle.rug(p, 3.2 * T, 9.6 * T, 8.6 * T, 4.6 * T, ['#141a30', '#22305a', '#a07a24', '#2a3a6a']);
  }

  drawWallDressing(p) {
    const T = this.T;
    this.windows = [];
    for (const tx of [6.1, 9.2]) {
      Castle.window(p, tx * T, 4 * T + 4, true);
      this.windows.push({ x: tx * T, top: 4 * T + 4, tall: true });
    }
    for (const tx of [27, 39]) Castle.tapestry(p, tx * T, 4 * T + 2, ['#5a1a22', '#87262a', '#d4ac4c']);
    Castle.tapestry(p, 33 * T, 4 * T + 2, ['#1e2c4e', '#2c4270', '#d4ac4c']);
    this.drawYardWear(p, PRACTICE_WEAR);
    this.addSconces(p, [[3.5, 4], [12, 4], [18, 4], [25, 4], [30, 4], [36, 4], [42, 4], [47, 4], [3.2, 21], [12.6, 21]]);
  }
}

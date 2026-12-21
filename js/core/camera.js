// Follows a target, clamps to the map and adds screen shake.
// Its view is the game space (CONFIG.screen) at the display's world zoom, so a phone
// and a PC each see the world their own size (only drawing reads the camera).

class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.pull = 1;   // how far the view is pulled back (1: not at all; 0.8: the world drawn at 80%), eased towards `want`
    this.want = 1;
  }

  /** Game px per world px: the display's zoom, times the pull back (the Gunslinger's rifle sees further). */
  get zoom() { return Display.zoom * this.pull; }

  /** How much of the world is in view (whole pixels, so canvases sized from it stay put). */
  get width() { return Math.ceil(CONFIG.screen.width / this.zoom); }
  get height() { return Math.ceil(CONFIG.screen.height / this.zoom); }

  /** rate: the share of the way still left after a second (smaller = snappier). */
  follow(tx, ty, dt, mapWidth, mapHeight, snap = false, rate = 0.0001) {
    // easing in and out of a pulled-back view (the rifle, Deadeye): a slow, smooth glide (eased at both ends,
    // longer the further it goes), zooming about the middle of the screen so the view never swings off the hero
    if (snap) { this.pull = this.want; this.zoomGlide = null; }
    else if (this.pull !== this.want) {
      let Z = this.zoomGlide;
      if (!Z || Z.to !== this.want) Z = this.zoomGlide = { from: this.pull, to: this.want, t: 0, dur: 0.45 + 1.2 * Math.abs(this.want - this.pull) };
      // (the exact view size, not the whole-pixel one, so the glide doesn't shudder by a pixel)
      const vw = () => CONFIG.screen.width / this.zoom, vh = () => CONFIG.screen.height / this.zoom;
      const cx = this.x + vw() / 2;
      const cy = this.y + vh() / 2;
      Z.t += dt;
      const k = clamp(Z.t / Z.dur, 0, 1);
      const e = (1 - Math.cos(k * Math.PI)) / 2;
      this.pull = k >= 1 ? Z.to : Z.from + (Z.to - Z.from) * e;
      if (k >= 1) this.zoomGlide = null;
      this.x = cx - vw() / 2;
      this.y = cy - vh() / 2;
    } else this.zoomGlide = null;
    // the part of the map that may be shown (the lobby keeps its ready room apart: see CastleKeep.viewRegion);
    // one narrower (or shorter) than the view sits in the middle of it
    const r = this.regionOf?.(tx, ty) || { x0: 0, y0: 0, x1: mapWidth, y1: mapHeight };
    this.region = r;
    const fit = (t, size, lo, hi) => (hi - lo <= size ? (lo + hi - size) / 2 : clamp(t - size / 2, lo, hi - size));
    const goalX = fit(tx, this.width, r.x0, r.x1);
    const goalY = fit(ty, this.height, r.y0, r.y1);
    const t = snap ? 1 : 1 - Math.pow(rate, dt);
    this.x = lerp(this.x, goalX, t);
    this.y = lerp(this.y, goalY, t);

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      this.offsetX = vrand(-1, 1) * this.shakeMag;
      this.offsetY = vrand(-1, 1) * this.shakeMag;
    } else {
      this.offsetX = this.offsetY = 0;
    }
  }

  shake(magnitude, duration) {
    if (magnitude >= this.shakeMag || this.shakeTime <= 0) this.shakeMag = magnitude;
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  apply(ctx) {
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-Math.round(this.x + this.offsetX), -Math.round(this.y + this.offsetY));
  }

  screenToWorld(sx, sy) {
    return { x: sx / this.zoom + this.x, y: sy / this.zoom + this.y };
  }

  worldToScreen(wx, wy) {
    return { x: (wx - this.x) * this.zoom, y: (wy - this.y) * this.zoom };
  }
}

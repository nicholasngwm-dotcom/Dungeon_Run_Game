// Going through a portal (Game.transport): the world stops, this screen comes up - the mode's portal in
// the middle of the dark, light streaming into it - and behind it the next level is built. The music stops
// as you leave and starts from the beginning as you arrive.
// App.travel shows the same screen between the menu, the lobby and the game (T.word: what it says).
// The timing runs on the game's own clock (Game.update), so in multiplayer everyone travels together.

const PortalScreen = {
  IN: 0.3,       // seconds for the screen to cover the old level
  DIVE: 1.6,     // when the view starts to plunge into the portal
  SWAP: 2,       // when the next level takes the old one's place (the screen still covers everything)
  END: 2.4,      // when the screen has cleared
  GIVE_UP: 8,    // a trip to another scene that never comes (a lost connection): back to the game

  /** True while nothing of the world shows (it isn't drawn then). */
  covers(T) { return T.t >= this.IN && (!T.arrived || T.hold); },

  draw(ctx, T) {
    const { width: W, height: H } = CONFIG.screen;
    const P = PORTAL_STYLES[T.style];
    const x = Math.round(W / 2);
    const mid = Math.round(H * 0.4);
    const t = T.t;
    ctx.save();
    ctx.globalAlpha = T.arrived && !T.hold ? clamp((this.END - t) / (this.END - this.SWAP), 0, 1) : clamp(t / this.IN, 0, 1);
    const fade = ctx.globalAlpha;
    ctx.fillStyle = '#07050d';
    ctx.fillRect(0, 0, W, H);
    // streaks of light drawn into the portal from all round
    for (let i = 0; i < 70; i++) {
      const k = (t * (0.35 + (i % 5) * 0.09) + i * 0.618) % 1;
      const a = i * 2.39996 + (1 - k) * 0.9;
      const r = (1 - k) ** 1.6 * W * 0.62 + 40;
      const s = r > 260 ? 3 : 2;
      ctx.globalAlpha = fade * Math.sin(k * Math.PI) * 0.8;
      ctx.fillStyle = P.ramp[3 + (i % 3)];
      for (let j = 0; j < 4; j++) ctx.fillRect(PFX.snap(x + Math.cos(a + j * 0.012) * (r + j * 6), 2), PFX.snap(mid + Math.sin(a + j * 0.012) * (r + j * 6) * 0.8, 2), s, s);
    }
    ctx.globalAlpha = fade;
    const dive = T.calm ? 0 : clamp((t - this.DIVE) / (this.SWAP - this.DIVE), 0, 1) ** 2;
    const scale = 3 + dive * 15;
    if (dive < 1) {
      // (PortalArt fades its own parts, so it's only drawn while the screen is solid or nearly)
      PortalArt.draw(ctx, x, mid + (PortalArt.feet - PortalArt.cy) * scale, T.style, t, { scale });
    }
    if (dive > 0) {
      ctx.globalAlpha = fade * dive;
      ctx.fillStyle = P.ramp[1];
      ctx.fillRect(0, 0, W, H);
    }
    const words = fade * (1 - clamp(dive * 3, 0, 1)) * (T.arrived && !T.hold ? 0 : 1);
    if (words > 0) {
      ctx.globalAlpha = words;
      // (the dots are drawn after it, so the word stays put as they come and go)
      const word = T.word || 'TRANSPORTING';
      HUD.text(ctx, word, x, H - 112, { size: 16, align: 'center', color: P.text });
      const w = ctx.measureText(word).width;
      HUD.text(ctx, '.'.repeat(Math.floor(t * 3) % 4), Math.round(x + w / 2 + 3), H - 112, { size: 16, color: P.text });
      if (T.title) HUD.text(ctx, T.title, x, H - 80, { size: 9, align: 'center', color: '#f4ead7' });
    }
    ctx.restore();
  },
};

// Gunslinger: a frontier gunslinger girl. A chocolate cowgirl hat tipped at an angle, its band set with silver
// conchos; long wavy auburn hair spilling down her back; a cropped tan suede jacket with fringe along the sleeves and
// hem, open over a cream blouse knotted at the waist; a red bandana tied at the side of her throat; the sheriff's
// star pinned to her lapel; fitted dark jeans; a gun belt slung low with an empty holster; and knee-high cherry
// boots with silver spurs. Her three guns (the revolver, the double-barrelled shotgun and the lever-action rifle)
// are drawn separately, whichever is in her hand. Her paint mare, Dahlia, is drawn by buildDahliaSprites.

const GUNSLINGER_LOOK = {
  hat: ['#24140c', '#3e2414', '#5a3620', '#7a4c2c', '#9a6638'],
  suede: ['#341c0e', '#4e2c16', '#6e4024', '#8e5a32', '#b07a46'],
  blouse: ['#b8a888', '#d8ccb0', '#efe6d2', '#fffaf0'],
  denim: ['#121a2a', '#1e2c46', '#2e4266', '#46608a'],
  boot: ['#2a0e0c', '#4e1a16', '#762a22', '#9a3e30', '#c05a44'],
  bandana: ['#4e0e0c', '#861c18', '#b8302a', '#e05a44'],
  hair: ['#3a120a', '#682414', '#94381e', '#bc5a2e', '#e08046'],
  wood: ['#2e1a0e', '#4e2e18', '#74482a', '#98663c', '#b88452'],
};

function drawGunslinger(p, P) {
  const { b, hb, s } = P;
  const { hat: H, suede: D, blouse: W, denim: J, boot: BT, bandana: BD, hair: HA } = GUNSLINGER_LOOK;
  const L = RAMP.leather;
  const G = RAMP.gold;
  const S = RAMP.steel;
  const sw = P.sw;

  // her long hair down her back, the waves swinging a frame behind her
  p.poly([[26, 13 + b], [31, 11 + b], [31, 25 + b], [30, 31 + hb], [27 + sw, 37 + hb], [24 + sw, 39 + hb], [22 + sw, 35 + hb], [24, 29 + hb], [23, 21 + b]], HA[2]);
  p.poly([[25, 14 + b], [28, 13 + b], [27, 24 + b], [25 + sw, 33 + hb], [23 + sw, 34 + hb], [24, 26 + b]], HA[3]);
  p.line(26, 16 + b, 24 + sw, 32 + hb, HA[4]);
  p.line(29, 22 + b, 26 + sw, 36 + hb, HA[1]);
  p.px(23 + sw, 38 + hb, HA[1]);
  p.px(27 + sw, 38 + hb, HA[3]);

  // back arm in the jacket's sleeve, its fringe hanging
  const ba = P.ba;
  p.poly([[28, 24 + b], [31, 25 + b], [30 + ba, 33 + b], [26 + ba, 33 + b]], D[1]);
  p.line(28, 25 + b, 26 + ba, 32 + b, D[2]);
  for (let i = 0; i < 3; i++) p.px(26 + ba + i, 34 + b, D[0]);
  p.rect(26 + ba, 33 + b, 3, 2, RAMP.skin[1]);

  // fitted jeans, knee-high cherry boots with a heel, a silver spur at the back
  const xb = cuteLeg(p, 30, 30 - s, P.lb, [J[0], J[1], J[2]], [BT[1], BT[2], BT[3]], 48, BT[4], 3);
  const xf = cuteLeg(p, 35, 35 + s, P.lf, [J[1], J[2], J[3]], [BT[2], BT[3], BT[4]], 48, BT[4], 3);
  if (!CUTE_SITTING) {
    for (const [xAt, lift] of [[xb, P.lb], [xf, P.lf]]) {
      const x = xAt(57 - lift);
      p.px(x, 58 - lift, BT[0]);          // the heel
      p.px(x - 1, 56 - lift, S[4]);
      p.px(x - 2, 56 - lift, S[2]);
      p.px(x + 1, 51 - lift, BT[0]);       // a stitched line down the shaft
    }
  }
  // the seat of her jeans, snug at the hips
  p.round(29, 36 + b, 11, 7, J[2], 2);
  p.rect(29, 37 + b, 2, 5, J[3]);
  p.rect(38, 37 + b, 2, 5, J[1]);
  p.px(34, 38 + b, J[1]);

  // gun belt slung low across her hips: brass cartridges, a big silver buckle, the empty holster on her hip
  p.poly([[28, 35 + b], [40, 34 + b], [41, 36 + b], [29, 37 + b]], L[1]);
  p.line(28, 35 + b, 40, 34 + b, L[3]);
  for (let x = 29; x < 33; x += 2) p.px(x, 36 + b, G[2]);
  p.rect(33, 34 + b, 3, 3, S[3]);
  p.px(33, 34 + b, S[5]);
  p.px(35, 36 + b, S[1]);
  p.poly([[37, 36 + b], [40, 36 + b], [40, 42 + b], [38, 43 + b], [37, 41 + b]], L[2]);
  p.line(37, 37 + b, 37, 41 + b, L[3]);
  p.px(38, 37 + b, G[2]);

  // a slim bare waist between the belt and the blouse's knot
  p.rect(30, 32 + b, 9, 2, RAMP.skin[2]);
  p.rect(30, 33 + b, 9, 1, RAMP.skin[1]);
  p.px(34, 33 + b, RAMP.skin[0]);   // navel

  // the cream blouse, tied off in a knot under the bust
  p.round(29, 23 + b, 11, 10, W[2], 2);
  p.rect(29, 24 + b, 2, 7, W[1]);
  p.rect(33, 24 + b, 3, 2, RAMP.skin[2]);   // the open collar
  p.px(34, 26 + b, RAMP.skin[1]);
  p.line(32, 27 + b, 33, 30 + b, W[1]);
  p.line(37, 27 + b, 36, 30 + b, W[1]);
  p.rect(33, 30 + b, 3, 2, W[3]);   // the knot
  p.px(34, 31 + b, W[1]);
  p.poly([[32, 31 + b], [33, 31 + b], [31, 34 + b]], W[2]);   // its tails
  p.poly([[36, 31 + b], [37, 31 + b], [38, 33 + b]], W[1]);

  // the cropped suede jacket, open down the front, fringe along its hem
  p.poly([[27, 23 + b], [31, 23 + b], [32, 28 + b], [31, 31 + b], [28, 31 + b]], D[2]);
  p.poly([[38, 23 + b], [41, 23 + b], [41, 31 + b], [38, 31 + b], [37, 28 + b]], D[2]);
  p.line(28, 24 + b, 28, 30 + b, D[3]);
  p.line(31, 24 + b, 32, 28 + b, D[4]);   // lapel
  p.line(38, 24 + b, 37, 28 + b, D[3]);
  p.line(41, 24 + b, 41, 30 + b, D[1]);
  for (let x = 28; x <= 31; x++) p.rect(x, 31 + b, 1, (x % 2) + 1, x % 2 ? D[1] : D[3]);
  for (let x = 38; x <= 41; x++) p.rect(x, 31 + b, 1, (x % 2) + 1, x % 2 ? D[1] : D[3]);
  // the star pinned on her lapel
  p.px(30, 27 + b, G[3]);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.px(30 + dx, 27 + b + dy, G[2]);

  // face: green eyes, long lashes, red lips
  cuteFace(p, P, ['#0e3a24', '#1e6a3e', '#3aa060', '#8ae0a0']);
  if (P.eyes !== 'blink') p.px(39, 16 + b, OUTLINE);   // a flick of lashes
  p.rect(34, 22 + b, 2, 1, '#c8303a');
  p.px(35, 22 + b, '#e05a64');
  p.px(31, 23 + b, RAMP.skin[0]);   // a beauty mark

  // the bandana, a thin red band round her throat knotted at the side, its ends fluttering
  p.rect(31, 24 + b, 8, 1, BD[2]);
  p.px(32, 24 + b, BD[3]);
  p.poly([[38, 24 + b], [40, 24 + b], [41 + sw, 27 + hb], [39, 26 + b]], BD[1]);
  p.px(39, 24 + b, BD[3]);

  // her fringe swept across under the brim, and a long wavy lock down the front over her shoulder
  p.rect(29, 12 + b, 11, 3, HA[2]);
  p.rect(31, 12 + b, 8, 1, HA[3]);
  for (const [x, len] of [[29, 4], [30, 3], [31, 2], [32, 2], [33, 1], [34, 1], [35, 1], [36, 2], [38, 1]]) p.rect(x, 15 + b, 1, len, HA[2]);
  p.px(30, 13 + b, HA[4]);
  p.poly([[39, 13 + b], [42, 14 + b], [42, 20 + b], [43 + sw, 24 + hb], [42 + sw, 28 + hb], [40 + sw, 27 + hb], [41, 22 + b], [39, 18 + b]], HA[2]);
  p.line(41, 15 + b, 41, 20 + b, HA[4]);
  p.line(42, 21 + b, 42 + sw, 26 + hb, HA[3]);
  p.px(41 + sw, 28 + hb, HA[1]);

  // the hat: a pinched crown tipped back at an angle, a band of silver conchos, the brim curling up at the edges
  const tip = P.hs;
  p.round(29, 3 + b, 12, 9, H[2], 3);
  p.rect(30, 4 + b, 4, 6, H[3]);
  p.rect(31, 3 + b, 6, 1, H[4]);
  p.rect(35, 4 + b, 1, 5, H[1]);   // the pinch down its front
  p.rect(29, 9 + b, 12, 2, BD[1]);
  p.rect(29, 9 + b, 12, 1, BD[2]);
  for (const x of [31, 34, 37]) p.px(x, 9 + b, S[5]);
  p.px(39, 10 + b, S[4]);
  p.rect(22 + tip, 11 + b, 25, 2, H[3]);
  p.rect(23 + tip, 11 + b, 23, 1, H[4]);
  p.rect(24 + tip, 13 + b, 21, 1, H[1]);
  p.px(22 + tip, 10 + b, H[3]);
  p.px(21 + tip, 9 + b, H[2]);
  p.px(46 + tip, 10 + b, H[3]);
  p.px(47 + tip, 9 + b, H[2]);

  // gun arm: the jacket's sleeve with its fringe, a fingerless leather glove
  p.round(37, 24 + b, 5, 6, D[3], 1);
  p.rect(38, 25 + b, 2, 1, D[4]);
  p.rect(38, 30 + b, 4, 4, D[2]);
  p.rect(38, 30 + b, 4, 1, D[4]);
  for (let y = 26; y <= 32; y += 2) p.px(42, y + b, D[1]);
  p.rect(39, 34 + b, 3, 3, L[3]);
  p.px(39, 34 + b, L[4]);
  p.px(41, 36 + b, RAMP.skin[2]);
}

// in Dahlia's saddle her body is drawn this far up (on top of the sitting pose's 6 down), so she sits on the saddle
const GUNSLINGER_RIDE_RAISE = -10;

/** Her frames, plus `ride`: sitting astride Dahlia, the legs bent down her side (two breathing frames; .b is the body's bob). */
function buildGunslingerFrames() {
  const out = buildCuteHero(drawGunslinger);
  CUTE_SITTING = true;
  out.ride = [CUTE_POSES.idle[0], CUTE_POSES.idle[3]].map((P) => {
    const p = new PixelArt(64, 64);
    p.ctx.translate(0, 6 + GUNSLINGER_RIDE_RAISE);
    drawGunslinger(p, { ...P, s: 0, lb: 0, lf: 0, ba: 0 });
    p.ctx.setTransform(1, 0, 0, 1, 0, 0);
    p.outline(OUTLINE, 0.5);
    return { img: p.canvas, flash: PixelArt.silhouette(p.canvas), b: P.b + 6 + GUNSLINGER_RIDE_RAISE };
  });
  CUTE_SITTING = false;
  return out;
}

/**
 * Her guns, bullets and grenade, and the HUD icons (Sprites.icons.gunslinger: primary, secondary (swap), e (her mare),
 * f, one icon per gun (gun_pistol, gun_shotgun, gun_rifle), and q plus one ult icon per gun: q_pistol, q_shotgun, q_rifle).
 */
function buildGunslingerSprites() {
  const S = RAMP.steel;
  const G = RAMP.gold;
  const W = GUNSLINGER_LOOK.wood;
  const FIRE = ['#e0461e', '#ff8a1e', '#ffd34a', '#fff6c8'];
  const weapon = (w, h, pivotX, pivotY, fn) => ({ img: PixelArt.make(w, h, fn, OUTLINE, 0.5), pivotX, pivotY });

  // the six-shooter: a long barrel, the fluted cylinder, a walnut grip curling down (pointing right, the grip at the pivot)
  const revolver = (p, x, y) => {
    p.rect(x + 8, y + 2, 11, 2, S[3]);
    p.rect(x + 8, y + 2, 11, 1, S[4]);
    p.px(x + 18, y + 1, S[4]);              // front sight
    p.rect(x + 4, y + 2, 5, 4, S[2]);       // the frame
    p.round(x + 6, y + 1, 5, 5, S[3], 1);   // the cylinder
    p.rect(x + 7, y + 2, 1, 3, S[1]);
    p.rect(x + 9, y + 2, 1, 3, S[1]);
    p.px(x + 7, y + 1, S[5]);
    p.px(x + 3, y + 1, S[2]);               // the hammer
    p.rect(x + 6, y + 6, 3, 1, S[2]);       // trigger guard
    p.px(x + 7, y + 7, S[2]);
    p.poly([[x + 3, y + 4], [x + 6, y + 4], [x + 5, y + 9], [x + 2, y + 9]], W[2]);
    p.line(x + 4, y + 5, x + 3, y + 8, W[4]);
  };
  Sprites.weapons.revolver = weapon(20, 10, 4, 6, (p) => revolver(p, 0, 0));

  // the double-barrelled shotgun: a short walnut stock, the steel action, two barrels side by side
  const shotgun = (p, x, y) => {
    p.poly([[x, y + 4], [x + 9, y + 3], [x + 9, y + 7], [x + 1, y + 8]], W[2]);
    p.line(x + 1, y + 4, x + 8, y + 3, W[4]);
    p.rect(x + 9, y + 2, 6, 4, S[2]);
    p.rect(x + 9, y + 2, 6, 1, S[4]);
    p.rect(x + 15, y + 1, 15, 2, S[3]);
    p.rect(x + 15, y + 1, 15, 1, S[4]);
    p.rect(x + 15, y + 3, 15, 2, S[2]);
    p.rect(x + 15, y + 5, 7, 2, W[3]);      // fore-end
    p.rect(x + 15, y + 5, 7, 1, W[4]);
    p.px(x + 29, y + 1, S[5]);
    p.rect(x + 11, y + 6, 1, 2, S[2]);      // trigger
  };
  Sprites.weapons.shotgun = weapon(31, 9, 10, 6, (p) => shotgun(p, 0, 0));

  // the lever-action rifle: a long stock, a brass receiver, a long barrel over its magazine tube, the lever's loop below
  const rifle = (p, x, y) => {
    p.poly([[x, y + 4], [x + 10, y + 3], [x + 10, y + 7], [x + 1, y + 8]], W[2]);
    p.line(x + 1, y + 4, x + 9, y + 3, W[4]);
    p.rect(x + 10, y + 2, 7, 4, G[2]);
    p.rect(x + 10, y + 2, 7, 1, G[3]);
    p.rect(x + 10, y + 5, 7, 1, G[1]);
    p.rect(x + 17, y + 2, 21, 2, S[2]);
    p.rect(x + 17, y + 2, 21, 1, S[4]);
    p.rect(x + 17, y + 4, 17, 1, S[1]);
    p.rect(x + 17, y + 4, 8, 2, W[3]);      // fore-end
    p.px(x + 37, y + 1, S[4]);
    p.rect(x + 25, y + 1, 2, 1, S[3]);      // rear sight
    p.rect(x + 11, y + 6, 5, 1, S[2]);      // the lever's loop
    p.rect(x + 11, y + 6, 1, 3, S[2]);
    p.rect(x + 15, y + 6, 1, 3, S[2]);
    p.rect(x + 11, y + 8, 5, 1, S[3]);
  };
  Sprites.weapons.leverRifle = weapon(39, 9, 13, 6, (p) => rifle(p, 0, 0));

  const sprite = (w, h, fn) => PixelArt.make(w, h, fn, OUTLINE);
  // a revolver bullet streaking along: a brass slug, a pale streak behind it (pointing right)
  Sprites.projectiles.slug = sprite(9, 4, (p) => {
    p.rect(0, 1, 5, 2, 'rgba(255, 240, 200, 0.55)');
    p.rect(3, 1, 3, 2, '#fff6c8');
    p.rect(6, 1, 2, 2, G[2]);
    p.px(7, 1, G[3]);
  });
  // the same, burning (Burning Onslaught)
  Sprites.projectiles.fireSlug = sprite(12, 6, (p) => {
    p.rect(0, 2, 6, 2, FIRE[0]);
    p.rect(3, 1, 5, 4, FIRE[1]);
    p.rect(6, 2, 3, 2, FIRE[2]);
    p.rect(9, 2, 2, 2, FIRE[3]);
  });
  // a pellet of buckshot
  Sprites.projectiles.pellet = sprite(5, 5, (p) => {
    p.circle(2, 2, 1.5, S[3]);
    p.px(1, 1, S[5]);
  });
  // a scrap of shrapnel
  Sprites.projectiles.shrapnel = sprite(5, 3, (p) => {
    p.poly([[0, 1], [4, 0], [3, 2]], S[2]);
    p.px(3, 0, S[4]);
  });
  // a rifle round: a long bright streak
  Sprites.projectiles.rifleRound = sprite(16, 4, (p) => {
    p.rect(0, 1, 10, 2, 'rgba(255, 240, 200, 0.5)');
    p.rect(6, 1, 6, 2, '#fff6c8');
    p.rect(12, 1, 3, 2, G[2]);
    p.px(14, 1, G[3]);
  });
  // Deadeye's shot: a white-hot round in a blue streak
  Sprites.projectiles.deadeyeRound = sprite(24, 6, (p) => {
    p.rect(0, 2, 14, 2, 'rgba(154, 208, 255, 0.6)');
    p.rect(8, 1, 10, 4, '#9ad0ff');
    p.rect(12, 2, 9, 2, '#e6f6ff');
    p.rect(21, 2, 2, 2, '#ffffff');
  });
  // the grenade: an iron pineapple, a brass pin and ring
  Sprites.projectiles.grenade = sprite(9, 11, (p) => {
    p.round(1, 3, 7, 8, '#3a4a2a', 3);
    p.rect(2, 4, 2, 5, '#5a6e3e');
    for (const y of [5, 7, 9]) p.rect(2, y, 5, 1, '#26301c');
    p.rect(3, 1, 3, 2, S[3]);
    p.px(6, 0, G[2]);
    p.px(7, 1, G[2]);
  });

  // ---------- HUD icons (28x28) ----------
  const icon = (fn) => PixelArt.bevel(PixelArt.make(28, 28, fn, OUTLINE));
  const flash = (p, x, y, r) => {
    p.circle(x, y, r, FIRE[1]);
    p.circle(x, y, r * 0.6, FIRE[2]);
    p.circle(x, y, r * 0.25, '#ffffff');
  };
  const bullet = (p, x, y, c = G[2]) => { p.rect(x, y, 3, 2, c); p.px(x + 3, y, G[3]); p.px(x + 3, y + 1, c); };
  Sprites.icons.gunslinger = {
    // the six-shooter, a fan of six bullets streaking out of it
    primary: icon((p) => {
      for (let i = 0; i < 6; i++) {
        const a = -0.55 + i * 0.22;
        p.line(14, 12, 14 + Math.cos(a) * 13, 12 + Math.sin(a) * 13, i % 2 ? '#ffe680' : '#fff6c8', 1);
      }
      revolver(p, 0, 12);
    }),
    // the shotgun going off, buckshot spraying
    gun_shotgun: icon((p) => {
      shotgun(p, -6, 16);
      flash(p, 25, 18, 3);
      for (const [x, y] of [[21, 9], [25, 6], [26, 11], [22, 4], [27, 14]]) p.rect(x, y, 2, 2, S[4]);
    }),
    // the rifle, its shot piercing through three hearts in a row
    gun_rifle: icon((p) => {
      rifle(p, -12, 19);
      p.line(10, 8, 27, 8, '#fff6c8', 1);
      for (const x of [13, 19, 25]) { p.rect(x - 1, 6, 3, 5, '#c0342a'); p.px(x - 1, 6, '#e05a44'); }
    }),
    // the swap: a revolver's cylinder turning, two curved arrows chasing round it
    secondary: icon((p) => {
      for (let a = 0; a < TAU; a += 0.05) {
        const gap = (a > 1.2 && a < 1.9) || (a > 4.3 && a < 5.0);
        if (!gap) { p.px(14 + Math.cos(a) * 11, 14 + Math.sin(a) * 11, '#ffd34a'); p.px(14 + Math.cos(a) * 10, 14 + Math.sin(a) * 10, '#b08a3e'); }
      }
      p.poly([[18, 25], [23, 21], [24, 27]], '#ffd34a');
      p.poly([[10, 3], [5, 7], [4, 1]], '#ffd34a');
      p.circle(14, 14, 7, S[2]);
      p.circle(14, 14, 6, S[3]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        p.circle(14 + Math.cos(a) * 3.6, 14 + Math.sin(a) * 3.6, 1.2, i === 0 ? G[3] : S[1]);
      }
      p.px(12, 11, S[5]);
    }),
    // Dahlia: her paint mare's head, a red dahlia in the bridle, her pale mane flying
    e: icon((p) => {
      const M = DAHLIA_LOOK;
      p.poly([[6, 27], [8, 14], [13, 6], [17, 3], [20, 6], [26, 16], [26, 21], [22, 22], [17, 16], [13, 27]], M.coat[3]);
      p.poly([[13, 6], [17, 3], [20, 6], [22, 11], [17, 12]], M.patch[2]);
      p.poly([[8, 14], [12, 10], [13, 27], [6, 27]], M.patch[1]);
      p.poly([[20, 15], [26, 16], [26, 21], [22, 22]], M.coat[2]);
      p.px(25, 18, OUTLINE);
      p.poly([[13, 4], [14, 0], [16, 4]], M.patch[2]);   // ear
      p.poly([[3, 26], [5, 14], [10, 6], [13, 7], [9, 14], [8, 27]], M.mane[2]);
      p.line(6, 22, 9, 10, M.mane[3]);
      p.round(16, 9, 4, 4, '#0c0808', 1);
      p.px(16, 9, '#ffffff');
      p.line(16, 8, 18, 7, OUTLINE);
      p.line(15, 13, 25, 17, RAMP.leather[1]);
      p.line(17, 12, 14, 22, RAMP.leather[1]);
      p.px(15, 13, RAMP.steel[4]);
      p.circle(12, 5, 2.6, M.flower[1]);
      p.circle(12, 5, 1.6, M.flower[2]);
      p.px(12, 5, M.flower[3]);
    }),
    // a wanted poster with a red crosshair over it
    f: icon((p) => {
      p.rect(5, 2, 18, 24, '#d8c49a');
      p.rect(5, 2, 18, 1, '#efe2bc');
      p.rect(7, 4, 14, 3, '#5a3a1a');
      p.circle(14, 14, 4, '#8a6a44');
      p.rect(9, 21, 10, 2, '#5a3a1a');
      for (let a = 0; a < TAU; a += 0.12) p.px(14 + Math.cos(a) * 8, 14 + Math.sin(a) * 8, '#e0302a');
      p.rect(13, 3, 2, 6, '#e0302a'); p.rect(13, 19, 2, 6, '#e0302a');
      p.rect(3, 13, 6, 2, '#e0302a'); p.rect(19, 13, 6, 2, '#e0302a');
    }),
    // (the generic ult icon: a pair of revolvers, back to back)
    q: icon((p) => {
      revolver(p, 6, 3);
      p.ctx.save(); p.ctx.translate(28, 0); p.ctx.scale(-1, 1); revolver(p, 6, 15); p.ctx.restore();
    }),
    // Burning Onslaught: three burning bullets in a fan
    q_pistol: icon((p) => {
      for (const [x, y] of [[4, 6], [9, 13], [4, 20]]) {
        p.poly([[x, y], [x + 10, y - 2], [x + 13, y + 1], [x + 10, y + 4]], FIRE[0]);
        p.poly([[x + 4, y], [x + 11, y - 1], [x + 13, y + 1], [x + 11, y + 3]], FIRE[1]);
        p.rect(x + 12, y, 4, 2, FIRE[3]);
        bullet(p, x + 15, y);
      }
    }),
    // TNT Blast: a stick of dynamite, its fuse sparking
    q_shotgun: icon((p) => {
      // three sticks bundled with a paper band, the fuse curling up out of the middle one
      for (const y of [11, 16, 21]) {
        p.rect(3, y, 18, 4, '#c0342a');
        p.rect(3, y, 18, 1, '#e05a44');
        p.rect(3, y + 3, 18, 1, '#861c18');
        p.rect(20, y, 2, 4, '#efe2bc');
      }
      p.rect(9, 11, 5, 14, '#efe2bc');
      p.rect(10, 15, 3, 1, '#3a1a0c');
      p.line(22, 17, 25, 12, '#d8ccb4', 1);
      p.line(25, 12, 23, 7, '#d8ccb4', 1);
      flash(p, 23, 5, 3);
    }),
    // Deadeye: an eye in a scope's crosshair
    q_rifle: icon((p) => {
      p.circle(14, 14, 12, '#1a2436');
      p.circle(14, 14, 10, '#24344e');
      p.ellipse(14, 14, 8, 4, '#e6f6ff');
      p.circle(14, 14, 3, '#3a8ac8');
      p.circle(14, 14, 1.5, '#0e1420');
      p.px(13, 12, '#ffffff');
      p.rect(13, 1, 2, 6, '#e0302a'); p.rect(13, 21, 2, 6, '#e0302a');
      p.rect(1, 13, 6, 2, '#e0302a'); p.rect(21, 13, 6, 2, '#e0302a');
    }),
  };
  Sprites.icons.gunslinger.gun_pistol = Sprites.icons.gunslinger.primary;
  buildDahliaSprites();
}

// ---------------------------------------------------------------
//  Dahlia, the Gunslinger's paint mare (not the mount trader's pony)
// ---------------------------------------------------------------

// a tall white paint with chestnut patches, a long cream mane and tail, white feathered fetlocks, a black tooled
// saddle with silver conchos over a red-and-turquoise blanket, and a red dahlia tucked in her bridle
const DAHLIA_LOOK = {
  coat: ['#8a8478', '#bab2a2', '#e2dccc', '#f8f4ea', '#ffffff'],
  patch: ['#4a1e10', '#7a3618', '#a24e24', '#c46a34'],
  mane: ['#a89068', '#d0b888', '#efdcb0', '#fff4d8'],
  hoof: ['#1a1210', '#3a2a22'],
  saddle: ['#141010', '#2a2220', '#443632', '#5e4c46'],
  blanket: ['#7a1414', '#b82424', '#e04a3a', '#2a9a9a', '#6ad8d0'],
  flower: ['#6a0a1a', '#c01a3a', '#ff4a6a', '#ffd34a'],
};

/**
 * Her frames (80x64, feet on row 58, the saddle where the pony's is, so a rider sits the same):
 * Sprites.npcs.dahlia = { idle: [2], gallop: [4], rear: [1] }, each { img, flash }.
 */
function buildDahliaSprites() {
  const frame = (pose) => {
    const img = PixelArt.make(80, 64, (p) => drawDahlia(p, pose), OUTLINE, 0.5);
    return { img, flash: PixelArt.silhouette(img) };
  };
  Sprites.npcs ??= {};
  Sprites.npcs.dahlia = {
    idle: [frame({ bob: 0, tail: 0 }), frame({ bob: 1, tail: 2 })],
    // a four-beat gallop: stretched out, the hind legs coming under, gathered, the forelegs reaching
    gallop: [
      frame({ bob: 0, gait: 0, fly: 4 }), frame({ bob: -1, gait: 1, fly: 6 }),
      frame({ bob: -2, gait: 2, fly: 5 }), frame({ bob: -1, gait: 3, fly: 3 }),
    ],
    rear: [frame({ bob: 0, rear: true, fly: 3 })],
  };
}

function drawDahlia(p, pose) {
  const C = DAHLIA_LOOK.coat;
  const Pt = DAHLIA_LOOK.patch;
  const M = DAHLIA_LOOK.mane;
  const Hf = DAHLIA_LOOK.hoof;
  const Sd = DAHLIA_LOOK.saddle;
  const Bl = DAHLIA_LOOK.blanket;
  const F = DAHLIA_LOOK.flower;
  const b = pose.bob;
  const fly = pose.fly || 0;   // how far mane and tail stream back
  const sh = (pts, dy = b) => pts.map(([x, y]) => [x, y + dy]);
  if (pose.rear) p.ctx.translate(40, 58), p.ctx.rotate(-0.28), p.ctx.translate(-40, -58);

  // a leg from (x, y) at the body to the hoof: thigh down to the knee at (kx, ky), cannon to the hoof at (hx, hy)
  const leg = (x, y, kx, ky, hx, hy, c, far) => {
    p.line(x, y, kx, ky, c[far ? 1 : 2], 4);
    p.line(kx + 1, ky, hx + 1, hy - 3, c[far ? 1 : 2], 3);
    p.rect(hx, hy - 4, 4, 2, C[4]);                     // the white feathering at the fetlock
    p.px(hx - 1, hy - 3, C[3]);
    p.rect(hx, hy - 2, 4, 3, Hf[far ? 0 : 1]);
  };
  // where each leg's knee and hoof are in this frame: [kneeDx, kneeDy, hoofDx, hoofDy] from straight down
  const G = {
    stand: { fb: [0, 0, 0, 0], ff: [0, 0, 0, 0], hb: [0, 0, 0, 0], hf: [0, 0, 0, 0] },
    0: { fb: [6, -2, 12, -3], ff: [8, -4, 15, -6], hb: [-6, -1, -12, -2], hf: [-7, -2, -14, -4] },
    1: { fb: [3, 0, 4, 0], ff: [6, -3, 10, -5], hb: [2, -2, 6, -3], hf: [-4, 0, -6, 0] },
    2: { fb: [-3, -3, -2, -6], ff: [-2, -4, -4, -7], hb: [5, -4, 8, -6], hf: [4, -3, 6, -5] },
    3: { fb: [-4, 0, -6, 0], ff: [3, -2, 6, -3], hb: [-2, 0, -4, 0], hf: [1, -2, 0, -3] },
  }[pose.gait ?? 'stand'];
  const coat = [C[1], C[2], C[3]];
  const patchLeg = [Pt[0], Pt[1], Pt[2]];
  const lift = pose.gait !== undefined ? -1 : 0;
  // the far legs first
  leg(25, 42 + b, 25 + G.hb[0], 49 + G.hb[1] + lift, 24 + G.hb[2], 58 + G.hb[3] + lift, patchLeg, true);
  leg(53, 42 + b, 53 + G.fb[0], 49 + G.fb[1] + lift, 53 + G.fb[2], 58 + G.fb[3] + lift, coat, true);

  // the tail: long and pale, streaming out behind her
  p.poly(sh([[21, 31], [15 - fly, 32], [9 - fly * 1.5, 38 + fly * 0.3], [6 - fly * 2, 48 - fly], [11 - fly, 47 - fly * 0.5], [14 - fly * 0.5, 41], [20, 37]]), M[2]);
  p.line(18, 33 + b, 9 - fly * 1.5, 44 - fly * 0.5 + b, M[3]);
  p.line(16, 37 + b, 8 - fly * 1.8, 47 - fly + b, M[1]);

  // the body: long and deep-chested, white with a big chestnut patch over the hindquarters and one on the shoulder
  p.round(19, 28 + b, 44, 17, C[3], 7);
  p.round(21, 29 + b, 32, 5, C[4], 3);
  p.rect(24, 43 + b, 34, 2, C[1]);
  p.poly(sh([[19, 34], [22, 29], [31, 28], [33, 33], [30, 40], [24, 44], [20, 41]]), Pt[2]);
  p.line(22, 31 + b, 29, 29 + b, Pt[3]);
  p.poly(sh([[52, 30], [58, 31], [60, 38], [55, 41], [51, 36]]), Pt[1]);

  // the near legs
  leg(30, 42 + b, 30 + G.hf[0], 49 + G.hf[1] + lift, 30 + G.hf[2], 58 + G.hf[3] + lift, coat, false);
  leg(57, 42 + b, 57 + G.ff[0], 49 + G.ff[1] + lift, 57 + G.ff[2], 58 + G.ff[3] + lift, coat, false);

  // the neck arched up proud, the head fine and tapered with a chestnut blaze-edged face
  p.poly(sh([[52, 33], [57, 19], [63, 12], [70, 13], [73, 19], [69, 23], [63, 23], [61, 35]]), C[3]);
  p.poly(sh([[57, 19], [63, 12], [65, 14], [60, 22]]), C[4]);
  p.poly(sh([[63, 12], [70, 13], [69, 16], [64, 16]]), Pt[2]);    // the patch over her poll and eye
  p.round(67, 16 + b, 9, 7, C[3], 2);
  p.rect(73, 20 + b, 2, 2, C[2]);
  p.px(74, 21 + b, Hf[0]);                                         // nostril
  // a big glossy eye with long lashes
  p.round(65, 15 + b, 4, 4, '#0c0808', 1);
  p.px(65, 15 + b, '#ffffff');
  p.px(67, 17 + b, '#3a5aa0');
  p.line(65, 14 + b, 68, 13 + b, Hf[0]);
  p.px(64, 14 + b, Hf[0]);
  p.rect(69, 19 + b, 2, 1, '#e88a94');                             // blush
  p.poly(sh([[62, 13], [62, 7], [65, 12]]), Pt[2]);                // ear
  p.px(63, 10 + b, Pt[3]);
  // the bridle: black leather with a silver concho at the cheek, the reins back to the saddle horn
  p.line(64, 19 + b, 74, 19 + b, Sd[1]);
  p.line(64, 13 + b, 64, 21 + b, Sd[1]);
  p.px(64, 19 + b, RAMP.steel[5]);
  p.line(67, 22 + b, 48, 26 + b, Sd[2]);
  // the long cream mane falling down the neck and blowing back
  p.poly(sh([[51, 33], [54, 22], [61, 12], [63, 13], [60, 21], [57, 30], [52 - fly * 0.6, 36 + fly * 0.2]]), M[2]);
  p.poly(sh([[54, 24], [50 - fly, 25 + fly * 0.3], [48 - fly * 1.2, 30], [52, 30]]), M[1]);
  p.line(55, 25 + b, 60, 15 + b, M[3]);
  p.poly(sh([[61, 11], [66, 9], [65, 13]]), M[2]);                 // the forelock
  // a red dahlia tucked into the bridle behind her ear
  p.circle(61, 12 + b, 2.6, F[1]);
  p.circle(61, 12 + b, 1.6, F[2]);
  p.px(61, 12 + b, F[3]);
  p.px(59, 13 + b, '#3a8a3a');

  // the blanket: red with a turquoise band and a stepped pattern, a gold fringe
  p.rect(31, 27 + b, 18, 10, Bl[1]);
  p.rect(31, 27 + b, 18, 1, Bl[2]);
  p.rect(31, 33 + b, 18, 2, Bl[3]);
  for (let x = 32; x < 48; x += 4) { p.px(x, 31 + b, Bl[4]); p.px(x + 1, 30 + b, Bl[4]); p.px(x + 2, 31 + b, Bl[4]); }
  for (let x = 31; x < 49; x += 2) p.px(x, 37 + b, '#d4ac4c');
  // the black tooled saddle, silver conchos, the horn up front, a stirrup hanging
  p.round(33, 24 + b, 14, 6, Sd[2], 2);
  p.rect(34, 24 + b, 11, 1, Sd[3]);
  p.rect(45, 21 + b, 2, 4, Sd[2]);                                 // horn
  p.px(45, 21 + b, RAMP.steel[4]);
  p.rect(32, 23 + b, 3, 3, Sd[1]);                                 // cantle
  for (const x of [35, 39, 43]) p.px(x, 27 + b, RAMP.steel[5]);
  p.line(40, 30 + b, 40, 40 + b, Sd[1]);
  p.rect(38, 40 + b, 5, 2, RAMP.steel[3]);
  if (pose.rear) p.ctx.setTransform(1, 0, 0, 1, 0, 0);
}

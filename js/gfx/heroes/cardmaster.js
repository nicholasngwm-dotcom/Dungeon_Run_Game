// Card Master: a gambler-sorcerer. A wide-brimmed black hat over long dark hair and a short beard, antique gold on
// his collar and trim, a black leather coat and a short black cape lined in crimson. He carries his staff in one
// hand and a fan of red-backed cards in the other; everything he owns is black, crimson, ivory and old gold.
//
// His arms aren't part of the body in play: CardMaster.drawArms poses them (and what they hold) every frame with
// the pieces below, so the staff moves when he uses the staff and the cards when he uses the cards. The full
// frames (Sprites.heroes.cardmaster, arms at rest) are for portraits, the lobby and sitting; `body` has no arms.

const CARD_MASTER_LOOK = {
  coat: ['#0c0a0e', '#1a161d', '#2c2631', '#494050', '#6e6070'], lining: ['#3c0a12', '#7a1420', '#b02030', '#d84a4c'],
  legs: ['#0f0c11', '#1b171e', '#2f2932'], boots: ['#0c0a0e', '#1f1a20', '#443a42'],
  hair: ['#0e0a0c', '#1e1618', '#30242a', '#4c3a40'], iris: ['#3c0a12', '#8a1420', '#e0303a', '#ffb0a0'],
  glove: ['#1b171e', '#3d3540', '#6a5c66'], ivory: ['#c8b8a0', '#e8dcc8', '#fbf4e6'],
};

/** Where his arms hang from and rest, from his anchor (HERO_ANCHOR), facing right. */
const CARD_MASTER_ARMS = { staffShoulder: [-4, -24], cardShoulder: [6, -24], staffHand: [-12, -14], staffAngle: -Math.PI / 2 - 0.05, staffGrip: 23, cardHand: [12, -15] };

/**
 * One sleeved arm from the shoulder to the hand, the elbow pushed out by `bend`, in whole pixels. rect(x, y, w, h, colour)
 * paints it (PixelArt's or a canvas's). edge: draw its own dark outline (the body frames get theirs from PixelArt).
 * look: the sleeve, hand and cuff colours (the Rogue throws with the same arm in his own).
 */
function cardMasterArm(rect, [sx, sy], [hx, hy], bend, edge = false, look = CARD_MASTER_LOOK) {
  const { coat: C, glove: L, cuff: G = CUTE.brass } = look;
  const len = Math.hypot(hx - sx, hy - sy) || 1;
  const ex = (sx + hx) / 2 - ((hy - sy) / len) * bend;
  const ey = (sy + hy) / 2 + ((hx - sx) / len) * bend;
  const dots = [];
  for (const [x0, y0, x1, y1] of [[sx, sy, ex, ey], [ex, ey, hx, hy]]) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) dots.push([Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n)]);
  }
  const rx = Math.round(hx);
  const ry = Math.round(hy);
  if (edge) {
    for (const [x, y] of dots) rect(x - 3, y - 3, 6, 6, OUTLINE);
    rect(rx - 3, ry - 3, 6, 6, OUTLINE);
  }
  for (const [x, y] of dots) rect(x - 2, y - 2, 4, 4, C[2]);
  for (const [x, y] of dots) rect(x - 2, y + 1, 4, 1, C[1]);
  for (const [x, y] of dots) rect(x - 1, y - 2, 2, 1, C[3]);
  const cuff = dots[Math.max(0, dots.length - 4)];
  rect(cuff[0] - 2, cuff[1] - 2, 4, 4, G[2]);
  rect(cuff[0] - 2, cuff[1] + 1, 4, 1, G[1]);
  rect(rx - 2, ry - 2, 4, 4, L[1]);
  rect(rx - 2, ry - 2, 3, 1, L[2]);
  rect(rx - 2, ry + 1, 4, 1, L[0]);
}

/** The small black cap over a shoulder, trimmed with a thin line of gold, centred on (x, y). big: the near one. */
function cardMasterPauldron(rect, x, y, big, edge = false) {
  const C = CARD_MASTER_LOOK.coat;
  const G = CUTE.brass;
  const w = big ? 6 : 5;
  const l = x - Math.floor(w / 2);
  if (edge) { rect(l, y - 4, w, 5, OUTLINE); rect(l - 1, y - 3, w + 2, 3, OUTLINE); }
  rect(l + 1, y - 3, w - 2, 1, C[3]);
  rect(l, y - 2, w, 1, C[2]);
  rect(l, y - 1, w, 1, G[1]);
  rect(l + 1, y - 1, 2, 1, G[3]);
}

/**
 * His face, in the space under the brim: the eyes a row above the other heroes', to leave the nose, a thin moustache, the
 * mouth and the chin a row each. The goatee comes after the collar (cardMasterGoatee), hanging over it.
 */
function cardMasterFace(p, P) {
  const { hair: HR, iris: I } = CARD_MASTER_LOOK;
  const Sk = RAMP.skin;
  const b = P.b;
  p.round(29, 12 + b, 11, 12, Sk[2], 2);
  p.rect(29, 13 + b, 11, 1, Sk[0]);                       // the hat's shadow
  p.rect(30, 14 + b, 10, 1, Sk[1]);
  if (P.eyes === 'blink') {
    p.rect(30, 18 + b, 3, 1, OUTLINE); p.rect(35, 18 + b, 4, 1, OUTLINE);
  } else {
    p.rect(30, 16 + b, 3, 1, OUTLINE); p.rect(35, 16 + b, 4, 1, OUTLINE); p.px(39, 15 + b, OUTLINE);
    p.px(31, 17 + b, '#ffffff'); p.px(32, 17 + b, I[0]);
    p.px(31, 18 + b, I[1]); p.px(32, 18 + b, I[2]);
    p.px(36, 17 + b, '#ffffff'); p.px(37, 17 + b, I[0]); p.px(38, 17 + b, I[1]);
    p.px(36, 18 + b, I[1]); p.px(37, 18 + b, I[2]); p.px(38, 18 + b, I[1]);
  }
  p.px(34, 19 + b, Sk[1]);                                // nose
  p.rect(33, 20 + b, 5, 1, HR[2]);                        // moustache
  p.rect(34, 21 + b, 3, 1, CUTE.mouth);
  p.rect(29, 13 + b, 1, 10, HR[2]); p.rect(30, 20 + b, 1, 3, HR[2]);   // sideburn, down to the jaw
  p.px(39, 20 + b, Sk[1]); p.px(39, 21 + b, Sk[1]);
}

/** His goatee: the width of the mouth, tapering off the chin over the collar. */
function cardMasterGoatee(p, b) {
  const HR = CARD_MASTER_LOOK.hair;
  p.rect(30, 22 + b, 9, 1, HR[2]);                        // the beard along the jaw
  p.rect(33, 23 + b, 5, 1, HR[1]);
  p.rect(34, 24 + b, 3, 1, HR[1]);
  p.px(35, 25 + b, HR[1]);
  p.px(34, 23 + b, HR[3]);
}

/** Paints him. full: with his arms at rest, the staff and the fan of cards in them. */
function drawCardMaster(p, P, full = true) {
  const K = CARD_MASTER_LOOK;
  const C = K.coat;
  const LI = K.lining;
  const HR = K.hair;
  const G = CUTE.brass;
  const { b, hb, s, sw } = P;
  const f = P.cf;

  // ---------- the cape: short and light, trailing behind him to the knee, its turned edge showing the crimson ----------
  p.poly([[26, 25 + b], [32, 25 + b], [31, 38], [30 + f * 0.5, 47], [27 + f, 48], [24, 38]], LI[1]);
  p.line(29, 36 + b, 29 + f * 0.5, 47, LI[2]);
  p.poly([[25, 24 + b], [30, 25 + b], [28, 37], [27 + f, 48], [22 + f, 47], [23 + f * 0.5, 37], [24, 29 + b]], C[1]);
  p.line(24, 29 + b, 23 + f, 46, C[3]);
  p.line(26, 32 + b, 25 + f, 47, C[0]);
  p.line(22 + f, 47, 27 + f, 48, G[2]);

  // ---------- legs: black leather laced up the side, gold-cuffed boots ----------
  cuteLeg(p, 29, 29 - s, P.lb, [K.legs[0], K.legs[0], K.legs[1]], [K.boots[0], K.boots[0], K.boots[1]], 51);
  const legAt = cuteLeg(p, 34, 34 + s, P.lf, K.legs, K.boots, 51, G[2]);
  if (!CUTE_SITTING) for (const y of [44, 46, 48]) p.px(legAt(y) + 1, y - P.lf, K.lining[2]);
  p.rect(29, 38 + b, 10, 5 - b, K.legs[1]);

  // ---------- body: the coat open over a crimson waistcoat, a gold-buckled belt, short skirts ----------
  p.round(27, 24 + b, 14, 14, C[2], 1);
  p.rect(28, 25 + b, 2, 12, C[3]);
  p.rect(39, 26 + b, 2, 11, C[1]);
  p.poly(shift([[32, 24], [38, 24], [37, 37], [34, 37]], b), LI[1]);
  p.rect(35, 26 + b, 1, 10, LI[2]);
  p.line(32, 25 + b, 34, 36 + b, G[1]);
  p.line(38, 25 + b, 37, 36 + b, G[1]);
  for (const y of [29, 32]) p.px(36, y + b, G[3]);
  p.poly(shift([[27, 38], [34, 38], [32, 45], [26, 45]], b), C[2]);
  p.poly(shift([[37, 38], [41, 38], [42, 44], [38, 44]], b), C[1]);
  p.line(27, 39 + b, 26, 44 + b, C[3]);
  p.rect(27, 37 + b, 14, 2, C[0]);
  p.rect(34, 36 + b, 4, 3, G[2]);
  p.px(34, 36 + b, G[3]); p.rect(35, 37 + b, 2, 1, C[0]);

  // ---------- head: long dark hair, a lean bearded face in the shadow of the hat ----------
  p.poly([[26, 13 + b], [32, 13 + b], [32, 24 + b], [29 + sw * 0.5, 31 + hb], [24 + sw, 33 + hb], [25, 24 + b]], HR[2]);
  p.line(27, 16 + b, 26 + sw, 31 + hb, HR[3]);
  p.line(30, 17 + b, 28 + sw * 0.5, 29 + hb, HR[1]);
  cardMasterFace(p, P);
  // the gold collar standing round his neck
  p.poly(shift([[27, 22], [30, 24], [39, 24], [41, 22], [41, 26], [36, 27], [28, 27]], b), G[1]);
  p.line(28, 24 + b, 31, 26 + b, G[3]);
  p.line(32, 26 + b, 40, 24 + b, G[2]);
  cardMasterGoatee(p, b);

  // the hat: a creased crown, a crimson band with a gold pin, a wide brim curling up at the ends
  p.poly(shift([[28, 10], [29, 4], [31, 2], [34, 3], [37, 2], [39, 4], [40, 10]], b), C[2]);
  p.line(29, 4 + b, 29, 7 + b, C[4]);
  p.line(34, 4 + b, 34, 6 + b, C[0]);
  p.rect(38, 4 + b, 2, 4, C[1]);
  p.rect(28, 7 + b, 12, 2, LI[2]);
  p.rect(28, 7 + b, 5, 1, LI[3]);
  p.rect(35, 6 + b, 2, 3, G[3]);
  p.poly(shift([[20, 7], [23, 9], [45, 9], [48, 7], [47, 11], [41, 13], [26, 13], [21, 11]], b), C[1]);
  p.rect(23, 9 + b, 22, 1, C[3]);
  p.line(20, 7 + b, 23, 9 + b, C[4]);
  p.line(45, 9 + b, 47, 7 + b, C[3]);
  p.rect(27, 12 + b, 13, 1, C[0]);

  if (!full) return;
  // ---------- arms at rest: the staff by his side, the cards fanned in front ----------
  const A = CARD_MASTER_ARMS;
  const rect = (x, y, w, h, c) => p.rect(x, y, w, h, c);
  const at = ([x, y]) => [x + HERO_ANCHOR.x, y + HERO_ANCHOR.y + b];
  const staff = at(A.staffHand);
  if (!CUTE_SITTING) {
    const x = staff[0];
    p.rect(x - 1, 14 + b, 3, 43 - b, OUTLINE);
    p.rect(x, 14 + b, 1, 43 - b, C[4]);
    p.rect(x + 1, 14 + b, 1, 43 - b, C[2]);
    p.rect(x, 29 + b, 2, 10, LI[2]);
    p.circle(x + 0.5, 10 + b, 5, OUTLINE);
    p.circle(x + 0.5, 10 + b, 4, G[2]);
    p.circle(x + 0.5, 10 + b, 3, K.ivory[2]);
    p.rect(x, 7 + b, 1, 6, LI[2]); p.rect(x - 1, 8 + b, 3, 4, LI[2]); p.rect(x - 2, 9 + b, 5, 2, LI[2]);
    p.rect(x - 1, 16 + b, 3, 1, G[3]);
    p.rect(x - 1, 55, 3, 2, G[2]);
  }
  cardMasterArm(rect, at(A.staffShoulder), staff, 2);
  cardMasterPauldron(rect, 28, 26 + b, true);
  const card = at(A.cardHand);
  for (const [dx, dy] of [[-5, -8], [-2, -10], [1, -10], [4, -8]]) {
    p.rect(card[0] + dx - 1, card[1] + dy - 1, 6, 10, OUTLINE);
    p.rect(card[0] + dx, card[1] + dy, 4, 8, K.ivory[2]);
    p.rect(card[0] + dx + 1, card[1] + dy + 1, 2, 6, LI[2]);
  }
  cardMasterArm(rect, at(A.cardShoulder), card, 3);
  cardMasterPauldron(rect, 39, 26 + b, false);
}

/** His frames: the full ones, and `body` (no arms) for play. */
function buildCardMasterFrames() {
  const frames = buildCuteHero((p, P) => drawCardMaster(p, P, true));
  frames.body = buildCuteHero((p, P) => drawCardMaster(p, P, false));
  return frames;
}

// the four suits of a real deck: black ones and red ones. The pip's shape tells them apart (it's on the staff's
// head, the HUD and every card). ink: the pip on a card; colors: their magic, darkest first; rgb: its glow
const CARD_SUIT_IDS = ['spade', 'club', 'heart', 'diamond'];
const CARD_SUITS = {
  spade: { name: 'Spades', ink: '#17141a', rgb: '200, 60, 66', colors: ['#17141a', '#a01c2a', '#f4e8e0'], pip: ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', 'XXXXXXX', '.X.X.X.', '..XXX..'] },
  club: { name: 'Clubs', ink: '#17141a', rgb: '176, 34, 44', colors: ['#17141a', '#7c1420', '#e0c8c0'], pip: ['..XXX..', '..XXX..', 'XX.X.XX', 'XXXXXXX', 'XX.X.XX', '...X...', '..XXX..'] },
  heart: { name: 'Hearts', ink: '#c01c2c', rgb: '230, 44, 62', colors: ['#4a0a14', '#c01c2c', '#ff7a7a'], pip: ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'] },
  diamond: { name: 'Diamonds', ink: '#c01c2c', rgb: '240, 64, 56', colors: ['#4a0a14', '#d42a30', '#ffb09a'], pip: ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'] },
};

/** Paints a suit's pip (7x7, each pixel `k` big) with its top left at (x, y). */
function paintPip(p, suit, x, y, color, k = 1) {
  CARD_SUITS[suit].pip.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'X') p.rect(x + i * k, y + j * k, k, k, color); }));
}

/**
 * His gear and HUD icons: Sprites.weapons.cardStaff_<suit> (its head bears the chosen trick's suit),
 * Sprites.cards (17x23, the deck picker's and the table's; `back` is a face-down card),
 * Sprites.projectiles.cards (the small ones he throws; `held` is the red-backed one in his fan) and Sprites.icons.cardmaster.
 */
function buildCardMasterSprites() {
  const G = CUTE.brass;
  const { coat: C, lining: LI } = CARD_MASTER_LOOK;
  Sprites.cards = {};
  Sprites.projectiles.cards = {};
  for (const [suit, { ink, pip }] of Object.entries(CARD_SUITS)) {
    // 52x18, lying along +x: black lacquer wrapped in crimson, and a gold-rimmed ivory disc with the suit's pip on it
    // (turned so it stands upright when the staff does). headX is the disc's middle
    Sprites.weapons[`cardStaff_${suit}`] = { pivotX: 10, pivotY: 9, headX: 42, img: PixelArt.make(52, 18, (p) => {
      p.rect(2, 8, 32, 3, C[2]);
      p.rect(2, 8, 32, 1, C[4]);
      p.rect(2, 10, 32, 1, C[0]);
      p.rect(1, 7, 3, 5, G[2]);
      p.rect(18, 8, 10, 3, LI[1]);
      for (let x = 18; x < 28; x += 3) p.rect(x, 8, 1, 3, LI[2]);
      for (const x of [16, 28, 33]) { p.rect(x, 7, 2, 5, G[1]); p.rect(x, 7, 2, 1, G[3]); }
      p.poly([[46, 6], [50, 9.5], [46, 13]], G[3]);
      p.poly([[35, 4], [40, 4], [37, 8]], G[2]);
      p.poly([[35, 15], [40, 15], [37, 11]], G[1]);
      p.circle(42, 9, 6, G[1]);
      p.circle(42, 9, 5.5, G[2]);
      p.circle(42, 9, 4.5, '#fbf4e6');
      pip.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'X') p.px(45 - j, 6 + i, ink); }));
    }, OUTLINE) };
    Sprites.cards[suit] = PixelArt.make(17, 23, (p) => {
      p.round(1, 1, 15, 21, '#fffaf0', 1);
      p.rect(2, 20, 13, 1, '#d8ccb4');
      p.rect(14, 2, 1, 19, '#e8dcc4');
      paintPip(p, suit, 5, 8, ink);
      for (const [x, y] of [[3, 3], [12, 18]]) p.rect(x, y, 2, 2, ink);
    }, OUTLINE);
    Sprites.projectiles.cards[suit] = PixelArt.make(11, 15, (p) => {
      p.rect(1, 1, 9, 13, '#fffaf0');
      p.rect(9, 2, 1, 12, '#e0d4bc');
      paintPip(p, suit, 2, 4, ink);
    }, OUTLINE);
  }
  Sprites.cards.back = PixelArt.make(17, 23, (p) => {
    p.round(1, 1, 15, 21, '#fffaf0', 1);
    p.rect(3, 3, 11, 17, LI[1]);
    for (let y = 3; y < 20; y++) for (let x = 3; x < 14; x++) if ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0) p.px(x, y, LI[2]);
    p.poly([[8.5, 7], [12, 11.5], [8.5, 16], [5, 11.5]], G[2]);
    p.px(8, 11, '#ffffff');
  }, OUTLINE);
  Sprites.projectiles.cards.held = PixelArt.make(9, 13, (p) => {
    p.rect(1, 1, 7, 11, '#fbf4e6');
    p.rect(2, 2, 5, 9, LI[2]);
    p.rect(2, 9, 5, 2, LI[1]);
    p.rect(4, 5, 1, 3, G[3]); p.rect(3, 6, 3, 1, G[3]);
  }, OUTLINE);
  // the Club trick's shot: a ball of black magic, burning crimson at the rim, with a club in it
  Sprites.projectiles.clubOrb = PixelArt.make(24, 24, (p) => {
    p.circle(12, 12, 10, LI[2]);
    p.circle(12, 12, 9, LI[0]);
    p.circle(12, 12, 8, C[1]);
    p.rect(6, 5, 4, 1, LI[3]); p.rect(5, 6, 1, 3, LI[3]);
    paintPip(p, 'club', 5, 5, '#f4e8e0', 2);
  }, OUTLINE);

  // a little gold crown (over whoever has the Royal Flush, and in their buff chip)
  const crown = (p, x, y, w) => {
    p.poly([[x, y], [x + w * 0.25, y + 4], [x + w * 0.5, y - 2], [x + w * 0.75, y + 4], [x + w, y], [x + w - 1, y + 9], [x + 1, y + 9]], G[2]);
    p.rect(x + 1, y + 7, w - 1, 2, G[1]);
    p.rect(x + 1, y + 3, 1, 4, G[3]);
    p.rect(x + Math.floor(w / 2) - 1, y + 4, 2, 2, '#c01c2c');
    for (const [cx, cy] of [[x, y - 1], [x + w * 0.5, y - 3], [x + w, y - 1]]) p.rect(cx - 1, cy, 2, 2, G[3]);
  };
  Sprites.items.royalCrown = PixelArt.make(20, 16, (p) => crown(p, 3, 5, 14), OUTLINE);
  Sprites.pickups.buff_royal = PixelArt.make(18, 18, (p) => {
    p.circle(9, 9, 8, LI[0]);
    p.circle(9, 9, 7, LI[1]);
    crown(p, 4, 6, 10);
  }, OUTLINE);
  Sprites.pickups.buff_mend = PixelArt.make(18, 18, (p) => {
    p.circle(9, 9, 8, C[0]);
    p.circle(9, 9, 7, C[2]);
    paintPip(p, 'heart', 5, 6, '#d42a30');
    p.rect(12, 10, 1, 5, '#8cff9a'); p.rect(10, 12, 5, 1, '#8cff9a');
  }, OUTLINE);

  // ---------- HUD icons (28x28) ----------
  const icon = (fn) => PixelArt.bevel(PixelArt.make(28, 28, fn, OUTLINE), { light: 0.2, shade: 0.85 });
  const card = (p, x, y, suit, w = 11, h = 15) => {
    p.rect(x - 1, y - 1, w + 2, h + 2, OUTLINE);
    p.rect(x, y, w, h, '#fffaf0');
    p.rect(x + w - 1, y + 1, 1, h - 1, '#dccfb4');
    if (suit) paintPip(p, suit, x + Math.floor((w - 7) / 2), y + Math.floor((h - 7) / 2), CARD_SUITS[suit].ink);
  };
  const burst = (p, x, y, r, cols) => {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; p.line(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, cols[0], 2); }
    p.circle(x, y, r * 0.55, cols[1]);
    p.circle(x, y, r * 0.25, '#ffffff');
  };
  const swap = (p, x, y) => {
    p.rect(x, y, 7, 2, G[3]); p.poly([[x + 6, y - 2], [x + 10, y + 1], [x + 6, y + 4]], G[3]);
    p.rect(x + 3, y + 5, 7, 2, G[2]); p.poly([[x + 4, y + 3], [x, y + 6], [x + 4, y + 9]], G[2]);
  };
  const icons = {
    // three cards thrown in a spread, each bursting
    primary: icon((p) => {
      card(p, 2, 2, 'heart', 9, 11); card(p, 10, 8, 'spade', 9, 11); card(p, 2, 15, 'diamond', 9, 11);
      burst(p, 22, 5, 5, ['#a01c2a', '#ff7a7a']); burst(p, 23, 22, 4, ['#a01c2a', '#ff7a7a']);
    }),
    // the spade trick: the staff's slash, black with a crimson edge
    spade: icon((p) => {
      for (let a = -1.3; a < 1.35; a += 0.06) {
        const w = 5 * Math.cos(a);
        p.line(7 + Math.cos(a) * 18, 14 + Math.sin(a) * 13, 7 + Math.cos(a) * (18 - w), 14 + Math.sin(a) * (13 - w * 0.6), '#17141a', 2);
        p.rect(7 + Math.cos(a) * 18, 14 + Math.sin(a) * 13, 3, 2, '#cc3a40');
      }
      paintPip(p, 'spade', 2, 7, '#f4e8e0', 2);
    }),
    // the club trick: one shot, blowing up
    club: icon((p) => {
      burst(p, 19, 10, 9, ['#a01c2a', '#ff7a7a']);
      p.circle(10, 18, 9, '#a01c2a'); p.circle(10, 18, 8, '#17141a');
      paintPip(p, 'club', 3, 11, '#f4e8e0', 2);
    }),
    // the diamond trick: volleys of cards
    diamond: icon((p) => {
      for (const [x, y] of [[1, 2], [1, 11], [1, 20]]) p.rect(x, y + 3, 6, 1, '#cc3a40');
      card(p, 7, 1, 'diamond', 8, 10); card(p, 17, 1, 'diamond', 8, 10);
      card(p, 12, 9, 'diamond', 9, 11);
      card(p, 7, 17, 'diamond', 8, 10); card(p, 17, 17, 'diamond', 8, 10);
    }),
    // the heart trick: a big heart with cards thrown out all round it
    heart: icon((p) => {
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; p.rect(12 + Math.cos(a) * 11, 12 + Math.sin(a) * 11, 4, 5, '#fffaf0'); }
      p.circle(14, 14, 8, '#17141a');
      paintPip(p, 'heart', 7, 8, '#c01c2c', 2);
      p.rect(9, 10, 2, 2, '#ffc0c8');
      p.rect(13, 11, 2, 6, '#ffffff'); p.rect(11, 13, 6, 2, '#ffffff');
    }),
    // swap decks: all four suits
    f: icon((p) => {
      card(p, 2, 2, 'spade', 10, 11); card(p, 16, 2, 'club', 10, 11);
      card(p, 2, 15, 'heart', 10, 11); card(p, 16, 15, 'diamond', 10, 11);
    }),
    // the royal flush: a crown over a fan of cards
    q: icon((p) => {
      for (const [x, y, s] of [[1, 14, 'spade'], [17, 14, 'diamond'], [9, 11, 'heart']]) card(p, x, y, s, 9, 12);
      crown(p, 5, 4, 18);
    }),
    // staff slam: the staff brought down, the shockwave running out
    slam: icon((p) => {
      p.ellipse(14, 22, 13, 5, '#6e121e'); p.ellipse(14, 22, 10, 3, '#cc3a40'); p.ellipse(14, 22, 5, 2, '#fbf4e6');
      p.rect(13, 5, 3, 18, C[1]); p.rect(13, 5, 1, 18, C[4]);
      p.circle(14, 5, 5, G[2]); p.circle(14, 5, 3, '#fbf4e6'); p.rect(13, 4, 3, 3, '#c01c2c');
      p.rect(12, 14, 5, 2, G[2]);
    }),
  };
  // E: the other deck's card, and the arrows that bring it to hand
  for (const suit of CARD_SUIT_IDS) {
    icons[`next_${suit}`] = icon((p) => {
      p.rect(2, 3, 12, 17, OUTLINE); p.rect(3, 4, 10, 15, C[3]); p.rect(5, 6, 6, 11, LI[2]);
      card(p, 9, 8, suit, 12, 17);
      swap(p, 16, 2);
    });
  }
  icons.secondary = icons.spade;
  icons.e = icons.next_heart;
  Sprites.icons.cardmaster = icons;
}

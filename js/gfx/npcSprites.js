// Friendly NPCs in the heroes' cute style (js/gfx/heroes/cute.js): Mira the
// shopkeeper, Chef Bruno, Bram the enchanter, the blacksmith (with his
// hammering animation), the lobby tinkerer (welding), the traders, the ranch
// hand and the helper. 64x64, facing right, anchor (32, 50), with the heroes'
// 8-frame idle, a talking one for their portraits, and gestures of their own
// (npcActions; NpcAnim plays them). Plus the mount trader's pony (80x64).

const NPC_EYES = {
  green: ['#1e3a2a', '#2e6a42', '#4a9a62', '#b0e8b8'],
  brown: ['#2a1a0a', '#4a3018', '#7a5430', '#d0a878'],
  blue: ['#16203e', '#2a4a8a', '#5a80c8', '#cfe0ff'],
  teal: ['#0e2a30', '#1e5a64', '#3a9aa8', '#b8f0f0'],
};

/** A cap of hair over the head (ramp darkest first, 4+ colours), with a lock down the back of the head. */
function npcHairCap(p, P, H, opts = {}) {
  const b = P.b;
  p.round(27, 8 + b, 15, 7, H[2], 3);
  p.rect(29, 9 + b, 7, 1, H[3]);
  p.rect(27, 12 + b, 2, opts.long ? 11 : 8, H[2]);
  p.px(27, 13 + b, H[1]);
}

/**
 * The front arm reaching from the shoulder to P.arm = [x, y] (the middle of the hand), for gestures.
 * R = the sleeve's [shade, mid, light]. Without P.arm each NPC draws their arm at rest themselves.
 */
function npcArm(p, P, R, hand = RAMP.skin[2]) {
  const b = P.b;
  const [x, y] = P.arm;
  // the elbow bends out below a straight line, more the nearer the hand is
  const bend = Math.max(0, 5 - Math.hypot(x - 38, y - 26) * 0.3);
  const ex = Math.round((38 + x) / 2 + (y < 24 ? bend * 0.6 : 0));
  const ey = Math.round((26 + y) / 2 + bend);
  for (const [x0, y0, x1, y1] of [[36, 25, ex - 1, ey - 1], [ex - 1, ey - 1, x - 1, y]]) {
    p.line(x0, y0 + b, x1, y1 + b, R[1], 4);
    p.line(x0, y0 + b, x1, y1 + b, R[2]);
    p.line(x0 + 3, y0 + 3 + b, x1 + 3, y1 + 3 + b, R[0]);
  }
  p.round(x - 2, y - 2 + b, 4, 4, hand, 1);
}

/** An open mouth for the NPCs whose beards cover cuteFace's own. */
function npcMouth(p, P, x = 34, y = 22) {
  if (!P.mouth) return;
  p.rect(x, y + P.b, 3, 2, '#4a1420');
  p.rect(x, y + 1 + P.b, 3, 1, CUTE.mouth);
}

/** A twinkle: a bright pixel, with arms when big. */
function npcSpark(p, x, y, color = '#fff6c0', big = false) {
  if (big) { p.rect(x - 1, y, 3, 1, color); p.rect(x, y - 1, 1, 3, color); }
  p.px(x, y, '#ffffff');
}

/** Mira the shopkeeper: long red hair, green dress, cream apron, plum shawl and a coin necklace. */
function drawShopkeeper(p, P) {
  const { b, hb } = P;
  const Hr = ['#5a1a10', '#8a2a18', '#b8442a', '#e06a40', '#f08a5a'];
  const D = ['#1e3a2a', '#2e5a3e', '#3e7a52', '#5a9a6a'];
  const A = ['#a89878', '#cdbd9a', '#e8dcc0', '#fff6e0'];
  const Sh = ['#4a1a3a', '#7a3a5a', '#9a5a7a'];
  const Sk = RAMP.skin;
  const G = RAMP.gold;
  const sw = P.sw;
  const hem = P.cf;
  // long hair down her back, swaying a frame behind
  p.poly([[27, 12 + hb], [31, 10 + hb], [30, 30 + hb], [25 + sw, 38 + hb], [21 + sw, 35 + hb], [23, 20 + hb]], Hr[1]);
  p.line(25, 16 + hb, 23 + sw, 34 + hb, Hr[2]);
  p.line(27, 18 + hb, 26 + sw, 36 + hb, Hr[0]);
  // dress to the floor
  p.poly([[27, 24 + b], [39, 24 + b], [41, 34 + b], [44 + hem, 57], [21 + hem, 57], [24, 34 + b]], D[2]);
  p.poly([[27, 24 + b], [30, 24 + b], [26 + hem, 57], [21 + hem, 57], [24, 34 + b]], D[3]);
  p.poly([[38, 30 + b], [41, 34 + b], [44 + hem, 57], [40 + hem, 57]], D[1]);
  p.rect(21 + hem, 56, 24, 1, D[0]);
  // apron with a pocket and a bow at the back
  p.poly([[29, 30 + b], [38, 30 + b], [40 + hem, 52], [28 + hem, 52]], A[2]);
  p.poly([[29, 30 + b], [31, 30 + b], [30 + hem, 52], [28 + hem, 52]], A[3]);
  p.rect(28 + hem, 51, 13, 1, A[0]);
  p.rect(32, 40 + b, 5, 4, A[1]);
  p.rect(27, 33 + b, 13, 2, A[1]);
  p.rect(24, 32 + b, 3, 4, A[2]);
  p.poly([[25, 35 + b], [27, 35 + b], [25 + sw, 43 + hb], [23 + sw, 42 + hb]], A[1]);   // the bow's tail
  for (let x = 30; x < 40; x += 3) p.px(x + hem, 49, '#c85a74');                      // stitched blossoms
  for (let x = 22; x < 44; x += 4) p.px(x + hem, 54, D[3]);
  // three little vials of samples on her belt
  for (const [x, c] of [[29, '#e84a4a'], [33, '#5ab8ff'], [37, '#ffd34a']]) {
    p.rect(x, 34 + b, 2, 1, '#8a5a34');
    p.rect(x, 35 + b, 2, 3, c);
    p.px(x, 35 + b, '#ffffff');
  }
  // back arm
  p.poly([[26, 26 + b], [29, 26 + b], [28 + P.ba, 34 + b], [25 + P.ba, 34 + b]], D[1]);
  // shawl over the shoulders
  p.poly([[25, 23 + b], [41, 23 + b], [42, 27 + b], [33, 30 + b], [25, 27 + b]], Sh[1]);
  p.rect(26, 23 + b, 14, 1, Sh[2]);
  p.line(33, 29 + b, 41, 26 + b, Sh[0]);
  // face, red hair and bangs, a coin necklace
  cuteFace(p, P, NPC_EYES.green);
  npcHairCap(p, P, Hr, { long: true });
  cuteBangs(p, P, Hr);
  p.rect(40, 13 + b, 2, 7, Hr[2]);
  p.rect(36, 10 + b, 3, 1, Hr[4]);
  // a green ribbon tied in her hair
  p.rect(27, 11 + b, 14, 1, D[3]);
  p.rect(24, 10 + hb, 3, 2, D[2]); p.rect(24, 13 + hb, 3, 2, D[3]); p.px(26, 12 + hb, D[0]);
  p.px(28, 21 + b, G[3]);              // earring
  p.rect(34, 24 + b, 2, 2, G[2]);
  p.px(34, 24 + b, G[3]);
  // arm resting forward on the counter
  if (!P.arm) {
    p.poly([[36, 25 + b], [40, 25 + b], [43, 31 + b], [41, 34 + b], [37, 30 + b]], D[2]);
    p.round(41, 31 + b, 4, 4, Sk[2], 1);
    return;
  }
  const [hx, hy] = P.arm;
  if (P.hold === 'cloth') p.round(hx - 3, hy + 1 + b, 7, 3, A[3], 1);
  if (P.hold === 'flask') {
    // a round flask, what's in it changing colour as she shakes it
    p.rect(hx - 1, hy - 8 + b, 3, 4, '#cfe8f0');
    p.rect(hx - 1, hy - 9 + b, 3, 1, '#8a5a34');
    p.round(hx - 3, hy - 5 + b, 7, 6, P.liquid, 2);
    p.px(hx - 2, hy - 4 + b, '#ffffff');
    for (const [dx, dy] of P.sparks || []) npcSpark(p, hx + dx, hy + dy + b, P.liquid, true);
  }
  npcArm(p, P, [D[1], D[2], D[3]]);
}

/** Hazel the pet keeper: a straw hat, chestnut braids, a green dress, a leather apron with a paw on it, a mouse on her shoulder. */
function drawPetKeeper(p, P) {
  const { b, hb } = P;
  const Hr = ['#3a1a0e', '#5e2e18', '#8a4a26', '#b06a38', '#cc8a50'];
  const D = ['#22361a', '#345226', '#4a6e32', '#6a8e44'];
  const L = RAMP.leather;
  const C = ['#a89878', '#cdbd9a', '#f4ead7'];
  const St = ['#8a6a30', '#c8a85a', '#e8cc80', '#fbeab0'];
  const Sk = RAMP.skin;
  const hem = P.cf;
  // dress to the floor, cream sleeves
  p.poly([[27, 24 + b], [39, 24 + b], [41, 34 + b], [43 + hem, 57], [22 + hem, 57], [25, 34 + b]], D[2]);
  p.poly([[27, 24 + b], [30, 24 + b], [26 + hem, 57], [22 + hem, 57], [25, 34 + b]], D[3]);
  p.rect(22 + hem, 56, 22, 1, D[0]);
  p.poly([[26, 25 + b], [29, 25 + b], [28 + P.ba, 34 + b], [24 + P.ba, 34 + b]], C[1]);
  // leather apron with a paw print
  p.poly([[29, 26 + b], [38, 26 + b], [40 + hem, 51], [28 + hem, 51]], L[3]);
  p.poly([[29, 26 + b], [31, 26 + b], [30 + hem, 51], [28 + hem, 51]], L[4]);
  p.rect(27, 34 + b, 14, 2, L[1]);
  p.round(32, 41 + b, 5, 4, C[2], 1);
  for (const [x, y] of [[31, 39], [33, 38], [35, 38], [37, 39]]) p.px(x, y + b, C[2]);
  p.rect(31, 23 + b, 7, 2, C[2]);
  // a carrot in her apron pocket, daisies round the hem
  p.rect(34, 47 + b, 5, 3, L[2]); p.rect(36, 46 + b, 2, 2, '#f08a3a'); p.px(36, 45 + b, '#7ac85a'); p.px(38, 45 + b, '#7ac85a');
  for (let x = 24; x < 43; x += 5) { p.rect(x + hem, 53, 3, 1, '#f4ead7'); p.rect(x + 1 + hem, 52, 1, 3, '#f4ead7'); p.px(x + 1 + hem, 53, '#ffd34a'); }
  // face, fringe, and a braid over each shoulder tied with green ribbon
  cuteFace(p, P, NPC_EYES.green);
  npcHairCap(p, P, Hr);
  cuteBangs(p, P, Hr);
  for (const x of [27, 39]) {
    for (let y = 20; y <= 31; y++) p.rect(x, y + (y > 25 ? hb : b), 3, 1, y % 3 ? Hr[2] : Hr[3]);
    p.rect(x, 32 + hb, 3, 1, '#8ac86a');
    p.rect(x + 1, 33 + hb, 2, 2, Hr[2]);
  }
  // wide straw hat with a daisy in its band
  p.poly([[20, 12 + b], [25, 9 + b], [42, 9 + b], [48, 12 + b], [44, 14 + b], [24, 14 + b]], St[1]);
  p.line(21, 12 + b, 46, 12 + b, St[2]);
  p.round(27, 4 + b, 14, 8, St[2], 3);
  p.rect(29, 5 + b, 6, 1, St[3]);
  p.rect(27, 9 + b, 14, 2, D[1]);
  p.rect(37, 8 + b, 3, 3, '#ffffff'); p.px(38, 9 + b, '#ffd34a');
  for (let x = 24; x < 45; x += 4) p.px(x, 13 + b, St[0]);
  // the mouse on her shoulder
  const up = P.mouse || 0;   // (sat up, begging)
  p.round(22, 21 - up + b, 6, 4 + up, '#b8b4c0', 1);
  p.rect(23, 22 - up + b, 2, 1, '#dcd8e4');
  p.rect(P.i === 3 ? 23 : 22, 19 - up + b, 2, 2, '#e8a0a8');   // an ear, twitching
  p.px(23, 22 - up + b, OUTLINE);
  if (P.i % 4 === 1) p.px(21, 23 - up + b, '#e8a0a8');        // and the nose
  p.line(27, 24 + b, 30, 27 + b + (P.i > 3 ? 1 : 0), '#e8a0a8');
  // arm forward over the counter
  if (!P.arm) {
    p.poly([[36, 25 + b], [40, 25 + b], [43, 31 + b], [41, 34 + b], [37, 30 + b]], C[2]);
    p.round(41, 31 + b, 4, 4, Sk[2], 1);
    return;
  }
  npcArm(p, P, [C[0], C[1], C[2]]);
  if (P.hold === 'seed') p.rect(P.arm[0] - 3, P.arm[1] - 2 + b, 2, 2, '#ffd34a');
}

/**
 * Elowen the librarian: dark hair up in a bun with a quill through it, round
 * glasses, a long plum dress under a cream cardigan, an open book in her hands.
 * P.page: 0/1 turns the page (her 'read' animation).
 */
function drawLibrarian(p, P) {
  const { b, hb } = P;
  const Hr = ['#1e1414', '#3a2422', '#55332c', '#704a3e', '#8a5e4c'];
  const D = ['#2a1230', '#4a1e4e', '#6a2e6a', '#8a4a86'];
  const C = ['#a89878', '#cdbd9a', '#e8dcc0', '#fff6e0'];
  const Sk = RAMP.skin;
  const G = RAMP.gold;
  const hem = P.cf;
  // long dress to the floor
  p.poly([[27, 24 + b], [39, 24 + b], [41, 34 + b], [44 + hem, 57], [21 + hem, 57], [24, 34 + b]], D[2]);
  p.poly([[27, 24 + b], [30, 24 + b], [26 + hem, 57], [21 + hem, 57], [24, 34 + b]], D[3]);
  p.poly([[38, 30 + b], [41, 34 + b], [44 + hem, 57], [40 + hem, 57]], D[1]);
  p.rect(21 + hem, 56, 24, 1, D[0]);
  for (const x of [28, 33, 38]) p.line(x, 38 + b, x + hem + (x - 33) * 0.4, 54, D[1]);   // pleats
  p.rect(22 + hem, 53, 22, 1, G[2]);                                     // gold hem
  for (let x = 24; x < 43; x += 4) p.px(x + hem, 51, G[3]);
  // the library's keys on her belt
  p.rect(24, 34 + b, 18, 2, '#3a1a3e');
  p.line(27, 36 + b, 27 + P.sw, 41 + hb, G[2]); p.rect(26 + P.sw, 41 + hb, 3, 2, G[3]);
  p.line(29, 36 + b, 30 + P.sw, 39 + hb, G[1]); p.rect(29 + P.sw, 39 + hb, 2, 2, G[2]);
  // cream cardigan over the shoulders, buttoned
  p.poly([[25, 23 + b], [41, 23 + b], [42, 34 + b], [24, 34 + b]], C[2]);
  p.rect(25, 23 + b, 4, 11, C[3]);
  p.rect(33, 24 + b, 1, 10, C[0]);
  for (const y of [26, 29, 32]) p.px(34, y + b, G[2]);
  // back arm
  p.poly([[25, 26 + b], [28, 26 + b], [27 + P.ba, 34 + b], [24 + P.ba, 34 + b]], C[1]);
  // face, hair cap, and a big bun on the back of the head with a quill through it
  cuteFace(p, P, NPC_EYES.brown);
  npcHairCap(p, P, Hr);
  p.circle(25, 10 + hb, 5, Hr[2]);
  p.circle(24, 9 + hb, 3, Hr[3]);
  p.line(19, 4 + hb, 29, 14 + hb, '#efe6d2');
  p.px(19, 4 + hb, '#8a2a24');
  cuteBangs(p, P, Hr);
  // round glasses
  for (const gx of [30, 35]) {
    p.rect(gx, 21 + b, 4, 1, G[2]);
    p.rect(gx - 1, 18 + b, 1, 3, G[2]); p.rect(gx + 4, 18 + b, 1, 3, G[2]);
  }
  p.px(34, 18 + b, G[3]);
  // both hands holding an open book in front
  const pg = P.page || 0;
  p.rect(36, 27 + b, 13, 8, '#5a2a3a');
  p.rect(37, 26 + b, 5, 8, C[3]);
  p.rect(43, 26 + b, 5, 8, pg ? C[2] : C[3]);
  // the page mid-turn: lifting off the right, upright, falling to the left
  if (pg) {
    const dx = [0, 5, 2, -2, -5][pg];
    const up = [0, 3, 5, 5, 3][pg];
    p.poly([[42, 26 + b], [42 + dx, 26 - up + b], [42 + dx + Math.sign(dx), 33 - up + b], [42, 33 + b]], '#ffffff');
    p.line(42 + dx, 26 - up + b, 42 + dx, 32 - up + b, C[1]);
  }
  for (let i = 0; i < 3; i++) p.rect(38, 28 + i * 2 + b, 3, 1, '#8a7a5a');
  if (P.arm) { npcArm(p, P, [C[0], C[1], C[2]]); return; }
  p.poly([[35, 25 + b], [39, 25 + b], [40, 31 + b], [37, 32 + b]], C[2]);
  p.round(38, 30 + b, 4, 4, Sk[2], 1);
}

/** Chef Bruno: chubby, a big moustache, a tall puffy hat, white jacket and a red neckerchief, ladle in hand. */
function drawChef(p, P) {
  const { b, s } = P;
  const W = ['#a8a2b4', '#d4cfdc', '#f0edf4', '#ffffff'];
  const Hr = ['#2a1a0a', '#4a2e14', '#5a3a1a', '#7a5228'];
  const Sk = RAMP.skin;
  const L = RAMP.leather;
  cuteLeg(p, 29, 29 - s, P.lb, ['#2c2c3a', '#3e3e52', '#56566e'], [L[0], L[1], L[2]], 54);
  cuteLeg(p, 34, 34 + s, P.lf, ['#3e3e52', '#56566e', '#6a6a84'], [L[1], L[2], L[3]], 54);
  // back arm
  p.round(24, 26 + b, 5, 10, W[1], 2);
  // round double-breasted jacket
  p.round(25, 24 + b, 17, 19, W[2], 6);
  p.rect(26, 26 + b, 3, 14, W[3]);
  p.rect(39, 28 + b, 2, 12, W[1]);
  for (const y of [28, 32, 36]) { p.px(34, y + b, '#585d6c'); p.px(37, y + b, '#585d6c'); }
  // white apron with a red sash, its ends hanging
  p.poly([[28, 38 + b], [40, 38 + b], [41, 49 + b], [27, 49 + b]], W[2]);
  p.rect(28, 39 + b, 2, 10, W[3]); p.rect(27, 48 + b, 14, 1, W[0]);
  p.rect(26, 37 + b, 16, 2, '#c0302a'); p.rect(26, 37 + b, 16, 1, '#e05a4a');
  p.line(27, 39 + b, 26 + P.cf, 45 + P.hb, '#c0302a', 2);
  p.rect(33, 42 + b, 5, 4, W[1]);
  // a striped towel over the shoulder
  p.poly([[25, 23 + b], [29, 23 + b], [30, 35 + b], [25, 35 + b]], W[3]);
  for (const y of [31, 33]) p.rect(25, y + b, 5, 1, '#c0302a');
  // red neckerchief
  p.poly([[29, 23 + b], [39, 23 + b], [37, 27 + b], [34, 25 + b], [31, 27 + b]], '#c0302a');
  p.px(31, 23 + b, '#e05a4a');
  // face with rosy cheeks and a big curled moustache
  cuteFace(p, P, NPC_EYES.brown, { male: true, mask: true });
  p.rect(30, 21 + b, 2, 1, CUTE.blush);
  p.rect(32, 20 + b, 8, 2, Hr[2]);
  p.rect(33, 20 + b, 6, 1, Hr[3]);
  p.px(31, 21 + b, Hr[2]); p.px(40, 21 + b, Hr[2]); p.px(30, 20 + b, Hr[2]); p.px(41, 20 + b, Hr[2]);
  p.rect(27, 12 + b, 2, 8, Hr[2]);
  npcMouth(p, P, 34, 22);
  // tall puffy chef hat, its top flopping a beat behind
  const { hs, hb } = P;
  p.round(26 + hs, 2 + hb, 17, 9, W[2], 5);
  p.round(28 + hs, 3 + hb, 7, 4, W[3], 2);
  p.rect(37 + hs, 4 + hb, 3, 5, W[1]);
  p.line(32 + hs, 6 + hb, 32, 9 + b, W[1]);
  p.rect(27, 10 + b, 15, 3, W[1]);
  p.rect(27, 10 + b, 15, 1, W[3]);
  // arm with a ladle
  if (P.arm) {
    // the ladle's bowl is at P.ladle (stirring down in the pot, or up at his lips)
    const [lx, ly] = P.ladle;
    p.line(P.arm[0], P.arm[1] + b, lx, ly + b, '#80869a');
    p.round(lx - 2, ly - 1 + b, 5, 4, '#adb2c0', 1);
    if (P.soup) p.rect(lx - 1, ly - 1 + b, 3, 1, '#e08a3a');
    npcArm(p, P, [W[0], W[1], W[2]]);
    return;
  }
  p.round(37, 26 + b, 5, 9, W[2], 2);
  p.round(39, 33 + b, 4, 4, Sk[2], 1);
  p.line(42, 34 + b, 48, 22 + b, '#80869a');
  p.round(46, 19 + b, 5, 4, '#adb2c0', 1);
}

/** Bram the enchanter: a kind old wizard with a long white beard, a starry blue robe and hat, holding up a glowing rune stone. */
function drawEnchanter(p, P) {
  const { b, hb } = P;
  const R = ['#16203e', '#22325e', '#334a86', '#4a66b0', '#6a88d0'];
  const W = ['#a8a4b4', '#d4d0dc', '#f0eef4'];
  const Sk = RAMP.skin;
  const G = RAMP.gold;
  const hem = P.cf;
  // robe to the floor with a gold hem and stars
  p.poly([[26, 24 + b], [39, 24 + b], [42, 36 + b], [45 + hem, 57], [21 + hem, 57], [24, 36 + b]], R[2]);
  p.poly([[26, 24 + b], [29, 24 + b], [26 + hem, 57], [21 + hem, 57], [24, 36 + b]], R[3]);
  p.poly([[38, 30 + b], [42, 36 + b], [45 + hem, 57], [40 + hem, 57]], R[1]);
  p.rect(21 + hem, 55, 24, 2, G[1]);
  p.rect(21 + hem, 55, 24, 1, G[2]);
  for (const [sx, sy] of [[29, 45], [35, 50], [32, 40], [38, 44]]) { p.px(sx + hem, sy, G[3]); p.px(sx - 1 + hem, sy + 1, G[2]); }
  p.rect(25, 35 + b, 16, 2, G[1]);
  p.rect(25, 35 + b, 16, 1, G[2]);
  // back sleeve
  p.poly([[25, 26 + b], [29, 26 + b], [28, 36 + b], [23, 36 + b]], R[1]);
  // a short mantle over the shoulders, trimmed in gold
  p.poly([[25, 23 + b], [41, 23 + b], [43, 30 + b], [33, 32 + b], [23, 30 + b]], R[1]);
  p.line(23, 30 + b, 33, 32 + b, G[2]); p.line(33, 32 + b, 43, 30 + b, G[2]);
  // a pouch and a scroll hung on the belt
  p.round(25, 37 + b, 4, 5, RAMP.leather[3], 1); p.px(26, 38 + b, G[3]);
  p.rect(37, 37 + b, 3, 7, '#e8dcc0'); p.rect(37, 40 + b, 3, 1, '#c0302a');
  // a constellation stitched down the robe
  p.line(29 + hem, 45, 32 + hem, 40, R[4]); p.line(32 + hem, 40, 38 + hem, 44, R[4]);
  // old face, bushy brows and a long white beard that sways
  cuteFace(p, P, NPC_EYES.blue, { male: true, mask: true });
  p.rect(30, 16 + b, 3, 1, W[2]);
  p.rect(35, 15 + b, 4, 1, W[2]);
  p.poly([[29, 20 + b], [40, 20 + b], [41, 25 + b], [38 + P.sw, 33 + hb], [35 + P.sw, 37 + hb], [32 + P.sw, 33 + hb], [29, 25 + b]], W[1]);
  p.line(35, 23 + b, 35 + P.sw, 35 + hb, W[0]);
  p.rect(31, 20 + b, 9, 1, W[2]);
  p.line(32, 24 + b, 33 + P.sw, 31 + hb, W[2]);
  p.rect(34 + P.sw, 33 + hb, 3, 1, G[2]);                  // a gold ring holding its end
  npcMouth(p, P, 34, 21);
  p.rect(27, 12 + b, 2, 9, W[1]);
  // tall bent wizard hat with a moon, its tip swaying
  const t = P.hs;
  p.poly([[27, 11 + b], [41, 11 + b], [37, 6 + b], [33, 2 + b], [28 + t, 0 + b], [25 + t, 2 + b], [30, 5 + b]], R[2]);
  p.poly([[27, 11 + b], [31, 11 + b], [30, 5 + b], [25 + t, 2 + b], [28 + t, 0 + b]], R[3]);
  p.poly([[24, 14 + b], [45, 14 + b], [43, 11 + b], [26, 11 + b]], R[1]);
  p.line(26, 13 + b, 43, 13 + b, R[4]);
  p.rect(33, 6 + b, 2, 2, G[3]);
  p.px(35, 6 + b, R[2]);
  p.rect(27, 10 + b, 14, 1, G[2]); p.rect(37, 9 + b, 3, 3, G[1]); p.px(38, 10 + b, '#9ae6ff');
  npcSpark(p, 25 + t, 2 + b, G[3], true);                  // the star on its tip
  // front arm raising a glowing rune stone
  let [sx, sy] = [42, 22 + b];
  if (P.arm) {
    npcArm(p, P, [R[1], R[3], R[4]]);
    if (P.hold === 'beard') return;
    [sx, sy] = [P.arm[0] - 2, P.arm[1] - 9 + b - (P.lift || 0)];
  } else {
    p.poly([[36, 25 + b], [40, 25 + b], [43, 31 + b], [41, 34 + b], [37, 30 + b]], R[3]);
    p.line(40, 32 + b, 43, 30 + b, G[2]);
    p.round(41, 29 + b, 4, 4, Sk[2], 1);
  }
  // the rune on it brightens and dims as he breathes
  const lit = P.glow || (P.i >= 2 && P.i <= 5);
  p.round(sx, sy, 6, 7, lit ? '#6a7ca0' : '#5a6a8a', 2);
  p.rect(sx + 2, sy + 2, 2, 3, lit ? '#d0f6ff' : '#9ae6ff');
  p.px(sx + 2, sy + 2, '#ffffff');
  if (P.glow) { p.px(sx + 1, sy + 3, '#9ae6ff'); p.px(sx + 4, sy + 3, '#9ae6ff'); }
  for (const [dx, dy, big] of P.sparks || []) npcSpark(p, sx + 3 + dx, sy + 3 + dy, '#9ae6ff', big);
}

/**
 * The blacksmith: broad and bearded, a red headband, rolled sleeves and a
 * leather apron, swinging a hammer at the anvil in front of him.
 * P.swing: 0 = resting, 1 = raised overhead, 2 = swinging forward, 3 = struck down on the anvil, 4 = half raised.
 */
function drawBlacksmith(p, P) {
  const { b, s } = P;
  const swing = P.swing || 0;
  const Sh = ['#2a2420', '#463c34', '#625448', '#80705e'];
  const Hr = ['#140c0a', '#2a1a14', '#40281e', '#5a3a2a'];
  const L = RAMP.leather;
  const S = RAMP.steel;
  const Sk = RAMP.skin;
  cuteLeg(p, 29, 29 - s, P.lb, [Sh[0], Sh[1], Sh[2]], [L[0], L[1], L[2]], 52);
  cuteLeg(p, 34, 34 + s, P.lf, [Sh[1], Sh[2], Sh[3]], [L[1], L[2], L[3]], 52);
  // thick bare back arm
  p.round(23, 25 + b, 6, 13, Sk[1], 2);
  p.rect(24, 26 + b, 2, 5, Sk[2]);
  p.rect(23, 33 + b, 6, 3, L[1]); p.px(24, 34 + b, S[4]); p.px(27, 34 + b, S[4]);   // a studded bracer
  // broad chest, rolled sleeves
  p.round(25, 24 + b, 17, 18, Sh[2], 5);
  p.rect(26, 26 + b, 3, 12, Sh[3]);
  // leather apron to the knees, with tongs in the pocket
  p.poly([[29, 26 + b], [39, 26 + b], [41, 34 + b], [43, 48], [28, 48], [28, 34 + b]], L[2]);
  p.rect(30, 27 + b, 2, 10, L[3]);
  p.line(40, 32 + b, 42, 47, L[1]);
  p.rect(28, 47, 16, 1, L[0]);
  p.rect(33, 38 + b, 6, 5, L[1]);
  p.line(35, 36 + b, 34, 38 + b, S[3]);
  p.line(37, 36 + b, 38, 38 + b, S[3]);
  p.line(30, 26 + b, 29, 23 + b, L[1]);
  p.line(38, 26 + b, 39, 23 + b, L[1]);
  // face with a bushy beard, short dark hair, red headband and a soot smudge
  cuteFace(p, P, NPC_EYES.brown, { male: true, mask: true });
  p.poly([[29, 20 + b], [40, 20 + b], [41, 24 + b], [38, 28 + b], [31, 28 + b], [28, 24 + b]], Hr[2]);
  p.line(31, 25 + b, 38, 25 + b, Hr[3]);
  p.rect(34, 22 + b, 3, 1, CUTE.mouth);
  npcMouth(p, P, 34, 22);
  // two braids in the beard, held with steel rings
  for (const x of [32, 36]) { p.rect(x, 27 + b, 2, 4, Hr[2]); p.rect(x, 29 + P.hb, 2, 1, S[4]); p.px(x, 31 + P.hb, Hr[1]); }
  npcHairCap(p, P, Hr);
  p.rect(27, 11 + b, 15, 2, '#8a2a24');
  p.rect(27, 11 + b, 15, 1, '#b2443a');
  p.line(27, 12 + b, 23 + P.sw, 16 + P.hb, '#8a2a24', 2);            // its knotted ends
  p.px(37, 21 + b, '#3a2a24');
  // hammer arm
  const T = [L[1], L[2], L[3]];
  if (P.arm) {
    // the hammer waits in his other hand
    p.line(25, 37 + b, 22, 46 + b, T[1], 2);
    p.round(17, 45 + b, 8, 5, S[2], 1); p.rect(18, 45 + b, 6, 1, S[4]);
    npcArm(p, P, [Sk[1], Sk[2], Sk[3]]);
  } else if (swing === 4) {
    // half raised
    p.line(38, 27 + b, 44, 27 + b, Sk[2], 4);
    p.round(45, 25 + b, 5, 5, Sk[2], 1);
    p.line(48, 25 + b, 52, 17 + b, T[1], 2);
    p.round(48, 11 + b, 9, 6, S[2], 1);
    p.rect(49, 11 + b, 7, 1, S[4]);
  } else if (swing === 1) {
    p.line(38, 27 + b, 41, 16 + b, Sk[2], 4);
    p.round(40, 12 + b, 5, 5, Sk[2], 1);
    p.line(43, 12 + b, 46, 5 + b, T[1], 2);
    p.round(42, 1 + b, 9, 5, S[2], 1);
    p.rect(43, 1 + b, 7, 1, S[4]);
  } else if (swing === 2) {
    p.line(38, 27 + b, 45, 23 + b, Sk[2], 4);
    p.round(46, 21 + b, 5, 5, Sk[2], 1);
    p.line(50, 22 + b, 56, 17 + b, T[1], 2);
    p.round(54, 12 + b, 6, 9, S[2], 1);
    p.rect(55, 13 + b, 1, 7, S[4]);
  } else if (swing === 3) {
    p.line(38, 28 + b, 45, 34 + b, Sk[2], 4);
    p.round(46, 33 + b, 5, 5, Sk[2], 1);
    p.line(50, 35 + b, 55, 36 + b, T[1], 2);
    p.round(54, 33 + b, 9, 7, S[2], 1);
    p.rect(55, 34 + b, 7, 1, S[4]);
  } else {
    p.round(37, 26 + b, 6, 11, Sk[2], 2);
    p.rect(38, 27 + b, 2, 9, Sk[3]);
    p.round(38, 36 + b, 5, 5, Sk[2], 1);
    p.line(42, 38 + b, 45, 46 + b, T[1], 2);
    p.round(42, 45 + b, 8, 5, S[2], 1);
    p.rect(43, 45 + b, 6, 1, S[4]);
  }
}

/**
 * The lobby workshop's tinkerer: messy copper hair, brass goggles, oily blue
 * overalls. P.work: 0 = idle, 1-4 = welding at the bench (torch held out,
 * goggles down; the frames jiggle the torch).
 */
function drawTinkerer(p, P) {
  const { b, s } = P;
  const work = P.work || 0;
  const O = ['#1e2a3a', '#2c3e56', '#3e5676', '#567296'];
  const Sh = ['#7a6a5a', '#a8988a', '#d0c4b8'];
  const Hr = ['#5a2a10', '#8a4418', '#b8682a', '#d89048'];
  const L = RAMP.leather;
  const Sk = RAMP.skin;
  const G = CUTE.brass;
  cuteLeg(p, 29, 29 - s, P.lb, [O[0], O[1], O[2]], [L[0], L[1], L[2]], 52);
  cuteLeg(p, 34, 34 + s, P.lf, [O[1], O[2], O[3]], [L[1], L[2], L[3]], 52);
  // rolled blueprints slung on his back, a beat behind
  p.line(19, 18 + P.hb, 27, 32 + P.hb, '#5a80c8', 3); p.line(19, 18 + P.hb, 27, 32 + P.hb, '#a8c8f0');
  p.line(23, 15 + P.hb, 28, 26 + P.hb, '#e8dcc0', 2);
  p.round(25, 25 + b, 4, 10, Sh[1], 1);            // back arm
  p.round(24, 34 + b, 5, 4, '#3a2a1a', 1);         // glove
  // shirt, then overalls with a bib, straps and a pocket of tools
  p.round(27, 24 + b, 12, 10, Sh[1], 2);
  p.poly([[27, 28 + b], [39, 28 + b], [40, 36 + b], [41, 44 + b], [26, 44 + b], [26, 36 + b]], O[2]);
  p.rect(27, 29 + b, 3, 14, O[3]);
  p.line(28, 24 + b, 28, 28 + b, O[1]);
  p.line(37, 24 + b, 37, 28 + b, O[1]);
  p.rect(31, 30 + b, 5, 5, O[1]);
  p.line(32, 27 + b, 32, 30 + b, '#e04545');      // screwdriver
  p.line(34, 26 + b, 34, 30 + b, IRON_TINT);      // wrench
  p.rect(26, 37 + b, 15, 2, L[2]);                 // tool belt
  p.rect(37, 36 + b, 3, 5, L[1]);
  p.px(28, 33 + b, '#2a2018'); p.px(38, 41 + b, '#2a2018');
  p.rect(29, 40 + b, 4, 3, '#8a5a34'); p.px(29, 40 + b, '#c8a070');   // a patch
  p.rect(33, 37 + b, 2, 2, G[3]);
  // face, a smudge, messy copper hair
  cuteFace(p, P, NPC_EYES.teal);
  p.px(37, 21 + b, '#3a2a24');
  npcHairCap(p, P, Hr);
  cuteBangs(p, P, Hr);
  p.line(29, 8 + b, 27, 4 + b, Hr[2]);
  p.line(33, 8 + b, 34, 4 + b, Hr[2]);
  p.line(38, 9 + b, 41, 7 + b, Hr[2]);
  // goggles: up on the forehead, or down over the eyes while welding
  const gy = work ? 17 : 10;
  p.rect(28, gy + b, 13, 2, '#3a2a1a');
  for (const gx of [30, 35]) {
    p.round(gx, gy - 1 + b, 5, 4, G[1], 1);
    p.rect(gx + 1, gy + b, 3, 2, work ? '#6ae0ff' : '#9ad0ff');
    p.px(gx + 1, gy + b, '#ffffff');
  }
  // front arm: hanging, or holding a welding torch out over the bench
  if (work) {
    const j = [0, 0, 1, 0, -1][work];
    p.line(37, 26 + b, 44, 30 + b, Sh[1], 4);
    p.round(44, 29 + b, 5, 4, '#3a2a1a', 1);
    p.line(48, 31 + b, 53, 32 + j + b, IRON_TINT, 2);
    p.rect(53, 31 + j + b, 2, 3, '#ffd34a');
  } else if (P.arm) {
    if (P.hold === 'wrench') {
      const [hx, hy] = P.arm;
      p.line(hx, hy + b, hx + 4, hy - 7 + b, IRON_TINT, 2);
      p.rect(hx + 2, hy - 11 + b, 2, 4, '#c8ccd8'); p.rect(hx + 6, hy - 11 + b, 2, 4, '#c8ccd8'); p.rect(hx + 2, hy - 8 + b, 6, 2, IRON_TINT);
    }
    npcArm(p, P, Sh, '#3a2a1a');
  } else {
    p.round(37, 26 + b, 4, 10, Sh[1], 1);
    p.rect(37, 26 + b, 2, 9, Sh[2]);
    p.round(37, 35 + b, 5, 4, '#3a2a1a', 1);
  }
}
const IRON_TINT = '#8e94a6';

/** Travelling merchant: a feathered hat, green cloak and a huge pack with a bedroll and a pot. */
function drawTrader(p, P) {
  const { b, s, hb } = P;
  const C = ['#1e3a24', '#2e5a34', '#447a48', '#62985e'];
  const T = ['#3a2a1a', '#5a4430', '#7a6048', '#9a7e62'];
  const Hr = ['#3a2410', '#6a4220', '#946032', '#bc8848'];
  const L = RAMP.leather;
  const Sk = RAMP.skin;
  const G = RAMP.gold;
  // the big pack on his back, a beat behind
  p.round(13, 18 + hb, 14, 22, L[2], 3);
  p.rect(14, 19 + hb, 4, 19, L[3]);
  p.rect(13, 26 + hb, 14, 2, L[1]);
  p.round(12, 13 + hb, 16, 6, '#8a3a3a', 2);
  p.rect(13, 14 + hb, 14, 1, '#b25a4a');
  p.round(14, 38 + hb, 8, 5, '#424656', 2);
  p.rect(20, 30 + hb, 5, 5, '#8a6a44'); p.px(20, 30 + hb, '#c8a070'); p.px(24, 34 + hb, '#c8a070');   // a patch
  p.line(17, 12 + hb, 14, 5 + hb, '#e8dcc0', 2); p.line(21, 12 + hb, 20, 6 + hb, '#cdbd9a', 2);          // rolled maps
  // a lantern swinging off the pack
  const ls = P.sw;
  p.line(13, 26 + hb, 11 + ls, 29 + hb, '#646a7c');
  p.round(8 + ls, 30 + hb, 6, 7, '#3a2a1a', 1);
  p.rect(9 + ls, 31 + hb, 4, 5, '#ffb030'); p.rect(10 + ls, 32 + hb, 2, 3, '#fff2a0');
  cuteLeg(p, 29, 29 - s, P.lb, [T[0], T[1], T[2]], [L[0], L[1], L[2]], 52);
  cuteLeg(p, 34, 34 + s, P.lf, [T[1], T[2], T[3]], [L[1], L[2], L[3]], 52);
  // tunic, belt and a fat coin purse
  p.poly([[27, 24 + b], [39, 24 + b], [41, 34 + b], [42, 44 + b], [26, 44 + b], [26, 34 + b]], T[2]);
  p.rect(27, 25 + b, 3, 18, T[3]);
  p.rect(38, 27 + b, 2, 16, T[1]);
  p.rect(26, 36 + b, 16, 2, L[1]);
  p.round(37, 37 + b, 5, 6, G[1], 2);
  p.px(38, 38 + b, G[3]);
  p.line(28, 24 + b, 30, 36 + b, L[1]);           // pack strap
  // cloak over the shoulders
  p.poly([[25, 23 + b], [41, 23 + b], [42, 28 + b], [37, 30 + b], [32, 27 + b], [27, 30 + b], [24, 28 + b]], C[2]);
  p.rect(26, 23 + b, 14, 1, C[3]);
  // face, sandy hair, wide hat with a feather
  cuteFace(p, P, NPC_EYES.brown, { male: true });
  if (!P.mouth) { p.rect(32, 21 + b, 6, 1, Hr[2]); p.px(31, 20 + b, Hr[2]); p.px(38, 20 + b, Hr[2]); }   // a thin moustache
  p.rect(34, 24 + b, 2, 2, Hr[2]);                                                                        // and a goatee
  p.rect(27, 12 + b, 2, 8, Hr[2]);
  p.rect(38, 13 + b, 3, 2, Hr[2]);
  const ht = b - (P.hat || 0);   // (tipped)
  if (P.hat) p.rect(28, 10 + b, 12, 3, Hr[2]);
  p.poly(shiftXY([[23, 12], [46, 12], [44, 10], [40, 9], [29, 9], [25, 10]], 0, ht), C[1]);
  p.round(28, 2 + ht, 13, 9, C[2], 3);
  p.rect(29, 3 + ht, 4, 2, C[3]);
  p.rect(28, 8 + ht, 13, 2, '#8a3a3a'); p.rect(36, 8 + ht, 2, 2, G[3]);
  p.line(30, 7 + ht, 23 + P.hs, 0 + ht, '#e0d090', 2);
  p.px(23 + P.hs, 0 + ht, '#fff4c0');
  // arm forward, palm open
  if (P.arm) npcArm(p, P, [C[1], C[2], C[3]]);
  else {
    p.poly([[36, 25 + b], [40, 25 + b], [43, 31 + b], [41, 34 + b], [37, 30 + b]], C[2]);
    p.round(41, 31 + b, 4, 4, Sk[2], 1);
  }
  // a coin spinning up off his palm
  if (P.coin) {
    const w = [4, 2, 1, 2][P.i % 4];
    p.rect(44 - Math.floor(w / 2), P.coin - 2 + b, w, 4, G[2]);
    p.rect(44 - Math.floor(w / 2), P.coin - 2 + b, 1, 4, '#fff2a0');
  }
}

/** Wren the friendly trader: dark curls under a teal beret, round spectacles, a mustard scarf and a long coat with bulging pockets. */
function drawWren(p, P) {
  const { b, s, hb } = P;
  const C = ['#143a40', '#1e5a60', '#2e7c82', '#4aa0a4'];
  const M = ['#8a5a14', '#c08a24', '#e8b840', '#ffdc7a'];
  const V = ['#5a2a24', '#7e3e34', '#a05446'];
  const Hr = ['#1a1014', '#2e1e22', '#463036', '#644850'];
  const L = RAMP.leather;
  const G = RAMP.gold;
  const hem = P.cf;
  cuteLeg(p, 29, 29 - s, P.lb, ['#3a3026', '#54473a', '#6e5e4c'], [L[0], L[1], L[2]], 52);
  cuteLeg(p, 34, 34 + s, P.lf, ['#54473a', '#6e5e4c', '#887662'], [L[1], L[2], L[3]], 52);
  // the long coat, open over a red waistcoat
  p.poly([[26, 24 + b], [40, 24 + b], [42, 36 + b], [43 + hem, 50 + b], [23 + hem, 50 + b], [25, 36 + b]], C[2]);
  p.poly([[26, 24 + b], [29, 24 + b], [27 + hem, 50 + b], [23 + hem, 50 + b], [25, 36 + b]], C[3]);
  p.poly([[31, 25 + b], [38, 25 + b], [38, 42 + b], [32, 42 + b]], V[1]);
  p.rect(32, 26 + b, 2, 15, V[2]);
  for (const y of [30, 34, 38]) p.px(36, y + b, G[3]);
  p.line(32, 41 + b, 32 + hem, 49 + b, C[0]);
  p.rect(23 + hem, 49 + b, 20, 1, C[0]);
  p.line(33, 35 + b, 37, 36 + b, G[2]);                        // a watch chain
  // a pocket with a little bottle and a ribbon poking out
  p.rect(26, 39 + b, 5, 1, C[0]); p.rect(26, 40 + b, 5, 4, C[1]);
  p.rect(27, 36 + b, 2, 3, '#e84a4a'); p.rect(30, 37 + b, 1, 2, '#ffd0e8');
  p.poly([[25, 26 + b], [28, 26 + b], [27 + P.ba, 35 + b], [23 + P.ba, 35 + b]], C[1]);   // back arm
  p.round(23 + P.ba, 34 + b, 4, 4, RAMP.skin[1], 1);
  // the scarf, one end blowing behind him
  p.poly([[27, 25 + b], [29, 28 + b], [22 + P.sw, 37 + hb], [18 + P.sw, 35 + hb]], M[1]);
  p.line(19 + P.sw, 35 + hb, 22 + P.sw, 37 + hb, M[3]);
  p.round(26, 22 + b, 15, 5, M[2], 2);
  p.rect(27, 23 + b, 11, 1, M[3]);
  for (let x = 28; x < 40; x += 4) p.rect(x, 24 + b, 1, 2, M[1]);
  // face, spectacles, curls
  cuteFace(p, P, NPC_EYES.teal, { male: true });
  for (const gx of [30, 35]) { p.rect(gx, 21 + b, 4, 1, G[2]); p.rect(gx - 1, 18 + b, 1, 3, G[2]); p.rect(gx + 4, 18 + b, 1, 3, G[2]); }
  p.px(34, 18 + b, G[3]);
  for (const [x, y, r] of [[27, 13, 3], [26, 17, 2], [27, 20, 2], [31, 12, 2], [35, 12, 2], [39, 12, 2], [41, 15, 1]]) {
    p.circle(x, y + b, r, Hr[2]);
    p.px(x - 1, y - 1 + b, Hr[3]);
  }
  // the beret, flopping to the back
  p.poly(shiftXY([[24, 10], [22 + P.hs, 6], [26 + P.hs, 3], [36, 3], [42, 7], [42, 10]], 0, b), C[2]);
  p.line(26 + P.hs, 4 + b, 35, 4 + b, C[3]);
  p.rect(26, 10 + b, 16, 1, C[0]);
  p.rect(32 + P.hs, 1 + b, 2, 2, C[1]);
  p.rect(38, 7 + b, 2, 2, G[3]);
  // arm forward, or out for a trick
  if (P.arm) npcArm(p, P, [C[1], C[2], C[3]]);
  else {
    p.poly([[36, 25 + b], [40, 25 + b], [43, 31 + b], [41, 34 + b], [37, 30 + b]], C[2]);
    p.round(41, 31 + b, 4, 4, RAMP.skin[2], 1);
  }
  // juggling his wares
  for (const [x, y, c] of P.balls || []) { p.round(x - 2, y - 2, 4, 4, c, 1); p.px(x - 1, y - 1, '#ffffff'); }
}

/** The dark trader: a hooded figure with glowing violet eyes, a gold-trimmed stole and a lantern on a chain. */
function drawDarkTrader(p, P) {
  const R = ['#100a18', '#1e1430', '#2e2048', '#443266', '#5e4a88'];
  const glow = '#c48aff';
  drawRobedCute(p, P, R, (pp, y) => {
    if (P.mouth) pp.rect(33, 21 + y, 5, 1, '#9a5aff');   // a thin grin as he speaks
    if (P.eyes === 'blink') {
      pp.rect(32, 17 + y, 3, 1, glow);
      pp.rect(37, 17 + y, 3, 1, glow);
      return;
    }
    pp.round(32, 15 + y, 3, 4, glow, 1);
    pp.round(37, 15 + y, 3, 4, glow, 1);
    pp.px(32, 15 + y, '#ffffff');
    pp.px(37, 15 + y, '#ffffff');
  }, { hand: '#cfc7e8' });
  const b = P.b;
  const st = Math.round(P.s / 2);
  p.line(36, 25 + b, 38 + st, 54, '#a07a24');                   // gold-trimmed stole
  p.line(32, 25 + b, 30 + st, 54, '#a07a24');
  for (const y of [38, 43, 48]) { p.rect(33, y, 3, 1, '#7a4ab0'); p.px(34, y - 1, '#c48aff'); }   // runes down it
  p.line(29, 9 + P.hb, 40, 9 + P.hb, '#d4ac4c');                 // a circlet over the hood, set with a stone
  p.rect(34, 8 + P.hb, 3, 3, '#a07a24'); p.px(35, 9 + P.hb, '#ff5a8a');
  p.round(32, 26 + b, 5, 5, '#d4ac4c', 2); p.rect(33, 27 + b, 3, 3, '#6a1a9a'); p.px(33, 27 + b, '#e8d0ff');   // an amulet
  // a lantern swinging on its chain below the hand
  const sw = P.sw;
  p.line(42, 37 + b, 43 + sw, 41 + b, '#646a7c');
  p.round(40 + sw, 41 + b, 7, 8, '#2a2034', 1);
  p.rect(41 + sw, 43 + b, 5, 4, '#9a5aff');
  p.px(42 + sw, 44 + b, '#e8d0ff');
  if (P.i % 4 === 2) p.rect(43 + sw, 43 + b, 2, 2, '#e8d0ff');   // something stirs in it
  // his other hand comes out of the sleeve (P.palm), a dark orb turning over it
  if (P.palm) {
    const [hx, hy] = P.palm;
    p.line(27, 27 + b, hx + 1, hy + 1 + b, R[2], 5);
    p.line(27, 27 + b, hx + 1, hy + 1 + b, R[4]);
    p.round(hx - 2, hy - 1 + b, 4, 4, '#cfc7e8', 1);
    if (P.crook) p.px(hx - 2, hy - 2 + b, '#cfc7e8');
    if (P.orb) {
      const r = P.orb;
      p.circle(hx, hy - 5 - r + b, r, '#6a1a9a');
      p.circle(hx, hy - 5 - r + b, r - 1, '#b45aff');
      p.px(hx - 1, hy - 6 - r + b, '#ffffff');
      for (const [dx, dy] of P.sparks || []) npcSpark(p, hx + dx, hy - 5 - r + dy + b, '#e0c0ff');
    }
  }
}

/** Ranch hand who looks after the mounts: cowboy hat, open vest, red bandana, coiled rope on the hip. */
function drawMountTrader(p, P) {
  const { b, s } = P;
  const J = ['#1e2a44', '#2c3c5e', '#3e527a', '#56709a'];
  const Sh = ['#6a5a3a', '#9a8656', '#c4b07a', '#e4d4a0'];
  const V = ['#3a2416', '#5b3922', '#7d532f', '#9c6c3e'];
  const Hr = ['#24140c', '#4a2a18', '#70442a'];
  const L = RAMP.leather;
  const Sk = RAMP.skin;
  cuteLeg(p, 29, 29 - s, P.lb, [J[0], J[1], J[2]], [L[0], L[1], L[2]], 51);
  cuteLeg(p, 34, 34 + s, P.lf, [J[1], J[2], J[3]], [L[1], L[2], L[3]], 51);
  p.round(25, 25 + b, 4, 10, Sh[1], 1);            // back arm
  // shirt with an open vest, belt with a big buckle
  p.round(27, 24 + b, 13, 14, Sh[2], 2);
  p.rect(28, 25 + b, 3, 12, Sh[3]);
  p.poly([[27, 24 + b], [32, 24 + b], [31, 38 + b], [27, 38 + b]], V[2]);
  p.poly([[36, 24 + b], [40, 24 + b], [40, 38 + b], [36, 38 + b]], V[1]);
  p.rect(27, 36 + b, 14, 2, L[1]);
  p.rect(32, 36 + b, 4, 2, '#bcc0cc');
  p.rect(27, 38 + b, 14, 5, J[2]);
  p.round(21, 34 + b, 6, 6, '#c4a46a', 2);          // coiled rope
  p.rect(23, 36 + b, 2, 2, '#7a6040');
  p.rect(29, 23 + b, 10, 2, '#b4302a');             // bandana
  p.poly([[31, 25 + b], [37, 25 + b], [34, 29 + b]], '#b4302a'); p.px(33, 25 + b, '#ffffff'); p.px(35, 26 + b, '#ffffff');
  p.rect(28, 27 + b, 2, 2, '#ffd34a'); p.px(28, 27 + b, '#fff6c0');   // a ranch badge
  for (let y = 27; y < 38; y += 3) p.px(31, y + b, V[3]);              // fringed vest
  // face and a wide cowboy hat
  cuteFace(p, P, NPC_EYES.green, { male: true });
  p.rect(27, 12 + b, 2, 8, Hr[2]);
  for (const [x, y] of [[31, 22], [33, 23], [37, 22], [38, 21]]) p.px(x, y + b, '#b07a5c');   // stubble
  if (!P.mouth) p.line(36, 22 + b, 41, 20 + b + (P.i > 3 ? 1 : 0), '#e8cc80');                  // chewing a straw
  const ht = b - (P.hat || 0);   // (tipped)
  if (P.hat) p.rect(28, 11 + b, 12, 2, Hr[2]);
  p.poly(shiftXY([[22, 13], [47, 13], [45, 10], [41, 12], [28, 12], [24, 10]], 0, ht), V[1]);
  p.round(28, 4 + ht, 13, 9, V[2], 3);
  p.rect(30, 5 + ht, 4, 2, V[3]);
  p.line(34, 4 + ht, 36, 7 + ht, V[1]);
  p.rect(28, 10 + ht, 13, 2, '#8a2a24'); p.rect(35, 10 + ht, 2, 2, '#d4ac4c');
  // arm forward
  if (P.arm) {
    // a lasso turning over his head
    if (P.loop) {
      const [lx, ly, rx, ry] = P.loop;
      p.line(P.arm[0], P.arm[1] + b, lx, ly + ry, '#c4a46a');
      for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; p.px(lx + Math.cos(a) * rx, ly + Math.sin(a) * ry, i % 4 ? '#c4a46a' : '#f0dca0'); }
    }
    npcArm(p, P, Sh.slice(1));
    return;
  }
  p.round(37, 25 + b, 4, 8, Sh[2], 1);
  p.round(38, 32 + b, 4, 4, Sk[2], 1);
}

/** A cheerful young squire: a ginger mop, blue tunic with a gold crest, waving hello. */
function drawHelper(p, P) {
  const { b, s } = P;
  const wave = P.hs ? 1 : 0;
  const Tu = ['#1e2c4a', '#2c4270', '#3e5a96', '#5a7abc'];
  const Hr = ['#6a3a10', '#a86424', '#d08c3a', '#eeb862'];
  const L = RAMP.leather;
  const Sk = RAMP.skin;
  const S = RAMP.steel;
  cuteLeg(p, 29, 29 - s, P.lb, ['#3a3446', '#524a60', '#6a6278'], [L[0], L[1], L[2]], 51);
  cuteLeg(p, 34, 34 + s, P.lf, ['#524a60', '#6a6278', '#8a8296'], [L[1], L[2], L[3]], 51);
  p.round(25, 25 + b, 4, 10, Tu[1], 1);            // back arm
  // tunic with a crest, belt
  p.poly([[27, 24 + b], [39, 24 + b], [40, 32 + b], [41, 44 + b], [26, 44 + b], [26, 32 + b]], Tu[2]);
  p.rect(27, 25 + b, 3, 18, Tu[3]);
  p.rect(38, 27 + b, 2, 16, Tu[1]);
  p.rect(26, 36 + b, 15, 2, L[2]);
  p.rect(33, 36 + b, 2, 2, '#d4ac4c');
  p.rect(32, 28 + b, 3, 4, '#d4ac4c');
  p.round(25, 23 + b, 6, 5, S[3], 2);              // little pauldron
  // face (big bright eyes) and a ginger mop
  cuteFace(p, P, NPC_EYES.blue);
  npcHairCap(p, P, Hr);
  cuteBangs(p, P, Hr);
  p.line(32, 8 + b, 34, 4 + b, Hr[2]);
  p.line(35, 8 + b, 37, 5 + b, Hr[2]);
  // waving arm
  p.line(37, 26 + b, 43, 18 + b - wave, Tu[2], 3);
  p.round(42, 14 + b - wave, 4, 4, Sk[2], 1);
}

/**
 * The hired knight (helper room): bright steel over a blue tabard with a gold cross, an open helm
 * with a blue plume and a friendly face (sword and shield drawn by the hireling).
 */
function drawHiredKnight(p, P) {
  const { b, s, hb } = P;
  const S = RAMP.steel;
  const Bl = ['#16203e', '#2a4a8a', '#3e64b0', '#5a80c8', '#8ab8ff'];
  const G = RAMP.gold;
  const hem = Math.round(s / 2);
  cuteLeg(p, 29, 29 - s, P.lb, [S[1], S[2], S[3]], [S[0], S[1], S[2]], 52, null, 4);
  cuteLeg(p, 34, 34 + s, P.lf, [S[2], S[3], S[4]], [S[1], S[2], S[3]], 52, null, 4);
  p.round(24, 25 + b, 4, 10, S[2], 1);                       // back arm
  // breastplate, with a blue tabard and gold cross over it
  p.round(26, 23 + b, 15, 16, S[3], 3);
  p.rect(27, 24 + b, 3, 13, S[4]);
  p.poly([[29, 27 + b], [38, 27 + b], [39 + hem, 46 + b], [28 + hem, 46 + b]], Bl[2]);
  p.poly([[29, 27 + b], [31, 27 + b], [30 + hem, 46 + b], [28 + hem, 46 + b]], Bl[3]);
  p.rect(28 + hem, 45 + b, 12, 1, G[2]);
  p.rect(33, 29 + b, 2, 9, G[3]);
  p.rect(30, 32 + b, 8, 2, G[3]);
  p.rect(26, 38 + b, 15, 2, RAMP.leather[2]);
  p.rect(33, 38 + b, 2, 2, G[3]);
  p.round(24, 22 + b, 7, 6, S[4], 2);                        // pauldron
  p.rect(25, 22 + b, 4, 1, S[5]);
  // face in an open helm, a blue plume streaming back
  cuteFace(p, P, NPC_EYES.blue, { male: true });
  p.poly([[33, 7 + b], [30, 3 + b], [24, 3 + b], [19 + P.hs, 6 + hb], [16 + P.hs, 11 + hb], [21 + P.hs, 10 + hb], [26, 7 + b]], Bl[3]);
  p.line(29, 4 + b, 20 + P.hs, 7 + hb, Bl[4]);
  p.round(27, 7 + b, 15, 9, S[3], 4);
  p.rect(29, 8 + b, 6, 1, S[5]);
  p.rect(28, 13 + b, 13, 2, S[2]);
  p.rect(28, 13 + b, 13, 1, G[2]);
  p.px(28, 10 + b, S[5]); p.px(39, 11 + b, S[1]);            // rivets
  p.rect(27, 14 + b, 2, 8, S[2]);
  p.rect(40, 14 + b, 2, 7, S[1]);
  p.rect(33, 13 + b, 2, 4, S[3]);                            // nose guard
  // sword arm forward
  if (P.arm) { npcArm(p, P, [S[1], S[3], S[4]], S[2]); return; }
  p.round(37, 25 + b, 4, 8, S[3], 1);
  p.round(38, 32 + b, 4, 4, S[2], 1);
}

/** The hired archer: a green hood and short cape, a leather jerkin, a quiver of arrows on the back (bow drawn by the hireling). */
function drawHiredArcher(p, P) {
  const { b, s } = P;
  const Gr = ['#14301c', '#22502e', '#327440', '#4a9a58', '#78c884'];
  const L = RAMP.leather;
  const Hr = ['#3a2416', '#5b3922', '#7d532f', '#9c6c3e'];
  const hem = P.cf;
  cuteLeg(p, 29, 29 - s, P.lb, ['#3a3426', '#524a36', '#6a6046'], [L[0], L[1], L[2]], 50);
  cuteLeg(p, 34, 34 + s, P.lf, ['#524a36', '#6a6046', '#827858'], [L[1], L[2], L[3]], 50);
  // quiver on the back, arrows poking out
  p.rect(20, 18 + b, 5, 16, L[2]);
  p.rect(20, 18 + b, 5, 1, L[4]);
  for (const [x, c] of [[20, '#e84a4a'], [22, '#f0ead8'], [24, '#e84a4a']]) p.rect(x, 14 + b, 1, 4, c);
  p.round(25, 25 + b, 4, 10, Gr[1], 1);                       // back arm
  // short cape behind, jerkin, belt
  p.poly([[26, 23 + b], [32, 23 + b], [30, 36 + b], [22 + hem, 38 + b], [21 + hem, 33 + b]], Gr[1]);
  p.round(27, 24 + b, 13, 15, L[3], 3);
  p.rect(28, 25 + b, 3, 12, L[4]);
  p.rect(33, 25 + b, 1, 12, L[1]);
  p.rect(27, 36 + b, 14, 2, L[1]);
  p.rect(32, 36 + b, 3, 2, RAMP.gold[2]);
  p.rect(27, 38 + b, 14, 4, Gr[2]);
  // face with a fringe of brown hair, in a green hood
  cuteFace(p, P, NPC_EYES.green);
  cuteBangs(p, P, Hr);
  cuteHood(p, P, Gr);
  p.line(29, 10 + b, 22 + P.hs, 4 + P.hb, '#e84a4a', 2); p.px(22 + P.hs, 4 + P.hb, '#ffb0a0');   // a red feather in it
  p.rect(33, 24 + b, 3, 3, RAMP.gold[2]); p.px(33, 24 + b, RAMP.gold[3]);                       // a leaf clasp
  // bow arm forward
  if (P.arm) { npcArm(p, P, [L[1], L[3], L[4]]); return; }
  p.round(37, 25 + b, 4, 8, L[3], 1);
  p.rect(37, 30 + b, 4, 2, Gr[2]);                            // bracer
  p.round(38, 32 + b, 4, 4, RAMP.skin[2], 1);
}

/** The hired priest: an old man in white and gold robes and a tall mitre, a white beard (crosier drawn by the hireling). */
function drawHiredPriest(p, P) {
  const { b, hb } = P;
  const W = ['#8a8494', '#c4bece', '#e8e4ee', '#ffffff'];
  const G = RAMP.gold;
  const hem = Math.round(P.s / 2) + P.cf;
  // robe to the floor
  p.poly([[27, 24 + b], [39, 24 + b], [42, 36 + b], [45 + hem, 57], [21 + hem, 57], [24, 36 + b]], W[2]);
  p.poly([[27, 24 + b], [30, 24 + b], [26 + hem, 57], [21 + hem, 57], [24, 36 + b]], W[3]);
  p.poly([[38, 30 + b], [42, 36 + b], [45 + hem, 57], [40 + hem, 57]], W[1]);
  p.rect(22 + hem, 55, 23, 1, G[2]);
  // a gold stole down the front with crosses
  p.poly([[32, 25 + b], [35, 25 + b], [36 + hem, 54], [33 + hem, 54]], G[2]);
  for (const y of [34, 46]) { p.rect(33 + Math.round(hem * (y - 25) / 30), y, 2, 4, '#ffffff'); p.rect(32 + Math.round(hem * (y - 25) / 30), y + 1, 4, 1, '#ffffff'); }
  p.poly([[26, 26 + b], [29, 26 + b], [28 + P.ba, 35 + b], [24 + P.ba, 35 + b]], W[1]);   // back sleeve
  // kindly old face, a big white beard, the mitre
  cuteFace(p, P, NPC_EYES.brown, { male: true, mask: true });
  p.round(29, 20 + b, 12, 8, W[3], 3);
  p.rect(30, 21 + b, 3, 6, W[2]);
  p.rect(34, 21 + b, 2, 1, CUTE.mouth);
  p.rect(30, 16 + b, 3, 1, W[2]);                            // bushy brows
  p.rect(35, 16 + b, 4, 1, W[2]);
  p.poly(shift([[28, 12], [30, 1], [34.5, -3], [39, 1], [41, 12]], hb), W[3]);
  p.poly(shift([[28, 12], [30, 1], [32, 0], [31, 12]], hb), W[2]);
  p.rect(28, 10 + hb, 14, 2, G[2]);
  p.rect(34, 1 + hb, 1, 9, G[2]);
  p.rect(32, 4 + hb, 5, 1, G[2]);
  p.rect(33, 10 + hb, 3, 2, '#c0302a'); p.px(33, 10 + hb, '#ff9a8a');   // a ruby in its band
  npcMouth(p, P, 34, 21);
  // sleeve reaching forward to the crosier
  if (P.arm) { npcArm(p, P, [W[0], W[2], W[3]]); return; }
  p.poly([[35, 25 + b], [40, 25 + b], [44, 31 + b], [44, 35 + b], [39, 35 + b], [37, 30 + b]], W[2]);
  p.rect(40, 34 + b, 4, 1, G[2]);
  p.round(40, 34 + b, 4, 4, RAMP.skin[2], 1);
}

/** The priest's acolyte: a young novice in a cream robe with a rope belt (staff drawn by the acolyte). */
function drawAcolyte(p, P) {
  const { b } = P;
  const C = ['#8a7a5a', '#b4a47e', '#d8ccaa', '#f0e8d0'];
  const Hr = ['#3a2416', '#6a4428', '#8a5e3a', '#aa7a4e'];
  const hem = Math.round(P.s / 2) + P.cf;
  p.poly([[27, 24 + b], [39, 24 + b], [41, 36 + b], [43 + hem, 57], [23 + hem, 57], [25, 36 + b]], C[2]);
  p.poly([[27, 24 + b], [30, 24 + b], [27 + hem, 57], [23 + hem, 57], [25, 36 + b]], C[3]);
  p.poly([[38, 30 + b], [41, 36 + b], [43 + hem, 57], [39 + hem, 57]], C[1]);
  p.rect(25 + hem, 54, 17, 1, RAMP.gold[2]);
  p.line(31, 25 + b, 33, 30 + b, RAMP.gold[1]); p.line(37, 25 + b, 34, 30 + b, RAMP.gold[1]); p.rect(33, 30 + b, 2, 3, RAMP.gold[3]);   // a pendant
  p.rect(26, 35 + b, 15, 2, '#a07a4a');                      // rope belt
  p.line(30, 37 + b, 29 + hem, 44 + b, '#a07a4a');
  p.poly([[26, 26 + b], [29, 26 + b], [28 + P.ba, 35 + b], [24 + P.ba, 35 + b]], C[1]);
  cuteFace(p, P, NPC_EYES.teal);
  npcHairCap(p, P, Hr);
  cuteBangs(p, P, Hr);
  p.poly([[35, 25 + b], [40, 25 + b], [43, 31 + b], [41, 34 + b], [37, 30 + b]], C[2]);
  p.round(40, 31 + b, 4, 4, RAMP.skin[2], 1);
}

/** A dark minion (the Dark Minions upgrade): a little hooded shadow with horns and glowing violet eyes. */
function drawDarkMinion(p, P) {
  const R = ['#06040c', '#140c22', '#22163a', '#342456', '#4a3478'];
  const glow = '#c48aff';
  drawRobedCute(p, P, R, (pp, y) => {
    if (P.eyes === 'blink') {
      pp.rect(32, 17 + y, 3, 1, glow);
      pp.rect(37, 17 + y, 3, 1, glow);
      return;
    }
    pp.rect(32, 15 + y, 3, 3, glow);
    pp.rect(37, 15 + y, 3, 3, glow);
    pp.px(33, 15 + y, '#ffffff');
    pp.px(38, 15 + y, '#ffffff');
    pp.rect(33, 21 + y, 5, 1, '#6a3aa0');   // a little grin
  }, { hand: '#2e2048' });
  // two small horns through the hood
  const hb = P.hb;
  p.poly([[27, 9 + hb], [24, 2 + hb], [30, 7 + hb]], '#46286a');
  p.poly([[39, 8 + hb], [43, 1 + hb], [41, 9 + hb]], '#46286a');
  p.px(24, 2 + hb, '#9a72cc');
  p.px(43, 1 + hb, '#9a72cc');
}

function drawPony(p, pose) {
  const b = pose.bob;
  const B = ['#2a1810', '#4a2c1a', '#6e4428', '#92603a', '#b48058'];
  const M = ['#140c08', '#24160e', '#3a2618'];
  const s = pose.stride || 0;
  if (pose.lie) return drawPonyResting(p, B, M, b);
  // legs
  for (const [x, dx, c] of [[24, -s, B[1]], [30, s, B[2]], [50, s, B[1]], [56, -s, B[2]]]) {
    p.rect(x + dx, 44, 4, 12, c);
    p.rect(x + dx, 55, 5, 3, M[1]);
  }
  // body
  p.round(20, 30 + b, 42, 18, B[2], 6);
  p.round(22, 31 + b, 30, 6, B[3], 3);
  p.rect(24, 44 + b, 34, 2, B[1]);
  // tail
  const w = pose.tail || 0;   // swishing
  p.poly(shift([[21, 33], [14 + w * 0.4, 36], [12 + w, 46], [15 + w * 1.4, 50], [18 + w * 0.6, 42], [22, 38]], b), M[1]);
  p.line(16, 37 + b, 13 + w, 46 + b, M[2]);
  if (pose.graze !== undefined) {
    drawPonyGrazing(p, pose, B, M);
    drawPonySaddle(p, b);
    return;
  }
  // neck and head
  p.poly(shift([[52, 34], [58, 20], [64, 16], [70, 18], [72, 24], [68, 27], [62, 26], [60, 36]], b), B[2]);
  p.poly(shift([[58, 20], [64, 16], [66, 18], [60, 24]], b), B[3]);
  p.round(66, 20 + b, 9, 7, B[3], 2);
  p.px(73, 24 + b, M[0]);
  // a big glossy eye with long lashes
  p.round(64, 18 + b, 4, 4, '#0c0808', 1);
  p.px(64, 18 + b, '#ffffff');
  p.px(66, 20 + b, '#5a3a2a');
  p.line(64, 17 + b, 66, 16 + b, M[0]);
  p.rect(68, 22 + b, 2, 1, '#d87a74');   // blush
  const ear = pose.ear || 0;   // (flicked back)
  p.poly(shift([[62, 16], [63 - ear, 11 + ear], [65, 15]], b), B[2]);
  if (pose.blink) { p.round(64, 18 + b, 4, 4, B[3], 1); p.rect(64, 20 + b, 4, 1, '#0c0808'); }
  // mane
  p.poly(shift([[52, 32], [56, 22], [62, 15], [63, 18], [59, 25], [56, 34]], b), M[1]);
  p.line(55, 26 + b, 60, 18 + b, M[2]);
  drawPonySaddle(p, b);
}

/** Its saddle, blanket and girth. */
function drawPonySaddle(p, b) {
  p.rect(32, 28 + b, 16, 8, '#8a2a24');
  p.rect(32, 28 + b, 16, 1, '#b2443a');
  p.rect(32, 35 + b, 16, 1, '#d4ac4c');
  p.round(34, 25 + b, 12, 6, RAMP.leather[2], 2);
  p.rect(35, 25 + b, 9, 1, RAMP.leather[4]);
  p.line(40, 31 + b, 40, 44 + b, RAMP.leather[1]);
}

/** Its head down in the hay (pose.graze: 1 = jaw dropped), a wisp in its mouth. */
function drawPonyGrazing(p, pose, B, M) {
  const g = pose.graze;
  p.poly([[52, 32], [60, 32], [70, 44], [72, 50], [66, 53], [56, 44]], B[2]);
  p.poly([[56, 32], [60, 32], [70, 44], [67, 46]], B[3]);
  p.poly([[53, 31], [58, 30], [65, 39], [62, 42]], M[1]);             // mane
  p.poly([[64, 40], [69 + (pose.ear || 0), 37], [68, 42]], B[2]);      // ear
  p.round(65, 43, 8, 9, B[3], 2);
  p.round(66, 50, 8, 5 + g, B[3], 2);
  p.px(72, 52, M[0]);
  if (pose.blink) p.rect(68, 46, 3, 1, '#0c0808');
  else { p.rect(68, 45, 3, 3, '#0c0808'); p.px(68, 45, '#ffffff'); }
  p.line(71, 55 + g, 76, 56, '#e8cc80'); p.line(70, 56, 74, 57, '#c8a85a');
}

/** The pony lying down to rest (its health ran out): legs folded under, head low, eyes shut. */
function drawPonyResting(p, B, M, b) {
  // folded legs peeking out under the belly
  for (const x of [24, 34, 50]) p.rect(x, 53, 7, 3, B[1]);
  p.rect(58, 54, 6, 3, M[1]);
  // body lying low
  p.round(18, 40 + b, 44, 15, B[2], 6);
  p.round(20, 41 + b, 30, 5, B[3], 3);
  // tail curled on the floor
  p.poly([[19, 46], [11, 50], [10, 56], [18, 55], [21, 50]], M[1]);
  // neck and head resting forward, low
  p.poly(shift([[52, 44], [60, 34], [66, 31], [72, 33], [73, 39], [68, 42], [60, 44]], b), B[2]);
  p.round(65, 33 + b, 9, 7, B[3], 2);
  p.line(64, 35 + b, 67, 35 + b, '#0c0808');   // closed eye
  p.rect(69, 37 + b, 2, 1, '#d87a74');
  p.poly(shift([[61, 31], [62, 26], [64, 30]], b), B[2]);   // ear
  p.poly(shift([[52, 42], [58, 33], [63, 29], [63, 32], [58, 37], [56, 44]], b), M[1]);   // mane
  // saddle still on
  p.rect(32, 38 + b, 16, 7, '#8a2a24');
  p.round(34, 35 + b, 12, 6, RAMP.leather[2], 2);
}

/** The helpers' gear: the hired knight's shield, the acolytes' staffs and the dark minions' daggers. */
function buildAllyWeapons() {
  const S = RAMP.steel;
  const G = RAMP.gold;
  const L = RAMP.leather;
  const weapon = (w, h, pivotX, pivotY, fn) => ({ img: PixelArt.make(w, h, fn, OUTLINE, 0.5), pivotX, pivotY });
  Sprites.weapons.heaterShield = weapon(18, 24, 9, 11, (p) => {
    p.poly([[1, 1], [17, 1], [17, 11], [9, 23], [1, 11]], S[4]);
    p.poly([[3, 3], [15, 3], [15, 11], [9, 20], [3, 11]], '#3e64b0');
    p.poly([[9, 3], [15, 3], [15, 11], [9, 20]], '#2a4a8a');
    p.rect(8, 5, 2, 12, G[3]);
    p.rect(5, 8, 8, 2, G[3]);
    p.rect(1, 1, 16, 1, S[5]);
  });
  Sprites.weapons.acolyteStaff = weapon(34, 10, 6, 5, (p) => {
    p.rect(1, 4, 26, 2, L[3]);
    p.rect(1, 4, 26, 1, L[4]);
    p.rect(25, 3, 2, 4, G[2]);
    p.circle(30, 5, 3, '#fff2a0');
    p.circle(29.5, 4.5, 1.5, '#ffffff');
  });
  Sprites.weapons.darkDagger = weapon(18, 7, 3, 3, (p) => {
    p.rect(1, 2, 4, 3, '#2e2048');
    p.rect(5, 0, 2, 7, '#46286a');
    p.poly([[7, 1], [14, 1], [17, 3.5], [14, 6], [7, 6]], '#1e1430');
    p.rect(7, 1, 8, 1, '#b45aff');
    p.rect(8, 3, 6, 1, '#6a3aa0');
  });
}

// ---------- gestures ----------

/** n poses from fn(i, k = i / n). */
const npcPoses = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i / n));

/** The hand goes from rest to `to` and back over n poses, shaking by `shake` px while it's there. extra(i, k): more of each pose (k = how far it's reached). */
function npcReach(n, to, extra = () => ({}), shake = [0, 0], rest = [43, 32]) {
  return npcPoses(n, (i) => {
    const k = Math.min(1, i / 2, (n - 1 - i) / 2);
    const j = k === 1 && i % 2 ? 1 : 0;
    return { arm: [0, 1].map((c) => Math.round(lerp(rest[c], to[c], k)) + j * shake[c]), ...extra(i, k) };
  });
}

/** Hello! The hand up, waving side to side. */
const npcWave = () => npcReach(10, [43, 15], (i) => ({ mouth: i > 2 && i < 7 }), [3, 1]);

/** Each NPC's own animations, as lists of pose overrides on top of the idle's breathing (NpcAnim says when they play). wave = how they greet a hero. */
function npcActions() {
  const potion = ['#e84a4a', '#f08a3a', '#ffd34a', '#6cff7a', '#5ab8ff', '#c08aff'];
  const balls = ['#e84a4a', '#ffd34a', '#8ab8ff'];
  return {
    shopkeeper: {
      wave: npcWave(),
      // shaking up a flask till it changes colour and fizzes
      shake: npcReach(16, [45, 23], (i) => ({
        hold: 'flask', liquid: potion[Math.floor(i / 3) % potion.length],
        sparks: i > 9 && i < 14 ? [[-5, -6 - (i % 2) * 2], [5, -8 + (i % 2) * 3], [0, -12 - (i % 3)]] : null,
      }), [0, 3]),
      // wiping down the counter
      wipe: npcPoses(12, (i, k) => ({ arm: [43 + Math.round(Math.sin(k * TAU * 2) * 4), 33], hold: 'cloth' })),
    },
    petKeeper: {
      wave: npcWave(),
      // a seed for the mouse on her shoulder, who sits up for it
      feed: npcReach(14, [31, 25], (i) => ({ hold: i < 9 ? 'seed' : null, mouse: i > 2 && i < 12 ? 1 + (i % 2) : 0 })),
    },
    librarian: {
      wave: npcWave(),
      read: npcPoses(24, (i) => ({ page: i >= 20 ? i - 19 : 0 })),
      // pushing her glasses up
      glasses: npcReach(10, [40, 20], (i) => ({ eyes: i > 3 && i < 6 ? 'blink' : 'open' })),
    },
    chef: {
      wave: npcPoses(10, (i) => ({ arm: [43 + (i % 2), 22], ladle: [48 + [0, 2, 4, 2][i % 4], 9], mouth: i > 2 && i < 7, hs: i % 4 < 2 ? 1 : -1 })),
      // round and round the pot (Scenes.restaurant5 stands it in front of him)
      stir: npcPoses(8, (i, k) => ({
        arm: [46 + Math.round(Math.cos(k * TAU) * 2), 28],
        ladle: [56 + Math.round(Math.cos(k * TAU) * 4), 36 + Math.round(Math.sin(k * TAU))],
        hs: [0, 1, 1, 0, 0, -1, -1, 0][i],
      })),
      // a taste... delicious
      taste: npcPoses(14, (i) => {
        const up = Math.min(1, i / 3, (13 - i) / 3);
        return {
          arm: [Math.round(lerp(46, 44, up)), Math.round(lerp(28, 25, up))],
          ladle: [Math.round(lerp(56, 42, up)), Math.round(lerp(36, 20, up))],
          soup: i > 1 && i < 7, eyes: i > 5 && i < 11 ? 'blink' : 'open', mouth: i === 4 || i === 5,
          hs: i > 6 && i < 11 ? (i % 2 ? 1 : -1) : 0,
        };
      }),
    },
    enchanter: {
      wave: npcReach(10, [43, 17], (i) => ({ mouth: i > 2 && i < 7, glow: true }), [3, 1], [43, 31]),
      // raising the rune stone: it floats up off his hand, blazing, sparks circling it
      cast: npcReach(18, [44, 22], (i, k) => ({
        glow: k === 1, lift: k === 1 ? 2 + Math.round(Math.sin((i / 17) * Math.PI) * 3) : 0,
        sparks: k === 1 ? [0, 1, 2].map((n) => { const a = i * 0.7 + (n * TAU) / 3; return [Math.round(Math.cos(a) * 8), Math.round(Math.sin(a) * 5), i % 3 === n]; }) : null,
      }), [0, 0], [43, 31]),
      // stroking his beard
      ponder: npcPoses(16, (i) => ({ arm: [37, 27 + [0, 1, 3, 5, 6, 4, 2, 0][i % 8]], hold: 'beard', eyes: i > 4 && i < 11 ? 'blink' : 'open' })),
    },
    blacksmith: {
      wave: npcWave(),
      // the hammer at the anvil: half raised, overhead (held), swung, struck (held a beat with a little bounce)
      work: [[4, 0], [1, 0], [1, -1], [2, 0], [3, 1], [3, 0]].map(([swing, b]) => ({ swing, b, hb: b, eyes: 'open' })),
      // wiping his brow
      wipe: npcReach(14, [40, 13], (i) => ({ eyes: i > 2 && i < 11 ? 'blink' : 'open' }), [-4, 0]),
    },
    tinkerer: {
      wave: npcWave(),
      work: [1, 2, 3, 4].map((work) => ({ work })),
      // a puzzled scratch of the head with the spanner
      think: npcReach(16, [42, 15], () => ({ hold: 'wrench' }), [-2, 1]),
    },
    trader: {
      wave: npcReach(12, [44, 11], (i, k) => ({ hat: Math.round(k * 3), mouth: i > 3 && i < 8 })),
      // flipping a coin, up and back into his palm
      toss: npcPoses(16, (i) => ({
        arm: [44, i === 2 || i === 14 ? 30 : i === 3 ? 28 : 32],
        coin: Math.round(28 - Math.sin(clamp((i - 2) / 11, 0, 1) * Math.PI) * 22),
      })),
    },
    wren: {
      wave: npcWave(),
      // three of his wares in the air at once
      juggle: npcPoses(18, (i, t) => ({
        arm: [45 + (i % 6 < 3 ? 0 : 2), 31 - (i % 3 === 0 ? 1 : 0)],
        balls: balls.map((c, n) => {
          const k = (t * 2 + n / 3) % 1;
          return [Math.round(46 + Math.sin(k * TAU) * 6), Math.round(27 - Math.sin(k * Math.PI) * 20), c];
        }),
      })),
    },
    darkTrader: {
      // come closer...
      wave: npcPoses(12, (i) => ({ palm: [Math.round(lerp(27, 20, Math.min(1, i / 2, (11 - i) / 2))), 27 - (i % 4 < 2 ? 1 : 0)], crook: i % 4 < 2, mouth: i > 2 && i < 10 })),
      // something growing in his palm
      conjure: npcPoses(20, (i) => {
        const k = Math.min(1, i / 4, (19 - i) / 4);
        const a = i * 0.8;
        return {
          palm: [Math.round(lerp(27, 17, k)), Math.round(lerp(33, 29, k))],
          orb: k < 0.5 ? 0 : Math.round(k * 3) + (i % 6 < 3 ? 1 : 0),
          sparks: k === 1 ? [1, -1].map((d) => [Math.round(Math.cos(a) * 7) * d, Math.round(Math.sin(a) * 3) * d]) : null,
        };
      }),
    },
    mountTrader: {
      wave: npcReach(12, [44, 12], (i, k) => ({ hat: Math.round(k * 3), mouth: i > 3 && i < 8 }), [0, 0], [40, 33]),
      lasso: npcPoses(16, (i, k) => {
        const x = Math.cos(k * TAU * 2);
        return { arm: [45 + Math.round(x), 15], loop: [49 + Math.round(x * 3), 6, i % 4 < 2 ? 9 : 8, i % 4 < 2 ? 2 : 3] };
      }),
    },
    // the hirelings: their weapon is drawn in the hand (Scenes.helper), turned to `ang`
    hiredKnight: { wave: npcReach(16, [43, 22], (i, k) => ({ ang: lerp(1.3, -Math.PI / 2, k), mouth: i > 4 && i < 10 }), [0, 0], [40, 34]) },
    hiredArcher: { wave: npcReach(16, [45, 28], (i, k) => ({ ang: lerp(0.25, 0, k), mouth: i > 4 && i < 10 }), [0, 0], [40, 34]) },
    hiredPriest: { wave: npcReach(18, [43, 27], (i, k) => ({ ang: lerp(-Math.PI / 2 + 0.15, -Math.PI / 2, k), mouth: i > 4 && i < 12 }), [0, 0], [42, 36]) },
  };
}

/**
 * An NPC's frames: the heroes' 8-frame idle and walk, the idle again with the mouth going (talk, for the
 * dialogue's portrait), and its gestures. A gesture's frames also say where the hand is (arm, b) and how
 * what's in it is turned (ang).
 */
function buildCuteNpc(draw, actions = {}) {
  const frame = (P, i) => ({ img: PixelArt.make(64, 64, (p) => draw(p, { ...P, i }), OUTLINE, 0.5), arm: P.arm, ang: P.ang, b: P.b });
  const body = (P, i) => { const f = frame(P, i); f.flash = PixelArt.silhouette(f.img); return f; };   // (the hirelings get hit)
  const { idle, walk } = CUTE_POSES;
  const out = { cute: true, idle: idle.map(body), walk: walk.map(body), talk: idle.map((P, i) => frame({ ...P, mouth: i % 4 < 2 }, i)) };
  for (const [name, list] of Object.entries(actions)) out[name] = list.map((o, i) => frame({ ...idle[i % idle.length], ...o }, i));
  return out;
}

function buildNpcSprites() {
  const draws = {
    shopkeeper: drawShopkeeper, chef: drawChef, petKeeper: drawPetKeeper, librarian: drawLibrarian, enchanter: drawEnchanter,
    blacksmith: drawBlacksmith, tinkerer: drawTinkerer, trader: drawTrader, wren: drawWren, darkTrader: drawDarkTrader,
    mountTrader: drawMountTrader, helper: drawHelper,
    // the helper room's hirelings, the priest's acolytes, and the Dark Minions upgrade's shadows
    hiredKnight: drawHiredKnight, hiredArcher: drawHiredArcher, hiredPriest: drawHiredPriest, acolyte: drawAcolyte, darkMinion: drawDarkMinion,
  };
  const actions = npcActions();
  Sprites.npcs = {};
  for (const [name, draw] of Object.entries(draws)) Sprites.npcs[name] = buildCuteNpc(draw, actions[name]);
  // the pony (and every hero's horse): standing, walking (a four-beat stride) and lying down to rest
  const pony = (poses) => poses.map((pose) => {
    const img = PixelArt.make(80, 64, (p) => drawPony(p, pose), OUTLINE, 0.5);
    return { img, flash: PixelArt.silhouette(img) };
  });
  const swish = [0, -2, -4, -2, 0, 3, 5, 2];
  Sprites.npcs.pony = {
    idle: pony([{ bob: 0 }, { bob: 1 }]),
    walk: pony([{ bob: 0, stride: 3 }, { bob: 1, stride: 1 }, { bob: 0, stride: -3 }, { bob: 1, stride: -1 }]),
    rest: pony([{ bob: 0, lie: true }, { bob: 1, lie: true }]),
    // in the paddock (Scenes.mountTrader): swishing its tail with a flick of the ear, and its head down in the hay
    stand: pony(npcPoses(16, (i) => ({ bob: i % 8 > 3 ? 1 : 0, tail: i < 8 ? swish[i] : 0, ear: i === 10 || i === 12 ? 2 : 0, blink: i === 6 || i === 14 }))),
    graze: pony(npcPoses(16, (i) => ({ bob: 0, graze: i % 4 < 2 ? 0 : 1, tail: i > 7 ? swish[i - 8] : 0, ear: i === 3 ? 1 : 0, blink: i === 9 || i === 10 }))),
  };
  buildAllyWeapons();
}

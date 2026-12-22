// Engineer: a tinkerer girl with a high copper ponytail tied with a teal band, brass goggles pushed
// up on her forehead, a red neckerchief, a white work shirt with rolled sleeves under teal overalls
// (stitched seams, brass buckles, a patch on the knee), a leather tool belt with a wrench, a
// screwdriver and a tape measure, work gloves and heavy steel-toed boots. Her nail gun, hammer,
// scrap trap, blueprints and builds are made in buildEngineerSprites.

const ENGINEER_COLORS = {
  overalls: ['#123a40', '#1e5a62', '#2e8088', '#4ab0b0', '#8ad8d0'],
  shirt: ['#8a8478', '#c8c0b0', '#ece6d8', '#ffffff'],
  hair: ['#4a1a0c', '#8a3416', '#c4561e', '#e8803a', '#ffb070'],
  glove: ['#4a2e18', '#7a5230', '#a87a48', '#c8985e'],
  brass: ['#4a3010', '#8a6424', '#c8a046', '#f0d88a'],
  boot: ['#2a1a10', '#5a3a22', '#7d532f', '#9c6c3e'],
  metal: ['#2a2c36', '#4a4e5c', '#727888', '#a4aab8', '#d8dce6'],
  hazard: ['#2a2010', '#ffc030'],
  kerchief: ['#5a1010', '#a02a22', '#d84a36', '#f07a5a'],
};

function drawEngineer(p, P) {
  const { b, hb, s } = P;
  const O = ENGINEER_COLORS.overalls;
  const SH = ENGINEER_COLORS.shirt;
  const HA = ENGINEER_COLORS.hair;
  const GL = ENGINEER_COLORS.glove;
  const BR = ENGINEER_COLORS.brass;
  const BT = ENGINEER_COLORS.boot;
  const M = ENGINEER_COLORS.metal;
  const K = ENGINEER_COLORS.kerchief;
  const sw = P.sw;
  const mid = Math.round(sw / 2);   // the ponytail bends: its middle swings half as far as its tip

  // the high ponytail: tied at the back of her crown (moving with her head), the tail swinging a frame behind
  p.poly([[24, 9 + b], [29, 8 + b], [29, 13 + b], [27 + mid, 18 + hb], [25 + sw, 23 + hb], [23 + sw, 27 + hb], [21 + sw, 25 + hb], [22 + mid, 19 + hb], [23, 13 + b]], HA[2]);
  p.poly([[25, 10 + b], [28, 10 + b], [26 + mid, 17 + hb], [24 + sw, 22 + hb], [23 + mid, 18 + hb]], HA[3]);
  p.line(26, 11 + b, 24 + mid, 18 + hb, HA[4]);
  p.line(27, 13 + b, 25 + sw, 24 + hb, HA[1]);
  p.px(22 + sw, 26 + hb, HA[1]);    // the curl at the tip
  p.px(24 + sw, 26 + hb, HA[3]);
  p.px(21 + sw, 24 + hb, HA[3]);
  // the teal band round its root
  p.rect(25, 9 + b, 3, 3, O[2]);
  p.px(25, 9 + b, O[4]);
  p.px(27, 11 + b, O[0]);

  // back arm: a rolled white sleeve, a brown work glove
  const ba = P.ba;
  p.poly([[28, 24 + b], [31, 25 + b], [30 + ba, 31 + b], [26 + ba, 32 + b]], SH[1]);
  p.line(28, 25 + b, 27 + ba, 30 + b, SH[2]);
  p.rect(26 + ba, 30 + b, 4, 1, SH[0]);   // the roll of the cuff
  p.round(25 + ba, 31 + b, 5, 5, GL[1], 2);
  p.px(26 + ba, 32 + b, GL[2]);
  p.rect(25 + ba, 31 + b, 5, 1, GL[0]);

  // overall legs into heavy boots, steel caps on the toes and laces up the front
  const xb = cuteLeg(p, 29, 29 - s, P.lb, [O[0], O[1], O[2]], [BT[0], BT[1], BT[2]], 52, BT[0], 4);
  const xf = cuteLeg(p, 34, 34 + s, P.lf, [O[1], O[2], O[3]], [BT[1], BT[2], BT[3]], 52, BT[0], 4);
  if (!CUTE_SITTING) {
    for (const [xAt, lift, front] of [[xb, P.lb, false], [xf, P.lf, true]]) {
      const bottom = 58 - lift;
      const fx = xAt(bottom);
      p.rect(fx + 3, bottom - 1, 2, 2, front ? M[3] : M[2]);   // the steel toe cap
      p.px(fx + 3, bottom - 1, front ? M[4] : M[3]);
      p.px(xAt(53 - lift) + 2, 53 - lift, BT[3]);              // laces
      p.px(xAt(55 - lift) + 2, 55 - lift, BT[3]);
      p.rect(xAt(bottom), bottom, 5, 1, OUTLINE);             // a thick sole
    }
    // a darker patch stitched over the front knee, and a seam down the back leg
    const kx = xf(47);
    p.rect(kx, 46, 4, 3, O[1]);
    p.px(kx, 46, O[4]);
    p.px(kx + 3, 48, O[4]);
    p.px(xb(45) + 1, 45, O[0]);
    p.px(xb(48) + 1, 48, O[0]);
  }

  // hips of the overalls, a seam down the middle
  p.round(28, 36 + b, 12, 7, O[2], 1);
  p.rect(28, 36 + b, 2, 6, O[3]);
  p.rect(38, 37 + b, 2, 5, O[1]);
  p.rect(34, 38 + b, 1, 4, O[1]);

  // shirt under the bib
  p.round(29, 24 + b, 10, 10, SH[2], 1);
  p.rect(29, 25 + b, 2, 7, SH[3]);
  p.rect(38, 26 + b, 1, 6, SH[1]);
  // the overalls' bib: stitched round its edge, the straps over her shoulders with brass buckles
  p.rect(31, 27 + b, 7, 9, O[2]);
  p.rect(31, 27 + b, 7, 1, O[3]);
  for (let y = 29; y <= 34; y += 2) { p.px(31, y + b, O[3]); p.px(37, y + b, O[1]); }
  p.line(31, 27 + b, 30, 23 + b, O[1]);
  p.line(37, 27 + b, 38, 23 + b, O[1]);
  p.line(32, 27 + b, 31, 24 + b, O[3]);
  p.rect(31, 27 + b, 2, 2, BR[2]);
  p.px(31, 27 + b, BR[3]);
  p.rect(36, 27 + b, 2, 2, BR[1]);
  p.px(36, 27 + b, BR[2]);
  // the bib pocket: a pencil and a screwdriver sticking out of it
  p.rect(33, 30 + b, 4, 3, O[1]);
  p.rect(33, 30 + b, 4, 1, O[3]);
  p.rect(33, 28 + b, 1, 2, '#ffd34a');
  p.px(33, 28 + b, '#ff8a8a');
  p.rect(35, 27 + b, 1, 3, '#e0302a');
  p.px(35, 27 + b, M[3]);

  // the tool belt slung across her hips: a brass buckle, a pouch, a tape measure and a wrench hanging off it
  p.poly([[28, 35 + b], [40, 34 + b], [40, 36 + b], [28, 37 + b]], GL[0]);
  p.line(28, 35 + b, 40, 34 + b, GL[2]);
  p.rect(33, 34 + b, 3, 3, BR[2]);
  p.px(33, 34 + b, BR[3]);
  p.px(34, 35 + b, BR[0]);
  p.rect(26, 36 + b, 4, 5, GL[1]);   // the pouch at the hip, its flap and a stud
  p.rect(26, 36 + b, 4, 2, GL[2]);
  p.px(27, 37 + b, BR[2]);
  p.rect(30, 37 + b, 3, 3, '#ffc030');   // the tape measure
  p.px(30, 37 + b, '#fff0a0');
  p.px(32, 39 + b, M[1]);
  p.rect(39, 36 + b, 1, 6, M[3]);    // the wrench
  p.px(39, 36 + b, M[4]);
  p.rect(38, 41 + b, 3, 2, M[3]);
  p.px(39, 42 + b, OUTLINE);

  // face: warm amber eyes, freckles, and a smudge of grease on her cheek
  cuteFace(p, P, ['#3a1c0c', '#8a4a1a', '#d08a3a', '#ffd08a']);
  p.px(31, 21 + b, '#7a5a4a');
  p.px(30, 20 + b, '#7a5a4a');
  p.px(36, 21 + b, '#c47a5a');
  p.px(38, 20 + b, '#c47a5a');
  // the red neckerchief under her chin, knotted at the side, its corner fluttering
  p.rect(31, 24 + b, 7, 2, K[2]);
  p.rect(31, 24 + b, 7, 1, K[3]);
  p.px(34, 25 + b, K[1]);
  p.rect(37, 24 + b, 2, 2, K[1]);
  p.px(37, 24 + b, K[3]);
  p.poly([[38, 25 + b], [39, 25 + b], [40 + mid, 28 + hb], [38, 27 + b]], K[1]);
  cuteBangs(p, P, HA);
  p.px(30, 13 + b, HA[4]);
  // side locks framing her face, both moving with her head; only the very ends lag
  p.rect(28, 14 + b, 2, 8, HA[2]);
  p.rect(28, 14 + b, 1, 7, HA[3]);
  p.px(29, 22 + hb, HA[1]);
  p.rect(39, 14 + b, 2, 6, HA[1]);
  p.px(40, 14 + b, HA[2]);
  p.px(40, 20 + hb, HA[1]);
  // the top of her head, a tuft sticking up at the crown
  p.round(28, 7 + b, 13, 7, HA[2], 3);
  p.rect(30, 8 + b, 7, 1, HA[3]);
  p.px(31, 7 + b, HA[4]);
  p.px(32, 7 + b, HA[3]);
  p.rect(36, 5 + b, 1, 2, HA[2]);
  p.px(37, 4 + b, HA[2]);
  p.px(36, 5 + b, HA[3]);
  p.rect(29, 9 + b, 1, 3, HA[1]);

  // brass goggles pushed up on her forehead: a leather strap round her head, riveted rims, tinted lenses
  p.rect(28, 11 + b, 13, 2, GL[0]);
  p.rect(28, 11 + b, 13, 1, GL[1]);
  for (const gx of [30, 36]) {
    p.circle(gx + 1, 11 + b, 2, BR[2]);
    p.px(gx - 1, 10 + b, BR[3]);
    p.rect(gx, 10 + b, 3, 2, '#3aa8c0');
    p.px(gx + 2, 11 + b, '#6ad8e8');
    p.px(gx, 10 + b, '#e0ffff');
    p.px(gx + 1, 13 + b, BR[1]);
  }
  p.rect(33, 11 + b, 2, 1, BR[1]);

  // front arm: a rolled sleeve, a leather-cuffed glove
  p.round(36, 25 + b, 5, 5, SH[2], 2);
  p.px(37, 26 + b, SH[3]);
  p.rect(38, 29 + b, 3, 2, SH[1]);
  p.rect(37, 29 + b, 4, 1, SH[0]);
  p.rect(38, 31 + b, 4, 4, GL[1]);
  p.rect(38, 31 + b, 4, 1, GL[0]);
  p.px(38, 32 + b, GL[3]);
  p.px(41, 34 + b, GL[0]);
}

/**
 * Her workshop: the nail gun and hammer (Sprites.weapons), nails, turret bullets and the turret's
 * little rockets (Sprites.projectiles), the scrap trap, her blueprints, and her three builds at
 * every level (Sprites.items.engBuilds, engTurretHeads), plus the HUD icons (Sprites.icons.engineer).
 */
function buildEngineerSprites() {
  const C = ENGINEER_COLORS;
  const M = C.metal;
  const O = C.overalls;
  const BR = C.brass;
  const make = (w, h, fn) => PixelArt.make(w, h, fn, OUTLINE);
  const bevel = (img) => PixelArt.bevel(img, { light: 0.2, shade: 0.82 });

  // ---------- weapons ----------
  // a small one-handed yellow nail gun, pistol-sized: a short body, a grip under it and a stub of nail strip
  Sprites.weapons.nailGun = { img: PixelArt.make(17, 11, (p) => {
    p.rect(2, 5, 3, 5, M[2]);                 // the grip
    p.rect(2, 5, 1, 5, M[3]);
    p.round(1, 1, 12, 5, C.hazard[1], 1);     // the body
    p.rect(2, 2, 10, 1, '#fff0a0');
    p.rect(1, 5, 12, 1, '#c88a10');
    p.rect(13, 2, 3, 2, M[3]);                // the nose
    p.px(15, 2, M[1]);
    p.rect(7, 6, 5, 2, M[1]);                 // the nail strip
    for (let x = 8; x < 12; x += 2) p.px(x, 6, M[4]);
  }, OUTLINE, 0.5), pivotX: 3, pivotY: 7 };
  // a claw hammer, head up
  Sprites.weapons.engHammer = { img: PixelArt.make(14, 26, (p) => {
    p.rect(5, 6, 3, 19, '#9c6c3e');           // the handle
    p.rect(5, 6, 1, 19, '#c89060');
    p.rect(5, 18, 3, 6, '#2a2c36');           // the rubber grip
    p.round(1, 0, 10, 6, M[2], 1);            // the head
    p.rect(2, 1, 8, 1, M[4]);
    p.rect(10, 1, 3, 2, M[2]);                // the claw
    p.px(12, 3, M[2]);
    p.rect(0, 1, 2, 4, M[3]);                 // the striking face
  }, OUTLINE, 0.5), pivotX: 6, pivotY: 22 };

  // ---------- shots ----------
  // (pointing right, the way it flies: the flat head at the back, the sharp point leading)
  Sprites.projectiles.nail = make(10, 4, (p) => {
    p.rect(0, 0, 2, 4, M[2]);                 // the head
    p.rect(2, 1, 6, 2, M[3]);
    p.rect(2, 1, 6, 1, M[4]);
    p.px(8, 1, M[3]);                         // the point
    p.px(9, 1, M[4]);
  });
  Sprites.projectiles.turretBullet = make(8, 4, (p) => {
    p.rect(0, 1, 6, 2, '#ffd34a');
    p.rect(5, 1, 2, 2, '#fff6c8');
  });
  Sprites.projectiles.miniRocket = make(12, 6, (p) => {
    p.round(2, 1, 8, 4, M[3], 1);
    p.rect(9, 2, 2, 2, '#e0302a');
    p.rect(0, 0, 3, 6, '#e0302a');
    p.rect(3, 2, 5, 1, M[4]);
  });

  // ---------- the scrap trap ----------
  // a bear trap knocked together from scrap: a riveted base plate, a brass spring, saw-toothed jaws, a hazard tag
  const trap = (shut) => bevel(make(22, 12, (p) => {
    p.ellipse(11, 9, 10, 3, M[1]);            // the base plate, rivets round it
    p.ellipse(11, 8, 8, 2, M[2]);
    for (const x of [3, 7, 15, 19]) p.px(x, 9, M[4]);
    p.rect(6, 8, 10, 1, M[0]);                // the hinge bar
    p.circle(11, 8, 2, BR[2]);                // the spring, coiled
    p.px(10, 7, BR[3]);
    p.px(12, 9, BR[0]);
    if (shut) {
      // jaws clamped together, teeth meshed
      p.rect(3, 2, 16, 4, M[3]);
      p.rect(3, 2, 16, 1, M[4]);
      for (let x = 4; x < 19; x += 2) p.px(x, 4, x % 4 ? M[1] : M[4]);
      p.rect(3, 5, 16, 1, M[1]);
      p.px(2, 4, M[2]); p.px(19, 3, M[2]);
    } else {
      // jaws laid open either side, saw teeth up
      for (const x of [1, 14]) {
        p.rect(x, 5, 7, 2, M[3]);
        p.rect(x, 6, 7, 1, M[1]);
        for (let i = 0; i < 7; i += 2) { p.px(x + i, 4, M[4]); p.px(x + i, 3, M[3]); }
      }
      p.rect(9, 6, 4, 1, M[0]);               // the trigger plate
      p.px(10, 6, '#e0302a');
    }
    p.rect(10, 10, 3, 2, C.hazard[1]);        // a hazard tag hanging off it
    p.px(11, 11, C.hazard[0]);
  }));
  Sprites.items.engTrap = trap(false);
  Sprites.items.engTrapShut = trap(true);

  // ---------- blueprints ----------
  Sprites.items.blueprint = PixelArt.make(36, 28, (p) => {
    p.rect(0, 0, 36, 28, '#2a5aa8');
    p.rect(1, 1, 34, 26, '#3a6ec0');
    for (let x = 4; x < 36; x += 4) p.rect(x, 1, 1, 26, '#4a7ec8');
    for (let y = 4; y < 28; y += 4) p.rect(1, y, 34, 1, '#4a7ec8');
    p.rect(1, 1, 34, 1, '#8ab8f0');
    p.rect(31, 0, 5, 5, '#1e4a90');   // a dog-eared corner
    p.poly([[31, 0], [36, 5], [31, 5]], '#8ab8f0');
  }, OUTLINE, 0.5);
  // the white-line drawings on them
  const W = '#e8f4ff';
  Sprites.items.blueprintPics = {
    turret: PixelArt.make(20, 16, (p) => {
      p.rect(4, 13, 12, 1, W); p.line(6, 13, 8, 8, W); p.line(14, 13, 12, 8, W);
      p.rect(6, 5, 8, 4, W); p.rect(7, 6, 6, 2, '#3a6ec0');
      p.rect(14, 6, 5, 1, W);
    }),
    shield: PixelArt.make(20, 16, (p) => {
      p.rect(5, 13, 10, 1, W); p.rect(9, 7, 2, 6, W);
      p.circle(10, 5, 3, W); p.circle(10, 5, 1, '#3a6ec0');
      p.line(13, 3, 18, 0, W); p.line(13, 5, 19, 5, W);
    }),
    heal: PixelArt.make(20, 16, (p) => {
      p.rect(4, 13, 12, 1, W); p.rect(5, 5, 10, 8, W); p.rect(6, 6, 8, 6, '#3a6ec0');
      p.rect(9, 7, 2, 4, W); p.rect(8, 8, 4, 2, W);
    }),
  };

  // ---------- builds ----------
  const HZ = C.hazard;
  const rivets = (p, pts, c = M[4]) => { for (const [x, y] of pts) p.px(x, y, c); };
  const stripes = (p, x, y, w, h) => {   // black-and-yellow hazard stripes
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) p.px(x + i, y + j, (i + j) % 4 < 2 ? HZ[1] : HZ[0]);
  };
  // a turret's base: a tripod with an ammo box (L1), a sandbagged mount (L2), an armoured plated pedestal (L3)
  const turretBase = (lv) => bevel(make(30, 26, (p) => {
    if (lv === 1) {
      // three splayed steel legs with rubber feet, a braced hub, a green ammo box at its foot
      p.line(15, 10, 5, 23, M[2], 2); p.line(15, 10, 25, 23, M[2], 2); p.line(15, 10, 15, 24, M[1], 2);
      p.line(16, 11, 24, 22, M[3]);
      p.line(8, 19, 22, 19, M[1]);              // a brace between the legs
      for (const x of [4, 14, 24]) p.rect(x, 23, 3, 2, M[0]);
      p.round(10, 6, 10, 6, M[2], 2);
      p.rect(11, 7, 8, 1, M[4]);
      rivets(p, [[11, 9], [18, 9]]);
      p.rect(1, 17, 7, 6, '#4a5a2a');           // the ammo box
      p.rect(1, 17, 7, 1, '#7a8a4a');
      p.rect(3, 16, 3, 1, M[2]);
      p.px(4, 19, HZ[1]);
    } else if (lv === 2) {
      // stacked sandbags, tied off, round a steel post with a crank on the side
      for (const [x, y, w] of [[2, 19, 9], [10, 19, 10], [19, 19, 9], [6, 15, 9], [15, 15, 9]]) {
        p.round(x, y, w, 6, '#a08a5a', 2);
        p.rect(x + 1, y, w - 2, 1, '#c8b080');
        p.px(x + Math.floor(w / 2), y + 2, '#7a6a40');
        p.px(x + 1, y + 4, '#7a6a40');
      }
      p.round(9, 5, 12, 11, M[2], 2);
      p.rect(10, 6, 10, 2, M[4]);
      p.rect(10, 11, 10, 1, M[1]);
      rivets(p, [[10, 9], [19, 9], [10, 13], [19, 13]]);
      p.rect(21, 9, 4, 1, M[3]); p.rect(24, 9, 1, 3, M[3]); p.px(24, 12, '#e0302a');   // the crank
      p.rect(4, 13, 4, 3, '#4a5a2a'); p.rect(4, 13, 4, 1, '#7a8a4a');                 // a spare ammo box
    } else {
      // an armoured pedestal: bolted plates, vents, hazard stripes, blinking lamps and a cable to an ammo hopper
      p.round(2, 16, 26, 9, M[1], 3);
      p.rect(3, 17, 24, 2, M[2]);
      stripes(p, 4, 21, 22, 2);
      rivets(p, [[4, 18], [25, 18], [9, 18], [20, 18]]);
      p.round(8, 4, 14, 14, M[3], 2);
      p.rect(9, 5, 12, 2, M[4]);
      for (const y of [9, 11, 13]) p.rect(11, y, 8, 1, M[1]);   // vents
      rivets(p, [[9, 8], [20, 8], [9, 15], [20, 15]], BR[3]);
      p.rect(8, 16, 14, 1, BR[2]);
      p.px(10, 7, '#8cff9a'); p.px(19, 7, '#ff5a4a');            // lamps
      p.rect(0, 10, 6, 7, M[2]); p.rect(0, 10, 6, 1, M[4]); p.rect(1, 12, 4, 3, BR[1]);   // the ammo hopper
      p.line(5, 13, 8, 12, M[0]);
    }
  }));
  // the gun on top (drawn turned to its target): pivot at (6, middle)
  // L1: twin barrels; L2: a minigun; L3: two miniguns side by side with the rocket pod on top
  // a minigun's barrel cluster in its clamps, its top row at y
  const minigun = (p, y) => {
    for (const dy of [0, 2, 4]) p.rect(11, y + dy, 16, 1, M[dy === 2 ? 4 : 2]);
    p.rect(11, y + 1, 16, 1, M[1]); p.rect(11, y + 3, 16, 1, M[1]);
    for (const x of [14, 21]) p.rect(x, y - 1, 2, 7, M[3]);
    p.rect(26, y - 1, 3, 7, M[1]); p.rect(27, y, 1, 5, OUTLINE);
  };
  const turretHead = (lv) => bevel(make(lv === 1 ? 24 : 30, lv === 3 ? 20 : 14, (p) => {
    const oy = lv === 3 ? 3 : 0;   // (L3's taller sprite: the receiver sits lower, the rocket pod above it)
    // the receiver: a box with a hatch (and a sight on top, before the rocket pod takes its place)
    p.round(1, 3 + oy, 11, lv === 3 ? 14 : 9, lv > 1 ? BR[2] : M[3], 2);
    p.rect(2, 4 + oy, 9, 1, lv > 1 ? BR[3] : M[4]);
    p.rect(2, (lv === 3 ? 15 : 10) + oy, 9, 1, lv > 1 ? BR[1] : M[1]);
    p.rect(4, 6 + oy, 4, 2, M[1]);
    p.px(5, 6 + oy, '#6ad8e8');
    rivets(p, [[2, 6 + oy], [10, 6 + oy], [2, 9 + oy], [10, 9 + oy]], M[0]);
    if (lv < 3) { p.rect(5, 1, 4, 2, M[2]); p.px(8, 1, '#e0302a'); }   // the sight, a red dot
    if (lv === 1) {
      for (const y of [4, 9]) { p.rect(11, y, 11, 2, M[2]); p.rect(11, y, 11, 1, M[4]); p.rect(21, y - 1, 3, 4, M[3]); p.px(23, y, OUTLINE); }
      p.rect(14, 6, 2, 3, M[1]); p.rect(18, 6, 2, 3, M[1]);
      p.round(2, 11, 6, 3, BR[1], 1);            // the ammo drum under it
    }
    if (lv === 2) minigun(p, 5);
    if (lv === 3) {
      minigun(p, 5);
      minigun(p, 13);
      p.round(1, 0, 11, 5, M[1], 1);             // the rocket pod with its red-tipped rockets
      for (const x of [2, 5, 8]) { p.rect(x, 1, 2, 3, '#e0302a'); p.px(x, 1, '#ff9a8a'); }
    }
  }));
  // the projectile shield: a pylon with a dish (L1), a taller pylon with coils (L2), a caged crystal emitter (L3)
  const shieldBuild = (lv) => bevel(make(26, 36, (p) => {
    // the bolted base, hazard stripes round it, a cable running off to a little power cell
    p.round(4, 28, 18, 7, M[1], 2);
    p.rect(5, 29, 16, 1, M[2]);
    stripes(p, 6, 31, 14, 2);
    rivets(p, [[5, 30], [20, 30]]);
    p.rect(0, 30, 4, 5, M[2]); p.rect(1, 31, 2, 1, '#6ad8ff'); p.rect(1, 33, 2, 1, BR[2]);
    // the mast, a cable wound up it
    p.rect(11, 10, 4, 19, M[2]);
    p.rect(11, 10, 1, 19, M[3]);
    p.rect(14, 10, 1, 19, M[1]);
    for (let y = 12; y < 28; y += 3) p.px(12 + ((y / 3) % 2), y, '#2a2c36');
    if (lv >= 2) for (const y of [14, 19, 24]) { p.rect(9, y, 8, 2, BR[2]); p.rect(9, y, 8, 1, BR[3]); p.px(9, y + 1, BR[0]); p.px(16, y + 1, BR[0]); }
    if (lv < 3) {
      // the dish, its emitter horn in the middle
      p.round(4, 3, 18, 8, M[3], 3);
      p.rect(5, 4, 16, 1, M[4]);
      p.round(8, 4, 10, 5, '#3aa8e0', 2);
      p.round(9, 5, 8, 3, '#6ad8ff', 1);
      p.px(10, 5, '#e0ffff');
      p.rect(12, 1, 2, 4, M[2]); p.px(12, 1, '#e0ffff');
      rivets(p, [[5, 7], [20, 7]], M[1]);
    } else {
      // the crystal held in a brass cage of three prongs
      p.poly([[13, 0], [19, 7], [13, 14], [7, 7]], '#8a5ae0');
      p.poly([[13, 0], [19, 7], [13, 7]], '#e0c8ff');
      p.poly([[13, 7], [13, 14], [7, 7]], '#6a3ab8');
      p.px(11, 5, '#ffffff'); p.px(12, 4, '#ffffff');
      p.line(6, 13, 6, 5, BR[2]); p.line(20, 13, 20, 5, BR[2]); p.rect(6, 13, 15, 2, BR[1]);
      p.px(6, 4, BR[3]); p.px(20, 4, BR[3]);
    }
  }));
  // the healing station: a medical crate (L1), with a bolt emitter (L2), and glowing tubes of green tonic (L3)
  const healBuild = (lv) => bevel(make(28, 30, (p) => {
    // the white crate: a lid with latches, handles, vents, a red cross
    p.round(3, 12, 22, 17, '#ece6d8', 3);
    p.rect(4, 13, 20, 2, '#ffffff');
    p.rect(3, 15, 22, 1, '#a8a090');           // the lid's seam
    p.rect(21, 16, 3, 12, '#c8c0b0');
    p.rect(4, 26, 20, 2, '#c8c0b0');
    for (const x of [6, 20]) { p.rect(x, 14, 2, 3, M[2]); p.px(x, 14, M[4]); }   // the latches
    p.rect(12, 17, 4, 9, '#e0302a');
    p.rect(9, 19, 10, 4, '#e0302a');
    p.rect(12, 17, 1, 9, '#ff6a5a');
    p.rect(9, 19, 10, 1, '#ff6a5a');
    for (const y of [18, 21, 24]) p.rect(5, y, 3, 1, '#a8a090');             // vents
    p.rect(1, 18, 2, 5, M[2]); p.rect(25, 18, 2, 5, M[2]);                    // handles
    p.px(22, 17, '#8cff9a');                                                  // a status lamp
    if (lv >= 2) {
      // a mast up through the lid, a coil round it, the green bulb on top
      p.rect(12, 5, 4, 8, M[2]);
      p.rect(12, 5, 1, 8, M[3]);
      for (const y of [7, 10]) p.rect(11, y, 6, 1, BR[2]);
      p.round(9, 0, 10, 7, '#4ad06a', 2);
      p.round(10, 1, 8, 5, '#8cff9a', 2);
      p.px(11, 2, '#e0ffe0'); p.px(12, 2, '#ffffff');
    }
    if (lv === 3) {
      // two glass tubes of tonic either side, bubbles in them, capped in brass
      for (const x of [0, 23]) {
        p.round(x, 8, 5, 19, '#2a8a4a', 1);
        p.rect(x + 1, 10, 3, 16, '#8cff9a');
        p.rect(x + 1, 10, 1, 16, '#e0ffe0');
        p.px(x + 2, 14, '#ffffff'); p.px(x + 3, 19, '#ffffff'); p.px(x + 2, 23, '#e0ffe0');
        p.rect(x, 7, 5, 2, BR[2]); p.rect(x, 26, 5, 2, BR[1]);
      }
    }
  }));
  Sprites.items.engBuilds = {
    turret: [1, 2, 3].map(turretBase),
    shield: [1, 2, 3].map(shieldBuild),
    heal: [1, 2, 3].map(healBuild),
  };
  Sprites.items.engTurretHeads = [1, 2, 3].map(turretHead);
  // Overclock's buff over each boosted build: a chunky open-ended wrench, laid diagonally
  Sprites.items.engWrench = bevel(make(15, 15, (p) => {
    const Y = C.hazard;
    p.line(4, 10, 10, 4, Y[1], 3);              // the handle
    p.line(4, 11, 10, 5, '#c88a10');
    p.line(5, 9, 9, 5, '#fff0a0');
    p.circle(3, 11, 3, M[3]);                   // the ring end, its hole punched through
    p.px(3, 11, OUTLINE); p.px(2, 12, OUTLINE);
    p.circle(11, 3, 3, M[3]);                   // the open jaw
    for (const [x, y, w, h] of [[11, 0, 2, 3], [12, 2, 1, 1], [13, 0, 1, 2]]) p.ctx.clearRect(x, y, w, h);   // the jaw's gap
    p.px(10, 2, M[4]); p.px(9, 3, M[4]);
  }));

  // ---------- HUD icons (28x28) ----------
  const icon = (fn) => PixelArt.bevel(PixelArt.make(28, 28, fn, OUTLINE));
  Sprites.icons.engineer = {
    // the nail gun firing a nail
    primary: icon((p) => {
      p.round(3, 10, 14, 7, C.hazard[1], 2); p.rect(4, 11, 12, 1, '#fff0a0');
      p.rect(4, 16, 4, 7, M[2]); p.rect(17, 12, 3, 3, M[3]);
      p.rect(21, 12, 5, 2, M[4]); p.rect(25, 11, 2, 4, M[3]);
    }),
    // the hammer swinging down
    secondary: icon((p) => {
      p.line(8, 22, 18, 8, '#9c6c3e', 3);
      p.round(13, 3, 12, 7, M[3], 1); p.rect(14, 4, 10, 1, M[4]);
      for (const [x, y] of [[4, 6], [6, 3], [3, 10]]) p.px(x, y, '#ffe680');
    }),
    // the trap with its jaws open
    f: icon((p) => {
      p.ellipse(14, 20, 11, 4, M[1]); p.ellipse(14, 19, 8, 3, M[2]); p.circle(14, 19, 2, BR[2]);
      for (const x of [3, 17]) { p.rect(x, 14, 8, 3, M[3]); for (let i = 0; i < 8; i += 2) p.px(x + i, 13, M[4]); }
    }),
    // a rolled-out blueprint with a turret drawn on it
    e: icon((p) => {
      p.rect(3, 5, 22, 18, '#3a6ec0');
      for (let x = 6; x < 25; x += 4) p.rect(x, 5, 1, 18, '#4a7ec8');
      p.rect(2, 4, 3, 20, '#2a5aa8');
      p.rect(9, 18, 12, 1, W); p.rect(11, 11, 7, 5, W); p.rect(18, 12, 5, 1, W); p.line(12, 18, 14, 16, W); p.line(18, 18, 16, 16, W);
    }),
    // a gear crackling with lightning
    q: icon((p) => {
      for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; p.rect(14 + Math.cos(a) * 9 - 2, 14 + Math.sin(a) * 9 - 2, 4, 4, M[3]); }
      p.circle(14, 14, 8, M[3]); p.circle(14, 14, 3, M[1]);
      p.poly([[16, 3], [10, 15], [14, 15], [11, 25], [19, 11], [15, 11]], '#ffe680');
    }),
  };
}

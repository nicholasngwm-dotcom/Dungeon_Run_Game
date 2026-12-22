// The Robot Factory dungeon: a factory floor of riveted steel plates and diamond tread plate, oil
// stains and the odd glowing floor grate; catwalks of steel grating with red-and-black warning
// stripes down the hallways; walls of dark steel panelling with pipes along the top, red warning
// lights and hazard stripes at the foot; the wall tops a roof of machinery (vents, ducts, cables);
// and in the boss's bay a great red target painted round the middle of the floor.
// Same rules as the other tile painters: one 32x32 tile at (x, y), seeded rng.

const FACTORY_COLORS = {
  plate: ['#33363e', '#363940', '#30333a', '#383b43'], plateL: '#4a4e58', plateD: '#24262c', seam: '#16171b',
  tread: '#3e424b', treadL: '#5a5f6b',
  oil: 'rgba(8, 8, 12, 0.45)',
  grate: '#1c1e24', grateBar: '#41454f', grateL: '#5a5f6b',
  wall: '#2a2d34', wallAlt: '#25282e', wallL: '#3e424b', wallD: '#16171b', panelSeam: '#101114',
  pipe: '#5a5f6b', pipeL: '#8a909c', pipeD: '#2c2f37',
  top: ['#121317', '#15171b', '#101115'], topL: '#25282e', topRim: '#4a4e58',
};

const FactoryTiles = {
  /** Riveted steel plates (now and then diamond tread plate), oil stains, and a few grates with the furnace glowing under them. */
  floor(p, x, y, rng) {
    const C = FACTORY_COLORS;
    p.rect(x, y, 32, 32, C.seam);
    if (rng() < 0.22) {
      // tread plate: a raised diamond pattern
      p.rect(x, y, 31, 31, C.plate[0]);
      for (let j = 2; j < 30; j += 5) {
        for (let i = 2 + ((j / 5) % 2) * 3; i < 30; i += 6) {
          p.rect(x + i, y + j, 2, 1, C.tread);
          p.px(x + i, y + j, C.treadL);
        }
      }
      p.rect(x, y, 31, 1, C.plateL);
      p.rect(x, y, 1, 31, C.plateL);
    } else {
      const slabs = rng() < 0.5 ? [[0, 0, 16, 16], [16, 0, 16, 16], [0, 16, 16, 16], [16, 16, 16, 16]] : [[0, 0, 32, 16], [0, 16, 32, 16]];
      for (const [sx, sy, w, h] of slabs) {
        p.rect(x + sx, y + sy, w - 1, h - 1, C.plate[Math.floor(rng() * C.plate.length)]);
        p.rect(x + sx, y + sy, w - 1, 1, C.plateL);
        p.rect(x + sx, y + sy, 1, h - 1, C.plateL);
        p.rect(x + sx + 1, y + sy + h - 2, w - 2, 1, C.plateD);
        p.rect(x + sx + w - 2, y + sy + 1, 1, h - 2, C.plateD);
        // rivets in the corners
        for (const [rx, ry] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) {
          p.px(x + sx + rx, y + sy + ry, C.plateL);
          p.px(x + sx + rx + 1, y + sy + ry + 1, C.seam);
        }
        if (rng() < 0.12) p.line(x + sx + 4, y + sy + 5, x + sx + 4 + Math.floor(rng() * (w - 8)), y + sy + h - 5, C.plateD);   // a scuff
      }
    }
    if (rng() < 0.1) {
      // an oil stain spreading over the plates
      const ox = x + 6 + Math.floor(rng() * 20);
      const oy = y + 6 + Math.floor(rng() * 20);
      p.ellipse(ox, oy, 4 + Math.floor(rng() * 4), 2 + Math.floor(rng() * 2), C.oil);
      p.px(ox - 1, oy - 1, 'rgba(120, 120, 150, 0.25)');
    } else if (rng() < 0.035) this.grate(p, x, y, true);
  },

  /** A floor grate (glowing: the furnace's red heat showing up through it). */
  grate(p, x, y, glowing = false) {
    const C = FACTORY_COLORS;
    p.rect(x + 6, y + 6, 20, 20, C.seam);
    p.rect(x + 7, y + 7, 18, 18, glowing ? FA.red[1] : C.grate);
    if (glowing) { p.rect(x + 10, y + 10, 12, 12, FA.red[2]); p.rect(x + 13, y + 13, 6, 6, FA.red[3]); }
    for (let i = 8; i < 25; i += 3) p.rect(x + i, y + 7, 1, 18, C.grateBar);
    p.rect(x + 6, y + 6, 20, 1, C.grateL);
  },

  /**
   * Hallways: a catwalk of steel grating, warning stripes along its edges. off: tiles from the hall's centre line;
   * along: the hall runs east-west.
   */
  hall(p, x, y, rng, along, off) {
    const C = FACTORY_COLORS;
    p.rect(x, y, 32, 32, C.seam);
    p.rect(x, y, 32, 32, C.grate);
    // the grating: a mesh of bars over the dark below
    for (let i = 0; i < 32; i += 4) {
      if (along) { p.rect(x + i, y, 1, 32, C.grateBar); p.rect(x, y + i + 2, 32, 1, C.pipeD); }
      else { p.rect(x, y + i, 32, 1, C.grateBar); p.rect(x + i + 2, y, 1, 32, C.pipeD); }
    }
    if (rng() < 0.08) {
      // the furnace glow far below, through the mesh
      p.rect(x + 8, y + 8, 16, 16, 'rgba(196, 30, 34, 0.18)');
    }
    // warning stripes down both edges of the walk
    const edge = Math.abs(off) >= 2;
    if (edge) {
      const side = Math.sign(off);
      if (along) faStripes(p, x, side < 0 ? y : y + 26, 32, 6, 4);
      else faStripes(p, side < 0 ? x : x + 26, y, 6, 32, 4);
    }
  },

  /**
   * Steel wall panelling. row 0 = upper half, with a pipe running along under its lip; 1 = lower, hazard stripes at the
   * foot. light: a red warning light set in this panel.
   */
  wallFace(p, x, y, row, rng, light = false) {
    const C = FACTORY_COLORS;
    p.rect(x, y, 32, 32, C.wallD);
    // tall panels with seams between them
    for (let c = 0; c < 2; c++) {
      const px = x + c * 16;
      p.rect(px, y, 15, 32, rng() < 0.3 ? C.wallAlt : C.wall);
      p.rect(px, y, 1, 32, C.wallL);
      p.rect(px + 14, y, 1, 32, C.panelSeam);
      if (rng() < 0.4) { p.px(px + 3, y + 4, C.wallL); p.px(px + 11, y + 4, C.wallL); }
      if (rng() < 0.15) p.rect(px + 4, y + 10 + Math.floor(rng() * 10), 7, 1, C.panelSeam);   // a vent slot
    }
    if (row === 0) {
      p.rect(x, y, 32, 3, C.topRim);
      // the pipe along the top, a joint now and then
      p.rect(x, y + 5, 32, 5, C.pipe);
      p.rect(x, y + 5, 32, 1, C.pipeL);
      p.rect(x, y + 9, 32, 1, C.pipeD);
      if (rng() < 0.35) { const jx = x + 4 + Math.floor(rng() * 22); p.rect(jx, y + 4, 4, 7, C.pipeD); p.rect(jx, y + 4, 4, 1, C.pipeL); }
      if (light) this.warnLight(p, x + 16, y + 20);
    }
    if (row === 1) {
      faStripes(p, x, y + 24, 32, 6, 4);
      p.rect(x, y + 30, 32, 2, '#0a0b0e');
    }
  },

  /** A red warning light set in a wall: a caged lamp (its glow is drawn live by FactoryDecor). */
  warnLight(p, cx, cy) {
    const C = FACTORY_COLORS;
    p.round(cx - 5, cy - 5, 10, 10, C.wallD, 2);
    p.circle(cx, cy, 3, FA.red[3]);
    p.circle(cx - 1, cy - 1, 1, FA.red[6]);
    p.rect(cx - 4, cy - 1, 8, 1, C.pipeD);
    p.rect(cx - 1, cy - 4, 1, 8, C.pipeD);
  },

  /** The tops of walls between rooms: the factory's roof of machinery - ducts, vents, cables. */
  wallTop(p, x, y, rng, edges) {
    const C = FACTORY_COLORS;
    p.rect(x, y, 32, 32, C.top[Math.floor(rng() * C.top.length)]);
    const r = rng();
    if (r < 0.25) {
      // a roof vent: a grille in a raised frame
      p.rect(x + 7, y + 7, 18, 18, C.topL);
      for (let i = 9; i < 24; i += 3) p.rect(x + 9, y + i, 14, 1, C.wallD);
      p.rect(x + 7, y + 7, 18, 1, C.wallL);
    } else if (r < 0.45) {
      // a duct crossing it
      const v = rng() < 0.5;
      if (v) { p.rect(x + 11, y, 10, 32, C.wall); p.rect(x + 11, y, 2, 32, C.wallL); p.rect(x + 11, y + 14, 10, 2, C.wallD); }
      else { p.rect(x, y + 11, 32, 10, C.wall); p.rect(x, y + 11, 32, 2, C.wallL); p.rect(x + 14, y + 11, 2, 10, C.wallD); }
    } else if (r < 0.55) {
      // cables snaking over it
      for (let i = 0; i < 32; i++) {
        p.px(x + i, y + 12 + Math.round(Math.sin(i * 0.3) * 3), '#0a0b0e');
        p.px(x + i, y + 20 + Math.round(Math.cos(i * 0.25) * 2), FA.red[1]);
      }
    }
    if (rng() < 0.06) { p.px(x + 4 + Math.floor(rng() * 24), y + 4 + Math.floor(rng() * 24), FA.red[4]); }
    if (edges.left) { p.rect(x, y, 2, 32, C.topRim); p.rect(x + 2, y, 1, 32, '#050506'); }
    if (edges.right) { p.rect(x + 30, y, 2, 32, C.topRim); p.rect(x + 29, y, 1, 32, '#050506'); }
    if (edges.up) p.rect(x, y, 32, 2, C.topRim);
  },

  /**
   * The boss's bay: a great red target painted round its middle (r px; rings and hazard-striped segments), drawn
   * over the floor tile.
   */
  target(p, x, y, cx, cy, r) {
    for (let py = y; py < y + 32; py += 2) {
      for (let px = x; px < x + 32; px += 2) {
        const d = Math.hypot(px + 1 - cx, (py + 1 - cy) * 1.5);
        const a = Math.atan2(py + 1 - cy, px + 1 - cx);
        if (Math.abs(d - r) < 3) p.rect(px, py, 2, 2, Math.floor((a + Math.PI) / (Math.PI / 12)) % 2 ? FA.red[2] : '#16171b');
        else if (Math.abs(d - r * 0.6) < 1.6) p.rect(px, py, 2, 2, FA.red[1]);
        else if (d < 10) p.rect(px, py, 2, 2, FA.red[2]);
        else if ((Math.abs(px + 1 - cx) < 1.5 || Math.abs((py + 1 - cy) * 1.5) < 1.5) && d < r * 0.6) p.rect(px, py, 2, 2, FA.red[1]);
      }
    }
  },
};

// Hazel's pet shop (the keep's north-west room): every pet lives in a pen of its own, made for it. Along the
// north wall: the cat's parlour, the dog's run, Hazel behind her counter, the bird's aviary and the pigsty;
// along the south wall: the flying fish's pond and the butterfly's walled garden. A board on each pen has
// the pet's name and its price in gems. E at a pen or the counter opens the shop's window (Menus.showPets).
// The floors, walls and rails are baked into the keep's background (paintFloor, paintWall); the rest is drawn
// live. All of it is visual only, except that the pens are solid.

// Each pen: the floor it covers [x0, y0, x1, y1] in tiles, which side of it the shoppers stand on (front),
// its fence, what stands in it as [prop, tile x, tile y], and the pet's rounds: the spots it goes between
// [tile x, tile y, height off the floor in px], how long it stays at each (sit, seconds) and how fast it goes.
const PET_PENS = {
  cat: {
    at: [2, 5, 6, 8], front: 'south', fence: 'rail', sit: 4, speed: 30,
    props: [['catTower', 2.9, 6.5], ['petBedRed', 4.5, 6.35], ['bowl', 5.5, 6.3], ['yarn', 2.75, 7.2]],
    path: [[4.5, 6.4, 3], [5.2, 7.0, 0], [4.1, 7.15, 0], [3.5, 6.75, 0]],
  },
  dog: {
    at: [6, 5, 10, 8], front: 'south', fence: 'picket', sit: 2.5, speed: 48,
    props: [['kennel', 7.1, 6.45], ['waterBowl', 9.5, 6.2], ['bowl', 8.95, 6.2], ['bone', 9.5, 7.25]],
    path: [[8.1, 6.6, 0], [9.3, 6.75, 0], [9.0, 7.2, 0], [7.2, 7.1, 0]],
  },
  bird: {
    at: [14, 5, 18, 8], front: 'south', fence: 'cage', sit: 3, speed: 60,
    props: [['birdhouse', 16.0, 6.1], ['perch', 14.9, 6.9], ['perch', 17.1, 6.7]],
    path: [[14.9, 6.93, 26], [16.0, 7.1, 0], [17.1, 6.73, 26], [16.3, 6.8, 0]],
  },
  pig: {
    at: [18, 5, 22, 8], front: 'south', fence: 'logs', sit: 5, speed: 18,
    props: [['sty', 19.2, 6.5], ['trough', 21.0, 6.3]],
    path: [[20.2, 7.05, 0], [21.1, 6.8, 0], [20.6, 7.15, 0], [19.0, 7.0, 0]],
  },
  fish: {
    at: [2, 10.4, 8, 13], front: 'north', fence: 'stone', sit: 1.5, speed: 30,
    props: [['reeds', 2.7, 12.0], ['reeds', 7.3, 12.5], ['plant', 2.5, 12.85], ['plant', 7.6, 11.5]],
    path: [[3.9, 11.9, 12], [5.6, 11.6, 12], [6.2, 12.2, 12], [4.7, 12.4, 12]],
  },
  butterfly: {
    at: [9, 10.4, 15, 13], front: 'north', fence: 'wattle', sit: 2.5, speed: 26,
    props: [['roseArch', 12.0, 12.8], ['flowers', 10.0, 12.0], ['flowers', 13.9, 11.9, true], ['flowers', 10.8, 12.75, true],
      ['flowers', 13.1, 12.75], ['plant', 9.5, 12.85], ['plant', 14.5, 12.85]],
    path: [[10.0, 12.05, 14], [11.4, 11.7, 30], [12.0, 12.85, 50], [13.9, 11.95, 14], [12.7, 11.8, 26]],
  },
};

// the walk between the two rows of pens, in tiles
const PET_AISLE = { y0: 8, y1: 10.4 };

const PetShop = {
  // ---------- laying it out ----------

  /** Hazel, her counter, and a station at every pen. Pens are solid all through, so nobody lands inside one. */
  furnish(lobby, T, d) {
    lobby.stations.push({ kind: 'pets', x: 12 * T, y: 8.2 * T, r: 52, promptUp: 84, prompt: 'PET SHOP' });
    lobby.keepers.push({ name: 'HAZEL', sprite: 'petKeeper', color: '#a8e08a', x: 12 * T, y: 7.15 * T, flip: false,
      lines: ['Welcome! Mind the pig.', 'They choose you, really.', 'All house-trained. Mostly.', 'Go on, say hello to them!'] });
    d.addObstacle?.(10 * T, 5 * T, 4 * T, 3 * T);
    let seed = 0;
    for (const [kind, pen] of Object.entries(PET_PENS)) {
      const [x0, y0, x1, y1] = pen.at;
      const south = pen.front === 'south';
      const x = ((x0 + x1) / 2) * T;
      const y = (south ? y1 : y0) * T;   // the fence the shoppers look over
      d.addObstacle?.(x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
      lobby.stations.push({ kind: 'pets', pet: kind, x, y: y + (south ? 6 : -6), r: 46, promptUp: south ? 40 : -13, prompt: CONFIG.pets[kind].name.toUpperCase() });
      lobby.petPens.push({ kind, pen, x, y, w: (x1 - x0) * T, t: 3.7 * seed++, sit: pen.sit, speed: pen.speed,
        path: pen.path.map(([tx, ty, h]) => ({ x: tx * T, y: ty * T, h })) });
    }
  },

  /** Everything that stands about in the shop, as lobby decor. */
  decor(T) {
    const out = [
      ['petShelf', 12, 5.95], ['petCounter', 12, 8.0],
      ['wickerCages', 21.2, 12.75], ['sacks', 19.2, 12.75], ['barrel', 20.2, 12.7], ['candelabra', 8.5, 12.6], ['plant', 15.45, 12.8],
    ];
    for (const pen of Object.values(PET_PENS)) out.push(...pen.props);
    return out.map(([name, tx, ty, flip]) => ({ name, x: tx * T, y: ty * T, flip: !!flip }));
  },

  // ---------- baked into the keep's floor and walls ----------

  paintFloor(p, T) {
    const rng = seededRandom(1207);
    const scatter = (x, y, w, h, n, fn) => { for (let i = 0; i < n; i++) fn(Math.round(x + rng() * w), Math.round(y + rng() * h)); };
    Castle.rug(p, 2.5 * T, 8.45 * T, 19 * T, 1.5 * T, ['#16241a', '#2c4a30', '#d4ac4c', '#42683e']);

    const floors = {
      // polished boards under a round rose rug
      cat: (x, y, w, h) => {
        for (let ty = 0; ty < h; ty += T) for (let tx = 0; tx < w; tx += T) Castle.wood(p, x + tx, y + ty, rng);
        p.ellipse(x + w / 2 + 6, y + h - 40, 44, 17, '#5a1a2a');
        p.ellipse(x + w / 2 + 6, y + h - 40, 41, 15, '#d4ac4c');
        p.ellipse(x + w / 2 + 6, y + h - 40, 39, 14, '#a04a5c');
        p.ellipse(x + w / 2 + 6, y + h - 40, 24, 8, '#c8707e');
      },
      // turf, with the earth worn bare where he runs
      dog: (x, y, w, h) => {
        for (let ty = 0; ty < h; ty += T) for (let tx = 0; tx < w; tx += T) Castle.grass(p, x + tx, y + ty, rng);
        p.ellipse(x + w / 2 + 14, y + h - 36, 42, 13, '#5e5a34');
        p.ellipse(x + w / 2 + 14, y + h - 36, 37, 10, '#6e5a40');
        scatter(x + 42, y + h - 44, 70, 18, 12, (a, b) => p.rect(a, b, 3, 2, '#5a4632'));
      },
      // pale sand, strewn with seed and blue feathers
      bird: (x, y, w, h) => {
        p.rect(x, y, w, h, '#a8946c');
        scatter(x + 4, y + 4, w - 12, h - 8, 90, (a, b) => p.rect(a, b, 2, 1, rng() < 0.5 ? '#927e58' : '#c4b084'));
        scatter(x + 12, y + 40, w - 26, h - 62, 18, (a, b) => p.rect(a, b, 2, 1, '#e8c860'));
        scatter(x + 12, y + 38, w - 26, h - 62, 5, (a, b) => { p.line(a, b, a + 5, b - 2, '#2a6ad0'); p.px(a + 4, b - 2, '#c8e8ff'); });
      },
      // straw over dirt, and a good deep wallow
      pig: (x, y, w, h) => {
        for (let ty = 0; ty < h; ty += T) for (let tx = 0; tx < w; tx += T) Castle.dirt(p, x + tx, y + ty, rng);
        scatter(x + 4, y + 6, w - 14, h - 14, 46, (a, b) => p.line(a, b, a + 5, b + (rng() < 0.5 ? 2 : -2), rng() < 0.5 ? '#c8a85a' : '#a8884a'));
        const cx = x + w / 2 + 12;
        const cy = y + h - 33;
        p.ellipse(cx, cy, 42, 14, '#3a2818');
        p.ellipse(cx - 1, cy, 38, 11, '#5a3e24');
        p.ellipse(cx - 12, cy - 3, 14, 4, '#6e4c2c');
        p.ellipse(cx + 16, cy + 2, 12, 3, '#6e4c2c');
        p.rect(cx - 16, cy - 5, 5, 1, '#a8865a');
        p.rect(cx + 12, cy + 1, 4, 1, '#a8865a');
      },
      // flagstones round a stone-lipped pond
      fish: (x, y, w, h) => {
        const cx = x + w / 2;
        const cy = y + h / 2 + 8;
        p.ellipse(cx, cy + 2, 80, 30, '#3a2c26');
        p.ellipse(cx, cy, 80, 29, '#7e7468');
        for (let i = 0; i < 30; i++) {   // the stones of the lip
          const a = (i / 30) * TAU;
          const sx = Math.round(cx + Math.cos(a) * 75);
          const sy = Math.round(cy + Math.sin(a) * 26);
          p.round(sx - 6, sy - 3, 12, 6, i % 3 ? '#a8987e' : '#948672', 2);
          p.rect(sx - 4, sy - 3, 7, 1, '#c8baa0');
          if (i % 7 === 2) p.rect(sx - 3, sy + 1, 5, 2, '#6a8a3a');   // moss
        }
        p.ellipse(cx, cy, 69, 22, '#123a54');
        p.ellipse(cx, cy + 1, 66, 20, '#1a5a7c');
        p.ellipse(cx - 4, cy + 1, 50, 13, '#2a86a8');
        for (const [dx, dy, r] of [[-44, 6, 7], [46, -5, 8], [32, 11, 6], [-30, -9, 5]]) {   // lily pads
          p.ellipse(cx + dx, cy + dy + 1, r, 3, '#123a54');
          p.ellipse(cx + dx, cy + dy, r, 3, '#4a8a2a');
          p.rect(cx + dx - r + 2, cy + dy - 1, r, 1, '#7ab84a');
          p.rect(cx + dx + 1, cy + dy, r - 1, 1, '#1a5a7c');
        }
        for (const [dx, dy] of [[-44, 4], [46, -7]]) { p.rect(cx + dx - 2, cy + dy - 1, 5, 2, '#ff8ab0'); p.rect(cx + dx - 1, cy + dy - 3, 3, 2, '#ffd0dc'); }
      },
      // a lawn with a stepping-stone path and beds of wild flowers
      butterfly: (x, y, w, h) => {
        for (let ty = 0; ty < h; ty += T) for (let tx = 0; tx < w; tx += T) Castle.grass(p, x + tx, y + ty, rng);
        for (const [dx, dy] of [[0, 32], [-9, 46], [7, 60], [-3, 74]]) {
          p.ellipse(x + w / 2 + dx, y + dy + 1, 11, 4, '#3a5a28');
          p.ellipse(x + w / 2 + dx, y + dy, 11, 4, '#9a8a78');
          p.rect(x + w / 2 + dx - 6, y + dy - 2, 8, 1, '#c8baa0');
        }
        const petals = ['#e08aff', '#ff8ab0', '#ffe070', '#ffffff', '#8ab8ff'];
        scatter(x + 8, y + 26, w - 20, h - 36, 60, (a, b) => {
          if (Math.abs(a - x - w / 2) < 20) return;
          const c = petals[Math.floor(rng() * petals.length)];
          p.rect(a, b + 2, 1, 3, '#2e5226');
          p.rect(a - 1, b, 3, 1, c); p.rect(a, b - 1, 1, 3, c); p.px(a, b, '#fff2a0');
        });
      },
    };
    for (const [kind, pen] of Object.entries(PET_PENS)) {
      const [x0, y0, x1, y1] = pen.at;
      const ctx = p.ctx;
      const x = x0 * T;
      const y = Math.round(y0 * T);
      const w = (x1 - x0) * T;
      const h = Math.round(y1 * T) - y;
      ctx.save();   // (whole floor tiles may run over the pen's edge)
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      floors[kind](x, y, w, h);
      if (pen.front === 'south') { ctx.fillStyle = 'rgba(16, 8, 6, 0.4)'; ctx.fillRect(x, y, w, 9); }   // the wall's shadow
      ctx.restore();
      this.paintSides(p, pen.fence, x, y, w, h);
    }
  },

  /** The rails down a pen's two sides, seen from above. */
  paintSides(p, fence, x, y, w, h) {
    const [dark, mid, light] = { cage: ['#1e2028', '#545a6a', '#a8aebc'], stone: ['#3a2c26', '#948672', '#c8baa0'], wattle: ['#2a1a10', '#7a5a34', '#a8824e'] }[fence] || ['#2a1a10', '#6a4428', '#ae7c4a'];
    for (const sx of [x, x + w - 6]) {
      p.rect(sx, y, 6, h, dark);
      p.rect(sx + 1, y, 4, h, mid);
      p.rect(sx + 1, y, 1, h, light);
      for (let yy = y + 10; yy < y + h - 6; yy += 22) { p.rect(sx - 1, yy, 8, 7, dark); p.rect(sx, yy, 6, 5, mid); p.rect(sx, yy, 6, 1, light); }
    }
  },

  /** Paw-print hangings either side of the shop's sign. */
  paintWall(p, T) {
    for (const [tx, body, dark] of [[7.6, '#2c4a30', '#1a2e1e'], [16.6, '#2c4a30', '#1a2e1e']]) {
      const x = Math.round(tx * T) - 12;
      const y = 3 * T + 2;
      p.rect(x - 3, y, 30, 3, '#5b3922');
      p.rect(x, y + 3, 24, 36, body);
      p.rect(x, y + 3, 3, 36, dark);
      p.rect(x, y + 5, 24, 2, '#d4ac4c');
      p.poly([[x, y + 39], [x + 24, y + 39], [x + 12, y + 49]], body);
      p.round(x + 7, y + 22, 11, 9, '#e8dcc0', 3);   // the paw
      for (const [px, py] of [[4, 17], [8, 13], [14, 13], [18, 17]]) p.round(x + px, y + py, 4, 5, '#e8dcc0', 1);
    }
  },

  // ---------- live ----------

  /** The pond: light moving on the water, rings spreading where the fish hovers. */
  drawGround(ctx, lobby) {
    const fish = lobby.petPens.find((o) => o.kind === 'fish');
    if (!fish) return;
    const T = CONFIG.tileSize;
    const [x0, y0, x1, y1] = PET_PENS.fish.at;
    const cx = ((x0 + x1) / 2) * T;
    const cy = Math.round(y0 * T) + Math.round((y1 - y0) * T) / 2 + 8;
    const t = lobby.time;
    for (let i = 0; i < 9; i++) {
      const k = (t * 0.35 + i * 0.37) % 1;
      ctx.fillStyle = `rgba(200, 244, 255, ${Math.sin(k * Math.PI) * 0.7})`;
      ctx.fillRect(Math.round(cx - 52 + ((i * 47) % 104) + k * 6), Math.round(cy - 10 + ((i * 13) % 22)), 5, 1);
    }
    if (this.out(lobby, 'fish')) return;
    const s = this.petAt(lobby, fish);
    const r = (t * 0.8) % 1;
    ctx.save();
    ctx.globalAlpha = 0.6 * (1 - r);
    PFX.ring(ctx, s.x, s.y + 2, 4 + r * 12, 2 + r * 4, '#c8f4ff', 1);
    ctx.restore();
  },

  /** That pet is out of its pen, following someone round the keep. */
  out(lobby, kind) { return lobby.world.pets.some((pt) => pt.kind === kind); },

  /** Where a pet is on its rounds of the pen: { x, y, h (off the floor), walking, flip }. */
  petAt(lobby, o) {
    const s = lobby.catState({ path: o.path, sit: o.sit, speed: o.speed, t: lobby.time + o.t });
    // its height: that of its spot, or on the way between two spots
    const i = o.path.findIndex((a) => a.x === s.x && a.y === s.y);
    if (i >= 0) return { ...s, h: o.path[i].h };
    for (let j = 0; j < o.path.length; j++) {
      const a = o.path[j];
      const b = o.path[(j + 1) % o.path.length];
      const len = dist(a.x, a.y, b.x, b.y);
      if (Math.abs(dist(a.x, a.y, s.x, s.y) + dist(s.x, s.y, b.x, b.y) - len) < 0.01) {
        const k = dist(a.x, a.y, s.x, s.y) / len;
        return { ...s, h: lerp(a.h, b.h, k) + (o.kind === 'bird' ? Math.sin(k * Math.PI) * 16 : 0) };
      }
    }
    return { ...s, h: 0 };
  },

  /** The pets at home and the pens' fronts, y-sorted with everything else. (What stands in the pens is lobby decor.) */
  drawables(lobby) {
    const items = [];
    for (const o of lobby.petPens) {
      if (!this.out(lobby, o.kind)) {
        const s = this.petAt(lobby, o);
        items.push({ y: s.y + 2, draw: (ctx) => this.drawPet(ctx, lobby, o, s) });
      }
      items.push({ y: o.y, draw: (ctx) => this.drawFront(ctx, lobby, o) });
    }
    return items;
  },

  /** What moves on Hazel's counter: the candle burning, the bell catching the light, a treat hopping in its jar. */
  drawCounter(ctx, x, y, t) {
    const l = Math.round(x) - 62;
    const top = Math.round(y) - 40;
    drawFlame(ctx, l + 114, top + 4, t, 1);
    drawGlints(ctx, [[l + 100, top + 7], [l + 86, top + 4], [l + 33, top + 7]], t);
    const k = (t * 0.4) % 1;
    if (k < 0.2) {
      ctx.fillStyle = '#e8c890';
      ctx.fillRect(l + 85, Math.round(top + 5 - Math.sin((k / 0.2) * Math.PI) * 9), 3, 2);
    }
  },

  drawPet(ctx, lobby, o, s) {
    const f = Sprites.pets[o.kind];
    const t = lobby.time + o.t;
    const flies = o.kind === 'fish' || o.kind === 'butterfly';
    const settled = o.kind === 'butterfly' && !s.walking;
    let pose = f.sit;
    let lift = s.h;
    if (o.kind === 'fish') {
      pose = f.walk[Math.floor(t * 10) % 2];
      const leap = t % 6;   // every so often it leaps right up out of the water
      lift += Math.sin(t * 2.5) * 2 + (leap > 4.9 ? Math.sin(((leap - 4.9) / 1.1) * Math.PI) * 14 : 0);
    } else if (s.walking) pose = f.walk[Math.floor(t * (o.kind === 'bird' ? 14 : o.kind === 'butterfly' ? 12 : 8)) % 2];
    else if (o.kind === 'pig' && Math.floor(t / 9) % 2) pose = f.rest;   // a doze in the mud
    if (o.kind === 'butterfly' && s.walking) lift += Math.sin(t * 5) * 4;
    drawShadow(ctx, s.x, s.y + 1, 8, 3, flies ? 0.18 : 0.28);
    const breathe = !s.walking && !flies && Math.sin(t * 3) > 0.6 ? 1 : 0;
    ctx.save();
    ctx.translate(Math.round(s.x), Math.round(s.y - lift));
    if (s.flip) ctx.scale(-1, 1);
    ctx.drawImage(pose.img, -pose.ax, -pose.ay - breathe);
    ctx.restore();
    if (o.kind === 'butterfly' && !settled && Math.floor(t * 6) % 2) {
      ctx.fillStyle = '#ffd0ff';
      ctx.fillRect(Math.round(s.x - (s.flip ? -8 : 8)), Math.round(s.y - lift - 2 + Math.sin(t * 9) * 3), 2, 2);
    }
    // a heart now and then from the pets you own
    const beat = t % 7;
    if (Profiles.ownsPet(o.kind) && beat > 3 && beat < 3.8) {
      const k = (beat - 3) / 0.8;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      HUD.text(ctx, '♥', Math.round(s.x), Math.round(s.y - lift - 24 - k * 10), { size: 7, align: 'center', color: '#ff7aa0' });
      ctx.restore();
    }
  },

  /** A pen's front fence, with its board on it: the pet's name, and its price (or that it's yours). */
  drawFront(ctx, lobby, o) {
    const img = this.fence(o.pen.fence, o.w);
    ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height + 2));
    const c = CONFIG.pets[o.kind];
    const name = c.name.toUpperCase();
    const [status, color] = Profiles.pet === o.kind ? ['WITH YOU', '#8cff9a'] : Profiles.ownsPet(o.kind) ? ['YOURS', '#ffb0c8'] : [`${c.cost}`, '#8ac8ff'];
    const gem = color === '#8ac8ff' ? Sprites.vault.gemIcon : null;
    ctx.font = uiFont(7);
    const w = Math.max(54, Math.ceil(ctx.measureText(name).width) + 14);
    const x = Math.round(o.x);
    const y = Math.round(o.y) - 22;
    const near = lobby.near && lobby.near.pet === o.kind;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 25);
    ctx.fillStyle = near ? '#ffd34a' : '#a07a24';
    ctx.fillRect(x - w / 2, y, w, 23);
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(x - w / 2 + 2, y + 2, w - 4, 19);
    ctx.fillStyle = '#4e301c';
    ctx.fillRect(x - w / 2 + 2, y + 2, w - 4, 2);
    HUD.text(ctx, name, x, y + 4, { size: 7, align: 'center', color: '#ffe9a8' });
    HUD.text(ctx, status, x + (gem ? 5 : 0), y + 13, { size: 6, align: 'center', color });
    if (gem) ctx.drawImage(gem, x - 18, y + 11, Math.round((gem.width * 9) / gem.height), 9);
  },

  fences: {},

  /** A fence front `w` px wide in one of the pens' styles (drawn once, then kept). */
  fence(style, w) {
    const key = `${style}${w}`;
    if (this.fences[key]) return this.fences[key];
    const h = style === 'cage' ? 92 : 26;
    const b = h - 2;   // the floor line
    const paint = {
      // turned balusters under a polished handrail
      rail: (p) => {
        for (let x = 8; x < w - 6; x += 9) { p.rect(x, b - 15, 3, 15, WOOD[3]); p.rect(x, b - 15, 1, 15, WOOD[4]); p.rect(x - 1, b - 9, 5, 3, WOOD[3]); }
        p.rect(1, b - 18, w - 2, 4, '#7a2a24'); p.rect(1, b - 18, w - 2, 1, '#c0604a');
        p.rect(1, b - 3, w - 2, 3, '#5a1e1a');
      },
      // pointed pales on two rails
      picket: (p) => {
        p.rect(1, b - 14, w - 2, 2, WOOD[2]); p.rect(1, b - 6, w - 2, 2, WOOD[2]);
        for (let x = 3; x < w - 5; x += 8) { p.rect(x, b - 17, 5, 17, '#b8a07a'); p.rect(x, b - 17, 1, 17, '#dcc8a0'); p.rect(x + 1, b - 19, 3, 2, '#b8a07a'); p.px(x + 2, b - 20, '#dcc8a0'); }
      },
      // rough split logs slotted through posts
      logs: (p) => {
        for (const y of [b - 17, b - 9]) { p.rect(1, y, w - 2, 5, WOOD[2]); p.rect(1, y, w - 2, 1, WOOD[4]); p.rect(1, y + 4, w - 2, 1, WOOD[1]); for (let x = 9; x < w; x += 23) p.rect(x, y + 2, 8, 1, WOOD[1]); }
        for (const x of [1, Math.round(w / 3) - 4, Math.round((w * 2) / 3) - 4, w - 9]) { p.rect(x, b - 21, 8, 21, WOOD[3]); p.rect(x, b - 21, 2, 21, WOOD[4]); p.rect(x, b - 21, 8, 2, '#c89a64'); }
      },
      // tall iron bars up to a gilded, scalloped crown
      cage: (p) => {
        for (let x = 8; x < w - 4; x += 10) { p.rect(x, 12, 1, b - 12, IRON[3]); p.rect(x - 1, 46, 3, 2, '#a07a24'); }
        for (const x of [1, w - 5]) { p.rect(x, 4, 4, b - 4, IRON[2]); p.rect(x, 4, 1, b - 4, IRON[4]); p.circle(x + 1, 3, 2, '#dcb44c'); }
        p.rect(1, 10, w - 2, 3, '#a07a24'); p.rect(1, 10, w - 2, 1, '#fbe796');
        for (let x = 13; x < w - 6; x += 20) { p.ellipse(x, 8, 5, 3, '#a07a24'); p.px(x - 2, 6, '#fbe796'); }
        p.rect(1, b - 4, w - 2, 4, IRON[2]); p.rect(1, b - 4, w - 2, 1, IRON[4]);
      },
      // a low wall of field stones
      stone: (p) => {
        p.rect(1, b - 13, w - 2, 13, '#4a3e36');
        for (let r = 0; r < 2; r++) for (let x = 2 - r * 7; x < w - 3; x += 15) {
          const l = Math.max(2, x);
          const n = Math.min(x + 13, w - 3) - l;
          if (n > 1) { p.round(l, b - 12 + r * 6, n, 5, (x + r) % 4 ? '#8e8272' : '#a09280', 1); p.rect(l + 1, b - 12 + r * 6, Math.max(1, n - 3), 1, '#c0b29a'); }
        }
        p.rect(1, b - 16, w - 2, 4, '#a8987e'); p.rect(1, b - 16, w - 2, 1, '#d0c2a8');
        for (let x = 22; x < w; x += 46) p.rect(x, b - 13, 7, 3, '#6a8a3a');
      },
      // woven hazel hurdles with ivy and little blooms creeping over
      wattle: (p) => {
        for (let r = 0; r < 4; r++) for (let x = 1; x < w - 3; x += 12) p.rect(x, b - 15 + r * 4, Math.min(11, w - 2 - x), 3, (x / 12 + r) % 2 < 1 ? '#a8824e' : '#7a5a34');
        for (let x = 4; x < w - 4; x += 24) { p.rect(x, b - 20, 4, 20, WOOD[2]); p.rect(x, b - 20, 1, 20, WOOD[4]); }
        for (let i = 0; i < w / 7; i++) {
          const x = 4 + ((i * 29) % (w - 10));
          const y = b - 17 + ((i * 5) % 9);
          p.circle(x, y, 2, i % 2 ? '#3e6a30' : '#527e3c');
          if (i % 4 === 0) p.rect(x, y - 1, 2, 2, ['#e08aff', '#ff8ab0', '#ffffff'][i % 3]);
        }
      },
    }[style];
    return (this.fences[key] = PixelArt.make(w, h, paint, OUTLINE, 'soft'));
  },

  /** Lights for the keep's night: the counter's candle, and a glimmer over the pond and the garden. */
  lights(T, t) {
    return [
      { x: 12 * T, y: 6.9 * T, r: 96 + Math.sin(t * 9) * 3, s: 0.85, rgb: '255, 190, 100' },
      { x: 5 * T, y: 11.9 * T, r: 90, s: 0.6, rgb: '110, 220, 240' },
      { x: 12 * T, y: 11.7 * T, r: 95 + Math.sin(t * 2) * 4, s: 0.7, rgb: '224, 150, 255' },
      { x: 19.8 * T, y: 11.9 * T, r: 80, s: 0.6, rgb: '255, 190, 100' },
    ];
  },
};

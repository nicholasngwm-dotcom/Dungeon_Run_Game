// Little living scenes for the special places: the blacksmith at his forge,
// the wishing well, the hero statue, the restaurant, the traders, the helper's
// camp. Each scene is a set of pieces placed around a spot (x, y) = where its
// keeper stands; Scenes.drawables returns them y-sorted like everything else.
// All animation is visual only (driven by time), so it never touches the
// shared multiplayer simulation.

/** Additive radial glow. rgb = 'r, g, b'. */
function drawGlow(ctx, x, y, r, rgb, a) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, ${a})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** A small flickering candle flame with its tip at (x, y). */
function drawFlame(ctx, x, y, t, seed = 0, big = false) {
  const f = Math.sin(t * 13 + seed) > 0 ? 1 : 0;
  const h = (big ? 5 : 3) + f;
  ctx.fillStyle = '#ff8a2a';
  ctx.fillRect(x - 1, y - h, big ? 3 : 2, h);
  ctx.fillStyle = '#fff2a0';
  ctx.fillRect(x, y - h + 2, 1, h - 2);
  drawGlow(ctx, x, y - 2, big ? 18 : 10, '255, 180, 80', 0.22);
}

/** Puffs of smoke or steam drifting up from (x, y). */
function drawPuffs(ctx, x, y, t, color, n = 3, rise = 26, size = 4) {
  for (let i = 0; i < n; i++) {
    const s = (t * 0.6 + i / n) % 1;
    ctx.fillStyle = `rgba(${color}, ${0.45 * (1 - s)})`;
    const r = Math.round(size * (0.6 + s));
    ctx.fillRect(Math.round(x + Math.sin(s * 5 + i * 2) * 4) - r, Math.round(y - s * rise) - r, r * 2, r * 2);
  }
}

/** Glints twinkling at fixed points (seeded), e.g. on gold or water. */
function drawGlints(ctx, pts, t) {
  for (let i = 0; i < pts.length; i++) {
    const [gx, gy] = pts[i];
    const k = (t * 1.3 + i * 0.37) % 1.6;
    if (k > 0.4) continue;
    const a = 1 - Math.abs(k - 0.2) / 0.2;
    ctx.fillStyle = `rgba(255, 250, 220, ${a})`;
    ctx.fillRect(gx, gy - 1, 1, 3);
    ctx.fillRect(gx - 1, gy, 3, 1);
  }
}

/** A keeper going about their business (see NpcAnim), with a soft shadow. after(ctx, pose): what goes with it. */
function npcPiece(name, x, y, t, opts = {}, after = null) {
  return {
    y,
    draw: (ctx) => {
      drawShadow(ctx, x, y + 9, 13, 5);
      const pose = NpcAnim.draw(ctx, name, x, y, t, opts);
      if (after) after(ctx, pose);
    },
  };
}

function propPiece(name, x, y, flip = false, extra = null) {
  return {
    y,
    draw: (ctx) => {
      const pr = Sprites.props[name];
      drawShadow(ctx, x, y, Math.max(6, pr.img.width * 0.4), 4, 0.3);
      drawProp(ctx, name, x, y, flip);
      if (extra) extra(ctx);
    },
  };
}

/** A toothed gear turned to `angle`. */
function drawGear(ctx, cx, cy, r, teeth, angle, color, dark) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  for (let i = 0; i < teeth; i++) {
    ctx.rotate(TAU / teeth);
    ctx.fillRect(-1.5, -r - 2, 3, 4);
  }
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.35, 0, TAU);
  ctx.fill();
  ctx.fillRect(-r * 0.75, -0.5, r * 1.5, 1);
  ctx.restore();
}

/** A jagged electric arc from (x0, y0) to (x1, y1). */
function drawArc(ctx, x0, y0, x1, y1, seed) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(150, 220, 255, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  const n = 6;
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const j = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const off = ((j - Math.floor(j)) - 0.5) * 10;
    ctx.lineTo(x0 + (x1 - x0) * k + off, y0 + (y1 - y0) * k + off * 0.6);
  }
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

const Scenes = {
  /** Pieces for a scene of `kind` around (x, y) at time t. extra: what the scene shows (the helper camp's hireling). */
  drawables(kind, x, y, t, extra) {
    const fn = this[kind];
    return fn ? fn.call(this, Math.round(x), Math.round(y), t, extra) : [];
  },

  /**
   * The lobby's tech workshop: a tinkerer welds a glowing gadget at the bench
   * among a crackling tesla coil, spinning gears, a blinking console, a steaming
   * boiler and a half-built robot.
   */
  workshop(x, y, t) {
    const cycle = t % 6;
    const idling = NpcAnim.pose('tinkerer', x, y, t);
    const welding = cycle < 3 && idling.anim !== 'wave';   // (the torch goes down to say hello)
    const flash = welding && Math.sin(t * 40) > 0.2;
    const tx = x - 58;   // tesla coil
    const bx = x + 104;  // boiler
    const cx = x + 80;   // console
    const rx = x - 92;   // robot
    return [
      propPiece('gearPanel', x - 24, y - 46, false, (ctx) => {
        const a = t * 1.4;
        drawGear(ctx, x - 36, y - 66, 9, 10, a, '#a8aebc', '#363a46');
        drawGear(ctx, x - 21, y - 58, 6, 7, -a * 1.5 + 0.2, '#d4ac4c', '#5a3c10');
        drawGear(ctx, x - 10, y - 70, 5, 6, a * 1.8, '#c87a3a', '#4a2a10');
      }),
      propPiece('toolBoard', x + 30, y - 48),
      propPiece('robot', rx, y + 2, false, (ctx) => {
        const on = 0.5 + Math.sin(t * 2) * 0.5;
        ctx.fillStyle = `rgba(255, ${Math.round(80 + on * 120)}, 80, ${0.4 + on * 0.6})`;
        ctx.fillRect(rx - 4, y - 34, 8, 3);
        drawGlow(ctx, rx, y - 32, 10, '255, 140, 80', on * 0.3);
      }),
      propPiece('teslaCoil', tx, y - 6, false, (ctx) => {
        const top = { x: tx, y: y - 57 };
        drawGlow(ctx, top.x, top.y, 26, '140, 210, 255', 0.25 + Math.sin(t * 7) * 0.08);
        // a few arcs crackling off the top, changing every few frames
        const s = Math.floor(t * 14);
        for (let i = 0; i < 3; i++) {
          const ang = ((s * 7 + i * 13) % 20) / 20 * TAU;
          const len = 12 + ((s + i * 5) % 7) * 2;
          drawArc(ctx, top.x, top.y, top.x + Math.cos(ang) * len, top.y + Math.sin(ang) * len * 0.7, s + i);
        }
      }),
      propPiece('boiler', bx, y - 10, false, (ctx) => {
        // gauge needle twitching near the red
        const g = -0.6 + Math.sin(t * 3) * 0.3 + Math.sin(t * 17) * 0.06;
        ctx.strokeStyle = '#e04545';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx + 5, y - 38);
        ctx.lineTo(bx + 5 + Math.cos(g - Math.PI / 2) * 3, y - 38 + Math.sin(g - Math.PI / 2) * 3);
        ctx.stroke();
        drawPuffs(ctx, bx + 15, y - 60, t, '230, 230, 240', 3, 26, 3);
      }),
      propPiece('console', cx, y + 10, false, (ctx) => {
        // scrolling green readout and blinking lights
        ctx.fillStyle = '#6cff9a';
        for (let i = 0; i < 4; i++) {
          const w = 4 + ((Math.floor(t * 3) + i * 3) % 5) * 4;
          ctx.fillRect(cx - 12, y - 22 + i * 3, w, 1);
        }
        if (Math.floor(t * 2) % 2) ctx.fillRect(cx - 12 + ((Math.floor(t * 3) * 4) % 20), y - 22 + 12, 2, 1);
        drawGlow(ctx, cx, y - 16, 18, '100, 255, 160', 0.12);
        for (let i = 0; i < 3; i++) {
          const on = Math.floor(t * 3 + i * 1.7) % 3 === 0;
          ctx.fillStyle = on ? ['#ff6a6a', '#ffd34a', '#6cff7a'][i] : '#2a2a34';
          ctx.fillRect(cx - 10 + i * 6, y - 31 + 34, 2, 2);
        }
      }),
      {
        y,
        draw: (ctx) => {
          const frames = Sprites.npcs.tinkerer;
          const f = welding ? frames.work[Math.floor(t * 12) % frames.work.length]
            : idling.anim === 'wave' ? idling : cycle < 3 ? frames.idle[0]
              : cycle < 5 ? frames.think[Math.floor((cycle - 3) * 8) % frames.think.length] : frames.idle[Math.floor((cycle - 5) * CUTE.fps.idle) % frames.idle.length];
          drawShadow(ctx, x, y + 9, 13, 5);
          drawSprite(ctx, f.img, x, y, HERO_ANCHOR.x, HERO_ANCHOR.y, f === idling && idling.flip);
        },
      },
      propPiece('workbench', x + 34, y + 8, false, (ctx) => {
        // the gadget on the bench: a glowing core, brighter while being welded
        const gx = x + 26;
        const gy = y - 18;
        ctx.fillStyle = '#545a6a';
        ctx.fillRect(gx - 5, gy - 4, 10, 6);
        ctx.fillStyle = flash ? '#ffffff' : '#6ae0ff';
        ctx.fillRect(gx - 2, gy - 3, 4, 3);
        drawGlow(ctx, gx, gy - 2, flash ? 34 : 14, flash ? '200, 240, 255' : '100, 220, 255', flash ? 0.6 : 0.22);
        if (welding) {
          for (let i = 0; i < 7; i++) {
            const k = ((t * 3 + i * 0.37) % 1);
            const a = -Math.PI / 2 + Math.sin(i * 4.1 + Math.floor(t * 9)) * 1.3;
            ctx.fillStyle = i % 2 ? '#ffffff' : '#9ae6ff';
            ctx.fillRect(Math.round(gx + Math.cos(a) * k * 18), Math.round(gy - 2 + Math.sin(a) * k * 14 + k * k * 12), 1, 1);
          }
        }
      }),
    ];
  },

  /** The blacksmith hammers a glowing bar on the anvil beside a roaring forge. */
  blacksmith(x, y, t) {
    // five blows, then he wipes his brow; and he puts the hammer down to greet whoever walks in
    const beat = (t * 0.9) % 6.8;
    const cycle = beat % 1;
    const hello = NpcAnim.pose('blacksmith', x, y, t);
    const greeting = hello.anim === 'wave';
    const working = beat < 5 && !greeting;
    const smith = Sprites.npcs.blacksmith;
    // raise slowly, swing fast, hold on the strike, rest a moment
    const frame = greeting ? hello
      : working ? smith.work[cycle < 0.16 ? 0 : cycle < 0.3 ? 1 : cycle < 0.43 ? 2 : cycle < 0.5 ? 3 : cycle < 0.72 ? 4 : 5]
        : smith.wipe[Math.min(smith.wipe.length - 1, Math.floor(((beat - 5) / 1.8) * smith.wipe.length))];
    const strike = working && cycle >= 0.5 && cycle < 0.62;
    const blow = working && cycle >= 0.5 ? 1 - (cycle - 0.5) / 0.5 : 0;   // the fire leaps with each blow
    const ax = x + 22;
    const ay = y + 5;
    const forgeX = x - 36;
    const forgeY = y - 18;
    return [
      propPiece('forge', forgeX, forgeY, false, (ctx) => {
        // fire in the hearth, flickering, with smoke out of the chimney
        const fl = 0.75 + Math.sin(t * 9) * 0.12 + Math.sin(t * 23) * 0.06 + blow * 0.25;
        drawGlow(ctx, forgeX, forgeY - 19, 40 * fl, '255, 140, 50', 0.35);
        for (let i = 0; i < 6; i++) {
          const h = 3 + Math.round((Math.sin(t * 11 + i * 1.9) + 1) * 2.5 + blow * 2);
          ctx.fillStyle = i % 2 ? '#ff6a1e' : '#ffb02e';
          ctx.fillRect(forgeX - 8 + i * 3, forgeY - 13 - h, 3, h);
        }
        ctx.fillStyle = '#fff2a0';
        ctx.fillRect(forgeX - 3, forgeY - 16, 5, 2);
        drawPuffs(ctx, forgeX, forgeY - 58, t, '90, 84, 96', 4, 34, 4);
      }),
      propPiece('weaponRack', x + 52, y - 14),
      propPiece('grindstone', x - 62, y + 10, false, (ctx) => {
        // sparks off the turning wheel now and then
        if ((t * 0.7) % 1 < 0.4) {
          for (let i = 0; i < 4; i++) {
            const k = (t * 3 + i * 0.27) % 1;
            ctx.fillStyle = i % 2 ? '#ffd34a' : '#fff6c0';
            ctx.fillRect(Math.round(x - 56 + k * 12), Math.round(y - 12 - k * 8 + k * k * 14), 1, 1);
          }
        }
      }),
      propPiece('barrel', x + 46, y + 14, false, (ctx) => {
        if ((t * 0.9) % 1 < 0.3) drawPuffs(ctx, x + 46, y - 10, t * 2, '230, 230, 240', 2, 16, 2);
      }),
      // a table of finished work: four enhancements glowing in their rarities' colours
      propPiece('table', x - 4, y + 46, false, (ctx) => {
        const cols = ['90, 168, 255', '180, 90, 255', '255, 211, 74', '255, 58, 74'];
        cols.forEach((rgb, i) => {
          const gx = x - 22 + i * 12;
          const gy = y + 25 + Math.round(Math.sin(t * 2.2 + i * 1.5) * 1.5);
          const pulse = 0.25 + Math.sin(t * 3 + i * 1.3) * 0.1 + (i === 3 ? Math.sin(t * 9) * 0.08 : 0);
          drawGlow(ctx, gx, gy, i === 3 ? 14 : 10, rgb, pulse);
          const img = Sprites.forge?.[['stone', 'quiver', 'gemstone', 'tome'][i]];
          if (img) ctx.drawImage(img, gx - 6, gy - 8, 12, 12);
        });
        drawGlints(ctx, [[x + 14, y + 22], [x - 22, y + 24]], t);
      }),
      // embers drifting up off the hearth (looks only)
      {
        y: y - 200,
        draw: (ctx) => {
          for (let i = 0; i < 6; i++) {
            const k = (t * 0.35 + i / 6) % 1;
            const ex = forgeX + Math.sin(i * 2.3 + t) * 10 + k * 14;
            const ey = forgeY - 30 - k * 60;
            ctx.fillStyle = `rgba(255, ${Math.round(200 - k * 120)}, 80, ${1 - k})`;
            ctx.fillRect(Math.round(ex), Math.round(ey), 1, 1);
          }
        },
      },
      {
        y,
        draw: (ctx) => {
          drawShadow(ctx, x, y + 9, 15, 5);
          drawSprite(ctx, frame.img, x, y, HERO_ANCHOR.x, HERO_ANCHOR.y, greeting && hello.flip);
        },
      },
      propPiece('anvil', ax, ay, false, (ctx) => {
        // the hot bar on the anvil, cooling between strikes
        const heat = 0.6 + 0.4 * Math.sin(t * 3);
        ctx.fillStyle = heat > 0.7 ? '#ffd060' : '#ff8a2a';
        ctx.fillRect(ax - 2, ay - 21, 9, 2);
        ctx.fillStyle = '#fff2c0';
        ctx.fillRect(ax + 1, ay - 21, 3, 1);
        drawGlow(ctx, ax + 2, ay - 20, 14, '255, 150, 60', 0.25);
        if (strike) {
          const k = (cycle - 0.5) / 0.12;
          drawGlow(ctx, ax + 3, ay - 22, 26, '255, 210, 120', 0.5 * (1 - k));
          for (let i = 0; i < 9; i++) {
            const a = -Math.PI / 2 + (i - 4) * 0.33 + Math.sin(i * 7.1) * 0.2;
            const d = 4 + k * (14 + (i % 3) * 6);
            ctx.fillStyle = i % 3 ? '#ffd34a' : '#fff6c0';
            ctx.fillRect(Math.round(ax + 3 + Math.cos(a) * d), Math.round(ay - 22 + Math.sin(a) * d + k * k * 10), 1 + (i % 2), 1);
          }
        }
      }),
    ];
  },

  /** A stone well with glinting water, flowers and a bench. */
  wishingWell(x, y, t) {
    return [
      propPiece('well', x, y + 6, false, (ctx) => {
        const s = Math.sin(t * 2) * 2;
        ctx.fillStyle = 'rgba(140, 200, 255, 0.5)';
        ctx.fillRect(x - 10 + Math.round(s), y - 15, 6, 1);
        ctx.fillRect(x + 4 - Math.round(s), y - 13, 4, 1);
        drawGlints(ctx, [[x - 6, y - 16], [x + 8, y - 14], [x + 1, y - 17]], t);
        drawGlow(ctx, x, y - 16, 26, '120, 200, 255', 0.12 + Math.sin(t * 2.4) * 0.04);
        // a coin falls in now and then
        const c = (t * 0.35) % 1;
        if (c < 0.25) {
          ctx.fillStyle = '#ffd34a';
          ctx.fillRect(x - 1 + Math.round(c * 8), Math.round(y - 52 + c * c * 600), 2, 2);
        }
      }),
      propPiece('flowers', x - 32, y + 10),
      propPiece('flowers', x + 34, y + 8, true),
      propPiece('bench', x, y + 40),
    ];
  },

  /** A stone hero on a pedestal between two candelabras. */
  heroStatue(x, y, t, id) {
    const ids = Object.keys(CONFIG.classes);
    const heroId = id || ids[Math.floor(x / 97 + y / 61) % ids.length];
    if (!this.stoneCache) this.stoneCache = {};
    if (!this.stoneCache[heroId]) this.stoneCache[heroId] = stoneify(Sprites.heroes[heroId].idle[0].img);
    const img = this.stoneCache[heroId];
    return [
      propPiece('pedestal', x, y + 8, false, (ctx) => {
        drawSprite(ctx, img, x, y - 10, HERO_ANCHOR.x, HERO_ANCHOR.y);
        drawGlow(ctx, x, y - 30, 30, '255, 230, 160', 0.1 + Math.sin(t * 1.5) * 0.04);
      }),
      ...[-34, 34].map((dx) => propPiece('candelabra', x + dx, y + 10, false, (ctx) => {
        for (const cx of [-7, -1, 5]) drawFlame(ctx, x + dx + cx + 1, y - 17, t, cx + dx);
      })),
      propPiece('flowers', x - 14, y + 18),
      propPiece('flowers', x + 14, y + 18, true),
    ];
  },

  /** The 5-star restaurant: the chef by a bubbling pot, laid tables with stools. */
  restaurant5(x, y, t) {
    const pieces = [
      npcPiece('chef', x, y, t, { turn: false }, (ctx, pose) => {
        // that's the one: a heart for his own cooking
        if (pose.anim !== 'taste' || pose.i < 7) return;
        ctx.save();
        ctx.globalAlpha = 1 - (pose.i - 7) / 7;
        HUD.text(ctx, '♥', x + 16, y - 48 - (pose.i - 7) * 2, { size: 7, align: 'center', color: '#ff7aa0' });
        ctx.restore();
      }),
      // the laid tables: the roast steaming, the candle lit
      ...[-60, 60].map((dx) => propPiece('table', x + dx, y + 44, false, (ctx) => {
        drawPuffs(ctx, x + dx, y + 16, t + dx, '240, 240, 240', 2, 14, 1);
        drawFlame(ctx, x + dx + 5, y + 16, t, dx);
      })),
      propPiece('stewPot', x + 26, y + 6, false, (ctx) => {
        drawPuffs(ctx, x + 26, y - 18, t, '240, 240, 240', 3, 22, 3);
        drawGlow(ctx, x + 26, y + 4, 16, '255, 140, 50', 0.25 + Math.sin(t * 8) * 0.05);
      }),
    ];
    for (const [dx, dy] of [[-82, 50], [-38, 50], [38, 50], [82, 50]]) pieces.push(propPiece('stool', x + dx, y + dy));
    // floating stars over the kitchen
    pieces.push({
      y: y - 200,
      draw: (ctx) => {
        for (let i = 0; i < 5; i++) {
          const sy = y - 96 + Math.round(Math.sin(t * 3 + i * 0.8) * 1.5);
          HUD.text(ctx, '*', x - 20 + i * 10, sy, { size: 8, align: 'center', color: '#ffd34a' });
        }
      },
    });
    return pieces;
  },

  /** The mount trader in his paddock: fences, a pony grazing by the trough, hay, a saddle on the rail. */
  mountTrader(x, y, t) {
    return [
      propPiece('fence', x - 60, y - 30),
      propPiece('fence', x - 30, y - 30, false, (ctx) => {
        // a saddle thrown over the rail, a horseshoe hung beside it
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(x - 37, y - 47, 14, 8);
        ctx.fillStyle = '#7d532f';
        ctx.fillRect(x - 36, y - 46, 12, 6);
        ctx.fillStyle = '#9c6c3e';
        ctx.fillRect(x - 36, y - 46, 12, 1);
        ctx.fillStyle = '#8a2a24';
        ctx.fillRect(x - 34, y - 41, 8, 3);
        ctx.fillStyle = '#adb2c0';
        ctx.fillRect(x - 18, y - 48, 4, 1);
        ctx.fillRect(x - 18, y - 48, 1, 4);
        ctx.fillRect(x - 15, y - 48, 1, 4);
      }),
      propPiece('fence', x + 16, y - 30),
      propPiece('fence', x + 46, y - 30),
      npcPiece('mountTrader', x, y, t),   // (Dusty)
      {
        y: y + 2,
        draw: (ctx) => {
          // the pony swishes its tail and flicks an ear, and gets its head down for a mouthful of hay
          const pony = Sprites.npcs.pony;
          const list = t % 11 < 6 ? pony.stand : pony.graze;
          drawShadow(ctx, x + 52, y + 9, 26, 6);
          drawSprite(ctx, list[Math.floor(t * 8) % list.length].img, x + 52, y + 9, 40, 58, true);
        },
      },
      propPiece('hayBale', x - 42, y + 8, false, (ctx) => {
        // stray wisps of hay lifting on the breeze
        for (let i = 0; i < 3; i++) {
          const k = (t * 0.3 + i / 3) % 1;
          ctx.fillStyle = `rgba(230, 200, 110, ${1 - k})`;
          ctx.fillRect(Math.round(x - 42 + Math.sin(k * 6 + i) * 10 + k * 20), Math.round(y - 14 - k * 20), 2, 1);
        }
      }),
      propPiece('hayBale', x - 66, y + 20),
      propPiece('trough', x + 50, y + 34, false, (ctx) => drawGlints(ctx, [[x + 42, y + 22], [x + 56, y + 23]], t)),
      propPiece('sacks', x + 84, y + 14),
      // a butterfly flitting about the paddock
      {
        y: y + 300,
        draw: (ctx) => {
          const bx = Math.round(x - 10 + Math.sin(t * 0.7) * 50);
          const by = Math.round(y - 40 + Math.sin(t * 1.3) * 14);
          const flap = Math.floor(t * 10) % 2;
          ctx.fillStyle = '#ffb0d8';
          ctx.fillRect(bx - 2, by - flap, 2, 2 + flap);
          ctx.fillRect(bx + 1, by - flap, 2, 2 + flap);
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(bx, by, 1, 2);
        },
      },
    ];
  },

  /**
   * The dark trader on a rune-scorched rug: a cauldron of something purple, candles and skulls,
   * a chest of ill-gotten goods, and wisps of soul drifting round him.
   */
  darkTrader(x, y, t) {
    return [
      {
        y: y - 1000,
        draw: (ctx) => {
          drawProp(ctx, 'rugRound', x, y + 22);
          // a ring of runes burned round the rug, pulsing violet
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const pulse = 0.45 + Math.sin(t * 2) * 0.2;
          PFX.ring(ctx, x, y + 14, 58, 22, `rgba(180, 90, 255, ${pulse})`, 2, { dash: [3, 4], spin: t * 0.4 });
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU + t * 0.4;
            ctx.fillStyle = `rgba(224, 192, 255, ${pulse})`;
            ctx.fillRect(Math.round(x + Math.cos(a) * 58) - 1, Math.round(y + 14 + Math.sin(a) * 22) - 2, 2, 4);
          }
          ctx.restore();
        },
      },
      npcPiece('darkTrader', x, y, t),
      propPiece('cauldron', x + 32, y + 8, false, (ctx) => {
        drawGlow(ctx, x + 32, y - 14, 30, '170, 90, 255', 0.25 + Math.sin(t * 4) * 0.08);
        for (let i = 0; i < 3; i++) {
          const s = (t * 0.9 + i / 3) % 1;
          ctx.fillStyle = `rgba(200, 140, 255, ${1 - s})`;
          ctx.fillRect(x + 26 + i * 5, Math.round(y - 15 - s * 14), 2, 2);
        }
      }),
      propPiece('skullPile', x - 30, y + 12),
      propPiece('chest', x + 58, y - 6, true, (ctx) => drawGlow(ctx, x + 58, y - 14, 18, '180, 90, 255', 0.18 + Math.sin(t * 3) * 0.06)),
      propPiece('candelabra', x - 44, y - 4, false, (ctx) => {
        for (const cx of [-7, -1, 5]) drawFlame(ctx, x - 44 + cx + 1, y - 31, t, cx);
      }),
      propPiece('candelabra', x + 76, y + 18, false, (ctx) => {
        for (const cx of [-7, -1, 5]) drawFlame(ctx, x + 76 + cx + 1, y - 9, t, cx + 3);
      }),
      // souls circling him (looks only)
      {
        y: y + 200,
        draw: (ctx) => {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 3; i++) {
            const a = t * 0.9 + (i * TAU) / 3;
            const sx = x + Math.cos(a) * 30;
            const sy = y - 30 + Math.sin(a) * 10 + Math.sin(t * 3 + i) * 3;
            PFX.glow(ctx, sx, sy, 7, '200, 160, 255', 0.6);
            ctx.fillStyle = '#e0c8ff';
            ctx.fillRect(Math.round(sx), Math.round(sy), 1, 2);
          }
          ctx.restore();
        },
      },
    ];
  },

  /**
   * The friendly trader's shop: Wren behind a long wooden counter, a tall shelf of wares (bottles, jars,
   * books, a crate) on the wall behind him, a TRADE sign and a sleepy cat. His three stands sit out in
   * front of the counter (DungeonRun: 'tradeStand' props).
   */
  friendlyTrader(x, y, t) {
    const cat = Sprites.props.catSit_ginger ? 'catSit_ginger' : null;
    const W = 168;
    const pieces = [
      // the shelf behind him
      {
        y: y - 30,
        draw: (ctx) => {
          const sx = x - W / 2;
          const top = y - 58;
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(sx - 1, top - 1, W + 2, 50);
          ctx.fillStyle = '#3b2416';
          ctx.fillRect(sx, top, W, 48);
          for (const row of [0, 1]) {
            const ry = top + 4 + row * 22;
            ctx.fillStyle = '#22150e';
            ctx.fillRect(sx + 3, ry, W - 6, 17);
            ctx.fillStyle = '#7d532f';
            ctx.fillRect(sx + 2, ry + 17, W - 4, 3);
            ctx.fillStyle = '#9c6c3e';
            ctx.fillRect(sx + 2, ry + 17, W - 4, 1);
            // wares along it: bottles, jars and books in a seeded jumble
            for (let i = 0; i < 15; i++) {
              const k = (i * 7 + row * 5) % 6;
              const wx = sx + 7 + i * 10.5;
              const cols = ['#e84a4a', '#6cff7a', '#8ab8ff', '#ffd34a', '#c08aff', '#ff9a3a'];
              ctx.fillStyle = OUTLINE;
              if (k < 3) {           // a bottle
                ctx.fillRect(wx - 1, ry + 5, 6, 12);
                ctx.fillStyle = cols[(i + row) % 6];
                ctx.fillRect(wx, ry + 8, 4, 8);
                ctx.fillStyle = '#e8dcc0';
                ctx.fillRect(wx + 1, ry + 6, 2, 2);
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(wx, ry + 9, 1, 2);
              } else if (k < 5) {    // a book standing up
                ctx.fillRect(wx - 1, ry + 3, 6, 14);
                ctx.fillStyle = cols[(i * 3 + row) % 6];
                ctx.fillRect(wx, ry + 4, 4, 13);
                ctx.fillStyle = '#d4ac4c';
                ctx.fillRect(wx, ry + 7, 4, 1);
              } else {               // a fat jar
                ctx.fillRect(wx - 2, ry + 8, 8, 9);
                ctx.fillStyle = '#c8b898';
                ctx.fillRect(wx - 1, ry + 9, 6, 7);
                ctx.fillStyle = '#7d532f';
                ctx.fillRect(wx - 1, ry + 9, 6, 2);
              }
            }
          }
          drawGlints(ctx, [[sx + 30, top + 12], [sx + 100, top + 34], [sx + 140, top + 10]], t);
          // a string of pennants along the top, fluttering one after another
          for (let i = 0; i < 14; i++) {
            const px = Math.round(sx + 6 + i * 12);
            const py = Math.round(top - 1 + Math.sin(((i % 7) / 7) * Math.PI) * 4);
            const lean = Math.round(Math.sin(t * 3 - i * 0.7) * 1.4);
            ctx.fillStyle = ['#e84a4a', '#ffd34a', '#4aa0a4', '#f4ead7'][i % 4];
            for (let r = 0; r < 6; r++) ctx.fillRect(px + (r >> 1) + Math.round((lean * r) / 5), py + r, 7 - (r >> 1) * 2, 1);
          }
          for (const dx of [-70, 70]) Stalls.lantern(ctx, x + dx, top + 6, t + dx, '255, 200, 100');
        },
      },
      npcPiece('wren', x, y, t),
      // the counter in front of him, coins and a scale on it
      {
        y: y + 18,
        draw: (ctx) => {
          const cx = x - W / 2 + 6;
          const cw = W - 12;
          const ty = y + 2;
          drawShadow(ctx, x, y + 20, cw * 0.5, 5, 0.3);
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(cx - 1, ty - 1, cw + 2, 21);
          ctx.fillStyle = '#5b3922';
          ctx.fillRect(cx, ty, cw, 19);
          ctx.fillStyle = '#9c6c3e';
          ctx.fillRect(cx, ty, cw, 5);
          ctx.fillStyle = '#c8925a';
          ctx.fillRect(cx, ty, cw, 1);
          ctx.fillStyle = '#4a7a44';
          ctx.fillRect(cx + 4, ty + 8, cw - 8, 8);   // a green cloth hung down its front
          ctx.fillStyle = '#d4ac4c';
          for (let i = 0; i < 9; i++) ctx.fillRect(cx + 8 + i * 17, ty + 15, 5, 1);
          ctx.fillStyle = '#ffd34a';
          for (const [dx, dy] of [[-40, -2], [-36, -1], [-38, -4], [44, -2]]) ctx.fillRect(x + dx, ty + dy, 3, 2);
          // a little brass scale
          const tip = Math.round(Math.sin(t * 1.6) * 1.5);
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(x + 24, ty - 12, 1, 12);
          ctx.fillRect(x + 17, ty - 12 + tip, 15, 1);
          ctx.fillStyle = '#d4ac4c';
          ctx.fillRect(x + 16, ty - 10 + tip, 5, 2);
          ctx.fillRect(x + 28, ty - 10 - tip, 5, 2);
          drawGlints(ctx, [[x - 37, ty - 2], [x + 30, ty - 9]], t);
        },
      },
      propPiece('crate', x - W / 2 - 12, y + 18),
      propPiece('sacks', x + W / 2 + 14, y + 16),
      propPiece('bannerGreen', x - 74 - 30, y - 20),
      // a "TRADE" sign on a post
      {
        y: y - 6,
        draw: (ctx) => {
          const sx = x + W / 2 + 22;
          const sy = y - 6;
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(sx - 1, sy - 22, 4, 24);
          ctx.fillStyle = '#7d532f';
          ctx.fillRect(sx, sy - 21, 2, 22);
          ctx.save();   // the board rocks on its nail
          ctx.translate(sx + 1, sy - 30);
          ctx.rotate(Math.sin(t * 1.5) * 0.05);
          ctx.translate(-sx - 1, 30 - sy);
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(sx - 15, sy - 32, 32, 12);
          ctx.fillStyle = '#c8925a';
          ctx.fillRect(sx - 14, sy - 31, 30, 10);
          ctx.fillStyle = '#e0b07a';
          ctx.fillRect(sx - 14, sy - 31, 30, 1);
          HUD.text(ctx, 'TRADE', sx + 1, sy - 29, { size: 5, align: 'center', color: '#3a2416', shadow: false });
          ctx.restore();
        },
      },
    ];
    if (cat) pieces.push(propPiece(cat, x - 56, y + 2, Math.sin(t * 0.2) > 0));
    return pieces;
  },

  /**
   * The helper's camp: a tent, a weapon rack and a cosy fire, and the hireling themselves standing in the
   * middle of it, weapon in hand: the one you talk to and hire (the priest with his two acolytes either
   * side). extra: { hire: 'knight' | 'archer' | 'priest', hired: true once this screen's hero hired them,
   * and then the camp stands empty for them).
   */
  helper(x, y, t, extra = {}) {
    const pieces = [];
    const kind = extra.hire;
    if (kind && !extra.hired) {
      const name = `hired${kind[0].toUpperCase()}${kind.slice(1)}`;
      pieces.push({
        y,
        draw: (ctx) => {
          drawShadow(ctx, x, y + 9, 13, 5);
          const W = Sprites.weapons;
          // the weapon goes with the hand: raised in a salute (or a blessing) now and then, and to greet you
          const f = NpcAnim.pose(name, x, y, t, { turn: false });
          const body = () => drawSprite(ctx, f.img, x, y, HERO_ANCHOR.x, HERO_ANCHOR.y);
          const hand = (dx, dy, rest) => [f.arm ? x + f.arm[0] - HERO_ANCHOR.x : x + dx, f.arm ? y + f.arm[1] + f.b - HERO_ANCHOR.y : y + dy, f.ang ?? rest];
          const weapon = (w, dx, dy, rest) => { const [hx, hy, a] = hand(dx, dy, rest); drawRotated(ctx, w.img, hx, hy, w.pivotX, w.pivotY, a, false); return [hx, hy]; };
          if (kind === 'knight') {
            // shield on the off arm, sword resting point-down at his side
            drawRotated(ctx, W.heaterShield.img, x - 7, y - 10, W.heaterShield.pivotX, W.heaterShield.pivotY, 0, false);
            body();
            const [hx, hy] = weapon(W.sword, 9, -12, 1.3);
            if (f.anim === 'wave' && f.i > 4 && f.i < 11) PFX.star(ctx, hx, hy - 26 + f.i, 3 + (f.i % 2) * 2, '#cfe8ff');   // light running up the blade
          } else if (kind === 'archer') {
            body();
            weapon(W.bow, 9, -14, 0.25);
          } else {
            body();
            const [hx, hy] = weapon(W.crosier, 9, -10, -Math.PI / 2 + 0.15);
            const bless = f.anim === 'wave' ? 1 : 0;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            PFX.glow(ctx, hx, hy - 36, 14 + bless * 10, '255, 230, 128', 0.3 + bless * 0.3 + Math.sin(t * 2) * 0.1);
            for (let i = 0; i < bless * 6; i++) {   // motes of light falling from it
              const k = (t * 0.9 + i / 6) % 1;
              ctx.fillStyle = `rgba(255, 240, 170, ${1 - k})`;
              ctx.fillRect(Math.round(hx + Math.sin(i * 2.4 + k * 3) * 14), Math.round(hy - 36 + k * 34), 1, 2);
            }
            ctx.restore();
          }
        },
      });
      if (kind === 'priest') {
        // his two acolytes, one either side of him, staffs up
        for (const dx of [-26, 26]) {
          pieces.push({
            y: y + 6,
            draw: (ctx) => {
              const f = Sprites.npcs.acolyte.idle;
              const ax = x + dx;
              const ay = y + 6;
              drawShadow(ctx, ax, ay + 8, 9, 3);
              ctx.save();
              ctx.translate(ax, ay);
              ctx.scale(dx < 0 ? 0.82 : -0.82, 0.82);
              drawSprite(ctx, f[Math.floor((t + dx + 50) * CUTE.fps.idle) % f.length].img, 0, 0, HERO_ANCHOR.x, HERO_ANCHOR.y);
              ctx.restore();
              const st = Sprites.weapons.acolyteStaff;
              const s = dx < 0 ? 1 : -1;
              drawRotated(ctx, st.img, ax + s * 6, ay - 12, st.pivotX, st.pivotY, -Math.PI / 2 + s * 0.2, false);
            },
          });
        }
      }
    }
    pieces.push(propPiece('weaponRack', x - 86, y - 12));
    pieces.push(propPiece('bench', x + 14, y + 44));
    return pieces.concat([
      propPiece('tent', x - 52, y - 10),
      {
        y: y + 12,
        draw: (ctx) => {
          const fx = x + 36;
          const fy = y + 14;
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU;
            ctx.fillStyle = i % 2 ? '#5c586c' : '#78738a';
            ctx.fillRect(Math.round(fx + Math.cos(a) * 10) - 3, Math.round(fy + Math.sin(a) * 4) - 2, 6, 4);
          }
          ctx.fillStyle = '#5b3922'; ctx.fillRect(fx - 8, fy - 3, 16, 3);
          for (let i = 0; i < 4; i++) {
            const h = 7 + Math.sin(t * 10 + i * 1.7) * 3;
            ctx.fillStyle = i % 2 ? '#ff5a1e' : '#ffb02e';
            ctx.fillRect(fx - 5 + i * 3, fy - 3 - h, 3, h);
          }
          drawGlow(ctx, fx, fy - 6, 40, '255, 170, 70', 0.25 + Math.sin(t * 9) * 0.04);
          drawPuffs(ctx, fx, fy - 14, t, '120, 114, 126', 3, 24, 3);
          // a pot of stew hanging over it on a little tripod
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(fx - 9, fy - 22, 1, 20);
          ctx.fillRect(fx + 8, fy - 22, 1, 20);
          ctx.fillRect(fx - 9, fy - 22, 18, 1);
          ctx.fillRect(fx - 5, fy - 19, 11, 7);
          ctx.fillStyle = '#545a6a';
          ctx.fillRect(fx - 4, fy - 18, 9, 5);
          ctx.fillStyle = '#c8925a';
          ctx.fillRect(fx - 4, fy - 18, 9, 1);
        },
      },
    ]);
  },
};

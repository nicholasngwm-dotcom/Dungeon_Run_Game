// The Robot Factory's set dressing (see FloorDecor): warning lamps on posts, their red beacons turning;
// control panels and deactivated robots against the walls; heaps of scrap, spare gears and coils of cable;
// and steam vents in the floor, puffing now and then. In B0MB3R's bay, a ring of warning lamps round the
// target painted on its floor (see FactoryTiles.target). The lamps have small solid bases (DECOR_POSTS);
// the rest is walkable. All the motion (beacons, steam, sparks) is visual only.

const FactoryDecor = {
  /** Fills room r. Returns false for rooms it leaves to FloorDecor (shops, specials). */
  decorate(fd, r) {
    const T = fd.floor.T;
    const at = (kind, dx, dy, extra = {}) => fd.add(kind, { x: r.cx + dx * T, y: r.cy + dy * T }, extra);
    switch (r.type) {
      case 'start':
        at('warnLamp', -3, 0.5);
        at('warnLamp', 3, 0.5);
        fd.add('signpost', { x: r.cx, y: r.cy - 1 * T }, { text: `STAGE ${fd.run.stage}` });
        at('panel', -5.5, -3.2);
        at('husk', 5.5, -3.2, { facing: -1 });
        at('vent', -4, 2.4);
        return true;
      case 'shop':
      case 'special':
        return false;
      case 'boss':
        this.bay(fd, r);
        return true;
      default:
        // the factory floor: warning lamps in the corners, panels and dead robots along the walls,
        // scrap, gears, cable and steam vents on the floor, mirrored across the room
        fd.dressRoom(r, {
          light: 'warnLamp',
          wall: [['panel'], ['husk'], ['scrap'], ['panel']],
          floor: [['vent'], ['gears'], ['cable']],
        });
        return true;
    }
  },

  /** B0MB3R's bay: warning lamps ringing the landing target, panels and wrecks round the walls, vents in the floor. */
  bay(fd, r) {
    const T = fd.floor.T;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      fd.add('warnLamp', { x: r.cx + Math.cos(a) * 9 * T, y: r.cy + Math.sin(a) * 5.8 * T + 0.5 * T }, { seed: i * 0.8 });
    }
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      fd.add(sy < 0 ? 'panel' : 'husk', { x: r.cx + sx * 11.5 * T, y: r.cy + sy * 4.6 * T }, { facing: -sx });
      fd.add('vent', { x: r.cx + sx * 6.4 * T, y: r.cy + sy * 7 * T });
    }
    for (let i = 0; i < 4; i++) fd.add(['scrap', 'gears', 'cable', 'scrap'][i], fd.spot(r, { minGap: 60 }), { facing: i % 2 ? 1 : -1 });
  },

  // ---------- life (visual only) ----------

  update(fd, dt, world) {
    for (const d of fd.items) {
      if (d.kind === 'vent') {
        // a puff of steam every few seconds
        d.puff = (d.puff ?? vrand(0, 4)) - dt;
        if (d.puff <= 0) {
          d.puff = vrand(2.5, 6);
          d.hiss = 0.8;
        }
        if (d.hiss > 0) {
          d.hiss -= dt;
          if (nativeRandom() < dt * 20) world.effects.smoke(d.x + vrand(-6, 6), d.y - 4, { count: 1, radius: 7, life: 0.9, rise: 40, colors: ['#8a909a', '#c8ccd4', '#e8ecf0'] });
        }
      } else if ((d.kind === 'panel' || d.kind === 'husk') && nativeRandom() < dt * 0.5) {
        // a spark spitting out of the old machinery
        world.effects.burst(d.x + vrand(-8, 8), d.y - vrand(10, 24), { count: 3, colors: FACT_SPARKS, speed: [30, 90], life: [0.15, 0.3], gravity: 300, size: [1, 2] });
      }
    }
  },

  /** Lights for the gloom (see DungeonRun.lights): red lamps, the panels' screens. */
  lights(fd, out, t) {
    for (const d of fd.items) {
      const beat = 0.5 + Math.max(0, Math.sin(t * 3 + d.seed)) * 0.5;
      if (d.kind === 'warnLamp') out.push({ x: d.x, y: d.y - 36, r: 120 + beat * 40, s: 0.85, rgb: FACT_RED });
      else if (d.kind === 'panel') out.push({ x: d.x, y: d.y - 20, r: 60, s: 0.5, rgb: FACT_RED });
    }
  },

  /** The lamps' beams sweeping round the floor under them. */
  drawGround(fd, ctx, d) {
    if (d.kind !== 'warnLamp') return;
    const a = fd.time * 3 + d.seed;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = `rgb(${FACT_RED})`;
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    for (let i = 0; i <= 6; i++) {
      const b = a - 0.3 + (i / 6) * 0.6;
      ctx.lineTo(d.x + Math.cos(b) * 90, d.y + Math.sin(b) * 54);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  /** True if this module draws `kind`. */
  draws(kind) {
    return ['warnLamp', 'scrap', 'gears', 'panel', 'vent', 'husk', 'cable'].includes(kind);
  },

  /** Vents lie flat in the floor; the rest sorts by its foot. */
  sortY(d) {
    return d.kind === 'vent' ? d.y - 40 : d.y;
  },

  drawItem(fd, ctx, d) {
    const x = Math.round(d.x);
    const y = Math.round(d.y);
    const t = fd.time;
    const S = Sprites.factoryDecor;
    const sprite = (img, flip = false, shadow = 0.3) => {
      if (shadow) drawShadow(ctx, x, y + 1, Math.max(6, img.width * 0.38), 4, shadow);
      drawSprite(ctx, img, x, y + 2, Math.round(img.width / 2), img.height, flip);
    };
    switch (d.kind) {
      case 'warnLamp': {
        sprite(S.warnLamp);
        // the beacon turning: a bright glint swinging across the lamp, a red glow pulsing round it
        const a = t * 3 + d.seed;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        PFX.glow(ctx, x, y - 36, 14, FACT_RED, 0.35 + Math.max(0, Math.sin(a)) * 0.45);
        ctx.fillStyle = 'rgba(255, 220, 210, 0.8)';
        ctx.fillRect(Math.round(x + Math.cos(a) * 3) - 1, y - 38, 2, 3);
        ctx.restore();
        break;
      }
      case 'panel': {
        sprite(S.panel, d.facing < 0, 0.2);
        // its screen flickering
        if (Math.floor(t * 6 + d.seed * 3) % 7) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          PFX.glow(ctx, x, y - 20, 10, FACT_RED, 0.2);
          ctx.restore();
        }
        break;
      }
      case 'husk': sprite(S.husk, d.facing < 0, 0.25); break;
      case 'scrap': sprite(S.scrap, d.facing < 0, 0.25); break;
      case 'gears': sprite(S.gears, d.facing < 0, 0.2); break;
      case 'cable': sprite(S.cable, d.facing < 0, 0.2); break;
      case 'vent': {
        const img = S.vent;
        drawSprite(ctx, img, x, y + 4, Math.round(img.width / 2), img.height, false);
        if (d.hiss > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          PFX.glow(ctx, x, y - 2, 12, '200, 210, 220', 0.15 * d.hiss);
          ctx.restore();
        }
        break;
      }
    }
  },
};

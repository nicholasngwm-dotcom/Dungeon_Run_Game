// =============================================================
//  Draws the game's icon (assets/icon*.png) as pixel art, from code.
//
//  The logo's dungeon gate, close up: a stone arch with the skull keystone, its portcullis raised,
//  and a hero bursting out of the dark at a run, gold, trailing the logo's orange and gold speed
//  streaks. A warm torch glow on the night-purple tile behind it.
//
//  Drawn on a 64x64 grid, scaled up by whole pixels (256 and 512 for the app icon / manifest);
//  the 32px favicon is drawn on its own 32 grid with the same idea, simpler, so it stays crisp.
//
//  Run:  node tools/make-icon.mjs
// =============================================================

import { writeFileSync } from 'fs';
import { deflateSync } from 'zlib';
import { fileURLToPath } from 'url';

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];

const C = {
  bg0: '#0d0a14', bg1: '#1a1226', bg2: '#2a1c34', glow: '#4a2a2a',
  out: '#07050b',
  st0: '#2e2e38', st1: '#4a4a56', st2: '#6b6b78', st3: '#8c8c99', st4: '#b4b4c0',
  dark: '#06040a', bar: '#24222c', barHi: '#3c3a46',
  g0: '#6a3a0e', g1: '#a8641a', g2: '#e0a02a', g3: '#f5c542', g4: '#ffe89a',
  o1: '#e8452a', o2: '#ff8a3a',
  moss0: '#2e5a2a', moss1: '#4c7a3a', moss2: '#7aaa4a',
  skull: '#c8c4cc', skullD: '#7a7684',
  fl0: '#c8361a', fl1: '#ff8a1a', fl2: '#ffd24a', fl3: '#fff4c0',
};

function canvas(n) {
  const px = new Array(n * n).fill(null);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < n && y < n) px[y * n + x] = c; };
  const get = (x, y) => (x >= 0 && y >= 0 && x < n && y < n ? px[y * n + x] : null);
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const line = (x0, y0, x1, y1, c) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= steps; i++) set(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, c);
  };
  /** A line `w` px thick (round ends). */
  const thick = (pts, w, c) => {
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
      const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1;
      for (let i = 0; i <= steps; i++) {
        const x = x0 + ((x1 - x0) * i) / steps, y = y0 + ((y1 - y0) * i) / steps;
        for (let j = -w; j <= w; j++) for (let q = -w; q <= w; q++) if (q * q + j * j <= (w / 2) ** 2) set(Math.floor(x + q), Math.floor(y + j), c);
      }
    }
  };
  /** A filled polygon. */
  const poly = (pts, c) => fill((x, y) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }, c);
  // pixels inside a test function
  const fill = (test, c) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (test(x + 0.5, y + 0.5)) set(x, y, c); };
  /** A dark outline round everything drawn (pixels next to an empty one or to `inside` that aren't `keep`). */
  const outline = (c) => {
    const add = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (px[y * n + x]) continue;
      if (get(x - 1, y) || get(x + 1, y) || get(x, y - 1) || get(x, y + 1)) add.push([x, y]);
    }
    for (const [x, y] of add) set(x, y, c);
  };
  return { n, px, set, get, rect, line, thick, poly, fill, outline };
}

// ---------- the big icon, on a 64 grid ----------

function drawIcon64() {
  const p = canvas(64);
  const cx = 32;
  // the tile: a rounded square of night purple, a warm glow rising from the doorway
  const inTile = (x, y) => {
    const r = 12, lo = 1, hi = 63;
    const qx = Math.max(lo + r - x, 0, x - (hi - r)), qy = Math.max(lo + r - y, 0, y - (hi - r));
    return x >= lo && x <= hi && y >= lo && y <= hi && qx * qx + qy * qy <= r * r;
  };
  p.fill(inTile, C.bg0);
  p.fill((x, y) => inTile(x, y) && (x - cx) ** 2 + ((y - 40) * 1.2) ** 2 < 30 ** 2, C.bg1);
  p.fill((x, y) => inTile(x, y) && (x - cx) ** 2 + ((y - 40) * 1.2) ** 2 < 24 ** 2, C.bg2);

  // the arch: an outer and an inner round-topped opening
  const archOuter = (x, y) => { const R = 22; return x > cx - R && x < cx + R && y < 56 && (y > 30 || (x - cx) ** 2 + (y - 30) ** 2 < R * R); };
  const archInner = (x, y) => { const R = 14; return x > cx - R && x < cx + R && y < 56 && (y > 30 || (x - cx) ** 2 + (y - 31) ** 2 < R * R); };
  p.fill((x, y) => archOuter(x, y) && !archInner(x, y), C.st2);
  // its stones: lit from the top left, mortar between them
  p.fill((x, y) => archOuter(x, y) && !archInner(x, y) && x < cx - 6 && y < 40, C.st3);
  p.fill((x, y) => archOuter(x, y) && !archInner(x, y) && x > cx + 10, C.st1);
  for (let a = 0; a <= 8; a++) {             // radial joints round the curve
    const t = Math.PI + (a / 8) * Math.PI;
    p.line(cx + Math.cos(t) * 14.5, 31 + Math.sin(t) * 14.5, cx + Math.cos(t) * 21.5, 30 + Math.sin(t) * 21.5, C.st0);
  }
  for (const y of [36, 43, 50]) for (const side of [-1, 1]) p.line(cx + side * 15, y, cx + side * 21, y, C.st0);   // the legs' courses
  for (const [y, off] of [[39, 18], [46, 17], [53, 18]]) for (const side of [-1, 1]) p.line(cx + side * off, y - 2, cx + side * off, y + 3, C.st0);
  // a highlight along the top of the arch
  for (let a = 1; a < 8; a++) {
    const t = Math.PI + (a / 8) * Math.PI;
    p.set(cx + Math.cos(t) * 21, 30 + Math.sin(t) * 21 + 1, a < 4 ? C.st4 : C.st3);
  }

  // the doorway: the dark, the raised portcullis's teeth hanging from the top
  p.fill(archInner, C.dark);
  for (let x = cx - 12; x <= cx + 12; x += 4) {
    const bottom = 25 + (Math.abs(x - cx) > 8 ? -2 : 0);
    p.line(x, 15, x, bottom, C.bar);
    p.set(x, bottom + 1, C.barHi);           // its spike
  }
  p.line(cx - 13, 21, cx + 13, 21, C.bar);
  p.fill((x, y) => archInner(x, y) && y < 22 && y > 20, C.bar);

  // the keystone skull at the top of the arch
  p.rect(cx - 4, 6, 9, 8, C.st3);
  p.rect(cx - 3, 7, 7, 5, C.skull);
  p.rect(cx - 2, 12, 5, 2, C.skull);
  p.set(cx - 2, 9, C.dark); p.set(cx - 1, 9, C.dark); p.set(cx + 1, 9, C.dark); p.set(cx + 2, 9, C.dark);
  p.set(cx, 11, C.skullD);
  p.set(cx - 1, 13, C.skullD); p.set(cx + 1, 13, C.skullD);

  // the step out of the gate, moss on its edges
  p.rect(cx - 24, 55, 48, 4, C.st1);
  p.rect(cx - 24, 55, 48, 1, C.st3);
  p.rect(cx - 24, 54, 9, 2, C.moss1); p.rect(cx + 16, 54, 9, 2, C.moss1);
  p.rect(cx - 23, 54, 4, 1, C.moss2); p.rect(cx + 18, 54, 3, 1, C.moss2);
  p.rect(cx - 24, 56, 3, 1, C.moss0); p.rect(cx + 21, 56, 4, 1, C.moss0);

  // the speed streaks, flying out behind the runner (as on the logo): orange and gold, staggered
  const streaks = [[25, 16, C.g3], [29, 22, C.o2], [33, 24, C.o1], [37, 22, C.g2], [41, 20, C.o2], [46, 15, C.g3]];
  for (const [y, len, c] of streaks) {
    const x1 = 32, x0 = x1 - len;
    p.line(x0, y, x1, y, c);
    p.line(x0 + Math.round(len * 0.5), y + 1, x1, y + 1, c === C.g3 ? C.g2 : C.o1);
    p.set(x1, y, C.g4);
  }

  // the runner: a gold knight bursting out mid-stride, leaning into the run, sword thrust ahead, cape flying behind
  // (G gold, g its shade, w its shine, o outline, C / c the cape, s / S the blade, y the crossguard)
  const RUNNER = [
    '...........................sS.',
    '..........................ssS.',
    '.........................ssS..',
    '.............oooo.......ssS...',
    '............owwGGo.....ssS....',
    '...........owGGGGGo...ssS.....',
    '...........oGGooooo..ssS......',
    '...........oGGGGGGo.yyy.......',
    '............oGGGgo.oyGGo......',
    '....ccc....ooGGGoooGGGGo......',
    '..cCCCCcoooGwGGGGGGGGGo.......',
    '.cCCCCCCGGGGwGGGGGGgoo........',
    'cCCCCCCGGGGGGGGGGgoo..........',
    '.cCCCCGGGwGGGGGgo.............',
    '..cCCCGGGGGGGGgo..............',
    '...cCGGgGGGGGGo...............',
    '....oogGGGGGGo................',
    '......oGGGGGGo................',
    '......oGGwGGGGo...............',
    '.....oGGGGGgGGGo..............',
    '....oGGGGgooGGGGo.............',
    '...oGGGGgo..oGGGGo............',
    '..oGGGGgo....oGGGGo...........',
    '.oGGGGgo......oGGGo...........',
    'oGGGGgo.......oGGGo...........',
    'oGGGgo........oGwGo...........',
    'oGGgo.........oGGGo...........',
    '.ooo..........oGGGGoo.........',
    '..............oGGGGGGo........',
    '...............oooooo.........',
  ];
  const ink = { G: C.g3, g: C.g1, w: C.g4, o: C.out, C: C.o2, c: C.o1, s: C.st4, S: C.st2, y: C.g2 };
  RUNNER.forEach((row, j) => [...row].forEach((ch, i) => { if (ink[ch]) p.set(26 + i, 23 + j, ink[ch]); }));

  p.outline(C.out);
  return p;
}

// ---------- the favicon, on its own 32 grid: gate, gold runner, streaks ----------

function drawIcon32() {
  const p = canvas(32);
  const cx = 16;
  const inTile = (x, y) => {
    const r = 6, lo = 0.5, hi = 31.5;
    const qx = Math.max(lo + r - x, 0, x - (hi - r)), qy = Math.max(lo + r - y, 0, y - (hi - r));
    return x >= lo && x <= hi && y >= lo && y <= hi && qx * qx + qy * qy <= r * r;
  };
  p.fill(inTile, C.bg0);
  p.fill((x, y) => inTile(x, y) && (x - cx) ** 2 + ((y - 20) * 1.2) ** 2 < 14 ** 2, C.bg2);
  const outer = (x, y) => { const R = 12; return x > cx - R && x < cx + R && y < 29 && (y > 15 || (x - cx) ** 2 + (y - 15) ** 2 < R * R); };
  const inner = (x, y) => { const R = 7.5; return x > cx - R && x < cx + R && y < 29 && (y > 15 || (x - cx) ** 2 + (y - 16) ** 2 < R * R); };
  p.fill((x, y) => outer(x, y) && !inner(x, y), C.st2);
  p.fill((x, y) => outer(x, y) && !inner(x, y) && x < cx - 3 && y < 20, C.st3);
  p.fill((x, y) => outer(x, y) && !inner(x, y) && x > cx + 5, C.st1);
  p.fill(inner, C.dark);
  p.rect(cx - 2, 3, 5, 4, C.skull);
  p.set(cx - 1, 4, C.dark); p.set(cx + 1, 4, C.dark);
  p.rect(cx - 12, 28, 24, 2, C.st1);
  p.rect(cx - 12, 27, 4, 1, C.moss1); p.rect(cx + 9, 27, 3, 1, C.moss1);
  for (const [y, len, c] of [[13, 8, C.g3], [16, 10, C.o2], [19, 8, C.o1], [22, 9, C.g2]]) p.line(16 - len, y, 16, y, c);
  const R = [
    '...oo....',
    '..oGGo...',
    '..oGGo...',
    '.oGGGGoo.',
    'oGGGGGGGo',
    '.oGGGoo..',
    '.oGGGo...',
    'oGGoGGo..',
    'oGo.oGGo.',
    '.o...oGo.',
  ];
  R.forEach((row, j) => [...row].forEach((ch, i) => { const c = { G: C.g3, o: C.out }[ch]; if (c) p.set(15 + i, 13 + j, c); }));
  p.set(18, 14, C.g4);
  p.outline(C.out);
  return p;
}

// ---------- PNG out ----------

function png(p, scale) {
  const n = p.n * scale;
  const raw = Buffer.alloc((n * 4 + 1) * n);
  for (let y = 0; y < n; y++) {
    raw[y * (n * 4 + 1)] = 0;
    for (let x = 0; x < n; x++) {
      const c = p.px[Math.floor(y / scale) * p.n + Math.floor(x / scale)];
      const [r, g, b, a] = c ? hex(c) : [0, 0, 0, 0];
      raw.set([r, g, b, a], y * (n * 4 + 1) + 1 + x * 4);
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, k) => { let c = k; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, cr]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const out = process.argv[2] || fileURLToPath(new URL('../assets/', import.meta.url));
const big = drawIcon64();
writeFileSync(out + 'icon.png', png(big, 4));
writeFileSync(out + 'icon-512.png', png(big, 8));
writeFileSync(out + 'icon-32.png', png(drawIcon32(), 1));
console.log('wrote icon.png (256), icon-512.png, icon-32.png to', out);

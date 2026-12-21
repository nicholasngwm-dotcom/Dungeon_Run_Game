// The jukebox: picks the theme song that plays in the main menu and the lobby (the list is JUKEBOX_SONGS in
// core/audio.js). In the lobby it stands by the quarters' hearth (E); in the main menu there's a little player
// under the links, and its song opens the same window: a playlist with cover art, and a player along the
// bottom (play, skip, shuffle, repeat, seek, volume). Pausing is the same as turning the music off (M).
// The choice is this screen's own (saved in Settings): in multiplayer everyone hears the song they picked.

const Jukebox = {
  covers: {},     // each song's cover art, as a data URL

  // the covers: [sky top, sky bottom, glow (r, g, b), () => the sprite on it, the part of it to show (x, y, w, h; else all)]
  art: {
    chill: ['#2a1a4a', '#c8662a', '255, 190, 90', () => Sprites.heroes.bard.idle[0]],
    crypt: ['#0c1a1e', '#2e5a46', '120, 255, 170', () => Sprites.phantom.idle[0]],
    court: ['#2a0c14', '#8a1c30', '255, 200, 90', () => Sprites.king.sit[0]],
    guardians: ['#0c2430', '#1e7a72', '90, 255, 230', () => Sprites.guardian.idle[0]],
    volcanus: ['#1e0808', '#d84a14', '255, 190, 60', () => Sprites.flameworm.head],
    boss1: ['#12081e', '#5a1e8a', '210, 120, 255', () => Sprites.deathbringer.body],
    boss2: ['#1a0a0a', '#a01e1e', '255, 120, 60', () => Sprites.dragonLord.perch, [116, 24, 100, 100]],
  },

  get isOpen() { return !Menus.screens.jukebox.classList.contains('hidden'); },

  /** Opens the song list: over the lobby (a panel) or the main menu. */
  open() {
    // (remember the screen it was opened from: the title, or Settings)
    const open = Object.entries(Menus.screens).find(([, el]) => !el.classList.contains('hidden'));
    this.from = open && open[0] !== 'jukebox' ? open[0] : 'menu';
    Menus.show('jukebox');
    this.refresh();
    document.querySelector('.track.on')?.scrollIntoView({ block: 'nearest' });
  },

  /** Back to wherever it was opened from. */
  close() {
    if (App.state === 'panel') App.closePanel();
    else Menus.show(this.from || 'menu');
  },

  /** Plays song `id` from its beginning. Picking one with the music off turns the music on. */
  pick(id) {
    Sound.init();
    if (!Settings.data.music) Menus.musicChanged(Music.toggle(), false);
    Music.chooseTheme(id, Music.place || (App.game ? App.game.music : 'menu'));
    this.refresh();
  },

  /** A song on the list clicked: it plays; the one already on pauses or carries on. */
  click(id) {
    if (id === Music.theme.id && Music.themed) this.playPause();
    else this.pick(id);
  },

  playPause() { Menus.musicChanged(Music.toggle(), false); },

  /** The next song (by = 1; any other with shuffle on), or the previous (-1: back to the start of this one first). */
  skip(by) {
    const songs = JUKEBOX_SONGS;
    if (by < 0 && Music.time > 3) { Music.seek(0); this.tick(); return; }
    let i = songs.indexOf(Music.theme) + by;
    if (by > 0 && Settings.data.themeShuffle) i = songs.indexOf(vchoose(songs.filter((s) => s !== Music.theme)));
    this.pick(songs[(i + songs.length) % songs.length].id);
  },

  /** Shuffle or repeat on / off: 'themeShuffle' or 'themeRepeat'. */
  flip(key) {
    Settings.data[key] = !Settings.data[key];
    Settings.saveOne(key);
    Music.syncLoop();
    this.refresh();
  },

  clock(s) { return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; },

  /** A song's cover: a banded sky, a glow, and whoever the song belongs to. */
  cover(id) {
    if (this.covers[id]) return this.covers[id];
    const [top, bottom, rgb, sprite, part] = this.art[id];
    const cv = document.createElement('canvas');
    cv.width = cv.height = 96;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = top;
    g.fillRect(0, 0, 96, 96);
    g.fillStyle = bottom;
    for (let i = 1; i < 8; i++) { g.globalAlpha = i / 8; g.fillRect(0, i * 12, 96, 12); }
    g.fillStyle = `rgb(${rgb})`;
    for (const [r, a] of [[42, 0.14], [32, 0.2], [22, 0.28]]) {
      g.globalAlpha = a;
      g.beginPath();
      g.arc(48, 46, r, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    let f = sprite();
    if (Array.isArray(f)) f = f[0];
    const img = f.img || f;
    const [x, y, w, h] = this.trim(img, part || [0, 0, img.width, img.height]);
    const s = Math.max(1, Math.floor(88 / h));   // small ones are blown up, big ones cropped to a bust
    g.drawImage(img, x, y, w, h, Math.round(48 - (w * s) / 2), Math.max(8, Math.round(48 - (h * s) / 2)), w * s, h * s);
    return (this.covers[id] = cv.toDataURL());
  },

  /** The box [x, y, w, h] round what's painted in that part of a sprite (their canvases leave room to move). */
  trim(img, [x, y, w, h]) {
    const g = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
    g.drawImage(img, -x, -y);
    const d = g.getImageData(0, 0, w, h).data;
    let [x0, y0, x1, y1] = [w, h, 0, 0];
    for (let i = 0; i < w * h; i++) {
      if (d[i * 4 + 3] < 128) continue;
      const px = i % w;
      const py = Math.floor(i / w);
      x0 = Math.min(x0, px); x1 = Math.max(x1, px);
      y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    return [x + x0, y + y0, x1 - x0 + 1, y1 - y0 + 1];
  },

  /** Builds the list and hooks up the sliders, once (the covers need the sprites built). */
  build() {
    this.built = true;
    const $ = (id) => document.getElementById(id);
    $('jukebox-songs').innerHTML = JUKEBOX_SONGS.map((s, i) => `<button class="track" data-action="song:${s.id}" data-song="${s.id}">
        <i class="track-n"><em>${i + 1}</em><span class="song-bars"><b></b><b></b><b></b></span><svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path class="i-play" fill="currentColor" d="M2 0h1v8H2z M3 1h1v6H3z M4 2h1v4H4z M5 3h1v2H5z"/><path class="i-pause" fill="currentColor" d="M1 1h2v6H1z M5 1h2v6H5z"/></svg></i>
        <img src="${this.cover(s.id)}" alt=""><span class="track-name">${s.name}<small>${s.from}</small></span>
        <span class="track-album">${s.album}</span><span class="track-len">${this.clock(Music.lengthOf(s))}</span></button>`).join('');
    const total = JUKEBOX_SONGS.reduce((sum, s) => sum + Music.lengthOf(s), 0);
    $('jukebox-count').textContent = `${JUKEBOX_SONGS.length} songs, ${Math.round(total / 60)} min`;
    $('jukebox-seek').addEventListener('input', (e) => { Music.seek((e.target.value / 1000) * Music.lengthOf(Music.theme)); this.tick(); });
    $('jukebox-vol').addEventListener('input', (e) => {
      Settings.data.musicVolume = Number(e.target.value);
      Settings.saveOne('musicVolume');
      Sound.applyVolumes();
      this.fill(e.target, e.target.value);
    });
    for (const id of ['jukebox-seek', 'jukebox-vol']) $(id).addEventListener('change', (e) => e.target.blur());   // (the keys go back to the game)
    setInterval(() => this.tick(), 250);
  },

  /** Shows what's playing: in the window and on the main menu's player. */
  refresh() {
    if (!this.built) this.build();
    const now = Music.theme;
    const on = Settings.data.music;
    for (const b of document.querySelectorAll('.track')) {
      b.classList.toggle('on', b.dataset.song === now.id);
      b.setAttribute('aria-pressed', b.dataset.song === now.id);
    }
    for (const el of document.querySelectorAll('[data-now="name"]')) el.textContent = now.name;
    for (const el of document.querySelectorAll('[data-now="from"]')) el.textContent = now.from;
    for (const el of document.querySelectorAll('[data-now="cover"]')) el.src = this.cover(now.id);
    for (const el of document.querySelectorAll('.jb-play')) el.setAttribute('aria-label', on ? 'Pause' : 'Play');
    document.getElementById('stage').classList.toggle('music-on', on);
    document.getElementById('jukebox-shuffle').classList.toggle('on', Settings.data.themeShuffle);
    document.getElementById('jukebox-repeat').classList.toggle('on', Settings.data.themeRepeat);
    const vol = document.getElementById('jukebox-vol');
    vol.value = Settings.data.musicVolume;
    this.fill(vol, Settings.data.musicVolume);
    this.tick();
  },

  /** A slider's filled part (0-1). */
  fill(el, k) { el.style.setProperty('--k', `${k * 100}%`); },

  /** The progress bars and the time, four times a second while one of them is on show. */
  tick() {
    if (!this.isOpen && Menus.screens.menu.classList.contains('hidden')) return;
    const len = Music.lengthOf(Music.theme);
    const t = Music.themed ? Math.min(Music.time, len) : 0;
    const seek = document.getElementById('jukebox-seek');
    seek.value = (t / len) * 1000;
    this.fill(seek, t / len);
    this.fill(document.getElementById('menu-song-bar'), t / len);
    document.getElementById('jukebox-time').textContent = this.clock(t);
    document.getElementById('jukebox-len').textContent = this.clock(len);
  },

  /**
   * The machine itself, its base at (x, y): an arched walnut cabinet with brass trim, light running round its
   * glass arch, a record turning behind the window, and notes floating off it while the music's on.
   */
  draw(ctx, x, y, t) {
    const on = Settings.data.music;
    const rect = (c, rx, ry, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + rx, y + ry, w, h); };
    const WOOD = ['#2a1a10', '#4a2e1c', '#6a4428', '#8c5e36'];
    const BRASS = ['#6a4a14', '#a07a24', '#d4ac4c', '#f4d88a'];
    // the arch, stepped in rows: [half width, top]
    const arch = [[8, -57], [11, -55], [13, -53], [15, -50], [16, -47]];
    const body = (c, grow) => { for (const [w, top] of arch) rect(c, -w - grow, top - grow, (w + grow) * 2, -top + grow - 2); };
    body(OUTLINE, 1);
    rect(OUTLINE, -18, -5, 36, 6);
    body(WOOD[2], 0);
    rect(WOOD[3], -16, -46, 2, 42);
    rect(WOOD[1], 13, -46, 3, 42);
    // glass tubes round the arch, the colours chasing each other round it
    const GLOW = ['#ff5a4a', '#ffb030', '#6aff8a', '#4ac8ff', '#c08aff'];
    const tube = [];
    for (let ty = -10; ty >= -44; ty -= 4) tube.push([-13, ty]);
    tube.push([-11, -48], [-8, -51], [-4, -53], [0, -53], [4, -53], [7, -51], [10, -48]);
    for (let ty = -44; ty <= -10; ty += 4) tube.push([11, ty]);
    tube.forEach(([tx, ty], i) => {
      const k = Math.floor(i / 3 - (on ? t * 5 : 0));
      rect(on ? GLOW[((k % 5) + 5) % 5] : '#54473f', tx, ty, 3, 4);
      rect(on ? 'rgba(255, 255, 255, 0.55)' : '#6a5c52', tx, ty, 1, 2);
    });
    // the window, and the record turning in it under the needle
    rect(BRASS[1], -9, -48, 18, 21);
    rect(BRASS[3], -9, -48, 18, 1);
    rect('#1a1020', -8, -47, 16, 19);
    PFX.disc(ctx, x, y - 37, 7, 7, '#0a0810', 1);
    PFX.disc(ctx, x, y - 37, 5, 5, '#2a2634', 1);
    PFX.disc(ctx, x, y - 37, 2, 2, '#e0485a', 1);
    const a = on ? t * 4 : 0.6;
    rect('#8a84a0', Math.round(Math.cos(a) * 5), -37 + Math.round(Math.sin(a) * 5), 1, 1);
    rect('#8a84a0', -Math.round(Math.cos(a) * 5), -37 - Math.round(Math.sin(a) * 5), 1, 1);
    rect(BRASS[3], 5, -46, 1, 7);
    rect(BRASS[3], 4, -40, 1, 2);
    // song buttons, the brass speaker grille, the plinth
    for (let i = 0; i < 5; i++) rect(i === Math.floor(t * 1.5) % 5 && on ? '#fff2a0' : '#a8343c', -8 + i * 3 + (i > 2 ? 1 : 0), -25, 2, 2);
    rect(BRASS[0], -9, -21, 18, 15);
    rect(WOOD[0], -8, -20, 16, 13);
    for (let i = 0; i < 5; i++) rect(i % 2 ? BRASS[1] : BRASS[2], -7 + i * 3, -19, 2, 11);
    rect(WOOD[1], -17, -4, 34, 4);
    rect(BRASS[2], -17, -4, 34, 1);
    if (!on) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, x, y - 34, 34 + Math.sin(t * 5) * 2, '255, 150, 90', 0.28);
    ctx.restore();
    // notes drifting up off it
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.35 + i / 3) % 1;
      const nx = Math.round(x - 10 + i * 10 + Math.sin(t * 2 + i * 2) * 4);
      const ny = Math.round(y - 60 - k * 26);
      ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(nx - 1, ny + 3, 5, 4); ctx.fillRect(nx + 2, ny - 3, 3, 8); ctx.fillRect(nx + 4, ny - 2, 3, 4);
      ctx.fillStyle = ['#ffd34a', '#ff8a9a', '#8ad8ff'][i];
      ctx.fillRect(nx, ny + 4, 3, 2); ctx.fillRect(nx + 3, ny - 2, 1, 7); ctx.fillRect(nx + 4, ny - 1, 2, 2);
    }
    ctx.globalAlpha = 1;
  },
};

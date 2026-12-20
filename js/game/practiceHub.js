// The practice range's furniture and stations (see PracticeGrounds): the lobby's pieces and the lobby's
// way of using them (E at a station or a seat), laid out round a yard to fight in.

class PracticeHub extends LobbyHub {
  furnish(T, d) {
    // the library's two tables (see Tables)
    this.stations.push({ kind: 'tome', x: 5.2 * T, y: 12.2 * T, r: 66, prompt: 'ENCHANTING TABLE' });
    this.stations.push({ kind: 'potions', x: 9.8 * T, y: 12.2 * T, r: 66, prompt: 'ALCHEMY TABLE' });
    // the dungeon shops' keepers look after them: Bram the enchanter and Mira of Mira's Potions
    this.keepers = [
      { name: 'BRAM', sprite: 'enchanter', color: '#8ab8ff', x: 3.7 * T, y: 12.1 * T, flip: false,
        lines: ['Ah, a seeker of power!', 'Bind what you like. No charge here.', 'The runes let go when you leave.', 'In the dungeon, I do charge.'] },
      { name: 'MIRA', sprite: 'shopkeeper', color: '#ff8aa0', x: 11.3 * T, y: 12.1 * T, flip: true,
        lines: ['Fresh from the cauldron!', 'Samples are free, dear.', 'Mind the fizzy ones.', 'Try one, then hit a dummy!'] },
    ];
    // Borin at his forge (see Scenes.blacksmith): weapon attachments to try out
    this.stations.push({ kind: 'smith', x: 7.6 * T, y: 25.5 * T, r: 84, prompt: "BORIN'S FORGE" });

    // [prop, tile x, tile y (its bottom centre), flipped]
    this.decor = [
      // library: shelves along the wall, somewhere to read, candles
      ['bookshelf', 2.8, 6.55], ['bookshelf', 4.15, 6.55], ['bookshelf', 11.2, 6.55], ['bookshelf', 12.55, 6.55],
      ['scrollRack', 7.65, 6.5], ['globe', 2.8, 15.0], ['plant', 13.3, 9.6], ['armchair', 2.8, 17.2], ['bookStack', 3.7, 18.4],
      ['chair', 6.2, 17.5], ['readingTable', 8.0, 17.6], ['chair', 9.8, 17.5, true], ['bookStack', 11.6, 19.5],
      ['candelabra', 2.5, 19.6], ['candelabra', 13.3, 19.6], ['candelabra', 7.5, 10.6],
      // smithy: what stands round Borin's forge (the forge itself, his anvil and his table are in his scene)
      ['weaponRack', 3.2, 23.75], ['bannerRed', 4.75, 24.0], ['toolBoard', 11.2, 23.6], ['chest', 12.8, 23.9],
      ['crate', 2.9, 28.7], ['barrel', 4.3, 28.7], ['sacks', 11.2, 28.7], ['barrel', 12.9, 28.7],
      // the yard: racks and banners along the wall, a sparring ring, the archery lane, a scorched corner for spells
      ['weaponRack', 19.6, 6.75], ['weaponRack', 23.0, 6.75], ['weaponRack', 37.4, 6.75], ['weaponRack', 43.8, 6.75],
      ['bannerGreen', 21.3, 6.9], ['bannerGreen', 45.6, 6.9], ['barrel', 47.2, 7.4], ['crate', 28.8, 6.8],
      ['pell', 20.4, 20.4], ['pell', 29.8, 21.4], ['dummyBroken', 20.2, 27.4], ['dummyBurnt', 43.9, 25.2], ['dummyBurnt', 41.2, 27.2],
      ['hayBale', 18.2, 28.6], ['hayBale', 47.0, 20.8], ['hayBale', 47.1, 28.4], ['barrel', 39.6, 8.4],
      ['lampPost', 18.0, 9.6], ['lampPost', 18.0, 18.2], ['lampPost', 33.0, 28.2], ['lampPost', 47.2, 22.6],
      ['bench', 28.2, 28.6], ['bench', 37.6, 28.6],
    ].map(([name, tx, ty, flip]) => ({ name, x: tx * T, y: ty * T, flip: !!flip }));

    // weapons left lying where they were dropped: [weapon, tile x, tile y, angle]
    this.litter = [
      ['sword', 28.3, 24.6, 0.5], ['greatblade', 21.6, 25.4, 2.7], ['bow', 40.4, 18.2, 0.9], ['sword', 10.4, 27.4, -0.3], ['greatblade', 34.6, 8.2, 0.2],
    ].map(([name, tx, ty, angle]) => ({ name, x: tx * T, y: ty * T, angle }));

    this.dummySpots = [[22.8, 22.8], [25, 24.6], [27.2, 22.8]].map(([x, y]) => ({ x: x * T, y: y * T }));
    this.allySpots = [{ x: 26 * T, y: 17.8 * T }];   // the straw teammate, in casting reach of where you come in
    this.targets = [[46, 10.6], [46, 14.2], [46, 17.8]].map(([x, y]) => ({ x: x * T, y: y * T }));
    this.placeSolids(d);
    this.placeSeats(() => 1);
    this.books = this.shelfBooks();
    this.bookLap = { x: 7.6, y: 12.5 };
    this.signs = [['LIBRARY', 7.65, 4.55, 6], ['BLACKSMITH', 8.6, 21.6, 23]].map(([text, x, y, sy]) => ({ text, x: x * T, y: y * T, sortY: sy * T }));
  }

  /** Open archways: no doors to swing. */
  updateDoors() {}

  drawGround(ctx) {
    super.drawGround(ctx);
    for (const w of this.litter) {
      const s = Sprites.weapons[w.name];
      drawRotated(ctx, s.img, w.x, w.y, s.img.width / 2, s.img.height / 2, w.angle);
    }
  }
}

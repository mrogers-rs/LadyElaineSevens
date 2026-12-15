// Lady Elaine's 7s — slot math for every machine.
// Pure functions only, so the same file runs in the browser and in tools/sim.js.
(function (root) {
  'use strict';

  const SEVENS = new Set(['r7', 'g7', 'b7', 'w7', 'bl7']);
  const BARS = ['bar1', 'bar2', 'bar3'];
  const NAMES = {
    b7: 'Diamond 7', g7: 'Gold 7', r7: 'Red 7', hat: "Elaine's hat", pig: 'Pig cookie jar',
    cherry: 'Cherry', mini: 'Chocolate mini', candy: 'Crunch bar', guitar: 'Metal guitar', burger: 'Double bacon burger',
    tower: 'Water tower', store: 'Main Street storefront', snowman: 'Snowman', golf: 'Glow golf ball',
    lamp: 'Junk-store lamp', radio: 'Tube radio', teacup: 'Depression-glass teacup',
    barn: 'Prairie barn', palette: 'Paint palette', brush: 'Paintbrush',
    amp: 'Amplifier', drum: 'Drum', bolt: 'Lightning bolt', ticket: 'Concert ticket',
    fries: 'Fries', rings: 'Onion rings', shake: 'Milkshake',
    record: 'Record', mic: 'Microphone', note: 'Music note', wrench: 'Jukebox part',
    pk7: 'Pink 7', e7: 'Green 7', p7: 'Purple 7', d77: 'Double 77', t777: 'Triple 777', super7: 'Super 7', rb7: 'Rainbow 7', jp7: 'Jackpot 7',
    dough: 'Tub of play dough', car: 'Toy car', people: 'Little peg people', tools: 'Toy tool set', track: 'Race-car track', chest: "Nanny's toy chest", bear: 'Teddy bear',
    bar1: 'Single BAR', bar2: 'Double BAR', bar3: 'Triple BAR', w7: 'White 7', bl7: 'Blue 7', blank: 'Blank',
  };

  function rng(seed) { // mulberry32
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function buildStrip(makeup, seed) {
    const r = rng(seed), out = [];
    for (const k in makeup) for (let i = 0; i < makeup[k]; i++) out.push(k);
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    // Keep big symbols from sitting next to each other so near misses read clearly.
    for (let pass = 0; pass < 4; pass++) for (let i = 0; i < out.length; i++) {
      const a = out[i], b = out[(i + 1) % out.length];
      if ((a === b && a !== 'mini' && a !== 'blank') || (a === b && ['pig', 'jp7', 'rb7', 'golf', 'burger', 'wrench'].includes(a))) {
        const j = (i + 7) % out.length; [out[(i + 1) % out.length], out[j]] = [out[j], out[(i + 1) % out.length]];
      }
    }
    return out;
  }
  function weighted(table, rand) {
    let tot = 0; for (const k in table) tot += table[k];
    let r = rand() * tot;
    for (const k in table) { if ((r -= table[k]) < 0) return k; }
    return Object.keys(table)[0];
  }

  // Paylines: the smoothest patterns first (fewest row changes, closest to the middle).
  function genLines(reels, rows, n) {
    const out = [], mid = (rows - 1) / 2;
    (function rec(p) { if (p.length === reels) { out.push(p.slice()); return; } for (let r = 0; r < rows; r++) { p.push(r); rec(p); p.pop(); } })([]);
    const score = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.abs(p[i] - p[i - 1]) * 10 + (Math.abs(p[i] - p[i - 1]) > 1 ? 25 : 0); return s + p.reduce((a, r) => a + Math.abs(r - mid), 0); };
    return out.sort((a, b) => score(a) - score(b) || a.join('').localeCompare(b.join(''))).slice(0, n);
  }

  // Shared progressive jackpots, won through the Cookie Jar on every machine.
  // bonus: the average extra a player earns in the jackpot's mini-game. fs: free spins awarded afterwards.
  // Free spins return FREE_RTP of the bet on average (each machine's freeMult is tuned by tools/sim.js).
  const FREE_RTP = 1.25;
  const JACKPOTS = [
    { name: 'Mini',  base: 3,  odds: 0.10, feed: 0.002,  bonus: 1.25, fs: 3,  game: 'trunk' },
    { name: 'Minor', base: 6,  odds: 0.62, feed: 0.0015, bonus: 1.25, fs: 5,  game: 'yard' },
    { name: 'Major', base: 15, odds: 0.24, feed: 0.001,  bonus: 1.25, fs: 7,  game: 'junk' },
    { name: 'Grand', base: 60, odds: 0.04, feed: 0.0005, bonus: 1.2,  fs: 10, game: 'jukebox' },
  ];
  const JACKPOT_EV = JACKPOTS.reduce((a, j) => a + j.odds * (j.base * j.bonus + j.fs * FREE_RTP), 0);
  function pickTier(rand) {
    let r = rand();
    for (let i = 0; i < JACKPOTS.length; i++) { if ((r -= JACKPOTS[i].odds) < 0) return i; }
    return 0;
  }
  // Nine cookies: three of the winning tier, two of each other tier. First to three wins.
  function cookieBoard(tier, rand) {
    const b = [tier, tier, tier];
    JACKPOTS.forEach((_, i) => { if (i !== tier) b.push(i, i); });
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }

  // ---------- machines (at most 4 reels across) ----------
  const p34 = (a, b) => ({ 3: a, 4: b });
  const on = (r, list, add) => (list.includes(r) ? add : {});
  const M = {};
  // 1. Lucky Lady Classic: 3x3, 7 lines.
  M.classic = {
    id: 'classic', name: 'Lucky Lady Classic', lvl: 1, type: 'lines', reels: 3, rows: 3, minBet: 0, D: 7,
    lines: [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0], [0, 1, 0], [2, 1, 2]],
    makeup: [
      { b7: 1, g7: 2, r7: 3, guitar: 4, burger: 5, candy: 6, mini: 7, cherry: 6, pig: 2 },
      { b7: 1, g7: 2, r7: 4, guitar: 4, burger: 5, candy: 6, mini: 5, cherry: 7, pig: 2, hat: 2 },
      { b7: 1, g7: 2, r7: 3, guitar: 4, burger: 5, candy: 6, mini: 7, cherry: 6, pig: 2 },
    ],
    seed: 7777,
    pays: { b7: { 3: 777 }, g7: { 3: 177 }, r7: { 3: 77 }, guitar: { 3: 27 }, burger: { 3: 17 }, candy: { 3: 12 }, mini: { 3: 7 }, cherry: { 2: 3, 3: 7 } },
    any7: { 3: 27 },
    feature: "Elaine's hat is wild on the middle reel. Pig cookie jars on all three reels open the Cookie Jar.",
  };
  // 1b. Elaine's Simple 7s: an old-school 3x3 with 5 lines, bars, blanks and one-cherry pays. No wilds.
  M.simple = {
    id: 'simple', name: "Elaine's Simple 7s", lvl: 2, type: 'lines', reels: 3, rows: 3, minBet: 0, D: 5, wild: 'none',
    lines: [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]],
    makeup: [0, 1, 2].map(r => ({ blank: 9, bar1: 6, bar2: 4, bar3: 3, cherry: r === 0 ? 4 : 3, w7: 2, bl7: 2, r7: 1, pig: 2 })),
    seed: 1970,
    pays: { r7: { 3: 300 }, bl7: { 3: 120 }, w7: { 3: 80 }, bar3: { 3: 50 }, bar2: { 3: 30 }, bar1: { 3: 12 }, cherry: { 1: 1, 2: 4, 3: 12 } },
    any7: { 3: 25 },
    mixes: [{ id: 'anybar', set: BARS, name: 'Any mix of BARs', icon: 'bar1', pays: { 3: 6 } }],
    feature: "Old school, darling. No wilds, no nonsense. One cherry pays, BARs pay in any mix, and three pigs open the Cookie Jar.",
  };
  // 2. Nanny's Only 7s: 4x3, 27 lines, nothing but sevens. Super 7 wild, rainbow 7s start 7s From the Sky.
  M.nanny = {
    id: 'nanny', name: "Nanny's Only 7s", lvl: 1, type: 'lines', reels: 4, rows: 3, minBet: 0, D: 27, wild: 'super7', jpSym: 'jp7',
    lines: genLines(4, 3, 27),
    makeup: [0, 1, 2, 3].map(r => Object.assign({ pk7: 6, e7: 6, r7: 7, p7: 5, b7: 5, g7: 4, d77: 3, t777: 2 },
      on(r, [1, 2], { super7: 2 }), on(r, [0, 3], { jp7: 1 }), r === 1 ? { rb7: 1 } : r === 2 ? { rb7: 2 } : {})),
    seed: 7007,
    pays: { t777: p34(77, 777), d77: p34(30, 177), g7: p34(15, 77), b7: p34(10, 47), p7: p34(8, 27), r7: p34(5, 17), e7: p34(5, 15), pk7: p34(4, 12) },
    sky: { sym: 'rb7', ev: 18 },
    feature: 'Nothing but sevens. Super 7 is wild on the middle reels. Rainbow 7s on reels 2 and 3 start 7s From the Sky: tap falling 7s to win free spins. Jackpot 7s on the outside reels open the Cookie Jar.',
  };
  // 2b. Nanny's Toy Chest: 5x3, 25 lines. Teddy bear wild, toy chests start the Toy Chest pick, Nanny nudges reels to a win.
  const p345 = (a, b, c) => ({ 3: a, 4: b, 5: c });
  M.toychest = {
    id: 'toychest', name: "Nanny's Toy Chest", lvl: 2, type: 'lines', reels: 5, rows: 3, minBet: 0, D: 25, wild: 'bear',
    lines: genLines(5, 3, 25),
    makeup: [0, 1, 2, 3, 4].map(r => Object.assign({ dough: 8, car: 7, people: 6, tools: 5, track: 4, r7: 2 },
      on(r, [1, 2, 3], { bear: 2, chest: 2 }), on(r, [0, 4], { pig: 1 }))),
    seed: 2468,
    pays: { r7: p345(25, 120, 600), track: p345(10, 40, 150), tools: p345(8, 25, 100), people: p345(6, 18, 70), car: p345(5, 14, 50), dough: p345(4, 10, 35) },
    pick: { sym: 'chest', ev: 20, game: 'toychest', spins: 5 },
    nudge: { p: 0.12 },
    feature: "Toys on every reel and the teddy bear is wild. A toy chest on reels 2, 3 and 4 opens Nanny's Toy Chest: pick 4 toys for prizes, then 5 free spins. Now and then Nanny flies in and nudges a reel to a win.",
  };
  // 3. Pipestone Main Street: 4x3, 27 lines, Blizzard, Glow Putt.
  M.pipestone = {
    id: 'pipestone', name: 'Pipestone Main Street', lvl: 7, type: 'lines', reels: 4, rows: 3, minBet: 1, D: 27,
    lines: genLines(4, 3, 27),
    makeup: [0, 1, 2, 3].map(r => Object.assign({ b7: 1, g7: 2, r7: 3, tower: 3, store: 4, snowman: 5, candy: 6, mini: 7, cherry: 7 },
      on(r, [1, 2], { hat: 2 }), on(r, [0, 1, 2], { golf: 2 }), on(r, [0, 3], { pig: 1 }))),
    seed: 1977,
    pays: { b7: p34(77, 400), g7: p34(40, 177), r7: p34(25, 77), tower: p34(15, 50), store: p34(10, 35), snowman: p34(8, 25), candy: p34(4, 12), mini: p34(3, 9), cherry: p34(2, 6) },
    any7: p34(7, 27),
    blizzard: { p: 0.07, targets: { r7: 3, g7: 2, b7: 1, tower: 3, store: 3, snowman: 2 } },
    golf: { ev: 21 },
    feature: "Blizzard: snow buries random spots and melts into matching symbols. Glow golf balls on the first three reels start Elaine's Glow Putt.",
  };
  // 4. Junk Store Jackpot: 4x4, 77 lines, price-tag multipliers.
  M.junk = {
    id: 'junk', name: 'Junk Store Jackpot', lvl: 17, type: 'lines', reels: 4, rows: 4, minBet: 1, D: 77,
    lines: genLines(4, 4, 77),
    makeup: [0, 1, 2, 3].map(r => Object.assign({ b7: 1, g7: 2, r7: 3, lamp: 3, radio: 4, teacup: 5, candy: 6, mini: 7, cherry: 7 }, on(r, [1, 2], { hat: 2 }), on(r, [0, 3], { pig: 1 }))),
    seed: 2977,
    pays: { b7: p34(77, 400), g7: p34(40, 177), r7: p34(25, 77), lamp: p34(15, 50), radio: p34(10, 35), teacup: p34(8, 25), candy: p34(4, 12), mini: p34(3, 9), cherry: p34(2, 6) },
    any7: p34(7, 27),
    tags: { p: 0.2, table: { 2: 40, 3: 25, 5: 15, 7: 12, 17: 6, 77: 2 } },
    feature: 'Price tags: on a win, Elaine may slap a price tag on it, from 2x to 77x.',
  };
  // 5. Elaine's Easel: 4x3, 27 lines, paintbrush wilds.
  M.easel = {
    id: 'easel', name: "Elaine's Easel", lvl: 27, type: 'lines', reels: 4, rows: 3, minBet: 2, D: 27,
    lines: genLines(4, 3, 27),
    makeup: [0, 1, 2, 3].map(r => Object.assign({ b7: 1, g7: 2, r7: 3, barn: 3, palette: 4, brush: 5, candy: 6, mini: 7, cherry: 7 }, on(r, [1, 2], { hat: 2 }), on(r, [0, 3], { pig: 1 }))),
    seed: 3977,
    pays: { b7: p34(77, 400), g7: p34(40, 177), r7: p34(25, 77), barn: p34(15, 50), palette: p34(10, 35), brush: p34(8, 25), candy: p34(4, 12), mini: p34(3, 9), cherry: p34(2, 6) },
    any7: p34(7, 27),
    paint: { p: 0.1, min: 2, max: 4 },
    feature: 'Brush strokes: Elaine paints random spots into wild hats before the reels pay.',
  };
  // 6. Heavy Metal Mama: 4x4 cluster pays with cascades.
  const cl = a => { const o = {}; a.forEach((v, i) => { o[4 + i] = v; }); return o; };
  M.metal = {
    id: 'metal', name: 'Heavy Metal Mama', lvl: 37, type: 'cluster', reels: 4, rows: 4, minBet: 2, D: 20,
    weights: { b7: 2, g7: 3, r7: 4, guitar: 7, amp: 8, drum: 9, bolt: 10, ticket: 11, hat: 1.4, pig: 0.6 },
    pays: {
      b7: cl([40, 60, 90, 140, 200, 300, 450, 700, 1000, 1500, 2500, 3500]),
      g7: cl([25, 35, 50, 80, 120, 180, 270, 400, 600, 900, 1500, 2000]),
      r7: cl([15, 22, 32, 50, 75, 110, 170, 250, 380, 570, 900, 1200]),
      guitar: cl([10, 14, 20, 30, 45, 70, 100, 150, 220, 330, 500, 700]),
      amp: cl([8, 11, 16, 24, 36, 54, 80, 120, 180, 270, 400, 550]),
      drum: cl([6, 8, 12, 18, 27, 40, 60, 90, 135, 200, 300, 400]),
      bolt: cl([5, 7, 10, 15, 22, 33, 50, 75, 110, 165, 250, 330]),
      ticket: cl([4, 6, 8, 12, 18, 27, 40, 60, 90, 135, 200, 270]),
    },
    minCluster: 4,
    feature: 'Clusters of 4 or more touching symbols pay. Winners smash, new symbols fall, and every encore raises the multiplier.',
  };
  // 7. Double Bacon Diner: 4x4, 77 lines, Bottomless Appetite free spins.
  M.diner = {
    id: 'diner', name: 'Double Bacon Diner', lvl: 57, type: 'lines', reels: 4, rows: 4, minBet: 2, D: 77,
    lines: genLines(4, 4, 77),
    makeup: [0, 1, 2, 3].map(r => Object.assign({ b7: 1, g7: 2, r7: 3, shake: 3, fries: 4, rings: 5, candy: 6, mini: 7, cherry: 7 }, on(r, [1, 2], { hat: 2 }), r === 1 ? { burger: 1 } : r === 2 ? { burger: 2 } : {}, on(r, [0, 3], { pig: 1 }))),
    seed: 4977,
    pays: { b7: p34(150, 1500), g7: p34(80, 700), r7: p34(50, 300), shake: p34(30, 150), fries: p34(20, 100), rings: p34(12, 60), candy: p34(2, 8), mini: p34(1, 5), cherry: p34(1, 3) },
    any7: p34(20, 150),
    free: { sym: 'burger', spins: 7, retrigger: 2, more: 3, cap: 77 },
    feature: 'Burgers on reels 2 and 3 serve Bottomless Appetite: 7 free spins, and every burger she eats adds 1x to the multiplier.',
  };
  // 8. Elaine's Jukebox: 4 reels of 2 to 4 rows, ways pays, jukebox parts collection.
  M.jukebox = {
    id: 'jukebox', name: "Elaine's Jukebox", lvl: 77, type: 'ways', reels: 4, rows: 4, minBet: 3, D: 30,
    heights: { 2: 25, 3: 40, 4: 35 },
    makeup: [0, 1, 2, 3].map(r => Object.assign({ b7: 1, g7: 2, r7: 3, record: 3, mic: 4, note: 5, candy: 6, mini: 7, cherry: 7 }, on(r, [1, 2], { hat: 2 }), on(r, [0, 3], { pig: 1 }), r === 2 ? { wrench: 1 } : {})),
    seed: 5977,
    pays: {
      b7: p34(30, 300), g7: p34(20, 150), r7: p34(12, 80),
      record: p34(8, 50), mic: p34(6, 35), note: p34(5, 25),
      candy: p34(2, 10), mini: p34(1.5, 7), cherry: p34(1, 5),
    },
    parts: { sym: 'wrench', need: 7, spins: 7, mult: 7 },
    feature: 'Up to 256 ways. Every jukebox part you find is kept. Collect all 7 to fix the jukebox: 7 encore spins with every win x7.',
  };
  const ORDER = ['nanny', 'toychest', 'classic', 'simple', 'pipestone', 'junk', 'easel', 'metal', 'diner', 'jukebox'];
  ORDER.forEach(id => {
    const m = M[id];
    if (m.makeup) m.strips = m.makeup.map((mk, i) => buildStrip(mk, m.seed + i * 77));
    if (m.scale == null) m.scale = 1;
    if (!m.jpSym) m.jpSym = 'pig';
    if (!m.wild) m.wild = 'hat';
  });
  // Tuned by tools/sim.js: line pays scale (machine returns about 98%), free-spin multiplier (free spins return 125%),
  // and the extra pig-rush chance that brings the Cookie Jar about every 40 spins.
  const SCALES = { toychest: 0.631, classic: 0.629, simple: 0.563, nanny: 0.71, pipestone: 0.82, junk: 0.789, easel: 0.735, metal: 2.117, diner: 0.652, jukebox: 1.105 };
  const FREE_MULT = { toychest: 2.813, classic: 2.593, simple: 2.477, nanny: 3.633, pipestone: 2.794, junk: 2.326, easel: 2.577, metal: 2.756, diner: 2.993, jukebox: 3.804 };
  const JAR_BOOST = { toychest: 0.0077, classic: 0.0111, simple: 0.0087, nanny: 0.0089, pipestone: 0.0097, junk: 0.0057, easel: 0.0093, metal: 0.0149, diner: 0.0034, jukebox: 0.0082 };
  for (const k in SCALES) { M[k].scale = SCALES[k]; M[k].freeMult = FREE_MULT[k]; M[k].jarBoost = JAR_BOOST[k]; }

  // ---------- evaluation ----------
  function windowAt(m, stops, heights) {
    return stops.map((p, r) => {
      const s = m.strips[r], n = s.length, h = heights ? heights[r] : m.rows, out = [];
      for (let k = 0; k < h; k++) out.push(s[(p - 1 + k + n) % n]);
      return out;
    });
  }
  function evalLines(m, grid, unit) {
    const isWild = s => s === m.wild;
    const wins = []; let total = 0;
    const L = m.lines.length;
    for (let li = 0; li < L; li++) {
      const rows = m.lines[li], first = grid[0][rows[0]];
      if (!m.pays[first] && !SEVENS.has(first) && !(m.mixes && m.mixes.some(x => x.set.includes(first)))) continue;
      let c = 1; while (c < rows.length) { const s = grid[c][rows[c]]; if (s === first || isWild(s)) c++; else break; }
      let best = null;
      const pt = m.pays[first];
      if (pt) { for (let k = c; k >= 1; k--) if (pt[k]) { best = { sym: first, count: k, mult: pt[k] }; break; } }
      if (m.mixes) for (const mx of m.mixes) {
        if (!mx.set.includes(first)) continue;
        let k = 1; while (k < rows.length && (mx.set.includes(grid[k][rows[k]]) || isWild(grid[k][rows[k]]))) k++;
        for (let j = k; j >= 2; j--) if (mx.pays[j]) { if (!best || mx.pays[j] > best.mult) best = { sym: mx.id, count: j, mult: mx.pays[j] }; break; }
      }
      if (m.any7 && SEVENS.has(first)) {
        let k = 1; while (k < rows.length) { const s = grid[k][rows[k]]; if (SEVENS.has(s) || isWild(s)) k++; else break; }
        for (let j = k; j >= 3; j--) if (m.any7[j]) { if (!best || m.any7[j] > best.mult) best = { sym: 'any7', count: j, mult: m.any7[j] }; break; }
      }
      if (best) {
        const win = best.mult * unit; total += win;
        wins.push({ line: li, sym: best.sym, count: best.count, mult: best.mult, win, cells: rows.slice(0, best.count).map((row, reel) => [reel, row]) });
      }
    }
    return { wins, total };
  }
  function evalWays(m, grid, unit) {
    const isWild = s => s === m.wild;
    const wins = []; let total = 0;
    const firsts = [...new Set(grid[0])].filter(s => m.pays[s]);
    for (const s of firsts) {
      let ways = 1, k = 0; const cells = [];
      for (let r = 0; r < grid.length; r++) {
        let n = 0; grid[r].forEach((x, row) => { if (x === s || isWild(x)) { n++; cells.push([r, row]); } });
        if (!n) break; ways *= n; k++;
      }
      if (k >= 3 && m.pays[s][k]) {
        const keep = cells.filter(c => c[0] < k), win = m.pays[s][k] * ways * unit; total += win;
        wins.push({ sym: s, count: k, ways, mult: m.pays[s][k] * ways, win, cells: keep });
      }
    }
    return { wins, total };
  }
  function findClusters(m, grid) {
    const isWild = s => s === m.wild;
    const C = grid.length, R = grid[0].length, out = [], seen = new Set();
    for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) {
      const s = grid[c][r];
      if (!m.pays[s] || seen.has(s + c + ',' + r)) continue;
      const stack = [[c, r]], cells = [], mine = new Set([c + ',' + r]);
      while (stack.length) {
        const [x, y] = stack.pop(); cells.push([x, y]); if (grid[x][y] === s) seen.add(s + x + ',' + y);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, key = nx + ',' + ny;
          if (nx < 0 || ny < 0 || nx >= C || ny >= R || mine.has(key)) continue;
          const t = grid[nx][ny]; if (t === s || isWild(t)) { mine.add(key); stack.push([nx, ny]); }
        }
      }
      if (cells.filter(([x, y]) => grid[x][y] === s).length >= 2 && cells.length >= m.minCluster) out.push({ sym: s, cells, size: cells.length });
    }
    return out;
  }
  function clusterPay(m, sym, size) { const t = m.pays[sym]; return t[Math.min(size, 15)] || 0; }

  function scatterCells(grid, sym) { const out = []; grid.forEach((col, r) => col.forEach((s, row) => { if (s === sym) out.push([r, row]); })); return out; }
  // Strip machines: the scatter must show on every reel that carries it. Cluster machine: three anywhere.
  const reelsWith = (m, sym) => m.makeup.map((mk, r) => (mk[sym] ? r : -1)).filter(r => r >= 0);
  function allReels(m, grid, sym) { const cells = scatterCells(grid, sym); const need = reelsWith(m, sym); return { hit: need.every(r => grid[r].includes(sym)), cells }; }
  function jackpotHit(m, grid) {
    if (m.type === 'cluster') { const cells = scatterCells(grid, m.jpSym); return { hit: cells.length >= 3, cells }; }
    return allReels(m, grid, m.jpSym);
  }

  // One paid or free spin. opts: { lucky, mult (free-spin multiplier), free (true during free spins) }
  function drawOutcome(m, bet, rand, opts) {
    const unit = bet * m.scale / m.D, mult = opts.mult || 1;
    if (m.type === 'cluster') {
      let grid = Array.from({ length: m.reels }, () => Array.from({ length: m.rows }, () => weighted(m.weights, rand)));
      const before = opts.sophie ? grid.map(c => c.slice()) : null;
      if (opts.sophie || (!opts.free && m.jarBoost && rand() < m.jarBoost)) {
        for (let k = scatterCells(grid, m.jpSym).length; k < 3; k++) { let x, y; do { x = Math.floor(rand() * m.reels); y = Math.floor(rand() * m.rows); } while (grid[x][y] === m.jpSym); grid[x][y] = m.jpSym; }
      }
      const jp = jackpotHit(m, grid);
      const steps = []; let total = 0, cm = 1, g = grid;
      for (let n = 0; n < 30; n++) {
        const cls = findClusters(m, g); if (!cls.length) break;
        let win = 0; cls.forEach(k => { k.win = clusterPay(m, k.sym, k.size) * unit * cm * mult; win += k.win; });
        const remove = new Set(); cls.forEach(k => k.cells.forEach(([x, y]) => remove.add(x + ',' + y)));
        const next = g.map((col, x) => {
          const keep = col.filter((_, y) => !remove.has(x + ',' + y));
          const add = Array.from({ length: m.rows - keep.length }, () => weighted(m.weights, rand));
          return add.concat(keep);
        });
        steps.push({ grid: g, clusters: cls, win, cm, remove: [...remove].map(k => k.split(',').map(Number)), next });
        total += win; g = next; cm++;
      }
      const sophie = before ? before.map((c, x) => c.some((v, y) => v !== grid[x][y]) ? x : -1).filter(x => x >= 0) : null;
      return { grid, final: g, steps, total: Math.round(total), wins: [], jackpot: jp.hit, pigCells: jp.cells, cascades: steps.length, before, sophie };
    }
    const heights = m.heights ? m.strips.map(() => Number(weighted(m.heights, rand))) : null;
    const stops = m.strips.map(s => Math.floor(rand() * s.length));
    let grid = windowAt(m, stops, heights);
    // Pig rush: now and then a reel is nudged to a real pig position so the Cookie Jar comes about every 70 spins.
    const before = opts.sophie ? grid : null, sophie = opts.sophie ? [] : null;
    if (opts.sophie || (!opts.free && m.jarBoost && rand() < m.jarBoost)) {
      reelsWith(m, m.jpSym).forEach(r => {
        if (grid[r].includes(m.jpSym)) return;
        const s = m.strips[r], n = s.length, pigs = [];
        s.forEach((x, i) => { if (x === m.jpSym) pigs.push(i); });
        const row = Math.floor(rand() * grid[r].length), i = pigs[Math.floor(rand() * pigs.length)];
        stops[r] = (i - row + 1 + n) % n;
        if (sophie) sophie.push(r);
      });
      grid = windowAt(m, stops, heights);
    }
    // Nanny's Nudge: on a losing spin, Nanny may push one reel a notch up or down to a real winning position.
    let nudged = null;
    if (m.nudge && !opts.sophie && m.type === 'lines' && rand() < m.nudge.p && evalLines(m, grid, unit).total === 0) {
      const opts2 = [];
      for (let r = 0; r < m.reels; r++) for (const d of [1, -1]) {
        const s2 = stops.slice(), n = m.strips[r].length; s2[r] = (s2[r] + d + n) % n;
        const g2 = windowAt(m, s2, heights);
        if (evalLines(m, g2, unit).total > 0) opts2.push({ r, d, s2, g2 });
      }
      if (opts2.length) { const c = opts2[Math.floor(rand() * opts2.length)]; nudged = { reel: c.r, dir: c.d, before: grid }; stops.splice(0, stops.length, ...c.s2); grid = c.g2; }
    }
    let feature = null;
    if (m.blizzard && rand() < m.blizzard.p) {
      const target = weighted(m.blizzard.targets, rand), k = 3 + Math.floor(rand() * 4), cells = [];
      for (let t = 0; t < 40 && cells.length < k; t++) {
        const r = Math.floor(rand() * m.reels), row = Math.floor(rand() * grid[r].length);
        if (![m.jpSym, 'golf'].includes(grid[r][row]) && !cells.some(c => c[0] === r && c[1] === row)) cells.push([r, row]);
      }
      cells.forEach(([r, row]) => { grid[r][row] = target; });
      feature = { type: 'blizzard', cells, target };
    }
    if (m.paint && rand() < m.paint.p) {
      const k = m.paint.min + Math.floor(rand() * (m.paint.max - m.paint.min + 1)), cells = [];
      for (let t = 0; t < 40 && cells.length < k; t++) {
        const r = 1 + Math.floor(rand() * (m.reels - 1)), row = Math.floor(rand() * grid[r].length);
        if (grid[r][row] !== m.jpSym && !cells.some(c => c[0] === r && c[1] === row)) cells.push([r, row]);
      }
      cells.forEach(([r, row]) => { grid[r][row] = 'hat'; });
      feature = { type: 'paint', cells };
    }
    const ev = m.type === 'ways' ? evalWays(m, grid, unit) : evalLines(m, grid, unit);
    let total = ev.total * mult;
    if (m.tags && total > 0 && rand() < m.tags.p) { const tag = Number(weighted(m.tags.table, rand)); total *= tag; feature = { type: 'tag', tag }; }
    const jp = jackpotHit(m, grid);
    const out = { grid, stops, heights, wins: ev.wins, total: Math.round(total), jackpot: jp.hit, pigCells: jp.cells, feature, before, sophie };
    if (m.golf) { const g = allReels(m, grid, 'golf'); out.golfCells = g.cells; out.putt = g.hit; }
    if (m.free) { const b = allReels(m, grid, m.free.sym); out.burgerCells = b.cells; out.burgers = b.cells.length; out.freeTrigger = !opts.free && b.hit; out.retrigger = opts.free && b.cells.length >= m.free.retrigger; }
    if (m.parts) { const w = scatterCells(grid, m.parts.sym); out.partCells = w; out.parts = w.length; }
    if (m.sky) { const k = allReels(m, grid, m.sky.sym); out.skyCells = k.cells; out.skyHit = k.hit; }
    if (m.pick) { const k = allReels(m, grid, m.pick.sym); out.pickCells = k.cells; out.pickHit = k.hit; }
    if (nudged) out.nudge = nudged;
    if (m.type === 'lines' && m.reels === 3) {
      out.near = m.lines.some(rows => { const a = grid[0][rows[0]], b = grid[1][rows[1]], c = grid[2][rows[2]]; return SEVENS.has(a) && (SEVENS.has(b) || b === 'hat') && !SEVENS.has(c); });
    }
    return out;
  }
  // Rough extra value of bonuses, in bets, used only to rank Lucky Spin draws.
  function bonusValue(m, o) { return (o.jackpot ? JACKPOT_EV : 0) + (o.putt ? m.golf.ev : 0) + (o.skyHit ? m.sky.ev : 0) + (o.pickHit ? m.pick.ev : 0) + (o.freeTrigger ? 15 : 0) + (o.parts ? 1 : 0); }
  // lucky = every 7th spin: draw twice, keep the better result.
  function spin(id, bet, rand, opts = {}) {
    const m = M[id];
    let best = drawOutcome(m, bet, rand, opts);
    if (opts.lucky && !opts.sophie) {
      const d = drawOutcome(m, bet, rand, opts);
      if (d.total + bonusValue(m, d) * bet > best.total + bonusValue(m, best) * bet) best = d;
    }
    return best;
  }

  // ---------- Glow Putt: prize for each of 7 holes, in bets ----------
  const PUTT = { holes: [1, 1.5, 2, 2.5, 3, 4, 5], hio: 7, miss: 0.25 };

  const Logic = { M, ORDER, NAMES, SEVENS, JACKPOTS, JACKPOT_EV, FREE_RTP, PUTT, windowAt, spin, drawOutcome, pickTier, cookieBoard, rng, weighted, findClusters, genLines };
  if (typeof module !== 'undefined' && module.exports) module.exports = Logic; else root.Logic = Logic;
})(this);

// Lady Elaine's 7s — slot math for every machine.
// Pure functions only, so the same file runs in the browser and in tools/sim.js.
(function (root) {
  'use strict';

  const SEVENS = new Set(['r7', 'g7', 'b7']);
  const NAMES = {
    b7: 'Diamond 7', g7: 'Gold 7', r7: 'Red 7', hat: "Elaine's hat", pig: 'Pig cookie jar',
    cherry: 'Cherry', mini: 'Chocolate mini', candy: 'Crunch bar', guitar: 'Metal guitar', burger: 'Double bacon burger',
    tower: 'Water tower', store: 'Main Street storefront', snowman: 'Snowman', golf: 'Glow golf ball',
    lamp: 'Junk-store lamp', radio: 'Tube radio', teacup: 'Depression-glass teacup',
    barn: 'Prairie barn', palette: 'Paint palette', brush: 'Paintbrush',
    amp: 'Amplifier', drum: 'Drum', bolt: 'Lightning bolt', ticket: 'Concert ticket',
    fries: 'Fries', rings: 'Onion rings', shake: 'Milkshake',
    record: 'Record', mic: 'Microphone', note: 'Music note', wrench: 'Jukebox part',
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
      if ((a === b && a !== 'mini') || (a === 'pig' && b === 'pig')) {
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
  // bonus: the average extra a player earns in the jackpot's mini-game (Yard Sale, Junk Store, Jukebox).
  const JACKPOTS = [
    // Most Cookie Jars lead to a mini-game (about 9 in 10), so jackpots are frequent and modest.
    { name: 'Mini',  base: 5,   odds: 0.10, feed: 0.002,  bonus: 1,    game: null },
    { name: 'Minor', base: 10,  odds: 0.62, feed: 0.0015, bonus: 1.25, game: 'yard' },
    { name: 'Major', base: 25,  odds: 0.24, feed: 0.001,  bonus: 1.25, game: 'junk' },
    { name: 'Grand', base: 100, odds: 0.04, feed: 0.0005, bonus: 1.2,  game: 'jukebox' },
  ];
  const JACKPOT_EV = JACKPOTS.reduce((a, j) => a + j.odds * j.base * j.bonus, 0);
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

  // ---------- machines ----------
  const p35 = (a, b, c) => ({ 3: a, 4: b, 5: c });
  const M = {};
  // 1. Lucky Lady Classic: 3x3, 7 lines. Math unchanged from the first prototype.
  M.classic = {
    id: 'classic', name: 'Lucky Lady Classic', lvl: 1, type: 'lines', reels: 3, rows: 3, minBet: 0, D: 7, scale: 1,
    lines: [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0], [0, 1, 0], [2, 1, 2]],
    makeup: [
      { b7: 1, g7: 2, r7: 3, guitar: 4, burger: 5, candy: 6, mini: 7, cherry: 6, pig: 2 },
      { b7: 1, g7: 2, r7: 4, guitar: 4, burger: 5, candy: 6, mini: 5, cherry: 7, pig: 2, hat: 2 },
      { b7: 1, g7: 2, r7: 3, guitar: 4, burger: 5, candy: 6, mini: 7, cherry: 6, pig: 2 },
    ],
    seed: 7777,
    pays: { b7: { 3: 777 }, g7: { 3: 177 }, r7: { 3: 77 }, guitar: { 3: 27 }, burger: { 3: 17 }, candy: { 3: 12 }, mini: { 3: 7 }, cherry: { 2: 3, 3: 7 } },
    any7: { 3: 27 }, 
    feature: 'Elaine\'s hat is wild on the middle reel. Pig cookie jars on all three reels open the Cookie Jar.',
  };
  // 2. Pipestone Main Street: 5x3, 77 lines, Blizzard respins, Glow Putt bonus.
  M.pipestone = {
    id: 'pipestone', name: 'Pipestone Main Street', lvl: 7, type: 'lines', reels: 5, rows: 3, minBet: 1, D: 77,
    lines: genLines(5, 3, 77),
    makeup: [0, 1, 2, 3, 4].map(r => Object.assign({ b7: 1, g7: 2, r7: 3, tower: 3, store: 4, snowman: 5, candy: 6, mini: 7, cherry: 7 }, r >= 1 && r <= 3 ? { hat: 2, golf: 2 } : {}, r % 2 === 0 ? { pig: 2 } : {})),
    seed: 1977,
    pays: { b7: p35(50, 200, 777), g7: p35(30, 100, 377), r7: p35(20, 60, 177), tower: p35(15, 40, 120), store: p35(10, 30, 90), snowman: p35(8, 20, 60), candy: p35(4, 10, 30), mini: p35(3, 8, 20), cherry: p35(2, 6, 15) },
    any7: p35(7, 17, 77),
    blizzard: { p: 0.07, targets: { r7: 3, g7: 2, b7: 1, tower: 3, store: 3, snowman: 2 } },
    golf: { ev: 20 },
    feature: 'Blizzard: snow buries random spots and melts into matching symbols. Three glow golf balls start Elaine\'s Glow Putt.',
  };
  // 3. Junk Store Jackpot: 5x4, 177 lines, price-tag multipliers.
  M.junk = {
    id: 'junk', name: 'Junk Store Jackpot', lvl: 17, type: 'lines', reels: 5, rows: 4, minBet: 1, D: 177,
    lines: genLines(5, 4, 177),
    makeup: [0, 1, 2, 3, 4].map(r => Object.assign({ b7: 1, g7: 2, r7: 3, lamp: 3, radio: 4, teacup: 5, candy: 6, mini: 7, cherry: 7 }, r >= 1 && r <= 3 ? { hat: 2 } : {}, r % 2 === 0 ? { pig: r === 2 ? 1 : 2 } : {})),
    seed: 2977,
    pays: { b7: p35(50, 200, 777), g7: p35(30, 100, 377), r7: p35(20, 60, 177), lamp: p35(15, 40, 120), radio: p35(10, 30, 90), teacup: p35(8, 20, 60), candy: p35(4, 10, 30), mini: p35(3, 8, 20), cherry: p35(2, 6, 15) },
    any7: p35(7, 17, 77),
    tags: { p: 0.2, table: { 2: 40, 3: 25, 5: 15, 7: 12, 17: 6, 77: 2 } },
    feature: 'Price tags: on a win, Elaine may slap a price tag on it, from 2x to 77x.',
  };
  // 4. Elaine's Easel: 5x3, 77 lines, paintbrush wilds.
  M.easel = {
    id: 'easel', name: "Elaine's Easel", lvl: 27, type: 'lines', reels: 5, rows: 3, minBet: 2, D: 77,
    lines: genLines(5, 3, 77),
    makeup: [0, 1, 2, 3, 4].map(r => Object.assign({ b7: 1, g7: 2, r7: 3, barn: 3, palette: 4, brush: 5, candy: 6, mini: 7, cherry: 7 }, r >= 1 && r <= 3 ? { hat: 2 } : {}, r % 2 === 0 ? { pig: 2 } : {})),
    seed: 3977,
    pays: { b7: p35(50, 200, 777), g7: p35(30, 100, 377), r7: p35(20, 60, 177), barn: p35(15, 40, 120), palette: p35(10, 30, 90), brush: p35(8, 20, 60), candy: p35(4, 10, 30), mini: p35(3, 8, 20), cherry: p35(2, 6, 15) },
    any7: p35(7, 17, 77),
    paint: { p: 0.1, min: 2, max: 5 },
    feature: 'Brush strokes: Elaine paints random spots into wild hats before the reels pay.',
  };
  // 5. Heavy Metal Mama: 7x7 cluster pays with cascades.
  const cl = a => { const o = {}; a.forEach((v, i) => { o[5 + i] = v; }); return o; };
  M.metal = {
    id: 'metal', name: 'Heavy Metal Mama', lvl: 37, type: 'cluster', reels: 7, rows: 7, minBet: 2, D: 100,
    weights: { b7: 2, g7: 3, r7: 4, guitar: 7, amp: 8, drum: 9, bolt: 10, ticket: 11, hat: 1.2, pig: 0.35 },
    pays: {
      b7: cl([40, 60, 90, 140, 200, 300, 450, 700, 1000, 1500, 2500]),
      g7: cl([25, 35, 50, 80, 120, 180, 270, 400, 600, 900, 1500]),
      r7: cl([15, 22, 32, 50, 75, 110, 170, 250, 380, 570, 900]),
      guitar: cl([10, 14, 20, 30, 45, 70, 100, 150, 220, 330, 500]),
      amp: cl([8, 11, 16, 24, 36, 54, 80, 120, 180, 270, 400]),
      drum: cl([6, 8, 12, 18, 27, 40, 60, 90, 135, 200, 300]),
      bolt: cl([5, 7, 10, 15, 22, 33, 50, 75, 110, 165, 250]),
      ticket: cl([4, 6, 8, 12, 18, 27, 40, 60, 90, 135, 200]),
    },
    minCluster: 5,
    feature: 'Clusters of 5 or more pay. Winners smash, new symbols fall, and every encore raises the multiplier.',
  };
  // 6. Double Bacon Diner: 5x5, 777 lines, Bottomless Appetite free spins.
  M.diner = {
    id: 'diner', name: 'Double Bacon Diner', lvl: 57, type: 'lines', reels: 5, rows: 5, minBet: 2, D: 777,
    lines: genLines(5, 5, 777),
    makeup: [0, 1, 2, 3, 4].map(r => Object.assign({ b7: 1, g7: 2, r7: 3, shake: 3, fries: 4, rings: 5, candy: 6, mini: 7, cherry: 7 }, r >= 1 && r <= 3 ? { hat: 2, burger: 2 } : {}, r % 2 === 0 ? { pig: 1 } : {})),
    seed: 4977,
    pays: { b7: p35(300, 1500, 7777), g7: p35(150, 700, 3777), r7: p35(90, 400, 1777), shake: p35(60, 200, 777), fries: p35(40, 140, 500), rings: p35(25, 90, 300), candy: p35(2, 6, 20), mini: p35(1, 4, 12), cherry: p35(1, 3, 8) },
    any7: p35(30, 120, 777),
    free: { sym: 'burger', spins: 7, retrigger: 2, more: 3, cap: 77 },
    feature: 'Three burgers serve Bottomless Appetite: 7 free spins, and every burger she eats adds 1x to the multiplier.',
  };
  // 7. Elaine's Jukebox: 7 reels of 2 to 5 rows, ways pays, jukebox parts collection.
  M.jukebox = {
    id: 'jukebox', name: "Elaine's Jukebox", lvl: 77, type: 'ways', reels: 7, rows: 5, minBet: 3, D: 400,
    heights: { 2: 20, 3: 35, 4: 30, 5: 15 },
    makeup: [0, 1, 2, 3, 4, 5, 6].map(r => Object.assign({ b7: 1, g7: 2, r7: 3, record: 3, mic: 4, note: 5, candy: 6, mini: 7, cherry: 7 }, r >= 1 && r <= 5 ? { hat: 2 } : {}, r % 3 === 0 ? { pig: 2 } : {}, r === 3 ? { wrench: 1 } : {})),
    seed: 5977,
    pays: {
      b7: { 3: 20, 4: 50, 5: 120, 6: 300, 7: 777 }, g7: { 3: 12, 4: 30, 5: 80, 6: 200, 7: 500 }, r7: { 3: 8, 4: 20, 5: 50, 6: 120, 7: 300 },
      record: { 3: 6, 4: 15, 5: 35, 6: 80, 7: 200 }, mic: { 3: 5, 4: 12, 5: 28, 6: 60, 7: 150 }, note: { 3: 4, 4: 10, 5: 22, 6: 50, 7: 120 },
      candy: { 3: 2, 4: 5, 5: 12, 6: 25, 7: 60 }, mini: { 3: 1.5, 4: 4, 5: 9, 6: 20, 7: 45 }, cherry: { 3: 1, 4: 3, 5: 7, 6: 15, 7: 35 },
    },
    parts: { sym: 'wrench', need: 7, spins: 7, mult: 7 },
    feature: 'Up to 78,125 ways. Every jukebox part you find is kept. Collect all 7 to fix the jukebox: 7 encore spins with every win x7.',
  };
  const ORDER = ['classic', 'pipestone', 'junk', 'easel', 'metal', 'diner', 'jukebox'];
  ORDER.forEach(id => {
    const m = M[id];
    if (m.makeup) m.strips = m.makeup.map((mk, i) => buildStrip(mk, m.seed + i * 77));
    if (m.scale == null) m.scale = 1;
  });
  // Tuned by tools/sim.js so each machine returns about 96% over the long run.
  const SCALES = { classic: 0.795, pipestone: 1.338, junk: 0.988, easel: 1.017, metal: 6.648, diner: 0.275, jukebox: 6.033 };
  for (const k in SCALES) M[k].scale = SCALES[k];
  // Extra chance per paid spin of a pig rush, tuned so the Cookie Jar lands about once every 70 spins.
  const JAR_BOOST = { classic: 0.009, pipestone: 0.011, junk: 0.01, easel: 0.011, metal: 0.01, diner: 0.012, jukebox: 0.009 };
  for (const k in JAR_BOOST) M[k].jarBoost = JAR_BOOST[k];

  // ---------- evaluation ----------
  function windowAt(m, stops, heights) {
    return stops.map((p, r) => {
      const s = m.strips[r], n = s.length, h = heights ? heights[r] : m.rows, out = [];
      for (let k = 0; k < h; k++) out.push(s[(p - 1 + k + n) % n]);
      return out;
    });
  }
  const isWild = s => s === 'hat';
  function evalLines(m, grid, unit) {
    const wins = []; let total = 0;
    const L = m.lines.length;
    for (let li = 0; li < L; li++) {
      const rows = m.lines[li], first = grid[0][rows[0]];
      if (!m.pays[first] && !SEVENS.has(first)) continue;
      let c = 1; while (c < rows.length) { const s = grid[c][rows[c]]; if (s === first || isWild(s)) c++; else break; }
      let best = null;
      const pt = m.pays[first];
      if (pt) { for (let k = c; k >= 2; k--) if (pt[k]) { best = { sym: first, count: k, mult: pt[k] }; break; } }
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
    if (m.type === 'cluster') { const cells = scatterCells(grid, 'pig'); return { hit: cells.length >= 3, cells }; }
    return allReels(m, grid, 'pig');
  }

  // One paid or free spin. opts: { lucky, mult (free-spin multiplier), free (true during free spins) }
  function drawOutcome(m, bet, rand, opts) {
    const unit = bet * m.scale / m.D, mult = opts.mult || 1;
    if (m.type === 'cluster') {
      let grid = Array.from({ length: m.reels }, () => Array.from({ length: m.rows }, () => weighted(m.weights, rand)));
      if (!opts.free && m.jarBoost && rand() < m.jarBoost) {
        for (let k = scatterCells(grid, 'pig').length; k < 3; k++) { let x, y; do { x = Math.floor(rand() * m.reels); y = Math.floor(rand() * m.rows); } while (grid[x][y] === 'pig'); grid[x][y] = 'pig'; }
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
      return { grid, final: g, steps, total: Math.round(total), wins: [], jackpot: jp.hit, pigCells: jp.cells, cascades: steps.length };
    }
    const heights = m.heights ? m.strips.map(() => Number(weighted(m.heights, rand))) : null;
    const stops = m.strips.map(s => Math.floor(rand() * s.length));
    let grid = windowAt(m, stops, heights);
    // Pig rush: now and then a reel is nudged to a real pig position so the Cookie Jar comes about every 70 spins.
    if (!opts.free && m.jarBoost && rand() < m.jarBoost) {
      reelsWith(m, 'pig').forEach(r => {
        if (grid[r].includes('pig')) return;
        const s = m.strips[r], n = s.length, pigs = [];
        s.forEach((x, i) => { if (x === 'pig') pigs.push(i); });
        const row = Math.floor(rand() * grid[r].length), i = pigs[Math.floor(rand() * pigs.length)];
        stops[r] = (i - row + 1 + n) % n;
      });
      grid = windowAt(m, stops, heights);
    }
    let feature = null;
    if (m.blizzard && rand() < m.blizzard.p) {
      const target = weighted(m.blizzard.targets, rand), k = 3 + Math.floor(rand() * 4), cells = [];
      for (let t = 0; t < 40 && cells.length < k; t++) {
        const r = Math.floor(rand() * m.reels), row = Math.floor(rand() * grid[r].length);
        if (!['pig', 'golf'].includes(grid[r][row]) && !cells.some(c => c[0] === r && c[1] === row)) cells.push([r, row]);
      }
      cells.forEach(([r, row]) => { grid[r][row] = target; });
      feature = { type: 'blizzard', cells, target };
    }
    if (m.paint && rand() < m.paint.p) {
      const k = m.paint.min + Math.floor(rand() * (m.paint.max - m.paint.min + 1)), cells = [];
      for (let t = 0; t < 40 && cells.length < k; t++) {
        const r = 1 + Math.floor(rand() * (m.reels - 1)), row = Math.floor(rand() * grid[r].length);
        if (grid[r][row] !== 'pig' && !cells.some(c => c[0] === r && c[1] === row)) cells.push([r, row]);
      }
      cells.forEach(([r, row]) => { grid[r][row] = 'hat'; });
      feature = { type: 'paint', cells };
    }
    const ev = m.type === 'ways' ? evalWays(m, grid, unit) : evalLines(m, grid, unit);
    let total = ev.total * mult;
    if (m.tags && total > 0 && rand() < m.tags.p) { const tag = Number(weighted(m.tags.table, rand)); total *= tag; feature = { type: 'tag', tag }; }
    const jp = jackpotHit(m, grid);
    const out = { grid, stops, heights, wins: ev.wins, total: Math.round(total), jackpot: jp.hit, pigCells: jp.cells, feature };
    if (m.golf) { const g = allReels(m, grid, 'golf'); out.golfCells = g.cells; out.putt = g.hit; }
    if (m.free) { const b = allReels(m, grid, m.free.sym); out.burgerCells = b.cells; out.burgers = b.cells.length; out.freeTrigger = !opts.free && b.hit; out.retrigger = opts.free && b.cells.length >= m.free.retrigger; }
    if (m.parts) { const w = scatterCells(grid, m.parts.sym); out.partCells = w; out.parts = w.length; }
    if (m.type === 'lines' && m.reels === 3) {
      out.near = m.lines.some(rows => { const a = grid[0][rows[0]], b = grid[1][rows[1]], c = grid[2][rows[2]]; return SEVENS.has(a) && (SEVENS.has(b) || b === 'hat') && !SEVENS.has(c); });
    }
    return out;
  }
  // Rough extra value of bonuses, in bets, used only to rank Lucky Spin draws.
  function bonusValue(m, o) { return (o.jackpot ? JACKPOT_EV : 0) + (o.putt ? m.golf.ev : 0) + (o.freeTrigger ? 15 : 0) + (o.parts ? 1 : 0); }
  // lucky = every 7th spin: draw twice, keep the better result.
  function spin(id, bet, rand, opts = {}) {
    const m = M[id];
    let best = drawOutcome(m, bet, rand, opts);
    if (opts.lucky) {
      const d = drawOutcome(m, bet, rand, opts);
      if (d.total + bonusValue(m, d) * bet > best.total + bonusValue(m, best) * bet) best = d;
    }
    return best;
  }

  // ---------- Glow Putt: prize for each of 7 holes, in bets ----------
  const PUTT = { holes: [1, 1.5, 2, 2.5, 3, 4, 5], hio: 7, miss: 0.25 };

  const Logic = { M, ORDER, NAMES, SEVENS, JACKPOTS, JACKPOT_EV, PUTT, windowAt, spin, drawOutcome, pickTier, cookieBoard, rng, weighted, findClusters, genLines };
  if (typeof module !== 'undefined' && module.exports) module.exports = Logic; else root.Logic = Logic;
})(this);

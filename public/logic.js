// Lady Elaine's 7s — slot math for Lucky Lady Classic.
// Pure functions only, so the same file runs in the browser and in tools/sim.js.
(function (root) {
  'use strict';

  // Symbols. "hat" is Elaine's sun hat: wild, middle reel only. "pig" is the cookie jar scatter.
  const SYMBOLS = {
    b7:     { name: 'Diamond 7',          seven: true },
    g7:     { name: 'Gold 7',             seven: true },
    r7:     { name: 'Red 7',              seven: true },
    guitar: { name: 'Metal guitar' },
    burger: { name: 'Double bacon burger' },
    candy:  { name: 'Crunch bar' },
    mini:   { name: 'Chocolate mini' },
    cherry: { name: 'Cherry' },
    hat:    { name: "Elaine's hat (wild)" },
    pig:    { name: 'Pig cookie jar' },
  };

  // Line pays, in multiples of the line bet (total bet / 7).
  const PAYS = { b7: 777, g7: 177, r7: 77, guitar: 27, burger: 17, candy: 12, mini: 7, cherry: 7 };
  const ANY7 = 27;
  const TWO_CHERRIES = 3;

  // Seven paylines over the 3x3 window: row index for each reel.
  const LINES = [
    [1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0], [0, 1, 0], [2, 1, 2],
  ];

  // Reel strip makeup. Order is fixed by a seeded shuffle so strips never change between visits.
  const MAKEUP = [
    { b7: 1, g7: 2, r7: 3, guitar: 4, burger: 5, candy: 6, mini: 7, cherry: 6, pig: 2 },
    { b7: 1, g7: 2, r7: 4, guitar: 4, burger: 5, candy: 6, mini: 5, cherry: 7, pig: 2, hat: 2 },
    { b7: 1, g7: 2, r7: 3, guitar: 4, burger: 5, candy: 6, mini: 7, cherry: 6, pig: 2 },
  ];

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
  const STRIPS = MAKEUP.map((m, i) => buildStrip(m, 7777 + i * 77));

  // Window: grid[reel][row] for a set of stop positions (stop = middle row).
  function windowAt(stops) {
    return stops.map((p, r) => { const s = STRIPS[r], n = s.length; return [s[(p - 1 + n) % n], s[p], s[(p + 1) % n]]; });
  }

  function evalLine(a, b, c) {
    if (a === 'pig' || b === 'pig' || c === 'pig') {
      // Two cherries still count if the pig is on the third reel.
      if (a === 'cherry' && (b === 'cherry' || b === 'hat')) return { mult: TWO_CHERRIES, sym: 'cherry2' };
      return null;
    }
    const bw = b === 'hat';
    if (a === c && (b === a || bw)) return { mult: PAYS[a], sym: a };
    if (SYMBOLS[a].seven && SYMBOLS[c].seven && (bw || SYMBOLS[b].seven)) return { mult: ANY7, sym: 'any7' };
    if (a === 'cherry' && (b === 'cherry' || bw)) return { mult: TWO_CHERRIES, sym: 'cherry2' };
    return null;
  }

  // Evaluate a window. bet = total bet (multiple of 7).
  function evaluate(grid, bet) {
    const lineBet = bet / 7, wins = [];
    let total = 0;
    LINES.forEach((rows, li) => {
      const r = evalLine(grid[0][rows[0]], grid[1][rows[1]], grid[2][rows[2]]);
      if (r) {
        const cells = r.sym === 'cherry2' ? [[0, rows[0]], [1, rows[1]]] : rows.map((row, reel) => [reel, row]);
        const win = r.mult * lineBet; total += win; wins.push({ line: li, sym: r.sym, mult: r.mult, win, cells });
      }
    });
    const pigCells = [];
    grid.forEach((col, reel) => col.forEach((s, row) => { if (s === 'pig') pigCells.push([reel, row]); }));
    const pigReels = new Set(pigCells.map(c => c[0])).size;
    // Near miss: a line shows two sevens on reels 1-2 and the third is not a seven.
    const near = LINES.some(rows => {
      const a = grid[0][rows[0]], b = grid[1][rows[1]], c = grid[2][rows[2]];
      return SYMBOLS[a].seven && (SYMBOLS[b].seven || b === 'hat') && !SYMBOLS[c].seven;
    });
    return { total, wins, pigCells, jackpot: pigReels === 3, near };
  }

  // Cookie Jar jackpot tiers, as multiples of the total bet, plus a progressive pool per tier.
  const JACKPOTS = [
    { name: 'Mini',  base: 10,   odds: 0.72, feed: 0.004 },
    { name: 'Minor', base: 47,   odds: 0.22, feed: 0.003 },
    { name: 'Major', base: 177,  odds: 0.05, feed: 0.002 },
    { name: 'Grand', base: 777, odds: 0.01, feed: 0.001 },
  ];
  function pickTier(rand) {
    let r = rand();
    for (let i = 0; i < JACKPOTS.length; i++) { if ((r -= JACKPOTS[i].odds) < 0) return i; }
    return 0;
  }
  // Nine cookies: three of the winning tier, two of each other tier. First to three wins.
  function cookieBoard(tier, rand) {
    const b = [tier, tier, tier];
    JACKPOTS.forEach((_, i) => { if (i !== tier) b.push(i, i); });
    while (b.length > 9) b.splice(b.findIndex((x, k) => x !== tier && k > 2), 1);
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }
  const LUCKY_DRAWS = 2;
  const JACKPOT_EV = JACKPOTS.reduce((a, j) => a + j.odds * j.base, 0);

  // One spin. lucky = every 7th spin: draw three times, keep the best.
  function spin(bet, rand, lucky) {
    const draw = () => { const stops = STRIPS.map(s => Math.floor(rand() * s.length)); const grid = windowAt(stops); return { stops, grid, res: evaluate(grid, bet) }; };
    let best = draw();
    if (lucky) for (let k = 1; k < LUCKY_DRAWS; k++) {
      const d = draw();
      const v = x => x.res.total + (x.res.jackpot ? JACKPOT_EV * bet : 0);
      if (v(d) > v(best)) best = d;
    }
    return best;
  }

  const Logic = { SYMBOLS, PAYS, ANY7, TWO_CHERRIES, LINES, STRIPS, JACKPOTS, JACKPOT_EV, windowAt, evaluate, spin, pickTier, cookieBoard, rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = Logic; else root.Logic = Logic;
})(this);

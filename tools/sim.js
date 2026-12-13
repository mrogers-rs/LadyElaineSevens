// Measures return-to-player for every machine, including Lucky Spins, jackpots,
// free spins, jukebox encores and Glow Putt.
// Run:  node tools/sim.js            (all machines, report)
//       node tools/sim.js tune        (also print the pay scale that gives a 96% return)
//       node tools/sim.js diner 200000
const L = require('../public/logic.js');
const args = process.argv.slice(2);
const tune = args.includes('tune');
const only = args.find(a => L.M[a]);
const N = Number(args.find(a => /^\d+$/.test(a))) || 300000;
const TARGET = 0.96, bet = 77777;

function run(id, n) {
  const m = L.M[id], rand = L.rng(4242);
  let scaled = 0, fixed = 0, hits = 0, big = 0, jp = 0, bonus = 0, parts = 0;
  const add = o => {
    scaled += o.total;
    if (o.jackpot) { fixed += L.JACKPOT_EV * bet; jp++; }
    if (o.putt) { fixed += m.golf.ev * bet; bonus++; }
  };
  for (let s = 1; s <= n; s++) {
    const o = L.spin(id, bet, rand, { lucky: s % 7 === 0 });
    add(o);
    if (o.total > 0) hits++;
    if (o.total >= 7 * bet) big++;
    if (o.freeTrigger) {
      bonus++;
      let left = m.free.spins, mult = 1, used = 0;
      while (left > 0 && used < m.free.cap) {
        const f = L.spin(id, bet, rand, { free: true, mult }); add(f);
        left--; used++; mult += f.burgers;
        if (f.retrigger) left += m.free.more;
      }
    }
    if (m.parts) {
      parts += o.parts;
      if (parts >= m.parts.need) {
        bonus++; parts = 0;
        for (let k = 0; k < m.parts.spins; k++) add(L.spin(id, bet, rand, { free: true, mult: m.parts.mult }));
      }
    }
  }
  const B = n * bet;
  return { rtp: (scaled + fixed) / B, scaledPart: scaled / B, fixedPart: fixed / B, hit: hits / n, big: n / big, jp: n / jp, bonus: bonus ? n / bonus : 0 };
}

for (const id of L.ORDER) {
  if (only && id !== only) continue;
  const m = L.M[id];
  const r = run(id, id === 'diner' ? Math.min(N, 120000) : N);
  let line = `${m.name.padEnd(22)} RTP ${(r.rtp * 100).toFixed(2)}%  hit ${(r.hit * 100).toFixed(1)}%  big win 1/${r.big.toFixed(0)}  cookie jar 1/${r.jp.toFixed(0)}` + (r.bonus ? `  bonus 1/${r.bonus.toFixed(0)}` : '');
  if (tune) line += `  -> scale ${(m.scale * (TARGET - r.fixedPart) / r.scaledPart).toFixed(3)}`;
  console.log(line);
}

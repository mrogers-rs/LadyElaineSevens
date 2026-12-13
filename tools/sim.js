// Measures return-to-player for Lucky Lady Classic. Run: node tools/sim.js
const L = require('../public/logic.js');
const bet = 7;
// Exact base game by enumerating every stop combination.
let n = 0, paid = 0, hits = 0, jp = 0, big = 0, mega = 0, seventastic = 0;
const [a, b, c] = L.STRIPS;
for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) for (let k = 0; k < c.length; k++) {
  const r = L.evaluate(L.windowAt([i, j, k]), bet); n++;
  paid += r.total; if (r.total > 0) hits++;
  if (r.jackpot) { jp++; paid += L.JACKPOT_EV * bet; }
  const x = r.total / bet; if (x >= 77) seventastic++; else if (x >= 17) mega++; else if (x >= 7) big++;
}
console.log('strip lengths', L.STRIPS.map(s => s.length).join(' / '));
console.log('base RTP %', (paid / (n * bet) * 100).toFixed(2), '| hit rate %', (hits / n * 100).toFixed(1));
console.log('cookie jar 1 in', (n / jp).toFixed(0), '| big 1 in', (n / big).toFixed(0), '| mega 1 in', (n / mega).toFixed(0), '| seventastic 1 in', (n / seventastic).toFixed(0));
// Monte Carlo with Lucky Spins (every 7th).
const rand = L.rng(42); let P = 0, B = 0; const N = 700000;
for (let s = 1; s <= N; s++) { const r = L.spin(bet, rand, s % 7 === 0).res; P += r.total + (r.jackpot ? L.JACKPOT_EV * bet : 0); B += bet; }
console.log('RTP with Lucky Spins %', (P / B * 100).toFixed(2));

// Measures return-to-player for every machine, including Lucky Spins, jackpots (with the
// free spins their mini-games give), Sophie the beagle,, machine free spins, jukebox encores, Glow Putt and 7s From the Sky.
// Run:  node tools/sim.js            (all machines, report)
//       node tools/sim.js tune       (also solve jar boost, pay scale and free-spin multiplier)
//       node tools/sim.js diner 200000
const L = require('../public/logic.js');
const args = process.argv.slice(2);
const tune = args.includes('tune');
const only = args.find(a => L.M[a]);
const N = Number(args.find(a => /^\d+$/.test(a))) || 300000;
// Sophie the beagle forces a jackpot about every 5 minutes of play (~130 spins of auto-spin).
const TARGET = 0.98, JAR_EVERY = 40, SOPHIE_EVERY = 130, bet = 77777;

function fixedOf(m, o) {
  return (o.jackpot ? L.JACKPOT_EV : 0) + (o.putt ? m.golf.ev : 0) + (o.skyHit ? m.sky.ev : 0) + (o.pickHit ? m.pick.ev : 0);
}
function run(id, n) {
  const m = L.M[id], rand = L.rng(4242);
  let scaled = 0, fixed = 0, hits = 0, big = 0, jp = 0, bonus = 0, parts = 0;
  const add = o => {
    scaled += o.total; fixed += fixedOf(m, o) * bet;
    if (o.jackpot) jp++;
    if (o.putt || o.skyHit || o.pickHit) bonus++;
  };
  for (let s = 1; s <= n; s++) {
    const o = L.spin(id, bet, rand, s % SOPHIE_EVERY === 0 ? { sophie: true } : { lucky: s % 7 === 0 });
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
// One gift free spin (from a mini-game), multiplier 1: line part and fixed part, in bets.
function gift(id, n) {
  const m = L.M[id], rand = L.rng(777);
  let scaled = 0, fixed = 0;
  for (let s = 0; s < n; s++) { const o = L.spin(id, bet, rand, { free: true, mult: 1 }); scaled += o.total; fixed += fixedOf(m, o) * bet; }
  return { scaled: scaled / n / bet, fixed: fixed / n / bet };
}

const out = {};
for (const id of L.ORDER) {
  if (only && id !== only) continue;
  const m = L.M[id], n = id === 'diner' ? Math.min(N, 120000) : N;
  if (tune) {
    for (let i = 0; i < 4; i++) {
      const r = run(id, Math.min(n, 100000));
      const want = 1 / JAR_EVERY, have = 1 / r.jp;
      m.jarBoost = Math.max(0, Math.min(0.2, m.jarBoost + (want - have) * 1.1));
    }
    for (let i = 0; i < 2; i++) { const r = run(id, n); m.scale *= (TARGET - r.fixedPart) / r.scaledPart; }
    const g = gift(id, 100000);
    m.freeMult = (L.FREE_RTP - g.fixed) / (g.scaled * 1);
    out[id] = { scale: +m.scale.toFixed(3), freeMult: +m.freeMult.toFixed(3), jarBoost: +m.jarBoost.toFixed(4) };
  }
  const r = run(id, n), g = gift(id, 60000);
  console.log(`${m.name.padEnd(22)} RTP ${(r.rtp * 100).toFixed(2)}%  hit ${(r.hit * 100).toFixed(1)}%  big 1/${r.big.toFixed(0)}  jar 1/${r.jp.toFixed(0)}` +
    (r.bonus ? `  bonus 1/${r.bonus.toFixed(0)}` : '') + `  jackpots ${(r.jp ? L.JACKPOT_EV / r.jp * 100 : 0).toFixed(0)}% of bet  free spin ${((g.scaled * m.freeMult + g.fixed) * 100).toFixed(1)}%`);
}
if (tune) {
  const t = k => '{ ' + Object.entries(out).map(([id, v]) => `${id}: ${v[k]}`).join(', ') + ' }';
  console.log(`  const SCALES = ${t('scale')};\n  const FREE_MULT = ${t('freeMult')};\n  const JAR_BOOST = ${t('jarBoost')};`);
}

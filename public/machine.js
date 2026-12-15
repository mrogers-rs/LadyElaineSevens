// Lady Elaine's 7s — the reel engine shared by all seven machines.
(() => {
'use strict';
const G = window.G, L = window.Logic, Snd = window.Snd, $ = G.$, fmt = G.fmt;
let m = null, id = null, busy = false, auto = false, cur = null, bonus = null, idleTimer = null;
G.screen = 'lobby';
G.force = null;       // dev menu: { pred(outcome) } forces the next spin's outcome
G.forceTier = null;   // dev menu: forces the Cookie Jar tier
const ms = () => G.S.ms[id];
const betIdx = () => { const { lo, hi } = G.betsFor(id); return Math.max(lo, Math.min(hi, ms().bet)); };
const betAmt = () => G.BETS[betIdx()];
const reelEl = r => $('reel' + r);
const cellEl = (r, row) => reelEl(r).firstChild.children[row];
const cellsHtml = syms => syms.map(k => `<div class="cell">${G.use(k)}</div>`).join('');
const LINE_COLORS = ['#ff3d8b', '#f6c453', '#7fd3ff', '#7ee08a', '#ff9f43', '#c58bff', '#ffffff'];
const scatterSyms = () => [m.jpSym, m.golf && 'golf', m.free && 'burger', m.sky && m.sky.sym, m.pick && m.pick.sym].filter(Boolean);
let giftQ = 0, giftFrom = '';
// Free spins earned in mini-games; they start once the current spin (and any running bonus) is done.
G.addFree = (n, from) => { if (n > 0) { giftQ += n; giftFrom = from || giftFrom; } };
const reelsWith = sym => m.makeup ? m.makeup.map((mk, r) => (mk[sym] ? r : -1)).filter(r => r >= 0) : [];
G.betAmt = () => betAmt();
G.curMachine = () => id;
G.isBusy = () => busy;
G.inBonus = () => !!bonus;

// ---------- building a machine ----------
function randomGrid() {
  if (m.type === 'cluster') return Array.from({ length: m.reels }, () => Array.from({ length: m.rows }, () => L.weighted(m.weights, Math.random)));
  const stops = ms().stops && ms().stops.length === m.reels ? ms().stops : m.strips.map(s => Math.floor(Math.random() * s.length));
  return L.windowAt(m, stops, m.heights ? ms().heights || m.strips.map(() => 4) : null);
}
function paint(r, syms) {
  const reel = reelEl(r);
  reel.style.setProperty('--ch', (reel.clientHeight / syms.length) + 'px');
  reel.firstChild.innerHTML = cellsHtml(syms);
}
G.openMachine = mid => {
  id = mid; m = L.M[mid]; bonus = null; auto = false;
  const th = G.THEMES[mid], game = $('game');
  game.style.setProperty('--ta', th.a); game.style.setProperty('--tb', th.b);
  document.body.style.setProperty('--bg', th.bg);
  game.className = 'screen m-' + mid;
  $('mTitle').textContent = m.name;
  const box = $('reelbox');
  box.className = 'reelbox t-' + m.type;
  box.style.setProperty('--ar', (m.reels / m.rows).toFixed(3));
  $('reels').style.gridTemplateColumns = `repeat(${m.reels},minmax(0,1fr))`;
  $('reels').innerHTML = Array.from({ length: m.reels }, (_, r) => `<div class="reel" id="reel${r}"><div class="strip"></div></div>`).join('');
  $('lines').setAttribute('viewBox', `0 0 ${m.reels * 100} ${m.rows * 100}`);
  $('lines').innerHTML = '';
  buildTabs();
  $('waysLbl').textContent = m.type === 'lines' ? 'Lines' : m.type === 'ways' ? 'Ways' : 'Pays';
  $('nLines').textContent = m.type === 'lines' ? m.lines.length : m.type === 'ways' ? 'All' : 'Clusters';
  ms().bet = betIdx();
  cur = randomGrid();
  G.S.last = mid; G.save();
  G.screen = 'game';
  requestAnimationFrame(() => { fit(); cur.forEach((col, r) => paint(r, col)); });
  G.refresh();
  Snd.music.play(th.music);
  G.say(mid);
  armIdle();
};
G.closeMachine = () => { auto = false; if (bonus && bonus.kind === 'gift') giftQ += bonus.left; bonus = null; clearTimeout(idleTimer); G.screen = 'lobby'; document.body.style.removeProperty('--bg'); };
// Size the reels to whatever space the phone really has left, so Spin never falls off the bottom.
function fit() {
  const game = $('game'), box = $('reelbox'), ar = m.reels / m.rows, probe = 100;
  box.parentElement.classList.add('probing');
  box.style.width = probe + 'px';
  const used = $('cab').getBoundingClientRect().bottom - game.getBoundingClientRect().top + game.scrollTop + 10;
  const slack = game.clientHeight - used - 22; // space left over with tiny reels (a little spare for the bonus HUD)
  const availH = box.offsetHeight + Math.max(0, slack);
  const frame = box.parentElement, tabs = $('tabsL').offsetWidth + $('tabsR').offsetWidth;
  const w = Math.min(frame.clientWidth - tabs - 8, Math.max(110, availH * ar), 640);
  box.style.width = Math.floor(w) + 'px';
  box.parentElement.classList.remove('probing');
  placeTabs();
}
// ---------- payline tabs on both sides of the reels ----------
function buildTabs() {
  const L_ = $('tabsL'), R_ = $('tabsR');
  L_.style.height = R_.style.height = '';
  if (m.type !== 'lines') { L_.innerHTML = R_.innerHTML = ''; $('reelbox').parentElement.classList.add('notabs'); return; }
  $('reelbox').parentElement.classList.remove('notabs');
  const n = m.lines.length, k = Math.min(n, 14), left = Math.ceil(k / 2);
  const tab = i => `<i data-l="${i}" style="--c:${LINE_COLORS[i % 7]}">${i + 1}</i>`;
  L_.innerHTML = Array.from({ length: left }, (_, i) => tab(i)).join('');
  R_.innerHTML = Array.from({ length: k - left }, (_, i) => tab(left + i)).join('');
}
function placeTabs() {
  if (m.type !== 'lines') return;
  const h = $('reelbox').offsetHeight;
  [$('tabsL'), $('tabsR')].forEach(t => { t.style.height = h + 'px'; });
}
G.resizeReels = () => { if (G.screen === 'game' && !busy && cur) { fit(); cur.forEach((col, r) => paint(r, col)); } };

// ---------- HUD ----------
G.refresh = () => {
  G.updateTop();
  if (G.screen !== 'game' || !m) return;
  const S = G.S, { lo, hi } = G.betsFor(id), bi = betIdx(), bet = G.BETS[bi];
  $('bet').textContent = G.short(bet);
  $('betDown').disabled = busy || !!bonus || bi <= lo;
  $('betUp').disabled = busy || !!bonus || bi >= hi;
  $('jps').innerHTML = [3, 2, 1, 0].map(i => `<div class="jp j${i}"><span>${L.JACKPOTS[i].name}</span><b>${(i === 3 ? G.fmt : G.short)(G.jpValue(i, bet))}</b></div>`).join('');
  $('maxBtn').disabled = busy || !!bonus || bi >= hi;
  const broke = !bonus && S.credits < bet;
  $('begBtn').hidden = !broke || busy; $('spinBtn').hidden = broke && !busy;
  const luckyNext = !bonus && ms().spins % 7 === 6;
  $('spinBtn').disabled = busy && !auto;
  $('spinBtn').innerHTML = auto && busy ? 'Stop' : bonus ? 'Free<br>Spin' : luckyNext ? 'Lucky<br>Spin' : 'Spin';
  $('spinBtn').classList.toggle('lucky', luckyNext);
  $('autoBtn').classList.toggle('on', auto); $('autoBtn').setAttribute('aria-pressed', auto);
  $('autoBtn').disabled = !!bonus;
  hud();
};
const BONUS_NAME = { encore: 'Encore', free: 'Bottomless Appetite', gift: 'Free Spins' };
function hud() {
  const h = $('hud'), bi = betIdx();
  let html = '';
  if (bonus) html = `<div class="free"><b>${BONUS_NAME[bonus.kind]}</b><span>${bonus.left} spin${bonus.left === 1 ? '' : 's'} left</span><span class="mult">${bonus.kind === 'gift' ? 'pays 125%' : 'x' + bonus.mult}</span><span>Won ${G.short(bonus.total)}</span></div>`;
  else if (giftQ) html = `<div class="tip">${giftQ} free spins waiting</div>`;
  else if (m.pick) html = `<div class="tip">Toy chests on reels 2, 3 and 4 open Nanny's Toy Chest · Teddy is wild · watch for Nanny's Nudge</div>`;
  else if (m.sky) html = `<div class="tip">Rainbow 7s on reels 2 and 3 rain 7s from the sky · Super 7 is wild</div>`;
  else if (m.parts) {
    const n = G.S.parts[bi] || 0;
    html = `<div class="parts" aria-label="${n} of 7 jukebox parts">${Array.from({ length: 7 }, (_, i) => `<i class="${i < n ? 'on' : ''}">${G.use('wrench')}</i>`).join('')}<span>Parts at ${G.short(G.BETS[bi])}</span></div>`;
  } else if (m.free) html = `<div class="tip">3 burgers serve Bottomless Appetite free spins</div>`;
  else if (m.id === 'simple') html = `<div class="tip">One cherry pays · BARs pay in any mix · no wilds</div>`;
  else if (m.golf) html = `<div class="tip">3 glow golf balls start Glow Putt · Blizzards melt into matches</div>`;
  else if (m.tags) html = `<div class="tip">Price tags multiply wins up to x77</div>`;
  else if (m.paint) html = `<div class="tip">Elaine paints wild hats on the reels</div>`;
  else if (m.type === 'cluster') html = `<div class="tip">Clusters of 4 pay · every encore raises the multiplier</div>`;
  h.innerHTML = html; h.hidden = !html;
}
function armIdle() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (G.screen === 'game' && !busy && !G.modalOpen) G.say('idle'); }, 25000); }

// ---------- reel animation ----------
function spinReel(r, finalCol, dur, filler) {
  const reel = reelEl(r), strip = reel.firstChild, ch = reel.clientHeight / finalCol.length;
  reel.style.setProperty('--ch', ch + 'px');
  const fill = filler ? Math.max(5, Math.round(dur / 60)) : 0;
  const seq = finalCol.concat(Array.from({ length: fill }, filler || (() => 'mini')), cur[r]);
  strip.innerHTML = cellsHtml(seq);
  if (G.reduce) { paint(r, finalCol); return Promise.resolve(); }
  const dist = (seq.length - cur[r].length) * ch;
  const anim = strip.animate([
    { transform: `translateY(${-dist}px)`, easing: 'cubic-bezier(.35,0,.25,1)' },
    { transform: `translateY(${ch * 0.14}px)`, offset: 0.9, easing: 'ease-in-out' },
    { transform: 'translateY(0)' },
  ], { duration: dur });
  return anim.finished.then(() => { paint(r, finalCol); Snd.sfx.stop(r); G.buzz(8); });
}
function swapCell(r, row, sym, cls) {
  const c = cellEl(r, row); if (!c) return;
  c.innerHTML = G.use(sym); c.classList.remove(cls); void c.offsetWidth; c.classList.add(cls);
}
function clearWins() {
  $('lines').innerHTML = '';
  document.querySelectorAll('.tabs i.on').forEach(t => t.classList.remove('on')); $('reels').classList.remove('dim');
  $('reels').querySelectorAll('.cell.win,.cell.smash').forEach(c => c.classList.remove('win', 'smash'));
  $('tag').hidden = true;
}
function markCells(cells) { cells.forEach(([r, row]) => { const c = cellEl(r, row); if (c) c.classList.add('win'); }); }
function showWins(o) {
  o.wins.forEach(w => markCells(w.cells));
  if (o.jackpot) markCells(o.pigCells);
  if (o.skyHit) markCells(o.skyCells);
  if (o.pickHit) markCells(o.pickCells);
  if (o.putt) markCells(o.golfCells);
  if (o.freeTrigger || o.retrigger) markCells(o.burgerCells);
  if (o.parts) markCells(o.partCells);
  if (o.wins.length || o.jackpot || o.putt || o.freeTrigger || o.skyHit || o.pickHit) $('reels').classList.add('dim');
  if (m.type !== 'lines') return;
  const shown = o.wins.slice().sort((a, b) => b.win - a.win).slice(0, 12);
  o.wins.forEach(w => { const t = document.querySelector(`.tabs i[data-l="${w.line}"]`); if (t) t.classList.add('on'); });
  $('lines').innerHTML = shown.map(w => {
    const rows = m.lines[w.line];
    return `<polyline stroke="${LINE_COLORS[w.line % 7]}" points="${rows.map((row, reel) => `${50 + reel * 100},${50 + row * 100}`).join(' ')}"/>`;
  }).join('');
}

// ---------- features ----------
async function blizzard(f, finalGrid) {
  G.say('pipestone', pick2(["Blizzard! Bundle up, darling.", "Here comes the snow. Main Street's buried.", "Whiteout! Something's melting into a match."]));
  Snd.sfx.wind(); G.snow(160); $('reelbox').classList.add('frost');
  await G.sleep(G.reduce ? 200 : 900);
  f.cells.forEach(([r, row]) => { const c = cellEl(r, row); if (c) c.classList.add('snowed'); });
  await G.sleep(G.reduce ? 150 : 700);
  f.cells.forEach(([r, row], i) => setTimeout(() => { swapCell(r, row, finalGrid[r][row], 'melt'); cellEl(r, row).classList.remove('snowed'); Snd.sfx.pop(); }, G.reduce ? 0 : i * 160));
  await G.sleep(G.reduce ? 100 : f.cells.length * 160 + 500);
  $('reelbox').classList.remove('frost');
}
async function paintWilds(f) {
  G.say('easel', pick2(["Hold still. A little brushwork.", "Happy little wilds.", "I'm painting you some luck."]));
  for (const [r, row] of f.cells) {
    const c = cellEl(r, row); if (!c) continue;
    c.classList.add('brushing'); Snd.sfx.brush();
    await G.sleep(G.reduce ? 40 : 300);
    swapCell(r, row, 'hat', 'painted'); c.classList.remove('brushing');
  }
  await G.sleep(G.reduce ? 100 : 400);
}
async function priceTag(o, bet) {
  const t = o.feature.tag, base = Math.round(o.total / t);
  $('win').textContent = fmt(base);
  $('tagX').textContent = 'x' + t; $('tag').hidden = false;
  const el = $('tag'); el.classList.remove('slap'); void el.offsetWidth; el.classList.add('slap');
  Snd.sfx.tag(); G.buzz(30);
  G.say('junk', t >= 17 ? `A x${t} price tag! I'd never sell it that cheap.` : pick2(['Slap a price tag on that!', 'Marked up, darling. Everything is negotiable.', `x${t}. I know what it's worth.`]));
  $('msg').textContent = `${fmt(base)} x ${t} price tag`;
  await G.sleep(G.reduce ? 300 : 1300);
}
const pick2 = a => a[Math.floor(Math.random() * a.length)];

async function cascades(o) {
  let running = 0;
  for (const step of o.steps) {
    markCells(step.clusters.flatMap(k => k.cells)); $('reels').classList.add('dim');
    running += step.win;
    const em = step.cm * (bonus && bonus.kind !== 'gift' ? bonus.mult : 1); $('mult').hidden = em < 2; $('mult').textContent = 'Encore x' + em;
    $('msg').textContent = step.cm > 1 ? `Encore ${step.cm}! Multiplier x${step.cm}` : 'Cluster win!';
    Snd.sfx.win(); G.countTo($('win'), running - step.win, running, 500);
    await G.sleep(G.reduce ? 200 : 750);
    step.remove.forEach(([x, y]) => { const c = cellEl(x, y); if (c) c.classList.add('smash'); });
    Snd.sfx.smash(); G.buzz(25);
    if (step.cm >= 3) G.say('metal', pick2(['Encore! Encore!', 'Turn it up! Again!', 'The crowd wants more, darling!']));
    await G.sleep(G.reduce ? 100 : 320);
    $('reels').classList.remove('dim');
    for (let x = 0; x < m.reels; x++) {
      const gone = step.remove.filter(c => c[0] === x).map(c => c[1]);
      if (!gone.length) continue;
      const keep = []; for (let y = 0; y < m.rows; y++) if (!gone.includes(y)) keep.push(y);
      paint(x, step.next[x]);
      if (G.reduce) continue;
      const ch = reelEl(x).clientHeight / m.rows, added = gone.length;
      [...reelEl(x).firstChild.children].forEach((c, i) => {
        const from = i < added ? (i - added - 1) * ch : (keep[i - added] - i) * ch;
        if (from) c.animate([{ transform: `translateY(${from}px)` }, { transform: 'translateY(0)' }], { duration: 380, easing: 'cubic-bezier(.4,1.5,.6,1)' });
      });
    }
    cur = step.next.map(c => c.slice());
    await G.sleep(G.reduce ? 100 : 460);
  }
  setTimeout(() => { $('mult').hidden = true; }, 1200);
}

// ---------- Sophie the beagle: runs around the reels and jumps on them to set up a jackpot ----------
async function sophieRun(o, filler) {
  const box = $('reelbox'), W = box.clientWidth, H = box.clientHeight;
  const final = m.type === 'cluster' ? o.grid : L.windowAt(m, o.stops, o.heights);
  const reels = o.sophie.length ? o.sophie : [Math.floor(m.reels / 2)];
  G.say('sophie'); Snd.sfx.howl();
  $('msg').textContent = 'Sophie the beagle is on the reels!';
  const dog = document.createElement('div');
  dog.className = 'dog running'; dog.innerHTML = '<svg viewBox="0 0 220 170" aria-hidden="true"><use href="#sophie"/></svg>';
  const dw = Math.max(74, Math.min(150, W * 0.34)), dh = dw * 170 / 220;
  dog.style.width = dw + 'px';
  box.appendChild(dog);
  let x = -dw, y = H - dh * 0.55, face = 1;
  const place = () => { dog.style.transform = `translate(${x}px,${y}px) scaleX(${face})`; };
  const move = (nx, ny, ms, hop) => {
    face = nx < x ? -1 : nx > x ? 1 : face;
    const from = `translate(${x}px,${y}px) scaleX(${face})`, to = `translate(${nx}px,${ny}px) scaleX(${face})`;
    const frames = hop ? [{ transform: from }, { transform: `translate(${(x + nx) / 2}px,${Math.min(y, ny) - dh * 0.9}px) scaleX(${face})` }, { transform: to }] : [{ transform: from }, { transform: to }];
    x = nx; y = ny;
    if (G.reduce) { place(); return Promise.resolve(); }
    return dog.animate(frames, { duration: ms, easing: hop ? 'ease-in-out' : 'linear' }).finished.then(place);
  };
  place();
  const top = -dh * 0.72, bottom = H - dh * 0.5, left = -dw * 0.25, right = W - dw * 0.75;
  // a lap around the machine, barking
  const bark = () => { Snd.sfx.bark(); G.buzz(15); dog.classList.remove('woof'); void dog.offsetWidth; dog.classList.add('woof'); };
  await move(right, bottom, 900); bark();
  await move(right, top, 600);
  await move(left, top, 900); bark();
  const colW = W / m.reels;
  for (const r of reels) {
    const nx = r * colW + colW / 2 - dw / 2;
    dog.classList.remove('running');
    await move(nx, H * 0.42 - dh / 2, 520, true);   // jump onto the reel
    bark(); box.classList.remove('thump'); void box.offsetWidth; box.classList.add('thump');
    reelEl(r).classList.add('pawed');
    await spinReel(r, final[r], G.reduce ? 150 : 650, m.type === 'cluster' ? null : filler(r));
    reelEl(r).classList.remove('pawed');
    cur[r] = final[r].slice();
    dog.classList.add('running');
    await move(nx, top, 380, true);
  }
  bark();
  await G.sleep(250);
  await move(W + dw, top, 700);
  dog.remove();
}

// Nanny's Nudge: Nanny (Lady Elaine) flies in and pushes one reel a notch, to a real winning position.
function shiftReel(r, fin, dir) {
  const reel = reelEl(r), strip = reel.firstChild, ch = reel.clientHeight / fin.length, before = cur[r];
  reel.style.setProperty('--ch', ch + 'px');
  if (G.reduce) { paint(r, fin); return Promise.resolve(); }
  // dir +1: the reel steps forward and its symbols move up one cell; dir -1: they move down.
  strip.innerHTML = cellsHtml(dir > 0 ? before.concat(fin.slice(-1)) : [fin[0]].concat(before));
  const from = dir > 0 ? 0 : -ch, to = dir > 0 ? -ch : 0;
  return strip.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { duration: 480, easing: 'cubic-bezier(.3,1.5,.5,1)' }).finished.then(() => paint(r, fin));
}
async function nannyNudge(o) {
  const { reel: r, dir } = o.nudge, box = $('reelbox'), W = box.clientWidth, H = box.clientHeight;
  const fin = L.windowAt(m, o.stops, o.heights)[r];
  G.say('toychest', pick2(['Hold on, darling. Let Nanny give that a little nudge.', 'A little push never hurt anybody.', 'Watch this. Nanny magic.', "That reel was lazy. I fixed it."]));
  $('msg').textContent = "Nanny's Nudge!";
  const fly = document.createElement('div'); fly.className = 'nannyfly';
  fly.innerHTML = '<svg viewBox="30 10 240 300" aria-hidden="true"><use href="#ladyArt"/></svg><i></i>';
  const fw = Math.max(60, Math.min(130, W * 0.24)), fh = fw * 300 / 240, colW = W / m.reels;
  fly.style.width = fw + 'px'; box.appendChild(fly);
  const x = r * colW + colW / 2 - fw / 2, y = dir > 0 ? H - fh * 0.5 : -fh * 0.5; // push up from below, or down from above
  const at = (px, py, rot = 0) => `translate(${px}px,${py}px) rotate(${rot}deg)`;
  Snd.sfx.whoosh();
  if (!G.reduce) await fly.animate([{ transform: at(-fw, -fh, -25) }, { transform: at(x, y, 0) }], { duration: 750, easing: 'cubic-bezier(.2,.8,.3,1)' }).finished;
  fly.style.transform = at(x, y);
  if (!G.reduce) fly.animate([{ transform: at(x, y) }, { transform: at(x, y - dir * 18, dir * 6) }, { transform: at(x, y) }], { duration: 420 });
  reelEl(r).classList.add('pawed'); Snd.sfx.boing(); G.buzz(20);
  await shiftReel(r, fin, dir);
  reelEl(r).classList.remove('pawed');
  await G.sleep(G.reduce ? 100 : 300);
  if (!G.reduce) await fly.animate([{ transform: at(x, y) }, { transform: at(W + fw, -fh, 25) }], { duration: 650, easing: 'ease-in' }).finished;
  fly.remove();
}

// Roshi the dwarf German Shepherd dashes onto the machine before his bonus.
async function roshiRun() {
  const box = $('reelbox'), W = box.clientWidth, H = box.clientHeight;
  G.say('roshi'); $('msg').textContent = 'ROSHI BONUS!';
  const dog = document.createElement('div');
  dog.className = 'dog running'; dog.innerHTML = '<svg viewBox="0 0 220 170" aria-hidden="true"><use href="#roshi"/></svg>';
  const dw = Math.max(90, Math.min(190, W * 0.5)), dh = dw * 170 / 220;
  dog.style.width = dw + 'px'; box.appendChild(dog);
  const y = H / 2 - dh / 2, mid = W / 2 - dw / 2;
  Snd.sfx.bark();
  if (!G.reduce) await dog.animate([{ transform: `translate(${-dw}px,${y}px)` }, { transform: `translate(${mid}px,${y}px)` }], { duration: 900, easing: 'ease-out' }).finished;
  dog.style.transform = `translate(${mid}px,${y}px)`; dog.classList.remove('running');
  for (let i = 0; i < 3; i++) { Snd.sfx.bark(); dog.classList.remove('woof'); void dog.offsetWidth; dog.classList.add('woof'); await G.sleep(G.reduce ? 150 : 380); }
  $('cab').classList.add('hot'); await G.sleep(500); $('cab').classList.remove('hot');
  dog.remove();
}

// ---------- spinning ----------
function draw(bet, opts) {
  const f = G.force; G.force = null;
  if (f) { const t0 = performance.now(); while (performance.now() - t0 < 4000) { const o = L.drawOutcome(m, bet, Math.random, opts); if (f.pred(o)) return o; } }
  if (f) G.toast('Too rare on this machine outside its bonus');
  return L.spin(id, bet, Math.random, opts);
}
async function spin() {
  if (busy || G.modalOpen) return;
  if (!bonus && G.nagDue()) { auto = false; G.refresh(); G.nag(); return; }
  G.lastAct = Date.now();
  const S = G.S, bet = betAmt(), free = !!bonus;
  if (!free && S.credits < bet) { auto = false; G.refresh(); return; }
  Snd.audio(); busy = true; clearWins(); $('win').textContent = '0';
  let lucky = false;
  if (!free) {
    S.credits -= bet; ms().spins++;
    L.JACKPOTS.forEach((j, i) => { S.pools[i] += bet * j.feed; });
    lucky = ms().spins % 7 === 0;
    G.gainXp(bet); G.event('spin', 1, { bet, machine: id });
    $('msg').textContent = lucky ? 'Lucky Spin! Best of two draws' : 'Good luck, darling';
    if (lucky) G.say('lucky'); else if (bet >= 7777 && Math.random() < 0.3) G.say('bigbet');
  } else {
    bonus.left--;
    $('msg').textContent = bonus.kind === 'gift' ? `Free spin · ${bonus.left} left · pays 125%` : `${bonus.kind === 'encore' ? 'Encore' : 'Free'} spin, every win x${bonus.mult}`;
  }
  const sophie = !free && G.sophieDue && G.sophieDue();
  if (sophie) G.sophieDone();
  if (!free) G.S.roshiIn = (G.S.roshiIn ?? 100) - 1;
  const o = draw(bet, { lucky: lucky && !sophie, free, sophie, mult: bonus ? bonus.mult : 1 });
  G.refresh(); Snd.sfx.spin();

  // Land the reels on what the strips really show; features change cells afterwards.
  const landing = o.before ? o.before.map(c => c.slice()) : o.nudge ? o.nudge.before.map(c => c.slice()) : m.type === 'cluster' ? o.grid : L.windowAt(m, o.stops, o.heights);
  const n = m.reels, base = G.reduce ? 250 : (n >= 7 ? 550 : 650), gap = G.reduce ? 40 : (n >= 7 ? 160 : n === 5 ? 220 : 300);
  const durs = Array.from({ length: n }, (_, r) => base + r * gap);
  let teaseReel = -1;
  if (m.type !== 'cluster' && !G.reduce && !o.sophie && !o.nudge) {
    for (const sym of scatterSyms()) {
      const rs = reelsWith(sym); if (rs.length < 2) continue;
      if (rs.slice(0, -1).every(r => landing[r].includes(sym))) { teaseReel = rs[rs.length - 1]; break; }
    }
    if (teaseReel >= 0) for (let r = teaseReel; r < n; r++) durs[r] += 1600;
  }
  const filler = m.type === 'cluster' ? null : r => () => m.strips[r][Math.floor(Math.random() * m.strips[r].length)];
  const stops = landing.map((col, r) => m.type === 'cluster'
    ? G.sleep(G.reduce ? 0 : r * 70).then(() => spinReel(r, col, G.reduce ? 150 : 420, null))
    : spinReel(r, col, durs[r], filler(r)));
  if (teaseReel >= 0) {
    setTimeout(() => {
      reelEl(teaseReel).classList.add('tease'); G.say('tease');
      for (let i = 0; i < 6; i++) setTimeout(Snd.sfx.heart, i * 280);
    }, durs[teaseReel] - 1700);
  }
  await Promise.all(stops);
  if (teaseReel >= 0) reelEl(teaseReel).classList.remove('tease');
  cur = landing.map(c => c.slice());
  if (o.nudge) { await nannyNudge(o); cur = L.windowAt(m, o.stops, o.heights).map(c => c.slice()); }
  if (o.sophie) { await sophieRun(o, filler); cur = (m.type === 'cluster' ? o.grid : L.windowAt(m, o.stops, o.heights)).map(c => c.slice()); }
  if (m.type !== 'cluster') { ms().stops = o.stops; if (o.heights) ms().heights = o.heights; }

  // features that change the reels
  if (o.feature && o.feature.type === 'blizzard') { await blizzard(o.feature, o.grid); cur = o.grid.map(c => c.slice()); }
  if (o.feature && o.feature.type === 'paint') { await paintWilds(o.feature); cur = o.grid.map(c => c.slice()); }
  if (m.type === 'cluster' && o.steps.length) await cascades(o);
  if (m.type === 'cluster') cur = o.final.map(c => c.slice());
  else showWins(o);

  // jukebox parts
  if (m.parts && o.parts && !bonus) {
    const bi = betIdx(); S.parts[bi] = (S.parts[bi] || 0) + o.parts; Snd.sfx.right();
    G.say('jukebox', S.parts[bi] >= 7 ? "That's all seven parts! Plug it in!" : pick2([`A part! ${S.parts[bi]} of 7.`, 'Ooh, a tube. I know right where that goes.', 'Another part for the pile.']));
    hud(); await G.sleep(600);
  }
  if (bonus && bonus.kind === 'free' && o.burgers && m.free) {
    bonus.mult += o.burgers; Snd.sfx.chomp(); G.say('diner', `Chomp! Multiplier's x${bonus.mult} now.`);
    if (o.retrigger && bonus.used + bonus.left < m.free.cap) { bonus.left += m.free.more; G.toast(`Seconds! +${m.free.more} free spins`); }
  }
  if (bonus) bonus.used++;

  // jackpot
  if (o.jackpot) {
    G.say('pigs'); Snd.sfx.bells(); G.buzz([40, 60, 40]); $('cab').classList.add('hot');
    await G.sleep(1400);
    const tier = G.forceTier; G.forceTier = null;
    await G.cookieJar(bet, tier ?? undefined);
    $('cab').classList.remove('hot');
  }
  // Glow Putt
  if (o.putt) {
    G.say('pipestone', 'Three glow balls! Grab a putter, darling.'); Snd.sfx.bells(); $('cab').classList.add('hot');
    await G.sleep(1400);
    const won = await G.MINI.putt(bet);
    $('cab').classList.remove('hot');
    await G.award(won, bet, 'Glow Putt');
    G.addFree(5, 'Glow Putt');
    G.event('bonus', 1);
  }
  // Nanny's Toy Chest
  if (o.pickHit) {
    G.say('toychest', "Toy chests! Come pick out some toys, darling."); Snd.sfx.bells(); $('cab').classList.add('hot');
    await G.sleep(1400);
    const won = await G.MINI.toychest(bet);
    $('cab').classList.remove('hot');
    await G.award(won, bet, "Nanny's Toy Chest");
    G.addFree(m.pick.spins, "Nanny's Toy Chest");
    G.event('bonus', 1);
  }
  // 7s From the Sky (Nanny's)
  if (o.skyHit) {
    G.say('nanny', 'Rainbow 7s! Look up, darling. Catch them!'); Snd.sfx.bells(); $('cab').classList.add('hot');
    await G.sleep(1400);
    const n = await G.MINI.sky(bet);
    $('cab').classList.remove('hot');
    G.addFree(n, '7s From the Sky');
    G.event('bonus', 1);
  }
  // line wins
  if (o.total > 0) {
    if (o.feature && o.feature.type === 'tag') await priceTag(o, bet);
    if (bonus) {
      bonus.total += o.total; S.credits += o.total; G.setCredits(500); Snd.sfx.win();
      G.countTo($('win'), 0, o.total, 500); $('msg').textContent = bonus.kind === 'gift' ? `Free spin won ${fmt(o.total)}` : `Won ${fmt(o.total)} at x${bonus.mult}`;
      G.event('win', 1, { x: o.total / bet, amount: o.total });
      await G.sleep(700);
    } else {
      $('win').textContent = fmt(o.total);
      $('msg').textContent = `You won ${fmt(o.total)}`;
      if (o.total / bet >= 17) auto = false;
      await G.award(o.total, bet);
      $('win').textContent = fmt(o.total);
      if (Math.random() < 1 / 40) G.treeDrop();
    }
  } else if (!o.jackpot && !o.putt && !o.skyHit && !o.pickHit && !bonus) {
    $('msg').textContent = ms().spins % 7 === 6 ? 'Next spin is a Lucky Spin' : `${7 - (ms().spins % 7)} spins to a Lucky Spin`;
    if (o.near) G.say('near'); else if (Math.random() < 0.25) G.say('lose');
  }

  // bonus rounds start or end
  if (o.freeTrigger && !bonus) await startBonus('free');
  if (m.parts && !bonus && (S.parts[betIdx()] || 0) >= m.parts.need) { S.parts[betIdx()] = 0; await startBonus('encore'); }
  if (giftQ && bonus && bonus.kind === 'gift') { bonus.left += giftQ; G.toast(`+${giftQ} free spins`); giftQ = 0; }
  if (bonus && bonus.left <= 0) await endBonus();
  if (giftQ && !bonus) await startBonus('gift');

  // The Roshi Bonus: about every 100 paid spins Roshi runs in and shares his toy box.
  if (!bonus && G.S.roshiIn <= 0) {
    G.S.roshiIn = 85 + Math.floor(Math.random() * 31); G.save();
    auto = false; await roshiRun();
    const won = await G.MINI.roshi();
    await G.award(won, bet, 'Roshi Bonus');
    G.event('bonus', 1);
  }
  // Let the winning board and Elaine's line sink in before the next spin.
  if (o.total > 0 || o.jackpot || o.putt || o.skyHit || o.pickHit) { G.refresh(); await G.sleep(G.reduce ? 300 : 1000); }
  busy = false;
  const minBet = G.BETS[G.betsFor(id).lo];
  if (!bonus && S.credits < minBet) { auto = false; G.say('broke'); }
  else if (!bonus && S.credits < betAmt()) { while (ms().bet > G.betsFor(id).lo && G.BETS[ms().bet] > S.credits) ms().bet--; G.toast('Bet lowered to ' + fmt(betAmt())); }
  G.save(); G.refresh(); armIdle();
  if (bonus && !G.modalOpen) setTimeout(() => { if (bonus && !busy && G.screen === 'game') spin(); }, 650);
  else if (auto && !G.modalOpen) setTimeout(() => { if (auto && !busy && G.screen === 'game') spin(); }, 450);
}
G.spin = spin;

function startBonus(kind) {
  return new Promise(res => {
    auto = false;
    bonus = kind === 'encore' ? { kind, left: m.parts.spins, mult: m.parts.mult, total: 0, used: 0, bet: betAmt() }
      : kind === 'gift' ? { kind, left: giftQ, mult: m.freeMult, total: 0, used: 0, bet: betAmt() }
      : { kind, left: m.free.spins, mult: 1, total: 0, used: 0, bet: betAmt() };
    const from = giftFrom; if (kind === 'gift') { giftQ = 0; giftFrom = ''; }
    Snd.sfx.bells(); G.event('bonus', 1);
    const html = kind === 'gift'
      ? `<h2>${bonus.left} Free Spins!</h2><div class="plate">${G.use('super7')}${G.use('rb7')}${G.use('jp7')}</div>
         ${G.host(`${from ? 'You earned these in ' + G.esc(from) + '. ' : ''}${bonus.left} free spins on the house, darling. Free spins pay out at 125%.`)}
         <button class="cta gold" id="bGo" type="button">Spin for free</button>`
      : kind === 'encore'
      ? `<h2>The jukebox works!</h2><svg class="jarart" viewBox="0 0 200 260" aria-hidden="true"><use href="#jukeboxBig"/></svg>
         ${G.host("All seven parts! I fixed it, darling. Now it plays 7 encore spins and every win pays x7.")}
         <button class="cta gold" id="bGo" type="button">Play it loud</button>`
      : `<h2>Bottomless Appetite</h2><div class="plate">${G.use('burger')}${G.use('fries')}${G.use('rings')}</div>
         ${G.host("Three burgers! I'll eat them all. 7 free spins, and every burger I eat adds x1 to the multiplier.")}
         <button class="cta gold" id="bGo" type="button">Dig in</button>`;
    G.openModal(html, kind === 'encore' ? 'Jukebox encore' : 'Free spins', true);
    if (kind === 'gift') G.coins(30, innerWidth / 2, innerHeight / 3);
    $('bGo').onclick = () => {
      G.closeModal(); $('cab').classList.add('bonus');
      if (kind === 'encore') Snd.music.play('metal');
      G.refresh(); res();
    };
  });
}
async function endBonus() {
  const b = bonus; bonus = null; $('cab').classList.remove('bonus');
  $('msg').textContent = b.kind === 'gift' ? 'Free spins are over' : 'Bonus over';
  Snd.music.play(G.THEMES[id].music);
  const title = b.kind === 'encore' ? 'Encore total' : b.kind === 'gift' ? 'Free spins total' : 'Bottomless Appetite';
  if (b.total > 0) {
    G.S.credits -= b.total; // already paid spin by spin; celebrate the total in one go
    await G.celebrate(b.total, b.total / b.bet >= 77 ? 3 : b.total / b.bet >= 17 ? 2 : 1, title);
    G.treeDrop(true);
  } else G.say(id, b.kind === 'gift' ? "Free spins and not a nickel. Even free costs something." : b.kind === 'encore' ? "The jukebox played and nobody danced. Rude." : "All that food and nothing to show. Typical.");
}

// ---------- pay table ----------
G.showPays = () => {
  const bet = betAmt(), unit = bet * m.scale / m.D;
  const val = mult => G.short(Math.round(mult * unit));
  const keys = Object.keys(m.pays);
  const counts = m.type === 'cluster' ? [4, 6, 8, 12] : m.reels === 3 ? [1, 2, 3].filter(c => c === 3 || Object.values(m.pays).some(t => t[c])) : m.reels === 5 ? [3, 4, 5] : [3, 4];
  const head = `<div class="ph"><span></span><span>Symbol</span>${counts.map(c => `<b>${m.type === 'cluster' ? c + (c === 12 ? '+' : '') : c + 'x'}</b>`).join('')}</div>`;
  const rows = keys.map(k => `<div><span class="sy">${G.use(k)}</span><span>${L.NAMES[k]}</span>${counts.map(c => `<b>${m.pays[k][c] ? val(m.pays[k][c]) : '-'}</b>`).join('')}</div>`).join('');
  const mixes = (m.mixes || []).map(mx => `<div><span class="sy">${G.use(mx.icon)}</span><span>${mx.name}</span>${counts.map(c => `<b>${mx.pays[c] ? val(mx.pays[c]) : '-'}</b>`).join('')}</div>`).join('');
  const any = m.any7 ? `<div><span class="sy">${G.use('r7')}</span><span>Any mix of 7s</span>${counts.map(c => `<b>${m.any7[c] ? val(m.any7[c]) : '-'}</b>`).join('')}</div>` : '';
  const wild = m.wild === 'none' ? 'No wilds, just like the old days.' : L.NAMES[m.wild] + (m.wild === 'hat' ? 's are wild.' : ' is wild.'), jp = L.NAMES[m.jpSym].toLowerCase();
  const how = m.type === 'cluster' ? `Clusters of 4 or more touching symbols pay. ${wild} Winners smash and the multiplier climbs with every encore. Three ${jp}s anywhere open the Cookie Jar.`
    : m.type === 'ways' ? `Wins pay left to right on any row of adjacent reels: up to 256 ways. ${wild} A ${jp} on reels 1 and 4 opens the Cookie Jar.`
      : `${m.lines.length} lines pay left to right. ${wild} A ${jp} on every reel that carries them opens the Cookie Jar.`;
  G.openModal(`<h2>${G.esc(m.name)}</h2><p class="muted">Pays in chips at your bet of ${fmt(bet)}.</p>
    <div class="pays c${counts.length}">${head}${rows}${any}${mixes}</div>
    <p>${G.esc(m.feature)}</p><p class="muted">${how} Every 7th spin is a Lucky Spin: the machine draws twice and keeps the better result. Every Cookie Jar jackpot starts a mini-game and earns free spins, which pay out at 125%. Every 5 minutes or so Sophie the beagle jumps on the reels.</p>
    <button class="cta ghost" id="mClose" type="button">Close</button>`, 'Pay table');
  $('mClose').onclick = G.closeModal;
};

// ---------- controls ----------
$('spinBtn').onclick = () => { if (auto && busy) { auto = false; G.refresh(); return; } spin(); };
$('autoBtn').onclick = () => { if (bonus) return; auto = !auto; Snd.sfx.click(); if (auto) { G.say('auto'); if (!busy) spin(); } G.refresh(); };
$('betUp').onclick = () => { if (busy || bonus) return; ms().bet = Math.min(G.betsFor(id).hi, betIdx() + 1); Snd.sfx.click(); G.save(); G.refresh(); };
$('betDown').onclick = () => { if (busy || bonus) return; ms().bet = Math.max(G.betsFor(id).lo, betIdx() - 1); Snd.sfx.click(); G.save(); G.refresh(); };
$('paysBtn').onclick = () => G.showPays();
$('maxBtn').onclick = () => { if (busy || bonus) return; ms().bet = G.betsFor(id).hi; Snd.sfx.click(); G.save(); G.refresh(); };
new MutationObserver(() => { $('bal').textContent = $('credits').textContent; }).observe($('credits'), { childList: true, characterData: true, subtree: true });
G.stopAuto = () => { auto = false; };
})();

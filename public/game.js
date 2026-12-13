// Lady Elaine's 7s — prototype game. Plain JS, no build step.
(() => {
'use strict';
const L = window.Logic;
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('en-US');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pick = a => a[Math.floor(Math.random() * a.length)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const use = (k, cls = '') => `<svg viewBox="0 0 100 100" class="${cls}" aria-hidden="true"><use href="#s-${k}"/></svg>`;

const BETS = [7, 77, 777, 7777];
const BET_LEVEL = [1, 1, 3, 7];
const ALLOWANCE = [7777, 8777, 9777, 11777, 14777, 17777, 77777];
const MACHINES = [
  ['Lucky Lady Classic', 1, '#8a0d2e', '#ffe39a', 'Chrome, candy, cherries and red 7s'],
  ['Pipestone Main Street', 7, '#a3412c', '#fff6e8', 'Blizzard respins in her hometown'],
  ['Junk Store Jackpot', 17, '#6b4a1a', '#ffd84a', 'Price-tag multipliers'],
  ["Elaine's Easel", 27, '#2f6f8f', '#ffe0a3', 'Her prairie paintings come alive'],
  ['Heavy Metal Mama', 37, '#1a1a22', '#ff3d8b', 'Encore cascades, front row'],
  ['Double Bacon Diner', 57, '#c8402a', '#ffc72c', 'Bottomless Appetite free spins'],
  ["Elaine's Jukebox", 77, '#3d2a00', '#f6c453', 'Restore it to win the Grand'],
];

// ---------- Elaine's lines ----------
const LINES = {
  greet: ["Well, hello, darling. Pull up a stool.", "There you are! I filled the cookie jar.", "Uff da, look who's back. Spin something.", "I saved your seat. Nobody else wanted it.", "Ready to lose a little? Builds character."],
  lose: ["Uff da. That spin's going in the free box.", "I've seen better odds at a yard sale in the rain.", "That was a donation. I'll spend it on candy.", "Don't look at me like that. I didn't pull the lever.", "Spin it like it's an encore.", "Nope. Not even close, sweetie.", "The machine says no. So do I.", "That one's going in the junk drawer."],
  near: ["Two sevens! Uff da, so close.", "Oh, that third seven saw you coming and ran.", "Almost. Like a jukebox with one bad tube.", "So close I could taste it. Tasted like a crunch bar."],
  small: ["Cute. That buys me one candy bar.", "A win! I'll write it in the family tree.", "See? I told you I liked you. Mostly.", "Little win. I'll take it to the yard sale.", "That'll buy a side of onion rings."],
  big: ["Turn it up! That's heavy metal money!", "That's a double bacon burger with fries. Let's eat.", "I felt that right through my hat.", "Now THAT is how you sit at my machine."],
  mega: ["Rock on, darling! Front row seats!", "I need to sit down. Actually I am sitting down. Keep going!", "That's a whole jukebox worth of quarters!"],
  seven: ["SEVENTASTIC! Somebody call Pipestone and tell them!", "I haven't screamed like that since the last metal concert!", "Put this one in the family tree. In gold ink."],
  broke: ["Out of chips? The cookie jar needs gluing again.", "Broke already? I've got chores, darling.", "Empty pockets. I know the feeling. Grab the glue."],
  lucky: ["Lucky Spin! I slipped a candy mini in the machine. Don't tell.", "Seventh spin, darling. I nudged the odds.", "Lucky Spin. I blew on the reels like dice."],
  tease: ["Two pigs... come on, third pig!", "Oh oh oh, the cookie jar's wobbling!"],
  pigs: ["Three pigs! Reach into the cookie jar, sweetheart.", "Cookie jar time! Hands washed?"],
  idle: ["Hello? The reels won't spin themselves.", "I'm getting hungry over here. Spin or I'm ordering a burger.", "Are you napping? I've seen faster paint dry. I would know.", "While you think, I'm repainting the prairie."],
  bigbet: ["Seven thousand on one spin? That's my kind of crazy.", "Big bet! Somebody turn up the amps."],
  level: ["Level up! I'm adding you to the family tree.", "Look at you climbing. Like me at a junk store ladder."],
  auto: ["Auto spin? Fine, I'll do the work. As usual."],
};
let lastLine = '';
function say(kind, text, el = null) {
  const t = text || (() => { let l; do { l = pick(LINES[kind]); } while (l === lastLine && LINES[kind].length > 1); return l; })();
  lastLine = t;
  const b = el || (screen === 'game' ? $('quip') : $('lobbyQuip'));
  b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
}

// ---------- state ----------
const KEY = 'le7s.v1';
const fresh = () => ({ credits: 0, xp: 0, level: 1, bet: 1, spins: 0, pools: [0, 0, 0, 0], stops: [0, 0, 0], streak: 0, lastClaim: null, begs: 0, begDay: null, sound: true, welcomed: false, biggest: 0, jackpots: 0 });
let S = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s.credits === 'number') S = Object.assign(fresh(), s); } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayNum = k => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const xpNeed = l => Math.round(700 * Math.pow(l, 1.6));

// ---------- sound ----------
let ac = null, master = null;
function audio() {
  if (!S.sound) return null;
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.45; master.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { return null; }
  return ac;
}
function tone(f, d = 0.15, type = 'triangle', v = 0.15, at = 0, slide = 0) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.02);
}
function noise(d = 0.2, v = 0.2, f = 1200, at = 0, fTo = 0) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + at, buf = a.createBuffer(1, Math.ceil(a.sampleRate * d), a.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); if (fTo) fl.frequency.exponentialRampToValueAtTime(fTo, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl).connect(g).connect(master); s.start(t);
}
function riff() { // power chords through distortion, for big wins
  const a = audio(); if (!a) return;
  const ws = a.createWaveShaper(), curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 9); }
  ws.curve = curve; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
  const g = a.createGain(); g.gain.value = 0.09; ws.connect(lp).connect(g).connect(master);
  const notes = [82.4, 82.4, 82.4, 98, 82.4, 82.4, 110, 98, 82.4, 82.4, 82.4, 123.5, 110, 98, 110, 82.4], step = 0.17;
  notes.forEach((n, i) => {
    const t = a.currentTime + i * step;
    [1, 1.5, 2].forEach(m => { const o = a.createOscillator(), e = a.createGain(); o.type = 'sawtooth'; o.frequency.value = n * m; e.gain.setValueAtTime(0.5, t); e.gain.exponentialRampToValueAtTime(0.001, t + step * 0.95); o.connect(e).connect(ws); o.start(t); o.stop(t + step); });
  });
}
const sfx = {
  click: () => tone(660, 0.05, 'square', 0.05),
  spin: () => noise(0.5, 0.12, 400, 0, 2400),
  stop: r => { tone(140 - r * 15, 0.12, 'sine', 0.3); noise(0.05, 0.15, 2500); },
  tick: () => tone(1200 + Math.random() * 300, 0.03, 'square', 0.03),
  win: () => [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.14, i * 0.08)),
  big: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'square', 0.08, i * 0.1)); [1046, 1318, 1568].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, 0.55 + i * 0.12)); },
  heart: () => { tone(60, 0.12, 'sine', 0.5); tone(55, 0.14, 'sine', 0.4, 0.16); },
  pop: () => tone(500, 0.12, 'sine', 0.2, 0, 900),
  coin: () => { tone(1568, 0.08, 'square', 0.04); tone(2093, 0.2, 'square', 0.04, 0.07); },
  glue: () => noise(0.12, 0.15, 700, 0, 300),
  bells: () => [784, 988, 1175, 1568, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, i * 0.11)),
  boom: () => { noise(0.4, 0.25, 300, 0, 80); tone(90, 0.4, 'sine', 0.3, 0, 40); },
};
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };

// ---------- particle fx ----------
const cv = $('fx'), cx = cv.getContext('2d');
let parts = [], fxOn = false, dpr = 1;
const coinImg = document.createElement('canvas');
(() => {
  coinImg.width = coinImg.height = 64; const c = coinImg.getContext('2d');
  const g = c.createRadialGradient(22, 20, 4, 32, 32, 30); g.addColorStop(0, '#fff6c9'); g.addColorStop(0.45, '#f6c453'); g.addColorStop(1, '#a8700f');
  c.fillStyle = g; c.beginPath(); c.arc(32, 32, 29, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff0b0'; c.stroke();
  c.fillStyle = '#7a4a00'; c.font = '34px Bungee, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7', 32, 35);
})();
function sizeFx() { dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
function coins(n, x, y, mode = 'burst') {
  if (reduce) return;
  for (let i = 0; i < n; i++) {
    const p = mode === 'rain'
      ? { x: Math.random() * innerWidth, y: -40 - Math.random() * 200, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 4 }
      : { x, y, vx: (Math.random() - 0.5) * 12, vy: -8 - Math.random() * 10 };
    parts.push(Object.assign(p, { t: 'coin', r: Math.random() * 6, vr: 0.1 + Math.random() * 0.2, s: 22 + Math.random() * 16, life: 400 }));
  }
  run();
}
function firework() {
  if (reduce) return;
  const x = innerWidth * (0.15 + Math.random() * 0.7), y = innerHeight * (0.12 + Math.random() * 0.4);
  const col = pick(['#f6c453', '#ff3d8b', '#7fd3ff', '#ffe39a', '#ff7f6e']);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, v = 3 + Math.random() * 4; parts.push({ t: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 60 + Math.random() * 30, c: col }); }
  sfx.boom(); run();
}
function run() { if (fxOn) return; fxOn = true; requestAnimationFrame(frame); }
function frame() {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 60);
  for (const p of parts) {
    p.life--; p.x += p.vx; p.y += p.vy;
    if (p.t === 'coin') {
      p.vy += 0.35; p.r += p.vr; const sx = Math.cos(p.r);
      cx.save(); cx.translate(p.x, p.y); cx.scale(sx, 1); cx.drawImage(coinImg, -p.s / 2, -p.s / 2, p.s, p.s); cx.restore();
    } else {
      p.vy += 0.06; p.vx *= 0.98; cx.globalAlpha = Math.min(1, p.life / 40); cx.fillStyle = p.c; cx.fillRect(p.x, p.y, 3, 3); cx.globalAlpha = 1;
    }
  }
  if (parts.length) requestAnimationFrame(frame); else { fxOn = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
}

// ---------- ui helpers ----------
let screen = 'lobby', busy = false, auto = false, shownCredits = S.credits;
function countTo(el, from, to, ms, onTick) {
  return new Promise(res => {
    if (reduce || ms <= 0) { el.textContent = fmt(to); return res(); }
    const t0 = performance.now(); let lastTick = 0;
    const f = t => {
      const p = Math.min(1, (t - t0) / ms), v = from + (to - from) * (1 - Math.pow(1 - p, 3));
      el.textContent = fmt(v); if (onTick && t - lastTick > 70) { lastTick = t; onTick(); }
      if (p < 1) requestAnimationFrame(f); else res();
    };
    requestAnimationFrame(f);
  });
}
function setCredits(animMs = 0) {
  const from = shownCredits; shownCredits = S.credits;
  if (animMs && from !== S.credits) countTo($('credits'), from, S.credits, animMs); else $('credits').textContent = fmt(S.credits);
}
function toast(text) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; document.body.appendChild(t); setTimeout(() => t.remove(), 2700); }
const betAmt = () => BETS[S.bet];
const maxBetIdx = () => BET_LEVEL.reduce((m, lv, i) => (S.level >= lv ? i : m), 0);
const jpValue = i => Math.round(L.JACKPOTS[i].base * betAmt() + S.pools[i]);

function updateUI() {
  setCredits();
  $('lvl').textContent = 'Level ' + S.level;
  $('xpBar').style.width = Math.min(100, (S.xp / xpNeed(S.level)) * 100) + '%';
  $('bet').textContent = fmt(betAmt());
  $('betDown').disabled = busy || S.bet === 0;
  $('betUp').disabled = busy || S.bet >= maxBetIdx();
  $('jps').innerHTML = L.JACKPOTS.map((j, i) => `<div>${j.name}<b>${fmt(jpValue(i))}</b></div>`).join('');
  const broke = S.credits < BETS[0];
  $('begBtn').hidden = !broke; $('spinBtn').hidden = broke && !busy;
  $('spinBtn').disabled = busy || S.credits < betAmt();
  $('spinBtn').textContent = auto && busy ? 'Stop' : S.spins % 7 === 6 ? 'Lucky Spin' : 'Spin';
  if (auto && busy) $('spinBtn').disabled = false;
  $('spinBtn').classList.toggle('lucky', S.spins % 7 === 6);
  $('autoBtn').classList.toggle('on', auto); $('autoBtn').setAttribute('aria-pressed', auto);
  updateJar();
}
function updateJar() {
  const ready = S.lastClaim !== dayKey(), b = $('jarBtn');
  b.classList.toggle('ready', ready);
  if (ready) { $('jarTime').textContent = 'Ready'; return; }
  const now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), m = Math.ceil((mid - now) / 60000);
  $('jarTime').textContent = `${Math.floor(m / 60)}h ${m % 60}m`;
}

// ---------- modal ----------
let modalOpen = false;
function openModal(html, label) {
  $('sheet').innerHTML = html; $('sheet').setAttribute('aria-label', label || 'Dialog');
  $('modal').hidden = false; modalOpen = true;
  const f = $('sheet').querySelector('button'); if (f) setTimeout(() => f.focus(), 50);
}
function closeModal() { $('modal').hidden = true; $('sheet').innerHTML = ''; modalOpen = false; }
const hostHtml = (text, id = 'mquip') => `<div class="host"><svg viewBox="30 10 240 300" aria-hidden="true"><use href="#ladyArt"/></svg><div class="bubble" id="${id}">${text}</div></div>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- reels ----------
const reelsEl = $('reels');
reelsEl.innerHTML = [0, 1, 2].map(r => `<div class="reel" id="reel${r}"><div class="strip"></div></div>`).join('');
const strips = [0, 1, 2].map(r => $('reel' + r).firstChild);
let grid = L.windowAt(S.stops);
const cellsHtml = syms => syms.map(k => `<div class="cell">${use(k)}</div>`).join('');
function sizeReels() { reelsEl.style.setProperty('--h', ($('reel0').clientHeight / 3) + 'px'); }
function paintReel(r, syms) { strips[r].innerHTML = cellsHtml(syms); }
const styleTag = document.createElement('style'); styleTag.textContent = '.cell{height:var(--h)}'; document.head.appendChild(styleTag);

function spinReel(r, stop, dur) {
  const s = L.STRIPS[r], n = s.length, h = $('reel0').clientHeight / 3;
  const final = [s[(stop - 1 + n) % n], s[stop], s[(stop + 1) % n]];
  const fill = Math.max(6, Math.round(dur / 55));
  const filler = Array.from({ length: fill }, (_, i) => s[(stop + 2 + i) % n]);
  const seq = final.concat(filler, grid[r]);
  strips[r].innerHTML = cellsHtml(seq);
  const dist = (seq.length - 3) * h;
  const anim = strips[r].animate([
    { transform: `translateY(${-dist}px)`, easing: 'cubic-bezier(.35,0,.25,1)' },
    { transform: `translateY(${h * 0.14}px)`, offset: 0.9, easing: 'ease-in-out' },
    { transform: 'translateY(0)' },
  ], { duration: dur });
  return anim.finished.then(() => { paintReel(r, final); sfx.stop(r); buzz(10); });
}

function clearWins() {
  $('lines').innerHTML = ''; reelsEl.classList.remove('dim');
  reelsEl.querySelectorAll('.cell.win').forEach(c => c.classList.remove('win'));
}
const LINE_COLORS = ['#ff3d8b', '#f6c453', '#7fd3ff', '#7ee08a', '#ff9f43', '#c58bff', '#ffffff'];
function showWins(res) {
  const mark = (reel, row) => { const c = strips[reel].children[row]; if (c) c.classList.add('win'); };
  res.wins.forEach(w => w.cells.forEach(([r, row]) => mark(r, row)));
  if (res.jackpot) res.pigCells.forEach(([r, row]) => mark(r, row));
  if (res.wins.length || res.jackpot) reelsEl.classList.add('dim');
  $('lines').innerHTML = res.wins.map(w => {
    const rows = L.LINES[w.line], pts = w.sym === 'cherry2' ? rows.slice(0, 2) : rows;
    return `<polyline stroke="${LINE_COLORS[w.line]}" points="${pts.map((row, reel) => `${50 + reel * 100},${50 + row * 100}`).join(' ')}"/>`;
  }).join('');
}

// ---------- spinning ----------
let idleTimer = null;
function armIdle() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (screen === 'game' && !busy && !modalOpen) say('idle'); }, 25000); }

async function spin() {
  if (busy || modalOpen) return;
  const bet = betAmt();
  if (S.credits < bet) { auto = false; updateUI(); return; }
  audio(); busy = true; clearWins(); $('win').textContent = '0';
  S.credits -= bet; S.spins++;
  L.JACKPOTS.forEach((j, i) => { S.pools[i] += bet * j.feed; });
  const lucky = S.spins % 7 === 0;
  const out = L.spin(bet, Math.random, lucky);
  const res = out.res;
  $('msg').textContent = lucky ? 'Lucky Spin! Best of two draws' : 'Good luck, darling';
  if (lucky) say('lucky'); else if (bet >= 7777 && Math.random() < 0.4) say('bigbet');
  updateUI(); sfx.spin();
  gainXp(bet);

  const pig01 = [0, 1].every(r => out.grid[r].includes('pig'));
  const base = reduce ? 250 : 700;
  const durs = [base, base + (reduce ? 80 : 300), base + (reduce ? 160 : 600)];
  if (pig01 && !reduce) durs[2] += 1500;
  const stops = out.stops.map((st, r) => spinReel(r, st, durs[r]));
  if (pig01 && !reduce) {
    setTimeout(() => { $('reel2').classList.add('tease'); say('tease'); for (let i = 0; i < 6; i++) setTimeout(sfx.heart, i * 300); }, durs[1]);
  }
  await Promise.all(stops);
  $('reel2').classList.remove('tease');
  grid = out.grid; S.stops = out.stops;
  showWins(res);

  if (res.jackpot) {
    say('pigs'); sfx.bells(); buzz([40, 60, 40]);
    $('cab').classList.add('hot');
    await sleep(1400);
    await cookieJar(bet);
    $('cab').classList.remove('hot');
  }
  if (res.total > 0) {
    await award(res.total, bet);
  } else if (!res.jackpot) {
    $('msg').textContent = S.spins % 7 === 6 ? 'Next spin is a Lucky Spin' : `${7 - (S.spins % 7)} spins to a Lucky Spin`;
    if (res.near) say('near'); else if (Math.random() < 0.3) say('lose');
  }

  busy = false;
  if (S.credits < BETS[0]) { auto = false; say('broke'); }
  else if (S.credits < betAmt()) { while (S.bet > 0 && BETS[S.bet] > S.credits) S.bet--; toast('Bet lowered to ' + fmt(betAmt())); }
  save(); updateUI(); armIdle();
  if (auto && !modalOpen) setTimeout(() => { if (auto && !busy) spin(); }, 450);
}

async function award(amount, bet, title) {
  const x = amount / bet;
  S.biggest = Math.max(S.biggest, amount);
  if (x < 7 && !title) {
    S.credits += amount; sfx.win();
    const r = reelsEl.getBoundingClientRect();
    coins(Math.min(18, 4 + Math.round(x * 2)), r.left + r.width / 2, r.top + r.height / 2);
    $('msg').textContent = `You won ${fmt(amount)}`;
    await Promise.all([countTo($('win'), 0, amount, 700, sfx.tick), Promise.resolve(setCredits(700))]);
    if (Math.random() < 0.6) say('small');
    return;
  }
  const tier = x >= 77 ? 3 : x >= 17 ? 2 : 1;
  if (tier >= 2) auto = false;
  await celebrate(amount, tier, title);
  $('win').textContent = fmt(amount);
  $('msg').textContent = `${title || ['', 'Big win', 'Mega win', 'Seventastic'][tier]}: ${fmt(amount)}`;
}

function celebrate(amount, tier, title) {
  return new Promise(resolve => {
    const el = $('celebrate'), names = ['', 'Big win', 'Mega win', 'Seventastic!'];
    const ms = reduce ? 300 : [0, 2400, 4000, 6500][tier];
    el.className = 'celebrate t' + tier; el.hidden = false;
    $('cTitle').textContent = title || names[tier];
    $('cQuip').textContent = pick(LINES[tier === 3 ? 'seven' : tier === 2 ? 'mega' : 'big']);
    $('host').classList.add('bounce');
    sfx.big(); buzz(tier >= 2 ? [80, 50, 80, 50, 200] : 60);
    if (tier >= 2) { riff(); $('cab').classList.add('shake'); }
    const startCredits = S.credits; S.credits += amount;
    let done = false, skip = false, rainT = null, fwT = null;
    coins(30 + tier * 25, 0, 0, 'rain');
    rainT = setInterval(() => coins(6 + tier * 6, 0, 0, 'rain'), 400);
    if (tier === 3) fwT = setInterval(firework, 700);
    const counter = countTo($('cAmt'), 0, amount, ms, sfx.tick);
    const t0 = performance.now();
    const finish = () => {
      if (done) return; done = true;
      clearInterval(rainT); clearInterval(fwT); el.hidden = true; el.onclick = null;
      $('host').classList.remove('bounce'); $('cab').classList.remove('shake');
      shownCredits = startCredits; setCredits(600); sfx.coin(); resolve();
    };
    el.onclick = () => {
      if (performance.now() - t0 < 700) return;
      if (!skip) { skip = true; $('cAmt').textContent = fmt(amount); clearInterval(rainT); setTimeout(finish, 900); }
    };
    counter.then(() => { if (!skip) { skip = true; clearInterval(rainT); setTimeout(finish, 1600); } });
  });
}

function gainXp(bet) {
  S.xp += bet;
  let lvUp = false;
  while (S.xp >= xpNeed(S.level)) { S.xp -= xpNeed(S.level); S.level++; lvUp = true; }
  if (lvUp) {
    const reward = 777 + 77 * S.level;
    S.credits += reward;
    const unlock = MACHINES.find(m => m[1] === S.level);
    const betUnlock = BET_LEVEL.findIndex(l => l === S.level);
    setTimeout(() => {
      toast(`Level ${S.level}! +${fmt(reward)} chips`); say('level'); sfx.bells();
      if (betUnlock > 0) setTimeout(() => toast(`New bet unlocked: ${fmt(BETS[betUnlock])}`), 2800);
      if (unlock) setTimeout(() => toast(`${unlock[0]} unlocked. Arriving next build!`), 2800);
      updateUI();
    }, 300);
  }
}

// ---------- the cookie jar jackpot ----------
function cookieJar(bet) {
  return new Promise(resolve => {
    const tier = L.pickTier(Math.random), board = L.cookieBoard(tier, Math.random), counts = [0, 0, 0, 0];
    const tiersHtml = () => L.JACKPOTS.map((j, i) => `<div class="t${i}" id="tier${i}">${j.name}<b>${fmt(jpValue(i))}</b><i>${'●'.repeat(counts[i])}${'○'.repeat(3 - counts[i])}</i></div>`).join('');
    openModal(`<h2>The Cookie Jar</h2>
      <svg class="jarart wobble" viewBox="0 0 340 260" aria-hidden="true"><use href="#pigBig"/></svg>
      ${hostHtml("Reach into the pig, darling. Find three of a kind. Don't crumble anything.")}
      <div class="tiers" id="tiers">${tiersHtml()}</div>
      <div class="cookies" id="cookies">${board.map((_, i) => `<button class="cookie" type="button" data-i="${i}" aria-label="Cookie ${i + 1}"></button>`).join('')}</div>`, 'The Cookie Jar jackpot game');
    sfx.bells();
    let over = false;
    $('cookies').onclick = async e => {
      const b = e.target.closest('.cookie'); if (!b || over || b.classList.contains('shown')) return;
      const t = board[+b.dataset.i]; counts[t]++;
      b.classList.add('shown', 't' + t); b.textContent = L.JACKPOTS[t].name; sfx.pop(); buzz(15);
      $('tiers').innerHTML = tiersHtml();
      if (counts[t] === 2 && t >= 2) $('mquip').textContent = t === 3 ? 'Two Grands! My pearls! I mean, my hat!' : 'Two Majors. Oh, I need a cookie.';
      if (counts[t] < 3) return;
      over = true;
      [...$('cookies').children].forEach(c => { if (!c.classList.contains('shown')) { const k = board[+c.dataset.i]; c.classList.add('shown', 't' + k, 'dim'); c.textContent = L.JACKPOTS[k].name; } });
      $('tier' + t).classList.add('hit');
      $('mquip').textContent = ['A Mini! Cookies for everyone. Well, for me.', 'The Minor! That buys a lot of yard-sale lamps.', 'The MAJOR! Turn up the jukebox!', 'THE GRAND! Call Pipestone! Call everybody!'][t];
      const value = jpValue(t);
      await sleep(1700);
      closeModal(); S.pools[t] = 0; S.jackpots++;
      await award(value, bet, `${L.JACKPOTS[t].name} jackpot`);
      resolve();
    };
  });
}

// ---------- begging: glue the cookie jar ----------
function chore() {
  const today = dayKey();
  if (S.begDay !== today) { S.begDay = today; S.begs = 0; }
  const pay = [777, 544, 389][Math.min(S.begs, 2)];
  const opener = ["Oh, sweetie. Fine. The cookie jar fell off the counter. Glue it back together.", "Again? I'm starting to think you like chores. Same pig, new crack.", "I'm not a bank, I'm a lady. Glue the pig. Then go to bed."][Math.min(S.begs, 2)];
  // Break the pig into 12 shards on a jittered grid.
  const C = 4, R = 3, x0 = 4, x1 = 336, y0 = 26, y1 = 252, pts = [];
  for (let j = 0; j <= R; j++) for (let i = 0; i <= C; i++) {
    const edge = i === 0 || j === 0 || i === C || j === R;
    pts.push([x0 + (x1 - x0) * i / C + (edge ? 0 : (Math.random() - 0.5) * 34), y0 + (y1 - y0) * j / R + (edge ? 0 : (Math.random() - 0.5) * 30)]);
  }
  const P = (i, j) => pts[j * (C + 1) + i];
  const polys = [];
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) polys.push([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
  const ps = p => p.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ');
  const order = polys.map((_, i) => i).sort(() => Math.random() - 0.5);
  const seams = [];
  for (let j = 1; j < R; j++) seams.push(ps(Array.from({ length: C + 1 }, (_, i) => P(i, j))));
  for (let i = 1; i < C; i++) seams.push(ps(Array.from({ length: R + 1 }, (_, j) => P(i, j))));
  openModal(`<h2>Glue the cookie jar</h2>
    ${hostHtml(esc(opener))}
    <div class="chore"><svg viewBox="-40 -30 420 320" id="choreSvg" aria-label="Broken pig cookie jar">
      <defs>${polys.map((p, i) => `<clipPath id="sh${i}"><polygon points="${ps(p)}"/></clipPath>`).join('')}</defs>
      ${order.map(i => {
        // Scatter around the piece's own centre and keep it fully inside the view box (-40..380 by -30..290).
        const poly = polys[i], cxp = poly.reduce((s, q) => s + q[0], 0) / 4, cyp = poly.reduce((s, q) => s + q[1], 0) / 4;
        const rad = Math.max(...poly.map(q => Math.hypot(q[0] - cxp, q[1] - cyp))) + 6;
        const rnd = (lo, hi) => lo + Math.random() * Math.max(0, hi - lo);
        const dx = rnd(Math.max(-90, -40 + rad - cxp), Math.min(90, 380 - rad - cxp));
        const dy = rnd(Math.max(-70, -30 + rad - cyp), Math.min(70, 290 - rad - cyp));
        const a = (Math.random() - 0.5) * 50;
        return `<g class="shard" data-i="${i}" style="transform-box:view-box;transform-origin:${cxp.toFixed(0)}px ${cyp.toFixed(0)}px;transform:translate(${dx.toFixed(0)}px,${dy.toFixed(0)}px) rotate(${a.toFixed(0)}deg)"><polygon class="hit" points="${ps(poly)}"/><g clip-path="url(#sh${i})"><use href="#pigBig"/></g><polygon class="edge" points="${ps(poly)}"/></g>`;
      }).join('')}
      <g class="seams" id="seams" fill="none" stroke="#ffd84a" stroke-width="3" stroke-linejoin="round">${seams.map(s => `<polyline points="${s}"/>`).join('')}</g>
    </svg></div>
    <p class="muted" id="choreCount">Tap each piece to glue it back. 0 of 12</p>
    <div class="bar"><i id="choreBar"></i></div>
    <button class="hold" id="holdBtn" type="button" hidden><i id="holdBar"></i><span>Hold the clamp for 7 seconds</span></button>
    <button class="cta ghost" id="choreQuit" type="button">Give up</button>`, 'Glue the cookie jar chore');
  let placed = 0;
  const mid = ["That piece goes on the ear, darling.", "Line up the snout first.", "Slower. Glue needs patience. So do I.", "Halfway. Don't get excited.", "I fixed a whole jukebox once. You can fix a pig.", "Almost there. Check under the fridge for the last bit."];
  $('choreSvg').onclick = e => {
    const g = e.target.closest('.shard'); if (!g || g.classList.contains('placed')) return;
    g.classList.add('placed'); g.style.transform = 'none'; const svg = $('choreSvg'); svg.insertBefore(g, svg.querySelector('defs').nextSibling);
    placed++; sfx.glue(); buzz(8);
    $('choreCount').textContent = `Tap each piece to glue it back. ${placed} of 12`;
    $('choreBar').style.width = (placed / 12 * 100) + '%';
    if (placed % 2 === 0 && placed < 12) $('mquip').textContent = mid[placed / 2 - 1];
    if (placed === 12) {
      $('seams').classList.add('on'); $('holdBtn').hidden = false;
      $('mquip').textContent = "Good. Now hold the clamp while the glue sets. Don't you dare let go.";
      $('choreCount').textContent = 'All 12 pieces glued.';
    }
  };
  let holdStart = 0, raf = 0, finished = false;
  const tick = () => {
    const p = Math.min(1, (performance.now() - holdStart) / 7000);
    $('holdBar').style.width = (p * 100) + '%';
    if (p >= 1) { done(); return; }
    if (Math.floor(p * 70) % 10 === 0) buzz(5);
    raf = requestAnimationFrame(tick);
  };
  const press = e => { if (finished || holdStart) return; e.preventDefault(); holdStart = performance.now(); raf = requestAnimationFrame(tick); $('mquip').textContent = 'Hold it... hold it...'; };
  const release = () => {
    if (finished || !holdStart) return;
    cancelAnimationFrame(raf); holdStart = 0; $('holdBar').style.width = '0';
    $('mquip').textContent = pick(["You let go! The snout slid off. Start the clamp over.", "Uff da. Seven seconds, darling. Seven.", "I've held a ladder longer than that. Again."]);
    sfx.glue();
  };
  const hb = $('holdBtn');
  hb.addEventListener('pointerdown', press); hb.addEventListener('pointerup', release); hb.addEventListener('pointerleave', release); hb.addEventListener('pointercancel', release);
  hb.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) press(e); });
  hb.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') release(); });
  hb.addEventListener('contextmenu', e => e.preventDefault());
  function done() {
    finished = true; S.begs++; S.credits += pay; save();
    $('mquip').textContent = `Good as new. Here's ${fmt(pay)} chips and a cookie. Don't make it a habit.`;
    hb.hidden = true; $('choreQuit').textContent = 'Back to the reels'; $('choreQuit').className = 'cta gold';
    const r = $('choreSvg').getBoundingClientRect(); coins(24, r.left + r.width / 2, r.top + r.height / 2); sfx.big();
    updateUI();
  }
  $('choreQuit').onclick = () => {
    cancelAnimationFrame(raf); closeModal(); updateUI();
    if (!finished) say('broke', "Quitting already? Fine, I'll fix it myself. Again."); else say('small', 'There. The allowance comes back at midnight. Pace yourself.');
  };
}

// ---------- daily allowance ----------
function allowanceInfo() {
  const today = dayKey();
  if (S.lastClaim === today) return null;
  let streak, note = '';
  if (!S.lastClaim) { streak = 1; }
  else {
    const gap = dayNum(today) - dayNum(S.lastClaim);
    if (gap <= 1) streak = (S.streak % 7) + 1;
    else if (gap === 2) { streak = (S.streak % 7) + 1; note = "You missed yesterday. I forgive you. This once. I put it in the family tree, though."; }
    else { streak = Math.max(1, (S.streak % 7) + 1 - 2); note = "Where have you been? I had the band play your song to an empty room. Your streak slipped back two days."; }
  }
  return { streak, amount: ALLOWANCE[streak - 1], note };
}
function showAllowance() {
  const a = allowanceInfo();
  if (!a) {
    openModal(`<h2>The cookie jar</h2><svg class="jarart" viewBox="0 0 340 260" aria-hidden="true"><use href="#pigBig"/></svg>
      ${hostHtml(`I refill it at midnight, darling. You're on day ${S.streak} of 7.`)}
      <div class="week">${ALLOWANCE.map((v, i) => `<div class="${i < S.streak ? 'done' : ''} ${i === 6 ? 'd7' : ''}">Day ${i + 1}<b>${v >= 10000 ? Math.round(v / 1000) + 'k' : fmt(v)}</b></div>`).join('')}</div>
      <button class="cta ghost" id="mClose" type="button">Back</button>`, 'Cookie jar');
    $('mClose').onclick = closeModal; return;
  }
  const line = a.note || (a.streak === 7 ? "Day seven! The jar's overflowing. Don't eat them all at once." : a.streak === 1 ? "Here's your allowance. I baked it myself. Out of chips." : `Day ${a.streak} in a row. I like a regular.`);
  openModal(`<h2>${a.streak === 7 ? 'Lucky seventh day!' : "Cookie jar's full"}</h2>
    <svg class="jarart wobble" viewBox="0 0 340 260" aria-hidden="true"><use href="#pigBig"/></svg>
    ${hostHtml(esc(line))}
    <div class="week">${ALLOWANCE.map((v, i) => `<div class="${i < a.streak - 1 ? 'done' : ''} ${i === a.streak - 1 ? 'now' : ''} ${i === 6 ? 'd7' : ''}">Day ${i + 1}<b>${v >= 10000 ? Math.round(v / 1000) + 'k' : fmt(v)}</b></div>`).join('')}</div>
    <div class="big-amt">${fmt(a.amount)}</div>
    <button class="cta gold" id="claim" type="button">Take the cookies</button>`, 'Daily allowance');
  $('claim').onclick = () => {
    audio(); S.credits += a.amount; S.streak = a.streak; S.lastClaim = dayKey(); save();
    const r = $('claim').getBoundingClientRect(); coins(40, r.left + r.width / 2, r.top);
    sfx.bells(); closeModal(); setCredits(900); updateUI();
    say('greet', a.streak === 7 ? "Seventy-seven thousand! Go make me proud." : 'Now go spin something. Lucky Lady Classic is warmed up.');
  };
}
function welcome() {
  openModal(`<h2>Lady Elaine's 7s</h2>
    ${hostHtml("Well, hello, darling! I'm Lady Elaine. I own this joint. I bought it with yard-sale money.")}
    <p>Everything here runs on sevens. Line up 7s, find three pig cookie jars for a jackpot, and every 7th spin is a Lucky Spin.</p>
    <p class="muted">Every morning I fill the cookie jar with chips. Run out and you can beg, but I'll put you to work. Play chips only: no real money, ever.</p>
    <button class="cta gold" id="go" type="button">Let's play</button>`, 'Welcome');
  $('go').onclick = () => { audio(); S.welcomed = true; save(); closeModal(); showAllowance(); };
}

// ---------- pays & menu ----------
function showPays() {
  const lb = betAmt() / 7, row = (s, n, m) => `<div><span class="sy">${s}</span><span>${n}</span><b>${typeof m === 'number' ? fmt(m * lb) : m}</b></div>`;
  openModal(`<h2>Pays</h2><p class="muted">7 lines. Line pays shown in chips at your bet of ${fmt(betAmt())}.</p>
    <div class="pays">
      ${row(use('pig') + use('pig') + use('pig'), 'Pig cookie jar on all 3 reels, anywhere', 'Jackpot')}
      ${row(use('hat'), "Elaine's hat: wild, middle reel only", 'Wild')}
      ${row(use('b7') + use('b7') + use('b7'), 'Diamond 7s', 777)}
      ${row(use('g7') + use('g7') + use('g7'), 'Gold 7s', 177)}
      ${row(use('r7') + use('r7') + use('r7'), 'Red 7s', 77)}
      ${row(use('r7') + use('g7') + use('b7'), 'Any three 7s', L.ANY7)}
      ${row(use('guitar') + use('guitar') + use('guitar'), 'Metal guitars', 27)}
      ${row(use('burger') + use('burger') + use('burger'), 'Double bacon burgers', 17)}
      ${row(use('candy') + use('candy') + use('candy'), 'Crunch bars', 12)}
      ${row(use('mini') + use('mini') + use('mini'), 'Chocolate minis', 7)}
      ${row(use('cherry') + use('cherry') + use('cherry'), 'Cherries', 7)}
      ${row(use('cherry') + use('cherry'), 'Two cherries from the left', L.TWO_CHERRIES)}
    </div>
    <div class="linemap">${L.LINES.map((rows, i) => `<svg viewBox="0 0 30 30" aria-label="Line ${i + 1}"><polyline fill="none" stroke="${LINE_COLORS[i]}" stroke-width="3" stroke-linecap="round" points="${rows.map((r, k) => `${5 + k * 10},${5 + r * 10}`).join(' ')}"/></svg>`).join('')}</div>
    <p class="muted">Every 7th spin is a Lucky Spin: the machine draws twice and keeps the better result. Cookie Jar jackpots grow with every bet.</p>
    <button class="cta ghost" id="mClose" type="button">Close</button>`, 'Pay table');
  $('mClose').onclick = closeModal;
}
function showMenu() {
  openModal(`<h2>Menu</h2>
    <button class="cta ghost" id="mSound" type="button">Sound: ${S.sound ? 'on' : 'off'}</button>
    <button class="cta ghost" id="mPays" type="button">Pays and rules</button>
    <button class="cta ghost" id="mJar" type="button">Cookie jar allowance</button>
    <p class="muted">Spins: ${fmt(S.spins)} · Jackpots: ${fmt(S.jackpots)} · Biggest win: ${fmt(S.biggest)}</p>
    <button class="cta ghost" id="mReset" type="button">Start over</button>
    <p class="muted">Lady Elaine's 7s, prototype. Made for Mom. Play chips only, no cash value.</p>
    <button class="cta" id="mClose" type="button">Close</button>`, 'Menu');
  $('mSound').onclick = () => { S.sound = !S.sound; save(); $('mSound').textContent = 'Sound: ' + (S.sound ? 'on' : 'off'); if (S.sound) sfx.coin(); };
  $('mPays').onclick = showPays;
  $('mJar').onclick = showAllowance;
  let armed = false;
  $('mReset').onclick = () => {
    if (!armed) { armed = true; $('mReset').textContent = 'Tap again to erase all progress'; return; }
    S = fresh(); save(); shownCredits = 0; grid = L.windowAt(S.stops); [0, 1, 2].forEach(r => paintReel(r, grid[r])); closeModal(); goLobby(); updateUI(); welcome();
  };
  $('mClose').onclick = closeModal;
}

// ---------- lobby ----------
function cab(c1, c2, title, locked) {
  return `<svg viewBox="0 0 300 150" aria-hidden="true"><rect width="300" height="150" fill="${c1}"/><circle cx="150" cy="180" r="140" fill="${c2}" opacity=".22"/>
  <g opacity="${locked ? 0.45 : 1}"><rect x="90" y="10" width="120" height="136" rx="14" fill="#1a050c" stroke="${c2}" stroke-width="4"/>
  <rect x="99" y="18" width="102" height="28" rx="9" fill="${c1}" stroke="${c2}" stroke-width="2"/>
  <text x="150" y="37" text-anchor="middle" font-family="Limelight,serif" font-size="11" fill="${c2}">${esc(title)}</text>
  <rect x="100" y="54" width="100" height="48" rx="5" fill="#fffaf2"/>
  <use href="#s-r7" x="101" y="57" width="32" height="42"/><use href="#s-pig" x="134" y="57" width="32" height="42"/><use href="#s-r7" x="167" y="57" width="32" height="42"/>
  <rect x="122" y="112" width="56" height="20" rx="10" fill="#ff3d8b"/></g>
  ${locked ? `<g transform="translate(150 80)"><rect x="-18" y="-4" width="36" height="28" rx="6" fill="${c2}"/><path d="M-11 -4v-9a11 11 0 0 1 22 0v9" stroke="${c2}" stroke-width="6" fill="none"/></g>` : ''}</svg>`;
}
function renderLobby() {
  $('machList').innerHTML = MACHINES.map(([n, lv, c1, c2, d], i) => {
    if (i === 0) return `<button class="mcard open" id="playMain" type="button">${cab(c1, c2, 'Lucky Lady', false)}<div class="t"><h3>${esc(n)}</h3><small>${esc(d)}</small></div><span class="play">Play</span></button>`;
    const reached = S.level >= lv;
    return `<div class="mcard">${cab(c1, c2, n.split(' ').slice(-1)[0], true)}<div class="t"><h3>${esc(n)}</h3><small>${reached ? 'Unlocked. Arriving next build' : 'Unlocks at level ' + lv}</small></div></div>`;
  }).join('');
  $('playMain').onclick = goGame;
}
function goGame() {
  screen = 'game'; $('lobby').hidden = true; $('game').hidden = false; $('homeBtn').hidden = false;
  sizeReels(); [0, 1, 2].forEach(r => paintReel(r, grid[r])); updateUI(); audio();
  if (S.credits < BETS[0]) say('broke'); else say('greet'); armIdle();
}
function goLobby() {
  auto = false; screen = 'lobby'; $('game').hidden = true; $('lobby').hidden = false; $('homeBtn').hidden = true;
  renderLobby(); clearTimeout(idleTimer);
}

// ---------- wiring ----------
$('spinBtn').onclick = () => { if (auto && busy) { auto = false; updateUI(); return; } spin(); };
$('autoBtn').onclick = () => { auto = !auto; sfx.click(); if (auto) { say('auto'); if (!busy) spin(); } updateUI(); };
$('betUp').onclick = () => { if (busy) return; S.bet = Math.min(maxBetIdx(), S.bet + 1); sfx.click(); save(); updateUI(); };
$('betDown').onclick = () => { if (busy) return; S.bet = Math.max(0, S.bet - 1); sfx.click(); save(); updateUI(); };
$('paysBtn').onclick = showPays;
$('menuBtn').onclick = showMenu;
$('jarBtn').onclick = showAllowance;
$('homeBtn').onclick = goLobby;
$('begBtn').onclick = chore;
$('modal').addEventListener('click', e => { if (e.target === $('modal') && !$('sheet').querySelector('#cookies,#choreSvg,#claim,#go')) closeModal(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modalOpen && !$('sheet').querySelector('#cookies,#choreSvg,#claim,#go')) closeModal();
  if ((e.code === 'Space' || e.key === 'Enter') && screen === 'game' && !modalOpen && $('celebrate').hidden && (e.target === document.body)) { e.preventDefault(); spin(); }
});
addEventListener('resize', () => { sizeFx(); if (screen === 'game' && !busy) { sizeReels(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { updateJar(); if (!modalOpen && S.welcomed && allowanceInfo()) showAllowance(); } else { auto = false; save(); } });
setInterval(updateJar, 30000);

// ---------- boot ----------
sizeFx(); renderLobby(); updateUI();
const hour = new Date().getHours();
say('greet', hour < 11 ? 'Good morning, darling. Coffee, cookie, spin.' : hour < 17 ? 'Afternoon, darling. Perfect time for a yard sale. Or a spin.' : 'Evening, darling. One more spin before bed. Or seven.');
if (!S.welcomed) welcome(); else if (allowanceInfo()) showAllowance();
})();

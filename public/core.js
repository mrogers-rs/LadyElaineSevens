// Lady Elaine's 7s — shared state, helpers, Elaine's lines, effects, dialogs and progression.
(() => {
'use strict';
const L = window.Logic, Snd = window.Snd;
const G = window.G = {};
const $ = G.$ = id => document.getElementById(id);
const fmt = G.fmt = n => Math.round(n).toLocaleString('en-US');
const short = G.short = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : fmt(n);
G.sleep = ms => new Promise(r => setTimeout(r, ms));
const pick = G.pick = a => a[Math.floor(Math.random() * a.length)];
G.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
G.use = (k, cls = '') => `<svg viewBox="0 0 100 100" class="${cls}" aria-hidden="true"><use href="#s-${k}"/></svg>`;
const esc = G.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
G.buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };

G.BETS = [7, 77, 777, 7777, 77777];
G.BET_LEVEL = [1, 1, 3, 7, 27];
G.ALLOWANCE = [7777, 8777, 9777, 11777, 14777, 17777, 77777];
G.THEMES = {
  classic:   { a: '#ff3d8b', b: '#7a0d34', bg: '#2a0610', music: 'lounge' },
  toychest:  { a: '#3da0ff', b: '#1a3a8a', bg: '#0c1630', music: 'boogie' },
  simple:    { a: '#e8e8ee', b: '#8a1020', bg: '#120a14', music: 'lounge' },
  nanny:     { a: '#c58bff', b: '#3a1060', bg: '#1a0a2a', music: 'lounge' },
  pipestone: { a: '#e0674a', b: '#5a1a0e', bg: '#16243a', music: 'winter' },
  junk:      { a: '#e9b52a', b: '#6b4a1a', bg: '#2a1a0a', music: 'lounge' },
  easel:     { a: '#5cc8ff', b: '#1f5a7a', bg: '#0e1e2c', music: 'lounge' },
  metal:     { a: '#ff3d3d', b: '#22222c', bg: '#0b0b10', music: 'metal' },
  diner:     { a: '#ff6b4a', b: '#a8301e', bg: '#2a0c08', music: 'boogie' },
  jukebox:   { a: '#f6c453', b: '#4a3000', bg: '#1a1000', music: 'rock' },
};

// ---------- Elaine's lines ----------
G.LINES = {
  greet: ["Well, hello, darling. Pull up a stool.", "There you are! I filled the cookie jar.", "Uff da, look who's back. Spin something.", "I saved your seat. Nobody else wanted it.", "Ready to lose a little? Builds character."],
  lose: ["Uff da. That spin's going in the free box.", "I've seen better odds at a yard sale in the rain.", "That was a donation. I'll spend it on candy.", "Don't look at me like that. I didn't pull the lever.", "Spin it like it's an encore.", "Nope. Not even close, sweetie.", "The machine says no. So do I.", "That one's going in the junk drawer."],
  near: ["Two sevens! Uff da, so close.", "Oh, that third seven saw you coming and ran.", "Almost. Like a jukebox with one bad tube.", "So close I could taste it. Tasted like a crunch bar."],
  small: ["Cute. That buys me one candy bar.", "A win! I'll write it in the family tree.", "See? I told you I liked you. Mostly.", "Little win. I'll take it to the yard sale.", "That'll buy a side of onion rings."],
  big: ["Turn it up! That's heavy metal money!", "That's a double bacon burger with fries. Let's eat.", "I felt that right through my hat.", "Now THAT is how you sit at my machine."],
  mega: ["Rock on, darling! Front row seats!", "I need to sit down. Actually I am sitting down. Keep going!", "That's a whole jukebox worth of quarters!"],
  seven: ["SEVENTASTIC! Somebody call Pipestone and tell them!", "I haven't screamed like that since the last metal concert!", "Put this one in the family tree. In gold ink."],
  broke: ["Out of chips? The cookie jar needs gluing again.", "Broke already? I've got chores, darling.", "Empty pockets. I know the feeling. Grab a chore."],
  lucky: ["Lucky Spin! I slipped a candy mini in the machine. Don't tell.", "Seventh spin, darling. I nudged the odds.", "Lucky Spin. I blew on the reels like dice."],
  tease: ["Come on, one more pig!", "Oh oh oh, the cookie jar's wobbling!"],
  pigs: ["Cookie jar time! Reach in, sweetheart.", "The pigs are lined up! Hands washed?"],
  idle: ["Hello? The reels won't spin themselves.", "I'm getting hungry over here. Spin or I'm ordering a burger.", "Are you napping? I've seen faster paint dry. I would know.", "While you think, I'm repainting the prairie."],
  bigbet: ["That's a big bet. My kind of crazy.", "Big bet! Somebody turn up the amps."],
  level: ["Level up! I'm adding you to the family tree.", "Look at you climbing. Like me on a junk-store ladder."],
  auto: ["Auto spin? Fine, I'll do the work. As usual."],
  classic: ["Lucky Lady Classic. Chrome, cherries and me.", "The original. Like me."],
  toychest: ["Nanny's Toy Chest! Everybody gets a toy. Well, the winners do.", "Play dough, toy cars, the little peg people. I kept them all, darling.", "If a reel gets stubborn, Nanny gives it a nudge."],
  simple: ["Elaine's Simple 7s. Like the machines in the old days. No wilds, no nonsense.", "Bars, cherries and sevens. That's all a lady needs.", "One cherry pays. I'm generous like that."],
  nanny: ["Nanny's Only 7s. No cherries, no nonsense.", "Sevens, sevens, sevens. Just how Nanny likes it.", "Two rainbow 7s and it starts raining sevens."],
  roshi: ["Roshi! Who's a good little shepherd? Show them your toys!", "Roshi's here! He wants to share his toy box. Pick three.", "Uh oh, Roshi dumped out his toys again. Some of these are worth a fortune."],
  sophie: ["Sophie! Get off the machine! ...Oh. Good girl.", "Who let the beagle in? Look what she did!", "Sophie's jumping on the reels again. Treats for her!", "That beagle has a nose for jackpots."],
  pipestone: ["Pipestone! I can smell the hotdish from here.", "Bundle up. Main Street gets a blizzard every winter.", "Home sweet home. Watch out for the water tower, it's lucky."],
  junk: ["My favorite store. Everything's a treasure if you squint.", "Price tags, darling. Everything's negotiable.", "Somebody's junk is my jackpot."],
  easel: ["I painted these prairies myself, you know.", "Hold still. I'm painting you a wild.", "Happy little sevens."],
  metal: ["Front row, darling! Turn it up to eleven!", "Throw your horns up! Rock on!", "I'm in my 80s and I'll out-headbang you."],
  diner: ["Double bacon, fries, onion rings. And a shake. I'm hungry.", "Don't judge my appetite. Judge your spins.", "Bottomless Appetite, darling. That's me."],
  jukebox: ["I fixed this jukebox myself. Hours and hours.", "Find the parts and I'll make it sing.", "Play something loud, darling."],
};
const SPOKEN = new Set(['greet', 'big', 'mega', 'seven', 'pigs', 'broke', 'level', 'classic', 'toychest', 'simple', 'nanny', 'sophie', 'roshi', 'pipestone', 'junk', 'easel', 'metal', 'diner', 'jukebox']);
let lastLine = '';
G.say = (kind, text, el) => {
  const t = text || (() => { let l, a = G.LINES[kind] || G.LINES.greet; do { l = pick(a); } while (l === lastLine && a.length > 1); return l; })();
  lastLine = t;
  const b = el || (G.screen === 'game' ? $('quip') : $('lobbyQuip'));
  if (b) { b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  if (S.voice && (SPOKEN.has(kind) || el === true)) Snd.speak(t);
};

// ---------- state ----------
const KEY = 'le7s.v1';
const msFresh = () => ({ bet: 1, spins: 0, stops: null });
const fresh = () => ({
  credits: 0, xp: 0, level: 1, pools: [0, 0, 0, 0], streak: 0, lastClaim: null, begs: 0, begDay: null, choresDone: [],
  sound: true, music: true, voice: false, welcomed: false, biggest: 0, jackpots: 0, last: 'nanny',
  ms: {}, parts: {}, sophieMs: 0, sophieAt: 300000, roshiIn: 100, candyTs: Date.now(), challenges: null, tree: [], showdown: null, unlockAll: true, version: 2,
});
function parseSave(json) {
  try {
    const s = JSON.parse(json);
    if (!s || typeof s.credits !== 'number') return null;
    const out = Object.assign(fresh(), s);
    if (!s.version) { // first prototype saved one machine at the top level
      out.ms.classic = { bet: s.bet ?? 1, spins: s.spins || 0, stops: s.stops || null };
      delete out.bet; delete out.spins; delete out.stops; out.version = 2; out.unlockAll = true;
    }
    L.ORDER.forEach(id => { if (!out.ms[id]) out.ms[id] = msFresh(); });
    return out;
  } catch (e) { return null; }
}
let S = fresh();
try { S = parseSave(localStorage.getItem(KEY)) || S; } catch (e) { }
L.ORDER.forEach(id => { if (!S.ms[id]) S.ms[id] = msFresh(); });
Object.defineProperty(G, 'S', { get: () => S, set: v => { S = v; } });
G.fresh = fresh; G.msFresh = msFresh;

// Inside the MikeroSoft Games launcher the game runs in a frame, and iPhones don't keep a framed
// site's storage between launches. So the launcher keeps a copy of the save: every save is sent to
// it, and at start-up the game asks for it back and uses whichever copy is newer.
const LAUNCHER = 'https://mikerosoftgames.pages.dev', GAME_ID = 'ladyelainesevens';
const framed = (() => { try { return window.parent !== window; } catch (e) { return true; } })();
// Until the launcher has answered, nothing is saved: a blank start-up state must never overwrite
// the launcher's good copy.
let relayed = !framed, savePending = false;
const bootSavedAt = S.savedAt || 0;
G.save = () => {
  if (!relayed) { savePending = true; return; }
  S.savedAt = Date.now();
  const json = JSON.stringify(S);
  try { localStorage.setItem(KEY, json); } catch (e) { }
  if (framed) try { window.parent.postMessage({ type: 'mikerosoft:save', game: GAME_ID, data: json }, LAUNCHER); } catch (e) { }
};
G.relayDone = () => { if (relayed) return; relayed = true; if (savePending) G.save(); };
G.launcherSave = new Promise(res => {
  if (!framed) { res(null); return; }
  let settled = false;
  const fromLauncher = e => e.origin === LAUNCHER && e.data && e.data.type === 'mikerosoft:data' && e.data.game === GAME_ID;
  const on = e => {
    if (!fromLauncher(e)) return;
    removeEventListener('message', on);
    const json = typeof e.data.data === 'string' ? e.data.data : null;
    if (!settled) { settled = true; clearTimeout(t); res(json); return; }
    // A slow answer, after the game already started without it: if it holds a newer save than the
    // one this frame started with, restore it and start again.
    const s = json && parseSave(json);
    if (s && (s.savedAt || 0) > bootSavedAt) {
      // The launcher may have stored the blank start-up state meanwhile: give it the good one back, marked newest.
      s.savedAt = Date.now(); const good = JSON.stringify(s);
      try { localStorage.setItem(KEY, good); } catch (err) { }
      try { window.parent.postMessage({ type: 'mikerosoft:save', game: GAME_ID, data: good }, LAUNCHER); } catch (err) { }
      relayed = false; // nothing more from this page
      location.reload();
    }
  };
  const t = setTimeout(() => { settled = true; res(null); }, 3000);
  addEventListener('message', on);
  try { window.parent.postMessage({ type: 'mikerosoft:load', game: GAME_ID }, LAUNCHER); } catch (e) { settled = true; clearTimeout(t); res(null); }
});
// Use the launcher's copy when it is newer than the one this frame has.
G.adoptSave = json => {
  const s = json && parseSave(json);
  if (!s || (s.savedAt || 0) <= (S.savedAt || 0)) return false;
  S = s; try { localStorage.setItem(KEY, json); } catch (e) { }
  Snd.enabled = S.sound; Snd.music.on = S.music;
  return true;
};
Snd.enabled = S.sound; Snd.music.on = S.music;

G.dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
G.dayNum = k => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
G.xpNeed = l => Math.round(700 * Math.pow(l, 1.6));
G.unlocked = id => S.unlockAll || S.level >= L.M[id].lvl;
G.maxBetIdx = () => S.unlockAll ? G.BETS.length - 1 : G.BET_LEVEL.reduce((m, lv, i) => (S.level >= lv ? i : m), 0);
G.betsFor = id => { const lo = L.M[id].minBet, hi = Math.max(lo, G.maxBetIdx()); return { lo, hi }; };
G.jpValue = (i, bet) => Math.round(L.JACKPOTS[i].base * bet + S.pools[i]);

// ---------- particles ----------
const cv = $('fx'), cx = cv.getContext('2d');
let parts = [], fxOn = false, dpr = 1;
const coinImg = document.createElement('canvas');
(() => {
  coinImg.width = coinImg.height = 64; const c = coinImg.getContext('2d');
  const g = c.createRadialGradient(22, 20, 4, 32, 32, 30); g.addColorStop(0, '#fff6c9'); g.addColorStop(0.45, '#f6c453'); g.addColorStop(1, '#a8700f');
  c.fillStyle = g; c.beginPath(); c.arc(32, 32, 29, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff0b0'; c.stroke();
  c.fillStyle = '#7a4a00'; c.font = '34px Bungee, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7', 32, 35);
})();
G.sizeFx = () => { dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
G.coins = (n, x, y, mode = 'burst') => {
  if (G.reduce) return;
  for (let i = 0; i < n; i++) {
    const p = mode === 'rain'
      ? { x: Math.random() * innerWidth, y: -40 - Math.random() * 200, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 4 }
      : { x, y, vx: (Math.random() - 0.5) * 12, vy: -8 - Math.random() * 10 };
    parts.push(Object.assign(p, { t: 'coin', r: Math.random() * 6, vr: 0.1 + Math.random() * 0.2, s: 22 + Math.random() * 16, life: 400 }));
  }
  run();
};
G.firework = (x, y) => {
  if (G.reduce) return;
  x = x ?? innerWidth * (0.15 + Math.random() * 0.7); y = y ?? innerHeight * (0.12 + Math.random() * 0.4);
  const col = pick(['#f6c453', '#ff3d8b', '#7fd3ff', '#ffe39a', '#ff7f6e', '#7dff6a']);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, v = 3 + Math.random() * 4; parts.push({ t: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 60 + Math.random() * 30, c: col }); }
  Snd.sfx.boom(); run();
};
G.snow = n => { if (G.reduce) return; for (let i = 0; i < n; i++) parts.push({ t: 'snow', x: Math.random() * innerWidth, y: -10 - Math.random() * 300, vx: (Math.random() - 0.5) * 1.5, vy: 1.5 + Math.random() * 2.5, life: 600, s: 2 + Math.random() * 4 }); run(); };
function run() { if (fxOn) return; fxOn = true; requestAnimationFrame(frame); }
function frame() {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 60);
  for (const p of parts) {
    p.life--; p.x += p.vx; p.y += p.vy;
    if (p.t === 'coin') {
      p.vy += 0.35; p.r += p.vr; const sx = Math.cos(p.r);
      cx.save(); cx.translate(p.x, p.y); cx.scale(sx, 1); cx.drawImage(coinImg, -p.s / 2, -p.s / 2, p.s, p.s); cx.restore();
    } else if (p.t === 'snow') {
      p.vx += (Math.random() - 0.5) * 0.1; cx.fillStyle = '#ffffffd0'; cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, 7); cx.fill();
    } else {
      p.vy += 0.06; p.vx *= 0.98; cx.globalAlpha = Math.min(1, p.life / 40); cx.fillStyle = p.c; cx.fillRect(p.x, p.y, 3, 3); cx.globalAlpha = 1;
    }
  }
  if (parts.length) requestAnimationFrame(frame); else { fxOn = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
}

// ---------- counters, credits, toasts ----------
G.countTo = (el, from, to, ms, onTick, fm = fmt) => new Promise(res => {
  if (G.reduce || ms <= 0) { el.textContent = fm(to); return res(); }
  const t0 = performance.now(); let lastTick = 0;
  const f = t => {
    const p = Math.min(1, (t - t0) / ms), v = from + (to - from) * (1 - Math.pow(1 - p, 3));
    el.textContent = fm(v); if (onTick && t - lastTick > 70) { lastTick = t; onTick(); }
    if (p < 1) requestAnimationFrame(f); else res();
  };
  requestAnimationFrame(f);
});
let shown = S.credits;
const cfmt = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e8 ? 0 : n >= 1e7 ? 1 : 2) + 'M' : fmt(n);
G.setCredits = (ms = 0) => { const from = shown; shown = S.credits; if (ms && from !== S.credits) G.countTo($('credits'), from, S.credits, ms, null, cfmt); else $('credits').textContent = cfmt(S.credits); };
G.resetShown = v => { shown = v; };
G.toast = text => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; document.body.appendChild(t); setTimeout(() => t.remove(), 2900); };
G.updateTop = () => {
  G.setCredits();
  $('lvl').textContent = 'Level ' + S.level;
  $('xpBar').style.width = Math.min(100, (S.xp / G.xpNeed(S.level)) * 100) + '%';
  G.updateJar();
};
G.updateJar = () => {
  const ready = S.lastClaim !== G.dayKey(), b = $('jarBtn');
  b.classList.toggle('ready', ready);
  if (ready) { $('jarTime').textContent = 'Ready'; return; }
  const now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), m = Math.ceil((mid - now) / 60000);
  $('jarTime').textContent = `${Math.floor(m / 60)}h ${m % 60}m`;
};

// ---------- dialogs ----------
G.modalOpen = false;
G.openModal = (html, label, locked) => {
  $('sheet').innerHTML = html; $('sheet').setAttribute('aria-label', label || 'Dialog');
  $('modal').hidden = false; G.modalOpen = true; G.modalLocked = !!locked;
  $('sheet').scrollTop = 0;
  const f = $('sheet').querySelector('button'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 50);
};
G.closeModal = () => { G.inChore = false; $('modal').hidden = true; $('sheet').innerHTML = ''; G.modalOpen = false; G.modalLocked = false; };
G.host = (text, id = 'mquip') => `<div class="host"><svg viewBox="30 10 240 300" aria-hidden="true"><use href="#ladyArt"/></svg><div class="bubble" id="${id}">${text}</div></div>`;
G.mq = t => { const b = $('mquip'); if (b) { b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } if (S.voice) Snd.speak(t); };

// ---------- celebrations ----------
G.celebrate = (amount, tier, title) => new Promise(resolve => {
  const el = $('celebrate'), names = ['', 'Big win', 'Mega win', 'Seventastic!'];
  const ms = G.reduce ? 300 : [0, 2400, 4000, 6500][tier];
  el.className = 'celebrate t' + tier; el.hidden = false;
  $('cTitle').textContent = title || names[tier];
  const quip = pick(G.LINES[tier === 3 ? 'seven' : tier === 2 ? 'mega' : 'big']);
  $('cQuip').textContent = quip; if (S.voice) Snd.speak(quip);
  document.body.classList.add('bounce');
  Snd.sfx.big(); G.buzz(tier >= 2 ? [80, 50, 80, 50, 200] : 60); Snd.music.duck(ms + 1500);
  if (tier >= 2) { Snd.riff(); $('cab') && $('cab').classList.add('shake'); }
  const start = S.credits; S.credits += amount;
  S.biggest = Math.max(S.biggest, amount); G.showdownWin(amount);
  let done = false, skip = false;
  G.coins(30 + tier * 25, 0, 0, 'rain');
  const rainT = setInterval(() => G.coins(6 + tier * 6, 0, 0, 'rain'), 400);
  const fwT = tier === 3 ? setInterval(() => G.firework(), 700) : null;
  const counter = G.countTo($('cAmt'), 0, amount, ms, Snd.sfx.tick);
  const t0 = performance.now();
  const finish = () => {
    if (done) return; done = true;
    clearInterval(rainT); clearInterval(fwT); el.hidden = true; el.onclick = null;
    document.body.classList.remove('bounce'); $('cab') && $('cab').classList.remove('shake');
    G.resetShown(start); G.setCredits(600); Snd.sfx.coin(); G.save(); resolve();
  };
  el.onclick = () => {
    if (performance.now() - t0 < 700) return;
    if (!skip) { skip = true; $('cAmt').textContent = fmt(amount); clearInterval(rainT); setTimeout(finish, 900); }
  };
  counter.then(() => { if (!skip) { skip = true; clearInterval(rainT); setTimeout(finish, 1600); } });
});
// Pay out a win of any size with the right amount of fuss.
G.award = async (amount, bet, title) => {
  if (amount <= 0) return;
  const x = amount / bet;
  G.event('win', 1, { x, amount });
  if (x >= 7) G.event('big', 1);
  if (x < 7 && !title) {
    S.credits += amount; S.biggest = Math.max(S.biggest, amount); G.showdownWin(amount); Snd.sfx.win();
    const r = ($('reelbox') || document.body).getBoundingClientRect();
    G.coins(Math.min(18, 4 + Math.round(x * 2)), r.left + r.width / 2, r.top + r.height / 2);
    G.setCredits(700);
    if (Math.random() < 0.5) G.say('small');
    return;
  }
  await G.celebrate(amount, x >= 77 ? 3 : x >= 17 ? 2 : 1, title);
};

// ---------- levels ----------
G.gainXp = bet => {
  S.xp += bet; let up = false;
  while (S.xp >= G.xpNeed(S.level)) { S.xp -= G.xpNeed(S.level); S.level++; up = true; }
  if (!up) return;
  const reward = 777 + 77 * S.level; S.credits += reward;
  const unlock = L.ORDER.map(id => L.M[id]).find(m => m.lvl === S.level);
  const betUnlock = G.BET_LEVEL.findIndex(l => l === S.level);
  setTimeout(() => {
    G.toast(`Level ${S.level}! +${fmt(reward)} chips`); G.say('level'); Snd.sfx.bells();
    if (betUnlock > 0) setTimeout(() => G.toast(`New bet unlocked: ${fmt(G.BETS[betUnlock])}`), 3000);
    if (unlock) setTimeout(() => G.toast(`${unlock.name} is open!`), 3000);
    G.updateTop(); G.refresh && G.refresh();
  }, 300);
};

// ---------- daily allowance ----------
G.allowanceInfo = () => {
  const today = G.dayKey();
  if (S.lastClaim === today) return null;
  let streak, note = '';
  if (!S.lastClaim) streak = 1;
  else {
    const gap = G.dayNum(today) - G.dayNum(S.lastClaim);
    if (gap <= 1) streak = (S.streak % 7) + 1;
    else if (gap === 2) { streak = (S.streak % 7) + 1; note = "You missed yesterday. I forgive you. This once. I put it in the family tree, though."; }
    else { streak = Math.max(1, (S.streak % 7) + 1 - 2); note = "Where have you been? I had the band play your song to an empty room. Your streak slipped back two days."; }
  }
  return { streak, amount: G.allowanceAmt(streak), note };
};
// The allowance grows with your bankroll: 5% of your chips (at least 10,000), more for every day of the streak.
G.allowanceAmt = day => { const base = Math.max(10000, G.S.credits * 0.05) * G.ALLOWANCE[day - 1] / G.ALLOWANCE[0]; return Math.max(10000, Math.round(base / 100) * 100); };
const weekHtml = (done, now) => `<div class="week">${G.ALLOWANCE.map((_, i) => G.allowanceAmt(i + 1)).map((v, i) => `<div class="${i < done ? 'done' : ''} ${i === now ? 'now' : ''} ${i === 6 ? 'd7' : ''}">Day ${i + 1}<b>${short(v)}</b></div>`).join('')}</div>`;
G.showAllowance = () => {
  const a = G.allowanceInfo();
  if (!a) {
    G.openModal(`<h2>The cookie jar</h2><svg class="jarart" viewBox="0 0 340 260" aria-hidden="true"><use href="#pigBig"/></svg>
      ${G.host(`I refill it at midnight, darling. You're on day ${S.streak} of 7.`)}${weekHtml(S.streak, -1)}
      <button class="cta ghost" id="mClose" type="button">Back</button>`, 'Cookie jar');
    $('mClose').onclick = G.closeModal; return;
  }
  const line = a.note || (a.streak === 7 ? "Day seven! The jar's overflowing. Don't eat them all at once." : a.streak === 1 ? "Here's your allowance. I baked it myself. Out of chips." : `Day ${a.streak} in a row. I like a regular.`);
  G.openModal(`<h2>${a.streak === 7 ? 'Lucky seventh day!' : "Cookie jar's full"}</h2>
    <svg class="jarart wobble" viewBox="0 0 340 260" aria-hidden="true"><use href="#pigBig"/></svg>
    ${G.host(esc(line))}${weekHtml(a.streak - 1, a.streak - 1)}
    <div class="big-amt">${fmt(a.amount)}</div>
    <button class="cta gold" id="claim" type="button">Take the cookies</button>`, 'Daily allowance', true);
  $('claim').onclick = () => {
    Snd.audio(); S.credits += a.amount; S.streak = a.streak; S.lastClaim = G.dayKey(); G.save();
    const r = $('claim').getBoundingClientRect(); G.coins(40, r.left + r.width / 2, r.top);
    Snd.sfx.bells(); G.closeModal(); G.setCredits(900); G.updateTop(); G.refresh && G.refresh();
    G.say('greet', a.streak === 7 ? "The big one! Go make me proud." : 'Now go spin something, darling.');
  };
};

// ---------- the Cookie Jar jackpot (all machines) ----------
G.cookieJar = (bet, forceTier) => new Promise(resolve => {
  const tier = forceTier ?? L.pickTier(Math.random), board = L.cookieBoard(tier, Math.random), counts = [0, 0, 0, 0];
  const tiersHtml = () => L.JACKPOTS.map((j, i) => `<div class="t${i}" id="tier${i}">${j.name}<b>${short(G.jpValue(i, bet))}</b><i>${'●'.repeat(counts[i])}${'○'.repeat(3 - counts[i])}</i></div>`).join('');
  G.openModal(`<h2>The Cookie Jar</h2>
    <svg class="jarart wobble" viewBox="0 0 340 260" aria-hidden="true"><use href="#pigBig"/></svg>
    ${G.host("Reach into the pig, darling. Find three of a kind. Every jackpot sends us on an adventure, with free spins after.")}
    <div class="tiers" id="tiers">${tiersHtml()}</div>
    <div class="cookies" id="cookies">${board.map((_, i) => `<button class="cookie" type="button" data-i="${i}" aria-label="Cookie ${i + 1}"></button>`).join('')}</div>`, 'The Cookie Jar jackpot game', true);
  Snd.sfx.bells();
  let over = false;
  $('cookies').onclick = async e => {
    const b = e.target.closest('.cookie'); if (!b || over || b.classList.contains('shown')) return;
    const t = board[+b.dataset.i]; counts[t]++;
    b.classList.add('shown', 't' + t); b.textContent = L.JACKPOTS[t].name; Snd.sfx.pop(); G.buzz(15);
    $('tiers').innerHTML = tiersHtml();
    if (counts[t] === 2 && t >= 2) G.mq(t === 3 ? 'Two Grands! Oh my hat!' : 'Two Majors. I need a cookie.');
    if (counts[t] < 3) return;
    over = true;
    [...$('cookies').children].forEach(c => { if (!c.classList.contains('shown')) { const k = board[+c.dataset.i]; c.classList.add('shown', 't' + k, 'dim'); c.textContent = L.JACKPOTS[k].name; } });
    $('tier' + t).classList.add('hit');
    G.mq(["A Mini! Let's go see what's in my trunk.", "The Minor! Grab your purse, we're going to a yard sale.", "The MAJOR! To the junk store, darling!", 'THE GRAND! The jukebox! Get my toolbox!'][t]);
    const value = G.jpValue(t, bet);
    await G.sleep(1800);
    G.closeModal(); S.pools[t] = 0; S.jackpots++; G.event('jackpot', 1); G.save();
    const game = L.JACKPOTS[t].game;
    const final = game ? await G.MINI[game](value, bet) : value;
    G.treeDrop(true);
    await G.award(final, bet, `${L.JACKPOTS[t].name} jackpot`);
    if (L.JACKPOTS[t].fs && G.addFree) G.addFree(L.JACKPOTS[t].fs, ['Elaine\'s Trunk', 'the Yard Sale', 'the Junk Store', 'the jukebox'][t]);
    resolve(final);
  };
});
})();

// Lady Elaine's 7s — begging for chips. Elaine pays, but only for annoying, mundane chores.
(() => {
'use strict';
const G = window.G, Snd = window.Snd, $ = G.$, fmt = G.fmt;
const pick = G.pick;
const CHORES = [
  { id: 'glue', name: 'Glue the cookie jar', icon: 'pig', blurb: '12 pieces, then hold the clamp' },
  { id: 'stickers', name: 'Sort yard-sale stickers', icon: 'ticket', blurb: '21 price stickers into 3 cans' },
  { id: 'candy', name: 'Unwrap candy minis', icon: 'mini', blurb: 'For the candy dish. No eating.' },
  { id: 'paint', name: 'Watch the paint dry', icon: 'palette', blurb: '77 seconds. Do not touch it.' },
  { id: 'dust', name: 'Dust the glassware', icon: 'teacup', blurb: 'Every speck, darling' },
  { id: 'tree', name: 'Copy the family tree', icon: 'note', blurb: 'Neatly. In pen.' },
  { id: 'dishes', name: 'Wash the burger dishes', icon: 'burger', blurb: 'Seven greasy plates' },
  { id: 'cookies', name: 'Ice the Christmas cookies', icon: 'xcookie', blurb: 'Trace the icing on 5 cookies' },
  { id: 'cart', name: 'Push her junk-store cart', icon: 'lamp', blurb: 'Left, right, left. Watch it fill up.' },
  { id: 'room', name: 'Clean your bedroom', icon: 'bear', blurb: 'Every toy back in the toy chest' },
  { id: 'nanny', name: 'Wake Nanny up', icon: 'recliner', blurb: 'She is NOT sleeping. Nudge her anyway.' },
];
G.CHORES = CHORES;
const today = () => G.dayKey();
function resetDay() { const S = G.S; if (S.begDay !== today()) { S.begDay = today(); S.begs = 0; S.choresDone = []; } }
G.chorePay = () => { resetDay(); const S = G.S; return Math.round(777 * (1 + (S.level - 1) * 0.1) * [1, 0.7, 0.5][Math.min(S.begs, 2)]); };

// ---------- menu ----------
G.chores = () => {
  resetDay();
  const S = G.S, pay = G.chorePay(), done = new Set(S.choresDone), left = CHORES.filter(c => !done.has(c.id));
  const opener = S.begs === 0 ? "Broke? Oh, sweetie. I don't hand out chips. I hand out chores. Pick one."
    : S.begs === 1 ? "Again? I'm starting to think you like chores." : "I'm not a bank, I'm a lady. But I do have more chores.";
  const list = (left.length ? CHORES : CHORES.filter(c => c.id === 'glue')).map(c => {
    const d = done.has(c.id) && left.length;
    return `<button class="chorebtn" type="button" data-c="${c.id}" ${d ? 'disabled' : ''}>${G.use(c.icon)}<span><b>${c.name}</b><small>${d ? 'Done today' : c.blurb}</small></span></button>`;
  }).join('');
  G.openModal(`<h2>Beg Elaine</h2>${G.host(left.length ? opener : "You did every chore I have. The pig fell off the counter again, though.")}
    <p class="muted">Each chore pays <b>${fmt(pay)}</b> chips right now. Pay drops with every beg and resets at midnight.</p>
    <div class="chorelist" id="chList">${list}</div>
    <button class="cta ghost" id="mClose" type="button">Never mind</button>`, 'Chores');
  $('chList').onclick = e => { const b = e.target.closest('.chorebtn'); if (b && !b.disabled) G.runChore(b.dataset.c); };
  $('mClose').onclick = G.closeModal;
};
let nagMode = false;
G.runChore = (id, nag = false) => {
  Snd.audio(); nagMode = nag;
  const S = G.S, pay = nag ? Math.round(777 * (1 + (S.level - 1) * 0.1)) : G.chorePay();
  RUN[id](pay, id);
};

// ---------- the 5-minute nag: Elaine makes you take a chore break ----------
const NAG_MS = G.NAG_MS = 5 * 60000;
// Play time counts while you're at a machine and active (a spin or a tap in the last 90 seconds),
// including Cookie Jars, mini-games and bonuses, but not while doing a chore. It measures real elapsed
// time, because phones slow timers down (more so inside the MikeroSoft launcher's frame).
G.lastAct = 0;
G.inChore = false;
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { if (G.screen === 'game') G.lastAct = Date.now(); }, true));
let lastTick = Date.now();
setInterval(() => {
  const S = G.S, now = Date.now(), dt = Math.min(now - lastTick, 5000); lastTick = now;
  const active = G.screen === 'game' && !document.hidden && now - G.lastAct < 90000;
  if (active) S.totalMs = (S.totalMs || 0) + dt; // total time played, shown on the leaderboard
  if (active && !G.inChore) { S.playMs = (S.playMs || 0) + dt; S.sophieMs = (S.sophieMs || 0) + dt; }
}, 1000);
G.nagDue = () => (G.S.playMs || 0) >= NAG_MS;
// Sophie the beagle visits about every 5 minutes of play.
G.sophieDue = () => (G.S.sophieMs || 0) >= (G.S.sophieAt || 300000);
G.sophieDone = () => { G.S.sophieMs = 0; G.S.sophieAt = Math.round((4 + Math.random() * 2) * 60000); };
const NAG = [
  "Five minutes on my machines without a break? Uff da. Your eyes are going square. Chore time.",
  "You've been sitting here so long the stool's got your shape. Up! I've got a job for you.",
  "Five minutes, darling. In my day we went outside. Do this chore and I'll let you back on.",
  "That's enough spinning for one sitting. Even I take breaks, and I went to a metal concert last month.",
  "Hands off the button. You've been at it too long. I need help around here.",
  "Are you still here? The cookie jar's empty, the dishes are dirty and you're spinning. Chore. Now.",
];
G.nag = () => {
  const c = G.pick(CHORES);
  Snd.sfx.wrong(); G.buzz([60, 40, 60]);
  G.openModal(`<h2>Break time!</h2>${G.host(G.esc(G.pick(NAG)))}
    <div class="chorelist"><div class="chorebtn">${G.use(c.icon)}<span><b>${c.name}</b><small>${c.blurb}</small></span></div></div>
    <p class="muted">No more spins until it's done. Elaine pays for it, of course. She's not a monster.</p>
    <button class="cta gold" id="nagGo" type="button">Fine, I'll do it</button>`, 'Chore break', true);
  if (G.S.voice) Snd.speak($('mquip').textContent);
  $('nagGo').onclick = () => G.runChore(c.id, true);
};

// ---------- shared frame ----------
function open(id, title, opener, body) {
  G.inChore = true;
  const nag = nagMode; nagMode = false;
  G.openModal(`<h2>${title}</h2>${G.host(G.esc(opener))}<div class="chore">${body}</div>
    <div class="bar"><i id="choreBar"></i></div><p class="muted" id="choreCount"></p>
    <button class="cta ghost" id="choreQuit" type="button">Give up</button>`, title + ' chore', true);
  let finished = false;
  const ctl = {
    get done() { return finished; },
    progress(p, text) { $('choreBar').style.width = Math.min(100, p * 100) + '%'; if (text != null) $('choreCount').textContent = text; },
    finish(pay, line) {
      if (finished) return; finished = true;
      const S = G.S; resetDay();
      if (nag) S.playMs = 0; else { S.begs++; if (!S.choresDone.includes(id)) S.choresDone.push(id); }
      S.credits += pay; S.choresTotal = (S.choresTotal || 0) + 1; G.save();
      G.mq(`${line} Here's ${fmt(pay)} chips. Don't make it a habit.`);
      $('choreQuit').textContent = 'Back to the reels'; $('choreQuit').className = 'cta gold';
      const r = $('sheet').getBoundingClientRect(); G.coins(24, r.left + r.width / 2, r.top + r.height / 2); Snd.sfx.big();
      G.event('chore', 1); G.refresh();
    },
    cleanup: null,
  };
  $('choreQuit').onclick = () => {
    G.inChore = false;
    if (ctl.cleanup) ctl.cleanup();
    G.closeModal(); G.refresh();
    if (!finished) G.say('broke', pick(["Quitting already? Fine, I'll do it myself. Again.", 'Lazy. I love you, but lazy.', 'You gave up? I raised you better.']));
    else G.say('small', 'There. The allowance comes back at midnight. Pace yourself.');
  };
  return ctl;
}

const RUN = {};
// ---------- 1. glue the cookie jar ----------
RUN.glue = (pay, id) => {
  const C = 4, R = 3, x0 = 4, x1 = 336, y0 = 26, y1 = 252, pts = [];
  for (let j = 0; j <= R; j++) for (let i = 0; i <= C; i++) {
    const edge = i === 0 || j === 0 || i === C || j === R;
    pts.push([x0 + (x1 - x0) * i / C + (edge ? 0 : (Math.random() - 0.5) * 34), y0 + (y1 - y0) * j / R + (edge ? 0 : (Math.random() - 0.5) * 30)]);
  }
  const P = (i, j) => pts[j * (C + 1) + i], polys = [];
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) polys.push([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
  const ps = p => p.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ');
  const order = polys.map((_, i) => i).sort(() => Math.random() - 0.5), seams = [];
  for (let j = 1; j < R; j++) seams.push(ps(Array.from({ length: C + 1 }, (_, i) => P(i, j))));
  for (let i = 1; i < C; i++) seams.push(ps(Array.from({ length: R + 1 }, (_, j) => P(i, j))));
  const ctl = open(id, 'Glue the cookie jar', 'The cookie jar fell off the counter. Glue it back together. Every piece.', `<svg viewBox="-40 -30 420 320" id="choreSvg" aria-label="Broken pig cookie jar">
      <defs>${polys.map((p, i) => `<clipPath id="sh${i}"><polygon points="${ps(p)}"/></clipPath>`).join('')}</defs>
      ${order.map(i => {
        const poly = polys[i], cxp = poly.reduce((s, q) => s + q[0], 0) / 4, cyp = poly.reduce((s, q) => s + q[1], 0) / 4;
        const rad = Math.max(...poly.map(q => Math.hypot(q[0] - cxp, q[1] - cyp))) + 6;
        const rnd = (lo, hi) => lo + Math.random() * Math.max(0, hi - lo);
        const dx = rnd(Math.max(-90, -40 + rad - cxp), Math.min(90, 380 - rad - cxp));
        const dy = rnd(Math.max(-70, -30 + rad - cyp), Math.min(70, 290 - rad - cyp));
        const a = (Math.random() - 0.5) * 50;
        return `<g class="shard" data-i="${i}" style="transform-box:view-box;transform-origin:${cxp.toFixed(0)}px ${cyp.toFixed(0)}px;transform:translate(${dx.toFixed(0)}px,${dy.toFixed(0)}px) rotate(${a.toFixed(0)}deg)"><polygon class="hit" points="${ps(poly)}"/><g clip-path="url(#sh${i})"><use href="#pigBig"/></g><polygon class="edge" points="${ps(poly)}"/></g>`;
      }).join('')}
      <g class="seams" id="seams" fill="none" stroke="#ffd84a" stroke-width="3" stroke-linejoin="round">${seams.map(s => `<polyline points="${s}"/>`).join('')}</g>
    </svg>
    <button class="hold" id="holdBtn" type="button" hidden><i id="holdBar"></i><span>Hold the clamp for 7 seconds</span></button>`);
  ctl.progress(0, 'Tap each piece to glue it back. 0 of 12');
  let placed = 0;
  const mid = ["That piece goes on the ear, darling.", "Line up the snout first.", "Slower. Glue needs patience. So do I.", "Halfway. Don't get excited.", "I fixed a whole jukebox once. You can fix a pig.", "Almost there. Check under the fridge for the last bit."];
  $('choreSvg').onclick = e => {
    const g = e.target.closest('.shard'); if (!g || g.classList.contains('placed')) return;
    g.classList.add('placed'); g.style.transform = 'none'; const svg = $('choreSvg'); svg.insertBefore(g, svg.querySelector('defs').nextSibling);
    placed++; Snd.sfx.glue(); G.buzz(8);
    ctl.progress(placed / 13, `Tap each piece to glue it back. ${placed} of 12`);
    if (placed % 2 === 0 && placed < 12) G.mq(mid[placed / 2 - 1]);
    if (placed === 12) { $('seams').classList.add('on'); $('holdBtn').hidden = false; G.mq("Good. Now hold the clamp while the glue sets. Don't you dare let go."); ctl.progress(12 / 13, 'All 12 pieces glued.'); }
  };
  let holdStart = 0, raf = 0;
  const tick = () => {
    const p = Math.min(1, (performance.now() - holdStart) / 7000);
    $('holdBar').style.width = (p * 100) + '%';
    if (p >= 1) { $('holdBtn').hidden = true; ctl.finish(pay, 'Good as new.'); return; }
    raf = requestAnimationFrame(tick);
  };
  const press = e => { if (ctl.done || holdStart) return; e.preventDefault(); holdStart = performance.now(); raf = requestAnimationFrame(tick); G.mq('Hold it... hold it...'); };
  const release = () => {
    if (ctl.done || !holdStart) return;
    cancelAnimationFrame(raf); holdStart = 0; $('holdBar').style.width = '0';
    G.mq(pick(["You let go! The snout slid off. Start the clamp over.", "Uff da. Seven seconds, darling. Seven.", "I've held a ladder longer than that. Again."])); Snd.sfx.glue();
  };
  const hb = $('holdBtn');
  hb.addEventListener('pointerdown', press); hb.addEventListener('pointerup', release); hb.addEventListener('pointerleave', release); hb.addEventListener('pointercancel', release);
  hb.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) press(e); });
  hb.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') release(); });
  hb.addEventListener('contextmenu', e => e.preventDefault());
  ctl.cleanup = () => cancelAnimationFrame(raf);
};

// ---------- 2. sort yard-sale stickers ----------
RUN.stickers = (pay, id) => {
  const CANS = [['25¢', '#7fd3ff'], ['50¢', '#7ee08a'], ['$1', '#ff9f43']], N = 21;
  const seq = Array.from({ length: N }, () => Math.floor(Math.random() * 3));
  const ctl = open(id, 'Sort the stickers', "My yard-sale price stickers got mixed up. Put each one in the right coffee can. Quarters, half-dollars, dollars.",
    `<div class="sticker" id="stk"></div><div class="cans" id="cans">${CANS.map(([t, c], i) => `<button type="button" data-k="${i}" style="--c:${c}"><b>${t}</b><small>can</small></button>`).join('')}</div>`);
  let i = 0, wrong = 0;
  const show = () => { const [t, c] = CANS[seq[i]]; const s = $('stk'); s.textContent = t; s.style.setProperty('--c', c); s.classList.remove('in'); void s.offsetWidth; s.classList.add('in'); s.style.setProperty('--r', ((Math.random() - 0.5) * 30) + 'deg'); };
  ctl.progress(0, `0 of ${N} sorted`); show();
  $('cans').onclick = e => {
    const b = e.target.closest('button'); if (!b || ctl.done) return;
    if (+b.dataset.k !== seq[i]) {
      wrong++; Snd.sfx.wrong(); G.buzz(40);
      seq.push(Math.floor(Math.random() * 3));
      G.mq(pick(["Wrong can! Now I have to re-sort that whole can. Here's another sticker.", 'Darling, that is not a quarter.', 'Read the sticker. Slowly.']));
      ctl.progress(i / seq.length, `${i} of ${seq.length} sorted. Wrong can! +1 sticker`); return;
    }
    i++; Snd.sfx.tick(); Snd.sfx.click();
    if (i === 7) G.mq('Seven down. Did you know I price everything in my head first?');
    if (i === 14) G.mq('Fourteen. My fingers are sticky just watching.');
    ctl.progress(i / seq.length, `${i} of ${seq.length} sorted`);
    if (i >= seq.length) { $('stk').textContent = '✓'; ctl.finish(pay, wrong ? `Sorted. Only ${wrong} mistake${wrong > 1 ? 's' : ''}.` : 'Perfect sorting!'); return; }
    show();
  };
};

// ---------- 3. unwrap candy minis ----------
RUN.candy = (pay, id) => {
  let need = 14, done = 0;
  const ctl = open(id, 'Unwrap the minis', 'Unwrap the chocolate minis for my candy dish. Three tugs each. And do NOT eat any.',
    `<div class="minis" id="minis"></div>`);
  const add = () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mini'; b.dataset.t = 0; b.innerHTML = G.use('mini'); b.setAttribute('aria-label', 'Wrapped chocolate'); $('minis').appendChild(b); };
  for (let k = 0; k < need; k++) add();
  ctl.progress(0, `0 of ${need} unwrapped`);
  $('minis').onclick = e => {
    const b = e.target.closest('.mini'); if (!b || b.disabled || ctl.done) return;
    b.dataset.t = +b.dataset.t + 1; Snd.sfx.scrub(); b.style.setProperty('--t', b.dataset.t);
    if (+b.dataset.t < 3) return;
    b.disabled = true; b.classList.add('open'); done++; Snd.sfx.pop();
    if (Math.random() < 0.12 && need < 24) {
      need += 2; add(); add();
      G.mq(pick(['Oops. I ate one. And another. Unwrap two more.', "Those were Elaine's tax. Two more, please.", "Don't look at me. That's chocolate on YOUR fingers. Two more."]));
      Snd.sfx.chomp();
    } else if (done % 5 === 0) G.mq(pick(['Faster. The candy dish is empty and I am staring at it.', 'Smells good, right? Do not.', 'You are getting chocolate on my tablecloth.']));
    ctl.progress(done / need, `${done} of ${need} unwrapped`);
    if (done >= need) ctl.finish(pay, 'The candy dish is full. I ate four. Fine, six.');
  };
};

// ---------- 4. watch the paint dry ----------
RUN.paint = (pay, id) => {
  const LEN = 77;
  const ctl = open(id, 'Watch the paint dry', "I just painted the prairie. Watch it dry. 77 seconds. If you touch it, I start over.",
    `<button class="canvas wet" id="wet" type="button" aria-label="Wet painting. Do not touch."><svg viewBox="0 0 300 180" aria-hidden="true"><rect width="300" height="180" fill="#8fd0ff"/><circle cx="240" cy="40" r="20" fill="#ffe39a"/><path d="M0 120q70-30 150 0t150-10v70H0z" fill="#e0c060"/><path d="M0 140q80-20 150 5t150-5v40H0z" fill="#c8a040"/><rect x="60" y="80" width="40" height="40" fill="#b23a2a"/><path d="M55 82l25-22 25 22z" fill="#7a1a10"/></svg><i id="sheen"></i></button>
     <p class="clock" id="clk">${LEN}</p>`);
  let t0 = performance.now(), raf = 0, last = -1, touches = 0;
  const lines = { 70: 'Isn\'t this relaxing?', 60: 'That cloud took me two hours.', 49: 'Seven times seven. Lucky.', 40: 'Halfway. Almost dry. Not really.', 28: 'I used to sell these at the county fair.', 14: "Don't you dare touch it.", 7: 'Seven seconds! Patience!' };
  const tick = () => {
    const left = Math.max(0, LEN - (performance.now() - t0) / 1000), s = Math.ceil(left);
    if (s !== last) { last = s; $('clk').textContent = s; ctl.progress(1 - left / LEN, touches ? `Touched ${touches} time${touches > 1 ? 's' : ''}. Started over.` : 'Just watch.'); if (lines[s]) G.mq(lines[s]); }
    $('sheen').style.opacity = (left / LEN).toFixed(3);
    if (left <= 0) { $('wet').classList.remove('wet'); ctl.finish(pay, 'Dry! A masterpiece. You watched it beautifully.'); return; }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  $('wet').onclick = () => {
    if (ctl.done) return;
    touches++; t0 = performance.now(); last = -1; Snd.sfx.wrong(); G.buzz(60);
    G.mq(pick(['You TOUCHED it! Now there\'s a thumbprint in my barn. Start over.', 'Fingers! On my prairie! Back to 77.', 'I said watch, not poke.']));
  };
  ctl.cleanup = () => cancelAnimationFrame(raf);
};

// ---------- 5. dust the glassware ----------
RUN.dust = (pay, id) => {
  const ctl = open(id, 'Dust the glassware', "Dust my good glassware. Every speck. I'll know.",
    `<div class="dust"><svg viewBox="0 0 300 200" aria-hidden="true"><rect width="300" height="200" rx="12" fill="#3a1a28"/><g transform="translate(20 40) scale(1.2)"><use href="#s-teacup" width="100" height="100"/></g><g transform="translate(100 20) scale(1.6)"><use href="#s-lamp" width="100" height="100"/></g><g transform="translate(180 50) scale(1.1)"><use href="#s-shake" width="100" height="100"/></g></svg><canvas id="dc" width="300" height="200" aria-label="Dusty shelf. Rub to clean."></canvas></div>`);
  const cv = $('dc'), c = cv.getContext('2d');
  c.fillStyle = '#9a8f7a'; c.fillRect(0, 0, 300, 200);
  for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(${150 + Math.random() * 60},${140 + Math.random() * 50},${110 + Math.random() * 40},.6)`; c.fillRect(Math.random() * 300, Math.random() * 200, 2 + Math.random() * 4, 2 + Math.random() * 4); }
  let down = false, lastCheck = 0, lines = 0, lastPt = null;
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 300 / r.width, (e.clientY - r.top) * 200 / r.height]; };
  const rub = e => {
    if (!down || ctl.done) return; e.preventDefault();
    const [x, y] = pt(e), [lx, ly] = lastPt || [x, y]; lastPt = [x, y];
    c.globalCompositeOperation = 'destination-out'; c.lineWidth = 28; c.lineCap = 'round'; c.beginPath(); c.moveTo(lx, ly); c.lineTo(x, y); c.stroke(); c.globalCompositeOperation = 'source-over';
    if (Math.random() < 0.3) Snd.sfx.scrub();
    const now = performance.now(); if (now - lastCheck < 250) return; lastCheck = now;
    const d = c.getImageData(0, 0, 300, 200).data; let clear = 0; for (let k = 3; k < d.length; k += 16) if (d[k] < 30) clear++;
    const p = clear / (d.length / 16);
    ctl.progress(p / 0.97, `${Math.floor(Math.min(1, p / 0.97) * 100)}% clean`);
    if (p > 0.5 && lines === 0) { lines++; G.mq("There's still dust in the corners. I can see it from here."); }
    if (p > 0.85 && lines === 1) { lines++; G.mq('Almost. Get the little specks. Every one.'); }
    if (p >= 0.97) { c.clearRect(0, 0, 300, 200); ctl.finish(pay, 'Sparkling. Like my personality.'); }
  };
  cv.addEventListener('pointerdown', e => { down = true; lastPt = null; cv.setPointerCapture(e.pointerId); rub(e); });
  cv.addEventListener('pointermove', rub);
  cv.addEventListener('pointerup', () => { down = false; });
  cv.addEventListener('pointercancel', () => { down = false; });
  ctl.progress(0, '0% clean');
};

// ---------- 6. copy the family tree ----------
RUN.tree = (pay, id) => {
  const people = G.TREE ? G.pick7() : [];
  const ctl = open(id, 'Copy the family tree', "Copy my family tree card for the reunion. Neatly. Find each relative's birth year on the card.",
    `<div class="treecard" id="tc">${people.map(p => `<div><span>${G.esc(p.name)}</span><b>${p.year}</b></div>`).join('')}</div><div class="fixq" id="tq"></div>`);
  let i = 0, wrong = 0;
  const ask = () => {
    const p = people[i], opts = [p.year, p.year + (Math.random() < 0.5 ? 1 : -1) * (1 + Math.floor(Math.random() * 6)), p.year + (Math.random() < 0.5 ? 10 : -10)].sort(() => Math.random() - 0.5);
    $('tq').innerHTML = `<p>Copy: <b>${G.esc(p.name)}</b> was born in…</p><div class="opts years">${opts.map(y => `<button type="button" data-y="${y}">${y}</button>`).join('')}</div>`;
  };
  $('tq').onclick = e => {
    const b = e.target.closest('button'); if (!b || ctl.done) return;
    if (+b.dataset.y !== people[i].year) { wrong++; Snd.sfx.wrong(); G.mq(pick(['Wrong year! Now I need a new card. Start that one over.', "That's your cousin's year, not theirs.", 'Neatly, I said. And correctly.'])); return; }
    Snd.sfx.right(); i++;
    ctl.progress(i / people.length, `${i} of ${people.length} copied`);
    if (i >= people.length) { $('tq').innerHTML = ''; ctl.finish(pay, wrong ? 'Copied. A little crooked, but it will do.' : 'Beautiful penmanship.'); return; }
    if (i === 4) G.mq('You know, I traced this family back seven generations.');
    ask();
  };
  ctl.progress(0, `0 of ${people.length} copied`); ask();
};

// ---------- 7. wash the burger dishes ----------
RUN.dishes = (pay, id) => {
  const N = 7;
  const ctl = open(id, 'Wash the dishes', "I had a double bacon burger, fries and onion rings. Seven plates. Scrub till they squeak.",
    `<div class="dish" id="dish"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" fill="#fff8ee" stroke="#c9b9a0" stroke-width="4"/><circle cx="100" cy="100" r="64" fill="none" stroke="#e8dcc8" stroke-width="3"/></svg><canvas id="gc" width="200" height="200" aria-label="Greasy plate. Scrub it."></canvas></div><p class="muted" id="plate">Plate 1 of ${N}</p>`);
  const cv = $('gc'), c = cv.getContext('2d');
  let plate = 0, down = false, lastCheck = 0, lastPt = null;
  const dirty = () => {
    c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 200, 200);
    for (let k = 0; k < 40; k++) { c.fillStyle = pick(['#b5651d88', '#8b451388', '#d2a04a99', '#a0522d77', '#e6b84d88']); c.beginPath(); c.arc(40 + Math.random() * 120, 40 + Math.random() * 120, 8 + Math.random() * 22, 0, 7); c.fill(); }
  };
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 200 / r.width, (e.clientY - r.top) * 200 / r.height]; };
  const scrub = e => {
    if (!down || ctl.done) return; e.preventDefault();
    const [x, y] = pt(e), [lx, ly] = lastPt || [x, y]; lastPt = [x, y];
    c.globalCompositeOperation = 'destination-out'; c.lineWidth = 24; c.lineCap = 'round'; c.beginPath(); c.moveTo(lx, ly); c.lineTo(x, y); c.stroke();
    if (Math.random() < 0.35) Snd.sfx.scrub();
    const now = performance.now(); if (now - lastCheck < 200) return; lastCheck = now;
    const d = c.getImageData(0, 0, 200, 200).data; let left = 0; for (let k = 3; k < d.length; k += 16) if (d[k] > 25) left++;
    if (left < 40) {
      plate++; Snd.sfx.right(); G.buzz(20);
      ctl.progress(plate / N, `${plate} of ${N} plates`);
      if (plate >= N) { ctl.finish(pay, 'Squeaky clean. Now I can have dessert.'); return; }
      $('plate').textContent = `Plate ${plate + 1} of ${N}`;
      G.mq(pick(['Next plate. That one had onion rings on it.', 'Scrub the edges too.', 'This is what an appetite looks like, darling.', 'Ketchup. So much ketchup.']));
      dirty();
    }
  };
  cv.addEventListener('pointerdown', e => { down = true; lastPt = null; cv.setPointerCapture(e.pointerId); scrub(e); });
  cv.addEventListener('pointermove', scrub);
  cv.addEventListener('pointerup', () => { down = false; });
  cv.addEventListener('pointercancel', () => { down = false; });
  dirty(); ctl.progress(0, `0 of ${N} plates`);
};
// ---------- 8. ice the Christmas cookies ----------
const star = (cx, cy, R, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / n, d = i % 2 ? r : R; return [cx + d * Math.cos(a), cy + d * Math.sin(a)]; });
const COOKIES = [
  { name: 'star', fill: '#e8b060', pts: star(100, 104, 84, 38) },
  { name: 'tree', fill: '#d9a05a', pts: [[100, 14], [140, 66], [122, 66], [158, 118], [134, 118], [176, 172], [112, 172], [112, 192], [88, 192], [88, 172], [24, 172], [66, 118], [42, 118], [78, 66], [60, 66]] },
  { name: 'ornament', fill: '#e0a858', pts: Array.from({ length: 28 }, (_, i) => [100 + 76 * Math.cos(i / 28 * Math.PI * 2), 110 + 76 * Math.sin(i / 28 * Math.PI * 2)]) },
  { name: 'bell', fill: '#e4b468', pts: [[100, 18], [122, 30], [132, 60], [140, 120], [170, 160], [30, 160], [60, 120], [68, 60], [78, 30]] },
  { name: 'stocking', fill: '#d89c50', pts: [[70, 18], [130, 18], [130, 120], [168, 150], [160, 186], [96, 186], [70, 150]] },
];
RUN.cookies = (pay, id) => {
  const N = COOKIES.length;
  const ctl = open(id, 'Ice the Christmas cookies', "Christmas cookies for the whole family. Pipe the icing right on the dotted line. Steady hands, darling.",
    `<div class="dish cookiebox"><canvas id="ck" width="200" height="200" aria-label="Christmas cookie. Trace the dotted line with icing."></canvas></div><p class="muted" id="ckN">Cookie 1 of ${N}</p>`);
  const cv = $('ck'), c = cv.getContext('2d');
  let k = 0, pts = [], hit = [], down = false, lastPt = null, iced = [];
  const sample = poly => { const out = []; for (let i = 0; i < poly.length; i++) { const [a, b] = [poly[i], poly[(i + 1) % poly.length]], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let t = 0; t < n; t++) out.push([a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n]); } return out; };
  const draw = () => {
    const ck = COOKIES[k];
    c.clearRect(0, 0, 200, 200);
    c.fillStyle = '#5a2a14'; c.fillRect(0, 0, 200, 200);
    c.beginPath(); ck.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    c.fillStyle = ck.fill; c.fill(); c.strokeStyle = '#a0602a'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#ffffff88'; pts.forEach(([x, y], i) => { if (!hit[i]) { c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fill(); } });
    c.strokeStyle = '#fffdf6'; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
    iced.forEach(s => { c.beginPath(); s.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); });
  };
  const next = () => { const ck = COOKIES[k]; pts = sample(ck.pts.map(([x, y]) => [100 + (x - 100) * 0.86, 104 + (y - 104) * 0.86])); hit = pts.map(() => false); iced = []; draw(); };
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 200 / r.width, (e.clientY - r.top) * 200 / r.height]; };
  const pipe = e => {
    if (!down || ctl.done) return; e.preventDefault();
    const p = pt(e); iced[iced.length - 1].push(p);
    pts.forEach(([x, y], i) => { if (!hit[i] && Math.hypot(x - p[0], y - p[1]) < 13) hit[i] = true; });
    if (Math.random() < 0.2) Snd.sfx.glue();
    draw();
    const cov = hit.filter(Boolean).length / hit.length;
    ctl.progress((k + Math.min(1, cov / 0.9)) / N, `Cookie ${k + 1} of ${N}: ${Math.floor(Math.min(1, cov / 0.9) * 100)}% iced`);
    if (cov >= 0.9) {
      down = false;
      for (let s = 0; s < 40; s++) { c.fillStyle = pick(['#ff3d3d', '#3dd35a', '#ffe14a', '#3da0ff', '#fff']); c.fillRect(30 + Math.random() * 140, 30 + Math.random() * 150, 3, 6); }
      k++; Snd.sfx.right(); G.buzz(20);
      if (k >= N) { ctl.progress(1, `${N} of ${N} cookies`); ctl.finish(pay, 'Beautiful. I may eat one. Or five.'); return; }
      G.mq(pick(['Sprinkles! Next cookie.', "That one's going to Grandma's plate.", "Don't lick the piping bag. I see you.", 'Steady. These are for the whole family.']));
      $('ckN').textContent = `Cookie ${k + 1} of ${N}`;
      setTimeout(next, 700);
    }
  };
  cv.addEventListener('pointerdown', e => { if (ctl.done) return; down = true; iced.push([]); cv.setPointerCapture(e.pointerId); pipe(e); });
  cv.addEventListener('pointermove', pipe);
  cv.addEventListener('pointerup', () => { down = false; });
  cv.addEventListener('pointercancel', () => { down = false; });
  next(); ctl.progress(0, `Cookie 1 of ${N}: 0% iced`);
};

// ---------- 9. push Elaine's cart at the junk store ----------
const CART_ITEMS = ['lamp', 'radio', 'teacup', 'record', 'guitar', 'bear', 'toy', 'popcorn', 'drum', 'cards', 'amp', 'dolls', 'coins', 'mic'];
RUN.cart = (pay, id) => {
  const STEPS = 49, items = CART_ITEMS.slice().sort(() => Math.random() - 0.5).slice(0, 7);
  const ctl = open(id, 'Push the cart', "Push my cart around the junk store, darling. Left, right, left, right. I'll fill it up as we go.",
    `<div class="aisle" id="aisle"><div class="shelf" id="shelf"></div>
       <div class="cart" id="cart"><div class="load" id="load"></div><svg viewBox="0 0 200 140" aria-hidden="true"><path d="M8 10h22l18 86h120l20-66H40" fill="none" stroke="#c9ccd2" stroke-width="7" stroke-linejoin="round"/><g stroke="#9aa0a8" stroke-width="3"><path d="M44 50h140M48 70h128M40 30l14 66M80 30l6 66M120 30l2 66M160 30l-4 66"/></g><circle cx="64" cy="122" r="12" fill="#222" stroke="#888" stroke-width="4"/><circle cx="150" cy="122" r="12" fill="#222" stroke="#888" stroke-width="4"/></svg></div></div>
     <div class="pads"><button class="pad" id="padL" type="button">Left</button><button class="pad" id="padR" type="button">Right</button></div>`);
  let steps = 0, last = null, got = 0, scroll = 0;
  const shelf = $('shelf');
  const tap = side => {
    if (ctl.done) return;
    const pad = $(side === 'L' ? 'padL' : 'padR'); pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit');
    if (side === last) { Snd.sfx.wrong(); $('cart').classList.remove('wobble'); void $('cart').offsetWidth; $('cart').classList.add('wobble'); if (Math.random() < 0.4) G.mq(pick(['Other foot, darling!', 'Left, RIGHT. Alternate!', "You're steering us into the teacups."])); return; }
    last = side; steps++; scroll += 18; shelf.style.backgroundPositionX = -scroll + 'px';
    Snd.sfx.click(); G.buzz(6);
    $('cart').classList.remove('roll'); void $('cart').offsetWidth; $('cart').classList.add('roll');
    if (steps % 7 === 0 && got < items.length) {
      const k = items[got++], el = document.createElement('div'); el.className = 'buy'; el.innerHTML = G.use(k);
      el.style.left = (8 + ((got - 1) % 4) * 22 + Math.random() * 6) + '%'; el.style.bottom = (Math.floor((got - 1) / 4) * 30 + 4) + '%';
      el.style.setProperty('--r', (Math.random() * 40 - 20) + 'deg');
      $('load').appendChild(el); Snd.sfx.pop();
      G.mq(pick(["Ooh, I'll take that.", "That's coming home with me.", 'Into the cart!', "Don't tell me what it costs.", 'I can fix that up.', 'Another treasure!']) + ` (${L().NAMES[k] || k})`);
    }
    ctl.progress(steps / STEPS, `${got} treasures in the cart · ${steps} of ${STEPS} steps`);
    if (steps >= STEPS) ctl.finish(pay, "The cart's full and so is my heart. To the checkout!");
  };
  $('padL').onpointerdown = e => { e.preventDefault(); tap('L'); };
  $('padR').onpointerdown = e => { e.preventDefault(); tap('R'); };
  const key = e => { if (!$('padL')) { removeEventListener('keydown', key); return; } if (e.key === 'ArrowLeft') tap('L'); if (e.key === 'ArrowRight') tap('R'); };
  addEventListener('keydown', key);
  ctl.cleanup = () => removeEventListener('keydown', key);
  ctl.progress(0, `0 treasures in the cart · 0 of ${STEPS} steps`);
};
// ---------- 10. clean your bedroom ----------
const TOYS = [['bear', 'Teddy bear'], ['toy', 'Wind-up toy'], ['drum', 'Drum'], ['guitar', 'Toy guitar'], ['golf', 'Bouncy ball'], ['record', 'Record'], ['dolls', 'Doll'], ['cards', 'Baseball cards'], ['mic', 'Toy microphone'], ['note', 'Music box'], ['candy', 'Candy wrapper'], ['popcorn', 'Popcorn popper']];
RUN.room = (pay, id) => {
  const toys = TOYS.slice().sort(() => Math.random() - 0.5).slice(0, 10), N = toys.length;
  const spots = [];
  const ctl = open(id, 'Clean your bedroom', "This room is a disaster, darling. Put every toy back in the toy chest. Drag them, or tap and I'll help you toss.",
    `<div class="room" id="room">
      <svg class="roombg" viewBox="0 0 320 240" preserveAspectRatio="none" aria-hidden="true">
        <rect width="320" height="150" fill="#f2c7d6"/><g fill="#e9b3c5"><circle cx="30" cy="30" r="5"/><circle cx="90" cy="70" r="5"/><circle cx="150" cy="25" r="5"/><circle cx="210" cy="75" r="5"/><circle cx="270" cy="30" r="5"/></g>
        <rect y="150" width="320" height="90" fill="#b98a5a"/><g stroke="#a27546" stroke-width="2"><path d="M0 170h320M0 195h320M0 220h320"/></g>
        <rect x="20" y="20" width="70" height="56" rx="4" fill="#bfe6ff" stroke="#fff" stroke-width="6"/><path d="M55 20v56M20 48h70" stroke="#fff" stroke-width="4"/>
        <rect x="120" y="96" width="120" height="58" rx="8" fill="#5a8ad8"/><rect x="120" y="86" width="26" height="70" rx="6" fill="#8a5a2a"/><rect x="132" y="100" width="34" height="18" rx="8" fill="#fff"/>
        <path d="M120 120h120v26H120z" fill="#ffd36b" opacity=".7"/>
        <ellipse cx="80" cy="200" rx="60" ry="16" fill="#ff8ab0" opacity=".6"/>
      </svg>
      <div class="chest" id="chest" aria-label="Toy chest"><svg viewBox="0 0 120 90" aria-hidden="true"><path d="M8 34h104v50H8z" fill="#c0392b" stroke="#5a0a0a" stroke-width="3"/><path d="M8 34L20 6h80l12 28z" fill="#e05a4a" stroke="#5a0a0a" stroke-width="3"/><path d="M8 50h104" stroke="#ffd36b" stroke-width="5"/><rect x="52" y="44" width="16" height="14" rx="2" fill="#ffd36b" stroke="#7a4a00" stroke-width="2"/><text x="60" y="78" text-anchor="middle" font-family="Bungee,Impact,sans-serif" font-size="12" fill="#ffe39a">TOYS</text></svg><b id="chestN">0</b></div>
    </div>`);
  const room = $('room'), chest = $('chest');
  const W = () => room.clientWidth, H = () => room.clientHeight;
  toys.forEach(([k, n], i) => {
    const t = document.createElement('button'); t.type = 'button'; t.className = 'roomtoy'; t.innerHTML = G.use(k); t.setAttribute('aria-label', n);
    // scatter across the floor and the bed, away from the chest in the bottom right
    let x, y, tries = 0;
    do { x = 4 + Math.random() * 72; y = 30 + Math.random() * 56; tries++; } while (tries < 30 && (spots.some(([a, b]) => Math.abs(a - x) < 13 && Math.abs(b - y) < 15) || (x > 62 && y > 58)));
    spots.push([x, y]);
    t.style.left = x + '%'; t.style.top = y + '%'; t.style.setProperty('--r', (Math.random() * 60 - 30) + 'deg');
    room.appendChild(t);
  });
  let put = 0;
  const stow = t => {
    if (t.dataset.in) return; t.dataset.in = 1; t.disabled = true;
    const rr = room.getBoundingClientRect(), cr = chest.getBoundingClientRect(), tr = t.getBoundingClientRect();
    const dx = cr.left + cr.width / 2 - (tr.left + tr.width / 2), dy = cr.top + cr.height * 0.35 - (tr.top + tr.height / 2);
    t.style.transition = 'transform .45s cubic-bezier(.5,-0.4,.6,1), opacity .45s'; t.style.transform = `translate(${dx}px,${dy}px) scale(.3) rotate(200deg)`; t.style.opacity = '0';
    setTimeout(() => t.remove(), 500);
    put++; $('chestN').textContent = put; Snd.sfx.pop(); G.buzz(10);
    chest.classList.remove('gulp'); void chest.offsetWidth; chest.classList.add('gulp');
    ctl.progress(put / N, `${put} of ${N} toys put away`);
    if (put === 4) G.mq('Is that a sock under the bed? Never mind. Keep going.');
    if (put === 7) G.mq(pick(["Almost. Your mother would faint.", 'I can see the carpet! It\'s pink!', 'Look at you. Responsible.']));
    if (put >= N) ctl.finish(pay, 'Spotless! Now nobody step on a wind-up toy at night.');
  };
  // drag a toy to the chest, or tap it to toss
  let drag = null;
  room.addEventListener('pointerdown', e => {
    const t = e.target.closest('.roomtoy'); if (!t || ctl.done || t.dataset.in) return;
    e.preventDefault(); t.setPointerCapture(e.pointerId);
    drag = { t, x0: e.clientX, y0: e.clientY, moved: false }; t.classList.add('held');
  });
  room.addEventListener('pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    drag.t.style.transform = `translate(${dx}px,${dy}px) scale(1.15)`;
    const cr = chest.getBoundingClientRect(); chest.classList.toggle('over', e.clientX > cr.left && e.clientX < cr.right && e.clientY > cr.top - 20 && e.clientY < cr.bottom);
  });
  const up = e => {
    if (!drag) return; const { t, moved } = drag; drag = null; t.classList.remove('held');
    const cr = chest.getBoundingClientRect(), over = e.clientX > cr.left && e.clientX < cr.right && e.clientY > cr.top - 20 && e.clientY < cr.bottom;
    chest.classList.remove('over');
    if (!moved || over) { t.style.transform = ''; stow(t); return; }
    t.style.transition = 'transform .25s'; t.style.transform = ''; setTimeout(() => { t.style.transition = ''; }, 260);
    Snd.sfx.miss();
  };
  room.addEventListener('pointerup', up); room.addEventListener('pointercancel', up);
  ctl.progress(0, `0 of ${N} toys put away`);
};

// ---------- 11. wake Nanny up ----------
RUN.nanny = (pay, id) => {
  const ctl = open(id, 'Wake Nanny up', "Shh. Nanny is in her recliner, \"resting her eyes.\" Wake her up. Keep at it, she drifts right back off.",
    `<div class="nap" id="nap">
      <div class="napsay">I'm awake.</div>
      <svg viewBox="0 0 300 210" aria-hidden="true" id="napSvg">
        <rect width="300" height="210" rx="14" fill="#3a2a4a"/>
        <rect x="216" y="22" width="66" height="50" rx="4" fill="#1a1a2a" stroke="#888" stroke-width="3"/><rect x="222" y="28" width="54" height="38" fill="#5a7ab0" class="tv"/>
        <rect x="0" y="176" width="300" height="34" fill="#6a4a3a"/>
        <g class="chair">
          <path d="M40 180l14-30h170l14 30z" fill="#5a3418"/>
          <path d="M36 70c0-26 18-40 44-40h20c22 0 34 16 34 40v74H36z" fill="#8a5a2a" stroke="#4a2a10" stroke-width="3"/>
          <path d="M60 120h150c18 0 30 10 30 24v12H52z" fill="#9a6a34" stroke="#4a2a10" stroke-width="3"/>
          <path d="M210 128l50 8c8 2 10 12 2 16l-56 4z" fill="#8a5a2a" stroke="#4a2a10" stroke-width="3"/>
          <rect x="24" y="96" width="30" height="58" rx="12" fill="#7a4a20" stroke="#4a2a10" stroke-width="3"/>
          <rect x="190" y="104" width="30" height="40" rx="12" fill="#7a4a20" stroke="#4a2a10" stroke-width="3"/>
        </g>
        <g class="nanny">
          <path d="M70 120c10-20 40-30 70-26l60 6 40 18c10 6 6 18-6 18l-70-2-90 4z" fill="#ff8ab0" stroke="#a02a5a" stroke-width="2.5"/>
          <g fill="#fff" opacity=".5"><circle cx="110" cy="116" r="4"/><circle cx="140" cy="110" r="4"/><circle cx="170" cy="116" r="4"/><circle cx="200" cy="114" r="4"/><circle cx="125" cy="128" r="4"/><circle cx="185" cy="128" r="4"/></g>
          <g class="head">
            <circle cx="80" cy="74" r="28" fill="#ffd9b8" stroke="#a0623a" stroke-width="2.5"/>
            <path d="M52 70c-4-22 16-36 34-30 16-8 32 6 24 24-6-8-14-12-24-8-10-6-26-2-34 14z" fill="#e8e8f0" stroke="#9a9aaa" stroke-width="2"/>
            <g class="shut" stroke="#5a3a2a" stroke-width="3" fill="none" stroke-linecap="round"><path d="M64 78q6 5 12 0"/><path d="M86 78q6 5 12 0"/></g>
            <g class="awake"><circle cx="70" cy="77" r="5" fill="#fff" stroke="#5a3a2a" stroke-width="2"/><circle cx="92" cy="77" r="5" fill="#fff" stroke="#5a3a2a" stroke-width="2"/><circle cx="71" cy="78" r="2.4" fill="#222"/><circle cx="93" cy="78" r="2.4" fill="#222"/></g>
            <g fill="none" stroke="#5a3a2a" stroke-width="2"><circle cx="70" cy="77" r="9"/><circle cx="92" cy="77" r="9"/><path d="M79 77h4"/></g>
            <ellipse class="mouthO" cx="81" cy="92" rx="5" ry="4" fill="#7a2a2a"/>
            <path class="mouthS" d="M73 92q8 6 16 0" fill="none" stroke="#7a2a2a" stroke-width="2.5" stroke-linecap="round"/>
          </g>
        </g>
        <g class="zzz" font-family="Bungee,Impact,sans-serif" fill="#fff"><text x="112" y="50" font-size="16">z</text><text x="128" y="34" font-size="22">Z</text><text x="150" y="16" font-size="28">Z</text></g>
      </svg>
    </div>
    <div class="meter" aria-label="How awake Nanny is"><i id="awake"></i><span>Awake-o-meter</span></div>
    <div class="nudges" id="nudges">
      <button type="button" data-n="9">Nudge</button><button type="button" data-n="6">Tap her shoulder</button>
      <button type="button" data-n="12">"Nanny!"</button><button type="button" data-n="7">Turn up the TV</button>
    </div>`);
  // Nanny is the one asleep, so the host picture steps aside.
  const hostPic = $('sheet').querySelector('.host svg'); if (hostPic) hostPic.style.display = 'none';
  let level = 0, last = 0, mid1 = false, mid2 = false, snoreT = 0;
  const nap = $('nap'), svg = $('napSvg');
  const show = () => { $('awake').style.width = level + '%'; ctl.progress(level / 100, `${Math.floor(level)}% awake`); svg.style.setProperty('--sleep', 1 - level / 100); };
  const snore = () => { if (ctl.done || !$('nap')) return; Snd.sfx.snore(); snoreT = setTimeout(snore, 1700 + Math.random() * 600); };
  snoreT = setTimeout(snore, 600);
  const drift = setInterval(() => {
    if (!$('nap')) { clearInterval(drift); return; }
    if (ctl.done) return;
    if (performance.now() - last > 500 && level > 0) { level = Math.max(0, level - 2.2); show(); }
  }, 120);
  ctl.cleanup = () => { clearInterval(drift); clearTimeout(snoreT); };
  $('nudges').onclick = e => {
    const b = e.target.closest('button'); if (!b || ctl.done) return;
    last = performance.now();
    let add = +b.dataset.n;
    // Every so often she snorts, rolls over and slips deeper.
    if (level > 35 && Math.random() < 0.08) { level = Math.max(0, level - 18); Snd.sfx.snore(); G.mq(pick(['*snort* ...she rolled over. Deeper asleep than ever.', 'She mumbled "five more minutes" and pulled up the blanket.'])); show(); return; }
    level = Math.min(100, level + add * (0.8 + Math.random() * 0.4));
    nap.classList.remove('jiggle'); void nap.offsetWidth; nap.classList.add('jiggle');
    ({ 9: () => Snd.sfx.click(), 6: () => Snd.sfx.tick(), 12: () => Snd.sfx.pop(), 7: () => Snd.sfx.tag() })[b.dataset.n]();
    G.buzz(8);
    if (level > 40 && !mid1) { mid1 = true; G.mq("\"Mmmph. I'm just resting my eyes.\""); }
    if (level > 75 && !mid2) { mid2 = true; G.mq('One eye opened. Then closed. Keep going!'); }
    show();
    if (level >= 100) {
      clearTimeout(snoreT); clearInterval(drift);
      nap.classList.add('up'); Snd.sfx.bells();
      G.mq('"I\'m awake." She says she was never asleep. Not even a little.');
      setTimeout(() => ctl.finish(pay, '"I\'m awake. I was watching that." Sure you were, Nanny.'), 1600);
    }
  };
  show();
};
const L = () => window.Logic;
})();

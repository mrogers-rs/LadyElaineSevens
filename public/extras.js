// Lady Elaine's 7s — the reasons to come back: candy dish, daily challenges, family tree, weekly Sevens Showdown.
(() => {
'use strict';
const G = window.G, L = window.Logic, Snd = window.Snd, $ = G.$, fmt = G.fmt;
const S = () => G.S;

// ---------- candy dish: a candy every 77 minutes, holds 3 ----------
const CANDY_MS = 77 * 60000;
G.candyInfo = () => {
  const s = S(), n = Math.min(3, Math.floor((Date.now() - s.candyTs) / CANDY_MS));
  const next = n >= 3 ? 0 : CANDY_MS - ((Date.now() - s.candyTs) % CANDY_MS);
  return { n, next, value: Math.round(77 * Math.pow(s.level, 1.3) / 7) * 7 + 77 };
};
G.claimCandy = () => {
  const s = S(), c = G.candyInfo();
  if (!c.n) {
    G.say('greet', `The candy dish is empty. Next piece in ${Math.ceil(c.next / 60000)} minutes. I counted.`);
    return;
  }
  const amt = c.n * c.value;
  s.credits += amt; s.candyTs = c.n >= 3 ? Date.now() : s.candyTs + c.n * CANDY_MS; G.save();
  Snd.sfx.coin(); Snd.sfx.chomp();
  const b = $('candyBtn'); if (b) { const r = b.getBoundingClientRect(); G.coins(10 + c.n * 6, r.left + r.width / 2, r.top + r.height / 2); }
  G.setCredits(700); G.updateTop();
  G.say('small', G.pick([`${c.n} candy bar${c.n > 1 ? 's' : ''}! That's ${fmt(amt)} chips. I licked one.`, `Take ${fmt(amt)} in chips. The candy is mine.`, `Candy dish money: ${fmt(amt)}. Come back in 77 minutes.`]));
  G.renderDaily && G.renderDaily();
};

// ---------- daily challenges ----------
const POOL = [
  { k: 'spin', n: 77, t: 'Spin 77 times', r: 1 },
  { k: 'spin', n: 177, t: 'Spin 177 times', r: 2 },
  { k: 'win', n: 27, t: 'Win 27 spins', r: 1 },
  { k: 'big', n: 3, t: 'Land 3 big wins (7x or more)', r: 2 },
  { k: 'machines', n: 3, t: 'Play 3 different machines', r: 1 },
  { k: 'jackpot', n: 1, t: 'Open the Cookie Jar', r: 2 },
  { k: 'bonus', n: 1, t: 'Trigger a machine bonus', r: 2 },
  { k: 'mini', n: 1, t: 'Play a jackpot mini-game', r: 3 },
  { k: 'lucky', n: 7, t: 'Play 7 Lucky Spins', r: 1 },
  { k: 'chore', n: 1, t: "Do one of Elaine's chores", r: 1 },
];
function challenges() {
  const s = S(), day = G.dayKey();
  if (!s.challenges || s.challenges.day !== day) {
    const r = L.rng(G.dayNum(day) * 7 + 77), idx = [];
    while (idx.length < 3) { const i = Math.floor(r() * POOL.length); if (!idx.some(j => POOL[j].k === POOL[i].k)) idx.push(i); }
    s.challenges = { day, list: idx.map(i => ({ i, p: 0, done: false })), machines: [], bonus: false };
  }
  return s.challenges;
}
G.challenges = challenges;
const reward = c => Math.round(777 * POOL[c.i].r * (1 + (S().level - 1) * 0.15));
G.event = (k, n = 1, data = {}) => {
  const ch = challenges();
  if (k === 'spin' && data.machine && !ch.machines.includes(data.machine)) { ch.machines.push(data.machine); bump(ch, 'machines', 1); }
  if (k === 'spin' && G.S.ms[data.machine] && G.S.ms[data.machine].spins % 7 === 0) bump(ch, 'lucky', 1);
  bump(ch, k, n);
};
function bump(ch, k, n) {
  ch.list.forEach(c => {
    const p = POOL[c.i]; if (p.k !== k || c.done) return;
    c.p = Math.min(p.n, c.p + n);
    if (c.p >= p.n) {
      c.done = true; const r = reward(c); S().credits += r;
      setTimeout(() => { G.toast(`Challenge done! +${fmt(r)}`); Snd.sfx.bells(); G.setCredits(600); }, 600);
      if (ch.list.every(x => x.done) && !ch.bonus) {
        ch.bonus = true;
        setTimeout(() => {
          G.openModal(`<h2>All three!</h2>${G.host("You did all my challenges today. Fine. Reach into the cookie jar. On the house.")}
            <button class="cta gold" id="cjGo" type="button">Open the Cookie Jar</button>`, 'Challenge bonus', true);
          $('cjGo').onclick = () => { G.closeModal(); G.cookieJar(777).then(() => G.refresh()); };
        }, 3200);
      }
    }
  });
  G.save();
}
G.showChallenges = () => {
  const ch = challenges();
  G.openModal(`<h2>Elaine's Challenges</h2>${G.host("Three little jobs a day. Do all three and I'll open the Cookie Jar for free.")}
    <div class="chal">${ch.list.map(c => { const p = POOL[c.i]; return `<div class="${c.done ? 'done' : ''}"><span><b>${p.t}</b><small>${c.done ? 'Done!' : `${c.p} of ${p.n}`} · ${fmt(reward(c))} chips</small></span><div class="bar"><i style="width:${(c.p / p.n) * 100}%"></i></div></div>`; }).join('')}</div>
    <p class="muted">${ch.bonus ? 'Free Cookie Jar claimed today.' : 'Finish all three: free Cookie Jar at a 777 bet.'} New challenges at midnight.</p>
    <button class="cta ghost" id="mClose" type="button">Close</button>`, 'Daily challenges');
  $('mClose').onclick = G.closeModal;
};

// ---------- family tree: 49 fictional relatives in 7 branches ----------
const BRANCHES = ['The Pipestone Branch', 'The Junk-Store Johnsons', 'The Prairie Painters', 'The Headbangers', 'The Big Appetites', 'The Tinkerers', 'The Cookie Bakers'];
const FIRST = ['Ilse', 'Ole', 'Marit', 'Arne', 'Dagny', 'Lars', 'Ingrid', 'Thor', 'Hazel', 'Walt', 'Opal', 'Earl', 'Mabel', 'Floyd', 'Bernice', 'Gus', 'Viola', 'Orrin', 'Pearl', 'Clem', 'Wilma', 'Rudy', 'Edna', 'Verne', 'Lorna', 'Elmer', 'Ruby', 'Harlan', 'Agnes', 'Milo', 'Fern', 'Otto', 'June', 'Leroy', 'Dottie', 'Bud', 'Irma', 'Sven', 'Lucille', 'Hank', 'Greta', 'Amos', 'Nell', 'Ike', 'Velma', 'Cy', 'Bea', 'Knute', 'Zelda'];
const LAST = ['Halvorsen', 'Brekke', 'Lindqvist', 'Moe', 'Strand', 'Dahl', 'Nygaard'];
const TITLE = ['Great-Great-Grandma', 'Great-Great-Grandpa', 'Great-Aunt', 'Great-Uncle', 'Cousin', 'Second Cousin', 'Aunt', 'Uncle'];
const TRIVIA = ['ran the five-and-dime', 'won the county fair pie contest', 'fixed tractors for fun', 'sang bass in the church choir', 'kept bees behind the barn', 'never missed a polka dance', 'ate a whole pie on a dare', 'painted barns all summer', 'played accordion, loudly', 'collected salt and pepper shakers', 'drove a Model T into a pond', 'hid candy in every coat pocket', 'knitted 77 scarves one winter', 'restored an old radio', 'carved pipestone pipes', 'went to every yard sale in the county', 'baked for the whole town at Christmas'];
const TREE = (() => {
  const r = L.rng(19477), out = [];
  for (let b = 0; b < 7; b++) for (let k = 0; k < 7; k++) {
    const i = b * 7 + k, title = TITLE[Math.floor(r() * TITLE.length)];
    out.push({ i, b, name: `${title} ${FIRST[i]} ${LAST[(b + k) % 7]}`, short: FIRST[i], year: 1850 + Math.floor(r() * 100), fact: TRIVIA[Math.floor(r() * TRIVIA.length)], seed: Math.floor(r() * 1e6) });
  }
  return out;
})();
G.TREE = TREE;
G.pick7 = () => TREE.slice().sort(() => Math.random() - 0.5).slice(0, 7);
// Sepia portrait drawn from a seed: oval frame, face, hair, sometimes glasses, hat or beard.
function portrait(p) {
  const r = L.rng(p.seed), sk = ['#e8c9a0', '#dcb88c', '#d0a878'][Math.floor(r() * 3)], hair = ['#5a3a20', '#3a2410', '#8a7060', '#c8c0b0', '#6a4a30'][Math.floor(r() * 5)];
  const hairStyle = Math.floor(r() * 4), glasses = r() < 0.35, hat = r() < 0.25, beard = /Grandpa|Uncle/.test(p.name) && r() < 0.5;
  const hairPath = ['M26 46c0-22 12-32 24-32s24 10 24 32c-4-10-10-14-24-14s-20 4-24 14z', 'M24 52c-2-26 10-38 26-38s28 12 26 38c-2-8-4-20-26-20s-24 12-26 20z', 'M28 44c0-18 10-28 22-28s22 10 22 28l-4-8H32z', 'M22 70c-6-40 8-56 28-56s34 16 28 56c-2-24-6-36-28-36s-26 12-28 36z'][hairStyle];
  return `<svg viewBox="0 0 100 110" aria-hidden="true"><defs><filter id="sep${p.i}"><feColorMatrix type="matrix" values=".39 .77 .19 0 0 .35 .69 .17 0 0 .27 .53 .13 0 0 0 0 0 1 0"/></filter></defs>
    <ellipse cx="50" cy="55" rx="46" ry="52" fill="#7a5a30" stroke="#c9a96a" stroke-width="4"/><ellipse cx="50" cy="55" rx="40" ry="46" fill="#f3e3c3"/>
    <g filter="url(#sep${p.i})"><path d="M20 104c4-22 16-30 30-30s26 8 30 30z" fill="${['#3a4a6a', '#6a3a3a', '#3a5a3a', '#4a4a4a'][Math.floor(r() * 4)]}"/>
    <ellipse cx="50" cy="52" rx="20" ry="24" fill="${sk}"/>${beard ? `<path d="M32 56c2 20 10 26 18 26s16-6 18-26c-6 8-30 8-36 0z" fill="${hair}"/>` : ''}
    <path d="${hairPath}" fill="${hair}"/><circle cx="43" cy="50" r="2.2" fill="#2a1a10"/><circle cx="57" cy="50" r="2.2" fill="#2a1a10"/><path d="M44 63q6 ${r() < 0.5 ? 4 : 1} 12 0" stroke="#5a3020" stroke-width="2" fill="none"/>
    ${glasses ? '<g fill="none" stroke="#2a1a10" stroke-width="1.6"><circle cx="43" cy="50" r="6"/><circle cx="57" cy="50" r="6"/><path d="M49 50h2"/></g>' : ''}
    ${hat ? `<path d="M26 36h48l-6-14H32z" fill="#3a2a1a"/><rect x="20" y="34" width="60" height="5" rx="2" fill="#2a1a10"/>` : ''}</g></svg>`;
}
G.treeDrop = force => {
  const s = S(), have = new Set(s.tree);
  const left = TREE.filter(p => !have.has(p.i)); if (!left.length) return;
  if (!force && Math.random() > 0.5) return;
  const p = left[Math.floor(Math.random() * left.length)];
  s.tree.push(p.i); G.save();
  const branchDone = TREE.filter(q => q.b === p.b).every(q => s.tree.includes(q.i));
  setTimeout(() => {
    G.toast(`New relative: ${p.short} ${p.year}`); Snd.sfx.pop();
    if (branchDone) {
      const r = 7777 * (p.b + 1); s.credits += r; G.save();
      setTimeout(() => { G.toast(`${BRANCHES[p.b]} complete! +${fmt(r)}`); Snd.sfx.bells(); G.setCredits(900); }, 3000);
    }
  }, 1800);
};
G.showTree = () => {
  const s = S(), have = new Set(s.tree);
  G.openModal(`<h2>The Family Tree</h2>${G.host(`I've traced 49 relatives in 7 branches. You've found ${have.size}. Win and play bonuses to dig up more. Finish a branch and I pay.`)}
    ${BRANCHES.map((bn, b) => { const ppl = TREE.filter(p => p.b === b), n = ppl.filter(p => have.has(p.i)).length;
      return `<h3 class="branch">${bn} <small>${n}/7 · ${n === 7 ? 'Complete!' : fmt(7777 * (b + 1)) + ' chips'}</small></h3><div class="kin">${ppl.map(p => have.has(p.i)
        ? `<button type="button" class="rel" data-i="${p.i}">${portrait(p)}<small>${G.esc(p.short)}</small></button>`
        : `<div class="rel unk"><svg viewBox="0 0 100 110" aria-hidden="true"><ellipse cx="50" cy="55" rx="46" ry="52" fill="#3a2410" stroke="#7a5a30" stroke-width="4"/><text x="50" y="68" text-anchor="middle" font-size="40" fill="#7a5a30" font-family="Limelight,serif">?</text></svg><small>?</small></div>`).join('')}</div>`; }).join('')}
    <p class="muted" id="relInfo">Tap a relative to read their card.</p>
    <button class="cta ghost" id="mClose" type="button">Close</button>`, 'Family tree');
  $('sheet').querySelectorAll('.rel[data-i]').forEach(b => b.onclick = () => { const p = TREE[+b.dataset.i]; $('relInfo').textContent = `${p.name}, born ${p.year}, ${p.fact}.`; Snd.sfx.click(); });
  $('mClose').onclick = G.closeModal;
};

// ---------- Sevens Showdown: weekly biggest-win board against the regulars ----------
const BOTS = ['Pipestone Pete', 'Bingo Barb', "Rockin' Ron", 'Yard Sale Yvonne', 'Hotdish Hank', 'Junk Drawer Judy', 'Polka Paul', 'Lefse Linda', 'Two-Buck Chuck'];
const PRIZES = [77777, 27777, 7777];
function weekKey(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); return G.dayKey(x); }
function botScores(wk, level) {
  const r = L.rng(G.dayNum(wk) * 13 + 7), now = new Date(), start = new Date(wk + 'T00:00:00');
  const frac = Math.min(1, Math.max(0.08, (now - start) / (7 * 864e5)));
  const bet = G.BETS[G.BET_LEVEL.reduce((m, lv, i) => (level >= lv ? i : m), 0)];
  return BOTS.map(n => ({ n, v: Math.round(bet * (7 + Math.pow(r(), 2.2) * 260) * (0.3 + 0.7 * frac) * (0.6 + r() * 0.8)) })).sort((a, b) => b.v - a.v).slice(0, 6);
}
function board(sd) { const rows = botScores(sd.week, sd.level).concat([{ n: 'You', v: sd.best, me: true }]); return rows.sort((a, b) => b.v - a.v); }
function showdown() {
  const s = S(), wk = weekKey();
  if (!s.showdown) s.showdown = { week: wk, best: 0, level: s.level };
  if (s.showdown.week !== wk) {
    const old = s.showdown; s.showdown = { week: wk, best: 0, level: s.level };
    if (old.best > 0) {
      const place = board(old).findIndex(r => r.me), prize = PRIZES[place] || 777;
      s.credits += prize; G.save();
      setTimeout(() => {
        G.openModal(`<h2>Showdown results</h2>${G.host(place === 0 ? "You won the whole week! The regulars are furious. I love it." : `You finished number ${place + 1} last week. ${place < 3 ? 'On the podium!' : 'Better luck this week, darling.'}`)}
          <div class="big-amt">${fmt(prize)}</div><button class="cta gold" id="mClose" type="button">Collect</button>`, 'Showdown results', true);
        $('mClose').onclick = () => { G.closeModal(); G.setCredits(800); };
      }, 900);
    }
  }
  return s.showdown;
}
G.weekShowdown = showdown;
G.showdownWin = amount => { const sd = showdown(); if (amount > sd.best) { sd.best = amount; sd.level = Math.max(sd.level, S().level); } };
G.showdownPlace = () => { const sd = showdown(); return sd.best ? board(sd).findIndex(r => r.me) + 1 : 0; };
G.showShowdown = () => {
  const sd = showdown(), rows = board(sd), end = new Date(sd.week + 'T00:00:00'); end.setDate(end.getDate() + 7);
  const days = Math.max(0, Math.ceil((end - new Date()) / 864e5));
  G.openModal(`<h2>Sevens Showdown</h2>${G.host("The regulars think they're hot stuff. Biggest single win this week takes the pot.")}
    <ol class="lb">${rows.map((r, i) => `<li class="${r.me ? 'me' : ''}"><span>${i + 1}</span><b>${G.esc(r.n)}</b><i>${r.v ? fmt(r.v) : '-'}</i></li>`).join('')}</ol>
    <p class="muted">Prizes: 1st ${fmt(PRIZES[0])}, 2nd ${fmt(PRIZES[1])}, 3rd ${fmt(PRIZES[2])}, everyone else who played ${fmt(777)}. Ends in ${days} day${days === 1 ? '' : 's'}.</p>
    <button class="cta ghost" id="mClose" type="button">Close</button>`, 'Sevens Showdown');
  $('mClose').onclick = G.closeModal;
};
})();

// ---------- player name & the global "richest players" leaderboard ----------
(() => {
const G = window.G, Snd = window.Snd, $ = G.$, fmt = G.fmt;
const API = 'api/leaderboard';
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));
G.lb = null; let lastSync = 0, lastSent = -1, inflight = false;
const payload = () => { const S = G.S; if (!S.pid) S.pid = uid(); return { id: S.pid, name: S.name, credits: Math.floor(S.credits), level: S.level, played: Math.floor(S.totalMs || 0) }; };
// 83 minutes -> '1h 23m'
G.playTime = ms => { const m = Math.floor((ms || 0) / 60000); return m < 1 ? '<1m' : m < 60 ? m + 'm' : Math.floor(m / 60) + 'h ' + (m % 60) + 'm'; };
G.lbSync = async (force) => {
  const S = G.S; if (!S.name || inflight) return G.lb;
  if (!force && (Date.now() - lastSync < 30000 || Math.floor(S.credits) === lastSent)) return G.lb;
  inflight = true; lastSync = Date.now();
  try {
    const body = payload(); lastSent = body.credits;
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (r.ok) { G.lb = await r.json(); G.renderDaily && G.screen === 'lobby' && !G.modalOpen && G.renderDaily(); }
  } catch (e) { }
  inflight = false; return G.lb;
};
const save0 = G.save; G.save = () => { save0(); G.lbSync(); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.S.name && navigator.sendBeacon) { try { navigator.sendBeacon(API, new Blob([JSON.stringify(payload())], { type: 'application/json' })); } catch (e) { } }
});

G.askName = (then, change) => {
  G.openModal(`<h2>${change ? 'New name?' : 'Who are you?'}</h2>
    ${G.host(change ? 'Changing your name? What, are you in witness protection? Fine.' : "Before you touch my machines, what do I call you, darling? It goes on the big board with the richest players.")}
    <form id="nameForm" class="nameform" autocomplete="off"><input id="nameIn" maxlength="16" placeholder="Your name" value="${G.esc(G.S.name || '')}" aria-label="Your name" enterkeyhint="done">
    <p class="muted" id="nameMsg">Up to 16 letters. Everyone on the leaderboard can see it.</p>
    <button class="cta gold" type="submit">${change ? 'Save' : "That's me"}</button></form>
    ${change ? '<button class="cta ghost" id="mClose" type="button">Never mind</button>' : ''}`, 'Enter your name', !change);
  if (change) $('mClose').onclick = G.closeModal;
  setTimeout(() => $('nameIn') && $('nameIn').focus(), 80);
  $('nameForm').onsubmit = e => {
    e.preventDefault();
    const n = $('nameIn').value.replace(/[<>\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!n) { $('nameMsg').textContent = "A name, darling. Even 'Sweetie' will do."; Snd.sfx.wrong(); return; }
    G.S.name = n; if (!G.S.pid) G.S.pid = uid(); G.save(); G.lbSync(true); Snd.sfx.right();
    G.closeModal(); G.say('greet', `${n}! What a lovely name. I'll put it in the family tree. Maybe.`);
    then && then();
  };
};

G.showRich = async () => {
  const draw = (lb, note) => {
    const rows = lb ? lb.top : [];
    const meIn = rows.some(r => r.me);
    G.openModal(`<h2>Richest Players</h2>${G.host(G.S.name ? `The ten fattest wallets in my casino, ${G.esc(G.S.name)}. Chips only, of course.` : 'The ten fattest wallets in my casino.')}
      ${note ? `<p class="muted">${note}</p>` : `<ol class="lb">${rows.map((r, i) => `<li class="${r.me ? 'me' : ''}"><span>${i + 1}</span><b>${G.esc(r.name)} <small>Lv ${r.level} · ${G.playTime(r.played)} played</small></b><i>${fmt(r.credits)}</i></li>`).join('') || '<li><span></span><b>Nobody yet. Be the first!</b><i></i></li>'}
      ${lb && lb.me && !meIn ? `<li class="me"><span>${lb.me.rank}</span><b>${G.esc(G.S.name)} <small>${G.playTime(lb.me.played)} played</small></b><i>${fmt(lb.me.credits)}</i></li>` : ''}</ol>`}
      <p class="muted">Ranked by chips in hand. Play time counts while you're at a machine. Updates while you play.</p>
      <button class="cta ghost" id="rName" type="button">Change my name</button>
      <button class="cta ghost" id="mClose" type="button">Close</button>`, 'Richest players');
    $('mClose').onclick = G.closeModal; $('rName').onclick = () => G.askName(() => G.showRich(), true);
  };
  draw(G.lb, G.lb ? '' : 'Checking the big board…');
  const lb = await G.lbSync(true) || await fetch(API + '?id=' + encodeURIComponent(G.S.pid || '')).then(r => r.ok ? r.json() : null).catch(() => null);
  if ($('rName')) draw(lb, lb ? '' : "Can't reach the big board right now. Try again in a bit.");
};
// ---------- restore a player with a one-time code ----------
G.restorePlayer = () => {
  G.openModal(`<h2>Restore my player</h2>
    ${G.host("Lost your player on this phone? Type the restore code and I'll bring your chips and level back, darling.")}
    <form id="rsForm" class="nameform" autocomplete="off"><input id="rsCode" maxlength="12" placeholder="Restore code" aria-label="Restore code" autocapitalize="characters" enterkeyhint="go">
    <p class="muted" id="rsMsg">This replaces the player on this phone.</p>
    <button class="cta gold" type="submit">Restore</button></form>
    <button class="cta ghost" id="mClose" type="button">Never mind</button>`, 'Restore my player');
  $('mClose').onclick = G.closeModal;
  setTimeout(() => $('rsCode') && $('rsCode').focus(), 80);
  $('rsForm').onsubmit = async e => {
    e.preventDefault();
    const code = $('rsCode').value.trim(); if (!code) return;
    $('rsMsg').textContent = 'Checking…';
    let r = null;
    try { const res = await fetch('api/restore', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) }); r = await res.json(); } catch (err) { r = { error: "Can't reach the casino right now. Try again in a bit." }; }
    if (!r || r.error || !r.id) { $('rsMsg').textContent = (r && r.error) || 'That code is not right.'; Snd.sfx.wrong(); return; }
    const S = G.S;
    S.pid = r.id; S.name = r.name; S.credits = r.credits; S.level = Math.max(1, r.level); S.xp = 0; S.welcomed = true;
    S.totalMs = Math.max(S.totalMs || 0, r.played || 0);
    G.resetShown(S.credits); G.save(); G.lbSync(true); G.updateTop(); G.refresh && G.refresh();
    Snd.sfx.bells(); G.closeModal();
    G.say('greet', `Welcome back, ${r.name}! I kept your chips warm.`);
    if (G.screen === 'lobby' && G.renderDaily) G.renderDaily();
  };
};
G.richRank = () => G.lb && G.lb.me ? G.lb.me.rank : 0;
})();

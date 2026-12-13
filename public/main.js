// Lady Elaine's 7s — lobby, menus, test menu and start-up.
(() => {
'use strict';
const G = window.G, L = window.Logic, Snd = window.Snd, $ = G.$, fmt = G.fmt, esc = G.esc;
const SIGN = { classic: ['r7', 'pig', 'r7'], pipestone: ['tower', 'golf', 'snowman'], junk: ['lamp', 'radio', 'teacup'], easel: ['barn', 'palette', 'brush'], metal: ['guitar', 'amp', 'bolt'], diner: ['burger', 'fries', 'shake'], jukebox: ['record', 'wrench', 'note'] };
const BLURB = { classic: '3 reels · 7 lines · chrome and cherries', pipestone: '5 reels · 77 lines · Blizzards and Glow Putt', junk: '5x4 · 177 lines · price tags up to x77', easel: '5 reels · 77 lines · painted wilds', metal: '7x7 clusters · encore cascades', diner: '5x5 · 777 lines · Bottomless Appetite', jukebox: '7 reels · 78,125 ways · fix it for encores' };

// ---------- lobby ----------
function cabArt(id, locked) {
  const th = G.THEMES[id], m = L.M[id], [a, b, c] = SIGN[id];
  return `<svg viewBox="0 0 300 150" aria-hidden="true"><rect width="300" height="150" fill="${th.bg}"/><circle cx="150" cy="190" r="150" fill="${th.a}" opacity=".25"/>
  <g opacity="${locked ? 0.4 : 1}"><rect x="70" y="8" width="160" height="138" rx="14" fill="${th.b}" stroke="${th.a}" stroke-width="4"/>
  <rect x="80" y="16" width="140" height="26" rx="9" fill="#0008" stroke="${th.a}" stroke-width="2"/>
  <text x="150" y="34" text-anchor="middle" font-family="Limelight,serif" font-size="12" fill="#ffe39a">${esc(m.name.replace("Elaine's ", '').replace(' Jackpot', ''))}</text>
  <rect x="80" y="50" width="140" height="56" rx="6" fill="#fffaf2"/>
  <use href="#s-${a}" x="82" y="52" width="44" height="52"/><use href="#s-${b}" x="128" y="52" width="44" height="52"/><use href="#s-${c}" x="174" y="52" width="44" height="52"/>
  <rect x="118" y="116" width="64" height="20" rx="10" fill="${th.a}"/></g>
  ${locked ? `<g transform="translate(150 78)"><rect x="-18" y="-4" width="36" height="28" rx="6" fill="#ffe39a"/><path d="M-11 -4v-9a11 11 0 0 1 22 0v9" stroke="#ffe39a" stroke-width="6" fill="none"/></g>` : ''}</svg>`;
}
G.renderDaily = () => {
  const c = G.candyInfo(), ch = G.challenges(), done = ch.list.filter(x => x.done).length, place = G.showdownPlace(), tree = G.S.tree.length;
  $('daily').innerHTML = `
    <button type="button" id="candyBtn" class="${c.n ? 'ready' : ''}">${G.use('candy')}<b>Candy dish</b><small>${c.n ? `${c.n} waiting` : `${Math.ceil(c.next / 60000)} min`}</small></button>
    <button type="button" id="chalBtn" class="${done < 3 ? '' : 'ok'}">${G.use('ticket')}<b>Challenges</b><small>${done}/3 today</small></button>
    <button type="button" id="sdBtn">${G.use('guitar')}<b>Showdown</b><small>${place ? '#' + place + ' this week' : 'Not ranked'}</small></button>
    <button type="button" id="treeBtn">${G.use('note')}<b>Family tree</b><small>${tree}/49 found</small></button>
    <button type="button" id="richBtn" class="rich">${G.use('b7')}<b>Richest players</b><small>${G.richRank() ? 'You are #' + G.richRank() + ' worldwide' : 'Top 10 worldwide'}</small></button>`;
  $('candyBtn').onclick = G.claimCandy; $('chalBtn').onclick = G.showChallenges; $('sdBtn').onclick = G.showShowdown; $('treeBtn').onclick = G.showTree; $('richBtn').onclick = G.showRich;
};
function renderLobby() {
  G.renderDaily();
  $('machList').innerHTML = L.ORDER.map((id, i) => {
    const m = L.M[id], open = G.unlocked(id);
    return `<button class="mcard ${i === 0 ? 'wide' : ''} ${open ? 'open' : 'locked'}" type="button" data-m="${id}" ${open ? '' : 'aria-disabled="true"'}>${cabArt(id, !open)}
      <div class="t"><h3>${esc(m.name)}</h3><small>${open ? BLURB[id] : 'Unlocks at level ' + m.lvl}</small></div>${open ? '<span class="play">Play</span>' : ''}</button>`;
  }).join('');
}
$('machList').onclick = e => {
  const b = e.target.closest('.mcard'); if (!b) return;
  const id = b.dataset.m;
  if (!G.unlocked(id)) { G.say('greet', `${L.M[id].name} opens at level ${L.M[id].lvl}. Keep spinning, darling.`); Snd.sfx.wrong(); return; }
  goGame(id);
};
function goGame(id) {
  Snd.audio();
  $('lobby').hidden = true; $('game').hidden = false; $('homeBtn').hidden = false;
  G.openMachine(id);
  if (G.S.credits < G.BETS[L.M[id].minBet]) setTimeout(() => G.say('broke'), 1500);
}
G.goGame = goGame;
function goLobby() {
  if (G.isBusy()) return;
  G.closeMachine(); $('game').hidden = true; $('lobby').hidden = false; $('homeBtn').hidden = true;
  renderLobby(); Snd.music.play('lounge'); G.updateTop();
}
G.goLobby = goLobby;

// ---------- welcome & menu ----------
function welcome() {
  G.openModal(`<h2>Lady Elaine's 7s</h2>
    ${G.host("Well, hello, darling! I'm Lady Elaine. I own this joint. I bought it with yard-sale money.")}
    <p>Everything here runs on sevens. Line up 7s, find pig cookie jars for a jackpot, and every 7th spin is a Lucky Spin.</p>
    <p class="muted">Seven machines, from Pipestone's Main Street to my jukebox. I fill the cookie jar with chips every morning. Run out and you can beg, but I'll put you to work. Play chips only: no real money, ever.</p>
    <button class="cta gold" id="go" type="button">Let's play</button>`, 'Welcome', true);
  $('go').onclick = () => { Snd.audio(); Snd.music.play('lounge'); G.S.welcomed = true; G.save(); G.askName(G.showAllowance); };
}
function showMenu() {
  const S = G.S, inGame = G.screen === 'game';
  const totalSpins = Object.values(S.ms).reduce((a, x) => a + (x.spins || 0), 0);
  G.openModal(`<h2>Menu</h2>
    <div class="menu2">
      <button class="cta ghost" id="mSound" type="button">Sound: ${S.sound ? 'on' : 'off'}</button>
      <button class="cta ghost" id="mMusic" type="button">Music: ${S.music ? 'on' : 'off'}</button>
      <button class="cta ghost" id="mVoice" type="button">Elaine's voice: ${S.voice ? 'on' : 'off'}</button>
      ${inGame ? '<button class="cta ghost" id="mPays" type="button">Pays and rules</button>' : ''}
      <button class="cta ghost" id="mJar" type="button">Cookie jar allowance</button>
      <button class="cta ghost" id="mChal" type="button">Daily challenges</button>
      <button class="cta ghost" id="mTree" type="button">Family tree</button>
      <button class="cta ghost" id="mSd" type="button">Sevens Showdown</button>
      <button class="cta ghost" id="mRich" type="button">Richest players</button>
      <button class="cta ghost" id="mName" type="button">Name: ${esc(S.name || 'none')}</button>
      <button class="cta ghost" id="mBeg" type="button">Elaine's chores</button>
      <button class="cta ghost dev" id="mDev" type="button">Test menu (temporary)</button>
    </div>
    <p class="muted">Spins: ${fmt(totalSpins)} · Jackpots: ${fmt(S.jackpots)} · Biggest win: ${fmt(S.biggest)}</p>
    <button class="cta ghost" id="mReset" type="button">Start over</button>
    <p class="muted">Lady Elaine's 7s. Made for Mom. Play chips only, no cash value.</p>
    <button class="cta" id="mClose" type="button">Close</button>`, 'Menu');
  $('mSound').onclick = () => { S.sound = !S.sound; Snd.enabled = S.sound; G.save(); $('mSound').textContent = 'Sound: ' + (S.sound ? 'on' : 'off'); if (S.sound) { Snd.sfx.coin(); Snd.music.on = S.music; } };
  $('mMusic').onclick = () => { S.music = !S.music; Snd.music.on = S.music; G.save(); $('mMusic').textContent = 'Music: ' + (S.music ? 'on' : 'off'); };
  $('mVoice').onclick = () => { S.voice = !S.voice; G.save(); $('mVoice').textContent = "Elaine's voice: " + (S.voice ? 'on' : 'off'); if (S.voice) Snd.speak("Hello, darling. Now you can hear me nag."); else window.speechSynthesis && speechSynthesis.cancel(); };
  if (inGame) $('mPays').onclick = G.showPays;
  $('mJar').onclick = G.showAllowance; $('mChal').onclick = G.showChallenges; $('mTree').onclick = G.showTree; $('mSd').onclick = G.showShowdown; $('mRich').onclick = G.showRich; $('mName').onclick = () => G.askName(null, true); $('mBeg').onclick = G.chores;
  $('mDev').onclick = () => devMenu();
  let armed = false;
  $('mReset').onclick = () => {
    if (!armed) { armed = true; $('mReset').textContent = 'Tap again to erase all progress'; return; }
    const keep = { sound: S.sound, music: S.music, name: S.name, pid: S.pid };
    G.S = Object.assign(G.fresh(), keep); L.ORDER.forEach(id => { G.S.ms[id] = G.msFresh(); }); G.save(); G.resetShown(0);
    G.closeModal(); if (G.screen === 'game') goLobby(); else renderLobby(); G.updateTop(); welcome();
  };
  $('mClose').onclick = G.closeModal;
}

// ---------- TEMPORARY test menu: trigger every feature and mini-game on every machine ----------
let devM = 'classic';
const FEATURES = {
  classic: [],
  pipestone: [['Blizzard', o => o.feature && o.feature.type === 'blizzard'], ['Glow Putt (3 golf balls)', o => o.putt]],
  junk: [['Price tag', o => o.feature && o.feature.type === 'tag'], ['Price tag x17 or more', o => o.feature && o.feature.type === 'tag' && o.feature.tag >= 17]],
  easel: [['Paint wilds', o => o.feature && o.feature.type === 'paint']],
  metal: [['Cascades (3 or more encores)', o => o.cascades >= 3]],
  diner: [['Bottomless Appetite free spins', o => o.freeTrigger]],
  jukebox: [['Find a jukebox part', o => o.parts > 0], ['Encore (set parts to 6, then find one)', o => o.parts > 0, 'parts6']],
};
const pigs = o => o.jackpot && !o.freeTrigger && !o.putt;
function devMenu() {
  const m = L.M[devM];
  const tierBtns = L.JACKPOTS.map((j, i) => `<button type="button" data-a="jp" data-t="${i}">${j.name}${j.game ? ` <small>${{ yard: 'Yard Sale', junk: 'Junk Store', jukebox: 'Fix the Jukebox' }[j.game]}</small>` : ''}</button>`).join('');
  const feat = FEATURES[devM].map(([n], i) => `<button type="button" data-a="feat" data-i="${i}">${n}</button>`).join('');
  G.openModal(`<h2>Test menu</h2><p class="muted">Temporary, for testing. All machines and bets are unlocked. Pick a machine, then a trigger: the next spin is forced to land it.</p>
    <div class="devm" id="devM">${L.ORDER.map(id => `<button type="button" data-m="${id}" class="${id === devM ? 'on' : ''}">${G.use(SIGN[id][0])}<small>${esc(L.M[id].name)}</small></button>`).join('')}</div>
    <h3 class="devh">${esc(m.name)}: Cookie Jar via spin</h3><div class="devg" id="devA">${tierBtns}</div>
    <h3 class="devh">${esc(m.name)}: features</h3><div class="devg" id="devF">${feat}
      <button type="button" data-a="win" data-x="7">Big win (7x+)</button><button type="button" data-a="win" data-x="17">Mega win (17x+)</button><button type="button" data-a="win" data-x="77">Seventastic (77x+)</button>
      ${m.reels === 3 ? '<button type="button" data-a="near">Near miss</button>' : ''}<button type="button" data-a="lucky">Make next spin Lucky</button></div>
    <h3 class="devh">Mini-games, direct</h3><div class="devg" id="devD">
      <button type="button" data-g="cookie">Cookie Jar</button><button type="button" data-g="yard">Yard Sale</button><button type="button" data-g="junk">Junk Store</button>
      <button type="button" data-g="jukebox">Fix the Jukebox</button><button type="button" data-g="putt">Glow Putt</button><button type="button" data-g="free">Free spins (Diner)</button></div>
    <h3 class="devh">Chores</h3><div class="devg" id="devC">${G.CHORES.map(c => `<button type="button" data-c="${c.id}">${esc(c.name)}</button>`).join('')}</div>
    <h3 class="devh">Daily stuff</h3><div class="devg" id="devX">
      <button type="button" data-x="chips">+1,000,000 chips</button><button type="button" data-x="broke">Go broke</button>
      <button type="button" data-x="allow">Allowance ready</button><button type="button" data-x="day7">Allowance day 7</button>
      <button type="button" data-x="candy">Fill candy dish</button><button type="button" data-x="chal">Finish challenges</button>
      <button type="button" data-x="tree">Find a relative</button><button type="button" data-x="level">+1 level</button>
      <button type="button" data-x="chores">Reset chores</button><button type="button" data-x="nag">10-minute nag now</button><button type="button" data-x="sd">Showdown results</button></div>
    <button class="cta" id="mClose" type="button">Close</button>`, 'Test menu');
  $('mClose').onclick = G.closeModal;
  $('devM').onclick = e => { const b = e.target.closest('button'); if (b) { devM = b.dataset.m; devMenu(); } };
  const onMachine = async fn => {
    G.closeModal();
    if (G.screen !== 'game' || G.curMachine() !== devM) { goLobby(); goGame(devM); await G.sleep(500); }
    if (G.isBusy()) { G.toast('Wait for the reels to stop'); return; }
    G.stopAuto();
    if (G.S.credits < G.betAmt()) { G.S.credits += G.betAmt() * 10; G.updateTop(); }
    fn();
  };
  const forceSpin = pred => onMachine(() => { G.force = { pred }; G.spin(); });
  $('devA').onclick = e => { const b = e.target.closest('button'); if (!b) return; G.forceTier = +b.dataset.t; forceSpin(pigs); };
  $('devF').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'feat') { const f = FEATURES[devM][+b.dataset.i]; onMachine(() => { if (f[2] === 'parts6') { G.S.parts[G.BETS.indexOf(G.betAmt())] = 6; G.refresh(); } G.force = { pred: f[1] }; G.spin(); }); }
    if (a === 'win') { const x = +b.dataset.x; forceSpin(o => !o.jackpot && !o.putt && !o.freeTrigger && o.total >= x * G.betAmt()); }
    if (a === 'near') forceSpin(o => o.near && o.total === 0);
    if (a === 'lucky') onMachine(() => { const ms = G.S.ms[devM]; ms.spins = ms.spins - (ms.spins % 7) + 6; G.refresh(); G.toast('Next spin is Lucky'); });
  };
  $('devD').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const g = b.dataset.g;
    if (g === 'free') { devM = 'diner'; forceSpin(o => o.freeTrigger); return; }
    onMachine(async () => {
      const bet = G.betAmt();
      if (g === 'cookie') { await G.cookieJar(bet); G.refresh(); return; }
      const value = g === 'putt' ? 0 : G.jpValue({ yard: 1, junk: 2, jukebox: 3 }[g], bet);
      const won = await G.MINI[g](value, bet);
      await G.award(won, bet, { yard: 'Yard Sale', junk: 'Junk Store', jukebox: 'Jukebox Grand', putt: 'Glow Putt' }[g]);
      G.refresh();
    });
  };
  $('devC').onclick = e => { const b = e.target.closest('button'); if (b) G.runChore(b.dataset.c); };
  $('devX').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const S = G.S, x = b.dataset.x;
    if (x === 'chips') { S.credits += 1e6; G.toast('+1,000,000 chips'); }
    if (x === 'broke') { S.credits = 0; G.toast('Broke! Try the Beg button'); }
    if (x === 'allow') { S.lastClaim = null; G.closeModal(); G.showAllowance(); }
    if (x === 'day7') { const d = new Date(); d.setDate(d.getDate() - 1); S.lastClaim = G.dayKey(d); S.streak = 6; G.closeModal(); G.showAllowance(); }
    if (x === 'candy') { S.candyTs = Date.now() - 3 * 77 * 60000; G.toast('Candy dish is full'); }
    if (x === 'chal') { const ch = G.challenges(); ch.list.forEach(c => { c.p = 0; c.done = false; }); ch.bonus = false; ['spin', 'win', 'big', 'machines', 'jackpot', 'bonus', 'mini', 'lucky', 'chore'].forEach(k => G.event(k, 999)); G.closeModal(); }
    if (x === 'nag') { S.playMs = 10 * 60000; G.closeModal(); G.toast('Elaine nags on your next spin'); }
    if (x === 'tree') G.treeDrop(true);
    if (x === 'level') { G.gainXp(G.xpNeed(S.level) - S.xp); }
    if (x === 'chores') { S.begDay = null; S.begs = 0; S.choresDone = []; G.toast('Chores reset'); }
    if (x === 'sd') { const sd = G.weekShowdown(); sd.best = Math.max(sd.best, 777777); const d = new Date(sd.week + 'T00:00:00'); d.setDate(d.getDate() - 7); sd.week = G.dayKey(d); G.closeModal(); G.weekShowdown(); }
    G.save(); G.setCredits(400); G.refresh(); if (G.screen === 'lobby') renderLobby();
  };
}
G.devMenu = devMenu;

// ---------- wiring ----------
$('menuBtn').onclick = showMenu;
$('jarBtn').onclick = G.showAllowance;
$('homeBtn').onclick = goLobby;
$('begBtn').onclick = G.chores;
$('devBtn').onclick = devMenu;
$('modal').addEventListener('click', e => { if (e.target === $('modal') && !G.modalLocked) G.closeModal(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && G.modalOpen && !G.modalLocked) G.closeModal();
  if ((e.code === 'Space' || e.key === 'Enter') && G.screen === 'game' && !G.modalOpen && $('celebrate').hidden && e.target === document.body) { e.preventDefault(); G.spin(); }
});
let rz = 0;
addEventListener('resize', () => { G.sizeFx(); clearTimeout(rz); rz = setTimeout(G.resizeReels, 120); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { G.updateJar(); if (!G.modalOpen && G.S.welcomed && G.allowanceInfo()) G.showAllowance(); if (G.screen === 'lobby') G.renderDaily(); }
  else { G.stopAuto(); G.save(); Snd.music.stop(); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) Snd.music.play(G.screen === 'game' ? G.THEMES[G.curMachine()].music : 'lounge'); });
setInterval(() => { G.updateJar(); if (G.screen === 'lobby' && !G.modalOpen) G.renderDaily(); }, 30000);
// Music needs a tap before browsers allow sound.
const kick = () => { Snd.audio(); Snd.music.play(G.screen === 'game' ? G.THEMES[G.curMachine()].music : 'lounge'); removeEventListener('pointerdown', kick); };
addEventListener('pointerdown', kick);

// ---------- boot ----------
G.sizeFx(); renderLobby(); G.updateTop(); G.weekShowdown();
const hour = new Date().getHours();
G.say('greet', hour < 11 ? 'Good morning, darling. Coffee, cookie, spin.' : hour < 17 ? 'Afternoon, darling. Perfect time for a yard sale. Or a spin.' : 'Evening, darling. One more spin before bed. Or seven.');
if (!G.S.welcomed) welcome();
else if (!G.S.name) G.askName(() => { if (G.allowanceInfo()) G.showAllowance(); });
else { if (G.allowanceInfo()) G.showAllowance(); G.lbSync(true); }
})();

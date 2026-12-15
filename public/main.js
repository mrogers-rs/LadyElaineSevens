// Lady Elaine's 7s — lobby, menus, test menu and start-up.
(() => {
'use strict';
const G = window.G, L = window.Logic, Snd = window.Snd, $ = G.$, fmt = G.fmt, esc = G.esc;
const SIGN = { classic: ['r7', 'pig', 'r7'], toychest: ['car', 'chest', 'dough'], simple: ['bar3', 'r7', 'bar1'], nanny: ['pk7', 'super7', 'e7'], pipestone: ['tower', 'golf', 'snowman'], junk: ['lamp', 'radio', 'teacup'], easel: ['barn', 'palette', 'brush'], metal: ['guitar', 'amp', 'bolt'], diner: ['burger', 'fries', 'shake'], jukebox: ['record', 'wrench', 'note'] };
const BLURB = { classic: '3 reels · 7 lines · chrome and cherries', toychest: '5 reels · 25 lines · pick toys, Nanny nudges', simple: '3x3 · 5 lines · old-school bars and 7s', nanny: '4 reels · 27 lines · nothing but 7s', pipestone: '4 reels · 27 lines · Blizzards and Glow Putt', junk: '4x4 · 77 lines · price tags up to x77', easel: '4 reels · 27 lines · painted wilds', metal: '4x4 clusters · encore cascades', diner: '4x4 · 77 lines · Bottomless Appetite', jukebox: '4 reels · up to 256 ways · fix it for encores' };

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
  $('lobby').hidden = true; $('game').hidden = false;
  G.openMachine(id);
  if (G.S.credits < G.BETS[L.M[id].minBet]) setTimeout(() => G.say('broke'), 1500);
}
G.goGame = goGame;
function goLobby() {
  if (G.isBusy()) return;
  G.closeMachine(); $('game').hidden = true; $('lobby').hidden = false;
  renderLobby(); Snd.music.play('lounge'); G.updateTop();
}
G.goLobby = goLobby;

// ---------- welcome & menu ----------
function welcome() {
  G.openModal(`<h2>Lady Elaine's 7s</h2>
    ${G.host("Well, hello, darling! I'm Lady Elaine. I own this joint. I bought it with yard-sale money.")}
    <p>Everything here runs on sevens. Line up 7s, find pig cookie jars for a jackpot, and every 7th spin is a Lucky Spin.</p>
    <p class="muted">Ten machines, from my Toy Chest to my jukebox. I fill the cookie jar with chips every morning. Run out and you can beg, but I'll put you to work. Play chips only: no real money, ever.</p>
    <button class="cta gold" id="go" type="button">Let's play</button>`, 'Welcome', true);
  $('go').onclick = () => { Snd.audio(); Snd.music.play('lounge'); G.S.welcomed = true; G.save(); G.askName(G.showAllowance); };
}
function showMenu() {
  const S = G.S, inGame = G.screen === 'game';
  const totalSpins = Object.values(S.ms).reduce((a, x) => a + (x.spins || 0), 0);
  G.openModal(`<h2>Menu</h2>
    ${inGame ? '<button class="cta gold" id="mLobby" type="button">&#9664; Back to the lobby</button>' : ''}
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
      <button class="cta ghost" id="mRestore" type="button">Restore my player</button>
    </div>
    <p class="muted">Spins: ${fmt(totalSpins)} · Jackpots: ${fmt(S.jackpots)} · Biggest win: ${fmt(S.biggest)}</p>
    <p class="muted">Elaine's next chore break: ${(() => { const left = Math.max(0, G.NAG_MS - (S.playMs || 0)); return left < 60000 ? 'any minute now' : 'in about ' + Math.ceil(left / 60000) + ' min of play'; })()}</p>
    <a class="cta ghost msoft-menu" href="https://mikerosoftgames.pages.dev/#ladyelainesevens">&lsaquo; Return to MikeroSoft Games</a>
    <button class="cta ghost" id="mReset" type="button">Start over</button>
    <p class="muted">Lady Elaine's 7s. Made for Mom. Play chips only, no cash value.</p>
    <button class="cta" id="mClose" type="button">Close</button>`, 'Menu');
  $('mSound').onclick = () => { S.sound = !S.sound; Snd.enabled = S.sound; G.save(); $('mSound').textContent = 'Sound: ' + (S.sound ? 'on' : 'off'); if (S.sound) { Snd.sfx.coin(); Snd.music.on = S.music; } };
  $('mMusic').onclick = () => { S.music = !S.music; Snd.music.on = S.music; G.save(); $('mMusic').textContent = 'Music: ' + (S.music ? 'on' : 'off'); };
  $('mVoice').onclick = () => { S.voice = !S.voice; G.save(); $('mVoice').textContent = "Elaine's voice: " + (S.voice ? 'on' : 'off'); if (S.voice) Snd.speak("Hello, darling. Now you can hear me nag."); else window.speechSynthesis && speechSynthesis.cancel(); };
  if (inGame) { $('mPays').onclick = G.showPays; $('mLobby').onclick = () => { G.closeModal(); goLobby(); }; }
  $('mJar').onclick = G.showAllowance; $('mChal').onclick = G.showChallenges; $('mTree').onclick = G.showTree; $('mSd').onclick = G.showShowdown; $('mRich').onclick = G.showRich; $('mName').onclick = () => G.askName(null, true); $('mBeg').onclick = G.chores; $('mRestore').onclick = G.restorePlayer;
  let armed = false;
  $('mReset').onclick = () => {
    if (!armed) { armed = true; $('mReset').textContent = 'Tap again to erase all progress'; return; }
    const keep = { sound: S.sound, music: S.music, name: S.name, pid: S.pid };
    G.S = Object.assign(G.fresh(), keep); L.ORDER.forEach(id => { G.S.ms[id] = G.msFresh(); }); G.save(); G.resetShown(0);
    G.closeModal(); if (G.screen === 'game') goLobby(); else renderLobby(); G.updateTop(); welcome();
  };
  $('mClose').onclick = G.closeModal;
}


// ---------- wiring ----------
$('homeBtn').onclick = showMenu;
$('jarBtn').onclick = G.showAllowance;
$('lbBtn').onclick = () => G.showRich();
$('begBtn').onclick = G.chores;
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
const kick = () => { Snd.audio(); Snd.music.play(G.screen === 'game' ? G.THEMES[G.curMachine()].music : 'lounge'); ['pointerdown', 'touchend', 'click'].forEach(e => removeEventListener(e, kick)); };
['pointerdown', 'touchend', 'click'].forEach(e => addEventListener(e, kick));

// ---------- boot ----------
G.sizeFx(); renderLobby(); G.updateTop();
G.launcherSave.then(json => { if (G.adoptSave(json)) { G.resetShown(G.S.credits); renderLobby(); G.updateTop(); } G.relayDone(); boot(); });
function boot() {
G.weekShowdown();
const hour = new Date().getHours();
G.say('greet', hour < 11 ? 'Good morning, darling. Coffee, cookie, spin.' : hour < 17 ? 'Afternoon, darling. Perfect time for a yard sale. Or a spin.' : 'Evening, darling. One more spin before bed. Or seven.');
if (!G.S.welcomed) welcome();
else if (!G.S.name) G.askName(() => { if (G.allowanceInfo()) G.showAllowance(); });
else { if (G.allowanceInfo()) G.showAllowance(); G.lbSync(true); }
}
})();

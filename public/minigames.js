// Lady Elaine's 7s — bonus mini-games: Elaine's Trunk (Mini), Yard Sale (Minor), Junk Store (Major), Fix the Jukebox (Grand),
// Glow Putt (Pipestone) and 7s From the Sky (Nanny's). Every one of them also earns free spins.
(() => {
'use strict';
const G = window.G, L = window.Logic, Snd = window.Snd, $ = G.$, fmt = G.fmt;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Split a total into n random positive parts that add up exactly.
function split(total, n) {
  const w = Array.from({ length: n }, () => 0.4 + Math.random()), s = w.reduce((a, b) => a + b, 0);
  const parts = w.map(x => Math.floor(total * x / s));
  parts[0] += total - parts.reduce((a, b) => a + b, 0);
  return shuffle(parts);
}
// A sliding timing bar. Resolves with 0..1 (1 = dead centre).
function timingBar(el, speed = 1) {
  return new Promise(res => {
    el.innerHTML = `<div class="tbar"><i class="zone"></i><i class="needle"></i></div><button class="cta gold" type="button">Stop!</button>`;
    const needle = el.querySelector('.needle'), btn = el.querySelector('button');
    let t0 = performance.now(), raf = 0, pos = 0;
    const f = t => { pos = 0.5 - 0.5 * Math.cos((t - t0) / 1000 * Math.PI * speed); needle.style.left = (pos * 100) + '%'; raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    btn.onclick = () => { cancelAnimationFrame(raf); btn.disabled = true; const q = Math.max(0, 1 - Math.abs(pos - 0.5) * 2); res(q); };
    setTimeout(() => btn.focus({ preventScroll: true }), 60);
  });
}
const MINI = G.MINI = {};

// ---------- Elaine's Trunk (Mini jackpot) ----------
const TRUNK = [['toy', 'A tin wind-up toy'], ['cards', 'Binder of baseball cards'], ['bear', 'Stuffed teddy bear'], ['coins', 'Notebook of rare coins'], ['popcorn', 'Vintage popcorn popper'], ['dolls', 'Box of vintage dolls']];
MINI.trunk = (value, bet) => new Promise(resolve => {
  // The jackpot is already yours. Every item in the trunk is worth something; you get to pull out three.
  const items = shuffle(TRUNK.slice()), vals = split(Math.round(value * 0.5), 6);
  let picks = 0, total = value;
  G.openModal(`<h2>Elaine's Trunk</h2>
    <svg class="jarart trunkart" viewBox="0 0 340 200" aria-hidden="true"><use href="#trunkBig"/></svg>
    ${G.host("I keep everything in the trunk of my car, darling. Reach in and pull out three. Don't touch the snacks.")}
    <div class="trunk" id="trunk">${items.map((_, i) => `<button class="box" type="button" data-i="${i}" aria-label="Mystery item ${i + 1}"><span>?</span></button>`).join('')}</div>
    <div class="tally">Mini jackpot plus treasures: <b id="kTot">${fmt(value)}</b></div><div id="kEnd"></div>`, "Elaine's Trunk bonus", true);
  $('trunk').onclick = async e => {
    const b = e.target.closest('.box'); if (!b || b.disabled || picks >= 3) return;
    const i = +b.dataset.i, [k, n] = items[i], v = vals[i]; picks++; total += v;
    b.disabled = true; b.classList.add('open'); b.innerHTML = `${G.use(k)}<small>${G.esc(n)}</small><span class="price">${G.short(v)}</span>`;
    Snd.sfx.pop(); setTimeout(Snd.sfx.coin, 150);
    const r = b.getBoundingClientRect(); G.coins(12, r.left + r.width / 2, r.top + r.height / 2);
    G.countTo($('kTot'), total - v, total, 500);
    G.mq({ toy: "My old wind-up toy! Still walks better than your uncle.", cards: 'The baseball cards! There might be a rookie card in there.', bear: "Mister Bear! He's been riding in there since 1979.", coins: 'My coin book! Careful, those are rare.', popcorn: 'The popcorn popper! Movie night at my place.', dolls: "My dolls! Still in the box. That's where the value is, darling." }[k]);
    if (picks < 3) return;
    await G.sleep(1100);
    [...$('trunk').children].forEach((c, j) => { if (!c.disabled) { c.disabled = true; c.classList.add('open', 'passed'); c.innerHTML = `${G.use(items[j][0])}<small>${G.esc(items[j][1])}</small><span class="price">${G.short(vals[j])}</span>`; } });
    G.mq("Close the trunk before something falls out. Plus I'm giving you 3 free spins.");
    $('kEnd').innerHTML = `<div class="big-amt">${fmt(total)}</div><p class="fsbadge">+3 free spins</p><button class="cta gold" id="kDone" type="button">Slam the trunk</button>`;
    G.event('mini', 1);
    $('kDone').onclick = () => { G.closeModal(); resolve(total); };
  };
});

// ---------- 7s From the Sky (Nanny's Only 7s): tap the falling 7s for free spins ----------
MINI.sky = bet => new Promise(resolve => {
  const SECS = 20, KINDS = ['r7', 'b7', 'g7', 'pk7', 'e7', 'p7'];
  let pts = 0, left = SECS, over = false, spawnT = 0, clockT = 0;
  const spinsFor = p => Math.min(20, 2 + Math.floor(p / 3));
  G.openModal(`<h2>7s From the Sky</h2>
    ${G.host("It's raining sevens! Tap them before they hit the ground. Rainbow 7s count triple.")}
    <div class="skybar"><span>Time <b id="skyT">${SECS}</b></span><span>Caught <b id="skyP">0</b></span><span>Free spins <b id="skyF">${spinsFor(0)}</b></span></div>
    <div class="sky" id="sky" aria-label="Falling sevens. Tap them."></div><div id="skyEnd"></div>`, '7s From the Sky bonus', true);
  const sky = $('sky');
  const drop = () => {
    if (over) return;
    const W = sky.clientWidth, H = sky.clientHeight, sz = Math.max(46, Math.min(72, W / 6));
    const gold = Math.random() < 0.12, k = gold ? 'rb7' : KINDS[Math.floor(Math.random() * KINDS.length)];
    const el = document.createElement('button'); el.type = 'button'; el.className = 'seven' + (gold ? ' gold' : '');
    el.setAttribute('aria-label', gold ? 'Rainbow seven' : 'Seven');
    el.innerHTML = G.use(k); el.style.width = el.style.height = sz + 'px';
    el.style.left = Math.random() * (W - sz) + 'px';
    sky.appendChild(el);
    const dur = (G.reduce ? 3200 : 1500 + Math.random() * 1000) * (gold ? 0.8 : 1) * Math.max(0.7, left / SECS + 0.3);
    const a = el.animate([{ transform: `translateY(${-sz}px) rotate(${Math.random() * 40 - 20}deg)` }, { transform: `translateY(${H}px) rotate(${Math.random() * 60 - 30}deg)` }], { duration: dur, easing: 'cubic-bezier(.4,.05,.8,.6)' });
    a.onfinish = () => el.remove();
    el.onpointerdown = e => {
      e.preventDefault(); if (over || el.dataset.hit) return; el.dataset.hit = 1;
      pts += gold ? 3 : 1; a.pause(); el.classList.add('caught');
      Snd.sfx[gold ? 'sparkle' : 'coin'](); G.buzz(10); G.coins(gold ? 10 : 4, e.clientX, e.clientY);
      $('skyP').textContent = pts; $('skyF').textContent = spinsFor(pts);
      setTimeout(() => el.remove(), 250);
    };
    spawnT = setTimeout(drop, (G.reduce ? 700 : 300 + Math.random() * 260) * (left > 7 ? 1 : 0.75));
  };
  const finish = () => {
    over = true; clearTimeout(spawnT); clearInterval(clockT);
    [...sky.children].forEach(c => c.getAnimations().forEach(a => a.pause()));
    const n = spinsFor(pts);
    Snd.sfx.bells();
    G.mq(pts >= 30 ? 'Look at those hands! Nanny is proud.' : pts >= 14 ? 'Nice catching, darling.' : "Butterfingers. And not the good kind.");
    $('skyEnd').innerHTML = `<div class="big-amt">${n} free spins</div><button class="cta gold" id="skyDone" type="button">Play them</button>`;
    G.event('mini', 1);
    $('skyDone').onclick = () => { G.closeModal(); resolve(n); };
  };
  clockT = setInterval(() => { left--; $('skyT').textContent = left; if (left <= 3 && left > 0) Snd.sfx.tick(); if (left <= 0) finish(); }, 1000);
  setTimeout(drop, 400);
});

// ---------- The Roshi Bonus: pick 3 of Roshi's 10 toys, worth 5,000 to 50,000 chips ----------
const ROSHI_TOYS = [['bone', 'Chew bone'], ['tball', 'Tennis ball'], ['rope', 'Tug rope'], ['duck', 'Squeaky duck'], ['frisbee', 'Frisbee'], ['squirrel', 'Plush squirrel'], ['slipper', "Elaine's slipper"], ['hedgehog', 'Squeaky hedgehog'], ['chew', 'Rubber chew toy'], ['stick', 'Favorite stick']];
const ROSHI_VALUES = [5000, 7500, 10000, 12500, 15000, 20000, 25000, 30000, 40000, 50000];
MINI.roshi = () => new Promise(resolve => {
  const toys = shuffle(ROSHI_TOYS.slice()), vals = shuffle(ROSHI_VALUES.slice());
  let picks = 0, total = 0;
  Snd.sfx.bells();
  G.openModal(`<div class="roshicut"><h2>The Roshi Bonus!</h2>
    <svg class="roshibig" viewBox="0 0 220 170" aria-hidden="true"><use href="#roshi"/></svg>
    ${G.host("Roshi dumped his whole toy box on my rug. Pick three toys, darling. Each one's worth 5,000 to 50,000 chips.")}
    <div class="rtoys" id="rtoys">${toys.map(([k, n], i) => `<button class="rtoy" type="button" data-i="${i}" aria-label="${G.esc(n)}">${G.use(k)}<small>${G.esc(n)}</small></button>`).join('')}</div>
    <div class="tally">Roshi's gift: <b id="rTot">0</b></div><div id="rEnd"></div></div>`, 'Roshi Bonus', true);
  $('rtoys').onclick = async e => {
    const b = e.target.closest('.rtoy'); if (!b || b.disabled || picks >= 3) return;
    const v = vals[+b.dataset.i]; picks++; total += v;
    b.disabled = true; b.classList.add('picked'); b.insertAdjacentHTML('beforeend', `<span class="price">${G.short(v)}</span>`);
    Snd.sfx.bark(); setTimeout(Snd.sfx.coin, 200); G.buzz(15);
    const r = b.getBoundingClientRect(); G.coins(v >= 30000 ? 26 : 12, r.left + r.width / 2, r.top + r.height / 2);
    G.countTo($('rTot'), total - v, total, 500);
    G.mq(v >= 40000 ? 'His favorite! Roshi is wagging so hard he fell over.' : v >= 20000 ? 'Good pick. Roshi approves.' : G.pick(["Roshi wants that one back, you know.", 'Slobbery, but it counts.', 'He chewed that one. Still worth something.']));
    if (picks < 3) return;
    await G.sleep(1000);
    [...$('rtoys').children].forEach((c, j) => { if (!c.disabled) { c.disabled = true; c.classList.add('passed'); c.insertAdjacentHTML('beforeend', `<span class="price">${G.short(vals[j])}</span>`); } });
    G.mq(total >= 90000 ? "Roshi picked you as his favorite human. That's rare." : 'Roshi says thank you for playing. With his tongue.');
    $('rEnd').innerHTML = `<div class="big-amt">${G.fmt(total)}</div><button class="cta gold" id="rDone" type="button">Good boy, Roshi!</button>`;
    G.event('mini', 1);
    $('rDone').onclick = () => { G.closeModal(); resolve(total); };
  };
});

// ---------- Nanny's Toy Chest (Nanny's Toy Chest machine): pick 4 of 12 toys ----------
const CHEST_TOYS = [['dough', 'Play dough'], ['car', 'Toy car'], ['people', 'Little peg people'], ['tools', 'Toy tool set'], ['track', 'Race-car track'], ['bear', 'Teddy bear'], ['toy', 'Wind-up toy'], ['dolls', 'Baby doll'], ['drum', 'Toy drum'], ['guitar', 'Toy guitar'], ['duck', 'Rubber duck'], ['tball', 'Bouncy ball']];
MINI.toychest = bet => new Promise(resolve => {
  // Twelve toys share 41.25 bets; four picks average 13.75 bets. The 5 free spins come afterwards.
  const toys = shuffle(CHEST_TOYS.slice()), vals = split(Math.round(bet * 41.25), 12);
  let picks = 0, total = 0;
  G.openModal(`<h2>Nanny's Toy Chest</h2>
    <svg class="jarart chestart" viewBox="0 0 100 100" aria-hidden="true"><use href="#s-chest"/></svg>
    ${G.host("I kept every toy you ever played with, darling. Pick four out of the chest. Each one has a prize tied to it.")}
    <div class="ctoys" id="ctoys">${toys.map(([k, n], i) => `<button class="ctoy" type="button" data-i="${i}" aria-label="${G.esc(n)}">${G.use(k)}<small>${G.esc(n)}</small><span class="price">?</span></button>`).join('')}</div>
    <div class="tally">Toy prizes: <b id="ctTot">0</b> · picks left <b id="ctLeft">4</b></div><div id="ctEnd"></div>`, "Nanny's Toy Chest bonus", true);
  $('ctoys').onclick = async e => {
    const b = e.target.closest('.ctoy'); if (!b || b.disabled || picks >= 4) return;
    const v = vals[+b.dataset.i]; picks++; total += v;
    b.disabled = true; b.classList.add('picked'); b.querySelector('.price').textContent = G.short(v);
    Snd.sfx.pop(); setTimeout(Snd.sfx.coin, 150); G.buzz(12);
    const r = b.getBoundingClientRect(); G.coins(v >= bet * 6 ? 22 : 10, r.left + r.width / 2, r.top + r.height / 2);
    G.countTo($('ctTot'), total - v, total, 450); $('ctLeft').textContent = 4 - picks;
    G.mq(v >= bet * 6 ? 'Oh, that was your favorite! Worth a fortune.' : G.pick(["I remember when you chewed on that one.", 'Good pick. Put it back when you are done.', 'That one still works. Mostly.', 'Careful, there are tiny pieces.']));
    if (picks < 4) return;
    await G.sleep(1000);
    [...$('ctoys').children].forEach((c, j) => { if (!c.disabled) { c.disabled = true; c.classList.add('passed'); c.querySelector('.price').textContent = G.short(vals[j]); } });
    G.mq("Now put the rest away. And here's 5 free spins for helping.");
    $('ctEnd').innerHTML = `<div class="big-amt">${fmt(total)}</div><p class="fsbadge">+5 free spins</p><button class="cta gold" id="ctDone" type="button">Close the toy chest</button>`;
    G.event('mini', 1);
    $('ctDone').onclick = () => { G.closeModal(); resolve(total); };
  };
});

// ---------- Yard Sale (Minor jackpot) ----------
const YARD = [['lamp', 'A lamp with no shade'], ['teacup', 'Depression-glass teacup'], ['radio', 'Tube radio, probably works'], ['record', 'A box of records'], ['palette', 'Paint-by-number set'], ['candy', 'Unopened candy tin'], ['mic', 'Karaoke microphone'], ['guitar', 'A guitar with five strings'], ['note', 'Sheet music, 1962']];
MINI.yard = (value, bet) => new Promise(resolve => {
  // The jackpot is already yours. Three of the seven tables hide extra treasure worth half again.
  const items = shuffle(YARD.slice()).slice(0, 7), vals = split(Math.round(value * 0.5), 3).concat([0, 0, 0, 0]).slice(0, 7);
  const prize = shuffle(vals.map((v, i) => i));
  let picks = 0, total = value;
  Snd.music.play('lounge');
  G.openModal(`<h2>Yard Sale!</h2>
    ${G.host("Saturday morning, darling. Seven tables, I've got cash for three. Pick the treasures. Then I haggle.")}
    <div class="yard" id="yard">${items.map(([k, n], i) => `<button class="item" type="button" data-i="${i}" aria-label="${G.esc(n)}">${G.use(k)}<small>${G.esc(n)}</small><span class="price">$${[1, 2, 3, 5, 7][i % 5]}</span></button>`).join('')}</div>
    <div class="tally">Minor jackpot plus treasure: <b id="yTot">${fmt(value)}</b></div><div id="yHag"></div>`, 'Yard Sale bonus', true);
  $('yard').onclick = async e => {
    const b = e.target.closest('.item'); if (!b || b.disabled || picks >= 3) return;
    const i = +b.dataset.i, v = vals[prize[i]]; picks++; total += v;
    b.disabled = true; b.classList.add('bought'); b.querySelector('.price').textContent = v ? G.short(v) : 'Junk';
    if (v) { Snd.sfx.coin(); G.coins(12, e.clientX, e.clientY); } else Snd.sfx.miss();
    G.countTo($('yTot'), total - v, total, 500);
    G.mq(v ? G.pick(['Ooh, that one is worth something!', 'Steal of the century!', "I'd have paid double. Don't tell them."]) : G.pick(["It's junk. Lovely junk.", "Well, it's a conversation piece.", 'I can fix that. Probably.']));
    if (picks < 3) return;
    // reveal what we missed
    [...$('yard').children].forEach((c, k) => { if (!c.disabled) { c.disabled = true; c.classList.add('passed'); const pv = vals[prize[k]]; c.querySelector('.price').textContent = pv ? G.short(pv) : 'Junk'; } });
    const missed = value + Math.round(value * 0.5) - total;
    await G.sleep(1200);
    G.mq(`Now let me haggle. Stop the needle in the middle and I'll squeeze out ten percent more.${missed > 0 ? ` (We left ${G.short(missed)} on the tables, by the way.)` : ''}`);
    const q = await timingBar($('yHag'), 0.9);
    const final = Math.round(total * (1 + 0.1 * q));
    Snd.sfx[q > 0.7 ? 'cup' : 'tag']();
    G.mq(q > 0.85 ? 'They practically paid ME to take it. Perfect!' : q > 0.5 ? 'Good haggle. I taught you well.' : "Eh, you paid full price. Rookie.");
    $('yHag').innerHTML = `<div class="big-amt">${fmt(final)}</div><p class="fsbadge">+5 free spins</p><button class="cta gold" id="yDone" type="button">Load up the car</button>`;
    G.event('mini', 1);
    $('yDone').onclick = () => { G.closeModal(); resolve(final); };
  };
});

// ---------- Junk Store (Major jackpot) ----------
const JUNK = [['radio', 'Tube radio'], ['lamp', 'Brass lamp'], ['teacup', 'Teacup set'], ['record', 'Rare record'], ['guitar', 'Old guitar'], ['amp', 'Tube amplifier'], ['drum', 'Snare drum']];
MINI.junk = (value, bet) => new Promise(resolve => {
  // The jackpot is already yours. Four of the seven bins hide extra treasure.
  const bins = shuffle(JUNK.slice()), vals = split(Math.round(value * 0.45), 4).concat([0, 0, 0]);
  const order = shuffle(vals.map((v, i) => i));
  const broken = order.map(() => Math.random() < 0.5);
  let picks = 0, total = value, working = false;
  G.openModal(`<h2>Junk Store</h2>
    ${G.host("Seven bins of somebody else's junk. Dig through four. Broken treasure? I'll fix it if you hand me the tools fast.")}
    <div class="bins" id="bins">${bins.map((_, i) => `<button class="bin" type="button" data-i="${i}" aria-label="Bin ${i + 1}"><span>Bin ${i + 1}</span></button>`).join('')}</div>
    <div class="tally">Major jackpot plus treasure: <b id="jTot">${fmt(value)}</b></div><div id="jFix"></div>`, 'Junk Store bonus', true);
  $('bins').onclick = async e => {
    const b = e.target.closest('.bin'); if (!b || b.disabled || picks >= 4 || working) return;
    working = true;
    const i = +b.dataset.i, v = vals[order[i]], [k, n] = bins[i]; picks++;
    b.disabled = true; b.classList.add('open'); b.innerHTML = `${G.use(v ? k : 'mini')}<small>${v ? G.esc(n) : 'Old candy wrappers'}</small>`;
    Snd.sfx.pop();
    let got = v;
    if (v && broken[i]) {
      G.mq(`A ${n.toLowerCase()}! It's broken. Quick, stop the needle and I'll fix it up.`);
      b.classList.add('broken');
      const q = await timingBar($('jFix'), 1.2);
      got = Math.round(v * (0.6 + 0.8 * q));
      b.classList.remove('broken'); Snd.sfx[q > 0.6 ? 'right' : 'wrong']();
      G.mq(q > 0.6 ? 'Good as new. Better, even. Like me.' : 'Well, it mostly works. Like me.');
      $('jFix').innerHTML = '';
    } else G.mq(v ? G.pick(['Treasure! Wrap it in newspaper.', 'Oh, that is going on my shelf.', "Don't tell the cashier what it's worth."]) : G.pick(['Wrappers. Somebody had my kind of day.', 'Nothing but dust bunnies.', 'Empty. Like my candy dish.']));
    if (got) { Snd.sfx.coin(); const r = b.getBoundingClientRect(); G.coins(14, r.left + r.width / 2, r.top + r.height / 2); }
    b.querySelector('small').textContent += got ? ` · ${G.short(got)}` : '';
    G.countTo($('jTot'), total, total + got, 500); total += got;
    working = false;
    if (picks < 4) return;
    [...$('bins').children].forEach((c, k) => { if (!c.disabled) { c.disabled = true; c.classList.add('open', 'passed'); const pv = vals[order[k]]; c.innerHTML = `${G.use(pv ? bins[k][0] : 'mini')}<small>${pv ? G.short(pv) : 'Wrappers'}</small>`; } });
    const final = total;
    await G.sleep(900);
    G.mq("That's a full trunk. The junk store owner is crying.");
    $('jFix').innerHTML = `<div class="big-amt">${fmt(final)}</div><p class="fsbadge">+7 free spins</p><button class="cta gold" id="jDone" type="button">Haul it home</button>`;
    G.event('mini', 1);
    $('jDone').onclick = () => { G.closeModal(); resolve(final); };
  };
});

// ---------- Fix the Jukebox (Grand jackpot) ----------
const FIX = [
  ['The needle skips', 'record', ['note', 'mic']],
  ['No sound at all', 'amp', ['drum', 'ticket']],
  ['A tube burned out', 'wrench', ['bolt', 'lamp']],
  ['It needs a song', 'note', ['teacup', 'barn']],
  ['The lights flicker', 'bolt', ['candy', 'fries']],
  ['Nobody can hear it', 'mic', ['shake', 'palette']],
  ['The selector is stuck', 'brush', ['rings', 'snowman']],
];
const FIX_LINES = ['I spent hours and hours on this jukebox. Hand me the right part.', 'Hand me the record. Not the candy. The record.', 'Careful, those tubes are older than you.', 'Faster, darling. The Grand is waiting.', 'Almost! I can hear the bass.', 'One more! My kind of music is coming.', 'Last one. Make it count.'];
MINI.jukebox = (value, bet) => new Promise(resolve => {
  let round = 0, right = 0;
  Snd.music.stop();
  G.openModal(`<h2>Fix the Jukebox</h2>
    <svg class="jarart jb" id="jbArt" viewBox="0 0 200 260" aria-hidden="true"><use href="#jukeboxBig"/></svg>
    ${G.host(FIX_LINES[0])}
    <div class="fixq" id="fixQ"></div><div class="parts big" id="fixP">${Array.from({ length: 7 }, () => `<i>${G.use('wrench')}</i>`).join('')}</div>
    <div class="tally">Grand: <b id="fTot">${fmt(value)}</b></div><div id="fEnd"></div>`, 'Fix the Jukebox bonus', true);
  const ask = () => {
    const [q, good, bad] = FIX[round], opts = shuffle([good, ...bad]);
    $('fixQ').innerHTML = `<p><b>${round + 1}/7:</b> ${q}</p><div class="opts">${opts.map(k => `<button type="button" data-k="${k}" aria-label="${G.esc(L.NAMES[k] || k)}">${G.use(k)}</button>`).join('')}</div>`;
    $('fixQ').querySelector('.opts').onclick = async e => {
      const b = e.target.closest('button'); if (!b || $('fixQ').dataset.lock) return;
      $('fixQ').dataset.lock = 1;
      const ok = b.dataset.k === good;
      b.classList.add(ok ? 'good' : 'bad');
      const p = $('fixP').children[round]; p.classList.add(ok ? 'on' : 'off');
      if (ok) { right++; Snd.sfx.right(); G.countTo($('fTot'), Math.round(value * (1 + 0.05 * (right - 1))), Math.round(value * (1 + 0.05 * right)), 400); $('jbArt').style.setProperty('--glow', right / 7); }
      else { Snd.sfx.wrong(); $('fixQ').querySelector(`[data-k="${good}"]`).classList.add('good'); }
      G.mq(ok ? G.pick(['That\'s the one!', 'Yes! You have the touch.', 'Perfect fit.']) : G.pick(["That's not it, darling.", 'Wrong part. I fixed it anyway.', "Nope. That's a snack."]));
      await G.sleep(900);
      delete $('fixQ').dataset.lock;
      round++;
      if (round < 7) { G.mq(FIX_LINES[round]); ask(); return; }
      $('fixQ').innerHTML = '';
      const final = Math.round(value * (1 + 0.05 * right));
      $('jbArt').classList.add('lit'); Snd.riff(); G.firework(); setTimeout(() => G.firework(), 500);
      G.mq(right === 7 ? 'All seven! It plays like 1958! Rock on, darling!' : `${right} of 7 right. It plays! Mostly heavy metal now.`);
      $('fEnd').innerHTML = `<div class="big-amt">${fmt(final)}</div><p class="fsbadge">+10 free spins</p><button class="cta gold" id="fDone" type="button">Crank it up</button>`;
      G.event('mini', 1);
      $('fDone').onclick = () => { G.closeModal(); Snd.music.play(G.THEMES[G.curMachine() || 'classic'].music); resolve(final); };
    };
  };
  ask();
});

// ---------- Glow Putt (Pipestone feature): 7 holes of blacklight mini golf ----------
MINI.putt = bet => new Promise(resolve => {
  const P = L.PUTT; let hole = 0, total = 0;
  G.openModal(`<h2>Elaine's Glow Putt</h2>
    ${G.host("Seven holes under the blacklight. Drag back from the ball and let go. Hole in one pays big, darling.")}
    <div class="putt"><canvas id="pc" width="320" height="420" aria-label="Mini golf green"></canvas></div>
    <div class="tally"><span id="pHole">Hole 1 of 7</span> · Won <b id="pTot">0</b></div><div id="pEnd"></div>`, 'Glow Putt bonus', true);
  const cv = $('pc'), c = cv.getContext('2d'), W = 320, H = 420;
  let ball, cup, walls, strokes, aim = null, moving = false, raf = 0, over = false;
  const COL = ['#7dff6a', '#ff3d8b', '#7fd3ff', '#f6c453', '#c58bff', '#ff9f43', '#ffffff'];
  function setup() {
    ball = { x: W / 2, y: H - 50, vx: 0, vy: 0 }; strokes = 0;
    cup = { x: 60 + Math.random() * (W - 120), y: 60 + Math.random() * 60 };
    walls = [];
    const k = Math.min(hole, 4);
    for (let i = 0; i < k; i++) { const y = 140 + i * 55 + Math.random() * 20, w = 90 + Math.random() * 60, x = Math.random() < 0.5 ? 10 : W - 10 - w; walls.push({ x, y, w, h: 14 }); }
    if (hole >= 3) walls.push({ x: W / 2 - 40 + (Math.random() - 0.5) * 80, y: 120, w: 80, h: 14 });
    $('pHole').textContent = `Hole ${hole + 1} of 7`;
  }
  function drawScene() {
    c.fillStyle = '#0a0420'; c.fillRect(0, 0, W, H);
    c.strokeStyle = COL[hole]; c.lineWidth = 4; c.shadowColor = COL[hole]; c.shadowBlur = 16; c.strokeRect(6, 6, W - 12, H - 12);
    c.fillStyle = '#16063a'; c.fillRect(8, 8, W - 16, H - 16);
    walls.forEach(w => { c.fillStyle = COL[(hole + 3) % 7]; c.shadowColor = c.fillStyle; c.fillRect(w.x, w.y, w.w, w.h); });
    c.shadowBlur = 20; c.shadowColor = '#fff'; c.fillStyle = '#000'; c.beginPath(); c.arc(cup.x, cup.y, 13, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#ff3d8b'; c.fillRect(cup.x - 1, cup.y - 44, 3, 40); c.beginPath(); c.moveTo(cup.x + 2, cup.y - 44); c.lineTo(cup.x + 24, cup.y - 37); c.lineTo(cup.x + 2, cup.y - 30); c.fill();
    c.shadowColor = '#7dff6a'; c.fillStyle = '#c9ff9a'; c.beginPath(); c.arc(ball.x, ball.y, 8, 0, 7); c.fill();
    if (aim) {
      const dx = aim.x0 - aim.x, dy = aim.y0 - aim.y, p = Math.min(1, Math.hypot(dx, dy) / 160);
      c.shadowBlur = 0; c.strokeStyle = `hsl(${120 - p * 120},100%,60%)`; c.lineWidth = 4; c.setLineDash([8, 6]);
      c.beginPath(); c.moveTo(ball.x, ball.y); c.lineTo(ball.x + dx * 1.2, ball.y + dy * 1.2); c.stroke(); c.setLineDash([]);
    }
    c.shadowBlur = 0;
    c.fillStyle = '#ffffffaa'; c.font = '600 14px Outfit, sans-serif'; c.fillText(`Strokes ${strokes}/3`, 16, H - 16);
  }
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  cv.onpointerdown = e => { if (moving || over) return; const p = pt(e); aim = { x0: p.x, y0: p.y, x: p.x, y: p.y }; cv.setPointerCapture(e.pointerId); drawScene(); };
  cv.onpointermove = e => { if (!aim) return; const p = pt(e); aim.x = p.x; aim.y = p.y; drawScene(); };
  cv.onpointerup = () => {
    if (!aim) return;
    const dx = aim.x0 - aim.x, dy = aim.y0 - aim.y, d = Math.hypot(dx, dy); aim = null;
    if (d < 8) { drawScene(); return; }
    const p = Math.min(1, d / 160) * 15; ball.vx = dx / d * p; ball.vy = dy / d * p; strokes++; moving = true; Snd.sfx.putt();
    raf = requestAnimationFrame(step);
  };
  cv.onpointercancel = () => { aim = null; drawScene(); };
  function step() {
    for (let s = 0; s < 2; s++) {
      ball.x += ball.vx / 2; ball.y += ball.vy / 2;
      if (ball.x < 16 || ball.x > W - 16) { ball.vx *= -0.8; ball.x = Math.max(16, Math.min(W - 16, ball.x)); }
      if (ball.y < 16 || ball.y > H - 16) { ball.vy *= -0.8; ball.y = Math.max(16, Math.min(H - 16, ball.y)); }
      for (const w of walls) {
        if (ball.x > w.x - 8 && ball.x < w.x + w.w + 8 && ball.y > w.y - 8 && ball.y < w.y + w.h + 8) {
          const ox = Math.min(ball.x - (w.x - 8), w.x + w.w + 8 - ball.x), oy = Math.min(ball.y - (w.y - 8), w.y + w.h + 8 - ball.y);
          if (ox < oy) { ball.vx *= -0.8; ball.x += ball.x < w.x + w.w / 2 ? -ox : ox; } else { ball.vy *= -0.8; ball.y += ball.y < w.y + w.h / 2 ? -oy : oy; }
        }
      }
      const dc = Math.hypot(ball.x - cup.x, ball.y - cup.y), sp = Math.hypot(ball.vx, ball.vy);
      if (dc < 13 && sp < 11) { sunk(); return; }
      if (dc < 24 && sp < 6) { ball.vx += (cup.x - ball.x) * 0.02; ball.vy += (cup.y - ball.y) * 0.02; }
    }
    ball.vx *= 0.975; ball.vy *= 0.975;
    drawScene();
    if (Math.hypot(ball.vx, ball.vy) < 0.15) { moving = false; ball.vx = ball.vy = 0; if (strokes >= 3) { holeDone(P.miss, 'Out of strokes. I\'ll write a 7 on the card.'); return; } return; }
    raf = requestAnimationFrame(step);
  }
  function sunk() {
    moving = false; ball.vx = ball.vy = 0; Snd.sfx.cup();
    const hio = strokes === 1, mult = hio ? P.hio : P.holes[hole];
    G.coins(hio ? 30 : 12, innerWidth / 2, innerHeight / 2);
    holeDone(mult, hio ? 'HOLE IN ONE! Uff da!' : G.pick(['In the cup!', 'Nice putt, darling.', 'Sunk it!']));
  }
  async function holeDone(mult, line) {
    cancelAnimationFrame(raf); over = true;
    const win = Math.round(bet * mult); G.countTo($('pTot'), total, total + win, 500); total += win;
    G.mq(`${line} +${G.short(win)}`);
    await G.sleep(1200);
    hole++;
    if (hole >= 7) {
      G.event('mini', 1);
      $('pEnd').innerHTML = `<div class="big-amt">${fmt(total)}</div><p class="fsbadge">+5 free spins</p><button class="cta gold" id="pDone" type="button">Turn the lights back on</button>`;
      $('pDone').onclick = () => { G.closeModal(); resolve(total); };
      return;
    }
    over = false; setup(); drawScene();
  }
  setup(); drawScene();
});
})();

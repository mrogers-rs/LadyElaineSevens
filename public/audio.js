// Lady Elaine's 7s — sound effects, background music and Elaine's optional voice.
(() => {
'use strict';
let ac = null, master = null, sfxBus = null, musicBus = null, enabled = true, musicOn = true;
function audio() {
  if (!enabled) return null;
  try {
    if (!ac) {
      // iPhones mute web audio when the silent switch is on unless the page plays as media.
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
      musicBus = ac.createGain(); musicBus.gain.value = 0.22; musicBus.connect(master);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { return null; }
  return ac;
}
function tone(f, d = 0.15, type = 'triangle', v = 0.15, at = 0, slide = 0, bus) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(bus || sfxBus); o.start(t); o.stop(t + d + 0.02);
}
let noiseBuf = null;
function noise(d = 0.2, v = 0.2, f = 1200, at = 0, fTo = 0, bus, type = 'bandpass') {
  const a = audio(); if (!a) return;
  if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
  const t = a.currentTime + at, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseBuf; fl.type = type; fl.frequency.setValueAtTime(f, t); if (fTo) fl.frequency.exponentialRampToValueAtTime(fTo, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl).connect(g).connect(bus || sfxBus); s.start(t, Math.random()); s.stop(t + d + 0.02);
}
let shaper = null;
function dist(bus) {
  const a = audio(); if (!a) return null;
  if (!shaper) {
    shaper = a.createWaveShaper(); const c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * 9); }
    shaper.curve = c; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    const g = a.createGain(); g.gain.value = 0.32; shaper.connect(lp).connect(g).connect(bus || sfxBus);
  }
  return shaper;
}
function power(root, t, d, v = 0.5, bus) { // distorted power chord
  const a = audio(); const ws = dist(bus); if (!a || !ws) return;
  [1, 1.5, 2].forEach(m => { const o = a.createOscillator(), e = a.createGain(); o.type = 'sawtooth'; o.frequency.value = root * m; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(e).connect(ws); o.start(t); o.stop(t + d + 0.02); });
}
function riff() {
  const a = audio(); if (!a) return;
  const notes = [82.4, 82.4, 82.4, 98, 82.4, 82.4, 110, 98, 82.4, 82.4, 82.4, 123.5, 110, 98, 110, 82.4], step = 0.17;
  notes.forEach((n, i) => power(n, a.currentTime + i * step, step * 0.95, 0.35));
  for (let i = 0; i < 16; i++) { const d = i * step; noise(0.08, 0.35, 120, d, 0, null, 'lowpass'); if (i % 4 === 2) noise(0.12, 0.25, 1800, d); }
}

const sfx = {
  click: () => tone(660, 0.05, 'square', 0.05),
  spin: () => noise(0.5, 0.12, 400, 0, 2400),
  stop: r => { tone(140 - (r % 5) * 12, 0.12, 'sine', 0.3); noise(0.05, 0.15, 2500); },
  tick: () => tone(1200 + Math.random() * 300, 0.03, 'square', 0.03),
  win: () => [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.14, i * 0.08)),
  big: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'square', 0.08, i * 0.1)); [1046, 1318, 1568].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, 0.55 + i * 0.12)); },
  heart: () => { tone(60, 0.12, 'sine', 0.5); tone(55, 0.14, 'sine', 0.4, 0.16); },
  pop: () => tone(500, 0.12, 'sine', 0.2, 0, 900),
  coin: () => { tone(1568, 0.08, 'square', 0.04); tone(2093, 0.2, 'square', 0.04, 0.07); },
  glue: () => noise(0.12, 0.15, 700, 0, 300),
  bells: () => [784, 988, 1175, 1568, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, i * 0.11)),
  boom: () => { noise(0.4, 0.25, 300, 0, 80); tone(90, 0.4, 'sine', 0.3, 0, 40); },
  wind: () => { noise(1.4, 0.18, 600, 0, 1800); noise(1.2, 0.12, 2400, 0.2, 900); },
  brush: () => noise(0.35, 0.2, 3000, 0, 1200, null, 'highpass'),
  tag: () => { tone(1800, 0.05, 'square', 0.06); tone(2400, 0.1, 'square', 0.05, 0.06); tone(988, 0.4, 'triangle', 0.12, 0.12); },
  smash: () => { noise(0.25, 0.3, 900, 0, 200); power(82.4, (audio() || {}).currentTime || 0, 0.25, 0.3); },
  chomp: () => { noise(0.08, 0.3, 500); noise(0.08, 0.3, 400, 0.12); },
  putt: () => { tone(900, 0.05, 'square', 0.1); noise(0.05, 0.2, 3000); },
  cup: () => [523, 784, 1046, 1568].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, i * 0.07)),
  miss: () => tone(300, 0.4, 'triangle', 0.12, 0, 150),
  wrong: () => tone(180, 0.25, 'square', 0.08),
  right: () => { tone(880, 0.08, 'square', 0.07); tone(1320, 0.18, 'square', 0.07, 0.08); },
  scrub: () => noise(0.06, 0.06, 2500 + Math.random() * 1500),
  snore: () => { noise(0.9, 0.12, 220, 0, 140, null, 'lowpass'); tone(70, 0.8, 'sawtooth', 0.04, 0, 55); noise(0.5, 0.05, 1200, 0.95, 600); },
  bark: () => { const p = 0.9 + Math.random() * 0.25; tone(480 * p, 0.11, 'sawtooth', 0.11, 0, 260 * p); noise(0.09, 0.28, 850 * p, 0, 420); tone(300 * p, 0.08, 'square', 0.05, 0.02, 200); },
  whoosh: () => { noise(0.6, 0.2, 400, 0, 2600, null, 'bandpass'); },
  boing: () => { tone(220, 0.35, 'sine', 0.2, 0, 520); tone(330, 0.25, 'triangle', 0.08, 0.05, 660); },
  howl: () => { tone(420, 0.9, 'sawtooth', 0.06, 0, 640); tone(640, 0.5, 'triangle', 0.08, 0.5, 380); noise(0.3, 0.08, 900, 0, 600); },
  sparkle: () => [1568, 2093, 2637].forEach((f, i) => tone(f, 0.12, 'triangle', 0.06, i * 0.05)),
};

// ---------- background music: a tiny step sequencer ----------
const N = n => 440 * Math.pow(2, (n - 69) / 12);
const STYLES = {
  lounge: { bpm: 96, swing: 0.62, bars: [[48, 52, 55, 57], [45, 48, 52, 55], [50, 53, 57, 60], [43, 47, 50, 53]], chords: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]] },
  winter: { bpm: 100, swing: 0.6, bars: [[48, 52, 55, 57], [53, 57, 60, 62], [50, 53, 57, 60], [43, 47, 50, 55]], chords: [[60, 64, 67, 72], [65, 69, 72, 76], [62, 65, 69, 74], [55, 59, 62, 67]], bells: true },
  boogie: { bpm: 150, boogie: [48, 52, 55, 57, 58, 57, 55, 52], roots: [0, 0, 5, 0, 7, 5, 0, 0] },
  metal: { bpm: 168, metal: true },
  rock: { bpm: 132, rock: true },
};
let style = null, timer = null, nextT = 0, step = 0;
function schedule() {
  const a = audio(); if (!a || !style) return;
  const st = STYLES[style], spb = 60 / st.bpm, eighth = spb / 2;
  while (nextT < a.currentTime + 0.25) {
    const t = nextT, i = step, rt = Math.max(0, t - a.currentTime);
    if (st.bars) { // swing jazz: walking bass on quarters, hat, chord stabs
      const bar = Math.floor(i / 8) % 4, beat = i % 8;
      if (beat % 2 === 0) tone(N(st.bars[bar][beat / 2] - 12), spb * 0.9, 'triangle', 0.5, rt, 0, musicBus);
      noise(0.03, beat % 2 ? 0.05 : 0.08, 7000, rt, 0, musicBus, 'highpass');
      if (beat === 2 || beat === 6) st.chords[bar].forEach(n => tone(N(n), spb * 0.7, 'sine', 0.07, rt, 0, musicBus));
      if (st.bells && beat % 2 === 1) noise(0.05, 0.05, 9000, rt, 0, musicBus, 'highpass');
      nextT += beat % 2 === 0 ? eighth * 2 * st.swing : eighth * 2 * (1 - st.swing);
    } else if (st.boogie) {
      const bar = Math.floor(i / 8) % 8, root = st.roots[bar];
      tone(N(st.boogie[i % 8] + root - 12), eighth * 0.9, 'square', 0.18, rt, 0, musicBus);
      if (i % 2 === 0) noise(0.08, 0.4, 120, rt, 0, musicBus, 'lowpass');
      if (i % 4 === 2) noise(0.1, 0.2, 1800, rt, 0, musicBus);
      noise(0.02, 0.05, 8000, rt, 0, musicBus, 'highpass');
      nextT += eighth;
    } else if (st.metal || st.rock) {
      const bar = Math.floor(i / 8) % 4, prog = st.metal ? [40, 40, 43, 38] : [40, 45, 47, 45];
      const root = N(prog[bar]);
      power(root, t, eighth * (st.metal ? 0.6 : 0.9), st.metal ? 0.3 : 0.22, musicBus);
      noise(0.08, 0.45, 110, rt, 0, musicBus, 'lowpass');
      if (i % 4 === 2) noise(0.12, 0.3, 1800, rt, 0, musicBus);
      noise(0.02, 0.06, 8000, rt, 0, musicBus, 'highpass');
      nextT += eighth;
    }
    step++;
  }
}
const music = {
  play(s) {
    if (!musicOn || !enabled) { style = s; return; }
    const a = audio(); if (!a) return;
    if (style === s && timer) return;
    style = s; step = 0; nextT = a.currentTime + 0.1;
    clearInterval(timer); timer = setInterval(schedule, 60);
  },
  stop() { clearInterval(timer); timer = null; },
  set on(v) { musicOn = v; if (!v) this.stop(); else if (style) { const s = style; style = null; this.play(s); } },
  get on() { return musicOn; },
  duck(ms) { if (!musicBus || !ac) return; const t = ac.currentTime; musicBus.gain.cancelScheduledValues(t); musicBus.gain.setValueAtTime(0.04, t); musicBus.gain.linearRampToValueAtTime(0.22, t + ms / 1000); },
};

// ---------- Elaine's voice (the device's built-in speech, off by default) ----------
let voice = null;
function pickVoice() {
  const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  const pref = ['Samantha', 'Karen', 'Moira', 'Tessa', 'Victoria', 'Google US English', 'Microsoft Zira', 'Microsoft Aria', 'Fiona'];
  voice = pref.map(n => vs.find(v => v.name.includes(n))).find(Boolean) || vs.find(v => /en[-_]US/i.test(v.lang) && /female/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang)) || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text) {
  try {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\buff da\b/gi, 'oof dah'));
    if (voice) u.voice = voice; u.pitch = 1.12; u.rate = 1.02; u.volume = 0.9;
    speechSynthesis.speak(u);
  } catch (e) { }
}

// iOS only lets sound start from a completed tap: unlock on the first touchend/click and play a silent blip.
// The silent switch mutes web audio unless something on the page is playing as media. Inside another
// site's frame (the MikeroSoft Games launcher) audioSession has no effect, so also loop a silent clip.
let mediaKeep = null;
function silentWav() {
  const rate = 8000, n = rate / 2, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
function keepMedia() {
  if (!enabled) return;
  try {
    if (!mediaKeep) {
      mediaKeep = document.createElement('audio');
      mediaKeep.src = silentWav(); mediaKeep.loop = true; mediaKeep.preload = 'auto';
      mediaKeep.setAttribute('playsinline', ''); mediaKeep.setAttribute('x-webkit-airplay', 'deny'); mediaKeep.disableRemotePlayback = true;
    }
    if (mediaKeep.paused) { const pr = mediaKeep.play(); if (pr) pr.catch(() => { }); }
  } catch (e) { }
}
document.addEventListener('visibilitychange', () => {
  if (!mediaKeep) return;
  if (document.hidden) { mediaKeep.pause(); return; }
  keepMedia(); // may need a tap on iPhone: try again on the next one
  ['touchend', 'click'].forEach(ev => addEventListener(ev, keepMedia, { capture: true, once: true }));
});
let unlocked = false;
function unlock() {
  keepMedia();
  const a = audio(); if (!a) return;
  if (a.state !== 'running') a.resume();
  if (!unlocked) { try { const b = a.createBuffer(1, 1, 22050), src = a.createBufferSource(); src.buffer = b; src.connect(a.destination); src.start(0); } catch (e) { } }
  if (a.state === 'running') { unlocked = true; ['touchend', 'click', 'keydown'].forEach(ev => removeEventListener(ev, unlock, true)); }
}
['touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, unlock, true));
document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && ac.state !== 'running') { unlocked = false; ['touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, unlock, true)); } });

window.Snd = { audio, tone, noise, riff, sfx, music, speak, set enabled(v) { enabled = v; if (!v) { music.stop(); if (mediaKeep) mediaKeep.pause(); } else keepMedia(); }, get enabled() { return enabled; } };
})();

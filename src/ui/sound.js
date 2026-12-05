// 사운드 단일 토큰 — 동시 BGM 1개(R-9).
let ctx = null;
let bgm = null;
const TOKENS = { hit: [220, 0.03], skill: [440, 0.05], win: [660, 0.12], lose: [130, 0.2], tap: [520, 0.02] };

function ac() {
  if (ctx) return ctx;
  if (typeof window === 'undefined' || !(window.AudioContext || window.webkitAudioContext)) return null;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

export function play(token) {
  const a = ac();
  if (!a) return;
  const t = TOKENS[token] || TOKENS.tap;
  const o = a.createOscillator();
  const g = a.createGain();
  o.frequency.value = t[0];
  o.type = token === 'lose' ? 'triangle' : 'sine';
  g.gain.value = 0.035;
  o.connect(g); g.connect(a.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t[1]);
  o.stop(a.currentTime + t[1] + 0.02);
}

export function setBgm(id) {
  if (bgm === id) return;
  bgm = id;
}

export function stopAll() { bgm = null; }

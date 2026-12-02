// مؤثرات صوتية مولّدة (بدون ملفات) عبر Web Audio
let ctx = null;
let enabled = true;
export function setSfxEnabled(v) { enabled = !!v; }

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.18) {
  const a = ac();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, a.currentTime + start);
  g.gain.setValueAtTime(0.0001, a.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, a.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + start);
  o.stop(a.currentTime + start + dur + 0.05);
}

export const sfx = {
  tap() { if (enabled) tone(660, 0, 0.07, 'triangle', 0.08); },
  good() {
    if (!enabled) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.22, 'triangle', 0.16));
  },
  bad() {
    if (!enabled) return;
    tone(330, 0, 0.18, 'sine', 0.12);
    tone(262, 0.16, 0.28, 'sine', 0.12);
  },
  win() {
    if (!enabled) return;
    [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.15));
  },
  pop() { if (enabled) tone(880, 0, 0.09, 'sine', 0.12); },
  start() {
    if (!enabled) return;
    tone(740, 0, 0.12, 'sine', 0.15); tone(988, 0.12, 0.18, 'sine', 0.15);
  },
};

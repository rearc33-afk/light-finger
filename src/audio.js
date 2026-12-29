// Synthesised sound: no audio files to download.
import { clamp } from './util.js';
let ac, master, mus, nbuf, vol = 0.7, mvol = 0.5, mode = 'off', step = 0, nextT = 0;
export function initAudio() {
  if (ac) { ac.resume?.(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination); master = ac.createGain(); master.connect(comp); mus = ac.createGain(); mus.connect(comp);
  nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setVolume(vol, mvol);
}
export function setVolume(v, m) { vol = v; mvol = m; if (ac) { master.gain.value = v; mus.gain.value = v * m * 0.5; } }
export function setMusic(m) { if (mode !== m) { mode = m; step = 0; } }
const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function tone(f, d, { type = 'sine', v = 0.2, to, at = 0, a = 0.005, out } = {}) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, a, v, d); o.connect(g).connect(out || master); o.start(t); o.stop(t + d + a + 0.05); }
function hiss(d, { f = 1200, q = 0.7, v = 0.3, type = 'lowpass', to, at = 0, out } = {}) { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; env(g, t, 0.003, v, d); s.connect(b).connect(g).connect(out || master); s.start(t, Math.random()); s.stop(t + d + 0.05); }
const S = {
  step: (v) => hiss(0.07, { f: 420, v: 0.16 * v }), shot: (v) => { hiss(0.22, { f: 5200, to: 300, v: 0.75 * v }); tone(150, 0.16, { to: 42, v: 0.6 * v }); }, zap: (v) => { for (let i = 0; i < 9; i++) tone(140 + Math.random() * 900, 0.06, { type: 'sawtooth', v: 0.09 * v, at: i * 0.05 }); }, boom: (v) => { hiss(0.8, { f: 2600, to: 80, v: 0.95 * v }); tone(80, 0.7, { to: 26, v: 0.8 * v }); }, silent: (v) => { hiss(0.09, { f: 2400, to: 500, v: 0.28 * v }); tone(240, 0.05, { to: 90, v: 0.14 * v }); },
  click: (v) => tone(1700, 0.03, { type: 'square', v: 0.05 * v }), reload: (v) => { hiss(0.05, { f: 2600, v: 0.2 * v, type: 'bandpass' }); hiss(0.06, { f: 1700, v: 0.24 * v, type: 'bandpass', at: 0.28 }); }, grab: (v) => { hiss(0.1, { f: 1800, v: 0.14 * v, type: 'bandpass' }); tone(620, 0.09, { type: 'triangle', v: 0.1 * v, to: 980 }); },
  cash: (v) => { tone(1180, 0.12, { type: 'triangle', v: 0.14 * v }); tone(1760, 0.24, { type: 'triangle', v: 0.14 * v, at: 0.07 }); }, bag: (v) => hiss(0.18, { f: 520, v: 0.4 * v }), door: (v) => { hiss(0.16, { f: 700, v: 0.18 * v }); tone(110, 0.1, { v: 0.14 * v, to: 70 }); }, pick: (v) => tone(2100 + Math.random() * 900, 0.025, { type: 'square', v: 0.035 * v }), unlock: (v) => { tone(700, 0.05, { type: 'square', v: 0.07 * v }); tone(1050, 0.08, { type: 'square', v: 0.07 * v, at: 0.06 }); },
  glass: (v) => { hiss(0.35, { f: 5200, v: 0.5 * v, type: 'highpass' }); for (let i = 0; i < 6; i++) tone(2400 + Math.random() * 3500, 0.12, { v: 0.05 * v, at: Math.random() * 0.25 }); }, hit: (v) => { hiss(0.06, { f: 900, v: 0.35 * v }); tone(130, 0.08, { v: 0.3 * v, to: 60 }); }, mark: (v) => tone(1900, 0.035, { type: 'triangle', v: 0.12 * v }), hurt: (v) => { hiss(0.12, { f: 500, v: 0.5 * v }); tone(90, 0.16, { v: 0.4 * v, to: 45 }); },
  notice: (v) => { tone(520, 0.09, { type: 'triangle', v: 0.16 * v }); tone(780, 0.16, { type: 'triangle', v: 0.16 * v, at: 0.09 }); }, strike: (v) => { tone(330, 0.16, { type: 'square', v: 0.1 * v }); tone(247, 0.3, { type: 'square', v: 0.1 * v, at: 0.14 }); }, radio: (v) => { for (let i = 0; i < 3; i++) tone(1250, 0.07, { type: 'square', v: 0.06 * v, at: i * 0.13 }); hiss(0.2, { f: 1800, type: 'bandpass', v: 0.08 * v, at: 0.4 }); },
  coin: (v) => { for (let i = 0; i < 4; i++) tone(3000 + i * 350, 0.09, { type: 'triangle', v: 0.13 * v, at: i * 0.08 }); }, smoke: (v) => hiss(1.1, { f: 1500, to: 300, v: 0.3 * v }), power: (v) => tone(210, 0.7, { type: 'sawtooth', v: 0.14 * v, to: 28 }), mask: (v) => { hiss(0.2, { f: 700, v: 0.25 * v }); tone(98, 0.6, { type: 'sawtooth', v: 0.09 * v, to: 49 }); }, scream: (v) => tone(760, 0.4, { type: 'sawtooth', v: 0.06 * v, to: 980 }), siren: (v) => { for (let i = 0; i < 3; i++) { tone(620, 0.45, { type: 'triangle', v: 0.1 * v, to: 930, at: i * 0.9 }); tone(930, 0.45, { type: 'triangle', v: 0.1 * v, to: 620, at: i * 0.9 + 0.45 }); } },
  bell: (v) => { for (let i = 0; i < 9; i++) tone(1480, 0.1, { type: 'square', v: 0.07 * v, at: i * 0.12 }); }, win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, { type: 'triangle', v: 0.16, at: i * 0.11 })), lose: () => [330, 277, 220].forEach((f, i) => tone(f, 0.5, { type: 'triangle', v: 0.18, at: i * 0.2 })), ui: () => tone(880, 0.03, { type: 'triangle', v: 0.06 }), print: (v) => hiss(0.045, { f: 3200, type: 'bandpass', v: 0.12 * v }),
};
export function sfx(name, v = 1) { if (ac && ac.state === 'running' && v > 0.02 && S[name]) S[name](v); }
export const sfxAt = (name, from, at, range = 18) => sfx(name, clamp(1 - Math.hypot(from.x - at.x, from.z - at.z) / range, 0, 1) ** 1.4);
// A small sequencer; the pattern gets busier as things go wrong.
const BASS = [41.2, 0, 0, 41.2, 0, 0, 49, 0, 36.7, 0, 0, 36.7, 0, 55, 0, 0];
export function musicTick() {
  if (!ac || mode === 'off' || mvol === 0 || ac.state !== 'running') return; if (nextT < ac.currentTime - 0.5) nextT = ac.currentTime;
  const loud = mode === 'loud', bpm = loud ? 138 : mode === 'tense' ? 104 : 92;
  while (nextT < ac.currentTime + 0.15) {
    const at = nextT - ac.currentTime, i = step % 16, o = { out: mus, at }, b = BASS[i];
    if (b) tone(b * (step % 64 > 47 ? 1.189 : 1), loud ? 0.18 : 0.34, { ...o, type: 'sawtooth', v: loud ? 0.3 : 0.17 }), tone(b * 2, 0.2, { ...o, v: 0.2 });
    if (mode !== 'menu' && i % 4 === 2) hiss(0.03, { ...o, f: 7000, type: 'highpass', v: 0.1 }); if (loud ? i % 4 === 0 : i % 8 === 0) tone(110, 0.14, { ...o, v: loud ? 0.55 : 0.25, to: 38 }); if (loud && i % 8 === 4) hiss(0.13, { ...o, f: 1900, type: 'bandpass', v: 0.4 });
    if ((mode === 'tense' || loud) && [0, 3, 6, 10].includes(i)) tone([330, 392, 311, 294][Math.floor(step / 16) % 4], 0.12, { ...o, type: 'square', v: 0.035 }); if (mode === 'menu' && [2, 7, 11].includes(i)) tone([247, 294, 220, 330][Math.floor(step / 16) % 4], 0.5, { ...o, type: 'triangle', v: 0.08 });
    step++; nextT += 15 / bpm;
  }
}

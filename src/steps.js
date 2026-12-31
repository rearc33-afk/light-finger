// The quiet jobs: code notes, alarm panel, wires, computers and wiping the tapes. Each has a small game played with one button.
// Steps are ordinary things on the map (map.inter). A door or safe with `needs` stays shut until those are done, unless the job went loud.
import { sfx } from './audio.js';

export const STEP = {
  note: { act: 'Read the note', time: 0.5 }, panel: { act: 'Type in the alarm code', time: 0.3, game: 'code' }, wires: { act: 'Cut the alarm wires', time: 0.8, game: 'wires' },
  pc: { act: 'Hack the ', time: 0.8, game: 'hack' }, wipe: { act: 'Wipe the recordings', time: 7 },
};
const LEFT = { note: 'Find both halves of the alarm code first', panel: 'The alarm is still on. Turn it off at the panel in Security', wires: 'The backup alarm is live. Cut its wires first', pc: 'It is locked by a computer. Hack that first' };
export const missing = (map, it) => (it.needs || []).map((i) => map.inter[i]).find((s) => !s.taken) || null;
// Why this can't be used yet, or ''.
export function blocked(g, it) {
  if (g.alarm) return ''; const m = missing(g.map, it); if (m) return m.type === 'note' ? `${LEFT.note} (${it.needs.filter((i) => g.map.inter[i].taken).length} of ${it.needs.length})` : LEFT[m.type];
  return it.type === 'wipe' && g.take() < g.map.quota ? 'Do this last, once you have enough loot' : '';
}
const NAMES = ['Red', 'Blue', 'Green', 'Yellow', 'White'], COLS = ['#ff5a4a', '#4aa8ff', '#5fe08a', '#ffe04a', '#f1f3f0'], hex = () => Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0'), any = (n) => Math.floor(Math.random() * n);
const roll = (d) => { const s = new Set(); while (s.size < 20) s.add(hex()); d.grid = [...s]; d.want = d.grid[(d.cur + 5 + any(12)) % 20]; };
export function start(g, it) {
  const lv = g.diff.id, kind = STEP[it.type].game, d = { it, kind, i: 0, t: 0, cur: 0, bad: 0 };
  if (kind === 'code') { d.code = g.map.code; d.n = 4; d.typed = []; d.pace = 0.52 - lv * 0.05; }
  if (kind === 'hack') { d.n = 4 + Math.ceil(lv / 2) + (it.hard ? 1 : 0); d.trace = 0; d.pace = 0.36 - lv * 0.03; roll(d); }
  if (kind === 'wires') { d.n = 3 + Math.min(2, Math.ceil(lv / 2)); d.pace = 0.62 - lv * 0.05; d.show = 0.4; d.seq = NAMES.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, d.n); d.cut = []; }
  return d;
}
// Moves the marker along. Returns 'fail' when a trace finishes.
export function tick(g, d, dt) {
  d.t += dt; d.bad = Math.max(0, d.bad - dt); if (d.kind === 'wires' && d.show < d.n + 0.6) { d.show += dt / 0.85; d.t = 0; return; }
  if (d.t >= d.pace) { d.t -= d.pace; const len = d.kind === 'code' ? 10 : d.kind === 'hack' ? 20 : 5; do d.cur = (d.cur + 1) % len; while (d.kind === 'wires' && d.cut.includes(d.cur)); }
  if (d.kind === 'hack' && (d.trace += dt / (48 - g.diff.id * 5)) >= 1) return 'fail';
}
// The button. Returns 'done', 'fail' or nothing.
export function press(d) {
  if (d.kind === 'code') { d.typed.push(d.cur); sfx('click'); if (d.typed.length < d.n) return; if (d.typed.join('') === d.code) return 'done'; return 'fail'; }
  if (d.kind === 'hack') { if (d.grid[d.cur] === d.want) { sfx('unlock'); if (++d.i >= d.n) return 'done'; d.pace *= 0.95; roll(d); } else { sfx('strike', 0.6); d.bad = 0.4; d.trace += 0.14; } return; }
  if (d.show < d.n + 0.6) return; if (d.seq[d.i] !== d.cur) return 'fail'; sfx('unlock'); d.cut.push(d.cur); if (++d.i >= d.n) return 'done'; do d.cur = (d.cur + 1) % 5; while (d.cut.includes(d.cur)); d.t = 0;
}
export function view(d, key) {
  const foot = (t) => `<div>${t} Move to stop.</div>`, K = `<b>${key}</b>`;
  if (d.kind === 'code') return `<h3>Alarm panel</h3><div class="mg code">${[0, 1, 2, 3].map((i) => `<i class="${i === d.typed.length ? 'on' : ''}">${i < d.typed.length ? d.typed[i] : i === d.typed.length ? d.cur : ''}</i>`).join('')}</div><p>From your notes: <b>${d.code}</b></p>${foot(`Press ${K} when the right digit shows.`)}`;
  if (d.kind === 'hack') return `<h3>Find ${d.want}</h3><div class="mg hack ${d.bad ? 'bad' : ''}">${d.grid.map((x, i) => `<i class="${i === d.cur ? 'on' : ''}">${x}</i>`).join('')}</div><p>Match ${d.i + 1} of ${d.n}</p><div class="trace"><i style="width:${Math.min(100, d.trace * 100)}%"></i></div><p>Trace. Don't let it fill up.</p>${foot(`Press ${K} when the marker is on ${d.want}.`)}`;
  const s = Math.floor(d.show), on = d.show >= d.n + 0.6, lit = !on && d.show % 1 < 0.75 ? d.seq[s] : -1;
  return `<h3>${on ? `Cut wire ${d.i + 1} of ${d.n}` : 'Remember the order'}</h3><div class="mg wires">${NAMES.map((n, i) => `<i class="${on && i === d.cur ? 'on' : ''} ${d.cut.includes(i) ? 'cut' : ''} ${lit === i ? 'lit' : ''}" style="--w:${COLS[i]}"><b></b>${n}</i>`).join('')}</div>${foot(on ? `Press ${K} when the marker is on the right wire.` : 'Watch which wires light up.')}`;
}

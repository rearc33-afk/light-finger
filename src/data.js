// All tunable game content: weapons, mods, gadgets, skills, difficulties, save file.
export const WEAPONS = {
  pricecheck: { name: 'Price Check', slot: 'side', shape: 'pistol', blurb: 'Quiet .22. Weak, but nobody two aisles over will hear it.', dmg: 36, rpm: 330, mag: 12, res: 48, spread: 0.010, kick: 0.016, reload: 1.35, silent: true, price: 0 },
  nightshift: { name: 'Night Shift', slot: 'side', shape: 'dart', blurb: 'Tranquilizer pistol. Sleeping guards miss no radio checks.', dmg: 0, dart: true, rpm: 60, mag: 1, res: 5, spread: 0.004, kick: 0.012, reload: 1.7, silent: true, price: 7500 },
  finalnotice: { name: 'Final Notice', slot: 'side', shape: 'revolver', blurb: 'Six very loud reminders.', dmg: 88, rpm: 130, mag: 6, res: 30, spread: 0.008, kick: 0.06, reload: 2.2, price: 9000 },
  expresslane: { name: 'Express Lane', slot: 'main', shape: 'smg', blurb: 'Ten items or fewer. Thirty rounds or more.', dmg: 23, rpm: 820, mag: 30, res: 150, spread: 0.028, kick: 0.014, reload: 1.8, auto: true, price: 0 },
  doorbuster: { name: 'Door Buster', slot: 'main', shape: 'shotgun', blurb: 'Clears the entrance on sale day.', dmg: 15, pellets: 9, rpm: 85, mag: 6, res: 30, spread: 0.065, kick: 0.07, reload: 2.6, price: 14000 },
  overtime: { name: 'Overtime', slot: 'main', shape: 'carbine', blurb: 'Dependable carbine for jobs that run long.', dmg: 34, rpm: 600, mag: 30, res: 120, spread: 0.016, kick: 0.02, reload: 2.1, auto: true, price: 22000 },
  layaway: { name: 'Layaway', slot: 'main', shape: 'marksman', blurb: 'One payment now, from very far away.', dmg: 105, rpm: 110, mag: 8, res: 40, spread: 0.004, kick: 0.055, reload: 2.4, price: 30000 },
};
export const MODS = {
  muzzle: { label: 'Muzzle', opts: { none: { name: 'Bare', price: 0 }, suppressor: { name: 'Suppressor', price: 3000, note: 'Silent shots, 10% less damage' }, comp: { name: 'Compensator', price: 2500, note: '35% less recoil' } } },
  mag: { label: 'Magazine', opts: { none: { name: 'Standard', price: 0 }, ext: { name: 'Extended', price: 2500, note: '50% more rounds, 15% slower reload' }, quick: { name: 'Quick-pull', price: 2500, note: '30% faster reload' } } },
  rail: { label: 'Rail', opts: { none: { name: 'Empty', price: 0 }, laser: { name: 'Laser', price: 2000, note: '40% tighter hip fire' }, optic: { name: 'Optic', price: 3500, note: 'Closer zoom and steadier aim' } } },
};
export const FINISHES = { stock: ['Stock', 0x4a4e5c], clearance: ['Clearance', 0xe8c81e], barcode: ['Barcode', 0xdfe3e6], mint: ['Mint', 0x58c9a0], plum: ['Plum', 0x7a4a9e], rust: ['Rust', 0xb0522d] };
export const GADGETS = {
  change: { name: 'Loose Change', n: 5, blurb: 'Toss coins. Guards go and look where they land.', price: 0 },
  jammer: { name: 'Dead Zone', n: 2, blurb: 'Blinds every camera for 12 seconds.', price: 5000 },
  smoke: { name: 'Fog Machine', n: 2, blurb: 'Smoke that blocks sight for 10 seconds.', price: 6000 },
  medkit: { name: 'First Aid Aisle', n: 2, blurb: 'Restores 60 health to you and anyone close by.', price: 6000 },
};
export const MASKS = [0xf2c230, 0x5fd0a5, 0xff6b5a, 0x8d7bff, 0xf1f3f0, 0xff9ad1];

export const TREE = [
  { id: 'ghost', name: 'Ghost', tag: 'Never there', col: '#7fd6ff', nodes: [
    { id: 'softsoles', name: 'Soft Soles', cost: 1, text: 'Footsteps carry half as far. Crouch-walk 25% faster.' },
    { id: 'lowprofile', name: 'Low Profile', cost: 1, text: 'Noticed 30% slower while crouched.' },
    { id: 'sixthsense', name: 'Sixth Sense', cost: 1, text: 'See guards within 12 m through walls.' },
    { id: 'smoothvoice', name: 'Radio Voice', cost: 2, text: 'Answer guard radios 60% faster, plus one extra radio per job.' },
    { id: 'vanish', name: 'Dead Air', cost: 3, text: 'Guards and callers need twice as long to raise the alarm.' }] },
  { id: 'grifter', name: 'Grifter', tag: 'Just browsing', col: '#ffe04a', nodes: [
    { id: 'regular', name: 'Regular Customer', cost: 1, text: 'Staff-only areas draw attention 40% slower while unmasked.' },
    { id: 'quickhands', name: 'Quick Hands', cost: 1, text: 'Pocket items and empty tills twice as fast.' },
    { id: 'smoothtalk', name: 'Smooth Talker', cost: 1, text: 'Getting caught unmasked adds 35% less suspicion.' },
    { id: 'pockets', name: 'Deep Pockets', cost: 2, text: 'Pocketed loot is worth 25% more.' },
    { id: 'insider', name: 'Inside Man', cost: 3, text: 'Start every job with the staff keycard.' }] },
  { id: 'locksmith', name: 'Locksmith', tag: 'Any door', col: '#7cf2b0', nodes: [
    { id: 'picks', name: 'Better Picks', cost: 1, text: 'Pick locks 45% faster.' },
    { id: 'glass', name: 'Glass Cutter', cost: 1, text: 'Cut display cases twice as fast.' },
    { id: 'safeear', name: 'Trained Ear', cost: 1, text: 'Safe dials have a 60% wider sweet spot.' },
    { id: 'strongback', name: 'Strong Back', cost: 2, text: 'Bags slow you half as much.' },
    { id: 'master', name: 'Master Key', cost: 3, text: 'Pick card doors without a card. Safes need one less number.' }] },
  { id: 'enforcer', name: 'Enforcer', tag: 'Plan B', col: '#ff8a6b', nodes: [
    { id: 'plates', name: 'Plate Carrier', cost: 1, text: '+40 armor.' },
    { id: 'fastmags', name: 'Fast Mags', cost: 1, text: 'Reload 30% faster.' },
    { id: 'steady', name: 'Steady Hands', cost: 1, text: '30% less recoil and spread.' },
    { id: 'secondwind', name: 'Second Wind', cost: 2, text: 'Health slowly recovers up to half.' },
    { id: 'lastcall', name: 'Last Call', cost: 3, text: 'Once per job, get back up on your own with 50 health.' }] },
];
export const NODE = {}; TREE.forEach((b) => b.nodes.forEach((n, i) => { NODE[n.id] = { ...n, b, i }; }));
// Tier layout: node 0, then 1 and 2 side by side, then 3, then 4.
export const canLearn = (id, has) => { const { b, i } = NODE[id], h = (k) => has.includes(b.nodes[k].id); return i === 0 || (i < 3 && h(0)) || (i === 3 && (h(1) || h(2))) || (i === 4 && h(3)); };

export const DIFFS = [
  { id: 0, name: 'Quiet Tuesday', detect: 0.65, guards: 0, radios: 5, pay: 1, police: 50, cops: 4, aim: 0.6, call: 5 },
  { id: 1, name: 'Payday Friday', detect: 1, guards: 0, radios: 4, pay: 1.35, police: 40, cops: 6, aim: 0.85, call: 4 },
  { id: 2, name: 'Holiday Rush', detect: 1.3, guards: 1, radios: 3, pay: 1.8, police: 30, cops: 8, aim: 1.05, call: 3.2 },
  { id: 3, name: 'Black Friday', detect: 1.65, guards: 2, radios: 2, pay: 2.6, police: 22, cops: 10, aim: 1.3, call: 2.5 },
];

export const KEYS = { fwd: ['Move forward', 'KeyW'], back: ['Move back', 'KeyS'], left: ['Move left', 'KeyA'], right: ['Move right', 'KeyD'], sprint: ['Sprint', 'ShiftLeft'], crouch: ['Crouch', 'KeyC'], jump: ['Jump', 'Space'], use: ['Interact', 'KeyF'], mask: ['Put on mask', 'KeyG'], drop: ['Throw bag', 'KeyQ'], gadget: ['Use gadget', 'KeyE'], melee: ['Takedown', 'KeyV'], shout: ['Shout', 'KeyX'], reload: ['Reload', 'KeyR'], swap: ['Swap weapon', 'Digit1'] };
export const OPT_DEF = { sens: 1, fov: 78, quality: 'medium', scale: 1, volume: 0.7, music: 0.5, invert: false, crouchToggle: true, bob: true, fps: false, cross: '#ffe04a', hud: 1, contrast: false, keys: {} };

const SAVE = 'lightfinger.save.v1';
const fresh = () => ({ name: 'Rookie', mask: 0, cash: 3000, xp: 0, level: 1, skills: [], owned: ['pricecheck', 'expresslane', 'g:change'], side: 'pricecheck', main: 'expresslane', gadget: 'change', mods: {}, best: {}, jobs: 0, opts: { ...OPT_DEF }, net: { url: '', key: '' } });
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
function clean(raw) { // Accepts anything (old saves, hand-edited codes) and returns a valid profile.
  const d = fresh(), s = { ...d, ...obj(raw) }, num = (v, f) => (Number.isFinite(+v) ? Math.max(0, +v) : f);
  s.name = String(s.name).slice(0, 14) || d.name;
  s.cash = num(s.cash, 0); s.xp = num(s.xp, 0); s.level = Math.max(1, Math.min(40, Math.floor(num(s.level, 1)))); s.mask = Math.floor(num(s.mask, 0)) % MASKS.length;
  s.skills = [...new Set(Array.isArray(s.skills) ? s.skills : [])].filter((k) => Object.hasOwn(NODE, k));
  s.owned = [...new Set([...d.owned, ...(Array.isArray(s.owned) ? s.owned.map(String) : [])])];
  if (!Object.hasOwn(WEAPONS, s.side) || WEAPONS[s.side].slot !== 'side') s.side = d.side;
  if (!Object.hasOwn(WEAPONS, s.main) || WEAPONS[s.main].slot !== 'main') s.main = d.main;
  if (!Object.hasOwn(GADGETS, s.gadget)) s.gadget = d.gadget;
  s.mods = obj(s.mods); s.best = obj(s.best); s.net = { ...d.net, ...obj(s.net) };
  s.opts = { ...OPT_DEF, ...obj(s.opts) }; s.opts.keys = obj(s.opts.keys);
  return s;
}
export function load() { try { return clean(JSON.parse(localStorage.getItem(SAVE))); } catch { return fresh(); } }
export function save(p) { try { localStorage.setItem(SAVE, JSON.stringify(p)); } catch { /* private mode: play on without saving */ } }
export const exportCode = (p) => btoa(unescape(encodeURIComponent(JSON.stringify({ ...p, net: undefined, opts: undefined }))));
export const importCode = (c, cur) => clean({ ...JSON.parse(decodeURIComponent(escape(atob(c.trim())))), net: cur.net, opts: cur.opts });
export const xpNeed = (l) => 250 + l * 150;
export const spent = (p) => p.skills.reduce((a, s) => a + NODE[s].cost, 0);
export const points = (p) => p.level - spent(p);
export function addXp(p, x) { p.xp += Math.round(x); let up = 0; while (p.level < 40 && p.xp >= xpNeed(p.level)) { p.xp -= xpNeed(p.level); p.level++; up++; } return up; }
export const modsOf = (p, id) => ({ muzzle: 'none', mag: 'none', rail: 'none', finish: 'stock', ...obj(p.mods[id]) });
// Final weapon numbers after mods and skills.
export function weaponStats(id, m, skills = []) {
  const w = { id, pellets: 1, ...WEAPONS[id] };
  if (m.muzzle === 'suppressor' && !w.silent) { w.silent = true; w.dmg *= 0.9; }
  if (m.muzzle === 'comp') w.kick *= 0.65;
  if (m.mag === 'ext') { w.mag = Math.ceil(w.mag * 1.5); w.reload *= 1.15; }
  if (m.mag === 'quick') w.reload *= 0.7;
  if (m.rail === 'laser') w.spread *= 0.6;
  w.zoom = m.rail === 'optic' ? (w.shape === 'marksman' ? 3.2 : 1.9) : (w.shape === 'marksman' ? 1.8 : 1.3);
  if (skills.includes('steady')) { w.kick *= 0.7; w.spread *= 0.7; }
  if (skills.includes('fastmags')) w.reload *= 0.7;
  return w;
}

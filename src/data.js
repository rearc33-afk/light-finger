// All tunable game content: weapons, mods, gadgets, skills, difficulties, save file.
export const WEAPONS = {
  pricecheck: { name: 'Price Check', slot: 'side', shape: 'pistol', blurb: 'Quiet .22. Weak, but nobody two aisles over will hear it.', dmg: 36, rpm: 330, mag: 12, res: 48, spread: 0.010, kick: 0.016, reload: 1.35, silent: true, price: 0 },
  nightshift: { name: 'Night Shift', slot: 'side', shape: 'dart', blurb: 'Tranquilizer pistol. Sleeping guards miss no radio checks.', dmg: 0, dart: true, rpm: 60, mag: 1, res: 5, spread: 0.004, kick: 0.012, reload: 1.7, silent: true, price: 7500 },
  finalnotice: { name: 'Final Notice', slot: 'side', shape: 'revolver', blurb: 'Six very loud reminders.', dmg: 88, rpm: 130, mag: 6, res: 30, spread: 0.008, kick: 0.06, reload: 2.2, price: 9000 },
  expresslane: { name: 'Express Lane', slot: 'main', shape: 'smg', blurb: 'Ten items or fewer. Thirty rounds or more.', dmg: 23, rpm: 820, mag: 30, res: 150, spread: 0.028, kick: 0.014, reload: 1.8, auto: true, price: 0 },
  doorbuster: { name: 'Door Buster', slot: 'main', shape: 'shotgun', blurb: 'Clears the entrance on sale day.', dmg: 15, pellets: 9, rpm: 85, mag: 6, res: 30, spread: 0.065, kick: 0.07, reload: 2.6, price: 14000 },
  overtime: { name: 'Overtime', slot: 'main', shape: 'carbine', blurb: 'Dependable carbine for jobs that run long.', dmg: 34, rpm: 600, mag: 30, res: 120, spread: 0.016, kick: 0.02, reload: 2.1, auto: true, price: 22000 },
  layaway: { name: 'Layaway', slot: 'main', shape: 'marksman', blurb: 'One payment now, from very far away.', dmg: 105, rpm: 110, mag: 8, res: 40, spread: 0.004, kick: 0.055, reload: 2.4, price: 30000 },
  selfcheckout: { name: 'Self Checkout', slot: 'side', shape: 'pistol', blurb: 'Fully automatic pistol. Unexpected item in the bagging area.', dmg: 21, rpm: 920, mag: 20, res: 100, spread: 0.022, kick: 0.018, reload: 1.5, auto: true, price: 18000, lvl: 8 },
  nightstock: { name: 'Night Stock', slot: 'main', shape: 'smg', blurb: 'Quiet submachine gun for the shift nobody sees.', dmg: 27, rpm: 660, mag: 25, res: 125, spread: 0.02, kick: 0.012, reload: 1.9, auto: true, silent: true, price: 38000, lvl: 14 },
  doubledeal: { name: 'Double Deal', slot: 'main', shape: 'shotgun', blurb: 'Two barrels for the price of one.', dmg: 19, pellets: 13, rpm: 220, mag: 2, res: 36, spread: 0.075, kick: 0.09, reload: 1.8, price: 52000, lvl: 20 },
  bulkbuy: { name: 'Bulk Buy', slot: 'main', shape: 'lmg', blurb: 'A hundred rounds. Members only.', dmg: 33, rpm: 680, mag: 100, res: 200, spread: 0.028, kick: 0.017, reload: 4.4, auto: true, price: 110000, lvl: 32 },
  overstock: { name: 'Overstock', slot: 'main', shape: 'carbine', blurb: 'Battle rifle. Heavy, slow, final.', dmg: 60, rpm: 430, mag: 20, res: 100, spread: 0.011, kick: 0.032, reload: 2.4, auto: true, price: 190000, lvl: 45 },
  finalsale: { name: 'Final Sale', slot: 'main', shape: 'marksman', blurb: 'Goes through heavies. All sales final.', dmg: 320, rpm: 45, mag: 5, res: 20, spread: 0.002, kick: 0.09, reload: 3.2, price: 450000, lvl: 60 },
  goldcard: { name: 'Gold Card', slot: 'side', shape: 'revolver', blurb: 'Eight rounds of premium membership.', dmg: 150, rpm: 170, mag: 8, res: 48, spread: 0.006, kick: 0.055, reload: 2, price: 500000, rebirth: 1 },
  blackcard: { name: 'Black Card', slot: 'main', shape: 'carbine', blurb: 'No limit.', dmg: 50, rpm: 800, mag: 40, res: 200, spread: 0.01, kick: 0.015, reload: 1.8, auto: true, price: 2000000, rebirth: 3 },
  baton: { name: 'Baton', slot: 'melee', shape: 'baton', blurb: 'Folds up small. Opens up fast.', dmg: 45, rpm: 85, price: 0 },
  boxcutter: { name: 'Box Cutter', slot: 'melee', shape: 'knife', blurb: 'Weak but very quick.', dmg: 34, rpm: 150, price: 6000 },
  crowbar: { name: 'Crowbar', slot: 'melee', shape: 'crowbar', blurb: 'Slow. Two hits drop most people, even head on.', dmg: 95, rpm: 60, price: 20000, lvl: 12 },
};
for (const w of Object.values(WEAPONS)) if (w.slot === 'melee') Object.assign(w, { melee: true, mag: 1, res: 0, spread: 0, kick: 0, reload: 1, silent: true });
export const MODS = {
  muzzle: { label: 'Muzzle', opts: { none: { name: 'Bare', price: 0 }, suppressor: { name: 'Suppressor', price: 3000, note: 'Silent shots, 10% less damage' }, comp: { name: 'Compensator', price: 2500, note: '35% less recoil' } } },
  mag: { label: 'Magazine', opts: { none: { name: 'Standard', price: 0 }, ext: { name: 'Extended', price: 2500, note: '50% more rounds, 15% slower reload' }, quick: { name: 'Quick-pull', price: 2500, note: '30% faster reload' } } },
  rail: { label: 'Rail', opts: { none: { name: 'Empty', price: 0 }, laser: { name: 'Laser', price: 2000, note: '40% tighter hip fire' }, optic: { name: 'Optic', price: 3500, note: 'Closer zoom' } } },
};
export const FINISHES = { stock: ['Stock', 0x4a4e5c], clearance: ['Clearance', 0xe8c81e], barcode: ['Barcode', 0xdfe3e6], mint: ['Mint', 0x58c9a0], plum: ['Plum', 0x7a4a9e], rust: ['Rust', 0xb0522d] };
// Throwables: quick, carried in numbers.
export const GADGETS = {
  change: { name: 'Loose Change', n: 5, blurb: 'Toss coins. Guards go and look where they land.', price: 0 },
  knife: { name: 'Throwing Knives', n: 4, blurb: 'Silent, and takes out anyone without heavy armor.', price: 9000 },
  smoke: { name: 'Smoke Grenade', n: 2, blurb: 'Smoke that blocks sight for 10 seconds.', price: 6000 },
  frag: { name: 'Frag Grenade', n: 3, blurb: 'Very loud. Clears a room.', price: 12000 },
};
// Equipment: placed on the ground by holding G.
export const EQUIP = {
  medbag: { name: 'Medic Bag', n: 1, uses: 3, blurb: 'Anyone in the crew can use it for a full heal. 3 uses.', price: 0 },
  ammobag: { name: 'Ammo Bag', n: 1, uses: 4, blurb: 'Refills all ammo and throwables. 4 uses.', price: 5000 },
  ecm: { name: 'ECM Jammer', n: 1, blurb: 'For 15 seconds: cameras go blind, calls and pagers stall, card doors open.', price: 8000 },
  sentry: { name: 'Sentry Gun', n: 1, blurb: 'Shoots police on its own once the alarm is up.', price: 25000 },
  mines: { name: 'Trip Mines', n: 3, blurb: 'Explode when police walk past.', price: 15000 },
};
// Bought before a job; lasts for that job only.
export const ASSETS = {
  card: { name: 'Staff keycard', price: 4000, blurb: 'Start with a keycard.' },
  spotter: { name: 'Spotter', price: 5000, blurb: 'All guards stay marked until the alarm.' },
  bags: { name: 'Extra body bags', price: 3000, blurb: 'Two more for everyone.' },
  slow: { name: 'Bribed dispatcher', price: 6000, blurb: 'Police take 30 seconds longer.' },
  med: { name: 'Medic bag at the van', price: 3000, blurb: 'Waiting by the getaway van.' },
  ammo: { name: 'Ammo bag at the van', price: 3000, blurb: 'Waiting by the getaway van.' },
};
export const MASKS = [0xf2c230, 0x5fd0a5, 0xff6b5a, 0x8d7bff, 0xf1f3f0, 0xff9ad1];

// Each skill has a basic level ('id') and an aced level ('id+'). Tiers open as you spend points in a tree.
export const TREE = [
  { id: 'mastermind', name: 'Mastermind', tag: 'Control people', col: '#ffe04a', nodes: [
    { id: 'cuffs', name: 'Zip Ties', tier: 0, text: 'Tie people up 60% faster.', ace: 'People you shout down stay down twice as long.' },
    { id: 'firstaid', name: 'Field Medic', tier: 0, text: 'Help crewmates up 40% faster.', ace: 'They get up with 90 health.' },
    { id: 'halt', name: 'Loud Voice', tier: 1, text: 'Shout carries 50% further.', ace: 'Shouting makes nearby guards surrender if they have not called it in.' },
    { id: 'supplies', name: 'Spare Bandages', tier: 1, text: 'Your medic bags have 2 extra uses.', ace: '4 extra uses instead.' },
    { id: 'smoothtalk', name: 'Smooth Talker', tier: 2, text: 'Getting caught unmasked adds 35% less suspicion.', ace: 'Staff areas draw attention 40% slower while unmasked.' },
    { id: 'steady', name: 'Steady Hands', tier: 2, text: '15% less recoil and spread.', ace: '30% less instead.' },
    { id: 'hostage', name: 'Negotiator', tier: 3, text: 'Each tied-up hostage delays police by 6 seconds, up to 30.', ace: 'While you hold a hostage, your health slowly recovers.' },
    { id: 'lastcall', name: 'Last Call', tier: 3, text: 'Once per job, get back up on your own.', ace: 'Twice per job.' },
  ] },
  { id: 'enforcer', name: 'Enforcer', tag: 'Hold the line', col: '#ff8a6b', nodes: [
    { id: 'plates', name: 'Plate Carrier', tier: 0, text: '+20 armor.', ace: '+45 armor instead.' },
    { id: 'packrat', name: 'Deep Bandolier', tier: 0, text: 'Carry 25% more ammo.', ace: '50% more instead.' },
    { id: 'strongback', name: 'Strong Back', tier: 1, text: 'Bags slow you half as much.', ace: 'Throw bags 60% further.' },
    { id: 'fastmags', name: 'Fast Mags', tier: 1, text: 'Reload 15% faster.', ace: '30% faster instead.' },
    { id: 'overkill', name: 'Close Quarters', tier: 2, text: 'Shotguns do 25% more damage.', ace: 'All guns do 15% more damage.' },
    { id: 'loaded', name: 'Full Crates', tier: 2, text: 'Your ammo bags have 2 extra uses.', ace: '4 extra uses instead.' },
    { id: 'thick', name: 'Thick Skin', tier: 3, text: 'Take 10% less damage.', ace: '25% less instead.' },
    { id: 'secondwind', name: 'Second Wind', tier: 3, text: 'Health slowly recovers up to half.', ace: 'Armor starts recovering twice as soon.' },
  ] },
  { id: 'technician', name: 'Technician', tag: 'Machines and locks', col: '#7cf2b0', nodes: [
    { id: 'picks', name: 'Better Picks', tier: 0, text: 'Pick locks 25% faster.', ace: '45% faster instead.' },
    { id: 'drill', name: 'Drill Tuning', tier: 0, text: 'Drills and hacks run 20% faster.', ace: '40% faster instead.' },
    { id: 'glass', name: 'Glass Cutter', tier: 1, text: 'Cut display cases 50% faster.', ace: '75% faster instead.' },
    { id: 'kick', name: 'Percussive Fix', tier: 1, text: 'Drills and hacks jam half as often.', ace: 'They restart themselves.' },
    { id: 'safeear', name: 'Trained Ear', tier: 2, text: 'Safe dials have a 60% wider sweet spot.', ace: 'Safes need one less number.' },
    { id: 'turret', name: 'Sentry Tuning', tier: 2, text: 'Sentries carry 60% more ammo.', ace: 'Bring two sentries.' },
    { id: 'demo', name: 'Demolitions', tier: 3, text: 'Bring 2 extra trip mines.', ace: 'Your mines and frags hit a 50% wider area.' },
    { id: 'master', name: 'Master Key', tier: 3, text: 'Pick card doors without a card.', ace: 'Twice as fast.' },
  ] },
  { id: 'ghost', name: 'Ghost', tag: 'Never there', col: '#7fd6ff', nodes: [
    { id: 'softsoles', name: 'Soft Soles', tier: 0, text: 'Sprinting is heard half as far.', ace: 'Crouch-walk 25% faster.' },
    { id: 'quickhands', name: 'Quick Hands', tier: 0, text: 'Pocket items and empty tills 30% faster.', ace: '60% faster instead.' },
    { id: 'lowprofile', name: 'Low Profile', tier: 1, text: 'Noticed 15% slower while crouched. One extra body bag.', ace: '30% slower instead.' },
    { id: 'pager', name: 'Radio Voice', tier: 1, text: 'Answer pagers 40% faster.', ace: '70% faster instead.' },
    { id: 'sixthsense', name: 'Sixth Sense', tier: 2, text: 'See guards within 12 m through walls.', ace: '20 m instead.' },
    { id: 'ecmpro', name: 'ECM Specialist', tier: 2, text: 'Carry two ECM jammers.', ace: 'They last 50% longer.' },
    { id: 'pockets', name: 'Deep Pockets', tier: 3, text: 'Pocketed loot is worth 15% more.', ace: '30% more instead.' },
    { id: 'vanish', name: 'Dead Air', tier: 3, text: 'Raising the alarm takes people 50% longer.', ace: 'Twice as long instead.' },
  ] },
];
export const TIERS = [{ need: 0, basic: 1, ace: 2 }, { need: 3, basic: 2, ace: 3 }, { need: 9, basic: 3, ace: 5 }, { need: 18, basic: 4, ace: 7 }];
export const NODE = {}; TREE.forEach((b) => b.nodes.forEach((n) => { const t = TIERS[n.tier]; NODE[n.id] = { ...n, b, cost: t.basic, need: t.need }; NODE[n.id + '+'] = { ...n, b, cost: t.ace, need: t.need, base: n.id }; }));
export const inTree = (b, has) => has.reduce((a, k) => a + (NODE[k].b === b ? NODE[k].cost : 0), 0);
export const canLearn = (id, has) => { const n = NODE[id]; return !has.includes(id) && inTree(n.b, has) >= n.need && (!n.base || has.includes(n.base)); };

export const DIFFS = [
  { id: 0, name: 'Quiet Tuesday', detect: 0.65, guards: 0, radios: 4, pay: 1, police: 50, cops: 4, aim: 0.6, call: 5 },
  { id: 1, name: 'Payday Friday', detect: 1, guards: 0, radios: 4, pay: 1.35, police: 40, cops: 6, aim: 0.85, call: 4 },
  { id: 2, name: 'Holiday Rush', detect: 1.3, guards: 1, radios: 4, pay: 1.8, police: 30, cops: 8, aim: 1.05, call: 3.2 },
  { id: 3, name: 'Black Friday', detect: 1.65, guards: 2, radios: 4, pay: 2.6, police: 22, cops: 10, aim: 1.3, call: 2.5 },
];

export const KEYS = { fwd: ['Move forward', 'KeyW'], back: ['Move back', 'KeyS'], left: ['Move left', 'KeyA'], right: ['Move right', 'KeyD'], sprint: ['Sprint', 'ShiftLeft'], crouch: ['Crouch', 'ControlLeft'], jump: ['Jump', 'Space'], use: ['Interact, shout, mark', 'KeyF'], gear: ['Mask, equipment, throw bag', 'KeyG'], aim: ['Scope', 'KeyE'], lean: ['Lean (left, or right with D)', 'KeyQ'], swap: ['Switch weapon', 'KeyC'], prim: ['Main weapon', 'Digit1'], sec: ['Sidearm', 'Digit2'], blade: ['Melee weapon', 'Digit3'], quick: ['Quick melee', 'KeyV'], thr: ['Throwable', 'KeyT'], reload: ['Reload', 'KeyR'], show: ['Show off weapon', 'KeyH'], menu: ['Heist menu', 'Tab'] };
export const OPT_DEF = { sens: 1, fov: 78, quality: 'medium', scale: 1, volume: 0.7, music: 0.5, invert: false, crouchToggle: true, aimToggle: false, full: true, bob: true, fps: false, cross: '#ffe04a', hud: 1, contrast: false, keys: {} };

const SAVE = 'lightfinger.save.v1';
const fresh = () => ({ v: 2, rebirth: 0, melee: 'baton', equip: 'medbag', name: 'Rookie', mask: 0, cash: 3000, xp: 0, level: 1, skills: [], owned: ['pricecheck', 'expresslane', 'g:change', 'baton', 'e:medbag'], side: 'pricecheck', main: 'expresslane', gadget: 'change', mods: {}, best: {}, jobs: 0, opts: { ...OPT_DEF }, net: { url: '', key: '' } });
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
function clean(raw) { // Accepts anything (old saves, hand-edited codes) and returns a valid profile.
  const d = fresh(), s = { ...d, ...obj(raw) }, num = (v, f) => (Number.isFinite(+v) ? Math.max(0, +v) : f);
  if (!raw || raw.v !== 2) { // Older save: refund the replaced skills, move old gadgets to equipment, use the new keys.
    s.skills = []; s.opts = { ...obj(s.opts), keys: {} }; if (Array.isArray(s.owned) && s.owned.includes('g:jammer')) s.owned = [...s.owned, 'e:ecm']; s.v = 2;
  }
  s.name = String(s.name).slice(0, 14) || d.name;
  s.cash = num(s.cash, 0); s.xp = num(s.xp, 0); s.level = Math.max(1, Math.min(MAXLVL, Math.floor(num(s.level, 1)))); s.mask = Math.floor(num(s.mask, 0)) % MASKS.length;
  s.skills = [...new Set(Array.isArray(s.skills) ? s.skills : [])].filter((k) => Object.hasOwn(NODE, k)); if (spent(s) > s.level + s.rebirth * 3) s.skills = [];
  s.owned = [...new Set([...d.owned, ...(Array.isArray(s.owned) ? s.owned.map(String) : [])])];
  if (!Object.hasOwn(WEAPONS, s.side) || WEAPONS[s.side].slot !== 'side') s.side = d.side;
  if (!Object.hasOwn(WEAPONS, s.main) || WEAPONS[s.main].slot !== 'main') s.main = d.main;
  if (!Object.hasOwn(WEAPONS, s.melee) || WEAPONS[s.melee].slot !== 'melee') s.melee = d.melee;
  if (!Object.hasOwn(EQUIP, s.equip)) s.equip = d.equip; s.rebirth = Math.min(99, Math.floor(num(s.rebirth, 0)));
  if (!Object.hasOwn(GADGETS, s.gadget)) s.gadget = d.gadget;
  s.mods = obj(s.mods); s.best = obj(s.best); s.net = { ...d.net, ...obj(s.net) };
  s.opts = { ...OPT_DEF, ...obj(s.opts) }; s.opts.keys = obj(s.opts.keys);
  return s;
}
export function load() { try { return clean(JSON.parse(localStorage.getItem(SAVE))); } catch { return fresh(); } }
export function save(p) { try { localStorage.setItem(SAVE, JSON.stringify(p)); } catch { /* private mode: play on without saving */ } }
export const exportCode = (p) => btoa(unescape(encodeURIComponent(JSON.stringify({ ...p, net: undefined, opts: undefined }))));
export const importCode = (c, cur) => clean({ ...JSON.parse(decodeURIComponent(escape(atob(c.trim())))), net: cur.net, opts: cur.opts });
export const MAXLVL = 100, REBIRTH_COST = 10000000;
export const xpNeed = (l) => 250 + l * 90;
export const spent = (p) => p.skills.reduce((a, s) => a + NODE[s].cost, 0);
export const points = (p) => p.level + p.rebirth * 3 - spent(p);
export function addXp(p, x) { p.xp += Math.round(x); let up = 0; while (p.level < MAXLVL && p.xp >= xpNeed(p.level)) { p.xp -= xpNeed(p.level); p.level++; up++; } return up; }
export const rebirthBonus = (p) => 1 + Math.min(p.rebirth, 20) * 0.1;
export const canRebirth = (p) => p.level >= MAXLVL && p.cash >= REBIRTH_COST;
// Costs $10 million and starts levels and skills over. Guns, gear and leftover cash stay.
export function rebirth(p) { if (!canRebirth(p)) return false; p.cash -= REBIRTH_COST; p.rebirth++; p.level = 1; p.xp = 0; p.skills = []; return true; }
// How suspicious your gear looks, 3 to 75. More risk means guards and cameras notice you faster.
const BULK = { pistol: 1, dart: 1, revolver: 5, smg: 9, shotgun: 16, carbine: 18, marksman: 24, lmg: 34, baton: 0, knife: 0, crowbar: 4 };
export function risk(p) { let v = 3; for (const k of ['side', 'main', 'melee']) { const m = modsOf(p, p[k]); v += BULK[WEAPONS[p[k]].shape] + (m.mag === 'ext' ? 4 : 0) + (m.rail === 'optic' ? 2 : 0) + (m.muzzle === 'suppressor' ? 2 : 0); } if (p.skills.includes('plates+')) v += 8; else if (p.skills.includes('plates')) v += 4; return Math.min(75, v); }
// Why a gun cannot be bought yet, or ''.
export const gate = (p, w) => (w.rebirth && p.rebirth < w.rebirth ? `Rebirth ${w.rebirth}` : w.lvl && !p.rebirth && p.level < w.lvl ? `Level ${w.lvl}` : '');
export const modsOf = (p, id) => ({ muzzle: 'none', mag: 'none', rail: 'none', finish: 'stock', ...obj(p.mods[id]) });
// Final weapon numbers after mods and skills.
export function weaponStats(id, m, skills = []) {
  const w = { id, pellets: 1, ...WEAPONS[id] };
  if (m.muzzle === 'suppressor' && !w.silent) { w.silent = true; w.dmg *= 0.9; }
  if (m.muzzle === 'comp') w.kick *= 0.65;
  if (m.mag === 'ext') { w.mag = Math.ceil(w.mag * 1.5); w.reload *= 1.15; }
  if (m.mag === 'quick') w.reload *= 0.7;
  if (m.rail === 'laser') w.spread *= 0.6;
  w.zoom = m.rail === 'optic' ? (w.shape === 'marksman' ? 5 : 1.9) : (w.shape === 'marksman' ? 3.2 : 1.3);
  const has = (k) => skills.includes(k), two = (k, a, b) => (has(k + '+') ? b : has(k) ? a : 1), st = two('steady', 0.85, 0.7);
  w.kick *= st; w.spread *= st; w.reload *= two('fastmags', 0.85, 0.7); w.res = Math.round(w.res * two('packrat', 1.25, 1.5)); if (!w.melee) w.dmg *= (w.pellets > 1 && has('overkill') ? 1.25 : 1) * (has('overkill+') ? 1.15 : 1);
  return w;
}

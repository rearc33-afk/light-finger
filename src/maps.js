// Level layouts. Units are metres; -z is north, the street is always at +z.
import { rng } from './util.js';

const PROD = [0xd9483b, 0xf2c230, 0x3f8fd2, 0x58c9a0, 0xf1f3f0, 0xe8853a, 0x7a4a9e, 0x2f5d8a, 0xf0a0b8];

class Kit {
  constructor(seed) { this.r = rng(seed); this.cols = []; this.solids = []; this.glows = []; this.glass = []; this.floors = []; this.signs = []; this.lights = []; this.inter = []; this.npcs = []; this.cams = []; this.staff = []; this.roofs = []; this.copSpawns = []; this.decor = []; }
  pick(a) { return a[Math.floor(this.r() * a.length)]; }
  // Visual box; adds a collider unless solid:false. Opaque boxes block sight.
  box(x, z, w, d, h, col, o = {}) {
    const y = o.y || 0;
    (o.glow ? this.glows : o.glass ? this.glass : this.solids).push({ x, y: y + h / 2, z, w, h, d, col, ry: o.ry || 0, noShadow: o.noShadow });
    if (o.solid !== false) this.cols.push({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2, opq: o.opaque ?? (!o.glass && y + h > 1.2), wall: !!o.wall });
    return this;
  }
  deco(x, y, z, w, h, d, col, glow) { (glow ? this.glows : this.decor).push({ x, y, z, w, h, d, col, ry: 0 }); }
  wall(x0, z0, x1, z1, col, ops = [], H = 3.4) {
    const alongX = z0 === z1, L = alongX ? x1 - x0 : z1 - z0, T = 0.2;
    const seg = (a, b, y, h, o = {}) => { if (b - a < 0.01) return; const m = (a + b) / 2, l = b - a + (o.glass ? 0 : 0); alongX ? this.box(x0 + m, z0, l, o.t || T, h, o.col ?? col, { y, wall: true, ...o }) : this.box(x0, z0 + m, o.t || T, l, h, o.col ?? col, { y, wall: true, ...o }); };
    let at = -T / 2;
    for (const o of [...ops].sort((a, b) => a.p - b.p)) {
      const a = o.p - o.w / 2, b = o.p + o.w / 2; seg(at, a, 0, H);
      if (o.k === 'win') { seg(a, b, 0, 0.7, { opaque: false }); seg(a, b, 2.7, H - 2.7); seg(a, b, 0.7, 2.0, { glass: true, col: 0x9fd8e8, t: 0.05 }); }
      else {
        const top = o.k === 'gap' ? 2.7 : 2.25; seg(a, b, top, H - top);
        if (o.k === 'door') this.door(alongX ? x0 + o.p : x0, alongX ? z0 : z0 + o.p, alongX, o.w, o.lock || 'none', o.name);
      }
      at = b;
    }
    seg(at, L + T / 2, 0, H); return this;
  }
  door(x, z, alongX, w, lock, name) {
    const hw = w / 2, c = { x0: x - (alongX ? hw : 0.06), x1: x + (alongX ? hw : 0.06), y0: 0, y1: 2.25, z0: z - (alongX ? 0.06 : hw), z1: z + (alongX ? 0.06 : hw), opq: true, door: true };
    this.cols.push(c);
    return this.add({ type: 'door', x, y: 1.1, z, alongX, w, lock, col: c, name: name || 'Door' });
  }
  // Quiet jobs. kind: note, panel, wires, pc, wipe. Later ones name the earlier ones they need.
  step(kind, x, y, z, o = {}) { return this.add({ type: kind, step: true, x, y, z, name: kind, ...o, needs: (o.needs || []).map((q) => q.id) }); }
  // Two notes with half of the code each. Where they are and what they say changes every job.
  notes(front, back) { this.code = String(1000 + Math.floor(this.r() * 9000)); return [front, back].map((l, i) => this.step('note', ...this.pick(l), { half: i ? '--' + this.code.slice(2) : this.code.slice(0, 2) + '--', name: 'Note' })); }
  lock(name, needs) { for (const i of this.inter) if (i.name === name && ['door', 'safe', 'hack'].includes(i.type)) i.needs = needs.map((q) => q.id); }
  laser(x0, z0, x1, z1) { (this.lasers ??= []).push({ x0, z0, x1, z1, on: true, t: 0 }); }
  add(i) { i.id = this.inter.length; this.inter.push(i); return i; }
  pocket(x, y, z, name, val, model, req) { return this.add({ type: 'pocket', x, y, z, name, val: Math.round(val * (0.85 + this.r() * 0.3)), model, req: req?.id }); }
  bag(x, z, name, val, model, req, y = 0) { return this.add({ type: 'bag', x, y: y + 0.4, z, name, val: Math.round(val * (0.9 + this.r() * 0.2)), model, req: req?.id }); }
  safe(x, z, face, name = 'Safe') { this.box(x, z, 0.9, 0.8, 1.15, 0x3c4450, { opaque: false }); return this.add({ type: 'safe', x: x + (face === 'e' ? 0.45 : face === 'w' ? -0.45 : 0), y: 0.7, z: z + (face === 's' ? 0.45 : face === 'n' ? -0.45 : 0), face, name }); }
  gcase(x, z, w, d, name, val) { // Jewellery-style glass display case.
    this.box(x, z, w, d, 0.85, 0x3a2f45, { opaque: false }); this.box(x, z, w - 0.06, d - 0.06, 0.02, 0xfff1c8, { y: 0.86, solid: false, glow: true });
    this.cols.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: 0.85, y1: 1.2, opq: false });
    return this.add({ type: 'case', x, y: 1.02, z, w, d, name, val: Math.round(val * (0.85 + this.r() * 0.3)) });
  }
  shelf(x, z, w, d, h = 1.55) { // Shop gondola covered in products.
    const col = 0xc9ced6, along = w > d; this.box(x, z, w, d, h, col, { opaque: true });
    const L = along ? w : d, D = along ? d : w;
    for (const s of [-1, 1]) for (let row = 0; row < 3; row++) {
      const y = 0.18 + row * (h - 0.15) / 3; let p = -L / 2 + 0.12, c = this.pick(PROD);
      while (p < L / 2 - 0.2) {
        if (this.r() < 0.22) c = this.pick(PROD); const pw = 0.16 + this.r() * 0.14, ph = 0.2 + this.r() * 0.16, off = s * (D / 2 + 0.05);
        if (this.r() > 0.07) this.deco(x + (along ? p + pw / 2 : off), y + ph / 2, z + (along ? off : p + pw / 2), along ? pw * 0.9 : 0.1, ph, along ? 0.1 : pw * 0.9, c);
        p += pw;
      }
      this.deco(x + (along ? 0 : s * (D / 2 + 0.06)), y - 0.02, z + (along ? s * (D / 2 + 0.06) : 0), along ? w : 0.14, 0.03, along ? 0.14 : d, 0x8d95a3);
    }
  }
  rack(x, z, w, d, h = 2.6) { // Tall warehouse racking with cartons.
    const along = w > d; this.cols.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: 0, y1: h, opq: true });
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.deco(x + a * (w / 2 - 0.04), h / 2, z + b * (d / 2 - 0.04), 0.08, h, 0.08, 0x2f5d8a);
    for (let row = 0; row < 3; row++) {
      const y = 0.1 + row * h / 3; this.deco(x, y, z, w, 0.06, d, 0xe8853a); let p = -(along ? w : d) / 2 + 0.05; const L = (along ? w : d) / 2;
      while (p < L - 0.35) { const pw = Math.min(0.45 + this.r() * 0.45, L - p), ph = h / 3 - 0.16 - this.r() * 0.2, c = this.pick([0xb98a56, 0xa97b4a, 0xc79a66, 0x9c7142]); this.deco(x + (along ? p + pw / 2 : 0), y + 0.03 + ph / 2, z + (along ? 0 : p + pw / 2), along ? pw * 0.94 : w * 0.9, ph, along ? d * 0.9 : pw * 0.94, c); p += pw; }
    }
  }
  desk(x, z, w, d) { this.box(x, z, w, d, 0.76, 0x7b5a3e, { opaque: false }); this.deco(x, 0.98, z, 0.5, 0.34, 0.05, 0x1c1f29); this.deco(x, 0.98, z + 0.03, 0.45, 0.29, 0.01, 0x7fd6ff, true); this.deco(x, 0.79, z, 0.2, 0.05, 0.14, 0x1c1f29); }
  crate(x, z, s = 0.9, col = 0xa97b4a) { this.box(x, z, s, s, s, col, { opaque: false }); this.deco(x, s / 2, z, s * 1.02, 0.08, s * 1.02, 0x7d5933); }
  plant(x, z) { this.box(x, z, 0.4, 0.4, 0.45, 0x8a4b38, { opaque: false }); for (let i = 0; i < 5; i++) this.deco(x + (this.r() - 0.5) * 0.35, 0.65 + this.r() * 0.5, z + (this.r() - 0.5) * 0.35, 0.22, 0.34, 0.22, this.pick([0x3e8f5a, 0x2f7549, 0x57a56c])); }
  car(x, z, col, along = true) { const L = 4.2, W = 1.8; this.box(x, z, along ? L : W, along ? W : L, 0.75, col, { y: 0.3, opaque: false }); this.box(x, z, along ? 2.2 : 1.6, along ? 1.6 : 2.2, 0.55, 0x1a2230, { y: 1.05, solid: false }); this.cols.at(-1).y0 = 0; this.cols.at(-1).y1 = 1.6; for (const a of [-1.3, 1.3]) for (const b of [-0.85, 0.85]) this.deco(x + (along ? a : b), 0.32, z + (along ? b : a), along ? 0.62 : 0.2, 0.62, along ? 0.2 : 0.62, 0x14151c); }
  van(x, z, zx, zz) { // Getaway van. Doors face south.
    this.box(x, z, 2.1, 4.6, 2.0, 0xdfe3e6, { y: 0.35 }); this.cols.at(-1).y0 = 0; this.deco(x, 1.5, z - 2.31, 1.8, 0.7, 0.04, 0x1a2230); this.deco(x, 1.35, z + 2.31, 1.7, 1.6, 0.04, 0x14151c); this.deco(x + 1.06, 1.45, z, 0.03, 0.5, 3.4, 0xf2c230); this.deco(x - 1.06, 1.45, z, 0.03, 0.5, 3.4, 0xf2c230);
    for (const a of [-1.4, 1.4]) for (const b of [-0.95, 0.95]) this.deco(x + b, 0.36, z + a, 0.22, 0.7, 0.7, 0x14151c); for (const b of [-0.8, 0.8]) this.deco(x + b, 0.8, z + 2.32, 0.22, 0.14, 0.05, 0xff4438, true);
    this.zone = { x: zx, z: zz, r: 2.8 };
  }
  // The green light over a back door. Every map has one door out back that a pick opens.
  backLight(x, z) { this.deco(x, 2.62, z - 0.16, 0.62, 0.16, 0.08, 0x5fe08a, true); this.light(x, 2.4, z - 0.9, 0x6fe89a, 9, 7, true); }
  lamp(x, z) { this.box(x, z, 0.16, 0.16, 4.6, 0x2b2d36, { opaque: false }); this.deco(x, 4.6, z + 0.5, 0.2, 0.1, 1.2, 0x2b2d36); this.deco(x, 4.52, z + 0.9, 0.3, 0.06, 0.4, 0xffd9a0, true); this.light(x, 4.2, z + 0.9, 0xffbe78, 34, 15, true); }
  light(x, y, z, col, i, dist, out) { this.lights.push({ x, y, z, col, i, dist, out: !!out }); }
  panel(x, z, w = 1.6, d = 0.5) { this.deco(x, 3.36, z, w, 0.05, d, 0xf4f8ff, true); }
  cam(x, z, tx, tz, sweep = 0.55) { this.cams.push({ id: this.cams.length, x, y: 2.95, z, yaw: Math.atan2(-(tx - x), -(tz - z)), sweep, phase: this.r() * 6 }); }
  floor(x0, z0, x1, z1, tex, col) { this.floors.push({ x0, z0, x1, z1, tex, col }); }
  sign(text, x, y, z, w, h, o = {}) { this.signs.push({ text, x, y, z, w, h, ry: o.ry || 0, bg: o.bg || '#ffe04a', fg: o.fg || '#17131f', glow: o.glow }); }
  street(b, zs) { // Pavement, road, bounds and the far side of the street.
    this.bounds = b; this.floor(b[0] - 30, b[1] - 30, b[2] + 30, b[3] + 30, 'asphalt', 0x4a4b5c);
    this.floor(b[0], zs, b[2], zs + 4, 'slab', 0x99958f);
    for (let x = b[0] + 2; x < b[2]; x += 4) this.deco(x, 0.012, zs + 9, 1.8, 0.01, 0.14, 0xd8d2b0);
    const W = b[2] - b[0], cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, D = b[3] - b[1];
    for (const c of [[cx, b[1] - 0.5, W, 1], [cx, b[3] + 0.5, W, 1], [b[0] - 0.5, cz, 1, D], [b[2] + 0.5, cz, 1, D]]) this.cols.push({ x0: c[0] - c[2] / 2, x1: c[0] + c[2] / 2, z0: c[1] - c[3] / 2, z1: c[1] + c[3] / 2, y0: 0, y1: 12, opq: true, bound: true });
    const tower = (x, z, w, d, h) => { this.solids.push({ x, y: h / 2, z, w, h, d, col: this.pick([0x2a2740, 0x322b45, 0x252a3f, 0x3a2f45]), ry: 0, noShadow: true }); };
    for (let x = b[0] - 14; x < b[2] + 14;) { const w = 6 + this.r() * 6; for (const s of [1, -1]) { const h = 6 + this.r() * 12, z = s > 0 ? b[3] + 4 : b[1] - 4; tower(x + w / 2, z, w - 0.3, 7, h); for (let y = 2; y < h - 1; y += 2.1) for (let q = 1; q < w - 1; q += 1.6) if (this.r() < 0.3) this.deco(x + q, y, z - s * 3.53, 0.8, 1.1, 0.04, this.pick([0xffc877, 0xffe2a8, 0x8fb8e8]), true); } x += w; }
    for (const s of [-1, 1]) for (let z = b[1] - 6; z < b[3] + 6;) { const w = 6 + this.r() * 6; tower(s > 0 ? b[2] + 4 : b[0] - 4, z + w / 2, 7, w - 0.3, 5 + this.r() * 10); z += w; }
  }
  roof(x0, z0, x1, z1, ceil = 0xb9bcc9) { this.roofs.push({ x0, z0, x1, z1, col: ceil }); this.floors.push({ x0, z0, x1, z1, y: 3.4, ceil: true, tex: 'ceil', col: ceil }); }
  npc(type, path, o = {}) { this.npcs.push({ type, path, ...o }); }
}

function owl(k, D) {
  k.street([-26, -20, 24, 26], 8.1);
  const W = 0xd8cdbb, P = 0x9fb3b0, S = 0x8d93a6;
  k.floor(-11, -1, 11, 8, 'tile', 0xe4e6df); k.floor(-11, -8, 11, -1, 'concrete', 0x8f8f9b); k.roof(-11, -8, 11, 8);
  k.wall(-11, 8, 11, 8, W, [{ k: 'win', p: 4.5, w: 5.5 }, { k: 'gap', p: 11, w: 2.4 }, { k: 'win', p: 17.5, w: 5.5 }]);
  k.wall(-11, -8, 11, -8, W, [{ k: 'door', p: 4, w: 1.1, lock: 'pick', name: 'Back door' }]); k.backLight(-7, -8);
  k.wall(-11, -8, -11, 8, W); k.wall(11, -8, 11, 8, W);
  k.wall(-11, -1, 11, -1, P, [{ k: 'door', p: 3, w: 1.1, name: 'Stockroom' }, { k: 'door', p: 19, w: 1.1, lock: 'pick', name: 'Security' }]);
  k.wall(-1, -8, -1, -1, S, [{ k: 'door', p: 3.5, w: 1.1, lock: 'pick', name: 'Office' }]);
  k.wall(5, -8, 5, -1, S, [{ k: 'door', p: 4.8, w: 1.1, lock: 'pick', name: 'Office' }]);
  k.staff.push([-11, -8, 11, -1.1], [8.5, 1, 11, 7]);
  k.box(8, 4, 0.8, 5, 1.05, 0x5b3f6b, { opaque: false }); k.box(8, 4, 0.9, 5.1, 0.05, 0xe9e4da, { y: 1.05, solid: false });
  for (const z of [3, 5.3]) k.add({ type: 'till', x: 8, y: 1.28, z, face: 'e', name: 'Cash register', val: 550 + Math.round(k.r() * 200) });
  for (const z of [1.35, 3.6, 5.8]) k.shelf(-3, z, 8, 0.7);
  k.box(-10.5, 3.6, 0.8, 7.4, 2.1, 0x2f3a4a); k.box(-10.08, 3.6, 0.03, 7.1, 1.7, 0xbfeaff, { y: 0.25, solid: false, glow: true }); for (let i = 0; i < 36; i++) k.deco(-10.04, 0.42 + (i % 4) * 0.42, 0.4 + Math.floor(i / 4) * 0.8, 0.05, 0.26, 0.55, k.pick(PROD));
  k.box(4.4, 1.1, 1.3, 0.6, 1.1, 0xe9e4da, { opaque: false }); k.deco(4.4, 1.3, 1.1, 0.5, 0.4, 0.4, 0x2b2d36); k.sign('COFFEE 99¢', 4.4, 2.3, -0.87, 1.8, 0.5);
  k.sign('OWL & SONS', 0, 3.95, 8.25, 7, 1.1, { bg: '#2b1f4a', fg: '#ffe04a', glow: true }); k.sign('OPEN LATE', 6.4, 2.2, 8.04, 1.6, 0.5, { bg: '#ff4438', fg: '#fff', glow: true }); k.sign('STAFF ONLY', -8, 2.55, -0.87, 1.3, 0.28, { bg: '#ff4438', fg: '#fff' });
  k.pocket(8, 1.18, 2.1, 'Scratch cards', 240, 'card'); k.pocket(8, 1.18, 6.1, 'Prepaid phone', 320, 'phone'); k.pocket(4.0, 1.18, 1.25, 'Fancy beans', 90, 'tin');
  for (const [x, z] of [[-5.5, 1.35], [-0.6, 3.6], [-4, 5.8], [-1.4, 1.35]]) k.pocket(x, 1.62, z, k.pick(['Headphones', 'Razor cartridges', 'Gift card stack', 'Game codes']), 260, k.pick(['phone', 'tin', 'card']));
  k.desk(2, -7.2, 1.6, 0.8); k.pocket(1.3, 0.84, -7.1, 'Owner\'s watch', 900, 'watch');
  const s = k.safe(4.4, -7.3, 's', 'Office safe'); k.bag(4.1, -6.2, 'Weekend takings', 3800, 'cash', s); k.bag(3.2, -6.7, 'Rainy-day cash', 3000, 'cash', s);
  k.rack(-10.3, -5, 0.9, 4); k.crate(-2, -7.2); k.crate(-2, -6.2, 0.8); k.crate(-5, -1.9, 0.8); k.bag(-4.6, -7.1, 'Rare whisky', 1900, 'crate'); k.bag(-9, -1.8, 'Cigarette cartons', 1500, 'crate');
  k.desk(8, -7.3, 2.2, 0.7); k.add({ type: 'console', x: 8, y: 1.0, z: -7.2, name: 'Camera recorder' }); k.pocket(6.4, 0.9, -1.6, 'Lost-and-found tablet', 420, 'phone'); k.box(6.4, -1.5, 1, 0.5, 0.8, 0x6b7080, { opaque: false });
  k.add({ type: 'fuse', x: -11.2, y: 1.4, z: -3, face: 'w', name: 'Fuse box' });
  k.cam(10.6, -0.6, 0, 5); k.cam(-10.6, 7.6, -2, 2); k.cam(-1.4, -7.6, -8, -3);
  k.npc('clerk', [[9.6, 4]], { face: [0, 4] }); k.npc('civ', [[-7, 2.5], [-1, 4.7], [3, 6.8], [5, 2.6], [-1, 2.5]]); k.npc('civ', [[4, 7], [-6, 6.8], [-8.2, 4], [2.5, 0.1]]); k.npc('civ', [[-14, 10], [18, 10], [2, 10.5]]);
  k.npc('guard', [[2.5, 0.1], [-8, 0.1], [-8, -3], [-3, -3.5], [-8, -3], [-8.4, 5], [5.5, 6.9]]);
  if (D.guards > 0) k.npc('guard', [[8, -4], [8, 0.1], [2, 7], [8, 0.1]]); if (D.guards > 1) k.npc('guard', [[-13.5, 4], [-13.5, -12], [5, -11], [-13.5, -12]]);
  k.van(-19, -12.5, -18.8, -8.2); k.car(-12, 14, 0x3f8fd2); k.car(8, 20, 0xb0522d); k.box(-13.2, -10.5, 1.6, 1.1, 1.3, 0x2f7549); k.crate(4, -9, 0.9); k.box(13, 2, 0.8, 0.8, 1.1, 0x3f8fd2, { opaque: false });
  k.lamp(-15, 9); k.lamp(14, 9); k.light(-5, 3, 4, 0xfff0d8, 26, 13); k.light(5, 3, 4, 0xfff0d8, 26, 13); k.light(-6, 3, -4.5, 0xcfe0ff, 16, 10); k.light(3.5, 3, -4.5, 0xffd9a0, 15, 9);
  for (const x of [-8, -3, 2, 7]) for (const z of [1.5, 5.5]) k.panel(x, z); for (const x of [-6, 2, 8]) k.panel(x, -4.5);
  k.spawn = [[0, 12.5], [2, 13], [-2, 13], [0, 14]]; k.copSpawns = [[-24, 17], [22, 17], [-24, 22], [22, 22]]; k.quota = 6000;
  { const n = k.notes([[4.75, 1.12, 1.25], [8, 1.13, 4.2]], [[-2, 0.92, -7.2], [-5, 0.83, -1.9]]), p = k.step('panel', 10.85, 1.4, -4.6, { face: 'w', needs: n }), c = k.step('pc', 2, 0.98, -7.1, { name: 'Office computer', needs: [p] }); k.lock('Office safe', [p, c]); }
}

function halden(k, D) {
  k.street([-28, -26, 28, 28], 10.1);
  const W = 0x9a86b0, P = 0xcdbfd0, S = 0x8d93a6;
  k.floor(-15, -1, 15, 10, 'wood', 0xb98f6a); k.floor(-15, -14, 15, -1, 'tile', 0xa9a7b8); k.floor(-6, 1.5, 6, 7.5, 'carpet', 0x6a3452); k.roof(-15, -14, 15, 10, 0xc9c1cf);
  k.wall(-15, 10, 15, 10, W, [{ k: 'win', p: 5, w: 6 }, { k: 'gap', p: 15, w: 2.4 }, { k: 'win', p: 25, w: 6 }]);
  k.wall(-15, -14, -15, 10, W); k.wall(15, -14, 15, 10, W);
  k.wall(-15, -14, 15, -14, W, [{ k: 'door', p: 26.5, w: 1.2, lock: 'pick', name: 'Loading door' }]); k.backLight(11.5, -14);
  k.wall(-15, -1, 15, -1, P, [{ k: 'door', p: 3, w: 1.1, name: 'Staff hall' }, { k: 'door', p: 27, w: 1.1, lock: 'pick', name: 'Security' }]);
  k.wall(-15, -4, 1, -4, S, [{ k: 'door', p: 4.5, w: 1.1, name: 'Workshop' }, { k: 'door', p: 12.5, w: 1.1, lock: 'pick', name: 'Manager' }]);
  k.wall(-6, -14, -6, -4, S); k.wall(1, -14, 1, -4, S);
  k.wall(1, -7, 8, -7, 0x59606e, [{ k: 'door', p: 3.5, w: 1.3, lock: 'card', name: 'Vault' }]);
  k.wall(8, -14, 8, -1, S, [{ k: 'door', p: 8.5, w: 1.1, name: 'Loading bay' }, { k: 'door', p: 11.5, w: 1.1, lock: 'pick', name: 'Security' }]); k.wall(8, -4, 15, -4, S);
  k.staff.push([-15, -14, 15, -1.1]);
  const names = ['Diamond studs', 'Signet rings', 'Pearl strand', 'Gold chains', 'Tennis bracelet', 'Cufflinks', 'Emerald drops', 'Vintage watches'];
  let i = 0; for (const [x, z] of [[-12.5, 1.4], [-12.5, 4.5], [-12.5, 7.6], [12.5, 1.4], [12.5, 4.5], [12.5, 7.6]]) k.gcase(x, z, 0.9, 2, names[i++], 1700);
  k.gcase(-3.4, 3, 2, 0.9, names[i++], 2100); k.gcase(3.4, 3, 2, 0.9, names[i++], 2100); k.gcase(0, 5.6, 1.1, 1.1, 'The Halden collar', 8200);
  k.box(0, 0.6, 5, 0.8, 1.05, 0x2b1f33, { opaque: false }); k.box(0, 0.6, 5.1, 0.9, 0.05, 0xe9d9b0, { y: 1.05, solid: false }); k.add({ type: 'till', x: 1.5, y: 1.28, z: 0.6, face: 'n', name: 'Cash register', val: 1200 });
  k.pocket(-1.6, 1.18, 0.6, 'Appraisal loupe', 380, 'watch');
  k.sign('HALDEN & VEY', 0, 4, 10.25, 8, 1.1, { bg: '#1d1230', fg: '#f3d9a0', glow: true }); k.sign('STAFF ONLY', -12, 2.55, -0.87, 1.3, 0.28, { bg: '#ff4438', fg: '#fff' }); k.sign('VAULT', 4.5, 2.55, -6.87, 1, 0.28);
  k.desk(-11, -13.2, 3, 0.8); k.box(-14.3, -9, 0.8, 4, 0.9, 0x6b7080, { opaque: false }); k.pocket(-14.3, 0.98, -8, 'Loose stones', 1500, 'gem'); k.pocket(-11.9, 0.86, -13.1, 'Repair job: ring', 1100, 'gem'); k.bag(-8, -12.5, 'Silver casting grain', 3800, 'gold'); k.crate(-7, -5.2);
  k.desk(-2.5, -12.5, 1.8, 0.9); k.plant(0.3, -4.8); k.rack(-5.5, -9, 0.7, 3, 2.2); k.pocket(-0.1, 0.9, -9, 'Petty cash tin', 700, 'tin'); k.box(0, -9, 0.6, 1.6, 0.8, 0x7b5a3e, { opaque: false });
  k.desk(12, -1.7, 2, 0.7); k.add({ type: 'console', x: 12.3, y: 1, z: -1.8, name: 'Camera recorder' });
  const card = k.pick([[-3.1, 0.84, -12.4], [-14.3, 0.96, -10], [9.2, 0.86, -3.4]]); k.box(9.2, -3.5, 1, 0.5, 0.8, 0x6b7080, { opaque: false }); k.add({ type: 'keycard', x: card[0], y: card[1], z: card[2], name: 'Staff keycard' });
  const s = k.safe(4.5, -13.3, 's', 'Vault safe'); k.bag(2.4, -12.8, 'Gold bars', 7500, 'gold'); k.bag(6.6, -12.8, 'Gold bars', 7500, 'gold'); k.bag(4, -12, 'Estate diamonds', 11000, 'gem', s); k.bag(5.1, -12, 'Bearer bonds', 8000, 'cash', s); k.rack(1.6, -10, 0.7, 3, 2);
  k.crate(14, -13, 1); k.crate(14.1, -11.8, 0.8); k.rack(14.4, -7, 0.8, 4); k.add({ type: 'fuse', x: 15.2, y: 1.4, z: -9, face: 'e', name: 'Fuse box' });
  k.plant(-14, 9.2); k.plant(14, 9.2); k.plant(-2.4, 9.2); k.plant(2.4, 9.2);
  k.cam(-14.6, 9.6, -4, 3); k.cam(14.6, -0.6, 3, 6); k.cam(-14.6, -1.4, 0, -2.6, 0.3); k.cam(7.6, -13.6, 3, -9); k.cam(8.4, -13.6, 13, -7);
  k.npc('clerk', [[-0.5, -0.3]], { face: [0, 6] }); k.npc('civ', [[-10.8, 5], [-3.4, 4.4], [2, 7.8], [-7, 8]]); k.npc('civ', [[10.9, 5], [4, 4.4], [7, 1], [1, 8.4]]); k.npc('civ', [[-20, 12], [20, 12]]); k.npc('civ', [[-3, 7.4], [-11, 2.8], [6, 8.8]]);
  k.npc('guard', [[7, 1], [9, 8], [0, 8.4], [-9, 8], [-9, 1.4]]); k.npc('guard', [[-12, 0.2], [-12, -2.5], [5, -2.5], [4.5, -5.5], [5, -2.5], [-10.5, -2.5], [-10.5, -7], [-12, -2.5]]); k.npc('guard', [[10.5, -12], [11, -5.6], [5, -5.5], [11, -5.6]]);
  if (D.guards > 0) k.npc('guard', [[17.5, 6], [17.5, -10], [11, -16.5], [-8, -16.5], [11, -16.5]]); if (D.guards > 1) k.npc('guard', [[0, 1.8], [-7, 6], [7, 6]]);
  k.van(20, -20.5, 20, -16.2); k.car(-13, 16, 0x7a4a9e); k.car(12, 22, 0x2b2d36); k.car(3, 16, 0xdfe3e6); k.box(5, -15, 1.8, 1.1, 1.3, 0x2f7549);
  k.lamp(-17, 11); k.lamp(17, 11); k.light(-8, 3, 5, 0xffdca8, 32, 15); k.light(8, 3, 5, 0xffdca8, 32, 15); k.light(-9, 3, -8, 0xcfe0ff, 18, 11); k.light(4.5, 3, -9.5, 0xffe2a8, 18, 10); k.light(11.5, 3, -8, 0xcfe0ff, 16, 10); k.light(-3, 3, -2.5, 0xe6e0ff, 10, 9);
  for (const x of [-11, -5.5, 0, 5.5, 11]) for (const z of [2.5, 7]) k.panel(x, z, 0.5, 0.5); for (const [x, z] of [[-10, -2.5], [-2, -2.5], [4, -2.5], [-10.5, -9], [-2.5, -9], [4.5, -10], [11.5, -9], [11.5, -2.5]]) k.panel(x, z);
  k.spawn = [[0, 14], [2, 14.5], [-2, 14.5], [0, 15.5]]; k.copSpawns = [[-26, 18], [26, 18], [-26, 24], [26, 24]]; k.quota = 22000;
  { const n = k.notes([[-2.2, 1.12, 0.6], [0.6, 1.12, 0.5]], [[-10.2, 0.79, -13.1], [-14.3, 0.92, -7.4], [0, 0.83, -9.4]]), p = k.step('panel', 14.85, 1.4, -2.7, { face: 'w', needs: n }), w = k.step('wires', -14.85, 1.4, -5.4, { face: 'e' }), c = k.step('pc', -2.5, 0.98, -12.4, { name: 'Manager\'s computer', needs: [p, w] }); k.lock('Vault', [p, w, c]); k.step('wipe', 13.6, 1.3, -3.85, { face: 's' }); k.laser(1.1, -9.2, 7.9, -9.2); }
}

function voltage(k, D) {
  k.street([-34, -34, 34, 34], 14.1);
  const W = 0x6f9cc4, P = 0xd5dbe2, S = 0x8d93a6;
  k.floor(-22, -4, 22, 14, 'tile', 0xdfe3ea); k.floor(-22, -20, 22, -4, 'concrete', 0x85868f); k.roof(-22, -20, 22, 14);
  k.wall(-22, 14, 22, 14, W, [{ k: 'win', p: 8, w: 9 }, { k: 'gap', p: 22, w: 3.4 }, { k: 'win', p: 36, w: 9 }]);
  k.wall(-22, -20, -22, 14, W); k.wall(22, -20, 22, 14, W); k.wall(-22, -20, 22, -20, W, [{ k: 'door', p: 9, w: 1.3, lock: 'pick', name: 'Dock door' }]); k.backLight(-13, -20);
  k.wall(-22, -4, 22, -4, P, [{ k: 'door', p: 4, w: 1.2, name: 'Stockroom' }, { k: 'door', p: 22, w: 1.6, name: 'Stockroom' }, { k: 'door', p: 40, w: 1.1, lock: 'pick', name: 'Offices' }]);
  k.wall(6, -20, 6, -4, S, [{ k: 'gap', p: 14, w: 2 }]); k.wall(6, -8, 22, -8, S, [{ k: 'door', p: 4, w: 1.3, lock: 'card', name: 'High-value cage' }, { k: 'door', p: 12, w: 1.1, lock: 'pick', name: 'Manager' }]);
  k.wall(14, -20, 14, -8, S); k.wall(14, -14, 22, -14, S, [{ k: 'door', p: 4, w: 1.1, lock: 'pick', name: 'Security' }]);
  k.staff.push([-22, -20, 22, -4.1]);
  for (const x of [-16, -10.5, -5]) { k.shelf(x, 3.5, 0.9, 9); } for (const z of [0, 7]) k.shelf(17, z, 6, 0.9);
  const tab = (x, z, n, v, m) => { k.box(x, z, 2.4, 1.1, 0.85, 0xb98f6a, { opaque: false }); k.pocket(x - 0.6, 0.96, z, n, v, m); k.pocket(x + 0.6, 0.96, z, n, v, m); };
  tab(2, 1, 'Flagship phone', 780, 'phone'); tab(2, 5, 'Tablet', 640, 'phone'); tab(7.5, 1, 'Laptop', 1050, 'laptop'); tab(7.5, 5, 'Drone', 860, 'tin');
  for (let i = 0; i < 5; i++) { const x = -13 + i * 3.1; if (Math.abs(x + 18) < 1.5 || Math.abs(x) < 1.6) continue; k.deco(x, 1.75, -3.86, 2.5, 1.4, 0.06, 0x14151c); k.deco(x, 1.75, -3.82, 2.36, 1.26, 0.02, k.pick([0x3f8fd2, 0x58c9a0, 0xe8853a, 0x7a4a9e]), true); }
  k.box(12, 11, 1, 3.4, 1.05, 0x2b2d36, { opaque: false }); k.box(16, 11, 1, 3.4, 1.05, 0x2b2d36, { opaque: false }); k.add({ type: 'till', x: 12, y: 1.28, z: 10.4, face: 'e', name: 'Checkout 1', val: 1300 }); k.add({ type: 'till', x: 16, y: 1.28, z: 10.4, face: 'w', name: 'Checkout 2', val: 1100 });
  k.gcase(-18.5, 12.6, 2.4, 0.9, 'Camera lenses', 2600); k.gcase(-14.5, 12.6, 2.4, 0.9, 'Smart watches', 2300);
  k.sign('VOLTAGE', 0, 4.1, 14.25, 9, 1.4, { bg: '#ffe04a', fg: '#17131f', glow: true }); k.sign('EVERYTHING MUST GO', -13, 2.95, -3.86, 4.4, 0.55, { bg: '#ff4438', fg: '#fff' }); k.sign('STAFF ONLY', -18, 2.55, -3.87, 1.3, 0.28, { bg: '#ff4438', fg: '#fff' }); k.sign('HIGH VALUE', 10, 2.55, -7.87, 1.6, 0.28);
  for (const x of [-18.5, -14.5, -5.5, -1.5]) k.rack(x, -11.5, 1.1, 7); k.rack(3, -19.2, 4, 0.9); k.bag(-20.6, -9, 'Game consoles', 3400, 'crate'); k.bag(-10, -8, 'Game consoles', 3400, 'crate'); k.bag(1.2, -17.5, 'Flat-screen TV', 2800, 'tv'); k.bag(4.8, -12, 'Studio monitors', 3000, 'crate'); k.crate(-20.8, -18.8, 1); k.crate(-8, -5.2, 0.9); k.crate(4.9, -9, 0.8);
  const s = k.safe(7.2, -19.2, 's', 'Prototype safe'); k.bag(7.6, -18.1, 'Unreleased headset', 15000, 'tv', s); k.rack(10, -14, 0.9, 5); k.bag(12.8, -18.8, 'Graphics cards', 7000, 'crate'); k.bag(12.8, -17.4, 'Graphics cards', 7000, 'crate'); k.bag(12.9, -10, 'Server processors', 9000, 'crate'); k.bag(7.1, -12, 'Graphics cards', 7000, 'crate');
  k.desk(15.6, -10, 2, 0.8); k.plant(21.3, -13.2); k.pocket(16.3, 0.84, -9.9, 'Manager\'s bonus', 1600, 'cash'); k.desk(18, -19.2, 3, 0.8); k.add({ type: 'console', x: 18.8, y: 1, z: -19, name: 'Camera recorder' });
  k.box(21.4, -11, 0.7, 2, 0.8, 0x7b5a3e, { opaque: false }); k.box(7.2, -4.6, 1.2, 0.5, 0.8, 0x6b7080, { opaque: false });
  const c = k.pick([[21.4, 0.86, -11], [17.2, 0.84, -19], [7.2, 0.86, -4.7]]); k.add({ type: 'keycard', x: c[0], y: c[1], z: c[2], name: 'Staff keycard' });
  k.add({ type: 'fuse', x: -22.2, y: 1.4, z: -12, face: 'w', name: 'Fuse box' });
  k.cam(-21.6, 13.6, -12, 5); k.cam(21.6, 13.6, 10, 5); k.cam(0.6, -3.6, 3, 6, 0.9); k.cam(-21.6, -4.4, -12, -12); k.cam(6.4, -8.4, 11, -15); k.cam(21.6, -4.4, 10, -6, 0.3);
  k.npc('clerk', [[13.6, 11]], { face: [10, 11] }); k.npc('clerk', [[4.8, 3]], { face: [4.8, 10] }); k.npc('civ', [[-13.2, 0], [-13.2, 8], [-7.8, 8], [-7.8, 0]]); k.npc('civ', [[2, 2.6], [7.5, 3], [10, 7], [0, 9]]); k.npc('civ', [[14, 3.5], [19, 3.5], [10, 8]]); k.npc('civ', [[-18.5, 10.8], [-2, 11], [-19, 2]]); k.npc('civ', [[-28, 16], [28, 16]]); k.npc('civ', [[0, -1.5], [10, -1.5], [5, 8]]);
  k.npc('guard', [[0, 11], [-19, 10], [-19, -2], [0, -2], [10.5, 3]]); k.npc('guard', [[10, 7], [20, 4], [20, 10], [0, 7.5], [10.5, -2]]); k.npc('guard', [[-18, -5.6], [-12, -6], [-12, -17], [-3.5, -17], [-3.5, -6]]); k.npc('guard', [[3, -6], [18, -6], [3, -6], [3, -16]]); k.npc('guard', [[-25, 5], [-25, -23], [12, -23], [-25, -23]]);
  if (D.guards > 0) k.npc('guard', [[18, -11], [18, -6], [10, -6], [18, -6], [18, -16]]); if (D.guards > 1) k.npc('guard', [[-20.5, -17], [-10, -18], [0.6, -6], [-8, -7]]);
  k.van(-14, -29.5, -14, -25.2); k.car(-20, 21, 0xd9483b); k.car(-8, 21, 0x3f8fd2); k.car(9, 28, 0x2f7549); k.car(20, 21, 0xf1f3f0); k.box(-5, -21.2, 2, 1.2, 1.4, 0x2f7549); k.crate(-17, -21.5); k.crate(-18.2, -21.6, 0.8);
  k.lamp(-25, 15); k.lamp(25, 15); k.lamp(-18, -26); k.light(-12, 3, 6, 0xeaf2ff, 22, 18); k.light(4, 3, 4, 0xeaf2ff, 22, 18); k.light(16, 3, 5, 0xeaf2ff, 20, 16); k.light(-13, 3, -12, 0xffdca8, 30, 16); k.light(1, 3, -12, 0xffdca8, 24, 13); k.light(12, 3, -12, 0xcfe0ff, 26, 13);
  for (let x = -18; x <= 18; x += 6) for (const z of [-1, 4, 9]) k.panel(x, z, 2.4, 0.4); for (const x of [-17, -11, -3, 3]) for (const z of [-7, -15]) k.panel(x, z, 2, 0.3); for (const [x, z] of [[10, -11], [10, -17], [18, -11], [18, -17], [14, -6]]) k.panel(x, z);
  k.spawn = [[0, 18.5], [2, 19], [-2, 19], [0, 20]]; k.copSpawns = [[-32, 24], [32, 24], [-32, 30], [32, 30]]; k.quota = 38000;
  { const n = k.notes([[2, 0.87, 1.3], [7.5, 0.87, 5.35], [12, 1.07, 12.2]], [[21.4, 0.82, -10.4], [-8, 0.92, -5.2], [7.55, 0.82, -4.6]]), p = k.step('panel', 21.85, 1.4, -16.4, { face: 'w', needs: n }), w = k.step('wires', -21.85, 1.4, -15.4, { face: 'e' }), c = k.step('pc', 15.6, 0.98, -9.9, { name: 'Manager\'s computer', needs: [p, w], hard: true }); k.lock('High-value cage', [p, w, c]); k.step('wipe', 14.15, 1.3, -16.6, { face: 'e' }); k.laser(6.1, -15.6, 13.9, -15.6); k.laser(6.1, -9.2, 13.9, -9.2); }
}

function ledger(k, D) {
  k.street([-30, -28, 30, 30], 12.1);
  const W = 0xcfc6b4, P = 0xb7c4c0, S = 0x8d93a6;
  k.floor(-18, -1, 18, 12, 'tile', 0xdcd3c4); k.floor(-18, -16, 18, -1, 'tile', 0xa3a6b2); k.floor(-6, 5, 6, 11.5, 'carpet', 0x2f5548); k.floor(0, -16, 12, -7, 'concrete', 0x7f828d); k.roof(-18, -16, 18, 12, 0xc4c0b8);
  k.wall(-18, 12, 18, 12, W, [{ k: 'win', p: 7, w: 7 }, { k: 'gap', p: 18, w: 2.6 }, { k: 'win', p: 29, w: 7 }]); k.wall(-18, -16, -18, 12, W); k.wall(18, -16, 18, 12, W);
  k.wall(-18, -16, 18, -16, W, [{ k: 'door', p: 33, w: 1.2, lock: 'pick', name: 'Rear exit' }]); k.backLight(15, -16);
  k.wall(-18, -1, 18, -1, P, [{ k: 'door', p: 3, w: 1.1, lock: 'pick', name: 'Staff hall' }, { k: 'door', p: 33, w: 1.1, lock: 'card', name: 'Cash room' }]);
  k.wall(-18, -4, 0, -4, S, [{ k: 'door', p: 5, w: 1.1, lock: 'pick', name: 'Manager' }, { k: 'door', p: 14, w: 1.1, lock: 'pick', name: 'Security' }]); k.wall(-8, -16, -8, -4, S); k.wall(0, -16, 0, -4, S); k.wall(-8, -10, 0, -10, S, [{ k: 'door', p: 4, w: 1.1, name: 'Break room' }]);
  k.wall(0, -7, 12, -7, 0x59606e, [{ k: 'door', p: 6, w: 1.6, lock: 'time', name: 'Bank vault' }]); k.wall(12, -16, 12, -1, S, [{ k: 'door', p: 11.5, w: 1.1, name: 'Cash room' }]);
  k.staff.push([-18, -16, 18, -1.1], [-9, -0.9, 9, 1.4]);
  k.box(0, 2, 17, 0.8, 1.1, 0x4a3a2e, { opaque: false }); k.box(0, 2, 17.1, 0.9, 0.05, 0xe9e0c8, { y: 1.1, solid: false }); for (const x of [-6, -2, 2, 6]) { k.box(x + 2, 2, 0.06, 0.7, 0.8, 0x9fd8e8, { y: 1.15, glass: true, solid: false }); }
  for (const x of [-5, 0, 5]) k.add({ type: 'till', x, y: 1.28, z: 2, face: 'n', name: 'Teller drawer', val: 1700 });
  for (const [x, z] of [[-14, 5], [14, 5]]) { k.box(x, z, 2, 1, 0.76, 0x7b5a3e, { opaque: false }); k.deco(x, 0.98, z, 0.5, 0.34, 0.05, 0x1c1f29); } k.pocket(-13.4, 0.84, 5, 'Fountain pen', 420, 'card'); k.pocket(14.6, 0.84, 5, 'Work phone', 520, 'phone');
  for (const x of [-3, 0, 3]) k.box(x, 6.5, 0.12, 0.12, 0.95, 0xd8b25a, { opaque: false }); k.plant(-16.8, 11); k.plant(16.8, 11); k.plant(-2.6, 11.2); k.plant(2.6, 11.2); for (const x of [-10, 10]) k.box(x, 9, 0.9, 0.9, 3.4, 0xe4dccb);
  k.sign('FIRST LEDGER BANK', 0, 4.1, 12.25, 11, 1.2, { bg: '#14382c', fg: '#f3d9a0', glow: true }); k.sign('STAFF ONLY', -15, 2.55, -0.87, 1.3, 0.28, { bg: '#ff4438', fg: '#fff' }); k.sign('VAULT', 6, 2.6, -6.87, 1.2, 0.3);
  k.box(-13, -14.6, 2.4, 0.9, 0.76, 0x7b5a3e, { opaque: false }); k.add({ type: 'hack', x: -13, y: 1, z: -14.6, name: 'Vault time lock', target: 'Bank vault', total: 40 }); k.plant(-17.3, -15.2); k.box(-17.3, -9, 0.7, 2.4, 0.8, 0x7b5a3e, { opaque: false }); k.pocket(-17.3, 0.9, -8.4, 'Gold lighter', 1300, 'watch');
  k.desk(-1.5, -4.6, 2.4, 0.7); k.add({ type: 'console', x: -1.9, y: 1, z: -4.7, name: 'Camera recorder', flip: true }); k.box(-7.2, -15, 1, 1.2, 0.8, 0x6b7080, { opaque: false }); k.box(-3, -13.5, 1.6, 1, 0.76, 0xe9e4da, { opaque: false }); k.pocket(-3, 0.84, -13.4, 'Lottery syndicate jar', 900, 'tin');
  const c = k.pick([[-17.3, 0.86, -9.6], [-7.2, 0.86, -14.9], [-3.4, 0.82, -13.7]]); k.add({ type: 'keycard', x: c[0], y: c[1], z: c[2], name: 'Staff keycard' });
  for (const [x, z] of [[1.4, -9], [1.4, -11.5], [1.4, -14], [3.6, -15]]) k.bag(x, z, 'Vault cash', 6500, 'cash'); for (const [x, z] of [[10.6, -9], [10.6, -11.5], [10.6, -14]]) k.bag(x, z, 'Gold bars', 9500, 'gold'); const s = k.safe(7.4, -15.3, 's', 'Deposit safe'); k.bag(7.1, -14.1, 'Safe-deposit jewels', 16000, 'gem', s); k.box(6, -11.5, 1.6, 3, 0.9, 0x6b7080, { opaque: false });
  k.rack(17.4, -9, 0.8, 5); k.bag(13.2, -13.5, 'ATM refill cash', 5200, 'cash'); k.bag(13.2, -8.5, 'ATM refill cash', 5200, 'cash'); k.crate(17, -15, 0.9); k.add({ type: 'fuse', x: 18.2, y: 1.4, z: -10, face: 'e', name: 'Fuse box' });
  k.cam(-17.6, 11.6, -4, 4); k.cam(17.6, 11.6, 4, 4); k.cam(-17.6, -1.4, 0, -2.5, 0.3); k.cam(11.6, -4.6, 3, -3.6, 0.5); k.cam(0.4, -15.6, 7, -10); k.cam(17.6, -1.4, 14.5, -9, 0.3);
  k.npc('clerk', [[-3.5, 0.5]], { face: [-3.5, 8] }); k.npc('clerk', [[3.5, 0.5]], { face: [3.5, 8] }); k.npc('civ', [[0, 7.5], [-4, 4.2], [8, 7]]); k.npc('civ', [[5, 3.9], [-7, 8], [12, 8]]); k.npc('civ', [[-12, 8], [-1, 3.9], [7, 10]]); k.npc('civ', [[-24, 14], [24, 14]]); k.npc('civ', [[14, 7], [2, 4.2], [-13, 7]]);
  k.npc('guard', [[0, 10], [13, 9], [13, 3], [-13, 3], [-13, 9]]); k.npc('guard', [[-15, 0.4], [-15, -2.5], [8, -2.5], [6, -5], [-10, -2.5]]); k.npc('guard', [[14.5, -4], [14.8, -12], [10, -4.5], [3, -3.5]]); k.npc('guard', [[-13, -7], [-13, -12], [-13, -2.5], [2, -2.5]]);
  if (D.guards > 0) k.npc('guard', [[20.5, 6], [20.5, -18], [-20.5, -18], [-20.5, 6]]); if (D.guards > 1) k.npc('guard', [[-4, -8], [-4, -12], [-4, -2.5], [9, -2.5]]);
  k.van(23, -22.5, 23, -18.2); k.car(-14, 19, 0x2b2d36); k.car(10, 19, 0xb0522d); k.car(0, 25, 0xdfe3e6); k.box(3, -17.2, 2, 1.1, 1.3, 0x2f7549);
  k.lamp(-20, 13); k.lamp(20, 13); k.light(-9, 3, 6, 0xfff0d8, 28, 17); k.light(9, 3, 6, 0xfff0d8, 28, 17); k.light(6, 3, -11.5, 0xe6f0ff, 18, 11); k.light(-13, 3, -9, 0xffd9a0, 16, 10); k.light(-3, 3, -5, 0xcfe0ff, 14, 11); k.light(14, 3, -8, 0xcfe0ff, 14, 10);
  for (const x of [-14, -7, 0, 7, 14]) for (const z of [1, 5, 9]) k.panel(x, z, 1.2, 0.4); for (const [x, z] of [[-12, -2.5], [-3, -2.5], [6, -4.5], [-13, -10], [-4, -7], [-4, -13], [4, -11], [9, -11], [15, -6], [15, -12]]) k.panel(x, z);
  k.spawn = [[0, 16], [2, 16.5], [-2, 16.5], [0, 17.5]]; k.copSpawns = [[-28, 21], [28, 21], [-28, 27], [28, 27]]; k.quota = 45000;
  { k.box(-7.55, -7.4, 0.7, 1.3, 0.76, 0x7b5a3e, { opaque: false }); const n = k.notes([[-14.6, 0.78, 5.25], [13.4, 0.78, 5.25]], [[-2.5, 0.78, -13.3], [-12.2, 0.78, -14.5]]), p = k.step('panel', -0.15, 1.4, -7.6, { face: 'w', needs: n }), w = k.step('wires', 17.85, 1.4, -4.2, { face: 'w' }), c = k.step('pc', -7.5, 0.98, -7.4, { name: 'Bank server', needs: [p, w], own: true, face: 'e', hard: true }); k.lock('Vault time lock', [p, w, c]); k.lock('Bank vault', [p, w, c]); k.step('wipe', -6.4, 1.3, -9.85, { face: 's' }); k.laser(0.1, -8, 11.9, -8); k.laser(0.1, -13.1, 11.9, -13.1); }
}

export const MAPS = {
  owl: { name: 'Owl & Sons', kind: 'Corner store', build: owl, quota: 6000, size: 'Small', tip: 'One tired guard, two tills and an office safe. The back door is on the alley side. Turn off the alarm and hack the office before you touch the safe.' },
  halden: { name: 'Halden & Vey', kind: 'Jeweller', build: halden, quota: 22000, size: 'Medium', tip: 'The vault needs a keycard, a dead alarm and a hacked computer. Smashing glass is loud; cutting it is not.' },
  voltage: { name: 'Voltage', kind: 'Electronics warehouse', build: voltage, quota: 38000, size: 'Large', tip: 'Big floor, heavy bags. The cage behind the shop holds the real money, behind two sets of lasers.' },
  ledger: { name: 'First Ledger', kind: 'Bank', build: ledger, quota: 45000, size: 'Large', tip: 'Kill the alarm, hack the server, then start the vault\'s time lock. Or drill the door and hold out.' },
};
export function buildMap(id, seed, diff) { const k = new Kit(seed); MAPS[id].build(k, diff); return k; }

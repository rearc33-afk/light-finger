// Everything visual is generated here: textures, merged level geometry, people, guns, loot.
import * as T from '../vendor/three.js';
import { WEAPONS, FINISHES } from './data.js';

const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export const mat = (col, o = {}) => memo('m' + col + JSON.stringify(o), () => new T.MeshStandardMaterial({ color: col, roughness: o.r ?? 0.75, metalness: o.m ?? 0, emissive: o.e ?? 0, emissiveIntensity: o.ei ?? 1, transparent: !!o.t, opacity: o.t ?? 1 }));
export const glowMat = (col) => memo('g' + col, () => new T.MeshBasicMaterial({ color: col }));
const BOX = new T.BoxGeometry(1, 1, 1);
export const mbox = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new T.Mesh(BOX, m); b.scale.set(w, h, d); b.position.set(x, y, z); return b; };

function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const speck = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
const TEX = {
  tile: [2, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#f2f2f2' : '#dcdcdc'; g.fillRect(i * w / 2 + 2, j * h / 2 + 2, w / 2 - 4, h / 2 - 4); } speck(g, w, h, 500, 0.05); }],
  concrete: [4, (g, w, h) => { g.fillStyle = '#ddd'; g.fillRect(0, 0, w, h); speck(g, w, h, 4000, 0.06); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }],
  asphalt: [5, (g, w, h) => { g.fillStyle = '#ccc'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, 0.12); }],
  slab: [2, (g, w, h) => { g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, h); speck(g, w, h, 1500, 0.07); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); }],
  wood: [2.4, (g, w, h) => { for (let i = 0; i < 8; i++) { const v = 200 + Math.random() * 45; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, i * h / 8, w, h / 8 - 1.5); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect((i * 97) % w, i * h / 8, 2, h / 8); for (let j = 0; j < 14; j++) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, i * h / 8 + Math.random() * h / 8, w, 1); } } }],
  carpet: [1.5, (g, w, h) => { g.fillStyle = '#ddd'; g.fillRect(0, 0, w, h); speck(g, w, h, 12000, 0.1); }],
  ceil: [1.2, (g, w, h) => { g.fillStyle = '#eee'; g.fillRect(0, 0, w, h); speck(g, w, h, 900, 0.08); g.strokeStyle = '#999'; g.lineWidth = 5; g.strokeRect(0, 0, w, h); }],
};
const floorTex = (k) => memo('t' + k, () => { const t = canvasTex(256, 256, TEX[k][1]); t.wrapS = t.wrapT = T.RepeatWrapping; return t; });
export function signTex(s) { return canvasTex(1024, Math.max(64, Math.round(1024 * s.h / s.w)), (g, w, h) => { g.fillStyle = s.bg; g.fillRect(0, 0, w, h); g.fillStyle = s.fg; let f = h * 0.78; do { g.font = `700 ${f}px "Barlow Condensed", sans-serif`; f *= 0.95; } while (g.measureText(s.text).width > w * 0.9); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.text, w / 2, h * 0.54); }); }

// Merge many coloured boxes into one mesh. Lower vertices are darkened as cheap contact shading.
function mergeBoxes(list, shade = true) {
  const n = list.length, base = new T.BoxGeometry(1, 1, 1), bp = base.attributes.position.array, bn = base.attributes.normal.array, bi = base.index.array, V = 24;
  const pos = new Float32Array(n * V * 3), nor = new Float32Array(n * V * 3), col = new Float32Array(n * V * 3), idx = new Uint32Array(n * 36), c = new T.Color();
  list.forEach((b, i) => {
    c.set(b.col); const low = shade && b.y - b.h / 2 < 0.4 ? 0.62 : 0.9;
    for (let v = 0; v < V; v++) { const o = (i * V + v) * 3, q = v * 3, k = shade ? (bp[q + 1] < 0 ? low : 1) : 1; pos[o] = b.x + bp[q] * b.w; pos[o + 1] = b.y + bp[q + 1] * b.h; pos[o + 2] = b.z + bp[q + 2] * b.d; nor[o] = bn[q]; nor[o + 1] = bn[q + 1]; nor[o + 2] = bn[q + 2]; col[o] = c.r * k; col[o + 1] = c.g * k; col[o + 2] = c.b * k; }
    for (let j = 0; j < 36; j++) idx[i * 36 + j] = bi[j] + i * V;
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); return g;
}

export function buildLevel(k, quality) {
  const root = new T.Group(), out = { root, lights: [], doors: [], items: [], cams: [] };
  const vc = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  const add = (list, m, cast) => { if (!list.length) return null; const mesh = new T.Mesh(mergeBoxes(list, m === vc), m); mesh.castShadow = cast; mesh.receiveShadow = m === vc; mesh.matrixAutoUpdate = false; root.add(mesh); return mesh; };
  add(k.solids.filter((b) => !b.noShadow), vc, true); add(k.solids.filter((b) => b.noShadow), vc, false); add(k.decor, vc, false);
  out.glow = new T.MeshBasicMaterial({ vertexColors: true }); add(k.glows, out.glow, false);
  const gl = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.3, depthWrite: false }); add(k.glass, gl, false);
  k.floors.forEach((f, i) => {
    const w = f.x1 - f.x0, d = f.z1 - f.z0, g = new T.PlaneGeometry(w, d), uv = g.attributes.uv, s = TEX[f.tex][0]; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * w / s, uv.getY(j) * d / s);
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: floorTex(f.tex), color: f.col, roughness: f.tex === 'tile' ? 0.52 : f.tex === 'wood' ? 0.45 : 0.9 }));
    m.rotation.x = f.ceil ? Math.PI / 2 : -Math.PI / 2; m.position.set((f.x0 + f.x1) / 2, f.y ?? i * 0.004, (f.z0 + f.z1) / 2); m.receiveShadow = !f.ceil; root.add(m);
  });
  for (const r of k.roofs) { const m = mbox(r.x1 - r.x0 + 0.5, 0.25, r.z1 - r.z0 + 0.5, mat(0x35324a), (r.x0 + r.x1) / 2, 3.55, (r.z0 + r.z1) / 2); root.add(m); }
  for (const s of k.signs) { const m = new T.Mesh(new T.PlaneGeometry(s.w, s.h), s.glow ? new T.MeshBasicMaterial({ map: signTex(s) }) : new T.MeshStandardMaterial({ map: signTex(s), roughness: 0.6 })); m.position.set(s.x, s.y, s.z); m.rotation.y = s.ry; root.add(m); if (s.glow && s.y > 3) root.add(mbox(s.w + 0.2, s.h + 0.2, 0.12, mat(0x17131f), s.x, s.y, s.z - 0.08)); }
  for (const l of k.lasers || []) { const w = Math.hypot(l.x1 - l.x0, l.z1 - l.z0); l.mesh = new T.Group(); for (const y of [0.3, 0.75, 1.2, 1.7]) l.mesh.add(mbox(w, 0.022, 0.022, glowMat(0xff2a2a), 0, y, 0)); l.mesh.position.set((l.x0 + l.x1) / 2, 0, (l.z0 + l.z1) / 2); l.mesh.rotation.y = -Math.atan2(l.z1 - l.z0, l.x1 - l.x0); root.add(l.mesh); }
  const max = { low: 0, medium: 6, high: 12 }[quality];
  const ls = [...k.lights].sort((a, b) => a.out - b.out).slice(0, max);
  for (const l of ls) { const p = new T.PointLight(l.col, l.i, l.dist, 1.6); p.position.set(l.x, l.out ? l.y : 2.45, l.z); p.userData = { i: l.i, out: l.out }; root.add(p); out.lights.push(p); }
  for (const it of k.inter) { const m = interMesh(it); it.mesh = m; if (m) { m.position.x += it.x; m.position.z += it.z; root.add(m); if (it.req !== undefined) m.visible = false; } }
  for (const c of k.cams) { const g = new T.Group(), head = new T.Group(); g.add(mbox(0.08, 0.35, 0.08, mat(0xdfe3e6), 0, 0.2, 0)); head.add(mbox(0.16, 0.16, 0.36, mat(0xdfe3e6)), mbox(0.12, 0.12, 0.04, mat(0x14151c, { r: 0.1 }), 0, 0, -0.19)); const led = mbox(0.035, 0.035, 0.02, glowMat(0x7cf2b0), 0.05, 0.06, -0.2); head.add(led); head.rotation.order = 'YXZ'; g.add(head); g.position.set(c.x, c.y, c.z); root.add(g); c.head = head; c.led = led; }
  return out;
}

const faceY = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };
function interMesh(it) {
  const g = new T.Group();
  if (it.type === 'door') {
    const card = it.lock === 'card' || it.lock === 'time', piv = new T.Group(), m = card ? mat(0x59606e, { r: 0.35, m: 0.6 }) : mat(0x6d5674), w = it.w;
    const leaf = mbox(w - 0.02, 2.23, card ? 0.12 : 0.07, m, w / 2, 1.115, 0); leaf.castShadow = true; piv.add(leaf, mbox(w - 0.3, 0.8, card ? 0.14 : 0.085, mat(card ? 0x454b58 : 0x5b4662), w / 2, 1.6, 0));
    for (const s of [-1, 1]) piv.add(mbox(0.16, 0.04, 0.05, mat(0xd8d2b0, { r: 0.3, m: 0.7 }), w - 0.18, 1.05, s * 0.09)); piv.position.x = -w / 2; g.add(piv);
    if (it.lock !== 'none') { it.lamp = mbox(0.08, 0.05, 0.26, glowMat(card ? 0xffb03a : 0xff4438), w - 0.18, 1.25, 0); piv.add(it.lamp); }
    if (!it.alongX) g.rotation.y = Math.PI / 2; it.piv = piv; return g;
  }
  if (it.type === 'pocket' || it.type === 'keycard') { const o = lootMesh(it.type === 'keycard' ? 'keycard' : it.model); o.position.y = it.y; o.rotation.y = it.id * 1.7; g.add(o); return g; }
  if (it.type === 'bag') { const o = lootMesh(it.model, true); g.add(o); g.rotation.y = it.id * 0.9; return g; }
  if (it.type === 'till') { g.add(mbox(0.42, 0.14, 0.42, mat(0x2b2d36), 0, 1.17, 0), mbox(0.36, 0.26, 0.05, mat(0x2b2d36), 0, 1.42, -0.1), mbox(0.3, 0.2, 0.01, glowMat(0x7cf2b0), 0, 1.42, -0.07)); it.drawer = mbox(0.36, 0.09, 0.3, mat(0x8d95a3), 0, 1.15, 0.08); g.add(it.drawer); g.rotation.y = faceY[it.face] || 0; return g; }
  if (it.type === 'case') { it.glassM = mbox(it.w, 0.34, it.d, mat(0xbfe8f5, { t: 0.22, r: 0.05 }), 0, 1.03, 0); it.goods = new T.Group(); const n = Math.max(it.w, it.d) > 1.5 ? 5 : 1; for (let i = 0; i < n; i++) { const o = lootMesh('gem'), p = n === 1 ? 0 : (i - 2) * 0.36; o.position.set(it.w >= it.d ? p : 0, 0.9, it.w >= it.d ? 0 : p); if (n === 1) o.scale.setScalar(2); it.goods.add(o); } g.add(it.glassM, it.goods); return g; }
  if (it.type === 'safe') { it.piv = new T.Group(); it.piv.position.x = -0.38; it.piv.add(mbox(0.76, 0.95, 0.07, mat(0x59606e, { m: 0.5, r: 0.4 }), 0.38, 0.6, 0)); const dial = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.05, 20), mat(0xd8d2b0, { m: 0.8, r: 0.25 })); dial.rotation.x = Math.PI / 2; dial.position.set(0.38, 0.72, 0.05); it.piv.add(dial, mbox(0.24, 0.03, 0.03, mat(0xd8d2b0, { m: 0.8, r: 0.25 }), 0.38, 0.45, 0.05)); g.add(it.piv); g.rotation.y = faceY[it.face]; return g; }
  if (it.type === 'hack') { g.add(mbox(0.5, 0.34, 0.04, mat(0x14151c), 0, 1.0, 0)); it.scr = mbox(0.45, 0.29, 0.01, glowMat(0x3f8fd2), 0, 1.0, 0.026); g.add(it.scr, mbox(0.4, 0.02, 0.15, mat(0x14151c), 0, 0.78, 0.2)); return g; }
  if (it.type === 'console') { for (let i = -1; i < 2; i++) { g.add(mbox(0.42, 0.28, 0.04, mat(0x14151c), i * 0.46, 1.35, -0.05)); it['s' + i] = mbox(0.38, 0.24, 0.01, glowMat(0x4f8f78), i * 0.46, 1.35, -0.025); g.add(it['s' + i]); } if (it.flip ?? (it.z > -4 && it.z < 0)) g.rotation.y = Math.PI; return g; }
  if (it.type === 'note') { it.paper = mbox(0.17, 0.012, 0.13, mat(0xffe88a, { e: 0x8a7420, ei: 0.7 }), 0, it.y, 0); g.add(it.paper, mbox(0.1, 0.014, 0.012, mat(0x3a3420), 0, it.y + 0.002, -0.02), mbox(0.12, 0.014, 0.012, mat(0x3a3420), 0, it.y + 0.002, 0.02)); g.rotation.y = 0.5; return g; }
  if (it.type === 'pc') { if (it.own) g.add(mbox(0.52, 0.36, 0.04, mat(0x14151c), 0, 0.98, 0), mbox(0.42, 0.02, 0.15, mat(0x14151c), 0, 0.78, 0.2)); it.scr = mbox(0.45, 0.29, 0.012, glowMat(0xffa04a), 0, 0.98, it.own ? 0.026 : -0.05); g.add(it.scr); g.rotation.y = it.face ? faceY[it.face] : 0; return g; }
  if (it.type === 'panel') { g.add(mbox(0.34, 0.46, 0.08, mat(0xdfe3e6), 0, 1.4, 0)); it.scr = mbox(0.26, 0.1, 0.02, glowMat(0xff4438), 0, 1.54, 0.045); g.add(it.scr); for (let i = 0; i < 9; i++) g.add(mbox(0.06, 0.05, 0.02, mat(0x59606e), (i % 3 - 1) * 0.085, 1.42 - Math.floor(i / 3) * 0.075, 0.045)); g.rotation.y = faceY[it.face]; return g; }
  if (it.type === 'wires') { g.add(mbox(0.5, 0.42, 0.1, mat(0x59606e), 0, 1.4, 0), mbox(0.42, 0.34, 0.02, mat(0x17181f), 0, 1.4, 0.05)); [0xff5a4a, 0x4aa8ff, 0x5fe08a, 0xffe04a, 0xf1f3f0].forEach((c, i) => g.add(mbox(0.025, 0.32, 0.025, mat(c, { e: c, ei: 0.35 }), (i - 2) * 0.075, 1.4, 0.065))); it.scr = mbox(0.05, 0.05, 0.02, glowMat(0xff4438), 0.2, 1.65, 0.03); g.add(it.scr); g.rotation.y = faceY[it.face]; return g; }
  if (it.type === 'wipe') { g.add(mbox(0.46, 0.8, 0.12, mat(0x23262f), 0, 1.3, 0)); for (let i = 0; i < 4; i++) g.add(mbox(0.38, 0.12, 0.02, mat(0x3a3e4a), 0, 1.02 + i * 0.17, 0.062), mbox(0.03, 0.03, 0.02, glowMat(0x4aa8ff), 0.14, 1.02 + i * 0.17, 0.075)); it.scr = mbox(0.3, 0.05, 0.02, glowMat(0xffa04a), 0, 1.64, 0.062); g.add(it.scr); g.rotation.y = faceY[it.face]; return g; }
  if (it.type === 'fuse') { g.add(mbox(0.5, 0.7, 0.14, mat(0x6b7080), 0, 1.4, 0), mbox(0.12, 0.12, 0.02, mat(0xf2c230), 0, 1.5, 0.08)); g.rotation.y = faceY[it.face]; return g; }
  return null;
}

export function lootMesh(kind, big) {
  const g = new T.Group(), gold = mat(0xf0b93a, { m: 0.75, r: 0.25 }), a = (...m) => g.add(...m);
  if (big) {
    if (kind === 'gold') for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) a(mbox(0.2, 0.12, 0.42, gold, (i - (2 - r) / 2) * 0.23, 0.07 + r * 0.13, 0));
    else if (kind === 'cash') for (let i = 0; i < 9; i++) a(mbox(0.24, 0.1, 0.14, mat(i % 2 ? 0x6fae7a : 0x86c08f), (i % 3 - 1) * 0.26, 0.05 + Math.floor(i / 3) * 0.11, 0), mbox(0.06, 0.102, 0.142, mat(0xf1f3f0), (i % 3 - 1) * 0.26, 0.05 + Math.floor(i / 3) * 0.11, 0));
    else if (kind === 'gem') { a(mbox(0.5, 0.2, 0.34, mat(0x2b1f4a), 0, 0.1, 0)); for (let i = 0; i < 6; i++) { const m = new T.Mesh(memo('oct', () => new T.OctahedronGeometry(0.07)), mat(0xaef0ff, { r: 0.05, m: 0.2, e: 0x2a6070 })); m.position.set((i % 3 - 1) * 0.14, 0.25, (i > 2 ? 0.07 : -0.07)); a(m); } }
    else if (kind === 'tv') a(mbox(1.0, 0.65, 0.2, mat(0xc79a66), 0, 0.33, 0), mbox(0.8, 0.4, 0.21, mat(0x2f5d8a), 0, 0.35, 0));
    else a(mbox(0.62, 0.48, 0.46, mat(0xb98a56), 0, 0.24, 0), mbox(0.63, 0.485, 0.1, mat(0xe8c81e), 0, 0.24, 0)); return g;
  }
  if (kind === 'phone') a(mbox(0.09, 0.015, 0.17, mat(0x17181f, { r: 0.2 }))); else if (kind === 'laptop') a(mbox(0.34, 0.02, 0.24, mat(0xb8bcc6, { m: 0.6, r: 0.3 })), mbox(0.34, 0.22, 0.015, mat(0xb8bcc6, { m: 0.6, r: 0.3 }), 0, 0.11, -0.12), mbox(0.31, 0.19, 0.01, glowMat(0x4f9ad8), 0, 0.115, -0.11));
  else if (kind === 'card') a(mbox(0.16, 0.05, 0.1, mat(0xff6b5a)), mbox(0.16, 0.02, 0.1, mat(0xf2c230), 0, 0.035, 0)); else if (kind === 'keycard') a(mbox(0.11, 0.012, 0.07, mat(0xffb03a, { e: 0x7a4a00 })), mbox(0.11, 0.014, 0.015, mat(0x17181f), 0, 0, 0.02));
  else if (kind === 'watch') { const m = new T.Mesh(memo('tor', () => new T.TorusGeometry(0.045, 0.012, 6, 18)), gold); m.rotation.x = Math.PI / 2.4; a(m, mbox(0.04, 0.02, 0.04, mat(0xf1f3f0), 0, 0.01, 0.045)); }
  else if (kind === 'gem') { const m = new T.Mesh(memo('oct', () => new T.OctahedronGeometry(0.07)), mat(0xaef0ff, { r: 0.05, m: 0.2, e: 0x2a6070 })); m.scale.setScalar(0.7); m.position.y = 0.05; const r = new T.Mesh(memo('tor', () => new T.TorusGeometry(0.045, 0.012, 6, 18)), gold); r.rotation.x = Math.PI / 2; a(m, r); }
  else if (kind === 'cash') a(mbox(0.2, 0.08, 0.1, mat(0x86c08f))); else a(mbox(0.12, 0.16, 0.12, mat(0x58c9a0)), mbox(0.125, 0.06, 0.125, mat(0xf1f3f0)));
  return g;
}
export function bodybag() { const g = new T.Group(), m = new T.Mesh(memo('bbag', () => new T.CapsuleGeometry(0.24, 1.15, 4, 10)), mat(0x1d1f27, { r: 0.5 })); m.rotation.z = Math.PI / 2; m.position.y = 0.2; m.scale.z = 1.1; m.castShadow = true; g.add(m, mbox(1.3, 0.02, 0.03, mat(0x9aa2ae, { m: 0.8, r: 0.3 }), 0, 0.44, 0)); return g; }
export function duffel() { const g = new T.Group(), c = memo('duf', () => new T.CapsuleGeometry(0.2, 0.42, 4, 10)), m = new T.Mesh(c, mat(0x2b2d36)); m.rotation.z = Math.PI / 2; m.position.y = 0.2; m.castShadow = true; g.add(m, mbox(0.05, 0.415, 0.415, mat(0xe8c81e), -0.14, 0.2, 0), mbox(0.05, 0.415, 0.415, mat(0xe8c81e), 0.14, 0.2, 0)); return g; }

// ---------- People ----------
const SKIN = [0xf0c8a0, 0xd9a273, 0xa86f45, 0x7a4a2c, 0xf5d5b8], HAIR = [0x2a1d18, 0x4a3020, 0x8a5a2b, 0xb8a080, 0x16141a], CLOTH = [0x3f8fd2, 0xd9483b, 0x58c9a0, 0xe8853a, 0x7a4a9e, 0xf0a0b8, 0xe9e4da];
const SWAT = { heavy: 0x20242e, shield: 0x20242e, taser: 0xd8b020, sniper: 0x4d5a3a, breacher: 0x7a2a24, striker: 0x8d949c, jugger: 0x3b2f24 }; // The color of each special unit.
export function person(type, n = 0, maskCol) {
  const g = new T.Group(), cap = (r, l) => memo('c' + r + l, () => new T.CapsuleGeometry(r, l, 3, 9)), sph = (r) => memo('s' + r, () => new T.SphereGeometry(r, 14, 10)), M = (geo, m, x, y, z, p = g) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const skin = mat(SKIN[(n * 7) % 5]); let top, leg;
  if (type === 'guard') { top = mat(0xe9e4da); leg = mat(0x23263a); } else if (type === 'cop') { top = mat(0x27406e); leg = mat(0x1a2036); } else if (SWAT[type]) { top = mat(SWAT[type]); leg = mat(0x20242e); } else if (type === 'robber') { top = mat(0x2a2838); leg = mat(0x1d1c28); } else if (type === 'clerk') { top = mat(0x7a4a9e); leg = mat(0x2b2d36); } else { top = mat(CLOTH[(n * 3) % 7]); leg = mat([0x3a4a6a, 0x4a4038, 0x2b2d36][n % 3]); }
  const body = new T.Group(); g.add(body); const torso = M(cap(0.2, 0.34), top, 0, 1.18, 0, body); torso.scale.set(1.12, 1, 0.78);
  const head = new T.Group(); head.position.y = 1.62; body.add(head); const hm = M(sph(0.135), maskCol ? mat(maskCol, { r: 0.5 }) : skin, 0, 0.02, 0, head); hm.scale.set(0.95, 1.12, 1);
  if (maskCol) { for (const s of [-1, 1]) head.add(mbox(0.06, 0.035, 0.03, mat(0x14151c), s * 0.052, 0.04, -0.125)); head.add(mbox(0.12, 0.018, 0.03, mat(0x14151c), 0, -0.05, -0.122)); const hood = M(sph(0.16), mat(0x2a2838), 0, 0.045, 0.045, head); hood.scale.set(1, 1.1, 0.95); }
  else { for (const s of [-1, 1]) head.add(mbox(0.022, 0.03, 0.02, mat(0x14151c), s * 0.05, 0.03, -0.13)); const hr = mat(HAIR[(n * 3) % 5]); if (type === 'guard' || type === 'cop') { const c = mat(type === 'cop' ? 0x1a2036 : 0x23263a); head.add(mbox(0.27, 0.1, 0.28, c, 0, 0.15, 0.01), mbox(0.24, 0.02, 0.12, c, 0, 0.11, -0.17)); } else if (SWAT[type]) { M(sph(type === 'jugger' ? 0.21 : 0.175), mat(type === 'jugger' ? SWAT.jugger : 0x20242e, { r: 0.4 }), 0, 0.045, 0.02, head); head.add(mbox(0.22, 0.1, 0.03, mat(type === 'jugger' ? 0xd9483b : 0x7fa8c8, { r: 0.1 }), 0, 0.03, type === 'jugger' ? -0.195 : -0.155)); } else { const h = M(sph(0.145), hr, 0, 0.06, 0.035, head); h.scale.set(1, n % 2 ? 1.25 : 0.95, 0.95); if (n % 2) h.position.y = 0.0; } }
  if (type === 'guard' || type === 'cop') { body.add(mbox(0.07, 0.07, 0.02, mat(0xf0b93a, { m: 0.8, r: 0.25 }), 0.1, 1.3, -0.165), mbox(0.09, 0.14, 0.05, mat(0x14151c), -0.13, 1.32, -0.15)); if (type === 'guard') body.add(mbox(0.05, 0.3, 0.02, mat(0x23263a), 0, 1.25, -0.165)); }
  if (type === 'jugger') { body.add(mbox(0.66, 0.62, 0.5, mat(0x2a2219), 0, 1.2, 0), mbox(0.5, 0.36, 0.06, mat(0x4a3b2c), 0, 1.24, -0.27)); for (const s of [-1, 1]) body.add(mbox(0.22, 0.16, 0.3, mat(0x2a2219), s * 0.36, 1.46, 0)); } if (type === 'breacher') for (let i = 0; i < 4; i++) body.add(mbox(0.05, 0.09, 0.05, mat(0xd9483b), -0.15 + i * 0.1, 1.08, -0.19)); if (['heavy', 'cop', 'shield', 'taser', 'breacher', 'striker'].includes(type)) body.add(mbox(0.46, 0.4, 0.34, mat(0x14181f), 0, 1.2, 0)); if (type === 'clerk') body.add(mbox(0.3, 0.42, 0.03, mat(0xe9e4da), 0, 1.02, -0.155));
  body.add(mbox(0.4, 0.07, 0.3, mat(0x14151c), 0, 0.9, 0));
  const limb = (x, y, r, l, m, end, endCol) => { const p = new T.Group(); p.position.set(x, y, 0); body.add(p); M(cap(r, l), m, 0, -l / 2 - r * 0.4, 0, p); end === 'foot' ? p.add(mbox(0.12, 0.09, 0.25, mat(0x14151c), 0, -l - r - 0.05, -0.05)) : M(sph(0.055), endCol, 0, -l - r - 0.03, 0, p); return p; };
  const glove = type === 'robber' && maskCol ? mat(0x14151c) : skin;
  const u = { body, head, la: limb(-0.28, 1.4, 0.058, 0.42, top, 'hand', glove), ra: limb(0.28, 1.4, 0.058, 0.42, top, 'hand', glove), ll: limb(-0.11, 0.86, 0.078, 0.64, leg, 'foot'), rl: limb(0.11, 0.86, 0.078, 0.64, leg, 'foot'), t: 0, type };
  if (type === 'guard' || type === 'cop' || type === 'robber' || SWAT[type]) { u.gun = type === 'shield' ? shieldM() : type === 'guard' ? gun('pricecheck') : type === 'robber' ? new T.Group() : gun(type === 'cop' ? 'expresslane' : type === 'sniper' ? 'layaway' : type === 'taser' ? 'nightshift' : type === 'striker' ? 'bulkbuy' : type === 'breacher' ? 'doubledeal' : 'doorbuster'); u.gun.position.set(0, -0.56, -0.04); u.gun.rotation.x = -Math.PI / 2; u.gun.visible = false; u.ra.add(u.gun); }
  const sh = new T.Mesh(memo('blob', () => new T.CircleGeometry(0.36, 18)), memo('blobm', () => new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false }))); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);
  if (type === 'jugger') g.scale.setScalar(1.16); g.userData = u; return g;
}
const shieldM = () => { const g = new T.Group(), p = mbox(0.62, 1.05, 0.04, mat(0x1a2036, { r: 0.4 }), -0.2, 0, -0.3); g.add(p, mbox(0.34, 0.14, 0.05, mat(0x7fa8c8, { r: 0.1 }), -0.2, 0.3, -0.3), mbox(0.5, 0.09, 0.05, mat(0xf1f3f0), -0.2, 0, -0.3)); return g; };
export function gearMesh(type) { // Placed equipment, plus drills and hacking kits.
  const g = new T.Group(), dk = mat(0x23262f), a = (...m) => m.forEach((x) => { x.castShadow = true; g.add(x); });
  if (type === 'medbag') a(mbox(0.5, 0.28, 0.32, mat(0xd9483b), 0, 0.14, 0), mbox(0.2, 0.05, 0.02, mat(0xf1f3f0), 0, 0.15, 0.165), mbox(0.05, 0.2, 0.02, mat(0xf1f3f0), 0, 0.15, 0.166));
  else if (type === 'ammobag') a(mbox(0.55, 0.3, 0.32, mat(0x4d5a3a), 0, 0.15, 0), mbox(0.56, 0.05, 0.33, mat(0xe8c81e), 0, 0.2, 0));
  else if (type === 'ecm') a(mbox(0.26, 0.1, 0.18, dk, 0, 0.05, 0), mbox(0.012, 0.28, 0.012, dk, 0.09, 0.2, 0), mbox(0.012, 0.22, 0.012, dk, -0.09, 0.18, 0), mbox(0.05, 0.03, 0.02, glowMat(0x7cf2b0), 0, 0.07, 0.095));
  else if (type === 'mines') a(mbox(0.16, 0.1, 0.12, dk, 0, 0.05, 0), mbox(0.03, 0.03, 0.03, glowMat(0xff4438), 0, 0.11, 0));
  else if (type === 'sentry') { for (const r of [0, 2.1, 4.2]) { const l = mbox(0.04, 0.5, 0.04, dk, Math.sin(r) * 0.16, 0.22, Math.cos(r) * 0.16); l.rotation.set(-Math.cos(r) * 0.6, 0, Math.sin(r) * 0.6); a(l); } const h = new T.Group(); h.position.y = 0.56; h.add(mbox(0.2, 0.18, 0.3, mat(0xe8c81e)), mbox(0.06, 0.06, 0.4, dk, 0, 0, -0.3), mbox(0.12, 0.14, 0.16, dk, 0.15, -0.02, 0), mbox(0.04, 0.03, 0.02, glowMat(0x7cf2b0), 0, 0.06, -0.16)); g.add(h); g.userData.head = h; }
  else { g.add(mbox(0.24, 0.26, 0.56, mat(0xe8853a)), mbox(0.1, 0.1, 0.7, mat(0x9aa2ae, { m: 0.8, r: 0.3 })), mbox(0.3, 0.05, 0.3, dk, 0, -0.16, 0)); g.userData.led = mbox(0.08, 0.08, 0.58, glowMat(0x7cf2b0), 0, 0.17, 0); g.add(g.userData.led); }
  return g;
}
const D = (o, k, v, dt, s = 12) => { o.rotation[k] += (v - o.rotation[k]) * (1 - Math.exp(-s * dt)); };
// pose: walk | aim | radio | kneel | tied | down | phone | hands
export function animate(p, speed, pose, dt, crouch) {
  const u = p.userData, b = u.body; u.t += speed * dt * 3.1; const s = Math.sin(u.t) * Math.min(speed / 3, 1) * 0.85; let la = -s * 0.8, ra = s * 0.8, ll = s, rl = -s, bx = 0, by = Math.abs(Math.cos(u.t)) * Math.min(speed / 4, 1) * 0.05, tilt = speed > 3 ? -0.12 : 0;
  if (pose === 'aim') { la = 1.35; ra = 1.45; } if (pose === 'radio' || pose === 'phone') { la = 2.35; ra = 0; }
  if (pose === 'kneel' || pose === 'tied') { ll = rl = 0; by = -0.42; la = ra = pose === 'tied' ? -0.7 : 2.8; ll = -1.45; rl = -1.45; }
  if (crouch) { by = -0.36; ll += 0.75; rl += 0.2; tilt = -0.32; }
  if (pose === 'down') { bx = Math.PI / 2; by = 0.14; la = 0.4; ra = -0.3; ll = 0.1; rl = -0.1; }
  D(u.la, 'x', la, dt); D(u.ra, 'x', ra, dt); D(u.ll, 'x', ll, dt, 18); D(u.rl, 'x', rl, dt, 18); D(b, 'x', bx + tilt, dt, 9); b.position.y += (by - b.position.y) * (1 - Math.exp(-10 * dt)); u.la.rotation.z = pose === 'aim' ? 0.35 : 0; if (u.gun) u.gun.visible = pose === 'aim';
}

// ---------- Guns ----------
export function gun(id, mods = {}) {
  const w = WEAPONS[id], g = new T.Group(), body = mat((FINISHES[mods.finish] || FINISHES.stock)[1], { r: 0.42, m: 0.35 }), dk = mat(0x17181f, { r: 0.5, m: 0.4 }), st = mat(0x9aa2ae, { r: 0.25, m: 0.85 }), wd = mat(0x7b5a3e, { r: 0.6 });
  const B = (...a) => { const m = mbox(...a); g.add(m); return m; }, C = (r, l, m, x, y, z) => { const o = new T.Mesh(memo('cy' + r + l, () => new T.CylinderGeometry(r, r, l, 14)), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); g.add(o); return o; };
  let mz = -0.2, my = 0.03, rail = [0.07, -0.02], magZ = 0.03, magY = -0.1;
  const grip = (m = dk, z = 0.05) => { const o = B(0.032, 0.12, 0.05, m, 0, -0.065, z); o.rotation.x = 0.25; B(0.012, 0.035, 0.05, dk, 0, -0.022, z - 0.05); };
  switch (w.shape) {
    case 'pistol': grip(); B(0.034, 0.042, 0.21, body, 0, 0.03, -0.04); B(0.03, 0.02, 0.18, dk, 0, 0.002, -0.04); C(0.011, 0.04, st, 0, 0.033, -0.155); for (let i = 0; i < 4; i++) B(0.036, 0.03, 0.004, dk, 0, 0.03, 0.045 - i * 0.009); C(0.017, 0.12, dk, 0, 0.033, -0.21); mz = -0.28; my = 0.033; rail = [0.058, 0]; magZ = 0.065; magY = -0.13; break;
    case 'dart': grip(wd); B(0.034, 0.045, 0.14, body, 0, 0.025, 0); C(0.014, 0.22, st, 0, 0.035, -0.17); C(0.02, 0.09, mat(0x58c9a0, { r: 0.2 }), 0, 0.065, -0.02); mz = -0.29; my = 0.035; rail = [0.09, 0]; magZ = 0.065; magY = -0.13; break;
    case 'baton': C(0.016, 0.16, dk, 0, 0, 0.02); C(0.01, 0.34, st, 0, 0, -0.2); mz = -0.37; break;
    case 'knife': B(0.026, 0.032, 0.15, mat(0xe8c81e), 0, 0, 0); B(0.004, 0.024, 0.08, st, 0, 0.002, -0.11); mz = -0.15; break;
    case 'crowbar': C(0.012, 0.6, mat(0xb8342c, { m: 0.5, r: 0.4 }), 0, 0, -0.2); { const h = B(0.03, 0.09, 0.016, mat(0xb8342c, { m: 0.5, r: 0.4 }), 0, -0.035, -0.5); h.rotation.x = 0.5; } mz = -0.5; break;
    case 'revolver': grip(wd); B(0.03, 0.05, 0.1, body, 0, 0.025, 0); C(0.03, 0.06, st, 0, 0.03, -0.03); C(0.014, 0.2, body, 0, 0.042, -0.15); B(0.014, 0.02, 0.2, body, 0, 0.022, -0.15); mz = -0.26; my = 0.042; rail = [0.064, -0.01]; magZ = -0.03; magY = 0.03; break;
    case 'smg': grip(); B(0.045, 0.065, 0.27, body, 0, 0.03, -0.08); B(0.05, 0.03, 0.1, dk, 0, 0.0, -0.17); C(0.013, 0.09, st, 0, 0.035, -0.25); B(0.012, 0.012, 0.18, dk, 0, 0.05, 0.14); B(0.02, 0.08, 0.015, dk, 0, 0.02, 0.23); B(0.028, 0.16, 0.045, dk, 0, -0.08, -0.1); mz = -0.3; my = 0.035; magZ = -0.1; magY = -0.17; break;
    case 'shotgun': grip(wd, 0.07); B(0.045, 0.06, 0.2, body, 0, 0.02, 0); C(0.017, 0.44, st, 0, 0.04, -0.3); C(0.014, 0.4, dk, 0, 0.008, -0.28); B(0.05, 0.045, 0.14, wd, 0, 0.005, -0.27); B(0.04, 0.075, 0.2, wd, 0, -0.01, 0.19); mz = -0.53; my = 0.04; rail = [0.06, -0.02]; magZ = -0.05; magY = -0.02; break;
    case 'lmg': case 'carbine': grip(); if (w.shape === 'lmg') { B(0.1, 0.12, 0.13, mat(0x4d5a3a), 0, -0.09, -0.1); for (const s of [-1, 1]) { const l = B(0.008, 0.14, 0.01, dk, s * 0.04, -0.05, -0.36); l.rotation.z = s * 0.3; } } B(0.045, 0.07, 0.24, body, 0, 0.03, -0.04); B(0.05, 0.055, 0.2, body, 0, 0.032, -0.25); for (let i = 0; i < 4; i++) B(0.052, 0.012, 0.022, dk, 0, 0.035, -0.18 - i * 0.045); C(0.012, 0.16, st, 0, 0.035, -0.42); C(0.017, 0.12, dk, 0, 0.035, 0.13); B(0.035, 0.1, 0.09, dk, 0, 0.01, 0.21); const mg = B(0.026, 0.15, 0.055, dk, 0, -0.07, -0.08); mg.rotation.x = -0.22; mz = -0.5; my = 0.035; rail = [0.07, -0.02]; magZ = -0.1; magY = -0.15; break;
    default: grip(wd, 0.06); B(0.042, 0.06, 0.26, body, 0, 0.025, -0.02); B(0.044, 0.045, 0.24, wd, 0, 0.012, -0.26); C(0.012, 0.42, st, 0, 0.04, -0.42); B(0.036, 0.085, 0.22, wd, 0, -0.005, 0.2); B(0.028, 0.07, 0.06, dk, 0, -0.03, -0.08); mz = -0.63; my = 0.04; rail = [0.058, -0.03]; magZ = -0.08; magY = -0.07; C(0.02, 0.2, dk, 0, 0.098, -0.03); C(0.026, 0.04, dk, 0, 0.098, -0.13); C(0.016, 0.005, mat(0x7fd6ff, { r: 0.05, e: 0x1a3a55 }), 0, 0.098, -0.152); B(0.014, 0.04, 0.02, dk, 0, 0.07, 0.02); B(0.014, 0.04, 0.02, dk, 0, 0.07, -0.08);
  }
  if (mods.muzzle === 'suppressor' && !w.silent) { C(0.021, 0.17, dk, 0, my, mz - 0.075); mz -= 0.16; } if (mods.muzzle === 'comp') { B(0.036, 0.034, 0.06, st, 0, my, mz - 0.02); B(0.04, 0.012, 0.012, dk, 0, my + 0.006, mz - 0.02); mz -= 0.05; }
  if (mods.mag === 'ext') B(0.03, 0.08, 0.05, dk, 0, magY - 0.04, magZ); if (mods.mag === 'quick') B(0.036, 0.025, 0.06, mat(0xe8c81e), 0, magY - 0.005, magZ);
  if (mods.rail === 'laser') { B(0.022, 0.022, 0.07, dk, 0.034, 0.02, -0.1); B(0.01, 0.01, 0.004, glowMat(0xff4438), 0.034, 0.02, -0.137); }
  if (mods.rail === 'optic' && w.shape !== 'marksman') { const [y, z] = rail; B(0.034, 0.012, 0.06, dk, 0, y, z); for (const s of [-1, 1]) B(0.004, 0.042, 0.035, dk, s * 0.019, y + 0.024, z); B(0.042, 0.004, 0.035, dk, 0, y + 0.046, z); B(0.004, 0.004, 0.002, glowMat(0xff4438), 0, y + 0.024, z); }
  if (!w.melee && w.shape !== 'marksman' && mods.rail !== 'optic') { const y = rail[0], f = { pistol: -0.13, dart: -0.26, revolver: -0.23, smg: -0.19, shotgun: -0.5, carbine: -0.33, lmg: -0.33 }[w.shape], ry = Math.max(y - 0.012, 0.05), dot = glowMat(0x7cf2b0); // Iron sights: two rear posts and a bright front post.
    for (const s of [-1, 1]) B(0.006, y + 0.02 - ry, 0.008, dk, s * 0.011, (y + 0.02 + ry) / 2, 0.045); B(0.005, y + 0.018 - ry, 0.008, dk, 0, (y + 0.018 + ry) / 2, f); B(0.005, 0.005, 0.003, dot, 0, y + 0.0155, f + 0.005); }
  g.userData = { mz, my, sight: w.shape === 'marksman' ? 0.098 : mods.rail === 'optic' ? rail[0] + 0.024 : rail[0] + 0.018 }; return g;
}

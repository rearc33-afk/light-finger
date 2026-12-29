export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Yaw follows three.js: 0 looks toward -z.
export const yawTo = (ax, az, bx, bz) => Math.atan2(-(bx - ax), -(bz - az));
export const r2 = (v) => Math.round(v * 100) / 100;
export const money = (v) => (v < 0 ? '-$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US');
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Segment against an axis-aligned box. Returns the hit fraction 0..1, or -1.
export function segBox(ax, ay, az, bx, by, bz, b) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  if (Math.abs(dx) < 1e-9) { if (ax < b.x0 || ax > b.x1) return -1; } else { let p = (b.x0 - ax) / dx, q = (b.x1 - ax) / dx; if (p > q) [p, q] = [q, p]; if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) return -1; }
  if (Math.abs(dz) < 1e-9) { if (az < b.z0 || az > b.z1) return -1; } else { let p = (b.z0 - az) / dz, q = (b.z1 - az) / dz; if (p > q) [p, q] = [q, p]; if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) return -1; }
  if (Math.abs(dy) < 1e-9) { if (ay < b.y0 || ay > b.y1) return -1; } else { let p = (b.y0 - ay) / dy, q = (b.y1 - ay) / dy; if (p > q) [p, q] = [q, p]; if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) return -1; }
  return t0;
}

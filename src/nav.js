// Grid A* with straight-line smoothing.
const C = 0.4, R = 0.27;
export class Nav {
  constructor(k) {
    const b = k.bounds; this.x0 = b[0]; this.z0 = b[1]; this.w = Math.ceil((b[2] - b[0]) / C); this.h = Math.ceil((b[3] - b[1]) / C); this.g = new Uint8Array(this.w * this.h);
    for (const c of k.cols) { // Doors never block people who work here.
      if (c.door || c.y0 > 1.2 || c.y1 < 0.3) continue;
      const i0 = Math.max(0, Math.ceil((c.x0 - R - this.x0) / C - 0.5)), i1 = Math.min(this.w - 1, Math.floor((c.x1 + R - this.x0) / C - 0.5)), j0 = Math.max(0, Math.ceil((c.z0 - R - this.z0) / C - 0.5)), j1 = Math.min(this.h - 1, Math.floor((c.z1 + R - this.z0) / C - 0.5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.g[j * this.w + i] = 1;
    }
    this.cost = new Float32Array(this.g.length); this.from = new Int32Array(this.g.length); this.mark = new Uint32Array(this.g.length); this.done = new Uint32Array(this.g.length); this.busy = new Uint8Array(this.g.length); this.run = 0;
  }
  cell(x, z) { // Nearest walkable cell, or -1.
    const i = Math.max(0, Math.min(this.w - 1, Math.floor((x - this.x0) / C))), j = Math.max(0, Math.min(this.h - 1, Math.floor((z - this.z0) / C)));
    for (let r = 0; r < 8; r++) { let best = -1, bd = 1e9; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= this.w || v >= this.h || this.g[v * this.w + u]) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = v * this.w + u; } } if (best >= 0) return best; }
    return -1;
  }
  pos(c) { return [this.x0 + (c % this.w + 0.5) * C, this.z0 + (Math.floor(c / this.w) + 0.5) * C]; }
  clear(a, b) { const [ax, az] = this.pos(a), [bx, bz] = this.pos(b), n = Math.ceil(Math.hypot(bx - ax, bz - az) / (C * 0.4)); for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (this.g[Math.floor((z - this.z0) / C) * this.w + Math.floor((x - this.x0) / C)]) return false; } return true; }
  free(x, z) { const i = Math.floor((x - this.x0) / C), j = Math.floor((z - this.z0) / C); return i >= 0 && j >= 0 && i < this.w && j < this.h && !this.g[j * this.w + i]; }
  // Marks a route as busy. path(..., true) then prefers another way round.
  crowd(pts) { for (const [x, z] of pts) { const i = Math.floor((x - this.x0) / C), j = Math.floor((z - this.z0) / C); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < this.w && v < this.h) { const c = v * this.w + u; this.busy[c] = Math.min(9, this.busy[c] + 2); } } } }
  path(ax, az, bx, bz, spread) {
    const s = this.cell(ax, az), e = this.cell(bx, bz); if (s < 0 || e < 0) return null; if (s === e) return [this.pos(e)];
    const { w, g, cost, from, mark, done, busy } = this, run = ++this.run, ex = e % w, ez = (e / w) | 0, heap = [], f = [];
    const push = (c, v) => { let i = heap.length; heap.push(c); f.push(v); while (i) { const p = (i - 1) >> 1; if (f[p] <= v) break; heap[i] = heap[p]; f[i] = f[p]; i = p; } heap[i] = c; f[i] = v; };
    const pop = () => { const t = heap[0], c = heap.pop(), v = f.pop(), n = heap.length; if (n) { let i = 0; for (;;) { let q = i * 2 + 1; if (q >= n) break; if (q + 1 < n && f[q + 1] < f[q]) q++; if (f[q] >= v) break; heap[i] = heap[q]; f[i] = f[q]; i = q; } heap[i] = c; f[i] = v; } return t; };
    const H = (c) => { const dx = Math.abs(c % w - ex), dz = Math.abs(((c / w) | 0) - ez); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    cost[s] = 0; mark[s] = run; from[s] = -1; push(s, H(s)); let ok = false;
    while (heap.length) {
      const c = pop(); if (c === e) { ok = true; break; } if (done[c] === run) continue; done[c] = run; const cx = c % w, cz = (c / w) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= w || z >= this.h) continue; const n = z * w + x; if (g[n] || (dx && dz && (g[cz * w + x] || g[z * w + cx]))) continue; const v = cost[c] + (dx && dz ? 1.414 : 1) * (spread ? 1 + busy[n] * 0.5 : 1); if (mark[n] !== run || v < cost[n]) { mark[n] = run; cost[n] = v; from[n] = c; push(n, v + H(n)); } }
    }
    if (!ok) return null; const raw = [], far = spread ? 6 : 40; for (let c = e; c !== -1; c = from[c]) raw.push(c); raw.reverse();
    const out = []; let i = 0; while (i < raw.length - 1) { let j = Math.min(raw.length - 1, i + far); while (j > i + 1 && !this.clear(raw[i], raw[j])) j--; out.push(this.pos(raw[j])); i = j; } return out;
  }
}

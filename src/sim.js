// Host-only simulation: NPC behaviour, suspicion, alarm, police, win and loss.
// Everything it changes goes out through g.emit(), so all players apply the same events.
import { Nav } from './nav.js';
import { missing } from './steps.js';
import { clamp, dist, yawTo, angDiff, rng, segBox } from './util.js';

export const F = { MASK: 1, CROUCH: 2, SPRINT: 4, ILLICIT: 8, BAG: 16, DOWN: 32, ARMED: 64, MOVE: 128, BODY: 256, STILL: 512 };
export const ST = { IDLE: 0, LOOK: 1, CALL: 2, FIGHT: 3, DOWN: 4, KNEEL: 5, TIED: 6, FLEE: 7, SLEEP: 8, GONE: 9 };
export const LAW = new Set(['cop', 'heavy', 'shield', 'taser', 'sniper', 'breacher', 'striker', 'jugger']);
const armed = (n) => n.type === 'guard' || LAW.has(n.type);
const HP = { guard: 80, cop: 100, heavy: 270, shield: 130, taser: 170, sniper: 70, breacher: 160, striker: 190, jugger: 750, civ: 60, clerk: 60 };

// How the police shoot: shots in a burst, damage of each, rest between bursts. Shotguns hurt most up close.
const ARMS = { cop: [4, 7, 0.9], shield: [2, 10, 0.9], taser: [2, 10, 0.9], guard: [2, 7, 0.9], heavy: [1, 30, 1, 1], breacher: [1, 36, 0.9, 1], striker: [6, 11, 1.1], jugger: [1, 48, 1.3, 1] };
export const SHOTGUNS = new Set(Object.keys(ARMS).filter((k) => ARMS[k][3]));
// How fast people and cameras notice you before the alarm. Lower is easier.
const EYES = 0.6, LENS = 0.38;

export class Sim {
  constructor(g) {
    this.g = g; this.nav = new Nav(g.map); this.t = 0; this.heat = 0; this.heatT = -99; this.radios = 0; this.policeT = 0; this.spawnT = 0; this.waveN = 0; this.exitT = 0; this.r = rng(g.seed + 7); this.stepT = 0; this.jamT = 0; this.lightT = 0; this.over = false; this.camCall = 0;
    this.maxRadios = g.diff.radios; this.phase = 0; this.phaseT = 0; this.wave = 0; this.timers = []; this.crowdT = 0; this.beats = this.findBeats(g.map);
    for (const n of g.npcs.values()) this.init(n);
  }
  // Places worth checking: every patrol stop plus both sides of each ordinary door.
  findBeats(map) {
    const out = [], add = (x, z) => { const c = this.nav.cell(x, z); if (c < 0) return; const [a, b] = this.nav.pos(c); if (Math.hypot(a - x, b - z) > 1 || out.some((q) => Math.hypot(q.x - a, q.z - b) < 2.2)) return; out.push({ x: a, z: b, t: -30 * this.r(), inside: map.roofs.some((f) => a > f.x0 && a < f.x1 && b > f.z0 && b < f.z1) }); };
    for (const n of map.npcs) for (const [x, z] of n.path) if (Math.abs(x) < 24 || n.type === 'guard') add(x, z); for (const d of map.inter) if (d.type === 'door' && (d.lock === 'none' || d.lock === 'pick')) for (const s of [-1.8, 1.8]) d.alongX ? add(d.x, d.z + s) : add(d.x + s, d.z); return out;
  }
  // Next stop: somewhere nobody has checked lately, not too far, and not where another guard is going.
  nextBeat(n) {
    let best = null, bs = -1e9; const inside = n.inside ??= this.g.map.roofs.some((f) => n.path[0][0] > f.x0 && n.path[0][0] < f.x1 && n.path[0][1] > f.z0 && n.path[0][1] < f.z1);
    for (const q of this.beats) { if (q.inside !== inside) continue; const d = dist(q, n); if (d < 2.5) continue; let v = Math.min(90, this.t - q.t) - d * 1.6 + this.r() * 22; if (n.path.some(([x, z]) => Math.hypot(x - q.x, z - q.z) < 2.5)) v += 14; for (const o of this.g.npcs.values()) if (o !== n && o.type === 'guard' && o.beat === q) v -= 60; if (v > bs) { bs = v; best = q; } }
    n.beat = best; return best;
  }
  // Where would someone hide from here? Close spots that were out of sight.
  searchSpots(n) {
    const out = []; for (let i = 0; i < 26 && out.length < 3; i++) { const a = this.r() * 6.28, d = 2.5 + this.r() * 6, c = this.nav.cell(n.last.x + Math.cos(a) * d, n.last.z + Math.sin(a) * d); if (c < 0) continue; const [x, z] = this.nav.pos(c); if (out.some((q) => Math.hypot(q.x - x, q.z - z) < 2.5)) continue; const p = this.nav.path(n.x, n.z, x, z); if (!p) continue; let len = 0, px = n.x, pz = n.z; for (const [u, v] of p) { len += Math.hypot(u - px, v - pz); px = u; pz = v; } if (len > 15) continue; if (i > 14 || !this.clearLine(n.last.x, 1.5, n.last.z, x, 1.2, z)) out.push({ x, z }); } return out;
  }
  init(n) { Object.assign(n, { hp: HP[n.type], pi: 0, wait: this.r() * 2, pth: null, see: {}, last: null, timer: 0, burst: 0, shotT: 1, home: n.path?.[0], thinkT: this.r() * 0.5, bark: 0, goal: null }); if (LAW.has(n.type)) n.st = ST.FIGHT; }
  perk(p, k) { return p.perks.includes(k); }
  any(k) { for (const p of this.g.players.values()) if (this.perk(p, k)) return true; return false; }
  two(p, k, a, b) { return this.perk(p, k + '+') ? b : this.perk(p, k) ? a : 1; }
  say(text, k = 'info') { this.g.emit({ e: 'say', text, k }); }
  slowCall() { return this.any('vanish+') ? 2 : this.any('vanish') ? 1.5 : 1; }

  clearLine(ax, ay, az, bx, by, bz) {
    for (const c of this.g.map.cols) if (c.opq && !c.off && segBox(ax, ay, az, bx, by, bz, c) >= 0) return false;
    for (const s of this.g.smokes) { const dx = bx - ax, dz = bz - az, t = clamp(((s.x - ax) * dx + (s.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(ax + dx * t - s.x, az + dz * t - s.z) < 2.3) return false; }
    return true;
  }
  canSee(ex, ey, ez, yaw, range, cosFov, p) {
    const dx = p.x - ex, dz = p.z - ez, d = Math.hypot(dx, dz); if (d > range) return 0;
    if (d > 1.2 && (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d < cosFov) return 0;
    const top = p.y + (p.fl & F.CROUCH ? 0.95 : 1.6); return this.clearLine(ex, ey, ez, p.x, top, p.z) || this.clearLine(ex, ey, ez, p.x, p.y + 0.6, p.z) ? d || 0.01 : 0;
  }
  inStaff(p) { return this.g.map.staff.some((r) => p.x > r[0] && p.x < r[2] && p.z > r[1] && p.z < r[3]); }
  // How wrong does this player look right now? 0 means an ordinary customer.
  offence(p) {
    if (p.fl & F.DOWN) return 0; if (p.fl & F.MASK) return 1.25; if (p.fl & F.ILLICIT) return 1; if (p.fl & (F.BAG | F.BODY)) return 1;
    if (this.inStaff(p)) return this.perk(p, 'smoothtalk+') ? 0.36 : 0.6; return 0;
  }

  step(dt) {
    if (this.over) return; const g = this.g; this.t += dt;
    if (this.jamT > 0 && (this.jamT -= dt) <= 0) g.emit({ e: 'cams', m: g.camsLooped ? 'loop' : 'on' });
    if (this.lightT > 0 && (this.lightT -= dt) <= 0) g.emit({ e: 'lights', on: 1 });
    g.smokes = g.smokes.filter((s) => s.until > g.time);
    if (!g.alarm && this.t - this.heatT > 12 && this.heat > 0) this.heat = Math.max(0, this.heat - dt * 0.7);
    for (const n of g.npcs.values()) this.npc(n, dt);
    this.lasers(dt); if (!g.alarm) { this.cameras(dt); this.footsteps(dt); } else this.police(dt);
    this.doors(); this.machines(dt); this.gear(dt); this.finish(dt);
  }
  // Vault lasers blink on and off. No power, an ECM or the alarm turns them off for a while.
  lasers(dt) {
    const g = this.g; (g.map.lasers || []).forEach((l, i) => {
      l.t += dt; const off = g.alarm || g.lightsOff || g.ecm, on = !off && (l.t + i * 1.7) % 4.6 < 2.4 + g.diff.id * 0.2; if (on !== l.on) g.emit({ e: 'laser', i, on: on ? 1 : 0 }); if (!l.on || (l.wait = (l.wait || 0) - dt) > 0) return;
      for (const p of g.players.values()) if (!(p.fl & F.DOWN) && p.y < 1.6 && p.x > l.x0 - 0.1 && p.x < l.x1 + 0.1 && (Math.abs(p.z - l.z0) < 0.26 || (p.lz !== undefined && Math.abs(p.z - p.lz) < 2 && (p.lz - l.z0) * (p.z - l.z0) < 0))) { l.wait = 3; this.strike(p, null, 30); this.say('You touched a laser. A guard is coming to look.', 'bad'); g.emit({ e: 'snd', s: 'zap', x: p.x, z: p.z }); break; }
    }); for (const p of g.players.values()) p.lz = p.z;
  }
  // Drills and hacks count down, jam, and make noise until someone restarts them.
  machines(dt) {
    const g = this.g; for (const it of g.map.inter) {
      const d = it.dr; if (!d) continue; if (it.unl || (it.taken && it.type === 'safe')) { g.emit({ e: 'drilldone', id: it.id }); continue; }
      if (d.jam) { if (d.auto && (d.fixT -= dt) <= 0) g.emit({ e: 'jam', id: it.id, on: 0 }); continue; }
      if (d.kind === 'drill' && (d.noiseT = (d.noiseT || 0) - dt) <= 0) { d.noiseT = 2; this.noise(it.x, it.z, 8); }
      if (d.t <= 0) { g.emit({ e: 'drilldone', id: it.id }); if (it.type === 'hack') { const o = g.map.inter.find((q) => q.type === 'door' && q.name === it.target); if (!o.unl) g.emit({ e: 'door', id: o.id, open: 1, unl: 1 }); } else if (it.type === 'door') g.emit({ e: 'door', id: it.id, open: 1, unl: 1 }); else g.emit({ e: 'safe', id: it.id }); continue; }
      if (d.t > 3 && d.t < d.total - 4 && this.r() < dt * d.risk) { d.fixT = 3; g.emit({ e: 'jam', id: it.id, on: 1 }); }
    }
  }
  startMachine(p, it, total) { const it2 = it; this.g.emit({ e: 'drill', id: it2.id, kind: it.type === 'hack' ? 'hack' : 'drill', t: Math.round(total * this.two(p, 'drill', 0.8, 0.6)), risk: this.perk(p, 'kick') ? 0.02 : 0.04, auto: this.perk(p, 'kick+') ? 1 : 0 }); }
  gear(dt) {
    const g = this.g; for (const t of [...this.timers]) if ((t.t -= dt) <= 0) { this.timers.splice(this.timers.indexOf(t), 1); this.boom(t.x, t.z, t.r, 240, t.by); }
    if (!g.alarm) return; for (const q of [...g.gear.values()]) {
      if (q.type === 'mines') { for (const n of g.npcs.values()) if (LAW.has(n.type) && n.st === ST.FIGHT && dist(n, q) < 1.7) { g.emit({ e: 'geargone', gid: q.gid }); this.boom(q.x, q.z, q.r, 260, q.by); break; } }
      else if (q.type === 'sentry' && q.uses > 0 && (q.fireT = (q.fireT || 0) - dt) <= 0) { let b = null, bd = 17; for (const n of g.npcs.values()) if (n.st === ST.FIGHT && dist(n, q) < bd && this.clearLine(q.x, 0.9, q.z, n.x, 1.2, n.z)) { b = n; bd = dist(n, q); } q.fireT = b ? 0.24 : 0.4; if (b) { g.emit({ e: 'sshot', gid: q.gid, id: b.id }); this.hurt(b, 20, q); if (q.uses <= 0) this.say('A sentry ran dry.', 'warn'); } }
    }
  }
  boom(x, z, rad, dmg, by) {
    const g = this.g; g.emit({ e: 'boom', x, z, r: rad }); for (const n of [...g.npcs.values()]) { if (n.st === ST.DOWN || n.st === ST.GONE || n.by) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < rad && this.clearLine(x, 0.8, z, n.x, 1.2, n.z)) this.hurt(n, dmg * (1 - 0.6 * d / rad), { x, z }); }
    for (const c of g.map.inter) if (c.type === 'case' && !c.taken && !c.smash && Math.hypot(c.x - x, c.z - z) < rad) g.emit({ e: 'smash', id: c.id }); this.noise(x, z, 60, true);
  }
  footsteps(dt) {
    if ((this.stepT -= dt) > 0) return; this.stepT = 0.45;
    for (const p of this.g.players.values()) if (p.fl & F.SPRINT && (p.fl & F.MASK || this.inStaff(p))) this.noise(p.x, p.z, this.perk(p, 'softsoles') ? 3.5 : 7);
  }
  noise(x, z, r, loud) {
    if (this.g.alarm) return;
    for (const n of this.g.npcs.values()) {
      if (n.st > ST.LOOK || Math.hypot(n.x - x, n.z - z) > r) continue;
      if (loud) { if (n.type === 'guard') this.startCall(n, 'Gunshots reported'); else this.panic(n); } else if (n.type === 'guard') { this.investigate(n, x, z, 'Hm?'); }
    }
  }
  bark(n, text) { if (this.t < n.bark) return; n.bark = this.t + 3; this.g.emit({ e: 'bark', id: n.id, text }); }
  investigate(n, x, z, text) { if (n.st === ST.IDLE) this.bark(n, text); const fresh = n.st !== ST.LOOK || !n.last || Math.hypot(n.last.x - x, n.last.z - z) > 1.5; n.st = ST.LOOK; n.last = { x, z }; if (fresh) { n.timer = 3; n.pth = null; n.wait = 0.6; n.arrived = false; n.spots = null; } }
  startCall(n, why) { if (n.st === ST.CALL || n.st >= ST.FIGHT) return; n.st = ST.CALL; n.why = why; n.timer = this.g.diff.call * this.slowCall(); this.bark(n, 'Control, we have a robbery!'); this.g.emit({ e: 'snd', s: 'radio', x: n.x, z: n.z }); }
  panic(n) { if (n.st >= ST.CALL) return; n.st = ST.FLEE; n.timer = (this.g.diff.call + 9) * this.slowCall(); n.pth = null; this.bark(n, 'Help! Robbery!'); this.g.emit({ e: 'snd', s: 'scream', x: n.x, z: n.z }); }
  strike(p, n, amt, text) {
    this.heat = Math.min(100, this.heat + amt * (0.7 + 0.3 * this.g.diff.detect) * (this.perk(p, 'smoothtalk') ? 0.65 : 1)); this.heatT = this.t; if (n) this.bark(n, text); this.g.emit({ e: 'strike', pid: p.id });
    let best = null, bd = 30; for (const q of this.g.npcs.values()) if (q.type === 'guard' && q.st <= ST.LOOK) { const d = dist(q, p); if (d < bd) { bd = d; best = q; } } if (best && best !== n) this.investigate(best, p.x, p.z, 'On my way.');
    if (this.heat >= 100) this.alarm('Staff called the police on a shoplifter');
  }
  alarm(why) { const g = this.g; if (g.alarm) return; const held = this.any('hostage') ? Math.min(30, 6 * [...g.npcs.values()].filter((n) => n.st === ST.TIED).length) : 0; this.policeT = g.diff.police + (g.assets.includes('slow') ? 30 : 0) + held; g.emit({ e: 'alarm', why, t: this.policeT }); for (const n of g.npcs.values()) { if (n.type === 'guard' && n.st < ST.DOWN) { n.st = ST.FIGHT; n.pth = null; } else if (!armed(n) && n.st < ST.DOWN) { n.st = ST.FLEE; n.timer = 99; n.pth = null; } n.radio = 0; } }

  notice(n, dt) { // Fill or drain this person's awareness of each player.
    const g = this.g, guard = n.type === 'guard', range = (guard ? 14 : 9) * (g.lightsOff ? 0.6 : 1), cos = guard ? 0.5 : 0.42; let top = 0, who = null;
    for (const p of g.players.values()) {
      let v = n.see[p.id] || 0; const off = this.offence(p);
      const d = off > 0 && !(p.fl & F.DOWN) ? this.canSee(n.x, 1.62, n.z, n.yaw, range, cos, p) : 0;
      if (d) { v += EYES * dt * off * g.diff.detect * (0.85 + (p.risk || 3) / 110) * (0.3 + 1.7 * (1 - d / range)) * (guard ? 1 : 0.75) * (p.fl & F.CROUCH ? 0.75 * this.two(p, 'lowprofile', 0.85, 0.7) : 1) * (this.heat > 50 ? 1.25 : 1); if (v > 0.4) n.last = { x: p.x, z: p.z }; } else v -= dt * 0.35;
      n.see[p.id] = v = clamp(v, 0, 1); if (v > top) { top = v; who = p; }
    }
    n.al = top; n.tgt = who?.id; if (!who) return;
    if (top >= 1) {
      if (who.fl & (F.MASK | F.BAG | F.BODY)) { guard ? this.startCall(n, 'Security spotted a robber') : this.panic(n); }
      else { n.see[who.id] = 0; this.strike(who, n, guard ? 24 : 15, who.fl & F.ILLICIT ? 'Hey! Put that back!' : 'You can\'t be in here!'); if (guard) this.investigate(n, who.x, who.z); }
    } else if (top > 0.45 && n.st === ST.IDLE && guard) this.investigate(n, who.x, who.z, 'What\'s that?');
    else if (top > 0.45 && !guard && n.st === ST.IDLE) { n.wait = 1; this.turn(n, yawTo(n.x, n.z, who.x, who.z), dt); }
  }
  bodies(n) { // Finding someone knocked out is as bad as seeing the robbery.
    for (const b of this.g.npcs.values()) { if ((b.st !== ST.DOWN && b.st !== ST.TIED && b.st !== ST.SLEEP) || b.by || b.bagged || b.id === n.id || dist(b, n) > 7) continue; const dx = b.x - n.x, dz = b.z - n.z, d = Math.hypot(dx, dz) || 1; if ((-Math.sin(n.yaw) * dx - Math.cos(n.yaw) * dz) / d > 0.45 && this.clearLine(n.x, 1.6, n.z, b.x, 0.3, b.z)) { n.type === 'guard' ? this.startCall(n, 'A body was found') : this.panic(n); return; } }
  }
  turn(n, yaw, dt, k = 6) { n.yaw += angDiff(n.yaw, yaw) * (1 - Math.exp(-k * dt)); }
  go(n, x, z) { n.pth = this.nav.path(n.x, n.z, x, z); n.goal = { x, z }; return n.pth; }
  walk(n, sp, dt, face = true) { // Returns true once the path is finished.
    if (!n.pth || !n.pth.length) return true; let [x, z] = n.pth[0]; const d = Math.hypot(x - n.x, z - n.z); if (d < 0.14) { n.pth.shift(); return !n.pth.length; }
    let vx = (x - n.x) / d, vz = (z - n.z) / d; // Step around people in the way instead of walking through them.
    for (const o of this.g.npcs.values()) { if (o === n || o.by || o.st === ST.DOWN || o.st === ST.GONE) continue; const ox = o.x - n.x, oz = o.z - n.z, q = Math.hypot(ox, oz); if (q > 1.1 || q < 0.01 || ox * vx + oz * vz < 0.1) continue; const side = ox * vz - oz * vx > 0 ? 1 : -1, k = (1.1 - q) * 1.3; const ax = vx - vz * k * side, az = vz + vx * k * side, l = Math.hypot(ax, az); if (this.nav.free(n.x + ax / l * 0.4, n.z + az / l * 0.4)) { vx = ax / l; vz = az / l; } }
    const s = Math.min(d, sp * dt); n.x += vx * s; n.z += vz * s; if (face) this.turn(n, Math.atan2(-vx, -vz), dt, 8); n.sp = sp;
    n.moved = (n.moved || 0) + dt; if (n.moved > 1.2) { if (n.mx !== undefined && Math.hypot(n.x - n.mx, n.z - n.mz) < sp * 0.25 && n.goal) this.go(n, n.goal.x, n.goal.z); n.moved = 0; n.mx = n.x; n.mz = n.z; } return false; // Stuck: plan again.
  }

  npc(n, dt) {
    const g = this.g; n.sp = 0;
    if (n.radio > 0 && !g.ecm) { n.radio -= dt; if (n.radio <= 0) { n.radio = 0; this.alarm('A guard missed a pager'); } }
    if (n.st === ST.DOWN || n.st === ST.TIED || n.st === ST.GONE) { n.al = 0; return; }
    if (n.st === ST.SLEEP) { n.al = 0; if ((n.timer -= dt) <= 0 && !n.by) { n.st = ST.IDLE; this.investigate(n, n.x, n.z, 'Ugh... what happened?'); } return; }
    if (n.st < ST.FIGHT) { this.notice(n, dt); if ((n.thinkT -= dt) <= 0) { n.thinkT = 0.5; if (n.st < ST.CALL) this.bodies(n); } }
    switch (n.st) {
      case ST.IDLE: {
        if (n.face) { this.turn(n, yawTo(n.x, n.z, n.face[0], n.face[1]) + Math.sin(this.t * 0.35 + n.id) * 0.7, dt, 3); if (Math.hypot(n.home[0] - n.x, n.home[1] - n.z) > 0.6) { if (!n.pth) this.go(n, ...n.home); if (this.walk(n, 1.4, dt)) n.pth = null; } break; }
        if (n.wait > 0) { n.wait -= dt; if (n.lookYaw !== undefined) this.turn(n, n.lookYaw + Math.sin(this.t * 0.8 + n.id) * 0.5, dt, 2.5); break; }
        if (!n.pth) { let to = null; if (n.type === 'guard') { const q = this.nextBeat(n); if (q) to = [q.x, q.z]; } if (!to) { n.pi = (n.pi + 1) % n.path.length; to = n.path[n.pi]; } if (!this.go(n, ...to)) { n.wait = 1; break; } }
        if (this.walk(n, n.type === 'guard' ? 1.55 : 1.15, dt)) { n.pth = null; if (n.beat) { n.beat.t = this.t; n.beat = null; } n.wait = n.type === 'guard' ? 1 + this.r() * 2.2 : 3 + this.r() * 5; n.lookYaw = n.yaw + (this.r() - 0.5) * 2; } break;
      }
      case ST.LOOK: { // Go to where it happened, look around, then check hiding spots nearby.
        if (n.wait > 0) { n.wait -= dt; this.turn(n, yawTo(n.x, n.z, n.last.x, n.last.z), dt); break; }
        if (!n.arrived) { if (!n.pth && dist(n, n.last) > 1.4) this.go(n, n.last.x, n.last.z); if (n.pth && !this.walk(n, 2.4, dt)) break; n.pth = null; n.arrived = true; n.timer = 2; n.lookYaw = n.yaw; break; }
        if (n.pth) { if (!this.walk(n, 2.1, dt)) break; n.pth = null; n.timer = 1.6; n.lookYaw = n.yaw; } if ((n.timer -= dt) > 0) { this.turn(n, (n.lookYaw || 0) + Math.sin(this.t * 2.2) * 1.3, dt, 4); break; }
        n.spots ??= this.searchSpots(n); const q = n.spots.shift(); if (q) { if (n.spots.length === 2) this.bark(n, 'I know someone is here.'); this.go(n, q.x, q.z); break; } n.st = ST.IDLE; n.arrived = false; n.spots = null; n.wait = 0.5; n.lookYaw = n.yaw; this.bark(n, 'Must be nothing.'); break;
      }
      case ST.CALL: { // Keeps after the robber while calling it in.
        const w = g.players.get(n.tgt), eye = w && !(w.fl & F.DOWN) && this.clearLine(n.x, 1.6, n.z, w.x, w.y + 1.2, w.z); if (eye) n.last = { x: w.x, z: w.z }; if (n.last) { if (!eye && dist(n, n.last) > 1.5) { if ((n.chaseT = (n.chaseT || 0) - dt) <= 0) { n.chaseT = 0.7; this.go(n, n.last.x, n.last.z); } this.walk(n, 2.9, dt); } else this.turn(n, yawTo(n.x, n.z, n.last.x, n.last.z), dt); } if (!g.ecm && (n.timer -= dt) <= 0) this.alarm(n.why || 'Security raised the alarm'); break; }
      case ST.FLEE: {
        if (!n.pth && !n.ran) { const s = [...g.map.copSpawns].sort((a, b) => Math.hypot(a[0] - n.x, a[1] - n.z) - Math.hypot(b[0] - n.x, b[1] - n.z))[0]; this.go(n, ...s); n.ran = true; }
        const end = this.walk(n, 3.7, dt); if (!g.alarm && !g.ecm && (n.timer -= dt) <= 0) { this.alarm('A witness called the police'); } if (end) { n.pth = null; if (g.alarm) { n.st = ST.GONE; } } break;
      }
      case ST.KNEEL: if (!g.alarm && (n.timer -= dt) <= 0) { n.st = ST.IDLE; n.ran = false; n.type === 'guard' ? this.startCall(n, 'A hostage guard broke free') : this.panic(n); } break;
      case ST.FIGHT: this.fight(n, dt); break;
    }
  }
  // A firing spot around the target: in sight, right distance, away from the rest of the squad.
  spot(n, t, near, far) {
    let best = null, bs = -1e9; const top = t.y + (t.fl & F.CROUCH ? 0.9 : 1.45); for (let i = 0; i < 12; i++) { const a = this.r() * 6.28, d = near + this.r() * (far - near), c = this.nav.cell(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d); if (c < 0) continue; const [x, z] = this.nav.pos(c); let v = -Math.hypot(x - n.x, z - n.z) * 0.6 + this.r() * 3; if (!this.clearLine(x, 1.5, z, t.x, top, t.z)) v -= 14; for (const o of this.g.npcs.values()) if (o !== n && o.st === ST.FIGHT) { const q = o.post ? Math.hypot(o.post.x - x, o.post.z - z) : dist(o, { x, z }); if (q < 3.5) v -= (3.5 - q) * 3; } if (v > bs) { bs = v; best = { x, z }; } } return best;
  }
  fight(n, dt) {
    const g = this.g; let t = null, bd = 1e9; for (const p of g.players.values()) { if (p.fl & F.DOWN) continue; const d = dist(p, n); if (d < bd) { bd = d; t = p; } } if (!t) return; n.tgt = t.id; n.al = 1;
    if ((this.crowdT -= dt) <= 0) { this.crowdT = 1; this.nav.busy.fill(0); for (const o of g.npcs.values()) if (o.st === ST.FIGHT && o.pth) this.nav.crowd(o.pth); }
    const top = t.y + (t.fl & F.CROUCH ? 0.9 : 1.45), sniper = n.type === 'sniper', reach = sniper ? 75 : 26, see = bd < reach && this.clearLine(n.x, 1.5, n.z, t.x, top, t.z), rush = ['shield', 'taser', 'heavy', 'breacher', 'jugger'].includes(n.type), run = { heavy: 2.1, shield: 2.6, sniper: 3.2, breacher: 4, jugger: 1.9 }[n.type] || 3.6;
    if (sniper) return this.snipe(n, t, see, dt); if (see) { n.last = { x: t.x, z: t.z }; n.lost = 0; } else n.lost = (n.lost || 0) + dt;
    if ((n.thinkT -= dt) <= 0 || (!n.pth && !see)) { // Plan: rushers close in, the others take separate firing spots and come from different sides.
      n.thinkT = see ? 1.6 + this.r() * 1.2 : 1 + this.r() * 0.5; const [near, far] = n.type === 'shield' ? [2.5, 4.5] : n.type === 'taser' ? [4, 6.5] : n.type === 'heavy' || n.type === 'jugger' ? [4, 7] : n.type === 'breacher' ? [2.5, 5] : [6, 11]; const ok = n.post && see && bd < far + 2 && bd > near - 2; if (!ok || this.r() < 0.35) { n.post = this.spot(n, t, near, far) || { x: t.x, z: t.z }; n.pth = this.nav.path(n.x, n.z, n.post.x, n.post.z, true); n.goal = n.post; } }
    const at = this.walk(n, see ? run * (rush ? 0.85 : 0.72) : run, dt, !see); if (at) n.pth = null; if (see) this.turn(n, yawTo(n.x, n.z, t.x, t.z), dt, 9);
    if (!see) { n.shotT = Math.max(n.shotT, 0.35); n.zap = 0; return; }
    if (n.type === 'taser' && bd < 8 && (n.zapT = (n.zapT || 0) - dt) <= 0) { n.zap = (n.zap || 0) + dt; if (n.zap > 0.7) { n.zap = 0; n.zapT = 8; g.emit({ e: 'taze', id: n.id, pid: t.id }); } return; }
    if ((n.shotT -= dt) <= 0) { const [size, pow, rest, sg] = ARMS[n.type] || ARMS.cop; if (n.burst <= 0) n.burst = size; n.burst--; n.shotT = n.burst > 0 ? 0.13 : rest + this.r() * 0.9; const hit = this.r() < 0.44 * g.diff.aim * (1 - bd / 34) * (sg && bd < 7 ? 1.3 : 1) * (t.fl & F.MOVE ? 0.65 : 1) * (t.fl & F.CROUCH ? 0.8 : 1) * (g.lightsOff ? 0.6 : 1); g.emit({ e: 'nshot', id: n.id, pid: t.id, hit: hit ? 1 : 0, dmg: hit ? Math.round(pow * (sg ? clamp(1.2 - bd / 18, 0.3, 1) : 1) * (0.8 + this.r() * 0.4)) : 0 }); }
  }
  // Snipers hang back outside and need a moment to aim. Their laser gives them away.
  snipe(n, t, see, dt) {
    if (n.thinkT > -90) { n.thinkT -= dt; } if (!see) { n.aimT = 0; n.sp = 0; if (n.pth) { this.walk(n, 3, dt); return; } if (n.thinkT <= 0) { n.thinkT = 2.5; const q = this.spot(n, t, 16, 30); if (q) this.go(n, q.x, q.z); } return; }
    n.pth = null; this.turn(n, yawTo(n.x, n.z, t.x, t.z), dt, 6); n.aimT = (n.aimT || 0) + dt; if (n.aimT < 2.2) return; n.aimT = -1.4; const hit = this.r() < (t.fl & F.MOVE ? 0.4 : 0.85) * Math.min(1, this.g.diff.aim + 0.1); this.g.emit({ e: 'nshot', id: n.id, pid: t.id, hit: hit ? 1 : 0, dmg: hit ? 46 : 0 });
  }
  cameras(dt) {
    const g = this.g; for (const c of g.map.cams) {
      c.al ??= 0; c.see ??= {}; if (c.dead || g.camsOff) { c.al = 0; c.see = {}; c.call = 0; continue; } const yaw = c.yaw + Math.sin(g.time * 0.45 + c.phase) * c.sweep; let top = 0, who = null;
      for (const p of g.players.values()) { let v = c.see[p.id] || 0; const off = this.offence(p), d = off ? this.canSee(c.x, c.y, c.z, yaw, 13, 0.8, p) : 0; v += d ? LENS * dt * off * g.diff.detect * (0.85 + (p.risk || 3) / 110) * (0.25 + 0.9 * (1 - d / 13)) * (p.fl & F.CROUCH ? this.two(p, 'lowprofile', 0.85, 0.7) : 1) : -dt * 0.35; c.see[p.id] = v = clamp(v, 0, 1); if (v > top) { top = v; who = p; } }
      for (const b of g.npcs.values()) if (b.st === ST.DOWN && !b.by && !b.bagged && Math.hypot(b.x - c.x, b.z - c.z) < 12) { const dx = b.x - c.x, dz = b.z - c.z, d = Math.hypot(dx, dz) || 1; if ((-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d > 0.8 && this.clearLine(c.x, c.y, c.z, b.x, 0.3, b.z)) { c.body = (c.body || 0) + dt * 0.14; top = Math.max(top, c.body); if (c.body >= 1) return this.alarm('A camera caught a body on the floor'); } }
      c.al = top; c.tgt = who?.id; if (who && top >= 1) { if (who.fl & (F.MASK | F.BAG | F.BODY)) { if (!(c.call > 0)) { c.call = (g.diff.call + 1) * this.slowCall(); this.say('The camera operator is calling it in. Get out of sight or break the camera!', 'bad'); } } else { c.see[who.id] = 0; this.strike(who, null, 17); this.say('Camera operator: someone check that customer.', 'warn'); } }
      // A robber on camera is not an instant alarm: the operator needs time to call, and gives up when they lose sight of everyone.
      if (c.call > 0) { if (top < 0.6) { c.call = 0; this.say('The camera operator lost you.', 'good'); } else if (!g.ecm && (c.call -= dt) <= 0) return this.alarm('A camera caught you on tape'); }
    }
  }
  // After the countdown: assault, lull, assault... each wave a little bigger.
  police(dt) {
    const g = this.g; if (this.policeT > 0) { this.policeT -= dt; if (this.policeT > 0) return; } if ((this.phaseT -= dt) <= 0) { if (this.phase === 1) { this.phase = 2; this.phaseT = 22; this.say('They are pulling back. Move the bags now!', 'good'); } else { this.phase = 1; this.wave++; this.phaseT = 40 + this.wave * 5; this.say(`Police assault, wave ${this.wave}.`, 'bad'); g.emit({ e: 'snd', s: 'siren', x: g.map.zone.x, z: g.map.zone.z }); } }
    if (this.phase !== 1 || (this.spawnT -= dt) > 0) return; this.spawnT = Math.max(0.8, 1.7 - this.wave * 0.15);
    const up = {}; let live = 0; for (const n of g.npcs.values()) if (LAW.has(n.type) && n.st === ST.FIGHT) { live++; up[n.type] = (up[n.type] || 0) + 1; }
    const cap = 2 * (g.diff.cops + (g.players.size - 1) * 2 + Math.min(4, this.wave - 1)); if (live >= cap) return; this.waveN++;
    // Special units: about a quarter of the first wave, up to more than half later. Each kind has its own limit, and the toughest come last.
    const w = this.wave, max = { heavy: 2 + w, breacher: 2 + w, shield: 1 + w, striker: w > 1 ? 1 + w : 0, taser: w > 1 ? 2 : 0, sniper: w > 1 ? 2 : 0, jugger: w > 2 ? (w > 4 ? 2 : 1) : 0 }; let type = 'cop';
    if (this.r() < Math.min(0.6, 0.12 + 0.14 * w)) { const can = Object.keys(max).filter((k) => (up[k] || 0) < max[k] && (k !== 'jugger' || this.t - (this.jugT ?? -99) > 25)); if (can.length) type = can[Math.floor(this.r() * can.length)]; } if (type === 'jugger') { this.jugT = this.t; this.say('Juggernaut! Armored, with a shotgun. Aim for the head.', 'bad'); }
    const s = g.map.copSpawns[Math.floor(this.r() * g.map.copSpawns.length)], id = g.nextNpc++; g.emit({ e: 'npcnew', id, type, x: s[0] + this.r(), z: s[1] + this.r() }); this.init(g.npcs.get(id));
    const old = [...g.npcs.values()].filter((n) => n.st === ST.DOWN && !n.by && LAW.has(n.type)); if (old.length > 12) g.emit({ e: 'npcdel', id: old[0].id });
  }
  doors() {
    const g = this.g; for (const d of g.map.inter) {
      if (d.type !== 'door' || (!d.unl && (d.lock === 'time' || d.dr))) continue; let near = false; for (const n of g.npcs.values()) if (n.sp > 0 && Math.hypot(n.x - d.x, n.z - d.z) < 1.1) { near = true; break; }
      if (!d.open && near) { g.emit({ e: 'door', id: d.id, open: 1 }); d.auto = this.t + 1.6; } else if (d.open && d.auto) { if (near) d.auto = this.t + 1.6; else if (this.t > d.auto && ![...g.players.values()].some((p) => Math.hypot(p.x - d.x, p.z - d.z) < 1)) { d.auto = 0; g.emit({ e: 'door', id: d.id, open: 0 }); } }
    }
  }
  finish(dt) {
    const g = this.g, all = [...g.players.values()]; if (!all.length) return; const up = all.filter((p) => !(p.fl & F.DOWN)), z = g.map.zone;
    for (const p of all) { if (all.length < 2 || !(p.fl & F.DOWN) || p.held) { p.bleed = 0; continue; } p.bleed = (p.bleed || 0) + dt; if (p.bleed > 35) { g.emit({ e: 'custody', pid: p.id }); } }
    if (!up.length) { this.downT = (this.downT || 0) + dt; if (this.downT > 1.5) this.end(false, 'Everyone is in custody'); return; } this.downT = 0;
    const rich = g.take() >= g.map.quota && up.every((p) => Math.hypot(p.x - z.x, p.z - z.z) < z.r), tape = !g.alarm && g.map.inter.find((i) => i.type === 'wipe' && !i.taken); if (rich && tape && !(this.tapeT > this.t)) { this.tapeT = this.t + 8; this.say('You are still on tape. Wipe the recordings in Security first.', 'warn'); }
    if (rich && !tape) { this.exitT += dt; if (this.exitT > 2.5) this.end(true, g.alarm ? 'You got away, sirens and all' : 'Nobody noticed a thing'); } else this.exitT = 0;
  }
  end(win, why) { if (this.over) return; this.over = true; this.g.emit({ e: 'end', win: win ? 1 : 0, why, quiet: this.g.alarm ? 0 : 1 }); }
  knock(n, sleep) { // Any quiet or loud takedown of a person ends here.
    const g = this.g; n.pth = null; n.al = 0; n.see = {}; if (sleep) { n.st = ST.SLEEP; n.timer = 75; return; }
    n.st = ST.DOWN; g.emit({ e: 'npcdown', id: n.id }); if (n.type === 'guard' && !g.alarm) { if (this.radios >= this.maxRadios) { this.say('Control stopped believing you.', 'bad'); n.radio = 3; } else { n.radio = 12; this.say('His pager is going off. Answer it!', 'warn'); } g.emit({ e: 'snd', s: 'radio', x: n.x, z: n.z }); }
  }

  // Requests from any player, the host included. Clients are never trusted about world state.
  act(pid, a) {
    const g = this.g, p = g.players.get(pid); if (!p || this.over || !a) return; const it = g.map.inter[a.id], n = g.npcs.get(a.nid), near = (o, r = 5) => o && Math.hypot(o.x - p.x, o.z - p.z) < r, masked = !!(p.fl & F.MASK), carrying = g.carrying(pid);
    switch (a.a) {
      case 'use': {
        if (!it || it.taken || !near(it) || (it.req !== undefined && !g.map.inter[it.req].taken)) return; if (!g.alarm && !it.open && !it.unl && missing(g.map, it)) return;
        if (it.step) { if (it.type === 'wipe' && !g.alarm && g.take() < g.map.quota) return; g.emit({ e: 'step', id: it.id }); break; }
        if (it.type === 'door') { if (it.lock !== 'none' && !it.unl) { if (it.lock === 'time' || (it.lock === 'card' && !g.hasCard && !g.ecm && !this.perk(p, 'master'))) return; g.emit({ e: 'door', id: it.id, open: 1, unl: 1 }); } else g.emit({ e: 'door', id: it.id, open: it.open ? 0 : 1 }); it.auto = 0; }
        else if (it.type === 'pocket' || it.type === 'till' || it.type === 'case') g.emit({ e: 'take', id: it.id, by: pid, val: Math.round(it.val * this.two(p, 'pockets', 1.15, 1.3)) });
        else if (it.type === 'keycard') g.emit({ e: 'card', id: it.id, by: pid }); else if (it.type === 'safe') g.emit({ e: 'safe', id: it.id });
        else if (it.type === 'bag') { if (!masked || carrying) return; g.emit({ e: 'bagnew', id: it.id, bid: g.nextBag++, by: pid }); }
        else if (it.type === 'hack') { if (!it.dr) this.startMachine(p, it, it.total); }
        else if (it.type === 'console') g.emit({ e: 'cams', m: 'loop', id: it.id });
        else if (it.type === 'fuse') { if (this.lightT > 0) return; this.lightT = 25; g.emit({ e: 'lights', on: 0 }); let b = null, bd = 60; for (const q of g.npcs.values()) if (q.type === 'guard' && q.st <= ST.LOOK && dist(q, it) < bd) { bd = dist(q, it); b = q; } if (b) this.investigate(b, it.x, it.z, 'Who tripped the breaker?'); }
        break;
      }
      case 'slip': if (it?.step && near(it) && !it.taken && !g.alarm && !(this.slipT > this.t)) { this.slipT = this.t + 1; this.strike(p, null, 9); this.noise(it.x, it.z, 10); } break;
      case 'drill': if (it && masked && near(it) && !it.dr && !it.unl && !it.taken && (it.type === 'safe' || (it.type === 'door' && (it.lock === 'card' || it.lock === 'time')))) { const live = !g.alarm && missing(g.map, it); this.startMachine(p, it, it.type === 'safe' ? 40 : 55); if (live) this.alarm('The drill set off the alarm'); } break;
      case 'fix': if (it?.dr?.jam && near(it)) g.emit({ e: 'jam', id: it.id, on: 0 }); break;
      case 'place': {
        if (!masked || !Number.isFinite(a.x) || !Number.isFinite(a.z) || Math.hypot(a.x - p.x, a.z - p.z) > 4) return; const more = (k) => (this.perk(p, k + '+') ? 4 : this.perk(p, k) ? 2 : 0), uses = { medbag: 3 + more('supplies'), ammobag: 4 + more('loaded'), sentry: this.perk(p, 'turret') ? 200 : 125, mines: 1, ecm: 1 }[a.type]; if (!uses) return;
        g.emit({ e: 'gear', gid: g.nextGear++, type: a.type, x: a.x, z: a.z, yaw: p.yaw, uses, r: this.perk(p, 'demo+') ? 5.2 : 3.5, by: pid }); if (a.type === 'ecm') { this.jamT = Math.max(this.jamT, this.perk(p, 'ecmpro+') ? 22 : 15); g.emit({ e: 'cams', m: 'jam' }); } break;
      }
      case 'gearuse': { const q = g.gear.get(a.gid); if (q && near(q) && q.uses > 0 && (q.type === 'medbag' || q.type === 'ammobag')) g.emit({ e: 'gearuse', gid: q.gid, pid }); break; }
      case 'mark': if (n && armed(n)) g.emit({ e: 'mark', id: n.id }); break;
      case 'frag': if (masked && Number.isFinite(a.x) && Number.isFinite(a.z)) { g.emit({ e: 'lob', x: a.x, z: a.z, fx: p.x, fz: p.z }); this.timers.push({ t: 1.4, x: a.x, z: a.z, r: this.perk(p, 'demo+') ? 6.7 : 4.5, by: pid }); } break;
      case 'pick': { const b = g.bags.get(a.bid); if (b && !b.by && !b.sec && !carrying && near(b)) g.emit({ e: 'bagpick', bid: b.bid, by: pid }); break; }
      case 'throw': { if (!carrying || !Number.isFinite(a.x) || !Number.isFinite(a.z) || Math.hypot(a.x - p.x, a.z - p.z) > 9) return; if (carrying.bid !== undefined) { g.emit({ e: 'bagdrop', bid: carrying.bid, x: a.x, z: a.z, fx: p.x, fz: p.z }); } else { carrying.x = a.x; carrying.z = a.z; g.emit({ e: 'body', id: carrying.id, by: 0, x: a.x, z: a.z }); } break; }
      case 'body': if (n && !n.by && !carrying && masked && near(n) && ((n.st === ST.DOWN && n.bagged) || n.st === ST.TIED || n.st === ST.SLEEP) && !n.radio) g.emit({ e: 'body', id: n.id, by: pid }); break;
      case 'radio': if (n && n.radio > 0 && near(n) && this.radios < this.maxRadios) { n.radio = 0; this.radios++; this.say(['"All good here, over."', '"Just a mouse, control."', '"Dropped my radio, sorry."', '"Yep. Still bored."', '"Copy. Nothing to report."', '"Go for... me."'][(this.radios - 1) % 6], 'good'); } break;
      case 'tie': if (n && near(n) && n.st === ST.KNEEL) { n.st = ST.TIED; } break;
      case 'bodybag': if (n && !n.by && !n.bagged && masked && near(n) && n.st === ST.DOWN && !n.radio) g.emit({ e: 'bagged', id: n.id }); break;
      case 'trade': { const q = [...g.players.values()].find((o) => o.held); if (n && near(n) && n.st === ST.TIED && !n.by && q && this.phase === 2) { n.st = ST.FLEE; n.ran = false; n.timer = 99; g.emit({ e: 'freed', pid: q.id }); } break; }
      case 'melee': if (n && near(n, 3.6) && n.st < ST.DOWN || n && near(n, 3.6) && n.st === ST.FLEE) { const front = Math.abs(angDiff(n.yaw, yawTo(n.x, n.z, p.x, p.z))) < 1.2; if (['heavy', 'taser', 'striker', 'jugger'].includes(n.type) || (n.st === ST.FIGHT && front)) this.hurt(n, clamp(+a.dmg || 45, 0, 120), p); else this.knock(n); } break;
      case 'smash': if (it && it.type === 'case' && !it.taken && !it.smash && masked && near(it, 30)) { g.emit({ e: 'smash', id: it.id }); this.noise(it.x, it.z, 13); } break;
      case 'camdead': { const c = g.map.cams[a.id]; if (c && !c.dead && masked) { g.emit({ e: 'camdead', id: a.id }); this.noise(c.x, c.z, 11); } break; }
      case 'hit': if (n && masked && n.st !== ST.DOWN && n.st !== ST.GONE) { if (a.dart) { if (!LAW.has(n.type)) this.knock(n, true); } else { const face = n.type === 'shield' && !a.head && Math.abs(angDiff(n.yaw, yawTo(n.x, n.z, p.x, p.z))) < 0.9; this.hurt(n, clamp(+a.dmg || 0, 0, 900) * (face ? 0.12 : n.type === 'jugger' && !a.head ? 0.6 : 1), p); } } break;
      case 'shot': g.emit({ e: 'pshot', pid, s: a.s ? 1 : 0, tx: +a.x || 0, ty: +a.y || 0, tz: +a.z || 0 }); this.noise(p.x, p.z, a.s ? 4 : 45, !a.s); break;
      case 'shout': { if (!masked) return; const far = this.perk(p, 'halt') ? 13.5 : 9; for (const q of g.npcs.values()) if ((armed(q) ? q.type === 'guard' && q.st < ST.CALL && this.perk(p, 'halt+') && dist(q, p) < 7 : q.st < ST.CALL || q.st === ST.FLEE || q.st === ST.KNEEL) && dist(q, p) < far && this.clearLine(p.x, 1.6, p.z, q.x, 1.4, q.z)) { q.st = ST.KNEEL; q.pth = null; q.ran = false; q.timer = this.perk(p, 'cuffs+') ? 44 : 22; q.al = 0; } g.emit({ e: 'shout', pid }); this.noise(p.x, p.z, 7); break; }
      case 'coin': if (Number.isFinite(a.x) && Number.isFinite(a.z)) { g.emit({ e: 'coin', x: a.x, z: a.z, fx: p.x, fz: p.z }); this.noise(a.x, a.z, 11); } break;
      case 'smoke': if (Number.isFinite(a.x) && Number.isFinite(a.z)) g.emit({ e: 'smoke', x: a.x, z: a.z }); break;
      case 'revive': { const q = g.players.get(a.pid); if (q && q.fl & F.DOWN && !q.held && near(q)) g.emit({ e: 'revive', pid: q.id, hp: this.perk(p, 'firstaid+') ? 90 : 45 }); break; }
    }
  }
  hurt(n, dmg, p) { n.hp -= dmg; if (n.hp <= 0) return this.knock(n); if (n.type === 'guard' && !this.g.alarm) { n.last = { x: p.x, z: p.z }; this.startCall(n, 'A guard was attacked'); } else if (!armed(n)) this.panic(n); }
  playerLeft(pid) { const c = this.g.carrying(pid), p = this.g.players.get(pid); if (c && p) this.act(pid, { a: 'throw', x: p.x, z: p.z }); }
}

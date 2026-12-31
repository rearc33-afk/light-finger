// Multiplayer transport. Supabase Realtime introduces players to each other; game traffic then
// runs directly between browsers over WebRTC, and falls back to Supabase if that is blocked.
// Star topology: every client talks only to the host, whose browser runs the simulation.
import conf from '../config.js';
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const MAX = 4;
const rid = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => ABC[b % ABC.length]).join('');

// Timers in hidden tabs are throttled; a worker's are not. Keeps a backgrounded host alive.
export function ticker(ms, fn) { try { const u = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`])), w = new Worker(u); w.onmessage = fn; return () => { w.terminate(); URL.revokeObjectURL(u); }; } catch { const i = setInterval(fn, ms); return () => clearInterval(i); } }

export function netConfig(p) { const url = (p.net.url || conf.url || '').trim().replace(/\/+$/, ''), key = (p.net.key || conf.key || '').trim(); return url && key ? { url, key } : null; }
export function keyProblem(url, key) {
  if (!/^https?:\/\/[^\s]+$/.test(url)) return 'The project URL should look like https://abcd1234.supabase.co';
  if (/^sb_secret_/.test(key)) return 'That is a secret key. Use the publishable (anon) key instead.';
  try { if (JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role') return 'That is the service_role key, which must stay private. Use the anon key instead.'; } catch { /* not a JWT */ }
  return key.length < 20 ? 'That key looks too short.' : '';
}
let sbLoad, sbClient, sbFor;
function supa(cfg) {
  sbLoad ??= new Promise((ok, no) => { if (window.supabase) return ok(); const s = document.createElement('script'); s.src = new URL('../vendor/supabase.js', import.meta.url).href; s.onload = ok; s.onerror = () => { sbLoad = null; no(new Error('Could not load the multiplayer library')); }; document.head.append(s); });
  return sbLoad.then(() => { const k = cfg.url + cfg.key; if (sbFor !== k) { sbClient?.removeAllChannels(); sbClient = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { worker: true, params: { eventsPerSecond: 40 } } }); sbFor = k; } return sbClient; });
}
// supabase-js shares channels by name within a client, so each lobby user gets its own client.
let lobN = 0;
async function lobbyChannel(cfg, key) {
  await supa(cfg); const c = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'lightfinger-lobby-' + ++lobN } });
  return { ch: c.channel('lightfinger-lobby', { config: { presence: { key, enabled: true } } }), stop: () => c.removeAllChannels().then(() => c.realtime.disconnect()) };
}
// Supabase's free plan carries about 100 messages a second for everyone together and cuts people off above that,
// so whatever can't go directly between browsers is sent less often when more people need it.
const BUDGET = 45, pace = (talkers, n) => Math.min(800, Math.max(110, talkers * n * 1000 / BUDGET));
class SupaWire {
  constructor(cfg) { this.cfg = cfg; this.wait = 1500; }
  // Resolves once connected. After that it comes back by itself when the network drops for a while.
  async open(code, onmsg, onlost, onback) {
    this.c = await supa(this.cfg); this.name = 'lightfinger-' + code; Object.assign(this, { onmsg, onlost, onback });
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('Supabase did not answer. Check the project URL and key, and that the project is not paused.')), 12000); this.first = (err) => { this.first = null; clearTimeout(t); err ? no(err) : ok(); }; this.make(); });
  }
  make() {
    const ch = (this.ch = this.c.channel(this.name, { config: { broadcast: { self: false, ack: false } } }).on('broadcast', { event: 'm' }, (e) => this.onmsg(e.payload)));
    ch.subscribe((s, err) => { if (this.ch !== ch || this.shut) return; if (s === 'SUBSCRIBED') { this.up = true; this.downAt = 0; this.wait = 1500; clearTimeout(this.t); this.t = 0; if (this.first) this.first(); else this.onback(); return; } this.up = false; if (this.first) { if (s === 'CHANNEL_ERROR') this.first(new Error('Supabase refused the connection' + (err?.message ? ': ' + err.message : '. Check the key, and that Realtime allows public access.'))); return; } this.downAt ||= Date.now(); this.again(); });
  }
  again() { if (this.t || this.shut) return; this.t = setTimeout(async () => { this.t = 0; if (this.up || this.shut) return; if (Date.now() - this.downAt > 45000 && this.onlost()) return; this.wait = Math.min(12000, this.wait * 1.6); const old = this.ch; this.ch = null; await this.c.removeChannel(old).catch(() => {}); if (this.shut) return; this.make(); this.again(); }, this.wait + 3000); }
  send(m) { if (this.up) this.ch.send({ type: 'broadcast', event: 'm', payload: m }); return this.up; }
  close() { this.shut = true; clearTimeout(this.t); if (this.ch) this.c.removeChannel(this.ch); this.ch = null; }
}
class TabWire { // Same-browser rooms for trying multiplayer with no server.
  up = true;
  async open(code, onmsg) { this.b = new BroadcastChannel('lightfinger-' + code); this.b.onmessage = (e) => onmsg(e.data); }
  send(m) { this.b?.postMessage(m); }
  close() { this.b?.close(); this.b = null; }
}
// Live list of public crews. Returns a stop function.
export function watchCrews(cfg, cb, onerr) {
  let lob, off = false;
  lobbyChannel(cfg, rid(8)).then((l) => { if (off) return l.stop(); lob = l; l.ch.on('presence', { event: 'sync' }, () => cb(Object.values(l.ch.presenceState()).flat().filter((r) => r.code))).subscribe((s) => { if (s === 'CHANNEL_ERROR') onerr?.(); }); }).catch(() => onerr?.());
  return () => { off = true; lob?.stop(); };
}

export class Room {
  constructor(me, cfg) { this.id = rid(8); this.me = { ...me, id: this.id }; this.cfg = cfg; this.wire = cfg ? new SupaWire(cfg) : new TabWire(); this.peers = new Map(); this.members = [this.me]; this.setup = {}; this.on = {}; this.locked = false; this.box = []; this.sent = []; this.bn = 0; }
  fire(k, ...a) { this.on[k]?.(...a); }
  async host(pub) {
    this.isHost = true; this.hostId = this.id; this.code = rid(5); await this.wire.open(this.code, (m) => this.recv(m), () => this.lost(), () => this.back()); this.beat();
    if (pub && this.cfg) { const l = (this.lob = await lobbyChannel(this.cfg, this.id)); l.ch.subscribe((s) => { if (s === 'SUBSCRIBED') { this.lobUp = true; this.list(); } }); }
  }
  list() { if (this.lobUp) this.locked ? this.lob.ch.untrack() : this.lob.ch.track({ code: this.code, host: this.me.name, map: this.setup.map, diff: this.setup.diff, n: this.members.length }); }
  async join(code) {
    this.code = code.toUpperCase().trim(); await this.wire.open(this.code, (m) => this.recv(m), () => this.lost(), () => this.back());
    await new Promise((ok, no) => { let n = 0; const hello = () => { if (++n > 9) { clearInterval(this.hi); no(new Error('No crew found with that code.')); } else this.raw('*', 'hello', this.me); }; this.hi = setInterval(hello, 1000); this.joined = () => { clearInterval(this.hi); ok(); }; this.refused = (w) => { clearInterval(this.hi); no(new Error(w)); }; hello(); }); this.beat();
  }
  raw(t, k, d) { this.wire.send({ f: this.id, t, k, d }); }
  recv(m) {
    if (!m || m.f === this.id || (m.t !== '*' && m.t !== this.id && !(Array.isArray(m.t) && m.t.includes(this.id)))) return; const p = this.peers.get(m.f); if (p) p.seen = Date.now();
    if (m.k === 'hello') { if (!this.isHost) return; if (p) return this.raw(m.f, 'welcome', { members: this.members, setup: this.setup }); if (this.locked) return this.raw(m.f, 'refuse', 'That crew is already on a job.'); if (this.members.length >= MAX) return this.raw(m.f, 'refuse', 'That crew is full.'); this.addPeer(m.f); this.members.push(this.tidy(m.d, m.f)); this.raw(m.f, 'welcome', { members: this.members, setup: this.setup }); this.sync(); this.rtcOffer(this.peers.get(m.f)); return; }
    if (!this.isHost) { if (m.k === 'welcome' && this.joined && !this.hostId) { this.hostId = m.f; this.addPeer(m.f); this.members = m.d.members; this.setup = m.d.setup; this.joined(); return; } if (m.k === 'refuse' && !this.hostId) return this.refused?.(String(m.d)); }
    if (!p) return; if (m.k === 'rtc') { p.line = (p.line || Promise.resolve()).then(() => Promise.race([this.rtcIn(p, m.d), new Promise((ok) => setTimeout(ok, 4000))])); return; } // One stuck step can't hold up the rest.
    // Numbered bundles. A missing number is asked for again, so nothing important gets lost in a network drop.
    if (m.k === 'b') { const { n, l } = m.d; if (p.last !== undefined && n <= p.last) return; if (p.last !== undefined && n > p.last + 1) return this.ask(p); p.last = n; for (const [to, k, d] of l) if (to.includes(this.id)) this.inner(k, d, p); return; }
    if (m.k === 'again') { for (const b of this.sent) if (b.n >= m.d) this.raw(p.id, 'b', b); return; } if (m.k === 'ping') { if (p.last !== undefined && m.d > p.last) this.ask(p); return; } if (m.k === 's' && this.open(p, 'st')) return;
    this.inner(m.k, m.d, p);
  }
  tidy(d, id) { d = d || {}; return { id, name: String(d.name || 'Rookie').slice(0, 14), mask: (d.mask | 0) % 6, level: Math.min(100, d.level | 0), rebirth: Math.min(99, d.rebirth | 0), risk: Math.max(3, Math.min(75, d.risk | 0)), perks: Array.isArray(d.perks) ? d.perks.slice(0, 80).map(String) : [], ready: !!d.ready }; }
  inner(k, d, p) {
    p.seen = Date.now(); if (k === 'ping') return; if (k === 'bye') return this.drop(p, true); if (k === 'roster') { this.members = d.members; this.setup = d.setup; return this.fire('roster'); }
    if (k === 'me' && this.isHost) { const i = this.members.findIndex((x) => x.id === p.id); if (i > 0) this.members[i] = this.tidy(d, p.id); return this.sync(); }
    if (k === 's') return this.fire('state', d, p.id); this.fire('msg', k, d, p.id);
  }
  ask(p) { const now = Date.now(); if (now - (p.asked || 0) < 700) return; p.asked = now; this.raw(p.id, 'again', p.last + 1); }
  // A direct link counts only while it really works, not just while the browser thinks it exists.
  open(p, k) { return p[k]?.readyState === 'open' && p.pc?.connectionState === 'connected'; }
  addPeer(id) { this.peers.set(id, { id, seen: Date.now(), slow: 0 }); }
  sync() { if (!this.isHost) return; this.send('roster', { members: this.members, setup: this.setup }); this.list(); this.fire('roster'); }
  update(me) { Object.assign(this.me, me); if (this.isHost) { this.members[0] = this.me; this.sync(); } else this.send('me', this.me); }
  send(k, d) { const l = [...this.peers.values()].filter((p) => !this.over(p, k, d)).map((p) => p.id); if (l.length) this.box.push([l, k, d]); }
  over(p, k, d) { if (!this.open(p, 'ev')) return false; try { p.ev.send(JSON.stringify([k, d])); return true; } catch { return false; } }
  gap() { let r = 0; for (const p of this.peers.values()) if (!this.open(p, 'st')) r++; return this.isHost ? Math.max(110, pace(r + 1, this.peers.size + 1) * 0.7) : pace(Math.max(2, this.members.length), Math.max(2, this.members.length)); }
  flush() { const now = Date.now(); if (!this.box.length || !this.wire.up || now - (this.boxT || 0) < this.gap() * 0.8) return; this.boxT = now; const b = { n: ++this.bn, l: this.box.splice(0, 80) }; this.sent.push(b); if (this.sent.length > 150) this.sent.shift(); this.wire.send({ f: this.id, t: '*', k: 'b', d: b }); }
  sendState(d) { const now = Date.now(); let relay = false; for (const p of this.peers.values()) { if (this.open(p, 'st')) { if (p.st.bufferedAmount < 30000) try { p.st.send(JSON.stringify(d)); } catch { /* next snapshot replaces it */ } } else relay = true; } if (relay && now - (this.slow || 0) > this.gap()) { this.slow = now; this.raw(this.isHost ? '*' : this.hostId, 's', d); } }
  get direct() { return [...this.peers.values()].every((p) => this.open(p, 'st')); }
  pc(p) { const c = (p.pc = new RTCPeerConnection({ iceServers: ICE })); p.ice = []; let l = [], t = 0; c.onicecandidate = (e) => { if (!e.candidate) return; l.push(e.candidate.toJSON()); t ||= setTimeout(() => { t = 0; if (p.pc === c) this.raw(p.id, 'rtc', { ice: l.splice(0) }); }, 250); };
    c.onconnectionstatechange = () => { if (p.pc === c && c.connectionState === 'connected') p.goes = 0; }; return c; }
  wireUp(p, ch) { if (ch.label === 'e') { p.ev = ch; ch.onmessage = (e) => { try { const [k, d] = JSON.parse(e.data); this.inner(k, d, p); } catch (x) { console.warn(x); } }; } else { p.st = ch; ch.onmessage = (e) => { p.seen = Date.now(); try { this.fire('state', JSON.parse(e.data), p.id); } catch (x) { console.warn(x); } }; } }
  async rtcOffer(p) { p.offered = Date.now(); try { p.pc?.close(); const c = this.pc(p); this.wireUp(p, c.createDataChannel('e')); this.wireUp(p, c.createDataChannel('s', { ordered: false, maxRetransmits: 0 })); await c.setLocalDescription(await c.createOffer()); this.raw(p.id, 'rtc', { sdp: c.localDescription.toJSON() }); } catch (e) { console.warn('Direct link unavailable, using relay', e); } }
  async rtcIn(p, d) { try { if (d.sdp) { if (d.sdp.type === 'offer') p.pc?.close(); const c = d.sdp.type === 'offer' ? this.pc(p) : p.pc; if (!c) return; if (d.sdp.type === 'offer') c.ondatachannel = (e) => this.wireUp(p, e.channel); await c.setRemoteDescription(d.sdp); if (d.sdp.type === 'offer') { await c.setLocalDescription(await c.createAnswer()); this.raw(p.id, 'rtc', { sdp: c.localDescription.toJSON() }); } for (const i of p.ice) await c.addIceCandidate(i).catch(() => {}); p.ice = []; } else if (d.ice) { const l = [].concat(d.ice); if (p.pc?.remoteDescription) for (const i of l) await p.pc.addIceCandidate(i).catch(() => {}); else (p.ice ??= []).push(...l); } } catch (e) { console.warn('Direct link unavailable, using relay', e); } }
  // Signs of life, retries, and removing people who have really been gone for a while.
  beat() { let n = 0; this.stopFlush = ticker(60, () => this.flush()); this.stopBeat = ticker(2000, () => { const now = Date.now(); let relay = false; for (const p of [...this.peers.values()]) { if (!this.over(p, 'ping', 0)) relay = true; if (this.isHost && !this.open(p, 'st') && now - (p.offered || 0) > ((p.goes || 0) < 3 ? 10000 : 60000)) { p.goes = (p.goes || 0) + 1; this.rtcOffer(p); } if (this.wire.up && now - Math.max(p.seen, this.backAt || 0) > 20000) this.drop(p); } if (relay && ++n % 2) this.wire.send({ f: this.id, t: '*', k: 'ping', d: this.bn }); }); }
  back() { this.backAt = Date.now(); }
  drop(p) { p.pc?.close(); this.peers.delete(p.id); if (!this.isHost) { this.fire('close', 'The host left, so the crew broke up.'); return this.leave(true); } this.members = this.members.filter((m) => m.id !== p.id); this.fire('left', p.id); this.sync(); }
  // Offline for a long time. Direct links can go on without the server.
  lost() { if (this.direct && this.peers.size) return false; this.fire('close', 'Lost the connection to the multiplayer server.'); this.leave(true); return true; }
  leave(quiet) { if (this.gone) return; this.gone = true; this.on = quiet ? {} : this.on; clearInterval(this.hi); for (const p of this.peers.values()) this.over(p, 'bye', 0); this.wire.send({ f: this.id, t: '*', k: 'bye', d: 0 }); this.stopBeat?.(); this.stopFlush?.(); this.lob?.stop(); this.lobUp = false; setTimeout(() => { for (const p of this.peers.values()) p.pc?.close(); this.wire.close(); }, 250); this.on = {}; }
}

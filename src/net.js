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
  return sbLoad.then(() => { const k = cfg.url + cfg.key; if (sbFor !== k) { sbClient?.removeAllChannels(); sbClient = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 40 } } }); sbFor = k; } return sbClient; });
}
// supabase-js shares channels by name within a client, so each lobby user gets its own client.
let lobN = 0;
async function lobbyChannel(cfg, key) {
  await supa(cfg); const c = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'lightfinger-lobby-' + ++lobN } });
  return { ch: c.channel('lightfinger-lobby', { config: { presence: { key, enabled: true } } }), stop: () => c.removeAllChannels().then(() => c.realtime.disconnect()) };
}
class SupaWire {
  constructor(cfg) { this.cfg = cfg; }
  async open(code, onmsg, onlost) {
    this.c = await supa(this.cfg); this.ch = this.c.channel('lightfinger-' + code, { config: { broadcast: { self: false, ack: false } } }).on('broadcast', { event: 'm' }, (e) => onmsg(e.payload));
    await new Promise((ok, no) => { let up = false; const t = setTimeout(() => no(new Error('Supabase did not answer. Check the project URL and key, and that the project is not paused.')), 12000); this.ch.subscribe((s, err) => { if (s === 'SUBSCRIBED') { up = true; clearTimeout(t); ok(); } else if (s === 'CHANNEL_ERROR' && !up) { clearTimeout(t); no(new Error('Supabase refused the connection' + (err?.message ? ': ' + err.message : '. Check the key, and that Realtime allows public access.'))); } else if (s === 'CLOSED' && up && !this.shut) onlost(); }); });
  }
  send(m) { this.ch?.send({ type: 'broadcast', event: 'm', payload: m }); }
  close() { this.shut = true; if (this.ch) this.c.removeChannel(this.ch); this.ch = null; }
}
class TabWire { // Same-browser rooms for trying multiplayer with no server.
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
  constructor(me, cfg) { this.id = rid(8); this.me = { ...me, id: this.id }; this.cfg = cfg; this.wire = cfg ? new SupaWire(cfg) : new TabWire(); this.peers = new Map(); this.members = [this.me]; this.setup = {}; this.on = {}; this.locked = false; }
  fire(k, ...a) { this.on[k]?.(...a); }
  async host(pub) {
    this.isHost = true; this.hostId = this.id; this.code = rid(5); await this.wire.open(this.code, (m) => this.recv(m), () => this.lost()); this.beat();
    if (pub && this.cfg) { const l = (this.lob = await lobbyChannel(this.cfg, this.id)); l.ch.subscribe((s) => { if (s === 'SUBSCRIBED') { this.lobUp = true; this.list(); } }); }
  }
  list() { if (this.lobUp) this.locked ? this.lob.ch.untrack() : this.lob.ch.track({ code: this.code, host: this.me.name, map: this.setup.map, diff: this.setup.diff, n: this.members.length }); }
  async join(code) {
    this.code = code.toUpperCase().trim(); await this.wire.open(this.code, (m) => this.recv(m), () => this.lost());
    await new Promise((ok, no) => { let n = 0; const hello = () => { if (++n > 9) { clearInterval(this.hi); no(new Error('No crew found with that code.')); } else this.raw('*', 'hello', this.me); }; this.hi = setInterval(hello, 1000); this.joined = () => { clearInterval(this.hi); ok(); }; this.refused = (w) => { clearInterval(this.hi); no(new Error(w)); }; hello(); }); this.beat();
  }
  raw(t, k, d) { this.wire.send({ f: this.id, t, k, d }); }
  recv(m) {
    if (!m || m.f === this.id || (m.t !== '*' && m.t !== this.id)) return; const p = this.peers.get(m.f); if (p) p.seen = Date.now();
    if (m.k === 'hello') { if (!this.isHost) return; if (p) return this.raw(m.f, 'welcome', { members: this.members, setup: this.setup }); if (this.locked) return this.raw(m.f, 'refuse', 'That crew is already on a job.'); if (this.members.length >= MAX) return this.raw(m.f, 'refuse', 'That crew is full.'); this.addPeer(m.f); this.members.push(this.tidy(m.d, m.f)); this.raw(m.f, 'welcome', { members: this.members, setup: this.setup }); this.sync(); this.rtcOffer(this.peers.get(m.f)); return; }
    if (!this.isHost) { if (m.k === 'welcome' && this.joined && !this.hostId) { this.hostId = m.f; this.addPeer(m.f); this.members = m.d.members; this.setup = m.d.setup; this.joined(); return; } if (m.k === 'refuse' && !this.hostId) return this.refused?.(String(m.d)); }
    if (!p) return; if (m.k === 'rtc') this.rtcIn(p, m.d); else this.inner(m.k, m.d, p);
  }
  tidy(d, id) { d = d || {}; return { id, name: String(d.name || 'Rookie').slice(0, 14), mask: (d.mask | 0) % 6, level: Math.min(100, d.level | 0), rebirth: Math.min(99, d.rebirth | 0), risk: Math.max(3, Math.min(75, d.risk | 0)), perks: Array.isArray(d.perks) ? d.perks.slice(0, 80).map(String) : [], ready: !!d.ready }; }
  inner(k, d, p) {
    p.seen = Date.now(); if (k === 'ping') return; if (k === 'bye') return this.drop(p, true); if (k === 'roster') { this.members = d.members; this.setup = d.setup; return this.fire('roster'); }
    if (k === 'me' && this.isHost) { const i = this.members.findIndex((x) => x.id === p.id); if (i > 0) this.members[i] = this.tidy(d, p.id); return this.sync(); }
    if (k === 's') return this.fire('state', d, p.id); this.fire('msg', k, d, p.id);
  }
  addPeer(id) { this.peers.set(id, { id, seen: Date.now(), slow: 0 }); }
  sync() { if (!this.isHost) return; this.send('roster', { members: this.members, setup: this.setup }); this.list(); this.fire('roster'); }
  update(me) { Object.assign(this.me, me); if (this.isHost) { this.members[0] = this.me; this.sync(); } else this.send('me', this.me); }
  send(k, d) { for (const p of this.peers.values()) this.to(p, k, d); }
  to(p, k, d) { if (p.ev?.readyState === 'open') { try { p.ev.send(JSON.stringify([k, d])); return; } catch { /* fall through to relay */ } } this.raw(p.id, k, d); }
  sendState(d) { for (const p of this.peers.values()) { if (p.st?.readyState === 'open') { if (p.st.bufferedAmount < 60000) try { p.st.send(JSON.stringify(d)); } catch { /* next snapshot replaces it */ } } else if (Date.now() - p.slow > 180) { p.slow = Date.now(); this.raw(p.id, 's', d); } } }
  get direct() { return [...this.peers.values()].every((p) => p.st?.readyState === 'open'); }
  pc(p) { const c = (p.pc = new RTCPeerConnection({ iceServers: ICE })); p.ice = []; c.onicecandidate = (e) => { if (e.candidate) this.raw(p.id, 'rtc', { ice: e.candidate.toJSON() }); }; return c; }
  wireUp(p, ch) { if (ch.label === 'e') { p.ev = ch; ch.onmessage = (e) => { try { const [k, d] = JSON.parse(e.data); this.inner(k, d, p); } catch (x) { console.warn(x); } }; } else { p.st = ch; ch.onmessage = (e) => { p.seen = Date.now(); try { this.fire('state', JSON.parse(e.data), p.id); } catch (x) { console.warn(x); } }; } }
  async rtcOffer(p) { try { const c = this.pc(p); this.wireUp(p, c.createDataChannel('e')); this.wireUp(p, c.createDataChannel('s', { ordered: false, maxRetransmits: 0 })); await c.setLocalDescription(await c.createOffer()); this.raw(p.id, 'rtc', { sdp: c.localDescription.toJSON() }); } catch (e) { console.warn('Direct link unavailable, using relay', e); } }
  async rtcIn(p, d) { try { if (d.sdp) { const c = p.pc || this.pc(p); if (d.sdp.type === 'offer') c.ondatachannel = (e) => this.wireUp(p, e.channel); await c.setRemoteDescription(d.sdp); if (d.sdp.type === 'offer') { await c.setLocalDescription(await c.createAnswer()); this.raw(p.id, 'rtc', { sdp: c.localDescription.toJSON() }); } for (const i of p.ice) await c.addIceCandidate(i); p.ice = []; } else if (d.ice) { if (p.pc?.remoteDescription) await p.pc.addIceCandidate(d.ice); else { p.pc || this.pc(p); p.ice.push(d.ice); } } } catch (e) { console.warn('Direct link unavailable, using relay', e); } }
  beat() { this.stopBeat = ticker(2000, () => { this.send('ping', 0); for (const p of [...this.peers.values()]) if (Date.now() - p.seen > 12000) this.drop(p); }); }
  drop(p) { p.pc?.close(); this.peers.delete(p.id); if (!this.isHost) { this.fire('close', 'The host left, so the crew broke up.'); return this.leave(true); } this.members = this.members.filter((m) => m.id !== p.id); this.fire('left', p.id); this.sync(); }
  lost() { if (this.direct && this.peers.size) return; this.fire('close', 'Lost the connection to the multiplayer server.'); this.leave(true); }
  leave(quiet) { if (this.gone) return; this.gone = true; this.on = quiet ? {} : this.on; clearInterval(this.hi); this.send('bye', 0); this.stopBeat?.(); this.lob?.stop(); this.lobUp = false; setTimeout(() => { for (const p of this.peers.values()) p.pc?.close(); this.wire.close(); }, 250); this.on = {}; }
}

// Keyboard, mouse and touch, reduced to named actions.
import { KEYS } from './data.js';
import { clamp } from './util.js';
// Phones and tablets. An iPad says it is a Mac, but Macs have no touch screen.
const TOUCH = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && /Mac|iPad|iPhone/.test(navigator.platform || navigator.userAgent));
const BTN = { use: 'Use', gear: 'Gear', thr: 'Throw', quick: 'Hit', fire: 'Fire', aim: 'Scope', reload: 'Reload', swap: 'Swap', crouch: 'Crouch', sprint: 'Run', jump: 'Jump', lean: 'Lean', menu: 'Plan', fwd: 'Left thumb', back: 'Left thumb', left: 'Left thumb', right: 'Left thumb', prim: 'Swap', sec: 'Swap', blade: 'Swap', show: 'Swap' }; // What the buttons on the screen say
export class Input {
  constructor(canvas, opts) {
    this.cv = canvas; this.opts = opts; this.down = new Set(); this.pressed = new Set(); this.mx = this.my = 0; this.stick = [0, 0]; this.active = false; this.blocked = false; this.free = false; this.edge = 0; this.touch = TOUCH; this.remap();
    addEventListener('keydown', (e) => { if (this.capture) { e.preventDefault(); const f = this.capture; this.capture = null; f(e.code); return; } if (!this.active) return; if (e.code === 'Escape') { this.onPause?.(); return; } const a = this.map[e.code]; if (!a) { if (e.code === 'Tab') e.preventDefault(); if (e.ctrlKey) e.preventDefault(); return; } e.preventDefault(); if (!e.repeat) this.press(a); });
    addEventListener('keyup', (e) => { const a = this.map[e.code]; if (a) this.down.delete(a); }); addEventListener('blur', () => this.clear());
    canvas.addEventListener('mousedown', (e) => { if (!this.active || this.touch) return; if (!this.locked && !this.free) { this.lock(); return; } this.press(e.button === 0 ? 'fire' : e.button === 2 ? 'aim' : 'x'); }); addEventListener('mouseup', (e) => this.down.delete(e.button === 0 ? 'fire' : 'aim')); addEventListener('contextmenu', (e) => { if (this.active) e.preventDefault(); });
    addEventListener('wheel', () => { if (this.active && (this.locked || this.free)) this.pressed.add('swap'); }, { passive: true });
    addEventListener('mousemove', (e) => { if (!this.active) return; if (this.locked || this.free) { this.mx += clamp(e.movementX, -250, 250); this.my += clamp(e.movementY, -250, 250); } const f = e.clientX / innerWidth; this.edge = this.free ? (f < 0.07 ? -1 : f > 0.93 ? 1 : 0) : 0; });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; if (!this.locked && this.active && !this.free) this.onPause?.(); this.onLock?.(this.locked); });
  }
  remap() { this.map = {}; for (const k in KEYS) this.map[this.opts.keys[k] || KEYS[k][1]] = k; this.map.ArrowUp ??= 'fwd'; this.map.ArrowDown ??= 'back'; this.map.ArrowLeft ??= 'left'; this.map.ArrowRight ??= 'right'; this.map.ControlRight ??= 'crouch'; }
  label(k) { if (this.touch) return BTN[k] || ''; return (this.opts.keys[k] || KEYS[k][1]).replace(/^(Key|Digit)/, '').replace('ShiftLeft', 'Shift').replace('ControlLeft', 'Ctrl'); }
  press(a) { this.down.add(a); this.pressed.add(a); }
  start() { this.active = true; this.clear(); if (this.touch) this.free = true; else this.lock(); }
  stop() { this.active = false; this.clear(); if (document.pointerLockElement) document.exitPointerLock(); }
  // Browsers refuse a new lock right after Esc (retry on click). Some embeds never allow it: then look freely.
  // Ctrl+W closes a tab and a page cannot stop that, except in fullscreen with the keyboard locked (Chrome, Edge).
  async full() { if (!this.opts.full || this.touch || document.fullscreenElement || !document.documentElement.requestFullscreen) return; try { await document.documentElement.requestFullscreen(); await navigator.keyboard?.lock?.(['ControlLeft', 'ControlRight', ...Object.keys(this.map).filter((k) => k !== 'Escape')]); } catch { /* fine without it: leaving mid-job asks first */ } }
  lock() { const p = this.grab(); this.full(); return p; }
  async grab() { try { if (!this.cv.requestPointerLock) throw new DOMException('', 'NotSupportedError'); await this.cv.requestPointerLock(); } catch (e) { if (e.name === 'NotSupportedError' || (e.name === 'SecurityError' && !this.everLocked) || e.name === 'WrongDocumentError') { this.free = true; this.onLock?.(true); } return; } this.everLocked = true; }
  clear() { this.down.clear(); this.pressed.clear(); this.mx = this.my = 0; this.stick = [0, 0]; }
  held(a) { return this.down.has(a); }
  hit(a) { const h = this.pressed.has(a); this.pressed.delete(a); return h; }
  axis() { return [(this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0) + this.stick[0], (this.held('back') ? 1 : 0) - (this.held('fwd') ? 1 : 0) + this.stick[1]]; }
  look() { const r = [this.mx + this.edge * 11, this.my]; this.mx = this.my = 0; return r; }
  endFrame() { this.pressed.clear(); }
  buildTouch(el) {
    if (!this.touch || el.childElementCount) return; const g = (rows, y0) => rows.flatMap((r, i) => r.map(([a, t], k) => [a, t, 12 + k * 62, y0 + i * 62])), B = g([[['fire', 'Fire'], ['aim', 'Scope'], ['reload', 'Reload'], ['swap', 'Swap']], [['use', 'Use'], ['quick', 'Hit'], ['gear', 'Gear'], ['thr', 'Throw']], [['jump', 'Jump'], ['crouch', 'Crouch'], ['sprint', 'Run'], ['lean', 'Lean']]], 10); // All on the right, so the left thumb can walk anywhere on the left.
    const mk = ([a, t, x, y], side) => { const b = document.createElement('button'); b.textContent = t; b.className = side; b.style[side] = x + 'px'; b.style.bottom = y + 'px'; const tog = a === 'aim' || a === 'sprint'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (side === 'right') pts.set(e.pointerId, { mv: false, x: e.clientX, y: e.clientY }); if (tog) { if (this.down.has(a)) this.down.delete(a); else this.press(a); b.classList.toggle('on', this.down.has(a)); } else { this.press(a); b.classList.add('on'); } }); const up = () => { if (!tog) { this.down.delete(a); b.classList.remove('on'); } }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); el.append(b); }; const pts = new Map(); B.forEach((b) => mk(b, 'right')); // Sliding a finger that is on Fire or Use still looks around.
    const p = document.createElement('button'); p.textContent = 'Pause'; p.className = 'pz'; p.style.cssText = 'right:150px;top:16px;width:56px;height:38px;border-radius:5px'; p.addEventListener('click', () => this.onPause?.()); el.append(p); mk(['menu', 'Plan', 0, 0], 'right'); el.lastChild.className = 'pz pl'; el.lastChild.style.cssText = 'right:212px;top:16px;width:56px;height:38px;border-radius:5px';
    const st = document.createElement('div'); st.className = 'stick'; st.hidden = true; st.innerHTML = '<i></i>'; el.append(st);
    el.addEventListener('pointerdown', (e) => { if (e.target !== el) return; const mv = e.clientX < innerWidth * 0.42 && ![...pts.values()].some((q) => q.mv); pts.set(e.pointerId, { mv, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); if (mv) { st.hidden = false; st.style.left = e.clientX - 60 + 'px'; st.style.top = e.clientY - 60 + 'px'; st.firstChild.style.transform = ''; } });
    addEventListener('pointermove', (e) => { const q = pts.get(e.pointerId); if (!q) return; if (q.mv) { const dx = (e.clientX - q.sx) / 50, dy = (e.clientY - q.sy) / 50, l = Math.max(1, Math.hypot(dx, dy)); this.stick = [dx / l, dy / l]; st.firstChild.style.transform = `translate(${dx / l * 45}px,${dy / l * 45}px)`; } else { this.mx += (e.clientX - q.x) * 2.6; this.my += (e.clientY - q.y) * 2.6; q.x = e.clientX; q.y = e.clientY; } }); const end = (e) => { const q = pts.get(e.pointerId); if (q?.mv) { this.stick = [0, 0]; st.hidden = true; } pts.delete(e.pointerId); }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
}

// Gamepasses bought on Twaxitivity. Only there: played at its own address, the game has none.
export const passes = []; const wait = new Map(); let n = 0, told = () => {};
export const has = (name) => passes.some((p) => p.name === name && p.owned), onPasses = (f) => { told = f; };
// Twaxitivity asks the player and takes the points. Gives true when they bought it.
export const buyPass = (name) => new Promise((ok) => { wait.set(++n, ok); parent.postMessage({ twax: 'buy', name, id: n }, location.origin); });
if (parent !== window) {
  addEventListener('message', (e) => {
    if (e.source !== parent || e.origin !== location.origin || !e.data) return; const a = e.data.twaxPasses, b = e.data.twaxPass;
    if (Array.isArray(a)) { passes.splice(0, passes.length, ...a.map((p) => ({ name: String(p.name), about: String(p.about || ''), icon: String(p.icon || ''), price: +p.price || 0, owned: !!p.owned }))); told(); }
    if (b) { const p = passes.find((q) => q.name === b.name); if (b.ok && p) p.owned = true; wait.get(b.id)?.(!!b.ok); wait.delete(b.id); }
  });
  try { parent.postMessage({ twax: 'passes' }, location.origin); } catch { /* another site is showing the game */ }
}

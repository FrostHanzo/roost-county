// Roost County: the player's own music files. They stay in this browser and are never sent anywhere.
const Jukebox = (() => {
  const J = { list: [], i: 0, el: new Audio(), on: false, vol: .55, changed: () => { } }; let url = null;
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('roost-songs', 1); r.onupgradeneeded = () => r.result.createObjectStore('s', { autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = async (mode, f) => { try { const d = await db(); return await new Promise((ok, no) => { const t = d.transaction('s', mode), q = f(t.objectStore('s')); t.oncomplete = () => ok(q?.result ?? true); t.onerror = t.onabort = () => no(t.error); }); } catch { return null; } };
  J.load = async () => { const a = await run('readonly', s => s.getAll()); if (Array.isArray(a)) J.list = a; J.changed(); };
  J.add = async files => { const good = [...files].filter(f => /^audio\//.test(f.type) || /\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i.test(f.name)).map(f => ({ name: f.name.replace(/\.[^.]+$/, ''), blob: f })); if (!good.length) return { n: 0, kept: true }; const first = J.list.length; J.list.push(...good); J.i = first; J.changed(); const kept = await run('readwrite', s => { for (const g of good) s.add(g); }); return { n: good.length, kept: !!kept }; };
  J.clear = async () => { J.stop(); J.list = []; J.i = 0; await run('readwrite', s => { s.clear(); }); J.changed(); };
  J.play = () => { const s = J.list[J.i]; if (!s) return; if (url) URL.revokeObjectURL(url); J.el.src = url = URL.createObjectURL(s.blob); J.el.volume = J.vol; J.el.play().then(() => { bad = 0; }).catch(() => { }); J.on = true; };
  let bad = 0; J.next = () => { if (!J.list.length) return; J.i = (J.i + 1) % J.list.length; J.play(); }; J.stop = () => { J.on = false; J.el.pause(); };
  J.el.onended = () => { J.next(); J.changed(); }; J.el.onerror = () => { if (J.on && ++bad < J.list.length) { J.next(); J.changed(); } }; return J;
})();

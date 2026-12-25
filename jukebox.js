// Roost County: the player's own music files. They stay in this browser and are never sent anywhere.
// iPhones and iPads ignore a song's own volume, so there it goes through the game's mixer instead
const STUCK = (() => { const a = new Audio(); a.volume = .3; return Math.abs(a.volume - .3) > .01; })();
function loud(T, v, ac) { T.vol = v; if (!STUCK) { T.el.volume = Math.min(1, v); return; } try { if (ac && !T.mix && location.protocol !== 'file:') { T.mix = ac.createGain(); ac.createMediaElementSource(T.el).connect(T.mix).connect(ac.destination); } if (T.mix) T.mix.gain.value = v; } catch { } }
const Jukebox = (() => {
  const J = { list: [], i: 0, el: new Audio(), on: false, vol: .55, changed: () => { } }; let url = null;
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('roost-songs', 1); r.onupgradeneeded = () => r.result.createObjectStore('s', { autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = async (mode, f) => { try { const d = await db(); return await new Promise((ok, no) => { const t = d.transaction('s', mode), q = f(t.objectStore('s')); t.oncomplete = () => ok(q?.result ?? true); t.onerror = t.onabort = () => no(t.error); }); } catch { return null; } };
  J.load = async () => { const a = await run('readonly', s => s.getAll()); if (Array.isArray(a)) J.list = a; J.changed(); };
  J.add = async files => { const good = [...files].filter(f => /^audio\//.test(f.type) || /\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i.test(f.name)).map(f => ({ name: f.name.replace(/\.[^.]+$/, ''), blob: f })); if (!good.length) return { n: 0, kept: true }; const first = J.list.length; J.list.push(...good); J.i = first; J.changed(); const kept = await run('readwrite', s => { for (const g of good) s.add(g); }); return { n: good.length, kept: !!kept }; };
  J.clear = async () => { J.stop(); J.list = []; J.i = 0; await run('readwrite', s => { s.clear(); }); J.changed(); };
  J.play = () => { const s = J.list[J.i]; if (!s) return; if (url) URL.revokeObjectURL(url); J.el.src = url = URL.createObjectURL(s.blob); if (!STUCK) J.el.volume = J.vol; J.el.play().then(() => { bad = 0; }).catch(() => { }); J.on = true; };
  let bad = 0; J.next = () => { if (!J.list.length) return; J.i = (J.i + 1) % J.list.length; J.play(); }; J.stop = () => { J.on = false; J.el.pause(); };
  J.el.onended = () => { J.next(); J.changed(); }; J.el.onerror = () => { if (J.on && ++bad < J.list.length) { J.next(); J.changed(); } }; return J;
})();
// the soundtrack: real bands who let anyone share these recordings for free. gain evens out how loud each was mastered
const TAPES = [["Voices (2017 Version)", "The Rinn", "voices", 0.51], ["Stay with Me", "Shearer", "stay-with-me", 0.62], ["I", "Dead Smiling Pirates", "i", 0.72], ["Consequence of Dawn", "Shearer", "consequence-of-dawn", 0.65], ["Embers", "Avercage", "embers", 0.74], ["Can't Stop It", "Shearer", "cant-stop-it", 1.16], ["Peyote", "Kinematic", "peyote", 0.56], ["In My Hand", "Shearer", "in-my-hand", 1.0], ["Falling Star", "Colour Out", "falling-star", 0.66]].map(([title, by, f, gain]) => ({ name: `${title}, ${by}`, src: `songs/${f}.mp3`, gain, bad: false }));
const Tape = (() => {
  const T = { el: new Audio(), on: false, vol: .5, over: () => { } }; T.el.preload = 'auto'; let cur = null; T.gain = () => cur?.gain || 1;
  T.play = i => { cur = TAPES[i]; T.on = true; T.el.src = cur.src; T.set(); T.el.play().catch(() => { }); }; T.stop = () => { T.on = false; T.el.pause(); }; T.set = () => { const v = Math.min(1, T.vol * T.gain()); if (!STUCK) T.el.volume = v; else if (T.mix) T.mix.gain.value = v; };
  T.el.onended = () => { if (T.on) T.over(); }; T.el.onerror = () => { if (T.on && cur) { cur.bad = true; T.over(); } }; return T;
})();

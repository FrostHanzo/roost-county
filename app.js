// Roost County: installing, updates and offline play. Only runs on the game's own website.
{
  const $ = i => document.getElementById(i), web = location.protocol === 'https:' && !/claude|anthropic/.test(location.hostname), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), file = location.protocol === 'file:';
  const say = t => { $('appNote').textContent = t; }, standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('winApp').hidden = !(web && /Windows/.test(navigator.userAgent)); // the desktop version, which updates itself
  if ((web || local) && 'serviceWorker' in navigator && !/test/.test(location.hash)) {
    $('getIt').hidden = false; let ask = null; const btn = $('install'); btn.hidden = !!standalone; if (standalone) say('Installed. It plays without the internet, and new versions arrive when you are online.');
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; }); addEventListener('appinstalled', () => { btn.hidden = true; say('Installed. Look for Roost County with your other apps.'); });
    btn.onclick = async () => { if (ask) { ask.prompt(); await ask.userChoice; ask = null; } else say(/iPhone|iPad|Macintosh.*Mobile/.test(navigator.userAgent) ? 'On iPhone or iPad: tap Share, then Add to Home Screen.' : 'In Chrome or Edge, use the install icon in the address bar. In other browsers, use the zip.'); };
    const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.ready.then(r => setTimeout(() => r.active?.postMessage({ songs: TAPES.map(t => t.src) }), 20000)); /* songs save themselves for offline play, after the game is up */ navigator.serviceWorker.register('sw.js').then(r => { const ready = w => { if (!navigator.serviceWorker.controller) return; $('update').hidden = false; $('update').onclick = () => w.postMessage('update'); }; if (r.waiting) ready(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); }); }); setInterval(() => r.update().catch(() => { }), 36e5); }).catch(() => { });
    let once = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !once) { once = true; location.reload(); } });
  } else if (file) { $('getIt').hidden = false; $('install').hidden = $('zip').hidden = true; say('This is the downloaded copy. It plays without the internet.'); }
}

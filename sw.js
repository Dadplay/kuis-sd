/* Selalu ambil versi terbaru dari internet; jika offline, pakai salinan terakhir. */
const C = 'kuis-sd-v20';
const F = ['./', 'index.html', 'style.css', 'layout.css', 'kuis.css', 'theme.css', 'kuis-baru.css', 'kuis-baru.js', 'kuis-ui.js', 'script.js', 'materi-hub.js', 'bank.js', 'flashcard.js', 'games-shell.js', 'games.js', 'anim.js',
  'kamus-en.js', 'bahasa.js', 'ringkas.js', 'tangga.js', 'menara.js', 'duelbos.js', 'edit-games.js', 'kata.js', 'backup.js', 'dek-bawaan.js', 'online.js', 'discover.js', 'manifest.json', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(C).then(c => Promise.all(F.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

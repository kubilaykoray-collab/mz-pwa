// Uygulama kabuğunu önbelleğe alır; finans verisi burada değil, telefonun yerel deposunda durur.
const SURUM = 'finans-v11';
const DOSYALAR = ['./', 'index.html', 'manifest.webmanifest', 'ikon.svg', 'ikon-192.png', 'ikon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== SURUM).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Önce ağ (güncel sürüm), ağ yoksa önbellek.
// Yalnız başarılı (200) yanıtlar önbelleğe yazılır: sunucu 404/500 verirse
// çalışan kopya silinmez, önbellekteki sürüm açılır (21.11'deki 404 kilidi buydu).
// Sayfa açılışlarında (navigate) her zaman uygulama kabuğu './' kullanılır; bazı
// barındırmalar index.html'i '/'a yönlendirir ve yönlendirilmiş yanıt açılışta hata verir.
const yedek = req => req.mode === 'navigate'
  ? caches.match('./').then(r => r || caches.match(req))
  : caches.match(req);

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(r => {
        if (r.ok) { const k = r.clone(); caches.open(SURUM).then(c => c.put(e.request, k)); return r; }
        if (r.status >= 400) return yedek(e.request).then(c => c || r); // 404/500: çalışan kopya
        return r; // yönlendirme vb. olduğu gibi geçer
      })
      .catch(() => yedek(e.request).then(c => c || caches.match('index.html')))
  );
});

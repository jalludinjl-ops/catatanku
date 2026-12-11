const CACHE = 'catatanku-v3';
const FILES = ['./', './index.html', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Ambil versi terbaru di belakang layar, simpan untuk pembukaan berikutnya.
function refresh(request, key) {
  return fetch(request, { cache: 'no-store' }).then(res => {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(key || request, copy));
    }
    return res;
  });
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin) return;

  // Halaman aplikasi: langsung tampil dari HP, tanpa menunggu internet.
  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.match('./index.html').then(hit => {
        const net = refresh(e.request, './index.html').catch(() => hit);
        if (hit) { e.waitUntil(net); return hit; }
        return net;
      })
    );
    return;
  }

  // File lain (ikon, manifest): sama, dari HP dulu.
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      const net = refresh(e.request).catch(() => hit);
      if (hit) { e.waitUntil(net); return hit; }
      return net;
    })
  );
});

// অফলাইনে চালানোর জন্য অ্যাপের ফাইলগুলো ফোনে রেখে দেয়।
// অ্যাপ আপডেট করলে নিচের সংস্করণ নম্বর বাড়াতে হবে।
const CACHE = 'fitmap-v1';
const FILES = ['./', './index.html', './app.js?v=1', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// নিজের ফাইল: আগে নেট থেকে নতুনটা আনার চেষ্টা, না পেলে রাখা কপি
// বিজ্ঞাপন বা ফন্টের মতো বাইরের জিনিস: সবসময় নেট থেকে
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});

const CACHE_NAME = 'ganaderia-v1';
const ASSETS = [
    './',
    './index.html',
    './styles.css',
    './app.js',
    './manifest.json',
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap',
    'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js',
    'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'
];

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (e) => {
    e.respondWith(
        caches.match(e.request).then((res) => res || fetch(e.request).then((fetchRes) => {
            if (fetchRes && fetchRes.status === 200) {
                const clone = fetchRes.clone();
                caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
            }
            return fetchRes;
        }).catch(() => caches.match('./index.html')))
    );
});

self.addEventListener('sync', (e) => {
    if (e.tag === 'sync-data') {
        e.waitUntil(syncData());
    }
});

async function syncData() {
    // Placeholder for future cloud sync
    return Promise.resolve();
}

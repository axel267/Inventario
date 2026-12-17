const CACHE_NAME = 'inventario-v5';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './folderThemes.js',
  './deliveryUtils.js',
  './deliveryPoints.js',
  './deliveriesModule.js',
  './app.js',
  './icon.png',
  './manifest.json',
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js'
];

// Instalar el Service Worker y guardar en caché los recursos
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Activar y limpiar cachés antiguos
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
});

// Estrategia de red: Solo interceptar archivos locales del inventario
self.addEventListener('fetch', (event) => {
  // No interceptar peticiones a Firebase o APIs externas
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});

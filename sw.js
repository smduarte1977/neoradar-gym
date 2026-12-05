// Guarda os arquivos para o app abrir mesmo sem internet na academia.
const CACHE = 'neoradargym-v4';
const ARQ = ['./', 'index.html', 'css/estilo.css', 'js/i18n.js', 'js/db.js', 'js/figura.js', 'js/personal.js', 'js/voz.js', 'js/ia-fotos.js', 'js/nuvem.js', 'js/app.js',
  'data/exercicios.js', 'data/exercicios-en.js', 'data/treinos.js', 'img/neoradar-favicon-64.png', 'img/neoradar-horizontal-fundo-escuro.png', 'img/icone-192.png', 'manifest.webmanifest',
  'fonts/BigShoulders-Bold.ttf', 'fonts/InstrumentSans-Regular.ttf', 'fonts/InstrumentSans-Bold.ttf', 'fonts/DMMono-Regular.ttf'];
// Bibliotecas externas que não mudam (IA de fotos, cliente da nuvem): cache primeiro
const FIXOS = ['cdn.jsdelivr.net', 'storage.googleapis.com'];
const PESADOS = /\/vendor\//; // IA e cliente da nuvem: baixa na primeira vez e guarda
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQ))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (FIXOS.includes(u.hostname)) {
    e.respondWith(caches.match(e.request).then((m) => m || fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); } return r; })));
    return;
  }
  if (u.origin === location.origin && PESADOS.test(u.pathname)) {
    e.respondWith(caches.match(e.request).then((m) => m || fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); } return r; })));
    return;
  }
  if (u.origin !== location.origin) return; // Supabase e outros: sempre rede
  // rede primeiro (pega atualizações), cache se estiver offline
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// Service worker: guarda tudo em cache na primeira abertura para funcionar
// sem internet. Mudar VERSAO sempre que se publica uma alteração.
const VERSAO = 'psbo-v1.0.7';
const DESENVOLVIMENTO = ['localhost', '127.0.0.1'].includes(location.hostname);
const FONTES_CSS = 'https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;600;700&display=swap';

const FICHEIROS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'data/regras-clinicas.json', 'data/config.json',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'js/app.js', 'js/ui.js', 'js/util.js', 'js/estado.js', 'js/alarme.js', 'js/armazenamento.js',
  'js/motor-decisao.js', 'js/temporizador.js', 'js/conformidade.js', 'js/indicadores.js', 'js/csv.js', 'js/dados-exemplo.js',
  'js/ecras/1-inicio.js', 'js/ecras/2-local.js', 'js/ecras/3-resultado.js', 'js/ecras/4-secagem.js',
  'js/ecras/5-pele-seca.js', 'js/ecras/6-checklist.js', 'js/ecras/7-registos.js', 'js/ecras/8-painel.js',
  'js/ecras/9-protocolo.js', 'js/ecras/definicoes.js',
];

// Guarda a folha das Google Fonts e os ficheiros de letra que ela refere.
async function guardarFontes(cache) {
  try {
    const r = await fetch(FONTES_CSS, { mode: 'cors' });
    if (!r.ok) return;
    const css = await r.clone().text();
    await cache.put(FONTES_CSS, r);
    const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
    await Promise.all(urls.map((u) => fetch(u, { mode: 'cors' }).then((f) => f.ok && cache.put(u, f)).catch(() => {})));
  } catch { /* sem rede: usa as letras de recurso */ }
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then(async (c) => {
    // cache: 'reload' obriga a ir ao servidor: sem isto, a versão nova podia
    // guardar ficheiros antigos da cache HTTP do browser (o GitHub Pages usa 10 min).
    await c.addAll(FICHEIROS.map((u) => new Request(u, { cache: 'reload' })));
    await guardarFontes(c);
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Regras e configuração: rede primeiro (para receber revisões), cache se offline.
  // Em localhost (desenvolvimento) também é rede primeiro, para ver logo as alterações.
  if (url.origin === location.origin && (DESENVOLVIMENTO || url.pathname.includes('/data/'))) {
    e.respondWith(fetch(request).then((r) => {
      if (r.ok) caches.open(VERSAO).then((c) => c.put(request, r.clone()));
      return r;
    }).catch(() => caches.match(request, { ignoreSearch: true })));
    return;
  }

  // Restante (app e letras): cache primeiro, rede como recurso.
  e.respondWith(caches.match(request, { ignoreSearch: url.origin === location.origin }).then((em) => em || fetch(request).then((r) => {
    if (r.ok && (url.origin === location.origin || url.hostname.endsWith('gstatic.com') || url.hostname.endsWith('googleapis.com'))) {
      const copia = r.clone();
      caches.open(VERSAO).then((c) => c.put(request, copia));
    }
    return r;
  }).catch(() => (request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});

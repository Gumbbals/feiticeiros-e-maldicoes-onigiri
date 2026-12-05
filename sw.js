/* Service worker: app shell offline, rede primeiro para o código, cache primeiro para imagens */
const V = 'fm-v9-35';
const SHELL = ['./', 'index.html', 'favicon.ico', 'icons/favicon-16.png', 'icons/favicon-32.png', 'ds.css', 'ds-telas.css', 'ds-arte.js', 'art/icons/icones.css', 'art/icons/sprite.svg', 'fonts/bigshoulders-latin-700.woff2', 'fonts/bigshoulders-latin-400.woff2', 'fonts/sourcesans3-latin-var.woff2', 'fonts/sourcesans3-latin-italic-var.woff2', 'v3.css', 'fm-ext.js', 'migrar.js', 'carregando.js', 'config.js', 'extras.js', 'core.js', 'dados.js', 'dados.css', 'player.js', 'world.js', 'v3.js', 'docs.js', 'ficha2.js', 'inv.js', 'campanha.js', 'share.js', 'imgedit.js', 'extras4.js', 'imports.js', 'mesalive.js', 'wave1.js', 'wave2.js', 'wave3.js', 'wave4.js', 'wave5.js', 'wave6.js', 'wave7.js', 'wave8.js', 'wave9.js', 'vtt.js', 'vtt-sala.js', 'vtt-config.js', 'vtt-guia.js', 'vtt-mapa2.js', 'vtt-camadas.js', 'vtt-polimento.js', 'vtt-aovivo.js', 'vtt-pend.js', 'vtt-revisao.js', 'vtt-textos.js', 'vtt-nevoa2.js', 'ficha-edita.js', 'ficha-combos.js', 'vtt-meu.js', 'polir3.js', 'vtt-sair.js', 'vtt-hover.js', 'vtt-mais1.js', 'vtt-mais2.js', 'vtt-owlbear.js', 'vtt-sync2.js', 'vtt-carga.js', 'texto-regras.js', 'texto-regras.css', 'fluxos.js', 'fluxos.css', 'condicoes-auto.js', 'pacote-jjk.js', 'pacote-jjk.css', 'forja-feiticos.js', 'forja-feiticos.css', 'forja-dominio.js', 'forja-dominio.css', 'laboratorio.js', 'laboratorio.css', 'lab-ia.js', 'hb-ia.js', 'hb-ia.css', 'polir3.css', 'vtt-revisao.css', 'vtt-mapa2.css', 'vtt-polimento.css', 'vtt-sala.css', 'vtt-visual.css', 'vtt.css', 'ficha2.css', 'data/catalog.json', 'data/gmtables.json', 'manifest.webmanifest', 'icons/icon-192.png'];
/* F8: data/pacote-jjk.json (2,1 MB) não entra mais na instalação: ele é guardado pela regra geral do fetch (rede primeiro)
   quando a pessoa abre o pacote. Os retratos do pacote são de
   outros sites e nunca entram no cache do service worker (ficam com o cache comum do navegador). */
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/obr/')) return;
  if (u.pathname.startsWith('/img/') || u.pathname.startsWith('/icons/') || u.pathname.startsWith('/lib/') || u.pathname.startsWith('/fonts/')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => { const c = n.clone(); caches.open(V).then(k => k.put(e.request, c)); return n; })));
    return;
  }
  /* código e estilos: sempre revalida com o servidor (evita CSS velho com JS novo) */
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(n => { if (n.ok) { const c = n.clone(); caches.open(V).then(k => k.put(e.request, c)); } return n; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});

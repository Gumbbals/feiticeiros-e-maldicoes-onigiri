/* Guarda o site neste aparelho para as fichas abrirem sem internet. Substitui o service worker do site antigo:
   apaga só as telas antigas guardadas por ele. As fichas (IndexedDB) nunca passam por aqui. */
const VERSAO = '__VERSAO__', ARQUIVOS = '__ARQUIVOS__', CASA = 'fm-site-' + VERSAO, IMG = 'fm-imagens';
const LISTA = ARQUIVOS.startsWith('__') ? [] : JSON.parse(ARQUIVOS);
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil((async () => { const c = await caches.open(CASA); await c.add('/'); await Promise.all(LISTA.map(u => c.add(u).catch(() => undefined))); })()); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  let antigo = false;
  for (const k of await caches.keys()) { if (k.startsWith('fm-v')) { antigo = true; await caches.delete(k); } else if (k.startsWith('fm-site-') && k !== CASA) await caches.delete(k); }
  await self.clients.claim();
  // quem ainda está com uma tela do site antigo aberta recebe a nova; sem esperar, porque a navegação só anda depois da ativação
  if (antigo) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => undefined);
})()));
const html = r => /text\/html/.test(r.headers.get('content-type') || '');
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/__/')) return;
  // a página é sempre conferida com o servidor, para uma versão nova aparecer na hora
  if (q.mode === 'navigate') return e.respondWith((async () => {
    const c = await caches.open(CASA), rede = fetch(q.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { if (r.ok && html(r)) c.put('/', r.clone()); return r; });
    const espera = new Promise(ok => setTimeout(ok, 4000)).then(() => c.match('/'));
    try { return (await Promise.race([rede, espera])) || await rede; } catch { return (await c.match('/')) || Response.error(); }
  })());
  const im = /^\/(img2|telas)\//.test(u.pathname);
  if (!im && !/^\/(assets|fonts|data)\/|^\/favicon/.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(im ? IMG : CASA), tem = await c.match(q, { ignoreVary: true });
    const busca = () => fetch(q).then(r => { if (r.ok && !html(r)) c.put(q, r.clone()); return r; });
    if (tem) { if (!/^\/assets\//.test(u.pathname)) e.waitUntil(busca().catch(() => undefined)); return tem; }
    return busca();
  })());
});

/* Tela de carregamento (crg). Carrega no <head>, antes de tudo:
   1) aplica cedo o último tema usado (ou o do sistema), para a tela e o site não piscarem de tema;
   2) tira a tela assim que a primeira tela do site é desenhada em #app;
   3) some em no máximo 8 s e mostra a barra de erro se o site não abriu. Sem script inline (CSP). */
(function () {
  var d = document.documentElement, K = 'crg:tema', fim = false, mo = null;
  try { var t = localStorage.getItem(K) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dominio' : 'livro'); if (t === 'dominio' || t === 'livro') d.dataset.theme = t; } catch (e) { fmLog('carregando.js:7', e); }
  new MutationObserver(function () { try { if (d.dataset.theme) localStorage.setItem(K, d.dataset.theme); } catch (e) { fmLog('carregando.js:8', e); } }).observe(d, { attributes: true, attributeFilter: ['data-theme'] });
  var to = setTimeout(function () { sai(true); }, 8000);
  function erro() {
    if (document.querySelector('.err-bar') || !document.body) return;
    var b = document.createElement('div'); b.className = 'err-bar'; b.setAttribute('role', 'alert');
    b.innerHTML = 'O site não terminou de abrir. Seus dados estão salvos: recarregue sem cache. <button class="btn sm err-rel">Recarregar sem cache</button><button class="x sm err-x" aria-label="Fechar">×</button>';
    document.body.appendChild(b);
    b.querySelector('.err-rel').addEventListener('click', function () { var r = function () { location.reload(); }; try { caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }).then(r, r); } catch (e) { r(); } });
    b.querySelector('.err-x').addEventListener('click', function () { b.remove(); });
  }
  function sai(falhou) {
    if (fim) return; fim = true; clearTimeout(to); clearInterval(iv); if (mo) mo.disconnect();
    var c = document.getElementById('crg'), app = document.getElementById('app');
    if (app) app.removeAttribute('aria-busy');
    if (c) {   /* fade curto a partir da opacidade atual; se ainda nem apareceu (carga rápida), sai direto */
      var op = +getComputedStyle(c).opacity;
      if (op < .05) c.remove(); else { c.style.animation = 'none'; c.style.opacity = op; void c.offsetWidth; c.style.transition = 'opacity .18s ease-in'; c.style.opacity = 0; setTimeout(function () { c.remove(); }, 200); }
    }
    d.classList.add('crg-ok');
    if (falhou) erro();
  }
  function confere() {
    if (fim) return;
    if (document.querySelector('.err-bar')) return sai(false);   /* o site já mostrou um erro: a tela sai da frente */
    var app = document.getElementById('app');
    if (app && app.children.length && !app.querySelector('[data-crg]')) requestAnimationFrame(function () { requestAnimationFrame(function () { sai(false); }); });
  }
  function liga() {
    confere(); if (fim) return;
    mo = new MutationObserver(confere);
    var app = document.getElementById('app'); if (app) mo.observe(app, { childList: true });
    mo.observe(document.body, { childList: true });
  }
  var iv = setInterval(confere, 200);   /* antes do DOMContentLoaded (scripts ainda carregando) também vigia a barra de erro */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', liga, { once: true }); else liga();
  window.crgSai = sai;
})();

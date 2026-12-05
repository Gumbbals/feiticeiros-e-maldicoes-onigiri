/* Mudança de endereço: o endereço antigo leva as fichas locais para o novo e redireciona. */
(function () {
  var NOVO = 'https://feiticeiros-e-maldicoes-online-onigiri.web.app', ANTIGO = 'santuario-fm-onigiri.web.app', LS = 'santuario:v1';
  function b64e(s) { var b = new TextEncoder().encode(s), t = ''; for (var i = 0; i < b.length; i += 8192) t += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); var t = atob(s), b = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return new TextDecoder().decode(b); }
  if (location.hostname === ANTIGO) {
    var ents = {}; try { ents = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { fmLog('migrar.js:7', e); }
    var keep = {}; Object.keys(ents).forEach(function (k) { var e = ents[k]; if (e && !e.deleted) keep[k] = e; });
    var n = Object.keys(keep).filter(function (k) { return keep[k].kind !== 'meta'; }).length;
    var alvo = NOVO + '/' + (n ? '#migrar=' + b64e(JSON.stringify(keep)) : location.hash);
    if (localStorage.getItem('migrado') === '1' || !n) { location.replace(NOVO + '/' + location.hash); return; }
    if (alvo.length > 1900000) { document.addEventListener('DOMContentLoaded', function () { var d = document.createElement('div'); d.setAttribute('role', 'alert'); d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;padding:12px 14px;border-radius:10px;background:var(--ds-marca);color:var(--ds-marca-tx);font:16px/1.4 var(--ds-f-texto)'; d.textContent = 'O site mudou de endereço, mas suas fichas são grandes demais para levar sozinhas. Use Exportar em cada ficha e importe no novo endereço: ' + NOVO; document.body.appendChild(d); }); return; }
    localStorage.setItem('migrado', '1'); location.replace(alvo); return;
  }
  var h = location.hash;
  if (h.indexOf('#migrar=') === 0) {
    try {
      var vindo = JSON.parse(b64d(h.slice(8))), atual = JSON.parse(localStorage.getItem(LS) || '{}'), q = 0;
      /* segurança: qualquer um pode mandar um link #migrar=; só o redirecionamento do endereço antigo traz dados (fichas novas, meta ou mais novas) */
      var doAntigo = document.referrer.indexOf('https://' + ANTIGO + '/') === 0;
      if (!vindo || typeof vindo !== 'object' || Array.isArray(vindo)) throw new Error('formato');
      if (!doAntigo) throw new Error('origem');
      Object.keys(vindo).forEach(function (k) { var v = vindo[k]; if (!/^[\w-]{1,80}$/.test(k) || !v || typeof v !== 'object' || typeof v.kind !== 'string' || v.id != null && v.id !== k || (k === 'meta') !== (v.kind === 'meta')) return;
        if (!atual[k] || doAntigo && (vindo[k].updated || 0) > (atual[k].updated || 0)) { atual[k] = vindo[k]; if (vindo[k].kind !== 'meta') q++; } });
      localStorage.setItem(LS, JSON.stringify(atual)); window.__migradas = q;
    } catch (e) { window.__migradas = e.message === 'origem' ? -2 : -1; }
    history.replaceState(null, '', location.pathname + '#portao');
    addEventListener('load', function () { setTimeout(function () { if (window.toast) toast(window.__migradas > 0 ? window.__migradas + ' ficha(s) trazida(s) do endereço antigo.' : window.__migradas === -2 ? 'Este link de mudança de endereço não veio do endereço antigo do site, então nada foi trazido. Para passar fichas, use Exportar e Importar.' : window.__migradas < 0 ? 'Não foi possível trazer as fichas do endereço antigo. Use Exportar lá e Importar aqui.' : 'Endereço novo: as fichas já estavam aqui.'); }, 1200); });
  }
})();

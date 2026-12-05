/* vtt-carga.js: frente F8 (desempenho). O código do mapa (os vtt*.js, cerca de 725 KB) deixa de rodar em toda abertura do site:
   ele é carregado num lote só, na ordem de antes e com o vtt-sync2.js por último, quando a pessoa entra numa rota do mapa
   (#mapas, #mapa-…, #vtt-…) ou toca num atalho do site que leva ao mapa ("Abrir no mapa", "Levar combatentes ao mapa").
   Até o lote chegar, as rotas do mapa mostram "Abrindo a mesa…" (o mesmo texto de antes) e, quando ele chega, a tela é refeita.
   O que os vtt*.js faziam fora do mapa veio para cá, sem mudar nada do que se vê: o item Mapas do menu, os botões
   "Abrir no mapa" e "Levar combatentes ao mapa", o foco das tabelas que rolam de lado, o plural dos avisos, o atalho Mapas
   no "Mais" e na página Mesa, a última página fora do mapa (para o "Sair do mapa") e a gravação imediata ao esconder a página.
   Prefixo: vtc. Sem script inline (CSP): cada arquivo entra por <script src>, com o mesmo ?v= deste arquivo. */
'use strict';
const VTC = {
  lista: ['vtt.js', 'vtt-sala.js', 'vtt-config.js', 'vtt-guia.js', 'vtt-mapa2.js', 'vtt-camadas.js', 'vtt-polimento.js', 'vtt-aovivo.js', 'vtt-pend.js', 'vtt-revisao.js', 'vtt-textos.js', 'vtt-nevoa2.js', 'vtt-meu.js', 'vtt-sair.js', 'vtt-hover.js', 'vtt-mais1.js', 'vtt-mais2.js', 'vtt-owlbear.js', 'vtt-sync2.js'],
  v: (() => { try { const s = document.currentScript && document.currentScript.src; return s ? new URL(s).search : ''; } catch (e) { return ''; } })(),
  prom: null, pronto: false, erro: '', sujo: 0
};
const vtcEhMapa = h => /^#(mapas$|mapa-|vtt-)/.test(h || '');
const vtcBase = () => (S.route || '').split('-')[0];

/* ---------- o lote ----------
   Todos os arquivos começam a baixar juntos (<link rel=preload>) e rodam um depois do outro, na ordem da lista: cada <script>
   só entra quando o anterior terminou. Se um falha (rede), o lote para ali sem rodar os seguintes fora de ordem, e
   "Tentar de novo" continua do arquivo que faltou (os que já rodaram não rodam de novo). O lote termina no vtt-sync2.js. */
VTC.feitos = new Set();
function vtcUm(f) { return new Promise((ok, falha) => { const s = document.createElement('script'); s.src = f + VTC.v; s.dataset.vtc = f;
  s.onload = () => { VTC.feitos.add(f); ok(); }; s.onerror = () => { s.remove(); falha(new Error('não carregou ' + f)); }; document.body.appendChild(s); }); }
/* D-01: o CSS só do mapa e o das Forjas também vem com o lote, no mesmo lugar da cascata de antes (antes do arquivo "antes") */
function vtcCss(f, antes) { const v = VTC.v; if (document.querySelector(`link[data-vtc="${f}"]`)) return Promise.resolve();
  return new Promise((ok, falha) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = f + v; l.dataset.vtc = f;
    l.onload = ok; l.onerror = () => { l.remove(); falha(new Error('não carregou ' + f)); };
    const ref = document.querySelector(`link[rel="stylesheet"][href^="${antes}"]`); if (ref) ref.before(l); else document.head.appendChild(l); }); }
function vtcCarrega() {
  if (VTC.pronto) return Promise.resolve(true);
  if (VTC.prom) return VTC.prom;
  VTC.erro = '';
  const falta = VTC.lista.filter(f => !VTC.feitos.has(f));
  const pre = falta.map(f => { const l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = f + VTC.v; document.head.appendChild(l); return l; });
  VTC.prom = falta.reduce((p, f) => p.then(() => vtcUm(f)), Promise.all([vtcCss('vtt-visual.css', 'vtt-polimento.css'), vtcCss('vtt-mapa2.css', 'vtt-polimento.css')]))
    .then(() => { VTC.pronto = true; return true; }, e => { VTC.erro = String(e.message || e); VTC.prom = null; throw e; })
    .finally(() => pre.forEach(l => l.remove()));
  return VTC.prom;
}
window.vtcCarrega = vtcCarrega;
/* D-01: as Forjas (forja-feiticos.js e forja-dominio.js, cerca de 200 KB) também chegam sob demanda, no mesmo esquema do mapa:
   nas rotas que as usam (#feiticos, #dominio, e a ficha e o Grimório, que ganham os botões e as seções delas), render() espera o lote. */
const FRJ = { lista: ['forja-feiticos.js', 'forja-dominio.js'], prom: null, pronto: false };
function frjCarrega() {
  if (FRJ.pronto) return Promise.resolve(true);
  return FRJ.prom || (FRJ.prom = FRJ.lista.reduce((p, f) => p.then(() => VTC.feitos.has(f) ? 0 : vtcUm(f)), Promise.all([tardeCarrega(), vtcCss('forja-feiticos.css', 'ds-telas.css'), vtcCss('forja-dominio.css', 'ds-telas.css')]))
    .then(() => { FRJ.pronto = true; return true; }, e => { FRJ.prom = null; throw e; }));
}
/* D-01: o fim da lista de scripts (ficha-edita, ficha-combos, polir3, pacote-jjk, fluxos: cerca de 110 KB, nenhum usado na
   primeira pintura do Início) chega logo depois do load, na mesma ordem de antes. Uma rota que não seja o Início espera por ele;
   o Início é refeito quando ele chega (sem tirar o foco de quem já está mexendo). As Forjas vêm depois dele. */
const TARDE = { lista: ['ficha-edita.js', 'ficha-combos.js', 'polir3.js', 'pacote-jjk.js', 'texto-regras.js', 'fluxos.js', 'condicoes-auto.js'], prom: null, pronto: false };
function tardeCarrega() {
  if (TARDE.pronto) return Promise.resolve(true);
  return TARDE.prom || (TARDE.prom = TARDE.lista.reduce((p, f) => p.then(() => VTC.feitos.has(f) ? 0 : vtcUm(f)), Promise.resolve())
    .then(() => { TARDE.pronto = true; return true; }, e => { TARDE.prom = null; throw e; }));
}
window.tardeCarrega = tardeCarrega;
CARGA.push({ precisa: b => b !== 'portao', pronto: () => TARDE.pronto, carrega: tardeCarrega });
function tardeInicio() { tardeCarrega().then(() => { const app = document.getElementById('app'); if ((S.route || 'portao').split('-')[0] === 'portao' && app && !app.contains(document.activeElement)) render(); }, e => fmLog('vtt-carga.js:tarde', e)); }
/* as ilustrações dos cartões do Início (abaixo da dobra) só baixam depois do load: classe fm-artes no <html> (ds-telas.css) */
function tardeLoad() { document.documentElement.classList.add('fm-artes'); setTimeout(tardeInicio, 0); }
if (document.readyState === 'complete') tardeLoad(); else addEventListener('load', tardeLoad, { once: true });
window.frjCarrega = frjCarrega;
CARGA.push({ precisa: b => ['feiticos', 'dominio', 'ficha', 'grimorio'].includes(b), pronto: () => FRJ.pronto, carrega: frjCarrega });
/* Frente B: o Laboratório de HB (laboratorio.js e .css) chega sob demanda na rota #laboratorio, depois das Forjas (ele valida
   tudo pelas contas delas). O lab-ia.js (Firebase AI Logic, ~95 KB) só baixa no primeiro "Sugerir com IA" (laboratorio.js). */
const LABC = { prom: null, pronto: false };
function labcCarrega() {
  if (LABC.pronto) return Promise.resolve(true);
  return LABC.prom || (LABC.prom = Promise.all([frjCarrega(), vtcCss('laboratorio.css', 'ds-telas.css')]).then(() => VTC.feitos.has('laboratorio.js') ? 0 : vtcUm('laboratorio.js'))
    .then(() => { LABC.pronto = true; return true; }, e => { LABC.prom = null; throw e; }));
}
window.labcCarrega = labcCarrega;
CARGA.push({ precisa: b => b === 'laboratorio', pronto: () => LABC.pronto, carrega: labcCarrega });
/* "Configurar a ficha pela HB (IA)" (hb-ia.js e .css, ~25 KB): chega com a ficha, junto das Forjas. O laboratorio.js (IA e
   validação) e o lab-ia.js só baixam quando a pessoa abre um documento (hbAbre chama labcCarrega). */
const HBC = { prom: null, pronto: false };
function hbcCarrega() {
  if (HBC.pronto) return Promise.resolve(true);
  return HBC.prom || (HBC.prom = Promise.all([vtcCss('hb-ia.css', 'ds-telas.css'), VTC.feitos.has('hb-ia.js') ? 0 : vtcUm('hb-ia.js')])
    .then(() => { HBC.pronto = true; return true; }, e => { HBC.prom = null; throw e; }));
}
window.hbcCarrega = hbcCarrega;
CARGA.push({ precisa: b => b === 'ficha', pronto: () => HBC.pronto, carrega: hbcCarrega });
(() => { if (!NAV.some(n => n[0] === 'laboratorio')) { const j = NAV.findIndex(n => n[0] === 'forja'); NAV.splice(j >= 0 ? j + 1 : NAV.length, 0, ['laboratorio', 'Laboratório']); } })();
fmExt.depois('decorate', 'vtt-carga:labForja', function (base) { if (base !== 'forja' && base !== 'feiticos') return; const h = $('#app .page h1'); if (!h || $('#app .lab-ir')) return;
  h.insertAdjacentHTML('afterend', '<p class="lab-ir"><a class="btn ghost sm" href="#laboratorio">Laboratório de homebrew (HB): adaptar um personagem com ajuda da IA</a></p>'); });
/* tela de espera e de erro das rotas do mapa */
const VTC_ESPERA = '<div class="page"><p class="muted">Abrindo a mesa…</p></div>';
addEventListener('hashchange', () => { if (!VTC.pronto && !vtcEhMapa(location.hash)) document.body.classList.remove('vt-imersivo'); });
function vtcFalhou() { const app = document.getElementById('app'); document.body.classList.remove('vt-imersivo'); if (!app || !vtcEhMapa(location.hash)) return;
  app.innerHTML = '<div class="page"><div class="empty" role="alert"><p>A mesa não abriu: o código do mapa não chegou. Confira a conexão e tente de novo.</p><button class="btn" data-act="vtc-tenta">' + fi('refazer') + 'Tentar de novo</button> <a class="btn ghost" href="#portao">Voltar ao Início</a></div></div>'; }
/* entra na rota do mapa: carrega o lote e refaz a tela (se a pessoa ainda estiver no mapa) */
function vtcAbre() { if (!VTC.pronto && ['mapa', 'vtt'].includes(vtcBase())) document.body.classList.add('vt-imersivo'); /* a espera já tem a cara da sala, sem o topo do site piscando */
  vtcCarrega().then(() => { if (vtcEhMapa(location.hash) && ['mapas', 'mapa', 'vtt'].includes(vtcBase())) render(); }, () => vtcFalhou()); }
A['vtc-tenta'] = () => { const app = document.getElementById('app'); if (app) app.innerHTML = VTC_ESPERA; vtcAbre(); };
['mapas', 'mapa', 'vtt'].forEach(r => { V[r] = () => VTC_ESPERA; AFTER[r] = vtcAbre; });
/* atalhos do site que levam ao mapa: carregam o lote e chamam o atalho de verdade (o vtt.js troca estas entradas ao carregar) */
['vt-abrirmapa', 'vt-mesa2mapa'].forEach(k => { const stub = A[k] = function (el) { const a = arguments; vtcCarrega().then(() => { if (A[k] !== stub) A[k].apply(this, a); }, () => toast('O mapa não abriu: confira a conexão e tente de novo.')); }; });

/* ---------- o que os vtt*.js faziam fora do mapa ---------- */
/* vtt.js: item Mapas no menu do site */
(() => { if (!NAV.some(n => n[0] === 'mapas')) { const j = NAV.findIndex(n => n[0] === 'campanha'); NAV.splice(j >= 0 ? j + 1 : NAV.length, 0, ['mapas', 'Mapas']); } })();
/* vtt.js: na página Mesa, levar os combatentes ao mapa (na página da campanha o botão não aparece) */
fmExt.depois('decorate', 'vtt-carga:decVT', function (base) { if (base !== 'mesa') return; const h = $('#app .page h1'); if (!h || $('.vt-mesa-btn') || !(meta().mesa.list || []).length) return; h.insertAdjacentHTML('afterend', '<p class="vt-mesa-btn"><button class="btn ghost sm" data-act="vt-mesa2mapa">Levar combatentes ao mapa</button></p>'); });
/* vtt.js: atalho na ficha: abrir no mapa */
fmExt.depois('decorate', 'vtt-carga:decV4', function (base) { if (base !== 'ficha' && base !== 'ameaca' && base !== 'invocacao') return; const e = curEnt(); if (!e || isSh(e.id) || $('.vt-abrirmapa')) return; const acts = $('.fp-acts') || $('#app .page .row'); if (!acts) return;
  acts.insertAdjacentHTML('beforeend', `<button class="btn ghost sm vt-abrirmapa" data-act="vt-abrirmapa" data-id="${e.id}">Abrir no mapa</button>`); });
/* vtt.js: tabelas que rolam de lado (celular) recebem foco pelo teclado, para dar para rolar sem mouse (WCAG 2.1.1) */
function focaTabelas() { document.querySelectorAll('#app table, #modal table').forEach(t => { const rola = t.scrollWidth > t.clientWidth + 2; if (rola && !t.hasAttribute('tabindex')) { t.tabIndex = 0; t.dataset.rolaFoco = '1'; if (!t.getAttribute('aria-label') && !t.querySelector('caption')) { const h = t.closest('section, .blk, .page'); const tt = h && h.querySelector('h2, h3, h4'); t.setAttribute('aria-label', 'Tabela' + (tt ? ': ' + tt.textContent.trim().slice(0, 60) : '') + ' (role para o lado)'); } } else if (!rola && t.dataset.rolaFoco) { t.removeAttribute('tabindex'); delete t.dataset.rolaFoco; } }); }
fmExt.depois('decorate', 'vtt-carga:decTab', function (base) { requestAnimationFrame(focaTabelas); });
addEventListener('resize', () => { clearTimeout(window.__tabT); window.__tabT = setTimeout(focaTabelas, 200); });
/* vtt-polimento.js: avisos sem "(s)" e "(ns)": "1 imagem adicionada", "3 imagens adicionadas" */
function polPlural(msg) { if (typeof msg !== 'string' || !/\((n?s)\)/.test(msg)) return msg; const m = msg.match(/\d+/), um = m && +m[0] === 1;
  return msg.replace(/([A-Za-zÀ-ú]*?)m\(ns\)/g, (_, a) => um ? a + 'm' : a + 'ns').replace(/\(s\)/g, um ? '' : 's'); }
const _polToast = toast; toast = function (msg) { return _polToast.call(this, polPlural(msg)); };
/* vtt-revisao.js: achar a mesa pelo site ("Mais" e a página Mesa e Campanha ganham Mapas) */
if (typeof A.mais === 'function') { const _revMais = A.mais; A.mais = function () { const r = _revMais.apply(this, arguments); revMaisMapas(); return r; }; }
function revMaisMapas() { const box = document.querySelector('#modal .modal-box'); if (!box || box.querySelector('.rev-mais-mapas')) return; const lin = box.querySelector('.stack > .row');
  const h = '<a class="btn rev-mais-mapas" href="#mapas"><span class="rev-mm-t">Mapas</span><span class="rev-mm-s">Mesa virtual: mapa, tokens e dados</span></a>';
  if (lin) lin.insertAdjacentHTML('beforebegin', h); else { const h3 = box.querySelector('h3'); if (h3) h3.insertAdjacentHTML('afterend', h); } }
fmExt.filtro('decorate', 'vtt-carga:revDecora', function (r, base) { const seg = document.querySelector('#app .mc-seg');
  if (seg && !seg.querySelector('a[href="#mapas"]')) seg.insertAdjacentHTML('beforeend', '<a href="#mapas">Mapas</a>'); return r; });
/* vtt-sair.js: a última página do site fora do mapa, nesta aba (o "Sair do mapa" volta para ela) */
function vtcLembra() { const h = location.hash || '#portao'; if (vtcEhMapa(h)) return; try { sessionStorage.setItem('fm:sairVolta', h); } catch (e) { fmLog('vtt-carga.js:74', e); } }
vtcLembra(); addEventListener('hashchange', vtcLembra);
/* vtt-sair.js (A4): a gravação local espera 250 ms (store.saveLocal); recarregar ou fechar a aba logo depois de mexer
   perdia a mudança. Ao esconder a página, grava já. */
if (typeof store !== 'undefined' && typeof store.saveLocal === 'function') { const _sairSL = store.saveLocal; store.saveLocal = function () { VTC.sujo = Date.now(); return _sairSL.apply(this, arguments); }; }
function sairGravaJa() { if (!VTC.sujo || Date.now() - VTC.sujo > 1000) return; VTC.sujo = 0; try { store.gravaJa(); } catch (e) { fmLog('vtt-carga.js:79', e); } }   /* diário síncrono só do que ainda não foi gravado (dados.js) */
addEventListener('pagehide', sairGravaJa); addEventListener('beforeunload', sairGravaJa);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sairGravaJa(); });

/* Onda 6: Mesa e Campanha num só bloco. Um item no menu, um seletor no topo das duas telas e a campanha ativa ligada à Mesa */
'use strict';
(() => { const i = NAV.findIndex(n => n[0] === 'mesa'); if (i >= 0) NAV.splice(i, 1); const j = NAV.findIndex(n => n[0] === 'campanha'); if (j >= 0) NAV[j] = ['campanha', 'Mesa']; })(); /* mesmo rótulo do menu do celular; a página mostra Campanhas · Mesa · Mapas no topo */
const MC_BASES = ['campanha', 'mesa', 'aovivo'];
const campAtiva = () => { const id = (meta() || {}).campAtual; const cp = id && ent(id); return cp && !cp.deleted && cp.kind === 'campaign' ? cp : null; };
A['mc-ativa'] = el => { const m = meta(); m.campAtual = el.dataset.id || ''; save(m); toast(el.dataset.id ? 'Campanha ativa na Mesa' : 'A Mesa ficou sem campanha'); render(); };
A['mc-elenco'] = () => { const cp = campAtiva(); if (!cp) return; A['cp-mesa']({ dataset: { id: cp.id } }); };
function mcSeg(base) { const cp = campAtiva();
  return `<nav class="mc-seg" aria-label="Mesa e Campanha"><a href="#campanha" class="${base === 'campanha' ? 'on' : ''}" ${base === 'campanha' ? 'aria-current="page"' : ''}>Campanhas</a><a href="#mesa" class="${base === 'mesa' ? 'on' : ''}" ${base === 'mesa' ? 'aria-current="page"' : ''}>Mesa de combate</a></nav>
  ${base === 'mesa' ? (cp ? `<div class="mc-ctx"><span>Campanha ativa: <a href="#campanha-${cp.id}"><b>${esc(cp.nome || 'Sem nome')}</b></a> · ${plN((cp.membros || []).length, 'personagem', 'personagens')}</span><span class="row wrap"><button class="btn sm" data-act="mc-elenco">Levar o elenco à Mesa</button><button class="btn ghost sm" data-act="mc-ativa" data-id="">Desligar</button></span></div>`
    : list('campaign').length ? `<div class="mc-ctx"><span>Escolha a campanha desta Mesa:</span><select data-mc-sel aria-label="Campanha ativa"><option value="">Nenhuma</option>${list('campaign').map(c => `<option value="${c.id}">${esc(c.nome || 'Sem nome')}</option>`).join('')}</select></div>` : '') : ''}`; }
document.addEventListener('change', ev => { if (ev.target.dataset.mcSel != null) A['mc-ativa']({ dataset: { id: ev.target.value } }); });
fmExt.depois('decorate', 'wave6:decW6', function (base) { if (modOff('wave6')) return;
  /* o item único do menu fica aceso nas duas telas */
  if (MC_BASES.includes(base)) { const a = $('#nav a[href="#campanha"]'); if (a) a.classList.add('on'); }
  if (base !== 'campanha' && base !== 'mesa') return; const pg = $('#app .page'); if (!pg || pg.querySelector('.mc-seg')) return;
  const h1 = pg.querySelector('h1'); (h1 || pg.firstElementChild || pg).insertAdjacentHTML(h1 ? 'beforebegin' : 'afterbegin', mcSeg(base));
  const e = curEnt();
  /* dentro de uma campanha: ela vira a ativa e ganha o atalho para a Mesa */
  if (base === 'campanha' && e && e.kind === 'campaign') { const m = meta(); if (m.campAtual !== e.id) { m.campAtual = e.id; save(m); }
    const a = $('.cp-acts'); if (a && !a.querySelector('[data-act="mc-abrir"]')) a.insertAdjacentHTML('afterbegin', `<button class="btn sm" data-act="mc-abrir" data-id="${e.id}">Abrir na Mesa</button>`); } });
A['mc-abrir'] = el => { const m = meta(); m.campAtual = el.dataset.id; save(m); A['cp-mesa']({ dataset: { id: el.dataset.id } }); go('mesa'); };
/* no computador o aviso de salvamento virou um ponto: o texto fica no título e no leitor de tela */
const _pcW6 = paintCloud; paintCloud = function () { _pcW6.apply(this, arguments); const el = $('#cloud'); if (el) { el.title = el.textContent; el.setAttribute('aria-label', el.textContent); } };
try { paintCloud(); } catch (e) { fmLog('wave6.js:25', e); }

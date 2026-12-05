/* vtt-guia.js: criado pelo plano de clareza da mesa virtual (Agente 3: visual e guia)
   - um só conjunto de ícones SVG de linha para a sala;
   - dica com nome e atalho em todo ícone, atalhos de ferramenta por letra;
   - estado vazio que ensina e tour de primeira vez.
   Só estende o vtt.js por embrulho; nenhum data-act, data-vt, id ou função existente é renomeado. */

/* ---------- ícones ----------
   Desenhos próprios, feitos à mão para este site (não copiados do Owlbear nem de bibliotecas de ícones).
   Grade 24×24, traço 2 em currentColor, pontas e cantos arredondados, sem preenchimento. */
const GUIA_ICO = {
  mover: '<path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  regua: '<path d="M3 16.5 16.5 3 21 7.5 7.5 21z"/><path d="M7.5 12l2 2M10.5 9l2 2M13.5 6l2 2"/>',
  area: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  desenho: '<path d="M4 20l4.2-1L19.5 7.7a2.1 2.1 0 0 0-3-3L5.2 15.8z"/><path d="M14.5 6.5l3 3"/>',
  nevoa: '<path d="M7 18.5h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.2 11.2 3.7 3.7 0 0 0 7 18.5z"/>',
  parede: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M12 9.7v4.6M7 14.3V19M17 14.3V19"/>',
  objeto: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  texto: '<path d="M5 7V4.5h14V7M12 4.5v15M9 19.5h6"/>',
  desfazer: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  refazer: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  busca: '<circle cx="11" cy="11" r="7"/><path d="m16.2 16.2 4.3 4.3"/>',
  cenas: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12.5 9 5 9-5M3 16.5l9 5 9-5"/>',
  combate: '<path d="M4 4l11 11M20 4 9 15"/><path d="M12.5 17.5l5-5M6.5 12.5l5 5M16 16l3.5 3.5M8 16l-3.5 3.5"/>',
  mapa: '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>',
  adereco: '<path d="M4 11V8.5A4.5 4.5 0 0 1 8.5 4h7A4.5 4.5 0 0 1 20 8.5V11"/><rect x="3" y="11" width="18" height="9" rx="1.5"/><path d="M12 14v2.5"/>',
  montagem: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
  pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  anexo: '<path d="m20.5 11.5-8.3 8.3a5 5 0 0 1-7-7l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.4 8.4a1.8 1.8 0 0 1-2.6-2.6l7.6-7.6"/>',
  nota: '<path d="M5 3.5h14v11.5l-5.5 5.5H5z"/><path d="M13.5 20.5V15H19M8.5 8h7M8.5 11.5h4.5"/>',
  efeito: '<path d="m11 4 1.8 5.2L18 11l-5.2 1.8L11 18l-1.8-5.2L4 11l5.2-1.8z"/><path d="M19 3v4M17 5h4"/>',
  ativos: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  ajuda: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 4"/><path d="M12 17.2h.01"/>',
  painel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  grade: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  colecao: '<path d="M4 7a2 2 0 0 1 2-2h3.5l2 2H18a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
  ajustes: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  dado: '<path d="m12 2.8 8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><path d="m12 7.5 4 6.8H8z"/><path d="M12 2.8v4.7M4 7.4l4 6.9M20 7.4l-4 6.9M8 14.3l-4 2.3M16 14.3l4 2.3M8 14.3l4 6.9 4-6.9"/>'
};
const guiaSvg = (k, cls) => GUIA_ICO[k] ? `<svg class="guia-ico${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${GUIA_ICO[k]}</svg>` : '';
/* nome, ícone e atalho de cada controle */
const GUIA_FERR = { mover: ['mover', 'V'], regua: ['regua', 'R'], area: ['area', 'A'], desenho: ['desenho', 'D'], nevoa: ['nevoa', 'N'], parede: ['parede', 'P'], objeto: ['objeto', 'O'], texto: ['texto', 'T'] };
const GUIA_LETRA = Object.fromEntries(Object.entries(GUIA_FERR).map(([t, [, l]]) => [l.toLowerCase(), t]));
const GUIA_DOCK = { busca: ['busca', 'Ctrl+K'], cenas: ['cenas'], combate: ['combate'], mapa: ['mapa'], objeto: ['adereco'], montagem: ['montagem'], personagens: ['pessoa'], anexo: ['anexo'], nota: ['nota'], efeito: ['efeito'], ativos: ['ativos'], config: ['ajustes'], configuracoes: ['ajustes'] };
const GUIA_ABA = { mapa: 'mapa', objeto: 'adereco', montagem: 'montagem', token: 'pessoa', anexo: 'anexo', nota: 'nota', efeito: 'efeito' };

/* põe o SVG no lugar do símbolo antigo, guardando o nome do controle e a dica com atalho */
function guiaPoeIcone(b, k, nome, atalho, manter) { if (!b || !GUIA_ICO[k]) return;
  const tem = b.querySelector(':scope > svg.guia-ico');
  if (!tem || tem.dataset.k !== k) { if (tem) tem.remove();
    [...b.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) { if (!manter) n.remove(); else { const t = n.textContent.replace(/^[^\p{L}\p{N}]+/u, ''); if (t !== n.textContent) n.textContent = t; } } else if (n.nodeType === 1 && (n.matches('span[aria-hidden="true"]:not(.vt-marca)') || n.matches('.vt-ico-t'))) n.remove(); });
    b.insertAdjacentHTML('afterbegin', guiaSvg(k)); b.querySelector(':scope > svg.guia-ico').dataset.k = k; }
  nome = nome || b.getAttribute('aria-label') || b.dataset.guiaNome || b.title || '';
  if (!b.getAttribute('aria-label') && nome && !b.textContent.trim()) b.setAttribute('aria-label', nome);
  /* F8: só grava o que mudou (gravar o mesmo valor também gera mutação e faz os observadores da sala rodarem a cada quadro) */
  const dica = atalho ? `${nome} (${atalho})` : nome; if (!b.classList.contains('guia-tem')) b.classList.add('guia-tem'); if (b.dataset.guiaDica !== dica) b.dataset.guiaDica = dica;
  const ks = atalho && atalho.replace('Ctrl+', 'Control+'); if (atalho && b.getAttribute('aria-keyshortcuts') !== ks) b.setAttribute('aria-keyshortcuts', ks); if (b.dataset.guiaT === undefined && dica && b.title !== dica) b.title = dica; }

function guiaIcones() { const vt = document.getElementById('vt'); if (!vt) return;
  document.querySelectorAll('.vt-t[data-t]').forEach(b => { const f = GUIA_FERR[b.dataset.t]; if (!f) return; const nome = (b.querySelector('span:not([aria-hidden])') || {}).textContent || b.getAttribute('aria-label'); guiaPoeIcone(b, f[0], nome, f[1]); });
  document.querySelectorAll('.vt-undo').forEach(b => guiaPoeIcone(b, 'desfazer', 'Desfazer', 'Ctrl+Z'));
  document.querySelectorAll('.vt-redo').forEach(b => guiaPoeIcone(b, 'refazer', 'Refazer', 'Ctrl+Y'));
  document.querySelectorAll('.vt-dock button[data-k]').forEach(b => { const d = GUIA_DOCK[b.dataset.k]; if (!d) return; const nome = (b.querySelector('small') || {}).textContent || b.title || b.getAttribute('aria-label'); guiaPoeIcone(b, d[0], nome, d[1]); });
  const mb = vt.querySelector('.vt-menub'); if (mb) guiaPoeIcone(mb, 'menu', 'Menu da sala');
  vt.querySelectorAll('.vt-bar [data-act="vt-zoom"]').forEach(b => { const mais = +b.dataset.z > 1; guiaPoeIcone(b, mais ? 'mais' : 'menos', mais ? 'Aproximar' : 'Afastar', mais ? 'roda do mouse' : ''); });
  vt.querySelectorAll('.vt-bar [data-act="vt-ajuda"]').forEach(b => guiaPoeIcone(b, 'ajuda', 'Ajuda', '?'));
  vt.querySelectorAll('.vt-bar [data-act="vt-painel"]').forEach(b => guiaPoeIcone(b, 'painel', 'Mostrar ou esconder o painel'));
  guiaChipIcones(); }
function guiaChipIcones() { const e = document.querySelector('.vt-chipesc'), c = document.querySelector('.vt-chipcol');
  if (e) guiaPoeIcone(e, 'grade', 'Grade e escala', '', true);
  if (c) guiaPoeIcone(c, 'colecao', 'Coleção ativa', '', true); }
function guiaAbasIcones() { document.querySelectorAll('.vt-at-it').forEach(b => { const n = b.firstChild; if (n && n.nodeType === 3 && /^\s*✦/.test(n.textContent)) { n.textContent = n.textContent.replace(/^\s*✦\s*/, ''); b.insertAdjacentHTML('afterbegin', guiaSvg('colecao')); } });
  document.querySelectorAll('.vt-at-abas button[data-aba]').forEach(b => { const k = GUIA_ABA[b.dataset.aba]; const s = b.querySelector('span[aria-hidden="true"]'); if (!k || (s && s.querySelector('svg'))) return; if (s) s.innerHTML = guiaSvg(k); else b.insertAdjacentHTML('afterbegin', `<span aria-hidden="true">${guiaSvg(k)}</span>`); }); }

/* os elementos nascem de novo a cada desenho da mesa: embrulhos + um observador barato (um quadro por rodada de mudanças) */
function guiaArruma() { guiaIcones(); guiaVazioChk(true); guiaObserva(); }
if (AFTER.mapa) { const _guiaAfterMapa = AFTER.mapa; AFTER.mapa = function () { const r = _guiaAfterMapa.apply(this, arguments); guiaArruma(); guiaTourPrimeira(); return r; }; }
if (AFTER.vtt) { const _guiaAfterVtt = AFTER.vtt; AFTER.vtt = function () { const r = _guiaAfterVtt.apply(this, arguments); guiaArruma(); guiaTourPrimeira(); Promise.resolve(r).then(guiaArruma, () => { }); return r; }; }
const _guiaChips = vtChips; vtChips = function () { const r = _guiaChips.apply(this, arguments); guiaChipIcones(); return r; };
const _guiaBib = A['vt-bib']; A['vt-bib'] = async function () { const r = await _guiaBib.apply(this, arguments); guiaAbasIcones(); return r; };
const GUIA = { obs: null, obsEl: null, raf: 0, vazio: null, tour: null, dicaEl: null, dicaDe: null };
function guiaObserva() { const vt = document.getElementById('vt'); if (!vt || GUIA.obsEl === vt) return; if (GUIA.obs) GUIA.obs.disconnect(); GUIA.obsEl = vt;
  GUIA.obs = new MutationObserver(() => { if (GUIA.raf) return; GUIA.raf = requestAnimationFrame(() => { GUIA.raf = 0; guiaIcones(); guiaVazioChk(); }); });
  GUIA.obs.observe(vt, { childList: true, subtree: true }); }
new MutationObserver(() => { const m = document.getElementById('modal'); if (m && m.querySelector('.vt-at-abas')) guiaAbasIcones(); }).observe(document.getElementById('modal') || document.body, { childList: true, subtree: true });

/* ---------- dica com nome e atalho (mouse e teclado; o toque não abre dica) ---------- */
function guiaDicaEl() { let d = document.getElementById('guia-dica'); if (!d) { d = document.createElement('div'); d.id = 'guia-dica'; d.className = 'guia-dica'; d.setAttribute('role', 'tooltip'); d.hidden = true; document.body.appendChild(d); } return d; }
function guiaDicaMostra(el) { const txt = el.dataset.guiaDica; if (!txt) return; guiaDicaEsconde(); const d = guiaDicaEl(); d.textContent = txt; d.hidden = false; GUIA.dicaDe = el;
  if (el.title) { el.dataset.guiaT = el.title; el.removeAttribute('title'); }
  const r = el.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight, m = 8; let x, y;
  if (el.closest('#vt-ferr')) { x = r.left - w - m; y = r.top + r.height / 2 - h / 2; if (x < 4) x = r.right + m; }
  else if (r.top < 70) { x = r.left + r.width / 2 - w / 2; y = r.bottom + m; }
  else { x = r.left + r.width / 2 - w / 2; y = r.top - h - m; }
  d.style.left = Math.max(4, Math.min(innerWidth - w - 4, x)) + 'px'; d.style.top = Math.max(4, Math.min(innerHeight - h - 4, y)) + 'px'; }
function guiaDicaEsconde() { const el = GUIA.dicaDe; GUIA.dicaDe = null; if (el && el.dataset.guiaT !== undefined) { el.title = el.dataset.guiaT; delete el.dataset.guiaT; } const d = document.getElementById('guia-dica'); if (d) d.hidden = true; }
document.addEventListener('pointerover', ev => { if (ev.pointerType !== 'mouse' || !matchMedia('(hover: hover)').matches || (GUIA.toqueEm && performance.now() - GUIA.toqueEm < 800)) return; const el = ev.target.closest && ev.target.closest('.guia-tem'); if (el && el !== GUIA.dicaDe) guiaDicaMostra(el); });
document.addEventListener('pointerout', ev => { const el = GUIA.dicaDe; if (el && !(ev.relatedTarget && el.contains(ev.relatedTarget))) guiaDicaEsconde(); });
document.addEventListener('pointerdown', ev => { if (ev.pointerType !== 'mouse') GUIA.toqueEm = performance.now(); }, true);
document.addEventListener('focusin', ev => { const el = ev.target.closest && ev.target.closest('.guia-tem'); if (el && el.matches(':focus-visible') && !(GUIA.toqueEm && performance.now() - GUIA.toqueEm < 800)) guiaDicaMostra(el); else if (GUIA.dicaDe) guiaDicaEsconde(); });
document.addEventListener('focusout', () => { if (GUIA.dicaDe && GUIA.dicaDe === document.activeElement) guiaDicaEsconde(); });
document.addEventListener('pointerdown', () => { if (GUIA.dicaDe) guiaDicaEsconde(); }, true);
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && GUIA.dicaDe) guiaDicaEsconde(); }, true);

/* ---------- atalhos de ferramenta por letra ---------- */
function guiaCampo(el) { return !!el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable); }
document.addEventListener('keydown', ev => { if (!document.getElementById('vt') || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || guiaCampo(document.activeElement) || document.querySelector('#modal.on')) return;
  const t = GUIA_LETRA[(ev.key || '').toLowerCase()]; if (!t || !document.querySelector(`.vt-t[data-t="${t}"]`)) return; ev.preventDefault(); A['vt-tool']({ dataset: { t } }); });

/* ---------- ajuda: atalhos de letra e botão "Ver o tour" ---------- */
const _guiaAjuda = A['vt-ajuda']; A['vt-ajuda'] = function () { const r = _guiaAjuda.apply(this, arguments); const box = document.querySelector('#modal .modal-box'); if (!box || box.querySelector('[data-act="guia-tour"]')) return r;
  const at = [...box.querySelectorAll('h4')].find(h => /Atalhos/.test(h.textContent)), ul = at && at.nextElementSibling;
  if (ul) ul.insertAdjacentHTML('afterbegin', `<li>${Object.values(GUIA_FERR).map(([, l]) => `<kbd>${l}</kbd>`).join(' ')}: trocam de ferramenta (Mover, Régua, Área, Desenhar, Névoa, Paredes, Objetos, Texto) · <kbd>Ctrl</kbd>+<kbd>K</kbd>: buscar · <kbd>Ctrl</kbd>+<kbd>Y</kbd>: refazer · <kbd>Espaço</kbd> na régua: ponto de virada</li><li><kbd>Alt</kbd>+arrastar: duplicar · <kbd>Ctrl</kbd> ao soltar: sem grade · <kbd>Shift</kbd>+roda: zoom fino · <kbd>+</kbd>/<kbd>−</kbd>: zoom · alça no canto do token: tamanho · clique direito ou toque longo: menu do item</li>`);
  (box.querySelector('h3') || box.firstChild).insertAdjacentHTML('afterend', '<p class="guia-ajtour"><button class="btn sm" data-act="guia-tour">Ver o tour</button></p>'); return r; };

/* ---------- estado vazio ---------- */
function guiaVazioAgora() { const st = VT.st; if (!st || !vtGM()) return false; return !(st.bg && st.bg.url) && !(st.props || []).length && !(st.tokens || []).length; }
function guiaVazioChk(forca) { const stg = document.getElementById('vt-stage'); if (!stg) return; const v = guiaVazioAgora(); let el = document.getElementById('guia-vazio');
  if (!forca && el && v === GUIA.vazio) return; GUIA.vazio = v;
  if (!el && v) { stg.insertAdjacentHTML('beforeend', `<div class="guia-vazio" id="guia-vazio" role="region" aria-label="Mapa vazio"><div class="guia-vazio-c">${typeof dsIlu === 'function' && dsIlu('mapa-vazio') ? `<span class="ds-vazio guia-vazio-ilu" aria-hidden="true">${dsIlu('mapa-vazio')}</span>` : guiaSvg('ativos')}<p class="guia-vazio-t">Esta cena ainda não tem mapa</p><p>Arraste uma imagem do computador para cá ou clique em Abrir Mapas para escolher uma.</p>
    <div class="guia-vazio-b"><button class="btn sm" data-act="vt-dock" data-k="mapa">${guiaSvg('mapa')}Abrir Mapas</button><button class="btn sm ghost" data-act="vt-dock" data-k="personagens">${guiaSvg('pessoa')}Pôr um personagem</button><button class="btn sm ghost" data-act="guia-tour">Ver o tour</button></div></div></div>`); el = document.getElementById('guia-vazio'); }
  if (el) el.hidden = !v; }
fmExt.filtro('vtPinta', 'vtt-guia:guiaPinta', function (r) { const v = guiaVazioAgora(); if (v !== GUIA.vazio || (v && !document.getElementById('guia-vazio'))) guiaVazioChk(true); return r; });

/* ---------- tour de primeira vez ---------- */
const GUIA_PASSOS = [
  ['.vt-menub', 'Menu da sala', 'Aqui ficam mapas e cenas, configurações da sala, a ajuda e a volta ao site.'],
  ['#vt-ferr', 'Ferramentas', 'Mover, medir, áreas, desenhar, névoa, paredes, objetos e texto. Atalhos: V, R, A, D, N, P, O e T.'],
  ['.vt-dock', 'Barra de baixo', 'Tudo o que se põe no mapa: mapas, personagens, adereços, notas e efeitos. Toque e escolha.'],
  ['.vt-chipesc', 'Escala da grade', 'Mostra quanto vale cada quadrado. Toque para mudar a grade e o mapa.'],
  ['#cfg-dadosb', 'Dados', 'Role dados, testes e iniciativa aqui; o resultado aparece para a mesa toda.']];
function guiaTourVisto() { try { return !!localStorage.getItem('fm:tourVTT'); } catch (e) { return true; } }
function guiaTourPrimeira() { if (guiaTourVisto() || GUIA.tour) return; setTimeout(() => { if (!document.getElementById('vt') || guiaTourVisto() || GUIA.tour || document.querySelector('#modal.on')) return; guiaTour(); }, 700); }
function guiaVisivel(el) { if (!el) return false; const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; }
function guiaTour() { if (!document.getElementById('vt')) return; try { localStorage.setItem('fm:tourVTT', '1'); } catch (e) { fmLog('vtt-guia.js:137', e); }
  if (document.querySelector('#modal.on')) closeModal(); guiaDicaEsconde();
  const passos = GUIA_PASSOS.filter(([s]) => guiaVisivel(document.querySelector(s))); if (!passos.length) return;
  guiaTourFecha(true); const a = document.activeElement; GUIA.tour = { i: 0, passos, volta: a && a !== document.body ? a : null };
  document.body.insertAdjacentHTML('beforeend', `<div class="guia-foco" id="guia-foco" aria-hidden="true"></div><div class="guia-tour" id="guia-tour" role="dialog" aria-modal="false" aria-labelledby="guia-tour-tit" aria-describedby="guia-tour-txt" tabindex="-1"><i class="guia-tour-seta" aria-hidden="true"></i>
    <p class="guia-tour-n" id="guia-tour-n" aria-live="polite"></p><h2 class="guia-tour-tit" id="guia-tour-tit"></h2><p class="guia-tour-txt" id="guia-tour-txt"></p>
    <div class="guia-tour-b"><button class="btn sm ghost" data-act="guia-tour-pula">Pular</button><button class="btn sm" data-act="guia-tour-prox" id="guia-tour-prox">Próximo</button></div></div>`);
  guiaTourPasso(); }
function guiaTourPasso() { const T = GUIA.tour, b = document.getElementById('guia-tour'); if (!T || !b) return; const [sel, tit, txt] = T.passos[T.i], n = T.passos.length;
  document.getElementById('guia-tour-n').textContent = `${T.i + 1} de ${n}`; document.getElementById('guia-tour-tit').textContent = tit; document.getElementById('guia-tour-txt').textContent = txt;
  document.getElementById('guia-tour-prox').textContent = T.i === n - 1 ? 'Concluir' : 'Próximo'; guiaTourPosiciona(); b.focus({ preventScroll: true }); }
function guiaTourPosiciona() { const T = GUIA.tour, b = document.getElementById('guia-tour'), f = document.getElementById('guia-foco'); if (!T || !b) return; const alvo = document.querySelector(T.passos[T.i][0]);
  if (!alvo) return guiaTourFecha(); const r = alvo.getBoundingClientRect(), p = 6, W = innerWidth, H = innerHeight, m = 14;
  Object.assign(f.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' });
  const w = b.offsetWidth, h = b.offsetHeight, cx = r.left + r.width / 2, cy = r.top + r.height / 2; let x, y, lado;
  const cabe = { left: r.left - p - m - w >= 8, right: r.right + p + m + w <= W - 8, top: r.top - p - m - h >= 8, bottom: r.bottom + p + m + h <= H - 8 };
  const ordem = r.width > W * 0.45 ? ['top', 'bottom', 'left', 'right'] : r.left > W / 2 ? ['left', 'top', 'bottom', 'right'] : ['bottom', 'right', 'top', 'left'];
  lado = ordem.find(k => cabe[k]) || 'meio';
  if (lado === 'left') { x = r.left - p - m - w; y = cy - h / 2; } else if (lado === 'right') { x = r.right + p + m; y = cy - h / 2; }
  else if (lado === 'top') { x = cx - w / 2; y = r.top - p - m - h; } else if (lado === 'bottom') { x = cx - w / 2; y = r.bottom + p + m; } else { x = (W - w) / 2; y = (H - h) / 2; }
  x = Math.max(8, Math.min(W - w - 8, x)); y = Math.max(8, Math.min(H - h - 8, y)); b.style.left = x + 'px'; b.style.top = y + 'px'; b.dataset.lado = lado;
  const s = b.querySelector('.guia-tour-seta'); if (lado === 'left' || lado === 'right') { s.style.top = Math.max(14, Math.min(h - 14, cy - y)) + 'px'; s.style.left = ''; } else { s.style.left = Math.max(14, Math.min(w - 14, cx - x)) + 'px'; s.style.top = ''; } }
function guiaTourFecha(semFoco) { const T = GUIA.tour; GUIA.tour = null; ['guia-tour', 'guia-foco'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); });
  if (!semFoco && T) { const v = T.volta && document.contains(T.volta) ? T.volta : document.getElementById('vt-cv'); if (v && v.focus) v.focus({ preventScroll: true }); } }
A['guia-tour'] = () => guiaTour();
A['guia-tour-prox'] = () => { const T = GUIA.tour; if (!T) return; if (T.i >= T.passos.length - 1) return guiaTourFecha(); T.i++; guiaTourPasso(); };
A['guia-tour-pula'] = () => guiaTourFecha();
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && GUIA.tour && !document.querySelector('#modal.on')) { ev.preventDefault(); ev.stopImmediatePropagation(); guiaTourFecha(); } }, true);
document.addEventListener('pointerdown', ev => { if (GUIA.tour && !(ev.target.closest && ev.target.closest('#guia-tour'))) guiaTourFecha(true); }, true);
addEventListener('resize', () => { if (GUIA.tour) guiaTourPosiciona(); });
addEventListener('hashchange', () => { if (GUIA.tour) guiaTourFecha(true); });
/* a dica some no primeiro toque em qualquer lugar (ouvinte no window, antes dos outros) e sozinha depois de 4 s */
window.addEventListener('pointerdown', () => { if (GUIA.dicaDe) guiaDicaEsconde(); }, true);
const _guiaMostraT = guiaDicaMostra; guiaDicaMostra = function (el) { const r = _guiaMostraT.apply(this, arguments); clearTimeout(GUIA.dicaT); GUIA.dicaT = setTimeout(() => { if (GUIA.dicaDe === el && document.activeElement !== el) guiaDicaEsconde(); }, 4000); return r; };

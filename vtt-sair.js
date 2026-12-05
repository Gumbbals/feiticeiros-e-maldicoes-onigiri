/* vtt-sair.js: Agente V (auditoria do mapa e botão "Sair do mapa"). Prefixo: sair.
   Só estende por embrulho e ouvintes; nenhum data-act, data-vt, id ou função existente é renomeado.
   1. Botão "Sair do mapa" no canto superior esquerdo da sala (como a seta de voltar do Owlbear), atalho Shift+Esc.
      O "Voltar ao site" do menu ☰ chama a mesma função, sairDoMapa().
   2. Volta para a última rota do site fora do mapa (ou para o Início, se o mapa foi aberto direto por um link).
   3. Mesa ao vivo: espera até 2 s pelas jogadas ainda a caminho; nada é apagado nem desfeito ao sair.
   4. Nada do modo imersivo fica no site: classes do corpo, observadores, dicas, painéis e tela cheia.
   5. Correções da auditoria do mapa (ver o relatório do Agente V). */

const SAIR = { volta: '', saindo: false, CHAVE: 'fm:sairVolta', ESPERA: 2000 };

/* ---------- rotas ---------- */
const sairEhMapa = h => /^#(mapas$|mapa-|vtt-)/.test(h || '');
function sairLembra() { const h = location.hash || '#portao'; if (sairEhMapa(h)) return; SAIR.volta = h; try { sessionStorage.setItem(SAIR.CHAVE, h); } catch (e) { fmLog('vtt-sair.js:14', e); } }
/* destino: a última página do site nesta aba; se ela apontava para algo apagado, ou se não há (link direto), o Início */
function sairDestino() { let h = SAIR.volta; if (!h) try { h = sessionStorage.getItem(SAIR.CHAVE) || ''; } catch (e) { fmLog('vtt-sair.js:16', e); }
  if (!h || sairEhMapa(h) || h === '#') return '#portao';
  const m = /^#(ficha|ameaca|invocacao|campanha)-(.+)$/.exec(h); if (m) { const e = typeof ent === 'function' && ent(m[2]); if (!e || e.deleted) return '#portao'; }
  return h; }
sairLembra(); addEventListener('hashchange', sairLembra);

/* ---------- jogadas ao vivo ainda a caminho do servidor ---------- */
function sairPendentes() { if (typeof VIVO === 'undefined' || !VT.sid || !Array.isArray(VIVO.pend)) return 0;
  return VIVO.pend.filter(p => p && p.sid === VT.sid && p.op && (p.fila || (p.tx && !p.ok))).length; }
const sairDorme = ms => new Promise(r => setTimeout(r, ms));
const sairPl = n => n === 1 ? '1 mudança' : `${n} mudanças`;

/* ---------- a função única: botão, menu ☰ e Shift+Esc ---------- */
async function sairDoMapa() { if (SAIR.saindo || !sairEhMapa(location.hash)) return; SAIR.saindo = true;
  const bt = document.getElementById('sair-bt'); if (bt) bt.setAttribute('aria-busy', 'true');
  try {
    let n = sairPendentes();
    if (n) { toast(`Enviando ${sairPl(n)} para a mesa antes de sair…`);
      if (VIVO.pend.some(p => p.fila) && navigator.onLine !== false && typeof vivoEnvia === 'function') try { vivoEnvia(); } catch (e) { fmLog('vtt-sair.js:34', e); }
      const t0 = Date.now(); while ((n = sairPendentes()) && Date.now() - t0 < SAIR.ESPERA) await sairDorme(100);
      if (n) toast(`${sairPl(n)} ainda não chegaram à mesa. Elas ficam guardadas e vão quando a conexão voltar; não feche esta aba.`); }
    if (!sairEhMapa(location.hash)) return; /* a pessoa já saiu por outro caminho enquanto esperava */
    sairFechaTudo(); location.hash = sairDestino();
  } finally { SAIR.saindo = false; if (bt && bt.isConnected) bt.removeAttribute('aria-busy'); } }
window.sairDoMapa = sairDoMapa;
A['sair-mapa'] = () => { sairDoMapa(); };

/* o que está aberto por cima do mapa fecha antes de sair (sem desfazer nada) */
function sairFechaTudo() {
  try { if (typeof MEU !== 'undefined' && MEU.fp && typeof meuFichaFecha === 'function') meuFichaFecha(false); } catch (e) { fmLog('vtt-sair.js:45', e); }
  try { if (typeof salaMenuFecha === 'function') salaMenuFecha(false); } catch (e) { fmLog('vtt-sair.js:46', e); }
  try { if (typeof GUIA !== 'undefined' && GUIA.tour && typeof guiaTourFecha === 'function') guiaTourFecha(true); } catch (e) { fmLog('vtt-sair.js:47', e); }
  const m = document.getElementById('modal'); if (m && m.classList.contains('on')) closeModal(); }

/* ---------- limpeza: vale para qualquer saída (botão, menu, link, voltar do navegador) ---------- */
const SAIR_CLASSES = /^(vt-|meu-fp-on$|sala-|guia-|cam-|hv-|m1-|m2-|pol-|mapa2-)/;
function sairLimpa() { if (sairEhMapa(location.hash)) return;
  const B = document.body.classList; [...B].forEach(c => { if (SAIR_CLASSES.test(c)) B.remove(c); });
  if (VT.ro) { try { VT.ro.disconnect(); } catch (e) { fmLog('vtt-sair.js:54', e); } VT.ro = null; }
  if (typeof GUIA !== 'undefined') { if (GUIA.obs) { try { GUIA.obs.disconnect(); } catch (e) { fmLog('vtt-sair.js:55', e); } GUIA.obs = null; GUIA.obsEl = null; } try { guiaDicaEsconde(); } catch (e) { fmLog('vtt-sair.js:55', e); } }
  VT.drag = null; VT.arrastou = false;
  document.querySelectorAll('body > .vt-fantasma, body > #sala-menu').forEach(n => n.remove());
  /* diálogo do mapa (bandeja, ajuda, busca...) aberto quando a pessoa usou o voltar do navegador */
  const m = document.getElementById('modal'); if (m && m.classList.contains('on') && m.querySelector('.vt-menu, .vt-cenas, .vt-ajuda, .vt-tray, .cfg-m, [data-act^="vt-"]')) closeModal();
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(e => { fmLog('vtt-sair.js:60', e); }); }
addEventListener('hashchange', sairLimpa);
fmExt.filtro('decorate', 'vtt-sair:sairDec', function (r, base) { if (base === 'mapa' || base === 'vtt') sairPoe(); else sairLimpa(); return r; });

/* ---------- o botão ---------- */
if (typeof GUIA_ICO !== 'undefined' && !GUIA_ICO.sair) GUIA_ICO.sair = '<path d="M19 12H5"/><path d="m11 19-7-7 7-7"/>';
const SAIR_BT = () => `<button type="button" class="btn ghost sm sair-bt guia-tem" id="sair-bt" data-act="sair-mapa" aria-label="Sair do mapa" aria-keyshortcuts="Shift+Escape" data-guia-dica="Sair do mapa (Shift+Esc)">${typeof guiaSvg === 'function' ? guiaSvg('sair') : '<span aria-hidden="true">←</span>'}<span class="sair-txt">Sair do mapa</span></button>`;
fmExt.secao('vt-bar-inicio', 'vtt-sair:botao', () => SAIR_BT()); /* F9: o botão entra pela seção do vtShell, antes do menu da sala */
/* reforço: se outra camada redesenhar a barra sem o botão, ele volta no começo dela */
function sairPoe() { const bar = document.querySelector('#vt .vt-bar'); if (!bar || document.getElementById('sair-bt')) return; bar.insertAdjacentHTML('afterbegin', SAIR_BT()); }

/* Shift+Esc sai do mapa; Esc sozinho continua fechando painéis */
addEventListener('keydown', ev => { if (ev.key !== 'Escape' || !ev.shiftKey || ev.ctrlKey || ev.metaKey || ev.altKey || !document.getElementById('vt') || !sairEhMapa(location.hash)) return;
  ev.preventDefault(); ev.stopImmediatePropagation(); sairDoMapa(); }, true);

/* menu ☰: "Voltar ao site" (mesmo data-act de antes) passa a chamar sairDoMapa() */
const _sairMenu = A['vt-menu']; A['vt-menu'] = function () { const r = _sairMenu.apply(this, arguments);
  document.querySelectorAll('#modal .vt-menu a[href="#portao"]').forEach(a => { a.dataset.sair = '1'; a.setAttribute('aria-keyshortcuts', 'Shift+Escape'); a.title = 'Voltar ao site (Shift+Esc)'; });
  return r; };
const _sairFecha = A['close-modal']; A['close-modal'] = function (el) { if (el && el.dataset && el.dataset.sair) { sairDoMapa(); return; } return _sairFecha.apply(this, arguments); };

/* ---------- correções da auditoria do mapa ---------- */
/* A1. desfazer de um mapa não pode cair em outro: a pilha de desfazer/refazer é de um mapa só.
   Antes: mexer no mapa B, voltar ao A e apertar Ctrl+Z trocava o A inteiro pela foto do B (nome e tokens). */
SAIR.undoDe = null;
function sairPilhaDe(chave) { if (SAIR.undoDe && SAIR.undoDe !== chave) { VT.undo = []; VT.redo = []; } SAIR.undoDe = chave; }
const _sairAfterMapa = AFTER.mapa; AFTER.mapa = function () { const e = curEnt();
  if (e && e.kind === 'mapa' && !(e.vtt && e.vtt.sid)) sairPilhaDe('mapa:' + e.id);
  const r = _sairAfterMapa.apply(this, arguments); sairNaoAchou(); sairPoe(); requestAnimationFrame(sairPoe); return r; };
const _sairAfterVtt = AFTER.vtt; AFTER.vtt = function () { const sid = S.route.split('-').slice(1).join('-'); sairPilhaDe('vtt:' + sid);
  if (!VT.st || VT.sid !== sid) { try { vtHint('Conectando à mesa…'); } catch (e) { fmLog('vtt-sair.js:91', e); } sairConectando(sid); }
  const r = _sairAfterVtt.apply(this, arguments); sairPoe(); requestAnimationFrame(sairPoe); return r; };
/* A2. mesa ao vivo: enquanto o servidor não responde (até 8 s), a tela dizia nada; agora "Conectando à mesa…" */
function sairConectando(sid) { const t0 = Date.now(), iv = setInterval(() => { const h = document.getElementById('vt-hint');
  if (!h || S.route !== 'vtt-' + sid || Date.now() - t0 > 20000) { clearInterval(iv); return; }
  if (VT.st) { if (h.textContent === 'Conectando à mesa…') vtHint(''); clearInterval(iv); } }, 200); }
/* A3. link de mapa que não existe: a tela "Mapa não encontrado" ficava no modo imersivo, sem o topo do site nem como sair */
function sairNaoAchou() { const app = document.getElementById('app'); if (document.getElementById('vt') || !app || !sairEhMapa(location.hash)) return;
  const emp = app.querySelector('.empty'); if (!emp || emp.querySelector('[data-act="sair-mapa"]')) return;
  document.body.classList.remove('vt-imersivo');
  const ver = emp.querySelector('a[href="#mapas"]'); (ver || emp).insertAdjacentHTML(ver ? 'afterend' : 'beforeend', ' <button type="button" class="btn ghost" data-act="sair-mapa">Voltar ao site</button>');
  const p = emp.querySelector('p'); if (p) p.textContent = 'Mapa não encontrado. Ele pode ter sido apagado, ou o link está incompleto.'; }

/* A5. corrida no início: o boot (docs.js) espera os JSON do catálogo e chama render() — se eles chegam do cache
   antes de todos os <script> rodarem, o mapa era montado sem as camadas carregadas depois (sem Sair, Dock, ferramentas).
   Acontecia ao recarregar com o mapa aberto. Quando a página termina de carregar, o mapa incompleto é montado de novo. */
document.addEventListener('DOMContentLoaded', () => { setTimeout(() => {
  const app = document.getElementById('app'), cedo = app && app.textContent.trim() !== 'Abrindo…';
  if (sairEhMapa(location.hash) && cedo && !document.getElementById('sair-bt') && typeof render === 'function') render(); }, 0); });

/* a Ajuda lista o atalho novo junto dos outros */
const _sairAjuda = A['vt-ajuda']; A['vt-ajuda'] = function () { const r = _sairAjuda.apply(this, arguments);
  const li = [...document.querySelectorAll('#modal .vt-ajuda li')].find(x => /Ctrl.*K/.test(x.textContent) && !x.querySelector('.sair-at'));
  if (li) li.insertAdjacentHTML('beforeend', ' · <span class="sair-at"><kbd>Shift</kbd>+<kbd>Esc</kbd>: sair do mapa e voltar ao site</span>'); return r; };

/* A4. gravação local espera 250 ms (store.saveLocal): recarregar ou fechar a aba logo depois de mexer no mapa
   perdia a mudança (ex.: o mapa recém-criado sumia ao recarregar: "Mapa não encontrado"). Ao esconder a página, grava já. */
/* F8: o embrulho do store.saveLocal e o sairGravaJa foram para o vtt-carga.js (valem em todas as telas, antes de o mapa carregar) */

/* ---------- estilo ---------- */
(function () { if (document.getElementById('sair-css')) return; const s = document.createElement('style'); s.id = 'sair-css'; s.textContent = `
.vt .vt-bar .btn.ghost.sair-bt{display:inline-flex;align-items:center;gap:.4rem;padding:0 .75rem 0 .55rem;margin-right:.15rem;white-space:nowrap;font-weight:600}
.vt .vt-bar .btn.ghost.sair-bt::after{content:"";width:1px;align-self:stretch;margin:.55rem -.45rem .55rem .35rem;background:var(--ds-mesa-borda)}
.vt .vt-bar .btn.ghost.sair-bt .guia-ico{flex:none}
.vt .vt-bar .btn.ghost.sair-bt[aria-busy=true]{opacity:.7;cursor:progress}
@media (max-width:760px){
  .vt .vt-bar .btn.ghost.sair-bt{min-width:44px;min-height:44px;height:44px;padding:0;justify-content:center;margin-right:0}
  .vt .vt-bar .btn.ghost.sair-bt::after{display:none}
  .vt .vt-bar .sair-txt{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
  /* a barra de cima cabe no celular: o nome encolhe e a Ajuda fica no menu ☰ (Ajuda e atalhos) e na tecla ? */
  .vt .vt-bar .vt-nome{flex:1 1 0;min-width:2.5rem;max-width:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vt .vt-bar .btn.ghost[data-act="vt-ajuda"]{display:none}
  /* a escala da grade ficava por cima do Refazer da barra de ferramentas quando a barra cresce: no celular ela vai para a esquerda */
  .vt .vt-chipesc{right:auto;left:8px}
}`; document.head.appendChild(s); })();

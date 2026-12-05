/* vtt-sala.js: criado pelo plano de clareza da mesa virtual
   Agente 1 (Sala):
   1. painel lateral fechado ao abrir; abre sozinho com seleção e fecha quando ela some (☰ continua alternando);
   2. opções da ferramenta num cartão flutuante ao lado da barra vertical (#sala-opc);
   3. cartão de seleção no painel e menu de contexto no mapa (clique direito ou toque longo).
   Tudo por embrulho: nada do vtt.js é renomeado. */

/* ---------- estado ---------- */
VT.salaUlt = '';            /* última seleção vista pelo painel: abre ao surgir, fecha ao sumir */
VT.salaOpcRec = false;      /* cartão de opções recolhido pelo usuário */
const SALA_FERR_CARD = /^(Régua|Área de efeito|Desenho|Névoa|Paredes|Objetos|Texto)$/;
const SALA_TRANSF = /^(Transformar|\d+ itens selecionados)$/;
const SALA_NOME_FERR = { regua: 'Régua', area: 'Área', desenho: 'Desenhar', nevoa: 'Névoa', parede: 'Paredes', objeto: 'Objetos', texto: 'Texto', mover: 'Mover' };
const SALA_CAMADAS = [['mapa', 'Mapa'], ['objeto', 'Adereço'], ['montagem', 'Montagem'], ['anexo', 'Anexo'], ['nota', 'Nota']];

/* o que está escolhido agora (só conta o que o painel mostra) */
function salaChaveSel() { const st = VT.st; if (!st) return '';
  const t = VT.sel && (st.tokens || []).find(x => x.id === VT.sel && vtVisivel(x)); if (t) return 'tok:' + t.id;
  if (VT.tool === 'objeto' && VT.propSel && (st.props || []).some(x => x.id === VT.propSel)) return 'prop:' + VT.propSel;
  if (VT.tool === 'texto' && VT.txtSel && (st.textos || []).some(x => x.id === VT.txtSel)) return 'txt:' + VT.txtSel;
  if (VT.tool === 'desenho' && VT.desSel && (st.desenhos || []).some(x => x.id === VT.desSel)) return 'des:' + VT.desSel;
  return ''; }
const salaH4 = c => ((c.querySelector(':scope > h4') || {}).textContent || '').trim();

/* assinatura de um controle, para devolver o foco depois de redesenhar */
function salaAssina(el) { if (!el || !el.tagName) return null; if (el.id) return '#' + CSS.escape(el.id);
  const d = el.dataset || {}, partes = ['act', 'vt', 'k', 'f', 'm', 'w', 'c', 'd', 'sala'].filter(k => d[k] != null).map(k => `[data-${k}="${CSS.escape(d[k])}"]`);
  return partes.length ? el.tagName.toLowerCase() + partes.join('') : null; }

/* ---------- 2. cartão flutuante com as opções da ferramenta ---------- */
function salaOpcCaixa() { const stg = $('#vt-stage'); if (!stg) return null; let b = $('#sala-opc');
  if (!b) { b = document.createElement('div'); b.id = 'sala-opc'; b.className = 'sala-opc'; b.setAttribute('role', 'region'); b.hidden = true; stg.appendChild(b); }
  return b; }
function salaMontaOpc(cards, guarda) { const b = salaOpcCaixa(); if (!b) return; b.innerHTML = '';
  if (!cards.length) { b.hidden = true; return; }
  const nome = salaH4(cards[0]) || SALA_NOME_FERR[VT.tool] || 'Ferramenta';
  b.setAttribute('aria-label', 'Opções: ' + nome); b.hidden = false; b.classList.toggle('rec', VT.salaOpcRec);
  b.insertAdjacentHTML('afterbegin', `<button type="button" class="sala-opc-rec" data-sala="opcrec" aria-expanded="${!VT.salaOpcRec}" aria-controls="sala-opc-corpo" title="${VT.salaOpcRec ? 'Mostrar' : 'Esconder'} as opções"><span aria-hidden="true">${VT.salaOpcRec ? '▸' : '▾'}</span><span class="sala-opc-tit">${esc(nome)}</span></button><div class="sala-opc-corpo" id="sala-opc-corpo"></div>`);
  const corpo = b.querySelector('.sala-opc-corpo'); cards.forEach(c => { c.classList.add('sala-flut'); corpo.appendChild(c); });
  /* devolve o que estava digitado e o foco */
  Object.entries(guarda.vals).forEach(([id, v]) => { const i = corpo.querySelector('#' + CSS.escape(id)); if (i && i.value !== v) i.value = v; });
  if (guarda.foco) { const i = b.querySelector(guarda.foco); if (i) { i.focus({ preventScroll: true }); try { if (guarda.sel) i.setSelectionRange(guarda.sel[0], guarda.sel[1]); } catch (e) { fmLog('vtt-sala.js:42', e); } } } }
function salaGuardaOpc() { const b = $('#sala-opc'), g = { vals: {}, foco: null, sel: null }; if (!b) return g;
  b.querySelectorAll('input[id],select[id],textarea[id]').forEach(i => { if (i.type !== 'checkbox' && i.type !== 'file') g.vals[i.id] = i.value; });
  const a = document.activeElement; if (a && b.contains(a)) { g.foco = salaAssina(a); try { g.sel = a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null; } catch (e) { fmLog('vtt-sala.js:45', e); } }
  return g; }
/* os data-vt do cartão flutuante funcionam como os do painel */
document.addEventListener('change', ev => { const el = ev.target; if (el.closest && el.closest('#sala-opc') && el.dataset.vt && A['vt-' + el.dataset.vt]) A['vt-' + el.dataset.vt](el); });

/* ---------- 3. cartão de seleção (objeto, texto, desenho) no painel ---------- */
function salaCartaoSel(s, titulo, nodes, extra) { if (!nodes.length && !extra) return null;
  const sec = document.createElement('section'); sec.className = 'vt-card sala-sel'; sec.innerHTML = `<h3>${esc(titulo)}</h3>`;
  nodes.forEach(n => sec.appendChild(n)); if (extra) sec.insertAdjacentHTML('beforeend', extra);
  const alca = s.querySelector('.vt-alca'); alca ? alca.after(sec) : s.prepend(sec); return sec; }
function salaBotoesItem(k, o) { const gm = vtGM(); if (!gm || !o) return '';
  const camada = k === 'prop' ? `<label class="fld sala-camada"><span>Camada</span><select data-sala="camada">${SALA_CAMADAS.map(([v, l]) => `<option value="${v}" ${(o.tipo || 'objeto') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : '';
  return `<div class="vt-row wrap sala-acoes">${camada}<button type="button" class="btn sm ghost" data-sala="trava" data-k="${k}">${o.trava ? 'Destravar' : 'Travar'}</button>${k === 'prop' ? `<button type="button" class="btn sm ghost" data-sala="oculta" data-k="${k}">${o.oculto ? 'Mostrar' : 'Ocultar'}</button>` : ''}<button type="button" class="btn sm ghost" data-sala="dup" data-k="${k}">Duplicar</button></div>`; }
function salaSeparaSel(s, cards) { const st = VT.st;
  /* Objetos: medidas, luz, trocar imagem e tirar vão para o cartão "Objeto" */
  const obj = cards.find(c => salaH4(c) === 'Objetos'), o = VT.propSel && (st.props || []).find(x => x.id === VT.propSel);
  if (obj && o) { const L = [...obj.children].filter(n => n.matches('.vt-g') || n.matches('[data-vt="propset"]') || !!n.querySelector('[data-vt="propset"]')), tira = obj.querySelector('[data-act="vt-prop-"]');
    const tr = obj.querySelector('[data-act="vt-trocaimg"]'); if (tr) { const row = document.createElement('div'); row.className = 'vt-row wrap'; row.appendChild(tr); L.push(row); }
    const sec = salaCartaoSel(s, o.nome || 'Objeto escolhido', L, salaBotoesItem('prop', o)); if (sec && tira) sec.appendChild(tira); }
  /* Texto: conteúdo, tamanho, cor, fundo e apagar vão para o cartão "Texto escolhido" */
  const tx = cards.find(c => salaH4(c) === 'Texto'), t = VT.txtSel && (st.textos || []).find(x => x.id === VT.txtSel);
  if (tx && t) { const L = [...tx.children].filter(n => n.matches('.vt-g') || n.matches('[role=group]') || n.matches('[data-act="vt-txt-"]'));
    salaCartaoSel(s, 'Texto escolhido', L, salaBotoesItem('txt', t)); }
  /* Desenho: o bloco "Desenho escolhido" */
  const de = cards.find(c => salaH4(c) === 'Desenho'), ed = de && de.querySelector('.vt-desed');
  if (ed) { const h = ed.querySelector(':scope > h4'); if (h) h.remove(); salaCartaoSel(s, 'Desenho escolhido', [ed]); } }

/* ---------- embrulho do painel ---------- */
fmExt.envolve('vtPainel', 'vtt-sala:salaPainel', _salaPainel => function () { if (VT.st) vtNorm(VT.st); /* mapa novo sem textos não quebra a ferramenta Texto */
  const guarda = salaGuardaOpc(); const r = _salaPainel.apply(this, arguments); salaArruma(guarda); return r; });
function salaArruma(guarda) { const s = $('#vt-side'), st = VT.st; if (!s || !st) return;
  const tok = VT.sel && st.tokens.find(x => x.id === VT.sel && vtVisivel(x));
  const cards = [...s.querySelectorAll(':scope > section.vt-card')];
  const ferr = cards.filter(c => SALA_FERR_CARD.test(salaH4(c)));
  const transf = cards.filter(c => SALA_TRANSF.test(salaH4(c)));
  /* seleção de objeto, texto ou desenho: as partes do item vão para o painel */
  salaSeparaSel(s, ferr);
  /* Transformar: com token escolhido fica no painel, logo abaixo do cartão dele; sem token, vai junto da ferramenta */
  const flut = ferr.slice(); if (!tok) flut.push(...transf);
  salaMontaOpc(flut, guarda || { vals: {} });
  if (tok) { const card = [...s.querySelectorAll(':scope > section.vt-card')].find(c => c.querySelector(':scope > h3')), alca = s.querySelector('.vt-alca');
    if (card) { alca ? alca.after(card) : s.prepend(card); transf.forEach(c => card.after(c)); } }
  /* 1. abre com seleção nova; fecha quando a seleção some */
  const k = salaChaveSel(); if (k && k !== VT.salaUlt) s.classList.add('on'); else if (!k && VT.salaUlt) s.classList.remove('on'); VT.salaUlt = k; }

/* mapa novo: painel fechado e cartão recolhido volta a abrir */
fmExt.envolve('vtMonta', 'vtt-sala:salaMonta', _salaMonta => function () { VT.salaUlt = ''; salaMenuFecha(false); const r = _salaMonta.apply(this, arguments); const s = $('#vt-side'); if (s && !salaChaveSel()) s.classList.remove('on'); return r; });
/* o chip de escala abre o painel também no computador */
const _salaChip = A['vt-chipesc']; if (_salaChip) A['vt-chipesc'] = el => { const s = $('#vt-side'); if (s) s.classList.add('on'); return _salaChip(el); };

/* ---------- ações do cartão de seleção e do cartão de opções ---------- */
function salaItem(k, id) { const st = VT.st; if (!st) return null; return k === 'tok' ? st.tokens.find(x => x.id === id) : k === 'prop' ? (st.props || []).find(x => x.id === id) : (st.textos || []).find(x => x.id === id); }
const SALA_OP = { tok: 'tok~', prop: 'prop~', txt: 'txt~' };
function salaDuplica(k, o) { const g = VT.st.grid.size || 70, L = k === 'tok' ? VT.st.tokens : k === 'prop' ? VT.st.props : VT.st.textos;
  let n = JSON.parse(JSON.stringify(o)); n.id = uid(); n.x += g; n.y += g; n.z = Math.max(0, ...L.map(x => x.z || 0)) + 1; if (k === 'tok') { n = vtLivre(n); if (!vtGM()) n.dono = VT_ME; }
  vtOp({ t: 'cola', tok: k === 'tok' ? [n] : [], prop: k === 'prop' ? [n] : [], txt: k === 'txt' ? [n] : [] }); return n; }
function salaApaga(k, id) { if (VT.sel === id) VT.sel = null; if (VT.propSel === id) VT.propSel = null; if (VT.txtSel === id) VT.txtSel = null; VT.multi.delete(id); vtOp({ t: 'del', ids: [id] }); }
function salaFaz(acao, k, id, valor) { const o = salaItem(k, id); if (!o) return;
  if (acao === 'oculta') vtOp({ t: SALA_OP[k], id, set: { oculto: !o.oculto } });
  else if (acao === 'trava') vtOp({ t: SALA_OP[k], id, set: { trava: !o.trava } });
  else if (acao === 'camada') vtOp({ t: 'prop~', id, set: { tipo: valor } });
  else if (acao === 'dup') { const n = salaDuplica(k, o); toast(k === 'tok' ? `${n.nome || 'Token'} duplicado` : 'Duplicado'); }
  else if (acao === 'frente' || acao === 'tras') vtOp({ t: 'z', k, id, d: acao === 'frente' ? 1 : -1 });
  else if (acao === 'apaga') salaApaga(k, id);
  else if (acao === 'mais') salaMais(k, id);
  vtDesenha(); }
/* "Mais opções": escolhe o item e abre o painel com o cartão dele */
function salaMais(k, id) { if (k === 'tok') VT.sel = id; else if (k === 'prop') { VT.tool = 'objeto'; VT.propSel = id; vtFerr(); } else { VT.tool = 'texto'; VT.txtSel = id; vtFerr(); }
  vtPainel(); const s = $('#vt-side'); if (s) { s.classList.add('on'); setTimeout(() => { const b = s.querySelector('section.vt-card button, section.vt-card input'); if (b) b.focus(); }, 0); } }
const salaIdSel = k => k === 'prop' ? VT.propSel : k === 'txt' ? VT.txtSel : VT.sel;
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-sala]'); if (!b || !b.closest('#vt-side, #sala-opc')) return;
  const a = b.dataset.sala; if (a === 'opcrec') { VT.salaOpcRec = !VT.salaOpcRec; vtPainel(); const nb = $('#sala-opc .sala-opc-rec'); if (nb) nb.focus(); return; }
  if (a === 'camada') return; const k = b.dataset.k, id = salaIdSel(k); if (id) salaFaz(a, k, id); });
document.addEventListener('change', ev => { const el = ev.target; if (!el.closest || !el.closest('#vt-side') || el.dataset.sala !== 'camada' || !VT.propSel) return; salaFaz('camada', 'prop', VT.propSel, el.value); });

/* ---------- 3. menu de contexto no mapa ---------- */
/* item sob um ponto do mundo: texto, token, objeto (os mapas por último) */
function salaItemEm(wx, wy) { const st = VT.st, gm = vtGM(), c = VT.cx; if (!st) return null; vtNorm(st); const g = st.grid.size || 70;
  if (gm && c) { const t = vtOrd(st.textos).reverse().find(o => { const b = vtTxtCaixa(c, o); return Math.abs(wx - o.x) <= b.w / 2 + 6 && Math.abs(wy - o.y) <= b.h / 2 + 6; }); if (t) return { k: 'txt', o: t }; }
  const tk = vtOrd(st.tokens).reverse().find(t => vtVisivel(t) && Math.hypot(t.x - wx, t.y - wy) <= (t.tam || 1) * g / 2); if (tk) return { k: 'tok', o: tk };
  if (!gm) return null;
  const dentro = p => { const a = -(p.rot || 0) * Math.PI / 180, dx = wx - p.x, dy = wy - p.y, x = dx * Math.cos(a) - dy * Math.sin(a), y = dx * Math.sin(a) + dy * Math.cos(a); return Math.abs(x) <= p.w / 2 && Math.abs(y) <= p.h / 2; };
  const P = vtOrd(st.props).reverse().filter(dentro), p = P.find(o => o.tipo !== 'mapa') || P[0]; return p ? { k: 'prop', o: p } : null; }
function salaEhDono(t) { return vtGM() || t.livre || t.dono === VT_ME || (store.user && t.dono === store.user.id); }
function salaMenuItens(k, o) { const gm = vtGM(), L = [];
  if (gm) L.push(['oculta', o.oculto ? 'Mostrar' : 'Ocultar', o.oculto ? 'Os jogadores passam a ver' : 'Só o mestre vê']);
  if (gm || (k === 'tok' && salaEhDono(o))) L.push(['trava', o.trava ? 'Destravar' : 'Travar', o.trava ? 'Deixa mover de novo' : 'Impede mover sem querer']);
  if (gm && k === 'prop') L.push(['-camada']);
  if (gm) L.push(['dup', 'Duplicar', ''], ['frente', 'Trazer para frente', ''], ['tras', 'Mandar para trás', '']);
  L.push(['mais', 'Mais opções', 'Abre o painel']);
  if (gm) L.push(['apaga', 'Apagar', '']);
  return L; }
function salaMenuFecha(foca) { const m = $('#sala-menu'); if (!m) return; m.remove(); VT.salaMenu = null; if (foca !== false && VT.cv && document.contains(VT.cv)) VT.cv.focus({ preventScroll: true }); }
function salaMenuAbre(cx, cy, alvo, toque) { salaMenuFecha(false); if (!alvo) return; const { k, o } = alvo;
  const nome = k === 'tok' ? (o.nome || 'Token') : k === 'txt' ? String(o.txt || 'Texto').split('\n')[0].slice(0, 30) : (o.nome || 'Objeto');
  const m = document.createElement('div'); m.id = 'sala-menu'; m.className = 'sala-menu'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', 'Ações de ' + nome);
  m.innerHTML = `<p class="sala-menu-tit" aria-hidden="true">${esc(nome)}</p>` + salaMenuItens(k, o).map(([a, l, d]) => a === '-camada'
    ? `<div class="sala-menu-grupo" role="group" aria-label="Camada"><span class="sala-menu-sub" aria-hidden="true">Camada</span>${SALA_CAMADAS.map(([v, n]) => `<button type="button" role="menuitemradio" aria-checked="${(o.tipo || 'objeto') === v}" tabindex="-1" data-a="camada" data-v="${v}">${n}</button>`).join('')}</div>`
    : `<button type="button" role="menuitem" tabindex="-1" data-a="${a}" class="${a === 'apaga' ? 'perigo' : ''}"${d ? ` title="${esc(d)}"` : ''}>${l}</button>`).join('');
  document.body.appendChild(m); VT.salaMenu = { k, id: o.id, t0: performance.now(), toque: !!toque };
  /* no toque, o menu fica fora do dedo (acima ou abaixo do ponto); no mouse, encosta no ponteiro */
  const W = innerWidth, H = innerHeight, r = m.getBoundingClientRect(); let x = cx + 2, y = cy + 2;
  if (toque) { x = cx - r.width / 2; y = cy - r.height - 28 >= 6 ? cy - r.height - 28 : cy + 36; }
  m.style.left = Math.max(6, Math.min(x, W - r.width - 6)) + 'px'; m.style.top = Math.max(6, Math.min(y, H - r.height - 6)) + 'px';
  const it = m.querySelectorAll('[role^=menuitem]'); if (it[0]) it[0].focus({ preventScroll: true });
  m.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b || !VT.salaMenu) return; if (VT.salaMenu.toque && performance.now() - VT.salaMenu.t0 < 400) return; /* o dedo que abriu o menu não aciona item */
    const { k, id } = VT.salaMenu, a = b.dataset.a; salaMenuFecha(a !== 'mais'); salaFaz(a, k, id, b.dataset.v); }); }
/* teclado dentro do menu: setas, Home, End, Tab e Esc (antes dos atalhos do mapa) */
window.addEventListener('keydown', ev => { const m = $('#sala-menu'); if (!m) return;
  if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); salaMenuFecha(); return; }
  if (!m.contains(document.activeElement)) return; const it = [...m.querySelectorAll('[role^=menuitem]')], i = it.indexOf(document.activeElement);
  const vai = j => { ev.preventDefault(); ev.stopImmediatePropagation(); it[(j + it.length) % it.length].focus(); };
  if (ev.key === 'ArrowDown') vai(i + 1); else if (ev.key === 'ArrowUp') vai(i - 1); else if (ev.key === 'Home') vai(0); else if (ev.key === 'End') vai(it.length - 1);
  else if (ev.key === 'Tab') { ev.preventDefault(); ev.stopImmediatePropagation(); salaMenuFecha(); }
  else if (ev.key === 'Enter' || ev.key === ' ') { ev.stopImmediatePropagation(); } }, true);
/* clicar fora fecha */
document.addEventListener('pointerdown', ev => { const m = $('#sala-menu'); if (m && !m.contains(ev.target)) salaMenuFecha(false); }, true);
window.addEventListener('hashchange', () => salaMenuFecha(false));
window.addEventListener('resize', () => salaMenuFecha(false));
/* clique direito: nunca o menu do navegador sobre o mapa */
document.addEventListener('contextmenu', ev => { const cv = ev.target; if (!cv || cv.id !== 'vt-cv' || !VT.st) return; ev.preventDefault();
  if ($('#sala-menu')) return; const r = cv.getBoundingClientRect(), [wx, wy] = vtMundo(ev.clientX - r.left, ev.clientY - r.top), alvo = salaItemEm(wx, wy); if (!alvo) return;
  clearTimeout(VT.lp); clearTimeout(VT.salaLp); VT.drag = null; if (alvo.k === 'tok') { VT.sel = alvo.o.id; vtPainel(); } vtDesenha(); salaMenuAbre(ev.clientX, ev.clientY, alvo, ev.pointerType && ev.pointerType !== 'mouse'); });
/* toque longo (500 ms parado) sobre um item abre o menu; no vazio o sinal para todos continua igual */
document.addEventListener('pointerdown', ev => { const cv = ev.target; clearTimeout(VT.salaLp); if (!cv || cv.id !== 'vt-cv' || !VT.st || ev.pointerType === 'mouse' || !ev.isPrimary) return;
  if (!['mover', 'objeto', 'texto'].includes(VT.tool)) return; const sd = $('#vt-side'), tinha = !!(sd && sd.classList.contains('on')), x0 = ev.clientX, y0 = ev.clientY, r = cv.getBoundingClientRect(), [wx, wy] = vtMundo(x0 - r.left, y0 - r.top), alvo = salaItemEm(wx, wy); if (!alvo) return;
  let salaCancel = false; const off = () => { salaCancel = true; clearTimeout(VT.salaLp); document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', off, true); document.removeEventListener('pointercancel', off, true); };
  const mv = e => { if (e.pointerId === ev.pointerId && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) off(); else if (!e.isPrimary) off(); };
  document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', off, true); document.addEventListener('pointercancel', off, true);
  VT.salaLp = setTimeout(() => setTimeout(() => { if (salaCancel) return; off(); if ($('#sala-menu')) return; clearTimeout(VT.lp); const dg = VT.drag; if (dg && dg.k === 'tok') { const t = VT.st.tokens.find(x => x.id === dg.id); if (t) { t.x = dg.x; t.y = dg.y; } } if (dg && dg.k === 'prop') { const o = (VT.st.props || []).find(x => x.id === dg.id); if (o) { o.x = dg.x; o.y = dg.y; } } VT.drag = null;
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { fmLog('vtt-sala.js:175', e); } VT.salaEngole = performance.now() + 700; if (sd && !tinha) sd.classList.remove('on'); /* só o menu: a folha não sobe junto */ salaMenuAbre(x0, y0, alvo, true); vtDesenha(); }, 0), 500); }, true);
/* o "clique" que o navegador gera ao soltar o dedo não acerta o que estiver embaixo (a folha do painel sobe junto) */
['mousedown', 'mouseup', 'click'].forEach(n => window.addEventListener(n, ev => { if (!VT.salaEngole || performance.now() > VT.salaEngole) return; const m = $('#sala-menu'); if (m && m.contains(ev.target)) return; ev.preventDefault(); ev.stopImmediatePropagation(); }, true));
/* teclado no mapa: tecla Menu ou Shift+F10 abre o menu do token escolhido */
document.addEventListener('keydown', ev => { if (!ev.target || ev.target.id !== 'vt-cv' || !VT.st) return; if (!(ev.key === 'ContextMenu' || (ev.shiftKey && ev.key === 'F10'))) return;
  const t = VT.sel && VT.st.tokens.find(x => x.id === VT.sel && vtVisivel(x)); if (!t) return; ev.preventDefault(); const r = VT.cv.getBoundingClientRect(), [sx, sy] = vtTela(t.x, t.y); salaMenuAbre(r.left + sx, r.top + sy, { k: 'tok', o: t }); });
/* celular: ao trocar de ferramenta, o cartão de opções começa recolhido (só o nome; toque para abrir), para o mapa vir primeiro */
const _salaToolCel = A['vt-tool']; A['vt-tool'] = el => { if (matchMedia('(max-width:760px)').matches && el && el.dataset && el.dataset.t !== VT.tool) VT.salaOpcRec = true; return _salaToolCel(el); };
/* mover o cartão do token não tira o foco de quem está digitando (ex.: valor de dano) */
const _salaArrumaFoco = salaArruma; salaArruma = function (g) { const a = document.activeElement, s = $('#vt-side'), dentro = a && s && s.contains(a) && a !== document.body; let ini = null, fim = null; try { ini = a.selectionStart; fim = a.selectionEnd; } catch (e) { fmLog('vtt-sala.js:184', e); }
  const r = _salaArrumaFoco.apply(this, arguments); if (dentro && document.contains(a) && document.activeElement !== a) { a.focus({ preventScroll: true }); try { if (ini != null) a.setSelectionRange(ini, fim); } catch (e) { fmLog('vtt-sala.js:185', e); } } return r; };

/* ---------- celular: barra de ferramentas recolhível (frente "pendências do mapa") ----------
   Um botão no topo da barra (#sala-ferr-bt, aria-expanded) recolhe a barra até ficar só ele e a ferramenta em uso,
   para o mapa ganhar espaço. A escolha fica guardada no aparelho. No computador o botão não aparece e a barra fica inteira.
   Os atalhos de teclado continuam trocando de ferramenta com a barra recolhida, e a que estiver em uso aparece. */
const SALA_FERR_K = 'fm:ferrRec';
function salaFerrRecLe() { try { return localStorage.getItem(SALA_FERR_K) === '1'; } catch (e) { return false; } }
function salaFerrArruma() { const f = document.getElementById('vt-ferr'); if (!f) return; const rec = salaFerrRecLe();
  let b = document.getElementById('sala-ferr-bt');
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'sala-ferr-bt'; b.className = 'btn sala-ferr-bt'; b.dataset.act = 'sala-ferr'; b.setAttribute('aria-controls', 'vt-ferr');
    b.innerHTML = typeof fi === 'function' ? fi('acima') : '<span aria-hidden="true">▴</span>'; f.insertBefore(b, f.firstChild); }
  b.setAttribute('aria-expanded', String(!rec)); const rot = rec ? 'Mostrar todas as ferramentas' : 'Recolher as ferramentas'; b.setAttribute('aria-label', rot); b.title = rot;
  f.classList.toggle('sala-ferr-rec', rec); }
A['sala-ferr'] = () => { const rec = !salaFerrRecLe(); try { localStorage.setItem(SALA_FERR_K, rec ? '1' : '0'); } catch (e) { fmLog('vtt-sala.js:199', e); } salaFerrArruma();
  /* quem se posiciona em volta da barra (botão Dados, cartão de opções, camadas) recalcula */
  requestAnimationFrame(() => dispatchEvent(new Event('resize'))); const b = document.getElementById('sala-ferr-bt'); if (b) b.focus({ preventScroll: true }); };
if (typeof vtChips === 'function') { const _salaFerrChips = vtChips; vtChips = function () { const r = _salaFerrChips.apply(this, arguments); salaFerrArruma(); return r; }; }

/* vtt-mais1.js: Agente M1 (rodada 10), funções novas do mapa, no jeito do Owlbear.
   1. Girar: alça de giro acima do item escolhido (Shift encaixa de 45 em 45°) e botões de 15°.
   2. Espelhar imagem ou token na horizontal e na vertical.
   3. Duplicar a cena inteira (reserva R3: as auras já existiam no vtt.js, bloco B; R1 e R2 também já existiam).
   4. Marcadores de estado: ícones e argolas coloridas no token; podem ligar às condições.
   5. Laser: ferramenta Laser ou tecla L segurada desenham um rastro que some; ao vivo, todos veem.
   6. Grupos: Agrupar e Desagrupar; um clique num membro escolhe o grupo e ele anda junto.
   7. Carimbo de token (reserva R4: copiar e colar com Ctrl+C e Ctrl+V já existia no vtt.js, rodada 7).
   8. Alinhar à grade: centraliza o item ou a seleção na casa.
   9. Alinhar (esquerda, centro, topo) e espaçar igual (na horizontal e na vertical).
   10. Placa de nome: mostrar ou esconder, acima ou abaixo, e quem vê.
   11. Barra de PV: para todos, só para o mestre ou escondida; a cor muda por faixa de vida.
   12. Distância ao passar o mouse sobre outro token (no toque: ao tocar no outro).
   13. Enquadrar: Ver o mapa inteiro (Shift+1) e Aproximar da seleção (Shift+2).
   Operações novas (embrulho de vtAplica): m1-set, m1-laser, m1-cenadup. Tudo por embrulho; nada existente é renomeado.
   O arquivo inteiro fica dentro de uma função: o index.html o carrega duas vezes e a segunda volta logo no começo. */
(function () {
  'use strict';
  if (window.M1 || typeof VT === 'undefined' || typeof vtAplica !== 'function') return;
  const M1 = window.M1 = { hv: false, apAberto: false, giro: null, dist: null, distAte: 0, carimbo: null, ult: null, mouse: null, toqueCar: null, raf: 0, hover: null,
    laser: { meu: null, velhos: [], vistos: new Map(), pid: null, tecla: false } };
  const q1 = s => document.querySelector(s);
  const PI = Math.PI;

  /* ---------- ícones (grade 24, traço 2, no estilo do guiaSvg) ---------- */
  const ICO = {
    laser: '<path d="M4 20 13.5 10.5"/><circle cx="17" cy="7" r="3"/><path d="M17 1.5v1.8M22.5 7h-1.8M20.9 3.1l-1.3 1.3"/>',
    gira: '<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/>',
    giraE: '<path d="M4 12a8 8 0 1 0 2.34-5.66"/><path d="M4 4v5h5"/>',
    espH: '<path d="M12 3v18"/><path d="M9 7 4 12l5 5z"/><path d="m15 7 5 5-5 5z"/>',
    espV: '<path d="M3 12h18"/><path d="M7 9l5-5 5 5z"/><path d="m7 15 5 5 5-5z"/>',
    grupo: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><path d="M11 7h4a2 2 0 0 1 2 2v4"/>',
    desagrupa: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><path d="m15 4 4 4M19 4l-4 4"/>',
    grade: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/><circle cx="7.5" cy="7.5" r="1.8"/>',
    alEsq: '<path d="M4 3v18"/><rect x="7" y="6" width="12" height="4" rx="1"/><rect x="7" y="14" width="7" height="4" rx="1"/>',
    alCentro: '<path d="M12 3v18"/><rect x="5" y="6" width="14" height="4" rx="1"/><rect x="8" y="14" width="8" height="4" rx="1"/>',
    alTopo: '<path d="M3 4h18"/><rect x="6" y="7" width="4" height="12" rx="1"/><rect x="14" y="7" width="4" height="7" rx="1"/>',
    distH: '<path d="M3 3v18M21 3v18"/><rect x="9" y="7" width="6" height="10" rx="1"/>',
    distV: '<path d="M3 3h18M3 21h18"/><rect x="7" y="9" width="10" height="6" rx="1"/>',
    marcador: '<circle cx="11" cy="13" r="7"/><circle cx="18" cy="6" r="3"/>',
    inteiro: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path d="M8 15l3-4 2 2 3-4"/>',
    aproxima: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
    cenaDup: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    carimbo: '<path d="M9.5 3h5l-1 7h-3z"/><path d="M5 14a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3H5z"/><path d="M4 21h16"/>',
    novidade: '<path d="m12 3 2.3 5.4L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.7-.6z"/>'
  };
  const svg = (k, cor) => `<svg class="guia-ico m1-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${cor ? ` style="color:${cor}"` : ''}>${ICO[k] || ''}</svg>`;
  /* marcadores: chave, nome, cor, condição ligada, desenho (um caminho SVG, também usado no canvas) */
  const MARC = [
    ['sangra', 'Sangrando', '#ef4444', 'Sangramento', 'M12 3c3.2 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2.8-6 6-11z'],
    ['veneno', 'Envenenado', '#22c55e', 'Envenenado', 'M5 15a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M14 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
    ['atordoa', 'Atordoado', '#facc15', 'Atordoado', 'm12 3 2.6 5.6 6.1.7-4.5 4.1 1.2 6L12 16.4l-5.4 3 1.2-6-4.5-4.1 6.1-.7z'],
    ['cego', 'Cego', '#94a3b8', 'Cego', 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM4 4l16 16'],
    ['caido', 'Caído', '#fb923c', 'Caído', 'M12 4v14M6 12l6 6 6-6'],
    ['agarra', 'Agarrado', '#d97706', 'Agarrado', 'M9 15l6-6M7.5 10.5l-2 2a3.5 3.5 0 0 0 5 5l2-2M16.5 13.5l2-2a3.5 3.5 0 0 0-5-5l-2 2'],
    ['dorme', 'Inconsciente', '#a78bfa', 'Inconsciente', 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'],
    ['paralisa', 'Paralisado', '#22d3ee', 'Paralisado', 'M13 2 4 14h7l-1 8 9-12h-7z'],
    ['escudo', 'Protegido', '#3b82f6', '', 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z'],
    ['alvo', 'Marcado', '#f472b6', '', 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0']
  ].map(([k, n, cor, cond, d]) => ({ k, n, cor, cond, d }));
  const MARC_K = Object.fromEntries(MARC.map(m => [m.k, m]));
  const ARG = [['#ef4444', 'vermelha'], ['#f59e0b', 'laranja'], ['#22c55e', 'verde'], ['#3b82f6', 'azul'], ['#a855f7', 'roxa'], ['#f8fafc', 'branca']];
  const marcSvg = m => `<svg class="m1-mki" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="color:${m.cor}"><path d="${m.d}"/></svg>`;
  const P2D = {}; const caminho = d => P2D[d] || (P2D[d] = new Path2D(d));

  /* ---------- utilidades ---------- */
  const dono = t => !!t && (vtGM() || t.dono === VT_ME || !!(store.user && t.dono === store.user.id));
  const semMascara = () => { try { if (typeof camFimMascara === 'function') camFimMascara(); } catch (e) { fmLog('vtt-mais1.js:68', e); } };
  const campo = el => !!el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable);
  const toqueAgora = () => matchMedia('(hover: none)').matches;
  const pos = ev => { const r = VT.cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  const normRot = r => ((Math.round(r) % 360) + 360) % 360;
  const grade = () => (VT.st && VT.st.grid && VT.st.grid.size) || 70;
  function acha(id) { const st = VT.st; if (!st || !id) return null; let o = (st.tokens || []).find(x => x.id === id); if (o) return { k: 'tok', o };
    o = (st.props || []).find(x => x.id === id); if (o) return { k: 'prop', o }; o = (st.textos || []).find(x => x.id === id); return o ? { k: 'txt', o } : null; }
  /* mexe: também precisa estar destravado */
  function pode(it, mexe) { if (!it) return false; if (mexe && it.o.trava) return false; if (vtGM()) return true; return it.k === 'tok' && dono(it.o); }
  /* seleção atual: Shift+clique, token, objeto ou texto escolhido */
  function selecao() { const ids = [...(VT.multi || [])]; if (VT.sel) ids.push(VT.sel); if (VT.propSel && (VT.tool === 'objeto' || !VT.sel)) ids.push(VT.propSel); if (VT.txtSel && VT.tool === 'texto') ids.push(VT.txtSel);
    return [...new Set(ids)].map(acha).filter(it => it && (it.k !== 'tok' || vtVisivel(it.o))); }
  /* alvo de uma ação: o item do botão (com a seleção, se ele faz parte dela) ou a seleção */
  function alvos(el) { const id = el && el.dataset && el.dataset.id, S = selecao(); if (!id) return S; const it = acha(id); if (!it) return []; return S.some(x => x.o.id === id) ? S : [it]; }
  function tokEm(wx, wy) { const st = VT.st, g = grade(); return vtOrd(st.tokens).reverse().find(t => vtVisivel(t) && Math.hypot(t.x - wx, t.y - wy) <= (t.tam || 1) * g / 2) || null; }
  function set(L, msg) { L = L.filter(x => x && x[0]); if (!L.length) return false; vtOp({ t: 'm1-set', L }); if (msg) toast(msg); return true; }
  function caixa(it) { const o = it.o, g = grade();
    if (it.k === 'tok') { const r = (o.tam || 1) * g / 2; return { l: o.x - r, r: o.x + r, t: o.y - r, b: o.y + r }; }
    if (it.k === 'prop') { const a = (o.rot || 0) * PI / 180, w = Math.abs(o.w * Math.cos(a)) + Math.abs(o.h * Math.sin(a)), h = Math.abs(o.w * Math.sin(a)) + Math.abs(o.h * Math.cos(a)); return { l: o.x - w / 2, r: o.x + w / 2, t: o.y - h / 2, b: o.y + h / 2 }; }
    const b = VT.cx && typeof vtTxtCaixa === 'function' ? vtTxtCaixa(VT.cx, o) : { w: 40, h: 20 }; return { l: o.x - b.w / 2, r: o.x + b.w / 2, t: o.y - b.h / 2, b: o.y + b.h / 2 }; }
  const etiqueta = (c, txt, x, y) => { if (typeof mapa2Etiqueta === 'function') return mapa2Etiqueta(c, txt, x, y); c.font = '700 13px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(txt).width + 12; c.fillStyle = 'rgba(15,23,42,.88)'; c.fillRect(x - w / 2, y - 11, w, 22); c.fillStyle = '#fff'; c.fillText(txt, x, y); };

  /* ---------- operações novas ---------- */
  const CENA_CAMPOS = ['bg', 'grid', 'tokens', 'desenhos', 'nevoa', 'paredes', 'areas', 'props', 'som', 'textos', 'clima', 'm2pins', 'm2fundo', 'm2bg']; /* m2*: campos de cena do vtt-mais2.js */
  function aplica(st, op) { vtNorm(st);
    const ach = id => (st.tokens || []).find(x => x.id === id) || (st.props || []).find(x => x.id === id) || (st.textos || []).find(x => x.id === id);
    if (op.t === 'm1-set') (op.L || []).forEach(([id, s]) => { const o = ach(id); if (!o || !s) return; Object.keys(s).forEach(k => { if (s[k] === null) delete o[k]; else o[k] = s[k]; }); });
    else if (op.t === 'm1-laser') { const s = op.s; if (!s || !s.id) return; const agora = Date.now(); st.m1laser = (st.m1laser || []).filter(x => x && x.id !== s.id && agora - (x.t || 0) < 8000).slice(-5); st.m1laser.push(s); }
    else if (op.t === 'm1-cenadup') { st.cenas = st.cenas || []; if (!st.cenaId) { st.cenaId = 'c0'; st.cenaNome = st.cenaNome || 'Cena 1'; }
      if (!st.cenas.some(c => c.id === st.cenaId)) st.cenas.push({ id: st.cenaId, nome: st.cenaNome || 'Cena' });
      if (!op.para || st.cenas.some(c => c.id === op.para)) return;
      const nx = { id: op.para, nome: op.nome || 'Cópia' }; CENA_CAMPOS.forEach(k => { if (st[k] !== undefined) nx[k] = JSON.parse(JSON.stringify(st[k])); });
      st.cenas.splice(st.cenas.findIndex(c => c.id === st.cenaId) + 1, 0, nx); } }
  fmExt.antes('vtAplica', 'vtt-mais1:apl', function (st, op) { if (st && op && typeof op.t === 'string' && op.t.startsWith('m1-')) aplica(st, op); });

  fmExt.envolve('vtOp', 'vtt-mais1:op', _op => function (op) {
    if (op && op.t === 'm1-laser') { /* o rastro some sozinho: fica fora do desfazer e não tira cópia do estado */
      const u = VT.undo.slice(), r = (VT.redo || []).slice(), foto = vtFoto; vtFoto = () => ({}); let res; try { res = _op.apply(this, arguments); } finally { vtFoto = foto; VT.undo = u; VT.redo = r; } return res; }
    if (op && op.t === 'm1-set' && VT.st && !vtGM() && !(op.L || []).every(([id]) => { const it = acha(id); return it && it.k === 'tok' && dono(it.o); })) { toast('Só o mestre ou o dono mexe neste item.'); return; }
    if (op && op.t === 'm1-cenadup' && !vtGM()) return;
    if (op && op.t === 'tok+' && op.tok && !op._m1car) M1.ult = JSON.parse(JSON.stringify(op.tok));
    return _op.apply(this, arguments); });

  /* ---------- 1. girar ---------- */
  function alcaGiro() { const st = VT.st; if (!st || !VT.cv || VT.alvo || (VT.drag && VT.drag.k !== 'pan' && !M1.giro) || (VT.multi && VT.multi.size > 1)) return null;
    let it = null; if (VT.tool === 'objeto' && VT.propSel) it = acha(VT.propSel); else if (VT.tool === 'texto' && VT.txtSel) it = acha(VT.txtSel);
    else if (VT.tool === 'mover') it = VT.sel ? acha(VT.sel) : VT.propSel ? acha(VT.propSel) : null;
    if (!it || (it.k === 'tok' && !vtVisivel(it.o)) || !pode(it, true)) return null;
    const o = it.o, z = VT.view.z, g = grade(), G = M1.giro && M1.giro.id === o.id ? M1.giro : null, rot = G ? G.rot : (o.rot || 0), a = rot * PI / 180;
    const meio = it.k === 'tok' ? (o.tam || 1) * g / 2 : it.k === 'prop' ? o.h / 2 : caixa(it).b - o.y, sz = Math.sqrt(z), acima = it.k === 'tok' ? (o.m1nome && o.m1nome.pos === 'cima' && nomeVe(o, vtGM()) ? 16 / sz + 6 : 0) + (o.m1barra && o.max && barraVe(o, vtGM()) ? 10 / sz + 4 : 0) : 0, lon = meio + acima + 28 / z;
    const [hx, hy] = vtTela(o.x + Math.sin(a) * lon, o.y - Math.cos(a) * lon), [bx, by] = vtTela(o.x + Math.sin(a) * meio, o.y - Math.cos(a) * meio);
    return { it, hx, hy, bx, by, rot }; }
  const raioAlca = ev => (ev && ev.pointerType && ev.pointerType !== 'mouse') || matchMedia('(pointer:coarse)').matches ? 22 : 12;
  A['m1-gira'] = (el, ev) => { semMascara(); const S = alvos(el).filter(it => pode(it, true)); if (!S.length) { toast('Escolha um item destravado para girar.'); return; }
    const sinal = +((el && el.dataset && el.dataset.d) || 15) < 0 ? -1 : 1, shift = !!(ev && ev.shiftKey);
    set(S.map(({ o }) => { const r = o.rot || 0, n = shift ? (sinal > 0 ? Math.floor(r / 45) * 45 + 45 : Math.ceil(r / 45) * 45 - 45) : r + 15 * sinal; return [o.id, { rot: normRot(n) }]; })); };

  /* ---------- 2. espelhar ---------- */
  A['m1-esp'] = el => { semMascara(); const S = alvos(el).filter(it => it.k !== 'txt' && pode(it, true)); if (!S.length) { toast('Escolha um token ou uma imagem destravada.'); return; }
    const k = el && el.dataset && el.dataset.e === 'v' ? 'm1fy' : 'm1fx', v = !S.every(it => it.o[k]); set(S.map(({ o }) => [o.id, { [k]: v || null }])); };
  function espelho(url, fx, fy) { const key = 'm1fx' + (fx ? 'h' : '') + (fy ? 'v' : '') + ':' + url; if (VT.imgs[key]) return key; const im = vtImg(url); if (!im) return null;
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth || im.width; cv.height = im.naturalHeight || im.height; const x = cv.getContext('2d');
    x.translate(fx ? cv.width : 0, fy ? cv.height : 0); x.scale(fx ? -1 : 1, fy ? -1 : 1); x.drawImage(im, 0, 0); cv.complete = true; cv.naturalWidth = cv.width; cv.naturalHeight = cv.height; VT.imgs[key] = cv; return key; }

  /* ---------- 3. (R3) duplicar a cena ---------- */
  A['m1-cenadup'] = () => { const st = VT.st; if (!st || !vtGM()) { toast('Só o mestre duplica a cena.'); return; } semMascara();
    if (VT.sid) { const tam = JSON.stringify(st).length, cena = CENA_CAMPOS.reduce((n, k) => n + JSON.stringify(st[k] || '').length, 0); if (tam + cena > 650000) { toast('O mapa ao vivo está perto do limite de tamanho. Use imagens por link (https) nas cenas.'); return; } }
    const nome = `${st.cenaNome || 'Cena 1'} (cópia)`; vtOp({ t: 'm1-cenadup', para: 'c' + uid(), nome }); toast(`Cena duplicada: ${nome}`);
    if (q1('#modal.on [data-act="m2-cenanova"]') && typeof A['m2-cenas'] === 'function') A['m2-cenas'](); };
  /* o botão fica ao lado de "Nova cena": no painel, nas Configurações da sala (Grade e mapa) e na lista de cenas com miniaturas (vtt-mais2.js) */
  const botaoDup = () => `<button type="button" class="btn sm ghost m1-b m1-cenadupb" data-act="m1-cenadup">${svg('cenaDup')}Duplicar esta cena</button>`;
  if (typeof cfgConteudo === 'function') { const _cc = cfgConteudo; cfgConteudo = function () { let h = _cc.apply(this, arguments);
    /* F9: o botão entra no DOM de um <template> logo depois de "Nova cena", sem regex sobre o HTML */
    if (typeof h === 'string' && h.includes('data-act="vt-cena+"') && !h.includes('m1-cenadup') && vtGM()) { const t = document.createElement('template'); t.innerHTML = h; const nb = t.content.querySelector('button[data-act="vt-cena+"]'); if (nb) { nb.insertAdjacentHTML('afterend', botaoDup()); h = t.innerHTML; } } return h; }; }
  new MutationObserver(() => { const b = document.querySelector('#modal [data-act="m2-cenanova"]'); if (b && vtGM() && !b.parentElement.querySelector('[data-act="m1-cenadup"]')) b.insertAdjacentHTML('afterend', botaoDup()); })
    .observe(document.getElementById('modal') || document.body, { childList: true, subtree: true });

  /* ---------- 4. marcadores ---------- */
  function marcas(t) { const L = (t.m1marc || []).map(k => MARC_K[k]).filter(Boolean);
    if (VT.st && VT.st.m1condMarc) (t.conds || []).forEach(c => { const n = typeof c === 'string' ? c : (c && c.n) || ''; if (!n) return; const m = MARC.find(x => x.cond && norm(x.cond) === norm(n));
      if (m) { if (!L.includes(m)) L.push(m); } else L.push({ k: 'c:' + n, n, cor: typeof COR_COND === 'function' ? COR_COND(n) : '#94a3b8', letra: n.trim()[0].toUpperCase() }); });
    return L; }
  const tokSel = () => VT.st && VT.sel && VT.st.tokens.find(x => x.id === VT.sel && vtVisivel(x));
  A['m1-marc'] = el => { semMascara(); const t = el && el.dataset && el.dataset.id ? (acha(el.dataset.id) || {}).o : tokSel(), m = MARC_K[el && el.dataset && el.dataset.v]; if (!t || !m || !dono(t)) return;
    if (VT.st.m1condMarc && m.cond) { vtOp({ t: 'cond', id: t.id, c: (t.conds || []).find(c => norm(c) === norm(m.cond)) || m.cond }); return; }
    const L = t.m1marc || [], n = L.includes(m.k) ? L.filter(k => k !== m.k) : [...L, m.k]; set([[t.id, { m1marc: n.length ? n : null }]]); };
  A['m1-arg'] = el => { semMascara(); const t = tokSel(), c = el && el.dataset && el.dataset.v; if (!t || !c || !dono(t)) return; const L = t.m1arg || [], n = L.includes(c) ? L.filter(x => x !== c) : [...L, c].slice(-4); set([[t.id, { m1arg: n.length ? n : null }]]); };

  /* ---------- 5. laser ---------- */
  const corLaser = () => { let h = 0; for (const ch of String(VT_ME)) h = (h * 31 + ch.charCodeAt(0)) % 360; return `hsl(${h} 95% 60%)`; };
  function laserIni(wx, wy) { if (!vtPode('ponteiro')) { toast('O mestre não liberou o sinal no mapa.'); return false; } M1.laser.meu = { id: uid(), p: [[Math.round(wx), Math.round(wy), 0]], cor: corLaser(), t0: performance.now(), env: 0 }; vtDesenha(); return true; }
  function laserPt(wx, wy) { const L = M1.laser.meu; if (!L) return; const u = L.p[L.p.length - 1]; if (Math.hypot(wx - u[0], wy - u[1]) < 2 / VT.view.z) return;
    L.p.push([Math.round(wx), Math.round(wy), Math.round(performance.now() - L.t0)]); if (L.p.length > 400) L.p.shift(); if (VT.sid && performance.now() - L.env > 300) laserEnvia(); vtDesenha(); }
  function laserEnvia() { const L = M1.laser.meu; if (!L || !VT.st) return; L.env = performance.now(); const agora = L.env - L.t0, p = L.p.filter(q => agora - q[2] < 1600).slice(-80); if (!p.length) return;
    vtOp({ t: 'm1-laser', s: { id: L.id, p, cor: L.cor, de: VT_ME, who: vtNome(), t: Date.now() } }); }
  function laserFim() { const L = M1.laser.meu; if (!L) return; if (VT.sid) laserEnvia(); M1.laser.velhos.push(L); M1.laser.velhos = M1.laser.velhos.slice(-4); M1.laser.meu = null; vtDesenha(); }
  function laserTecla(on) { if (on) { if (!vtPode('ponteiro')) { toast('O mestre não liberou o sinal no mapa.'); return; } M1.laser.tecla = true; vtHint('Laser: mova o mouse. Solte L para parar.');
      if (M1.mouse && VT.cv) { const r = VT.cv.getBoundingClientRect(); if (M1.mouse[0] >= r.left && M1.mouse[0] <= r.right && M1.mouse[1] >= r.top && M1.mouse[1] <= r.bottom) laserIni(...vtMundo(M1.mouse[0] - r.left, M1.mouse[1] - r.top)); } }
    else { M1.laser.tecla = false; laserFim(); vtHint(''); } }
  function laserPinta(c) { const agora = performance.now(); let vivo = false;
    const traco = (P, base, cor, fade) => { if (!P || P.length < 1) return; c.lineCap = c.lineJoin = 'round';
      for (let i = 1; i < P.length; i++) { const age = agora - (base + P[i][2]); if (age > fade || age < -50) continue; const a = Math.max(0, 1 - age / fade); vivo = true;
        const [x0, y0] = vtTela(P[i - 1][0], P[i - 1][1]), [x1, y1] = vtTela(P[i][0], P[i][1]);
        c.globalAlpha = a * 0.35; c.strokeStyle = cor; c.lineWidth = 12 * a + 3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = 3 * a + 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
      const u = P[P.length - 1], age = agora - (base + u[2]); if (age < fade) { const [x, y] = vtTela(u[0], u[1]); vivo = true; c.globalAlpha = Math.max(0, 1 - age / fade); c.fillStyle = cor; c.beginPath(); c.arc(x, y, 6, 0, 2 * PI); c.fill(); }
      c.globalAlpha = 1; };
    const L = M1.laser; if (L.meu) traco(L.meu.p, L.meu.t0, L.meu.cor, 1200); L.velhos.forEach(s => traco(s.p, s.t0, s.cor, 1200)); L.velhos = L.velhos.filter(s => agora - s.t0 - s.p[s.p.length - 1][2] < 1300);
    ((VT.st && VT.st.m1laser) || []).forEach(s => { if (!s || s.de === VT_ME || !s.p || !s.p.length) return; const k = s.id; let b = L.vistos.get(k); const ult = s.p[s.p.length - 1][2];
      if (b == null) { b = agora - ult; L.vistos.set(k, b); if (L.vistos.size > 60) L.vistos.delete(L.vistos.keys().next().value); } traco(s.p, b, s.cor || '#f43f5e', 1700); });
    return vivo; }

  /* ---------- 6. grupos ---------- */
  function membros(gid) { const st = VT.st, gm = vtGM(); if (!gid || !st) return [];
    return [...(st.tokens || []).filter(vtVisivel), ...(st.props || []).filter(o => gm || !o.oculto), ...(st.textos || []).filter(o => gm || !o.oculto)].filter(o => o.m1g === gid); }
  function escolheGrupo(gid) { const M = membros(gid); if (M.length < 2) return M; VT.multi.clear(); M.forEach(o => VT.multi.add(o.id)); return M; }
  A['m1-agrupa'] = el => { semMascara(); if (!vtGM()) return; const S = alvos(el); if (S.length < 2) { toast('Escolha dois ou mais itens (Shift+clique) para agrupar.'); return; }
    const gid = 'g' + uid(); set(S.map(({ o }) => [o.id, { m1g: gid }]), `${S.length} itens agrupados: andam juntos`); S.forEach(({ o }) => VT.multi.add(o.id)); vtPainel(); };
  A['m1-desagrupa'] = el => { semMascara(); if (!vtGM()) return; const G = new Set(alvos(el).map(it => it.o.m1g).filter(Boolean)); if (!G.size) { toast('Nada agrupado aqui.'); return; }
    const M = [...G].flatMap(g => membros(g)); set(M.map(o => [o.id, { m1g: null }]), 'Grupo desfeito'); vtPainel(); };

  /* ---------- 7. (R4) carimbo ---------- */
  function carChip() { const stg = q1('#vt-stage'); let e = q1('#m1-car'); if (!M1.carimbo) { if (e) e.remove(); return; } if (!stg) return;
    const C = M1.carimbo, txt = `${toqueAgora() ? 'Toque' : 'Alt+clique'} no mapa para pôr uma cópia de <b>${esc(C.tok.nome || 'token')}</b>.`;
    if (!e || !stg.contains(e)) { stg.insertAdjacentHTML('beforeend', `<div id="m1-car" class="m1-car" role="status"><span class="m1-cart"></span><button type="button" data-act="m1-carimbo-off">Parar <span class="m1-esc">(Esc)</span></button></div>`); e = q1('#m1-car'); }
    const t = e.querySelector('.m1-cart'), h = svg('carimbo') + txt; if (t.innerHTML !== h) t.innerHTML = h; }
  A['m1-carimbo'] = el => { semMascara(); const id = el && el.dataset && el.dataset.id; let t = id ? (acha(id) || {}).o : tokSel();
    if (!t && !id && M1.ult) { M1.carimbo = { de: M1.ult.id, tok: JSON.parse(JSON.stringify(M1.ult)), n: 0 }; carChip(); vtPainel(); return; } /* sem token escolhido: repete o último token posto */
    if (!t || !VT.st.tokens.includes(t)) { toast('Escolha um token para carimbar.'); return; }
    if (!vtGM() && !(vtPode('tokens') && dono(t))) { toast('Só o mestre ou o dono carimba este token.'); return; }
    if (M1.carimbo && M1.carimbo.de === t.id) { M1.carimbo = null; carChip(); toast('Carimbo desligado'); vtPainel(); return; }
    M1.carimbo = { de: t.id, tok: JSON.parse(JSON.stringify(t)), n: 0 }; carChip(); vtPainel(); };
  A['m1-carimbo-off'] = () => { M1.carimbo = null; carChip(); vtPainel(); if (VT.cv) VT.cv.focus({ preventScroll: true }); };
  function carimba(wx, wy) { const C = M1.carimbo, st = VT.st; if (!C || !st) return; if (!vtGM() && !vtPode('tokens')) { toast('O mestre não liberou pôr tokens.'); return; }
    const [x, y] = vtEncaixa(st, wx, wy, C.tok.tam || 1); let n;
    if (typeof mapa2Copia === 'function') n = mapa2Copia(C.tok, x, y); else { n = JSON.parse(JSON.stringify(C.tok)); n.id = uid(); n.x = x; n.y = y; if (!vtGM()) n.dono = VT_ME; }
    delete n.mesa; delete n.mesaSync; n.z = Math.max(0, ...st.tokens.map(t => t.z || 0)) + 1; vtOp({ t: 'tok+', tok: n, _m1car: 1 }); C.n++;
    vtHint(`${C.tok.nome || 'Token'}: ${C.n} cópia${C.n > 1 ? 's' : ''}`); clearTimeout(M1.hintT); M1.hintT = setTimeout(() => vtHint(''), 1400); }

  /* ---------- 8. alinhar à grade ---------- */
  function naGrade(it) { const st = VT.st, o = it.o, g = grade(), G = { grid: Object.assign({}, st.grid, { encaixe: true }) };
    if (st.grid.tipo && st.grid.tipo !== 'quad') return vtEncaixa(G, o.x, o.y, it.k === 'tok' ? o.tam || 1 : 1);
    if (it.k === 'tok') return vtEncaixa(G, o.x, o.y, o.tam || 1);
    const b = caixa(it), nw = Math.max(1, Math.round((b.r - b.l) / g)), nh = Math.max(1, Math.round((b.b - b.t) / g)), ox = nw % 2 ? g / 2 : 0, oy = nh % 2 ? g / 2 : 0;
    return [Math.round((o.x - ox) / g) * g + ox, Math.round((o.y - oy) / g) * g + oy]; }
  A['m1-grade'] = el => { semMascara(); const S = alvos(el).filter(it => pode(it, true)); if (!S.length) { toast('Escolha um item destravado.'); return; }
    const L = S.map(it => { const [x, y] = naGrade(it); return Math.abs(x - it.o.x) >= 0.5 || Math.abs(y - it.o.y) >= 0.5 ? [it.o.id, Math.round(x), Math.round(y)] : null; }).filter(Boolean);
    if (!L.length) { toast('Já está alinhado à grade.'); return; } vtOp({ t: 'mvN', L }); toast(S.length > 1 ? `${S.length} itens alinhados à grade` : 'Alinhado à grade'); };

  /* ---------- 9. alinhar e espaçar ---------- */
  A['m1-alinha'] = el => { semMascara(); if (!vtGM()) return; const a = el && el.dataset && el.dataset.a, S = alvos(el).filter(it => !it.o.trava);
    const min = /^dist/.test(a) ? 3 : 2; if (S.length < min) { toast(min === 3 ? 'Escolha três ou mais itens para espaçar igual.' : 'Escolha dois ou mais itens para alinhar.'); return; }
    const B = S.map(it => ({ it, b: caixa(it) })), l = Math.min(...B.map(x => x.b.l)), r = Math.max(...B.map(x => x.b.r)), t = Math.min(...B.map(x => x.b.t)), b = Math.max(...B.map(x => x.b.b)), D = new Map();
    if (a === 'esq') B.forEach(x => D.set(x, [l - x.b.l, 0]));
    else if (a === 'centro') B.forEach(x => D.set(x, [(l + r) / 2 - (x.b.l + x.b.r) / 2, 0]));
    else if (a === 'topo') B.forEach(x => D.set(x, [0, t - x.b.t]));
    else if (a === 'distH' || a === 'distV') { const h = a === 'distH', A0 = h ? 'l' : 't', A1 = h ? 'r' : 'b', ord = [...B].sort((p, q) => p.b[A0] - q.b[A0]), soma = ord.reduce((n, x) => n + x.b[A1] - x.b[A0], 0), vao = ((h ? r - l : b - t) - soma) / (ord.length - 1); let cur = h ? l : t;
      ord.forEach(x => { const d = cur - x.b[A0]; D.set(x, h ? [d, 0] : [0, d]); cur += x.b[A1] - x.b[A0] + vao; }); }
    else return;
    const L = [...D].map(([x, [dx, dy]]) => Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5 ? [x.it.o.id, Math.round(x.it.o.x + dx), Math.round(x.it.o.y + dy)] : null).filter(Boolean);
    if (!L.length) { toast('Já está assim.'); return; } vtOp({ t: 'mvN', L }); };

  /* ---------- 10 e 11. placa de nome e barra de PV ---------- */
  function nomeVe(t, gm) { const n = t.m1nome; if (!n) return true; if (n.on === false) return false; const q = n.quem || 'todos'; return q === 'todos' || (q === 'mestre' ? gm : dono(t)); }
  const barraModo = t => t.m1barra || '';
  const barraVe = (t, gm) => !!t.max && (barraModo(t) === 'todos' || (barraModo(t) === 'mestre' && gm));
  const corPV = f => f > 0.5 ? '#22c55e' : f > 0.25 ? '#f59e0b' : '#ef4444';
  function rotulos(st, gm, g) { let M = null;
    (st.tokens || []).forEach(t => { const nm = t.m1nome, mk = marcas(t), arg = (t.m1arg || []).length, bv = !!t.m1barra && t.m1max > 0;
      if (!nm && !bv && !mk.length && !arg) return; const r = (t.tam || 1) * g / 2, e = { t, r, mostra: nomeVe(t, gm), cima: !!(nm && nm.pos === 'cima'), barra: bv && barraVe(Object.assign({}, t, { max: t.m1max }), gm), marc: mk, feito: 0 };
      M = M || { T: new Map(), R: new Map() }; const kt = t.x + ',' + (t.y + r + 3), kr = String(t.y + r + 2);
      (M.T.get(kt) || M.T.set(kt, []).get(kt)).push(e); (M.R.get(kr) || M.R.set(kr, []).get(kr)).push(e); });
    return M; }
  /* o rótulo do token é pintado pelo vtt.js; aqui ele é escondido, subido para cima do token ou deixado como está, e os extras entram logo depois (na ordem dos tokens, embaixo da névoa) */
  const PFR = CanvasRenderingContext2D.prototype.fillRect, PFT = CanvasRenderingContext2D.prototype.fillText;
  function gancho(c, M) { const z = VT.view.z, hl = 16 / Math.sqrt(z) + 2;
    c.fillRect = function (x, y, w, h) { const L = M.R.get(String(y)); if (L) { const e = L.find(e => !(e.feito & 1) && Math.abs(x + w / 2 - e.t.x) < 0.01); if (e) { e.feito |= 1; if (!e.mostra) return; if (e.cima) return PFR.call(this, x, e.t.y - e.r - 4 - hl, w, h); } } return PFR.apply(this, arguments); };
    c.fillText = function (txt, x, y) { const L = M.T.get(x + ',' + y); const e = L && L.find(e => !(e.feito & 2)); if (!e) return PFT.apply(this, arguments); e.feito |= 2;
      if (e.mostra) { if (e.cima) PFT.call(this, txt, x, e.t.y - e.r - 4 - hl + 1); else PFT.apply(this, arguments); } extras(this, e, z, hl); }; }
  function extras(c, e, z, hl) { const t = e.t, r = e.r, sz = Math.sqrt(z); c.save(); c.globalAlpha = t.oculto ? 0.6 : 1;
    const n0 = Math.min(6, (t.conds || []).length); (t.m1arg || []).slice(0, 4).forEach((cor, i) => { c.beginPath(); c.arc(t.x, t.y, r + 4 + (n0 + i) * 4, 0, 2 * PI); c.strokeStyle = cor; c.lineWidth = 3; c.stroke(); });
    if (e.barra) { const f = Math.max(0, Math.min(1, (+t.pv || 0) / t.m1max)), bw = Math.max(r * 1.6, 24), bh = 7 / sz, y = e.cima && e.mostra ? t.y - r - 4 - hl - bh - 4 : t.y - r - bh - 5;
      c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(t.x - bw / 2 - 1.5 / sz, y - 1.5 / sz, bw + 3 / sz, bh + 3 / sz); c.fillStyle = corPV(f); c.fillRect(t.x - bw / 2, y, bw * f, bh); }
    const mr = Math.max(r * 0.26, 8 / sz), R = r - mr * 0.15, passo = (mr * 2.15) / R;
    e.marc.slice(0, 8).forEach((m, i) => { const a = -PI / 4 + i * passo, cx = t.x + Math.cos(a) * R, cy = t.y + Math.sin(a) * R;
      c.beginPath(); c.arc(cx, cy, mr, 0, 2 * PI); c.fillStyle = m.cor; c.fill(); c.lineWidth = Math.max(1, 1.6 / sz); c.strokeStyle = 'rgba(15,23,42,.9)'; c.stroke();
      if (m.d) { c.save(); c.translate(cx - mr * 0.68, cy - mr * 0.68); c.scale(mr * 1.36 / 24, mr * 1.36 / 24); c.strokeStyle = '#0f172a'; c.lineWidth = 2.6; c.lineCap = c.lineJoin = 'round'; c.stroke(caminho(m.d)); c.restore(); }
      else { c.fillStyle = '#0f172a'; c.font = `800 ${mr * 1.2}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; PFT.call(c, m.letra || '?', cx, cy + mr * 0.05); } });
    c.restore(); }
  A['m1-ap'] = el => { const id = el && el.dataset && el.dataset.id; if (id) VT.sel = id; M1.apAberto = true; vtPainel(); const s = q1('#vt-side'); if (s) s.classList.add('on');
    setTimeout(() => { const d = q1('#vt-side .m1-ap'); if (d) { d.open = true; const sm = d.querySelector('summary'); if (sm) sm.focus({ preventScroll: false }); } }, 0); };

  /* ---------- 12. distância ---------- */
  function distMostra(a, b, ms) { M1.dist = { de: a.id, para: b.id }; M1.distAte = ms ? performance.now() + ms : 0; clearTimeout(M1.distT); if (ms) M1.distT = setTimeout(() => { M1.dist = null; vtDesenha(); }, ms); vtDesenha(); }
  function distPode(b) { const st = VT.st; return vtGM() || !(st.nevoa && st.nevoa.on) || b.aliado || dono(b); }
  function distPinta(c, st) { const D = M1.dist; if (!D) return; const a = st.tokens.find(x => x.id === D.de), b = st.tokens.find(x => x.id === D.para); if (!a || !b || !vtVisivel(a) || !vtVisivel(b) || !distPode(b)) return;
    const md = vtMede(st, a.x, a.y, b.x, b.y), [ax, ay] = vtTela(a.x, a.y), [bx, by] = vtTela(b.x, b.y), z = VT.view.z, rb = (b.tam || 1) * grade() / 2 * z;
    c.save(); c.strokeStyle = '#facc15'; c.lineWidth = 2; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([]); c.restore();
    etiqueta(c, `${fmtN(md.q)} ${md.q === 1 ? 'casa' : 'casas'} · ${fmtN(md.m)} m`, bx, by - rb - 16); M1.distTxt = `${fmtN(md.q)} ${md.q === 1 ? 'casa' : 'casas'} · ${fmtN(md.m)} m`; }

  /* ---------- 13. enquadrar ---------- */
  function enquadra(b, zMax) { const cv = VT.cv; if (!cv || !b) return; const d = devicePixelRatio || 1, W = cv.width / d, H = cv.height / d, pad = Math.min(60, W * 0.08), w = Math.max(20, b.r - b.l), h = Math.max(20, b.b - b.t);
    const z = Math.max(0.15, Math.min(zMax || 4, Math.min((W - 2 * pad) / w, (H - 2 * pad) / h))); VT.view = { z, x: (b.l + b.r) / 2 - W / 2 / z, y: (b.t + b.b) / 2 - H / 2 / z, _ok: true }; vtDesenha(); }
  const une = L => L.length ? { l: Math.min(...L.map(b => b.l)), r: Math.max(...L.map(b => b.r)), t: Math.min(...L.map(b => b.t)), b: Math.max(...L.map(b => b.b)) } : null;
  A['m1-inteiro'] = () => { const st = VT.st; if (!st || !VT.cv) return; semMascara(); const gm = vtGM(), L = [];
    if (st.bg && st.bg.url) L.push({ l: 0, t: 0, r: st.bg.w || 1400, b: st.bg.h || 1000 });
    (st.props || []).filter(o => gm || !o.oculto).forEach(o => L.push(caixa({ k: 'prop', o }))); (st.tokens || []).filter(vtVisivel).forEach(o => L.push(caixa({ k: 'tok', o }))); (st.textos || []).filter(o => gm || !o.oculto).forEach(o => L.push(caixa({ k: 'txt', o })));
    if (!L.length) L.push({ l: 0, t: 0, r: st.bg.w || 1400, b: st.bg.h || 1000 }); enquadra(une(L), 2); vtHint('Mapa inteiro'); clearTimeout(M1.hintT); M1.hintT = setTimeout(() => vtHint(''), 1200); };
  A['m1-aproxima'] = () => { if (!VT.st || !VT.cv) return; semMascara(); const S = selecao(); if (!S.length) { toast('Escolha um item para aproximar.'); return; } const b = une(S.map(caixa)), g = grade();
    enquadra({ l: b.l - g, r: b.r + g, t: b.t - g, b: b.b + g }, 2.5); };

  /* ---------- desenho: espelho, barra e rótulos no quadro do vtt.js; alça, grupo, distância e laser por cima ---------- */
  function sobre(c, st) { const d = devicePixelRatio || 1, gm = vtGM(); c.save(); c.setTransform(d, 0, 0, d, 0, 0);
    /* grupos e itens soltos da seleção */
    if (gm) { const S = selecao(), gids = new Set(S.map(it => it.o.m1g).filter(Boolean)); c.setLineDash([6, 4]); c.lineWidth = 1.5; c.strokeStyle = '#38bdf8';
      S.filter(it => it.k !== 'tok' && it.o.id !== VT.propSel && VT.multi.has(it.o.id)).forEach(it => { const b = caixa(it), [x0, y0] = vtTela(b.l, b.t), [x1, y1] = vtTela(b.r, b.b); c.strokeRect(x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6); });
      gids.forEach(g => { const b = une(membros(g).map(o => caixa(acha(o.id)))); if (!b) return; const [x0, y0] = vtTela(b.l, b.t), [x1, y1] = vtTela(b.r, b.b); c.strokeStyle = 'rgba(56,189,248,.75)'; c.strokeRect(x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16);
        c.setLineDash([]); c.font = '700 11px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'bottom'; const w = c.measureText('Grupo').width + 10; c.fillStyle = 'rgba(15,23,42,.88)'; c.fillRect(x0 - 8, y0 - 26, w, 17); c.fillStyle = '#7dd3fc'; c.fillText('Grupo', x0 - 3, y0 - 11); c.setLineDash([6, 4]); }); c.setLineDash([]); }
    /* alça de giro */
    const h = alcaGiro(); if (h) { const R = matchMedia('(pointer:coarse)').matches ? 11 : 8; c.strokeStyle = '#38bdf8'; c.lineWidth = 2; c.beginPath(); c.moveTo(h.bx, h.by); c.lineTo(h.hx, h.hy); c.stroke();
      c.beginPath(); c.arc(h.hx, h.hy, R, 0, 2 * PI); c.fillStyle = M1.giro ? '#38bdf8' : '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#0f172a'; c.stroke();
      c.beginPath(); c.arc(h.hx, h.hy, R * 0.5, -PI * 0.85, PI * 0.35); c.lineWidth = 1.6; c.stroke(); const ax = h.hx + Math.cos(PI * 0.35) * R * 0.5, ay = h.hy + Math.sin(PI * 0.35) * R * 0.5; c.beginPath(); c.moveTo(ax - 3, ay - 1); c.lineTo(ax, ay); c.lineTo(ax + 1, ay - 3); c.stroke();
      if (M1.giro) etiqueta(c, `${normRot(h.rot)}°`, h.hx, h.hy - R - 14); }
    distPinta(c, st);
    const vivo = laserPinta(c); c.restore();
    if (vivo && !VT.climaRaf) vtDesenha(); }
  fmExt.envolve('vtPinta', 'vtt-mais1:pinta', _pinta => function () { const st = VT.st, c = VT.cx; if (!st || !c || !VT.cv || !document.body.contains(VT.cv)) return _pinta.apply(this, arguments);
    const troca = [], gm = vtGM(), g = grade(); let M = null;
    try {
      (st.tokens || []).forEach(t => { if ((t.m1fx || t.m1fy) && t.img) { const k = espelho(t.img, t.m1fx, t.m1fy); if (k) { troca.push([t, 'img', t.img]); t.img = k; } }
        if (t.m1barra && t.max) { troca.push([t, 'max', t.max], [t, 'm1max', t.m1max]); t.m1max = t.max; t.max = 0; } });
      (st.props || []).forEach(o => { if ((o.m1fx || o.m1fy) && o.url) { const k = espelho(o.url, o.m1fx, o.m1fy); if (k) { troca.push([o, 'url', o.url]); o.url = k; } } });
      M = rotulos(st, gm, g); if (M) gancho(c, M);
      return _pinta.apply(this, arguments);
    } finally { if (M) { delete c.fillRect; delete c.fillText; } for (let i = troca.length - 1; i >= 0; i--) { const [o, k, v] = troca[i]; if (v === undefined) delete o[k]; else o[k] = v; } try { sobre(c, st); } catch (e) { fmLog('vtt-mais1.js:302', e); } } });

  /* ---------- ponteiro (captura: antes do arrasto comum, do sinal e do menu) ---------- */
  window.addEventListener('pointerdown', ev => { const cv = ev.target; if (!cv || cv.id !== 'vt-cv' || !VT.st || !VT.cv) return;
    const [sx, sy] = pos(ev), [wx, wy] = vtMundo(sx, sy), para = () => { ev.stopImmediatePropagation(); ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) { fmLog('vtt-mais1.js:306', e); } if (typeof mapa2Fecha === 'function') mapa2Fecha(); };
    if (ev.button <= 0 && !ev.altKey && ev.isPrimary) { const h = alcaGiro(); if (h && Math.hypot(sx - h.hx, sy - h.hy) <= raioAlca(ev)) { para(); const o = h.it.o;
      M1.giro = { id: o.id, pid: ev.pointerId, rot0: o.rot || 0, rot: o.rot || 0, a0: Math.atan2(wy - o.y, wx - o.x) }; cv.classList.add('m1-girando'); vtDesenha(); return; } }
    if (VT.tool === 'laser') { if (!ev.isPrimary || ev.button > 0) return; para(); if (laserIni(wx, wy)) M1.laser.pid = ev.pointerId; return; }
    if (M1.carimbo && VT.tool === 'mover' && ev.button <= 0 && ev.isPrimary && !tokEm(wx, wy)) {
      if (ev.pointerType === 'mouse') { if (ev.altKey) { para(); carimba(wx, wy); return; } }
      else M1.toqueCar = { pid: ev.pointerId, x: ev.clientX, y: ev.clientY, t: performance.now(), wx, wy }; }
    if (VT.tool === 'mover' && ev.button <= 0 && !ev.shiftKey && !ev.altKey) { const t = tokEm(wx, wy);
      if (t && t.m1g && escolheGrupo(t.m1g).length > 1) VT.sel = t.id;
      if (ev.pointerType !== 'mouse') { const s = VT.sel && VT.st.tokens.find(x => x.id === VT.sel && vtVisivel(x)); if (t && s && t.id !== s.id && distPode(t)) distMostra(s, t, 2600); } } }, true);
  /* objeto agrupado arrastado com a ferramenta Objetos: leva o grupo (depois do ouvinte do mapa) */
  document.addEventListener('pointerdown', ev => { const dg = VT.drag; if (!ev.target || ev.target.id !== 'vt-cv' || !dg || dg.k !== 'prop' || !vtGM() || !VT.st) return;
    const o = (VT.st.props || []).find(x => x.id === dg.id); if (!o || !o.m1g) return; const M = escolheGrupo(o.m1g); if (M.length < 2) return; const [wx, wy] = vtMundo(...pos(ev));
    VT.drag = { k: 'grupo', x0: wx, y0: wy, orig: M.map(m => [m.id, m.x, m.y]) }; });
  window.addEventListener('pointermove', ev => {
    if (M1.giro && ev.pointerId === M1.giro.pid) { ev.stopImmediatePropagation(); const G = M1.giro, it = acha(G.id); if (!it) { M1.giro = null; return; } const [wx, wy] = vtMundo(...pos(ev)), a = Math.atan2(wy - it.o.y, wx - it.o.x);
      let r = G.rot0 + (a - G.a0) * 180 / PI; r = ev.shiftKey ? Math.round(r / 45) * 45 : Math.round(r); G.rot = r; it.o.rot = normRot(r); vtDesenha(); return; }
    if (M1.laser.pid != null && ev.pointerId === M1.laser.pid) { ev.stopImmediatePropagation(); laserPt(...vtMundo(...pos(ev))); return; }
    if (ev.pointerType === 'mouse') M1.mouse = [ev.clientX, ev.clientY];
    const cv = VT.cv; if (!cv || ev.target !== cv || !VT.st) { if (M1.hover) { M1.hover = null; if (M1.dist && !M1.distAte) { M1.dist = null; vtDesenha(); } if (cv) cv.classList.remove('m1-giro'); } return; }
    if (ev.pointerType !== 'mouse') return;
    if (M1.laser.tecla) { const [wx, wy] = vtMundo(...pos(ev)); if (!M1.laser.meu) laserIni(wx, wy); else laserPt(wx, wy); }
    M1.hover = { sx: pos(ev), bt: ev.buttons }; if (!M1.raf) M1.raf = requestAnimationFrame(hoverQuadro); }, true);
  function hoverQuadro() { M1.raf = 0; const H = M1.hover, cv = VT.cv, st = VT.st; if (!H || !cv || !st) return; const [sx, sy] = H.sx, h = !H.bt && alcaGiro();
    cv.classList.toggle('m1-giro', !!(h && Math.hypot(sx - h.hx, sy - h.hy) <= 12));
    if (M1.distAte) return; const s = !H.bt && VT.sel && st.tokens.find(x => x.id === VT.sel && vtVisivel(x)), t = s && ['mover', 'regua', 'area'].includes(VT.tool) ? tokEm(...vtMundo(sx, sy)) : null;
    const novo = t && t.id !== s.id && distPode(t) ? s.id + '>' + t.id : '', velho = M1.dist ? M1.dist.de + '>' + M1.dist.para : '';
    if (novo !== velho) { M1.dist = novo ? { de: s.id, para: t.id } : null; vtDesenha(); } }
  function cima(ev, cancela) {
    if (M1.giro && ev.pointerId === M1.giro.pid) { ev.stopImmediatePropagation(); const G = M1.giro; M1.giro = null; if (VT.cv) VT.cv.classList.remove('m1-girando'); const it = acha(G.id);
      if (it) { it.o.rot = G.rot0; const n = normRot(G.rot); if (!cancela && n !== normRot(G.rot0)) set([[G.id, { rot: n }]]); } vtDesenha(); return; }
    if (M1.laser.pid != null && ev.pointerId === M1.laser.pid) { ev.stopImmediatePropagation(); M1.laser.pid = null; laserFim(); return; }
    if (M1.toqueCar && ev.pointerId === M1.toqueCar.pid) { const T = M1.toqueCar; M1.toqueCar = null; if (!cancela && M1.carimbo && Math.hypot(ev.clientX - T.x, ev.clientY - T.y) < 9 && performance.now() - T.t < 500) carimba(T.wx, T.wy); } }
  window.addEventListener('pointerup', ev => cima(ev, false), true);
  window.addEventListener('pointercancel', ev => cima(ev, true), true);

  /* ---------- teclado ---------- */
  document.addEventListener('keydown', ev => { if (!q1('#vt') || !VT.st) return;
    if (ev.key === 'Escape') { if (M1.giro) { const it = acha(M1.giro.id); if (it) it.o.rot = M1.giro.rot0; M1.giro = null; vtDesenha(); } if (M1.carimbo && !q1('#modal.on') && !q1('#sala-menu')) { M1.carimbo = null; carChip(); vtPainel(); } return; }
    if (campo(document.activeElement) || q1('#modal.on')) return;
    if (ev.shiftKey && !ev.ctrlKey && !ev.metaKey && !ev.altKey && (ev.code === 'Digit1' || ev.code === 'Digit2')) { ev.preventDefault(); A[ev.code === 'Digit1' ? 'm1-inteiro' : 'm1-aproxima'](); return; }
    if ((ev.key === 'l' || ev.key === 'L') && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { ev.preventDefault(); if (!ev.repeat && !M1.laser.tecla) laserTecla(true); } }, true);
  document.addEventListener('keyup', ev => { if ((ev.key === 'l' || ev.key === 'L') && M1.laser.tecla) laserTecla(false); }, true);
  window.addEventListener('blur', () => { if (M1.laser.tecla) laserTecla(false); });

  /* ---------- painel: cartão do token, Organizar, objeto e texto escolhidos, cenas ---------- */
  const botao = (act, ico, txt, extra, rot) => `<button type="button" class="btn sm ghost m1-b${txt ? '' : ' m1-so'}" data-act="${act}" ${extra || ''}${rot ? ` aria-label="${rot}" title="${rot}"` : ''}>${svg(ico)}${txt}</button>`;
  function apHtml(t) { const st = VT.st, gm = vtGM(), nm = t.m1nome || {}, on = nm.on !== false, rot = t.rot || 0, ligado = !!st.m1condMarc, pres = m => ligado && m.cond ? (t.conds || []).some(c => norm(c) === norm(m.cond)) : (t.m1marc || []).includes(m.k), car = !!(M1.carimbo && M1.carimbo.de === t.id);
    const op = (v, l, a) => `<option value="${v}" ${a === v ? 'selected' : ''}>${l}</option>`;
    return `<summary><span class="m1-sum">${svg('marcador')}Aparência no mapa</span><span class="m1-sub muted sm">Giro, nome, barra de PV e marcadores</span></summary><div class="m1-apc">
      <h4>Girar e espelhar</h4><div class="vt-row wrap">${botao('m1-gira', 'giraE', '15°', 'data-d="-15"', 'Girar 15° para a esquerda (Shift: 45°)')}${botao('m1-gira', 'gira', '15°', 'data-d="15"', 'Girar 15° para a direita (Shift: 45°)')}<span class="m1-val">${rot}°</span>
        ${botao('m1-esp', 'espH', 'Horizontal', `data-e="h" aria-pressed="${!!t.m1fx}"`, 'Espelhar na horizontal')}${botao('m1-esp', 'espV', 'Vertical', `data-e="v" aria-pressed="${!!t.m1fy}"`, 'Espelhar na vertical')}</div>
      <h4>Nome</h4><label class="vt-chk"><input type="checkbox" data-m1="nome-on" ${on ? 'checked' : ''}> Mostrar o nome no mapa</label>
      <div class="grid2"><label class="fld"><span>Posição</span><select data-m1="nome-pos">${op('baixo', 'Abaixo', nm.pos || 'baixo')}${op('cima', 'Acima', nm.pos || 'baixo')}</select></label>
        <label class="fld"><span>Quem vê</span><select data-m1="nome-quem">${op('todos', 'Todos', nm.quem || 'todos')}${op('dono', 'Mestre e dono', nm.quem || 'todos')}${op('mestre', 'Só o mestre', nm.quem || 'todos')}</select></label></div>
      ${t.max ? `<h4>Pontos de Vida no mapa</h4><label class="fld"><span>Mostrar a vida como</span><select data-m1="barra">${op('', 'Anel em volta (padrão)', t.m1barra || '')}${op('todos', 'Barra para todos', t.m1barra || '')}${op('mestre', 'Barra só para o mestre', t.m1barra || '')}${op('nada', 'Escondida', t.m1barra || '')}</select></label>` : ''}
      <h4>Marcadores</h4><div class="m1-mks" role="group" aria-label="Marcadores de estado">${MARC.map(m => `<button type="button" class="m1-mk" data-act="m1-marc" data-v="${m.k}" aria-pressed="${pres(m)}" title="${esc(m.n)}${m.cond ? (ligado ? ': liga a condição ' + m.cond : ' (pode ligar à condição ' + m.cond + ')') : ''}">${marcSvg(m)}<span>${esc(m.n)}</span></button>`).join('')}</div>
      <div class="m1-args" role="group" aria-label="Argolas coloridas">${ARG.map(([c, n]) => `<button type="button" class="m1-arg" data-act="m1-arg" data-v="${c}" aria-pressed="${(t.m1arg || []).includes(c)}" aria-label="Argola ${n}" title="Argola ${n}"><i style="border-color:${c}"></i></button>`).join('')}</div>
      ${gm ? `<label class="vt-chk"><input type="checkbox" data-m1="condmarc" ${ligado ? 'checked' : ''}> Ligar às condições (o marcador põe e tira a condição, e as condições aparecem como ícones)</label>` : ''}
      <h4>Mais</h4><div class="vt-row wrap">${botao('m1-grade', 'grade', 'Alinhar à grade', '', '')}${botao('m1-carimbo', 'carimbo', car ? 'Parar o carimbo' : 'Carimbo', `aria-pressed="${car}" title="Carimbo: ${toqueAgora() ? 'toque no mapa' : 'Alt+clique no mapa'} repete este token"`, '')}${botao('m1-aproxima', 'aproxima', 'Aproximar', 'title="Aproximar da seleção (Shift+2)" aria-keyshortcuts="Shift+2"', '')}</div></div>`; }
  function orgHtml(S) { const tem = S.some(it => it.o.m1g);
    return `<h4>${svg('grupo')}Organizar ${S.length} itens</h4><div class="vt-row wrap">${botao('m1-agrupa', 'grupo', 'Agrupar', '', '')}${tem ? botao('m1-desagrupa', 'desagrupa', 'Desagrupar', '', '') : ''}${botao('m1-grade', 'grade', 'Alinhar à grade', '', '')}</div>
      <div class="vt-row wrap" role="group" aria-label="Alinhar e espaçar">${botao('m1-alinha', 'alEsq', '', 'data-a="esq"', 'Alinhar à esquerda')}${botao('m1-alinha', 'alCentro', '', 'data-a="centro"', 'Alinhar ao centro')}${botao('m1-alinha', 'alTopo', '', 'data-a="topo"', 'Alinhar pelo topo')}${botao('m1-alinha', 'distH', '', 'data-a="distH"', 'Espaçar igual na horizontal')}${botao('m1-alinha', 'distV', '', 'data-a="distV"', 'Espaçar igual na vertical')}</div>
      <p class="muted sm">Itens agrupados andam juntos: um clique num deles escolhe o grupo.</p>`; }
  function itemHtml(it) { const o = it.o; return `<h4>Girar e alinhar</h4><div class="vt-row wrap">${botao('m1-gira', 'giraE', '15°', 'data-d="-15"', 'Girar 15° para a esquerda (Shift: 45°)')}${botao('m1-gira', 'gira', '15°', 'data-d="15"', 'Girar 15° para a direita (Shift: 45°)')}<span class="m1-val">${o.rot || 0}°</span>
      ${it.k === 'prop' ? botao('m1-esp', 'espH', '', `data-e="h" aria-pressed="${!!o.m1fx}"`, 'Espelhar na horizontal') + botao('m1-esp', 'espV', '', `data-e="v" aria-pressed="${!!o.m1fy}"`, 'Espelhar na vertical') : ''}${botao('m1-grade', 'grade', 'Alinhar à grade', '', '')}</div>`; }
  function ferramenta() { const f = q1('#vt-ferr'); if (!f || f.querySelector('[data-t="laser"]')) return; const L = f.querySelectorAll('.vt-t'), ult = L[L.length - 1];
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vt-t m1-lasert guia-tem' + (VT.tool === 'laser' ? ' on' : ''); b.dataset.act = 'vt-tool'; b.dataset.t = 'laser';
    b.setAttribute('aria-label', 'Laser'); b.title = 'Laser (segure L)'; b.dataset.guiaDica = 'Laser (segure L)'; b.setAttribute('aria-keyshortcuts', 'L'); b.innerHTML = svg('laser') + '<span>Laser</span>';
    if (ult) ult.after(b); else f.prepend(b); }
  function vista() { const bar = q1('.vt-bar'); if (!bar || bar.querySelector('[data-act="m1-inteiro"]')) return; const z = bar.querySelector('[data-act="vt-zoom"][data-z="0.83"]') || bar.querySelector('[data-act="vt-zoom"]:last-of-type'); if (!z) return;
    z.insertAdjacentHTML('afterend', `<button type="button" class="btn ghost sm m1-vista guia-tem" data-act="m1-inteiro" aria-label="Ver o mapa inteiro" title="Ver o mapa inteiro (Shift+1)" data-guia-dica="Ver o mapa inteiro (Shift+1)" aria-keyshortcuts="Shift+1">${svg('inteiro')}</button><button type="button" class="btn ghost sm m1-vista guia-tem" data-act="m1-aproxima" aria-label="Aproximar da seleção" title="Aproximar da seleção (Shift+2)" data-guia-dica="Aproximar da seleção (Shift+2)" aria-keyshortcuts="Shift+2">${svg('aproxima')}</button>`); }
  function monta() { const s = q1('#vt-side'), st = VT.st, vt = q1('#vt'); if (vt && vt.dataset.m1tool !== VT.tool) vt.dataset.m1tool = VT.tool; ferramenta(); vista(); carChip(); registraHv(); if (!s || !st) return; const gm = vtGM();
    s.querySelectorAll('.m1-p').forEach(e => e.remove());
    const t = tokSel(), card = t && [...s.querySelectorAll(':scope > section.vt-card')].find(c => c.querySelector(':scope > h3'));
    if (t && card && dono(t)) { const d = document.createElement('details'); d.className = 'm1-p m1-ap'; d.open = M1.apAberto; d.innerHTML = apHtml(t); const rm = card.querySelector(':scope > details.rev-mais'); rm ? card.insertBefore(d, rm) : card.appendChild(d); d.addEventListener('toggle', () => { M1.apAberto = d.open; }); }
    const S = selecao();
    /* celular: a barra de cima não tem lugar para os botões de enquadrar; eles ficam no topo do painel */
    if (!t) { const al = s.querySelector(':scope > .vt-alca'), h = `<div class="m1-p m1-vistac" role="group" aria-label="Vista"><button type="button" class="btn sm ghost m1-b" data-act="m1-inteiro">${svg('inteiro')}Ver o mapa inteiro</button>${S.length ? `<button type="button" class="btn sm ghost m1-b" data-act="m1-aproxima">${svg('aproxima')}Aproximar da seleção</button>` : ''}</div>`;
      al ? al.insertAdjacentHTML('afterend', h) : s.insertAdjacentHTML('afterbegin', h); }
    if (S.length > 1 && gm) { const sec = document.createElement('section'); sec.className = 'vt-card m1-p m1-org'; sec.setAttribute('aria-label', 'Organizar a seleção'); sec.innerHTML = orgHtml(S);
      const tr = [...document.querySelectorAll('#vt-side > section.vt-card, #sala-opc section.vt-card')].find(c => /^(Transformar|\d+ itens selecionados)$/.test(((c.querySelector(':scope > h4') || {}).textContent || '').trim()) && !c.hidden);
      const al = s.querySelector(':scope > .vt-alca'); if (card) card.before(sec); else if (tr) tr.after(sec); else al ? al.after(sec) : s.prepend(sec); }
    const ss = s.querySelector(':scope > section.sala-sel'); if (ss && gm) { const it = VT.tool === 'texto' ? acha(VT.txtSel) : VT.tool === 'objeto' ? acha(VT.propSel) : null; if (it && it.k !== 'tok') { const dv = document.createElement('div'); dv.className = 'm1-p m1-itm'; dv.innerHTML = itemHtml(it); ss.appendChild(dv); } }
    const cm = s.querySelector('[data-act="vt-cena+"]'); if (cm && gm) { cm.insertAdjacentHTML('afterend', botaoDup()); cm.nextElementSibling.classList.add('m1-p'); } }
  function guardaFoco() { const a = document.activeElement; if (!a || !a.closest || !a.closest('.m1-p')) return null; const d = a.dataset || {};
    if (a.tagName === 'SUMMARY') return '.m1-ap > summary'; if (d.m1) return `[data-m1="${d.m1}"]`; if (!d.act) return null;
    return `[data-act="${d.act}"]` + ['v', 'd', 'e', 'a'].filter(k => d[k] != null).map(k => `[data-${k}="${CSS.escape(d[k])}"]`).join(''); }
  fmExt.envolve('vtPainel', 'vtt-mais1:painel', _painel => function () { const f = guardaFoco(); const r = _painel.apply(this, arguments); try { monta(); } finally { if (f) { const el = q1('.m1-p ' + f) || q1('.m1-p' + f); if (el && document.activeElement !== el) el.focus({ preventScroll: true }); } } return r; });
  document.addEventListener('change', ev => { const el = ev.target; if (!el || !el.dataset || !el.dataset.m1 || !el.closest('.m1-p')) return; semMascara(); const k = el.dataset.m1, v = el.type === 'checkbox' ? el.checked : el.value;
    if (k === 'condmarc') { if (vtGM()) vtOp({ t: 'cfg', set: { m1condMarc: !!v } }); return; }
    const t = tokSel(); if (!t || !dono(t)) return;
    if (k.startsWith('nome-')) { const nm = Object.assign({}, t.m1nome || {}); nm[k.slice(5)] = v; set([[t.id, { m1nome: nm }]]); }
    else if (k === 'barra') set([[t.id, { m1barra: v || null }]]); });
  [['mapa', 'AFTER.mapa'], ['vtt', 'AFTER.vtt']].forEach(([k]) => { if (typeof AFTER[k] !== 'function') return; const f = AFTER[k]; AFTER[k] = function () { const r = f.apply(this, arguments); try { monta(); } catch (e) { fmLog('vtt-mais1.js:400', e); } if (r && r.then) r.then(() => { try { monta(); } catch (e) { fmLog('vtt-mais1.js:400', e); } }, () => { }); return r; }; });
  fmExt.envolve('vtMonta', 'vtt-mais1:monta', _monta => function () { const ch = (VT.sid || '') + '|' + (VT.id || ''); if (ch !== M1.chave) { M1.chave = ch; M1.giro = null; M1.dist = null; M1.laser.meu = null; M1.carimbo = null; } const r = _monta.apply(this, arguments); try { monta(); } catch (e) { fmLog('vtt-mais1.js:401', e); } return r; });
  const _tool = A['vt-tool']; A['vt-tool'] = function (el) { const r = _tool.apply(this, arguments); const vt = q1('#vt'); if (vt) vt.dataset.m1tool = VT.tool; if (VT.tool === 'laser') { vtHint(toqueAgora() ? 'Laser: arraste o dedo no mapa. Todos veem o rastro.' : 'Laser: arraste no mapa (ou segure L). Todos veem o rastro.'); clearTimeout(M1.hintT); M1.hintT = setTimeout(() => vtHint(''), 2600); } return r; };

  /* ---------- menu do item: hvAcoes (vtt-hover.js) se houver; senão, o menu de contexto do vtt-sala.js ---------- */
  function extrasMenu(k, o) { const it = { k, o }, L = []; if (!pode(it, false)) return L; const mexe = pode(it, true), gm = vtGM();
    if (mexe) L.push(['m1-gira', svg('gira') + 'Girar 15°', 'Shift: 45°. A alça acima do item gira livre']);
    if (k !== 'txt' && mexe) L.push(['m1-esph', svg('espH') + 'Espelhar na horizontal', ''], ['m1-espv', svg('espV') + 'Espelhar na vertical', '']);
    if (mexe) L.push(['m1-grade', svg('grade') + 'Alinhar à grade', 'Centraliza na casa']);
    if (gm) { const S = selecao(); if (S.length > 1 && S.some(x => x.o.id === o.id)) L.push(['m1-agrupa', svg('grupo') + 'Agrupar', 'Os itens passam a andar juntos']); if (o.m1g) L.push(['m1-desagrupa', svg('desagrupa') + 'Desagrupar', '']); }
    if (k === 'tok') { L.push(['m1-carimbo', svg('carimbo') + (M1.carimbo && M1.carimbo.de === o.id ? 'Parar o carimbo' : 'Carimbo'), (toqueAgora() ? 'Toque' : 'Alt+clique') + ' no mapa repete este token']); L.push(['m1-ap', svg('marcador') + 'Nome, barra e marcadores', 'Abre a aparência no painel']); }
    return L; }
  function faz(a, id) { const el = { dataset: { id } };
    if (a === 'm1-gira') { el.dataset.d = '15'; A['m1-gira'](el); } else if (a === 'm1-esph' || a === 'm1-espv') { el.dataset.e = a === 'm1-espv' ? 'v' : 'h'; A['m1-esp'](el); }
    else if (A[a]) A[a](el); vtDesenha(); }
  if (typeof salaMenuItens === 'function') { const _itens = salaMenuItens; salaMenuItens = function (k, o) { const L = _itens.apply(this, arguments); if (M1.hv || !Array.isArray(L) || !o) return L;
    try { const ex = extrasMenu(k, o), i = L.findIndex(x => x[0] === 'mais'); L.splice(i < 0 ? L.length : i, 0, ...ex); } catch (e) { fmLog('vtt-mais1.js:416', e); } return L; }; }
  if (typeof salaFaz === 'function') { const _faz = salaFaz; salaFaz = function (acao, k, id) { if (typeof acao === 'string' && acao.startsWith('m1-')) return faz(acao, id); return _faz.apply(this, arguments); }; }
  const hvItem = (a, b) => { if (a && a.o && a.k) return a; if (typeof a === 'string' && b) return typeof b === 'string' ? acha(b) : acha(b.id); if (a && a.id) return acha(a.id); return selecao()[0] || null; };
  /* hvAcoes: o id 'espelha' ocupa a linha Espelhar do menu do vtt-hover.js; Girar fica com o grupo ±15° de lá (a alça e o Shift são daqui) */
  function registraHv() { const H = window.hvAcoes; if (M1.hv || !H || typeof H.registra !== 'function') return M1.hv;
    const defs = [['espelha', 'm1-esph', 'Espelhar na horizontal', 'espH', ['tok', 'prop']], ['m1-espv', 'm1-espv', 'Espelhar na vertical', 'espV', ['tok', 'prop']],
      ['m1-grade', 'm1-grade', 'Alinhar à grade', 'grade', ['tok', 'prop', 'txt']], ['m1-agrupa', 'm1-agrupa', 'Agrupar', 'grupo', ['tok', 'prop', 'txt']], ['m1-desagrupa', 'm1-desagrupa', 'Desagrupar', 'desagrupa', ['tok', 'prop', 'txt']],
      ['m1-carimbo', 'm1-carimbo', o => M1.carimbo && o && M1.carimbo.de === o.id ? 'Parar o carimbo' : 'Carimbo', 'carimbo', ['tok']], ['m1-ap', 'm1-ap', 'Nome, barra e marcadores', 'marcador', ['tok']]];
    const dicas = { 'm1-esph': 'Vira a imagem como num espelho', 'm1-grade': 'Centraliza na casa', 'm1-agrupa': 'Os itens escolhidos passam a andar juntos', 'm1-carimbo': (toqueAgora() ? 'Toque' : 'Alt+clique') + ' no mapa repete este token', 'm1-ap': 'Abre a aparência no painel' };
    let n = 0; defs.forEach(([id, acao, rotulo, ico, tipos]) => { try { H.registra(tipos, { id, rotulo, icone: svg(ico).replace(' m1-ico', ''), dica: dicas[acao] || '', fn: o => { if (o && o.id) faz(acao, o.id); },
      quando: (o, k) => !!o && extrasMenu(k === 'mapa' || k === 'bg' ? 'prop' : k, o).some(x => x[0] === acao) }); n++; } catch (e) { fmLog('vtt-mais1.js:426', e); } });
    M1.hv = n > 0; return M1.hv; }
  registraHv(); document.addEventListener('DOMContentLoaded', registraHv); setTimeout(registraHv, 0);

  /* ---------- ajuda: Novidades ---------- */
  const _ajuda = A['vt-ajuda']; A['vt-ajuda'] = function () { const r = _ajuda.apply(this, arguments); try { novidades(); } catch (e) { fmLog('vtt-mais1.js:431', e); } return r; };
  function novidades() { const box = q1('#modal .vt-ajuda'); if (!box || box.querySelector('[data-m1nov]')) return; const tq = toqueAgora(), cl = tq ? 'Toque' : 'Clique';
    const L = [
      `<b>Girar:</b> arraste a bolinha acima do item escolhido (Shift encaixa de 45 em 45°) ou use Girar 15° no menu do item.`,
      `<b>Espelhar:</b> no menu do item ou em Aparência no mapa, vire a imagem ou o token na horizontal e na vertical.`,
      `<b>Duplicar esta cena:</b> no painel, em Mapa › Cenas, copia a cena inteira com tokens, objetos e névoa.`,
      `<b>Marcadores:</b> ícones e argolas coloridas no token (cartão do token › Aparência no mapa). O mestre pode ligá-los às condições.`,
      `<b>Laser:</b> ferramenta Laser na barra ${tq ? '(arraste o dedo)' : 'ou segure <kbd>L</kbd> e mova o mouse'}. O rastro some sozinho e, ao vivo, todos veem.`,
      `<b>Agrupar:</b> escolha vários itens (Shift+${cl.toLowerCase()}) e use Agrupar. Um ${cl.toLowerCase()} num deles escolhe o grupo e ele anda junto.`,
      `<b>Carimbo:</b> no menu do token, ligue o Carimbo; ${tq ? 'cada toque' : 'cada Alt+clique'} no mapa põe uma cópia. <kbd>Esc</kbd> desliga.`,
      `<b>Alinhar à grade:</b> centraliza o item ou a seleção na casa (menu do item ou cartão Organizar).`,
      `<b>Alinhar e espaçar:</b> com vários itens escolhidos, o cartão Organizar alinha à esquerda, ao centro ou pelo topo e espaça igual.`,
      `<b>Placa de nome:</b> mostre ou esconda o nome do token, acima ou abaixo, e escolha quem vê.`,
      `<b>Barra de PV:</b> troque o anel por uma barra para todos, só para o mestre ou escondida; a cor muda com a vida.`,
      `<b>Distância:</b> com um token escolhido, ${tq ? 'toque' : 'passe o mouse'} em outro para ver a distância em casas e em metros.`,
      `<b>Enquadrar:</b> <kbd>Shift</kbd>+<kbd>1</kbd> mostra o mapa inteiro e <kbd>Shift</kbd>+<kbd>2</kbd> aproxima da seleção (botões ao lado do zoom).`];
    /* uma seção só: se outro arquivo já abriu "Novidades", as linhas entram nela */
    const h = [...box.querySelectorAll('h4')].find(x => /Novidades/.test(x.textContent)), ul = h && h.nextElementSibling && h.nextElementSibling.tagName === 'UL' ? h.nextElementSibling : null, li = L.map((x, i) => `<li data-m1nov="${i + 1}">${x}</li>`).join('');
    if (ul) ul.insertAdjacentHTML('beforeend', li); else box.insertAdjacentHTML('beforeend', `<h4 class="m1-novh">${svg('novidade')}Novidades</h4><ul data-novidades="m1">${li}</ul>`); }

  /* para os testes: a alça de giro na tela, a seleção e os marcadores que o token mostra */
  Object.assign(M1, { alca: alcaGiro, selecao, marcas });

  /* ---------- estilo ---------- */
  (function () { if (document.getElementById('m1-css')) return; const s = document.createElement('style'); s.id = 'm1-css'; s.textContent = `
#vt-cv.m1-giro{cursor:grab}#vt-cv.m1-girando{cursor:grabbing}.vt[data-m1tool=laser] #vt-cv{cursor:crosshair}
.m1-ap{margin-top:.6rem;border-top:1px solid color-mix(in srgb,var(--ds-mesa-branco) 12%,transparent);padding-top:.3rem}
.m1-ap>summary{cursor:pointer;display:flex;flex-direction:column;justify-content:center;gap:.1rem;min-height:44px;list-style:none;border-radius:8px}
.m1-ap>summary::-webkit-details-marker{display:none}
.m1-ap>summary:focus-visible{outline:2px solid var(--ds-mesa-foco);outline-offset:2px}
.m1-sum{display:flex;align-items:center;gap:.35rem;font-weight:700}
.m1-apc h4,.m1-org h4,.m1-itm h4{margin:.7rem 0 .35rem;font-size:.86rem;display:flex;align-items:center;gap:.3rem}
.m1-ico{vertical-align:-4px;margin-right:.3rem;flex:none}
.m1-so .m1-ico{margin-right:0}
.m1-val{align-self:center;min-width:2.6rem;text-align:center;font-variant-numeric:tabular-nums}
.m1-mks{display:grid;grid-template-columns:repeat(auto-fill,minmax(7.4rem,1fr));gap:.3rem}
.m1-mk{display:flex;align-items:center;gap:.35rem;min-height:38px;padding:.25rem .45rem;border-radius:8px;border:1px solid color-mix(in srgb,var(--ds-mesa-branco) 22%,transparent);background:transparent;color:inherit;font:inherit;font-size:.84rem;cursor:pointer;text-align:left}
.m1-mk:hover{background:color-mix(in srgb,var(--ds-mesa-branco) 6%,transparent)}
.m1-mk[aria-pressed=true]{background:color-mix(in srgb,var(--ds-mesa-pe) 18%,transparent);border-color:var(--ds-mesa-pe)}
.m1-mk:focus-visible,.m1-arg:focus-visible{outline:2px solid var(--ds-mesa-foco);outline-offset:2px}
.m1-mki{flex:none}
.m1-args{display:flex;gap:.35rem;flex-wrap:wrap;margin-top:.45rem}
.m1-arg{width:38px;height:38px;border-radius:50%;border:1px solid color-mix(in srgb,var(--ds-mesa-branco) 25%,transparent);background:transparent;display:grid;place-items:center;cursor:pointer;padding:0}
.m1-arg i{width:20px;height:20px;border-radius:50%;border:4px solid;display:block}
.m1-arg[aria-pressed=true]{background:color-mix(in srgb,var(--ds-mesa-pe) 18%,transparent);border-color:var(--ds-mesa-pe)}
.m1-b[aria-pressed=true]{background:color-mix(in srgb,var(--ds-mesa-pe) 18%,transparent);border-color:var(--ds-mesa-pe)}
.m1-car{position:absolute;left:50%;top:56px;transform:translateX(-50%);z-index:30;display:flex;align-items:center;gap:.6rem;background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);border:1px solid var(--ds-mesa-pe);border-radius:999px;padding:.3rem .35rem .3rem .9rem;font-size:.88rem;max-width:calc(100% - 24px);box-shadow:0 6px 20px color-mix(in srgb,var(--ds-mesa-preto) 40%,transparent)}
.m1-car .m1-ico{color:var(--ds-mesa-pe)}
.m1-car button{min-height:36px;border-radius:999px;border:0;background:var(--ds-mesa-pe);color:var(--ds-mesa-bg);font-weight:700;padding:0 .9rem;cursor:pointer;font:inherit;font-weight:700}
.m1-car button:focus-visible{outline:2px solid var(--ds-mesa-branco);outline-offset:2px}
.m1-novh{display:flex;align-items:center;gap:.35rem}
.m1-vista .m1-ico{margin:0}
@media (hover:none){.m1-esc{display:none}}
.m1-vistac{display:none;gap:.4rem;flex-wrap:wrap;margin:.2rem 0 .6rem}
@media (max-width:760px){.vt-bar .m1-vista{display:none!important}.m1-vistac{display:flex}}
@media (pointer:coarse){.m1-p .btn,.m1-mk,.m1-car button,.m1-vista{min-height:44px;min-width:44px}.m1-arg{width:44px;height:44px}}`; document.head.appendChild(s); })();
})();

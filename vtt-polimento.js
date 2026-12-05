/* vtt-polimento.js: rodada 5, Agente M3 (desempenho e olhar de quem nunca viu a mesa).
   Só estende por embrulho; nenhum data-act, data-vt, id ou função existente é renomeado. Prefixo das funções: pol*.
   1. Desempenho: devicePixelRatio limitado a 2 em tela de toque; durante gestos lentos (arrastar token, mover a vista,
      pinça, roda do mouse) a mesa desenha em resolução menor, escolhida pelo tempo medido de cada quadro; visão e luz
      só são recalculadas quando o token, o raio ou as paredes mudam.
   2. Polimento: resultado de toda rolagem aparece na tela (e é lido pelo leitor de tela); avisos sem "(s)"; Esc cancela
      o alvo do ataque; bandejas do Dock com "Enviar imagem"; nomes nos chips; botão Dados nunca sobe para a barra de cima. */

const POL = { real: null, toque: matchMedia('(pointer: coarse)'), gesto: false, dG: 0, ptr: new Set(), roda: 0, kRep: 0, kG: {}, tipo: 'vista', lentos: 0, vis: new Map(), resT: 0, ultLog: 0 };

/* ---------- 1. resolução do desenho ---------- */
/* devicePixelRatio passa por aqui: no máximo 2 em tela de toque (3x no celular é 2,25 vezes mais pixels sem ganho visível
   num mapa), e o valor reduzido durante um gesto lento. Todo o vtt.js lê devicePixelRatio para medir o canvas, então
   basta trocar o valor e redimensionar o canvas no mesmo instante para tudo continuar coerente. */
(function () { let o = window, d = null; while (o && !(d = Object.getOwnPropertyDescriptor(o, 'devicePixelRatio'))) o = Object.getPrototypeOf(o);
  if (!d || !d.get || d.configurable === false) return; const g = d.get; POL.real = () => +g.call(window) || 1;
  try { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, enumerable: true, get: () => polDpr() }); } catch (e) { POL.real = null; } })();
function polDpr() { const r = POL.real ? POL.real() : 1; let d = POL.toque.matches ? Math.min(2, r) : r; if (POL.gesto && POL.dG) d = Math.min(d, POL.dG); return d; }
/* deixa o canvas com o tamanho que o devicePixelRatio de agora pede (o mesmo cálculo do fit() do vtt.js) */
/* tamanho CSS do canvas: o fit() do vtt.js grava em style.width/height; ler dali não força o navegador a refazer o layout */
function polTamCss(cv) { const w = parseFloat(cv.style.width), h = parseFloat(cv.style.height); if (w > 0 && h > 0) return { width: w, height: h }; return cv.parentElement.getBoundingClientRect(); }
function polAjustaCanvas() { const cv = VT.cv; if (!cv || !cv.parentElement || !cv.isConnected) return false; const r = polTamCss(cv), d = devicePixelRatio;
  const w = Math.max(1, Math.floor(r.width * d)), h = Math.max(1, Math.floor(r.height * d)); if (cv.width === w && cv.height === h) return false; cv.width = w; cv.height = h; return true; }
/* resolução do gesto: a que cabe em ~15 ms por quadro (folga para o que não depende de pixels), pelo custo medido (ms por megapixel) daquele tipo de gesto
   (mover a vista refaz mapa, grade e névoa; arrastar token não); nunca abaixo de 0,75 */
function polD0() { return POL.real ? (POL.toque.matches ? Math.min(2, POL.real()) : POL.real()) : 1; }
function polDPara(k) { const cv = VT.cv, d0 = polD0(); if (!cv || !k) return d0; const r = polTamCss(cv), mp = r.width * r.height / 1e6; if (!mp) return d0;
  return Math.max(0.75, Math.min(d0, Math.floor(Math.sqrt(15 / (k * mp)) * 4) / 4)); }
function polTipoGesto() { return VT.drag && /^(tok|prop|grupo)$/.test(VT.drag.k) ? 'obj' : 'vista'; }
function polGestoIni() { if (POL.gesto || !POL.real || !VT.cv) return; const tipo = polTipoGesto(), k = POL.kG[tipo] || POL.kRep * (tipo === 'obj' ? 1.5 : 3), d0 = devicePixelRatio, d = polDPara(k);
  POL.tipo = tipo; if (d >= d0 - 0.01) return; POL.gesto = true; POL.dG = d; POL.lentos = 0; if (polAjustaCanvas()) vtDesenha(); }
function polGestoFim() { if (!POL.gesto) return; POL.gesto = false; POL.dG = 0; if (polAjustaCanvas()) vtDesenha(); }
/* F8: num gesto de vista em que o zoom mudou desde o último desenho (pinça, roda), a base do vtPinta vai direto para a tela */
VT.baseDireta = z => POL.gesto && POL.tipo === 'vista' && VT.baseZ !== undefined && VT.baseZ !== z;
/* mede o custo de cada quadro; se um gesto ainda passar de 33 ms duas vezes seguidas, desce direto para a resolução que cabe */
fmExt.envolve('vtPinta', 'vtt-polimento:polPinta', _polPinta => function () { if (VT.cv && POL.real) polAjustaCanvas(); const t0 = performance.now(); let r; POL.pintando = true; try { r = _polPinta.apply(this, arguments); } finally { POL.pintando = false; POL.pkW = null; } const ms = performance.now() - t0, cv = VT.cv;
  if (cv && cv.width && VT.st) { const r2 = polTamCss(cv), mp = r2.width * r2.height * Math.pow(cv.width / (r2.width || 1), 2) / 1e6, k = ms / (mp || 1);
    if (POL.gesto || (VT.drag && /^(pan|tok|prop|grupo)$/.test(VT.drag.k)) || POL.ptr.size >= 2) { const t = POL.gesto ? POL.tipo : polTipoGesto(); POL.kG[t] = POL.kG[t] ? POL.kG[t] * 0.6 + k * 0.4 : k;
      /* F8: ao mover a vista ou na pinça, um quadro acima de 40 ms já desce a resolução (antes eram sempre dois seguidos acima de 33 ms) */
      if (POL.gesto && ms > 33) { if ((++POL.lentos >= 2 || (ms > 40 && POL.tipo === 'vista')) && POL.dG > 0.75) { POL.dG = Math.min(POL.dG - 0.25, polDPara(k)); POL.lentos = 0; if (polAjustaCanvas()) vtDesenha(); } } else POL.lentos = 0; }
    else POL.kRep = POL.kRep ? POL.kRep * 0.8 + k * 0.2 : k; }
  return r; });
/* gestos no mapa: um dedo arrastando token/vista/objeto, dois dedos (pinça) ou roda do mouse */
document.addEventListener('pointerdown', ev => { if (ev.target && ev.target.id === 'vt-cv') POL.ptr.add(ev.pointerId); }, true);
document.addEventListener('pointermove', ev => { if (!POL.ptr.has(ev.pointerId) || POL.gesto) return; if (POL.ptr.size >= 2 || (VT.drag && /^(pan|tok|prop|grupo)$/.test(VT.drag.k))) polGestoIni(); }, true);
['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, ev => { if (!POL.ptr.delete(ev.pointerId)) return; if (!POL.ptr.size) setTimeout(() => { if (!POL.ptr.size) polGestoFim(); }, 0); }, true));
document.addEventListener('wheel', ev => { if (!ev.target || ev.target.id !== 'vt-cv') return; polGestoIni(); clearTimeout(POL.roda); POL.roda = setTimeout(polGestoFim, 200); }, { capture: true, passive: true });
addEventListener('hashchange', () => { POL.ptr.clear(); POL.gesto = false; POL.dG = 0; });

/* ---------- luz em resolução menor ----------
   A escuridão com as luzes é um degradê macio: era a camada mais cara (mais de 80% do quadro em tela 2x). Ela passa a ser
   pintada numa tela menor (no máximo 1 pixel por pixel CSS; metade disso durante gestos) e ampliada ao juntar no mapa.
   O código da luz no vtt.js não muda: a tela menor converte as coordenadas sozinha (setTransform escalado) e o
   drawImage(luz, 0, 0) do mapa a estica para o tamanho inteiro. */
function polLuzEscala() { const d = devicePixelRatio || 1; return Math.min(1, 1 / d) * (POL.gesto ? 0.5 : 1); }
const _polOff = vtOff; vtOff = function (k, cv) { if (k !== 'luz' || !cv) return _polOff.apply(this, arguments); const s = polLuzEscala();
  let o = VT.off_luzP; if (!o) { o = VT.off_luzP = document.createElement('canvas'); const x = o.getContext('2d'), st = x.setTransform;
    x.setTransform = function (a, b, c, d, e, f) { if (typeof a !== 'number') return st.apply(this, arguments); const q = o.__polS || 1; return st.call(this, a * q, b * q, c * q, d * q, e * q, f * q); }; }
  const w = Math.max(1, Math.round(cv.width * s)), h = Math.max(1, Math.round(cv.height * s)); if (o.width !== w || o.height !== h) { o.width = w; o.height = h; }
  o.__polS = w / cv.width; o.__polW = cv.width; o.__polH = cv.height; polPatchCx(VT.cx); return o; };
function polPatchCx(c) { if (!c || c.__polDI) return; const di = c.drawImage; c.__polDI = di;
  c.drawImage = function (img, x, y) { if (img && img === VT.off_luzP && arguments.length === 3 && img.__polS !== 1) return di.call(this, img, x, y, img.__polW, img.__polH); return di.apply(this, arguments); }; }

/* ---------- visão e luz: só recalcula quando algo muda ---------- */
function polChaveParedes(W) { W = W || [];
  /* F8: dentro de um mesmo desenho as paredes não mudam; a chave de cada token e luz reaproveita a da lista igual anterior */
  const P = POL.pkW; if (POL.pintando && P && P.length === W.length && W.every((w, i) => w === P[i])) return POL.pkS;
  let s = ''; for (const w of W) s += w.a[0] + ',' + w.a[1] + ',' + w.a[2] + ',' + w.a[3] + ';'; if (POL.pintando) { POL.pkW = W.slice(); POL.pkS = s; } return s; }
function polMemo(chave, faz) { const M = POL.vis; if (M.has(chave)) return M.get(chave); const v = faz(); if (M.size > 400) M.clear(); M.set(chave, v); return v; }
const _polVisao = vtVisao; vtVisao = function (x, y, R, W) { if (!W || !W.length) return _polVisao.apply(this, arguments); return polMemo(`v|${x}|${y}|${R}|${polChaveParedes(W)}`, () => _polVisao(x, y, R, W)); };
const _polVisaoTok = vtVisaoTok; vtVisaoTok = function (t, R, W) { if (!t) return _polVisaoTok.apply(this, arguments); return polMemo(`t|${t.x}|${t.y}|${R}|${+t.cone || 0}|${t.rot || 0}|${polChaveParedes(W)}`, () => _polVisaoTok(t, R, W)); };

/* ---------- 2. retorno visível de cada ação ---------- */
/* avisos sem "(s)" e "(ns)": polPlural e o embrulho do toast foram para o vtt-carga.js (F8: valem em todas as telas) */

/* resultado de rolagens, ataques e testes: cartão no mapa por alguns segundos (antes ia só para o registro, sem nada na tela) */
function polResEl() { let e = document.getElementById('pol-res'); if (!e) { document.body.insertAdjacentHTML('beforeend', '<div id="pol-res" class="pol-res" role="status" aria-live="polite" aria-atomic="true" hidden></div>'); e = document.getElementById('pol-res'); } return e; }
function polResMostra(L) { const e = polResEl(); if (!document.getElementById('vt') || !L) return; const txt = String(L.txt || ''), tot = [...txt.matchAll(/=\s*(-?\d+)/g)].map(m => m[1]), k = /^(hit|miss|crit|fail)$/.test(L.k) ? L.k : '';
  const rot = { hit: 'Acertou', miss: 'Errou', crit: 'Crítico', fail: 'Falha crítica' }[k] || 'Resultado';
  e.className = 'pol-res' + (k ? ' pol-' + k : ''); e.innerHTML = `${tot.length ? `<b class="pol-res-n" aria-hidden="true">${esc(tot[tot.length - 1])}</b>` : ''}<span class="pol-res-t"><span class="pol-res-k">${rot}</span>${esc(txt)}</span><button type="button" class="pol-res-x" data-act="pol-res-fecha" aria-label="Fechar resultado">×</button>`;
  e.hidden = false; clearTimeout(POL.resT); POL.resT = setTimeout(() => { e.hidden = true; }, 7000); }
A['pol-res-fecha'] = () => { const e = document.getElementById('pol-res'); if (e) e.hidden = true; clearTimeout(POL.resT); };
fmExt.envolve('vtAplica', 'vtt-polimento:polAplica', _polAplica => function (st, op) { const n0 = st && st.log ? st.log.length : 0, u0 = n0 ? st.log[n0 - 1] : null, r = _polAplica.apply(this, arguments);
  if (st && st === VT.st && st.log && st.log.length && st.log[st.log.length - 1] !== u0 && op && op.t !== 'restaura') { const L = st.log[st.log.length - 1]; if (L && (!L.t || Date.now() - L.t < 10000) && /=\s*-?\d+|acerto|erro/.test(L.txt || '')) polResMostra(L); }
  return r; });
addEventListener('hashchange', () => { const e = document.getElementById('pol-res'); if (e) e.hidden = true; });

/* ataque: Esc cancela a escolha do alvo; no computador o aviso fala em clicar */
document.addEventListener('keydown', ev => { if (ev.key !== 'Escape' || !VT.alvo || document.querySelector('#modal.on')) return; VT.alvo = null; vtHint(''); vtDesenha(); toast('Ataque cancelado.'); }, true);
const _polAtk = A['vt-atk']; A['vt-atk'] = function (el) { const r = _polAtk.apply(this, arguments); if (VT.alvo && matchMedia('(hover: hover) and (pointer: fine)').matches) vtHint(`Clique no alvo de ${VT.alvo.atk.n}. Esc ou clique no vazio cancela.`); return r; };
/* abrir menu, configurações ou outra bandeja enquanto escolhe o alvo também cancela (o aviso não fica preso na tela) */
['vt-menu', 'cfg-abrir', 'vt-dock'].forEach(k => { const f = A[k]; if (typeof f !== 'function') return; A[k] = function () { if (VT.alvo) { VT.alvo = null; vtHint(''); vtDesenha(); } return f.apply(this, arguments); }; });

/* ---------- 3. rótulos que dizem o que fazem ---------- */
/* bandejas do Dock: "+" vira "Enviar imagem"; bandeja vazia ganha o botão grande; "Gerenciar" diz o quê */
async function polTray() { const t = document.getElementById('vt-tray'); if (!t) return; const add = t.querySelector('.vt-trayadd');
  if (add && !add.querySelector('.pol-add')) { add.classList.add('pol-trayadd'); add.setAttribute('aria-label', 'Enviar imagem do computador'); add.title = 'Enviar imagem do computador'; [...add.childNodes].forEach(n => { if (n.nodeType === 3) n.remove(); }); add.insertAdjacentHTML('afterbegin', '<span class="pol-add" aria-hidden="true">+</span><span class="pol-add-t">Enviar imagem</span>'); }
  const ger = t.querySelector('header [data-act="vt-bib"]'); if (ger && !ger.dataset.polOk) { ger.dataset.polOk = '1'; ger.title = 'Abrir a biblioteca para renomear, apagar e organizar'; }
  const vazio = t.querySelector('.vt-trayl > p.muted'); if (vazio && add && !t.querySelector('.pol-trayvazio')) { vazio.insertAdjacentHTML('afterend', '<button type="button" class="btn sm pol-trayvazio" data-act="pol-trayenvia">Enviar imagem do computador</button>'); } }
A['pol-trayenvia'] = () => { const i = document.querySelector('#vt-tray .vt-trayadd input[type=file]'); if (i) i.click(); };
const _polAbreTray = vtAbreTray; vtAbreTray = async function () { const r = await _polAbreTray.apply(this, arguments); polTray(); return r; };

/* chips: escala diz que é por quadrado; coleção diz que é da biblioteca */
const _polChips = vtChips; vtChips = function () { const r = _polChips.apply(this, arguments); polChipsTxt(); polDockRot(); if (!POL.dockRaf) POL.dockRaf = requestAnimationFrame(() => { POL.dockRaf = 0; polDockFim(); }); return r; };
/* nomes no Dock só quando cabem sem cobrir os chips dos cantos (o painel aberto estreita o mapa) */
function polDockRot() { const d = document.querySelector('.vt-dock'), stg = document.getElementById('vt-stage'); if (!d || !stg) return; const cel = matchMedia('(max-width:760px)').matches, w = stg.getBoundingClientRect().width;
  d.classList.toggle('pol-rot', cel || w >= 1220); if (!POL.roStg || POL.roStgEl !== stg) { if (POL.roStg) POL.roStg.disconnect(); POL.roStgEl = stg; POL.roStg = new ResizeObserver(() => { polDockRot(); polDockFim(); }); POL.roStg.observe(stg); } }
/* Dock que rola no celular: a borda esmaecida some quando já se chegou ao fim (ou quando cabe tudo) */
function polDockFim() { const d = document.querySelector('.vt-dock'); if (d) d.classList.toggle('pol-fim', d.scrollLeft + d.clientWidth >= d.scrollWidth - 2); }
document.addEventListener('scroll', ev => { if (ev.target && ev.target.classList && ev.target.classList.contains('vt-dock')) polDockFim(); }, true);
addEventListener('resize', () => polDockFim());
function polChipsTxt() { const e = document.querySelector('.vt-chipesc'), c = document.querySelector('.vt-chipcol');
  if (e && VT.st) { const t = [...e.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()), v = `${fmtN(vtEsc())} m`; if (t && !t.textContent.includes('quadrado')) t.textContent = `1 quadrado = ${v}`; e.removeAttribute('aria-label'); e.title = 'Grade e escala: abrir as configurações'; }
  if (c) { const t = [...c.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()), col = (VT.bib && VT.bib.col) || ''; if (t && !/^\s*Biblioteca/.test(t.textContent)) t.textContent = `Biblioteca: ${col || 'todas as coleções'}`; c.removeAttribute('aria-label'); c.title = 'Abrir a biblioteca de imagens'; } }

/* painel do token: o campo diz o que recebe */
fmExt.filtro('vtPainel', 'vtt-polimento:polPainel', function (r) { const v = document.getElementById('vt-pvv'); if (v && v.placeholder === 'Valor') v.placeholder = 'Dano ou cura'; return r; });

/* ---------- 4. botão Dados sempre no mapa ---------- */
/* o cálculo do vtt-config sobe o botão por cima de tudo o que encontra; com a bandeja e a barra de ferramentas no caminho
   ele ia parar na barra de cima, cobrindo a Ajuda. Se sair da área do mapa, fica à esquerda da barra de ferramentas,
   logo acima do Dock, e a janelinha abre a partir dali. */
if (typeof cfgPosDados === 'function') { const _polPosDados = cfgPosDados; cfgPosDados = function () { const r = _polPosDados.apply(this, arguments); polPosDados(); return r; }; }
function polPosDados() { const stg = document.getElementById('vt-stage'), b = document.getElementById('cfg-dadosb'), p = document.getElementById('cfg-dados'); if (!stg || !b || !b.offsetWidth) return;
  const S = stg.getBoundingClientRect(), B = b.getBoundingClientRect(); if (B.top >= S.top + 6 && B.bottom <= S.bottom) return;
  const mg = 8, fe = document.querySelector('.vt-ferr'), F = fe && fe.offsetWidth ? fe.getBoundingClientRect() : null;
  const topo = ['.vt-dock', '#vt-tray'].map(s => document.querySelector(s)).filter(x => x && x.offsetWidth).map(x => x.getBoundingClientRect().top), cima = topo.length ? Math.min(...topo) : S.bottom - 48;
  const right = F ? Math.round(S.right - F.left + mg) : 14, bottom = Math.round(S.bottom - cima + mg);
  b.style.right = right + 'px'; b.style.bottom = bottom + 'px';
  if (p) { p.style.bottom = (bottom + b.offsetHeight + mg) + 'px'; p.style.right = right + 'px'; p.style.left = matchMedia('(max-width:760px)').matches ? mg + 'px' : ''; p.style.maxHeight = Math.max(160, S.height - bottom - b.offsetHeight - 3 * mg) + 'px'; } }
/* "Colocar token" e abrir o painel fecham a janelinha de Dados (ela não pode ficar por cima da ficha do token) */
const _polAddFecha = A['vt-add']; A['vt-add'] = function () { if (typeof cfgDados === 'function' && CFG.pop) cfgDados(false); return _polAddFecha.apply(this, arguments); };
const _polPainelFecha = A['vt-painel']; A['vt-painel'] = function () { if (typeof cfgDados === 'function' && CFG.pop) cfgDados(false); return _polPainelFecha.apply(this, arguments); };
new MutationObserver(() => { const s = document.getElementById('vt-side'); if (s && s.classList.contains('on') && typeof CFG !== 'undefined' && CFG.pop && matchMedia('(max-width:760px)').matches) cfgDados(false); }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });

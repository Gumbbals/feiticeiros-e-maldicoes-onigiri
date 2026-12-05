/* vtt-pend.js: rodada 6, Agente R6-B (pendências).
   Só estende por embrulho; nenhum data-act, data-vt, id ou função existente é renomeado. Prefixo das funções: pend*.
   1. "Colocar token" sai da janelinha de Dados e vai para a bandeja Personagens do Dock (botão "Token avulso").
   2. Botão Dados: um só cálculo de posição, que desvia do Dock, da bandeja, do chip de escala, da barra de ferramentas,
      do painel de camadas e do cartão de opções, e nunca passa do topo do mapa (substitui o remendo do vtt-polimento).
   3. Alça de tamanho do token: fica acima da etiqueta "Nome PV/PVmax", sem cobri-la.
   4. Camada de base em cache: mover a vista reaproveita a imagem guardada (deslocada) e só pinta as bordas descobertas;
      a imagem inteira é refeita quando o gesto acaba (se o deslocamento não caiu em pixel inteiro) ou quando algo muda.
   5. Dicas curtas com "?" para "Travado" e "Só neste aparelho". */

const PEND = { pos: 0, mo: null, moEl: null, base: { buf: null, ex: 0, ey: 0, t: 0, n: 0, sujo: false }, dica: null };

/* ---------- estilos ---------- */
(function () { if (document.getElementById('pend-css')) return; const s = document.createElement('style'); s.id = 'pend-css'; s.textContent = `
#cfg-dados [data-act="vt-add"]{display:none!important}
.vt-tray header .pend-avulso{font-weight:700;color:var(--ds-mesa-aviso);border:1px solid color-mix(in srgb,var(--ds-mesa-aviso) 40%,var(--ds-mesa-sup));border-radius:8px;padding:.2rem .55rem;background:color-mix(in srgb,var(--ds-mesa-aviso) 8%,transparent)}
.vt-tray header .pend-avulso:hover{background:color-mix(in srgb,var(--ds-mesa-aviso) 16%,transparent)}
.pend-q{display:inline-grid;place-items:center;width:24px;height:24px;min-width:24px;padding:0;margin-left:.3rem;border:1px solid var(--ds-mesa-borda);border-radius:50%;background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);font:700 .75rem/1 system-ui,sans-serif;cursor:pointer;vertical-align:middle;position:relative}
.pend-q::after{content:"";position:absolute;inset:-10px}
.pend-q:hover,.pend-q[aria-expanded=true]{background:var(--ds-mesa-pri);border-color:var(--ds-mesa-pri);color:var(--ds-mesa-branco)}
.pend-q:focus-visible{outline:2px solid var(--ds-mesa-aviso);outline-offset:2px}
.pend-trav{display:flex;align-items:center;gap:.35rem;margin:.2rem 0 .5rem;font:600 .8rem system-ui,sans-serif;color:var(--ds-mesa-aviso)}
.pend-trav svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pend-chip{display:inline-flex;align-items:center;gap:.3rem;padding:.15rem .5rem;border:1px solid color-mix(in srgb,var(--ds-mesa-aviso) 40%,var(--ds-mesa-sup));border-radius:999px;background:color-mix(in srgb,var(--ds-mesa-aviso) 8%,transparent)}
.pend-livewrap{display:inline-flex;align-items:center}
.pend-dica{position:fixed;z-index:2147483000;max-width:min(300px,calc(100vw - 16px));padding:.6rem .75rem;border:1px solid var(--ds-mesa-borda);border-radius:10px;background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);font:500 .85rem/1.4 system-ui,sans-serif;box-shadow:0 10px 30px color-mix(in srgb,var(--ds-mesa-preto) 45%,transparent)}
.pend-dica b{display:block;margin-bottom:.15rem;color:var(--ds-mesa-branco)}
@media (max-width:760px){.pend-q{width:28px;height:28px;min-width:28px;font-size:.85rem}.pend-q::after{inset:-8px}}
@media (prefers-reduced-motion:reduce){.pend-q{transition:none}}`; document.head.appendChild(s); })();

const PEND_SVG_TRAVA = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';

/* ---------- 5. dicas com "?" ---------- */
const PEND_DICAS = {
  travado: ['Travado', 'Item que não se move pelo mapa. Para mexer de novo, destrave no menu do item (clique direito ou toque longo).'],
  local: ['Só neste aparelho', 'Este mapa ainda não foi aberto para os jogadores. Abra pelo menu da sala, em Abrir para a mesa.']
};
function pendQ(k) { const [n, t] = PEND_DICAS[k]; return `<button type="button" class="pend-q" data-act="pend-dica" data-k="${k}" aria-label="O que é “${n}”?" aria-expanded="false" title="${esc(t)}">${PEND_SVG_INFO}</button>`; }
/* ícone "i" (informação) para não ficar igual ao "?" da Ajuda do mapa logo ao lado */
var PEND_SVG_INFO = '<svg class="guia-ico pend-i" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.6h.01"/></svg>';
function pendDicaFecha(foca) { const d = PEND.dica; PEND.dica = null; const p = document.getElementById('pend-dica'); if (p) p.remove();
  document.querySelectorAll('.pend-q[aria-expanded=true]').forEach(b => { b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-describedby'); });
  if (foca && d && d.el && d.el.isConnected) d.el.focus({ preventScroll: true }); }
function pendDicaPos() { const d = PEND.dica, p = document.getElementById('pend-dica'); if (!d || !p || !d.el.isConnected) return; const r = d.el.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight, m = 8;
  let x = Math.min(Math.max(m, r.left + r.width / 2 - w / 2), innerWidth - w - m), y = r.bottom + 6; if (y + h > innerHeight - m) y = Math.max(m, r.top - h - 6);
  p.style.left = Math.round(x) + 'px'; p.style.top = Math.round(y) + 'px'; }
function pendDicaAbre(el) { const k = el.dataset.k, D = PEND_DICAS[k]; if (!D) return; pendDicaFecha(false);
  document.body.insertAdjacentHTML('beforeend', `<div class="pend-dica" id="pend-dica" role="tooltip"><b>${esc(D[0])}</b>${esc(D[1])}</div>`);
  PEND.dica = { k, el }; el.setAttribute('aria-expanded', 'true'); el.setAttribute('aria-describedby', 'pend-dica'); pendDicaPos();
  const v = document.getElementById('pend-dica-voz') || (document.body.insertAdjacentHTML('beforeend', '<div id="pend-dica-voz" class="sr-only" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"></div>'), document.getElementById('pend-dica-voz'));
  v.textContent = ''; setTimeout(() => { v.textContent = `${D[0]}: ${D[1]}`; }, 30); }
A['pend-dica'] = el => { if (PEND.dica && PEND.dica.el === el) pendDicaFecha(true); else pendDicaAbre(el); };
document.addEventListener('pointerdown', ev => { if (!PEND.dica) return; const t = ev.target; if (t.closest && (t.closest('#pend-dica') || t.closest('.pend-q'))) return; pendDicaFecha(false); }, true);
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && PEND.dica) { ev.preventDefault(); ev.stopPropagation(); pendDicaFecha(true); } }, true);
addEventListener('resize', () => pendDicaPos()); addEventListener('scroll', () => pendDicaPos(), true);
addEventListener('hashchange', () => pendDicaFecha(false));

/* "Só neste aparelho": a etiqueta ganha title e um "?" ao lado (o vtPinta reescreve o texto, então o "?" fica fora dela) */
function pendLive() { const lv = document.getElementById('vt-live'); if (!lv) return; const loc = !VT.sid, D = PEND_DICAS.local;
  const tt = loc ? `${D[0]}. ${D[1]}` : `${lv.textContent || 'Ao vivo'}: os jogadores veem as mudanças na hora.`; if (lv.title !== tt) lv.title = tt;
  let q = lv.nextElementSibling && lv.nextElementSibling.matches('.pend-q[data-k=local]') ? lv.nextElementSibling : null;
  if (loc && !q) { lv.insertAdjacentHTML('afterend', pendQ('local')); }
  else if (!loc && q) { if (PEND.dica && PEND.dica.el === q) pendDicaFecha(false); q.remove(); } }
/* no menu ☰ a mesma frase ganha o "?" */
const _pendMenu = A['vt-menu']; A['vt-menu'] = function () { const r = _pendMenu.apply(this, arguments);
  const p = [...document.querySelectorAll('#modal p.muted.sm')].find(x => /^Só neste aparelho\.?$/.test(x.textContent.trim())); if (p && !p.querySelector('.pend-q')) { p.title = PEND_DICAS.local[1]; p.insertAdjacentHTML('beforeend', pendQ('local')); }
  return r; };

/* "Travado": selo no cartão do item escolhido e dica nos botões Travar/Destravar */
function pendTravado() { const s = document.getElementById('vt-side'); if (!s || !VT.st) return; s.querySelectorAll('.pend-trav').forEach(n => n.remove());
  s.querySelectorAll('[data-act="vt-trava"],[data-sala="trava"]').forEach(b => { const des = /Destravar/.test(b.textContent); b.title = des ? 'Destravar: o item volta a se mover pelo mapa' : 'Travar: o item deixa de se mover pelo mapa (evita mexer sem querer)'; });
  const ids = [VT.sel, VT.propSel, VT.txtSel, ...(VT.multi || [])].filter((v, i, a) => v && a.indexOf(v) === i), L = ids.map(id => typeof vtAcha === 'function' ? vtAcha(id) : null).filter(Boolean);
  if (!L.some(o => o.trava)) return; const n = L.filter(o => o.trava).length;
  const cards = [...s.querySelectorAll('.vt-card')], alvo = s.querySelector('.sala-sel') || cards.find(c => c.querySelector(':scope > h3')) || cards.find(c => c.querySelector('[data-act="vt-trava"],[data-sala="trava"]')); if (!alvo) return;
  const h = `<p class="pend-trav"><span class="pend-chip" title="${esc(PEND_DICAS.travado[1])}">${PEND_SVG_TRAVA}${L.length > 1 ? `${n} travado${n > 1 ? 's' : ''}` : 'Travado'}</span>${pendQ('travado')}</p>`;
  const tit = alvo.querySelector(':scope > h3, :scope > h4'); tit ? tit.insertAdjacentHTML('afterend', h) : alvo.insertAdjacentHTML('afterbegin', h);
  if (PEND.dica && !PEND.dica.el.isConnected) { const q = s.querySelector('.pend-q[data-k=travado]'); if (q && PEND.dica.k === 'travado') { PEND.dica.el = q; q.setAttribute('aria-expanded', 'true'); q.setAttribute('aria-describedby', 'pend-dica'); pendDicaPos(); } } }
fmExt.filtro('vtPainel', 'vtt-pend:pendPainel', function (r) { try { pendTravado(); pendLive(); } catch (e) { fmLog('vtt-pend.js:78', e); } pendPosAgenda(); return r; });

/* ---------- 1. "Token avulso" na bandeja Personagens ---------- */
const _pendAbreTray = vtAbreTray; vtAbreTray = async function (k) { const r = await _pendAbreTray.apply(this, arguments); pendTrayAvulso(); pendPosAgenda(); return r; };
const _pendFechaTray = vtFechaTray; vtFechaTray = function () { const r = _pendFechaTray.apply(this, arguments); pendPosAgenda(); return r; };
function pendTrayAvulso() { const t = document.getElementById('vt-tray'); if (!t || VT.tray !== 'personagens') return; const hd = t.querySelector('header'); if (!hd || hd.querySelector('.pend-avulso')) return;
  const ref = hd.querySelector('[data-act="vt-bib"]') || hd.querySelector('[data-act="vt-trayfecha"]');
  const h = '<button type="button" class="vt-lnk pend-avulso" data-act="vt-add" title="Escolher uma ficha da lista ou criar um token sem ficha">Token avulso</button>';
  ref ? ref.insertAdjacentHTML('beforebegin', h) : hd.insertAdjacentHTML('beforeend', h); }

/* ---------- 2. posição do botão Dados ---------- */
/* Obstáculos no mapa; o botão vai para o lugar livre mais perto do canto de baixo à direita, dentro do mapa. */
const PEND_OBST = ['#tray', '.vt-dock', '.vt-tray', '.vt-chipesc', '#vt-ferr', '#cam-pnl', '#sala-opc', '#vt-side'];
function pendRet(el) { if (!el || !el.isConnected || el.hidden) return null; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return null; const r = el.getBoundingClientRect(); return r.width && r.height ? r : null; }
const pendCruza = (a, b, m) => a.left < b.right + m && b.left - m < a.right && a.top < b.bottom + m && b.top - m < a.bottom;
function pendPosDados() { const stg = document.getElementById('vt-stage'), b = document.getElementById('cfg-dadosb'), p = document.getElementById('cfg-dados'); if (!stg || !b || !b.offsetWidth) return;
  pendObserva(stg); const S = stg.getBoundingClientRect(), mg = 8, bw = b.offsetWidth, bh = b.offsetHeight, topo = S.top + mg;
  const O = PEND_OBST.map(s => pendRet(document.querySelector(s))).filter(r => r && pendCruza(r, S, 0));
  /* colunas candidatas: canto direito, alinhado ao chip, e à esquerda de cada obstáculo */
  const ch = pendRet(document.querySelector('.vt-chipesc')), xs = [S.right - mg, ch && ch.right, ...O.map(o => o.left - mg)].filter(x => x && x - bw >= S.left + mg && x <= S.right - mg + 0.5).map(Math.round).filter((x, i, a) => a.indexOf(x) === i);
  let melhor = null;
  for (const xr of xs) { let bot = S.bottom - mg, ok = false;
    for (let i = 0; i < 16; i++) { const r = { left: xr - bw, right: xr, top: bot - bh, bottom: bot }; if (r.top < topo) break; const o = O.find(x => pendCruza(r, x, 2)); if (!o) { ok = true; break; } bot = o.top - mg; }
    if (!ok) continue; const custo = (S.bottom - bot) + 0.6 * (S.right - xr); if (!melhor || custo < melhor.custo) melhor = { xr, bot, custo }; }
  if (!melhor) { const F = pendRet(document.getElementById('vt-ferr')), xr = F && F.left - mg - bw >= S.left + mg ? F.left - mg : S.right - mg; melhor = { xr, bot: topo + bh }; }
  const right = Math.round(S.right - melhor.xr), bottom = Math.round(S.bottom - melhor.bot); b.style.right = right + 'px'; b.style.bottom = bottom + 'px';
  if (!p) return; const cel = matchMedia('(max-width:760px)').matches, F = pendRet(document.getElementById('vt-ferr')), Btop = melhor.bot - bh, acima = Btop - S.top - 2 * mg, abaixo = S.bottom - melhor.bot - 2 * mg;
  let pr = right; if (F && !cel) { const pf = Math.round(S.right - F.left + mg); if (S.width - pf - mg >= 270) pr = Math.max(pr, pf); }
  p.style.right = pr + 'px'; p.style.left = cel ? mg + 'px' : '';
  if (acima >= 200 || acima >= abaixo) { p.style.top = ''; p.style.bottom = (bottom + bh + mg) + 'px'; p.style.maxHeight = Math.max(120, acima) + 'px'; }
  else { p.style.bottom = ''; p.style.top = Math.round(melhor.bot - S.top + mg) + 'px'; p.style.maxHeight = Math.max(120, abaixo) + 'px'; } }
function pendPosAgenda() { if (PEND.pos) return; PEND.pos = requestAnimationFrame(() => { PEND.pos = 0; pendPosDados(); }); }
/* bandeja, painel de camadas, cartão de opções e o painel lateral aparecem e somem: reposiciona no quadro seguinte */
function pendObserva(stg) { if (PEND.moEl === stg) return; if (PEND.mo) PEND.mo.disconnect(); PEND.moEl = stg;
  const sel = PEND_OBST.join(',') + ',#vt-side';
  PEND.mo = new MutationObserver(L => { if (L.some(m => m.type === 'childList' ? m.target === stg : m.target.matches && m.target.matches(sel))) pendPosAgenda(); });
  PEND.mo.observe(stg, { childList: true, attributes: true, subtree: true, attributeFilter: ['hidden', 'class'] });
  if (typeof ResizeObserver === 'function') { if (PEND.ro) PEND.ro.disconnect(); PEND.ro = new ResizeObserver(() => pendPosAgenda()); PEND.ro.observe(stg); } }
/* cálculo único: o remendo polPosDados (vtt-polimento) e o cálculo antigo do vtt-config deixam de rodar */
cfgPosDados = function () { pendPosDados(); };

/* ---------- 3. alça de tamanho acima da etiqueta do token ---------- */
const _pendAlca = mapa2Alca; mapa2Alca = function () { const h = _pendAlca.apply(this, arguments); if (!h || !VT.st) return h;
  const t = h.t, g = VT.st.grid.size || 70, r = (t.tam || 1) * g / 2, s = matchMedia('(pointer:coarse)').matches ? 9 : 7, [, ly] = vtTela(t.x, t.y + r + 2);
  /* a etiqueta começa em y + r + 2 (mundo); a alça fica toda acima dela, ainda na borda direita do token */
  const sy = Math.min(h.sy, ly - s - 3); return sy === h.sy ? h : { ...h, sy }; };

/* ---------- 4. camada de base: deslocar em vez de repintar ---------- */
/* O vtPinta do vtt.js guarda mapa, grade e desenhos em VT.baseC.cv com a chave VT.baseC.k ("x|y|z|W|H|d|..."). Quando só
   x/y mudaram, a imagem guardada é copiada deslocada para a outra tela e um recorte (clip) com as faixas descobertas fica
   ativo nela; o vtPinta original então repinta a base, mas só as faixas recebem tinta. O resto da chave é conferido depois:
   se outra coisa também mudou no mesmo quadro, a base é refeita inteira na hora. */
function pendBaseCauda(k) { const i = k.indexOf('|'), j = i < 0 ? -1 : k.indexOf('|', i + 1); return j < 0 ? null : k.slice(j + 1); }
function pendBasePrepara() { const cv = VT.cv, st = VT.st, BC = VT.baseC; if (PEND.base.off || !cv || !st || !BC || !BC.cv || !BC.k || !st.bg) return null;
  if (BC.cv.width !== cv.width || BC.cv.height !== cv.height || BC.des !== st.desenhos || BC.url !== st.bg.url) return null;
  const d = devicePixelRatio || 1, W = cv.width / d, H = cv.height / d, z = VT.view.z, f = BC.k.split('|', 6);
  if (f.length < 6 || f[2] !== String(z) || f[3] !== String(W) || f[4] !== String(H) || f[5] !== String(d)) return null;
  const ox = +f[0], oy = +f[1]; if (ox === VT.view.x && oy === VT.view.y) return null;
  const B = PEND.base, fx = (ox - VT.view.x) * z * d + B.ex, fy = (oy - VT.view.y) * z * d + B.ey, rx = Math.round(fx), ry = Math.round(fy), w = cv.width, h = cv.height;
  if (Math.abs(rx) > w * 0.6 || Math.abs(ry) > h * 0.6) return null;
  let o = B.buf; if (!o || o.width !== w || o.height !== h) o = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const b = o.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, w, h); b.drawImage(BC.cv, rx, ry);
  /* faixas descobertas (com 1 pixel a mais para não deixar costura) */
  const F = [], ax = Math.abs(rx), ay = Math.abs(ry);
  if (rx > 0) F.push([0, 0, rx + 1, h]); else if (rx < 0) F.push([w - ax - 1, 0, ax + 1, h]);
  if (ry > 0) F.push([0, 0, w, ry + 1]); else if (ry < 0) F.push([0, h - ay - 1, w, ay + 1]);
  b.save(); b.beginPath(); F.forEach(f => b.rect(...f)); if (!F.length) b.rect(0, 0, 0, 0); b.clip();
  /* as mesmas faixas no mundo, para pintar só os desenhos que passam por elas */
  const k = 1 / (d * z), mundo = F.map(([x, y, fw, fh]) => [VT.view.x + x * k, VT.view.y + y * k, VT.view.x + (x + fw) * k, VT.view.y + (y + fh) * k]);
  B.buf = BC.cv; BC.cv = o; return { b, o, mundo, cauda: pendBaseCauda(BC.k), erx: fx - rx, ery: fy - ry }; }
/* caixa de um desenho (traço livre ou forma), com folga da espessura; null = não sabe (pinta sempre) */
function pendDesCaixa(dw) { const m = (dw.w || 4) / 2 + 2;
  if (dw.f) { const { x0, y0, x1, y1 } = dw; if (![x0, y0, x1, y1].every(Number.isFinite)) return null;
    if (dw.f === 'circ') { const R = Math.hypot(x1 - x0, y1 - y0) + m; return [x0 - R, y0 - R, x0 + R, y0 + R]; }
    return [Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m]; }
  const p = dw.p; if (!p || p.length < 2) return [0, 0, 0, 0]; let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity;
  for (let i = 0; i + 1 < p.length; i += 2) { const x = p[i], y = p[i + 1]; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; }
  return Number.isFinite(a + b + c + e) ? [a - m, b - m, c + m, e + m] : null; }
const pendToca = (q, M) => M.some(f => q[0] < f[2] && f[0] < q[2] && q[1] < f[3] && f[1] < q[3]);
/* desenhos que passam pelas faixas. Traço livre com junção e ponta redondas é a união das cápsulas de cada segmento,
   então basta pintar os trechos (seguidos) cujos segmentos tocam as faixas: dentro do recorte o resultado é o mesmo. */
function pendDesFaixas(L, M) { const out = [];
  for (const dw of L) { const q = pendDesCaixa(dw); if (q && !pendToca(q, M)) continue; const p = dw.p;
    if (dw.f || !q || !p || p.length < 8) { out.push(dw); continue; }
    const m = (dw.w || 4) / 2 + 2; let ini = -1;
    for (let i = 0; i + 3 < p.length; i += 2) { const x0 = p[i], y0 = p[i + 1], x1 = p[i + 2], y1 = p[i + 3];
      const t = pendToca([Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m], M);
      if (t && ini < 0) ini = i; if (!t && ini >= 0) { out.push(Object.assign({}, dw, { p: p.slice(ini, i + 2) })); ini = -1; } }
    if (ini >= 0) out.push(ini === 0 ? dw : Object.assign({}, dw, { p: p.slice(ini) })); }
  return out; }
/* a chave guarda st.desenhos.length (campo 10): na repintura das faixas a lista é a filtrada, então o campo volta ao total */
function pendBaseChaveFix(k, nFil, nReal) { const f = k.split('|'); if (f.length < 12 || f[10] !== String(nFil)) return null; f[10] = String(nReal); return f.join('|'); }
fmExt.envolve('vtPinta', 'vtt-pend:pendPinta', _pendPinta => function () { let P = null; try { P = pendBasePrepara(); } catch (e) { P = null; }
  if (!P) { const k0 = VT.baseC && VT.baseC.k, r0 = _pendPinta.apply(this, arguments); if (!VT.baseC || VT.baseC.k !== k0) PEND.base.ex = PEND.base.ey = 0; return r0; }
  const st = VT.st, real = st.desenhos, vis = pendDesFaixas(real, P.mundo);
  let r; st.desenhos = vis; try { r = _pendPinta.apply(this, arguments); } finally { if (st.desenhos === vis) st.desenhos = real; try { P.b.restore(); } catch (e) { fmLog('vtt-pend.js:173', e); } }
  const BC = VT.baseC, B = PEND.base;
  if (BC && BC.cv === P.o) {
    const k = BC.des === vis && BC.k ? pendBaseChaveFix(BC.k, vis.length, real.length) : null;
    if (!k || pendBaseCauda(k) !== P.cauda) { BC.k = ''; B.ex = B.ey = 0; return _pendPinta.apply(this, arguments); }
    BC.k = k; BC.des = real;
    B.ex = P.erx; B.ey = P.ery; B.n++; if (Math.abs(B.ex) > 0.01 || Math.abs(B.ey) > 0.01) B.sujo = true;
    /* fim do gesto: se algum deslocamento não caiu em pixel inteiro, refaz a base inteira e nítida */
    clearTimeout(B.t); B.t = setTimeout(() => { if (!B.sujo) return; B.sujo = false; B.ex = B.ey = 0; if (VT.baseC) VT.baseC.k = ''; vtDesenha(); }, 160);
  } else { B.ex = B.ey = 0; }
  return r; });
/* o vtPinta de fora também atualiza o "?" de "Só neste aparelho" quando o estado muda */
fmExt.filtro('vtPinta', 'vtt-pend:pendPinta2', function (r) { const lv = document.getElementById('vt-live'); if (lv && PEND.live !== !VT.sid + '|' + lv.textContent) { PEND.live = !VT.sid + '|' + lv.textContent; pendLive(); } return r; });

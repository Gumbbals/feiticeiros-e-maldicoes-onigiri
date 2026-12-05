/* vtt-mapa2.js — arrastar com fluidez e tamanho do token (rodada 5, agente M1)
   Ctrl/Cmd ao soltar: sem encaixe na grade · Alt+arrastar: duplica · Shift+roda: zoom fino (1/4)
   Seleção múltipla: arrasta todos juntos, mantendo a formação · alça no canto do token: muda o tamanho em casas (1 a 6) */
const MAPA2 = { semEnc: false, grupo: null, ancora: null, tam: null, dup: null, passo: 1.12 };

/* ---------- utilidades ---------- */
function mapa2Pos(ev) { const r = VT.cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
function mapa2Dono(t) { return !!t && (vtGM() || t.dono === VT_ME || !!(store.user && t.dono === store.user.id)); }
function mapa2TokEm(wx, wy) { const st = VT.st, g = st.grid.size || 70; return vtOrd(st.tokens).reverse().find(t => vtVisivel(t) && Math.hypot(t.x - wx, t.y - wy) <= (t.tam || 1) * g / 2); }
function mapa2Toque(ev) { return ev && ev.pointerType && ev.pointerType !== 'mouse'; }
/* o que os ouvintes de captura do documento fariam se o evento chegasse até eles */
function mapa2Fecha() { clearTimeout(VT.lp); clearTimeout(VT.salaLp); clearTimeout(VT.reguaT);
  try { if (typeof salaMenuFecha === 'function') salaMenuFecha(false); if (typeof GUIA !== 'undefined' && GUIA.dicaDe && typeof guiaDicaEsconde === 'function') guiaDicaEsconde(); if (typeof GUIA !== 'undefined' && GUIA.tour && typeof guiaTourFecha === 'function') guiaTourFecha(true); if (typeof CFG !== 'undefined' && CFG.pop && typeof cfgDados === 'function') cfgDados(false); } catch (e) { fmLog('vtt-mapa2.js:13', e); } }

/* ---------- encaixe: Ctrl/Cmd segurado ao soltar deixa a posição livre ---------- */
const _mapa2Enc = vtEncaixa; vtEncaixa = function (st, x, y, tam) { if (MAPA2.semEnc) return [Math.round(x), Math.round(y)]; return _mapa2Enc.apply(this, arguments); };
window.addEventListener('pointerup', ev => { const dg = VT.drag; MAPA2.grupo = null; if (!dg || !VT.st || ev.target !== VT.cv && ev.target.id !== 'vt-cv') return;
  if (dg.k === 'tok' || dg.k === 'grupo') MAPA2.semEnc = !!(ev.ctrlKey || ev.metaKey); if (dg.k === 'grupo') MAPA2.grupo = dg; }, true);
['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, () => { MAPA2.semEnc = false; MAPA2.grupo = null; }));

/* ---------- grupo: encaixa pelo token que se arrastou e leva os outros com o mesmo deslocamento ---------- */
fmExt.envolve('vtOp', 'vtt-mapa2:mapa2Op', _mapa2Op => function (op) { const dg = MAPA2.grupo;
  if (op && op.t === 'mvN' && dg && VT.st) { MAPA2.grupo = null; const st = VT.st, anc = st.tokens.find(t => t.id === MAPA2.ancora && dg.orig.some(([id]) => id === t.id));
    if (anc) { const [nx, ny] = vtEncaixa(st, anc.x, anc.y, anc.tam || 1), ex = nx - anc.x, ey = ny - anc.y; op = { ...op, L: dg.orig.map(([id]) => { const o = vtAcha(id); return o ? [id, Math.round(o.x + ex), Math.round(o.y + ey)] : null; }).filter(Boolean) }; }
    else if (st.grid.tipo && st.grid.tipo !== 'quad' || MAPA2.semEnc) op = { ...op, L: op.L.map(([id]) => { const o = vtAcha(id); if (!o) return null; const tk = st.tokens.includes(o), p = tk ? vtEncaixa(st, o.x, o.y, o.tam || 1) : [Math.round(o.x), Math.round(o.y)]; return [id, p[0], p[1]]; }).filter(Boolean) };
    const L = op.L; if (dg.orig.every(([id, x, y]) => { const n = L.find(l => l[0] === id); return !n || (Math.abs(n[1] - x) < 1 && Math.abs(n[2] - y) < 1); })) { dg.orig.forEach(([id, x, y]) => { const o = vtAcha(id); if (o) { o.x = x; o.y = y; } }); vtDesenha(); return; } }
  return _mapa2Op.call(this, op); });

/* ---------- alça de tamanho ---------- */
function mapa2Alca() { const st = VT.st; if (!st || !VT.cv || VT.tool !== 'mover' || VT.alvo || (VT.drag && !MAPA2.tam) || MAPA2.dup) return null;
  const t = VT.sel && st.tokens.find(x => x.id === VT.sel && vtVisivel(x)); if (!t || t.trava || !mapa2Dono(t)) return null;
  const g = st.grid.size || 70, r = (t.tam || 1) * g / 2, [sx, sy] = vtTela(t.x + r, t.y + r); return { t, sx: sx + 3, sy: sy + 3 }; }
const mapa2AlcaRaio = ev => mapa2Toque(ev) || matchMedia('(pointer:coarse)').matches ? 22 : 12;
function mapa2NaAlca(ev) { const h = mapa2Alca(); if (!h) return null; const [sx, sy] = mapa2Pos(ev), [cx, cy] = vtTela(h.t.x, h.t.y), dh = Math.hypot(sx - h.sx, sy - h.sy); return dh <= mapa2AlcaRaio(ev) && dh < Math.hypot(sx - cx, sy - cy) ? h : null; }
/* muda o tamanho e reencaixa: 2×2 e 4×4 no cruzamento das linhas, 1×1 e 3×3 no centro da casa */
function mapa2PoeTam(t, n, cx, cy) { const st = VT.st; if (!t || !st) return; n = Math.max(1, Math.min(6, Math.round(+n) || 1)); const g = st.grid.size || 70;
  if (cx == null) { const r0 = (t.tam || 1) * g / 2; cx = t.x - r0 + n * g / 2; cy = t.y - r0 + n * g / 2; if (st.grid.tipo && st.grid.tipo !== 'quad') { cx = t.x; cy = t.y; } }
  const [x, y] = vtEncaixa(st, cx, cy, n), u = VT.undo ? VT.undo.length : 0; if (n === (t.tam || 1) && Math.abs(x - t.x) < 1 && Math.abs(y - t.y) < 1) { vtDesenha(); return; }
  if (n !== (t.tam || 1)) vtOp({ t: 'tok~', id: t.id, set: { tam: n } });
  if (Math.abs(x - t.x) >= 1 || Math.abs(y - t.y) >= 1) { vtOp({ t: 'mvN', L: [[t.id, x, y]] }); if (VT.undo && VT.undo.length > u + 1) VT.undo.splice(u + 1); /* um só passo no desfazer */ } }
function mapa2TamNovo(T, wx, wy) { const st = VT.st, g = st.grid.size || 70; let n, cx, cy;
  if (st.grid.tipo && st.grid.tipo !== 'quad') { n = Math.round(Math.max(Math.abs(wx - T.x0), Math.abs(wy - T.y0)) * 2 / g); cx = T.x0; cy = T.y0; }
  else { n = Math.round(Math.max(wx - T.L, wy - T.T) / g); n = Math.max(1, Math.min(6, n)); cx = T.L + n * g / 2; cy = T.T + n * g / 2; }
  n = Math.max(1, Math.min(6, n)); const [x, y] = vtEncaixa(st, cx, cy, n); return { n, x, y }; }

/* ---------- duplicar com Alt ---------- */
function mapa2Copia(t, x, y) { const c = JSON.parse(JSON.stringify(t)); c.id = uid(); c.x = x; c.y = y; ['rastro', 'andou', 'mesaSync', 'corrida', 'trava'].forEach(k => delete c[k]); if (!vtGM()) { c.dono = VT_ME; c.livre = false; } return c; }

/* ---------- captura no ponteiro: alça e Alt vêm antes do arrasto comum, do sinal e do menu ---------- */
window.addEventListener('pointerdown', ev => { const cv = ev.target; if (!cv || cv.id !== 'vt-cv' || !VT.st || !VT.cv || ev.button > 0) return; MAPA2.ancora = null;
  const st = VT.st, [sx, sy] = mapa2Pos(ev), [wx, wy] = vtMundo(sx, sy), g = st.grid.size || 70;
  const h = !ev.altKey && !ev.shiftKey && mapa2NaAlca(ev);
  if (h) { ev.stopImmediatePropagation(); ev.preventDefault(); mapa2Fecha(); const t = h.t, r0 = (t.tam || 1) * g / 2;
    MAPA2.tam = { id: t.id, pid: ev.pointerId, tam0: t.tam || 1, x0: t.x, y0: t.y, L: t.x - r0, T: t.y - r0, n: t.tam || 1, x: t.x, y: t.y }; try { cv.setPointerCapture(ev.pointerId); } catch (e) { fmLog('vtt-mapa2.js:54', e); } vtDesenha(); return; }
  const t = VT.tool === 'mover' && mapa2TokEm(wx, wy);
  if (ev.altKey && t && !VT.alvo && (vtGM() || (vtPode('tokens') && mapa2Dono(t)))) { ev.stopImmediatePropagation(); ev.preventDefault(); mapa2Fecha();
    MAPA2.dup = { t0: t, pid: ev.pointerId, sx, sy, wx, wy, dx: t.x - wx, dy: t.y - wy, x: t.x, y: t.y, mexeu: false }; try { cv.setPointerCapture(ev.pointerId); } catch (e) { fmLog('vtt-mapa2.js:57', e); } return; }
  if (t) MAPA2.ancora = t.id; }, true);
window.addEventListener('pointermove', ev => { const cv = VT.cv;
  if (MAPA2.tam && ev.pointerId === MAPA2.tam.pid) { const T = MAPA2.tam, st = VT.st, t = st && st.tokens.find(x => x.id === T.id); if (!t) { MAPA2.tam = null; return; } const [wx, wy] = vtMundo(...mapa2Pos(ev)), nv = mapa2TamNovo(T, wx, wy); T.n = nv.n; T.x = nv.x; T.y = nv.y; t.tam = nv.n; t.x = nv.x; t.y = nv.y; vtDesenha(); return; }
  if (MAPA2.dup && ev.pointerId === MAPA2.dup.pid) { const D = MAPA2.dup, [sx, sy] = mapa2Pos(ev); if (!D.mexeu && Math.hypot(sx - D.sx, sy - D.sy) > 4) D.mexeu = true; const [wx, wy] = vtMundo(sx, sy); D.x = wx + D.dx; D.y = wy + D.dy; vtDesenha(); return; }
  /* cursor: alça de tamanho e cópia com Alt (só com mouse, sem botão apertado) */
  if (!cv || ev.target !== cv || ev.buttons || mapa2Toque(ev) || !VT.st) { if (cv && cv.classList.contains('m2-alca') && !MAPA2.tam) cv.classList.remove('m2-alca'); return; }
  cv.classList.toggle('m2-alca', !!mapa2NaAlca(ev)); cv.classList.toggle('m2-copia', !!ev.altKey && VT.tool === 'mover' && !!mapa2TokEm(...vtMundo(...mapa2Pos(ev)))); }, true);
function mapa2Fim(ev, cancela) {
  if (MAPA2.tam && ev.pointerId === MAPA2.tam.pid) { const T = MAPA2.tam; MAPA2.tam = null; ev.stopImmediatePropagation(); const st = VT.st, t = st && st.tokens.find(x => x.id === T.id); if (!t) { vtDesenha(); return; }
    t.tam = T.tam0; t.x = T.x0; t.y = T.y0; if (!cancela) { mapa2PoeTam(t, T.n); }
    vtDesenha(); return; }
  if (MAPA2.dup && ev.pointerId === MAPA2.dup.pid) { const D = MAPA2.dup; MAPA2.dup = null; ev.stopImmediatePropagation(); if (cancela || !VT.st) { vtDesenha(); return; }
    if (!D.mexeu) { vtOp({ t: 'ping', p: { id: uid(), x: Math.round(D.wx), y: Math.round(D.wy), t: Date.now(), who: vtNome() } }); return; } /* Alt+clique continua mandando o sinal */
    MAPA2.semEnc = !!(ev.ctrlKey || ev.metaKey); const [x, y] = vtEncaixa(VT.st, D.x, D.y, D.t0.tam || 1); MAPA2.semEnc = false; const c = mapa2Copia(D.t0, x, y);
    vtOp({ t: 'tok+', tok: c }); if (VT.st.tokens.some(o => o.id === c.id)) { VT.multi.clear(); VT.sel = c.id; vtPainel(); } vtDesenha(); } }
window.addEventListener('pointerup', ev => mapa2Fim(ev, false), true);
window.addEventListener('pointercancel', ev => mapa2Fim(ev, true), true);
window.addEventListener('keydown', ev => { if (ev.key === 'Escape' && (MAPA2.tam || MAPA2.dup)) { const T = MAPA2.tam; if (T) { const t = VT.st && VT.st.tokens.find(x => x.id === T.id); if (t) { t.tam = T.tam0; t.x = T.x0; t.y = T.y0; } } MAPA2.tam = null; MAPA2.dup = null; vtDesenha(); }
  if (ev.key === 'Alt' && VT.cv) VT.cv.classList.remove('m2-copia'); }, true);
window.addEventListener('keyup', ev => { if (ev.key === 'Alt' && VT.cv) VT.cv.classList.remove('m2-copia'); });

/* ---------- arrastar vários: jogadores também levam juntos os próprios tokens escolhidos ---------- */
document.addEventListener('pointerdown', ev => { const dg = VT.drag; if (!ev.target || ev.target.id !== 'vt-cv' || !VT.st || !dg || dg.k !== 'tok' || vtGM()) return;
  if (VT.multi.size < 2 || !VT.multi.has(dg.id)) return; const G = vtGrupo(); if (G.length < 2 || !G.every(o => VT.st.tokens.includes(o) && vtPodeMover(o))) return;
  const t = VT.st.tokens.find(x => x.id === dg.id); if (!t) return; VT.drag = { k: 'grupo', x0: t.x - dg.dx, y0: t.y - dg.dy, orig: G.map(o => [o.id, o.x, o.y]) }; });

/* ---------- Shift+roda: zoom fino (um quarto do passo) ---------- */
window.addEventListener('wheel', ev => { if (!ev.shiftKey || !ev.target || ev.target.id !== 'vt-cv' || !VT.cv) return; const d = ev.deltaY || ev.deltaX; ev.preventDefault(); ev.stopImmediatePropagation(); if (!d) return;
  const [sx, sy] = mapa2Pos(ev); vtZoomEm(sx, sy, Math.pow(MAPA2.passo, (d < 0 ? 1 : -1) / 4)); }, { capture: true, passive: false });

/* ---------- desenho: alça, prévia do tamanho e a cópia que segue o ponteiro ---------- */
fmExt.depois('vtPinta', 'vtt-mapa2:mapa2Pinta', function () { const c = VT.cx, st = VT.st, cv = VT.cv; if (!c || !st || !cv || !document.body.contains(cv)) return;
  const d = devicePixelRatio || 1, z = VT.view.z, g = st.grid.size || 70; c.save(); c.setTransform(d, 0, 0, d, 0, 0);
  const D = MAPA2.dup; if (D && D.mexeu) { const t = D.t0, r = (t.tam || 1) * g / 2 * z, [x, y] = vtTela(D.x, D.y); c.globalAlpha = 0.75; c.beginPath(); c.arc(x, y, Math.max(4, r - 2 * z), 0, Math.PI * 2); c.fillStyle = t.cor || '#7c3aed'; c.fill();
    const im = vtImg(t.img); if (im) { c.save(); c.beginPath(); c.arc(x, y, Math.max(3, r - 4 * z), 0, Math.PI * 2); c.clip(); c.drawImage(im, x - r, y - r, r * 2, r * 2); c.restore(); } else { c.fillStyle = '#fff'; c.font = `700 ${Math.max(10, r * 0.8)}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((t.nome || '?').trim().slice(0, 2).toUpperCase(), x, y + 1); }
    c.globalAlpha = 1; c.setLineDash([6, 4]); c.lineWidth = 2; c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, r + 3, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); mapa2Etiqueta(c, 'Cópia', x, y - r - 8); }
  const h = mapa2Alca(); if (h) { const T = MAPA2.tam, s = matchMedia('(pointer:coarse)').matches ? 9 : 7;
    if (T) { const t = h.t, r = (t.tam || 1) * g / 2, [a, b] = vtTela(t.x - r, t.y - r); c.setLineDash([6, 4]); c.lineWidth = 2; c.strokeStyle = '#38bdf8'; c.fillStyle = 'rgba(56,189,248,.10)'; c.fillRect(a, b, 2 * r * z, 2 * r * z); c.strokeRect(a, b, 2 * r * z, 2 * r * z); c.setLineDash([]);
      mapa2Etiqueta(c, `${t.tam}×${t.tam} ${typeof vtCelN === 'function' ? vtCelN(st, t.tam * t.tam).replace(/s$/, '') + (t.tam > 1 ? 's' : '') : 'casas'}`, a + r * z, b - 10); }
    c.beginPath(); if (c.roundRect) c.roundRect(h.sx - s, h.sy - s, 2 * s, 2 * s, 3); else c.rect(h.sx - s, h.sy - s, 2 * s, 2 * s); c.fillStyle = T ? '#38bdf8' : '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#0f172a'; c.stroke();
    c.beginPath(); c.moveTo(h.sx - s + 3, h.sy + s - 3); c.lineTo(h.sx + s - 3, h.sy - s + 3); c.moveTo(h.sx + s - 3, h.sy - 1); c.lineTo(h.sx + s - 3, h.sy + s - 3); c.lineTo(h.sx + 1, h.sy + s - 3); c.lineWidth = 1.6; c.stroke(); }
  c.restore(); });
function mapa2Etiqueta(c, txt, x, y) { c.font = '700 13px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(txt).width + 12; c.fillStyle = 'rgba(15,23,42,.88)'; c.fillRect(x - w / 2, y - 11, w, 22); c.fillStyle = '#fff'; c.fillText(txt, x, y); }

/* ---------- painel: campo "Tamanho (casas)" para o mestre e para o dono, com reencaixe ---------- */
const _mapa2TokSet = A['vt-tokset']; A['vt-tokset'] = el => { if (el && el.dataset && el.dataset.k === 'tam') { const t = VT.st && VT.st.tokens.find(x => x.id === VT.sel); if (t && mapa2Dono(t)) { mapa2PoeTam(t, el.value); vtPainel(); } return; } return _mapa2TokSet(el); };
A['vt-m2tam'] = el => { const t = VT.st && VT.st.tokens.find(x => x.id === VT.sel); if (!t || !mapa2Dono(t) || t.trava) return; mapa2PoeTam(t, (t.tam || 1) + (+el.dataset.d || 0)); vtPainel(); };
fmExt.depois('vtPainel', 'vtt-mapa2:mapa2Painel', function () { const s = document.getElementById('vt-side'), st = VT.st; if (!s || !st) return;
  const t = VT.sel && st.tokens.find(x => x.id === VT.sel && vtVisivel(x)); if (!t) return;
  s.querySelectorAll('input[data-vt="tokset"][data-k="tam"]').forEach(inp => { const sp = inp.closest('label') && inp.closest('label').querySelector('span'); if (sp) sp.textContent = 'Tamanho (casas)'; inp.step = '1'; inp.inputMode = 'numeric'; inp.setAttribute('aria-describedby', 'm2-tamdica'); });
  if (!mapa2Dono(t) || s.querySelector('.m2-tam')) return;
  const tem = s.querySelector('input[data-vt="tokset"][data-k="tam"]'), lab = tem && tem.closest('label'), card = [...s.querySelectorAll('section.vt-card')].find(c => c.querySelector(':scope > h3')) || s.querySelector('section.vt-card');
  const dica = '<p class="muted sm m2-dica" id="m2-tamdica">Arraste a alça no canto do token para mudar. <span class="m2-pc"><kbd>Alt</kbd>+arrastar duplica · <kbd>Ctrl</kbd> ao soltar tira da grade.</span></p>';
  const h = `<div class="m2-tam" role="group" aria-label="Tamanho do token">${lab ? '' : `<label class="fld"><span>Tamanho (casas)</span><input type="number" min="1" max="6" step="1" inputmode="numeric" data-vt="tokset" data-k="tam" value="${t.tam || 1}" aria-describedby="m2-tamdica" ${t.trava ? 'disabled' : ''}></label>`}
    <button type="button" class="btn ghost sm" data-act="vt-m2tam" data-d="-1" aria-label="Diminuir o token uma casa" ${t.trava || (t.tam || 1) <= 1 ? 'disabled' : ''}>−</button><button type="button" class="btn ghost sm" data-act="vt-m2tam" data-d="1" aria-label="Aumentar o token uma casa" ${t.trava || (t.tam || 1) >= 6 ? 'disabled' : ''}>+</button>${dica}</div>`;
  if (card) card.insertAdjacentHTML('beforeend', h); else if (lab) lab.insertAdjacentHTML('afterend', h); else return;
  const g = s.querySelector('.m2-tam'); if (lab && g && !g.contains(lab)) { lab.classList.add('m2-tamfld'); g.prepend(lab); } });

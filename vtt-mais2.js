/* vtt-mais2.js: Agente M2 (mapa com mais funções, 14 a 25 + reserva R8)
   14. Opacidade e tom (escurecer) do mapa, da imagem de fundo e das imagens;
   15. Cor de fundo da cena (fora do mapa);
   16. Alfinetes de nota no mapa (para todos ou só o mestre);
   17. Minimapa no canto (clicar leva até o lugar);
   18. Tela cheia (botão e tecla F);
   19. Número da ordem de iniciativa no token durante o combate;
   20. Rolagem rápida no token, com o resultado num balão;
   21. Borracha para os desenhos (tecla E na ferramenta Desenhar);
   22. Unidades de medida (metros, pés ou casas) na régua e nas áreas;
   23. Cenas com miniatura e ordem por arrastar;
   R8 (no lugar da 24, a seleção por caixa já existe com Shift+arrastar): baixar a cena como imagem PNG;
   25. Seguir o mestre (a vista dos jogadores acompanha a do mestre, só na mesa ao vivo).
   Tudo por embrulho; ops novas com prefixo m2-. O arquivo pode ser carregado duas vezes: a guarda evita repetir. */
(() => {
  'use strict';
  if (window.__m2) return; window.__m2 = true;
  if (typeof VT === 'undefined' || typeof vtAplica !== 'function') return;

  const M2 = { prev: null, urlId: new Map(), urlN: 0, deriv: {}, borr: null, modoPin: false, pop: null, popT0: 0, popToque: false, popVolta: null,
    miniK: '', miniT: 0, segUlt: '', segT: 0, balVisto: {}, hvOk: false, un: 'm', fundo: '', exportando: false, iniUlt: '' };
  VT.m2 = M2;
  const M2_SEMDESF = new Set(['m2-ini', 'm2-vista', 'm2-rola', 'm2-segue']);
  const M2_CENA = ['m2pins', 'm2fundo', 'm2bg'];
  const FUNDO0 = '#1d1a24';
  const PE = 0.3048;

  /* ---------- ícones (mesmo traço dos ícones da sala) ---------- */
  const M2_ICO = {
    pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.3"/>',
    cheia: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    sai: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
    mini: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="11" y="11" width="7" height="6" rx="1"/>',
    png: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    segue: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    borracha: '<path d="m7 21-4.3-4.3a1.5 1.5 0 0 1 0-2.1L13.6 3.7a1.5 1.5 0 0 1 2.1 0l4.6 4.6a1.5 1.5 0 0 1 0 2.1L10 21z"/><path d="M22 21H7M5.5 11.5l7 7"/>',
    opac: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 7h6M12 11h8.5M12 15h8M12 19h5"/>',
    dado: '<path d="m12 2.8 8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><path d="m12 7.5 4 6.8H8z"/>',
    cenas: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12.5 9 5 9-5M3 16.5l9 5 9-5"/>',
    nov: '<path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z"/>',
    ap: '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a6 6 0 0 0 6-6C22 6 17.5 2 12 2z"/>'
  };
  const m2Svg = k => `<svg class="guia-ico m2-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${M2_ICO[k] || ''}</svg>`;

  /* ---------- estilo ---------- */
  (function m2Css() { if (document.getElementById('m2-css')) return; const s = document.createElement('style'); s.id = 'm2-css'; s.textContent = `
.m2-pop{position:fixed;z-index:85;width:min(310px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto;padding:.7rem .8rem;background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);border:1px solid var(--ds-mesa-borda);border-radius:var(--guia-raio,12px);box-shadow:0 10px 28px color-mix(in srgb,var(--ds-mesa-preto) 55%,transparent);font:500 .9rem/1.35 var(--guia-fonte,system-ui,sans-serif)}
.m2-pop h4{display:flex;align-items:center;gap:.4rem;margin:0 0 .5rem;font-size:.95rem;color:var(--ds-mesa-tx)}
.m2-pop p{margin:.3rem 0}
.m2-pop .m2-txt{white-space:pre-wrap;word-break:break-word;margin:.2rem 0 .4rem}
.m2-pop .m2-dica{font-size:.8rem;color:var(--ds-mesa-tx2)}
.m2-fld{display:block;margin:.45rem 0}
.m2-fld>span{display:flex;justify-content:space-between;gap:.5rem;font-size:.85rem;color:var(--ds-mesa-tx2)}
.m2-fld output{color:var(--ds-mesa-tx);font-variant-numeric:tabular-nums}
.m2-fld input[type=range]{width:100%;min-height:28px;accent-color:var(--ds-mesa-pri)}
.m2-pop textarea{box-sizing:border-box;width:100%;min-height:5rem;padding:.45rem;background:var(--ds-mesa-bg);color:var(--ds-mesa-tx);border:1px solid var(--ds-mesa-borda);border-radius:8px;font:inherit;resize:vertical}
.m2-chk{display:flex;align-items:center;gap:.45rem;margin:.45rem 0;font-size:.88rem}
.m2-chk input{width:18px;height:18px;accent-color:var(--ds-mesa-pri)}
.m2-cores{display:flex;gap:.35rem;margin:.35rem 0;border:0;padding:0}
.m2-cores legend{font-size:.85rem;color:var(--ds-mesa-tx2);margin-bottom:.2rem;padding:0}
.m2-cores label{position:relative;display:inline-flex}
.m2-cores input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}
.m2-cores span{display:block;width:28px;height:28px;border-radius:50%;border:2px solid color-mix(in srgb,var(--ds-mesa-branco) 20%,transparent)}
.m2-cores input:checked+span{box-shadow:0 0 0 3px var(--ds-mesa-tx)}
.m2-cores input:focus-visible+span{outline:2px solid var(--ds-mesa-foco);outline-offset:3px}
.m2-bts{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.6rem}
.m2-bt{display:inline-flex;align-items:center;gap:.35rem;min-height:36px;padding:.3rem .75rem;border:1px solid var(--ds-mesa-borda);border-radius:8px;background:var(--ds-mesa-sup2);color:var(--ds-mesa-tx);font:600 .85rem var(--guia-fonte,system-ui,sans-serif);cursor:pointer}
.m2-bt:hover{background:var(--ds-mesa-sup2)}
.m2-bt.pri{background:var(--guia-acc2);border-color:var(--guia-acc2);color:var(--ds-mesa-branco)}
.m2-bt.perigo{color:var(--ds-mesa-pv)}
.m2-bt[aria-pressed=true]{background:var(--guia-acc2);border-color:var(--ds-mesa-foco);color:var(--ds-mesa-branco)}
.m2-pop :focus-visible,.m2-bt:focus-visible,.m2-mini :focus-visible,.m2-chipseg :focus-visible,.m2-cl :focus-visible{outline:2px solid var(--ds-mesa-foco);outline-offset:2px}
.m2-menu{padding:4px;width:min(270px,calc(100vw - 16px))}
.m2-menu .m2-mtit{margin:0;padding:.35rem .6rem .3rem;font-size:.75rem;font-weight:700;color:var(--ds-mesa-tx2);border-bottom:1px solid var(--ds-mesa-borda);margin-bottom:3px}
.m2-menu .m2-msub{padding:.35rem .65rem .1rem;font-size:.72rem;font-weight:700;color:var(--ds-mesa-tx2);text-transform:uppercase;letter-spacing:.04em}
.m2-menu button{display:flex;justify-content:space-between;align-items:center;gap:.5rem;width:100%;min-height:36px;padding:.3rem .65rem;border:0;border-radius:8px;background:transparent;color:inherit;font:500 .88rem var(--guia-fonte,system-ui,sans-serif);text-align:left;cursor:pointer}
.m2-menu button:hover,.m2-menu button:focus{background:var(--ds-mesa-sup2)}
.m2-menu button small{color:var(--ds-mesa-tx2);font-variant-numeric:tabular-nums}
.m2-lista{list-style:none;margin:.4rem 0 0;padding:0;max-height:40vh;overflow:auto}
.m2-lista li{margin:2px 0}
.m2-lista button{width:100%;justify-content:flex-start;text-align:left}
.m2-mini{position:absolute;left:14px;bottom:60px;z-index:3;padding:4px;background:var(--ds-mesa-sup);border:1px solid var(--ds-mesa-borda);border-radius:10px;box-shadow:var(--ds-mesa-sombra)}
.m2-mini-b{display:block;padding:0;margin:0;border:0;background:none;border-radius:6px;cursor:crosshair;touch-action:none;line-height:0}
.m2-mini-b canvas{display:block;border-radius:6px}
.m2-mini-x{position:absolute;top:-12px;right:-12px;display:grid;place-items:center;width:28px;height:28px;padding:0;border:1px solid var(--ds-mesa-borda);border-radius:50%;background:var(--ds-mesa-sup2);color:var(--ds-mesa-tx);font:700 1rem/1 system-ui,sans-serif;cursor:pointer}
.m2-chipseg{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:.5rem;max-width:calc(100% - 140px);padding:.3rem .4rem .3rem .75rem;border:1px solid var(--ds-mesa-foco);border-radius:999px;background:var(--ds-mesa-pri);color:var(--ds-mesa-branco);font:600 .85rem var(--guia-fonte,system-ui,sans-serif);box-shadow:0 4px 14px color-mix(in srgb,var(--ds-mesa-preto) 40%,transparent)}
.m2-chipseg .m2-bt{min-height:30px;padding:.15rem .6rem}
.m2-cl{list-style:none;margin:.6rem 0;padding:0;display:grid;gap:.4rem}
.m2-cl li{display:grid;grid-template-columns:28px 96px 1fr auto;align-items:center;gap:.6rem;padding:.35rem .45rem;border:1px solid var(--ds-mesa-borda);border-radius:10px;background:var(--bg2,transparent)}
.m2-cl li.on{border-color:var(--ds-mesa-foco);box-shadow:inset 3px 0 0 var(--ds-mesa-foco)}
.m2-cl li.m2-arrastando{opacity:.55}
.m2-cl li.m2-alvo{outline:2px dashed var(--ds-mesa-foco);outline-offset:2px}
.m2-cl .m2-alca{display:grid;place-items:center;width:28px;height:44px;cursor:grab;touch-action:none;color:inherit;border:0;background:none;font-size:1.1rem;padding:0}
.m2-cl .m2-th{width:96px;height:64px;object-fit:cover;border-radius:6px;background:var(--ds-mesa-bg);display:grid;place-items:center;color:var(--ds-mesa-tx2)}
.m2-cl b{display:block}
.m2-cl small{color:inherit;opacity:.85}
.m2-cl .m2-cb{display:flex;gap:.3rem;flex-wrap:wrap;justify-content:flex-end}
.vt-trayi img.m2-trth{object-fit:cover}
.m2-opcard{margin-top:.5rem;padding-top:.4rem;border-top:1px solid var(--ds-mesa-borda)}
.m2-opcard h4{margin:.2rem 0;font-size:.85rem}
.m2-tokac{margin-top:.4rem}
.m2-telab[aria-pressed=true]{color:var(--ds-mesa-foco)}
@media (max-width:760px){
  .m2-bt,.m2-menu button{min-height:44px}
  .m2-fld input[type=range]{min-height:44px}
  .m2-mini{left:8px;bottom:124px}
  .m2-mini-x{width:44px;height:44px;top:-22px;right:-22px}
  .m2-telab{display:none!important}
  .m2-cl li{grid-template-columns:28px 64px 1fr;grid-template-rows:auto auto}
  .m2-cl .m2-th{width:64px;height:44px}
  .m2-cl .m2-cb{grid-column:1 / -1;justify-content:flex-start}
  .m2-chipseg{top:58px;max-width:calc(100% - 90px)}
  .m2-cores span{width:36px;height:36px}
}
@media (forced-colors:active){.m2-pop,.m2-mini,.m2-chipseg{border:2px solid CanvasText}}
`; document.head.appendChild(s); })();

  /* ---------- utilidades ---------- */
  const gm = () => typeof vtGM === 'function' && vtGM();
  const stA = () => VT.st;
  const cel = () => matchMedia('(max-width:760px)').matches;
  const digitando = () => { const a = document.activeElement; return !!a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable); };
  const num = s => +String(s).replace(',', '.');
  const ehDono = t => typeof salaEhDono === 'function' ? salaEhDono(t) : (gm() || t.dono === VT_ME);
  const pode = k => typeof vtPode !== 'function' || vtPode(k);
  const tokDe = id => VT.st && (VT.st.tokens || []).find(x => x.id === id);
  const propDe = id => VT.st && (VT.st.props || []).find(x => x.id === id);
  const dpr = () => devicePixelRatio || 1;
  const telaWH = () => { const cv = VT.cv; return cv ? [cv.width / dpr(), cv.height / dpr()] : [0, 0]; };
  const vivo = () => !!VT.sid;
  function m2Log(st, txt, k, who) { st.log = st.log || []; st.log.push({ t: Date.now(), txt, k: k || '', who: who || '' }); if (st.log.length > 60) st.log.splice(0, st.log.length - 60); }

  /* ---------- operações novas (m2-) e cenas guardando os campos novos ---------- */
  function m2Aplica(st, op) {
    switch (op.t) {
      case 'm2-pin+': st.m2pins = st.m2pins || []; st.m2pins.push(op.p); if (st.m2pins.length > 100) st.m2pins.shift(); break;
      case 'm2-pin~': { const p = (st.m2pins || []).find(x => x.id === op.id); if (p) Object.assign(p, op.set || {}); break; }
      case 'm2-pin-': st.m2pins = (st.m2pins || []).filter(x => x.id !== op.id); break;
      case 'm2-apaga': st.desenhos = (st.desenhos || []).filter(d => !(op.ids || []).includes(d.id)); break;
      case 'm2-cenaord': { if (!st.cenaId) { st.cenaId = 'c0'; st.cenaNome = st.cenaNome || 'Cena 1'; } st.cenas = st.cenas || [];
        if (!st.cenas.some(c => c.id === st.cenaId)) st.cenas.unshift({ id: st.cenaId, nome: st.cenaNome || 'Cena 1' });
        const L = (op.ids || []).map(id => st.cenas.find(c => c.id === id)).filter(Boolean); st.cenas = L.concat(st.cenas.filter(c => !L.includes(c))); break; }
      case 'm2-rola': { m2Log(st, op.txt, op.k, op._who); st.m2bal = st.m2bal || {}; const ag = Date.now(); Object.keys(st.m2bal).forEach(k => { if (ag - (st.m2bal[k].t || 0) > 60000) delete st.m2bal[k]; }); st.m2bal[op.id] = { txt: op.bal, t: ag, n: op.n || String(ag) }; break; }
      case 'm2-ini': if (op.m) st.m2ini = op.m; else delete st.m2ini; break;
      case 'm2-segue': st.m2seg = { on: !!op.on, r: op.r || null }; break;
      case 'm2-vista': if (st.m2seg && st.m2seg.on) st.m2seg.r = op.r; break;
    }
  }
  fmExt.envolve('vtAplica', 'vtt-mais2:m2Apl', _m2Apl => function (st, op) {
    if (op && typeof op.t === 'string' && op.t.indexOf('m2-') === 0) { if (typeof vtNorm === 'function') vtNorm(st); m2Aplica(st, op); st.updated = Date.now(); VT.opVer = (VT.opVer | 0) + 1; return st; }
    if (op && op.t === 'cena' && op.para && op.para !== st.cenaId) {
      const prev = st.cenaId || 'c0', nx = (st.cenas || []).find(c => c.id === op.para), novos = {}, velhos = {};
      M2_CENA.forEach(k => { velhos[k] = st[k]; novos[k] = nx ? nx[k] : undefined; });
      const r = _m2Apl.apply(this, arguments);
      const pe = (st.cenas || []).find(c => c.id === prev); if (pe) M2_CENA.forEach(k => { if (velhos[k] !== undefined) pe[k] = velhos[k]; else delete pe[k]; });
      M2_CENA.forEach(k => { if (novos[k] === undefined) delete st[k]; else st[k] = novos[k]; });
      return r; }
    return _m2Apl.apply(this, arguments);
  });
  /* vista, iniciativa e balões não entram no desfazer (não mudam o mapa) */
  fmExt.envolve('vtOp', 'vtt-mais2:m2Op', _m2Op => function (op) { const U = VT.undo || [], ult = U[U.length - 1]; const r = _m2Op.apply(this, arguments);
    if (op && M2_SEMDESF.has(op.t) && VT.undo && VT.undo.length && VT.undo[VT.undo.length - 1] !== ult) VT.undo.pop(); return r; });

  /* ---------- 14. opacidade e tom: imagem derivada (cache), trocada só durante a pintura ---------- */
  function m2Deriva(url, a, t) {
    const im = vtImg(url); if (!im) return null;
    let id = M2.urlId.get(url); if (!id) { id = 'u' + (++M2.urlN); M2.urlId.set(url, id); }
    const key = `m2:${id}:${a}:${t}`; if (VT.imgs[key]) return key;
    const W0 = im.naturalWidth || im.width, H0 = im.naturalHeight || im.height, k = Math.min(1, 2048 / Math.max(W0, H0, 1));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W0 * k)); c.height = Math.max(1, Math.round(H0 * k));
    const x = c.getContext('2d'); x.globalAlpha = a; x.drawImage(im, 0, 0, c.width, c.height);
    if (t > 0) { x.globalAlpha = 1; x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(0,0,0,${t})`; x.fillRect(0, 0, c.width, c.height); }
    c.complete = true; c.naturalWidth = c.width; c.naturalHeight = c.height; VT.imgs[key] = c;
    const L = M2.deriv[id] = M2.deriv[id] || []; L.push(key); while (L.length > 3) delete VT.imgs[L.shift()];
    return key;
  }
  const m2Val = (k, o) => { let a = o && o.m2a != null ? +o.m2a : 1, t = o && o.m2t != null ? +o.m2t : 0; const p = M2.prev; if (p && p.k === k && (k === 'bg' || p.id === o.id)) { a = p.a; t = p.t; } return [a, t]; };
  function m2TrocaUrls(st) { const L = [];
    if (st.bg && st.bg.url) { const [a, t] = m2Val('bg', st.m2bg || {}); if (a < 1 || t > 0) { const key = m2Deriva(st.bg.url, a, t); if (key) { L.push([st.bg, st.bg.url]); st.bg.url = key; } } }
    (st.props || []).forEach(o => { if (!o.url) return; const [a, t] = m2Val('prop', o); if (a < 1 || t > 0) { const key = m2Deriva(o.url, a, t); if (key) { L.push([o, o.url]); o.url = key; } } });
    return L.length ? L : null; }
  function m2OpacHtml(k, id) { const st = stA(), o = k === 'bg' ? (st.m2bg || {}) : propDe(id) || {}; const a = Math.round((o.m2a != null ? +o.m2a : 1) * 100), t = Math.round((o.m2t != null ? +o.m2t : 0) * 100), s = k === 'bg' ? 'bg' : 'p';
    return `<label class="m2-fld"><span>Opacidade <output id="m2-opa-${s}-o">${a}%</output></span><input type="range" id="m2-opa-${s}" min="10" max="100" step="5" value="${a}" data-m2op="a" data-k="${k}" data-id="${esc(id || '')}"></label>
      <label class="m2-fld"><span>Escurecer <output id="m2-tom-${s}-o">${t}%</output></span><input type="range" id="m2-tom-${s}" min="0" max="90" step="5" value="${t}" data-m2op="t" data-k="${k}" data-id="${esc(id || '')}"></label>
      <div class="m2-bts"><button type="button" class="m2-bt" data-act="m2-opac0" data-k="${k}" data-id="${esc(id || '')}">Voltar ao normal</button></div>`; }
  function m2OpacLe(el) { const box = el.closest('.m2-pop, .m2-opcard, .cfg-sec, [data-m2opbox]') || document, k = el.dataset.k, id = el.dataset.id;
    const A2 = box.querySelector(`[data-m2op="a"][data-k="${k}"]`), T2 = box.querySelector(`[data-m2op="t"][data-k="${k}"]`);
    return { k, id, a: A2 ? +A2.value / 100 : 1, t: T2 ? +T2.value / 100 : 0, box }; }
  function m2OpacGrava(k, id, a, t) { M2.prev = null; a = Math.round(a * 100) / 100; t = Math.round(t * 100) / 100;
    if (k === 'bg') vtOp({ t: 'cfg', set: { m2bg: { m2a: a, m2t: t } } }); else if (propDe(id)) vtOp({ t: 'prop~', id, set: { m2a: a, m2t: t } }); vtDesenha(); }
  document.addEventListener('input', ev => { const el = ev.target; if (!el.dataset || !el.dataset.m2op) return; const v = m2OpacLe(el);
    const o = v.box.querySelector(`#${el.id}-o`); if (o) o.textContent = el.value + '%';
    M2.prev = { k: v.k, id: v.id, a: v.a, t: v.t }; VT.opVer = (VT.opVer | 0) + 1; vtDesenha(); });
  document.addEventListener('change', ev => { const el = ev.target; if (!el.dataset || !el.dataset.m2op) return; const v = m2OpacLe(el); m2OpacGrava(v.k, v.id, v.a, v.t); });
  A['m2-opac0'] = el => { m2OpacGrava(el.dataset.k, el.dataset.id, 1, 0); const box = el.closest('.m2-pop'); if (box) { box.querySelectorAll('[data-m2op]').forEach(i => { i.value = i.dataset.m2op === 'a' ? 100 : 0; const o = box.querySelector(`#${i.id}-o`); if (o) o.textContent = i.value + '%'; }); } };
  function m2OpacAbre(k, id, x, y) { if (!gm()) return; const o = k === 'bg' ? null : propDe(id); if (k !== 'bg' && !o) return;
    const nome = k === 'bg' ? 'Imagem de fundo' : (o.nome || (o.tipo === 'mapa' ? 'Mapa' : 'Imagem'));
    m2PopAbre(`<h4>${m2Svg('opac')}Opacidade e tom</h4><p class="m2-dica">${esc(nome)}: clareie ou escureça para destacar os tokens.</p>${m2OpacHtml(k, id)}<div class="m2-bts"><button type="button" class="m2-bt pri" data-act="m2-popx">Pronto</button></div>`, x, y, { rot: 'Opacidade e tom: ' + nome }); }
  A['m2-opac'] = el => { const id = (el && el.dataset && el.dataset.id) || VT.propSel; const p = propDe(id); if (!p) return; const r = VT.cv.getBoundingClientRect(), [sx, sy] = vtTela(p.x, p.y); m2OpacAbre('prop', id, r.left + sx, r.top + sy); };

  /* ---------- 15. cor de fundo da cena: o fundo da camada base usa a cor da cena ---------- */
  function m2PatchBase() { const BC = VT.baseC; if (!BC || !BC.cv || BC.cv.__m2) return false; const x = BC.cv.getContext('2d'), fr = x.fillRect;
    x.fillRect = function (a, b, c, d) { if (M2.fundo && this.fillStyle === FUNDO0) { this.fillStyle = M2.fundo; const r = fr.call(this, a, b, c, d); this.fillStyle = FUNDO0; return r; } return fr.call(this, a, b, c, d); };
    BC.cv.__m2 = true; return true; }

  /* ---------- 22. unidades: troca o texto das medidas no mapa ---------- */
  const m2Un = st => (st && st.grid && st.grid.m2un) || 'm';
  function m2Med(m, st) { st = st || stA(); const u = m2Un(st);
    if (u === 'ft') return `${fmtN(Math.round(m / PE * 10) / 10)} pés`;
    if (u === 'casa') { const q = Math.round(m / vtEsc(st) * 10) / 10; return `${fmtN(q)} ${vtCelN(st, q)}`; }
    return `${fmtN(m)} m`; }
  function m2UnTxt(s) { const st = stA(); if (!st || typeof s !== 'string' || s.indexOf(' m') < 0) return s; const u = m2Un(st); if (u === 'm') return s; let m;
    if ((m = s.match(/^(Total )?([\d,]+) m \(([\d,]+) ([^)]+)\)$/))) return u === 'ft' ? `${m[1] || ''}${m2Med(num(m[2]), st)} (${m[3]} ${m[4]})` : `${m[1] || ''}${m[3]} ${m[4]}`;
    if ((m = s.match(/^([\d,]+) m( de ([\d,]+) m)?$/))) return m2Med(num(m[1]), st) + (m[2] ? ' de ' + m2Med(num(m[3]), st) : '');
    return s; }
  function m2PatchTexto(c) { if (!c || c.__m2) return; const ft = c.fillText, mt = c.measureText; c.__m2 = true;
    c.fillText = function (s, x, y, w) { if (M2.un !== 'm') s = m2UnTxt(s); return w === undefined ? ft.call(this, s, x, y) : ft.call(this, s, x, y, w); };
    c.measureText = function (s) { if (M2.un !== 'm') s = m2UnTxt(s); return mt.call(this, s); }; }

  /* ---------- 17. minimapa ---------- */
  const miniOn = () => { try { const v = localStorage.getItem('fm:m2mini'); return v == null ? !cel() : v === '1'; } catch (e) { return !cel(); } };
  function m2Limites(st) { const g = st.grid.size || 70; let x0 = 0, y0 = 0, x1 = st.bg.w || 1400, y1 = st.bg.h || 1000;
    (st.props || []).filter(o => o.tipo === 'mapa' && (gm() || !o.oculto)).forEach(o => { const r = Math.hypot(o.w, o.h) / 2, rr = o.rot ? r : 0, hw = rr || o.w / 2, hh = rr || o.h / 2; x0 = Math.min(x0, o.x - hw); y0 = Math.min(y0, o.y - hh); x1 = Math.max(x1, o.x + hw); y1 = Math.max(y1, o.y + hh); });
    (st.tokens || []).filter(t => vtVisivel(t)).forEach(t => { const r = (t.tam || 1) * g / 2; x0 = Math.min(x0, t.x - r); y0 = Math.min(y0, t.y - r); x1 = Math.max(x1, t.x + r); y1 = Math.max(y1, t.y + r); });
    const p = Math.max(x1 - x0, y1 - y0) * 0.03; return { x: x0 - p, y: y0 - p, w: x1 - x0 + 2 * p, h: y1 - y0 + 2 * p }; }
  function m2MiniEl() { const stg = document.getElementById('vt-stage'); if (!stg) return null; let el = document.getElementById('m2-mini');
    if (!miniOn() || !VT.st) { if (el) el.remove(); return null; }
    if (!el) { const W = cel() ? 150 : 200, H = cel() ? 100 : 130;
      stg.insertAdjacentHTML('beforeend', `<div class="m2-mini" id="m2-mini" role="region" aria-label="Minimapa"><button type="button" class="m2-mini-b" id="m2-mini-b" aria-label="Minimapa: clique num ponto para levar a vista até lá. Setas movem a vista; Home mostra o mapa inteiro." aria-describedby="m2-mini-d"><canvas width="${W * dpr()}" height="${H * dpr()}" style="width:${W}px;height:${H}px" aria-hidden="true"></canvas></button><span id="m2-mini-d" hidden>O retângulo claro é a parte do mapa que está na tela.</span><button type="button" class="m2-mini-x" data-act="m2-mini" aria-label="Esconder o minimapa" title="Esconder o minimapa">×</button></div>`);
      el = document.getElementById('m2-mini'); M2.miniK = ''; }
    return el; }
  function m2MiniThumb(st) { const el = m2MiniEl(); if (!el) return null; const cv = el.querySelector('canvas'), W = cv.width, H = cv.height;
    const imgs = [st.bg.url, ...(st.props || []).filter(o => o.tipo === 'mapa').map(o => o.url)].map(u => u && vtImg(u) ? 1 : 0).join('');
    const k = [VT.opVer | 0, imgs, W, H, gm(), st.m2fundo || ''].join('|');
    if (M2.mini && M2.miniK === k) return M2.mini;
    const agora = performance.now(); if (M2.mini && agora - M2.miniT < 300) { clearTimeout(M2.miniTo); M2.miniTo = setTimeout(vtDesenha, 320); return M2.mini; }
    M2.miniT = agora; M2.miniK = k; const b = m2Limites(st), s = Math.min(W / b.w, H / b.h), ox = (W - b.w * s) / 2, oy = (H - b.h * s) / 2;
    const o = (M2.mini && M2.mini.c) || document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.clearRect(0, 0, W, H);
    x.fillStyle = '#121016'; x.fillRect(0, 0, W, H); x.fillStyle = st.m2fundo || FUNDO0; x.fillRect(ox, oy, b.w * s, b.h * s);
    const P = (wx, wy) => [ox + (wx - b.x) * s, oy + (wy - b.y) * s], escondeImg = !gm() && st.nevoa && st.nevoa.on;
    if (!escondeImg) { const bi = st.bg.url && vtImg(st.bg.url); if (bi) { const [a, c] = P(0, 0); x.drawImage(bi, a, c, (st.bg.w || 1400) * s, (st.bg.h || 1000) * s); }
      vtOrd((st.props || []).filter(p => p.tipo === 'mapa' && (gm() || !p.oculto))).forEach(p => { const im = vtImg(p.url); if (!im) return; const [a, c] = P(p.x, p.y); x.save(); x.translate(a, c); x.rotate((p.rot || 0) * Math.PI / 180); x.drawImage(im, -p.w * s / 2, -p.h * s / 2, p.w * s, p.h * s); x.restore(); }); }
    else { x.strokeStyle = 'rgba(255,255,255,.25)'; const [a, c] = P(0, 0); x.strokeRect(a, c, (st.bg.w || 1400) * s, (st.bg.h || 1000) * s); }
    const g = st.grid.size || 70; (st.tokens || []).filter(t => vtVisivel(t)).forEach(t => { const [a, c] = P(t.x, t.y); x.beginPath(); x.arc(a, c, Math.max(2.5 * dpr(), (t.tam || 1) * g / 2 * s), 0, Math.PI * 2); x.fillStyle = t.cor || '#7c3aed'; x.fill(); x.lineWidth = 1; x.strokeStyle = '#fff'; x.stroke(); });
    M2.mini = { c: o, b, s, ox, oy, W, H }; return M2.mini; }
  function m2MiniVista() { const st = stA(); if (!st || M2.exportando) return; const m = m2MiniThumb(st); if (!m) return; const cv = document.querySelector('#m2-mini canvas'); if (!cv) return; const x = cv.getContext('2d');
    x.clearRect(0, 0, m.W, m.H); x.drawImage(m.c, 0, 0); const [W, H] = telaWH(), z = VT.view.z, d = dpr();
    const a = m.ox + (VT.view.x - m.b.x) * m.s, b = m.oy + (VT.view.y - m.b.y) * m.s, w = W / z * m.s, h = H / z * m.s;
    x.save(); x.beginPath(); x.rect(0, 0, m.W, m.H); x.clip(); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(a, b, w, h); x.strokeStyle = '#ff9bab'; x.lineWidth = 2 * d; x.strokeRect(a, b, w, h); x.restore(); }
  function m2MiniVai(px, py) { const m = M2.mini; if (!m || !VT.st) return; if (m2Preso()) { toast('A vista está seguindo o mestre.'); return; } const [W, H] = telaWH(), z = VT.view.z;
    const wx = m.b.x + (px - m.ox) / m.s, wy = m.b.y + (py - m.oy) / m.s; VT.view = { ...VT.view, x: wx - W / 2 / z, y: wy - H / 2 / z, _ok: true }; vtDesenha(); }
  document.addEventListener('pointerdown', ev => { const b = ev.target.closest && ev.target.closest('#m2-mini-b'); if (!b || ev.button > 0) return; ev.preventDefault(); const cv = b.querySelector('canvas');
    const vai = e => { const r = cv.getBoundingClientRect(); m2MiniVai((e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height); };
    vai(ev); try { b.setPointerCapture(ev.pointerId); } catch (e) { fmLog('vtt-mais2.js:254', e); }
    const mv = e => vai(e), up = () => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); };
    b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); });
  document.addEventListener('keydown', ev => { if (!ev.target || ev.target.id !== 'm2-mini-b' || !VT.st) return; const [W, H] = telaWH(), z = VT.view.z, dx = W / z * 0.15, dy = H / z * 0.15;
    const mv = { ArrowLeft: [-dx, 0], ArrowRight: [dx, 0], ArrowUp: [0, -dy], ArrowDown: [0, dy] }[ev.key];
    if (mv) { ev.preventDefault(); ev.stopPropagation(); if (m2Preso()) return; VT.view = { ...VT.view, x: VT.view.x + mv[0], y: VT.view.y + mv[1], _ok: true }; vtDesenha(); }
    else if (ev.key === 'Home') { ev.preventDefault(); if (!m2Preso()) { vtCentra(); vtDesenha(); } } }, true);
  A['m2-mini'] = () => { const on = !miniOn(); try { localStorage.setItem('fm:m2mini', on ? '1' : '0'); } catch (e) { fmLog('vtt-mais2.js:261', e); } const mm = document.querySelector('#modal .vt-menu'); if (mm) closeModal();
    m2MiniEl(); M2.miniK = ''; vtDesenha(); toast(on ? 'Minimapa no canto do mapa' : 'Minimapa escondido (volte pelo menu da sala)'); if (on) setTimeout(() => { const b = document.getElementById('m2-mini-b'); if (b) b.focus(); }, 60); };

  /* ---------- 18. tela cheia ---------- */
  const telaOk = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const telaEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  A['m2-tela'] = () => { if (document.querySelector('#modal .vt-menu')) closeModal();
    if (!telaOk()) { toast('Este navegador não deixa a página ficar em tela cheia. No celular, use "Adicionar à tela inicial".'); return; }
    try { if (telaEl()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } else { const r = document.documentElement, f = r.requestFullscreen || r.webkitRequestFullscreen; const p = f.call(r); if (p && p.catch) p.catch(() => toast('Não foi possível entrar em tela cheia.')); } } catch (e) { toast('Não foi possível entrar em tela cheia.'); } };
  function m2TelaBotao() { const bar = document.querySelector('.vt-bar'); if (!bar || !telaOk()) return; let b = bar.querySelector('.m2-telab'); const on = !!telaEl();
    if (!b) { const z = bar.querySelector('[data-act="vt-zoom"]'); bar.insertAdjacentHTML('beforeend', '<button type="button" class="btn ghost sm m2-telab" data-act="m2-tela" aria-keyshortcuts="F"></button>'); b = bar.querySelector('.m2-telab'); if (z) z.before(b); b.dataset.on = ''; }
    if (b.dataset.on !== String(on)) { b.dataset.on = String(on); b.innerHTML = m2Svg(on ? 'sai' : 'cheia'); const n = on ? 'Sair da tela cheia (F)' : 'Tela cheia (F)'; b.setAttribute('aria-label', on ? 'Sair da tela cheia' : 'Tela cheia'); b.title = n; b.setAttribute('aria-pressed', String(on)); } }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(n => document.addEventListener(n, () => { m2TelaBotao(); setTimeout(vtDesenha, 50); }));
  document.addEventListener('keydown', ev => { if ((ev.key !== 'f' && ev.key !== 'F') || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey || !document.getElementById('vt') || document.querySelector('#modal.on') || digitando()) return; ev.preventDefault(); A['m2-tela'](); });

  /* ---------- 19. número da vez no token ---------- */
  function m2IniMapa(st) {
    if (st.ini && st.ini.on && (st.ini.ordem || []).length) { const m = {}; st.ini.ordem.forEach((x, i) => { m[x.id] = i + 1; }); const v = st.ini.ordem[st.ini.turno]; return { m, vez: v ? v.id : '' }; }
    if (!vivo() || gm()) { let ms; try { ms = meta().mesa; } catch (e) { ms = null; } const L = (ms && ms.list) || []; if (!L.length) return null; const m = {}; let vez = '';
      (st.tokens || []).forEach(t => { if (!t.mesa) return; const i = L.findIndex(x => x.id === t.mesa); if (i >= 0) { m[t.id] = i + 1; if (i === (ms.turn | 0)) vez = t.id; } }); return Object.keys(m).length ? { m, vez } : null; }
    return st.m2ini || null; }
  setInterval(() => { const st = stA(); if (!st || !vivo() || !gm() || !document.getElementById('vt') || (st.ini && st.ini.on)) return; const r = m2IniMapa(st), j = JSON.stringify(r || null);
    if (j !== JSON.stringify(st.m2ini || null) && j !== M2.iniUlt) { M2.iniUlt = j; vtOp({ t: 'm2-ini', m: r }); } }, 1500);

  /* ---------- 20. rolagem rápida ---------- */
  function m2Rolagens(t) { const r = t.r || {}, L = [];
    if (r.ini != null) L.push({ g: 'Iniciativa', n: 'Iniciativa', b: +r.ini || 0 });
    (r.atk || []).forEach((o, i) => L.push({ g: 'Ataques', n: o.n || 'Ataque', b: +o.b || 0, dano: o.dano || '', atk: i }));
    Object.entries(r.tr || {}).forEach(([n, b]) => L.push({ g: 'Testes de resistência', n, b: +b || 0, tr: 1 }));
    Object.entries(r.per || {}).sort((a, b) => a[0].localeCompare(b[0])).forEach(([n, b]) => L.push({ g: 'Perícias', n, b: +b || 0 }));
    L.push({ g: 'Dado livre', n: '1d20', b: 0, livre: 1 }); return L; }
  function m2Rola(t, it) { if (!t || !ehDono(t)) return; if (!pode('dados')) { toast('O mestre não liberou rolar dados no mapa.'); return; }
    const nat = typeof d20v === 'function' ? d20v() : 1 + Math.floor(Math.random() * 20), vt = typeof vtVantTxt === 'function' ? vtVantTxt() : '', tot = nat + it.b;
    const rot = it.tr ? 'TR de ' + it.n : it.n; let txt = `${t.nome}: ${rot} → d20 ${nat}${vt} ${sig(it.b)} = ${tot}`, bal = `${it.livre ? '1d20' : it.n}: ${tot}`;
    if (it.dano) { const d = rollExpr(it.dano); if (d) { txt += ` · dano ${it.dano} = ${d.total}`; bal += ` · dano ${d.total}`; } }
    if (nat === 20) bal += ' (20!)'; else if (nat === 1) bal += ' (1!)';
    vtOp({ t: 'm2-rola', id: t.id, txt, bal, k: nat === 20 ? 'crit' : nat === 1 ? 'fail' : '', n: uid() }); vtDesenha(); }
  function m2RolarAbre(id, x, y) { const t = tokDe(id); if (!t) return; if (!ehDono(t)) { toast('Só o dono do token ou o mestre rola por ele.'); return; }
    const L = m2Rolagens(t); let g0 = '';
    const h = `<p class="m2-mtit" aria-hidden="true">Rolar: ${esc(t.nome || 'Token')}</p>${t.r ? '' : '<p class="m2-msub">Sem ficha ligada</p>'}` + L.map((it, i) => { const sub = it.g !== g0 ? `<div class="m2-msub" role="presentation">${esc(it.g)}</div>` : ''; g0 = it.g;
      return `${sub}<button type="button" role="menuitem" tabindex="-1" data-m2rola="${i}">${esc(it.n)}<small>${it.livre ? '' : sig(it.b)}${it.dano ? ' · ' + esc(it.dano) : ''}</small></button>`; }).join('');
    const p = m2PopAbre(h, x, y, { role: 'menu', cls: 'm2-menu', rot: 'Rolar por ' + (t.nome || 'token') }); if (!p) return; M2.rolaL = L; M2.rolaId = id; }
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('#m2-pop [data-m2rola]'); if (!b || m2PopEngole()) return; const t = tokDe(M2.rolaId), it = (M2.rolaL || [])[+b.dataset.m2rola]; m2PopFecha(); if (t && it) m2Rola(t, it); });
  A['m2-rolar'] = el => { const id = (el && el.dataset && el.dataset.id) || VT.sel, t = tokDe(id); if (!t) return; const r = VT.cv.getBoundingClientRect(), [sx, sy] = vtTela(t.x, t.y); M2.popVoltaForcada = el && el.tagName ? el : null; m2RolarAbre(id, r.left + sx, r.top + sy); };
  function m2BalVis(st, t) { const b = st.m2bal && st.m2bal[t.id]; if (!b || !b.txt) return null; if (Date.now() - (b.t || 0) > 60000) return null; const k = t.id + ':' + b.n, ag = performance.now();
    if (!M2.balVisto[k]) { M2.balVisto[k] = ag; setTimeout(vtDesenha, 6100); } return ag - M2.balVisto[k] < 6000 ? b.txt : null; }

  /* ---------- 16. alfinetes de nota ---------- */
  const PIN_CORES = [['#facc15', 'Amarelo'], ['#38bdf8', 'Azul'], ['#4ade80', 'Verde'], ['#f472b6', 'Rosa']];
  const pinVe = p => gm() || !p.gm;
  const pinEdita = p => gm() || (p.autor && p.autor === VT_ME);
  function m2PinEm(cx, cy, tol) { const st = stA(); if (!st || !st.m2pins || !VT.cv) return null; const r = VT.cv.getBoundingClientRect(); tol = tol || 16;
    return st.m2pins.slice().reverse().find(p => { if (!pinVe(p)) return false; const [sx, sy] = vtTela(p.x, p.y); return Math.hypot(r.left + sx - cx, r.top + sy - 17 - cy) <= tol; }) || null; }
  function m2PinModo(on) { M2.modoPin = !!on; const b = document.querySelector('.m2-pinb'); if (b) b.setAttribute('aria-pressed', String(M2.modoPin));
    if (typeof vtHint === 'function') vtHint(on ? (matchMedia('(hover:none)').matches ? 'Toque no mapa para pôr o alfinete. ' : 'Clique no mapa para pôr o alfinete. ') + 'Esc cancela.' : ''); if (VT.cv) VT.cv.style.cursor = on ? 'crosshair' : ''; }
  function m2PinEditor(p, x, y, novo) { const g = gm(), cor = p.cor || PIN_CORES[0][0];
    m2PopAbre(`<h4>${m2Svg('pin')}${novo ? 'Novo alfinete' : 'Editar alfinete'}</h4><label class="m2-fld" for="m2-pin-t"><span>Texto da nota</span></label><textarea id="m2-pin-t" maxlength="400" placeholder="Ex.: porta secreta atrás da estante">${esc(p.txt || '')}</textarea>
      <fieldset class="m2-cores"><legend>Cor</legend>${PIN_CORES.map(([c, n]) => `<label title="${n}"><input type="radio" name="m2-pin-c" value="${c}" ${c === cor ? 'checked' : ''} aria-label="${n}"><span style="background:${c}"></span></label>`).join('')}</fieldset>
      ${g ? `<label class="m2-chk"><input type="checkbox" id="m2-pin-gm" ${p.gm ? 'checked' : ''}> Só o mestre vê</label>` : ''}
      <div class="m2-bts"><button type="button" class="m2-bt pri" data-act="m2-pinsalva">Salvar</button>${novo ? '' : '<button type="button" class="m2-bt perigo" data-act="m2-pinapaga">Apagar</button>'}<button type="button" class="m2-bt" data-act="m2-popx">Cancelar</button></div>`, x, y, { rot: novo ? 'Novo alfinete' : 'Editar alfinete', foco: '#m2-pin-t' });
    M2.pinEd = { id: p.id, x: p.x, y: p.y, novo: !!novo }; }
  function m2PinVer(p, x, y) { const ed = pinEdita(p);
    m2PopAbre(`<h4>${m2Svg('pin')}Nota no mapa${p.gm ? ' <small class="m2-dica">(só o mestre vê)</small>' : ''}</h4><p class="m2-txt">${esc(p.txt || '(sem texto)')}</p>
      <div class="m2-bts">${ed ? '<button type="button" class="m2-bt" data-act="m2-pined">Editar</button><button type="button" class="m2-bt perigo" data-act="m2-pinapaga">Apagar</button>' : ''}<button type="button" class="m2-bt pri" data-act="m2-popx">Fechar</button></div>`, x, y, { rot: 'Nota no mapa' });
    M2.pinEd = { id: p.id, x: p.x, y: p.y, novo: false }; M2.pinAberto = p.id; vtDesenha(); }
  A['m2-pinsalva'] = () => { const e = M2.pinEd, p = document.getElementById('m2-pop'); if (!e || !p) return; const txt = (p.querySelector('#m2-pin-t').value || '').trim().slice(0, 400), c = (p.querySelector('input[name=m2-pin-c]:checked') || {}).value || PIN_CORES[0][0], g = !!(p.querySelector('#m2-pin-gm') || {}).checked;
    if (!txt) { toast('Escreva o texto da nota.'); p.querySelector('#m2-pin-t').focus(); return; }
    if (e.novo) vtOp({ t: 'm2-pin+', p: { id: uid(), x: Math.round(e.x), y: Math.round(e.y), txt, cor: c, gm: g, autor: VT_ME } }); else vtOp({ t: 'm2-pin~', id: e.id, set: { txt, cor: c, gm: g } });
    M2.pinEd = null; m2PopFecha(); toast(e.novo ? 'Alfinete no mapa' : 'Alfinete salvo'); vtDesenha(); };
  A['m2-pinapaga'] = () => { const e = M2.pinEd; if (!e) return; vtOp({ t: 'm2-pin-', id: e.id }); M2.pinEd = null; m2PopFecha(); toast('Alfinete apagado'); vtDesenha(); };
  A['m2-pined'] = () => { const e = M2.pinEd, p = e && (stA().m2pins || []).find(x => x.id === e.id), box = document.getElementById('m2-pop'); if (!p || !box) return; const r = box.getBoundingClientRect(); m2PinEditor(p, r.left, r.top, false); };
  function m2PinCentro() { const [W, H] = telaWH(); return vtMundo(W / 2, H / 2); }
  A['m2-pins'] = el => { if (M2.modoPin) { m2PinModo(false); return; } const st = stA(); if (!st) return; const ab = document.getElementById('m2-pop'); if (ab && ab.getAttribute('aria-label') === 'Alfinetes de nota') { m2PopFecha(); return; } const L = (st.m2pins || []).filter(pinVe), b = el && el.getBoundingClientRect ? el.getBoundingClientRect() : { left: innerWidth / 2, top: 80 };
    const pd = pode('desenho');
    m2PopAbre(`<h4>${m2Svg('pin')}Alfinetes de nota</h4><p class="m2-dica">Marque um ponto do mapa com um texto curto. ${matchMedia('(hover:none)').matches ? 'Toque' : 'Clique'} no alfinete para ler.</p>
      ${pd ? `<div class="m2-bts"><button type="button" class="m2-bt pri" data-act="m2-pinpor">Pôr no mapa</button><button type="button" class="m2-bt" data-act="m2-pincentro">Pôr no centro da tela</button></div>` : '<p class="m2-dica">O mestre não liberou anotações dos jogadores.</p>'}
      ${L.length ? `<ul class="m2-lista" aria-label="Alfinetes no mapa">${L.map(p => `<li><button type="button" class="m2-bt" data-act="m2-pinvai" data-id="${esc(p.id)}"><span style="color:${p.cor || '#facc15'}" aria-hidden="true">●</span> ${esc((p.txt || '').split('\n')[0].slice(0, 40) || 'Sem texto')}${p.gm ? ' (só mestre)' : ''}</button></li>`).join('')}</ul>` : '<p class="m2-dica">Nenhum alfinete nesta cena.</p>'}`,
      b.left - 330, b.top, { rot: 'Alfinetes de nota', volta: el }); const bt = document.querySelector('.m2-pinb'); if (bt) bt.setAttribute('aria-expanded', 'true'); };
  A['m2-pinpor'] = () => { m2PopFecha(false); m2PinModo(true); };
  A['m2-pincentro'] = () => { const [x, y] = m2PinCentro(), r = VT.cv.getBoundingClientRect(), [W, H] = telaWH(); m2PinEditor({ id: '', x, y }, r.left + W / 2, r.top + H / 2, true); };
  A['m2-pinvai'] = el => { const p = (stA().m2pins || []).find(x => x.id === el.dataset.id); if (!p) return; if (!m2Preso()) { const [W, H] = telaWH(); VT.view = { ...VT.view, x: p.x - W / 2 / VT.view.z, y: p.y - H / 2 / VT.view.z, _ok: true }; vtDesenha(); }
    const r = VT.cv.getBoundingClientRect(), [sx, sy] = vtTela(p.x, p.y); m2PinVer(p, r.left + sx, r.top + sy); };

  /* ---------- 21. borracha ---------- */
  function m2BorrachaLiga(on) { M2.borracha = !!on; M2.borr = null; document.querySelectorAll('[data-act="m2-borracha"]').forEach(b => b.setAttribute('aria-pressed', String(M2.borracha)));
    if (VT.cv) VT.cv.style.cursor = M2.borracha ? 'cell' : ''; if (typeof vtHint === 'function') vtHint(M2.borracha ? 'Borracha: passe sobre o traço para apagar. E ou Esc desliga.' : ''); vtDesenha(); }
  A['m2-borracha'] = () => { if (VT.tool !== 'desenho') A['vt-tool']({ dataset: { t: 'desenho' } }); m2BorrachaLiga(!M2.borracha); };
  function m2BorrAcerta(wx, wy) { const st = stA(), z = VT.view.z, B = M2.borr; (st.desenhos || []).forEach(d => { if (!B.ids.has(d.id) && vtPodeDes(d) && vtDesAcerta(d, wx, wy, (cel() ? 14 : 9) / z)) B.ids.add(d.id); }); }

  /* ---------- ponteiro no mapa (antes dos outros: alfinetes e borracha) ---------- */
  window.addEventListener('pointerdown', ev => { const cv = ev.target; if (!cv || cv.id !== 'vt-cv' || !VT.st || ev.button > 0) return;
    const r = cv.getBoundingClientRect(), [wx, wy] = vtMundo(ev.clientX - r.left, ev.clientY - r.top), para = () => { ev.stopImmediatePropagation(); ev.preventDefault(); }, toque = ev.pointerType !== 'mouse';
    if (M2.borr && !ev.isPrimary) { M2.borr = null; vtDesenha(); return; }
    if (M2.modoPin && ev.isPrimary) { para(); m2PinModo(false); m2PinEditor({ id: '', x: wx, y: wy }, ev.clientX, ev.clientY, true); M2.popToque = toque; return; }
    const p = ev.isPrimary && m2PinEm(ev.clientX, ev.clientY, toque ? 24 : 16);
    if (p) { para(); const x0 = ev.clientX, y0 = ev.clientY, ox = p.x, oy = p.y; let moveu = false;
      const mv = e => { if (e.pointerId !== ev.pointerId) return; if (!moveu && Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return; if (!pinEdita(p)) return; moveu = true; const [a, b] = vtMundo(e.clientX - r.left, e.clientY - r.top); p.x = ox + (a - wx); p.y = oy + (b - wy); vtDesenha(); };
      const up = e => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true);
        if (moveu) { const nx = Math.round(p.x), ny = Math.round(p.y); p.x = ox; p.y = oy; vtOp({ t: 'm2-pin~', id: p.id, set: { x: nx, y: ny } }); }
        else { m2PinVer(p, x0, y0); M2.popToque = toque; } vtDesenha(); };
      window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true); return; }
    if (VT.tool === 'desenho' && M2.borracha && ev.isPrimary) { para(); M2.borr = { ids: new Set(), x: wx, y: wy }; m2BorrAcerta(wx, wy); vtDesenha();
      const mv = e => { if (e.pointerId !== ev.pointerId || !M2.borr) return; const [a, b] = vtMundo(e.clientX - r.left, e.clientY - r.top); const B = M2.borr, n = Math.max(1, Math.ceil(Math.hypot(a - B.x, b - B.y) / 8));
        for (let i = 1; i <= n; i++) m2BorrAcerta(B.x + (a - B.x) * i / n, B.y + (b - B.y) * i / n); B.x = a; B.y = b; vtDesenha(); };
      const up = () => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true);
        const B = M2.borr; M2.borr = null; if (B && B.ids.size) { const ids = [...B.ids]; if (ids.includes(VT.desSel)) VT.desSel = null; vtOp({ t: 'm2-apaga', ids }); toast(ids.length === 1 ? 'Traço apagado' : `${ids.length} traços apagados`); } vtDesenha(); };
      window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true); }
  }, true);
  /* cursor de mão sobre alfinete (mouse), sem custo: só no movimento livre */
  let m2CurRaf = 0; window.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse' || ev.buttons || !ev.target || ev.target.id !== 'vt-cv' || m2CurRaf || !(stA() && (stA().m2pins || []).length)) return;
    m2CurRaf = requestAnimationFrame(() => { m2CurRaf = 0; if (M2.modoPin || M2.borracha) return; const p = m2PinEm(ev.clientX, ev.clientY); ev.target.style.cursor = p ? 'pointer' : ''; ev.target.title = p ? 'Alfinete: ' + (p.txt || '').slice(0, 60) : ''; }); });
  document.addEventListener('keydown', ev => { if (!document.getElementById('vt') || digitando()) return;
    if (ev.key === 'Escape' && (M2.modoPin || M2.borracha) && !document.getElementById('m2-pop')) { if (M2.modoPin) m2PinModo(false); if (M2.borracha) m2BorrachaLiga(false); return; }
    if ((ev.key === 'e' || ev.key === 'E') && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.shiftKey && VT.tool === 'desenho' && !document.querySelector('#modal.on')) { ev.preventDefault(); m2BorrachaLiga(!M2.borracha); } });
  const _m2Tool = A['vt-tool']; A['vt-tool'] = function (el) { const r = _m2Tool.apply(this, arguments); if (VT.tool !== 'desenho' && M2.borracha) m2BorrachaLiga(false); return r; };

  /* ---------- janelinha (dialog ou menu) ---------- */
  function m2PopAbre(html, x, y, o) { o = o || {}; m2PopFecha(false); const p = document.createElement('div'); p.id = 'm2-pop'; p.className = 'm2-pop ' + (o.cls || ''); p.setAttribute('role', o.role || 'dialog'); p.setAttribute('aria-label', o.rot || 'Opções'); if ((o.role || 'dialog') === 'dialog') p.setAttribute('aria-modal', 'false');
    p.innerHTML = html; document.body.appendChild(p); const R = p.getBoundingClientRect(), W = innerWidth, H = innerHeight; let px = x + 14, py = y - R.height / 2;
    if (px + R.width > W - 8) px = x - R.width - 14; if (px < 8) { px = Math.max(8, Math.min(W - R.width - 8, x - R.width / 2)); py = y - R.height - 30 >= 8 ? y - R.height - 30 : y + 34; }
    p.style.left = Math.max(8, Math.min(px, W - R.width - 8)) + 'px'; p.style.top = Math.max(8, Math.min(py, H - R.height - 8)) + 'px';
    M2.pop = o; M2.popT0 = performance.now(); M2.popToque = false; M2.popVolta = o.volta || M2.popVoltaForcada || (document.activeElement !== document.body ? document.activeElement : null); M2.popVoltaForcada = null;
    const f = (o.foco && p.querySelector(o.foco)) || p.querySelector(o.role === 'menu' ? '[role=menuitem]' : 'button, input, textarea, select'); if (f) f.focus({ preventScroll: true }); return p; }
  function m2PopFecha(foca) { const p = document.getElementById('m2-pop'); if (!p) return; p.remove(); const v = M2.popVolta; M2.pop = null; M2.popVolta = null; M2.pinAberto = null; M2.prev = null;
    const bt = document.querySelector('.m2-pinb'); if (bt) bt.setAttribute('aria-expanded', 'false'); vtDesenha();
    if (foca !== false) { if (v && document.contains(v)) v.focus({ preventScroll: true }); else if (VT.cv && document.contains(VT.cv)) VT.cv.focus({ preventScroll: true }); } }
  const m2PopEngole = () => M2.popToque && performance.now() - M2.popT0 < 450;
  A['m2-popx'] = () => m2PopFecha();
  window.addEventListener('keydown', ev => { const p = document.getElementById('m2-pop'); if (!p) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); m2PopFecha(); return; }
    if (p.getAttribute('role') === 'menu' && p.contains(document.activeElement)) { const it = [...p.querySelectorAll('[role=menuitem]')], i = it.indexOf(document.activeElement), vai = j => { ev.preventDefault(); ev.stopImmediatePropagation(); it[(j + it.length) % it.length].focus(); };
      if (ev.key === 'ArrowDown') vai(i + 1); else if (ev.key === 'ArrowUp') vai(i - 1); else if (ev.key === 'Home') vai(0); else if (ev.key === 'End') vai(it.length - 1); else if (ev.key === 'Tab') { ev.preventDefault(); m2PopFecha(); } return; }
    if (ev.key === 'Tab' && p.contains(document.activeElement)) { const F = [...p.querySelectorAll('button, input, textarea, select, [tabindex="0"]')].filter(e => !e.disabled && e.offsetParent !== null); if (!F.length) return; const a = F[0], z = F[F.length - 1];
      if (ev.shiftKey && document.activeElement === a) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); } }
    if (!['INPUT', 'TEXTAREA', 'SELECT'].includes((document.activeElement || {}).tagName) && p.contains(document.activeElement)) ev.stopPropagation(); }, true);
  document.addEventListener('pointerdown', ev => { const p = document.getElementById('m2-pop'); if (!p || p.contains(ev.target) || performance.now() - M2.popT0 < 60) return; if (ev.target.closest && ev.target.closest('.m2-pinb')) return; m2PopFecha(false); }, true);
  window.addEventListener('click', ev => { const p = document.getElementById('m2-pop'); if (p && p.contains(ev.target) && m2PopEngole()) { ev.preventDefault(); ev.stopImmediatePropagation(); } }, true);
  window.addEventListener('hashchange', () => { m2PopFecha(false); m2PinModo(false); if (M2.borracha) m2BorrachaLiga(false); });

  /* ---------- 25. seguir o mestre ---------- */
  const m2Seg = st => st && st.m2seg && st.m2seg.on && st.m2seg.r ? st.m2seg : null;
  const m2Preso = () => vivo() && !gm() && !!m2Seg(stA());
  const m2Ret = () => { const [W, H] = telaWH(), z = VT.view.z; return [VT.view.x, VT.view.y, W / z, H / z].map(v => Math.round(v)); };
  function m2SegueAplica() { if (!m2Preso() || M2.exportando) return; const r = stA().m2seg.r, [W, H] = telaWH(); if (!W || !H) return; const z = Math.max(0.1, Math.min(8, Math.min(W / r[2], H / r[3])));
    const x = r[0] + r[2] / 2 - W / 2 / z, y = r[1] + r[3] / 2 - H / 2 / z; if (Math.abs(VT.view.x - x) > 0.5 || Math.abs(VT.view.y - y) > 0.5 || Math.abs(VT.view.z - z) > 0.001) VT.view = { x, y, z, _ok: true }; }
  function m2SegueEnvia() { const st = stA(); if (!vivo() || !gm() || !m2Seg(st) || M2.exportando) return; const r = m2Ret(), k = r.join(','); if (k === M2.segUlt || k === (st.m2seg.r || []).join(',')) return; M2.segUlt = k;
    clearTimeout(M2.segTo); M2.segTo = setTimeout(() => { const s = stA(); if (s && m2Seg(s) && vtGM()) vtOp({ t: 'm2-vista', r: m2Ret() }); }, 300); }
  A['m2-segue'] = () => { const st = stA(); if (!st || !gm()) return; if (!vivo()) { toast('Seguir o mestre só funciona com o mapa aberto para a mesa.'); return; } const on = !m2Seg(st); if (document.querySelector('#modal .vt-menu')) closeModal();
    M2.segUlt = ''; vtOp({ t: 'm2-segue', on, r: on ? m2Ret() : null }); toast(on ? 'Os jogadores agora seguem a sua vista' : 'Os jogadores voltaram a mover a própria vista'); m2SegChip(); };
  function m2SegChip() { const stg = document.getElementById('vt-stage'); if (!stg) return; const st = stA(), on = vivo() && !!m2Seg(st), k = on ? (gm() ? 'gm' : 'jog') : ''; let c = document.getElementById('m2-chipseg');
    if (!k) { if (c) c.remove(); return; } if (c && c.dataset.k === k) return; if (c) c.remove();
    stg.insertAdjacentHTML('beforeend', `<div class="m2-chipseg" id="m2-chipseg" data-k="${k}" role="status">${m2Svg('segue')}<span>${k === 'gm' ? 'Os jogadores seguem a sua vista' : 'Seguindo a vista do mestre'}</span>${k === 'gm' ? '<button type="button" class="m2-bt" data-act="m2-segue">Parar</button>' : ''}</div>`); }

  /* ---------- pintura: troca de imagens, extras por cima e minimapa ---------- */
  function m2PintaExtras() { const st = stA(), c = VT.cx; if (!st || !c) return; const d = dpr(), z = VT.view.z, g = st.grid.size || 70;
    c.save(); c.setTransform(d, 0, 0, d, 0, 0);
    /* borracha: traços que vão sumir */
    if (M2.borr && M2.borr.ids.size) { c.save(); c.translate(-VT.view.x * z, -VT.view.y * z); c.scale(z, z); c.globalAlpha = 0.75; c.setLineDash([6 / z, 4 / z]); c.strokeStyle = '#ef4444'; c.lineCap = c.lineJoin = 'round';
      (st.desenhos || []).filter(x => M2.borr.ids.has(x.id)).forEach(x => { c.lineWidth = (x.w || 4) + 4 / z; c.beginPath(); if (x.p) { c.moveTo(x.p[0], x.p[1]); for (let i = 2; i < x.p.length; i += 2) c.lineTo(x.p[i], x.p[i + 1]); } else { const [a, b, e, f] = vtDesCaixa(x); c.rect(a, b, e - a, f - b); } c.stroke(); }); c.restore(); }
    /* área: tamanho na unidade escolhida */
    const ar = VT.drag && VT.drag.k === 'area' ? vtAreaDe(VT.drag) : VT.areaSel && (st.areas || []).find(a => a.id === VT.areaSel);
    if (ar && ar.m) { const [sx, sy] = vtTela(ar.x, ar.y), txt = m2Med(+ar.m, st); c.font = '700 13px system-ui,sans-serif'; const tw = c.measureText(txt).width; c.fillStyle = 'rgba(0,0,0,.75)'; c.fillRect(sx - tw / 2 - 6, sy - 30, tw + 12, 22); c.fillStyle = '#fde68a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, sx, sy - 19); }
    /* ordem da iniciativa e balões de rolagem */
    const ini = st.m2iniOff ? null : m2IniMapa(st);
    (st.tokens || []).forEach(t => { if (!vtVisivel(t)) return; const r = (t.tam || 1) * g / 2;
      const n = ini && ini.m[t.id]; if (n) { const [bx, by] = vtTela(t.x - r * 0.72, t.y - r * 0.72), R = 10; c.beginPath(); c.arc(bx, by, R, 0, Math.PI * 2); const vez = ini.vez === t.id; c.fillStyle = vez ? '#facc15' : '#1b1e2b'; c.fill(); c.lineWidth = 2; c.strokeStyle = vez ? '#1b1e2b' : '#facc15'; c.stroke();
        c.fillStyle = vez ? '#1b1e2b' : '#fff'; c.font = '700 11px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), bx, by + 0.5); }
      const bal = m2BalVis(st, t); if (bal) { const [sx, sy] = vtTela(t.x, t.y - r); c.font = '700 14px system-ui,sans-serif'; const tw = c.measureText(bal).width, w = tw + 18, h = 28, x = sx - w / 2, y = sy - h - 16;
        c.fillStyle = 'rgba(17,19,30,.94)'; c.strokeStyle = '#facc15'; c.lineWidth = 2; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, 10); else c.rect(x, y, w, h); c.moveTo(sx - 7, y + h); c.lineTo(sx, y + h + 8); c.lineTo(sx + 7, y + h); c.fill(); c.stroke();
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(bal, sx, y + h / 2 + 0.5); } });
    /* alfinetes */
    (st.m2pins || []).filter(pinVe).forEach(p => { const [sx, sy] = vtTela(p.x, p.y), cy = sy - 17, on = M2.pinAberto === p.id; c.globalAlpha = p.gm ? 0.8 : 1;
      c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx - 5, sy - 7, sx - 11, cy + 5, sx - 11, cy); c.arc(sx, cy, 11, Math.PI, 0); c.bezierCurveTo(sx + 11, cy + 5, sx + 5, sy - 7, sx, sy); c.closePath();
      c.fillStyle = p.cor || '#facc15'; c.fill(); c.lineWidth = on ? 3 : 2; c.strokeStyle = on ? '#fff' : '#1b1e2b'; if (p.gm) c.setLineDash([3, 2]); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.arc(sx, cy, 4, 0, Math.PI * 2); c.fillStyle = '#1b1e2b'; c.fill(); c.globalAlpha = 1; });
    c.restore(); }
  fmExt.envolve('vtPinta', 'vtt-mais2:m2Pinta', _m2Pinta => function () { const st = VT.st; let tr = null;
    if (st && VT.cv && VT.cx) { m2SegueAplica(); M2.un = m2Un(st); M2.fundo = st.m2fundo || ''; m2PatchTexto(VT.cx); m2PatchBase(); try { tr = m2TrocaUrls(st); } catch (e) { tr = null; } }
    try { return _m2Pinta.apply(this, arguments); }
    finally { if (tr) tr.forEach(([o, u]) => { o.url = u; });
      if (st && VT.cx && VT.cv && document.body.contains(VT.cv)) { if (m2PatchBase() && M2.fundo) { VT.opVer = (VT.opVer | 0) + 1; vtDesenha(); }
        try { m2PintaExtras(); if (!M2.exportando) { m2MiniVista(); m2SegueEnvia(); m2SegChip(); } } catch (e) { console.error(e); } } } });

  /* ---------- 23. cenas com miniatura ---------- */
  const m2UrlOk = u => !!u && u !== '=' && /^(https?:|data:image|blob:)/.test(u);
  function m2CenaUrl(c) { if (!c) return ''; if (c.bg && m2UrlOk(c.bg.url)) return c.bg.url; const p = (c.props || []).find(o => o.tipo === 'mapa' && m2UrlOk(o.url)); return p ? p.url : ''; }
  function m2CenasLista(st) { const cur = { id: st.cenaId || 'c0', nome: st.cenaNome || 'Cena 1', bg: st.bg, props: st.props, tokens: st.tokens, atual: true }, L = (st.cenas || []).map(c => c.id === cur.id ? cur : c);
    if (!L.some(c => c.atual)) L.unshift(cur); return L; }
  function m2CenasHtml() { const st = stA(), L = m2CenasLista(st);
    return `<p class="muted sm">Arraste pela alça (⋮⋮) ou use as setas para mudar a ordem. A ordem vale para todos.</p><ol class="m2-cl" id="m2-cl" aria-label="Cenas, na ordem">${L.map((c, i) => { const u = m2CenaUrl(c);
      return `<li class="${c.atual ? 'on' : ''}" data-id="${esc(c.id)}"><button type="button" class="m2-alca" aria-label="Arrastar ${esc(c.nome || 'cena')}" title="Arraste para mudar a ordem" tabindex="-1"><span aria-hidden="true">⋮⋮</span></button>${u ? `<img class="m2-th" src="${esc(u)}" alt="" loading="lazy" draggable="false">` : `<span class="m2-th" aria-hidden="true">${m2Svg('cenas')}</span>`}
      <div><b>${esc(c.nome || 'Cena')}</b><small>${c.atual ? 'Cena atual · ' : ''}${(c.tokens || []).length} token(s)</small></div>
      <div class="m2-cb">${c.atual ? '' : `<button type="button" class="m2-bt pri" data-act="m2-cenavai" data-id="${esc(c.id)}">Abrir</button>`}<button type="button" class="m2-bt" data-act="m2-cenamove" data-id="${esc(c.id)}" data-d="-1" aria-label="Subir ${esc(c.nome || 'cena')}" ${i ? '' : 'disabled'}>↑</button><button type="button" class="m2-bt" data-act="m2-cenamove" data-id="${esc(c.id)}" data-d="1" aria-label="Descer ${esc(c.nome || 'cena')}" ${i < L.length - 1 ? '' : 'disabled'}>↓</button></div></li>`; }).join('')}</ol>
      <div class="vt-row wrap"><button type="button" class="btn sm" data-act="m2-cenanova">Nova cena</button></div>`; }
  A['m2-cenas'] = () => { if (!stA() || !gm()) return; modal(`<h3>Cenas deste mapa</h3><div id="m2-cenas">${m2CenasHtml()}</div>`, 'wide m2-cenas-m'); };
  function m2CenasRedesenha(foco) { const box = document.getElementById('m2-cenas'); if (!box) return; box.innerHTML = m2CenasHtml(); if (foco) { const f = box.querySelector(foco); if (f && !f.disabled) f.focus(); else { const o = box.querySelector('[data-act="m2-cenamove"]:not([disabled])'); if (o) o.focus(); } } }
  function m2CenaOrd(ids) { vtOp({ t: 'm2-cenaord', ids }); vtPainel(); }
  A['m2-cenamove'] = el => { const L = m2CenasLista(stA()).map(c => c.id), i = L.indexOf(el.dataset.id), j = i + (+el.dataset.d); if (i < 0 || j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; m2CenaOrd(L); m2CenasRedesenha(`[data-act="m2-cenamove"][data-id="${CSS.escape(el.dataset.id)}"][data-d="${el.dataset.d}"]`); };
  A['m2-cenavai'] = el => { vtOp({ t: 'cena', para: el.dataset.id }); VT.view._ok = false; vtCentra(); vtDesenha(); m2CenasRedesenha('[data-act="m2-cenanova"]'); toast('Cena aberta'); };
  A['m2-cenanova'] = () => { const n0 = (stA().cenas || []).length; A['vt-cena+'](); if ((stA().cenas || []).length !== n0) m2CenasRedesenha('[data-act="m2-cenanova"]'); };
  document.addEventListener('pointerdown', ev => { const h = ev.target.closest && ev.target.closest('#m2-cl .m2-alca'); if (!h || ev.button > 0) return; ev.preventDefault(); const li = h.closest('li'), ol = li.parentElement; li.classList.add('m2-arrastando'); let alvo = null;
    const mv = e => { const sob = document.elementFromPoint(e.clientX, e.clientY), l2 = sob && sob.closest && sob.closest('#m2-cl li'); ol.querySelectorAll('.m2-alvo').forEach(x => x.classList.remove('m2-alvo')); alvo = l2 && l2 !== li ? l2 : null; if (alvo) alvo.classList.add('m2-alvo'); };
    const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); li.classList.remove('m2-arrastando');
      if (alvo) { const L = [...ol.children].map(x => x.dataset.id), i = L.indexOf(li.dataset.id), j = L.indexOf(alvo.dataset.id); L.splice(i, 1); L.splice(j, 0, li.dataset.id); m2CenaOrd(L); m2CenasRedesenha(); toast('Ordem das cenas mudada'); } };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); });
  /* miniaturas também na bandeja Cenas do Dock (mapas) */
  if (typeof vtAbreTray === 'function') { const _m2Tray = vtAbreTray; vtAbreTray = async function () { const r = await _m2Tray.apply(this, arguments);
    document.querySelectorAll('#vt-tray .vt-trayi[data-kind="cena"]').forEach(b => { if (b.querySelector('img')) return; const m = ent(b.dataset.id), u = m2CenaUrl(m); if (!u) return; const ic = b.querySelector('span'); const im = document.createElement('img'); im.src = u; im.alt = ''; im.draggable = false; im.className = 'm2-trth'; if (ic) ic.replaceWith(im); else b.prepend(im); });
    return r; }; }

  /* ---------- R8. baixar a cena como imagem PNG ---------- */
  A['m2-png'] = () => { const st = stA(); if (!st || !VT.cv) return; if (document.querySelector('#modal .vt-menu')) closeModal();
    const b = m2Limites(st), d = dpr(), max = cel() ? 2048 : 4096, k = Math.min(2, max / Math.max(b.w, b.h)), Wp = Math.max(1, Math.round(b.w * k)), Hp = Math.max(1, Math.round(b.h * k));
    const cv = document.createElement('canvas'); cv.width = Wp; cv.height = Hp; cv.style.cssText = `position:fixed;left:-${Wp + 100}px;top:0;width:${Wp / d}px;height:${Hp / d}px;visibility:hidden;pointer-events:none`; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    const G = { cv: VT.cv, cx: VT.cx, view: VT.view, sel: VT.sel, propSel: VT.propSel, txtSel: VT.txtSel, desSel: VT.desSel, multi: VT.multi, drag: VT.drag, alvo: VT.alvo, areaSel: VT.areaSel, pin: M2.pinAberto };
    let url = null;
    try { M2.exportando = true; Object.assign(VT, { cv, cx: cv.getContext('2d'), view: { x: b.x, y: b.y, z: Wp / d / b.w, _ok: true }, sel: null, propSel: null, txtSel: null, desSel: null, multi: new Set(), drag: null, alvo: null, areaSel: null }); M2.pinAberto = null;
      vtPinta(); url = cv.toDataURL('image/png'); }
    catch (e) { toast('Não deu para gerar a imagem: alguma imagem do mapa vem de outro site sem permissão.'); }
    finally { M2.exportando = false; Object.assign(VT, { cv: G.cv, cx: G.cx, view: G.view, sel: G.sel, propSel: G.propSel, txtSel: G.txtSel, desSel: G.desSel, multi: G.multi, drag: G.drag, alvo: G.alvo, areaSel: G.areaSel }); M2.pinAberto = G.pin; cv.remove(); VT.opVer = (VT.opVer | 0) + 1; vtDesenha(); }
    if (!url) return; const nome = ((st.nome || 'mapa') + (st.cenaNome ? ' - ' + st.cenaNome : '')).replace(/[\\/:*?"<>|]+/g, '').trim() || 'mapa';
    const a = document.createElement('a'); a.href = url; a.download = nome + '.png'; document.body.appendChild(a); a.click(); a.remove(); toast('Imagem da cena baixada'); };

  /* ---------- menu ☰: grupo "Vista e cena" ---------- */
  const _m2Menu = A['vt-menu'];
  A['vt-menu'] = function () { const r = _m2Menu.apply(this, arguments); const m = document.querySelector('#modal .vt-menu'); if (!m || m.querySelector('[data-grp=m2]')) return r; const st = stA(), g = gm(), seg = m2Seg(st);
    const bt = (act, txt, extra) => `<button type="button" class="btn ghost" data-act="${act}"${extra || ''}>${txt}</button>`;
    const h = `<section class="vt-mgrp" data-grp="m2" aria-labelledby="vt-mg-m2"><h4 id="vt-mg-m2">Vista e cena</h4><div class="vt-mgb">
      ${telaOk() ? bt('m2-tela', `${telaEl() ? 'Sair da tela cheia' : 'Tela cheia'} <small class="cfg-atalho">( F )</small>`, ' aria-keyshortcuts="F"') : ''}
      ${bt('m2-mini', miniOn() ? 'Esconder o minimapa' : 'Mostrar o minimapa')}
      ${bt('m2-png', 'Baixar a cena como imagem (PNG)')}
      ${g && st ? bt('m2-cenas', 'Cenas com miniaturas') : ''}
      ${g && vivo() ? bt('m2-segue', seg ? 'Parar de levar os jogadores' : 'Seguir o mestre (levar os jogadores)', ` aria-pressed="${!!seg}"`) : ''}</div></section>`;
    const site = m.querySelector('[data-grp=site]'); site ? site.insertAdjacentHTML('beforebegin', h) : m.insertAdjacentHTML('beforeend', h); return r; };

  /* ---------- Configurações da sala: aba "Grade e mapa" ganha fundo, tom do fundo, unidades e combate ---------- */
  if (typeof cfgConteudo === 'function') {
    const _m2Cc = cfgConteudo;
    cfgConteudo = function (id) { const base = _m2Cc.apply(this, arguments); if (id !== 'grade' || !base) return base; const st = stA(); if (!st || !gm()) return base; const u = m2Un(st), vale = u === 'ft' ? Math.round(vtEsc(st) / PE * 10) / 10 : vtEsc(st);
      return base + `<div class="m2-cfg" data-m2cfgsec="1"><h4>Fundo da cena</h4><div class="vt-row wrap"><label class="vt-chk" for="m2-cfg-fundo">Cor fora do mapa <input type="color" id="m2-cfg-fundo" data-m2cfg="fundo" value="${esc(st.m2fundo || FUNDO0)}" style="width:2.6rem;padding:0"></label>${st.m2fundo ? '<button type="button" class="btn sm ghost" data-act="m2-fundo0" id="m2-cfg-fundo0">Voltar à cor padrão</button>' : ''}</div>
        ${st.bg && st.bg.url ? `<h4>Imagem de fundo do mapa</h4><div data-m2opbox="bg">${m2OpacHtml('bg', '')}</div>` : ''}
        <p class="muted sm">Para um mapa ou imagem colocado por cima, escolha o item e use "Opacidade e tom" no menu dele.</p>
        <h4>Unidades de medida</h4><div class="grid2"><label class="fld"><span>Mostrar distâncias em</span><select id="m2-cfg-un" data-m2cfg="un"><option value="m" ${u === 'm' ? 'selected' : ''}>Metros</option><option value="ft" ${u === 'ft' ? 'selected' : ''}>Pés</option><option value="casa" ${u === 'casa' ? 'selected' : ''}>Casas (quadrados)</option></select></label>
        <label class="fld"><span>Uma casa vale (${u === 'ft' ? 'pés' : 'metros'})</span><input type="number" id="m2-cfg-vale" data-m2cfg="vale" min="0.5" step="0.5" value="${vale}"></label></div><p class="muted sm">Vale para a régua, as áreas e o deslocamento.</p>
        <h4>Combate</h4><label class="vt-chk"><input type="checkbox" id="m2-cfg-ini" data-m2cfg="ini" ${st.m2iniOff ? '' : 'checked'}> Mostrar no token o número da vez na iniciativa</label>
        <h4>Cenas com miniaturas</h4><div class="vt-row wrap"><button type="button" class="btn sm ghost" data-act="m2-cenas" id="m2-cfg-cenas">Cenas com miniaturas</button></div></div>`; };
  }
  document.addEventListener('change', ev => { const el = ev.target; if (!el.dataset || !el.dataset.m2cfg || !stA() || !gm()) return; const k = el.dataset.m2cfg, st = stA();
    if (k === 'fundo') vtOp({ t: 'cfg', set: { m2fundo: el.value } });
    else if (k === 'ini') vtOp({ t: 'cfg', set: { m2iniOff: !el.checked } });
    else if (k === 'un') { const u = el.value, set = { m2un: u }; if (u === 'ft' && m2Un(st) !== 'ft') set.escala = 1.524; else if (u !== 'ft' && m2Un(st) === 'ft') set.escala = 1.5; vtOp({ t: 'cfg', set: { grid: set } }); }
    else if (k === 'vale') { const v = Math.max(0.1, num(el.value) || 1.5), m = m2Un(st) === 'ft' ? Math.round(v * PE * 10000) / 10000 : v; vtOp({ t: 'cfg', set: { grid: { escala: m } } }); }
    VT.opVer = (VT.opVer | 0) + 1; vtDesenha(); });
  A['m2-fundo0'] = () => { vtOp({ t: 'cfg', set: { m2fundo: '' } }); vtDesenha(); };

  /* ---------- menu do item: hvAcoes (Agente H) ou o menu de contexto da sala ---------- */
  function m2ItemArgs(args, k) { for (const a of args) { if (!a) continue; if (typeof a === 'string') { const o = k === 'tok' ? tokDe(a) : propDe(a); if (o) return o; }
      if (typeof a === 'object') { const o = a.o || a.item || a; if (o && o.id) { const x = k === 'tok' ? tokDe(o.id) : propDe(o.id); if (x) return x; } if (a.id) { const x = k === 'tok' ? tokDe(a.id) : propDe(a.id); if (x) return x; } } }
    return k === 'tok' ? tokDe(VT.sel) : propDe(VT.propSel); }
  const m2PtDe = o => { const r = VT.cv.getBoundingClientRect(), [sx, sy] = vtTela(o.x, o.y); return [r.left + sx, r.top + sy]; };
  const M2_ACOES = { tok: { id: 'm2-rolar', rotulo: 'Rolar', dica: 'Testes e ataques da ficha', icone: M2_ICO.dado && `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${M2_ICO.dado}</svg>`,
      quando: (...a) => { const t = m2ItemArgs(a, 'tok'); return !!t && ehDono(t); }, fn: (...a) => { const t = m2ItemArgs(a, 'tok'); if (t) m2RolarAbre(t.id, ...m2PtDe(t)); } },
    prop: { id: 'm2-opac', rotulo: 'Opacidade e tom', dica: 'Clarear ou escurecer a imagem', icone: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${M2_ICO.opac}</svg>`,
      quando: (o, k) => { if (!gm()) return false; if (k === 'bg' || (o && !o.id && o.url != null)) return !!(stA() && stA().bg && stA().bg.url); const p = m2ItemArgs([o], 'prop'); return !!p && !!p.url; },
      fn: (o, k) => { const p = o && o.id && propDe(o.id); if (k === 'bg' || !p) { const [W, H] = telaWH(), r = VT.cv.getBoundingClientRect(); m2OpacAbre('bg', '', r.left + W / 2, r.top + H / 2); } else m2OpacAbre('prop', p.id, ...m2PtDe(p)); } } };
  function m2RegHv() { if (M2.hvOk) return true; const H = window.hvAcoes; if (!H || typeof H.registra !== 'function') return false;
    try { H.registra(['tok'], M2_ACOES.tok); H.registra(['prop', 'mapa', 'bg'], M2_ACOES.prop); M2.hvOk = true; } catch (e) { M2.hvOk = false; } return M2.hvOk; }
  m2RegHv();
  if (typeof salaMenuItens === 'function') { const _m2Itens = salaMenuItens;
    salaMenuItens = function (k, o) { const L = _m2Itens.apply(this, arguments); const a = M2_ACOES[k]; if (M2.hvOk || !a || L.some(x => x[0] === a.id) || !a.quando(o, k)) return L;
      const i = L.findIndex(x => x[0] === 'mais'); L.splice(i < 0 ? L.length : i, 0, [a.id, a.rotulo + '…', a.dica]); return L; }; }
  if (typeof salaFaz === 'function') { const _m2Faz = salaFaz;
    salaFaz = function (acao, k, id) { if (acao === 'm2-rolar' || acao === 'm2-opac') { const o = k === 'tok' ? tokDe(id) : propDe(id); if (o) M2_ACOES[k].fn(o); return; } return _m2Faz.apply(this, arguments); }; }

  /* ---------- painel: botões no cartão do item, barra, borracha ---------- */
  fmExt.filtro('vtPainel', 'vtt-mais2:m2Painel', function (r) { try { m2PainelExtra(); } catch (e) { console.error(e); } return r; });
  function m2PainelExtra() { const st = stA(); if (!st || !document.getElementById('vt')) return; if (!M2.hvOk) m2RegHv(); m2TelaBotao();
    /* alfinetes na barra de ferramentas */
    const fr = document.getElementById('vt-ferr'); if (fr && !fr.querySelector('.m2-pinb')) { const hr = fr.querySelector('hr'), h = `<button type="button" class="vt-t m2-pinb" data-act="m2-pins" aria-label="Alfinetes de nota" title="Alfinetes de nota" aria-haspopup="dialog" aria-expanded="false" aria-pressed="false">${m2Svg('pin')}<span>Alfinetes</span></button>`; hr ? hr.insertAdjacentHTML('beforebegin', h) : fr.insertAdjacentHTML('beforeend', h); }
    const s = document.getElementById('vt-side');
    /* token escolhido: Rolar */
    const t = VT.sel && tokDe(VT.sel); if (s && t && ehDono(t) && vtVisivel(t)) { const card = [...s.querySelectorAll('section.vt-card:not(.sala-sel)')].find(c => c.querySelector(':scope > h3')); if (card && !card.querySelector('.m2-tokac')) card.querySelector(':scope > h3').insertAdjacentHTML('afterend', `<div class="vt-row wrap m2-tokac"><button type="button" class="btn sm ghost" data-act="m2-rolar" data-id="${esc(t.id)}" aria-haspopup="menu">${m2Svg('dado')} Rolar no token…</button></div>`); }
    /* imagem ou mapa escolhido: opacidade e tom */
    const p = VT.propSel && propDe(VT.propSel); if (s && p && p.url && gm()) { const sec = s.querySelector('section.sala-sel'); if (sec && !sec.querySelector('.m2-opcard')) sec.insertAdjacentHTML('beforeend', `<div class="m2-opcard" role="group" aria-labelledby="m2-opcard-h"><h4 id="m2-opcard-h">Opacidade e tom</h4>${m2OpacHtml('prop', p.id)}</div>`); }
    /* ferramenta Desenhar: borracha */
    const op = document.querySelector('#sala-opc .sala-opc-corpo, #sala-opc'); if (VT.tool === 'desenho' && op && !op.querySelector('[data-act="m2-borracha"]')) { const card = op.querySelector('section.vt-card') || op;
      card.insertAdjacentHTML('beforeend', `<div class="vt-row wrap"><button type="button" class="btn sm ghost m2-borb" data-act="m2-borracha" aria-pressed="${!!M2.borracha}" aria-keyshortcuts="E" title="Borracha (E): passe sobre o traço para apagar">${m2Svg('borracha')} Borracha <small>(E)</small></button></div>`); }
    /* unidades no chip de escala */
    const ch = document.querySelector('.vt-chipesc'); if (ch && m2Un(st) === 'ft') [...ch.childNodes].forEach(n => { if (n.nodeType === 3 && / m$/.test(n.textContent.trim())) n.textContent = n.textContent.replace(/([\d,]+) m\s*$/, (x, v) => m2Med(num(v), st)); });
    m2SegChip(); }

  ['mapa', 'vtt'].forEach(k => { const f = AFTER[k]; if (typeof f !== 'function') return; AFTER[k] = function () { const r = f.apply(this, arguments); Promise.resolve(r).then(() => setTimeout(() => { try { m2PainelExtra(); } catch (e) { fmLog('vtt-mais2.js:552', e); } }, 0)); return r; }; });

  /* ---------- Ajuda: seção "Novidades" ---------- */
  const M2_NOV = [
    ['opac', '<b>Opacidade e tom</b>: escolha um mapa ou imagem e use "Opacidade e tom" no menu do item para clarear ou escurecer. A imagem de fundo fica em Configurações da sala, aba Grade e mapa.'],
    ['fundo', '<b>Cor de fundo da cena</b> (o que fica fora do mapa): Configurações da sala, aba Grade e mapa.'],
    ['pin', '<b>Alfinetes de nota</b>: botão de alfinete na barra de ferramentas. Marque um ponto com um texto curto; clique no alfinete para ler. O mestre pode deixar uma nota só para ele.'],
    ['mini', '<b>Minimapa</b> no canto: clique ou arraste nele para levar a vista; mostre ou esconda pelo menu da sala.'],
    ['tela', '<b>Tela cheia</b>: botão na barra de cima, menu da sala ou a tecla <kbd>F</kbd>.'],
    ['ini', '<b>Ordem no token</b>: durante o combate, cada token mostra o número da sua vez (o da vez fica amarelo).'],
    ['rola', '<b>Rolar no token</b>: no menu do token (ou no cartão dele), escolha um teste ou ataque da ficha; o resultado aparece num balão sobre o token.'],
    ['borr', '<b>Borracha</b>: na ferramenta Desenhar, ligue a borracha (tecla <kbd>E</kbd>) e passe sobre o traço para apagar.'],
    ['un', '<b>Unidades de medida</b>: metros, pés ou casas, e quanto vale uma casa, em Configurações da sala, aba Grade e mapa. Valem para a régua e as áreas.'],
    ['cenas', '<b>Cenas com miniaturas</b>: menu da sala, "Cenas com miniaturas". Arraste pela alça ou use as setas para mudar a ordem.'],
    ['png', '<b>Baixar a cena como imagem</b> (PNG): menu da sala.'],
    ['seg', '<b>Seguir o mestre</b> (mesa ao vivo): no menu da sala, leve todos os jogadores até a sua vista; a deles acompanha a sua até você parar.']];
  const _m2Ajuda = A['vt-ajuda'];
  A['vt-ajuda'] = function () { const r = _m2Ajuda.apply(this, arguments); const box = document.querySelector('#modal .vt-ajuda') || document.querySelector('#modal .modal-box'); if (!box || box.querySelector('[data-m2nov]')) return r;
    let h = [...box.querySelectorAll('h4')].find(x => /Novidades/.test(x.textContent)), ul = h && h.nextElementSibling && h.nextElementSibling.tagName === 'UL' ? h.nextElementSibling : null;
    if (!ul) { box.insertAdjacentHTML('beforeend', `<h4 class="nov-tit">${typeof guiaSvg === 'function' && guiaSvg('efeito') ? guiaSvg('efeito') : m2Svg('nov')}Novidades</h4><ul class="nov-lista"></ul>`); ul = box.lastElementChild; }
    ul.insertAdjacentHTML('beforeend', M2_NOV.map(([k, t]) => `<li data-m2nov="${k}">${t}</li>`).join('')); return r; };

  /* ---------- ajudantes para os testes ---------- */
  Object.assign(M2, { unTxt: m2UnTxt, med: m2Med, pinEm: m2PinEm, iniMapa: m2IniMapa, balVis: m2BalVis, limites: m2Limites, rolagens: m2Rolagens, regHv: m2RegHv, preso: m2Preso, cenasLista: m2CenasLista });
})();

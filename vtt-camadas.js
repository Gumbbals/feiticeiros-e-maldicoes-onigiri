/* vtt-camadas.js: Agente M2 (camadas), rodada 5 da mesa virtual
   1. ordem visual por camada, de baixo para cima: mapa (sob a grade), desenhos, adereços, montagens,
      personagens (tokens), anexos, notas (objetos "nota" e textos com fundo), textos; névoa, luz e régua por cima, como antes.
      Dentro de cada camada vale o z. Feito por embrulho de vtPinta e vtTxtDesenha, sem reescrever o desenho:
      - antes do desenho original, o estado mostra só o que fica abaixo dos tokens (mapa, adereços e montagens, nesta ordem);
      - os textos viram um marcador; quando o desenho original chega nele (depois dos tokens), o estado volta
        e esta camada desenha anexos, notas e textos.
   2. painel de camadas (botão na barra vertical): nome, ícone, quantos itens, olho (esconder só neste aparelho),
      cadeado (travar: não escolhe nem arrasta) e "Mexer só nesta camada". Guardado em localStorage por mapa.
   3. ao mudar a camada de um objeto (menu de contexto), a ordem nova e os números aparecem na hora.
   Nada do vtt.js é renomeado; só estende por embrulho. Funções com prefixo cam*. */

/* ---------- camadas ---------- */
const CAM_LISTA = [
  { k: 'mapa', n: 'Mapa', ico: 'mapa', d: 'Fundo e imagens de mapa, embaixo da grade' },
  { k: 'desenho', n: 'Desenhos', ico: 'desenho', d: 'Traços e formas' },
  { k: 'adereco', n: 'Adereços', ico: 'adereco', d: 'Objetos parados sobre o mapa' },
  { k: 'montagem', n: 'Montagens', ico: 'montagem', d: 'Ficam embaixo do token' },
  { k: 'personagem', n: 'Personagens', ico: 'pessoa', d: 'Tokens' },
  { k: 'anexo', n: 'Anexos', ico: 'anexo', d: 'Marcadores por cima do token' },
  { k: 'nota', n: 'Notas', ico: 'nota', d: 'Notas e textos com fundo' },
  { k: 'texto', n: 'Textos', ico: 'texto', d: 'Textos soltos no mapa' }
];
const CAM_PESO = Object.fromEntries(CAM_LISTA.map((c, i) => [c.k, i]));
const CAM_NOME = Object.fromEntries(CAM_LISTA.map(c => [c.k, c.n]));
/* ferramenta que pega itens de cada camada (para o filtro "Mexer só nesta camada") */
const CAM_FERR = { mapa: 'objeto', adereco: 'objeto', montagem: 'objeto', anexo: 'objeto', nota: 'objeto', texto: 'texto', desenho: 'desenho', personagem: 'mover' };
const CAM_ICO = {
  camadas: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12.5 9 5 9-5M3 16.5l9 5 9-5"/>',
  olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  olhoX: '<path d="M10.6 5.6A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.4M6.3 7.4A15.6 15.6 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.4-1.1"/><path d="M3 3l18 18M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  trava: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  livre: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 7.7-1.5"/>',
  alvo: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  fecha: '<path d="M6 6l12 12M18 6 6 18"/>',
  mapa: '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>',
  desenho: '<path d="M4 20l4.2-1L19.5 7.7a2.1 2.1 0 0 0-3-3L5.2 15.8z"/><path d="M14.5 6.5l3 3"/>',
  adereco: '<path d="M4 11V8.5A4.5 4.5 0 0 1 8.5 4h7A4.5 4.5 0 0 1 20 8.5V11"/><rect x="3" y="11" width="18" height="9" rx="1.5"/><path d="M12 14v2.5"/>',
  montagem: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
  pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  anexo: '<path d="m20.5 11.5-8.3 8.3a5 5 0 0 1-7-7l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.4 8.4a1.8 1.8 0 0 1-2.6-2.6l7.6-7.6"/>',
  nota: '<path d="M5 3.5h14v11.5l-5.5 5.5H5z"/><path d="M13.5 20.5V15H19M8.5 8h7M8.5 11.5h4.5"/>',
  texto: '<path d="M5 7V4.5h14V7M12 4.5v15M9 19.5h6"/>'
};
const camSvg = (k, cl) => `<svg class="${cl || 'cam-svg'}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${CAM_ICO[k] || ''}</svg>`;
const camDeProp = o => o.tipo === 'mapa' ? 'mapa' : o.tipo === 'montagem' ? 'montagem' : o.tipo === 'anexo' ? 'anexo' : o.tipo === 'nota' ? 'nota' : 'adereco';
const camDeTxt = o => o.fundo ? 'nota' : 'texto';

/* estado local: oc = camadas escondidas, tr = travadas, so = filtro "mexer só nesta" (não vai para o mapa compartilhado) */
const CAM = { chave: null, oc: new Set(), tr: new Set(), so: '', aberto: false, assin: '', mask: null, real: null, desV: [], bgV: null, bgDe: null };
const CAM_SENT = Object.freeze({ id: 'cam-marcador', txt: '', x: 0, y: 0, z: 0, tam: 1, rot: 0, oculto: false });
function camChaveAgora() { return 'fm:camadas:' + (VT.sid ? 's:' + VT.sid : (VT.id || 'local')); }
function camCarrega() { const k = camChaveAgora(); if (CAM.chave === k) return; CAM.chave = k; CAM.so = ''; let d = {};
  try { d = JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { d = {}; }
  CAM.oc = new Set((d.oc || []).filter(x => CAM_NOME[x])); CAM.tr = new Set((d.tr || []).filter(x => CAM_NOME[x])); }
function camGuarda() { try { const v = { oc: [...CAM.oc], tr: [...CAM.tr] }; if (!v.oc.length && !v.tr.length) localStorage.removeItem(CAM.chave); else localStorage.setItem(CAM.chave, JSON.stringify(v)); } catch (e) { fmLog('vtt-camadas.js:56', e); } }
const camVe = k => !CAM.oc.has(k);
const camBloq = k => CAM.oc.has(k) || CAM.tr.has(k) || (!!CAM.so && CAM.so !== k);

/* ---------- 1. ordem visual ---------- */
/* objeto como o desenho original o pinta (imagem ou moldura tracejada; contorno quando escolhido) */
function camPropDesenha(c, o, z) { const im = vtImg(o.url); c.save(); c.translate(o.x, o.y); c.rotate((o.rot || 0) * Math.PI / 180);
  if (im) c.drawImage(im, -o.w / 2, -o.h / 2, o.w, o.h); else { c.strokeStyle = '#94a3b8'; c.setLineDash([6, 4]); c.strokeRect(-o.w / 2, -o.h / 2, o.w, o.h); c.setLineDash([]); }
  if (VT.propSel === o.id && vtGM()) { c.strokeStyle = '#38bdf8'; c.lineWidth = 2 / z; c.strokeRect(-o.w / 2 - 3, -o.h / 2 - 3, o.w + 6, o.h + 6); } c.restore(); }
/* devolve ao estado o que foi trocado para o desenho (menos os tokens escondidos, que ficam fora até o fim do quadro) */
function camRestaura(tudo) { const R = CAM.real; if (!R) return null; const st = R.st;
  st.props = R.props; st.textos = R.textos; st.desenhos = R.desenhos; st.bg = R.bg; if (tudo || !R.semTok) { st.tokens = R.tokens; CAM.real = null; } else R.parcial = true;
  return R; }
/* camadas acima dos tokens: anexos, notas, textos */
function camAltas(c, z) { const R = CAM.real; if (!R || R.parcial) return; camRestaura(false); const gm = vtGM(), ve = o => gm || !o.oculto, P = R.props || [], T = R.textos || [];
  if (camVe('anexo')) vtOrd(P.filter(o => ve(o) && camDeProp(o) === 'anexo')).forEach(o => camPropDesenha(c, o, z));
  if (camVe('nota')) vtOrd([...P.filter(o => ve(o) && camDeProp(o) === 'nota'), ...T.filter(o => ve(o) && o.fundo)]).forEach(o => (T.includes(o) ? vtTxtDesenha(c, o, z) : camPropDesenha(c, o, z)));
  if (camVe('texto')) vtOrd(T.filter(o => ve(o) && !o.fundo)).forEach(o => vtTxtDesenha(c, o, z)); }
const _camTxt = vtTxtDesenha;
vtTxtDesenha = function (c, o, z) { if (o === CAM_SENT) return camAltas(c, z); return _camTxt.apply(this, arguments); };

/* _camPinta (a pintura de baixo desta camada) continua visível por nome, como antes da F9 */
let _camPinta = null;
fmExt.envolve('vtPinta', 'vtt-camadas:camPinta', prox => (_camPinta = prox, function () { const st = VT.st; if (!st || !VT.cx || CAM.real) return _camPinta.apply(this, arguments);
  const tinha = camTira(); camCarrega();
  const P = st.props || [], baixo = [];
  /* mapa (vai para o cache de base como antes), adereços e montagens: montagem sempre acima de adereço, z dentro da camada */
  P.forEach(o => { const k = camDeProp(o); if (!camVe(k)) return; if (k === 'mapa') baixo.push(o); else if (k === 'adereco') baixo.push(o); else if (k === 'montagem') baixo.push(Object.create(o, { z: { value: 1e12 + (o.z || 0) } })); });
  const semTok = !camVe('personagem');
  CAM.real = { st, props: st.props, tokens: st.tokens, textos: st.textos, desenhos: st.desenhos, bg: st.bg, semTok };
  st.props = baixo; st.textos = [CAM_SENT];
  if (semTok) st.tokens = [];
  if (!camVe('desenho')) { if (CAM.desV.length) CAM.desV = []; st.desenhos = CAM.desV; }
  if (!camVe('mapa') && st.bg && st.bg.url) { if (CAM.bgDe !== st.bg) { CAM.bgDe = st.bg; CAM.bgV = Object.assign({}, st.bg, { url: '' }); } st.bg = CAM.bgV; }
  let r; try { r = _camPinta.apply(this, arguments); } finally { camRestaura(true); if (tinha) camPoe(); }
  if (semTok && typeof guiaVazioChk === 'function') guiaVazioChk(false); /* o aviso de mapa vazio olha o estado de verdade */
  if (CAM.aberto) camAtualizaNumeros();
  return r; }));

/* ---------- 2. travar, esconder e filtrar: o que não pode ser escolhido sai do estado durante o clique ----------
   Na fase de captura (antes de todos os ouvintes do mapa), o estado passa a ter só os itens que podem ser escolhidos,
   com os objetos na ordem em que aparecem (o de cima é achado primeiro). Assim, clicar num item travado age como
   clicar no vazio (arrasta a vista, caixa de seleção), em vez de não fazer nada. O estado volta ao terminar o evento,
   antes de qualquer mudança (vtOp), de qualquer desenho e enquanto o painel é montado. */
function camMascara() { const st = VT.st; if (!st || CAM.mask) return; camCarrega(); vtNorm(st);
  const P = st.props || [], real = { props: st.props, tokens: st.tokens, textos: st.textos, desenhos: st.desenhos }, falso = {};
  falso.props = P.map((o, i) => [o, i]).filter(([o]) => !camBloq(camDeProp(o))).sort((a, b) => (CAM_PESO[camDeProp(a[0])] - CAM_PESO[camDeProp(b[0])]) || ((a[0].z || 0) - (b[0].z || 0)) || (a[1] - b[1])).map(x => x[0]);
  falso.tokens = camBloq('personagem') ? [] : st.tokens;
  falso.textos = (st.textos || []).filter(o => !camBloq(camDeTxt(o)));
  falso.desenhos = camBloq('desenho') ? [] : st.desenhos;
  CAM.mask = { st, real, falso, on: false }; camPoe(); setTimeout(camFimMascara, 0); }
function camPoe() { const m = CAM.mask; if (!m || m.on || VT.st !== m.st) return false; Object.assign(m.st, m.falso); m.on = true; return true; }
function camTira() { const m = CAM.mask; if (!m || !m.on) return false; if (VT.st === m.st) { /* o que entrou nas listas falsas durante o evento passa para as verdadeiras */
    ['props', 'tokens', 'textos', 'desenhos'].forEach(k => { const f = m.st[k]; if (f !== m.falso[k]) { m.real[k] = f; return; } }); Object.assign(m.st, m.real); } m.on = false; return true; }
function camFimMascara() { camTira(); CAM.mask = null; }
['pointerdown', 'pointerup', 'contextmenu', 'dblclick'].forEach(n => window.addEventListener(n, ev => { if (!ev.target || ev.target.id !== 'vt-cv' || !VT.st) return; camMascara(); }, true));
fmExt.antes('vtOp', 'vtt-camadas:camOp', function () { camFimMascara(); });
fmExt.envolve('vtPainel', 'vtt-camadas:camPainel', _camPainel => function () { const tinha = camTira(); try { return _camPainel.apply(this, arguments); } finally { if (tinha) camPoe(); camBotao(); if (CAM.aberto) camPainelMonta(); } });

/* travar ou esconder tira a seleção que estava nessa camada */
function camLimpaSel(k) { const st = VT.st; if (!st) return; let mudou = false; const fora = kk => kk === k || (CAM.so && kk !== CAM.so);
  const p = VT.propSel && (st.props || []).find(x => x.id === VT.propSel); if (p && fora(camDeProp(p))) { VT.propSel = null; mudou = true; }
  const t = VT.txtSel && (st.textos || []).find(x => x.id === VT.txtSel); if (t && fora(camDeTxt(t))) { VT.txtSel = null; mudou = true; }
  if (VT.sel && fora('personagem')) { VT.sel = null; mudou = true; }
  if (VT.desSel && fora('desenho')) { VT.desSel = null; mudou = true; }
  if (VT.multi && VT.multi.size) [...VT.multi].forEach(id => { const tk = st.tokens.some(x => x.id === id), pr = (st.props || []).find(x => x.id === id), tx = (st.textos || []).find(x => x.id === id);
    const kk = tk ? 'personagem' : pr ? camDeProp(pr) : tx ? camDeTxt(tx) : ''; if (kk && fora(kk)) { VT.multi.delete(id); mudou = true; } });
  return mudou; }

/* ---------- contagem ---------- */
function camConta() { const st = VT.st, n = Object.fromEntries(CAM_LISTA.map(c => [c.k, 0])); if (!st) return n; const m = CAM.mask && CAM.mask.on ? CAM.mask.real : null, R = CAM.real;
  const props = (R && R.props) || (m && m.props) || st.props || [], tokens = (R && R.tokens) || (m && m.tokens) || st.tokens || [], textos = (R && R.textos) || (m && m.textos) || st.textos || [], des = (R && R.desenhos) || (m && m.desenhos) || st.desenhos || [], bg = (R && R.bg) || st.bg;
  const gm = vtGM(); props.forEach(o => { if (gm || !o.oculto) n[camDeProp(o)]++; }); textos.forEach(o => { if (gm || !o.oculto) n[camDeTxt(o)]++; });
  n.personagem = tokens.filter(vtVisivel).length; n.desenho = des.length; if (bg && bg.url) n.mapa++; return n; }
const camItens = q => `${q} ${q === 1 ? 'item' : 'itens'}`;
function camAtualizaNumeros() { const p = document.getElementById('cam-pnl'); if (!p) return; const n = camConta(), a = JSON.stringify(n); if (a === CAM.assin) return; CAM.assin = a;
  CAM_LISTA.forEach(c => { const e = p.querySelector(`.cam-li[data-k="${c.k}"] .cam-n`); if (e) { e.textContent = n[c.k]; e.setAttribute('aria-label', camItens(n[c.k])); } }); }

/* ---------- botão na barra vertical e chip do filtro ---------- */
function camBotao() { const f = document.getElementById('vt-ferr'); if (!f) return; let b = document.getElementById('cam-bt');
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'cam-bt'; b.className = 'btn ghost cam-bt guia-tem'; b.dataset.act = 'cam-abre';
    b.setAttribute('aria-label', 'Camadas'); b.setAttribute('aria-controls', 'cam-pnl'); b.title = 'Camadas'; b.dataset.guiaDica = 'Camadas';
    b.innerHTML = camSvg('camadas', 'guia-ico') + '<span class="cam-ponto" aria-hidden="true"></span>';
    const hr = f.querySelector(':scope > hr'); hr ? f.insertBefore(b, hr) : f.appendChild(b); }
  b.setAttribute('aria-expanded', String(!!CAM.aberto)); camCarrega();
  const algo = CAM.oc.size || CAM.tr.size || CAM.so; b.classList.toggle('cam-algo', !!algo);
  const resumo = [CAM.oc.size ? `${CAM.oc.size} escondida(s)` : '', CAM.tr.size ? `${CAM.tr.size} travada(s)` : '', CAM.so ? `só ${CAM_NOME[CAM.so]}` : ''].filter(Boolean).join(', ');
  b.setAttribute('aria-label', resumo ? `Camadas (${resumo})` : 'Camadas'); b.title = b.dataset.guiaDica = resumo ? `Camadas: ${resumo}` : 'Camadas';
  camChip(); }
function camChip() { const stg = document.getElementById('vt-stage'); if (!stg) return; let c = document.getElementById('cam-chip');
  if (!CAM.so) { if (c) c.remove(); return; }
  if (!c) { c = document.createElement('button'); c.type = 'button'; c.id = 'cam-chip'; c.className = 'cam-chip'; c.dataset.act = 'cam-so'; stg.appendChild(c); }
  c.dataset.k = CAM.so; c.innerHTML = `${camSvg('alvo')}<span>Só ${esc(CAM_NOME[CAM.so])}</span>${camSvg('fecha')}`; c.setAttribute('aria-label', `Desligar "Mexer só na camada ${CAM_NOME[CAM.so]}"`); c.title = 'Clique para mexer em todas as camadas de novo'; }

/* ---------- painel ---------- */
function camPainelHTML() { const n = camConta(), so = CAM.so, mexe = Object.fromEntries(CAM_LISTA.map(c => [c.k, !camBloq(c.k)]));
  return `<div class="cam-cab"><h2 id="cam-tit">${camSvg('camadas')}Camadas</h2><button type="button" class="cam-x" data-act="cam-abre" aria-label="Fechar camadas" title="Fechar (Esc)">${camSvg('fecha')}</button></div>
    <p class="cam-dica" id="cam-dica">De cima para baixo, como aparecem no mapa. Olho, cadeado e filtro valem só neste aparelho.</p>
    <ul class="cam-lista" aria-labelledby="cam-tit" aria-describedby="cam-dica">${[...CAM_LISTA].reverse().map(c => { const ve = camVe(c.k), tr = CAM.tr.has(c.k), s = so === c.k;
      return `<li class="cam-li${ve ? '' : ' cam-off'}${tr ? ' cam-tr' : ''}${s ? ' cam-so' : ''}${mexe[c.k] ? '' : ' cam-semmexer'}" data-k="${c.k}">
        <span class="cam-ico">${camSvg(c.ico)}</span><span class="cam-txt"><span class="cam-nome">${c.n}</span><span class="cam-sub">${c.d}</span></span>
        <span class="cam-n" aria-label="${camItens(n[c.k])}">${n[c.k]}</span>
        <button type="button" class="cam-b" data-act="cam-olho" data-k="${c.k}" aria-pressed="${ve}" aria-label="Mostrar ${c.n}" title="${ve ? `Esconder ${c.n} neste aparelho` : `Mostrar ${c.n}`}">${camSvg(ve ? 'olho' : 'olhoX')}</button>
        <button type="button" class="cam-b" data-act="cam-trava" data-k="${c.k}" aria-pressed="${tr}" aria-label="Travar ${c.n}" title="${tr ? `Destravar ${c.n}` : `Travar ${c.n}: não dá para escolher nem arrastar`}">${camSvg(tr ? 'trava' : 'livre')}</button>
        <button type="button" class="cam-b" data-act="cam-so" data-k="${c.k}" aria-pressed="${s}" aria-label="Mexer só em ${c.n}" title="${s ? 'Mexer em todas as camadas' : `Mexer só em ${c.n}`}">${camSvg('alvo')}</button></li>`; }).join('')}</ul>
    ${CAM.oc.size || CAM.tr.size || so ? '<div class="cam-pe"><button type="button" class="btn sm ghost" data-act="cam-zera">Mostrar e destravar tudo</button></div>' : ''}`; }
function camPainelMonta() { const stg = document.getElementById('vt-stage'); if (!stg) return; let p = document.getElementById('cam-pnl');
  if (!CAM.aberto) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement('section'); p.id = 'cam-pnl'; p.className = 'cam-pnl'; p.setAttribute('role', 'region'); p.setAttribute('aria-labelledby', 'cam-tit'); stg.appendChild(p); }
  const a = document.activeElement, sig = a && p.contains(a) && a.dataset ? [a.dataset.act, a.dataset.k] : null;
  p.innerHTML = camPainelHTML(); CAM.assin = JSON.stringify(camConta()); camPosiciona(p);
  if (sig) { const b = p.querySelector(`[data-act="${sig[0]}"]${sig[1] ? `[data-k="${sig[1]}"]` : ''}`) || p.querySelector('.cam-x'); if (b) b.focus({ preventScroll: true }); } }
/* ao lado da barra vertical, com o topo na altura do botão */
function camPosiciona(p) { const stg = document.getElementById('vt-stage'), f = document.getElementById('vt-ferr'), b = document.getElementById('cam-bt'); if (!stg || !f) return;
  const S = stg.getBoundingClientRect(), F = f.getBoundingClientRect(), B = (b || f).getBoundingClientRect();
  p.style.right = Math.max(8, Math.round(S.right - F.left + 8)) + 'px';
  const h = p.offsetHeight || 420, top = Math.min(Math.max(8, Math.round(B.top - S.top - 8)), Math.max(8, Math.round(S.height - h - 8))); p.style.top = top + 'px'; }
function camRedesenha() { camBotao(); camPainelMonta(); vtDesenha(); }

A['cam-abre'] = () => { CAM.aberto = !CAM.aberto; camBotao(); camPainelMonta();
  if (CAM.aberto) { const p = document.getElementById('cam-pnl'), f = p && p.querySelector('.cam-b'); if (f) f.focus({ preventScroll: true }); } else { const b = document.getElementById('cam-bt'); if (b) b.focus({ preventScroll: true }); } };
A['cam-olho'] = el => { const k = el.dataset.k; camCarrega(); if (CAM.oc.has(k)) CAM.oc.delete(k); else { CAM.oc.add(k); if (CAM.so === k) CAM.so = ''; if (camLimpaSel(k)) vtPainel(); } camGuarda();
  if (typeof toast === 'function') toast(CAM.oc.has(k) ? `Camada ${CAM_NOME[k]} escondida só neste aparelho` : `Camada ${CAM_NOME[k]} à vista`); camRedesenha(); };
A['cam-trava'] = el => { const k = el.dataset.k; camCarrega(); if (CAM.tr.has(k)) CAM.tr.delete(k); else { CAM.tr.add(k); if (CAM.so === k) CAM.so = ''; if (camLimpaSel(k)) vtPainel(); } camGuarda();
  if (typeof toast === 'function') toast(CAM.tr.has(k) ? `Camada ${CAM_NOME[k]} travada: os cliques passam direto` : `Camada ${CAM_NOME[k]} destravada`); camRedesenha(); };
A['cam-so'] = el => { const k = el.dataset.k; camCarrega(); const chip = el.id === 'cam-chip';
  if (chip || CAM.so === k) { CAM.so = ''; if (typeof toast === 'function') toast('Mexendo em todas as camadas'); camRedesenha(); if (chip) { const b = document.getElementById('cam-bt'); if (b) b.focus({ preventScroll: true }); } return; }
  CAM.so = k; let aviso = ''; if (CAM.oc.has(k) || CAM.tr.has(k)) { CAM.oc.delete(k); CAM.tr.delete(k); camGuarda(); aviso = ' · mostrada e destravada'; }
  camLimpaSel(''); const t = CAM_FERR[k];
  /* a ferramenta que pega itens dessa camada, se a atual for de escolher */
  if (vtGM() && t && t !== VT.tool && ['mover', 'objeto', 'texto', 'desenho'].includes(VT.tool) && A['vt-tool']) { A['vt-tool']({ dataset: { t } }); aviso += ` · ferramenta ${({ objeto: 'Objetos', texto: 'Texto', desenho: 'Desenhar', mover: 'Mover' })[t]}`; }
  vtPainel(); if (typeof toast === 'function') toast(`Só a camada ${CAM_NOME[k]} responde a cliques${aviso}`); camRedesenha(); };
A['cam-zera'] = () => { camCarrega(); CAM.oc.clear(); CAM.tr.clear(); CAM.so = ''; camGuarda(); if (typeof toast === 'function') toast('Todas as camadas à vista e destravadas'); camRedesenha(); const b = document.querySelector('#cam-pnl .cam-b'); if (b) b.focus({ preventScroll: true }); };

/* Esc fecha o painel (quando o foco está nele ou no botão) */
window.addEventListener('keydown', ev => { if (ev.key !== 'Escape' || !CAM.aberto) return; const p = document.getElementById('cam-pnl'), b = document.getElementById('cam-bt'), a = document.activeElement;
  if (!p || !(p.contains(a) || a === b)) return; ev.preventDefault(); ev.stopImmediatePropagation(); A['cam-abre'](); });
/* trocar de mapa recarrega as escolhas; o painel acompanha o tamanho da tela */
window.addEventListener('hashchange', () => { CAM.chave = null; });
window.addEventListener('resize', () => { const p = document.getElementById('cam-pnl'); if (p) camPosiciona(p); });
['mapa', 'vtt'].forEach(r => { if (!AFTER[r]) return; const _a = AFTER[r]; AFTER[r] = function () { const x = _a.apply(this, arguments); CAM.chave = null; camBotao(); camPainelMonta(); return x; }; });

/* ---------- estilo (sala escura: #232638, borda #353a55, texto #e9eaf4, destaque #c8384e) ---------- */
(function camCSS() { if (document.getElementById('camadas-css')) return; const s = document.createElement('style'); s.id = 'camadas-css'; s.textContent = `
.cam-bt{position:relative}
.cam-bt .cam-ponto{position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:50%;background:var(--ds-mesa-pri);box-shadow:0 0 0 2px var(--ds-mesa-sup);display:none}
.cam-bt.cam-algo .cam-ponto{display:block}
.vt .vt-ferr .cam-bt[aria-expanded=true]{background:var(--ds-mesa-pri);color:var(--ds-mesa-branco)}
.cam-pnl{position:absolute;z-index:5;width:min(360px,calc(100% - 84px));max-height:calc(100% - 16px);overflow-y:auto;overscroll-behavior:contain;background:var(--ds-mesa-sup);border:1px solid var(--ds-mesa-borda);border-radius:12px;box-shadow:0 6px 20px color-mix(in srgb,var(--ds-mesa-preto) 50%,transparent);color:var(--ds-mesa-tx);font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.cam-cab{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.45rem .5rem .45rem .8rem;background:var(--ds-mesa-sup);border-bottom:1px solid var(--ds-mesa-linha)}
.cam-cab h2{display:flex;align-items:center;gap:.45rem;margin:0;padding:0;border:0;text-transform:none;letter-spacing:normal;font:700 .95rem/1.2 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--ds-mesa-tx)}
.cam-x,.cam-b{display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:9px;background:transparent;color:var(--ds-mesa-tx);cursor:pointer}
.cam-x:hover,.cam-b:hover{background:var(--ds-mesa-sup2)}
.cam-b[aria-pressed=false]{color:var(--ds-mesa-tx2)}
.cam-b[data-act=cam-olho][aria-pressed=false]{color:var(--ds-mesa-foco)}
.cam-b[data-act=cam-trava][aria-pressed=true],.cam-b[data-act=cam-so][aria-pressed=true]{background:var(--ds-mesa-pri);color:var(--ds-mesa-branco)}
.cam-x:focus-visible,.cam-b:focus-visible,.cam-chip:focus-visible,.cam-pe .btn:focus-visible{outline:2px solid var(--ds-mesa-foco);outline-offset:2px}
.cam-dica{margin:.45rem .8rem .2rem;font-size:.78rem;line-height:1.35;color:var(--ds-mesa-tx2)}
.cam-lista{list-style:none;margin:0;padding:.25rem .35rem .4rem;display:grid;gap:2px}
.cam-li{display:grid;grid-template-columns:28px minmax(0,1fr) auto 36px 36px 36px;align-items:center;gap:.25rem;padding:.2rem .25rem .2rem .45rem;border-radius:9px;border:1px solid transparent}
.cam-li.cam-so{border-color:var(--ds-mesa-pri);background:color-mix(in srgb,var(--ds-mesa-pri) 12%,transparent)}
.cam-ico{display:grid;place-items:center;color:var(--ds-mesa-tx2)}
.cam-txt{display:grid;min-width:0}
.cam-nome{font-size:.88rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cam-sub{font-size:.72rem;color:var(--ds-mesa-tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cam-n{min-width:1.9rem;padding:.1rem .4rem;border-radius:999px;background:var(--ds-mesa-sup2);color:var(--ds-mesa-tx);font-size:.78rem;font-variant-numeric:tabular-nums;text-align:center}
.cam-li.cam-off .cam-nome,.cam-li.cam-off .cam-ico{opacity:.6;text-decoration:line-through}
.cam-li.cam-semmexer:not(.cam-off) .cam-nome{color:var(--ds-mesa-tx2);font-weight:500}
.cam-pe{padding:.2rem .8rem .7rem}
.cam-pe .btn{width:100%}
.cam-chip{position:absolute;z-index:4;top:10px;left:50%;transform:translateX(-50%);display:inline-flex;align-items:center;gap:.4rem;min-height:36px;padding:.3rem .7rem;border:1px solid var(--ds-mesa-pri);border-radius:999px;background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);font:600 .85rem system-ui,sans-serif;box-shadow:0 6px 20px color-mix(in srgb,var(--ds-mesa-preto) 50%,transparent);cursor:pointer}
.cam-chip svg{width:16px;height:16px}
.cam-chip:hover{background:var(--ds-mesa-sup2)}
@media (max-width:760px){
  .cam-pnl{width:min(330px,calc(100% - 72px));max-height:calc(100% - 120px)}
  .cam-li{grid-template-columns:24px minmax(0,1fr) auto 44px 44px 44px;gap:.15rem}
  .cam-x,.cam-b{width:44px;height:44px}
  .cam-sub{display:none}
  .cam-chip{min-height:44px;top:60px;left:8px;transform:none;max-width:calc(100% - 96px)}
}
@media (forced-colors:active){.cam-b[aria-pressed=true]{forced-color-adjust:none;background:Highlight;color:HighlightText}.cam-bt .cam-ponto{forced-color-adjust:none;background:Highlight}}
`; document.head.appendChild(s); })();

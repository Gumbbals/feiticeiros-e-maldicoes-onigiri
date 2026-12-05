/* vtt-revisao.js: rodada 6, Agente R6-C (olhar de quem nunca viu a mesa).
   Só estende por embrulho; nenhum data-act, data-vt, id ou função existente é renomeado. Prefixo das funções: rev*.
   Melhorias aplicadas (ordem de impacto para quem chega pela primeira vez):
   0. No celular a mesa virtual (Mapas) não tinha caminho: não está na barra de baixo, nem no "Mais", nem na página Mesa.
      Agora "Mais" abre com "Mapas (mesa virtual)" em destaque e a página Mesa e Campanha ganha a aba "Mapas".
   1. Soltar uma imagem no mapa não abre mais a gaveta "Biblioteca da mesa" nem anexa a imagem como documento.
   2. Personagens postos pela bandeja não ficam empilhados no mesmo quadrado (cada um vai para o quadrado livre mais perto).
   3. Cartão do token enxuto: o que se usa em toda rodada fica à vista; Efeitos, Token, Distâncias, Auras, Tamanho e
      Transformar vão para "Mais opções".
   4. Atacar sem adivinhar: os alvos possíveis ganham um anel no mapa, o botão do ataque mostra que está esperando o alvo
      e uma barra diz o que fazer, com "Cancelar".
   5. Dano e cura dão retorno: cartão de resultado com o valor e o PV novo, e o número sobe do token por um instante. */

/* ---------- 0. achar a mesa pelo site ---------- */
/* o atalho Mapas no "Mais" e na página Mesa e Campanha foi para o vtt-carga.js (F8: vale antes de o mapa carregar) */

const REV = { solta: 0, dr: undefined, mais: false, flut: [], flutT: 0, alvoAntes: false };
const revCel = () => matchMedia('(max-width:760px)').matches;

/* ---------- 1. soltar imagem no mapa ----------
   O docs.js escuta "drop" no documento inteiro e anexa qualquer arquivo à Biblioteca da mesa, abrindo a gaveta por cima
   do mapa ("Documento anexado"). Ele roda antes do tratamento do mapa (vtt.js), que pergunta "O que é esta imagem?".
   Aqui o drop dentro do mapa é marcado na fase de captura e o addFiles daquele mesmo drop é ignorado. */
window.addEventListener('drop', ev => { const t = ev.target; if (t && t.closest && t.closest('#vt-stage') && ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length) { REV.solta = Date.now(); REV.dr = S.ui.dr; } }, true);
if (typeof addFiles === 'function') { const _revAddFiles = addFiles;
  addFiles = function (e, files) { if (REV.solta && Date.now() - REV.solta < 1500 && document.getElementById('vt-stage')) { REV.solta = 0; S.ui.dr = REV.dr; return Promise.resolve(); } return _revAddFiles.apply(this, arguments); }; }

/* ---------- 2. personagens não se empilham ----------
   Tocar num personagem da bandeja punha todos no centro da tela, um em cima do outro: parecia que só um tinha entrado e
   não dava para escolher o alvo de um ataque. */
const _revSoltaEm = vtSoltaEm;
vtSoltaEm = async function (kind, id, wx, wy) { if (kind === 'ficha' && VT.st && Number.isFinite(wx) && Number.isFinite(wy)) { const [x, y] = vtEncaixa(VT.st, wx, wy, 1), p = vtLivre({ x, y }); wx = p.x; wy = p.y; }
  const n0 = VT.st ? VT.st.tokens.length : 0, r = await _revSoltaEm.call(this, kind, id, wx, wy);
  /* celular: a folha do token abria por cima da bandeja e do mapa a cada personagem posto; agora a bandeja continua
     livre para pôr o próximo, e o aviso diz como abrir a ficha */
  if (revCel() && VT.st && VT.st.tokens.length > n0 && document.getElementById('vt-tray')) { const t = VT.st.tokens[VT.st.tokens.length - 1]; VT.sel = null; vtPainel(); const s = document.getElementById('vt-side'); if (s) s.classList.remove('on'); vtDesenha(); toast(`${t.nome} no mapa. Toque no token para abrir a ficha.`); }
  return r; };

/* ---------- 3. cartão do token: o raro em "Mais opções" ---------- */
function revCartaoTok(s) { const st = VT.st, t = VT.sel && st && st.tokens.find(x => x.id === VT.sel && vtVisivel(x)); if (!t) return;
  const alca = s.querySelector(':scope > .vt-alca'), card = [...s.querySelectorAll(':scope > section.vt-card')].find(c => { const h = c.querySelector(':scope > h3'); return h && h.textContent.trim() === (t.nome || '').trim(); });
  if (!card || card.querySelector(':scope > details.rev-mais')) return; card.classList.add('rev-tok');
  /* o que fica à vista: nome, PE, PV, números, dano/cura, ataques, testes, perícia e condições */
  const cond = card.querySelector(':scope > details.vt-conds'), filhos = [...card.children]; let i = cond ? filhos.indexOf(cond) + 1 : -1;
  if (i <= 0) { const tit = filhos.findIndex(n => n.matches('h4') && /^Efeitos/.test(n.textContent.trim())); i = tit; }
  const mover = i > 0 ? filhos.slice(i) : [];
  /* cartões soltos logo depois do token (Transformar) também são raros */
  let prox = card.nextElementSibling; const extra = []; while (prox && prox.matches('section.vt-card') && /^(Transformar|\d+ itens selecionados)$/.test(((prox.querySelector(':scope > h4') || {}).textContent || '').trim())) { extra.push(prox); prox = prox.nextElementSibling; }
  if (!mover.length && !extra.length) return;
  const d = document.createElement('details'); d.className = 'rev-mais'; d.open = REV.mais;
  const nomes = [...new Set(mover.filter(n => n.matches('h4')).map(n => n.textContent.trim()).concat(mover.some(n => n.matches('details.vt-det')) ? ['Token'] : []).concat(mover.some(n => n.matches('.m2-tam')) ? ['Tamanho'] : []).concat(extra.length ? ['Transformar'] : []))];
  d.innerHTML = `<summary><span class="rev-mais-t">Mais opções</span><span class="rev-mais-s">${esc(nomes.slice(0, 6).join(', '))}</span></summary><div class="rev-mais-c"></div>`;
  const c = d.querySelector('.rev-mais-c'); mover.forEach(n => c.appendChild(n));
  /* Transformar continua sendo o cartão logo abaixo do token (o vtt-sala o põe ali); só aparece com "Mais opções" aberto */
  extra.forEach(sec => { sec.classList.add('rev-sub'); sec.hidden = !d.open; });
  card.appendChild(d);
  d.addEventListener('toggle', () => { REV.mais = d.open; extra.forEach(sec => { sec.hidden = !d.open; }); });
  /* ação principal do cartão com rótulo de grupo (hierarquia): "Vida" acima de dano/cura */
  const pvv = card.querySelector('#vt-pvv'); if (pvv && !card.querySelector('.rev-h-vida')) { const row = pvv.closest('.vt-row'); if (row) row.insertAdjacentHTML('beforebegin', '<h4 class="rev-h-vida">Vida</h4>'); }
  /* se o foco estava num campo que foi parar dentro de "Mais opções" fechado, abre para não perder o que se digitava */
  const a = document.activeElement; if (a && c.contains(a) && !d.open) { d.open = true; REV.mais = true; } }

/* ---------- 4. atacar: alvos marcados e barra com Cancelar ---------- */
function revAlvoEl() { const stg = document.getElementById('vt-stage'); if (!stg) return null; let e = document.getElementById('rev-alvo');
  if (!e || !stg.contains(e)) { stg.insertAdjacentHTML('beforeend', '<div id="rev-alvo" class="rev-alvo" role="group" aria-label="Escolher o alvo do ataque" hidden><span class="rev-alvo-t" aria-live="polite"></span><button type="button" class="rev-alvo-x" data-act="rev-alvo-cancela">Cancelar</button></div>'); e = document.getElementById('rev-alvo'); }
  return e; }
function revAlvoAtualiza() { const on = !!(VT.alvo && VT.st && document.getElementById('vt-stage')); if (on === REV.alvoAntes && (!on || REV.alvoNome === VT.alvo.atk.n)) return;
  REV.alvoAntes = on; const e = revAlvoEl(); if (!e) return; const stg = document.getElementById('vt-stage'); stg.classList.toggle('rev-mirando', on);
  if (!on) { e.hidden = true; REV.alvoNome = ''; revChipArmado(); if (REV.reabre) { const de = REV.reabre, s = document.getElementById('vt-side'); REV.reabre = null; if (s && VT.sel && VT.sel === de) s.classList.add('on'); } return; }
  REV.alvoNome = VT.alvo.atk.n; const n = VT.st.tokens.filter(t => t.id !== VT.alvo.de && vtVisivel(t)).length, toque = !matchMedia('(hover: hover) and (pointer: fine)').matches;
  e.querySelector('.rev-alvo-t').innerHTML = n ? `<b>${esc(VT.alvo.atk.n)}</b>: ${toque ? 'toque' : 'clique'} no alvo, marcado com anel amarelo.` : `<b>${esc(VT.alvo.atk.n)}</b>: não há outro token no mapa para atacar.`;
  e.hidden = false; revChipArmado(); }
function revChipArmado() { document.querySelectorAll('#vt-side [data-act="vt-atk"]').forEach(b => { const t = VT.alvo && VT.st && VT.st.tokens.find(x => x.id === VT.alvo.de), o = t && t.r && t.r.atk && t.r.atk[+b.dataset.i], on = !!(o && VT.alvo.atk === o && VT.sel === VT.alvo.de);
  b.classList.toggle('rev-armado', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }
A['rev-alvo-cancela'] = () => { VT.alvo = null; vtHint(''); vtDesenha(); revAlvoAtualiza(); toast('Ataque cancelado.'); };
/* anel tracejado em volta de cada alvo possível, e o número de dano/cura subindo do token */
function revEscalaTela(cv) { const w = parseFloat(cv.style.width) || cv.clientWidth || cv.width; return cv.width / (w || cv.width); }
fmExt.filtro('vtPinta', 'vtt-revisao:revPinta', function (r) { try { revDesenhaExtra(); } catch (e) { fmLog('vtt-revisao.js:78', e); } revAlvoAtualiza(); return r; });
function revDesenhaExtra() { const cv = VT.cv, c = VT.cx, st = VT.st; if (!cv || !c || !st || !cv.isConnected) return; const g = st.grid.size || 70, z = VT.view.z, d = revEscalaTela(cv);
  const fl = REV.flut.filter(f => performance.now() - f.t0 < 1600); REV.flut = fl; if (!VT.alvo && !fl.length) return;
  c.save(); c.setTransform(d, 0, 0, d, 0, 0);
  if (VT.alvo) st.tokens.forEach(t => { if (t.id === VT.alvo.de || !vtVisivel(t)) return; const [sx, sy] = vtTela(t.x, t.y), R = (t.tam || 1) * g * z / 2 + 7;
    c.beginPath(); c.arc(sx, sy, R, 0, Math.PI * 2); c.lineWidth = 4; c.strokeStyle = 'rgba(20,22,34,.85)'; c.stroke(); c.setLineDash([7, 5]); c.lineWidth = 2.5; c.strokeStyle = '#facc15'; c.stroke(); c.setLineDash([]); });
  fl.forEach(f => { const t = st.tokens.find(x => x.id === f.id); if (!t) return; const [sx, sy] = vtTela(t.x, t.y), k = Math.min(1, (performance.now() - f.t0) / 1600), sobe = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 26 * k;
    const y = sy - (t.tam || 1) * g * z / 2 - 12 - sobe; c.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3; c.font = '800 22px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.lineWidth = 5; c.strokeStyle = 'rgba(10,10,16,.9)'; c.strokeText(f.txt, sx, y); c.fillStyle = f.cor; c.fillText(f.txt, sx, y); c.globalAlpha = 1; });
  c.restore(); }
function revFlutAnima() { if (REV.flutT) return; const passo = () => { REV.flutT = 0; if (!REV.flut.length) return; vtDesenha(); REV.flutT = requestAnimationFrame(passo); }; REV.flutT = requestAnimationFrame(passo); }
/* celular: a folha do token cobre metade do mapa; enquanto se escolhe o alvo ela desce e volta depois */
const _revAtk = A['vt-atk']; A['vt-atk'] = function () { const r = _revAtk.apply(this, arguments); const s = document.getElementById('vt-side');
  if (VT.alvo && revCel() && s && s.classList.contains('on')) { s.classList.remove('on'); REV.reabre = VT.alvo.de; } vtDesenha(); revAlvoAtualiza(); return r; };
addEventListener('hashchange', () => { REV.alvoAntes = false; REV.flut = []; });

/* ---------- 5. dano e cura com retorno ---------- */
function revResMostra(t, v, cura, antes) { const e = typeof polResEl === 'function' ? polResEl() : null; if (!e || !document.getElementById('vt')) return;
  const sinal = cura ? '+' : '−', pv = t.max ? `PV ${t.pv} de ${t.max}` : `PV ${t.pv}`, efe = Math.abs(antes - t.pv), rd = !cura && efe < v ? ` (${v - efe} absorvido pela RD)` : '', zerou = !cura && t.pv <= 0 ? ' · caiu!' : '';
  e.className = 'pol-res ' + (cura ? 'rev-cura' : 'rev-dano'); e.innerHTML = `<b class="pol-res-n" aria-hidden="true">${sinal}${efe}</b><span class="pol-res-t"><span class="pol-res-k">${cura ? 'Cura' : 'Dano'}</span>${esc(t.nome)}: ${cura ? 'recuperou' : 'perdeu'} ${efe} PV${esc(rd)}. Agora ${pv}${zerou}.</span><button type="button" class="pol-res-x" data-act="pol-res-fecha" aria-label="Fechar resultado">×</button>`;
  e.hidden = false; if (typeof POL !== 'undefined') { clearTimeout(POL.resT); POL.resT = setTimeout(() => { e.hidden = true; }, 6000); } }
const _revPv = A['vt-pv'];
A['vt-pv'] = function (el) { const t0 = VT.st && VT.st.tokens.find(x => x.id === VT.sel), antes = t0 ? +t0.pv : 0, inp = document.getElementById('vt-pvv'), v = inp ? Math.abs(parseInt(inp.value, 10) || 0) : 0, id = t0 && t0.id;
  const r = _revPv.apply(this, arguments); const t = id && VT.st.tokens.find(x => x.id === id);
  if (t && v && +t.pv !== antes) { const cura = el && el.dataset && el.dataset.m === 'cura'; revResMostra(t, v, cura, antes);
    REV.flut.push({ id: t.id, txt: (cura ? '+' : '−') + Math.abs(antes - t.pv), cor: cura ? '#86efac' : '#fca5a5', t0: performance.now() }); revFlutAnima(); }
  else if (t && v && +t.pv === antes) toast(el && el.dataset && el.dataset.m === 'cura' ? `${t.nome} já está com o PV cheio.` : `A RD de ${t.nome} absorveu todo o dano.`);
  return r; };

/* ---------- embrulho do painel ---------- */
fmExt.filtro('vtPainel', 'vtt-revisao:revPainel', function (r) { const s = document.getElementById('vt-side'); if (s && VT.st) { try { revCartaoTok(s); } catch (e) { fmLog('vtt-revisao.js:107', e); } revChipArmado(); revAlca(s); } revAlvoAtualiza(); return r; });
/* alça da folha (celular): o nome acessível começa pelo texto que se vê ("Yuji · vez de Megumi"), como pede a WCAG 2.5.3 */
function revAlca(s) { const a = s.querySelector(':scope > .vt-alca'); if (!a) return; const v = a.textContent.replace(/\s+/g, ' ').trim(); if (v) a.setAttribute('aria-label', `${v}: abrir ou fechar o painel`); }

/* vtt-textos.js: rodada 7, Agente R7-B (textos claros para quem nunca viu a mesa)
   1. Ajuda sem siglas, em grupos: Começar, Mover e medir, Combate, Mestre, Atalhos;
   2. seletor "O que é esta imagem?" com ícones SVG e uma linha explicando cada tipo;
   3. estado vazio que fala de toque em aparelhos sem mouse;
   4. cartão de opções da ferramenta no celular: cabeçalho claro, seta que gira e dica de primeira vez.
   Só embrulha funções de outros arquivos; não renomeia data-act, data-vt, ids nem funções. */

const TX = { recAnt: null, toolAnt: null };
const txToque = () => matchMedia('(hover:none)').matches;
const txCel = () => matchMedia('(max-width:760px)').matches;
const txIco = k => (typeof guiaSvg === 'function' ? guiaSvg(k) : '');

/* ---------- estilos ---------- */
(function txCss() { if (document.getElementById('textos-css')) return; const s = document.createElement('style'); s.id = 'textos-css'; s.textContent = `
.vt-ajuda.tx-ajuda h4{display:flex;align-items:center;gap:.45rem;margin:1rem 0 .3rem;font-size:1rem}
.vt-ajuda.tx-ajuda h4:first-child{margin-top:.4rem}
.vt-ajuda.tx-ajuda h4 .guia-ico{width:18px;height:18px;flex:none}
.vt-ajuda.tx-ajuda li b{font-weight:700}
.vt-ajuda.tx-ajuda .tx-nota{margin:.2rem 0 0;font-size:.85rem}
.vt-roda.tx-roda{grid-template-columns:repeat(3,1fr)}
.vt-rodai.tx-rodai{align-content:start;gap:.25rem;padding:.75rem .5rem;text-align:center;min-height:44px}
.vt-rodai.tx-rodai .guia-ico{width:28px;height:28px;font-size:inherit}
.vt-rodai.tx-rodai .tx-rodai-n{font-weight:700}
.vt-rodai.tx-rodai .tx-rodai-d{font-size:.8rem;line-height:1.3;opacity:1;color:inherit}
.vt-rodai.tx-rodai span{font-size:inherit}
.vt-rodai.tx-rodai:focus-visible{outline:2px solid currentColor;outline-offset:2px}
@media (max-width:560px){
  .vt-roda.tx-roda{grid-template-columns:1fr;gap:.4rem}
  .vt-rodai.tx-rodai{grid-template-columns:32px 1fr;grid-template-rows:auto auto;justify-items:start;text-align:left;column-gap:.7rem;padding:.6rem .75rem}
  .vt-rodai.tx-rodai .guia-ico{grid-row:1 / span 2;align-self:center}
}
.sala-opc-rec.tx-rec{min-height:44px;text-align:left;flex-wrap:wrap;row-gap:0}
.sala-opc-rec.tx-rec .tx-seta{width:18px;height:18px;flex:none;transition:transform .18s ease}
.sala-opc-rec.tx-rec.tx-aberto .tx-seta{transform:rotate(90deg)}
.sala-opc-rec.tx-rec .tx-rec-acao{font-weight:400;color:var(--ds-mesa-tx2)}
.sala-opc .tx-dica{display:flex;align-items:center;gap:.3rem;margin:0;padding:.2rem .2rem .2rem .7rem;border-top:1px solid var(--ds-mesa-borda);font-size:.85rem;line-height:1.35;color:var(--ds-mesa-tx)}
.sala-opc .tx-dica span{flex:1}
.sala-opc .tx-dica button{flex:none;min-width:44px;min-height:44px;border:0;background:transparent;color:inherit;font:inherit;font-size:1.1rem;cursor:pointer;border-radius:8px}
.sala-opc .tx-dica button:focus-visible{outline:2px solid var(--ds-mesa-foco);outline-offset:-2px}
.sala-opc.rec.tx-tem-dica{width:min(300px,calc(100% - 80px))}
@media (prefers-reduced-motion:reduce){.sala-opc-rec.tx-rec .tx-seta{transition:none}}
`; document.head.appendChild(s); })();

/* ---------- 1. ajuda sem siglas ---------- */
function txAjudaHtml() { const toque = txToque(), clique = toque ? 'Toque' : 'Clique', esc1 = typeof vtEsc === 'function' && VT.st ? fmtN(vtEsc()) : '1,5';
  const g = (k, t, itens) => `<h4>${txIco(k)}${t}</h4><ul>${itens.map(i => `<li>${i}</li>`).join('')}</ul>`;
  return g('ajuda', 'Começar', [
    'O mapa fica no centro. As <b>ferramentas</b> estão na barra da direita e tudo o que se põe no mapa fica na <b>barra de baixo</b>.',
    toque ? 'Para pôr um mapa, toque em <b>Mapas</b> na barra de baixo e escolha uma imagem do aparelho.' : 'Para pôr um mapa, arraste uma imagem do computador para a tela ou abra <b>Mapas</b> na barra de baixo.',
    'Para pôr um personagem, abra <b>Personagens</b> na barra de baixo e escolha uma ficha.',
    `${clique} num token para ver a ficha dele, rolar testes e atacar. ${clique} fora para soltar.`,
    '<b>Mesa ao vivo:</b> o mestre abre a mesa no <b>menu da sala</b> (☰ F&amp;M, no alto à esquerda), em <b>Abrir para a mesa</b>, e manda o link. Os jogadores entram sem conta e trazem a própria ficha pelo link de compartilhamento.'])
  + g('regua', 'Mover e medir', [
    `<b>Mover:</b> arraste os tokens. Arraste o fundo para andar pelo mapa; use ${toque ? 'dois dedos' : 'a roda do mouse'} para aproximar ou afastar.`,
    `<b>Régua:</b> arraste para medir. Cada quadrado vale ${esc1} m. Para medir um caminho com curvas, ${toque ? 'pare o dedo por um instante' : 'aperte Espaço'} em cada ponto de virada.`,
    '<b>Área:</b> escolha esfera, cone, linha ou quadrado e marque no mapa. Os tokens dentro da área fazem o Teste de Resistência juntos.',
    '<b>Desenhar:</b> traço livre ou formas, na cor que quiser.',
    `<b>Sinal:</b> ${toque ? 'toque longo no fundo do mapa' : 'Alt + clique'} mostra um sinal para todos olharem.`])
  + g('combate', 'Combate', [
    'Escolha um token, toque num ataque e depois no alvo. O site rola contra a Defesa do alvo e tira o dano, já descontada a Redução de Dano.',
    'O cartão do token mostra Pontos de Vida, Pontos de Energia, Defesa e condições. Toque nos números para mudar.',
    'Efeitos que duram algumas rodadas somem sozinhos quando a rodada avança.',
    'Para rolar qualquer dado, use o botão <b>Dados</b> no canto do mapa.'])
  + g('nevoa', 'Mestre', [
    '<b>Névoa:</b> arraste no mapa para cobrir. Nas opções da Névoa, escolha revelar para mostrar uma área aos jogadores.',
    '<b>Paredes:</b> arraste de um canto da grade a outro. Paredes bloqueiam a visão dos tokens e só o mestre as vê.',
    '<b>Objetos e Texto:</b> ponha portas, móveis, marcas e nomes de lugares sobre o mapa e arrume como quiser.',
    `${toque ? 'Toque longo' : 'Clique com o botão direito'} num item abre o menu dele: ocultar, travar, camada, duplicar e apagar.`,
    '<b>Configurações da sala</b> (no menu da sala): grade, névoa e luz, som, cronômetro, jogadores, notas do mestre e registro.'])
  + g('ajustes', 'Atalhos', [
    `${Object.values(typeof GUIA_FERR === 'object' ? GUIA_FERR : {}).map(([, l]) => `<kbd>${l}</kbd>`).join(' ')}: trocam de ferramenta (Mover, Régua, Área, Desenhar, Névoa, Paredes, Objetos, Texto)`,
    '<kbd>Ctrl</kbd>+<kbd>Z</kbd>: desfazer · <kbd>Ctrl</kbd>+<kbd>Y</kbd>: refazer · <kbd>Delete</kbd>: tirar o token escolhido (mestre)',
    '<kbd>Tab</kbd>: chegar ao mapa · <kbd>[</kbd> <kbd>]</kbd>: trocar de token · setas: mover o token · <kbd>Enter</kbd>: abrir o painel · <kbd>C</kbd>: centralizar',
    '<kbd>+</kbd> / <kbd>−</kbd>: aproximar e afastar · <kbd>Shift</kbd>+roda: zoom fino · <kbd>Alt</kbd>+arrastar: duplicar · <kbd>Ctrl</kbd> ao soltar: sem prender na grade',
    '<kbd>Ctrl</kbd>+<kbd>K</kbd>: buscar · <kbd>?</kbd>: abrir esta ajuda'])
  + (toque ? '<p class="muted tx-nota">Os atalhos valem com teclado ligado ao aparelho.</p>' : ''); }
const _txAjuda = A['vt-ajuda']; A['vt-ajuda'] = function () { const r = _txAjuda.apply(this, arguments);
  const box = document.querySelector('#modal .vt-ajuda'); if (box) { box.classList.add('tx-ajuda'); box.innerHTML = txAjudaHtml(); }
  const h = document.querySelector('#modal .modal-box h3'); if (h && /Como usar o mapa/.test(h.textContent)) h.textContent = 'Como usar a mesa'; return r; };

/* ---------- 2. "O que é esta imagem?" ---------- */
const TX_RODA = { mapa: ['mapa', 'O chão da cena; fica embaixo de tudo.'], objeto: ['adereco', 'Objeto ou efeito sobre o mapa.'], token: ['pessoa', 'Um token novo.'],
  montagem: ['montagem', 'Fica embaixo de um token e anda com ele.'], anexo: ['anexo', 'Marcador preso a um token.'], nota: ['nota', 'Imagem para mostrar à mesa.'] };
function txRoda() { const r = document.querySelector('#modal .vt-roda'); if (!r || r.classList.contains('tx-roda')) return; r.classList.add('tx-roda'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Tipo da imagem');
  r.querySelectorAll('.vt-rodai[data-k]').forEach(b => { const k = b.dataset.k, d = TX_RODA[k]; if (!d) return; const nome = b.textContent.replace(/^[^\p{L}]+/u, '').trim();
    const desc = k === 'token' && /Imagem do token/.test(nome) ? 'Troca a imagem do token embaixo.' : d[1];
    b.classList.add('tx-rodai'); b.innerHTML = `${txIco(d[0])}<span class="tx-rodai-n">${esc(nome)}</span><span class="tx-rodai-d">${desc}</span>`; }); }
document.addEventListener('drop', () => { if (document.querySelector('#modal .vt-roda')) txRoda(); });

/* ---------- 3. estado vazio no toque ---------- */
function txVazio() { const el = document.getElementById('guia-vazio'); if (!el) return; const p = el.querySelector('.guia-vazio-c > p:not(.guia-vazio-t)'); if (!p) return;
  const t = txToque() ? 'Toque em Abrir Mapas para escolher uma imagem do aparelho.' : 'Arraste uma imagem do computador para cá ou clique em Abrir Mapas para escolher uma.'; if (p.textContent !== t) p.textContent = t; }
if (typeof guiaVazioChk === 'function') { const _txVazioChk = guiaVazioChk; guiaVazioChk = function () { const r = _txVazioChk.apply(this, arguments); txVazio(); return r; }; }
try { matchMedia('(hover:none)').addEventListener('change', txVazio); } catch (e) { fmLog('vtt-textos.js:94', e); }

/* ---------- 4. cartão de opções no celular ---------- */
const TX_OPC = { regua: 'da Régua', area: 'da Área', desenho: 'do Desenho', nevoa: 'da Névoa', parede: 'das Paredes', objeto: 'dos Objetos', texto: 'do Texto' };
const TX_DICA = { regua: 'Arraste no mapa para medir; toque em Opções para mudar a régua.', area: 'Toque em Opções para escolher a forma e depois marque no mapa.',
  desenho: 'Arraste no mapa para desenhar; cor e traço ficam em Opções.', nevoa: 'Arraste no mapa para cobrir; toque em Opções para revelar áreas.',
  parede: 'Arraste de um canto da grade a outro para pôr uma parede.', objeto: 'Toque num objeto para escolher e arraste para mover.', texto: 'Toque em Opções, escreva o texto e ponha no mapa.' };
const TX_SETA = '<svg class="tx-seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m9 6 6 6-6 6"/></svg>';
function txDicaVista(t) { try { return localStorage.getItem('fm:txDica:' + t) === '1'; } catch (e) { return true; } }
function txDicaGuarda(t) { try { localStorage.setItem('fm:txDica:' + t, '1'); } catch (e) { fmLog('vtt-textos.js:103', e); } }
function txOpcCel() { const b = document.getElementById('sala-opc'), tool = VT.tool; if (!b || b.hidden || !txCel()) { TX.recAnt = null; return; }
  const bt = b.querySelector('.sala-opc-rec'); if (!bt) return; const rec = !!VT.salaOpcRec, tit = bt.querySelector('.sala-opc-tit'), nome = (tit && tit.textContent) || '';
  const rot = 'Opções ' + (TX_OPC[tool] || 'de ' + nome), acao = rec ? 'tocar para abrir' : 'tocar para fechar';
  /* a seta nasce no estado anterior e gira até o novo (o cartão é redesenhado a cada mudança) */
  const ant = TX.toolAnt === tool && TX.recAnt !== null ? TX.recAnt : rec;
  bt.classList.add('tx-rec'); bt.classList.toggle('tx-aberto', !ant); bt.title = rot + ' · ' + acao;
  bt.innerHTML = `${TX_SETA}<span class="sala-opc-tit">${esc(rot)}</span><span class="tx-rec-acao">· ${acao}</span>`; bt.removeAttribute('aria-label');
  if (ant !== rec) requestAnimationFrame(() => requestAnimationFrame(() => bt.classList.toggle('tx-aberto', !rec)));
  TX.recAnt = rec; TX.toolAnt = tool;
  /* dica de primeira vez, uma por ferramenta */
  if (TX.dica && TX.dica !== tool) TX.dica = null;
  if (!TX.dica && TX_DICA[tool] && rec && !txDicaVista(tool)) { txDicaGuarda(tool); TX.dica = tool; }
  if (TX.dica === tool && !rec) TX.dica = null; /* abrir o cartão encerra a dica */
  b.classList.toggle('tx-tem-dica', TX.dica === tool);
  if (TX.dica === tool && !b.querySelector('.tx-dica')) bt.insertAdjacentHTML('afterend', `<p class="tx-dica" role="status"><span>${TX_DICA[tool]}</span><button type="button" data-act="tx-dicax" aria-label="Fechar a dica" title="Fechar a dica">✕</button></p>`); }
A['tx-dicax'] = () => { TX.dica = null; const d = document.querySelector('#sala-opc .tx-dica'); if (d) d.remove(); const b = document.getElementById('sala-opc'); if (b) b.classList.remove('tx-tem-dica'); const r = document.querySelector('#sala-opc .sala-opc-rec'); if (r) r.focus(); };
if (typeof salaMontaOpc === 'function') { const _txMontaOpc = salaMontaOpc; salaMontaOpc = function () { const r = _txMontaOpc.apply(this, arguments); try { txOpcCel(); } catch (e) { fmLog('vtt-textos.js:120', e); } return r; }; }

/* polir3.js: Agente P (polimento). Textos, siglas, hierarquia de títulos e estados vazios da ficha em jogo (visual novo e clássico),
   Feiticeiros, Grimório e Início. Só embrulha decorate e observa o #app; nunca renomeia data-act, ids nem funções.
   Não mexe na edição no lugar (body.fed-on, .fed-*), nos combos (.cmb-*) nem no meu token (.meu-*). */
const POL3_SIG = { ND: 'Nível de Desafio', PV: 'Pontos de Vida', PE: 'Pontos de Energia', CD: 'Classe de Dificuldade', BT: 'Bônus de Treinamento', RD: 'Redução de Dano', TR: 'Teste de Resistência' };
const POL3_ALHEIO = '[class*="fed-"],[class*="cmb-"],[class*="meu-"],input,textarea,select,script,style,[contenteditable]';
const POL3_ROTAS = ['portao', 'feiticeiros', 'ficha', 'grimorio', 'ameaca', 'mapas', 'mapa'];
const POL3_MESA = ['mapas', 'mapa'];
function pol3Toque() { try { return matchMedia('(hover:none)').matches; } catch (e) { return false; } }
function pol3Base() { return (location.hash.slice(1) || 'portao').split('-')[0]; }
/* troca o texto só se ainda for o original (não briga com quem já mudou) */
function pol3Troca(el, de, para) { if (el && el.textContent.trim() === de) { el.textContent = para; return true; } return false; }
function pol3Ab(sig, nome) { return `<abbr class="pol3-ab" title="${nome}">${sig}</abbr>`; }

/* "LR p.312" vira "Livro de Regras p.312" (com o título completo) em qualquer texto visível da tela */
function pol3Livro(root) {
  if (!root || !root.textContent.includes('LR p.')) return; /* F8: sem "LR p." na tela não percorre texto por texto */
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => /\bLR p\.\s?\d/.test(n.nodeValue) && !(n.parentElement && n.parentElement.closest(POL3_ALHEIO)) ? 1 : 3 });
  const L = []; while (w.nextNode()) L.push(w.currentNode);
  L.forEach(n => { const p = n.parentElement, curto = p && p.classList.contains('src');
    n.nodeValue = n.nodeValue.replace(/\bLR p\.\s?(\d+)/g, curto ? 'Livro p.$1' : 'Livro de Regras p.$1'); if (curto && !p.title) p.title = 'Página do Livro de Regras 2.5.2'; });
}
/* siglas em prosa: a primeira de cada parágrafo ganha o nome por extenso, ex.: "Nível de Desafio (ND)" */
function pol3Prosa(el, siglas) {
  if (!el || el.dataset.pol3p) return; el.dataset.pol3p = '1';
  siglas.forEach(s => { const re = new RegExp('\\b' + s + '\\b'); if (re.test(el.textContent) && !el.textContent.includes(POL3_SIG[s])) { for (const n of el.childNodes) if (n.nodeType === 3 && re.test(n.nodeValue)) { n.nodeValue = n.nodeValue.replace(re, `${POL3_SIG[s]} (${s})`); break; } } });
}

/* ---------- título principal que falta (leitor de tela) ---------- */
function pol3H1(txt) { const app = document.getElementById('app'); if (!app || app.querySelector('h1')) return; const pg = app.querySelector(':scope > .page') || app;
  pg.insertAdjacentHTML('afterbegin', `<h1 class="pol3-sr">${esc(txt)}</h1>`); }

/* ---------- listas ---------- */
function pol3Lista(base) {
  const pg = document.querySelector('#app .page'); if (!pg) return;
  const cards = pg.querySelector(':scope > .cards'); const t = base === 'feiticeiros' ? 'Suas fichas' : 'Suas ameaças';
  if (cards && cards.children.length && !pg.querySelector('h2.pol3-lista')) cards.insertAdjacentHTML('beforebegin', `<h2 class="pol3-lista">${t} <span class="muted">(${cards.children.length})</span></h2>`);
  pg.querySelectorAll('.cards .card-main p.muted').forEach(p => { if (p.dataset.pol3) return; p.dataset.pol3 = '1';
    p.innerHTML = p.innerHTML.replace(/\b(ND|PV)\b/g, s => pol3Ab(s, POL3_SIG[s])); });
  pol3Prosa(pg.querySelector('.empty p.muted'), ['ND', 'CD']);
  /* "Duplicar" e "Excluir" dizem de qual ficha são, para quem usa leitor de tela */
  pg.querySelectorAll('.cards .card').forEach(cd => { const n = (cd.querySelector('h3') || {}).textContent; if (!n) return;
    cd.querySelectorAll('button[data-act]').forEach(b => { const t = b.textContent.trim(); if (/^(Duplicar|Excluir)$/.test(t) && !b.hasAttribute('aria-label')) b.setAttribute('aria-label', `${t} ${n.trim()}`); }); });
}

/* ---------- Início ---------- */
function pol3Inicio() {
  const pg = document.querySelector('#app .page'); if (!pg) return;
  pg.querySelectorAll('.feat p').forEach(p => pol3Prosa(p, ['ND']));
  pg.querySelectorAll('.news li').forEach(li => li.childNodes.forEach(n => { if (n.nodeType === 3 && /\bpelo LR\b/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/\bpelo LR\b/g, 'pelo Livro de Regras'); }));
  /* créditos no fim da página, depois de Novidades e dos atalhos */
  const f = pg.querySelector(':scope > footer.foot'); if (f && f.nextElementSibling) { f.classList.add('pol3-foot'); pg.appendChild(f); }
}

/* ---------- ficha em jogo (os dois visuais) ---------- */
function pol3Ficha() {
  const c = typeof curEnt === 'function' ? curEnt() : null; if (!c || c.kind !== 'char' || c.modo !== 'jogo') return;
  const pg = document.querySelector('#app .page.fp, #app .page.sheet'); if (!pg) return;
  const toque = pol3Toque(), nome = c.nome || 'Sem nome';
  if (pg.classList.contains('fp') && !pg.querySelector('h1')) pg.insertAdjacentHTML('afterbegin', `<h1 class="pol3-sr">Ficha de ${esc(nome)}</h1>`);
  if (document.body.classList.contains('fed-on')) return; /* edição no lugar: a área é do agente E */

  /* abas: o primeiro título de cada painel é seção (nível 2), não subseção de quem veio antes */
  pg.querySelectorAll('.tabp > section > h3:first-child, .tabp > .blk > h3:first-child, .sh-side > h3').forEach(h => { if (!h.closest(POL3_ALHEIO)) { h.setAttribute('role', 'heading'); h.setAttribute('aria-level', '2'); } });

  /* níveis de aptidão por extenso */
  pg.querySelectorAll('.fp-apt > div > span, .statline > div > span').forEach(s => { const k = s.textContent.trim(); if (typeof APTN !== 'undefined' && APTN[k] && !s.classList.contains('pol3-apt')) { s.textContent = APTN[k]; s.classList.add('pol3-apt'); s.title = 'Nível de aptidão: ' + APTN[k]; } });
  const apt = pg.querySelector('.fp-st .fp-apt'); if (apt && !apt.previousElementSibling?.classList.contains('pol3-apt-t')) apt.insertAdjacentHTML('beforebegin', '<p class="pol3-apt-t">Níveis de aptidão</p>');

  /* atributo ao lado de testes e perícias */
  pg.querySelectorAll('.fp-row > span > i').forEach(i => { const a = i.textContent.trim(); if (ATTR_NAME[a] && !i.querySelector('abbr')) i.innerHTML = pol3Ab(a, ATTR_NAME[a]); });
  pg.querySelectorAll('.fp-id .fp-c > span').forEach(s => { if (s.textContent.trim() === 'B. Trein.') s.innerHTML = pol3Ab('B. Trein.', 'Bônus de Treinamento'); });
  pg.querySelectorAll('h2.fp-t').forEach(h => pol3Troca(h, 'RD e resistências', 'Redução de dano e resistências'));

  /* visual clássico: rótulos curtos por extenso */
  const ROT = { 'Desloc.': 'Deslocamento', BT: 'Bônus de Treinamento', CD: 'CD amaldiçoada' };
  pg.querySelectorAll('.vitals .statline > div > span').forEach(s => { const k = s.textContent.trim(); if (ROT[k]) { s.textContent = ROT[k]; s.classList.add('pol3-rot'); if (k === 'CD') s.title = 'Classe de Dificuldade amaldiçoada'; } });
  pg.querySelectorAll('.sh-side .attrs button').forEach(b => { const s = b.querySelector(':scope > span'); const a = s && s.textContent.trim(); if (ATTR_NAME[a]) { s.textContent = ATTR_NAME[a]; s.classList.add('pol3-at'); b.title = 'Rolar teste de ' + ATTR_NAME[a]; } });
  const h1 = pg.querySelector('.sh-head .sh-id h1'); if (h1) h1.classList.toggle('pol3-longo', nome.length > 22);
  pg.querySelectorAll('.vital [role=progressbar]').forEach(b => { if (b.hasAttribute('aria-label')) return; b.setAttribute('aria-valuemin', '0');
    b.setAttribute('aria-label', b.classList.contains('pv') ? 'Pontos de Vida' : b.classList.contains('est') ? 'Estamina' : 'Energia Amaldiçoada'); });

  /* retrato vazio: o nome acessível diz o mesmo que o texto visível */
  pg.querySelectorAll('.fp-img').forEach(b => { if (b.querySelector(':scope > .ava.ph')) { b.removeAttribute('aria-label'); b.title = 'Adicionar imagem do personagem'; } });
  /* vida temporária: rótulo claro */
  pg.querySelectorAll('form[data-form="hp"] button[value="temp"]').forEach(b => { if (pol3Troca(b, 'Temp.', 'Temporária')) { b.title = 'Somar Pontos de Vida temporários'; } });

  /* estados vazios que ensinam */
  const ed = toque ? 'Toque em Editar' : 'Clique em Editar';
  pg.querySelectorAll('p').forEach(p => {
    if (p.closest(POL3_ALHEIO)) return;
    pol3Troca(p, 'Nenhum ataque.', `Nenhum ataque ainda. ${ed} para adicionar uma arma ou o ataque desarmado.`) ||
    pol3Troca(p, 'Adicione ataques em Editar › Equipamento.', `${ed} para adicionar armas e outros ataques.`) ||
    pol3Troca(p, 'Descreva o funcionamento básico na edição.', `Técnica ainda sem descrição. ${ed} para contar como ela funciona.`) ||
    pol3Troca(p, 'Nenhuma linha iniciada.', 'Nenhuma linha de treinamento iniciada. Escolha uma em “Ver todas as linhas de treinamento”.') ||
    (toque && pol3Troca(p, 'Nenhum documento anexado. Solte um arquivo sobre a ficha ou abra a gaveta.', 'Nenhum documento anexado. Toque em “Abrir a gaveta de documentos” para anexar um arquivo.'));
  });

  /* dica de rolagem conforme o aparelho */
  const hint = pg.querySelector(':scope > p.hint'); if (hint && !hint.dataset.pol3) { hint.dataset.pol3 = '1';
    hint.textContent = toque ? 'Toque no ícone de dado para rolar. Segure o botão para rolar com vantagem.' : 'Clique no ícone de dado para rolar. Com Shift, rola com vantagem; com Alt, com desvantagem.'; }
}

function pol3Aplica() {
  const base = pol3Base(); if (!POL3_ROTAS.includes(base)) return;
  const app = document.getElementById('app'); if (!app) return;
  try {
    if (base === 'portao') pol3Inicio();
    if (base === 'feiticeiros' || base === 'grimorio') pol3Lista(base);
    if (base === 'ficha') pol3Ficha();
    if (POL3_MESA.includes(base)) { pol3H1('Mapa'); setTimeout(() => { if (POL3_MESA.includes(pol3Base())) pol3H1('Mapa'); }, 400); }
    if (base === 'ameaca') { const t = typeof curEnt === 'function' ? curEnt() : null; pol3H1('Ameaça: ' + ((t && t.nome) || 'Sem nome')); }
    if (!POL3_MESA.includes(base)) pol3Livro(app.querySelector('.page'));
  } catch (e) { console.warn('polir3', e); }
}

/* decorate roda depois de cada render; o observador cobre os redesenhos parciais (abas, recursos) */
fmExt.filtro('decorate', 'polir3:pol3Decor', function (r, base) { pol3Aplica(); return r; });
let pol3Fila = 0;
const pol3Obs = new MutationObserver(() => { if (pol3Fila || POL3_MESA.includes(pol3Base()) || !POL3_ROTAS.includes(pol3Base())) return; pol3Fila = setTimeout(() => { pol3Fila = 0; pol3Obs.disconnect(); pol3Aplica(); pol3Liga(); }, 30); });
function pol3Liga() { const app = document.getElementById('app'); if (app) pol3Obs.observe(app, { childList: true, subtree: true }); }
pol3Liga();

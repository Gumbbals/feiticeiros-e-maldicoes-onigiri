/* Grimório: as Criaturas Base do fichafm.com.br, de medicegabriel, com os números e a imagem de cada uma. */
import { $, e, ic, bt, A, N, vazio, cab, aviso } from './ui.js';
import { relogio } from './relogio.js'; import { G, vai, rota } from './app.js';
import { Acha, blocoAm, PATAMAR } from './criatura.js'; import { arrumaK } from './contas-criatura.js';
let L = null, indo = null, q = '', pt = '';
export const GM = () => L || [];
/** baixa as fichas uma vez; fica guardado para usar sem internet */
export const carregaGM = () => L ? Promise.resolve(L) : indo ??= fetch('/data/criaturas.json').then(r => { if (!r.ok) throw new Error('grimorio ' + r.status); return r.json(); }).then(d => { for (const g of d.G) for (const f of g.fichas) { for (const a of f.acoes) a.desc = d.T[a.desc]; for (const x of [...f.carac, ...f.dotes]) x.t = d.T[x.t]; } L = d.G; return L; }).finally(() => { indo = null; });
/** cópia solta de uma ficha, pronta para salvar ou pôr em combate */
export const copiaGM = c => { const [k, i] = c.split('/'), f = GM().find(x => x.k === k)?.fichas[i - 1]; return f ? arrumaK(structuredClone(f)) : null; };
const sem = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cartas = () => { const V = GM().map(d => ({ d, F: d.fichas.map((f, i) => [f, i + 1]).filter(([f]) => (!pt || f.patamar === pt)) })).filter(({ d, F }) => F.length && sem([d.nome, d.tec, ...d.fichas.map(f => `${f.nome} ${f.tipo} ${f.obs} nd ${f.nd}`)].join(' ')).includes(sem(q)));
  return V.map(({ d, F }) => `<article class="gmc"><a class="gmi" href="/grimorio/${d.k}/${F[0][1]}" aria-label="Abrir ${e(d.nome)}"><img class="gmI" src="${e(F[0][0].foto)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="object-position:${F[0][0].foco}"></a><div class="gmt"><h2><a href="/grimorio/${d.k}/${F[0][1]}">${e(d.nome)}</a></h2><p class="mu">${e(d.tec)}</p><ul>${F.map(([f, i]) => `<li><a href="/grimorio/${d.k}/${i}"><b>ND ${f.nd}</b><span>${e(f.nome)}</span></a></li>`).join('')}</ul></div></article>`).join('') || '<p class="mu">Nenhuma ficha com esse nome.</p>'; };
const FONTE = '<p class="mu cre">Fichas da base do <a href="https://fichafm.com.br/Criatura" target="_blank" rel="noopener">fichafm.com.br</a>, de medicegabriel, usadas com o ok do autor.</p>';
/* as imagens moram em outros sites: se uma sair do ar, entra a arte da casa */
document.addEventListener('error', ev => { const i = ev.target; if (i.classList?.contains('gmI') && !i.dataset.x) { i.dataset.x = 1; i.src = '/img2/cab-ameacas.webp'; } }, true);
const falhou = t => { t.innerHTML = vazio('As fichas do Grimório não carregaram. Confira a internet e tente de novo.', bt('recarrega', 'Tentar de novo', { c: 'pr' })); };
export async function grimorio(t, p) {
  if (!L) { t.innerHTML = relogio('Abrindo o Grimório…'); const c = location.pathname; try { await carregaGM(); } catch (x) { console.warn('grimorio', x); return falhou(t); } if (location.pathname !== c) return; }
  if (p[0]) return umaFicha(t, p);
  const n = L.reduce((s, d) => s + d.fichas.length, 0);
  t.innerHTML = cab('cab-ameacas.webp', 'Grimório', `${n} ameaças prontas, de lacaios a calamidades. Abra, role e leve para o combate.`, `<a class="bt" href="/ameacas">${ic('skull')}<span>As suas ameaças</span></a>`) + `<div class="cx"><div class="barraF"><input type="text" data-f="gmQ" value="${e(q)}" placeholder="Nome, origem ou ND 20" aria-label="Procurar no Grimório"><div class="seg" style="flex:1 1 300px" role="group" aria-label="Patamar">${['', ...Object.keys(PATAMAR)].map(x => `<button type="button" data-a="gmN" data-k="${x}" aria-pressed="${pt === x}">${x ? PATAMAR[x][0] : 'Todas'}</button>`).join('')}</div></div>${FONTE}<div id="gml" class="gml">${cartas()}</div></div>`;
}
A.gmQ = t => { q = t.value; $('#gml').innerHTML = cartas(); }; A.gmN = t => { pt = t.dataset.k; rota(); };
function umaFicha(t, p) {
  const d = L.find(x => x.k === p[0]), i = Math.min(Math.max(1, +p[1] || 1), d?.fichas.length || 1); if (!d) { t.innerHTML = vazio('Esta ficha não está no Grimório.', '<a class="bt" href="/grimorio"><span>Ver o Grimório</span></a>'); return; }
  const k = copiaGM(`${d.k}/${i}`); k.id = 'gm'; Acha.f = () => k; Acha.salva = () => ver(); G.limpa.push(() => { Acha.f = () => null; Acha.salva = () => {}; });
  A.gmG = () => { const n = copiaGM(`${d.k}/${i}`); N.salvar('ameacas', n, true); aviso(`${e(n.nome)} está nas suas ameaças`); vai('/ameaca/' + n.id); };
  const ver = () => { const s = scrollY; t.innerHTML = cab('cab-ameacas.webp', e(k.nome), `${e(k.obs ? k.obs.replace(/\.$/, '') + '. ' : '')}${PATAMAR[k.patamar][0]}, ND ${k.nd}.`, bt('gmG', 'Guardar nas minhas ameaças', { i: 'plus', c: 'pr' }) + `<a class="bt" href="/grimorio">${ic('chevron-left')}<span>Grimório</span></a>`) + `<div class="cx esp">${d.fichas.length < 2 ? '' : `<nav class="gmn" aria-label="Fichas de ${e(d.nome)}">${d.fichas.map((f, j) => `<a href="/grimorio/${d.k}/${j + 1}" ${j + 1 === i ? 'aria-current="page"' : ''}><b>ND ${f.nd}</b><span>${e(f.nome)}</span></a>`).join('')}</nav>`}<div class="gmf"><img class="gmA gmI" src="${e(k.foto)}" alt="${e(k.nome)}" referrerpolicy="no-referrer"><div class="gmB">${blocoAm(k)}</div><div class="gmC">${FONTE}</div></div></div>`; scrollTo(0, s); }; ver();
}

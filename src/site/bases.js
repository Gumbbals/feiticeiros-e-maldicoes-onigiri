/* Habilidades base das especializações: entram sozinhas na ficha quando o nível chega. O texto e o nível saem do capítulo de cada
   especialização; aqui fica só o que é número fixo. O que depende da cena (arma na mão, alvo, custo) aparece escrito, sem somar. */
import { NOME_ATRIBUTO, PERICIAS, RESISTENCIAS } from '../regras/base';
import { nivelEm } from '../regras/personagem';
const CAT = { lutador: 'lutador', combate: 'combate', tecnica: 'tecnica_esp', controlador: 'controlador', suporte: 'suporte', restringido: 'restringido' }, ORD = { primeiro: 1, segundo: 2, quarto: 4 };
export const norma = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
const conta = (n, ...L) => L.filter(x => n >= x).length;
/** página de cada habilidade (o texto do capítulo guarda só a primeira) */
const PAG = { lutador: { 'Corpo Treinado': 49, Empolgação: 50, 'Reflexo Evasivo': 50, '*': 51 }, combate: { 'Repertório do Especialista': 63, 'Artes do Combate': 64, '*': 65 }, tecnica: { 'Domínio dos Fundamentos': 78, 'Foco Amaldiçoado': 80, 'O Honrado': 80, '*': 79 }, controlador: { 'Treinamento em Controle': 90, '*': 91 }, suporte: { 'Suporte em Combate': 102, 'Presença Inspiradora': 102, '*': 103 }, restringido: { 'Restrito pelos Céus': 114, '*': 115 } };
let LIDO = null;
/** { especialização: [{ n, nv, t, p, apt, tab }] }, na ordem do livro */
export function lista(cat) {
  if (LIDO?.de === cat) return LIDO.m; const m = {};
  for (const [s, c] of Object.entries(CAT)) {
    const x = cat.find(y => y.c === c && /^HABILIDADES? BASE/.test(y.n)), t = x?.t || '', M = [...t.matchAll(/No (?:nível (\d+)|(primeiro|segundo|quarto) nível),? você (?:também )?recebe a (habilidade|aptidão amaldiçoada) ["“]?([^:"”]+?)["”]?[:.](?= |$)/g)];
    m[s] = M.map((q, i) => { const corpo = t.slice(q.index + q[0].length, M[i + 1]?.index).trim(), n = q[4].trim(); return { n, nv: +q[1] || ORD[q[2]], t: corpo.startsWith(n + '.') ? corpo.slice(n.length + 1).trim() : corpo, p: PAG[s][n] ?? PAG[s]['*'], apt: q[3] !== 'habilidade', tab: /^(Empolgação|Conjuração Aprimorada)$/.test(n) ? x.tab : undefined }; });
  }
  LIDO = { de: cat, m }; return m;
}
/** as que a ficha já tem pelo nível */
export const doNivel = (f, cat) => [...new Set(f.niveis)].flatMap(s => lista(cat)[s].filter(b => nivelEm(f, s) >= b.nv).map(b => ({ ...b, s })));
export const esc = f => f.extras.esp ?? {};
const tem = (f, k, n) => (esc(f)[k] || []).includes(n);

/** escolhas que uma habilidade base pede: quantas o nível dá e entre o quê */
export const ESCOLHAS = {
  Empolgação: { k: 'manobras', um: 'manobra', varios: 'manobras', q: n => 2 + conta(n, 6, 12, 18), o: ['Ajuste', 'Comando', 'Desarme', 'Esquiva', 'Trabalho de Pés'] },
  'Repertório do Especialista': { k: 'estilos', um: 'estilo', varios: 'estilos', q: n => 1 + conta(n, 6, 12), o: ['Estilo Defensivo', 'Estilo do Arremessador', 'Estilo do Duelista', 'Estilo do Interceptador', 'Estilo do Protetor', 'Estilo Distante', 'Estilo Duplo', 'Estilo Massivo'] },
  'Domínio dos Fundamentos': { k: 'fundamentos', um: 'mudança de fundamento', varios: 'mudanças de fundamento', q: n => 2 + conta(n, 12), o: ['Feitiço Cruel', 'Feitiço Distante', 'Feitiço Duplicado', 'Feitiço Expansivo', 'Feitiço Potente', 'Feitiço Preciso', 'Feitiço Rápido'] },
  'Foco Amaldiçoado': { k: 'foco', um: 'foco', varios: 'focos', q: () => 1, o: ['Destruição', 'Economia', 'Refino'] },
  Apogeu: { k: 'apogeu', um: 'caminho', varios: 'caminhos', q: () => 1, o: ['Controle Concentrado', 'Controle Disperso', 'Controle Sintonizado'] },
};
const PAR = { lutador: ['Fortitude', 'Reflexos'], combate: ['Fortitude', 'Reflexos'], tecnica: ['Astúcia', 'Vontade'], controlador: ['Astúcia', 'Vontade'], suporte: ['Astúcia', 'Vontade'] };
/** Teste de Resistência Mestre: qual é o da especialização e qual é o segundo */
export function trMestre(f, s) {
  if (s === 'restringido') return { fixo: true, um: 'Fortitude', dois: 'Reflexos' };
  const P = PAR[s], x = esc(f).tr?.[s] || {}, treinado = t => (+f.trs[t] || 0) > 0, um = P.includes(x.um) ? x.um : P.filter(treinado).sort((a, b) => f.trs[b] - f.trs[a])[0] || '';
  const outros = RESISTENCIAS.map(r => r[0]).filter(t => t !== um); return { P, um, outros, dois: outros.includes(x.dois) ? x.dois : outros.find(treinado) || '' };
}
export const estilo = n => ({ d: conta(n, 4, 8, 12, 16), a: conta(n, 8, 16) });
const maisDado = (d, v = 1) => String(d || '').replace(/^(\d*)d/, (_, q) => (+q || 1) + v + 'd');

/** soma na conta da ficha o que as habilidades base dão de número fixo. c já tem defesa, rd, perícias, resistências, CDs, PE e deslocamento */
export function somaBases(f, c, soma) {
  if (esc(f).off) return; const N = s => nivelEm(f, s), M = c.M, bt = c.bt;
  const cdT = (r, v, p) => { soma(c.cdTecnica, r, v, p); soma(c.cdEspecializacao, r, v, p); }, atqT = (r, v, p) => soma(c.ataqueTecnica, r, v, p);
  const L = N('lutador'), E = N('combate'), T = N('tecnica'), R = N('restringido');
  if (L >= 2) soma(c.rd, 'Reflexo Evasivo', Math.floor(L / 2), 'Livro p. 50');
  const imp = Math.max(...[L, E].map(n => n >= 4 ? 2 + conta(n, 8, 16) : 0)); if (imp) cdT('Implemento Marcial', imp, L >= E ? 'Livro p. 51' : 'Livro p. 65');
  if (L >= 5) soma(c.resistencias.Fortitude, 'Gosto pela Luta', 1 + conta(L, 9, 13, 17), 'Livro p. 51');
  if (E && tem(f, 'estilos', 'Estilo Defensivo')) soma(c.defesa, 'Estilo Defensivo', 2 + estilo(E).d, 'Livro p. 63');
  if (T >= 10 && tem(f, 'foco', 'Economia')) soma(c.pe, 'Foco Amaldiçoado: Economia', bt, 'Livro p. 80');
  if (T >= 10 && tem(f, 'foco', 'Refino')) { cdT('Foco Amaldiçoado: Refino', Math.floor(bt / 2), 'Livro p. 80'); atqT('Foco Amaldiçoado: Refino', Math.floor(bt / 2), 'Livro p. 80'); }
  if (T >= 20) { soma(c.cdTecnica, 'O Honrado', 5, 'Livro p. 80'); atqT('O Honrado', 5, 'Livro p. 80'); }
  if (R) { const a = defesaR(f, M); soma(c.defesa, `Restrito pelos Céus: ${NOME_ATRIBUTO[a]}`, Math.max(0, Math.min(R, M[a])), 'Livro p. 114'); }
  if (R >= 2) for (const p in c.pericias) soma(c.pericias[p], 'Versatilidade', R >= 10 ? 2 : 1, 'Livro p. 115');
  if (R >= 3) { const v = 1 + conta(R, 9, 16); soma(c.defesa, 'Esquiva Sobre-humana', v, 'Livro p. 115'); soma(c.resistencias.Reflexos, 'Esquiva Sobre-humana', v, 'Livro p. 115'); }
  if (R >= 4) soma(c.cdEspecializacao, 'Implemento Celeste', 2 + conta(R, 8, 16), 'Livro p. 115');
  // Teste de Resistência Mestre: sobe o treino que falta, sem mexer no que a pessoa marcou
  const prof = t => t === 2 ? Math.floor(bt * 1.5) : t === 1 ? bt : 0, treino = {}; for (const [t] of RESISTENCIAS) treino[t] = +f.trs[t] || 0;
  for (const s of new Set(f.niveis)) if (N(s) >= 9) { const q = trMestre(f, s); for (const [t, v] of [[q.um, 2], [q.dois, q.fixo ? 2 : 1]]) if (t && treino[t] < v) { soma(c.resistencias[t], 'Teste de Resistência Mestre', prof(v) - prof(treino[t]), 'Livro p. ' + PAG[s]['*']); treino[t] = v; } }
  c.treinoTR = treino;
  if (R >= 10) { soma(c.deslocamento, 'Restrição Definitiva', 3, 'Livro p. 115'); const v = 2 * bt - Math.floor(bt * 1.5), fis = ['FOR', 'DES', 'CON'];
    for (const [p, a] of PERICIAS) if (fis.includes(a) && +f.pericias[p]?.t === 2) soma(c.pericias[p], 'Restrição Definitiva', v, 'Livro p. 115'); for (const [t, a] of RESISTENCIAS) if (fis.includes(a) && treino[t] === 2) soma(c.resistencias[t], 'Restrição Definitiva', v, 'Livro p. 115'); }
}
/** Força ou Constituição na Defesa: a escolhida ou a maior */
export const defesaR = (f, M) => ['FOR', 'CON'].includes(esc(f).defR) ? esc(f).defR : M.CON > M.FOR ? 'CON' : 'FOR';
/** bônus num ataque desarmado ou de arma do inventário */
export function noGolpe(f, c, g, { des, marcial, dist, arremesso, pesada }) {
  if (esc(f).off) return g; const N = s => nivelEm(f, s), L = N('lutador'), E = N('combate'), R = N('restringido'), por = []; let a = 0, d = 0, dd = 0; const poe = (n, x, y, z = 0) => { a += x; d += y; dd += z; por.push(n); };
  if (L >= 5 && (des || marcial)) poe('Gosto pela Luta', 2 + conta(L, 8, 12, 16, 20), 1 + conta(L, 9, 13, 17)); if (L >= 20 && des) poe('Lutador Superior', 0, 0, 1);
  if (E && !des) { const q = estilo(E); if (dist && tem(f, 'estilos', 'Estilo Distante')) poe('Estilo Distante', 1 + q.a, 2 + q.d); if (arremesso && tem(f, 'estilos', 'Estilo do Arremessador')) poe('Estilo do Arremessador', 0, 2 + q.d); if (pesada && tem(f, 'estilos', 'Estilo Massivo')) poe('Estilo Massivo', 0, 1 + q.d); }
  if (E >= 20) poe('Autossuficiente', 0, 0, 1); if (R >= 20) poe('Libertação do Destino', 5, Math.floor(c.n / 2));
  return { ...g, atq: g.atq + a, somaD: g.somaD + d, dano: dd ? maisDado(g.dano, dd) : g.dano, por };
}
/** dano a mais de um Feitiço de dano: Conjuração Aprimorada e Foco em Destruição. "dados" é quantos dados o Feitiço rola */
export function noFeitico(f, c, nivel, dados = 0) {
  const T = nivelEm(f, 'tecnica'); if (!T || esc(f).off) return []; const m = c.M[f.attrTec], n = c.n, v = { 1: m, 2: m, 3: 2 * m, 4: 2 * m + n, 5: 2 * m + 2 * n, TM: 3 * m + 3 * n, 'Máx': 3 * m + 3 * n }[nivel], o = [];
  if (v) o.push(['Conjuração Aprimorada', v]); if (T >= 10 && tem(f, 'foco', 'Destruição')) o.push(['Destruição', dados + c.bt]); return o;
}
/** custo depois do Foco em Economia (−2, nível 1 pode ir a 0) e d'O Honrado (metade nos níveis 1 a 3) */
export function custoBase(f, nivel, pe) { const T = nivelEm(f, 'tecnica'); if (esc(f).off || !pe) return pe; let v = pe; if (T >= 10 && tem(f, 'foco', 'Economia')) v = Math.max(+nivel === 1 ? 0 : 1, v - 2); if (T >= 20 && [1, 2, 3].includes(+nivel)) v = Math.floor(v / 2); return v; }

const empolga = (L, n) => (L >= 11 ? ['', '2d4', '2d6', '2d8', '3d6'] : ['', '1d4', '1d6', '2d4', '2d6'])[n - 1] || '';
/** contadores que as habilidades base criam sozinhas; "u" é quanto já foi usado */
export function contadores(f, c) {
  const U = f.extras.rec.hb || {}, N = s => nivelEm(f, s), M = c.M, L = N('lutador'), E = N('combate'), S = N('suporte'), C = N('controlador'), o = [], livres = (f.extras.recursos || []).map(r => norma(r.nome || r.n));
  const poe = (k, n, max0, rec, x = {}) => { const max = max0 + (+f.extras.aj?.hb?.[k] || 0); if (max > 0 && !livres.includes(norma(n))) o.push({ k, n, max, cur: Math.max(0, max - Math.min(max, +U[k] || 0)), rec, ...x }); };
  if (L && !livres.includes('NIVEL DE EMPOLGACAO')) { const ini = L >= 20 ? 2 : 1, cur = Math.max(1, Math.min(5, +U.emp || ini)); o.push({ k: 'emp', n: 'Nível de Empolgação', max: 5, cur, rec: 'comb', dado: empolga(L, cur) }); }
  if (E) poe('prep', 'Pontos de Preparo', E + M.SAB, 'preparo');
  if (S) { const a = ['PRE', 'SAB'].includes(f.attrEsp) ? f.attrEsp : M.SAB > M.PRE ? 'SAB' : 'PRE'; poe('sup', 'Curas do Suporte', M[a] * (S >= 20 ? 2 : 1), 'curto', { dado: curaS(S, M[a], c.bt) }); if (S >= 5) poe('ver', 'Versatilidade', M.SAB, 'curto'); if (S >= 10) poe('med', 'Medicina Infalível', Math.floor(S / 2) + c.bt, 'curto'); }
  if (C >= 10) poe('res', 'Reserva para Invocação', 1, 'curto'); return o;
}
const curaS = (S, m, bt) => { const v = m + (S >= 10 ? bt : 0) + (S >= 20 ? m : 0); return ['2d6', '2d12', '3d12', '6d8', '6d10'][conta(S, 4, 8, 12, 16)] + (v ? (v < 0 ? '-' : '+') + Math.abs(v) : ''); };
export function descansaBases(f, c, longo) { const U = f.extras.rec.hb; if (!U) return; if (longo) { f.extras.rec.hb = {}; return; } for (const r of contadores(f, c)) if (r.rec !== 'preparo') delete U[r.k]; else U[r.k] = Math.max(0, Math.min(r.max, +U[r.k] || 0) - Math.floor(r.max / 2)); }

/** o que cada habilidade vale agora, em frases curtas; as que começam com "Somado:" já estão nas contas */
export function agora(b, f, c) {
  const n = nivelEm(f, b.s), M = c.M, q = estilo(n), si = v => (v < 0 ? '−' : '+') + Math.abs(v), S = t => (esc(f).off ? 'Some à mão: ' : 'Somado: ') + t;
  switch (`${b.s}/${b.n}`) {
    case 'lutador/Corpo Treinado': return [`Somado: dano desarmado ${c.golpes.find(g => g.id === 'des')?.dano}`];
    case 'lutador/Empolgação': return [`Dados do nível 2 ao 5: ${[2, 3, 4, 5].map(x => empolga(n, x)).join(', ')}`];
    case 'lutador/Reflexo Evasivo': return [S(`${Math.floor(n / 2)} de redução de dano, exceto alma`)];
    case 'lutador/Implemento Marcial': case 'combate/Implemento Marcial': return [S(`+${2 + conta(n, 8, 16)} nas CDs`)];
    case 'lutador/Gosto pela Luta': return [S(`+${2 + conta(n, 8, 12, 16, 20)} no ataque desarmado e com arma marcial, +${1 + conta(n, 9, 13, 17)} no dano e em Fortitude`)];
    case 'lutador/Empolgação Máxima': return ['Já vale no contador de Empolgação'];
    case 'lutador/Lutador Superior': return [S('1 dado a mais no desarmado; Empolgação começa em 2')];
    case 'combate/Repertório do Especialista': return (esc(f).estilos || []).map(x => ({ 'Estilo Defensivo': S(`+${2 + q.d} na Defesa`), 'Estilo Distante': S(`+${1 + q.a} no acerto e +${2 + q.d} no dano a distância`), 'Estilo do Arremessador': S(`+${2 + q.d} no dano com arma de arremesso`), 'Estilo Massivo': `+${1 + q.d} no dano. Já soma nas armas pesadas; em outra arma de duas mãos, some à mão`, 'Estilo do Duelista': `Duelista: some +${1 + q.a} no acerto e +${2 + q.d} no dano com uma mão livre`, 'Estilo Duplo': `Duplo: some +${1 + q.d} no dano lutando com duas armas`, 'Estilo do Interceptador': `Interceptador: reduz ${1 + q.d}d10 ${si(Math.max(M.FOR, M.DES, M.SAB))}` })[x]).filter(Boolean);
    case 'combate/Artes do Combate': return [`${Math.max(0, n + M.SAB)} Pontos de Preparo, no contador do Combate`];
    case 'combate/Autossuficiente': return [S('1 dado de dano a mais nos ataques')];
    case 'tecnica/Conjuração Aprimorada': { const v = x => noFeitico({ ...f, extras: { ...f.extras, esp: {} } }, c, x)[0]?.[1] || 0; return [(esc(f).off ? 'Some à mão no dano: ' : 'Somado ao lançar: ') + [1, 2, 3, 4, 5].filter(x => x <= c.acesso).map(x => `Nível ${x} ${si(v(x))}`).join(', ')]; }
    case 'tecnica/Adiantar a Evolução': return [`Somado: acesso até Feitiços de Nível ${c.acesso}`];
    case 'tecnica/Foco Amaldiçoado': return (esc(f).foco || []).map(x => ({ 'Destruição': (esc(f).off ? 'Some à mão: ' : 'Somado ao lançar: ') + `+1 por dado e +${c.bt} no dano`, Economia: S(`−2 no custo dos Feitiços e +${c.bt} PE`), Refino: S(`+${Math.floor(c.bt / 2)} nas CDs e no ataque da técnica`) })[x]);
    case 'tecnica/O Honrado': return [S('+5 na CD e no ataque da técnica; metade do custo nos Níveis 1 a 3')];
    case 'controlador/Treinamento em Controle': return [`${invocsMax(n)} invocações pelo nível, 1 a mais ativa em campo${n >= 6 ? `, ${conta(n, 6, 12, 18)} a mais por comando` : ''}`];
    case 'controlador/Controle Aprimorado': return [S('de +2 no 4º Grau até +6 no Grau Especial, no ataque das invocações'), 'Nos outros testes delas, some à mão'];
    case 'suporte/Suporte em Combate': { const r = contadores({ ...f, extras: { ...f.extras, recursos: [] } }, c).find(x => x.k === 'sup'); return r ? [`Cura ${r.dado}, ${r.max} ${r.max > 1 ? 'vezes' : 'vez'} por descanso`] : []; }
    case 'suporte/Medicina Infalível': return [`${Math.floor(n / 2) + c.bt} usos por descanso; +${c.bt} em toda cura`];
    case 'suporte/Versatilidade': return [`${Math.max(0, M.SAB)} usos por descanso`];
    case 'restringido/Restrito pelos Céus': { const a = defesaR(f, M); return [S(`+${Math.max(0, Math.min(n, M[a]))} na Defesa, de ${NOME_ATRIBUTO[a]}`), ...(n >= 4 ? [`${conta(n, 4, 8, 12, 16, 20)} Dádivas do Céu`] : [])]; }
    case 'restringido/Ataque Furtivo': return [`Dano adicional: ${1 + conta(n, 3, 6, 9, 12, 15)}d8`];
    case 'restringido/Versatilidade': return [S(`+${n >= 10 ? 2 : 1} em todas as perícias`)];
    case 'restringido/Esquiva Sobre-humana': return [S(`+${1 + conta(n, 9, 16)} na Defesa e em Reflexos`), ...(n >= 10 ? [`Sucesso crítico em Reflexos a partir de ${20 - Math.floor(c.bt / 2)}`] : [])];
    case 'restringido/Implemento Celeste': return [S(`+${2 + conta(n, 8, 16)} na CD de especialização`)];
    case 'restringido/Restrição Definitiva': return [S('+3 m de deslocamento e o BT inteiro nas perícias e testes físicos em que é mestre'), 'O nível de dano a mais das armas fica com você'];
    case 'restringido/Libertação do Destino': return [S(`+5 no ataque e +${Math.floor(c.n / 2)} no dano`)];
  }
  if (b.n === 'Teste de Resistência Mestre') { const r = trMestre(f, b.s); return r.fixo ? [S('mestre em Fortitude e Reflexos')] : r.um || r.dois ? [S([r.um && `mestre em ${r.um}`, r.dois && `treinado em ${r.dois}`].filter(Boolean).join(', '))] : []; }
  return [];
}
export const invocsMax = n => n ? 2 + conta(n, 3, 6, 9, 10, 12, 15, 18) : 0;
/** o que o Foco em Refino deu a mais: um Feitiço ou uma aptidão */
export const refino = f => nivelEm(f, 'tecnica') >= 10 && tem(f, 'foco', 'Refino') ? (esc(f).refino === 'aptidao' ? 'aptidao' : 'feitico') : '';
/** quantas escolhas ainda faltam */
export const faltam = (f, cat) => doNivel(f, cat).reduce((s, b) => { const q = ESCOLHAS[b.n]; if (q) return s + Math.max(0, q.q(nivelEm(f, b.s)) - (esc(f)[q.k] || []).length); if (b.n === 'Teste de Resistência Mestre') { const r = trMestre(f, b.s); return s + !r.um + !r.dois; } return s; }, 0);

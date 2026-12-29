/* Contas de ameaças (Grimório das Maldições) e de invocações (Livro, cap. 10), portadas do motor já conferido do site anterior.
   Cada valor devolve as parcelas com a página. */
import * as R from './regras.js'; import { nid } from './nuvem.js';
const ATTRS = R.AT.map(a => [a, R.ATN[a]]), ATTR_NAME = R.ATN, mod = R.mod, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), uid = () => nid(12), GRAUS = R.GRAUS;
const der = p => ({ total: p.reduce((s, x) => s + (+x[1] || 0), 0), parts: p, parcelas: p.filter(x => +x[1] || x[2] === 'base') }), fmtN = v => String(v).replace('.', ','), norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
const S = { get gm() { return R.L.gm; } };
/** quem invoca: a ficha aberta, no formato que a conta espera */
let DONO = null; const list = () => DONO ? [DONO] : [], specFx = (c, s) => c.niveis.filter(x => x === s).length;
export const TAM = { 'Minúsculo': [9, '1,5 m', '−5/+5'], 'Pequeno': [9, '1,5 m', '−2/+2'], 'Médio': [9, '1,5 m', '0/0'], 'Grande': [12, '3 m', '+2/−2'], 'Enorme': [13.5, '4,5 m', '+5/−5'], 'Colossal': [18, '9 m', '+10/−10'] };
export const PATAMAR = { lacaio: ['Lacaio', 'Muito Fácil', 1, 20], capanga: ['Capanga', 'Fácil', 1, 24], comum: ['Comum', 'Média', 2, 26], desafio: ['Desafio', 'Difícil', 4, 30], calamidade: ['Calamidade', 'Experiente', 6, 32] };
export function newThreat() { return { id: uid(), kind: 'threat', nome: '', tipo: 'Espírito Amaldiçoado', grau: 0, nd: 1, patamar: 'comum', dif: 1, tam: 'Médio', attrs: { FOR: 10, DES: 10, CON: 10, INT: 10, SAB: 10, PRE: 10 }, attrTec: 'INT', attrAcerto: '', trac: {}, trTr: {}, pericias: [], apt: { EA: 0, CL: 0, BAR: 0, DOM: 0, ER: 0 }, res: '', imu: '', vul: '', acoes: [], carac: [], dotes: [], fase2: '', conceito: '', docs: [], ov: {}, modo: 'edicao' }; }
/** completa o que faltar numa ameaça ou invocação antiga ou importada, sem tirar nada dela */
export function arrumaK(k) {
  const p = k.kind === 'summon' ? newSummon() : newThreat(), obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  for (const c in p) { if (c === 'id') continue; const v = p[c]; if (k[c] == null || (Array.isArray(v) && !Array.isArray(k[c])) || (obj(v) && !obj(k[c]))) k[c] = v; else if (obj(v)) for (const d in v) k[c][d] ??= v[d]; }
  if (k.kind === 'threat' && !PATAMAR[k.patamar]) k.patamar = 'comum';
  return k;
}
export function ndRange(p) { const ks = Object.keys(S.gm[p].vida).map(Number); return [Math.min(...ks), Math.max(...ks)]; }
/** ficha pronta do Grimório: os números são os da ficha original e valem no lugar da conta */
function fixa(t, q) {
  const x = t.fixo, v = (n, d) => ({ ...d, total: n, parts: [], parcelas: [['Valor da ficha original', n]] }), o = { ...q, nd: +t.nd || q.nd, simple: true };
  for (const [k, c] of [['pv', 'pv'], ['def', 'def'], ['cd', 'cd'], ['acerto', 'acerto'], ['aten', 'aten'], ['ini', 'ini']]) if (x[k] != null) o[c] = v(+x[k] || 0, q[c]);
  if (x.tr) o.tr = Object.fromEntries(Object.entries(x.tr).map(([n, b]) => [n, v(+b || 0, {})]));
  for (const k of ['pe', 'rd', 'rdIrr', 'ign', 'guarda']) o[k] = +x[k] || 0; o.pvtAtk = +x.pvt || 0; if (x.ac) o.ac = x.ac; if (x.desl != null) o.desl = +x.desl; o.dn = null; return o;
}
/** ajustes à mão: somam no fim, por cima da conta */
const mais = (d, v) => +v && d ? { ...d, total: Math.round((d.total + +v) * 10) / 10, parcelas: [...d.parcelas, ['Ajuste à mão', +v]] } : d;
function comAjuste(q, a) {
  if (!a) return q; const o = { ...q }; for (const k of ['pv', 'def', 'cd', 'aten', 'ini', 'acerto', 'atk']) if (o[k]) o[k] = mais(o[k], a[k]);
  for (const k of ['pe', 'rd', 'rdIrr', 'ign', 'guarda', 'pvtAtk', 'custo']) if (+a[k]) o[k] = Math.max(0, (+o[k] || 0) + +a[k]); if (+a.desl) o.desl = typeof o.desl === 'object' ? mais(o.desl, a.desl) : Math.max(0, o.desl + +a.desl);
  if (a.tr && o.tr) o.tr = Object.fromEntries(Object.entries(o.tr).map(([t, d]) => [t, mais(d, a.tr[t])])); if (o.ac && (+a.ac0 || +a.ac1)) o.ac = [Math.max(0, o.ac[0] + (+a.ac0 || 0)), Math.max(0, o.ac[1] + (+a.ac1 || 0))]; return o;
}
export const calcThreat = t => comAjuste(t.fixo ? fixa(t, contaDe(t)) : contaDe(t), t.aj);
function contaDe(t) {
  const G = S.gm[t.patamar], [lo, hi] = ndRange(t.patamar), nd = clamp(+t.nd || 1, lo, hi), d = clamp(+t.dif || 0, 0, 2), simple = t.patamar === 'lacaio' || t.patamar === 'capanga';
  const bt = nd <= 4 ? 2 : nd <= 8 ? 3 : nd <= 12 ? 4 : nd <= 16 ? 5 : 6;
  const M = {}; ATTRS.forEach(([a]) => M[a] = mod(t.attrs[a])); const mt = M[t.attrTec];
  /* Acerto usa "Mod de Atributo" e a CD "Mod de Técn" (Grimório, p. 35, 43, 51); Lacaio e Capanga usam a Técn nos dois (Grimório, p. 24, 27). Sem attrAcerto: igual ao da técnica */
  const aA = !simple && ATTR_NAME[t.attrAcerto] ? t.attrAcerto : t.attrTec, ma = M[aA];
  const tr0 = t.trac || {}, tp = t.tipo, maldicao = tp === 'Espírito Amaldiçoado';
  const v = G.vida[nd], pg = 'Grimório, tabela de ' + PATAMAR[t.patamar][0];
  const pv = der([['Base da tabela', v.base, pg], [`Constituição ${t.attrs.CON} × ${v.mult}`, t.attrs.CON * v.mult, pg]]);
  const def = der(simple ? [['Base', 10, 'base'], ['Destreza', M.DES]] : [['Tabela', G.def[nd][d], pg], ['Destreza', M.DES]]);
  const trB = simple ? nd : G.cdtr[nd][3 + d];
  const tr = {}; [['Astúcia', 'INT'], ['Fortitude', 'CON'], ['Reflexos', 'DES'], ['Vontade', 'SAB']].forEach(([n, a]) => tr[n] = der([['Tabela', trB, pg], [ATTR_NAME[a], M[a]]]));
  const acerto = der([['Tabela', simple ? nd : G.dano[nd].ac[d], pg], [ATTR_NAME[aA], ma]]);
  const half = d === 0 && (simple || t.patamar === 'comum'); /* "X + Mod de Técn / 2" no Iniciante de Lacaio, Capanga e Comum (Grimório, p. 24, 27, 34) */
  const cd = der([['Tabela', simple ? nd : G.cdtr[nd][d], pg], [ATTR_NAME[t.attrTec] + (half ? ' ÷ 2' : ''), half ? Math.floor(mt / 2) : mt]]);
  const dn = simple ? G.asp[nd] : G.dano[nd];
  const per = G.per[nd], aB = { lacaio: 0, capanga: 5, comum: 10, desafio: 15, calamidade: nd >= 20 ? 20 : 15 }[t.patamar];
  const percDom = t.pericias.some(p => p.n === 'Percepção' && p.dom);
  const aten = der([['Percepção', (percDom ? per.dom : per.nd_) + M.SAB, pg], ['Patamar', aB, pg], ['Leitura do Livro de Regras (10 + Percepção)', t.atenLR ? 10 : 0, 'Livro, p. 19']]);
  const ini = t.patamar === 'lacaio' ? der([['Destreza', M.DES]]) : der([['ND', t.patamar === 'calamidade' ? Math.min(nd, 20) : nd, pg], ['Metade do mod. de Destreza', Math.floor(M.DES / 2)]]);
  const f = Math.floor, ac = { lacaio: [1, 0], capanga: [1, 0], comum: [1 + f(nd / 5), 1 + f(nd / 10)], desafio: [2 + f(nd / 8), 1 + f(nd / 8)], calamidade: [3 + f(nd / 10), 1 + f(nd / 10)] }[t.patamar];
  const R = G.res ? G.res[nd] : null, asp = !simple ? G.asp[nd] : null;
  const spent = ATTRS.reduce((s, [a]) => s + (t.attrs[a] - 10), 0);
  /* Treinamento Evidente e Necessidade de Agir: +BT perícias dominadas (Grimório, p. 11-12) */
  const maxPer = Math.max(M.INT, M.SAB, M.PRE) + (per.extra || 0) + (['Feiticeiro', 'Usuário de Maldições', 'Humano'].includes(tp) ? bt : 0);
  const danoNd = x => { const g = simple ? G.asp : G.dano; return g[x] || null; };
  /* traços de origem: Aumento de Energia e Estoque Adicional (+ND em PE, Grimório, p. 10, 15), Restrição de Corpo por Energia (PE dobrados, Grimório, p. 14) */
  let pe = v.pe || 0; if (tr0.aumento && t.patamar !== 'lacaio' && (maldicao || tp === 'Corpo Amaldiçoado')) pe += nd; if (tr0.corpoEnergia && tp === 'Restrito Celeste') pe *= 2;
  const ib = bt - 2, cMod = Math.max(0, M.CON);
  const regen = maldicao ? cMod * ({ capanga: [0, 0, 4, 5, 6], comum: [0, 3, 4, 7, 12], desafio: [0, 3, 6, 10, 12], calamidade: [0, 3, 6, 10, 12] }[t.patamar] || [0, 0, 0, 0, 0])[ib] : 0; /* Grimório, p. 10 */
  const er = tr0.er && !maldicao ? Math.floor(cMod * bt * ({ capanga: [0, 0, 1, 1, 1], comum: [0, 1, 1, 1.5, 2], desafio: [0, 1, 1.5, 2, 2], calamidade: [0, 1, 1.5, 2, 2] }[t.patamar] || [0, 0, 0, 0, 0])[ib]) : 0; /* Grimório, p. 70 */
  const tm = tr0.tm ? { dados: { desafio: 5, calamidade: 7 }[t.patamar] || 0 } : null; /* Grimório, p. 69 */
  return { nd, lo, hi, bt, M, pv, def, tr, acerto, cd, dn, per, aten, ini, ac, rd: v.rd, ign: v.ign, pe, pts: v.attr, aA, regen, er, tm, spent, desl: TAM[t.tam][0] * v.desl, rdIrr: R ? R[0] : 0, pvtAtk: R ? R[1] : (G.pvt ? G.pvt[nd] : 0), guarda: asp ? asp.guarda : 0, dotes: asp ? asp.dotes : 0, parcial: simple ? 0 : 2 + f(nd / (t.patamar === 'comum' ? 10 : 5)), total: simple ? 0 : 2 + f(nd / (t.patamar === 'comum' ? 15 : 10)), maxPer, limite: PATAMAR[t.patamar][3], danoNd, simple };
}
/* Ações de ameaça (Grimório, p. 53-54): acerto com o valor cheio; TR individual um ND abaixo (Calamidade ND 5: −4 no dano fixo); TR em área, metade do valor cheio.
   Condição: Fraca/Média/Forte/Extrema descem 1/2/3/4 NDs OU custam 2/5/8/10 PE, sem misturar; cada nível pede BT +2/+3/+4/+5. */
export const TH_COND = { Fraca: [1, 2, 2], 'Média': [2, 5, 3], Forte: [3, 8, 4], Extrema: [4, 10, 5] };
function thMetade(dado) { const m = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(String(dado).trim()); if (!m) return null; const q = Math.floor(+m[1] / 2), f = Math.floor((+m[3] || 0) / 2); return q ? q + 'd' + m[2] + (f ? '+' + f : '') : String(f); }
export function acaoDano(t, k, a) {
  if (a.tipo === 'aux') return ''; if (a.dano) return a.dano;
  const cn = a.cond && !a.condPE && TH_COND[a.cond] ? TH_COND[a.cond][0] : 0, tr = a.tipo === 'tr' ? 1 : 0;
  if (tr && !cn && t.patamar === 'calamidade' && k.nd === 5) { const x = k.danoNd(5), m = x && /^(\d+d\d+)\+(\d+)$/.exec(x.dado); if (m) return `${m[1]}+${Math.max(0, +m[2] - 4)}`; }
  const x = k.danoNd(k.nd - cn - tr); if (!x) return `decisão do Narrador (abaixo da ND ${k.lo}, a menor da tabela de ${PATAMAR[t.patamar][0]})`;
  return a.tipo === 'area' ? thMetade(x.dado) || x.dado : x.dado;
}
export function acaoCustoPE(t, k, a) { return (+a.pe || 0) + (a.cond && a.condPE && TH_COND[a.cond] ? TH_COND[a.cond][1] : 0); }
/* Desafiando a Morte: TR de Fortitude CD 25 + 1 para cada 50 de vida negativa (Grimório, p. 19) */
export function desafioCD(pv) { return 25 + Math.floor(Math.max(0, -(+pv || 0)) / 50); }
/* ação bônus e reações por BT (Grimório, p. 28 Capanga, p.36 Comum, p.44 Desafio, p.52 Calamidade); limites de alcance e área por BT (Grimório, p. 53) */
export const TH_LIM = { 2: [12, 4.5, 1], 3: [18, 6, 1], 4: [24, 9, 2], 5: [30, 12, 2], 6: [48, 18, 3] };
function threatBonusBT(t, k) {
  if (t.patamar === 'lacaio') return null;
  const A = t.patamar === 'calamidade' ? { 3: ['2 PE', 'ND+1', '+2', '+2', '4,5 m', '3 m', '5 PE'], 4: ['3 PE', '+12', '+3', '+3', '6 m', '3 m', '8 PE'], 5: ['4 PE', '+12', '+4', '+4', '7,5 m', '4,5 m', '8 PE'], 6: ['5 PE', '+15', '+5', '+5', '9 m', '4,5 m', '8 PE'] }
    : { 2: ['1 PE', 'ND−1', '+1', '+1', '3 m', '1,5 m', '3 PE'], 3: ['2 PE', 'ND', '+2', '+2', '4,5 m', '3 m', '5 PE'], 4: ['3 PE', '+5', '+3', '+3', '6 m', '3 m', '8 PE'], 5: ['4 PE', '+9', '+4', '+4', '7,5 m', '4,5 m', '8 PE'], 6: ['5 PE', '+10', '+5', '+5', '9 m', '4,5 m', '8 PE'] };
  const D = { 2: ['1 PE', '+1', '+1', '+1', '3 PE'], 3: ['2 PE', '+2', '+2', '+2', '5 PE'], 4: ['3 PE', '+3', '+3', '+3', '8 PE'], 5: ['4 PE', '+4', '+4', '+4', '8 PE'], 6: ['5 PE', '+5', '+5', '+5', '8 PE'] };
  const R = ['Evitar 1 ataque de oportunidade', 'Desengajar', 'TR de Reflexos contra o acerto; se passar, o dano cai à metade', 'Reduzir o dano à metade, 1 vez por rodada', 'Uma esquiva garantida, 1 vez por rodada'];
  const pg = { capanga: 28, comum: 36, desafio: 44, calamidade: 52 }[t.patamar];
  return { acao: A[k.bt] || A[Math.max(...Object.keys(A).map(Number).filter(b => b <= k.bt))] || null, def: D[k.bt], reacoes: R.slice(0, k.bt - 1), custoReacao: k.bt + ' PE', pg };
}
export function threatBonusTxt(t, k) { const B = threatBonusBT(t, k); if (!B) return []; const L = [];
  if (B.acao) L.push(['Ação bônus', `${B.acao[0]}: Dano Fixo ${B.acao[1]} · Acerto ${B.acao[2]} · CD ${B.acao[3]} · Alcance ${B.acao[4]} · Área ${B.acao[5]} · Vantagem ${B.acao[6]}. Sem PE: perde a ação bônus e aplica os bônus com uma ação rápida.`]);
  if (B.def) L.push(['Ação bônus ou reação', `${B.def[0]}: TR (especificar) ${B.def[1]} · Defesa ${B.def[2]} · Perícias ${B.def[3]} · Vantagem ${B.def[4]}. Como ação bônus dura a rodada; como reação, 1 turno.`]);
  if (B.reacoes.length) L.push(['Reações do treinamento', `${B.custoReacao} cada: ${B.reacoes.join('; ')}.`]);
  return L; }
/* traços de origem que entram em jogo (Grimório, p. 10-15, 19, 69, 70): só o que se usa na mesa */
export function threatTraits(t, k) { const L = [], tr0 = t.trac || {};
  if (k.regen > 0) L.push(['Regeneração', `Ação Comum ou Rápida e 4 PE: cura ${k.regen} PV. Ferida Interna: 8 PE. Regenerar um membro: 10 PE.`]);
  if (k.er > 0) L.push(['Energia Reversa', `Ação Comum ou Rápida e 2 PE: cura ${k.er} PV. Ferida Interna: 8 PE. Regenerar um membro: 10 PE.`]);
  if (k.tm) L.push(['Técnica Máxima', `20 PE. Indefensável; ignora resistência e redução de dano.${k.tm.dados ? ` Dano padrão da técnica +${k.tm.dados} dados.` : ''} Depois de usar, espera 4 rodadas.`]);
  if (t.tipo === 'Restrito Celeste') L.push(['Resiliência Imediata', `Evita um desmembramento ${k.bt} vezes.`]);
  if (t.tipo === 'Humano') L.push(['Artimanhas e Preparo', `${k.bt} artimanhas e ${k.bt} itens consumíveis.`]);
  if (t.tipo === 'Corpo Amaldiçoado') L.push(['Troca de Núcleo', `Recebe Segunda Fase. Vida extra opcional da Segunda Fase: ${(+t.attrs.CON || 0) * k.bt * 2} PV.`]);
  L.push(['Desafiando a Morte', 'Abaixo de 0 PV: perde metade das ações (arredondando para cima); todo turno faz TR de Fortitude CD 25, +1 a cada 50 de vida negativa; se falhar, pode ser finalizada com uma ação completa. Curas pela metade.']);
  return L; }
export function threatWarnings(t, k) {
  const w = [];
  if (+t.nd !== k.nd) w.push(['aviso', `${PATAMAR[t.patamar][0]} vai de ND ${k.lo} a ${k.hi} nas tabelas do Grimório. Usando ND ${k.nd}.`]);
  if (k.spent > k.pts) w.push(['aviso', `Atributos: ${k.spent} pontos gastos de ${k.pts} disponíveis na ND ${k.nd}.`]); else if (k.spent < k.pts) w.push(['info', `Atributos: sobram ${k.pts - k.spent} pontos (todos começam em 10).`]);
  ATTRS.forEach(([a, n]) => { if (t.attrs[a] > k.limite) w.push(['bloqueio', `${n} ${t.attrs[a]} passa do limite ${k.limite} de ${PATAMAR[t.patamar][0]}.`]); if (t.attrs[a] < 8) w.push(['bloqueio', `${n} não pode ficar abaixo de 8.`]); });
  if (t.pericias.length > Math.max(0, k.maxPer)) w.push(['aviso', `Perícias: ${t.pericias.length} escolhidas, o limite é ${Math.max(0, k.maxPer)} (maior modificador mental${['Feiticeiro', 'Usuário de Maldições', 'Humano'].includes(t.tipo) ? ` + BT ${k.bt} da origem` : ''}).`]);
  if (!k.simple && t.dotes.length > k.dotes) w.push(['aviso', `Dotes: ${t.dotes.length} escolhidos, a tabela dá ${k.dotes}.`]);
  const lim = TH_LIM[k.bt], nM = s => [...String(s).matchAll(/(\d+(?:,\d+)?)\s*m(?:etros?)?\b/gi)].map(x => +x[1].replace(',', '.'));
  t.acoes.forEach(a => { const nm = a.nome || 'Ação';
    if (a.cond && TH_COND[a.cond] && k.bt < TH_COND[a.cond][2]) w.push(['aviso', `${nm}: condição ${a.cond} pede BT +${TH_COND[a.cond][2]}; esta ameaça tem BT +${k.bt}, que aplica até ${['Fraca', 'Média', 'Forte', 'Extrema'][Math.max(0, Math.min(3, k.bt - 2))]} (Grimório, p. 54).`]);
    if (a.tipo === 'area' && !a.dano) { const x = k.danoNd(k.nd - (a.cond && !a.condPE && TH_COND[a.cond] ? TH_COND[a.cond][0] : 0)), q = x && /^(\d+)d/.exec(x.dado); if (q && +q[1] % 2) w.push(['conf', `${nm}: metade de ${x.dado}. O Grimório não diz como dividir um número ímpar de dados; o site arredondou para baixo (${thMetade(x.dado)}). Decisão do Narrador.`]); }
    if (lim && a.tipo !== 'aux' && a.alcance) { const [al, ar] = String(a.alcance).split(/área|raio|cone|linha|esfera|cubo/i); const mA = Math.max(0, ...nM(al)), mR = ar != null ? Math.max(0, ...nM(ar)) : 0;
      if (mA > lim[0]) w.push(['aviso', `${nm}: alcance de ${fmtN(mA)} m passa do alcance máximo de ${lim[0]} m do BT +${k.bt} (Grimório, p. 53).`]);
      if (mR > lim[1]) w.push(['aviso', `${nm}: área de ${fmtN(mR)} m passa da área máxima de ${String(lim[1]).replace('.', ',')} m do BT +${k.bt} (Grimório, p. 53).`]); } });
  const tr0 = t.trac || {}, mal = t.tipo === 'Espírito Amaldiçoado';
  if (tr0.aumento && t.patamar === 'lacaio') w.push(['aviso', 'Aumento de Energia nunca pode ser colocado em Lacaios (Grimório, p. 10).']);
  else if (tr0.aumento && !mal && t.tipo !== 'Corpo Amaldiçoado') w.push(['aviso', 'Aumento de Energia é da Maldição, e o Estoque Adicional, do Corpo Amaldiçoado (Grimório, p. 10, 15). Com esta origem, os PE não mudam.']);
  if (tr0.er && mal) w.push(['aviso', 'Maldições não podem ser curadas por Energia Reversa (Grimório, p. 10). Use a Regeneração.']);
  else if (tr0.er && !k.er) w.push(['info', `Energia Reversa: ${PATAMAR[t.patamar][0]} com BT +${k.bt} não recebe cura (Grimório, p. 70).`]);
  if (tr0.tm) { if (!k.tm.dados) w.push(['aviso', `Técnica Máxima: ${PATAMAR[t.patamar][0]} não recebe dados adicionais (Grimório, p. 69).`]);
    const ndMin = t.patamar === 'calamidade' ? 10 : 15; if (k.nd < ndMin && ['comum', 'desafio', 'calamidade'].includes(t.patamar)) w.push(['aviso', `Técnica Máxima pede Mestre em Feitiçaria e ND ${ndMin} ou mais (${t.patamar === 'calamidade' ? 'Calamidade' : 'Desafio ou Comum'}); esta ameaça é ND ${k.nd} (Grimório, p. 69).`]); }
  if (tr0.corpoEnergia && t.tipo !== 'Restrito Celeste') w.push(['aviso', 'Restrição de Corpo por Energia é de Restrito Celeste (Grimório, p. 14). Com esta origem, os PE não dobram.']);
  w.push(['conf', t.atenLR ? `Atenção ${k.aten.total}: o site está usando a leitura do Livro de Regras (10 + Percepção, Livro, p. 19). O Grimório usa só Percepção + bônus do patamar (Grimório, p. 25), o que daria ${k.aten.total - 10}. Decisão do Narrador.` : `Atenção ${k.aten.total}: o site segue o Grimório (Percepção + bônus do patamar, Grimório, p. 25). O Livro de Regras soma 10 (Livro, p. 19), o que daria ${k.aten.total + 10}. Decisão do Narrador.`]);
  if (!t.acoes.length) w.push(['info', 'A ameaça ainda não tem ações.']);
  if (!t.nome) w.push(['info', 'A ameaça ainda não tem nome.']);
  return w;
}
export const INV_TIPOS = {
  shikigami: ['Shikigami', 'Não pode ter aptidões como características. Se cair sem ser exorcizado, é dissipado e pode voltar com metade do PV pagando o custo; após um descanso, volta com PV máximo. Desmembramento: Cura Aprimorada ou Ofício de Canalizador, em Descanso Longo.'],
  tecnica: ['Shikigami de Técnica (Fundamento)', 'Atributos iniciais 10 (mínimo 8 ao redistribuir). Soma o grau nas rolagens. +1 característica no 4° Grau. PV base +10, e +5 a cada grau seguinte. Turno próprio na iniciativa, sem Autonomia. Exorcizado duas vezes antes de um Descanso Longo, morre e o controlador perde a técnica.'],
  marionete: ['Marionete', 'Não pode ser curada. Imune a dano na alma, Envenenado e venenos não amaldiçoados. Reconstruída volta com metade do PV; na segunda vez, um quarto; na terceira queda é destruída. Dano Psíquico e TRs de Vontade ou Astúcia vão para o invocador. Sem custo base de ativação.'],
  domada: ['Maldição Domada', 'PV do guia multiplicado por 1,5. Mantém atributos, treinamentos, resistências e imunidades. Aptidões e passivas viram Características; Feitiços Auxiliares viram Ação Simples; Feitiços e Ataques viram Ação Complexa. Nível de Aptidão igual à metade do mod. de Presença do controlador. A 0 PV é exorcizada. Visionário não se aplica.'],
  corpo: ['Corpo Amaldiçoado', 'Pode ser curado com Energia Reversa. A 0 PV o núcleo desativa; com PV negativo igual ao máximo, o núcleo quebra. Dura rodadas iguais ao CL do criador; depois, 1 PE por rodada (4° a 2° Grau) ou 2 PE (1° e Especial). Boneco: imune a Envenenado. Biológico: um efeito permanente do Ofício Cozinheiro.'],
};
export function newSummon() { return { id: uid(), kind: 'summon', nome: '', tipo: 'shikigami', grau: 0, dono: '', calc: 'livro', nivelU: 1, nivelC: 1, attrAtk: '', attrCd: '', attrs: { FOR: 8, DES: 8, CON: 8, INT: 8, SAB: 8, PRE: 8 }, pv: 0, def: 0, desl: 9, atk: 0, dano: '1d6', custo: 0, custoAj: 0, trs: '', pericias: '', simples: [], complexas: [], carac: [], notas: '', docs: [], rec: { pv: null, quedas: 0 }, modo: 'edicao' }; }
/* Invocações pelo Capítulo 10 do LR (p.259-265), com calc: 'livro'. Fichas antigas (sem calc) seguem com os valores digitados. */
export function calcSummon(s) { const g = clamp(+s.grau || 0, 0, 4), livro = s.calc === 'livro';
  const dono = list()[0] ?? null, temH = n => dono && (dono.habs || []).some(h => norm(h.n || h) === norm(n));
  const nU = dono ? dono.niveis.length : clamp(+s.nivelU || 1, 1, 20), lvC = dono ? specFx(dono, 'controlador') : clamp(+s.nivelC || 0, 0, 20), btU = 2 + Math.floor((nU - 1) / 4);
  const M = {}; ATTRS.forEach(([a]) => M[a] = mod(+s.attrs[a] || 0)); const C = +s.attrs.CON || 0;
  const pvParts = livro ? [['Base do grau', [10, 25, 40, 60, 80][g], 'Livro, p. 261'], [g < 2 ? 'Metade da Constituição' : 'Constituição', g < 2 ? Math.floor(C / 2) : C, 'Livro, p. 261'], [['Nível do usuário', 'Nível do usuário', 'Nível do usuário', '1,5 × nível do usuário', '2 × nível do usuário'][g], Math.floor(nU * [1, 1, 1, 1.5, 2][g]), 'Livro, p. 261'], ['Ajuste manual', +s.pv || 0]] : [['PV pelo guia de criação', +s.pv || 0, 'Livro, p. 259']];
  if (s.tipo === 'tecnica') pvParts.push(['Shikigami de Técnica', 10 + 5 * g, 'Mecânicas para Invocações']);
  const ve = s.carac.find(c => /^vida extra/i.test(c.n)); if (ve) pvParts.push(['Vida Extra', [5, 10, 15, 20, 30][g], 'Adicionais para Invocações']);
  let pv = der(pvParts); if (s.tipo === 'domada') pv = der([...pvParts, ['Maldição Domada (× 1,5)', Math.floor(pv.total * .5), 'Mecânicas para Invocações']]);
  const dc = s.carac.find(c => /^defesa/i.test(c.n)); const def = der([...(livro ? [['Base do grau', [10, 12, 16, 20, 24][g], 'Livro, p. 261'], ['Destreza', M.DES], ['BT do usuário', btU, 'Livro, p. 261'], ['Ajuste manual', +s.def || 0]] : [['Defesa pelo guia', +s.def || 0, 'Livro, p. 259']]), ['Característica Defesa', dc ? g + 1 : 0, 'Adicionais para Invocações']]);
  const aAt = ['FOR', 'DES'].includes(s.attrAtk) ? s.attrAtk : M.DES > M.FOR ? 'DES' : 'FOR', aCd = ATTR_NAME[s.attrCd] ? s.attrCd : aAt;
  const atk = der([...(livro ? [[ATTR_NAME[aAt], M[aAt], 'Livro, p. 264'], ['BT do usuário', btU, 'Livro, p. 262'], ['Metade do nível de Controlador', Math.floor(lvC / 2), 'Livro, p. 262'], ['Ajuste manual', +s.atk || 0]] : [['Ataque pelo guia', +s.atk || 0]]), ['Grau (Shikigami de Técnica)', s.tipo === 'tecnica' ? g + 1 : 0, 'Mecânicas para Invocações'], ['Característica Acerto', s.carac.some(c => /^acerto/i.test(c.n)) ? g + 1 : 0, 'Adicionais para Invocações']]);
  const cd = livro ? der([['Base', 10, 'base'], ['Metade do nível do usuário (mínimo 1)', Math.max(1, Math.floor(nU / 2)), 'Livro, p. 264'], [ATTR_NAME[aCd], M[aCd], 'Livro, p. 264']]) : null;
  /* Controlador Livro, p. 93: Invocações Resistentes (+BT×5 PV) e Invocações Móveis (+1,5 m; +1,5 m nos níveis 6, 12 e 18) */
  if (temH('INVOCAÇÕES RESISTENTES')) { const bt = 2 + Math.floor((dono.niveis.length - 1) / 4); pv = der([...pv.parts, ['Invocações Resistentes (BT × 5)', bt * 5, 'Livro, p. 93']]); }
  const desl = der([['Deslocamento pelo guia', +s.desl || 0, 'Livro, p. 259'], ['Invocações Móveis', temH('INVOCAÇÕES MÓVEIS') ? 1.5 * (1 + [6, 12, 18].filter(x => lvC >= x).length) : 0, 'Livro, p. 93']]);
  const k = { pv, def, atk, desl, cd, custoCriacao: [1, 2, 3, 4, 4][g], nU, lvC, btU, aAt, w: [] }; if (!livro) return k;
  /* atributos (p.261), ações e características (p.263), custo (p.260, 263), perícias (p.262), grau liberado (p.259) */
  const b0 = s.tipo === 'tecnica' ? 10 : 8, mn = s.tipo === 'tecnica' ? 8 : 6, w = k.w;
  k.pts = [10, 15, 20, 30, 40][g]; k.maxAttr = [16, 20, 24, 26, 30][g]; k.spent = ATTRS.reduce((t, [a]) => t + (+s.attrs[a] || 0) - b0, 0);
  k.base = [2, 2, 3, 3, 4][g]; k.lim = k.base + g + 1; const nS = s.simples.length + s.carac.length, nCx = s.complexas.length; k.total = nS + nCx;
  const custos = [...Array(nS).fill(1), ...Array(nCx).fill(2)].sort((a, b) => a - b), extras = Math.max(0, k.total - k.base);
  k.custoBase = s.tipo === 'marionete' ? 0 : [2, 4, 6, 8, 12][g]; const cEx = custos.slice(0, extras).reduce((a, b) => a + b, 0), cAll = custos.reduce((a, b) => a + b, 0);
  k.custo = Math.max(0, k.custoBase + cEx + (+s.custoAj || 0)); k.custoAll = Math.max(0, k.custoBase + cAll + (+s.custoAj || 0)); s.custo = k.custo; /* s.custo espelha o cálculo: Quimera e Invocações Econômicas leem dele */
  k.perTrein = Math.max(0, 1 + Math.floor(Math.max(M.INT, M.SAB) / 2)) + [1, 1, 2, 2, 3][g];
  k.grauMax = lvC ? (lvC >= 17 ? 4 : lvC >= 13 ? 3 : lvC >= 9 ? 2 : lvC >= 5 ? 1 : 0) : null;
  if (k.spent > k.pts) w.push(['aviso', `Atributos: ${k.spent} pontos gastos de ${k.pts} do ${GRAUS[g]} (Livro, p. 261).`]); else if (k.spent < k.pts) w.push(['info', `Atributos: sobram ${k.pts - k.spent} pontos (todos começam em ${b0}).`]);
  ATTRS.forEach(([a, n]) => { const v = +s.attrs[a] || 0; if (v > k.maxAttr) w.push(['bloqueio', `${n} ${v} passa do máximo ${k.maxAttr} do ${GRAUS[g]} (Livro, p. 261).`]); if (v < mn) w.push(['bloqueio', `${n} não pode ficar abaixo de ${mn} (Livro, p. 261).`]); });
  if (k.total > k.lim) w.push(['aviso', `Ações e características: ${k.total} escolhidas; o ${GRAUS[g]} tem ${k.base} e aceita até ${g + 1} adicionais, ${k.lim} no total (Livro, p. 263). Habilidades de Controlador podem aumentar.`]);
  if (k.custoAll !== k.custo) w.push(['conf', `Custo: o site soma +1 PE por ação simples ou característica e +2 por ação complexa só nas ${extras} adicionais (as de menor custo), ${k.custo} PE. Se toda escolha aumentar o custo, ficaria ${k.custoAll} PE (Livro, p. 263). Decisão do Narrador.`]);
  if (k.grauMax != null && g > k.grauMax) w.push(['aviso', `Controlador nível ${lvC} cria invocações até o ${GRAUS[k.grauMax]} (Livro, p. 259). Por Interlúdio, o grau segue as regras do Dia-a-Dia Jujutsu.`]);
  return k; }
export const calcInv = (s, f, c) => comAjuste(invoca(s, f, c), s.aj);
function invoca(s, f, c) { DONO = f ? { nome: f.nome, niveis: f.niveis, habs: f.extras.habs } : null; try { const k = calcSummon({ ...s, dono: f ? f.nome : '' }); k.custo ??= +s.custo || 0; const lvC = f ? f.niveis.filter(x => x === 'controlador').length : 0; if (lvC >= 4 && s.calc === 'livro' && !f.extras.esp?.off) k.atk = der([...k.atk.parts, ['Controle Aprimorado', 2 + clamp(+s.grau || 0, 0, 4), 'Livro, p. 91']]); return k; } finally { DONO = null; } }

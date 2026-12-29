/* Contas de Feiticeiros & Maldições 2.5.2 usadas pelas telas. A base vem de src/regras (com páginas); aqui entram
   inventário, carga, condições, exaustão, ataques, vida e descanso. Nada aqui mexe na tela. */
import { ATRIBUTOS, NOME_ATRIBUTO, ORIGENS, ESPECIALIZACOES, PERICIAS, RESISTENCIAS, CONDICOES, GRAUS, CUSTO_FEITICO, APTIDOES, COMPRA, COMPRA_PONTOS, VALORES_FIXOS, mod } from '../regras/base';
import { novoPersonagem, calcular, avisos, acessoFeitico, cotaFeiticos, nivelEm, pontosAtributoDeNivel, pvRolados } from '../regras/personagem';
import * as B from './bases.js'; import * as AL from './alma.js';
export { B, AL };
export { ORIGENS, ESPECIALIZACOES, CONDICOES, GRAUS, CUSTO_FEITICO, APTIDOES, COMPRA, COMPRA_PONTOS, VALORES_FIXOS, mod, avisos, acessoFeitico, cotaFeiticos, nivelEm, pontosAtributoDeNivel, pvRolados };
export let L = null;
export const AT = ATRIBUTOS.map(x => x[0]), ATN = NOME_ATRIBUTO, PER = Object.fromEntries(PERICIAS), TRS = Object.fromEntries(RESISTENCIAS);
export const sin = n => (n < 0 ? '−' : '+') + Math.abs(n);
const lim = (a, b, c) => Math.max(a, Math.min(b, c));
/** nomes do livro vêm em maiúsculas: vira título, mantendo preposições minúsculas */
export const titulo = t => String(t || '').toLowerCase().replace(/(^|[\s(\-–/“"])([\p{L}])/gu, (_, a, b) => a + b.toUpperCase()).replace(/ (De|Da|Do|Das|Dos|E|Em|Com|A|O|À|Ao|Para|Por|Na|No|Nas|Nos|Sem|Pela|Pelo|Um|Uma)(?= )/g, x => x.toLowerCase()).replace(/\b(Pv|Pe|Rd|Cd|Tr|Nd|Bt)\b/g, x => x.toUpperCase());
export const fonte = x => x.b === 'EXTRA' ? String(x.p) : `${x.b === 'GM' ? 'Grimório' : 'Livro'}, p. ${x.p}`;
const nivelDe = g => +(/(\d+)° N/.exec(g || '') || [])[1] || 0;
export async function carregar(fonteDados) {
  L = fonteDados || await fetch('/data/livro.json').then(r => r.json());
  L.cat.forEach((x, i) => { x.i = i; x.nome = titulo(x.n); x.nv = nivelDe(x.g); x.pre = (/\[Pr[ée]-Requisitos?:\s*([^\]]+)\]/i.exec(x.t || '') || [])[1] || ''; });
  return L;
}
export const cat = (...c) => L.cat.filter(x => c.includes(x.c));
/** as seis especializações, os talentos e as aptidões, do jeito que a compra de habilidades mostra */
export const TRILHAS = [
  { id: 'lutador', gr: 'Especializações', n: 'Lutador', c: 'lutador', onde: 'habs', im: 'via-PA.webp', foco: 'Combate físico, corpo como arma e resistência.' },
  { id: 'combate', gr: 'Especializações', n: 'Especialista em Combate', c: 'combate', onde: 'habs', im: 'via-MA.webp', foco: 'Armas, estratégia e domínio do campo de batalha.' },
  { id: 'tecnica', gr: 'Especializações', n: 'Especialista em Técnica', c: 'tecnica_esp', onde: 'habs', im: 'via-TI.webp', foco: 'Feitiços e domínio da técnica amaldiçoada.' },
  { id: 'controlador', gr: 'Especializações', n: 'Controlador', c: 'controlador', onde: 'habs', im: 'via-IN.webp', foco: 'Shikigamis, marionetes e corpos amaldiçoados.' },
  { id: 'suporte', gr: 'Especializações', n: 'Suporte', c: 'suporte', onde: 'habs', im: 'via-ER.webp', foco: 'Cura, energia reversa e apoio aos aliados.' },
  { id: 'restringido', gr: 'Especializações', n: 'Restringido', c: 'restringido', onde: 'habs', im: 'via-RC.webp', foco: 'Corpo além do limite, sem energia amaldiçoada.' },
  { id: 'talento', gr: 'Talentos', n: 'Talentos', c: 'talento', onde: 'talentos', im: 'via-ST.webp', foco: 'No lugar de uma habilidade de especialização, ou vindos da origem e de treinamentos.' },
  ...[['AURA', 'Aura', 'AU', 'via-AU.webp'], ['CONTROLE E LEITURA', 'Controle e Leitura', 'CL', 'via-CL.webp'], ['BARREIRA', 'Barreira', 'BAR', 'via-BR.webp'], ['DOMÍNIO', 'Domínio', 'DOM', 'via-DO.webp'], ['ENERGIA REVERSA', 'Energia Reversa', 'ER', 'via-AE.webp'], ['ESPECIAIS', 'Especiais', '', 'via-BA.webp']]
    .map(([g, n, k, im]) => ({ id: 'apt-' + (k || 'ESP'), gr: 'Aptidões amaldiçoadas', n, c: 'aptidao', g, apt: k, onde: 'aptidoes', im, foco: 'Uma aptidão a cada nível, a partir do segundo.' })),
  { id: 'apt-MAL', gr: 'Aptidões amaldiçoadas', n: 'De Maldição', c: 'x_maldicao_apt', onde: 'aptidoes', im: 'via-MD.webp', foco: 'Anatomia e aptidões da origem Maldição.' },
];
export const listaTrilha = t => L.cat.filter(x => x.c === t.c && (t.onde === 'habs' ? x.nv > 0 : t.id === 'talento' ? /^TALENTOS/.test(x.g) : t.g ? x.g === 'APTIDÕES DE ' + t.g || x.g === 'APTIDÕES ' + t.g : true));
/** o que falta para pegar; "olhe" são requisitos escritos que a pessoa confere */
export function req(f, c, t, x) {
  const falta = [];
  if (t.onde === 'habs') { const n = nivelEm(f, t.id); if (!n) falta.push(`um nível de ${t.n}`); else if (n < x.nv) falta.push(`nível ${x.nv} de ${t.n}`); }
  if (t.onde === 'aptidoes') { if (f.origem === 'restringido') falta.push('energia amaldiçoada'); if (t.id === 'apt-MAL' && f.origem !== 'maldicao' && !ex(f).hospedeiro) falta.push('origem Maldição'); }
  const m = /N[íi]vel de Personagem (\d+)|(?:^|[,;] ?)N[íi]vel (\d+)(?=$|[,;. ])/i.exec(x.pre), nv = m && +(m[1] || m[2]); if (nv && c.n < nv) falta.push('nível ' + nv);
  for (const a of AT) { const q = new RegExp(ATN[a] + ' (\\d+)').exec(x.pre); if (q && !/ ou /.test(x.pre) && c.A[a] < +q[1]) falta.push(`${ATN[a]} ${q[1]}`); }
  for (const [k, n] of Object.entries(APTIDOES)) { const q = new RegExp(`(?:N[íi]vel de Aptidão em )${n} (\\d+)`, 'i').exec(x.pre); if (q && (+f.apt[k] || 0) < +q[1]) falta.push(`${n} ${q[1]}`); }
  if (!/ ou /.test(x.pre)) for (const p in PER) { const t = new RegExp(`(Treinad[oa]|Mestre) em ${p}(?=$|[,;.\\s])`, 'i').exec(x.pre); if (t && (+f.pericias[p]?.t || 0) < (/mestre/i.test(t[1]) ? 2 : 1)) falta.push(`${t[1].toLowerCase()} em ${p}`); }
  return { ok: !falta.length, falta, olhe: x.pre };
}

// ---------- ficha
export const ex = f => f.extras;
const PADRAO = () => ({ avatar: '', aspectos: { tracos: '', ideais: '', ligacoes: '', complicacoes: '', dominio: '' }, habs: [], talentos: [], aptidoes: [], estilo: [], tecnica: { nome: '', func: '' }, esp: {}, ataques: [], inv: [], votos: [], invocs: [], oficio: '', rec: { exa: 0, ds: 0, df: 0, almaP: 0, pvX: 0, peX: 0 }, aj: {}, pronta: false });
export function arruma(f) {
  // ficha feita no site antigo ou na versão anterior: já estava em jogo, a não ser que tenha parado no meio da criação de lá
  if (f.extras?.pronta === undefined) { const x = f.extras ?? {}; f.extras = { ...x, pronta: !!x.done || x.modo === 'jogo' || x.step == null || +x.step >= 9 }; }
  const n = novoPersonagem(); for (const k in n) if (f[k] === undefined) f[k] = n[k];
  f.extras ??= {}; const p = PADRAO(); for (const k in p) if (f.extras[k] == null || (Array.isArray(p[k]) && !Array.isArray(f.extras[k]))) f.extras[k] = p[k];
  for (const k in p.aspectos) f.extras.aspectos[k] ??= ''; for (const k in p.rec) f.extras.rec[k] ??= 0;
  if (typeof f.extras.tecnica !== 'object') f.extras.tecnica = { nome: String(f.extras.tecnica || ''), func: '' };
  for (const s of f.feiticos) { s.id ??= Math.random().toString(36).slice(2, 10); s.forja ??= {}; }
  f.conds = f.conds.map(c => typeof c === 'string' ? c : c?.n).filter(Boolean); if (f.extras.done) f.extras.pronta = true;
  return f;
}
export const nova = () => { const f = arruma(novoPersonagem()); f.extras.pronta = false; return f; };
export const temTecnica = f => f.origem !== 'semtecnica' && f.origem !== 'restringido', temEnergia = f => f.origem !== 'restringido';
export const espNome = f => { const m = new Map(); f.niveis.forEach(s => m.set(s, (m.get(s) || 0) + 1)); return [...m].map(([s, q]) => ESPECIALIZACOES[s].n + (m.size > 1 ? ' ' + q : '')).join(' / '); };
export const origemNome = f => f.origem === 'homebrew' ? 'Origem homebrew' : ORIGENS[f.origem].n;

/** uniformes e escudos: [nome, Defesa ou RD, perícias de Destreza, custo, espaços ou dano] (Livro p. 140 e 141) */
export const UNIF = { '': ['Uniforme comum', 0, 0, 0, 0], leve: ['Revestimento Leve', 2, 0, 1, 0], medio: ['Revestimento Médio', 4, -2, 2, 2], robusto: ['Revestimento Robusto', 6, -4, 3, 4], medida: ['Sob Medida', 1, 0, 2, 0] };
export const ESC = { pequeno: ['Escudo Pequeno', 2, 0, 2, '1d3'], leve: ['Escudo Leve', 2, -1, 1, '1d4'], medio: ['Escudo Médio', 4, -2, 2, '1d6'], pesado: ['Escudo Pesado', 6, -4, 3, '1d8'] };
export const COTA = { '4º Grau': [2, 0, 0, 0], '3º Grau': [3, 1, 0, 0], '2º Grau': [3, 2, 1, 0], '1º Grau': [3, 3, 2, 1], 'Grau Especial': [Infinity, 4, 3, 2] };
export const TIPOI = { arma: 'Arma', uniforme: 'Uniforme', escudo: 'Escudo', especial: 'Item especial', kit: 'Kit de ferramentas', consumivel: 'Consumível', outro: 'Outro' };
/** condições (Livro p. 318 e 319): penalidades iguais não se somam, vale a mais severa.
    atq, per, tr, def, ref (Reflexos), ini, percep; ml = metade do deslocamento, z = sem deslocamento, max = deslocamento fixo */
export const COND = {
  Abalado: { atq: -1, per: -1 }, Amedrontado: { atq: -3, per: -3 }, Envenenado: { atq: -2, per: -2, tr: -2 }, Enredado: { atq: -2, def: -2, ml: 1 }, Lento: { ml: 1 }, Caído: { max: 4.5 },
  Desprevenido: { def: -3, ref: -3 }, Agarrado: { def: -3, ref: -3, z: 1 }, Atordoado: { def: -3, ref: -3 }, Cego: { def: -3, ref: -3, ml: 1, percep: -5 }, Paralisado: { def: -10, z: 1 }, Imóvel: { z: 1 }, Inconsciente: { z: 1 },
  Surdo: { ini: -5 }, Fragilizado: { rd0: 1 }, Condenado: { custo: 1 }, Sofrendo: { m3: 1 }, Exposto: {}, Aterrorizado: {}, Confuso: {}, Desorientado: {}, Enfeitiçado: {}, Engasgando: {}, Enjoado: {}, Sangramento: {} };
export const CONDS = [...new Set([...CONDICOES, 'Sofrendo'])].sort((a, b) => a.localeCompare(b, 'pt'));
export function textoCond(n) { for (const x of cat('condicao')) { const m = new RegExp(`• ${n} \\(([^)]+)\\)\\. ([^•]+)`).exec(x.t); if (m) return { g: m[1], t: m[2].trim(), p: x.p }; } return null; }
const soma = (d, r, v, p) => { if (v) { d.total += v; d.parcelas.push([r, v, p]); } };
const DADOU = ['1d4', '1d8', '1d10', '1d12', '2d8', '2d12'];
/** custo de um Feitiço para esta ficha: Marca Registrada do Inato (−1, mínimo 1) e Condenado (+1) */
export function custoFeitico(s, f, c) { const v = +s.pe || 0; let r = B.custoBase(f, s.nivel, v); if (s.marca && f.origem === 'inato' && r > 0) r = Math.max(1, r - 1); if (v > 0 && c) r += c.pen.custo + c.alma.custo; return r; }
export const nvTxt = s => { const n = s.nivel ?? s.forja?.nivel; return n === 'Máx' || n === 'TM' ? 'Técnica Máxima' : n === 'Dom' ? 'Domínio' : n === 'Pas' ? 'Passivo' : n == null || n === '' ? 'Sem nível' : 'Nível ' + n; };

const falta = (n, um, varios) => n === 1 ? `Falta 1 ${um}` : `Faltam ${n} ${varios}`;
export function calc(f) {
  arruma(f); const X = ex(f), k = calcular(f), c = { ...k, avisos: [] }; c.nivel = k.n; c.sigE = k.estamina ? 'EST' : 'PE'; c.nomeE = k.estamina ? 'Estamina' : 'Energia'; c.temTecnica = temTecnica(f); c.temEnergia = temEnergia(f);
  c.rd = { total: 0, parcelas: [] }; B.somaBases(f, c, soma);
  const aj = X.aj, MAO = 'Ajuste à mão'; for (const [t, v] of Object.entries(aj.tr || {})) if (c.resistencias[t]) soma(c.resistencias[t], MAO, +v || 0); soma(c.cdTecnica, MAO, +aj.cd || 0); soma(c.cdEspecializacao, MAO, +aj.cde || 0);
  // inventário (p. 129, 140 e 141)
  const I = X.inv.map(i => ({ tipo: 'outro', qtd: 1, peso: 1, ...i }));
  for (const i of I) if (i.eq) {
    const pd = (n, v) => { if (v) for (const [p, a] of PERICIAS) if (a === 'DES') soma(c.pericias[p], n, v, 'Livro p. 140'); };
    if (i.tipo === 'uniforme') { const u = i.rev === 'proprio' ? ['Revestimento próprio', +i.def || 0, +i.pen || 0] : UNIF[i.rev || ''] || UNIF['']; soma(c.defesa, i.nome || u[0], u[1], 'Livro p. 140'); pd(i.nome || u[0], u[2]); if (i.rev === 'medida') for (const p of ['Acrobacia', 'Furtividade']) soma(c.pericias[p], 'Sob Medida', 2, 'Livro p. 140'); }
    if (i.tipo === 'escudo') { const s = ESC[i.esc]; soma(c.rd, i.nome || 'Escudo', s ? s[1] : +i.rd || 0, 'Livro p. 141'); pd(i.nome || 'Escudo', s ? s[2] : +i.pen || 0); }
    if (+i.def && i.tipo !== 'uniforme') soma(c.defesa, i.nome, +i.def); if (+i.rd && i.tipo !== 'escudo') soma(c.rd, i.nome, +i.rd);
  }
  soma(c.rd, 'Outros bônus', +X.aj.rd || 0);
  c.cargaLim = 8 + 2 * k.M.FOR + (+aj.carga || 0); c.carga = Math.round(I.reduce((s, i) => s + (+i.peso || 0) * (+i.qtd || 0), 0) * 10) / 10; c.sobre = c.carga > c.cargaLim;
  if (c.sobre) { soma(c.defesa, 'Sobrecarregado', -5, 'Livro p. 129'); soma(c.deslocamento, 'Sobrecarregado', -4.5, 'Livro p. 129'); }
  // exaustão (p. 324) e condições (p. 318 e 319)
  const exa = lim(0, 10, +X.rec.exa || 0), nomes = new Set(f.conds); if (exa >= 2) nomes.add('Desprevenido'); if (exa >= 3) nomes.add('Exposto'); if (exa >= 4) { nomes.add('Condenado'); nomes.add('Desorientado'); }
  if (exa >= 5) soma(c.pv, 'Exaustão', -Math.max(50, Math.ceil(c.pv.total / 2)), 'Livro p. 324'); else if (exa >= 3) soma(c.pv, 'Exaustão', -Math.max(20, Math.ceil(c.pv.total / 4)), 'Livro p. 324');
  // a alma (p. 311 e 312): a Integridade é o máximo de PV, e o que ela perde sai também da vida máxima
  c.almaMax = Math.max(1, c.pv.total); const perda = Math.min(c.almaMax, +X.rec.almaP || 0); c.almaA = c.almaMax - perda; c.alma = AL.estado(c.almaA, c.almaMax); soma(c.pv, perda > 0 ? 'Dano na alma' : 'Alma acima do máximo', -perda, 'Livro p. 311');
  const nE = new Set(nomes); for (const n of c.alma.conds) nomes.add(n); c.condsDe = Object.fromEntries([...nomes].map(n => [n, nE.has(n) ? 'da exaustão' : 'da alma']));
  if (X.talentos.some(h => B.norma(h.n) === 'ALMA INQUEBRAVEL')) { const t = c.treinoTR?.Integridade ?? (+f.trs.Integridade || 0); if (!t) { soma(c.resistencias.Integridade, 'Alma Inquebrável (BT)', c.bt, 'Livro p. 166'); c.treinoTR = { ...c.treinoTR, Integridade: 1 }; } c.rdAlma = Math.floor(k.n / 4); } else c.rdAlma = 0;
  if (X.aptidoes.some(h => B.norma(h.n) === 'ALMA MALDITA')) { const max = 2 + [6, 12, 18].filter(x => k.n >= x).length; c.almaMaldita = { max, tem: Math.max(0, max - (+X.rec.am || 0)), anula: k.n >= 15 }; }
  c.mestreInt = Math.max(+f.trs.Integridade || 0, c.treinoTR?.Integridade || 0) === 2;
  if (c.alma.v) for (const d of [c.iniciativa, ...Object.values(c.pericias), ...Object.values(c.resistencias)]) soma(d, 'Alma ' + c.alma.n.toLowerCase(), c.alma.v, 'Livro p. 312');
  const P = { atq: 0, per: 0, tr: 0, def: 0, ref: 0, ini: 0, percep: 0, custo: 0 }; let ml = 0, z = 0, mx = 0, m3 = 0, rd0 = 0;
  for (const n of nomes) { const q = COND[n]; if (!q) continue; for (const a of ['atq', 'per', 'tr', 'def', 'ref', 'ini', 'percep']) P[a] = Math.min(P[a], q[a] || 0); P.custo = Math.max(P.custo, q.custo || 0); ml ||= q.ml; z ||= q.z; mx ||= q.max; m3 ||= q.m3; rd0 ||= q.rd0; }
  c.pen = P; c.exa = exa; c.condsAuto = [...nomes].filter(n => !f.conds.includes(n));
  const T = (d, v) => { soma(d, 'Condições', v, 'Livro p. 318'); };
  T(c.defesa, P.def); for (const p in c.pericias) T(c.pericias[p], P.per + (p === 'Percepção' ? P.percep : 0)); for (const t in c.resistencias) T(c.resistencias[t], P.tr + (t === 'Reflexos' ? P.ref : 0)); T(c.iniciativa, P.ini);
  if (exa) { const s = 'Livro p. 324'; for (const d of [c.defesa, c.iniciativa, c.cdTecnica, c.cdEspecializacao, ...Object.values(c.pericias), ...Object.values(c.resistencias)]) soma(d, 'Exaustão', -exa, s); soma(c.deslocamento, 'Exaustão', -1.5 * exa, s); }
  if (rd0) { c.rd.parcelas.push(['Fragilizado', -c.rd.total]); c.rd.total = 0; c.rdAlma = 0; }
  c.atencao.total = 10 + c.pericias['Percepção'].total + (+f.bonus.aten || 0);
  let d = c.deslocamento.total - (m3 ? 3 : 0); if (ml) d /= 2; if (mx) d = Math.min(d, mx); if (z) d = 0; c.desl = Math.max(0, Math.round(d * 10) / 10);
  // vida e energia de agora
  c.pvMax = c.almaA; c.peMax = Math.max(0, c.pe.total); c.pvA = (f.atual.pv == null ? c.pvMax : Math.min(f.atual.pv, c.pvMax)) + Math.max(0, +X.rec.pvX || 0); c.peA = f.atual.pe == null ? c.peMax : Math.min(f.atual.pe, c.peMax); c.peA += Math.max(0, +X.rec.peX || 0); c.temp = +f.atual.pvTemp || 0;
  c.penAtq = P.atq - exa + c.alma.v; c.atq = a => k.M[a] + k.metade + k.bt + c.penAtq; c.atqTec = k.ataqueTecnica.total + c.penAtq + (+aj.atq || 0);
  // ataques: desarmado, armas equipadas e os escritos à mão
  const lut = nivelEm(f, 'lutador'), G = [];
  const arma = (o, tr) => { const b = k.M[o.attr] + k.metade + (tr ? k.bt : 0) + (+o.bonus || 0) + c.penAtq; return { ...o, atq: b, somaD: k.M[o.attr] + (+o.bdano || 0) + c.alma.v, crit: Math.min(20, parseInt(o.crit, 10) || 20) }; };
  const poe = (g, q) => G.push(B.noGolpe(f, c, arma(g, q.tr), q));
  const dz = aj.des || {}; c.desDado = lut ? DADOU[1 + [5, 9, 13, 17].filter(x => lut >= x).length] : DADOU[0]; poe({ id: 'des', nome: 'Desarmado', bonus: +dz.atq || 0, bdano: +dz.dano || 0, attr: lut && k.M.DES > k.M.FOR ? 'DES' : 'FOR', dano: dz.dado || c.desDado, tipo: 'Impacto', prop: lut ? 'Corpo Treinado' : '' }, { tr: true, des: true });
  I.forEach((i, n) => { if (i.tipo !== 'arma' || !i.eq) return; const dist = /dist|fogo|arco|besta/i.test((i.desc || '') + (i.grupo || '')) && !/arremess/i.test(i.prop || ''), fin = /fineza/i.test(i.prop || '');
    const a = AT.includes(i.attr) ? i.attr : dist ? 'DES' : fin && k.M.DES > k.M.FOR ? 'DES' : 'FOR', m = /^\s*([\dd+ ]+)\s*(.*)$/.exec(i.dano || ''); poe({ id: 'i' + n, nome: i.nome, attr: a, dano: (m ? m[1] : i.dano || '').replace(/ /g, ''), tipo: m ? m[2] : '', crit: i.crit, prop: i.prop, bonus: i.batq, bdano: i.bdano }, { tr: i.tr !== false, dist, marcial: /\bmarcial\b/i.test(i.prop || ''), arremesso: /arremess/i.test(i.prop || ''), pesada: /pesad/i.test(i.prop || '') }); });
  X.ataques.forEach((a, n) => G.push(arma({ id: 'a' + n, nome: a.nome || 'Ataque', attr: AT.includes(a.attr) ? a.attr : 'FOR', dano: a.dano, tipo: a.tipo, crit: a.crit, bonus: a.bonus, prop: '', img: a.img }, !!a.tr))); c.golpes = G;
  // o que falta escolher
  const w = avisos(f, k); c.w = w; c.acesso = acessoFeitico(f, k.n); c.cota = cotaFeiticos(f, k.n); c.feitTem = f.feiticos.filter(s => typeof s.nivel === 'number' && !s.forja?.varDe).length;
  const base = B.doNivel(f, L.cat), nb = new Set(base.map(b => B.norma(b.n))), livre = q => q.filter(h => !nb.has(B.norma(h.n))).length; c.base = base; c.habTem = livre(X.habs) + X.talentos.length; c.habMax = k.n - 1 + (+aj.habs || 0); c.aptTem = livre(X.aptidoes); c.aptMax = c.temEnergia ? k.n - 1 + (+aj.apts || 0) + (B.refino(f) === 'aptidao' ? 1 : 0) : 0; c.ptsAtr = pontosAtributoDeNivel(f, k.n);
  if (f.pvModo === 'rolado') { const n = pvRolados(f).filter(x => x == null).length; if (n) w.push(['info', `${falta(n, 'dado de vida por rolar', 'dados de vida por rolar')}, um por nível de especialização a partir do segundo. Até lá vale o valor fixo (Livro, p. 46).`]); }
  if (c.habTem < c.habMax) w.push(['info', `${falta(c.habMax - c.habTem, 'habilidade ou talento', 'habilidades ou talentos')}: um por nível, a partir do segundo (Livro, p. 46).`]);
  if (c.aptTem < c.aptMax) w.push(['info', `${falta(c.aptMax - c.aptTem, 'aptidão amaldiçoada', 'aptidões amaldiçoadas')}: uma por nível, a partir do segundo (Livro, p. 46).`]);
  return c;
}
/** a etapa da criação em que cada aviso se resolve */
export const etapaDe = t => /habilidade\(s\)|aptid|Aura |Domínio |Barreira /i.test(t) ? 'habilidades' : /Feitiço|cota/.test(t) ? 'tecnica' : /Multiclasse|especialização|Especialista|Grau no|modificador/i.test(t) ? 'especializacao' : /nome/.test(t) ? 'conceito' : /ponto|atributo|Valores|limite|aumente|distribua/i.test(t) ? 'atributos' : 'conceito';

// ---------- vida, energia e tempo (p. 313, 324 e 335)
/** guarda a vida de agora; o que passa do máximo fica à parte, para não se confundir com um máximo que baixou depois */
export function poeVida(f, v, max) { const r = ex(f).rec; r.pvX = Math.max(0, v - max); f.atual.pv = v >= max ? null : v; return v; }
export function sofrer(f, c, v, { rd = false, metade = false } = {}) {
  v = Math.max(0, Math.floor(+v || 0)); if (metade) v = Math.floor(v / 2); if (rd) v = Math.max(0, v - c.rd.total); const M = [], r = ex(f).rec, antes = c.pvA, t = Math.min(c.temp, v), liq = v - t; f.atual.pvTemp = c.temp - t; const pv = poeVida(f, antes - liq, c.pvMax); if (liq <= 0) return { dano: v, M };
  if (antes <= 0) { r.df = Math.min(3, r.df + 1); M.push('Dano nas Portas da Morte: uma falha.'); }
  else if (pv <= 0) { if (c.exa >= 4) { r.df = Math.max(2, r.df); M.push('Portas da Morte, já com duas falhas pela Exaustão 4.'); } else M.push('Portas da Morte: role o teste no começo do turno.'); }
  if (pv < 0 && -pv > c.pvMax) { r.df = 3; M.push('Dano massivo: morre sem passar pelas Portas da Morte.'); }
  if (v >= Math.max(50, Math.ceil(c.pvMax / 2))) M.push('Ferimento Complexo: metade da vida máxima ou mais num golpe.');
  return { dano: v, M };
}
export function curar(f, c, v, livre = false) { const a = c.pvA, n = a + Math.max(0, Math.floor(+v || 0)), pv = poeVida(f, livre ? n : Math.max(a, Math.min(c.pvMax, n)), c.pvMax); if (a <= 0 && pv > 0) ex(f).rec.ds = 0; }
export function poeEnergia(f, v, max) { ex(f).rec.peX = Math.max(0, v - max); f.atual.pe = v >= max ? null : Math.max(0, v); }
export function gastar(f, c, v) { v = Math.max(0, Math.floor(+v || 0)); if (v > c.peA) return false; poeEnergia(f, c.peA - v, c.peMax); return true; }
export function descansoCurto(f, c) { const g = Math.max(0, Math.min(c.peMax, c.peA + Math.floor(c.peMax / 2)) - c.peA); poeEnergia(f, c.peA + g, c.peMax); for (const r of ex(f).recursos || []) if (r.rec === 'curto') r.cur = r.max; else if (r.rec === 'preparo') r.cur = Math.min(+r.max || 0, (+r.cur || 0) + Math.floor((+r.max || 0) / 2)); B.descansaBases(f, c, false); return g; }
/** dano na alma, já reduzido: passa por RD e PV temporários e tira igual da vida, da vida máxima e da Integridade (p. 311) */
export function sofrerAlma(f, c, v) {
  v = Math.min(c.almaA, Math.max(0, Math.floor(+v || 0))); const M = [], r = ex(f).rec, antes = c.pvA; if (!v) return { dano: 0, M };
  r.almaP = c.almaMax - c.almaA + v; const max = c.almaA - v, s = AL.estado(max, c.almaMax), pv = poeVida(f, antes - v, max);
  if (s.morto) { r.df = 3; M.push(AL.efeito(s)); return { dano: v, M }; }
  if (s.n !== c.alma.n) M.push(`Alma ${s.n.toLowerCase()}.`);
  if (antes <= 0) { r.df = Math.min(3, r.df + 1); M.push('Dano nas Portas da Morte: uma falha.'); } else if (pv <= 0) { if (c.exa >= 4) r.df = Math.max(2, r.df); M.push('Portas da Morte: role o teste no começo do turno.'); }
  if (pv < 0 && -pv > max) { r.df = 3; M.push('Dano massivo: morre sem passar pelas Portas da Morte.'); }
  if (v >= Math.max(50, Math.ceil(c.pvMax / 2))) M.push('Ferimento Complexo: metade da vida máxima ou mais num golpe.');
  return { dano: v, M };
}
/** devolve Integridade e vida máxima, e a vida junto */
export function curarAlma(f, c, v, livre = false) { v = Math.max(0, Math.floor(+v || 0)); if (!livre) v = Math.min(Math.max(0, c.almaMax - c.almaA), v); if (!v) return 0; ex(f).rec.almaP = c.almaMax - c.almaA - v; const pv = poeVida(f, c.pvA + v, c.almaA + v); if (c.pvA <= 0 && pv > 0) ex(f).rec.ds = 0; return v; }
export function descansoLongo(f, c) { const r = ex(f).rec; if (c && !c.almaA) return false; if (r.almaP > 0) r.almaP = Math.floor(r.almaP / 2); r.am = 0; r.exa = Math.max(0, r.exa - 1); r.ds = r.df = 0; r.dvg = {}; B.descansaBases(f, c, true); f.atual = { pv: null, pe: null, pvTemp: 0 }; for (const x of ex(f).recursos || []) x.cur = x.max; return true; }
/** dados de vida que ainda dá para gastar, por especialização */
export function dadosVida(f) { const g = ex(f).rec.dvg ||= {}, m = {}; f.niveis.forEach(s => m[s] = (m[s] || 0) + 1); return Object.entries(m).map(([s, q]) => ({ s, d: ESPECIALIZACOES[s].dado, tem: Math.max(0, q - (+g[s] || 0)), q })); }

// ---------- dados
export const d = n => { const a = new Uint32Array(1), mx = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(a); while (a[0] >= mx); return a[0] % n + 1; };
export function expr(t) { const s = String(t).toLowerCase().replace(/−/g, '-').replace(/\s/g, '').replace(/\+-/g, '-'); if (!s || !/^[+-]?(\d*d\d+(k[hl]?\d+)?|\d+)([+-](\d*d\d+(k[hl]?\d+)?|\d+))*$/.test(s)) return null;
  return [...s.matchAll(/([+-]?)(?:(\d*)d(\d+)(?:k([hl]?)(\d+))?|(\d+))/g)].map(x => { const g = x[1] === '-' ? -1 : 1; return x[3] ? { g, q: Math.min(60, +(x[2] || 1)), f: lim(2, 1000, +x[3]), ...(x[5] ? { fica: Math.max(1, +x[5]), menor: x[4] === 'l' } : {}) } : { g, n: +x[6] }; }); }
/** "k1" fica com o maior dado e "kl1" com o menor, como 3d20k1 */
export function rolar(t, dobra = false) { const e = expr(t); if (!e) return null; let tot = 0; const D = []; for (const p of e) { if (p.f) { const r = Array.from({ length: p.q }, () => d(p.f)), fora = p.fica ? r.map((v, i) => [v, i]).sort((a, b) => p.menor ? a[0] - b[0] : b[0] - a[0]).slice(p.fica).map(x => x[1]) : []; D.push({ f: p.f, g: p.g, r, fora }); tot += p.g * r.reduce((a, b, i) => a + (fora.includes(i) ? 0 : b), 0) * (dobra ? 2 : 1); } else tot += p.g * p.n; } return { total: tot, dados: D, expr: String(t).trim(), dobra }; }
export function d20(b, modo = 'n') { const r = [d(20)]; if (modo !== 'n') r.push(d(20)); const x = modo === 'v' ? Math.max(...r) : modo === 'd' ? Math.min(...r) : r[0]; return { r, x, b, total: x + b, modo }; }
export const achaDado = t => { const m = /(\d+d\d+(?:\s*\+\s*\d*d\d+)*)((?:\s*[+−-]\s*\d+(?!d))?)/.exec(String(t || '')); return m ? (m[1] + m[2]).replace(/\s/g, '').replace('−', '-') : ''; };

/** ficha pronta para jogar: valores fixos na ordem sugerida da especialização */
export function rapida(f, sp, nivel = 1) {
  if (sp === 'restringido') f.origem = 'restringido'; f.niveis = Array(lim(1, 20, nivel)).fill(sp);
  const o = { lutador: ['FOR', 'CON', 'DES', 'SAB', 'PRE', 'INT'], combate: ['DES', 'CON', 'FOR', 'SAB', 'INT', 'PRE'], tecnica: ['INT', 'CON', 'DES', 'SAB', 'PRE', 'FOR'], controlador: ['PRE', 'CON', 'DES', 'SAB', 'INT', 'FOR'], suporte: ['SAB', 'CON', 'PRE', 'DES', 'INT', 'FOR'], restringido: ['FOR', 'DES', 'CON', 'SAB', 'INT', 'PRE'] }[sp];
  VALORES_FIXOS.forEach((v, i) => f.base[o[i]] = v); f.bonusOrigem = sp === 'restringido' ? { FOR: 2, DES: 2, CON: 1 } : { [o[0]]: 2, [o[1]]: 1 };
  f.attrEsp = ESPECIALIZACOES[sp].chave[0]; f.attrTec = ESPECIALIZACOES[sp].peMod ? ESPECIALIZACOES[sp].chave[0] : 'INT';
  ex(f).inv = [{ nome: 'Uniforme', tipo: 'uniforme', rev: '', custo: 0, peso: 0, qtd: 1, eq: true }]; return f;
}

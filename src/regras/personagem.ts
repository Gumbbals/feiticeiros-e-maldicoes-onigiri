/* Personagem (feiticeiro) e o cálculo da ficha. Cada número derivado guarda as parcelas e a página (LR). */
import { ATRIBUTOS, NOME_ATRIBUTO, ORIGENS, ESPECIALIZACOES, PERICIAS, RESISTENCIAS, COMPRA, COMPRA_PONTOS, CUSTO_FEITICO, APTIDOES, mod,
  type Atributo, type Especializacao, type Aptidao } from './base';

export type Parcela = [rotulo: string, valor: number, fonte?: string];
export interface Derivado { total: number; parcelas: Parcela[] }
export const derivado = (p: Array<Parcela | null>): Derivado => {
  const v = p.filter((x): x is Parcela => !!x);
  return { total: v.reduce((a, x) => a + x[1], 0), parcelas: v.filter(x => x[1] !== 0 || x[2] === 'base') };
};

export interface Feitico { nome: string; nivel: number | null; pe: number; marca?: boolean; regra?: string; doc?: { id: string; pagina?: number }; forja?: Record<string, unknown> }
export interface Documento { id: string; titulo: string; tipo: 'pdf' | 'drive' | 'gdoc' | 'docx' | 'texto' | 'link'; url?: string; local?: string; pagina?: number }
export interface Personagem {
  id: string; dono?: string; nome: string; jogador: string; metodo: 'fixos' | 'compra' | 'rolagem';
  base: Record<Atributo, number>; bonusOrigem: Partial<Record<Atributo, number>>; incr: Partial<Record<Atributo, number>>;
  origem: keyof typeof ORIGENS | 'homebrew'; cla: string; tipoMaldicao: string;
  niveis: Especializacao[]; pvModo: 'max' | 'fixo' | 'rolado'; attrTec: Atributo; attrEsp: Atributo;
  pericias: Record<string, { t?: 0 | 1 | 2; b?: number }>; trs: Record<string, 0 | 1 | 2>;
  apt: Record<Aptidao, number>; feiticos: Feitico[]; bonus: { def: number; pv: number; pe: number; desl: number; ini: number; aten: number };
  peModMulti: boolean; grauN: string; atual: { pv: number | null; pe: number | null; pvTemp: number }; conds: string[]; docs: Documento[]; notas: string;
  criado: number; atualizado: number;
  /** Campos do site antigo que ainda não têm tela aqui (habilidades, técnica, inventário…). Guardados sem perda até cada tela chegar. */
  extras?: Record<string, unknown>;
}

const uid = () => (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)).replace(/-/g, '').slice(0, 20);
export function novoPersonagem(dono?: string): Personagem {
  const agora = Date.now();
  return { id: uid(), dono, nome: '', jogador: '', metodo: 'fixos', base: { FOR: 10, DES: 10, CON: 10, INT: 10, SAB: 10, PRE: 10 }, bonusOrigem: {}, incr: {},
    origem: 'inato', cla: '', tipoMaldicao: '', niveis: ['lutador'], pvModo: 'max', attrTec: 'INT', attrEsp: 'FOR', pericias: {}, trs: {},
    apt: { AU: 0, CL: 0, BAR: 0, DOM: 0, ER: 0 }, feiticos: [], bonus: { def: 0, pv: 0, pe: 0, desl: 0, ini: 0, aten: 0 }, peModMulti: false, grauN: '',
    atual: { pv: null, pe: null, pvTemp: 0 }, conds: [], docs: [], notas: '', criado: agora, atualizado: agora };
}

export const nivelEm = (c: Pick<Personagem, 'niveis'>, s: Especializacao) => c.niveis.filter(x => x === s).length;

/** o dado de vida que saiu em cada nível a partir do segundo; null enquanto não rolou ou se o dado mudou de tamanho */
export function pvRolados(c: Pick<Personagem, 'niveis' | 'extras'>): (number | null)[] {
  const r = Array.isArray(c.extras?.pvRol) ? c.extras.pvRol as unknown[] : [];
  return c.niveis.slice(1).map((s, i) => { const v = Number(r[i]); return Number.isInteger(v) && v >= 1 && v <= ESPECIALIZACOES[s].dado ? v : null; });
}

export function calcular(c: Personagem) {
  const aj = (c.extras?.aj ?? {}) as { bt?: number; at?: Record<string, number> };
  const n = c.niveis.length, metade = Math.floor(n / 2), bt = 2 + Math.floor((n - 1) / 4) + (+(aj.bt ?? 0) || 0);
  const A = {} as Record<Atributo, number>, M = {} as Record<Atributo, number>;
  for (const [k] of ATRIBUTOS) { A[k] = (+c.base[k] || 0) + (+(c.bonusOrigem[k] ?? 0) || 0) + (+(c.incr[k] ?? 0) || 0) + (+(aj.at?.[k] ?? 0) || 0); M[k] = mod(A[k]); }
  const s0 = ESPECIALIZACOES[c.niveis[0]];
  const estamina = c.niveis.every(s => ESPECIALIZACOES[s].estamina);
  // PV: valor do 1º nível + (máximo do dado ou fixo) por nível seguinte + CON × nível (LR p.20)
  const pvP: Parcela[] = [[`${s0.n} no 1º nível`, s0.pv1, 'LR p.20']];
  const porEsp = new Map<Especializacao, number>();
  c.niveis.slice(1).forEach(s => porEsp.set(s, (porEsp.get(s) ?? 0) + 1));
  const rolado = c.pvModo === 'rolado', rol = rolado ? pvRolados(c) : [];
  if (rolado) { const tem = rol.filter(x => x != null) as number[], sem = c.niveis.slice(1).filter((_, i) => rol[i] == null);
    if (tem.length) pvP.push([`${tem.length} ${tem.length > 1 ? 'níveis rolados' : 'nível rolado'} (${tem.join(' + ')})`, tem.reduce((a, b) => a + b, 0), 'LR p.46']);
    if (sem.length) pvP.push([`${sem.length} ${sem.length > 1 ? 'níveis' : 'nível'} por rolar, contando o valor fixo`, sem.reduce((a, s) => a + ESPECIALIZACOES[s].fixo, 0), 'LR p.46']); }
  else for (const [s, q] of porEsp) { const e = ESPECIALIZACOES[s];
    pvP.push([`${q} ${q > 1 ? 'níveis' : 'nível'} de ${e.n} (${c.pvModo === 'max' ? 'máximo do d' + e.dado : 'valor fixo ' + e.fixo})`, q * (c.pvModo === 'max' ? e.dado : e.fixo), 'LR p.' + e.pagina]); }
  pvP.push([`Constituição × ${n} níveis`, M.CON * n, 'LR p.20'], ['Outros bônus', +c.bonus.pv || 0]);
  // PE: PE por nível de cada especialização; mod. do atributo de técnica uma vez se o 1º nível for Técnica/Controlador/Suporte (LR p.21 e p.44)
  const peP: Parcela[] = [];
  const contagem = new Map<Especializacao, number>(); c.niveis.forEach(s => contagem.set(s, (contagem.get(s) ?? 0) + 1));
  for (const [s, q] of contagem) peP.push([`${q} × ${ESPECIALIZACOES[s].pe} de ${ESPECIALIZACOES[s].n}`, q * ESPECIALIZACOES[s].pe, 'LR p.' + ESPECIALIZACOES[s].pagina]);
  if (s0.peMod || (c.peModMulti && c.niveis.some(s => ESPECIALIZACOES[s].peMod)))
    peP.push([`${NOME_ATRIBUTO[c.attrTec]} (uma vez)`, M[c.attrTec], s0.peMod ? 'LR p.21 e p.44' : 'LR p.46 (decisão do Narrador)']);
  if (c.origem === 'maldicao') peP.push(['Maldição: metade do nível', metade, 'Origem de Maldição']);
  peP.push(['Outros bônus', +c.bonus.pe || 0]);
  const prof = (t: number) => t === 2 ? Math.floor(bt * 1.5) : t === 1 ? bt : 0;
  const pericias: Record<string, Derivado> = {};
  for (const [p, a] of PERICIAS) { const st = c.pericias[p] ?? {};
    pericias[p] = derivado([[NOME_ATRIBUTO[a], M[a], 'LR p.278'], ['Metade do nível', metade], [st.t === 2 ? 'Mestre (1,5 × BT)' : 'Treinado (BT)', prof(st.t ?? 0), 'LR p.278'], ['Outros bônus', +(st.b ?? 0) || 0]]); }
  const resistencias: Record<string, Derivado> = {};
  for (const [p, a] of RESISTENCIAS) { const t = c.trs[p] ?? 0;
    resistencias[p] = derivado([[NOME_ATRIBUTO[a], M[a], 'LR p.280'], ['Metade do nível', metade], [t === 2 ? 'Mestre (1,5 × BT)' : 'Treinado (BT)', prof(t), 'LR p.278']]); }
  const cd = (k: Atributo) => derivado([['Base', 10, 'base'], ['Metade do nível', metade], [NOME_ATRIBUTO[k], M[k]], ['Bônus de Treinamento', bt, 'LR p.280']]);
  const ataque = (k: Atributo) => derivado([[NOME_ATRIBUTO[k], M[k]], ['Metade do nível', metade], ['Bônus de Treinamento', bt, 'LR p.279']]);
  // Grau: referência do LR p.45 até o nível 18; no 19–20 é decisão do Narrador
  const grauNarrador = n >= 19;
  const grau = n <= 4 ? '4º Grau' : n <= 7 ? '3º Grau' : n <= 13 ? '2º Grau' : n <= 18 ? '1º Grau' : (c.grauN || '1º Grau');
  return {
    n, metade, bt, A, M, estamina, nomeEnergia: estamina ? 'Estamina' : 'PE',
    pv: derivado(pvP), pe: derivado(peP),
    defesa: derivado([['Base', 10, 'base'], ['Destreza', M.DES], ['Metade do nível', metade, 'LR p.19'], ['Outros bônus', +c.bonus.def || 0]]),
    deslocamento: derivado([['Base', 9, 'base'], ['Físico Abençoado', c.origem === 'restringido' ? 3 : 0, 'LR p.33'], ['Outros bônus', +c.bonus.desl || 0]]),
    iniciativa: derivado([['Destreza', M.DES, 'LR p.20'], ['Outros bônus', +c.bonus.ini || 0]]),
    atencao: derivado([['Base', 10, 'base'], ['Percepção', pericias['Percepção'].total, 'LR p.19'], ['Outros bônus', +c.bonus.aten || 0]]),
    pericias, resistencias, cdTecnica: cd(c.attrTec), cdEspecializacao: cd(c.attrEsp), ataqueTecnica: ataque(c.attrTec), ataque, grau, grauNarrador,
  };
}
export type Calculo = ReturnType<typeof calcular>;

/** Acesso ao nível de Feitiço pelo nível de personagem (LR p.199); Adiantar a Evolução da Técnica no nível 4 dela (LR p.79). */
export function acessoFeitico(c: Personagem, n: number) {
  if (nivelEm(c, 'tecnica') >= 4) return n >= 15 ? 5 : n >= 11 ? 4 : n >= 7 ? 3 : 2;
  return n >= 17 ? 5 : n >= 13 ? 4 : n >= 9 ? 3 : n >= 5 ? 2 : 1;
}
/** Quantidade de Feitiços (LR p.199, Marca Registrada p.27, Potencial Lendário do Clã Gojo p.30, Técnica p.79). */
export function cotaFeiticos(c: Personagem, n: number) {
  if (c.origem === 'semtecnica' || c.origem === 'restringido') return 0;
  let q = 2;
  for (let L = 2; L <= n; L++) if (L % 2 === 0 || c.niveis[L - 1] === 'tecnica') q++;
  if (n >= 10) q++; if (n >= 20) q++; if (c.origem === 'inato') q++;
  const esp = c.extras?.esp as { foco?: string[]; refino?: string } | undefined; if (nivelEm(c, 'tecnica') >= 10 && esp?.foco?.includes('Refino') && esp.refino !== 'aptidao') q++; // LR p.80
  if (c.origem === 'herdado' && c.cla === 'Clã Gojo') q += 1 + [5, 10, 15, 20].filter(x => n >= x).length;
  return Math.max(0, q + (+((c.extras?.aj as { cota?: number } | undefined)?.cota ?? 0) || 0));
}
export function limiteAtributo(c: Personagem, n: number, a: Atributo) {
  if (c.origem === 'restringido' && (a === 'FOR' || a === 'DES' || a === 'CON')) return 30; // LR p.33
  return 20 + (c.origem === 'derivado' ? Math.floor(n / 4) : 0); // LR p.277 e p.32
}
export function pontosAtributoDeNivel(c: Personagem, n: number) {
  let t = 2 * Math.floor(n / 4); // LR p.46
  if (c.origem === 'derivado') t += Math.floor(n / 4); // LR p.32
  if (c.origem === 'restringido') t += 2 * Math.floor(n / 6); // LR p.33
  return t;
}

export type NivelAviso = 'bloqueio' | 'aviso' | 'conf' | 'info';
export function avisos(c: Personagem, k = calcular(c)): Array<[NivelAviso, string]> {
  const w: Array<[NivelAviso, string]> = []; const vals = ATRIBUTOS.map(([a]) => +c.base[a] || 0);
  if (c.metodo === 'fixos' && [...vals].sort((a, b) => a - b).join() !== '8,10,12,13,14,15') w.push(['aviso', 'Valores fixos: distribua exatamente 15, 14, 13, 12, 10 e 8 (LR p.18).']);
  if (c.metodo === 'compra') { const custo = vals.reduce((s, v) => s + (COMPRA[v] ?? 99), 0);
    if (vals.some(v => v < 8 || v > 15)) w.push(['bloqueio', 'Compra por pontos: cada atributo fica entre 8 e 15 (LR p.18).']);
    else if (custo > COMPRA_PONTOS) w.push(['bloqueio', `Compra por pontos: você gastou ${custo} de ${COMPRA_PONTOS} pontos (LR p.18).`]);
    else if (custo < COMPRA_PONTOS) w.push(['info', `Compra por pontos: sobram ${COMPRA_PONTOS - custo} pontos (LR p.18).`]); }
  if (c.origem !== 'homebrew') { const o = ORIGENS[c.origem]; const bo = ATRIBUTOS.map(([a]) => +(c.bonusOrigem[a] ?? 0) || 0), soma = bo.reduce((a, b) => a + b, 0);
    if (o.bonus === 'p21' && [...bo].sort().join() !== '0,0,0,0,1,2') w.push(['aviso', `${o.n}: aumente um atributo em 2 e outro em 1 (LR p.${o.pagina}).`]);
    if (o.bonus === 'p4' && (soma !== 4 || Math.max(...bo) > 3)) w.push(['aviso', `${o.n}: distribua 4 pontos, no máximo 3 no mesmo atributo.`]);
    if (o.bonus === 'restr' && (bo[0] < 1 || bo[1] < 1 || bo[2] < 1 || soma !== 5 || bo[3] + bo[4] + bo[5] > 0)) w.push(['aviso', 'Restringido: Força, Destreza e Constituição +1 e mais 2 pontos entre os atributos físicos (LR p.33).']);
    if (o.bonus === 'livre' && !c.cla) w.push(['aviso', 'Herdado: escolha o clã e aplique os bônus dele (LR p.28).']);
    if (o.bonus === 'p2' && (soma !== 2 || Math.min(...bo) < 0)) w.push(['aviso', `${o.n}: distribua 2 pontos entre os atributos (LR p.39).`]); }
  for (const [a, nome] of ATRIBUTOS) { const lim = limiteAtributo(c, k.n, a); if (k.A[a] > lim) w.push(['info', `${nome} ${k.A[a]} passa do limite de ${lim}. Confirme a habilidade que permite isso.`]); }
  const rs = c.niveis.includes('restringido');
  if (rs !== (c.origem === 'restringido')) w.push(['bloqueio', 'A especialização Restringido é exclusiva da origem Restringido, e vice-versa (LR p.33 e p.114).']);
  if (rs && new Set(c.niveis).size > 1) w.push(['bloqueio', 'Restringidos não fazem Multiclasse (LR p.114).']);
  if (c.origem === 'semtecnica' && c.niveis.includes('tecnica')) w.push(['bloqueio', 'Sem Técnica não pode ser Especialista em Técnica (LR p.37).']);
  if (c.origem === 'semtecnica' && c.feiticos.length) w.push(['aviso', 'Sem Técnica não tem acesso a Feitiços (LR p.37).']);
  if (c.origem === 'mutante' && new Set(c.niveis).size > 1) w.push(['bloqueio', 'Corpo Amaldiçoado Mutante não faz Multiclasse (LR p.41).']);
  for (const s of new Set(c.niveis.slice(1))) if (s !== c.niveis[0]) w.push(['conf', `Multiclasse em ${ESPECIALIZACOES[s].n}: requisito ${ESPECIALIZACOES[s].multiclasse} (LR p.46).`]);
  const espera = pontosAtributoDeNivel(c, k.n), tem = ATRIBUTOS.reduce((s, [a]) => s + (+(c.incr[a] ?? 0) || 0), 0);
  if (tem < espera) w.push(['info', `Você tem ${espera - tem} ${espera - tem === 1 ? 'ponto' : 'pontos'} de atributo de nível para distribuir (LR p.46).`]);
  if (tem > espera) w.push(['aviso', `Há ${tem - espera} ${tem - espera === 1 ? 'ponto' : 'pontos'} de atributo de nível a mais do que o nível permite (LR p.46).`]);
  if (!ESPECIALIZACOES[c.niveis[0]].peMod && c.niveis.some(s => ESPECIALIZACOES[s].peMod))
    w.push(['conf', `Energia na Multiclasse: o modificador de ${NOME_ATRIBUTO[c.attrTec]} só soma se o 1º nível for Técnica, Controlador ou Suporte (LR p.44); a p.46 permite somar em qualquer caso. Decisão do Narrador.`]);
  if (k.grauNarrador) w.push(['conf', `Grau no nível ${k.n}: a referência do livro vai até o nível 18 (LR p.45). Decisão do Narrador.`]);
  const F = c.feiticos.filter(f => f.nivel != null), ac = acessoFeitico(c, k.n), cota = cotaFeiticos(c, k.n);
  if (!rs && c.origem !== 'semtecnica') {
    for (const f of F) { const nv = f.nivel as number;
      if (nv > ac) w.push(['aviso', `Feitiço "${f.nome}" é de Nível ${nv}, mas no nível ${k.n} o acesso vai até o Nível ${ac} (LR p.199).`]);
      if (nv <= 5 && f.pe < CUSTO_FEITICO[nv]) w.push(['conf', `Feitiço "${f.nome}": ${f.pe} PE é menos que o custo do Nível ${nv} (${CUSTO_FEITICO[nv]} PE, LR p.199). Confirme a habilidade que reduz o custo.`]);
      if (nv > 0 && f.pe < 1) w.push(['aviso', `Feitiço "${f.nome}": todo Feitiço acima do Nível 0 custa pelo menos 1 PE (LR p.199).`]); }
    if (F.length > cota) w.push(['aviso', `Feitiços registrados: ${F.length}; a quantidade de Feitiços do nível ${k.n} é ${cota} (LR p.199).`]);
    else if (F.length < cota) w.push(['info', `${cota - F.length === 1 ? 'Ainda cabe 1 Feitiço' : `Ainda cabem ${cota - F.length} Feitiços`} na sua cota (LR p.199).`]); }
  if (!rs) { const esp = Math.floor(k.n / 2) + (k.n >= 10 ? 1 : 0) + (k.n >= 20 ? 1 : 0);
    const tot = (Object.keys(APTIDOES) as Aptidao[]).reduce((s, a) => s + (+c.apt[a] || 0), 0);
    if (tot > esp) w.push(['conf', `Níveis de aptidão: ${tot} distribuídos, mas o nível ${k.n} dá ${esp} (LR p.173).`]);
    else if (tot < esp) w.push(['info', `Você tem ${esp - tot} ${esp - tot === 1 ? 'nível' : 'níveis'} de aptidão para distribuir (LR p.173).`]);
    for (const a of Object.keys(APTIDOES) as Aptidao[]) if ((+c.apt[a] || 0) > 5) w.push(['aviso', `${APTIDOES[a]} ${c.apt[a]}: os níveis de aptidão vão até 5 (LR p.173).`]); }
  if (!c.nome) w.push(['info', 'A ficha ainda não tem nome.']);
  return w;
}

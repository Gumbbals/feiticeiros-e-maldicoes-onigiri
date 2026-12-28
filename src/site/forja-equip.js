/* Contas da Forja de Equipamentos, pelo guia "Criação de Equipamentos e Itens 2.5.2". Sem tela: os testes usam direto. */
const DESCE = ['2d12+1d6', '2d12+1d4', '2d12', '2d10', '2d8', '2d6', '1d10', '1d8', '1d6', '1d4', '1d3', '1d2', '1'];
const IGUAL = { '3d10': '2d12+1d6', '1d12': '2d6', '2d4': '1d8' }, lim = (a, b, v) => Math.min(b, Math.max(a, Math.round(+v) || 0));
/** baixa n níveis de dano (Livro, p. 139); fora da tabela, o dado vale pelo resultado máximo */
export const desce = (d, n) => { if (!(n > 0)) return d; const i = DESCE.indexOf(IGUAL[d] ?? d); return i < 0 ? d : DESCE[Math.min(DESCE.length - 1, i + n)]; };
export const novoEq = () => ({ aba: 'arma', nome: '', custo: 1, tipo: 'Ct', des: false, props: [], pesada: '', recarga: '', crit: 20, mortal: 0, fatal: 0, manter: false, dist: '', grau: 0, efeito: 0, quais: '', ef: 0, ac: 3 });
export function normaliza(o) { const n = novoEq(), r = { ...n, ...(o && typeof o === 'object' ? o : {}) }; r.custo = lim(1, 4, r.custo); r.crit = lim(18, 20, r.crit); r.mortal = lim(0, 4, r.mortal); r.fatal = lim(0, 4, r.fatal); r.grau = lim(0, 4, r.grau); r.efeito = lim(0, 3, r.efeito); r.ef = lim(0, 17, r.ef); r.ac = lim(0, 10, r.ac); r.props = Array.isArray(r.props) ? r.props.filter(x => typeof x === 'string') : []; return r; }
export function calcArma(F, T) {
  const manter = F.manter && F.custo > 1, base = T.arma[manter ? F.custo - 1 : F.custo][0], pr = T.props.filter(p => F.props.includes(p[0])), pes = T.pesada.find(p => p[0] === F.pesada) ?? T.pesada[0], rec = T.recarga.find(p => p[0] === F.recarga) ?? T.recarga[0];
  const ganho = pr.reduce((s, p) => s + Math.max(0, p[1]), 0) + pes[1] + rec[1] + (manter ? 2 : 0), gasto = pr.reduce((s, p) => s + Math.max(0, -p[1]), 0) + 20 - F.crit + F.mortal + F.fatal, red = Math.max(0, gasto - ganho), w = [];
  if (F.props.includes('Fineza') && F.pesada) w.push(['bloqueio', 'Uma arma não pode ter Fineza e Pesada ao mesmo tempo.']);
  if (F.dist === 'fogo' && !F.recarga) w.push(['bloqueio', 'Arma de fogo sempre tem Emperrar e Recarga: escolha a Recarga.']);
  if (F.recarga === '1') w.push(['info', 'Recarga [1]: o ataque ganha área de 3 m em volta do alvo, e recarregar é sempre Ação Completa.']);
  if (F.props.includes('Especial')) { w.push(['info', 'Propriedade Especial, com o Narrador: até +2 em uma rolagem que não seja ataque, ou treinamento em 2 perícias ou 1 TR. Nunca aplica condições.']); if (F.recarga && F.recarga !== '1') w.push(['info', 'Com a Propriedade Especial, recarregar passa a ser Ação Comum.']); }
  const nDes = Math.max(1, Math.floor(1.5 * F.custo)); if (F.des && red > nDes) w.push(['bloqueio', `As propriedades gastam ${red} níveis, e a arma de dano desarmado de custo ${F.custo} tem ${nDes}.`]);
  const alc = F.dist ? (F.dist === 'curta' ? T.alcA : T.alcB)[F.custo - 1][F.grau] : F.props.includes('Estendida') ? '3' : '1,5'; if (alc === '—') w.push(['bloqueio', `O guia não tem alcance para custo ${F.custo} neste grau. Baixe o grau ou o custo.`]);
  const passos = (n, v) => v ? `${n} (${v} ${v > 1 ? 'passos' : 'passo'})` : '';
  return { base, ganho, gasto, red, niveis: Math.max(0, nDes - red), dano: F.des ? '' : desce(base, red), w, alc, peso: T.arma[F.custo][1], lista: [...pr.map(p => p[0]), pes[0] && pes[2], rec[0] && rec[2], F.dist === 'fogo' && 'Emperrar', passos('Mortal', F.mortal), passos('Fatal', F.fatal)].filter(Boolean) };
}
export function calcArmadura(F, T) { const e = Math.min(F.efeito, F.custo - 1), def = T.armadura[F.custo][0] - 2 * e; return { e, def, pen: Math.min(0, 2 - def) }; }
/** o item pronto para o inventário, ou o motivo de não dar */
export function item(F, T, M = {}) {
  const nome = F.nome.trim(), b = { qtd: 1, custo: F.custo, eq: true };
  if (F.aba === 'arma') { const k = calcArma(F, T), x = k.w.find(y => y[0] === 'bloqueio'); if (x) return { erro: x[1] };
    if (F.des) return { ...b, eq: false, nome: nome || 'Arma de dano desarmado', tipo: 'especial', peso: k.peso, desc: `+${k.niveis} ${k.niveis === 1 ? 'nível' : 'níveis'} no dano desarmado. Crítico ${F.crit}. ${k.lista.join(', ')}` };
    return { ...b, nome: nome || 'Arma forjada', tipo: 'arma', dano: `${k.dano} ${F.tipo}`, crit: String(F.crit), prop: [...k.lista, `alcance ${k.alc} m`].join(', '), attr: F.dist || (F.props.includes('Fineza') && (M.DES ?? 0) > (M.FOR ?? 0)) ? 'DES' : 'FOR', peso: k.peso, desc: '' }; }
  if (F.aba === 'armadura') { const k = calcArmadura(F, T); return { ...b, nome: nome || 'Revestimento forjado', tipo: 'uniforme', rev: 'proprio', def: k.def, pen: k.pen, peso: F.custo, desc: k.e ? `${k.e} ${k.e > 1 ? 'efeitos especiais' : 'efeito especial'}: ${F.quais.trim() || '+2 em uma perícia ou RD específica cada'}` : '' }; }
  if (F.aba === 'escudo') { const r = T.escudo[F.custo]; return { ...b, nome: nome || 'Escudo forjado', tipo: 'escudo', esc: '', rd: r[0], pen: r[1], peso: F.custo, desc: 'Reduz só dano físico.' }; }
  if (F.aba === 'item') { const r = T.item[F.ef], v = r[F.custo]; if (v === '—') return { erro: `Este efeito não existe no custo ${F.custo}.` }; return { ...b, eq: false, nome: nome || `Item de custo ${F.custo}`, tipo: 'especial', peso: 1, desc: `${r[0].replace(' (Especificar)', '')}${F.quais.trim() ? ` (${F.quais.trim()})` : ''}: ${v}` }; }
  return { erro: 'O encantamento vai para uma ferramenta que você já tem.' };
}
export const ENC = [['TR específico', 2], ['RD de um grupo', 2], ['Acerto geral', 2], ['Perícias do grupo do atributo', 2], ['Iniciativa e Atenção', 2], ['Defesa', 2], ['Crítico', 5], ['Classe de Dificuldade', 1], ['Ignorar RD', 1], ['Níveis de dano', 1]];

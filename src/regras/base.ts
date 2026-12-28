/* Tabelas-base do Livro de Regras de Feiticeiros & Maldições 2.5.2 ("LR"). Cada entrada traz a página.
   Portado do motor validado do site anterior; cada tabela é conferida por testes em tests/regras. */

export type Atributo = 'FOR' | 'DES' | 'CON' | 'INT' | 'SAB' | 'PRE';
export const ATRIBUTOS: ReadonlyArray<readonly [Atributo, string]> = [
  ['FOR', 'Força'], ['DES', 'Destreza'], ['CON', 'Constituição'], ['INT', 'Inteligência'], ['SAB', 'Sabedoria'], ['PRE', 'Presença'],
];
export const NOME_ATRIBUTO = Object.fromEntries(ATRIBUTOS) as Record<Atributo, string>;

/** Modificador de atributo: (valor − 10) / 2, arredondado para baixo (LR p.18). */
export const mod = (v: number): number => Math.floor(((Number(v) || 0) - 10) / 2);

/** Valores fixos e custos da compra por pontos, 17 pontos (LR p.18). */
export const VALORES_FIXOS = [15, 14, 13, 12, 10, 8] as const;
export const COMPRA: Readonly<Record<number, number>> = { 8: -2, 9: -1, 10: 0, 11: 2, 12: 3, 13: 4, 14: 5, 15: 7 };
export const COMPRA_PONTOS = 17;

export type TipoBonusOrigem = 'p21' | 'livre' | 'restr' | 'p4' | 'p2';
export interface Origem { n: string; pagina: number | string; bonus: TipoBonusOrigem; resumo: string; clas?: string[]; tipos?: string[] }
export const ORIGENS: Readonly<Record<string, Origem>> = {
  inato: { n: 'Inato', pagina: 27, bonus: 'p21', resumo: 'Aumenta um atributo em 2 e outro em 1. Talento Natural e Marca Registrada.' },
  herdado: { n: 'Herdado', pagina: 28, bonus: 'livre', resumo: 'Bônus, treinamentos e herança conforme o clã escolhido.', clas: ['Clã Gojo', 'Clã Inumaki', 'Clã Kamo', 'Clã Zenin'] },
  derivado: { n: 'Derivado', pagina: 32, bonus: 'p21', resumo: 'Aumenta um atributo em 2 e outro em 1. Energia Antinatural e Desenvolvimento Inesperado.' },
  restringido: { n: 'Restringido', pagina: 33, bonus: 'restr', resumo: 'Força, Destreza e Constituição +1 e mais 2 pontos em atributos físicos. Deslocamento +3 m. Só a especialização Restringido.' },
  feto: { n: 'Feto Amaldiçoado Híbrido', pagina: 34, bonus: 'p21', resumo: 'Aumenta um atributo em 2 e outro em 1. Herança Maldita, Físico Amaldiçoado e Vigor Maldito.' },
  semtecnica: { n: 'Sem Técnica', pagina: 37, bonus: 'p4', resumo: '4 pontos de atributo (máximo 3 no mesmo). Estudos Dedicados e Empenho Implacável. Sem Feitiços.' },
  mutante: { n: 'Corpo Amaldiçoado Mutante', pagina: 39, bonus: 'p2', resumo: '2 pontos de atributo livres. Forma de Vida Sintética (imune a veneno), Mutação Abrupta e três Núcleos Múltiplos. Sem Multiclasse.' },
  maldicao: { n: 'Maldição', pagina: 'Origem de Maldição', bonus: 'p4', resumo: '4 pontos de atributo (máximo 3 no mesmo). Tipo de Maldição, PE extra igual à metade do nível, Aptidão Anatômica e Restrição Amaldiçoada.', tipos: ['Comum', 'Medo', 'Vingativo', 'Vingativo Imaginário', 'Enfermo'] },
};

export type Especializacao = 'lutador' | 'combate' | 'tecnica' | 'controlador' | 'suporte' | 'restringido';
export interface DadosEspecializacao { n: string; pagina: number; pv1: number; dado: number; fixo: number; pe: number; peMod?: boolean; estamina?: boolean; chave: Atributo[]; multiclasse: string }
/** PV no 1° nível, dado de vida, valor fixo e PE por nível de cada especialização (LR p.49–125). */
export const ESPECIALIZACOES: Readonly<Record<Especializacao, DadosEspecializacao>> = {
  lutador: { n: 'Lutador', pagina: 49, pv1: 12, dado: 10, fixo: 6, pe: 4, chave: ['FOR', 'DES'], multiclasse: 'Força ou Destreza 16' },
  combate: { n: 'Especialista em Combate', pagina: 63, pv1: 12, dado: 10, fixo: 6, pe: 4, chave: ['FOR', 'DES', 'SAB'], multiclasse: 'Força ou Destreza 16' },
  tecnica: { n: 'Especialista em Técnica', pagina: 78, pv1: 10, dado: 8, fixo: 5, pe: 6, peMod: true, chave: ['INT', 'SAB'], multiclasse: 'Inteligência ou Sabedoria 16' },
  controlador: { n: 'Controlador', pagina: 90, pv1: 10, dado: 8, fixo: 5, pe: 5, peMod: true, chave: ['PRE', 'SAB'], multiclasse: 'Presença ou Sabedoria 16' },
  suporte: { n: 'Suporte', pagina: 102, pv1: 10, dado: 8, fixo: 5, pe: 5, peMod: true, chave: ['PRE', 'SAB'], multiclasse: 'Presença ou Sabedoria 16' },
  restringido: { n: 'Restringido', pagina: 114, pv1: 16, dado: 12, fixo: 7, pe: 4, estamina: true, chave: ['FOR', 'DES', 'CON', 'INT', 'SAB', 'PRE'], multiclasse: 'Não faz Multiclasse' },
};

/** Perícias e atributo-chave (LR p.278). */
export const PERICIAS: ReadonlyArray<readonly [string, Atributo]> = [
  ['Acrobacia', 'DES'], ['Atletismo', 'FOR'], ['Direção', 'SAB'], ['Enganação', 'PRE'], ['Feitiçaria', 'INT'], ['Furtividade', 'DES'], ['História', 'INT'],
  ['Intimidação', 'PRE'], ['Intuição', 'SAB'], ['Investigação', 'INT'], ['Medicina', 'SAB'], ['Ocultismo', 'SAB'], ['Ofício', 'INT'], ['Percepção', 'SAB'],
  ['Performance', 'PRE'], ['Persuasão', 'PRE'], ['Prestidigitação', 'DES'], ['Sobrevivência', 'SAB'], ['Tecnologia', 'INT'], ['Teologia', 'INT'],
];
/** Testes de resistência (LR p.280). */
export const RESISTENCIAS: ReadonlyArray<readonly [string, Atributo]> = [['Astúcia', 'INT'], ['Fortitude', 'CON'], ['Integridade', 'CON'], ['Reflexos', 'DES'], ['Vontade', 'SAB']];

export const CONDICOES = ['Abalado', 'Agarrado', 'Amedrontado', 'Aterrorizado', 'Atordoado', 'Caído', 'Cego', 'Condenado', 'Confuso', 'Desorientado', 'Desprevenido',
  'Enfeitiçado', 'Engasgando', 'Enjoado', 'Enredado', 'Envenenado', 'Exposto', 'Fragilizado', 'Imóvel', 'Inconsciente', 'Lento', 'Paralisado', 'Sangramento', 'Surdo'] as const;
export const GRAUS = ['4º Grau', '3º Grau', '2º Grau', '1º Grau', 'Grau Especial'] as const;

/** Custo mínimo em PE por nível de Feitiço, 0 a 5 (LR p.199). */
export const CUSTO_FEITICO = [0, 2, 5, 8, 12, 20] as const;
export const APTIDOES = { AU: 'Aura', CL: 'Controle e Leitura', BAR: 'Barreira', DOM: 'Domínio', ER: 'Energia Reversa' } as const;
export type Aptidao = keyof typeof APTIDOES;

/* Conversão das fichas do site antigo (users/{uid}/fichas/{doc}.json, kind 'char') para o formato novo.
   Regra de ouro: nada se perde. O que tem campo novo é mapeado; o resto vai para `extras`, intacto. */
import { ORIGENS, ESPECIALIZACOES, ATRIBUTOS, type Atributo, type Especializacao } from '../regras/base';
import { novoPersonagem, type Personagem, type Feitico } from '../regras/personagem';

type Obj = Record<string, unknown>;
const ehObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown, padrao = 0) => (typeof x === 'number' && Number.isFinite(x) ? x : typeof x === 'string' && x.trim() !== '' && Number.isFinite(+x) ? +x : padrao);
const ATRS = ATRIBUTOS.map(([a]) => a);
const atribs = (x: unknown, padrao: number | null) => {
  const o = ehObj(x) ? x : {}; const r: Partial<Record<Atributo, number>> = {};
  for (const a of ATRS) { if (o[a] != null && o[a] !== '') r[a] = num(o[a]); else if (padrao != null) r[a] = padrao; }
  return r;
};
const MAPEADOS = new Set(['id', 'kind', 'nome', 'jogador', 'metodo', 'base', 'bonusOrigem', 'incr', 'origem', 'cla', 'tipoMaldicao', 'niveis', 'pvModo', 'attrTec', 'attrEsp',
  'pericias', 'trs', 'apt', 'feiticos', 'bonus', 'peModMulti', 'grauN', 'rec', 'conds', 'notas', 'updated', 'criado']);

export interface Resultado { personagem: Personagem; avisos: string[] }
export function converterFicha(bruto: unknown): Resultado | null {
  if (!ehObj(bruto) || (bruto.kind != null && bruto.kind !== 'char')) return null;
  const p = novoPersonagem(), av: string[] = [];
  if (typeof bruto.id === 'string' && /^[\w-]{4,60}$/.test(bruto.id)) p.id = bruto.id;
  p.nome = String(bruto.nome ?? ''); p.jogador = String(bruto.jogador ?? '');
  p.metodo = bruto.metodo === 'compra' || bruto.metodo === 'rolagem' ? bruto.metodo : 'fixos';
  p.base = { ...p.base, ...atribs(bruto.base, 10) } as Record<Atributo, number>;
  p.bonusOrigem = atribs(bruto.bonusOrigem, null); p.incr = atribs(bruto.incr, null);
  const o = String(bruto.origem ?? 'inato');
  if (o in ORIGENS || o === 'homebrew') p.origem = o as Personagem['origem']; else { p.origem = 'homebrew'; av.push(`Origem "${o}" desconhecida: virou Homebrew.`); }
  p.cla = String(bruto.cla ?? ''); p.tipoMaldicao = String(bruto.tipoMaldicao ?? '');
  const nv = Array.isArray(bruto.niveis) ? bruto.niveis.filter((s): s is Especializacao => typeof s === 'string' && s in ESPECIALIZACOES) : [];
  if (Array.isArray(bruto.niveis) && nv.length !== bruto.niveis.length) av.push('Algum nível tinha especialização desconhecida e ficou de fora (o original está em extras.niveisOriginais).');
  p.niveis = nv.length ? nv.slice(0, 20) : ['lutador'];
  p.pvModo = bruto.pvModo === 'fixo' || bruto.pvModo === 'rolado' ? bruto.pvModo : 'max';
  if (typeof bruto.attrTec === 'string' && (ATRS as string[]).includes(bruto.attrTec)) p.attrTec = bruto.attrTec as Atributo;
  if (typeof bruto.attrEsp === 'string' && (ATRS as string[]).includes(bruto.attrEsp)) p.attrEsp = bruto.attrEsp as Atributo;
  if (ehObj(bruto.pericias)) for (const [k, v] of Object.entries(bruto.pericias)) if (ehObj(v)) p.pericias[k] = { t: ([0, 1, 2].includes(num(v.t)) ? num(v.t) : 0) as 0 | 1 | 2, b: num(v.b ?? v.o) };
  if (ehObj(bruto.trs)) for (const [k, v] of Object.entries(bruto.trs)) p.trs[k] = ([0, 1, 2].includes(num(v)) ? num(v) : 0) as 0 | 1 | 2;
  if (ehObj(bruto.apt)) for (const a of Object.keys(p.apt) as (keyof Personagem['apt'])[]) p.apt[a] = num(bruto.apt[a]);
  if (Array.isArray(bruto.feiticos)) p.feiticos = bruto.feiticos.filter(ehObj).map((f): Feitico => {
    const nivel = f.nivel === '' || f.nivel == null || !Number.isFinite(+(f.nivel as number)) ? null : +(f.nivel as number);
    return { nome: String(f.nome ?? ''), nivel, pe: num(f.pe), ...(f.marca ? { marca: true } : {}), ...(typeof f.regra === 'string' && f.regra ? { regra: f.regra } : {}), forja: f };
  });
  if (ehObj(bruto.bonus)) for (const k of Object.keys(p.bonus) as (keyof Personagem['bonus'])[]) p.bonus[k] = num(bruto.bonus[k]);
  p.peModMulti = !!bruto.peModMulti; p.grauN = String(bruto.grauN ?? '');
  const rec = ehObj(bruto.rec) ? bruto.rec : {};
  p.atual = { pv: rec.pv == null ? null : num(rec.pv), pe: rec.pe == null ? null : num(rec.pe), pvTemp: num(rec.pvt) };
  p.conds = Array.isArray(bruto.conds) ? bruto.conds.map(c => typeof c === 'string' ? c : ehObj(c) ? String(c.n ?? '') : '').filter(Boolean) : [];
  p.notas = String(bruto.notas ?? '');
  const extras: Obj = {};
  for (const [k, v] of Object.entries(bruto)) if (!MAPEADOS.has(k)) extras[k] = v;
  if (Array.isArray(bruto.niveis) && nv.length !== bruto.niveis.length) extras.niveisOriginais = bruto.niveis;
  if (ehObj(bruto.rec)) { const { pv: _a, pe: _b, pvt: _c, ...resto } = bruto.rec; void _a; void _b; void _c; if (Object.keys(resto).length) extras.rec = resto; }
  if (Array.isArray(bruto.conds) && bruto.conds.some(ehObj)) extras.condsOriginais = bruto.conds;
  if (Object.keys(extras).length) p.extras = extras;
  const t = num(bruto.updated, Date.now()); p.criado = t; p.atualizado = t;
  return { personagem: p, avisos: av };
}
/** Confere que todo campo do original está no convertido (mapeado ou em extras). Devolve os que se perderam. */
export function perdidos(bruto: Obj, r: Personagem): string[] {
  return Object.keys(bruto).filter(k => !MAPEADOS.has(k) && !(r.extras && k in r.extras));
}

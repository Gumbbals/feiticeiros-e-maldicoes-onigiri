import fs from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo em JavaScript puro
import * as R from '../../src/site/regras.js';
// @ts-expect-error módulo em JavaScript puro
import { arrumaK, calcThreat } from '../../src/site/contas-criatura.js';

type F = { nome: string; nd: number; foto: string; attrs: Record<string, number>; fixo: Record<string, number> & { tr: Record<string, number> }; acoes: { nome: string; desc: number }[]; carac: { n: string; t: number }[]; dotes: { n: string; t: number }[] };
type D = { T: string[]; G: { k: string; nome: string; tec: string; fichas: F[] }[] };
const REAL = 'public/data/criaturas.json', le = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8')) as D;
beforeAll(async () => { await R.carregar(JSON.parse(fs.readFileSync('public/data/livro.json', 'utf8'))); });
const confere = (d: D) => { for (const f of d.G.flatMap(g => g.fichas)) {
  expect(Object.keys(f.attrs), f.nome).toHaveLength(6); expect(Object.keys(f.fixo.tr), f.nome).toHaveLength(5); for (const a of f.acoes) expect(d.T[a.desc], `${f.nome}: ${a.nome}`).toBeTruthy(); for (const c of [...f.carac, ...f.dotes]) expect(d.T[c.t], `${f.nome}: ${c.n}`).toBeTruthy();
  const q = calcThreat(arrumaK(structuredClone(f))); expect([q.nd, q.pv.total, q.def.total, q.cd.total, q.acerto.total, q.aten.total, q.ini.total, q.pe, q.desl], f.nome).toEqual([f.nd, ...['pv', 'def', 'cd', 'acerto', 'aten', 'ini', 'pe', 'desl'].map(c => f.fixo[c])]); for (const [n, b] of Object.entries(f.fixo.tr)) expect(q.tr[n].total).toBe(b);
} };
describe('Grimório de fichas prontas', () => {
  it('a tela usa os números da ficha, não a conta automática, mesmo acima da ND 20', () => confere(le('tests/fixtures/criaturas.json')));
  it.runIf(fs.existsSync(REAL))('as 165 fichas publicadas estão completas', () => { const d = le(REAL); expect(d.G.flatMap(g => g.fichas)).toHaveLength(165); expect(new Set(d.G.map(g => g.k)).size).toBe(d.G.length); for (const f of d.G.flatMap(g => g.fichas)) expect(f.foto, f.nome).toMatch(/^https:\/\//); confere(d); });
});

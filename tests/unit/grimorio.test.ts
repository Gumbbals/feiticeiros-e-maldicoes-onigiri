import fs from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo em JavaScript puro
import * as R from '../../src/site/regras.js';
// @ts-expect-error módulo em JavaScript puro
import { arrumaK, calcThreat, ndRange } from '../../src/site/contas-criatura.js';

type F = { nome: string; sub: string; nd: number; patamar: string; foto: string; gm: string; attrs: Record<string, number>; fixo: Record<string, number> & { tr: Record<string, number>; per: [string, number][] }; taticas: string[]; acoes: { nome: string; desc: string }[]; carac: { n: string; t: string }[]; dotes: { n: string; t: string }[] };
type D = { k: string; nome: string; tec: string; intro: string; creditos: string; fichas: F[] };
const G = JSON.parse(fs.readFileSync('public/data/grimorio.json', 'utf8')) as D[], T = G.flatMap(d => d.fichas);
describe('Grimório de fichas prontas', () => {
  beforeAll(async () => { await R.carregar(JSON.parse(fs.readFileSync('public/data/livro.json', 'utf8'))); });
  it('tem as 86 fichas dos 22 personagens liberados, cada uma completa', () => {
    expect(G).toHaveLength(22); expect(T).toHaveLength(86);
    for (const f of T) { expect(Object.keys(f.attrs), f.nome).toHaveLength(6); expect(Object.keys(f.fixo.tr).length, f.nome).toBeGreaterThanOrEqual(4); expect(f.taticas.length, f.nome).toBe(3); expect(f.acoes.length, f.nome).toBeGreaterThan(4); expect(f.carac.length, f.nome).toBeGreaterThan(3); expect(f.dotes.length, f.nome).toBeGreaterThan(5); expect(f.foto).toBe(`/img2/gm-${f.gm.split('/')[0]}.webp`);
      for (const x of f.acoes) { expect(x.nome, f.nome).toBeTruthy(); expect(x.desc.length, x.nome).toBeGreaterThan(8); } }
  });
  it('a tela usa os números do documento, não a conta automática', () => {
    for (const f of T) { const k = arrumaK(structuredClone(f)), q = calcThreat(k), [lo, hi] = ndRange(f.patamar); expect(f.nd).toBeGreaterThanOrEqual(lo); expect(f.nd).toBeLessThanOrEqual(hi);
      expect([q.pv.total, q.def.total, q.cd.total, q.acerto.total, q.aten.total, q.ini.total, q.pe, q.desl], f.nome).toEqual(['pv', 'def', 'cd', 'acerto', 'aten', 'ini', 'pe', 'desl'].map(c => f.fixo[c])); for (const [n, b] of Object.entries(f.fixo.tr)) expect(q.tr[n].total).toBe(b); }
  });
  it('todo personagem tem crédito da homebrew e da obra', () => { for (const d of G) { expect(d.creditos, d.nome).toContain('luckolucy'); expect(d.intro.length, d.nome).toBeGreaterThan(80); expect(d.tec).toBeTruthy(); } });
});

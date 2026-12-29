import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo em JavaScript puro
import * as R from '../../src/site/regras.js';
// @ts-expect-error módulo em JavaScript puro
import * as K from '../../src/site/contas-criatura.js';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any;
beforeAll(async () => { await R.carregar(JSON.parse(readFileSync('public/data/livro.json', 'utf8'))); });
/** ficha rápida; "sem" é a mesma ficha com a soma das habilidades base desligada */
const faz = (sp: string, n: number, esp = {}, trs = {}): { f: Q; c: Q; sem: Q } => { const f = R.rapida(R.nova(), sp, n); f.extras.esp = esp; f.trs = trs; const g = structuredClone(f); g.extras.esp.off = true; return { f, c: R.calc(f), sem: R.calc(g) }; };
const dif = (x: Q, k: string) => x.c[k].total - x.sem[k].total;
const NV = { lutador: [1, 1, 2, 4, 5, 9, 11, 20], combate: [1, 1, 4, 4, 6, 9, 20], tecnica: [1, 1, 4, 9, 10, 20], controlador: [1, 4, 6, 9, 10, 20], suporte: [1, 3, 5, 6, 8, 9, 10, 20], restringido: [1, 2, 2, 3, 4, 9, 10, 20] };
describe('habilidades base das especializações', () => {
  it('saem do livro com nome, texto e nível, nas seis especializações', () => { const m = R.B.lista(R.L.cat); for (const [s, L] of Object.entries(NV)) { expect(m[s].map((b: Q) => b.nv), s).toEqual(L); for (const b of m[s]) if (!b.apt) expect(b.t.length, b.n).toBeGreaterThan(80); else expect(R.L.cat.some((x: Q) => x.c === 'aptidao' && R.B.norma(x.n) === R.B.norma(b.n)), b.n).toBe(true); } });
  it('entram sozinhas no nível certo e não gastam escolha', () => { for (const s in NV) for (let n = 1; n <= 20; n++) { const { c } = faz(s, n); expect(c.base.length, `${s} ${n}`).toBe(NV[s as keyof typeof NV].filter(x => x <= n).length); expect(c.habTem).toBe(0); } });
  it('escrita à mão na ficha, a habilidade base não conta como escolha', () => { const { f } = faz('lutador', 5); f.extras.habs = [{ n: 'Reflexo Evasivo', t: 'x' }, { n: 'Outra', t: 'y' }]; expect(R.calc(f).habTem).toBe(1); const s = faz('suporte', 8).f; s.extras.aptidoes = [{ n: 'Energia Reversa', t: '' }]; expect(R.calc(s).aptTem).toBe(0); });
  it('Lutador: RD, CD, ataque, dano e Fortitude (p. 49 a 51)', () => {
    expect(faz('lutador', 1).c.rd.total).toBe(0); expect(faz('lutador', 7).c.rd.total).toBe(3); for (const [n, v] of [[3, 0], [4, 2], [8, 3], [16, 4]]) expect(dif(faz('lutador', n), 'cdTecnica'), String(n)).toBe(v);
    for (const [n, a, d] of [[4, 0, 0], [5, 2, 1], [8, 3, 1], [9, 3, 2], [20, 6, 4]]) { const x = faz('lutador', n); expect(x.c.golpes[0].atq - x.sem.golpes[0].atq).toBe(a); expect(x.c.golpes[0].somaD - x.sem.golpes[0].somaD).toBe(d); expect(x.c.resistencias.Fortitude.total - x.sem.resistencias.Fortitude.total).toBe(d); }
    expect(faz('lutador', 20).c.golpes[0].dano).toBe('3d12');
  });
  it('arma marcial recebe Gosto pela Luta; arma comum, não', () => { const { f } = faz('lutador', 5), a = { tipo: 'arma', eq: true, dano: '1d8 Im', crit: '20', attr: 'FOR' }; f.extras.inv = [{ ...a, nome: 'M', prop: 'Leve, marcial' }, { ...a, nome: 'C', prop: 'Versátil' }]; const g = R.calc(f).golpes; expect(g[1].atq - g[2].atq).toBe(2); expect(g[1].somaD - g[2].somaD).toBe(1); });
  it('Combate: estilo na Defesa e no arco, preparo e dado a mais (p. 63 a 65)', () => {
    expect(dif(faz('combate', 8, { estilos: ['Estilo Defensivo'] }), 'defesa')).toBe(4); const x = faz('combate', 8, { estilos: ['Estilo Distante'] }), arco = { nome: 'Arco', tipo: 'arma', eq: true, dano: '1d8 Pf', crit: '20', attr: 'DES', prop: '', grupo: 'Arco' }; for (const q of [x.f]) q.extras.inv = [arco]; const g = R.calc(x.f).golpes[1]; x.f.extras.esp.off = true; const h = R.calc(x.f).golpes[1]; expect(g.atq - h.atq).toBe(2); expect(g.somaD - h.somaD).toBe(4);
    const y = faz('combate', 7), r = R.B.contadores(y.f, y.c)[0]; expect(r.max).toBe(7 + y.c.M.SAB); y.f.extras.rec.hb = { prep: r.max }; R.descansoCurto(y.f, y.c); expect(R.B.contadores(y.f, y.c)[0].cur).toBe(Math.floor(r.max / 2)); R.descansoLongo(y.f, y.c); expect(R.B.contadores(y.f, y.c)[0].cur).toBe(r.max);
  });
  it('Técnica: Conjuração Aprimorada, focos e O Honrado (p. 78 a 80)', () => {
    const { f, c } = faz('tecnica', 11), m = c.M[f.attrTec]; expect([1, 3, 4, 'Máx', 0].map(n => R.B.noFeitico(f, c, n)[0]?.[1] ?? 0)).toEqual([m, 2 * m, 2 * m + 11, 3 * m + 33, 0]);
    expect(dif(faz('tecnica', 10, { foco: ['Economia'] }), 'pe')).toBe(4); const e = faz('tecnica', 10, { foco: ['Economia'] }); expect([[1, 2], [2, 5], [3, 8]].map(([nivel, pe]) => R.custoFeitico({ nivel, pe }, e.f, e.c))).toEqual([0, 3, 6]);
    const r = faz('tecnica', 13, { foco: ['Refino'] }); expect([dif(r, 'cdTecnica'), dif(r, 'cdEspecializacao'), r.c.atqTec - r.sem.atqTec]).toEqual([2, 2, 2]); expect(r.c.cota).toBe(faz('tecnica', 13).c.cota + 1);
    const h = faz('tecnica', 20); expect([dif(h, 'cdTecnica'), h.c.atqTec - h.sem.atqTec]).toEqual([5, 5]); expect(R.custoFeitico({ nivel: 3, pe: 8 }, h.f, h.c)).toBe(4); expect(R.custoFeitico({ nivel: 4, pe: 12 }, h.f, h.c)).toBe(12); expect(R.B.noFeitico(faz('lutador', 9).f, c, 3)).toEqual([]);
  });
  it('Restringido: Defesa, perícias, esquiva, deslocamento e ataque (p. 114 e 115)', () => {
    for (const n of [1, 3, 9, 16]) { const x = faz('restringido', n), v = Math.min(n, Math.max(x.c.M.FOR, x.c.M.CON)); expect(dif(x, 'defesa'), String(n)).toBe(v + (n >= 16 ? 3 : n >= 9 ? 2 : n >= 3 ? 1 : 0)); }
    const x = faz('restringido', 10); expect(x.c.deslocamento.total - x.sem.deslocamento.total).toBe(3); expect(x.c.pericias.História.total - x.sem.pericias.História.total).toBe(2); expect(x.c.resistencias.Fortitude.total - x.sem.resistencias.Fortitude.total).toBe(2 * x.c.bt);
    const y = faz('restringido', 20); expect(y.c.golpes[0].atq - y.sem.golpes[0].atq).toBe(5); expect(y.c.golpes[0].somaD - y.sem.golpes[0].somaD).toBe(10);
  });
  it('Teste de Resistência Mestre no nível 9: mestre no da especialização e treinado no segundo', () => { const t = { Fortitude: 1, Vontade: 1 } as const, a = faz('combate', 8, {}, t), b = faz('combate', 9, {}, t); expect(a.c.resistencias.Fortitude.total).toBe(a.sem.resistencias.Fortitude.total); expect(b.c.treinoTR).toMatchObject({ Fortitude: 2, Vontade: 1 }); expect(b.c.resistencias.Fortitude.total - b.sem.resistencias.Fortitude.total).toBe(Math.floor(b.c.bt * 1.5) - b.c.bt); const d = faz('combate', 9, { tr: { combate: { dois: 'Reflexos' } } }, { Fortitude: 1 }); expect(d.c.resistencias.Reflexos.total - d.sem.resistencias.Reflexos.total).toBe(d.c.bt); });
  it('Suporte e Controlador: usos por descanso, cura e bônus das invocações', () => { const s = faz('suporte', 12), r = R.B.contadores(s.f, s.c); expect(r.find((x: Q) => x.k === 'sup').dado).toBe(`6d8+${s.c.M[s.f.attrEsp] + s.c.bt}`); expect(r.find((x: Q) => x.k === 'med').max).toBe(6 + s.c.bt); const k = faz('controlador', 4), z = faz('controlador', 4, { off: true }), i = { ...K.newSummon(), grau: 1, carac: [] }; expect(K.calcInv(i, k.f).atk.total - K.calcInv(i, z.f).atk.total).toBe(3); expect([1, 3, 10, 20].map(R.B.invocsMax)).toEqual([2, 3, 6, 9]); });
  it('multiclasse: cada uma conta pelo próprio nível e o Implemento Marcial não dobra', () => { const { f } = faz('lutador', 4); f.niveis = [...Array(4).fill('lutador'), ...Array(4).fill('combate')]; const c = R.calc(f), g = structuredClone(f); g.extras.esp.off = true; expect(c.cdTecnica.total - R.calc(g).cdTecnica.total).toBe(2); expect(c.base.length).toBe(4 + 4); expect(c.rd.total).toBe(2); });
  it('todo resumo diz alguma coisa e nenhum mostra valor quebrado', () => { const E = { manobras: ['Ajuste'], estilos: ['Estilo Duplo', 'Estilo do Duelista', 'Estilo do Interceptador'], foco: ['Destruição'] }; for (const s in NV) for (const n of [1, 4, 9, 12, 20]) { const { f, c } = faz(s, n, structuredClone(E)); for (const b of c.base) expect(R.B.agora(b, f, c).join(' '), `${s} ${n} ${b.n}`).not.toMatch(/undefined|NaN|null/); } });
});
describe('páginas das habilidades base', () => { it('são as do livro', () => { const m = R.B.lista(R.L.cat), p = (s: string, n: string) => m[s].find((b: Q) => b.n === n).p; expect([p('lutador', 'Empolgação'), p('combate', 'Artes do Combate'), p('tecnica', 'O Honrado'), p('controlador', 'Apogeu'), p('suporte', 'Medicina Infalível'), p('restringido', 'Ataque Furtivo')]).toEqual([50, 64, 80, 91, 103, 115]); }); });

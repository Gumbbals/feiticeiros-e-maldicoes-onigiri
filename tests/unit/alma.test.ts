import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo em JavaScript puro
import * as R from '../../src/site/regras.js';
import { converterFicha } from '../../src/migracao/legado';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any;
beforeAll(async () => { await R.carregar(JSON.parse(readFileSync('public/data/livro.json', 'utf8'))); });
/** Lutador 8 com 100 de vida, para as contas ficarem à vista */
const faz = (n = 8): Q => { const f = R.rapida(R.nova(), 'lutador', n); f.bonus.pv = 100 - R.calc(f).pvMax; return f; };
describe('alma (Livro p. 311 e 312)', () => {
  it('muda de estado abaixo de 3/4, metade e 1/4 da Integridade', () => {
    expect([100, 75, 74, 50, 49, 25, 24, 1, 0].map(n => R.AL.estado(n, 100).n)).toEqual(['Estável', 'Estável', 'Danificada', 'Danificada', 'Instável', 'Instável', 'Crítica', 'Crítica', 'Destruída']);
    expect(['Danificada', 'Instável', 'Crítica'].map(k => [R.AL.ESTADOS[k].v, R.AL.ESTADOS[k].custo])).toEqual([[-3, 2], [-6, 3], [-8, 5]]);
  });
  it('sucesso crítico pede 10 a mais e mestre; 20 natural sobe um grau (p. 280)', () => {
    expect(R.AL.grauTR({ x: 10, total: 19 }, 20, true)).toBe(0); expect(R.AL.grauTR({ x: 10, total: 20 }, 20, true)).toBe(1); expect(R.AL.grauTR({ x: 10, total: 30 }, 20, true)).toBe(2); expect(R.AL.grauTR({ x: 10, total: 30 }, 20, false)).toBe(1);
    expect(R.AL.grauTR({ x: 20, total: 18 }, 20, false)).toBe(1); expect(R.AL.grauTR({ x: 20, total: 22 }, 20, true)).toBe(2); expect(R.AL.grauTR({ x: 20, total: 22 }, 20, false)).toBe(1);
  });
  it('sucesso corta pela metade, crítico anula e a Alma Maldita vem antes do teste', () => {
    expect(R.AL.danoFinal(21)).toBe(21); expect(R.AL.danoFinal(21, { grau: 1 })).toBe(10); expect(R.AL.danoFinal(21, { grau: 2 })).toBe(0); expect(R.AL.danoFinal(20, { metade: true, grau: 1, rd: 2 })).toBe(3); expect(R.AL.danoFinal(20, { anula: true })).toBe(0);
  });
  it('tira da vida, da máxima e da Integridade, sem tocar nos temporários', () => {
    const f = faz(); f.atual.pvTemp = 10; R.sofrerAlma(f, R.calc(f), 30); const c = R.calc(f); expect([c.almaA, c.almaMax, c.pvMax, c.pvA, c.temp]).toEqual([70, 100, 70, 70, 10]);
    R.curar(f, c, 999); expect(R.calc(f).pvA).toBe(70);
  });
  it('o estado entra nos testes, no dano, no custo e nas condições', () => {
    const f = faz(), a = R.calc(f); R.sofrerAlma(f, a, 80); const c = R.calc(f);
    expect(c.pericias.Atletismo.total - a.pericias.Atletismo.total).toBe(-8); expect(c.resistencias.Vontade.total - a.resistencias.Vontade.total).toBe(-8); expect(c.iniciativa.total - a.iniciativa.total).toBe(-8);
    expect(c.golpes[0].atq - a.golpes[0].atq).toBe(-8); expect(c.golpes[0].somaD - a.golpes[0].somaD).toBe(-8); expect(c.alma.desv).toBe(true); expect(c.condsAuto).toEqual(expect.arrayContaining(['Exposto', 'Fragilizado'])); expect(c.rd.total).toBe(0);
    const s = { nivel: 1, pe: 4, forja: {} }; expect(R.custoFeitico(s, f, c) - R.custoFeitico(s, f, a)).toBe(5);
  });
  it('Integridade em 0 mata e nem o descanso longo desfaz', () => { const f = faz(); R.sofrerAlma(f, R.calc(f), 500); let c = R.calc(f); expect([c.almaA, c.pvMax, c.pvA, f.extras.rec.df]).toEqual([0, 0, 0, 3]); expect(R.descansoLongo(f, c)).toBe(false); c = R.calc(f); expect(c.almaA).toBe(0); });
  it('descanso longo devolve metade do perdido; curar devolve vida e máxima', () => {
    const f = faz(); R.sofrerAlma(f, R.calc(f), 40); R.descansoLongo(f, R.calc(f)); let c = R.calc(f); expect([c.almaA, c.pvA]).toEqual([80, 80]);
    expect(R.curarAlma(f, c, 5)).toBe(5); c = R.calc(f); expect([c.almaA, c.pvA]).toEqual([85, 85]); expect(R.curarAlma(f, c, 99)).toBe(15);
  });
  it('Alma Inquebrável treina Integridade e dá RD de 1/4 do nível; Alma Maldita conta os usos', () => {
    const f = faz(12), a = R.calc(f); f.extras.talentos.push({ n: 'ALMA INQUEBRÁVEL' }); f.extras.aptidoes.push({ n: 'Alma Maldita' }); const c = R.calc(f);
    expect(c.rdAlma).toBe(3); expect(c.resistencias.Integridade.total - a.resistencias.Integridade.total).toBe(c.bt); expect(c.almaMaldita).toEqual({ max: 4, tem: 4, anula: false });
  });
});
describe('vida e alma acima do máximo', () => {
  it('a vida passa do máximo só quando se pede, e o dano gasta o excesso primeiro', () => {
    const f = faz(); R.curar(f, R.calc(f), 20); expect(R.calc(f).pvA).toBe(100); R.curar(f, R.calc(f), 50, true); expect([R.calc(f).pvA, R.calc(f).pvMax]).toEqual([150, 100]);
    R.curar(f, R.calc(f), 5); expect(R.calc(f).pvA).toBe(150); R.sofrer(f, R.calc(f), 60); expect(R.calc(f).pvA).toBe(90);
  });
  it('a alma passa do máximo e leva a vida junto; o descanso não tira', () => {
    const f = faz(); R.curarAlma(f, R.calc(f), 30, true); let c = R.calc(f); expect([c.almaA, c.almaMax, c.pvMax, c.pvA, c.alma.n]).toEqual([130, 100, 130, 130, 'Estável']); R.descansoLongo(f, c); c = R.calc(f); expect([c.almaA, c.pvA]).toEqual([130, 130]);
    R.sofrerAlma(f, c, 40); c = R.calc(f); expect([c.almaA, c.pvA]).toEqual([90, 90]);
  });
  it('a energia passa do máximo, gasta o excesso primeiro e os descansos não tiram', () => {
    const f = faz(), m = R.calc(f).peMax; R.poeEnergia(f, m + 10, m); expect([R.calc(f).peA, R.calc(f).peMax]).toEqual([m + 10, m]); R.descansoCurto(f, R.calc(f)); R.descansoLongo(f, R.calc(f)); expect(R.calc(f).peA).toBe(m + 10);
    expect(R.gastar(f, R.calc(f), 14)).toBe(true); expect(R.calc(f).peA).toBe(m - 4); expect(R.gastar(f, R.calc(f), m)).toBe(false);
  });
  it('baixar o máximo depois não vira excesso', () => { const f = faz(); f.atual.pv = 95; f.bonus.pv -= 20; expect(R.calc(f).pvA).toBe(80); });
});
describe('dados de vida (Livro p. 46)', () => {
  it('a vida rolada soma o dado de cada nível, e o que falta vale o fixo', () => {
    const f = R.rapida(R.nova(), 'lutador', 4); f.pvModo = 'fixo'; const fixo = R.calc(f).pvMax; f.pvModo = 'rolado'; expect(R.calc(f).pvMax).toBe(fixo); expect(R.calc(f).w.some((x: string[]) => /dados de vida por rolar/.test(x[1]))).toBe(true);
    f.extras.pvRol = [3, 10, 1]; const c = R.calc(f); expect(c.pvMax).toBe(12 + 14 + 4 * c.M.CON); f.extras.pvRol = [3, 99, 1]; expect(R.pvRolados(f)).toEqual([3, null, 1]);
  });
  it('a conversão mantém o modo rolado', () => { expect(converterFicha({ id: 'x', nome: 'A', niveis: ['lutador'], pvModo: 'rolado' })?.personagem.pvModo).toBe('rolado'); });
});

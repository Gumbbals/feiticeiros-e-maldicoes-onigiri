import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo em JavaScript puro
import * as R from '../../src/site/regras.js';
// @ts-expect-error módulo em JavaScript puro
import * as K from '../../src/site/contas-criatura.js';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any;
beforeAll(async () => { await R.carregar(JSON.parse(readFileSync('public/data/livro.json', 'utf8'))); });
describe('ajustes à mão por cima da conta', () => {
  it('somam na ficha e a conta automática continua ao subir de nível', () => {
    const f: Q = R.rapida(R.nova(), 'lutador', 4), a = R.calc(f); Object.assign(f.extras.aj, { tr: { Vontade: 3 }, cd: 2, atq: 1, carga: 5, habs: 1, des: { atq: 2, dano: 4, dado: '1d12' } }); const c = R.calc(f);
    expect(c.resistencias.Vontade.total - a.resistencias.Vontade.total).toBe(3); expect(c.cdTecnica.total - a.cdTecnica.total).toBe(2); expect(c.atqTec - a.atqTec).toBe(1); expect(c.cargaLim - a.cargaLim).toBe(5); expect(c.habMax - a.habMax).toBe(1);
    expect([c.golpes[0].atq - a.golpes[0].atq, c.golpes[0].somaD - a.golpes[0].somaD, c.golpes[0].dano]).toEqual([2, 4, '1d12']);
    f.niveis = Array(8).fill('lutador'); const s = structuredClone(f); s.extras.aj = {}; expect(R.calc(f).resistencias.Vontade.total - R.calc(s).resistencias.Vontade.total).toBe(3);
  });
  it('atributo e BT ajustados correm por tudo o que depende deles', () => {
    const f: Q = R.rapida(R.nova(), 'lutador', 4), a = R.calc(f); f.extras.aj.at = { CON: 4 }; f.extras.aj.bt = 1; const c = R.calc(f);
    expect(c.A.CON - a.A.CON).toBe(4); expect(c.pvMax - a.pvMax).toBe(2 * 4); expect(c.bt - a.bt).toBe(1); expect(c.cdTecnica.total - a.cdTecnica.total).toBe(1);
  });
  it('ameaça e invocação também aceitam', () => {
    const t = K.newThreat(), a = K.calcThreat(t); t.aj = { pv: 50, desl: 3, rd: 2, tr: { Fortitude: 4 }, ac0: 1 }; const q = K.calcThreat(t); expect([q.pv.total - a.pv.total, q.desl - a.desl, q.rd - (a.rd || 0), q.tr.Fortitude.total - a.tr.Fortitude.total, q.ac[0] - a.ac[0]]).toEqual([50, 3, 2, 4, 1]);
    const s = K.newSummon(), b = K.calcInv(s, null); s.aj = { pv: 7, desl: 1.5, custo: 2 }; const z = K.calcInv(s, null); expect([z.pv.total - b.pv.total, z.desl.total - b.desl.total, z.custo - b.custo]).toEqual([7, 1.5, 2]);
  });
});
describe('dados com "fica com o maior"', () => {
  it('3d20k1 soma só o maior e kl1 só o menor', () => {
    for (let i = 0; i < 40; i++) { const a = R.rolar('3d20k1+2'), d = a.dados[0]; expect(a.total).toBe(Math.max(...d.r) + 2); expect(d.fora).toHaveLength(2); const b = R.rolar('2d20kl1'); expect(b.total).toBe(Math.min(...b.dados[0].r)); }
    expect(R.rolar('2d6+3').dados[0].fora).toEqual([]); expect(R.rolar('2d6k')).toBeNull();
  });
});

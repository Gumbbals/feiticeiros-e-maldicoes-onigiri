/* Contas que ficam por cima do motor: inventário, condições, exaustão, vida, ameaças e invocações. */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo em JS
import * as R from '../../src/site/regras.js';
// @ts-expect-error módulo em JS
import * as K from '../../src/site/contas-criatura.js';
// @ts-expect-error módulo em JS
import * as Q from '../../src/site/forja-equip.js';
// @ts-expect-error módulo em JS
import { anota, le, limpa, relatorio } from '../../src/site/registro.js';
beforeAll(async () => { await R.carregar(JSON.parse(readFileSync('public/data/livro.json', 'utf8'))); });
const ficha = (sp = 'lutador', n = 5) => R.rapida(R.nova(), sp, n);

describe('ficha', () => {
  it('ficha rápida segue os valores fixos e o bônus de origem', () => { const f = ficha(), c = R.calc(f); expect(R.AT.map((a: string) => f.base[a]).sort((a: number, b: number) => b - a)).toEqual([15, 14, 13, 12, 10, 8]); expect(c.w.filter((x: string[]) => x[0] === 'bloqueio')).toEqual([]); });
  it('todas as especializações montam sem erro de regra, do 1 ao 20', () => { for (const s of Object.keys(R.ESPECIALIZACOES)) for (let n = 1; n <= 20; n++) expect(R.calc(ficha(s, n)).w.filter((x: string[]) => x[0] === 'bloqueio'), s + n).toEqual([]); });
  it('penalidades iguais não se somam: vale a mais severa (p. 317)', () => { const f = ficha(), d = R.calc(f).defesa.total; f.conds = ['Enredado', 'Desprevenido']; expect(R.calc(f).defesa.total).toBe(d - 3); f.conds.push('Paralisado'); expect(R.calc(f).defesa.total).toBe(d - 10); });
  it('Amedrontado não soma com Abalado', () => { const f = ficha(), a = R.calc(f).atqTec; f.conds = ['Abalado', 'Amedrontado']; expect(R.calc(f).atqTec).toBe(a - 3); });
  it('Lento corta o deslocamento pela metade; Imóvel zera', () => { const f = ficha(); f.conds = ['Lento']; expect(R.calc(f).desl).toBe(4.5); f.conds = ['Imóvel']; expect(R.calc(f).desl).toBe(0); });
  it('exaustão 3: −3 em tudo, Desprevenido, Exposto e perda de vida (p. 324)', () => { const f = ficha(), a = R.calc(f); f.extras.rec.exa = 3; const b = R.calc(f); expect(b.defesa.total).toBe(a.defesa.total - 3 - 3); expect(b.cdTecnica.total).toBe(a.cdTecnica.total - 3); expect(b.pvMax).toBe(a.pvMax - Math.max(20, Math.ceil(a.pvMax / 4))); expect(b.condsAuto).toEqual(['Desprevenido', 'Exposto']); expect(b.desl).toBe(4.5); });
  it('uniforme, escudo e sobrecarga entram na conta (p. 129 a 141)', () => { const f = ficha(), a = R.calc(f); f.extras.inv = [{ nome: 'U', tipo: 'uniforme', rev: 'robusto', eq: true, peso: 0 }, { nome: 'E', tipo: 'escudo', esc: 'medio', eq: true, peso: 2 }]; let b = R.calc(f); expect(b.defesa.total).toBe(a.defesa.total + 6); expect(b.rd.total).toBe(a.rd.total + 4); expect(b.pericias.Acrobacia.total).toBe(a.pericias.Acrobacia.total - 6); f.extras.inv.push({ nome: 'Pedra', peso: 99, qtd: 1 }); b = R.calc(f); expect(b.sobre).toBe(true); expect(b.defesa.total).toBe(a.defesa.total + 1); });
  it('dano desarmado do Lutador sobe nos níveis 5, 9, 13 e 17 (p. 49)', () => { expect([1, 5, 9, 13, 17].map(n => R.calc(ficha('lutador', n)).golpes[0].dano)).toEqual(['1d8', '1d10', '1d12', '2d8', '2d12']); expect(R.calc(ficha('suporte', 9)).golpes[0].dano).toBe('1d4'); });
  it('dano consome temporários e abre as Portas da Morte (p. 313)', () => { const f = ficha(), c = R.calc(f); f.atual.pvTemp = 5; R.sofrer(f, R.calc(f), 10); expect(f.atual.pv).toBe(c.pvMax - 5); const r = R.sofrer(f, R.calc(f), c.pvMax); expect(f.atual.pv).toBeLessThanOrEqual(0); expect(r.M.join()).toMatch(/Portas da Morte/); });
  it('descanso curto devolve metade da energia; o longo, tudo e um nível de exaustão (p. 335)', () => { const f = ficha('tecnica', 6); let c = R.calc(f); f.atual.pe = 0; c = R.calc(f); expect(R.descansoCurto(f, c)).toBe(Math.floor(c.peMax / 2)); f.extras.rec.exa = 2; R.descansoLongo(f); expect(f.extras.rec.exa).toBe(1); expect(R.calc(f).peA).toBe(R.calc(f).peMax); });
  it('Marca Registrada tira 1 PE, com mínimo de 1; Condenado soma 1', () => { const f = ficha('tecnica'), s = { pe: 5, marca: true }; expect(R.custoFeitico(s, f, R.calc(f))).toBe(4); expect(R.custoFeitico({ pe: 1, marca: true }, f, R.calc(f))).toBe(1); f.conds = ['Condenado']; expect(R.custoFeitico({ pe: 5 }, f, R.calc(f))).toBe(6); });
  it('requisitos do livro são conferidos', () => { const f = ficha('lutador', 3), t = R.TRILHAS[0], x = R.listaTrilha(t).find((y: { nv: number }) => y.nv === 4); expect(R.req(f, R.calc(f), t, x).falta.join()).toMatch(/nível 4 de Lutador/); });
  it('toda habilidade tem nome, texto e fonte', () => { let n = 0; for (const t of R.TRILHAS) for (const x of R.listaTrilha(t)) { n++; expect(x.nome && x.t && R.fonte(x), t.id).toBeTruthy(); } expect(n).toBeGreaterThan(400); });
});
describe('dados', () => {
  it('entende somas e recusa lixo', () => { expect(R.expr('2d6+3')).toHaveLength(2); expect(R.expr('1d12+1d4−2')).toHaveLength(3); expect(R.expr('alert(1)')).toBeNull(); });
  it('fica entre o mínimo e o máximo', () => { for (let i = 0; i < 300; i++) { const v = R.rolar('2d6+3').total; expect(v).toBeGreaterThanOrEqual(5); expect(v).toBeLessThanOrEqual(15); } });
});
describe('ameaças e invocações', () => {
  it('todo patamar calcula em todas as ND da tabela', () => { for (const p of Object.keys(K.PATAMAR)) { const [a, b] = K.ndRange(p); for (let nd = a; nd <= b; nd++) for (const dif of [0, 1, 2]) { const q = K.calcThreat({ ...K.newThreat(), patamar: p, nd, dif }); for (const v of [q.pv.total, q.def.total, q.acerto.total, q.cd.total, q.aten.total]) expect(Number.isFinite(v), `${p} ${nd}`).toBe(true); expect(q.dn.dado).toMatch(/\d/); } } });
  it('Lacaio ND 1: 10 + Constituição × 2 de vida e dano 1d4+1', () => { const q = K.calcThreat({ ...K.newThreat(), patamar: 'lacaio', nd: 1 }); expect(q.pv.total).toBe(30); expect(q.dn.dado).toBe('1d4+1'); });
  it('invocação de 4º Grau usa a ficha de quem invoca (p. 259 a 265)', () => { const f = ficha('controlador', 5), q = K.calcInv(K.newSummon(), f, R.calc(f)); expect(q.custo).toBe(2); expect(q.nU).toBe(5); expect(q.pv.total).toBe(10 + 4 + 5); });
});
describe('forja de equipamentos (guia 2.5.2)', () => {
  const T = () => R.L.forja, arma = (o: object) => Q.calcArma(Q.normaliza(o), T());
  it('dado de cada custo e níveis gastos por propriedade', () => { expect([1, 2, 3, 4].map(custo => arma({ custo }).dano)).toEqual(['1d12', '2d10', '2d12', '3d10']); expect(arma({ custo: 2, props: ['Marcial', 'Dupla'] }).dano).toBe('1d10'); expect(arma({ custo: 4, props: ['Aparar'] }).dano).toBe('2d12+1d4'); });
  it('Duas Mãos e Pesada pagam propriedades, mas não passam do dano do custo', () => { expect(arma({ custo: 1, props: ['Duas Mãos'], pesada: '16-20' }).dano).toBe('1d12'); expect(arma({ custo: 1, props: ['Duas Mãos', 'Marcial'] }).dano).toBe('1d12'); expect(arma({ custo: 2, manter: true, props: ['Marcial', 'Ampla'] }).dano).toBe('1d12'); });
  it('barra Fineza com Pesada e arma de fogo sem Recarga', () => { const b = (o: object) => arma(o).w.some((x: string[]) => x[0] === 'bloqueio'); expect(b({ props: ['Fineza'], pesada: '12-14' })).toBe(true); expect(b({ dist: 'fogo' })).toBe(true); expect(b({ dist: 'fogo', recarga: '13+' })).toBe(false); });
  it('arma de dano desarmado: níveis de 1,5 × custo', () => { expect([1, 2, 3, 4].map(custo => arma({ des: true, custo }).niveis)).toEqual([1, 3, 4, 6]); });
  it('revestimento e escudo feitos entram na Defesa, na RD e nas perícias', () => { const f = ficha(), a = R.calc(f); f.extras.inv = [{ ...Q.item(Q.normaliza({ aba: 'armadura', custo: 4 }), T()) }, { ...Q.item(Q.normaliza({ aba: 'escudo', custo: 2 }), T()), peso: 0 }]; f.extras.inv[0].peso = 0; const b = R.calc(f); expect(b.defesa.total).toBe(a.defesa.total + 8); expect(b.rd.total).toBe(a.rd.total + 4); expect(b.pericias.Acrobacia.total).toBe(a.pericias.Acrobacia.total - 8); });
  it('item sem efeito naquele custo é recusado', () => { expect(Q.item(Q.normaliza({ aba: 'item', ef: 10, custo: 1 }), T()).erro).toBeTruthy(); expect(Q.item(Q.normaliza({ aba: 'item', ef: 10, custo: 3 }), T()).desc).toBe('Atributo: +2'); });
});
describe('registro de erros', () => {
  it('tira e-mail, código, endereço completo e texto longo', () => { const t = limpa('Falhou em https://x.app/campanha/AbCdEf12345678901234?a=1 para ana@mail.com ficha SXJGAAVJPap8VeuQY5Tz data:image/png;base64,AAAA "um texto comprido que a pessoa escreveu na ficha"'); expect(t).not.toMatch(/ana@|SXJG|AbCdEf|base64|comprido|a=1/); expect(t).toContain('x.app/campanha'); });
  it('junta repetidos, guarda só os 40 últimos e aguenta registro estragado', () => { localStorage.setItem('fm:erros', '{ruim'); expect(le()).toEqual([]); for (let i = 0; i < 3; i++) anota('teste', new Error('igual')); expect(le()).toHaveLength(1); expect(le()[0].n).toBe(3); for (let i = 0; i < 60; i++) anota('teste', new Error('erro ' + i)); expect(le()).toHaveLength(40); expect(relatorio()).toContain('erro 59'); });
});

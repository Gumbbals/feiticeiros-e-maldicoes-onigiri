/* Fidelidade às regras: valores conferidos contra o Livro de Regras 2.5.2 (página em cada caso). */
import { describe, it, expect } from 'vitest';
import { mod, ESPECIALIZACOES, COMPRA, CUSTO_FEITICO, PERICIAS, RESISTENCIAS, ORIGENS } from '../../src/regras/base';
import { novoPersonagem, calcular, avisos, acessoFeitico, cotaFeiticos, pontosAtributoDeNivel, limiteAtributo, type Personagem } from '../../src/regras/personagem';

const fixos = (p: Personagem) => { p.base = { FOR: 15, DES: 14, CON: 13, INT: 12, SAB: 10, PRE: 8 }; return p; };

describe('tabelas-base (LR p.18, p.199, p.278, p.280)', () => {
  it('modificador = (valor − 10) / 2 para baixo', () => {
    expect([1, 8, 9, 10, 11, 12, 15, 20, 30].map(mod)).toEqual([-5, -1, -1, 0, 0, 1, 2, 5, 10]);
  });
  it('compra por pontos: 8 custa −2 e 15 custa 7', () => { expect(COMPRA[8]).toBe(-2); expect(COMPRA[15]).toBe(7); expect(COMPRA[13]).toBe(4); });
  it('custo mínimo dos Feitiços 0/2/5/8/12/20', () => expect([...CUSTO_FEITICO]).toEqual([0, 2, 5, 8, 12, 20]));
  it('20 perícias e 5 testes de resistência', () => { expect(PERICIAS).toHaveLength(20); expect(RESISTENCIAS.map(r => r[0])).toEqual(['Astúcia', 'Fortitude', 'Integridade', 'Reflexos', 'Vontade']); });
  it('PV e PE das especializações', () => {
    expect(ESPECIALIZACOES.lutador).toMatchObject({ pv1: 12, dado: 10, fixo: 6, pe: 4 });
    expect(ESPECIALIZACOES.tecnica).toMatchObject({ pv1: 10, dado: 8, fixo: 5, pe: 6, peMod: true });
    expect(ESPECIALIZACOES.restringido).toMatchObject({ pv1: 16, dado: 12, fixo: 7, estamina: true });
  });
  it('toda origem tem página', () => { for (const o of Object.values(ORIGENS)) expect(o.pagina).toBeTruthy(); });
});

describe('cálculo da ficha', () => {
  it('Lutador nível 1, CON 13: PV 12 + 1 = 13, PE 4, Defesa 10 + DES + 0', () => {
    const p = fixos(novoPersonagem()); const k = calcular(p);
    expect(k.pv.total).toBe(13); expect(k.pe.total).toBe(4); expect(k.defesa.total).toBe(12); expect(k.bt).toBe(2);
  });
  it('vida máxima por nível é o padrão (máximo do dado)', () => {
    const p = fixos(novoPersonagem()); p.niveis = ['lutador', 'lutador', 'lutador'];
    expect(calcular(p).pv.total).toBe(12 + 2 * 10 + 1 * 3);
    p.pvModo = 'fixo'; expect(calcular(p).pv.total).toBe(12 + 2 * 6 + 3);
  });
  it('Especialista em Técnica soma o modificador da técnica no PE uma vez (LR p.21 e p.44)', () => {
    const p = fixos(novoPersonagem()); p.niveis = ['tecnica', 'tecnica']; p.attrTec = 'INT';
    expect(calcular(p).pe.total).toBe(2 * 6 + 1);
  });
  it('multiclasse começando em Lutador não soma o modificador, salvo decisão do Narrador', () => {
    const p = fixos(novoPersonagem()); p.niveis = ['lutador', 'tecnica'];
    expect(calcular(p).pe.total).toBe(4 + 6);
    p.peModMulti = true; expect(calcular(p).pe.total).toBe(4 + 6 + 1);
    expect(avisos(p).some(a => a[1].includes('LR p.44'))).toBe(true);
  });
  it('bônus de treinamento sobe a cada 4 níveis', () => {
    const p = novoPersonagem();
    p.niveis = Array(5).fill('lutador'); expect(calcular(p).bt).toBe(3);
    p.niveis = Array(9).fill('lutador'); expect(calcular(p).bt).toBe(4);
  });
  it('perícia de Mestre usa 1,5 × BT arredondado para baixo', () => {
    const p = novoPersonagem(); p.niveis = Array(5).fill('lutador'); p.pericias['Atletismo'] = { t: 2 };
    expect(calcular(p).pericias['Atletismo'].total).toBe(0 + 2 + 4);
  });
  it('grau pelo nível até o 18 e decisão do Narrador no 19 (LR p.45)', () => {
    const p = novoPersonagem();
    p.niveis = Array(4).fill('lutador'); expect(calcular(p).grau).toBe('4º Grau');
    p.niveis = Array(8).fill('lutador'); expect(calcular(p).grau).toBe('2º Grau');
    p.niveis = Array(19).fill('lutador'); expect(calcular(p).grauNarrador).toBe(true);
  });
  it('Restringido: deslocamento +3 e Estamina', () => {
    const p = novoPersonagem(); p.origem = 'restringido'; p.niveis = ['restringido'];
    const k = calcular(p); expect(k.deslocamento.total).toBe(12); expect(k.nomeEnergia).toBe('Estamina');
  });
});

describe('Feitiços (LR p.199)', () => {
  it('acesso por nível 1/2/3/4/5 nos níveis 1, 5, 9, 13, 17', () => {
    const p = novoPersonagem(); expect([1, 5, 9, 13, 17].map(n => acessoFeitico(p, n))).toEqual([1, 2, 3, 4, 5]);
  });
  it('cota: 2 iniciais, +1 em nível par, +1 no 10 e no 20; Inato +1', () => {
    const p = novoPersonagem(); p.origem = 'derivado';
    expect(cotaFeiticos(p, 1)).toBe(2); expect(cotaFeiticos(p, 2)).toBe(3); expect(cotaFeiticos(p, 10)).toBe(2 + 5 + 1);
    p.origem = 'inato'; expect(cotaFeiticos(p, 1)).toBe(3);
    p.origem = 'semtecnica'; expect(cotaFeiticos(p, 10)).toBe(0);
  });
  it('avisa Feitiço acima do acesso e custo abaixo da tabela', () => {
    const p = novoPersonagem(); p.feiticos = [{ nome: 'Raio', nivel: 3, pe: 2 }];
    const w = avisos(p).map(a => a[1]).join('\n');
    expect(w).toContain('acesso vai até o Nível 1'); expect(w).toContain('8 PE, LR p.199');
  });
});

describe('limites e pontos de atributo', () => {
  it('limite 20; Restringido 30 em FOR/DES/CON; Derivado +1 a cada 4 níveis', () => {
    const p = novoPersonagem(); expect(limiteAtributo(p, 1, 'FOR')).toBe(20);
    p.origem = 'restringido'; expect(limiteAtributo(p, 1, 'FOR')).toBe(30); expect(limiteAtributo(p, 1, 'INT')).toBe(20);
    p.origem = 'derivado'; expect(limiteAtributo(p, 8, 'INT')).toBe(22);
  });
  it('pontos de atributo de nível: 2 a cada 4 níveis (LR p.46)', () => {
    const p = novoPersonagem(); expect(pontosAtributoDeNivel(p, 8)).toBe(4);
    p.origem = 'restringido'; expect(pontosAtributoDeNivel(p, 12)).toBe(6 + 4);
  });
  it('valores fixos fora de 15/14/13/12/10/8 geram aviso', () => {
    const p = novoPersonagem(); expect(avisos(p).some(a => a[1].includes('15, 14, 13, 12, 10 e 8'))).toBe(true);
    expect(avisos(fixos(p)).some(a => a[1].includes('15, 14, 13, 12, 10 e 8'))).toBe(false);
  });
  it('Restringido é exclusivo da origem Restringido', () => {
    const p = novoPersonagem(); p.niveis = ['restringido'];
    expect(avisos(p).some(a => a[0] === 'bloqueio' && a[1].includes('p.114'))).toBe(true);
  });
});

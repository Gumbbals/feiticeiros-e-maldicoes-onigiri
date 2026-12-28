import { describe, it, expect } from 'vitest';
import { converterFicha, perdidos } from '../../src/migracao/legado';
import { calcular } from '../../src/regras/personagem';

/* ficha no formato exato do site antigo (newChar do player.js), preenchida */
const antiga = () => ({ id: 'abc123def', kind: 'char', nome: 'Yuta', jogador: 'Ana', avatar: 'data:x', aspectos: { tracos: 'calmo' }, metodo: 'fixos',
  base: { FOR: 15, DES: 14, CON: 13, INT: 12, SAB: 10, PRE: 8 }, bonusOrigem: { PRE: 2, CON: 1 }, incr: { FOR: '2' }, origem: 'inato', cla: '', tipoMaldicao: '',
  niveis: ['tecnica', 'tecnica', 'tecnica', 'tecnica'], pvModo: 'max', attrTec: 'PRE', attrEsp: 'FOR', pericias: { Feitiçaria: { t: 1 } }, oficio: '', trs: { Vontade: 1 },
  apt: { AU: 1, CL: 1, BAR: 0, DOM: 0, ER: 0 }, habs: [{ n: 'Adaptação' }], talentos: [], aptidoes: [{ n: 'Energia Profunda' }], tecnica: { nome: 'Cópia', func: 'copia técnicas' },
  feiticos: [{ nome: 'Raio', nivel: '1', pe: 2, tipo: 'dano', dano: '2d8' }, { nome: 'Sem nível', nivel: '', pe: 0 }], ataques: [{ n: 'Katana' }], inv: [{ n: 'Anel' }], votos: [],
  bonus: { def: 1, pv: 0, pe: 0, desl: 0, ini: 0, aten: 0 }, rec: { pv: 20, pvt: 3, pe: 10, exa: 1 }, conds: ['Abalado'], dedos: 0, hospedeiro: false, notas: 'nota', docs: [{ n: 'hb' }],
  step: 10, done: true, modo: 'jogo', updated: 1766000000000 });

describe('migração do site antigo', () => {
  it('mapeia os campos e mantém o resto em extras, sem perder nada', () => {
    const a = antiga(); const r = converterFicha(a)!;
    expect(r.personagem.id).toBe('abc123def'); expect(r.personagem.nome).toBe('Yuta'); expect(r.personagem.incr.FOR).toBe(2);
    expect(r.personagem.atual).toEqual({ pv: 20, pe: 10, pvTemp: 3 });
    expect(r.personagem.feiticos[0]).toMatchObject({ nome: 'Raio', nivel: 1, pe: 2 }); expect(r.personagem.feiticos[0].forja?.dano).toBe('2d8');
    expect(r.personagem.feiticos[1].nivel).toBeNull();
    expect(r.personagem.extras).toMatchObject({ habs: [{ n: 'Adaptação' }], tecnica: { nome: 'Cópia' }, ataques: [{ n: 'Katana' }], rec: { exa: 1 }, avatar: 'data:x' });
    expect(perdidos(a, r.personagem)).toEqual([]);
  });
  it('os números da ficha batem com as regras depois da conversão', () => {
    const k = calcular(converterFicha(antiga())!.personagem);
    expect(k.n).toBe(4); expect(k.pv.total).toBe(10 + 3 * 8 + 2 * 4); // CON 13 + 1 da origem = 14 (mod. +2)
    expect(k.pe.total).toBe(4 * 6 + 0); // PRE 8 + 2 = 10 (mod. 0) expect(k.defesa.total).toBe(10 + 2 + 2 + 1);
  });
  it('ignora o que não é personagem e trata lixo sem quebrar', () => {
    expect(converterFicha({ kind: 'threat' })).toBeNull(); expect(converterFicha(null)).toBeNull(); expect(converterFicha([])).toBeNull();
    const r = converterFicha({ origem: 'xyz', niveis: ['lutador', 'inventada'], base: { FOR: 'abc' } })!;
    expect(r.personagem.origem).toBe('homebrew'); expect(r.personagem.niveis).toEqual(['lutador']); expect(r.personagem.base.FOR).toBe(0);
    expect(r.avisos.length).toBe(2); expect(r.personagem.extras?.niveisOriginais).toEqual(['lutador', 'inventada']);
  });
});

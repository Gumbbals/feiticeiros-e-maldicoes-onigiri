import { describe, it, expect } from 'vitest';
import { paraArquivo, deArquivo } from '../../src/dados/exportar';
import { novoPersonagem } from '../../src/regras/personagem';

describe('exportar e importar fichas', () => {
  it('ida e volta preserva a ficha', async () => {
    const p = novoPersonagem(); p.nome = 'Yuji'; p.niveis = ['lutador', 'lutador']; p.extras = { habs: ['x'] };
    const txt = await paraArquivo([p]).text();
    const r = deArquivo(txt, new Set());
    expect(r.fichas[0].nome).toBe('Yuji'); expect(r.fichas[0].niveis).toHaveLength(2); expect(r.fichas[0].id).toBe(p.id); expect(r.fichas[0].extras).toEqual({ habs: ['x'] });
  });
  it('troca o id se já existir e remove campos estranhos e o dono', async () => {
    const p = { ...novoPersonagem(), dono: 'alguem', __proto_x: 1, script: '<script>' } as unknown as ReturnType<typeof novoPersonagem>;
    const r = deArquivo(await paraArquivo([p]).text(), new Set([p.id]));
    expect(r.fichas[0].id).not.toBe(p.id); expect(r.fichas[0].dono).toBeUndefined();
    expect('script' in r.fichas[0]).toBe(false);
  });
  it('recusa arquivo de outro formato e ficha quebrada', () => {
    expect(() => deArquivo('{"a":1}', new Set())).toThrow('não é uma exportação');
    expect(() => deArquivo('nada', new Set())).toThrow('JSON');
    const r = deArquivo(JSON.stringify({ formato: 'fm-onigiri-fichas', versao: 1, personagens: [null, { nome: 1 }, []] }), new Set());
    expect(r.fichas).toHaveLength(0); expect(r.recusadas).toBe(3);
  });
});

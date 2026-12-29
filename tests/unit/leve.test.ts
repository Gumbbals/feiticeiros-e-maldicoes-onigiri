import { describe, it, expect } from 'vitest';
// @ts-expect-error módulo em JavaScript puro
import { MB, TETO, Uso, abre, aperta, inteiro, leve, marcaDe } from '../../src/site/leve.js';
const img = (c: string) => 'data:image/webp;base64,' + c.repeat(20000), mini = async (u: string) => u.includes(';o=') ? u : `data:image/webp;o=${marcaDe(u)};base64,AAAA`;
describe('versão leve da conta', () => {
  it('o texto comprime, volta igual e o formato antigo continua abrindo', () => { const s = JSON.stringify({ n: 'Técnica: Punição Divina ☯ '.repeat(500) }), z = aperta(s); expect(z.length).toBeLessThan(s.length / 8); expect(abre(z)).toBe(s); expect(abre('{"a":1}')).toBe('{"a":1}'); });
  it('a imagem inteira nunca se perde: o outro aparelho edita com a miniatura e a original volta', async () => {
    const a = { nome: 'Yuta', extras: { avatar: img('Q'), ataques: [{ nome: 'Katana', img: img('W') }] } }, sobe = await leve(a, mini); expect(JSON.stringify(sobe).length).toBeLessThan(400); expect(a.extras.avatar).toHaveLength(img('Q').length);
    const outro = structuredClone(sobe); outro.nome = 'Yuta Okkotsu'; outro.extras.ataques.unshift({ nome: 'Soco', img: '' }); const volta = inteiro(await leve(outro, mini), a); expect(volta.nome).toBe('Yuta Okkotsu'); expect(volta.extras.avatar).toBe(a.extras.avatar); expect(volta.extras.ataques[1].img).toBe(a.extras.ataques[0].img);
  });
  it('imagem trocada ou tirada no outro aparelho não volta para a antiga', async () => { const a = { foto: img('Q') }; expect(inteiro({ foto: '' }, a).foto).toBe(''); expect(inteiro(await leve({ foto: img('Z') }, mini), a).foto).toContain(marcaDe(img('Z'))); });
  it('o teto é de 25 MB: barra o que passa, deixa diminuir e solta quando abre espaço', () => { expect(TETO).toBe(25 * MB); const u = new Uso(); u.poe('nv-a', 20 * MB); expect(u.cabe('nv-b', 5 * MB)).toBe(true); expect(u.cabe('nv-b', 5 * MB + 1)).toBe(false); u.poe('nv-a', 30 * MB); expect(u.cabe('nv-a', 29 * MB)).toBe(true); expect(u.cabe('nv-b', 1)).toBe(false); u.poe('nv-a', 0); expect(u.total).toBe(0); expect(u.cabe('nv-b', MB)).toBe(true); });
});

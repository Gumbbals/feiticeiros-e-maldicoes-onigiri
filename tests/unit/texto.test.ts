/* Texto do livro nunca aparece amontoado: tópicos e regras longas viram lista com "•". */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo em JS
import { partes, corrido, TETO } from '../../src/site/texto.js';
const cat = JSON.parse(readFileSync('public/data/livro.json', 'utf8')).cat as { n: string; t: string; p: number }[];
type No = { b?: string; x: string; sub?: string[] };
const blocos = (t: string): string[] => { const r = partes(t); return [...r.antes, ...r.lista.flatMap((n: No) => [`${n.b ?? ''} ${n.x}`, ...(n.sub ?? [])])]; };

describe('texto do livro', () => {
  it('Características de Origem do Inato vira três tópicos com título', () => { const t = cat.find(x => x.t?.startsWith('Caso você seja um inato'))!.t, r = partes(t); expect(r.lista.map((x: No) => x.b)).toEqual(['Bônus em Atributo.', 'Talento Natural.', 'Marca Registrada.']); expect(corrido(t).match(/<li>/g)!.length).toBeGreaterThanOrEqual(3); });
  it('nenhum bloco de nenhum texto passa do limite, a não ser uma frase única', () => { const ruins = cat.flatMap(x => blocos(x.t || '').filter(b => b.length > TETO && /[.!?] [A-ZÀ-Ý]/.test(b.replace(/\b(p|ex|máx|mín)\. /gi, '')) && b.replace(/^[^.:]{2,60}[.:] /, '').length > TETO * 1.4 && /[.!?] [A-ZÀ-Ý]/.test(b.replace(/^[^.:]{2,60}[.:] /, ''))).map(b => `${x.n} (p. ${x.p}): ${b.slice(0, 70)}… ${b.length}`)); expect(ruins).toEqual([]); });
  it('não perde nem troca nenhuma palavra do livro', () => { const n = (s: string) => s.replace(/[•\s]+/g, ''); for (const x of cat) expect(n(blocos(x.t || '').join(' ')), x.n).toBe(n(x.t || '')); });
  it('texto curto continua um parágrafo só', () => { expect(corrido('Você recebe +2 em Atletismo.')).toBe('<p>Você recebe +2 em Atletismo.</p>'); });
  it('não quebra em abreviação de página', () => { expect(partes('Veja a regra (p. 10). Fim.').antes).toEqual(['Veja a regra (p. 10). Fim.']); });
  it('escapa código vindo de texto da pessoa', () => { expect(corrido('<img src=x onerror=alert(1)>')).not.toContain('<img'); });
  it('a extração do PDF não deixa letras separadas nem pré-requisito quebrado, que a ficha precisa ler', () => { const ruins = cat.filter(x => /(?<!\p{L})[b-df-hj-np-z] \p{Ll} \p{Ll}(?!\p{L})|corpoa-|Pr[ée]- |Prérequisito/u.test(x.t || '')).map(x => x.n); expect(ruins).toEqual([]); });
  it('mantém a ordem do livro: o texto dividido, lido em sequência, é o mesmo', () => {
    const limpa = (t: string) => t.replace(/[•\s]+/g, ''); const fora = cat.filter(x => { const { antes, lista } = partes(x.t); return limpa([...antes, ...lista.flatMap((n: { b: string; x: string; sub: string[] }) => [n.b, n.x, ...n.sub])].join('')) !== limpa(x.t || ''); }).map(x => x.n); expect(fora).toEqual([]); });
});

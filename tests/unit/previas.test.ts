import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo em JavaScript puro
import { CASA, PREVIAS, comPrevia, rewrites } from '../../ferramentas/previas.mjs';
// @ts-expect-error módulo em JavaScript puro
import { relogio, relogioMini } from '../../src/site/relogio.js';

type P = { k: string; t: string; d: string };
describe('prévia do link', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  it('cada página tem título, texto e imagem grande própria, com endereço completo', () => {
    for (const p of PREVIAS as P[]) { const h = comPrevia(html, p) as string; const um = (re: RegExp) => { expect(h.match(new RegExp(re, 'g')), `${p.k} ${re}`).toHaveLength(1); };
      um(/<title>/); um(/property="og:title"/); um(/name="description"/); um(/property="og:url"/); expect(h).toContain(`property="og:image" content="${CASA}/previa/${p.k}.jpg"`); expect(h).toContain('content="summary_large_image"'); expect(p.t.length, p.t).toBeLessThanOrEqual(70); expect(p.d.length, p.d).toBeLessThanOrEqual(160); }
  });
  it('a imagem de cada prévia existe, mede 1200x630 e é leve', () => {
    for (const p of PREVIAS as P[]) { const b = fs.readFileSync(`public/previa/${p.k}.jpg`); expect(b.length).toBeLessThan(300_000); let i = 2; while (b[i + 1] !== 0xc0 && b[i + 1] !== 0xc2) i += 2 + b.readUInt16BE(i + 2); expect([b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)], p.k).toEqual([1200, 630]); }
  });
  it('o firebase.json entrega a página certa para cada rota', () => { expect(JSON.parse(fs.readFileSync('firebase.json', 'utf8')).hosting.rewrites).toEqual(rewrites()); });
});
describe('relógio do carregamento', () => {
  it('avisa o leitor de tela e escapa o texto', () => { const h = relogio('Abrindo <b>'); expect(h).toContain('role="status"'); expect(h).toContain('Abrindo &lt;b&gt;'); expect(h).toContain('XII'); expect(h).not.toMatch(/NaN|undefined/); expect(relogioMini()).not.toMatch(/NaN|undefined/); });
  it('nenhuma tela ficou com o carregamento antigo, só com texto', () => { for (const f of fs.readdirSync('src/site').filter(x => x.endsWith('.js'))) expect(fs.readFileSync('src/site/' + f, 'utf8'), f).not.toMatch(/class="(espera|mu)">(Abrindo|Buscando|Procurando|Carregando)/); });
});

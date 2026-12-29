import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
// @ts-expect-error módulo em JavaScript puro
import { PREVIAS, comPrevia } from './ferramentas/previas.mjs';
// @ts-expect-error módulo em JavaScript puro
import { relogio } from './src/site/relogio.js';

/** grava no service worker a lista do que guardar para abrir sem internet (o leitor de Word e a conta ficam para o uso) */
const semInternet = () => { let saida = 'dist'; return { name: 'sem-internet', apply: 'build' as const, configResolved(c: { root: string; build: { outDir: string } }) { saida = resolve(c.root, c.build.outDir); },
  closeBundle() {
    const acha = (d: string) => readdirSync(join(saida, d)).map(f => `/${d}/${f}`), L = [...acha('assets').filter(f => !/mammoth|firebase|esm/i.test(f)), ...acha('fonts'), '/data/livro.json', '/favicon.svg'], h = createHash('sha256');
    for (const f of [...L, '/index.html']) h.update(f).update(readFileSync(join(saida, f)));
    const p = join(saida, 'sw.js'); writeFileSync(p, readFileSync(p, 'utf8').replace('__VERSAO__', h.digest('hex').slice(0, 12)).replace("'__ARQUIVOS__'", JSON.stringify(JSON.stringify(L))));
  } }; };
/** o relógio já vem desenhado no HTML (aparece antes do JavaScript) e cada rota ganha a página com a prévia dela */
const relogioEPrevias = () => { let saida = 'dist'; return { name: 'relogio-e-previas', configResolved(c: { root: string; build: { outDir: string } }) { saida = resolve(c.root, c.build.outDir); },
  transformIndexHtml: (html: string) => comPrevia(html, PREVIAS[0]).replace('<!--relogio-->', () => relogio('Abrindo…')),
  closeBundle() { let html = ''; try { html = readFileSync(join(saida, 'index.html'), 'utf8'); } catch { return; } mkdirSync(join(saida, 'p'), { recursive: true }); for (const p of PREVIAS.slice(1)) writeFileSync(join(saida, 'p', p.k + '.html'), comPrevia(html, p)); } }; };
export default defineConfig({
  define: { __VERSAO_SITE__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')) },
  plugins: [relogioEPrevias(), semInternet()],
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 700 },
  test: { environment: 'happy-dom', include: ['tests/unit/**/*.test.ts'], coverage: { include: ['src/regras/**', 'src/documentos/**', 'src/migracao/legado.ts', 'src/site/regras.js', 'src/site/contas-criatura.js'], reporter: ['text', 'json-summary'], thresholds: { lines: 75 } } },
});

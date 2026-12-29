import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

/** grava no service worker a lista do que guardar para abrir sem internet (o leitor de Word e a conta ficam para o uso) */
const semInternet = () => { let saida = 'dist'; return { name: 'sem-internet', apply: 'build' as const, configResolved(c: { root: string; build: { outDir: string } }) { saida = resolve(c.root, c.build.outDir); },
  closeBundle() {
    const acha = (d: string) => readdirSync(join(saida, d)).map(f => `/${d}/${f}`), L = [...acha('assets').filter(f => !/mammoth|firebase|esm/i.test(f)), ...acha('fonts'), '/data/livro.json', '/favicon.svg'], h = createHash('sha256');
    for (const f of [...L, '/index.html']) h.update(f).update(readFileSync(join(saida, f)));
    const p = join(saida, 'sw.js'); writeFileSync(p, readFileSync(p, 'utf8').replace('__VERSAO__', h.digest('hex').slice(0, 12)).replace("'__ARQUIVOS__'", JSON.stringify(JSON.stringify(L))));
  } }; };
export default defineConfig({
  define: { __VERSAO_SITE__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')) },
  plugins: [semInternet()],
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 700 },
  test: { environment: 'happy-dom', include: ['tests/unit/**/*.test.ts'], coverage: { include: ['src/regras/**', 'src/documentos/**', 'src/migracao/legado.ts', 'src/site/regras.js', 'src/site/contas-criatura.js'], reporter: ['text', 'json-summary'], thresholds: { lines: 75 } } },
});

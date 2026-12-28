/* Gera public/data/livro.json a partir dos dados do site anterior: textos com página, armas e tabelas do Grimório.
   Uso: node ferramentas/gerar-livro.mjs <pasta do site anterior> */
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const L = process.argv[2]; const cat = JSON.parse(fs.readFileSync(path.join(L, 'data/catalog.json'), 'utf8')), gm = JSON.parse(fs.readFileSync(path.join(L, 'data/gmtables.json'), 'utf8'));
const src = fs.readFileSync(path.join(L, 'extras.js'), 'utf8');
const cx = vm.createContext({ window: {}, localStorage: { getItem: () => null }, console });
vm.runInContext(src + ';globalThis.__f=FORJA', cx); const extras = JSON.parse(JSON.stringify(cx.window.EXTRA_CAT)), forja = JSON.parse(JSON.stringify(cx.__f));
const armas = []; for (const e of cat.filter(e => e.b === 'LR' && /^TABELA DE ARMAS/.test(e.n))) for (const t of e.tab ?? []) { let sub = '';
  for (const r of t.slice(1)) { if (r.length === 1 || r.slice(1).every(x => !x)) { sub = (r[0] || '').replace(/^§ /, ''); continue; }
    armas.push({ n: r[0], dano: r[1], crit: r[2], prop: r[3], esp: r[4] === '-' ? 0 : +String(r[4]).replace(',', '.') || 1, custo: +r[5] || 0, grupo: r[6] || '', sub: sub || 'Corpo a corpo', tab: /SIMPLES/.test(e.n) ? 'Simples' : 'Complexa' }); } }
/* no arquivo de origem, dois fechamentos de capítulo caíram na especialização seguinte */
for (const e of cat) { if (e.n === 'ARTES DO COMBATE') e.c = 'combate'; if (e.n === 'APOIOS AVANÇADOS') e.c = 'suporte'; }
const tudo = [...cat, ...extras]; fs.mkdirSync('public/data', { recursive: true }); fs.writeFileSync('public/data/livro.json', JSON.stringify({ cat: tudo, gm, armas, forja }));
const c = {}; for (const e of tudo) c[e.c] = (c[e.c] || 0) + 1; console.log(c, armas.length, armas[0], armas.at(-1), extras[0]);

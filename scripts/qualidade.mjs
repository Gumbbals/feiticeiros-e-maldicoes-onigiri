#!/usr/bin/env node
/* Auditoria de qualidade: 22 critérios de 0 a 100, mínimo 95 em cada (docs/PROMPT.md, seção 7).
   Lê os relatórios do CI (cobertura, Playwright, build) e mede o que dá para medir sem pessoa.
   Critério sem medição ainda fica "pendente" com nota 0: nada é dado como bom sem prova.
   QUALIDADE_BLOQUEIA=1 faz o comando falhar se algum critério bloqueante ficar abaixo de 95. */
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { execSync } from 'node:child_process';
const R = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const raiz = process.cwd();
const cob = R('coverage/coverage-summary.json');
const e2e = R('relatorios/e2e.json');
const testes = []; (function anda(s) { for (const x of s?.suites ?? []) anda(x); for (const sp of s?.specs ?? []) testes.push({ t: sp.title, ok: sp.ok }); })(e2e ?? {}); (function anda(s) { for (const x of s?.suites ?? []) anda(x); for (const sp of s?.specs ?? []) testes.push({ t: sp.title, ok: sp.ok }); })(R('relatorios/e2e-conta.json') ?? {});
const passa = re => { const v = testes.filter(x => re.test(x.t)); return v.length ? Math.round(100 * v.filter(x => x.ok).length / v.length) : 0; };
const nTestes = re => testes.filter(x => re.test(x.t)).length;
const arquivos = (d, ext) => fs.existsSync(d) ? fs.readdirSync(d, { recursive: true }).map(String).filter(f => ext.test(f)).map(f => path.join(d, f)) : [];
const ler = f => fs.readFileSync(f, 'utf8');
const unitOk = fs.existsSync('relatorios/unit.json') ? R('relatorios/unit.json') : null;
const unitTaxa = unitOk ? Math.round(100 * unitOk.numPassedTests / Math.max(1, unitOk.numTotalTests)) : 0;
const cobRegras = cob ? Object.entries(cob).filter(([k]) => k.includes('/src/regras/')).map(([, v]) => v.lines.pct) : [];
const cobMedia = cobRegras.length ? cobRegras.reduce((a, b) => a + b, 0) / cobRegras.length : 0;
// 1. fidelidade: testes de regras passando, cobertura do motor e toda parcela com página
const semPagina = arquivos('src/regras', /\.ts$/).flatMap(f => ler(f).split('\n').filter(l => /pagina: *(null|''|undefined)/.test(l)));
const fidelidade = Math.min(unitTaxa, cobMedia >= 85 ? 100 : Math.round(cobMedia)) - semPagina.length * 5;
// 13. desempenho: JS gzip baixado na abertura (index.html + chunks que ele carrega)
let jsAbertura = 0;
if (fs.existsSync('dist/index.html')) { const html = ler('dist/index.html'); const src = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map(m => m[1]);
  for (const s of src) jsAbertura += zlib.gzipSync(fs.readFileSync(path.join('dist', s))).length; }
const desempenho = !jsAbertura ? 0 : jsAbertura <= 150_000 ? 100 : Math.max(0, Math.round(100 - (jsAbertura - 150_000) / 3000));
// 15. design: nenhuma cor crua no código das telas; as cores vivem em src/site/app.css
const coresCruas = arquivos('src/site', /\.js$/).filter(f => !/(jogo|mesa)\.js$/.test(f)).flatMap(f => (ler(f).match(/(?<=[:'"` ])#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) ?? []).filter(c => !/^#(fff|ffffff|000)$/i.test(c)).map(c => `${f}: ${c}`));
// 18. código: lint e tipos
const roda = c => { try { execSync(c, { stdio: 'pipe' }); return true; } catch { return false; } };
const lint = roda('npx eslint . --max-warnings 0'), tipos = roda('npx tsc --noEmit');
// 20. leveza: tamanho do que está no git (sem node_modules)
let tamRepo = 0;
try { tamRepo = execSync('git ls-files -z', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\0').filter(Boolean).reduce((s, f) => s + (fs.existsSync(f) ? fs.statSync(f).size : 0), 0); } catch { /* fora de um repositório git: não medido */ }
// 21. licenças: dependências com licença conhecida e nenhum arquivo do C.R.I.S. ou arte oficial
const permitidas = /^(MIT|ISC|Apache-2\.0|BSD-2-Clause|BSD-3-Clause|MPL-2\.0|0BSD|BlueOak-1\.0\.0|\(MPL-2\.0 OR Apache-2\.0\)|Apache-2\.0 OR MPL-2\.0|\(BSD-2-Clause OR MIT OR Apache-2\.0\))$/;
const pkg = R('package.json'); const ruins = Object.keys(pkg.dependencies ?? {}).filter(d => { const l = R(`node_modules/${d}/package.json`)?.license; return !permitidas.test(String(l)); });
const proibidos = arquivos('public', /./).filter(f => /cris|ordem|jujutsu|gojo|sukuna|bust-|hero-/i.test(f));
const ci = fs.existsSync('.github/workflows/ci.yml'), deploy = fs.existsSync('.github/workflows/deploy.yml');
const csp = (R('firebase.json')?.hosting?.headers ?? []).flatMap(h => h.headers).find(h => h.key === 'Content-Security-Policy')?.value ?? '';
const tx = R('relatorios/textos.json');
const P = (nota, como, extra = {}) => ({ nota: Math.max(0, Math.min(100, Math.round(nota))), como, ...extra });
const C = [
  ['Fidelidade às regras de F&M', 3, P(fidelidade, `testes de regras ${unitTaxa}%, cobertura do motor ${cobMedia.toFixed(1)}%, linhas sem página: ${semPagina.length}`)],
  ['Homebrew externa ao lado da ficha', 2, P(Math.round(passa(/documento/) * Math.min(1, nTestes(/documento/) / 4)), `${nTestes(/documento/)} de 4 formatos testados (PDF, Drive, Docs, .docx); ${passa(/documento/)}% passando`)],
  ['Criação de personagem completa', 1, P(passa(/criação/), `${nTestes(/criação/)} testes das sete etapas e da ficha rápida`)],
  ['Ficha em jogo', 1, P(passa(/rolagem|ficha em jogo/), `${nTestes(/rolagem|ficha em jogo/)} testes de cálculo, salvamento e rolagem`)],
  ['Forjas (feitiço, domínio, equipamento)', 1, P(passa(/forja/), `${nTestes(/forja/)} testes de feitiço, domínio, Liberação, confronto e equipamento`)],
  ['Campanhas e escudo do mestre', 1, P(passa(/^campanha/), `${nTestes(/^campanha/)} testes com duas contas no emulador`)],
  ['Mesa virtual', 1, P(passa(/^mesa virtual/), `${nTestes(/^mesa virtual/)} testes com duas contas no emulador`)],
  ['Segurança das regras do Firestore', 1, (() => { const r = R('relatorios/regras-firestore.json'); const t = r?.numTotalTests ?? 0;
    return P(t >= 6 ? Math.round(100 * r.numPassedTests / t) : 0, t ? `${r.numPassedTests} de ${t} testes no emulador` : 'testes do emulador não rodaram aqui (rodam no CI)'); })()],
  ['Segurança do frontend', 1, P((csp.includes("object-src 'none'") ? 40 : 0) + (csp.includes("frame-ancestors") ? 20 : 0) + (process.env.GITLEAKS_OK === '1' ? 40 : 0), `CSP ${csp ? 'presente' : 'ausente'}; gitleaks ${process.env.GITLEAKS_OK === '1' ? 'ok' : 'não rodou aqui'}`)],
  ['Privacidade e dados', 1, P((unitOk?.testResults ?? []).some(t => /exportar/.test(t.name) && t.status === 'passed') ? (passa(/exporta|importa/) === 100 ? (passa(/excluir pede a senha/) ? 100 : 90) : 60) : 0, 'copiar tudo, importar, apagar ficha e excluir a conta')],
  ['Acessibilidade', 1, P(passa(/acessibilidade/), `${nTestes(/acessibilidade/)} rotas no axe (WCAG 2.1 A/AA)`)],
  ['Desempenho', 1, P(desempenho, `JS na abertura: ${(jsAbertura / 1024).toFixed(1)} KB gzip (meta 150 KB)`)],
  ['Celular', 1, P(passa(/celular/), 'rotas a 360 px sem rolagem horizontal')],
  ['Design próprio e consistente', 1, P(100 - coresCruas.length * 10, `${coresCruas.length} cores cruas fora dos tokens`)],
  ['Leitura no celular', 2, P(passa(/leitura/) === 100 && (unitOk?.testResults ?? []).some(t => /texto\.test/.test(t.name) && t.status === 'passed') ? 100 : 0, 'todo texto do livro dividido em tópicos, botões com 44 px e nada em cima do próximo passo')],
  ['Clareza do texto', 1, P(tx ? 100 - tx.achados.length * 5 : 0, tx ? `${tx.textos} textos pela lista de checagem, ${tx.achados.length} fora` : 'npm run textos não rodou')],
  ['Robustez offline', 1, P(passa(/offline|antigo somem/), 'a ficha abre sem internet depois da primeira visita')],
  ['Qualidade de código', 1, P((lint ? 35 : 0) + (tipos ? 35 : 0) + (cobMedia >= 85 ? 30 : cobMedia / 85 * 30), `lint ${lint ? 'ok' : 'falhou'}, tipos ${tipos ? 'ok' : 'falhou'}, cobertura ${cobMedia.toFixed(1)}%`)],
  ['Automação', 1, P((ci ? 50 : 0) + (deploy ? 50 : 0), `CI ${ci ? 'sim' : 'não'}, deploy automático ${deploy ? 'sim' : 'não'}`)],
  ['Leveza do armazenamento', 1, P(tamRepo && tamRepo < 25e6 ? 100 : tamRepo ? 60 : 0, `repositório com ${(tamRepo / 1e6).toFixed(2)} MB versionados`)],
  ['Licenças e créditos', 1, P(100 - ruins.length * 20 - proibidos.length * 50, `dependências fora da lista: ${ruins.join(', ') || 'nenhuma'}; arquivos proibidos: ${proibidos.length}`)],
  ['Observabilidade', 1, P(passa(/registro de erros/) * .7 + (fs.existsSync('.github/workflows/vigia.yml') ? 30 : 0), `${nTestes(/registro de erros/)} testes do registro de erros; vigia diário do site no ar`, { alerta: true })],
];
const soma = C.reduce((s, [, p]) => s + p, 0), media = C.reduce((s, [, p, r]) => s + p * r.nota, 0) / soma;
const reprovados = C.filter(([, , r]) => r.nota < 95 && !r.alerta);
const dia = new Date().toISOString().slice(0, 10);
const md = [`# Auditoria de qualidade (${dia})`, '', `Nota geral ponderada: **${media.toFixed(1)}**. Aprovado só com todos os critérios em 95 ou mais: **${reprovados.length ? 'não' : 'sim'}** (${C.length - reprovados.length} de ${C.length}).`, '',
  '| # | Critério | Peso | Nota | Como foi medido |', '|---|---|---|---|---|',
  ...C.map(([n, p, r], i) => `| ${i + 1} | ${n} | ${p} | ${r.nota}${r.pendente ? ' (pendente)' : ''} | ${r.como} |`)].join('\n');
fs.mkdirSync('relatorios', { recursive: true }); fs.writeFileSync('relatorios/qualidade.md', md + '\n'); fs.writeFileSync('relatorios/qualidade.json', JSON.stringify({ dia, media, criterios: C.map(([n, p, r]) => ({ n, p, ...r })) }, null, 1));
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
if (process.env.QUALIDADE_BLOQUEIA === '1' && reprovados.length) { console.error(`\n${reprovados.length} critério(s) abaixo de 95.`); process.exit(1); }
void raiz;

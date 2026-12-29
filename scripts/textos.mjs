/* Lista de checagem dos textos das telas. Lê os textos de dentro do código e aponta o que foge do padrão do site.
   Uso: npm run textos. Falha se achar algo. */
import fs from 'node:fs';
import path from 'node:path';
import { tokenizer } from 'acorn';
const REGRAS = [
  ['página sem espaço: use "p. 10"', /\bp\.\d/], ['sigla de livro solta: escreva Livro ou Grimório', /\b(LR|GM)\b/, ['contas-criatura.js', 'partes.js', 'regras.js']], ['sigla TM: escreva Técnica Máxima', /\bTM\b/],
  ['homebrew é feminino no site: "a homebrew"', /\b(um|do|no|ao|pelo|seu|este|novo|nenhum) homebrew\b/i], ['"aparelho" no lugar de "navegador"', /\b(neste|deste|seu) navegador\b/i, ['trazer.js']],
  ['palavra técnica', /\b(clique aqui|deletar|logar|JSON|cache|token|offline|backend|login|bug|upload|download|submeter|renderizar|undefined|null)\b/i], ['plural com "(s)"', /\w\((s|is|ões)\)/], ['dois espaços', /\S {2,}\S/], ['espaço antes da pontuação', /[a-zà-ú] [,.;!?](\s|$)/i], ['ponto de exclamação', /[a-zà-ú]!(\s|$)/i],
  ['pontuação repetida', /,,|;;|(?<!\.)\.\.(?!\.)/], ['frase com mais de 60 palavras', { test: t => t.split(/[.;:!?](?:\s|$)/).some(f => f.split(/\s+/).length > 60) }],
];
const achados = []; let textos = 0;
for (const f of fs.readdirSync('src/site').filter(x => x.endsWith('.js') && x !== 'icones.js')) {
  const s = fs.readFileSync(path.join('src/site', f), 'utf8'), ant = [];
  for (const t of tokenizer(s, { ecmaVersion: 'latest', sourceType: 'module', locations: true })) {
    const tipo = t.type.label, deConsole = ant.at(-1) === '(' && ['warn', 'error', 'log'].includes(ant.at(-2)), chave = ant.at(-1) === '===' || ant.at(-1) === 'case'; ant.push(t.type.label === 'name' ? t.value : s.slice(t.start, t.end)); if (ant.length > 4) ant.shift();
    if (!['string', 'template'].includes(tipo) || deConsole || chave) continue;
    // só o que a pessoa lê: texto fora das etiquetas e o que vai em aria-label, placeholder e title
    for (let x of String(t.value ?? '').replace(/<[^>]*?(?:aria-label|placeholder|title)="([^"]*)"/g, '§$1§<').replace(/<[^>]*>/g, '§').replace(/<[^>]*$/, '').replace(/^[^<§]*"[^<§]*>/, '').split('§')) {
      x = x.replace(/&amp;/g, '&').trim(); if (!/[a-zà-ú]{3,} |^[A-ZÀ-Ú][a-zà-ú]{3,}/.test(x) || /[{}]|=>|^[a-z-]+:|\.webp|="/.test(x)) continue; textos++;
      for (const [nome, r, fora] of REGRAS) if (r.test(x) && !fora?.includes(f)) achados.push({ arquivo: f, linha: t.loc.start.line, regra: nome, texto: x.slice(0, 140) });
    }
  }
}
fs.mkdirSync('relatorios', { recursive: true }); fs.writeFileSync('relatorios/textos.json', JSON.stringify({ textos, achados }, null, 1));
for (const a of achados) console.log(`${a.arquivo}:${a.linha}  ${a.regra}\n    ${a.texto}`); console.log(`${textos} textos conferidos, ${achados.length} fora do padrão.`); if (achados.length) process.exit(1);

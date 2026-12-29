/* Arruma o texto do livro, que vem corrido: tópicos e regras longas viram lista com "•". Não tira nem troca palavra. */
const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** tamanho a partir do qual um bloco é dividido */
export const TETO = 240;
const M = "[A-ZÀ-Ý][\\wà-ÿ'’-]*", LIGA = '(?:d[aeo]s?|em|e|a|ao|à|com|para|por|no|na|ou|o|sem|contra|entre|pel[ao])';
const TITULO = new RegExp(`(?:^|(?<=[.!?:;)] ))(${M}(?: (?:${LIGA}|${M}|\\([^)]{1,40}\\)))*)\\. (?=[A-ZÀ-Ý"“0-9])`, 'g');
const NAO = /^(Um|Uma|Armas|Testes? de Resistência (?:de|e)|Você|Sim|Não|Ações|Veja|Votos de Restrição|O Dia-a-Dia|Montando|Dano na Alma)\b/;
const FRASE = /(?<!\b(?:p|pág|ex|máx|mín|cap|vs|obs|etc)\.)(?<=[.!?]["”)]?(?:\*\*)?)\s+(?=\*{0,2}["“(]?[A-ZÀ-Ý0-9])|\s+(?=\[Pré-Req)/;
const SEGUE = /^(Ela?s?|Ess[ea]s?|Est[ea]s?|Isso|Isto|Porém|Entretanto|Contudo|Todavia|Mas|Assim|Dessa|Desse|Desta|Deste|Nesse|Nessa|Sendo|Tal|Com isso|Por isso|Portanto|Logo|Então)\b/;
/** frases juntas até o teto; regra nova começa em tópico novo */
function grupos(t, teto = TETO) {
  if (t.length <= teto) return t ? [t] : []; const G = [];
  for (const f of t.split(FRASE)) { const u = G.at(-1); if (u !== undefined && ((u.length < 60 && u.length + f.length < teto * 1.3) || (SEGUE.test(f) && u.length + f.length < teto * 1.3) || u.length + f.length < teto * .6)) G[G.length - 1] = u + ' ' + f; else G.push(f); }
  // frase comprida demais: separa nos pontos e vírgulas e onde a extração perdeu o ponto final
  return G.flatMap(g => g.length > teto * 1.4 ? g.split(/(?<=;) |(?<=[a-zà-ý]{2}) (?=(?:O|A|Os|As|Um|Uma|Vale|Também|Caso|Quando|Efeitos) (?!Mortal)[a-zà-ýE][a-zà-ý]+)/) : [g]);
}
const topico = t => { const m = /^([^.:]{2,60}[.:])(?= )/.exec(t), b = m?.[1] ?? '', [x = '', ...sub] = grupos(b ? t.slice(b.length).trim() : t); return { b, x, sub }; };
/** { antes: parágrafos de abertura, lista: [{ b: título, x: texto, sub: [] }] } */
export function partes(t) {
  let s = String(t ?? '').trim(); const temPonto = s.includes('•');
  const T = [...s.matchAll(TITULO)].filter(m => !NAO.test(m[1]) && m[1].length > 3), fortes = T.filter(m => s[m.index - 2] !== ':' || T.length > 1);
  if (fortes.length > 1 || (temPonto && fortes.length)) for (const m of [...fortes].reverse()) if (!/•\s*$/.test(s.slice(0, m.index))) s = s.slice(0, m.index) + '• ' + s.slice(m.index);
  const [p, ...L] = s.split(/\s*•\s*/), blocos = p.split('\n').map(x => x.trim()).filter(Boolean), antes = [], lista = [];
  const solta = x => ({ b: '', x, sub: [] });
  for (const b of blocos) { const g = grupos(b); // depois que a lista começa, nada volta para a abertura: a ordem do livro é mantida
    if (lista.length) lista.push(...g.map(solta)); else if (g.length === 2 && blocos.length === 1 && !L.some(Boolean)) lista.push(...g.map(solta)); else if (g.length < 3) antes.push(...g); else { antes.push(g[0]); lista.push(...g.slice(1).map(solta)); } }
  // "No nível 9, você recebe a habilidade X:" apresenta o tópico seguinte, então não fica dentro do anterior
  for (const y of L.filter(Boolean).map(topico)) { const u = y.sub.at(-1); lista.push(y); if (u && /:$/.test(u) && /recebe/.test(u)) { y.sub.pop(); lista.push({ b: '', x: u, sub: [] }); } }
  return { antes, lista };
}
/** **trecho** vira negrito; marca sem par some */
const forte = h => h.includes('**') ? h.replace(/>([^<]+)(?=<)/g, (_, x) => { const P = x.split('**'); return '>' + P.map((y, i) => i % 2 && i < P.length - 1 ? `<strong>${y}</strong>` : y).join(''); }) : h;
export function corrido(t) {
  const { antes, lista } = partes(t);
  return forte(antes.map(p => `<p>${e(p)}</p>`).join('') + (lista.length ? `<ul class="top">${lista.map(({ b, x, sub }) => `<li>${b ? `<b>${e(b)}</b> ` : ''}${e(x)}${sub.length ? `<ul>${sub.map(y => `<li>${e(y)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ul>` : ''));
}

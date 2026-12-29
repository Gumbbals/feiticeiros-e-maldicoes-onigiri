/* A Alma (Livro p. 311 e 312) e o Teste de Resistência (p. 280 e 281). Só contas: nada aqui mexe na tela. */
export const ESTADOS = { Estável: { v: 0, custo: 0, conds: [] }, Danificada: { v: -3, custo: 2, conds: [] }, Instável: { v: -6, custo: 3, conds: ['Exposto'] }, Crítica: { v: -8, custo: 5, desv: true, conds: ['Exposto', 'Fragilizado'] }, Destruída: { v: -8, custo: 5, desv: true, morto: true, conds: ['Exposto', 'Fragilizado'] } };
/** estado pela Integridade que resta: abaixo de 3/4, de metade e de 1/4 do total */
export const estado = (tem, max) => { const n = tem <= 0 ? 'Destruída' : tem * 4 < max ? 'Crítica' : tem * 2 < max ? 'Instável' : tem * 4 < max * 3 ? 'Danificada' : 'Estável'; return { n, ...ESTADOS[n] }; };
/** frase curta do que o estado faz */
export const efeito = s => s.morto ? 'Integridade em 0: a alma se desfez e a criatura morre.' : s.v ? `${s.v < 0 ? '−' + -s.v : s.v}${s.desv ? ' e desvantagem' : ''} nos testes e rolagens • Habilidades custam +${s.custo}${s.conds.length ? ' • ' + s.conds.join(' e ') : ''}` : '';
/** 0 falha, 1 sucesso, 2 sucesso crítico. O crítico pede passar por 10 ou mais e ser mestre; 20 natural sobe um grau. */
export function grauTR({ x, total }, cd, mestre) { let g = total < cd ? 0 : total >= cd + 10 ? 2 : 1; if (x === 20) g++; return Math.min(g, mestre ? 2 : 1); }
export const GRAU = ['Falhou', 'Passou: metade do dano', 'Sucesso crítico: sem dano'];
/** o que chega à alma: tudo o que reduz vem antes de aplicar (p. 311) */
export function danoFinal(v, { grau = 0, rd = 0, metade = false, anula = false } = {}) { v = Math.max(0, Math.floor(+v || 0)); if (anula || grau === 2) return 0; if (metade) v = Math.floor(v / 2); if (grau === 1) v = Math.floor(v / 2); return Math.max(0, v - rd); }

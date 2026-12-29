/* Relógio vitoriano em espiral infinita das telas de carregamento. Desenho próprio, em vetor: abre sem baixar imagem e sem internet.
   Uma volta é desenhada uma vez e repetida em escalas K, K², K³… Girar 360° enquanto cresce K vezes cai no mesmo desenho, então o laço não tem emenda.
   As cores e o movimento ficam em app.css (.rel). O mesmo desenho vai pronto no index.html e nas imagens de prévia. */
export const K = 1.95;
const N = v => +v.toFixed(2), R0 = 60;
/** ponto da espiral: h horas depois das XII, a f vezes a distância dos algarismos */
const pt = (h, f) => { const a = h * Math.PI / 6, r = R0 * K ** (h / 12) * f; return `${N(r * Math.sin(a))} ${N(-r * Math.cos(a))}`; };
const lista = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
/** faixa que acompanha a espiral entre as distâncias f1 e f2 */
const faixa = (f1, f2) => 'M' + lista(49, i => pt(i / 4, f1) + 'L') + lista(49, i => pt(12 - i / 4, f2) + 'L').slice(0, -1) + 'Z';
const bloco = (h, l, f1, f2) => `M${pt(h - l, f1)}L${pt(h + l, f1)}L${pt(h + l, f2)}L${pt(h - l, f2)}Z`;
const ROM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const numeros = () => ROM.map((t, h) => { const s = N(K ** (h / 12)); return `<text class="rv-n" transform="rotate(${h * 30}) scale(${s}) translate(0 ${-R0 + 8.4}) scale(${t.length > 3 ? .55 : t.length > 2 ? .62 : .72} 1.2)">${t}</text>`; }).join('');
const minutos = () => lista(60, i => i % 5 ? bloco(i / 5, .034, 1.24, 1.3) : `M${pt(i / 5 - .085, 1.31)}L${pt(i / 5 + .085, 1.31)}L${pt(i / 5, 1.22)}Z`);
/** ramo de folhas gravado entre dois filetes */
const folhas = () => lista(72, i => { const h = i / 6, d = i % 2 ? 1 : -1, m = 1.43; return `M${pt(h, m)}Q${pt(h + .05, m + d * .055)} ${pt(h + .2, m + d * .045)}Q${pt(h + .15, m + d * .005)} ${pt(h, m)}Z`; });
/* ponteiro de espada vazado, um por volta */
const PONTEIRO = 'M-1.1 4L-.9-30C-.9-32-5-33.6-5-38C-5-41.6-2-43 0-40.8C2-43 5-41.6 5-38C5-33.6 .9-32 .9-30L1.1 4ZM0-58L-2-42.4L2-42.4ZM0-33.6C-2-35.4-2.6-36.6-2.4-38C-2-39.4-.6-39 0-37.8C.6-39 2-39.4 2.4-38C2.6-36.6 2-35.4 0-33.6Z';
const volta = mini => mini ? `<path class="rv-c" d="${lista(12, h => bloco(h, .2, .78, 1.22))}"/><path class="rv-f" d="${faixa(1.4, 1.5)}"/>`
  : `<path class="rv-f" d="${faixa(1.345, 1.355)}${faixa(1.505, 1.515)}"/><path class="rv-f" d="${folhas()}"/><path class="rv-c" d="${minutos()}"/>${numeros()}<g transform="rotate(47) scale(.78) translate(0 -53)"><path class="rv-s" transform="translate(1.6 1.2)" d="${PONTEIRO}"/><path class="rv-p" fill-rule="evenodd" d="${PONTEIRO}"/></g>`;
/** só o desenho; `mini` tira o que some em tamanho pequeno */
export const desenho = mini => { const id = mini ? 'relM' : 'relV'; return `<svg viewBox="0 0 240 240" aria-hidden="true" focusable="false"><defs><g id="${id}">${volta(mini)}</g></defs><g transform="translate(120 120)"><g class="vo">${lista(mini ? 5 : 9, i => `<use href="#${id}" transform="scale(${+(K ** (1 - i)).toFixed(5)})"/>`)}</g></g></svg>`; };
const seg = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
/** tela de carregamento inteira */
export const relogio = (texto = 'Abrindo…') => `<div class="rel" role="status">${desenho()}<p>${seg(texto)}</p></div>`;
/** versão pequena, para painéis, janelas e botões */
export const relogioMini = (texto = 'Abrindo…') => `<span class="rel mi" role="status">${desenho(true)}<span>${seg(texto)}</span></span>`;
/** botão esperando a internet: trava e mostra o relógio pequeno; ao destravar, o CSS esconde o relógio */
export const gira = b => { b.disabled = true; if (!b.querySelector('.rel')) b.insertAdjacentHTML('afterbegin', `<span class="rel mi">${desenho(true)}</span>`); };

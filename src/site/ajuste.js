/* Mudar qualquer número à mão sem desligar a conta: guarda só a diferença, então o automático continua somando por baixo. */
import { e, ic, bt, A, Fm, janela, redesenha, fecha, aviso } from './ui.js';
import { G } from './app.js';
/** "Editar números": com ele ligado, tocar num número muda em vez de rolar */
export const Ed = { on: false };
export const alterna = () => { Ed.on = !Ed.on; if (Ed.on) G.limpa.push(() => { Ed.on = false; }); };
export const botaoEd = (a, d = {}) => `<button type="button" class="bt mi ${Ed.on ? 'pr' : ''}" data-a="${a}" ${Object.entries(d).map(([k, v]) => `data-${k}="${e(v)}"`).join(' ')} aria-pressed="${Ed.on}">${ic(Ed.on ? 'check' : 'pencil')}<span>${Ed.on ? 'Terminar edição' : 'Editar números'}</span></button>`;
const num = v => { const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0; }, tx = v => (v < 0 ? '−' : '') + String(Math.abs(v)).replace('.', ',');
let alvo = null;
/** x: { t, le() → {total, parcelas}, tem() → diferença guardada, poe(diferença), un, linha(parcela) } */
export function ajusta(x) {
  alvo = x; janela(() => { const d = x.le(), m = x.tem(); return { t: x.t, c: `<form data-s="aju" class="pil"><div class="g2"><label class="campo"><span>Valor final${x.un ? ` (${x.un.trim()})` : ''}</span><input type="number" step="any" name="n" value="${d.total}"></label><label class="campo"><span>Ou só o bônus</span><input type="number" step="any" name="b" value="${m}"></label></div><p class="mu">${m ? `Automático: <b>${tx(num(d.total - m))}</b>. O seu ajuste de ${m < 0 ? '' : '+'}${tx(m)} continua valendo quando a conta mudar.` : 'O que você mudar soma na conta automática, que continua funcionando.'}</p><div class="lin"><button class="bt pr">Guardar</button>${m ? bt('ajuZ', 'Voltar ao automático', { i: 'undo-2' }) : ''}</div></form>${d.parcelas?.length ? `<table class="parc esp"><thead><tr><th>De onde vem</th><th>Valor</th></tr></thead><tbody>${d.parcelas.map(([r, v, p]) => `<tr><td>${e(r)}${x.linha && p && p !== 'base' ? ' ' + x.linha(p) : ''}</td><td>${tx(v)}</td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${tx(d.total)}${x.un || ''}</b></td></tr></tbody></table>` : ''}` }; }, { cl: 'peq' });
}
Fm.aju = q => { const x = alvo, d = x.le(), m = x.tem(), n = num(q.n.value), b = num(q.b.value);
  // perdas por porcentagem (exaustão) mexem no total: repete até chegar no número escrito
  if (q.n.value !== '' && n !== num(d.total)) for (let i = 0, k = m; i < 6; i++) { const f = num(n - x.le().total); if (!f) break; x.poe(k = num(k + f)); } else if (b !== m) x.poe(b);
  fecha(); x.fim(); if (n !== num(d.total) && x.le().total !== n) aviso(`Ficou em ${tx(x.le().total)}: uma regra ativa segura esse valor.`, 'erro'); };
A.ajuZ = () => { alvo.poe(0); alvo.fim(); redesenha(); };

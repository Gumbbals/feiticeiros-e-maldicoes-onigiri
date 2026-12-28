/* Liga o motor da Forja às fichas e às peças do site. Ele lê a ficha como o site anterior guardava; aqui ela é montada na hora. */
import { $, e as esc, A, Fm, R, N, aviso, janela, fecha, rolaExpr, mostra, baixa, ic } from './ui.js';
import { S, vai } from './app.js';
export { $, A, Fm, esc };
export const sig = R.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TRS = Object.entries(R.TRS), uid = () => N.nid(12), safeId = x => /^[\w-]{1,80}$/.test(String(x || '')) ? String(x) : '';
const passa = f => { R.arruma(f); const X = f.extras; return { id: f.id, kind: 'char', nome: f.nome, origem: f.origem, niveis: f.niveis, apt: f.apt, attrTec: f.attrTec, pericias: f.pericias, aptidoes: X.aptidoes, habs: X.habs, talentos: X.talentos, tecnica: X.tecnica, treinos: X.treinos || {}, aspectos: X.aspectos,
  feiticos: f.feiticos.map(s => ({ ...s.forja, id: s.id, nome: s.nome, nivel: s.nivel ?? s.forja?.nivel, pe: s.pe, regra: s.regra, marca: s.marca, forja: s.forja?.forja, dominio: s.forja?.dominio })), _f: f }; };
const cache = new WeakMap();
export const ent = id => { const f = S.d.feiticeiros[id]; if (!f) return null; let c = cache.get(f); if (!c || c._m !== f.mod) { c = passa(f); c._m = f.mod; cache.set(f, c); } return c; };
export const list = () => Object.values(S.d.feiticeiros).map(f => ent(f.id));
/** devolve os feitiços ao formato da ficha nova */
export function save(c) {
  if (c.kind !== 'char') return N.salvar('homebrew', c);
  const f = c._f; f.feiticos = c.feiticos.map(x => { const { id, nome, nivel, pe, regra, marca, ...g } = x, n = typeof nivel === 'number' ? nivel : null; return { id: id || uid(), nome, nivel: n, pe: +pe || 0, regra: regra || '', ...(marca ? { marca } : {}), forja: { ...g, nivel } }; });
  N.salvar('feiticeiros', f, true); cache.delete(f);
}
/** os modelos salvos na Forja vivem junto do homebrew, num registro que não aparece na lista */
export const meta = () => S.d.homebrew['forja-modelos'] ??= { id: 'forja-modelos', tipo: 'forja', nome: 'Modelos da Forja', ffBib: [], fdBib: [] };
export const store = null, fmLog = (...a) => console.warn('[forja]', ...a);
export const toast = t => aviso(esc(t));
export const modal = h => { const m = /<h3[^>]*>([\s\S]*?)<\/h3>/.exec(h); janela(() => ({ t: m ? m[1] : 'Forja', c: h.replace(/<h3[^>]*>[\s\S]*?<\/h3>/, '') }), { cl: 'peq' }); }, closeModal = fecha;
export const rollExpr = x => R.expr(x), rollDice = (x, n) => rolaExpr(n, x), logRoll = (nome, txt, v) => mostra({ nome, p: [{ t: 'Total', f: '', v }], nota: txt.replace(/<[^>]*>/g, '') });
export const download = baixa, go = vai, fi = n => ic(n === 'confirmar' ? 'check' : 'x');
export function calcChar(c) { const k = R.calc(c._f); return { n: k.n, bt: k.bt, M: k.M, cdTec: k.cdTecnica, atkTec: { total: k.atqTec }, per: k.pericias, desl: { total: k.desl }, peName: k.sigE }; }

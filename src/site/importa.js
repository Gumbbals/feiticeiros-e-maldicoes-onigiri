/* Lê uma cópia baixada daqui (fichas, ameaças, homebrew) ou uma ficha exportada pelo site antigo. Nunca passa por cima do que já existe. */
import { deArquivo } from '../dados/exportar'; import { converterFicha } from '../migracao/legado'; import { idb } from '../dados/idb'; import { N, R } from './ui.js'; import { arrumaK } from './contas-criatura.js';
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
export async function importaTexto(txt) {
  if (txt.length > 80e6) throw new Error('Este arquivo é grande demais.');
  let o; try { o = JSON.parse(txt); } catch { throw new Error('Este arquivo não é uma cópia de fichas.'); }
  const S = N.S, n = { f: 0, a: 0, h: 0 }, novo = (c, x) => { if (!x.id || S.d[c][x.id]) x.id = N.nid(); delete x.dono; delete x.mod; N.salvar(c, c === 'ameacas' ? arrumaK(x) : x, true); };
  if (o?.formato === 'fm-onigiri-fichas') {
    const r = deArquivo(txt, new Set(Object.keys(S.d.feiticeiros)));
    for (const f of r.fichas) { R.calc(R.arruma(f)); f.campanha = ''; novo('feiticeiros', f); n.f++; }
    for (const k of Array.isArray(o.ameacas) ? o.ameacas : []) if (obj(k) && ['threat', 'summon'].includes(k.kind)) { novo('ameacas', k); n.a++; }
    for (const h of Array.isArray(o.homebrew) ? o.homebrew : []) if (obj(h) && typeof h.tipo === 'string' && !(h.tipo === 'forja' && S.d.homebrew[h.id])) { novo('homebrew', h); n.h++; }
    for (const x of r.antigas) if (!await idb.get('antigas', x.id)) await idb.put('antigas', x.id, x); await N.traduzAntigas();
  } else for (const x of Array.isArray(o) ? o : obj(o?.e) ? Object.values(o.e) : [o]) { if (!obj(x)) continue; const c = converterFicha(x); if (c && x.kind === 'char') { novo('feiticeiros', R.arruma(c.personagem)); n.f++; } else if (['threat', 'summon'].includes(x.kind)) { novo('ameacas', x); n.a++; } }
  const L = [n.f && `${n.f} ficha${n.f > 1 ? 's' : ''}`, n.a && `${n.a} ameaça${n.a > 1 ? 's' : ''} ou invocações`, n.h && `${n.h} homebrew`].filter(Boolean); if (!L.length) throw new Error('O arquivo não tem fichas deste site.'); return 'Importado: ' + L.join(', ');
}

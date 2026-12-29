/* O que sobe para a conta é uma versão leve: texto comprimido e imagem em miniatura. A imagem inteira fica no aparelho.
   A miniatura leva no próprio endereço a marca da original (;o=marca), e o aparelho que tem a original a põe de volta. */
import { gzipSync, gunzipSync, strToU8, strFromU8 } from 'fflate';
export const MB = 1048576, TETO = 25 * MB, PEQUENA = 14000;
export const aperta = s => { const b = gzipSync(strToU8(s), { level: 9 }); let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); return 'z:' + btoa(t); };
export const abre = s => { if (!s.startsWith('z:')) return s; const t = atob(s.slice(2)), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return strFromU8(gunzipSync(b)); };
/** marca curta de um texto (53 bits) */
export const marcaDe = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const ORIG = /^data:image\/[\w+.-]+;o=([a-z0-9]+);base64,/, imagem = v => typeof v === 'string' && v.startsWith('data:image/');
const anda = (o, f) => { for (const k of Object.keys(o)) { const v = o[k]; if (imagem(v)) f(o, k, v); else if (v && typeof v === 'object') anda(v, f); } };
const feitas = new Map();
/** miniatura de até 240 px; devolve a própria imagem quando não compensa ou o navegador não consegue */
export async function mini(u) {
  if (u.length <= PEQUENA || ORIG.test(u) || typeof Image === 'undefined') return u; const m = marcaDe(u); if (feitas.has(m)) return feitas.get(m); let r = u;
  try {
    const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 240 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); x.drawImage(i, 0, 0, c.width, c.height);
    let n = c.toDataURL('image/webp', .74); if (!n.startsWith('data:image/webp')) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#141414'; x.fillRect(0, 0, c.width, c.height); n = c.toDataURL('image/jpeg', .74); }
    if (n.length < u.length * .75) r = n.replace(';base64,', `;o=${m};base64,`);
  } catch (e) { console.warn('miniatura', e); }
  if (feitas.size > 300) feitas.clear(); feitas.set(m, r); return r;
}
/** cópia do objeto com as imagens em miniatura */
export async function leve(x, faz = mini) { const o = JSON.parse(JSON.stringify(x)), L = []; anda(o, (d, k, v) => L.push([d, k, v])); for (const [d, k, v] of L) d[k] = await faz(v); return o; }
/** devolve ao objeto que chegou as imagens inteiras que este aparelho já tem */
export function inteiro(x, aqui) { if (!aqui) return x; const falta = []; anda(x, (o, k, v) => { const m = ORIG.exec(v); if (m) falta.push([o, k, m[1]]); }); if (!falta.length) return x; const tem = new Map(); anda(aqui, (o, k, v) => { if (!ORIG.test(v)) tem.set(marcaDe(v), v); }); for (const [o, k, m] of falta) if (tem.has(m)) o[k] = tem.get(m); return x; }
/** quanto a conta usa, coisa por coisa, com um teto. O que já está lá nunca é barrado por ficar menor */
export class Uso {
  constructor(teto = TETO) { this.teto = teto; this.m = new Map(); }
  get total() { let n = 0; for (const v of this.m.values()) n += v; return n; }
  cabe(id, n) { const a = this.m.get(id) || 0; return n <= a || this.total - a + n <= this.teto; }
  poe(id, n) { if (n) this.m.set(id, n); else this.m.delete(id); }
  soma(p) { let n = 0; for (const [k, v] of this.m) if (k.startsWith(p)) n += v; return n; }
  tira(p) { for (const k of [...this.m.keys()]) if (k.startsWith(p)) this.m.delete(k); }
}
export const cheio = () => Object.assign(Error('o espaço da conta acabou'), { code: 'cheio' });

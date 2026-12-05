/* Exportar cena para o site F&M: o mestre escolhe cenas guardadas (OBR.assets.downloadScenes) e baixa um arquivo
   "fm-obr-cena" que o mapa do site importa (vtt-owlbear.js). Vai só a lista de campos que o site usa; dos metadados,
   só a ficha desta extensão. As imagens vão embutidas em WebP, desenhadas num canvas a partir de um <img> com CORS
   (a CSP do site não deixa usar fetch no CDN do Owlbear); se o CDN não liberar a cópia, a imagem fica de fora e o site
   avisa. Nenhum endereço de imagem vai no arquivo. */
import { O, KF } from './comum.js';
const BASE = ['id', 'type', 'name', 'visible', 'locked', 'zIndex', 'position', 'rotation', 'scale', 'layer', 'attachedTo'];
const PROPRIOS = { IMAGE: ['grid', 'text', 'textItemType'], SHAPE: ['width', 'height', 'shapeType', 'style'], CURVE: ['points', 'style'], LINE: ['startPosition', 'endPosition', 'style'], PATH: ['commands', 'fillRule', 'style'],
  TEXT: ['text'], LABEL: ['text', 'style'], WALL: ['points', 'doubleSided', 'blocking'], LIGHT: ['attenuationRadius', 'sourceRadius', 'falloff', 'innerAngle', 'outerAngle', 'lightType'] };
const LADO = { MAP: 2000, CHARACTER: 128, MOUNT: 512, PROP: 512, ATTACHMENT: 512, NOTE: 512 };
const copia = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
/* imagem do CDN para WebP; null se não carregar, se o CDN não mandar CORS (canvas contaminado) ou passar de 20 s */
export function paraWebp(url, max) { return new Promise(ok => { if (!/^https?:\/\//.test(String(url || ''))) return ok(null); const im = new Image(); let fim = false;
  const sai = v => { if (!fim) { fim = true; ok(v); } }; const t = setTimeout(() => sai(null), 20000);
  im.crossOrigin = 'anonymous'; im.decoding = 'async';
  im.onload = () => { clearTimeout(t); try { const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h); const d = cv.toDataURL('image/webp', 0.85); sai(/^data:image\/(webp|png);base64,/.test(d) ? d : null); }
    catch (e) { console.warn('F&M exportar: imagem sem CORS', e && e.name); sai(null); } };
  im.onerror = () => { clearTimeout(t); sai(null); }; im.src = url; }); }
function item(it) { const o = {}; BASE.forEach(k => { if (it[k] !== undefined) o[k] = copia(it[k]); }); PROPRIOS[it.type].forEach(k => { if (it[k] !== undefined) o[k] = copia(it[k]); });
  const f = it.metadata && it.metadata[KF]; o.metadata = f ? { [KF]: { sid: String(f.sid || ''), nome: String(f.nome || ''), pv: Number(f.pv) || 0, max: Number(f.max) || 0 } } : {}; return o; }
const nomeArq = s => (String(s || 'cena').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'cena').slice(0, 60);
/* uma cena do Owlbear no formato que o site lê; as imagens vão para imgs (por endereço e tamanho, uma vez só) */
async function cenaDe(c, ctx) { const items = [];
  for (const it of (c.items || []).slice(0, 20000)) { if (!it || !PROPRIOS[it.type]) continue; const o = item(it);
    if (it.type === 'IMAGE') { const im = it.image || {}; o.image = { width: Number(im.width) || 0, height: Number(im.height) || 0, mime: String(im.mime || '') };
      const ref = await ctx.img(im.url, LADO[it.layer] || 512); if (ref) o.image.ref = ref; else ctx.falhas.push(String((it.text && it.text.plainText) || it.name || 'imagem')); }
    items.push(o); }
  return { name: String(c.name || 'Cena'), grid: copia(c.grid), fog: copia(c.fog), items }; }
function fonteImgs(imgs, falhas, progresso) { const cache = new Map();
  return { falhas, imgs, cache, async img(url, max) { const chave = url + '|' + max; if (!cache.has(chave)) { if (progresso) progresso(`Copiando imagens… ${cache.size + 1}`); const d = await paraWebp(url, max), ref = d ? 'i' + cache.size : null; if (d) imgs[ref] = d; cache.set(chave, ref); } return cache.get(chave); } }; }
function baixa(obj, nome) { const b = new Blob([JSON.stringify(obj)], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
/* devolve { cenas, falhas } ou null se a pessoa fechou o seletor sem escolher */
export async function exportaCenas(progresso) { const L = await O.assets.downloadScenes(true); if (!L || !L.length) return null;
  const cenas = [], falhas = [];
  for (const c of L.slice(0, 20)) { const imgs = {}, ctx = fonteImgs(imgs, falhas, progresso); cenas.push({ ...(await cenaDe(c, ctx)), imgs }); }
  baixa({ formato: 'fm-obr-cena', versao: 1, origem: 'obr2', cenas }, nomeArq(cenas.length === 1 ? cenas[0].name : 'cenas-owlbear') + '.fm-obr.json');
  return { cenas: cenas.length, falhas: [...new Set(falhas)] }; }

/* "Levar tudo para o site F&M": a pessoa escolhe em lote as imagens do armazenamento (tokens, mapas, adereços…) e as cenas
   (OBR.assets.downloadImages / downloadScenes com seleção múltipla). Sai um pacote "fm-obr-biblioteca" com as imagens
   embutidas; passando de 150 imagens ou ~18 MB, fecha a parte e começa outra (cada parte se basta: o site importa as partes
   juntas ou uma de cada vez). O SDK não informa pastas: vão nome, tipo e descrição. */
const PARTE = { imgs: 150, bytes: 18e6 };
const seletor = async f => { try { return (await f()) || []; } catch (e) { console.warn('F&M levar tudo: seletor fechado', e && e.name); return []; } };
/* Cesta: o seletor do Owlbear devolve só o que foi marcado naquela janela, e o SDK não lista o armazenamento inteiro.
   Então a pessoa abre o seletor quantas vezes quiser (por tipo, com seleção múltipla) e tudo se acumula aqui, sem repetir. */
export const CESTA = { imgs: new Map(), cenas: new Map() };
export async function cestaAdiciona(tipo) {
  if (tipo === 'cenas') { for (const c of await seletor(() => O.assets.downloadScenes(true))) { if (!c) continue; const k = (c.name || '') + '|' + (c.items || []).length + '|' + JSON.stringify(c.grid || {}).length; CESTA.cenas.set(k, c); } }
  else { const dica = tipo === 'outros' ? null : tipo; for (const a of await seletor(() => dica ? O.assets.downloadImages(true, undefined, dica) : O.assets.downloadImages(true))) { if (a && a.image && a.image.url) CESTA.imgs.set(a.image.url + '|' + (a.name || '') + '|' + (a.type || ''), a); } }
  return { imgs: CESTA.imgs.size, cenas: CESTA.cenas.size };
}
export function cestaEsvazia() { CESTA.imgs.clear(); CESTA.cenas.clear(); }
export async function exportaBiblioteca(progresso) {
  if (!CESTA.imgs.size && !CESTA.cenas.size) { await cestaAdiciona('outros'); await cestaAdiciona('cenas'); }
  const I = [...CESTA.imgs.values()], C = [...CESTA.cenas.values()]; if (!I.length && !C.length) return null;
  const partes = [], falhas = []; let p = null, ctx = null, bytes = 0;
  const nova = () => { p = { ativos: [], cenas: [], imgs: {} }; ctx = fonteImgs(p.imgs, falhas, progresso); bytes = 0; partes.push(p); };
  const cabe = n => !p || (Object.keys(p.imgs).length + n <= PARTE.imgs && bytes <= PARTE.bytes);
  const conta = () => { bytes = Object.values(p.imgs).reduce((s, d) => s + d.length, 0); };
  nova();
  for (const a of I.slice(0, 2000)) { if (!a || !a.image) continue; if (!cabe(1)) nova(); const ref = await ctx.img(a.image.url, LADO[a.type] || 512);
    if (!ref) { falhas.push(String(a.name || 'imagem')); continue; }
    p.ativos.push({ nome: String(a.name || '').slice(0, 200), tipo: String(a.type || 'PROP'), ref, desc: String(a.description || '').slice(0, 2000), grid: copia(a.grid), scale: copia(a.scale), rotation: Number(a.rotation) || 0 }); conta(); }
  for (const c of C.slice(0, 50)) { const n = (c.items || []).filter(x => x && x.type === 'IMAGE').length; if (!cabe(n) && (p.ativos.length || p.cenas.length)) nova(); p.cenas.push(await cenaDe(c, ctx)); conta(); }
  const L = partes.filter(x => x.ativos.length || x.cenas.length), base = 'biblioteca-owlbear-' + new Date().toISOString().slice(0, 10);
  for (let i = 0; i < L.length; i++) { if (progresso) progresso(`Baixando parte ${i + 1} de ${L.length}…`);
    baixa({ formato: 'fm-obr-biblioteca', versao: 1, origem: 'obr2', parte: i + 1, partes: L.length, imgs: L[i].imgs, ativos: L[i].ativos, cenas: L[i].cenas }, `${base}${L.length > 1 ? '-parte' + (i + 1) : ''}.fm-obr.json`);
    if (i < L.length - 1) await new Promise(r => setTimeout(r, 800)); }   /* o navegador aceita melhor downloads espaçados */
  return { partes: L.length, ativos: L.reduce((s, x) => s + x.ativos.length, 0), cenas: L.reduce((s, x) => s + x.cenas.length, 0), falhas: [...new Set(falhas)] }; }

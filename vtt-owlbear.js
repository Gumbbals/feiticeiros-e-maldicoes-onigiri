/* vtt-owlbear.js: importar cenas do Owlbear Rodeo para o mapa do site. Prefixo: vob.
   Entram dois formatos (o .ob2 do Owlbear 2 é fechado e só ganha uma explicação):
   1) .owlbear do Owlbear Rodeo Legacy (1.x): export do Dexie em JSON (tabelas maps, states e assets);
   2) .fm-obr.json ("fm-obr-cena"): gerado pelo botão "Exportar cena para o site F&M" da extensão do site no Owlbear 2.
   O arquivo NÃO é confiável: limites de tamanho e de contagem antes e depois de ler; objetos novos montados campo a campo
   (nada de Object.assign nem spread do que veio; __proto__, constructor e prototype nunca são lidos); números presos;
   cores só por regex ou pela tabela do Legacy; enumerados só pelas tabelas; ids sempre novos (uid); imagens só como
   bytes, com o tipo conferido pelos bytes mágicos (PNG, JPEG, WebP ou GIF), o tamanho lido do cabeçalho antes de decodificar
   e recodificadas em WebP pelo canvas. Nada é buscado na rede: endereços https do arquivo são ignorados.
   Antes de gravar, uma prévia mostra o que entra, o que ficou de fora e o aviso de tamanho para a mesa ao vivo.
   Entra pelo registro fmExt na mesma entrada do "Importar mapa" (A['file:vt-import']); o resto segue o importador antigo. */
'use strict';
const VOB = {
  LIM: { legacyMB: 80, obrMB: 25, cenas: 20, tokens: 500, props: 1000, textos: 500, desenhos: 300, nevoa: 400, paredes: 3000, pontos: 5000, pontosSaida: 250, imagens: 200, imgBytes: 15 * 1048576, imgLado: 8192, itens: 20000, txt: 2000, nome: 60, rich: 5000, richFundo: 8 },
  VIVO: 650000, pend: null
};
const VOB_FORA = new Set(['__proto__', 'constructor', 'prototype']);
/* leitura defensiva: só chaves próprias, nunca as proibidas */
const vobTem = (o, k) => o !== null && typeof o === 'object' && !VOB_FORA.has(k) && Object.prototype.hasOwnProperty.call(o, k);
const vobG = (o, k) => (vobTem(o, k) ? o[k] : undefined);
const vobObj = v => (v !== null && typeof v === 'object' && !Array.isArray(v) ? v : null);
const vobLista = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const vobChaves = (o, max) => (vobObj(o) ? Object.keys(o).filter(k => !VOB_FORA.has(k)).slice(0, max) : []);
const vobNum = (v, d = 0, a = -1e6, b = 1e6) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const vobPos = (v, d) => { const n = vobNum(v, 0, 0, 1e6); return n > 0 ? n : d; };
const vobR = (v, c = 10) => Math.round(vobNum(v) * c) / c;
const vobTxt = (v, max = VOB.LIM.txt) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, max) : '');
const vobNome = (v, d) => vobTxt(v, VOB.LIM.nome).replace(/\s+/g, ' ').trim() || d;
const vobGiro = v => { const g = vobNum(v, 0, -1e6, 1e6) % 360; return Math.round((g < 0 ? g + 360 : g) * 100) / 100; };
const vobPrende = (v, a, b) => Math.max(a, Math.min(b, v));
/* cores: só #rgb, #rgba, #rrggbb ou #rrggbbaa (a transparência sai); o site trabalha com #rrggbb */
function vobCor(v, d) { const s = typeof v === 'string' ? v.trim().toLowerCase() : ''; if (!/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(s)) return d;
  return s.length <= 5 ? '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3] : s.slice(0, 7); }
/* tabela de cores do Legacy (os nomes do arquivo são dados, o valor é fixo daqui) */
const VOB_CORES = { blue: '#1a6aff', orange: '#ff7433', red: '#ff4d4d', yellow: '#ffd433', purple: '#884dff', green: '#12b86a', pink: '#eb8aff', teal: '#44e0f1', black: '#222222', darkGray: '#5a5a5a', lightGray: '#b3b3b3', white: '#ffffff', primary: '#b02a42' };
const vobCorL = (v, d) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(VOB_CORES, v) ? VOB_CORES[v] : vobCor(v, d));
const VOB_GRADE = { SQUARE: 'quad', HEX_VERTICAL: 'hexV', HEX_HORIZONTAL: 'hexH', ISOMETRIC: 'iso', DIMETRIC: 'dim', square: 'quad', hexVertical: 'hexV', hexHorizontal: 'hexH' };
const VOB_MEDIDA = { CHEBYSHEV: 'cheb', ALTERNATING: 'alt', EUCLIDEAN: 'eucl', MANHATTAN: 'manh', chebyshev: 'cheb', alternating: 'alt', euclidean: 'eucl', manhattan: 'manh' };
const vobTab = (T, v, d) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(T, v) ? T[v] : d);
/* "5ft", "1,5m", "1 sq": metros por casa e a unidade mostrada */
function vobEscala(v) { const m = typeof v === 'string' ? v.slice(0, 40).match(/^\s*(\d+(?:[.,]\d+)?)\s*([a-zA-Z]+)\s*$/) : null; if (!m) return { escala: 1.5, m2un: 'm' };
  const n = vobNum(parseFloat(m[1].replace(',', '.')), 0, 0, 1e4), u = m[2].toLowerCase(); if (!n) return { escala: 1.5, m2un: 'm' };
  if (['ft', 'feet', 'foot', 'pes'].includes(u)) return { escala: Math.round(n * 0.3048 * 1e4) / 1e4, m2un: 'ft' };
  if (['m', 'meter', 'meters', 'metro', 'metros'].includes(u)) return { escala: n, m2un: 'm' };
  if (['km'].includes(u)) return { escala: n * 1000, m2un: 'm' };
  if (['sq', 'cell', 'cells', 'casa', 'casas', 'u'].includes(u)) return { escala: 1.5, m2un: 'casa' };
  return { escala: 1.5, m2un: 'm' }; }
const vobKB = n => Math.max(1, Math.round(n / 1024)).toLocaleString('pt-BR') + ' KB';
const vobPl = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;

/* ---------- avisos (o que ficou de fora ou mudou), por cena ---------- */
function vobAvisos() { const M = new Map(); return {
  poe(k, txt, nome) { const it = M.get(k) || { txt, n: 0, nomes: [] }; it.n++; if (nome && it.nomes.length < 5 && !it.nomes.includes(nome)) it.nomes.push(nome); M.set(k, it); },
  lista() { return [...M.values()].map(x => x.txt + (x.nomes.length ? ': ' + x.nomes.join(', ') + (x.n > x.nomes.length ? ` e mais ${x.n - x.nomes.length}` : '') : x.n > 1 ? ` (${x.n})` : '')); } }; }

/* ---------- imagens: bytes, tipo pelos bytes mágicos, tamanho pelo cabeçalho, recodificação em WebP ---------- */
function vobB64(s) { if (typeof s !== 'string' || s.length > VOB.LIM.imgBytes * 4 / 3 + 8) return null; const t = s.replace(/\s+/g, ''); if (!/^[A-Za-z0-9+/]*={0,2}$/.test(t) || !t.length) return null;
  try { const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; } catch (e) { fmLog('vtt-owlbear.js:58', e); return null; } }
function vobDataUrl(s) { if (typeof s !== 'string') return null; const m = s.match(/^data:image\/[a-z0-9.+-]{1,20};base64,/i); return m ? vobB64(s.slice(m[0].length)) : null; }
const vobBe16 = (b, i) => (b[i] << 8) | b[i + 1], vobLe16 = (b, i) => b[i] | (b[i + 1] << 8), vobBe32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
function vobTipo(b) { const c = (i, L) => L.every((x, j) => b[i + j] === x);
  if (b.length > 24 && c(0, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) && c(12, [0x49, 0x48, 0x44, 0x52])) return 'image/png';
  if (b.length > 4 && c(0, [0xFF, 0xD8, 0xFF])) return 'image/jpeg';
  if (b.length > 10 && c(0, [0x47, 0x49, 0x46, 0x38]) && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return 'image/gif';
  if (b.length > 30 && c(0, [0x52, 0x49, 0x46, 0x46]) && c(8, [0x57, 0x45, 0x42, 0x50])) return 'image/webp';
  return ''; }
function vobLado(b, t) { try {
  if (t === 'image/png') return [vobBe32(b, 16), vobBe32(b, 20)];
  if (t === 'image/gif') return [vobLe16(b, 6), vobLe16(b, 8)];
  if (t === 'image/webp') { const f = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (f === 'VP8 ') return [vobLe16(b, 26) & 0x3fff, vobLe16(b, 28) & 0x3fff];
    if (f === 'VP8L') return [1 + (((b[22] & 0x3F) << 8) | b[21]), 1 + (((b[24] & 0x0F) << 10) | (b[23] << 2) | ((b[22] & 0xC0) >> 6))];
    if (f === 'VP8X') return [1 + (b[24] | (b[25] << 8) | (b[26] << 16)), 1 + (b[27] | (b[28] << 8) | (b[29] << 16))]; return null; }
  if (t === 'image/jpeg') { let i = 2; while (i + 9 < b.length) { if (b[i] !== 0xFF) { i++; continue; } const m = b[i + 1];
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return [vobBe16(b, i + 7), vobBe16(b, i + 5)];
      if (m === 0xD8 || m === 0x01 || m === 0xFF || (m >= 0xD0 && m <= 0xD7)) { i += m === 0xFF ? 1 : 2; continue; } i += 2 + vobBe16(b, i + 2); } return null; }
  } catch (e) { fmLog('vtt-owlbear.js:77', e); } return null; }
/* recodifica no canvas com os limites da biblioteca (mapa 2000 px / 560 KB, token 128 px / 60 KB, objeto 512 px / 120 KB) */
async function vobRecodifica(bytes, aba) {
  const t = vobTipo(bytes); if (!t) return { erro: 'tipo' };
  const L = vobLado(bytes, t); if (!L || !(L[0] > 0) || !(L[1] > 0) || L[0] > VOB.LIM.imgLado || L[1] > VOB.LIM.imgLado) return { erro: 'lado' };
  const [, max, lim] = BIB_ABAS[aba] || BIB_ABAS.objeto; let bmp;
  try { bmp = await createImageBitmap(new Blob([bytes], { type: t })); } catch (e) { fmLog('vtt-owlbear.js:83', e); return { erro: 'decodifica' }; }
  try { let w = bmp.width, h = bmp.height; const k = Math.min(1, max / Math.max(w, h)); w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
    const cv = document.createElement('canvas'), pinta = () => { cv.width = w; cv.height = h; cv.getContext('2d').drawImage(bmp, 0, 0, w, h); };
    pinta(); let q = 0.85, du = cv.toDataURL('image/webp', q);
    while (du.length > lim && q > 0.35) { q -= 0.1; du = cv.toDataURL('image/webp', q); }
    while (du.length > lim && w > 16 && h > 16) { w = Math.round(w * 0.8); h = Math.round(h * 0.8); pinta(); du = cv.toDataURL('image/webp', 0.6); }
    if (!/^data:image\/(webp|png);base64,/.test(du) || du.length > lim) return { erro: 'grande' };
    return { data: du, w: bmp.width, h: bmp.height }; }
  catch (e) { fmLog('vtt-owlbear.js:91', e); return { erro: 'decodifica' }; }
  finally { if (bmp.close) bmp.close(); } }
/* uma fonte de imagens por arquivo: guarda o resultado por chave e conta o teto de imagens */
function vobImagens(av) { const cache = new Map(); let n = 0;
  return async function (chave, pegaBytes, aba, nome) { const k = chave + '|' + aba; if (cache.has(k)) return cache.get(k);
    let r = null;
    if (n >= VOB.LIM.imagens) av.poe('img-teto', `Mais de ${VOB.LIM.imagens} imagens no arquivo; as seguintes ficaram sem imagem`, nome);
    else { n++; const b = pegaBytes();
      if (!b || !b.length) av.poe('img-ilegivel', 'Imagem ilegível ou ausente no arquivo', nome);
      else if (b.length > VOB.LIM.imgBytes) av.poe('img-grande', 'Imagem com mais de 15 MB recusada', nome);
      else { const x = await vobRecodifica(b, aba);
        if (x.data) r = x; else av.poe('img-tipo', 'Imagens recusadas (precisa ser PNG, JPEG, WebP ou GIF de verdade, com até 8192 px de lado)', nome); } }
    cache.set(k, r); return r; }; }

/* ---------- peças do mapa do site ---------- */
const vobTok = (o) => ({ id: o.id, nome: o.nome, img: o.img || '', cor: '#b91c1c', tam: o.tam, x: vobR(o.x), y: vobR(o.y), rot: o.rot || 0, z: o.z || 0, trava: !!o.trava, oculto: !!o.oculto, aliado: false, dono: '', livre: false,
  pv: o.pv || 0, max: o.max || 0, def: 10, rd: 0, conds: [], luz: 0, ref: '', r: { atk: [], per: {}, tr: {}, ini: 0 }, ...(o.fonte ? { fonte: o.fonte } : {}) });
const vobProp = (o) => ({ id: o.id, url: o.url, nome: o.nome, x: vobR(o.x), y: vobR(o.y), w: Math.max(1, vobR(o.w)), h: Math.max(1, vobR(o.h)), rot: o.rot || 0, z: o.z || 0, oculto: !!o.oculto, trava: !!o.trava, tipo: o.tipo });
/* traço: corta a entrada e reduz a no máximo 250 pontos (um a cada n, sempre com o último) */
function vobTraco(P) { const p = P.slice(0, VOB.LIM.pontos), m = VOB.LIM.pontosSaida; let q = p;
  if (p.length > m) { q = []; const passo = (p.length - 1) / (m - 1); for (let i = 0; i < m; i++) q.push(p[Math.round(i * passo)]); }
  const out = []; q.forEach(([x, y]) => out.push(vobR(x), vobR(y))); return out; }
function vobNovoSt(nome) { const st = vtNovo(); st.nome = nome; st.props = []; st.textos = []; st.paredes = []; st.desenhos = []; st.tokens = []; st.nevoa = { on: false, cor: '#000000', ops: [] }; return st; }
function vobFecha(st, av, cont) { const L = VOB.LIM;
  const corta = (k, max, txt) => { if (st[k].length > max) { av.poe('teto-' + k, `${txt}: entram ${max} de ${st[k].length}`); st[k] = st[k].slice(0, max); } };
  corta('tokens', L.tokens, 'Tokens demais'); corta('props', L.props, 'Objetos demais'); corta('textos', L.textos, 'Textos demais'); corta('desenhos', L.desenhos, 'Desenhos demais'); corta('paredes', L.paredes, 'Paredes demais');
  if (st.nevoa.ops.length > L.nevoa) { av.poe('teto-nevoa', `Formas de névoa demais: entram ${L.nevoa}`); st.nevoa.ops = st.nevoa.ops.slice(0, L.nevoa); }
  limpaNums(st); vtNorm(st);
  return { st, avisos: av.lista(), cont: { tokens: st.tokens.length, props: st.props.length, desenhos: st.desenhos.length, nevoa: st.nevoa.ops.length, paredes: st.paredes.length, textos: st.textos.length, ...(cont || {}) } }; }

/* ---------- Owlbear Rodeo Legacy (.owlbear) ---------- */
function vobBytesLegacy(row) { const ty = vobObj(vobG(row, '$types')), t = ty && vobG(ty, 'file'), f = vobG(row, 'file');
  if (t === 'uint8array2') { const o = vobObj(f); if (!o || vobG(ty, 'file.buffer') !== 'arraybuffer') return null; const all = vobB64(vobG(o, 'buffer')); if (!all) return null;
    const ini = Math.floor(vobNum(vobG(o, 'byteOffset'), 0, 0, all.length)), n = Math.floor(vobNum(vobG(o, 'length'), all.length - ini, 0, all.length - ini)); return all.subarray(ini, ini + n); }
  if (t === 'uint8array') return vobB64(f);
  if (t === 'blob2' || t === 'blob') { const o = vobObj(f); return o ? vobB64(vobG(o, 'data')) : null; }
  return null; }
async function vobDeLegacy(d, avG) {
  const env = vobObj(vobG(d, 'data')), blocos = vobLista(env && vobG(env, 'data'), 50), T = { maps: [], states: [], assets: [] };
  if (!env || !blocos.length) throw new Error('Este arquivo .owlbear não tem as tabelas do Owlbear Rodeo.');
  blocos.forEach(bl => { const nome = vobG(bl, 'tableName'); if (typeof nome !== 'string' || !vobTem(T, nome)) return; const inb = vobG(bl, 'inbound') !== false;
    vobLista(vobG(bl, 'rows'), nome === 'assets' ? 5000 : 2000).forEach(r => { const o = inb ? vobObj(r) : (Array.isArray(r) ? vobObj(r[1]) : null); if (o) T[nome].push(o); }); });
  const assets = new Map(); T.assets.forEach(a => { const id = vobG(a, 'id'); if (typeof id === 'string' && !assets.has(id)) assets.set(id, a); });
  const estados = new Map(); T.states.forEach(s => { const id = vobG(s, 'mapId'); if (typeof id === 'string' && !estados.has(id)) estados.set(id, s); });
  if (T.maps.length > VOB.LIM.cenas) avG.poe('cenas', `O arquivo tem ${T.maps.length} mapas; entram os ${VOB.LIM.cenas} primeiros`);
  if (!T.maps.length) throw new Error('Este arquivo .owlbear não tem nenhum mapa.');
  const out = [], pegaImg = vobImagens(avG);
  for (const m of T.maps.slice(0, VOB.LIM.cenas)) out.push(await vobMapaLegacy(m, estados.get(vobG(m, 'id')) || {}, assets, pegaImg));
  return out; }
async function vobMapaLegacy(m, s, assets, pegaImg) {
  const av = vobAvisos(), nome = vobNome(vobG(m, 'name'), 'Mapa do Owlbear'), st = vobNovoSt(nome);
  const asset = id => (typeof id === 'string' ? assets.get(id) : undefined);
  const fonte = (id, aba, nm) => { const a = asset(id); return a ? pegaImg('L:' + id, () => vobBytesLegacy(a), aba, nm) : Promise.resolve(null); };
  const aMapa = asset(vobG(m, 'file'));
  const W = vobPos(vobG(m, 'width'), vobPos(aMapa && vobG(aMapa, 'width'), 1000)), H = vobPos(vobG(m, 'height'), vobPos(aMapa && vobG(aMapa, 'height'), 800));
  const g = vobObj(vobG(m, 'grid')) || {}, ins = vobObj(vobG(g, 'inset')) || {}, tl = vobObj(vobG(ins, 'topLeft')) || {}, br = vobObj(vobG(ins, 'bottomRight')) || {}, sz = vobObj(vobG(g, 'size')) || {};
  let tx = vobNum(vobG(tl, 'x'), 0, 0, 1), ty = vobNum(vobG(tl, 'y'), 0, 0, 1), bx = vobNum(vobG(br, 'x'), 1, 0, 1), by = vobNum(vobG(br, 'y'), 1, 0, 1);
  if (bx - tx < 0.01) { tx = 0; bx = 1; } if (by - ty < 0.01) { ty = 0; by = 1; }
  const cols = Math.round(vobNum(vobG(sz, 'x'), 0, 0, 1000)) || Math.max(1, Math.round(W / 100));
  const casa = (bx - tx) * W / cols, k = 70 / casa;
  const off = v => { const r = ((v % 70) + 70) % 70; return r < 0.5 || 70 - r < 0.5 ? 0 : 70 - r; }, ox = off(tx * W * k), oy = off(ty * H * k), mw = W * k, mh = H * k;
  const X = f => ox + vobNum(f, 0, -10, 10) * W * k, Y = f => oy + vobNum(f, 0, -10, 10) * H * k, menor = Math.min(W, H) * k;
  const med = vobObj(vobG(g, 'measurement')) || {}, esc = vobEscala(vobG(med, 'scale'));
  st.grid = { size: 70, on: vobG(m, 'showGrid') !== false, cor: '#ffffff', alpha: 0.18, tipo: vobTab(VOB_GRADE, vobG(g, 'type'), 'quad'), medida: vobTab(VOB_MEDIDA, vobG(med, 'type'), 'cheb'), escala: esc.escala, m2un: esc.m2un, encaixe: vobG(m, 'snapToGrid') !== false };
  st.bg = { url: '', w: Math.ceil(mw + ox), h: Math.ceil(mh + oy) };
  /* imagem do mapa: o original; se passar de 15 MB, a maior resolução que caiba */
  let urlMapa = '';
  if (vobG(m, 'type') === 'default') av.poe('padrao-mapa', 'Mapa padrão do Owlbear (a imagem vinha com o app): entrou só a grade');
  else { let id = vobG(m, 'file'); const res = vobObj(vobG(m, 'resolutions')), cabe = i => { const a = asset(i), b = a && vobBytesLegacy(a); return b && b.length <= VOB.LIM.imgBytes; };
    if (res && !cabe(id)) { const alt = ['ultra', 'high', 'medium', 'low'].map(q => vobG(res, q)).find(cabe); if (alt) id = alt; }
    const r = await fonte(id, 'mapa', nome); if (r) urlMapa = r.data; else av.poe('mapa-sem', 'O mapa ficou sem imagem', nome); }
  if (urlMapa && !ox && !oy) st.bg = { url: urlMapa, w: Math.round(mw), h: Math.round(mh) };
  else if (urlMapa) st.props.push(vobProp({ id: uid(), url: urlMapa, nome, x: ox + mw / 2, y: oy + mh / 2, w: mw, h: mh, z: -1, trava: true, tipo: 'mapa' }));
  /* tokens */
  const CAT = { character: 'tok', vehicle: 'montagem', prop: 'objeto', attachment: 'anexo' }, tk = vobObj(vobG(s, 'tokens'));
  for (const kk of vobChaves(tk, VOB.LIM.tokens + VOB.LIM.props)) { const t = vobObj(vobG(tk, kk)); if (!t) continue;
    const nm = vobNome(vobG(t, 'label'), 'Token'), cat = vobTab(CAT, vobG(t, 'category'), 'tok'), size = vobNum(vobG(t, 'size'), 1, 0.05, 100);
    if (vobLista(vobG(t, 'statuses'), 50).length) av.poe('status', 'Status coloridos do Legacy não entram (o site usa condições com nome)', nm);
    let img = '';
    if (vobG(t, 'type') === 'default') av.poe('padrao-tok', 'Tokens padrão do Owlbear (imagens que vinham com o app) entram só com o nome', nm);
    else { const r = await fonte(vobG(t, 'file'), cat === 'tok' ? 'token' : 'objeto', nm); if (r) img = r.data; else av.poe('tok-sem', 'Sem imagem, entrou só com o nome', nm); }
    const base = { id: uid(), nome: nm, x: X(vobG(t, 'x')), y: Y(vobG(t, 'y')), rot: vobGiro(vobG(t, 'rotation')), oculto: vobG(t, 'visible') === false, trava: vobG(t, 'locked') === true, z: st.tokens.length + st.props.length };
    if (cat === 'tok' || !img) { if (size > 6.5) av.poe('tam6', 'Tokens maiores que 6 casas ficaram com 6 casas', nm);
      st.tokens.push(vobTok({ ...base, img, tam: vobPrende(Math.round(size), 1, 6) })); }
    else { const rz = vobPos(vobG(t, 'width'), 1) / vobPos(vobG(t, 'height'), 1), lado = size * 70; st.props.push(vobProp({ ...base, url: img, w: rz >= 1 ? lado * rz : lado, h: rz >= 1 ? lado : lado / rz, tipo: cat })); } }
  /* desenhos */
  const dr = vobObj(vobG(s, 'drawings')), pts = L => vobLista(L, VOB.LIM.pontos).map(p => vobObj(p)).filter(Boolean).map(p => [X(vobG(p, 'x')), Y(vobG(p, 'y'))]);
  for (const kk of vobChaves(dr, VOB.LIM.desenhos * 2)) { const o = vobObj(vobG(dr, kk)); if (!o) continue; const dd = vobObj(vobG(o, 'data')) || {}, c = vobCorL(vobG(o, 'color'), '#e11d48'), w = vobR(vobPrende(vobNum(vobG(o, 'strokeWidth'), 1, 0, 100) * 7, 1, 200)), id = uid();
    if (vobG(o, 'blend') === true) av.poe('blend', 'A meia transparência dos desenhos do Legacy não entra');
    const tipo = vobG(o, 'type'), forma = vobG(o, 'shapeType');
    if (tipo === 'path') { const P = pts(vobG(dd, 'points')); if (vobG(o, 'pathType') === 'fill' && P.length > 2) P.push(P[0]); if (P.length >= 2) st.desenhos.push({ id, p: vobTraco(P), c, w, autor: '' }); }
    else if (forma === 'rectangle') { const x = vobNum(vobG(dd, 'x'), 0, -10, 10), y = vobNum(vobG(dd, 'y'), 0, -10, 10); st.desenhos.push({ id, f: 'ret', x0: vobR(X(x)), y0: vobR(Y(y)), x1: vobR(X(x + vobNum(vobG(dd, 'width'), 0, 0, 10))), y1: vobR(Y(y + vobNum(vobG(dd, 'height'), 0, 0, 10))), c, w, fill: true }); }
    else if (forma === 'circle') { const x0 = X(vobG(dd, 'x')), y0 = Y(vobG(dd, 'y')); st.desenhos.push({ id, f: 'circ', x0: vobR(x0), y0: vobR(y0), x1: vobR(x0 + vobNum(vobG(dd, 'radius'), 0, 0, 10) * menor), y1: vobR(y0), c, w, fill: true }); }
    else if (forma === 'line') { const P = pts(vobG(dd, 'points')); if (P.length >= 2) st.desenhos.push({ id, f: 'linha', x0: vobR(P[0][0]), y0: vobR(P[0][1]), x1: vobR(P[1][0]), y1: vobR(P[1][1]), c, w }); }
    else if (forma === 'triangle') { const P = pts(vobG(dd, 'points')).slice(0, 3); if (P.length === 3) { P.push(P[0]); st.desenhos.push({ id, p: vobTraco(P), c, w, autor: '' }); } } }
  /* névoa: cada fog do Legacy é uma área coberta, e os furos são buracos nela */
  const fg = vobObj(vobG(s, 'fogs')), opsN = [];
  for (const kk of vobChaves(fg, VOB.LIM.nevoa)) { const f = vobObj(vobG(fg, kk)); if (!f) continue; if (vobG(f, 'visible') === false) { av.poe('fog-oculta', 'Áreas de névoa escondidas no Owlbear ficam de fora'); continue; }
    const dd = vobObj(vobG(f, 'data')) || {}, P = pts(vobG(dd, 'points')); if (P.length < 3) continue; opsN.push({ m: 'c', f: 'poli', p: vobTraco(P) });
    vobLista(vobG(dd, 'holes'), 50).forEach(hh => { const Q = pts(hh); if (Q.length >= 3) opsN.push({ m: 'r', f: 'poli', p: vobTraco(Q) }); }); }
  if (opsN.length) st.nevoa = { on: true, cor: '#000000', ops: [{ m: 'r', x: 0, y: 0, w: st.bg.w, h: st.bg.h }, ...opsN] };
  /* notas */
  const nt = vobObj(vobG(s, 'notes'));
  for (const kk of vobChaves(nt, VOB.LIM.textos)) { const n = vobObj(vobG(nt, kk)); if (!n) continue; const txt = vobTxt(vobG(n, 'text')).trim(); if (!txt) continue;
    const so = vobG(n, 'textOnly') === true, tam = vobR(vobPrende(18 * vobNum(vobG(n, 'size'), 1, 0.1, 20), 8, 120), 1);
    st.textos.push({ id: uid(), txt, x: vobR(X(vobG(n, 'x'))), y: vobR(Y(vobG(n, 'y'))), tam, cor: so ? vobCorL(vobG(n, 'color'), '#ffffff') : '#1c1917', ...(so ? {} : { fundo: vobCorL(vobG(n, 'color'), '#ffd433') }), rot: vobGiro(vobG(n, 'rotation')), z: st.textos.length, trava: vobG(n, 'locked') === true, oculto: vobG(n, 'visible') === false }); }
  if (vobLista(vobG(s, 'editFlags'), 10).length) av.poe('perm', 'As permissões dos jogadores do Owlbear não entram (ajuste no menu da sala)');
  return { nome, ...vobFecha(st, av) }; }

/* ---------- Owlbear Rodeo 2, pelo arquivo da extensão do site (fm-obr-cena) ---------- */
const VOB_KF = 'rodeo.onigiri.fm/ficha';
const VOB_IMG_CAMADA = { MAP: 'mapa', CHARACTER: 'tok', MOUNT: 'montagem', PROP: 'objeto', ATTACHMENT: 'anexo', NOTE: 'nota' };
const VOB_TIPOS = new Set(['IMAGE', 'SHAPE', 'CURVE', 'LINE', 'PATH', 'TEXT', 'LABEL', 'WALL', 'LIGHT']), VOB_FERRAMENTAS = new Set(['RULER', 'POINTER', 'BILLBOARD', 'EFFECT']);
/* texto rico: junta os textos, com quebra de linha entre parágrafos (até 8 níveis e 5000 nós) */
function vobRico(L) { let nos = 0; const partes = [];
  const anda = (n, d) => { if (d > VOB.LIM.richFundo || ++nos > VOB.LIM.rich) return; const o = vobObj(n); if (!o) return; const t = vobG(o, 'text'); if (typeof t === 'string') partes.push(t);
    const f = vobG(o, 'children'); if (Array.isArray(f)) { f.slice(0, 500).forEach(x => anda(x, d + 1)); if (d <= 1) partes.push('\n'); } };
  vobLista(L, 500).forEach(x => anda(x, 1)); return partes.join('').replace(/\n+$/, ''); }
async function vobDeObr(d, avG) {
  const cenas = vobLista(vobG(d, 'cenas'), 1000); if (!cenas.length) throw new Error('Este arquivo da extensão não tem nenhuma cena.');
  if (cenas.length > VOB.LIM.cenas) avG.poe('cenas', `O arquivo tem ${cenas.length} cenas; entram as ${VOB.LIM.cenas} primeiras`);
  const out = [], pegaImg = vobImagens(avG);
  for (const c of cenas.slice(0, VOB.LIM.cenas)) { const o = vobObj(c); if (o) out.push(await vobCenaObr(o, pegaImg)); }
  return out; }
async function vobCenaObr(c, pegaImg) {
  const av = vobAvisos(), nome = vobNome(vobG(c, 'name'), 'Cena do Owlbear'), st = vobNovoSt(nome);
  const gr = vobObj(vobG(c, 'grid')) || {}, dpi = vobNum(vobG(gr, 'dpi'), 150, 10, 5000), k = 70 / dpi, gs = vobObj(vobG(gr, 'style')) || {}, esc = vobEscala(vobG(gr, 'scale'));
  const lc = vobG(gs, 'lineColor'), corG = lc === 'DARK' ? '#000000' : lc === 'LIGHT' ? '#ffffff' : lc === 'HIGHLIGHT' ? '#f5a3af' : vobCor(lc, '#ffffff');
  st.grid = { size: 70, on: true, cor: corG, alpha: vobNum(vobG(gs, 'lineOpacity'), 0.18, 0, 1), largura: vobNum(vobG(gs, 'lineWidth'), 1, 0.5, 10), tipo: vobTab(VOB_GRADE, vobG(gr, 'type'), 'quad'), medida: vobTab(VOB_MEDIDA, vobG(gr, 'measurement'), 'cheb'), escala: esc.escala, m2un: esc.m2un, encaixe: true };
  const imgs = vobObj(vobG(c, 'imgs')), fog = vobObj(vobG(c, 'fog')) || {}, cheia = vobG(fog, 'filled') === true;
  /* 1º passo: cada item vira geometria na cena do Owlbear (pixels da cena), com a lista do que entra */
  const G = [], todos = [];
  const pt = v => { const o = vobObj(v) || {}; return [vobNum(vobG(o, 'x')), vobNum(vobG(o, 'y'))]; };
  for (const it of vobLista(vobG(c, 'items'), VOB.LIM.itens)) { const o = vobObj(it); if (!o) continue; const tipo = vobG(o, 'type');
    if (VOB_FERRAMENTAS.has(tipo)) { av.poe('ferr', 'Réguas, ponteiros e efeitos do Owlbear ficam de fora'); continue; }
    if (!VOB_TIPOS.has(tipo)) { av.poe('tipo', 'Itens de tipo desconhecido ficaram de fora'); continue; }
    const md = vobObj(vobG(o, 'metadata')); if (md && vobChaves(md, 50).some(x => x !== VOB_KF)) av.poe('ext', 'Dados de outras extensões do Owlbear ficam de fora');
    const [px, py] = pt(vobG(o, 'position')), esc2 = vobObj(vobG(o, 'scale')) || {}, sx = vobNum(vobG(esc2, 'x'), 1, -100, 100) || 1, sy = vobNum(vobG(esc2, 'y'), 1, -100, 100) || 1, rot = vobGiro(vobG(o, 'rotation')), ra = rot * Math.PI / 180, cs = Math.cos(ra), sn = Math.sin(ra);
    const mundo = (lx, ly) => { const x = lx * sx, y = ly * sy; return [px + x * cs - y * sn, py + x * sn + y * cs]; };
    const g = { o, tipo, id: vobG(o, 'id'), camada: vobG(o, 'layer'), nome: vobNome(vobG(o, 'name'), ''), rot, oculto: vobG(o, 'visible') === false, trava: vobG(o, 'locked') === true, z: Math.round(vobNum(vobG(o, 'zIndex'), 0, -1e5, 1e5)), mundo, px, py, sx, sy };
    if (tipo === 'IMAGE') { const im = vobObj(vobG(o, 'image')) || {}, ig = vobObj(vobG(o, 'grid')) || {}, [ofx, ofy] = pt(vobG(ig, 'offset')), iw = vobPos(vobG(im, 'width'), 1), ih = vobPos(vobG(im, 'height'), 1), s = dpi / vobPos(vobG(ig, 'dpi'), dpi);
      g.w = iw * s * Math.abs(sx); g.h = ih * s * Math.abs(sy); [g.cx, g.cy] = mundo((iw / 2 - ofx) * s, (ih / 2 - ofy) * s); g.tl = mundo(-ofx * s, -ofy * s); g.ref = vobG(im, 'ref');
      const tx = vobObj(vobG(o, 'text')); g.rotulo = vobNome(tx && vobG(tx, 'plainText'), '');
      [[0, 0], [iw, 0], [iw, ih], [0, ih]].forEach(([x, y]) => todos.push(mundo((x - ofx) * s, (y - ofy) * s))); }
    else if (tipo === 'SHAPE') { const w = vobNum(vobG(o, 'width'), 0, 0, 1e6), h = vobNum(vobG(o, 'height'), 0, 0, 1e6), f = vobG(o, 'shapeType'); let L;
      if (f === 'RECTANGLE') L = [[0, 0], [w, 0], [w, h], [0, h]];
      else if (f === 'TRIANGLE') L = [[0, 0], [w / 2, h], [-w / 2, h]];
      else if (f === 'HEXAGON') L = [0, 1, 2, 3, 4, 5].map(i => [Math.cos((60 * i + 30) * Math.PI / 180) * w / 2, Math.sin((60 * i + 30) * Math.PI / 180) * h / 2]);
      else L = Array.from({ length: 32 }, (_, i) => [Math.cos(i * Math.PI / 16) * w / 2, Math.sin(i * Math.PI / 16) * h / 2]);
      g.forma = f; g.lw = w * Math.abs(sx); g.lh = h * Math.abs(sy); g.P = L.map(([x, y]) => mundo(x, y)); g.P.push(g.P[0]); g.fecha = true; }
    else if (tipo === 'CURVE' || tipo === 'WALL') { g.P = vobLista(vobG(o, 'points'), VOB.LIM.pontos).map(p => mundo(...pt(p))); const sty = vobObj(vobG(o, 'style')); if (tipo === 'CURVE' && sty && vobG(sty, 'closed') === true && g.P.length > 2) { g.P.push(g.P[0]); g.fecha = true; } }
    else if (tipo === 'LINE') g.P = [mundo(...pt(vobG(o, 'startPosition'))), mundo(...pt(vobG(o, 'endPosition')))];
    else if (tipo === 'PATH') { g.subs = []; let cur = null, ini = null, n = 0; const amostra = (fn) => { for (let i = 1; i <= 8; i++) cur.push(mundo(...fn(i / 8))); };
      for (const cm of vobLista(vobG(o, 'commands'), VOB.LIM.pontos)) { if (!Array.isArray(cm) || ++n > VOB.LIM.pontos) break; const a = cm.slice(0, 7).map(v => vobNum(v)), op = a[0];
        const ult = () => { const p = cur && cur.length ? cur[cur.length - 1] : [px, py]; const x = (p[0] - px), y = (p[1] - py); const r = [x * cs + y * sn, -x * sn + y * cs]; return [r[0] / sx, r[1] / sy]; };
        if (op === 0) { cur = [mundo(a[1], a[2])]; ini = cur[0]; g.subs.push(cur); }
        else if (!cur) continue;
        else if (op === 1) cur.push(mundo(a[1], a[2]));
        else if (op === 2 || op === 3) { const [x0, y0] = ult(); amostra(t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * a[1] + t * t * a[3], (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * a[2] + t * t * a[4]]); }
        else if (op === 4) { const [x0, y0] = ult(); amostra(t => { const u = 1 - t; return [u * u * u * x0 + 3 * u * u * t * a[1] + 3 * u * t * t * a[3] + t * t * t * a[5], u * u * u * y0 + 3 * u * u * t * a[2] + 3 * u * t * t * a[4] + t * t * t * a[6]]; }); }
        else if (op === 5 && ini) { cur.push(ini); g.fecha = true; } }
      g.P = [].concat(...g.subs); }
    else if (tipo === 'TEXT' || tipo === 'LABEL') { const tx = vobObj(vobG(o, 'text')) || {}, sty = vobObj(vobG(tx, 'style')) || {};
      g.txt = (vobTxt(vobG(tx, 'plainText')).trim() || vobTxt(vobRico(vobG(tx, 'richText'))).trim()).slice(0, VOB.LIM.txt); g.tam = vobNum(vobG(sty, 'fontSize'), 24, 4, 400); g.cor = vobCor(vobG(sty, 'fillColor'), '#ffffff');
      g.larg = vobNum(vobG(tx, 'width'), 0, 0, 1e5); if (tipo === 'LABEL') g.fundo = vobCor(vobG(vobObj(vobG(o, 'style')) || {}, 'backgroundColor'), '#1c1917');
      if (vobG(tx, 'type') === 'RICH') av.poe('rico', 'Negrito, listas e fontes dos textos do Owlbear não entram (fica o texto)'); }
    if (g.P) g.P.forEach(p => todos.push(p)); else if (tipo !== 'IMAGE') todos.push([px, py]);
    G.push(g); }
  /* 2º passo: origem da cena do site = canto de cima à esquerda de tudo, em casas inteiras (a grade continua alinhada) */
  const minX = todos.length ? Math.min(...todos.map(p => p[0])) : 0, minY = todos.length ? Math.min(...todos.map(p => p[1])) : 0, maxX = todos.length ? Math.max(...todos.map(p => p[0])) : 0, maxY = todos.length ? Math.max(...todos.map(p => p[1])) : 0;
  const x0 = Math.floor(minX / dpi) * dpi, y0 = Math.floor(minY / dpi) * dpi, X = x => vobNum((x - x0) * k), Y = y => vobNum((y - y0) * k), XY = ([x, y]) => [X(x), Y(y)];
  st.bg = { url: '', w: Math.max(700, Math.ceil(X(maxX))), h: Math.max(490, Math.ceil(Y(maxY))) };
  const novo = new Map(); /* id do arquivo -> token novo (para anexos e luzes) */
  const pegaRef = (g, aba) => { const ref = g.ref, s = typeof ref === 'string' && imgs ? vobG(imgs, ref) : undefined;
    if (typeof s !== 'string') { av.poe('sem-img', 'Sem imagem, entrou só com o nome', g.rotulo || g.nome || 'imagem'); return Promise.resolve(null); }
    return pegaImg('O:' + ref, () => vobDataUrl(s), aba, g.rotulo || g.nome || 'imagem'); };
  /* imagens, da camada de baixo para a de cima */
  const IM = G.filter(g => g.tipo === 'IMAGE').sort((a, b) => a.z - b.z), anexos = []; let fundo = false;
  for (const g of IM) { const cam = vobTab(VOB_IMG_CAMADA, g.camada, 'objeto'), nm = g.rotulo || g.nome || (cam === 'tok' ? 'Token' : 'Objeto');
    if (cam === 'mapa') { const r = await pegaRef(g, 'mapa'); if (!r) continue;
      if (!fundo && !g.rot && g.sx > 0 && g.sy > 0 && Math.abs(X(g.tl[0])) < 0.5 && Math.abs(Y(g.tl[1])) < 0.5) { fundo = true; st.bg = { url: r.data, w: Math.max(1, Math.round(g.w * k)), h: Math.max(1, Math.round(g.h * k)) }; }
      else st.props.push(vobProp({ id: uid(), url: r.data, nome: nm, x: X(g.cx), y: Y(g.cy), w: g.w * k, h: g.h * k, rot: g.rot, z: g.z - 1e4, oculto: g.oculto, trava: true, tipo: 'mapa' }));
      continue; }
    const r = await pegaRef(g, cam === 'tok' ? 'token' : 'objeto'), base = { id: uid(), nome: nm, x: X(g.cx), y: Y(g.cy), rot: g.rot, z: g.z, oculto: g.oculto, trava: g.trava };
    if (cam === 'tok' || !r) { const casas = Math.max(g.w, g.h) / dpi; if (casas > 6.5) av.poe('tam6', 'Tokens maiores que 6 casas ficaram com 6 casas', nm);
      if (Math.abs(g.w - g.h) > 1) av.poe('ret', 'Tokens retangulares ficam redondos no site', nm);
      const md = vobObj(vobG(g.o, 'metadata')), f = md && vobObj(vobG(md, VOB_KF)), sid = f ? safeId(vobG(f, 'sid')) : '';
      const t = vobTok({ ...base, img: r ? r.data : '', tam: vobPrende(Math.round(casas), 1, 6), fonte: sid, pv: f ? Math.round(vobNum(vobG(f, 'pv'))) : 0, max: f ? Math.round(vobNum(vobG(f, 'max'), 0, 0, 1e6)) : 0 });
      st.tokens.push(t); if (typeof g.id === 'string') novo.set(g.id, t); }
    else { const p = vobProp({ ...base, url: r.data, w: g.w * k, h: g.h * k, tipo: cam }); const pai = vobG(g.o, 'attachedTo');
      if (cam === 'anexo' && typeof pai === 'string') anexos.push([p, pai]); st.props.push(p); } }
  anexos.forEach(([p, pai]) => { if (novo.has(pai)) p.preso = novo.get(pai).id; else av.poe('anexo', 'Anexos presos a algo que não é token entram soltos', p.nome); });
  /* luzes: presas a um token viram a luz do token (em metros) */
  G.filter(g => g.tipo === 'LIGHT').forEach(g => { const pai = vobG(g.o, 'attachedTo'), t = typeof pai === 'string' && novo.get(pai);
    if (!t) { av.poe('luz', 'Luzes soltas (fora de um token) ficam de fora'); return; } t.luz = Math.round(vobNum(vobG(g.o, 'attenuationRadius'), 0, 0, 1e6) / dpi * st.grid.escala * 1000) / 1000; });
  /* desenhos, névoa e paredes */
  const larg = o => { const s = vobObj(vobG(o, 'style')) || {}; return vobR(vobPrende(vobNum(vobG(s, 'strokeWidth'), 4, 0, 1e4) * k, 1, 200)); };
  const corT = o => { const s = vobObj(vobG(o, 'style')) || {}, tr = vobNum(vobG(s, 'strokeOpacity'), 1, 0, 1) > 0 && vobNum(vobG(s, 'strokeWidth'), 1, 0, 1e4) > 0; return vobCor(vobG(s, tr ? 'strokeColor' : 'fillColor'), '#e11d48'); };
  const enche = o => vobNum(vobG(vobObj(vobG(o, 'style')) || {}, 'fillOpacity'), 0, 0, 1) > 0;
  const opsN = [];
  for (const g of G.filter(x => x.P && x.tipo !== 'WALL')) { const o = g.o;
    if (g.camada === 'FOG') { if (g.P.length >= 3) opsN.push({ m: cheia ? 'r' : 'c', f: 'poli', p: vobTraco(g.P.map(XY)) }); continue; }
    const c = corT(o), w = larg(o), id = uid(), semGiro = !g.rot && g.sx > 0 && g.sy > 0;
    if (g.tipo === 'SHAPE' && semGiro && g.forma === 'RECTANGLE') st.desenhos.push({ id, f: 'ret', x0: vobR(X(g.px)), y0: vobR(Y(g.py)), x1: vobR(X(g.px + g.lw)), y1: vobR(Y(g.py + g.lh)), c, w, fill: enche(o) });
    else if (g.tipo === 'SHAPE' && semGiro && g.forma === 'CIRCLE' && Math.abs(g.lw - g.lh) < 0.5) st.desenhos.push({ id, f: 'circ', x0: vobR(X(g.px)), y0: vobR(Y(g.py)), x1: vobR(X(g.px + g.lw / 2)), y1: vobR(Y(g.py)), c, w, fill: enche(o) });
    else if (g.tipo === 'SHAPE' && semGiro && g.forma === 'TRIANGLE') st.desenhos.push({ id, f: 'tri', x0: vobR(X(g.px - g.lw / 2)), y0: vobR(Y(g.py)), x1: vobR(X(g.px + g.lw / 2)), y1: vobR(Y(g.py + g.lh)), c, w, fill: enche(o) });
    else if (g.tipo === 'LINE') st.desenhos.push({ id, f: 'linha', x0: vobR(X(g.P[0][0])), y0: vobR(Y(g.P[0][1])), x1: vobR(X(g.P[1][0])), y1: vobR(Y(g.P[1][1])), c, w });
    else { const subs = g.subs || [g.P]; subs.forEach(S => { if (S.length >= 2) st.desenhos.push({ id: S === subs[0] ? id : uid(), p: vobTraco(S.map(XY)), c, w, autor: '' }); });
      if (g.tipo !== 'SHAPE' && enche(o)) av.poe('enche', 'O preenchimento de caminhos e curvas não entra (fica o contorno)'); } }
  if (opsN.length || cheia) st.nevoa = { on: true, cor: vobCor(vobG(vobObj(vobG(fog, 'style')) || {}, 'color'), '#000000'), ops: cheia ? opsN : [{ m: 'r', x: 0, y: 0, w: st.bg.w, h: st.bg.h }, ...opsN] };
  G.filter(g => g.tipo === 'WALL').forEach(g => { for (let i = 0; i + 1 < g.P.length; i++) { const [a, b] = XY(g.P[i]), [c2, d2] = XY(g.P[i + 1]); st.paredes.push({ id: uid(), a: [Math.round(a), Math.round(b), Math.round(c2), Math.round(d2)] }); } });
  if (G.some(g => g.tipo === 'WALL')) av.poe('portas', 'Portas e janelas de outras extensões não entram (as paredes entram fechadas)');
  /* textos: no Owlbear a posição é o canto; no site, o centro */
  G.filter(g => g.txt).forEach(g => { const tam = vobR(vobPrende(g.tam * k, 6, 200), 1), lw = g.larg ? g.larg * k : g.txt.split('\n')[0].length * tam * 0.3;
    st.textos.push({ id: uid(), txt: g.txt, x: vobR(X(g.px) + lw / 2), y: vobR(Y(g.py) + tam / 2), tam, cor: g.fundo ? (g.cor === '#ffffff' ? '#ffffff' : g.cor) : g.cor, ...(g.fundo ? { fundo: g.fundo } : {}), rot: g.rot, z: g.z, trava: g.trava, oculto: g.oculto }); });
  return { nome, ...vobFecha(st, av) }; }

/* ---------- leitura do arquivo ---------- */
const vobExt = f => (String((f && f.name) || '').toLowerCase().match(/\.([a-z0-9]+)$/) || [, ''])[1];
/* que importador vale para o arquivo, sem ler mais que o começo (e nada se for grande demais para o caminho de antes) */
async function vobQual(f) { const x = vobExt(f); if (x === 'ob2') return 'ob2'; if (x === 'owlbear') return 'legacy';
  if (f.size > VOB.LIM.obrMB * 1048576) return ''; let ini = '';
  try { ini = await f.slice(0, 4096).text(); } catch (e) { fmLog('vtt-owlbear.js:312', e); return ''; }
  if (/"formato"\s*:\s*"fm-obr-cena"/.test(ini)) return 'obr'; if (/"formato"\s*:\s*"fm-obr-biblioteca"/.test(ini)) return 'bib'; if (/"formatName"\s*:\s*"dexie"/.test(ini)) return 'legacy'; return ''; }
async function vobLe(f, qual) {
  const lim = qual === 'legacy' ? VOB.LIM.legacyMB : VOB.LIM.obrMB;
  if (!f || f.size > lim * 1048576) throw new Error(`Arquivo grande demais para importar do Owlbear (máximo ${lim} MB).`);
  let d; try { d = JSON.parse(await f.text()); } catch (e) { fmLog('vtt-owlbear.js:317', e); throw new Error('Este arquivo não pôde ser lido: não é um arquivo do Owlbear Rodeo válido.'); }
  const avG = vobAvisos();
  if (qual === 'legacy') { if (vobG(d, 'formatName') !== 'dexie') throw new Error('Este arquivo .owlbear não veio do Owlbear Rodeo Legacy (Configurações, Importar e exportar).');
    return { origem: 'Owlbear Rodeo Legacy', cenas: await vobDeLegacy(d, avG), avisos: avG.lista() }; }
  if (vobG(d, 'formato') !== 'fm-obr-cena' || vobG(d, 'versao') !== 1) throw new Error('Este arquivo não é uma cena exportada pela extensão do site no Owlbear.');
  return { origem: 'Owlbear Rodeo 2 (extensão do site)', cenas: await vobDeObr(d, avG), avisos: avG.lista() }; }
const vobTam = c => JSON.stringify(c.st).length;

/* ---------- prévia e gravação ---------- */
function vobPrevia(r, arq) { VOB.pend = { ...r, arq }; const tt = document.getElementById('toast'); if (tt) tt.classList.remove('on');   /* o "Lendo arquivo…" não fica por cima da prévia */
  const li = r.cenas.map((c, i) => { const n = c.cont, partes = [vobPl(n.tokens, 'token', 'tokens'), vobPl(n.props, 'objeto', 'objetos'), vobPl(n.desenhos, 'desenho', 'desenhos'), vobPl(n.textos, 'texto', 'textos'), vobPl(n.paredes, 'parede', 'paredes'), vobPl(n.nevoa, 'forma de névoa', 'formas de névoa')];
    return `<li><label class="vt-chk"><input type="checkbox" data-vob-i="${i}" checked> <b>${esc(c.nome)}</b></label><span class="muted sm vob-cont">${partes.join(', ')} · ${vobKB(vobTam(c))}</span></li>`; }).join('');
  const av = [...r.avisos, ...[].concat(...r.cenas.map(c => c.avisos.map(a => r.cenas.length > 1 ? `${c.nome}: ${a}` : a)))];
  const maior = Math.max(...r.cenas.map(vobTam)), soma = r.cenas.reduce((s, c) => s + vobTam(c), 0);
  const grande = maior > VOB.VIVO ? `O maior mapa tem ${vobKB(maior)}, acima do limite da mesa ao vivo (cerca de ${vobKB(VOB.VIVO)}). Ele funciona neste aparelho; para abrir para os jogadores, use menos imagens ou imagens menores.`
    : r.cenas.length > 1 && soma > VOB.VIVO ? `Juntas, as cenas somam ${vobKB(soma)}, acima do limite da mesa ao vivo (cerca de ${vobKB(VOB.VIVO)}). Separadas, cada uma cabe.` : '';
  modal(`<div class="vob-previa"><h3>Importar do Owlbear Rodeo</h3><p class="muted sm">${esc(r.origem)} · ${esc(arq)}. Confira o que entra antes de gravar. Os mapas ficam neste aparelho; nada vai para a mesa ao vivo.</p>
    <ul class="vob-lista">${li}</ul>
    ${av.length ? `<h4>Ficou de fora ou mudou</h4><ul class="vob-avisos">${av.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : '<p class="muted sm">Tudo do arquivo tem lugar no mapa do site.</p>'}
    ${grande ? `<p class="vob-grande" role="status">${esc(grande)}</p>` : ''}
    <div class="vt-row wrap vob-acoes"><button class="btn" data-act="vob-separados">${fi('importar')}Importar como mapas separados</button>${r.cenas.length > 1 ? '<button class="btn ghost" data-act="vob-juntar">' + fi('agrupar') + 'Juntar como cenas de um mapa</button>' : ''}<button class="btn ghost" data-act="close-modal">Cancelar</button></div></div>`, 'wide'); }
function vobEscolhidas() { const P = VOB.pend; if (!P) return []; return [...document.querySelectorAll('#modal [data-vob-i]')].filter(i => i.checked).map(i => P.cenas[+i.dataset.vobI]).filter(Boolean); }
function vobGrava(st) { const e = vtNovo(); ['nome', 'bg', 'grid', 'tokens', 'props', 'textos', 'desenhos', 'nevoa', 'paredes', 'cenaId', 'cenaNome', 'cenas'].forEach(k => { if (st[k] !== undefined) e[k] = st[k]; });
  e.id = uid(); e.kind = 'mapa'; e.updated = Date.now(); save(e); return e; }
A['vob-separados'] = () => { const L = vobEscolhidas(); if (!L.length) { toast('Escolha pelo menos um mapa para importar.'); return; }
  const E = L.map(c => vobGrava(c.st)); VOB.pend = null; closeModal(); toast(L.length === 1 ? `Mapa importado: ${L[0].nome}` : `${L.length} mapas importados`); go('mapa-' + E[0].id, E[0].id); };
A['vob-juntar'] = () => { const L = vobEscolhidas(); if (L.length < 2) { A['vob-separados'](); return; }
  const CAM = ['bg', 'grid', 'tokens', 'desenhos', 'nevoa', 'paredes', 'areas', 'props', 'som', 'textos'], st = L[0].st, nome = vobNome(String(VOB.pend.arq || '').replace(/\.(fm-obr\.json|json|owlbear)$/i, ''), L[0].nome);
  st.nome = nome; st.cenaId = 'c0'; st.cenaNome = L[0].nome;
  st.cenas = [{ id: 'c0', nome: L[0].nome }].concat(L.slice(1).map(c => { const o = { id: 'c' + uid(), nome: c.nome }; CAM.forEach(k => { o[k] = c.st[k] !== undefined ? c.st[k] : k === 'som' ? { url: '' } : []; }); return o; }));
  const e = vobGrava(st); VOB.pend = null; closeModal(); toast(`Mapa importado com ${L.length} cenas: ${nome}`); go('mapa-' + e.id, e.id); };
function vobOb2() { modal(`<div class="vob-ob2"><h3>Arquivo .ob2 do Owlbear Rodeo 2</h3><p>O formato .ob2 não é público, então o site não consegue ler. Para trazer a cena:</p>
  <ol><li>No Owlbear Rodeo 2, abra a extensão Ficha F&amp;M (a do site).</li><li>Sem nenhum token escolhido, toque em <b>Exportar cena para o site F&amp;M</b> e escolha as cenas.</li><li>Aqui, use Importar mapa com o arquivo <b>.fm-obr.json</b> baixado.</li></ol>
  <div class="vt-row"><button class="btn ghost" data-act="close-modal">Fechar</button></div></div>`); }
/* entrada: o mesmo "Importar mapa"; o que não é do Owlbear segue para o importador de antes */
fmExt.raiz('A', A);
fmExt.envolve('A.file:vt-import', 'vtt-owlbear:importa', prox => async function (files, el) {
  const f = files && files[0]; if (!f) return;
  const qual = await vobQual(f); if (!qual) return prox.call(this, [f], el);   /* a lista do input é zerada pelo core logo depois da troca: passa o arquivo já pego */
  closeModal(); if (qual === 'ob2') { vobOb2(); return; } if (qual === 'bib') { vobBibAbre([f]); return; }
  const lim = qual === 'legacy' ? VOB.LIM.legacyMB : VOB.LIM.obrMB; if (f.size > lim * 1048576) { toast(`Arquivo grande demais para importar do Owlbear (máximo ${lim} MB).`); return; }
  toast('Lendo arquivo do Owlbear…');
  try { const r = await vobLe(f, qual); if (!r.cenas.length) throw new Error('Nenhuma cena para importar neste arquivo.'); vobPrevia(r, vobTxt(f.name, 80)); }
  catch (e) { fmLog('vtt-owlbear.js:360', e); toast(e && e.message && !/^[A-Z]\w+Error/.test(e.name || '') ? e.message : 'Este arquivo do Owlbear não pôde ser importado.'); } });

/* ---------- biblioteca inteira do Owlbear 2 (Frente C): pacotes "fm-obr-biblioteca" do botão "Levar tudo para o site F&M" ----------
   Cada parte se basta (imagens + ativos + cenas). As mesmas regras do resto do arquivo: leitura defensiva, imagens só como
   bytes conferidos e recodificadas em WebP com os limites da biblioteca. Ativos vão para a biblioteca (IndexedDB) na aba do
   tipo, na coleção "Owlbear"; cenas viram mapas do site. Deduplica por tipo + conteúdo (no lote e com o que já está lá). */
const VOB_BIB_ABA = { CHARACTER: 'token', MAP: 'mapa', PROP: 'objeto', MOUNT: 'montagem', ATTACHMENT: 'anexo', NOTE: 'nota' };
const VOB_BIB = { arqs: 20, ativos: 2000, col: 'Owlbear', pesado: 50 * 1048576 };
function vobHash(s) { let a = 0x811c9dc5, b = 0x9747b28c; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 13; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36); }
function vobBibBarra(txt, v, max) { const el = document.getElementById('vob-bibp');
  if (!el) modal(`<div class="vob-bibler"><h3>Biblioteca do Owlbear</h3><p class="muted sm" id="vob-bibt" role="status">${esc(txt)}</p><progress id="vob-bibp" max="${max}" value="${v}" aria-label="Progresso"></progress></div>`);
  else { el.max = max; el.value = v; const t = document.getElementById('vob-bibt'); if (t) t.textContent = txt; } }
async function vobLeBib(files) { const av = vobAvisos(), ativos = [], cenas = []; let partes = 0, lidas = 0; const L = [...files].slice(0, VOB_BIB.arqs);
  if (files.length > VOB_BIB.arqs) av.poe('arqs', `Mais de ${VOB_BIB.arqs} arquivos; entram os ${VOB_BIB.arqs} primeiros`);
  for (let k = 0; k < L.length; k++) { const f = L[k], nomeA = vobTxt(f.name, 80); vobBibBarra(`Lendo ${nomeA} (${k + 1} de ${L.length})…`, k, L.length);
    if (f.size > VOB.LIM.obrMB * 1048576) { av.poe('arq-grande', `Arquivo com mais de ${VOB.LIM.obrMB} MB recusado`, nomeA); continue; }
    let d = null; try { d = JSON.parse(await f.text()); } catch (e) { fmLog('vtt-owlbear.js:bib1', e); }
    if (vobG(d, 'formato') !== 'fm-obr-biblioteca' || vobG(d, 'versao') !== 1) { av.poe('arq-ruim', 'Arquivo que não é pacote da biblioteca do Owlbear', nomeA); continue; }
    lidas++; partes = Math.max(partes, vobNum(vobG(d, 'partes'), 1, 1, 999));
    const imgs = vobObj(vobG(d, 'imgs')), pega = vobImagens(av), A0 = vobLista(vobG(d, 'ativos'), VOB_BIB.ativos);
    for (let i = 0; i < A0.length; i++) { const o = vobObj(A0[i]); if (!o) continue; if (i % 10 === 0) vobBibBarra(`Recodificando imagens de ${nomeA}: ${i + 1} de ${A0.length}…`, k + i / A0.length, L.length);
      const aba = vobTab(VOB_BIB_ABA, vobG(o, 'tipo'), 'objeto'), nome = vobNome(vobG(o, 'nome'), 'Imagem do Owlbear'), ref = vobG(o, 'ref'), s = typeof ref === 'string' && imgs ? vobG(imgs, ref) : undefined;
      const r = await pega('O:' + ref, () => vobDataUrl(s), BIB_ABAS[aba] ? aba : 'objeto', nome);
      if (r) ativos.push({ nome, aba, data: r.data, w: r.w, h: r.h, desc: vobTxt(vobG(o, 'desc'), 500), k: aba + '|' + vobHash(r.data) }); }
    for (const c of vobLista(vobG(d, 'cenas'), VOB.LIM.cenas)) { const o = vobObj(c); if (!o) continue;
      cenas.push(await vobCenaObr({ name: vobG(o, 'name'), grid: vobG(o, 'grid'), fog: vobG(o, 'fog'), items: vobG(o, 'items'), imgs }, pega)); } }
  if (!lidas) throw new Error('Nenhum arquivo é pacote da biblioteca do Owlbear (.fm-obr.json do botão "Levar tudo para o site F&M").');
  if (partes > lidas) av.poe('partes', `O pacote tem ${partes} partes e só ${lidas} foram escolhidas; importe as outras depois (o que já entrou não duplica)`);
  const tem = new Set((await BIB.todos()).map(o => (o.aba || '') + '|' + vobHash(o.data || ''))), lote = new Set(); let rep = 0, ja = 0;
  ativos.forEach(a => { if (tem.has(a.k)) { a.st = 'ja'; ja++; } else if (lote.has(a.k)) { a.st = 'rep'; rep++; } else { a.st = 'novo'; lote.add(a.k); } });
  return { ativos, cenas, rep, ja, avisos: av.lista() }; }
function vobBibPrevia(r) { VOB.bib = r; const tt = document.getElementById('toast'); if (tt) tt.classList.remove('on');
  const nov = r.ativos.filter(a => a.st === 'novo'), por = BIB_ORDEM.filter(k => nov.some(a => a.aba === k)).map(k => `<li><b>${esc(BIB_LAB[k])}</b> <span class="muted sm">${nov.filter(a => a.aba === k).length}</span></li>`).join('');
  const kb = nov.reduce((s, a) => s + a.data.length, 0) + r.cenas.reduce((s, c) => s + vobTam(c), 0);
  const ce = r.cenas.map((c, i) => `<li><label class="vt-chk"><input type="checkbox" data-vob-bc="${i}" checked> <b>${esc(c.nome)}</b></label><span class="muted sm vob-cont">${vobPl(c.cont.tokens, 'token', 'tokens')}, ${vobPl(c.cont.props, 'objeto', 'objetos')} · ${vobKB(vobTam(c))}</span></li>`).join('');
  const av = [...r.avisos, ...(r.rep ? [`${vobPl(r.rep, 'imagem repetida', 'imagens repetidas')} no pacote (entra uma vez)`] : []), ...(r.ja ? [`${vobPl(r.ja, 'imagem já está', 'imagens já estão')} na sua biblioteca (não duplica)`] : []), ...[].concat(...r.cenas.map(c => c.avisos.map(a => `${c.nome}: ${a}`)))];
  modal(`<div class="vob-previa vob-bib"><h3>Importar biblioteca do Owlbear</h3><p class="muted sm">Vai para a biblioteca de Ativos deste aparelho, separada por tipo, na coleção ${esc(VOB_BIB.col)}. O Owlbear não informa pastas: ficam o nome e o tipo de cada imagem.</p>
    <h4>Ativos novos: ${nov.length}</h4>${por ? `<ul class="vob-lista">${por}</ul>` : '<p class="muted sm">Nenhuma imagem nova.</p>'}
    ${ce ? `<h4>Cenas (viram mapas do site)</h4><ul class="vob-lista">${ce}</ul>` : ''}
    <p class="muted sm">Tamanho neste aparelho: ${vobKB(kb)}.</p>${kb > VOB_BIB.pesado ? `<p class="vob-grande" role="status">${esc(`São ${vobKB(kb)}: a biblioteca fica pesada neste aparelho. Desmarque cenas ou importe em partes.`)}</p>` : ''}
    ${av.length ? `<h4>Ficou de fora ou mudou</h4><ul class="vob-avisos">${av.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    <div class="vt-row wrap vob-acoes"><button class="btn" data-act="vob-bibgrava">${fi('importar')}Importar para a biblioteca</button><button class="btn ghost" data-act="close-modal">Cancelar</button></div></div>`, 'wide'); }
async function vobBibAbre(files) { if (!files || !files.length) return;
  try { const r = await vobLeBib(files); if (!r.ativos.length && !r.cenas.length) { closeModal(); toast('Nada para importar: nenhuma imagem ou cena legível nesta biblioteca do Owlbear.'); return; } vobBibPrevia(r); }
  catch (e) { fmLog('vtt-owlbear.js:bib2', e); closeModal(); toast(e && e.message && !/^[A-Z]\w+Error/.test(e.name || '') ? e.message : 'Esta biblioteca do Owlbear não pôde ser importada.'); } }
A['file:vob-bib'] = files => vobBibAbre([...(files || [])]);
A['vob-bibgrava'] = async () => { const r = VOB.bib; if (!r) return; const cs = [...document.querySelectorAll('#modal [data-vob-bc]')].filter(i => i.checked).map(i => r.cenas[+i.dataset.vobBc]).filter(Boolean);
  const nov = r.ativos.filter(a => a.st === 'novo'), tot = nov.length + cs.length, t0 = Date.now(); VOB.bib = null; let n = 0;
  for (const a of nov) { vobBibBarra(`Gravando na biblioteca: ${n + 1} de ${tot}…`, n, tot); await BIB.poe({ id: uid(), nome: a.nome, aba: a.aba, t: t0 + n, data: a.data, w: a.w, h: a.h, desc: a.desc, col: VOB_BIB.col, tags: [] }); n++; }
  for (const c of cs) { vobBibBarra(`Gravando mapas: ${n + 1} de ${tot}…`, n, tot); vobGrava(c.st); n++; }
  closeModal(); toast(`Biblioteca do Owlbear: ${vobPl(nov.length, 'ativo', 'ativos')} e ${vobPl(cs.length, 'mapa', 'mapas')} importados`); };
/* botões: nos Ativos (topo) e no menu do mapa (ao lado de Importar) */
const VOB_BIB_BTN = '<label class="btn sm ghost vob-bibbtn">Importar biblioteca do Owlbear<input type="file" accept=".json,application/json" multiple data-file="vob-bib" hidden></label>';
fmExt.envolve('A.vt-bib', 'vtt-owlbear:bibAtivos', prox => async function () { const r = await prox.apply(this, arguments); const t = document.querySelector('#modal .vt-at-top'); if (t && !t.querySelector('[data-file="vob-bib"]')) t.insertAdjacentHTML('beforeend', VOB_BIB_BTN); return r; });
fmExt.envolve('A.vt-menu', 'vtt-owlbear:bibMenu', prox => function () { const r = prox.apply(this, arguments); const i = document.querySelector('#modal [data-file="vt-import"]'), l = i && i.closest('label'); if (l && !document.querySelector('#modal [data-file="vob-bib"]')) l.insertAdjacentHTML('afterend', VOB_BIB_BTN); return r; });

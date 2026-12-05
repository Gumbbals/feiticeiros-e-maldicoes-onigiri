/* vtt-nevoa2.js: rodada 7, Agente R7-C (névoa deslocada).
   Só estende por embrulho; nenhum data-act, data-vt, id ou função existente é renomeado. Prefixo das funções: nv2*.
   Névoa em cache deslocada: o vtPinta do vtt.js guarda a névoa em VT.off_fog com a chave VT.fogK
   ("x|y|z|W|H|d|opVer|nOps|cor|gm"). Quando só x/y mudaram, a imagem guardada é copiada deslocada (em pixel inteiro)
   para uma segunda tela, só as faixas descobertas são repintadas (fundo da névoa + operações que cruzam as faixas, com
   recorte) e a chave passa a ter o x/y de agora: o vtPinta original acha o cache válido e só cola a imagem.
   A imagem deslocada fica no máximo meio pixel fora do lugar (a posição real dela fica em NV2.img, e as faixas são
   pintadas nessa mesma posição, então não há costura); 160 ms sem mover, a névoa é refeita inteira e nítida.
   Zoom, operações, cor, tamanho da tela ou resolução diferentes: a chave não bate e o vtt.js refaz tudo.
   Luz: o mesmo deslocamento na tela menor da luz do vtt-polimento (VT.off_luzP), com uma chave própria que junta tudo o
   que a luz usa (tokens, objetos com luz, paredes, escuridão, quem é o mestre...). Sem nada disso mudar, a imagem é deslocada
   e o próprio vtt.js pinta a luz só nas faixas (recorte), com um deslocamento de meio pixel no setTransform para casar com
   a imagem. Ao fim do gesto (160 ms), a luz é sempre refeita inteira. NV2.luzOff = true desliga.
   Medido: só compensa com a tela da luz grande (computador fora de gesto: cerca de 30% a menos por quadro); com a tela da
   luz pequena (celular, ou durante gestos, quando o vtt-polimento já a reduz) o custo das cópias empata com o ganho,
   então abaixo de NV2.luzMinPx pixels a luz segue como antes. */

const NV2 = { off: false, luzOff: false, luzMinPx: 5e5, L: { k: '', img: null, t: 0, n: 0, tmp: null, ativo: false, dx: 0, dy: 0, w: 0, h: 0 }, buf: null, img: null, t: 0, n: 0, faixas: 0, opsPint: 0 };

/* a mesma chave do vtt.js (linha "névoa"), para conferir que só x/y mudaram */
function nv2Chave(x, y, z, W, H, d, st) { return [x, y, z, W, H, d, VT.opVer | 0, st.nevoa.ops.length, st.nevoa.cor, vtGM()].join('|'); }
function nv2Cor(st) { return vtGM() ? 'rgba(20,16,28,.5)' : (st.nevoa.cor || '#0b0a0e'); }

/* caixa de uma operação de névoa no mundo, com folga; null = não sabe (pinta sempre) */
function nv2Caixa(r) { if (!r) return null; const m = 2;
  if (r.f === 'circ') { const R = +r.raio; return [r.x, r.y, R].every(Number.isFinite) ? [r.x - R - m, r.y - R - m, r.x + R + m, r.y + R + m] : null; }
  if (r.f === 'poli' || r.f === 'pincel') { const p = r.p; if (!p || p.length < 2) return [0, 0, 0, 0]; const e = r.f === 'pincel' ? (r.w || 70) / 2 + m : m;
    let a = Infinity, b = Infinity, c = -Infinity, f = -Infinity; for (let i = 0; i + 1 < p.length; i += 2) { const x = p[i], y = p[i + 1]; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > f) f = y; }
    return Number.isFinite(a + b + c + f) ? [a - e, b - e, c + e, f + e] : null; }
  const { x, y, w, h } = r; if (![x, y, w, h].every(Number.isFinite)) return null; return [Math.min(x, x + w) - m, Math.min(y, y + h) - m, Math.max(x, x + w) + m, Math.max(y, y + h) + m]; }
const nv2Toca = (q, M) => M.some(f => q[0] < f[2] && f[0] < q[2] && q[1] < f[3] && f[1] < q[3]);

/* desloca a névoa guardada e repinta as faixas descobertas; devolve a chave nova ou null (o vtt.js refaz tudo) */
function nv2Prepara() { const cv = VT.cv, st = VT.st; if (NV2.off || !cv || !st || !st.nevoa || !st.nevoa.on || !VT.fogK || VT.fogOps !== st.nevoa.ops) return null;
  const o = VT.off_fog; if (!o || o.width !== cv.width || o.height !== cv.height) return null;
  const d = devicePixelRatio || 1, W = cv.width / d, H = cv.height / d, z = VT.view.z, f = VT.fogK.split('|', 2), ox = +f[0], oy = +f[1];
  if (!Number.isFinite(ox) || !Number.isFinite(oy) || VT.fogK !== nv2Chave(ox, oy, z, W, H, d, st)) return null;
  const vx = VT.view.x, vy = VT.view.y; if (ox === vx && oy === vy) return null;
  /* posição real da imagem guardada (pode estar até meio pixel fora de ox/oy por causa do arredondamento) */
  const im = NV2.img && NV2.img.k === VT.fogK ? NV2.img : { x: ox, y: oy }, zd = z * d, w = o.width, h = o.height;
  const rx = Math.round((im.x - vx) * zd), ry = Math.round((im.y - vy) * zd); if (Math.abs(rx) > w * 0.6 || Math.abs(ry) > h * 0.6) return null;
  const nx = im.x - rx / zd, ny = im.y - ry / zd;
  let n = NV2.buf; if (!n || n === o || n.width !== w || n.height !== h) n = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const b = n.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'copy'; b.drawImage(o, rx, ry); b.globalCompositeOperation = 'source-over';
  const F = [], ax = Math.abs(rx), ay = Math.abs(ry);
  if (rx > 0) F.push([0, 0, rx, h]); else if (rx < 0) F.push([w - ax, 0, ax, h]);
  if (ry > 0) F.push([0, 0, w, ry]); else if (ry < 0) F.push([0, h - ay, w, ay]);
  if (F.length) { const M = F.map(([x, y, fw, fh]) => [nx + x / zd, ny + y / zd, nx + (x + fw) / zd, ny + (y + fh) / zd]), cor = nv2Cor(st), sv = [VT.view.x, VT.view.y];
    b.save(); b.beginPath(); F.forEach(q => b.rect(...q)); b.clip(); b.clearRect(0, 0, w, h);
    /* vtFogForma usa vtTela (VT.view): pinta as faixas na mesma posição da imagem deslocada */
    VT.view.x = nx; VT.view.y = ny;
    try { b.setTransform(d, 0, 0, d, 0, 0); b.fillStyle = cor; b.fillRect(0, 0, W, H); let k = 0;
      for (const r of st.nevoa.ops) { const q = nv2Caixa(r); if (q && !nv2Toca(q, M)) continue; k++;
        if (r.m === 'r') { b.globalCompositeOperation = 'destination-out'; b.fillStyle = b.strokeStyle = '#000'; } else { b.globalCompositeOperation = 'source-over'; b.fillStyle = b.strokeStyle = cor; }
        vtFogForma(b, r, z); }
      NV2.opsPint += k; NV2.faixas++; }
    finally { VT.view.x = sv[0]; VT.view.y = sv[1]; b.globalCompositeOperation = 'source-over'; b.restore(); } }
  NV2.buf = o; VT.off_fog = n; const nk = nv2Chave(vx, vy, z, W, H, d, st); VT.fogK = nk; NV2.img = { x: nx, y: ny, k: nk }; NV2.n++;
  /* fim do gesto: se a imagem não está exatamente no lugar, refaz a névoa inteira e nítida */
  clearTimeout(NV2.t); if (Math.abs(nx - vx) * zd > 1e-3 || Math.abs(ny - vy) * zd > 1e-3) NV2.t = setTimeout(() => { if (NV2.img && VT.fogK === NV2.img.k) { VT.fogK = ''; NV2.img = null; vtDesenha(); } }, 160);
  return nk; }

/* ---------- luz deslocada ---------- */
/* tudo o que a pintura da luz no vtt.js usa, menos x/y da vista */
function nv2LuzChave(st, cv) { const o = VT.off_luzP, d = devicePixelRatio || 1; let s = [VT.view.z, cv.width, cv.height, d, o.width, o.height, st.luz.escuro, vtGM(), VT_ME, store.user ? store.user.id : '', st.grid.size, vtEsc(st)].join('|') + '#';
  for (const t of st.tokens) s += [t.id, t.x, t.y, t.visao, t.luz, t.dono, t.cone, t.rot, t.oculto, vtVisivel(t) ? 1 : 0].join(',') + ';';
  s += '#'; for (const o2 of st.props || []) if (+o2.luz > 0) s += [o2.x, o2.y, o2.luz, o2.oculto].join(',') + ';';
  s += '#'; for (const w of st.paredes || []) s += w.a.join(',') + (w.porta ? 'p' + (w.aberta ? 1 : 0) : '') + (w.janela ? 'j' : '') + ';';
  return s; }
/* o setTransform da tela da luz (já trocado pelo vtt-polimento para a escala menor) ganha o deslocamento de meio pixel */
function nv2LuzST(o) { const x = o.getContext('2d'); if (x.__nv2ST) return x; const st = x.setTransform, L = NV2.L; x.__nv2ST = st;
  const liga = () => L.ativo && o.width === L.w && o.height === L.h;
  x.setTransform = function (a, b, c, d, e, f) { if (typeof a !== 'number' || !liga()) return st.apply(this, arguments); return st.call(this, a, b, c, d, e + a * L.dx, f + d * L.dy); };
  /* a escuridão de fundo (fillRect/clearRect da tela inteira) é uniforme: com o deslocamento ela tem de cobrir até a borda */
  for (const nm of ['fillRect', 'clearRect']) { const f0 = x[nm]; x[nm] = function (a, b, w, h) { if (a === 0 && b === 0 && liga()) return f0.call(this, -4, -4, w + 8, h + 8); return f0.apply(this, arguments); }; }
  return x; }
function nv2LuzPrepara() { const cv = VT.cv, st = VT.st, L = NV2.L, o = VT.off_luzP; if (NV2.luzOff || !cv || !st || !st.luz || !st.luz.on || !o || !o.__polS || !L.k || !L.img || typeof polLuzEscala !== 'function') return null;
  if (o.width * o.height < NV2.luzMinPx) return null;
  if (o.__polW !== cv.width || o.__polH !== cv.height || o.width !== Math.max(1, Math.round(cv.width * polLuzEscala())) || o.height !== Math.max(1, Math.round(cv.height * polLuzEscala()))) return null;
  const vx = VT.view.x, vy = VT.view.y; if (L.img.vx === vx && L.img.vy === vy) return null; if (nv2LuzChave(st, cv) !== L.k) return null;
  const d = devicePixelRatio || 1, z = VT.view.z, q = o.__polS, zq = z * d * q, w = o.width, h = o.height, im = L.img;
  const rx = Math.round((im.x - vx) * zq), ry = Math.round((im.y - vy) * zq); if (Math.abs(rx) > w * 0.6 || Math.abs(ry) > h * 0.6) return null;
  const nx = im.x - rx / zq, ny = im.y - ry / zq;
  let t = L.tmp; if (!t || t.width !== w || t.height !== h) t = L.tmp = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const tc = t.getContext('2d'); tc.globalCompositeOperation = 'copy'; tc.drawImage(o, 0, 0);
  const oc = nv2LuzST(o); oc.save(); oc.resetTransform(); oc.globalAlpha = 1; oc.globalCompositeOperation = 'copy'; oc.drawImage(t, rx, ry); oc.globalCompositeOperation = 'source-over';
  const F = [], ax = Math.abs(rx), ay = Math.abs(ry);
  if (rx > 0) F.push([0, 0, rx, h]); else if (rx < 0) F.push([w - ax, 0, ax, h]);
  if (ry > 0) F.push([0, 0, w, ry]); else if (ry < 0) F.push([0, h - ay, w, ay]);
  oc.beginPath(); F.forEach(r => oc.rect(...r)); if (!F.length) oc.rect(0, 0, 0, 0); oc.clip();
  /* a luz é pintada em pixels de tela; deslocamento (em pixels do canvas, antes da escala menor) para casar com a imagem */
  Object.assign(L, { ativo: true, dx: (vx - nx) * z, dy: (vy - ny) * z, w, h }); L.n++;
  return { oc, nx, ny, vx, vy }; }
function nv2LuzDepois(P) { const L = NV2.L, st = VT.st, cv = VT.cv, o = VT.off_luzP; L.ativo = false; L.dx = L.dy = 0;
  if (P) try { P.oc.restore(); } catch (e) { fmLog('vtt-nevoa2.js:95', e); }
  if (!st || !cv || !st.luz || !st.luz.on || !o || !o.__polS || NV2.luzOff) { L.k = ''; L.img = null; return; }
  const resized = P && (o.width !== L.w || o.height !== L.h);
  L.k = nv2LuzChave(st, cv); L.img = P && !resized ? { x: P.nx, y: P.ny, vx: P.vx, vy: P.vy } : { x: VT.view.x, y: VT.view.y, vx: VT.view.x, vy: VT.view.y };
  if (P && !resized) { clearTimeout(L.t); L.t = setTimeout(() => { L.k = ''; L.img = null; vtDesenha(); }, 160); } }

fmExt.envolve('vtPinta', 'vtt-nevoa2:nv2Pinta', _nv2Pinta => function () { let nk = null, PL = null; try { nk = nv2Prepara(); } catch (e) { nk = null; VT.fogK = ''; NV2.img = null; }
  try { PL = nv2LuzPrepara(); } catch (e) { PL = null; NV2.L.ativo = false; NV2.L.k = ''; }
  const k0 = VT.fogK; let r; try { r = _nv2Pinta.apply(this, arguments); } finally { try { nv2LuzDepois(PL); } catch (e) { NV2.L.k = ''; NV2.L.img = null; } }
  /* o vtt.js refez a névoa (zoom, operação, tamanho da tela...): a imagem nova está exata */
  if (VT.fogK !== k0 || (!nk && NV2.img && NV2.img.k !== VT.fogK)) NV2.img = null;
  return r; });

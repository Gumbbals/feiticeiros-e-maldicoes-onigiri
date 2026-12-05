/* Editor de imagem integrado: recorte de retrato (3:4) e ícone (1:1), zoom, girar, espelhar.
   Serve para fichas de personagem (avatar + retrato), ameaças e campanhas. */
'use strict';
const IE = { img: null, ent: null, mode: 'ret', st: {}, drag: null };
const IE_OUT = { ret: [480, 640], ico: [256, 256] };
const IE_FR = { ret: [270, 360], ico: [300, 300] };
function ieInit(img) { IE.img = img; IE.st = { ret: { z: 1, x: 0, y: 0, r: 0, f: 1 }, ico: { z: 1, x: 0, y: -0.12, r: 0, f: 1 }, _icoTouched: false }; }
function ieBase(mode) { const s = IE.st[mode], [fw, fh] = IE_FR[mode]; const rot = s.r % 180 !== 0; const iw = rot ? IE.img.height : IE.img.width, ih = rot ? IE.img.width : IE.img.height; return Math.max(fw / iw, fh / ih); }
function ieDraw(ctx, mode, W, H, fw, fh, out) {
  const s = IE.st[mode], sc = ieBase(mode) * s.z * (out ? W / fw : 1);
  ctx.save(); ctx.translate(W / 2 + s.x * (out ? W : fw), H / 2 + s.y * (out ? H : fh)); ctx.rotate(s.r * Math.PI / 180); ctx.scale(s.f * sc, sc);
  ctx.drawImage(IE.img, -IE.img.width / 2, -IE.img.height / 2); ctx.restore();
}
function iePaint() {
  const cv = $('#ie-c'); if (!cv || !IE.img) return; const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, [fw, fh] = IE_FR[IE.mode];
  ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate((W - fw) / 2, (H - fh) / 2); ieDraw(ctx, IE.mode, fw, fh, fw, fh, false); ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,.62)'; const x0 = (W - fw) / 2, y0 = (H - fh) / 2;
  ctx.fillRect(0, 0, W, y0); ctx.fillRect(0, y0 + fh, W, H - y0 - fh); ctx.fillRect(0, y0, x0, fh); ctx.fillRect(x0 + fw, y0, W - x0 - fw, fh);
  ctx.strokeStyle = '#8b5cf6'; ctx.lineWidth = 2; if (IE.mode === 'ico') { ctx.beginPath(); ctx.arc(W / 2, H / 2, fw / 2, 0, Math.PI * 2); ctx.stroke(); } ctx.strokeRect(x0, y0, fw, fh);
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x0 + fw * i / 3, y0); ctx.lineTo(x0 + fw * i / 3, y0 + fh); ctx.moveTo(x0, y0 + fh * i / 3); ctx.lineTo(x0 + fw, y0 + fh * i / 3); ctx.stroke(); }
  ['ret', 'ico'].forEach(m => { const p = $('#ie-p-' + m); if (!p) return; const [w, h] = IE_OUT[m]; p.width = w / 2; p.height = h / 2; const c2 = p.getContext('2d'); c2.fillStyle = '#111'; c2.fillRect(0, 0, p.width, p.height); ieDraw(c2, m, p.width, p.height, IE_FR[m][0], IE_FR[m][1], true); });
  const z = $('#ie-z'); if (z) z.value = IE.st[IE.mode].z;
  $$('[data-act="ie-mode"]').forEach(b => b.classList.toggle('on', b.dataset.m === IE.mode));
}
function ieExport(mode) { const [w, h] = IE_OUT[mode], cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d'); ctx.fillStyle = '#111'; ctx.fillRect(0, 0, w, h); ieDraw(ctx, mode, w, h, IE_FR[mode][0], IE_FR[mode][1], true); const webp = cv.toDataURL('image/webp', .84); return webp.startsWith('data:image/webp') ? webp : cv.toDataURL('image/jpeg', .86); }
function ieOpen(e) {
  IE.ent = e.id; IE.mode = e.kind === 'char' ? 'ret' : 'ico';
  modal(`<h3>Imagem de ${esc(e.nome || 'sem nome')}</h3><div class="ie">
    <div class="ie-main"><canvas id="ie-c" width="420" height="440" aria-label="Arraste para posicionar a imagem"></canvas>
      <div class="ie-tools"><div class="seg"><button data-act="ie-mode" data-m="ret">Retrato 3:4</button><button data-act="ie-mode" data-m="ico">Ícone</button></div>
      <label class="ie-z"><span>Zoom</span><input id="ie-z" type="range" min="1" max="5" step="0.01" value="1" aria-label="Zoom"></label>
      <div class="row wrap"><button class="btn ghost sm" data-act="ie-rot">Girar 90°</button><button class="btn ghost sm" data-act="ie-flip">Espelhar</button><button class="btn ghost sm" data-act="ie-reset">Centralizar</button></div></div></div>
    <aside class="ie-side"><p class="muted sm">Arraste a imagem e use o zoom (ou a roda do mouse). O retrato vai no centro da ficha; o ícone aparece nas listas, na Mesa e na Campanha.</p>
      <div class="ie-prevs"><figure><canvas id="ie-p-ret"></canvas><figcaption>Retrato</figcaption></figure><figure><canvas id="ie-p-ico" class="round"></canvas><figcaption>Ícone</figcaption></figure></div>
      <label class="btn ghost sm">Trocar imagem<input type="file" accept="image/*" data-file="ie-src" hidden></label>${e.kind === 'char' ? '<button class="btn ghost sm" data-act="ava-chibi">Usar um retrato pronto</button>' : ''}
      <div class="row wrap"><button class="btn" data-act="ie-save">Salvar imagem</button>${e.avatar || e.img ? '<button class="btn ghost sm danger" data-act="ie-del">Remover imagem</button>' : ''}</div></aside></div>`, 'wide ie-modal');
  iePaint(); ieBind();
}
function ieBind() {
  const cv = $('#ie-c'); if (!cv) return;
  const pt = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', ev => { cv.setPointerCapture(ev.pointerId); IE.drag = { p: pt(ev), s: { ...IE.st[IE.mode] } }; });
  cv.addEventListener('pointermove', ev => { if (!IE.drag) return; const [x, y] = pt(ev), [fw, fh] = IE_FR[IE.mode]; const s = IE.st[IE.mode]; s.x = IE.drag.s.x + (x - IE.drag.p[0]) / fw; s.y = IE.drag.s.y + (y - IE.drag.p[1]) / fh; if (IE.mode === 'ret') IE.st._retTouched = true; else IE.st._icoTouched = true; iePaint(); });
  cv.addEventListener('pointerup', () => IE.drag = null); cv.addEventListener('pointercancel', () => IE.drag = null);
  cv.addEventListener('wheel', ev => { ev.preventDefault(); const s = IE.st[IE.mode]; s.z = clamp(s.z * (ev.deltaY < 0 ? 1.06 : 0.94), 1, 5); iePaint(); }, { passive: false });
  $('#ie-z').addEventListener('input', ev => { IE.st[IE.mode].z = +ev.target.value; iePaint(); });
}
function ieLoad(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function ieFromFile(file) { const u = URL.createObjectURL(file); try { const big = await ieLoad(u); const m = Math.min(1, 1600 / Math.max(big.width, big.height)); const c = document.createElement('canvas'); c.width = Math.round(big.width * m); c.height = Math.round(big.height * m); c.getContext('2d').drawImage(big, 0, 0, c.width, c.height); return await ieLoad(c.toDataURL('image/jpeg', .92)); } finally { URL.revokeObjectURL(u); } }
A['img-edit'] = async el => { const e = ent(el.dataset.id || S.cur); if (!e) return; const src = e.retrato || e.img || (e.avatar ? avaSrc(e.avatar) : '');
  if (!src) { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.onchange = async () => { if (!inp.files[0]) return; try { ieInit(await ieFromFile(inp.files[0])); ieOpen(e); } catch (er) { toast('Não foi possível ler a imagem.'); } }; inp.click(); return; }
  try { ieInit(await ieLoad(src)); ieOpen(e); } catch (er) { toast('Não foi possível abrir a imagem atual. Escolha outra.'); } };
A['file:ie-src'] = async files => { const f0 = files[0]; try { ieInit(await ieFromFile(f0)); iePaint(); } catch (e) { toast('Não foi possível ler a imagem.'); } };
A['file:avatar'] = async files => { const e = curEnt(), f0 = files[0]; try { ieInit(await ieFromFile(f0)); ieOpen(e); } catch (er) { toast('Não foi possível ler a imagem.'); } };
A['ie-mode'] = el => { IE.mode = el.dataset.m; iePaint(); };
A['ie-rot'] = () => { const s = IE.st[IE.mode]; s.r = (s.r + 90) % 360; iePaint(); };
A['ie-flip'] = () => { const s = IE.st[IE.mode]; s.f = -s.f; iePaint(); };
A['ie-reset'] = () => { IE.st[IE.mode] = { z: 1, x: 0, y: 0, r: IE.st[IE.mode].r, f: IE.st[IE.mode].f }; iePaint(); };
A['ie-save'] = () => { const e = ent(IE.ent); if (!e || !IE.img) return; const ico = ieExport('ico');
  if (e.kind === 'char') { e.retrato = ieExport('ret'); e.avatar = ico; } else e.img = ico;
  save(e); closeModal(); render(); toast('Imagem salva'); };
A['ie-del'] = () => { const e = ent(IE.ent); delete e.retrato; delete e.img; e.avatar = ''; save(e); closeModal(); render(); };
/* retrato pronto também passa pelo editor */
A['ava-set'] = async el => { const e = curEnt(); try { ieInit(await ieLoad(`img/bust-${el.dataset.k}-320.webp`)); ieOpen(e); } catch (er) { e.avatar = `img/bust-${el.dataset.k}-320.webp`; delete e.retrato; save(e); closeModal(); render(); } };

/* onde a imagem aparece */
const entImg = (e, cls) => { const src = e.kind === 'char' ? (e.avatar ? avaSrc(e.avatar) : '') : e.img; return src ? `<img class="${cls || 'ava'}" src="${safeImg(src)}" alt="">` : ''; };
fmExt.depois('decorate', 'imgedit:decIE', function (base) { const e = curEnt();
  if (base === 'ficha' && e && e.kind === 'char') {
    const por = $('.fp-por'); if (por) por.innerHTML = `<button class="fp-img" data-act="img-edit" data-id="${e.id}" title="Editar imagem" aria-label="Editar imagem do personagem">${e.retrato ? `<img src="${safeImg(e.retrato)}" alt="">` : avatar(e)}<span>${e.retrato || e.avatar ? 'Editar imagem' : 'Adicionar imagem'}</span></button>`;
    const ch = $('[data-act="ava-chibi"]'); if (ch && !$('.ie-open-btn')) ch.insertAdjacentHTML('beforebegin', `<button class="btn ghost sm ie-open-btn" data-act="img-edit" data-id="${e.id}">${e.avatar ? 'Recortar e ajustar' : 'Adicionar e recortar'}</button>`);
    const sh = $('.sh-head > .ava, .sh-head > img.ava'); if (sh) sh.outerHTML = `<button class="ava-btn" data-act="img-edit" data-id="${e.id}" aria-label="Editar imagem">${avatar(e)}</button>`;
  }
  if (base === 'ameaca' && e && e.kind === 'threat' && !$('.th-img')) {
    const pg = $('#app .page'); if (pg) { const d = document.createElement('div'); d.className = 'th-img'; d.innerHTML = `<button class="th-imgb" data-act="img-edit" data-id="${e.id}" aria-label="Imagem da ameaça">${e.img ? `<img src="${safeImg(e.img)}" alt="">` : '<span aria-hidden="true">呪</span>'}</button><div><b>${esc(e.nome || 'Ameaça sem nome')}</b><button class="btn ghost sm" data-act="img-edit" data-id="${e.id}">${e.img ? 'Editar imagem' : 'Adicionar imagem'}</button></div>`; const first = pg.querySelector('.sh-note'), wm = pg.querySelector('.wiz-main'); wm ? wm.prepend(d) : first ? first.after(d) : pg.prepend(d); }
  }
  if (base === 'campanha' && e && e.kind === 'campaign') { const k = $('.cp-k'); if (k) k.outerHTML = `<button class="cp-imgb" data-act="img-edit" data-id="${e.id}" aria-label="Imagem da campanha">${e.img ? `<img src="${safeImg(e.img)}" alt="">` : '<span aria-hidden="true">卓</span>'}</button>`; }
  if (base === 'campanha' && !campId()) $$('.card-main[href^="#campanha-"]').forEach(a => { const c = ent(a.getAttribute('href').slice(10)); if (c && c.img) { const ph = a.querySelector('.ava.ph'); if (ph) ph.outerHTML = `<img class="ava" src="${safeImg(c.img)}" alt="">`; } });
  /* F8: retrato de outro site já nasce como o pacote-jjk o deixaria (preguiçoso e sem referrer); antes nascia uma imagem comum,
     que começava a baixar na hora, e logo era trocada pelo pjImgs (165 downloads e 165 trocas por render) */
  const thImg = u => { const s = safeImg(u), cru = String(u ?? '').trim(); return s && typeof pjImgTag === 'function' && pjImgExterna(cru) ? pjImgTag(cru, 'ava') : `<img class="ava" src="${s}" alt="">`; };
  if (base === 'grimorio') $$('.card-main[href^="#ameaca-"], a[href^="#ameaca-"]').forEach(a => { const t = ent(a.getAttribute('href').slice(8)); if (t && t.img && !a.querySelector('img.ava')) { const ph = a.querySelector('.ava.ph'); if (ph) ph.outerHTML = thImg(t.img); else a.insertAdjacentHTML('afterbegin', thImg(t.img)); } }); });

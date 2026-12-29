#!/usr/bin/env node
/* Desenha as imagens de prévia (public/previa/*.jpg) com o relógio e os prints reais do site, e põe as rotas no firebase.json. */
import fs from 'node:fs'; import { chromium } from '@playwright/test'; import { PREVIAS, rewrites } from './previas.mjs'; import { desenho } from '../src/site/relogio.js';
const b64 = (f, t) => `data:${t};base64,${fs.readFileSync(f).toString('base64')}`, css = fs.readFileSync('src/site/app.css', 'utf8').replace(/url\(\/fonts\/([^)]+)\)/g, (_, f) => `url(${b64('public/fonts/' + f, 'font/woff2')})`).replace(/url\(\/img2[^)]*\)/g, 'none');
const e = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const pagina = p => `<!doctype html><style>${css}</style><style>*{animation-play-state:paused!important;animation-delay:0s!important}
body{width:1200px;height:630px;overflow:hidden;display:block;position:relative;background:radial-gradient(900px 640px at 82% 48%,#4a1013 0,#1c0c0d 46%,#0b0a0a 78%)}
body::after{content:"";position:absolute;inset:18px;border:1px solid #b0a6a155;outline:1px solid #8b1a1e88;outline-offset:5px}
.rel svg{width:100%}.rel .vo{animation:none!important}.rel{position:absolute;display:block;padding:0;min-height:0;animation:none!important}
.so .rel{width:620px;right:-84px;top:5px}.com .rel{width:520px;right:-40px;top:-110px}
.pr_{position:absolute;right:58px;bottom:58px;width:566px;height:366px;object-fit:cover;object-position:0 0;background:#0b0a0a;border:1px solid #b0a6a1;box-shadow:0 26px 60px #000d,0 0 0 6px #0b0a0a;display:block}
.tx_{position:absolute;left:66px;top:0;bottom:0;width:${p.im ? 500 : 560}px;display:flex;flex-direction:column;justify-content:center}
.mk{font:700 27px Titulo,serif;color:var(--lua);margin:0 0 26px}.mk b{color:var(--sgc)}h1{font-size:${p.im ? 54 : 62}px;line-height:1.06;text-wrap:initial;white-space:nowrap}.tx_ p.s{font:500 26px/1.4 Texto,sans-serif;color:#d8d0cb;margin:24px 0 0}.tx_ i{display:block;width:96px;height:4px;background:var(--sg2);margin-top:30px}</style>
<body class="${p.im ? 'com' : 'so'}"><div class="rel">${desenho()}</div>${p.im ? `<div class="pr_" style="background:url(${b64(`public/telas/${p.im}.webp`, 'image/webp')}) ${p.pos ?? '0 0'}/${p.zoom ?? 860}px auto"></div>` : ''}<div class="tx_"><p class="mk">Feiticeiros <b>&amp;</b> Maldições</p><h1>${p.h.map(e).join('<br>')}</h1><p class="s">${e(p.s)}</p><i></i></div></body>`;
fs.mkdirSync('public/previa', { recursive: true }); const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined }), pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const p of PREVIAS) { await pg.setContent(pagina(p)); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(150); await pg.screenshot({ path: `public/previa/${p.k}.jpg`, type: 'jpeg', quality: 86 }); }
await b.close(); const F = JSON.parse(fs.readFileSync('firebase.json', 'utf8')); F.hosting.rewrites = rewrites(); fs.writeFileSync('firebase.json', JSON.stringify(F, null, 2) + '\n');
console.log(`${PREVIAS.length} prévias desenhadas e ${F.hosting.rewrites.length} rotas no firebase.json`);

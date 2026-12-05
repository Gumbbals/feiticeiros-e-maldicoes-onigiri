/* Onda 5: Livro de Regras e Grimório oficiais (Google Drive) com ícone em todo o site, nos documentos e na ficha */
'use strict';
const LIVROS = {
  LR: { n: 'Livro de Regras 2.5.2', curto: 'Livro de Regras', url: 'https://drive.google.com/file/d/1J4IoDFZcQtEVj-6tMgaVAR0EGsZhHvct/view' },
  GM: { n: 'Grimório das Maldições 2.5.2', curto: 'Grimório', url: 'https://drive.google.com/file/d/1Hk-xyEjtRU1Zmi9strlvRfgRDc26m2r7/view' },
};
const ICO_LIVRO = fi('livro', 'ico-livro');
const ICO_GRIM = fi('compendio', 'ico-livro');
const livroLink = (k, cls = 'btn ghost sm') => `<a class="${cls} livro-lnk" style="display:inline-flex;align-items:center;gap:6px;text-decoration:none" href="${LIVROS[k].url}" target="_blank" rel="noopener noreferrer" title="Abrir o ${LIVROS[k].n} no Google Drive">${k === 'LR' ? ICO_LIVRO : ICO_GRIM}<span>${LIVROS[k].curto}</span></a>`;
const livrosBloco = () => `<div class="livros-of"><b>Livros oficiais</b>${livroLink('LR', 'livro-card')}${livroLink('GM', 'livro-card')}</div>`;


/* "Abrir no livro": o PDF da biblioteca (com a página) quando existir; o livro no Drive sempre */
/* F9: o link do livro entra pelas seções do libBtn (docs.js), sem replace no HTML */
fmExt.secao('lib-btn-fim', 'wave5:livro', e => livroLink(e.b));
fmExt.secao('lib-btn-vazio', 'wave5:livro', e => `<div class="row">${livroLink(e.b)}<span class="muted sm">p.${esc(String(e.p))}</span></div>`);

/* aba Documentos da ficha (e do passo Documentos da criação): o livro sempre no topo */
const _docsSumW5 = docsSummary;
docsSummary = function (e) { return livrosBloco() + _docsSumW5(e); };

/* gaveta de documentos: os livros oficiais acima da lista */
const _dwW5 = paintDrawer;
paintDrawer = function () { _dwW5.apply(this, arguments); const st = DR(); if (!st || st.doc) return; const b = $('#drawer .dw-b'); if (b && !b.querySelector('.livros-of')) b.insertAdjacentHTML('afterbegin', livrosBloco()); };

/* citações de página (LR p.X, Livro de Regras p.X, Grimório p.X) abrem o livro */
document.addEventListener('click', ev => { const s = ev.target.closest && ev.target.closest('.src'); if (!s || ev.target.closest('a,button')) return; const t = s.textContent;
  const k = /Grim[óo]rio|\bGM\b/.test(t) ? 'GM' : /\bLR\b|Livro de Regras/.test(t) ? 'LR' : null; if (!k) return; window.open(LIVROS[k].url, '_blank', 'noopener,noreferrer'); });

fmExt.depois('decorate', 'wave5:decW5', function (base) { if (modOff('wave5')) return; const e = curEnt();
  /* ícone fixo no topo do site */
  const nav = $('#nav'); if (nav && !$('.top-livros')) nav.insertAdjacentHTML('afterend', `<div class="top-livros">${livroLink('LR', 'ico-btn')}${livroLink('GM', 'ico-btn')}</div>`);
  /* ficha do personagem: ícone do Livro de Regras sempre visível nos botões da ficha */
  if (base === 'ficha' && e && e.kind === 'char') { const a = $('.fp-acts'); if (a && !a.querySelector('.livro-lnk')) a.insertAdjacentHTML('afterbegin', livroLink('LR')); }
  if ((base === 'ameaca' || base === 'invocacao') && e) { const r = $('#app .page .row'); if (r && !r.querySelector('.livro-lnk')) r.insertAdjacentHTML('beforeend', livroLink(base === 'ameaca' ? 'GM' : 'LR')); }
  if ((base === 'arquivo' || base === 'compendio') && !$('#app .livros-of')) { const h = base === 'arquivo' ? [...$$('#app h2')].find(x => /Mecânicas Extras/.test(x.textContent)) : $('#app h1'); if (h) h.insertAdjacentHTML(base === 'arquivo' ? 'beforebegin' : 'afterend', livrosBloco()); }
  $$('#app .src').forEach(s => { if (/\bLR\b|Livro de Regras|Grim[óo]rio|\bGM\b/.test(s.textContent)) { s.classList.add('src-lnk'); s.title = 'Abrir o livro'; } }); });

/* bandeja de rolagens: fecha ao tocar fora dela e ao trocar de página, para não cobrir botões */
document.addEventListener('pointerdown', ev => { if (!S.ui.tray) return; const t = $('#tray'); if (t && !t.contains(ev.target)) { S.ui.tray = false; paintTray(); } }, true);
window.addEventListener('hashchange', () => { if (S.ui.tray) { S.ui.tray = false; paintTray(); } });
/* depois de uma rolagem, a bandeja fecha sozinha em alguns segundos se ninguém estiver usando */
let trayT; const _ptW5 = paintTray;
paintTray = function (open) { _ptW5.apply(this, arguments); if (!open) return; clearTimeout(trayT); const tick = () => { const t = $('#tray'); if (!S.ui.tray || !t) return; if (t.matches(':hover') || t.contains(document.activeElement)) { trayT = setTimeout(tick, 2500); return; } S.ui.tray = false; _ptW5(); }; trayT = setTimeout(tick, 6000); };

/* ---------- conta: Google sempre disponível; Discord quando configurado ---------- */
const ICO_G = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.8h3.5c2.1-1.9 3.3-4.8 3.3-8.1z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.2-2.7l-3.5-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.2a11 11 0 0 0 0 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>';
const ICO_D = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18 18 0 0 0-5.6 0L8.6 3a19.5 19.5 0 0 0-4.9 1.5C.6 9 0 13.6.3 18.1a19.8 19.8 0 0 0 6 3l1.3-2a12.8 12.8 0 0 1-2-1l.5-.4a14 14 0 0 0 11.8 0l.5.4c-.6.4-1.3.7-2 1l1.3 2a19.7 19.7 0 0 0 6-3c.5-5.2-.8-9.8-3.4-13.7zM8.5 15.3c-1.2 0-2.1-1-2.1-2.3s.9-2.3 2.1-2.3 2.1 1 2.1 2.3-.9 2.3-2.1 2.3zm7 0c-1.2 0-2.1-1-2.1-2.3s.9-2.3 2.1-2.3 2.1 1 2.1 2.3-1 2.3-2.1 2.3z"/></svg>';
const discordCfg = () => (window.SANTUARIO_CONFIG || {}).discordClientId;
const provBtns = acao => `<div class="prov-btns"><button class="btn prov prov-g" data-act="login" data-p="google">${ICO_G}<span>${acao} com Google</span></button>${discordCfg() ? `<button class="btn prov prov-d" data-act="login-discord">${ICO_D}<span>${acao} com Discord</span></button>` : ''}</div><p class="ou"><span>ou com e-mail e senha</span></p>`;
const _acctW5 = A.acct;
A.acct = () => { _acctW5(); if (store.user || !store.fb) return; const box = $('#modal .modal-box'); if (!box) return;
  box.querySelectorAll('[data-act="login"][data-p="google"]').forEach(b => b.remove());
  const f = box.querySelector('form[data-form="fbmail"]'); if (f) f.insertAdjacentHTML('beforebegin', provBtns('Entrar'));
  const p = box.querySelector('p'); if (p) p.insertAdjacentHTML('afterend', '<p class="muted sm">Entrar com Google cria a conta na hora, sem senha.</p>'); };

/* Discord: o Firebase não tem Discord nativo. O site troca o código do Discord por um token na função "discordAuth" (pasta functions/) */
A['login-discord'] = () => { const id = discordCfg(); if (!id) return; const st = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('fm:dstate', st); } catch (e) { fmLog('wave5.js:57', e); }
  const back = location.origin + '/'; location.href = `https://discord.com/oauth2/authorize?client_id=${encodeURIComponent(id)}&response_type=code&scope=identify&prompt=none&redirect_uri=${encodeURIComponent(back)}&state=${st}`; };
(async () => { const q = new URLSearchParams(location.search); const code = q.get('code'), st = q.get('state'); if (!code || !st || !discordCfg()) return;
  let ok = false; try { ok = sessionStorage.getItem('fm:dstate') === st; sessionStorage.removeItem('fm:dstate'); } catch (e) { fmLog('wave5.js:60', e); } history.replaceState(null, '', location.pathname + location.hash); if (!ok) return;
  try { const r = await fetch('/api/discord', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, redirect: location.origin + '/' }) }); const j = await r.json(); if (!j.token) throw new Error(j.error || 'sem token');
    const wait = () => store.fb ? Promise.resolve() : new Promise(res => setTimeout(() => res(wait()), 300)); await wait(); await store.fb.auth.signInWithCustomToken(j.token); }
  catch (e) { toast('Não foi possível entrar com o Discord: ' + (e.message || e)); } })();

/* vtt-meu.js: Agente M (meu token no mapa).
   Só estende por embrulho; nenhum data-act, data-vt, id ou função existente é renomeado. Prefixo das funções: meu*.
   1. Bandeja Personagens: seção "Meus personagens" no topo (fichas de personagem deste aparelho, com retrato).
      Tocar ou arrastar cria o token ligado à ficha (ref, r, PV, PE, Defesa, RD, retrato); na mesa ao vivo o token
      fica marcado como do jogador (dono). Se a ficha já tem token na cena, a câmera vai até ele e o escolhe.
   2. Cartão do token próprio: botões "Ficha" (abre a ficha num painel por cima do mapa, sem trocar de rota) e
      "Combos" (lista e rola pelos combos da ficha, se o ficha-combos.js estiver carregado).
   3. PV e PE: o que muda no token vai para a ficha deste aparelho; o que muda na ficha vai para o token ao fechar o painel.
   4. Estado vazio: "Arraste seu personagem para o mapa" enquanto a pessoa não tem token na cena. */
'use strict';
const MEU = { fp: null, cmb: false, cmbRes: null, visto: new Map(), vazioK: '', fechaTray: false };

/* ---------- estilos ---------- */
(function () { if (document.getElementById('meu-css')) return; const s = document.createElement('style'); s.id = 'meu-css'; s.textContent = `
.meu-sec{border-bottom:1px solid var(--ds-mesa-borda)}
.meu-sec-h{display:flex;align-items:baseline;flex-wrap:wrap;gap:.2rem .6rem;padding:.5rem .7rem 0}
.meu-sec-h h4{margin:0;font:700 .85rem var(--guia-fonte,system-ui,sans-serif);color:var(--ds-mesa-tx)}
.meu-sec-h p{margin:0;font:500 .78rem var(--guia-fonte,system-ui,sans-serif);color:var(--ds-mesa-tx2)}
.meu-sec-h a{color:var(--ds-mesa-aviso)}
.vt-trayi.meu-it{position:relative}
.vt-trayi.meu-it .meu-nomapa{position:absolute;top:4px;left:50%;transform:translateX(-50%);padding:0 .4rem;border-radius:999px;background:var(--ds-mesa-ok-fundo);color:var(--ds-mesa-branco);font:700 .66rem/1.5 system-ui,sans-serif;white-space:nowrap}
.vt-trayi.meu-it.meu-no{border-color:var(--ds-mesa-cura)}
.vt-trayl.meu-outros-l::before{content:attr(data-rot);flex:none;align-self:center;writing-mode:vertical-rl;transform:rotate(180deg);font:600 .68rem system-ui,sans-serif;color:var(--ds-mesa-tx2)}
.meu-acoes{display:flex;flex-wrap:wrap;gap:.4rem;margin:.4rem 0}
.meu-acoes .btn{min-height:36px}
.meu-acoes .btn[aria-expanded=true]{box-shadow:inset 0 -3px 0 var(--ds-mesa-aviso)}
.meu-cmbl{display:flex;flex-direction:column;gap:.35rem;margin:.2rem 0 .5rem;padding:.5rem;border:1px solid var(--ds-mesa-borda);border-radius:10px}
.meu-cmbl p{margin:0;font-size:.82rem}
.meu-cmbl .chip{display:flex;width:100%;align-items:center;justify-content:space-between;gap:.6rem;text-align:left;min-height:36px}
.meu-cmbl .chip i{font-style:normal;color:inherit;opacity:1}
.meu-cmbres{font-size:.82rem;color:var(--ds-mesa-aviso)}
.meu-vazio{position:absolute;left:10px;top:10px;z-index:4;max-width:min(330px,calc(100% - 96px));padding:.65rem .75rem;border:1px solid var(--ds-mesa-borda);border-radius:12px;background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);box-shadow:0 8px 24px color-mix(in srgb,var(--ds-mesa-preto) 45%,transparent);font:500 .85rem/1.4 var(--guia-fonte,system-ui,sans-serif)}
.meu-vazio p{margin:0 1.8rem .45rem 0}.meu-vazio .meu-vazio-t{font-weight:700;font-size:.95rem;margin-bottom:.2rem}
.meu-vazio .meu-vazio-x{position:absolute;top:4px;right:4px;width:36px;height:36px;border:0;border-radius:8px;background:transparent;color:inherit;font-size:1.2rem;cursor:pointer}
.meu-vazio .meu-vazio-x:hover{background:color-mix(in srgb,var(--ds-mesa-branco) 8%,transparent)}
.meu-vazio button:focus-visible,.meu-acoes button:focus-visible,.meu-cmbl button:focus-visible,.meu-fp-h button:focus-visible{outline:2px solid var(--ds-mesa-aviso);outline-offset:2px}
.meu-fp{position:fixed;inset:0;z-index:70;display:flex;justify-content:flex-end;background:color-mix(in srgb,var(--ds-mesa-preto) 45%,transparent)}
.meu-fp-box{position:relative;display:flex;flex-direction:column;width:min(820px,calc(100% - 64px));height:100%;background:var(--bg);color:var(--tx);border-left:4px solid var(--acc);box-shadow:-10px 0 30px color-mix(in srgb,var(--ds-mesa-preto) 40%,transparent)}
.meu-fp-h{display:flex;align-items:center;gap:.6rem;padding:.5rem .8rem;border-bottom:1px solid var(--line2);background:var(--card)}
.meu-fp-h h2{flex:1;min-width:0;margin:0;padding:0;border:0;text-transform:none;letter-spacing:0;font-size:1.1rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.meu-fp-h .btn{min-height:44px;flex:none}
.meu-fp-c{flex:1;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.meu-fp-c .page{margin:0 auto;padding-bottom:6rem}
body.meu-fp-on #rbar,.meu-fp .vt-abrirmapa,.meu-fp [data-act=foco],.meu-fp .pg-art{display:none!important}
body.meu-fp-on #fed-bar{z-index:75}
@media (max-width:760px){.meu-fp-box{width:100%;border-left:0}.meu-fp-h{padding:.4rem .5rem;padding-top:calc(.4rem + env(safe-area-inset-top))}
  .meu-acoes .btn,.meu-cmbl .chip{min-height:44px}.meu-vazio{left:8px;right:72px;max-width:none}.meu-vazio .btn{min-height:44px}.meu-vazio .meu-vazio-x{width:44px;height:44px;top:0;right:0}}
@media (prefers-reduced-motion:reduce){.meu-fp,.meu-fp-box{transition:none}}`; document.head.appendChild(s); })();

/* ---------- quem é de quem ---------- */
const meuCel = () => matchMedia('(max-width:760px)').matches;
const meuToque = () => matchMedia('(hover:none)').matches;
function meuEu() { return store.user && store.user.id ? store.user.id : VT_ME; }
function meuDono(t) { return !!t && !!t.dono && (t.dono === VT_ME || !!(store.user && t.dono === store.user.id)); }
/* ficha de personagem deste aparelho ligada ao token (cópias de ficha compartilhada não contam) */
function meuFichaDe(t) { if (!t || !t.ref || isSh(t.ref)) return null; const e = ent(t.ref); return e && e.kind === 'char' ? e : null; }
/* tokens "do usuário": marcados como dele na mesa ao vivo, ou ligados a uma ficha de personagem deste aparelho */
function meuTokens() { const st = VT.st; if (!st) return []; return (st.tokens || []).filter(t => meuDono(t) || (!!meuFichaDe(t) && (!VT.sid || vtGM() || !t.dono))); }
function meuTokDaFicha(id) { const st = VT.st; if (!st) return null; const gm = vtGM(); return (st.tokens || []).find(t => t.ref === id && (gm || vtVisivel(t))) || null; }

/* ---------- 1. bandeja: "Meus personagens" ---------- */
function meuTray() { const tr = document.getElementById('vt-tray'); if (!tr || VT.tray !== 'personagens' || tr.querySelector('.meu-sec')) return;
  const L = tr.querySelector('.vt-trayl'), chars = list('char'), ids = new Set(chars.map(e => e.id)), algum = meuTokens().length > 0;
  const its = L ? [...L.querySelectorAll('.vt-trayi[data-kind=ficha]')].filter(b => ids.has(b.dataset.id)) : [];
  const dica = chars.length ? (algum ? (meuToque() ? 'Toque num personagem que já está no mapa para encontrá-lo.' : 'Clique num personagem que já está no mapa para encontrá-lo.') : `Arraste seu personagem para o mapa${meuToque() ? ' (ou toque para pôr no centro)' : ' (ou clique para pôr no centro)'}.`) : '';
  const sec = document.createElement('div'); sec.className = 'meu-sec'; sec.setAttribute('role', 'group'); sec.setAttribute('aria-labelledby', 'meu-sec-t');
  sec.innerHTML = `<div class="meu-sec-h"><h4 id="meu-sec-t">Meus personagens</h4>${chars.length ? `<p>${esc(dica)}</p>` : '<p>Nenhum personagem neste aparelho. <a href="#feiticeiros">Criar em Feiticeiros</a></p>'}</div>${its.length ? '<div class="vt-trayl meu-l"></div>' : ''}`;
  const ml = sec.querySelector('.meu-l');
  its.forEach(b => { const t = meuTokDaFicha(b.dataset.id), nome = (b.title || '').trim(); b.classList.add('meu-it');
    if (t) { b.classList.add('meu-no'); b.insertAdjacentHTML('beforeend', '<span class="meu-nomapa" aria-hidden="true">No mapa</span>'); b.removeAttribute('aria-label'); b.insertAdjacentHTML('beforeend', `<span class="sr-only meu-sr">, já no mapa: mostrar o token</span>`); b.title = `${nome}: já está no mapa (mostrar)`; }
    else { b.removeAttribute('aria-label'); b.insertAdjacentHTML('beforeend', '<span class="sr-only meu-sr">: pôr no mapa</span>'); }
    ml.appendChild(b); });
  tr.querySelector('header').after(sec);
  /* o que sobrou na lista de baixo (ameaças, invocações, imagens); se nada sobrou, a lista some */
  if (L && its.length) { if (!L.querySelector('.vt-trayi') && !L.querySelector('p')) L.remove(); else if (L.querySelector('.vt-trayi')) { L.classList.add('meu-outros-l'); L.dataset.rot = 'Outros'; L.setAttribute('aria-label', 'Ameaças, invocações e imagens'); L.setAttribute('role', 'group'); } } }
const _meuAbreTray = vtAbreTray; vtAbreTray = async function (k) {
  if (MEU.fechaTray) { MEU.fechaTray = false; if (VT.tray) vtFechaTray(); return; }
  if (k === 'personagens' && meuCel()) { const sd = document.getElementById('vt-side'); if (sd) sd.classList.remove('on'); } /* celular: a folha do cartão não cobre a bandeja */
  const r = await _meuAbreTray.apply(this, arguments); try { meuTray(); meuVazioChk(true); } catch (e) { fmLog('vtt-meu.js:79', e); } return r; };
const _meuFechaTray = vtFechaTray; vtFechaTray = function () { const r = _meuFechaTray.apply(this, arguments); setTimeout(() => meuVazioChk(true), 0); return r; };

/* retrato grande demais para o token (data: com mais de 90 mil caracteres): reduz para 160 px */
function meuMiniatura(url) { return new Promise(res => { const i = new Image(); i.onload = () => { try { const q = 160, k = Math.min(1, q / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * k)); c.height = Math.max(1, Math.round(i.height * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.84)); } catch (e) { res(''); } }; i.onerror = () => res(''); i.src = url; }); }

/* token novo de personagem: na mesa ao vivo, quem põe é o dono */
const _meuTokDe = vtTokDe; vtTokDe = function (e) { const t = _meuTokDe.apply(this, arguments); if (t && e && e.kind === 'char' && VT.sid && !vtGM()) t.dono = meuEu(); return t; };

/* mostrar um token: câmera nele, escolhido, cartão aberto */
function meuMostra(t) { VT.sel = t.id; vtPainel(); const s = document.getElementById('vt-side'); if (s) s.classList.add('on'); const c = () => { if (VT.st && VT.st.tokens.some(x => x.id === t.id)) vtCentraEm(VT.st.tokens.find(x => x.id === t.id)); };
  c(); requestAnimationFrame(() => requestAnimationFrame(c)); setTimeout(c, 260); vtDesenha(); }
const _meuSoltaEm = vtSoltaEm;
vtSoltaEm = async function (kind, id, wx, wy) { const e = kind === 'ficha' && VT.st ? ent(id) : null;
  if (!e || e.kind !== 'char') return _meuSoltaEm.apply(this, arguments);
  const ja = meuTokDaFicha(id);
  if (ja) { meuMostra(ja); toast(`${ja.nome || 'Seu personagem'} já está no mapa.`);
    if (meuCel() && VT.tray) { vtFechaTray(); MEU.fechaTray = true; setTimeout(() => { MEU.fechaTray = false; }, 0); } return; }
  const n0 = VT.st.tokens.length, r = await _meuSoltaEm.apply(this, arguments);
  const t = VT.st && VT.st.tokens.length > n0 ? VT.st.tokens[VT.st.tokens.length - 1] : null;
  if (t && t.ref === id) { MEU.visto.set(t.id, meuChave(t));
    if (!t.img && e.avatar && e.avatar.startsWith('data:')) meuMiniatura(e.avatar).then(u => { if (u && VT.st && VT.st.tokens.some(x => x.id === t.id)) vtOp({ t: 'tok~', id: t.id, set: { img: u } }); }); }
  meuVazioChk(true); return r; };

/* ---------- 2. cartão do token: Ficha e Combos ---------- */
const meuTemCombos = () => typeof cmbLista === 'function' && typeof cmbRolar === 'function';
function meuCartao() { const s = document.getElementById('vt-side'), st = VT.st; if (!s || !st) return; const t = VT.sel && st.tokens.find(x => x.id === VT.sel && vtVisivel(x)); if (!t) { MEU.cmb = false; return; }
  const e = meuFichaDe(t); if (!e) return;
  const card = [...s.querySelectorAll(':scope > section.vt-card')].find(c => { const h = c.querySelector(':scope > h3'); return h && h.textContent.trim() === (t.nome || '').trim(); }); if (!card || card.querySelector('.meu-acoes')) return;
  let combos = []; if (meuTemCombos()) { try { combos = cmbLista(e) || []; } catch (x) { combos = []; } }
  const nome = esc(e.nome || t.nome || 'personagem');
  let h = `<div class="meu-acoes" role="group" aria-label="Ficha de ${nome}"><button type="button" class="btn sm" data-act="meu-ficha" data-id="${esc(e.id)}" aria-haspopup="dialog">Ficha</button>`;
  if (meuTemCombos()) h += `<button type="button" class="btn sm ghost" data-act="meu-combos" aria-expanded="${MEU.cmb}" aria-controls="meu-cmbl">Combos${combos.length ? ` (${combos.length})` : ''}</button>`;
  h += '</div>';
  if (meuTemCombos() && MEU.cmb) {
    h += `<div class="meu-cmbl" id="meu-cmbl" role="group" aria-label="Combos de ${nome}">${combos.length ? combos.map(c => `<button type="button" class="chip" data-act="meu-cmbrola" data-c="${esc(c.id)}"><span>Rolar ${esc(c.nome || 'combo')}</span>${+c.pe ? `<i>${+c.pe} PE</i>` : ''}</button>`).join('') : `<p>Nenhum combo ainda. Crie na ficha, na seção Combos.</p><button type="button" class="btn sm ghost" data-act="meu-ficha" data-id="${esc(e.id)}" aria-haspopup="dialog">Abrir a ficha</button>`}
      ${MEU.cmbRes && MEU.cmbRes.tok === t.id ? `<p class="meu-cmbres" role="status">${esc(MEU.cmbRes.txt)}</p>` : ''}</div>`; }
  const ref = card.querySelector(':scope > p.vt-st') || card.querySelector(':scope > .vt-pv') || card.querySelector(':scope > h3');
  ref.insertAdjacentHTML('afterend', h); }
fmExt.filtro('vtPainel', 'vtt-meu:meuPainel', function (r) { try { meuCartao(); } catch (e) { fmLog('vtt-meu.js:118', e); } return r; });
A['meu-combos'] = el => { MEU.cmb = !MEU.cmb; vtPainel(); const b = document.querySelector('#vt-side [data-act="meu-combos"]'); if (b) b.focus({ preventScroll: true }); };
A['meu-cmbrola'] = el => { const t = VT.st && VT.st.tokens.find(x => x.id === VT.sel), e = t && meuFichaDe(t); if (!e || !meuTemCombos()) return; const cid = el.dataset.c;
  let r = null; try { r = cmbRolar(e, cid); } catch (x) { toast('Não foi possível rolar este combo.'); return; }
  if (!r || r.erro) { MEU.cmbRes = r && r.erro ? { tok: t.id, txt: r.erro } : null; vtPainel(); return; }
  const tipos = Object.keys(r.totais || {}), por = tipos.length > 1 ? ' (' + tipos.map(k => `${k} ${r.totais[k]}`).join(', ') + ')' : tipos[0] && !/^sem tipo$/i.test(tipos[0]) ? ' ' + tipos[0] : '';
  const txt = `${t.nome}: ${r.nome || 'combo'} = ${r.total}${por}${r.acerto ? ` · acerto ${r.acerto.total}` : ''}${r.custo ? ` · −${r.custo} PE` : ''}`;
  MEU.cmbRes = { tok: t.id, txt }; vtOp({ t: 'log', txt, k: 'dado' });
  if (r.custo) meuEmpurra(e, { pe: true });
  vtPainel(); const b = document.querySelector(`#vt-side [data-act="meu-cmbrola"][data-c="${CSS.escape(cid)}"]`); if (b) b.focus({ preventScroll: true }); toast(txt); };

/* ---------- 3. PV e PE: token <-> ficha ---------- */
const meuChave = t => `${t.pv}|${t.pe}`;
/* da ficha para os tokens dela: só o que mudou (o = {pv, pe}) ou tudo (resumo novo) */
function meuEmpurra(e, o) { const st = VT.st; if (!st || !e) return; o = o || {}; const r = resumoVtt(e); const rec = e.rec || {};
  st.tokens.filter(t => t.ref === e.id).forEach(t => { const set = {};
    if (r) { if (r.pv && t.max !== r.pv) set.max = r.pv; if (t.def !== r.def) set.def = r.def; if ((t.rd || 0) !== (r.rd || 0)) set.rd = r.rd; if (r.pe && t.peMax !== r.pe) set.peMax = r.pe; if ((e.nome || '') && t.nome !== e.nome) set.nome = e.nome;
      if (JSON.stringify(t.r || {}) !== JSON.stringify(r)) set.r = r; }
    if (o.pv && rec.pv != null && t.pv !== rec.pv) set.pv = rec.pv;
    if (o.pe && rec.pe != null && (t.peMax || set.peMax) && t.pe !== rec.pe) set.pe = rec.pe;
    if (Object.keys(set).length) { vtOp({ t: 'tok~', id: t.id, set }); const n = st.tokens.find(x => x.id === t.id); if (n) MEU.visto.set(n.id, meuChave(n)); } }); }
/* do token para a ficha: só quando o PV/PE do token muda durante a sessão (abrir um mapa antigo não sobrescreve a ficha) */
function meuPuxa() { const st = VT.st; if (!st || !document.getElementById('vt')) return;
  for (const t of st.tokens || []) { if (!t.ref) continue; const k = meuChave(t), v = MEU.visto.get(t.id); if (v === k) continue; MEU.visto.set(t.id, k); if (v === undefined) continue;
    const e = meuFichaDe(t); if (!e || (MEU.fp && MEU.fp.id === e.id)) continue; e.rec = e.rec || {}; let mud = false;
    if (t.max && t.pv != null && e.rec.pv !== t.pv) { e.rec.pv = t.pv; mud = true; }
    if (t.peMax && t.pe != null && e.rec.pe !== t.pe) { e.rec.pe = t.pe; mud = true; }
    if (mud) save(e); } }
fmExt.filtro('vtPinta', 'vtt-meu:meuPinta', function (r) { try { meuPuxa(); meuVazioChk(false); } catch (e) { fmLog('vtt-meu.js:146', e); } return r; });
/* mapa novo: esquece o que viu */
fmExt.antes('vtMonta', 'vtt-meu:meuMonta', function () { MEU.visto.clear(); MEU.cmb = false; MEU.cmbRes = null; });

/* ---------- 2b. a ficha num painel por cima do mapa ---------- */
function meuAssina(el) { if (!el || !el.tagName || el === document.body) return null; if (el.id) return '#' + CSS.escape(el.id);
  const d = el.dataset || {}, p = Object.keys(d).filter(k => /^(act|bind|k|i|m|v|t|id|c|fb|n)$/.test(k)).map(k => `[data-${k.replace(/[A-Z]/g, x => '-' + x.toLowerCase())}="${CSS.escape(d[k])}"]`);
  return p.length ? el.tagName.toLowerCase() + p.join('') : null; }
function meuFpPinta() { const F = MEU.fp; if (!F) return; const box = document.getElementById('meu-fp'), host = document.getElementById('meu-fp-app'), sc = box && box.querySelector('.meu-fp-c'); if (!host) return;
  const a = document.activeElement, sig = a && host.contains(a) ? meuAssina(a) : null, y = sc ? sc.scrollTop : 0; let sel = null; try { if (a && host.contains(a) && a.selectionStart != null) sel = [a.selectionStart, a.selectionEnd]; } catch (e) { fmLog('vtt-meu.js:155', e); }
  const c = ent(F.id); const tit = document.getElementById('meu-fp-t'); if (tit && c) tit.textContent = `Ficha: ${c.nome || 'Sem nome'}`;
  host.innerHTML = V.ficha();
  /* o que o site acrescenta à ficha (decorate) procura #app: por um instante, o painel é o #app */
  const real = document.getElementById('app'), cls0 = new Set(document.body.classList); try { if (real) real.id = 'meu-app-real'; host.id = 'app'; decorate('ficha'); if (AFTER.ficha) AFTER.ficha(); } catch (e) { fmLog('vtt-meu.js:159', e); } finally { host.id = 'meu-fp-app'; if (real) real.id = 'app';
    /* as classes do corpo que dizem respeito à mesa (ex.: vt-imersivo) continuam; só a da edição no lugar (fed-on) segue a ficha */
    const B = document.body.classList; cls0.forEach(c => { if (c !== 'fed-on' && !B.contains(c)) B.add(c); }); [...B].forEach(c => { if (c !== 'fed-on' && c !== 'meu-fp-on' && !cls0.has(c)) B.remove(c); }); }
  if (sc) sc.scrollTop = y;
  /* edição no lugar (ficha-edita.js): a barra "Concluir edição" entra no diálogo (alcançável pelo Tab) e o foco vai ao nome */
  const bar = document.getElementById('fed-bar'), cx = box && box.querySelector('.meu-fp-box'); if (bar && cx && bar.parentNode !== cx) cx.appendChild(bar);
  const fed = !!S.fed; if (fed && !F.fed) { F.fed = fed; const n = host.querySelector('[data-fb=nome]'); if (n) { n.focus({ preventScroll: true }); return; } } F.fed = fed;
  if (sig) { const n = host.querySelector(sig); if (n) { n.focus({ preventScroll: true }); try { if (sel) n.setSelectionRange(sel[0], sel[1]); } catch (e) { fmLog('vtt-meu.js:166', e); } } else { const x = document.getElementById('meu-fp-x'); if (x) x.focus({ preventScroll: true }); } } }
function meuFichaAbre(id, gatilho) { const c = ent(id); if (!c || c.kind !== 'char') { toast('A ficha deste token não está neste aparelho.'); return; } if (MEU.fp) meuFichaFecha(false);
  const tok = VT.sel; MEU.fp = { id, cur: S.cur, route: S.route, hash: location.hash, foco: gatilho || null, tok, rec0: { pv: (c.rec || {}).pv, pe: (c.rec || {}).pe } };
  S.cur = id; S.route = 'ficha-' + id; MEU.fp.fedR0 = window.fedRefresh; window.fedRefresh = meuFpPinta; MEU.fp.fed = !!S.fed;
  document.body.insertAdjacentHTML('beforeend', `<div class="meu-fp" id="meu-fp"><div class="meu-fp-box" role="dialog" aria-modal="true" aria-labelledby="meu-fp-t"><header class="meu-fp-h"><h2 id="meu-fp-t" tabindex="-1">Ficha: ${esc(c.nome || 'Sem nome')}</h2><button type="button" class="btn sm" id="meu-fp-x" data-act="meu-fpfecha">Voltar ao mapa</button></header><div class="meu-fp-c"><div id="meu-fp-app"></div></div></div></div>`);
  document.body.classList.add('meu-fp-on'); meuFpPinta();
  const fp = document.getElementById('meu-fp');
  fp.addEventListener('click', ev => { if (ev.target === fp) meuFichaFecha(true); });
  fp.addEventListener('keydown', meuFpTecla);
  const h = document.getElementById('meu-fp-t'); if (h) h.focus({ preventScroll: true }); }
function meuFichaFecha(foca) { const F = MEU.fp; if (!F) return; MEU.fp = null;
  if (S.fed && typeof fedDesliga === 'function') { try { S.fed = false; S.fedId = null; } catch (e) { fmLog('vtt-meu.js:177', e); } } document.body.classList.remove('fed-on'); document.querySelectorAll('#fed-bar').forEach(n => n.remove()); if (window.fedRefresh === meuFpPinta) window.fedRefresh = F.fedR0;
  const fp = document.getElementById('meu-fp'); if (fp) fp.remove(); document.body.classList.remove('meu-fp-on');
  const rota = S.route === 'ficha-' + F.id; if (rota) { S.cur = F.cur; S.route = F.route; if (location.hash !== F.hash) try { history.replaceState(null, '', F.hash || '#' + F.route); } catch (e) { fmLog('vtt-meu.js:179', e); } }
  /* o que mudou na ficha vai para o token */
  const c = ent(F.id); if (c && rota && VT.st) { const rec = c.rec || {}; meuEmpurra(c, { pv: rec.pv !== F.rec0.pv, pe: rec.pe !== F.rec0.pe }); }
  if (rota) { if (VT.st) { vtPainel(); vtDesenha(); }
    if (foca !== false) { let b = F.foco && F.foco.isConnected ? F.foco : document.querySelector(`#vt-side [data-act="meu-ficha"][data-id="${CSS.escape(F.id)}"]`); if (!b) b = VT.cv; if (b) b.focus({ preventScroll: true }); } } }
A['meu-ficha'] = el => { const id = el && el.dataset && el.dataset.id || (() => { const t = VT.st && VT.st.tokens.find(x => x.id === VT.sel); return t && t.ref; })(); if (id) meuFichaAbre(id, el && el.tagName ? el : null); };
A['meu-fpfecha'] = () => meuFichaFecha(true);
window.meuFichaAbre = meuFichaAbre; window.meuFichaFecha = meuFichaFecha;
/* com o painel aberto, redesenhar = redesenhar o painel (o mapa fica como está) */
fmExt.envolve('render', 'vtt-meu:meuRender', _meuRender => function () {
  if (MEU.fp) { if (S.route === 'ficha-' + MEU.fp.id && ent(MEU.fp.id) && document.getElementById('meu-fp')) { meuFpPinta(); try { paintCloud(); } catch (e) { fmLog('vtt-meu.js:189', e); } return; } meuFichaFecha(false); }
  return _meuRender.apply(this, arguments); });
/* teclado no painel: Tab fica dentro dele; os atalhos do mapa não disparam; Esc volta ao mapa */
function meuFpTecla(ev) { const box = document.querySelector('#meu-fp .meu-fp-box'); if (!box) return;
  if (ev.key === 'Tab') { const L = [...box.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),summary')].filter(n => n.offsetWidth || n.offsetHeight || n.getClientRects().length);
    if (!L.length) return; const i = L.indexOf(document.activeElement);
    if (ev.shiftKey && (i <= 0)) { ev.preventDefault(); L[L.length - 1].focus(); } else if (!ev.shiftKey && (i === L.length - 1 || i < 0)) { ev.preventDefault(); L[0].focus(); } return; }
}
/* na fase de captura da janela (antes dos atalhos do mapa, que escutam na captura do documento) */
window.addEventListener('keydown', ev => { if (!MEU.fp || !document.getElementById('meu-fp')) return;
  if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation();
    const m = document.getElementById('modal'); if (m && m.classList.contains('on')) { closeModal(); return; }
    const pop = document.getElementById('pop'); if (pop && pop.classList.contains('on')) { pop.classList.remove('on'); return; }
    if (S.fed && typeof fedDesliga === 'function') { fedDesliga(); const b = document.querySelector('#meu-fp [data-act="ch-modo"][data-m="edicao"]'); if (b) b.focus({ preventScroll: true }); return; }
    meuFichaFecha(true); return; }
  if (ev.key === 'Tab') return; const a = ev.target;
  if (a && a.closest && a.closest('#meu-fp') && !/INPUT|TEXTAREA|SELECT/.test(a.tagName || '') && !a.isContentEditable) ev.stopPropagation(); }, true);
addEventListener('hashchange', () => { if (MEU.fp && S.route !== 'ficha-' + MEU.fp.id) meuFichaFecha(false); });

/* ---------- 4. estado vazio: "Arraste seu personagem para o mapa" ---------- */
function meuVazioChave() { return 'fm:meuVazio:' + (VT.sid || VT.id || ''); }
function meuVazioAgora() { const st = VT.st, stg = document.getElementById('vt-stage'); if (!st || !stg) return false; if (VT.sid && vtGM()) return false;
  const gv = document.getElementById('guia-vazio'); if ((gv && !gv.hidden) || document.getElementById('guia-tour') || VT.tray === 'personagens' || VT.alvo || MEU.fp) return false;
  if (!list('char').length || meuTokens().length) return false;
  try { if (localStorage.getItem(meuVazioChave())) return false; } catch (e) { fmLog('vtt-meu.js:213', e); } return true; }
function meuVazioChk(forca) { const v = meuVazioAgora(), k = v + '|' + meuToque(); if (!forca && k === MEU.vazioK && (!v || document.getElementById('meu-vazio'))) return; MEU.vazioK = k;
  let el = document.getElementById('meu-vazio'); if (!v) { if (el) { const f = el.contains(document.activeElement); el.remove(); if (f && VT.cv) VT.cv.focus({ preventScroll: true }); } return; }
  const txt = meuToque() ? 'Toque em Meus personagens e arraste a ficha para cima até o ponto do mapa, ou toque nela para pôr no centro.' : 'Abra Meus personagens e arraste a ficha até o ponto do mapa, ou clique nela para pôr no centro.';
  if (el) { const p = el.querySelector('.meu-vazio-d'); if (p && p.textContent !== txt) p.textContent = txt; return; }
  document.getElementById('vt-stage').insertAdjacentHTML('beforeend', `<div class="meu-vazio" id="meu-vazio" role="region" aria-label="Seu personagem"><p class="meu-vazio-t">Arraste seu personagem para o mapa</p><p class="meu-vazio-d">${esc(txt)}</p><button type="button" class="btn sm" data-act="meu-abre">Meus personagens</button><button type="button" class="meu-vazio-x" data-act="meu-vazio-x" aria-label="Fechar o aviso" title="Fechar o aviso">×</button></div>`); }
A['meu-abre'] = async () => { await vtAbreTray('personagens'); const b = document.querySelector('#vt-tray .meu-it') || document.querySelector('#vt-tray .meu-sec a') || document.querySelector('#vt-tray button'); if (b) b.focus({ preventScroll: true }); };
A['meu-vazio-x'] = () => { try { localStorage.setItem(meuVazioChave(), '1'); } catch (e) { fmLog('vtt-meu.js:220', e); } meuVazioChk(true); };


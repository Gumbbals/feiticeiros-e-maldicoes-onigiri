/* F7 (Prompt_Correcao_99): fluxos e celular. Estrutura e fluxo; o estilo vem do DESIGN.md (tokens --ds-*).
   U-01 faixa de combate da ficha no celular · U-09 "Mais ações" · U-05/U-06 concluir com a lista do que falta e caminho rápido
   U-07/nº 21 faixa de resumo nos criadores · nº 10 prévia lateral da invocação · nº 23/U-22 rascunho com "Descartar" · Mesa no celular. */
const f7Cel = () => matchMedia('(max-width:759px)').matches;
const f7Estreito = () => matchMedia('(max-width:999px)').matches;

/* ---------- U-05: a distribuição de atributos da p.18 e os bônus da origem são regra, não aviso ---------- */
{ const _cwF7 = charWarnings, RX = /^Valores fixos:|: aumente um atributo em 2 e outro em 1|: distribua 4 pontos|^Restringido: Força, Destreza e Constituição|^Herdado: escolha o clã|: distribua 2 pontos entre os atributos/;
  charWarnings = function (c, k) { return _cwF7(c, k).map(w => w[0] === 'aviso' && RX.test(w[1]) ? ['bloqueio', w[1]] : w); }; }

/* passo do assistente onde cada pendência se resolve */
function f7Passo(msg) {
  if (Object.values(ORIGENS).some(o => msg.startsWith(o.n + ':')) || /^Herdado|clã/.test(msg)) return 2;
  if (/Multiclasse|especializa|Especialista/i.test(msg)) return 3;
  if (/^Valores fixos|^Compra por pontos|atributo/i.test(msg)) return 1;
  if (/perícia/i.test(msg)) return 4;
  if (/habilidade|talento/i.test(msg)) return 5;
  if (/técnica|feitiç/i.test(msg)) return 6;
  if (/equipamento|inventário|arma\b/i.test(msg)) return 7;
  if (/voto/i.test(msg)) return 8;
  return null;
}
function f7PendHtml(er) {
  if (!er.length) return '';
  return `<section class="f7-pend" id="f7-pend" aria-labelledby="f7-pend-t"><h2 id="f7-pend-t">${er.length === 1 ? 'Falta resolver 1 erro de regra' : `Falta resolver ${er.length} erros de regra`} para concluir</h2>
    <ul>${er.map(w => { const s = f7Passo(w[1]); return `<li><span>${esc(w[1])}</span>${s != null ? `<button class="btn ghost sm" data-act="ch-step" data-s="${s}">Ir para ${esc(WSTEPS[s][0])}</button>` : ''}</li>`; }).join('')}</ul></section>`;
}
const f7Erros = c => charWarnings(c, calcChar(c)).filter(w => w[0] === 'bloqueio');
{ const _rvF7 = STEP.revisao; STEP.revisao = (c, k, W) => f7PendHtml(W.filter(w => w[0] === 'bloqueio')) + _rvF7(c, k, W); }

/* ---------- nº 23 / U-22: rascunho salvo e "Descartar" ---------- */
const f7RascHtml = e => e && e.f7rasc ? `<p class="f7-rasc" role="status"><span><i aria-hidden="true"></i>Rascunho salvo automaticamente</span><button class="btn ghost sm" data-act="f7-descartar" data-id="${esc(e.id)}">${fi('excluir')}Descartar</button></p>` : '';
['ch-new', 'th-new', 'su-new'].forEach(a => { const _o = A[a]; A[a] = el => { const r = _o(el); const e = curEnt(); if (e && !e.done && e.modo !== 'jogo') { e.f7rasc = 1; save(e); render(); } return r; }; });
A['f7-descartar'] = el => { const e = ent(el.dataset.id || S.cur); if (!e) return; const tipo = { char: 'a ficha', threat: 'a ameaça', summon: 'a invocação' }[e.kind] || 'o rascunho';
  modal(`<h2>Descartar rascunho?</h2><p>${tipo[0].toUpperCase() + tipo.slice(1)} “${esc(e.nome || 'Sem nome')}” será excluíd${tipo.startsWith('o ') ? 'o' : 'a'}, com tudo o que foi preenchido. Isso não pode ser desfeito.</p>
    <div class="row wrap"><button class="btn danger" data-act="f7-descartar-ok" data-id="${esc(e.id)}">${fi('excluir')}Descartar rascunho</button><button class="btn ghost" data-act="close-modal">Continuar editando</button></div>`); };
A['f7-descartar-ok'] = el => { const e = ent(el.dataset.id); if (!e) return; const volta = { char: 'feiticeiros', threat: 'grimorio', summon: 'invocacoes' }[e.kind] || 'portao';
  (e.docs || []).forEach(d => d.tipo === 'arquivo' && idb.del(d.id).catch(e => { fmLog('fluxos.js:38', e); })); remove(e.id); closeModal(); toast('Rascunho descartado'); go(volta); };
/* concluir tira a marca de rascunho */
{ const _tmF7 = A['th-modo']; A['th-modo'] = el => { const e = curEnt(); if (e && el.dataset.m === 'jogo' && e.f7rasc) delete e.f7rasc; return _tmF7(el); }; }

/* ---------- U-05 / U-06: Concluir ficha ---------- */
{ const _cdF7 = A['ch-done']; A['ch-done'] = el => { const c = curEnt(); if (!c) return; const er = f7Erros(c); const r = _cdF7(el);
  if (er.length) { modal(`<div class="f7-pend-m">${f7PendHtml(er)}<div class="row wrap"><button class="btn ghost" data-act="close-modal">Voltar à revisão</button></div></div>`); return r; }
  const e = ent(c.id); if (e && e.done) { if (e.f7rasc) { delete e.f7rasc; save(e); } toast('Ficha concluída. Abrindo o modo jogo.'); } return r; }; }
document.addEventListener('click', ev => { if (ev.target.closest('#modal .f7-pend [data-act="ch-step"]')) setTimeout(() => { if ($('#modal .f7-pend')) closeModal(); }, 0); }, true);
/* F9: o aviso no botão Concluir e o rascunho na prévia entram pelas seções do fichaEdicao (player.js), sem replace */
fmExt.secao('ficha-concluir-attr', 'fluxos:pendente', c => f7Erros(c).length ? ' aria-disabled="true" aria-describedby="f7-pend"' : '');
fmExt.secao('ficha-prev-inicio', 'fluxos:rascunho', c => f7RascHtml(c));

/* ---------- U-05: caminho rápido "Criar e jogar" (escolhas principais numa tela só) ---------- */
{ const _cqF7 = A['ch-quick']; A['ch-quick'] = el => { const r = _cqF7(el); const f = $('#modal form[data-form="quick"]'); if (!f) return r;
  const p = $('#modal .muted'); if (p) p.textContent = 'Escolha o essencial. O site distribui os atributos (15, 14, 13, 12, 10 e 8) e os bônus da origem pela especialização. Ajuste tudo depois em Editar.';
  const b = f.querySelector(':scope > button.btn'); if (b) b.outerHTML = '<div class="row wrap"><button class="btn" name="ir" value="jogar">Criar e jogar</button><button class="btn ghost" name="ir" value="revisar">Criar e revisar os passos</button></div>';
  return r; };
  const _fqF7 = A['form:quick']; A['form:quick'] = (f, d) => { const jogar = d.get('ir') !== 'revisar'; const r = _fqF7(f, d); const c = curEnt(); if (!c || c.kind !== 'char') return r;
    if (!jogar) { c.f7rasc = 1; save(c); render(); return r; }
    const er = f7Erros(c); if (er.length) { c.step = WSTEPS.length - 1; c.f7rasc = 1; save(c); render(); toast(`Ficha criada. Falta resolver: ${er[0][1]}`); return r; }
    c.done = true; delete c.f7rasc; save(c); S.ui.stamp = true; A['ch-modo']({ dataset: { m: 'jogo' } }); toast('Ficha criada e pronta para jogar. Ajuste o que quiser em Editar.'); return r; }; }

/* ---------- U-01 e U-09: ficha em jogo ---------- */
const F7_SECS = [['Combate', 'Jogadas de Ataque'], ['Vida', 'Pontos de Vida'], ['Feitiços', 'Feitiços', 'tecnica'], ['Perícias', 'Perícias'], ['Condições', 'Condições'], ['Inventário', '', 'inv']];
function f7AlvoSec(nome) { const s = F7_SECS.find(x => x[0] === nome); if (!s) return null; let el = null;
  if (s[1]) el = [...$$('#app h2, #app h3, #app h4')].find(h => h.textContent.trim().startsWith(s[1]) || (nome === 'Feitiços' && /^Técnicas/.test(h.textContent.trim())));
  if (!el && s[2]) el = $('#app .fp-tabs'); return el; }
/* D-06: no celular, as duas seções mais longas da ficha em jogo (Rolagens de Testes e Condições) começam recolhidas;
   "Mostrar" abre, e a navegação por seções abre a que for o alvo */
const F7_REC = ['fp-rolls', 'fp-conds'];
function f7Recolhe() { if (!matchMedia('(max-width: 760px)').matches || S.fed) return;   /* editando a ficha (ficha-edita.js), nada fica recolhido */ S.ui.f7ab = S.ui.f7ab || {};
  F7_REC.forEach(k => { const s = $('#app .' + k), h = s && s.querySelector(':scope > h2'); if (!h || s.querySelector(':scope > .f7-rec-b')) return; const ab = !!S.ui.f7ab[k], t = h.firstChild ? h.firstChild.textContent.trim() : '';
    s.classList.add('f7-rec'); s.classList.toggle('f7-fechada', !ab);
    h.insertAdjacentHTML('afterend', `<button type="button" class="btn ghost sm f7-rec-b" data-act="f7-rec" data-k="${k}" aria-expanded="${ab}" aria-label="${ab ? 'Recolher' : 'Mostrar'} ${esc(t)}">${ab ? 'Recolher' : 'Mostrar'}</button>`); }); }
function f7RecAbre(s, ab) { const b = s.querySelector(':scope > .f7-rec-b'); s.classList.toggle('f7-fechada', !ab); (S.ui.f7ab = S.ui.f7ab || {})[F7_REC.find(k => s.classList.contains(k))] = ab;
  if (b) { const t = b.getAttribute('aria-label').replace(/^\S+ /, ''); b.setAttribute('aria-expanded', ab); b.textContent = ab ? 'Recolher' : 'Mostrar'; b.setAttribute('aria-label', (ab ? 'Recolher ' : 'Mostrar ') + t); } }
A['f7-rec'] = el => { const s = $('#app .' + el.dataset.k); if (s) f7RecAbre(s, s.classList.contains('f7-fechada')); };
A['f7-sec'] = el => { { const a = f7AlvoSec(el.dataset.f7sec), s = a && a.closest('.f7-fechada'); if (s) f7RecAbre(s, true); } const nome = el.dataset.f7sec, s = F7_SECS.find(x => x[0] === nome); if (!s) return;
  if (s[2] && (S.ui.tab || 'tecnica') !== s[2]) { S.ui.tab = s[2]; render(); }
  const alvo = f7AlvoSec(nome); if (!alvo) { toast(`A seção ${nome} não está nesta ficha.`); return; }
  $$('#app [data-f7alvo]').forEach(x => x.removeAttribute('data-f7alvo')); alvo.dataset.f7alvo = nome;
  const barra = $('#rbar'), h = barra && getComputedStyle(barra).display !== 'none' ? barra.getBoundingClientRect().bottom : 0;
  scrollTo({ top: Math.max(0, alvo.getBoundingClientRect().top + scrollY - h - 8), behavior: 'instant' });
  if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1'); alvo.focus({ preventScroll: true }); };
function f7Acoes() { const a = $('#app .fp-acts'); if (!a) return;
  if (!a.querySelector('.f7-qa-btn')) a.insertAdjacentHTML('afterbegin', '<button class="btn sm f7-qa-btn" data-act="f1-acoes">Ações rápidas</button>');
  let d = a.querySelector(':scope > details.f7-mais'); if (!d) { a.insertAdjacentHTML('beforeend', '<details class="f7-mais"><summary class="btn ghost sm">Mais ações</summary><div class="f7-mais-l"></div></details>'); d = a.querySelector(':scope > details.f7-mais'); }
  const L = d.querySelector('.f7-mais-l'), fica = el => el.matches('.f7-qa-btn, [data-act="ch-modo"], [data-act="lv-up"], [data-act="sh-open"], details.f7-mais');
  [...a.children].filter(el => !fica(el)).forEach(el => L.appendChild(el)); a.appendChild(d);
  a.querySelectorAll(':scope > .btn:not(.f7-qa-btn):not(.ghost)').forEach(b => b.classList.add('ghost')); }   /* D-05: um só botão preenchido (Ações rápidas) */
/* D-05: Campanha com um só primário (Abrir na Mesa); o resto vai para "Mais ações", como na ficha e na ameaça */
function f7Campanha() { const a = $('#app .cp-acts'); if (!a) return;
  let d = a.querySelector(':scope > details.f7-mais'); if (!d) { a.insertAdjacentHTML('beforeend', '<details class="f7-mais"><summary class="btn ghost sm">Mais ações</summary><div class="f7-mais-l"></div></details>'); d = a.querySelector(':scope > details.f7-mais'); }
  const L = d.querySelector('.f7-mais-l'), prim = a.querySelector(':scope > [data-act="mc-abrir"]') || a.querySelector(':scope > [data-act="cp-mesa"]');
  [...a.children].filter(el => el !== d && el !== prim && !el.matches('a[href="#campanha"]')).forEach(el => { if (el.matches('.btn')) el.classList.add('ghost'); L.appendChild(el); });
  if (prim) prim.classList.remove('ghost'); a.appendChild(d); }
function f7Rbar(c) { const b = $('#rbar'); if (!b || !b.querySelector('.rb')) return; const k = calcChar(c);
  b.querySelectorAll('.f7-rb2, .f7-secs').forEach(x => x.remove());
  const conds = (c.conds || []).map(x => x.n).filter(Boolean);
  b.insertAdjacentHTML('beforeend', `<p class="f7-rb2"><span><abbr title="Defesa">Def</abbr> <b>${+k.def.total || 0}</b></span><span><abbr title="Atenção">Aten</abbr> <b>${+k.aten.total || 0}</b></span>${conds.length ? `<span class="f7-conds">${conds.map(esc).join(', ')}</span>` : '<span class="f7-conds f7-sem">Sem condições</span>'}</p>
    <nav class="f7-secs" aria-label="Seções da ficha">${F7_SECS.map(s => `<button class="chip" data-act="f7-sec" data-f7sec="${s[0]}">${s[0]}</button>`).join('')}</nav>`); }
function f7FichaJogo() { const c = curEnt(), jogo = S.route.startsWith('ficha') && c && c.kind === 'char' && c.modo === 'jogo' && $('#app .fp');
  document.body.classList.toggle('f7-fj', !!jogo); if (!jogo) return;
  f7Acoes(); f7Rbar(c); f7Recolhe();
  const b = $('#rbar'); if (b && f7Cel()) document.documentElement.style.setProperty('--f7-rbar-h', b.offsetHeight + 'px'); }

/* ---------- U-07 / nº 21: faixa de resumo fixa nos criadores (celular) ---------- */
const f7Item = (r, v) => `<span><small>${r}</small><b>${v}</b></span>`;
function f7FaixaIn() { const e = curEnt(), base = S.route.split('-')[0];
  try {
    if (base === 'ficha' && e && e.kind === 'char') { const k = calcChar(e); return [f7Item('PV', k.pv.total), f7Item(esc(k.peName), k.pe.total), f7Item('Defesa', k.def.total), f7Item('CD', k.cdTec.total)].join(''); }
    if (base === 'ameaca' && e && e.kind === 'threat') { const k = calcThreat(e); return [f7Item('PV', k.pv.total), f7Item('Defesa', k.def.total), f7Item('CD', k.cd.total), f7Item('ND', k.nd)].join(''); }
    if (base === 'invocacao' && e && e.kind === 'summon') { const k = calcSummon(e); return [f7Item('PV', k.pv.total), f7Item('Defesa', k.def.total), f7Item('Ataque', sig(k.atk.total)), f7Item('Custo', `${k.custo ?? e.custo ?? 0} PE`)].join(''); }
    if (base === 'forja') { const c = $('#app .forge-card'); if (!c) return ''; const t = c.querySelector('h3'), d = c.querySelector('.bigd'); return `<span class="f7-fx-t"><small>${esc(t ? t.textContent : 'Item')}</small><b>${esc(d ? d.textContent : '—')}</b></span>`; }
  } catch (x) { fmLog('fluxos.js:96', x); }
  return ''; }
function f7FaixaHtml() { const i = f7FaixaIn(); return i ? `<div class="f7-faixa" aria-label="Resumo da prévia"><div class="f7-fx-n" data-live="f7faixa">${i}</div><button class="btn ghost sm" data-act="f7-prev">${fi('olho')}Ver prévia</button></div>` : ''; }
AFTER['live:f7faixa'] = f7FaixaIn;
/* o toque em "Ver prévia" não tira o foco do campo: sem o blur, o change não refaz a tela antes do clique */
document.addEventListener('mousedown', ev => { if (ev.target.closest('.f7-faixa [data-act="f7-prev"]')) ev.preventDefault(); }, true);
A['f7-prev'] = () => { const p = $('#app .wiz-prev') || $('#app .forge-card'); if (!p) return; const cl = p.cloneNode(true);
  cl.querySelectorAll('[data-live]').forEach(x => x.removeAttribute('data-live')); cl.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); cl.querySelectorAll('.f7-rasc').forEach(x => x.remove());
  modal(`<div class="f7-prev-full"><h2>Prévia</h2>${cl.innerHTML}<div class="row wrap"><button class="btn ghost" data-act="close-modal">Voltar ao formulário</button></div></div>`); };
function f7Faixa() { const pg = $('#app .page'); if (!pg || pg.querySelector(':scope > .f7-faixa')) return;
  const base = S.route.split('-')[0], e = curEnt();
  const ok = (base === 'ficha' && e && e.kind === 'char' && e.modo !== 'jogo' && pg.classList.contains('wiz')) || (base === 'ameaca' && e && e.kind === 'threat' && e.modo !== 'jogo' && pg.classList.contains('wiz')) || (base === 'invocacao' && pg.classList.contains('f7-inv')) || (base === 'forja' && pg.querySelector('.forge-card'));
  if (!ok) return; const h = f7FaixaHtml(); if (!h) return;
  const tit = pg.querySelector(':scope > .wiz-side') || pg.querySelector(':scope > h1'); if (tit && base === 'forja') tit.insertAdjacentHTML('afterend', h); else pg.insertAdjacentHTML('afterbegin', h);
  const top = $('header.top'); if (top) { const p = getComputedStyle(top).position; document.documentElement.style.setProperty('--f7-topo', (p === 'sticky' || p === 'fixed' ? top.offsetHeight : 0) + 'px'); } }

/* ---------- nº 10 / U-13: invocação com prévia lateral (computador) e faixa (celular) ---------- */
function f7InvPrev(s) { const k = calcSummon(s), g = clamp(+s.grau || 0, 0, 4), T = INV_TIPOS[s.tipo];
  return `<div class="pv-head"><span class="ava ph" lang="ja" aria-hidden="true">式</span><div><b>${esc(s.nome || 'Sem nome')}</b><span>${esc(T ? T[0] : 'Tipo desconhecido')} · ${esc(GRAUS[g])}</span></div></div>
  <div class="stats"><div><span>PV</span>${num(k.pv, 'Pontos de Vida')}</div><div><span>Defesa</span>${num(k.def, 'Defesa')}</div><div><span>Ataque</span>${num(k.atk, 'Ataque', 'sig')}</div><div><span>Custo</span><b class="numv">${+(k.custo ?? s.custo) || 0} PE</b></div><div><span>Deslocamento</span><b class="numv">${+k.desl.total || 0} m</b></div>${k.cd ? `<div><span>CD</span>${num(k.cd, 'CD')}</div>` : ''}</div>
  <div class="attrs">${ATTRS.map(([a]) => `<div><span>${a}</span><b>${+s.attrs[a] || 0}</b><i>${sig(mod(+s.attrs[a] || 0))}</i></div>`).join('')}</div>`; }
AFTER['live:f7inv'] = () => { const s = curEnt(); return s && s.kind === 'summon' ? f7InvPrev(s) : ''; };
/* F9: na edição, a invocação abre com a classe f7-inv-main pela seção "invocacao-edit-classe" (world.js) e ganha a prévia ao lado; sem replace no HTML */
const F7INV = { on: false };
fmExt.secao('invocacao-edit-classe', 'fluxos:prev', () => F7INV.on ? 'f7-inv-main' : '');
{ const _viF7 = V.invocacao; V.invocacao = () => { const s = curEnt(); if (!s || s.kind !== 'summon' || s.modo === 'jogo') return _viF7();
  let h; F7INV.on = true; try { h = _viF7(); } finally { F7INV.on = false; }
  if (!h.startsWith('<div class="f7-inv-main">')) return h;
  let prev = ''; try { prev = f7InvPrev(s); } catch (x) { return _viF7(); }
  return `<div class="page f7-inv">${h}<aside class="wiz-prev f7-inv-prev" aria-label="Prévia da invocação">${f7RascHtml(s)}<div data-live="f7inv">${prev}</div></aside></div>`; }; }

/* ---------- nº 23 na ameaça ---------- */
fmExt.secao('ameaca-prev-inicio', 'fluxos:rascunho', t => t && t.kind === 'threat' && t.modo !== 'jogo' ? f7RascHtml(t) : ''); /* F9: pela seção da prévia (world.js) */

/* ---------- Mesa de combate no celular: a ordem de iniciativa vem primeiro ---------- */
function f7Mesa() { if (S.route !== 'mesa' || !f7Cel()) return; const o = $('#app ol.init'), sel = $('#app #mesa-sel'); if (!o || !sel) return;
  const add = sel.closest('.row'); if (!add || !(add.compareDocumentPosition(o) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
  const dica = o.nextElementSibling && o.nextElementSibling.matches('p.muted') ? o.nextElementSibling : null; (dica || o).after(add); add.classList.add('f7-mesa-add');
  const h1 = $('#app .page > h1'); if (h1 && !o.classList.contains('f7-mesa-topo')) { h1.after(o); if (dica) o.after(dica); o.classList.add('f7-mesa-topo'); } }

/* tudo depois do render (o wave9 já embrulhou o render; este roda por último) */
{ const _rF7 = window.render; window.render = function () { const r = _rF7.apply(this, arguments); try { f7FichaJogo(); f7Faixa(); f7Mesa(); f7Campanha(); } catch (x) { if (window.fmLog) fmLog('fluxos.js:f7', x); } return r; }; }
addEventListener('resize', () => { const b = $('#rbar'); if (b && document.body.classList.contains('f7-fj') && f7Cel()) document.documentElement.style.setProperty('--f7-rbar-h', b.offsetHeight + 'px'); });

/* E-06: faixa de combate do celular recolhida ao rolar para baixo (só PV/PE e Ações rápidas) e inteira ao rolar para cima ou no topo */
{ let f7Y = 0, f7Nav = 0;   /* a rolagem feita pela navegação por seções não recolhe a faixa: o próximo toque nas seções continua à mão */
  document.addEventListener('click', ev => { if (ev.target.closest && ev.target.closest('#rbar [data-act="f7-sec"]')) f7Nav = Date.now() + 1500; }, true);
  addEventListener('scroll', () => { const b = document.body; if (!b.classList.contains('f7-fj') || !f7Cel()) { b.classList.remove('f7-rbmin'); return; }
  if (Date.now() < f7Nav) { f7Y = scrollY; return; }
  const y = scrollY, min = y > 40 && (y > f7Y || b.classList.contains('f7-rbmin') && y >= f7Y - 2); f7Y = y;
  if (min !== b.classList.contains('f7-rbmin')) { b.classList.toggle('f7-rbmin', min); const r = $('#rbar'); if (min && r) document.documentElement.style.setProperty('--f7-rbar-min', r.offsetHeight + 'px'); } }, { passive: true }); }

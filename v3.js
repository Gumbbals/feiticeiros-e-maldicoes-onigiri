/* ===== v3: separadores ✦, navegação inferior, barra de recursos, desfazer, busca, atalhos, Mesa, preferências, PWA ===== */
(function () {
  'use strict';
  /* ---------- preferências do aparelho ---------- */
  const PK = 'fm:prefs';
  const prefs = (() => { try { return Object.assign({ fs: 1, hc: false, dens: 'conf' }, JSON.parse(localStorage.getItem(PK) || '{}')); } catch (e) { return { fs: 1, hc: false, dens: 'conf' }; } })();
  function applyPrefs() { const d = document.documentElement; d.style.setProperty('--fs', prefs.fs); d.toggleAttribute('data-hc', !!prefs.hc); d.dataset.dens = prefs.dens; }
  function savePrefs() { try { localStorage.setItem(PK, JSON.stringify(prefs)); } catch (e) { fmLog('v3.js:8', e); } applyPrefs(); }
  applyPrefs();

  /* ---------- ✦ separador único ---------- */
  const SEP = '<div class="star-sep" aria-hidden="true"><span>✦</span></div>';
  const ITEM = 'details.rule, .act, .statb p.it';
  window.STAR = { bloco: '\n✦\n', corrida: ' ✦ ' };
  window.starText = (arr, bloco) => arr.filter(Boolean).join(bloco ? STAR.bloco : STAR.corrida);
  window.starList = (itens, o = {}) => !itens.length ? (o.vazio ? `<p class="muted">${o.vazio}</p>` : '') : o.modo === 'corrida' ? `<span class="star-run">${itens.map(i => `<span class="st">${i}</span>`).join('')}</span>` : itens.join(SEP);
  window.starify = root => {
    if (!root) return; const parents = new Set();
    root.querySelectorAll(ITEM).forEach(e => e.parentElement && parents.add(e.parentElement));
    parents.forEach(p => { const k = [...p.children]; for (let i = 1; i < k.length; i++) if (k[i].matches(ITEM) && k[i - 1].matches(ITEM)) k[i].insertAdjacentHTML('beforebegin', SEP); });
  };

  let moT = 0; const mo = new MutationObserver(() => { clearTimeout(moT); moT = setTimeout(() => starify($('#app')), 30); });
  addEventListener('DOMContentLoaded', () => { const app = $('#app'); app && mo.observe(app, { childList: true, subtree: true }); });
  if (document.readyState !== 'loading') { const app = $('#app'); app && mo.observe(app, { childList: true, subtree: true }); }

  /* ---------- acento de contexto ---------- */
  const KANJI = { feiticeiros: '覚醒', ficha: '戦', grimorio: '呪霊', ameaca: '呪霊', invocacoes: '式神', invocacao: '式神', forja: '鍛', mesa: '卓', compendio: '典', arquivo: '書' };
  const _decorate = window.decorate;
  window.decorate = function (base) {
    _decorate(base);
    const pg = $('#app .page');
    const kj = pg && pg.classList.contains('wiz') && base !== 'ameaca' ? '覚醒' : KANJI[base]; if (pg && kj && !pg.querySelector('.pg-kanji')) pg.insertAdjacentHTML('afterbegin', `<span class="pg-kanji" lang="ja" aria-hidden="true" data-kj="${kj}"></span>`);
    starify($('#app'));
    if (base === 'portao' && pg) { const ft = pg.querySelector('.foot'); if (ft && !pg.querySelector('.apoio')) ft.insertAdjacentHTML('beforebegin', `<section class="apoio" aria-labelledby="apoio-h"><h2 id="apoio-h">Apoie o Projeto Onigiri</h2><p>O sistema e este site são feitos por fãs, de graça. Uma doação no Catarse mantém o projeto vivo, e no servidor do Discord você tira dúvidas, mostra homebrew e acha mesa.</p><div class="row wrap">${commDoar('Doar no Catarse')}${commSrv('Entrar no Discord')}</div></section>`); }
    if (base === 'mesa') mesaExtras();
    if (base === 'ficha') fichaExtras();
  };


  /* ---------- comunidade: doação e servidor ---------- */
  const DOAR = 'https://www.catarse.com.br/projetoonigiri', DISC = 'https://discord.gg/projetoonigiri';
  const IC_ONI = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c-1.5 0-2.6.9-3.5 2.4L3.6 13.4C2.2 15.9 3.4 20 6.9 20h10.2c3.5 0 4.7-4.1 3.3-6.6l-4.9-8.5C14.6 3.4 13.5 2.5 12 2.5z" fill="currentColor"/><path d="M8.2 14.2h7.6v5.8H8.2z" fill="var(--ic-nori,var(--ds-tx))"/><path d="M12 11.6c-.7-1.2-2.6-.9-2.6.6 0 1.1 1.4 1.9 2.6 2.8 1.2-.9 2.6-1.7 2.6-2.8 0-1.5-1.9-1.8-2.6-.6z" fill="var(--ic-heart,#C8384E)"/></svg>';
  const IC_SRV = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 5.5A2.5 2.5 0 0 1 6 3h12a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 18 16h-7.2l-4.6 3.9c-.6.5-1.4.1-1.4-.7V16A2.5 2.5 0 0 1 3.5 13.5z" fill="currentColor"/><circle cx="8.5" cy="9.5" r="1.3" fill="var(--ic-nori,var(--ds-tx))"/><circle cx="12" cy="9.5" r="1.3" fill="var(--ic-nori,var(--ds-tx))"/><circle cx="15.5" cy="9.5" r="1.3" fill="var(--ic-nori,var(--ds-tx))"/></svg>';
  /* F9: o rótulo visível entra como parâmetro (a seção Apoie usa um rótulo mais longo) */
  const commDoar = (t = 'Doar') => `<a class="comm doar" href="${DOAR}" target="_blank" rel="noopener noreferrer" title="Doar ao Projeto Onigiri no Catarse" >${IC_ONI}<span>${t}</span><span class="sr-only"> ao Projeto Onigiri no Catarse</span></a>`, commSrv = (t = 'Servidor') => `<a class="comm srv" href="${DISC}" target="_blank" rel="noopener noreferrer" title="Entrar no servidor do Projeto Onigiri no Discord" >${IC_SRV}<span>${t}</span><span class="sr-only"> do Projeto Onigiri no Discord</span></a>`;
  window.COMM = { doar: commDoar(), srv: commSrv() };
  const topIn = document.querySelector('.top-in'), cloud = document.getElementById('cloud');
  if (topIn && cloud && !topIn.querySelector('.comm')) cloud.insertAdjacentHTML('beforebegin', `<span class="comm-top">${COMM.doar}${COMM.srv}</span>`);

  /* ---------- navegação inferior (celular) ---------- */
  const BN = [['portao', 'Portão', 'inicio'], ['feiticeiros', 'Feiticeiros', 'feiticeiro'], ['grimorio', 'Grimório', 'livro'], ['campanha', 'Mesa', 'mesa']];
  const OWN = { mesa: 'campanha', aovivo: 'campanha', ficha: 'feiticeiros', ameaca: 'grimorio', invocacao: 'mais', invocacoes: 'mais', forja: 'mais', compendio: 'mais', arquivo: 'mais' };
  const bnav = document.createElement('nav'); bnav.id = 'bnav'; bnav.setAttribute('aria-label', 'Seções');
  document.body.appendChild(bnav);
  function paintBnav() {
    const base = (S.route || 'portao').split('-')[0], cur = OWN[base] || base;
    bnav.innerHTML = BN.map(([r, l, k]) => `<a href="#${r}" class="${cur === r ? 'on' : ''}" ${cur === r ? 'aria-current="page"' : ''}><i aria-hidden="true">${fi(k, 'fi-lg')}</i>${l}</a>`).join('') + `<button data-act="mais" class="${cur === 'mais' ? 'on' : ''}" aria-haspopup="dialog"><i aria-hidden="true">${fi('menu', 'fi-lg')}</i>Mais</button>`;
  }
  let lastY = 0;
  addEventListener('scroll', () => { const y = scrollY, f = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName); bnav.classList.toggle('hide', f && y > lastY + 4); lastY = y; }, { passive: true });
  A.mais = () => modal(`<h3>Mais</h3><div class="stack">
    <div class="row wrap">${[['invocacoes', 'Invocações'], ['forja', 'Forja'], ['compendio', 'Compêndio'], ['arquivo', 'Arquivo']].map(([r, l]) => `<a class="btn ghost" href="#${r}">${l}</a>`).join('')}</div>
    <div class="row wrap comm-row">${COMM.doar}${COMM.srv}</div>
    <div class="row wrap"><button class="btn ghost" data-act="theme">Trocar tema</button><button class="btn ghost" data-act="acct">Conta</button><button class="btn ghost" data-act="gsearch">Buscar</button><button class="btn ghost" data-act="prefs">Leitura e contraste</button>${deferredInstall ? '<button class="btn ghost" data-act="install">Instalar o app</button>' : ''}</div></div>`);
  document.addEventListener('click', ev => { const a = ev.target.closest('#modal a[href^="#"]'); if (a) closeModal(); });

  /* ---------- envolve render: barra inferior, instantâneos para desfazer ---------- */
  const _render = window.render;
  window.render = function () { if (!snapInit && Object.keys(S.ents).length) initSnap(); _render(); paintBnav(); };

  /* ---------- desfazer global (últimas 20 ações) ---------- */
  const snap = {}, stack = []; let snapInit = false, undoing = false;
  function initSnap() { snapInit = true; Object.values(S.ents).forEach(e => { snap[e.id] = JSON.stringify(e); }); }
  const _save = window.save;
  window.save = function (e) {
    if (e && !undoing) { if (!snapInit) initSnap(); if (e.id in snap) { stack.push({ id: e.id, prev: snap[e.id] }); if (stack.length > 20) stack.shift(); } else stack.push({ id: e.id, prev: null }); }
    _save(e); if (e) snap[e.id] = JSON.stringify(e);
  };
  function undo() {
    const u = stack.pop(); if (!u) { toast('Nada para desfazer'); return; }
    undoing = true;
    if (u.prev) { const o = JSON.parse(u.prev); S.ents[u.id] = o; window.save(o); } else { window.remove(u.id); }
    undoing = false; hideUndo(); render(); toast('Ação desfeita');
  }
  A.undo = undo;
  const ub = document.createElement('div'); ub.id = 'undo'; ub.setAttribute('role', 'status'); document.body.appendChild(ub);
  function showUndo(msg) { ub.innerHTML = `<span>${esc(msg)}</span><button data-act="undo">Desfazer</button>`; ub.classList.add('on'); clearTimeout(showUndo.t); showUndo.t = setTimeout(hideUndo, 8000); }
  function hideUndo() { ub.classList.remove('on'); }
  const wrapUndo = (name, msg) => { const f = A[name]; if (!f) return; A[name] = function () { const m = typeof msg === 'function' ? msg.apply(null, arguments) : msg, n = stack.length; const r = f.apply(this, arguments); if (stack.length !== n || stack.length === 20) showUndo(m); return r; }; };
  wrapUndo('form:hp', (f, d) => ({ dano: 'Dano aplicado', cura: 'Cura aplicada', temp: 'Vida temporária aplicada' }[(d && d.get && d.get('k')) || (document.activeElement || {}).value] || 'Vida alterada'));
  wrapUndo('pe', 'Energia alterada'); wrapUndo('cast', 'Feitiço conjurado'); wrapUndo('rest', 'Descanso aplicado');
  wrapUndo('cond-del', 'Condição removida'); wrapUndo('mesa-next', 'Turno avançado'); wrapUndo('form:mesa-hp', 'Vida alterada na Mesa');
  wrapUndo('mesa-del', 'Combatente removido'); wrapUndo('mesa-clear', 'Confronto encerrado'); wrapUndo('ent-del-ok', 'Ficha excluída');

  /* ---------- barra fixa de recursos na ficha em jogo ---------- */
  const rbar = document.createElement('div'); rbar.id = 'rbar'; rbar.setAttribute('aria-label', 'Recursos'); document.body.appendChild(rbar);
  let io = null;
  function fichaExtras() {
    const c = curEnt(); const vit = $('#app .vitals'); rbar.classList.remove('on'); if (io) io.disconnect();
    const acts = $('#app .sh-acts'); if (acts && !acts.querySelector('[data-act=foco]')) acts.insertAdjacentHTML('afterbegin', `<button class="btn ghost sm" data-act="foco" aria-pressed="${document.body.classList.contains('focus')}">${document.body.classList.contains('focus') ? 'Sair do foco' : 'Modo foco'}</button>`);
    if (!c || c.kind !== 'char' || !vit) return;
    const k = calcChar(c), r = c.rec;
    rbar.innerHTML = `<div class="rb"><span>PV</span><button class="st" data-act="hp-step" data-v="-1" aria-label="Perder 1 PV">−</button><b role="button" tabindex="0" data-act="hp-sheet">${r.pv}<small>/${k.pv.total}</small></b><button class="st" data-act="hp-step" data-v="1" aria-label="Recuperar 1 PV">+</button></div>
      <div class="rb"><span>${k.stamina ? 'EST' : 'PE'}</span><button class="st" data-act="pe" data-v="-1" aria-label="Gastar 1">−</button><b>${r.pe}<small>/${k.pe.total}</small></b><button class="st" data-act="pe" data-v="1" aria-label="Recuperar 1">+</button></div>`;
    io = new IntersectionObserver(es => rbar.classList.toggle('on', !es[0].isIntersecting && S.route.startsWith('ficha')), { rootMargin: '-40px 0px 0px 0px' }); io.observe(vit);
  }
  A['hp-step'] = el => { const c = curEnt(); if (!c) return; const k = calcChar(c); c.rec.pv = Math.min(k.pv.total, (c.rec.pv ?? k.pv.total) + (+el.dataset.v)); save(c); render(); showUndo(+el.dataset.v < 0 ? 'Dano aplicado' : 'Cura aplicada'); };
  A['hp-sheet'] = () => modal(`<h3>Vida</h3><form data-form="hp" class="stack"><input name="v" type="number" min="0" inputmode="numeric" placeholder="Valor" aria-label="Valor" autofocus required><div class="row wrap"><button class="btn danger" name="k" value="dano">Dano</button><button class="btn heal" name="k" value="cura">Cura</button><button class="btn ghost" name="k" value="temp">Temporária</button></div></form>`);
  document.addEventListener('submit', () => { if ($('#modal.on form[data-form=hp]')) setTimeout(closeModal, 0); }, true);
  addEventListener('hashchange', () => { if (!location.hash.startsWith('#ficha')) { rbar.classList.remove('on'); document.body.classList.remove('focus'); } if (!location.hash.startsWith('#mesa')) document.body.classList.remove('present'); });
  A.foco = () => { document.body.classList.toggle('focus'); render(); };

  /* ---------- Mesa: linha de turnos, rodadas de condição, dano em área, apresentação ---------- */
  function mesaExtras() {
    const m = meta().mesa, L = m.list, ol = $('#app .init'); const pg = $('#app .page');
    const ctl = pg && pg.querySelector('.row.wrap'); if (ctl) ctl.classList.add('mesa-ctl');
    if (ol && L.length && !pg.querySelector('.turns')) {
      const nxt = L.length ? (m.turn + 1) % L.length : -1;
      ol.insertAdjacentHTML('beforebegin', `<div class="turns" aria-label="Ordem de turnos">${L.map((x, i) => `<span class="${i === m.turn ? 'now' : i === nxt ? 'next' : ''} ${x.pv <= 0 ? 'down' : ''}">${i === m.turn ? 'Agora: ' : i === nxt ? 'Depois: ' : ''}${esc(x.nome)}</span>`).join('')}</div>`);
      const bar = pg.querySelector('.round'); if (bar && !pg.querySelector('[data-act=mesa-area]')) bar.parentElement.insertAdjacentHTML('beforeend', `<button class="btn ghost" data-act="mesa-area">Dano em área</button><button class="btn ghost" data-act="present">Apresentar</button>`);
    }
    pg && pg.querySelectorAll('select[data-mcond]').forEach(s => { if (!s.nextElementSibling || !s.nextElementSibling.classList.contains('mrod')) s.insertAdjacentHTML('afterend', `<input class="mrod" type="number" min="0" max="20" inputmode="numeric" placeholder="rod." aria-label="Rodadas da condição (0 = sem limite)">`); });
    if (!$('.present-x')) document.body.insertAdjacentHTML('beforeend', '<button class="btn present-x" data-act="present">Sair da apresentação</button>');
  }
  document.addEventListener('change', ev => { const s = ev.target; if (s.dataset && s.dataset.mcond != null && s.value) { const n = +(s.nextElementSibling && s.nextElementSibling.value) || 0; if (n > 0) { const o = document.createElement('option'); o.value = o.textContent = `${s.value} (${n})`; s.appendChild(o); s.value = o.value; } } }, true);
  const _next = A['mesa-next'];
  A['mesa-next'] = function () { const m = meta(), r0 = m.mesa.round; _next.apply(this, arguments); const m2 = meta(); if (m2.mesa.round > r0) { let mud = false; m2.mesa.list.forEach(x => { x.conds = x.conds.map(c => { const g = /^(.*) \((\d+)\)$/.exec(c); if (!g) return c; mud = true; const n = +g[2] - 1; return n > 0 ? `${g[1]} (${n})` : null; }).filter(Boolean); }); if (mud) { save(m2); render(); toast('Nova rodada: condições com prazo foram atualizadas'); } } };
  A['mesa-area'] = () => { const L = meta().mesa.list; modal(`<h3>Dano em área</h3><form data-form="mesa-area" class="stack"><fieldset class="stack"><legend>Alvos</legend>${L.map((x, i) => `<label class="chk"><input type="checkbox" name="t" value="${i}" ${x.pv > 0 ? 'checked' : ''}> ${esc(x.nome)} <span class="muted">${x.pv}/${x.max}</span></label>`).join('')}</fieldset><label class="fld"><span>Dano</span><input name="v" type="number" min="0" inputmode="numeric" required></label><label class="chk"><input type="checkbox" name="meio"> Metade do dano (sucesso no TR)</label><button class="btn danger">Aplicar dano</button></form>`); };
  A['form:mesa-area'] = (f, d) => { const m = meta(), v = +d.get('v') || 0, dano = d.get('meio') ? Math.floor(v / 2) : v; const alvos = d.getAll('t').map(Number); alvos.forEach(i => { const x = m.mesa.list[i]; if (x) x.pv -= dano; }); save(m); closeModal(); render(); showUndo(`${dano} de dano em ${alvos.length} alvo(s)`); };
  A.present = () => { document.body.classList.toggle('present'); scrollTo(0, 0); };

  /* ---------- busca global (Ctrl/⌘ K) ---------- */
  const KIND = { char: ['Feiticeiro', 'ficha'], threat: ['Ameaça', 'ameaca'], summon: ['Invocação', 'invocacao'], item: ['Forja', 'forja'] };
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  let gsSel = 0, gsRes = [];
  A.gsearch = () => { modal(`<div class="gs"><h3>Buscar</h3><input id="gs-q" type="search" placeholder="Ficha, ameaça, regra, condição…" aria-label="Buscar no site" autocomplete="off"><ul id="gs-r" role="listbox" aria-label="Resultados"></ul><p class="muted">Setas para escolher, Enter para abrir.</p></div>`); paintGs(''); setTimeout(() => { const q = $('#gs-q'); q && q.focus(); }, 30);  if (!S.catOk) catCarrega().then(() => { const q = $('#gs-q'); if (q) paintGs(q.value); }); };   /* D-01: as regras da busca chegam com o catálogo */
  function paintGs(q) {
    const n = norm(q); gsSel = 0;
    const ents = Object.values(S.ents).filter(e => !e.deleted && KIND[e.kind] && (!n || norm(e.nome).includes(n))).slice(0, 8).map(e => ({ t: KIND[e.kind][0], n: e.nome || 'Sem nome', go: () => e.kind === 'item' ? go('forja') : go(KIND[e.kind][1] + '-' + e.id, e.id) }));
    const rules = n.length >= 2 ? S.cat.filter(e => norm(e.n).includes(n)).slice(0, 12).map(e => ({ t: 'Regra', n: tc(e.n), s: fonte(e), go: () => { S.ui.comp = e.n; S.ui.compc = ''; go('compendio'); } })) : [];
    const secs = NAV.filter(([r, l]) => !n || norm(l).includes(n)).map(([r, l]) => ({ t: 'Seção', n: l, go: () => go(r) }));
    gsRes = [...ents, ...secs, ...rules];
    const ul = $('#gs-r'); if (!ul) return;
    ul.innerHTML = gsRes.length ? gsRes.map((r, i) => `<li><button role="option" aria-selected="${i === gsSel}" data-act="gs-go" data-i="${i}"><em>${r.t}</em><span>${esc(r.n)}${r.s ? ` <span class="src">${esc(r.s)}</span>` : ''}</span></button></li>`).join('') : '<li class="muted">Nada encontrado. Tente outra palavra.</li>';
  }
  A['gs-go'] = el => { const r = gsRes[+el.dataset.i]; if (r) { closeModal(); r.go(); } };
  document.addEventListener('input', ev => { if (ev.target.id === 'gs-q') paintGs(ev.target.value); });

  /* ---------- atalhos de teclado ---------- */
  const typing = () => { const a = document.activeElement; return a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable); };
  document.addEventListener('keydown', ev => {
    const k = ev.key, mod = ev.ctrlKey || ev.metaKey;
    if (mod && k.toLowerCase() === 'k') { ev.preventDefault(); A.gsearch(); return; }
    if ($('#gs-q') && document.activeElement && document.activeElement.id === 'gs-q') {
      if (k === 'ArrowDown' || k === 'ArrowUp') { ev.preventDefault(); gsSel = clamp(gsSel + (k === 'ArrowDown' ? 1 : -1), 0, Math.max(0, gsRes.length - 1)); $$('#gs-r [role=option]').forEach((b, i) => b.setAttribute('aria-selected', i === gsSel)); const b = $$('#gs-r [role=option]')[gsSel]; b && b.scrollIntoView({ block: 'nearest' }); }
      if (k === 'Enter' && gsRes[gsSel]) { ev.preventDefault(); const r = gsRes[gsSel]; closeModal(); r.go(); }
      return;
    }
    if (k === 'Escape' && $('#modal.on')) { closeModal(); return; }
    if (typing() || ev.altKey) return;
    if (mod && k.toLowerCase() === 'z') { ev.preventDefault(); undo(); return; }
    if (mod) return;
    if (k === '/') { ev.preventDefault(); A.gsearch(); }
    else if (k === '?') A.atalhos();
    else if (k === 't') A.theme();
    else if (k === 'r') { S.ui.tray = !S.ui.tray; paintTray(); }
    else if (k === 'f' && S.route.startsWith('ficha')) A.foco();
    else if (/^[1-8]$/.test(k)) go(NAV[+k - 1][0]);
  });
  A.atalhos = () => modal(`<h3>Atalhos de teclado</h3><div class="keys">
    <span><span class="kbd">Ctrl</span> <span class="kbd">K</span> ou <span class="kbd">/</span></span><span>Buscar fichas, regras e seções</span>
    <span><span class="kbd">Ctrl</span> <span class="kbd">Z</span></span><span>Desfazer a última ação (até 20)</span>
    <span><span class="kbd">1</span>–<span class="kbd">8</span></span><span>Ir para Portão, Feiticeiros, Grimório, Invocações, Forja, Mesa, Compêndio, Arquivo</span>
    <span><span class="kbd">R</span></span><span>Abrir ou fechar as rolagens</span>
    <span><span class="kbd">F</span></span><span>Modo foco na ficha em jogo</span>
    <span><span class="kbd">T</span></span><span>Trocar tema</span>
    <span><span class="kbd">Shift</span> / <span class="kbd">Alt</span> ao rolar</span><span>Vantagem / desvantagem</span>
    <span><span class="kbd">?</span></span><span>Esta lista</span></div>`);

  /* ---------- leitura e contraste ---------- */
  A.prefs = () => modal(`<h3>Leitura e contraste</h3><div class="prefs">
    <div><b>Tamanho do texto</b><div class="seg">${[[1, 'Padrão'], [1.12, 'Maior'], [1.25, 'Grande']].map(([v, l]) => `<button class="btn ghost" data-act="pref" data-k="fs" data-v="${v}" aria-pressed="${prefs.fs == v}">${l}</button>`).join('')}</div></div>
    <div><b>Contraste</b><div class="seg">${[[0, 'Padrão'], [1, 'Alto contraste']].map(([v, l]) => `<button class="btn ghost" data-act="pref" data-k="hc" data-v="${v}" aria-pressed="${!!prefs.hc == !!v}">${l}</button>`).join('')}</div></div>
    <div><b>Densidade</b><div class="seg">${[['conf', 'Confortável'], ['comp', 'Compacta']].map(([v, l]) => `<button class="btn ghost" data-act="pref" data-k="dens" data-v="${v}" aria-pressed="${prefs.dens === v}">${l}</button>`).join('')}</div></div>
    <p class="muted">Vale só para este aparelho.</p></div>`);
  A.pref = el => { const k = el.dataset.k, v = el.dataset.v; prefs[k] = k === 'fs' ? +v : k === 'hc' ? !!+v : v; savePrefs(); A.prefs(); };

  /* ---------- PWA ---------- */
  let deferredInstall = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; const n = +(localStorage.getItem('fm:visitas') || 0); if (n >= 2 && !localStorage.getItem('fm:instal-ok')) setTimeout(() => { toast('Dá para instalar o site como app: Mais › Instalar o app'); localStorage.setItem('fm:instal-ok', '1'); }, 4000); });
  A.install = async () => { if (!deferredInstall) return; closeModal(); deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; };
  try { localStorage.setItem('fm:visitas', +(localStorage.getItem('fm:visitas') || 0) + 1); } catch (e) { fmLog('v3.js:191', e); }
  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => { fmLog('v3.js:192', e); }));
  addEventListener('offline', () => toast('Sem conexão: as fichas ficam salvas neste aparelho')); addEventListener('online', () => toast('Conexão de volta'));
})();

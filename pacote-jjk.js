/* Pacotes de ameaças: "Ameaças de Jujutsu Kaisen" (165 fichas, fonte: Grimório F&M, fichafm.com.br).
   - t.ov: valores da ficha original que diferem do cálculo do site; valem enquanto ND, patamar, dificuldade,
     tamanho, atributos e atributo da técnica forem os mesmos da importação (t.ov.sig).
   - t.pacote = { id, ref }: evita duplicar a mesma ficha do pacote.
   - O JSON (data/pacote-jjk.json) só é baixado quando a pessoa abre o pacote. */
'use strict';
const PJ_ID = 'jjk-grimorio', PJ_URL = 'data/pacote-jjk.json', PJ_FONTE = 'Grimório F&M (fichafm.com.br)', PJ_TOTAL = 165;
const PJ = { dados: null, prom: null, erro: '', q: '', pat: '', ori: '', nd0: '', nd1: '', sel: new Set(), ver: -1, pend: null };

/* ---------- valores preservados da ficha original ---------- */
function pjSig(t) { const b = [t.patamar, +t.nd, +t.dif, t.tam, t.attrTec, ['FOR', 'DES', 'CON', 'INT', 'SAB', 'PRE'].map(a => +((t.attrs || {})[a]))]; if (t.attrAcerto) b.push(t.attrAcerto); return JSON.stringify(b); } /* attrAcerto só entra quando existe: fichas antigas mantêm a mesma assinatura */
const pjOvN = t => pjOvTem(t) ? Object.keys(t.ov).filter(x => x !== 'sig').length : 0, pjAj = n => `${n} ${n === 1 ? 'ajuste' : 'ajustes'}`;
function pjOvTem(t) { return !!(t && t.ov && Object.keys(t.ov).some(x => x !== 'sig')); }
function pjOvAtivo(t) { return pjOvTem(t) && !!t.ov.sig && t.ov.sig === pjSig(t); }
function pjAplicaOv(t, k) {
  if (!pjOvAtivo(t)) return k;
  const o = t.ov, rot = 'Ajuste da ficha original' + (t.fonte ? ` (${t.fonte})` : '');
  const adj = (d, v) => !d || v === d.total ? d : { total: v, parts: [...(d.parts || []), [rot, v - d.total]] };
  ['pv', 'def', 'acerto', 'cd', 'aten', 'ini'].forEach(x => { if (o[x] != null && !isNaN(+o[x])) k[x] = adj(k[x], +o[x]); });
  if (o.tr) { k.tr = Object.assign({}, k.tr); Object.entries(o.tr).forEach(([n, v]) => { k.tr[n] = k.tr[n] ? adj(k.tr[n], +v) : { total: +v, parts: [[rot, +v]] }; }); }
  ['bt', 'pe', 'desl', 'guarda', 'rd', 'rdIrr', 'ign', 'pvtAtk', 'parcial', 'total', 'nd'].forEach(x => { if (o[x] != null && !isNaN(+o[x])) k[x] = +o[x]; });
  if (Array.isArray(o.ac)) k.ac = o.ac.map(Number);
  if (o.per) k.perOv = o.per;
  k.ovAtivo = true; return k;
}
const pjCalcBase = calcThreat;
calcThreat = function (t) { return pjAplicaOv(t, pjCalcBase(t)); };
A['pj-ov-limpa'] = () => { const t = curEnt(); if (!t || t.kind !== 'threat') return; t.ov = {}; save(t); render(); toast('Agora todos os valores vêm do cálculo do site.'); };

/* ---------- retratos externos: lazy, sem referrer e com queda para o ícone padrão ---------- */
function pjImgExterna(s) { try { return /^https?:/i.test(s) && new URL(s, location.href).origin !== location.origin; } catch (e) { return false; } }
function pjImgFalhou(im) { const ph = document.createElement('span'); ph.className = /\bava\b/.test(im.className) ? 'ava ph' : 'pj-ph'; ph.setAttribute('lang', 'ja'); ph.setAttribute('aria-hidden', 'true'); ph.textContent = '呪'; im.replaceWith(ph); }
const PJ_SEMRET = 'fm:pjSemRetrato'; function pjSemRet() { try { return localStorage.getItem(PJ_SEMRET) === '1'; } catch (e) { return false; } }
function pjImgTag(src, cls) { if (pjSemRet() && pjImgExterna(src)) return `<span class="${/\bava\b/.test(cls || '') ? 'ava ph' : 'pj-ph'}" lang="ja" aria-hidden="true">呪</span>`; return `<img class="${cls || ''}" src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-pj-img="1">`; }
function pjImgs(root) {
  (root || document.getElementById('app') || document).querySelectorAll('img').forEach(im => {
    if (im.dataset.pjImg === '2') return; const s = im.getAttribute('src') || '';
    if (im.dataset.pjImg === '1') { im.dataset.pjImg = '2'; im.addEventListener('error', () => pjImgFalhou(im), { once: true }); if (im.complete && !im.naturalWidth) pjImgFalhou(im); return; }
    if (!pjImgExterna(s)) return;
    if (pjSemRet()) { pjImgFalhou(im); return; }
    const n = document.createElement('img'); n.className = im.className; n.alt = im.getAttribute('alt') || ''; n.loading = 'lazy'; n.decoding = 'async'; n.referrerPolicy = 'no-referrer'; n.dataset.pjImg = '2';
    n.addEventListener('error', () => pjImgFalhou(n), { once: true }); n.src = s; im.replaceWith(n);
  });
}

/* ---------- dados do pacote ---------- */
function pjCarrega() {
  if (PJ.dados) return Promise.resolve(PJ.dados);
  if (!PJ.prom) PJ.prom = fetch(PJ_URL).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => {
    const L = (j && Array.isArray(j.ameacas) ? j.ameacas : []).filter(t => t && t.kind === 'threat' && t.pacote && t.pacote.ref);
    if (!L.length) throw new Error('pacote vazio'); PJ.dados = L; PJ.erro = ''; return L;
  }).catch(e => { PJ.prom = null; PJ.erro = e.message || 'erro'; throw e; });
  return PJ.prom;
}
function pjMapa() { const m = new Map(); list('threat').forEach(e => { if (e.pacote && e.pacote.id === PJ_ID && e.pacote.ref && !m.has(e.pacote.ref)) m.set(e.pacote.ref, e); }); return m; }
function pjNova(i) { const t = JSON.parse(JSON.stringify(PJ.dados[i])); t.id = uid(); t.created = Date.now(); return t; }
function pjFiltrados() {
  const q = typeof norm === 'function' ? norm(PJ.q.trim()) : PJ.q.trim().toLowerCase(), n0 = PJ.nd0 === '' ? -Infinity : +PJ.nd0, n1 = PJ.nd1 === '' ? Infinity : +PJ.nd1;
  const nn = s => typeof norm === 'function' ? norm(s) : String(s).toLowerCase();
  const R = []; PJ.dados.forEach((t, i) => { if (q && !nn(t.nome).includes(q)) return; if (PJ.pat && t.patamar !== PJ.pat) return; if (PJ.ori && t.tipo !== PJ.ori) return; if (+t.nd < n0 || +t.nd > n1) return; R.push(i); }); return R;
}
const pjPat = p => (PATAMAR[p] || [p])[0];

/* ---------- Grimório: seção "Pacotes de ameaças" ---------- */
function pjSecao() {
  const pg = $('#app .page'); if (!pg || pg.querySelector('.pj-sec')) return;
  const n = pjMapa().size;
  const html = `<section class="pj-sec" aria-labelledby="pj-sec-h"><h2 id="pj-sec-h">Pacotes de ameaças</h2>
    <a class="pj-card" href="#pacotes"><span class="pj-card-k" lang="ja" aria-hidden="true">呪術</span><span class="pj-card-t"><b>Ameaças de Jujutsu Kaisen</b><span>${PJ_TOTAL} fichas · fonte: ${PJ_FONTE}</span>${n ? `<span class="pj-card-n">${n} já ${n > 1 ? 'adicionadas' : 'adicionada'} ao seu Grimório</span>` : ''}</span><span class="pj-card-go" aria-hidden="true">Abrir</span></a></section>`;
  const pat = [...pg.querySelectorAll(':scope > h2')].find(h => /^Patamares/.test(h.textContent.trim()));
  if (pat) pat.insertAdjacentHTML('beforebegin', html); else pg.insertAdjacentHTML('beforeend', html);
}

/* ---------- página do pacote ---------- */
V.pacotes = () => `<div class="page pj-page"><p class="pj-volta"><a href="#grimorio" class="btn ghost sm">Voltar ao Grimório</a></p><h1>Ameaças de Jujutsu Kaisen</h1>
  <p class="lead">${PJ_TOTAL} fichas de ameaça prontas para o seu Grimório. Fonte: ${PJ_FONTE}. Cada ficha guarda os valores da original; se você mudar ND, patamar, dificuldade, tamanho ou atributos, o site volta a calcular pelas tabelas.</p>
  <p class="muted pj-ret-aviso">Os retratos vêm de sites de terceiros (Pinterest, Fandom e outros): o site não guarda cópia, e esses sites podem ver que a imagem foi pedida. <button class="btn ghost sm" data-act="pj-retratos" aria-pressed="${pjSemRet()}">${pjSemRet() ? 'Mostrar retratos' : 'Ocultar retratos'}</button></p>
  <div id="pj-corpo"><p class="muted" role="status">Carregando o pacote…</p></div></div>`;
AFTER.pacotes = () => { pjCarrega().then(() => { if (S.route.split('-')[0] === 'pacotes') pjPinta(); }).catch(() => { const c = $('#pj-corpo'); if (c) c.innerHTML = `<p class="note danger" role="alert">Não foi possível carregar o pacote (${esc(PJ.erro)}). Confira a conexão e tente de novo.</p><button class="btn" data-act="pj-tenta">Tentar de novo</button>`; }); };
A['pj-retratos'] = el => { try { localStorage.setItem(PJ_SEMRET, pjSemRet() ? '0' : '1'); } catch (e) { fmLog('pacote-jjk.js:80', e); } const b = el && el.closest('.pj-ret-aviso'); if (b) { const x = b.querySelector('[data-act="pj-retratos"]'); x.textContent = pjSemRet() ? 'Mostrar retratos' : 'Ocultar retratos'; x.setAttribute('aria-pressed', String(pjSemRet())); } if (PJ.dados) pjPrev(); pjImgs(); toast(pjSemRet() ? 'Retratos externos ocultos.' : 'Retratos externos à mostra.'); };
A['pj-tenta'] = () => { const c = $('#pj-corpo'); if (c) c.innerHTML = '<p class="muted" role="status">Carregando o pacote…</p>'; AFTER.pacotes(); };

function pjPinta() {
  const c = $('#pj-corpo'); if (!c || !PJ.dados) return;
  const oris = [...new Set(PJ.dados.map(t => t.tipo))].sort((a, b) => a.localeCompare(b, 'pt'));
  const pats = Object.keys(PATAMAR).filter(p => PJ.dados.some(t => t.patamar === p));
  c.innerHTML = `<div class="pj-filtros" role="search" aria-label="Filtrar as ameaças do pacote">
    <label class="fld pj-q"><span>Buscar por nome</span><input type="search" id="pj-q" value="${esc(PJ.q)}" placeholder="Jogo, Mahito, Toji…" autocomplete="off"></label>
    <label class="fld"><span>Patamar</span><select id="pj-pat"><option value="">Todos</option>${pats.map(p => `<option value="${p}" ${PJ.pat === p ? 'selected' : ''}>${esc(pjPat(p))}</option>`).join('')}</select></label>
    <label class="fld"><span>Origem</span><select id="pj-ori"><option value="">Todas</option>${oris.map(o => `<option ${PJ.ori === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>
    <fieldset class="pj-nd"><legend>Faixa de ND</legend><label class="fld"><span>De</span><input type="number" id="pj-nd0" min="1" max="30" inputmode="numeric" value="${esc(PJ.nd0)}"></label><label class="fld"><span>Até</span><input type="number" id="pj-nd1" min="1" max="30" inputmode="numeric" value="${esc(PJ.nd1)}"></label></fieldset>
    <button class="btn ghost sm pj-limpa" data-act="pj-limpa">Limpar filtros</button></div>
  <div class="pj-barra"><p id="pj-cont" class="muted" role="status" aria-live="polite"></p><div class="row wrap"><button class="btn sm" data-act="pj-add-sel" id="pj-bsel">Adicionar selecionadas</button><button class="btn ghost sm" data-act="pj-add-todas" id="pj-btodas">Adicionar todas</button><button class="btn ghost sm" data-act="pj-marca" id="pj-bmarca">Marcar todas da lista</button></div></div>
  <div class="pj-grade"><ul class="pj-lista" id="pj-lista" aria-label="Ameaças do pacote"></ul><section class="pj-prev" id="pj-prev" tabindex="-1" aria-label="Prévia da ficha"></section></div>`;
  pjLista(); pjPrev();
}
function pjLista() {
  const ul = $('#pj-lista'); if (!ul) return;
  const F = pjFiltrados(), M = pjMapa();
  ul.innerHTML = F.length ? F.map(i => { const t = PJ.dados[i], ja = M.get(t.pacote.ref), id = 'pj-c-' + i;
    return `<li class="pj-it g${t.grau}${ja ? ' ja' : ''}${PJ.ver === i ? ' on' : ''}"><input type="checkbox" id="${id}" data-pj-i="${i}" ${PJ.sel.has(i) ? 'checked' : ''}><label for="${id}"><b>${esc(t.nome)}</b><span class="muted">${esc(pjPat(t.patamar))} · ND ${t.nd} · ${esc(t.tipo)}</span></label>${ja ? '<span class="pj-ja">Já adicionada</span>' : ''}<button class="btn ghost sm" data-act="pj-ver" data-i="${i}" aria-label="Ver a ficha de ${esc(t.nome)}"${PJ.ver === i ? ' aria-current="true"' : ''}>Ver</button></li>`; }).join('') : '<li class="pj-vazio muted">Nenhuma ameaça com esses filtros.</li>';
  const nSel = PJ.sel.size;
  const cont = $('#pj-cont'); if (cont) cont.textContent = `${F.length} de ${PJ.dados.length} na lista · ${nSel} ${nSel === 1 ? 'selecionada' : 'selecionadas'} · ${M.size} já no seu Grimório`;
  const bs = $('#pj-bsel'); if (bs) { bs.textContent = `Adicionar selecionadas (${nSel})`; bs.disabled = !nSel; }
  const bt = $('#pj-btodas'); if (bt) { bt.textContent = `Adicionar todas (${F.length})`; bt.disabled = !F.length; }
  const bm = $('#pj-bmarca'); if (bm) { const todas = F.length && F.every(i => PJ.sel.has(i)); bm.textContent = todas ? 'Desmarcar as da lista' : 'Marcar todas da lista'; bm.disabled = !F.length; bm.setAttribute('aria-pressed', todas ? 'true' : 'false'); }
}
function pjPrev() {
  const box = $('#pj-prev'); if (!box) return;
  if (PJ.ver < 0 || !PJ.dados[PJ.ver]) { box.innerHTML = '<p class="muted pj-prev-vazio">Escolha <b>Ver</b> em uma ameaça para conferir a ficha antes de adicionar.</p>'; return; }
  const t = PJ.dados[PJ.ver], ja = pjMapa().get(t.pacote.ref);
  let bloco = ''; try { bloco = S.gm ? threatBlock(t, calcThreat(t)) : '<p class="note danger">As tabelas do Grimório não carregaram. Recarregue a página para ver a prévia.</p>'; } catch (e) { bloco = '<p class="note danger">Não foi possível montar a prévia desta ficha.</p>'; }
  box.innerHTML = `<div class="pj-prev-top">${t.img ? pjImgTag(t.img, 'pj-ret') : '<span class="pj-ph" lang="ja" aria-hidden="true">呪</span>'}<div><p class="pj-prev-n">${esc(t.nome)}</p><p class="muted">${esc(pjPat(t.patamar))} · ND ${t.nd} · ${esc(t.tipo)}${t.conceito ? ' · ' + esc(t.conceito.replace(/^Origem: /, '')) : ''}</p><p class="muted">Fonte: ${esc(t.fonte || PJ_FONTE)}</p></div></div>
    <div class="row wrap pj-prev-acts">${ja ? `<span class="pj-ja">Já adicionada</span><a class="btn sm" href="#ameaca-${esc(ja.id)}">Abrir a minha</a><button class="btn ghost sm" data-act="pj-atualiza" data-i="${PJ.ver}">Atualizar com o pacote</button>` : `<button class="btn sm" data-act="pj-add1" data-i="${PJ.ver}">Adicionar esta</button>`}</div>${bloco}`;
  pjImgs(box);
}

/* ---------- eventos da página ---------- */
function pjFiltroEv(ev) {
  const el = ev.target; if (!el || !el.closest || !el.closest('.pj-page')) return;
  const K = { 'pj-q': 'q', 'pj-pat': 'pat', 'pj-ori': 'ori', 'pj-nd0': 'nd0', 'pj-nd1': 'nd1' }[el.id];
  if (K) { if (PJ[K] === el.value) return; /* "change" ao sair do campo não redesenha a lista (o toque seguinte cairia num botão já trocado) */ PJ[K] = el.value; }
  else if (el.dataset.pjI != null && el.type === 'checkbox') { if (ev.type !== 'change') return; const i = +el.dataset.pjI; el.checked ? PJ.sel.add(i) : PJ.sel.delete(i); pjLista(); const n = document.getElementById('pj-c-' + i); if (n) n.focus(); return; }
  else return;
  pjLista();
}
document.addEventListener('input', pjFiltroEv); document.addEventListener('change', pjFiltroEv);
A['pj-limpa'] = () => { PJ.q = PJ.pat = PJ.ori = PJ.nd0 = PJ.nd1 = ''; pjPinta(); const q = $('#pj-q'); if (q) q.focus(); };
A['pj-marca'] = () => { const F = pjFiltrados(); if (F.length && F.every(i => PJ.sel.has(i))) F.forEach(i => PJ.sel.delete(i)); else F.forEach(i => PJ.sel.add(i)); pjLista(); const b = $('#pj-bmarca'); if (b) b.focus(); };
A['pj-ver'] = el => { PJ.ver = +el.dataset.i; pjLista(); pjPrev(); const p = $('#pj-prev'); if (p) { p.focus({ preventScroll: true }); if (matchMedia('(max-width:899px)').matches || p.getBoundingClientRect().top > innerHeight * .6) p.scrollIntoView({ block: 'start', behavior: 'smooth' }); } };

/* adicionar uma, atualizar uma */
A['pj-add1'] = el => { const i = +el.dataset.i, t = PJ.dados[i]; if (!t) return; const ja = pjMapa().get(t.pacote.ref); if (ja) { toast(`${t.nome} já está no seu Grimório.`); pjPrev(); return; }
  save(pjNova(i)); toast(`${t.nome} foi para o seu Grimório.`); pjLista(); pjPrev(); const b = $('#pj-prev .pj-prev-acts a, #pj-prev .pj-prev-acts button'); if (b) b.focus(); };
A['pj-atualiza'] = el => { const i = +el.dataset.i, t = PJ.dados[i]; if (!t) return;
  modal(`<h3>Atualizar ${esc(t.nome)}?</h3><p>A sua cópia volta a ser igual à ficha do pacote. Mudanças que você fez nela (ações, textos, valores) serão perdidas; documentos anexados e etiquetas ficam.</p><div class="row"><button class="btn" data-act="pj-atualiza-ok" data-i="${i}">Atualizar</button><button class="btn ghost" data-act="close-modal">Cancelar</button></div>`); };
function pjSubstitui(e, i) { const n = pjNova(i); n.id = e.id; n.created = e.created || n.created; if ((e.docs || []).length) n.docs = e.docs; if (e.tags) n.tags = e.tags; if (e.share) n.share = e.share; if (e.sh) n.sh = e.sh; save(n); return n; }
A['pj-atualiza-ok'] = el => { const i = +el.dataset.i, t = PJ.dados[i], e = t && pjMapa().get(t.pacote.ref); closeModal(); if (!e) return; pjSubstitui(e, i); toast(`${t.nome} foi atualizada com a versão do pacote.`); pjLista(); pjPrev(); };

/* adicionar várias (selecionadas ou todas da lista), com confirmação */
function pjConfirma(idxs, rotulo) {
  if (!idxs.length) { toast('Nenhuma ameaça para adicionar.'); return; }
  const M = pjMapa(), novas = idxs.filter(i => !M.has(PJ.dados[i].pacote.ref)), jas = idxs.length - novas.length;
  const kb = Math.round(novas.reduce((s, i) => s + JSON.stringify(PJ.dados[i]).length, 0) / 1024), tam = kb >= 1024 ? (kb / 1024).toFixed(1).replace('.', ',') + ' MB' : kb + ' KB';
  PJ.pend = idxs.slice();
  modal(`<h3>${novas.length ? `Adicionar ${novas.length} ${novas.length === 1 ? 'ameaça' : 'ameaças'}?` : 'Todas já estão no seu Grimório'}</h3>
    <p>${rotulo}: ${idxs.length} ${idxs.length === 1 ? 'ficha' : 'fichas'}. ${novas.length ? `<b>${novas.length}</b> ${novas.length === 1 ? 'nova vai' : 'novas vão'} para o seu Grimório.` : ''} ${jas ? `<b>${jas}</b> já ${jas === 1 ? 'estava' : 'estavam'} lá e não ${jas === 1 ? 'será duplicada' : 'serão duplicadas'}.` : ''}</p>
    ${jas ? `<label class="chk"><input type="checkbox" id="pj-upd"> Atualizar também as ${jas} já adicionadas com a versão do pacote (substitui mudanças suas nelas)</label>` : ''}
    ${novas.length ? `<p class="muted">Ocupa cerca de ${tam} neste navegador${store.db ? ' e também é salvo na sua conta' : ''}.</p>` : ''}
    <div class="row"><button class="btn" data-act="pj-add-ok">${novas.length ? `Adicionar ${novas.length}` : 'Continuar'}</button><button class="btn ghost" data-act="close-modal">Cancelar</button></div>`);
}
A['pj-add-sel'] = () => pjConfirma([...PJ.sel].sort((a, b) => a - b), 'Selecionadas');
A['pj-add-todas'] = () => pjConfirma(pjFiltrados(), pjFiltrados().length === PJ.dados.length ? 'Todas do pacote' : 'Todas da lista filtrada');
A['pj-add-ok'] = () => {
  const idxs = PJ.pend || [], upd = !!($('#pj-upd') && $('#pj-upd').checked); PJ.pend = null; closeModal();
  const M = pjMapa(); let n = 0, u = 0;
  idxs.forEach(i => { const t = PJ.dados[i]; if (!t) return; const e = M.get(t.pacote.ref); if (e) { if (upd) { pjSubstitui(e, i); u++; } return; } const nv = pjNova(i); save(nv); M.set(t.pacote.ref, nv); n++; });
  idxs.forEach(i => PJ.sel.delete(i));
  toast(n || u ? [n ? `${n} ${n === 1 ? 'ameaça adicionada' : 'ameaças adicionadas'}` : '', u ? `${u} ${u === 1 ? 'atualizada' : 'atualizadas'}` : ''].filter(Boolean).join(' e ') + ' no seu Grimório.' : 'Nada mudou: todas já estavam no seu Grimório.');
  pjLista(); pjPrev(); const b = $('#pj-bsel'); if (b) (b.disabled ? $('#pj-q') : b).focus();
};

/* ---------- ficha da ameaça: fonte, valores preservados e retrato ---------- */
/* ameaça em jogo: só Editar e Enviar à Mesa ficam à vista; o resto (inclusive o que outros módulos põem na barra) vai para "Mais ações" (R2-14) */
function pjMaisAcoes(pg) {
  const row = pg.querySelector(':scope > .row.wrap'), menu = row && row.querySelector('.th-mais-l'); if (!menu) return;
  const chave = b => (b.dataset.act || b.getAttribute('href') || '') + '|' + b.textContent.trim();
  [...row.children].forEach(b => { if (b.classList.contains('th-mais') || b.matches('[data-act="th-modo"], [data-act="mesa-add"]')) return;
    if ([...menu.children].some(x => chave(x) === chave(b))) b.remove(); else menu.appendChild(b); });
}
function pjFicha() {
  const t = curEnt(); if (!t || t.kind !== 'threat') return; const pg = $('#app .page'); if (!pg) return;
  pjImgs(pg);
  if (t.modo === 'jogo') {
    pjMaisAcoes(pg);
    const sb = pg.querySelector('.statb'); if (sb && (t.fonte || pjOvTem(t)) && !pg.querySelector('.pj-fonte')) sb.insertAdjacentHTML('afterend', `<p class="muted pj-fonte">${t.fonte ? 'Fonte: ' + esc(t.fonte) + '.' : ''}${pjOvAtivo(t) ? ' Valores conferidos com a ficha original.' : ''}</p>`);
    return;
  }
  const at = pjOvAtivo(t), n = pjOvN(t), ant = PJ.ovAnt; PJ.ovAnt = { id: t.id, at };
  if (ant && ant.id === t.id && ant.at && !at && n) toast(`Os ${pjAj(n)} da ficha original deixaram de valer: a ficha mudou e o site voltou a calcular pelas tabelas. Desfaça a mudança para recuperá-los.`);
  const main = pg.querySelector('.wiz-main'); if (!main || main.querySelector('.pj-ov') || !pjOvTem(t)) return;
  const h1 = main.querySelector('h1');
  const html = pjOvAtivo(t)
    ? `<div class="note pj-ov" role="note"><p>${n === 1 ? '1 ajuste segue' : pjAj(n) + ' seguem'} a ficha original${t.fonte ? ` (${esc(t.fonte)})` : ''}, e não o cálculo do site. Toque num número para ver o ajuste. Mudar ND, patamar, dificuldade, tamanho, atributos ou os atributos de Acerto e CD descarta os ${pjAj(n)} (eles voltam se você desfizer a mudança).</p><button class="btn ghost sm" data-act="pj-ov-limpa">Usar os valores calculados pelo site</button></div>`
    : `<div class="note pj-ov" role="note"><p>A ficha mudou desde a importação, então o site está calculando todos os valores pelas tabelas. Os valores da ficha original continuam guardados e voltam se a ficha ficar igual à importada.</p><button class="btn ghost sm" data-act="pj-ov-limpa">Descartar os valores da ficha original</button></div>`;
  if (h1) h1.insertAdjacentHTML('afterend', html); else main.insertAdjacentHTML('afterbegin', html);
}

fmExt.depois('decorate', 'pacote-jjk:pjDecBase', function (base) { try {
    if (base === 'grimorio') { pjSecao(); pjImgs(); }
    else if (base === 'ameaca') pjFicha();
    else if (base === 'pacotes') pjImgs();
  } catch (e) { if (window.console) console.warn('pacote-jjk', e); } });

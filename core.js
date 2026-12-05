/* Santuário — núcleo: estado, armazenamento, dados, rolagens, utilidades de interface */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* segurança: URL de imagem só data:image/, blob:, https: ou caminho relativo; link externo só http(s); id só com letras, números, - e _ */
const safeImg = u => { const s = String(u ?? '').trim(); return /^(data:image\/|blob:|https:\/\/)/i.test(s) || (s && !/^([a-z][\w+.-]*:|\/\/|\\)/i.test(s)) ? esc(s) : ''; };
const safeHref = u => { const s = String(u ?? '').trim(); return /^https?:\/\//i.test(s) ? esc(s) : '#'; };
const safeId = s => /^[\w-]{1,80}$/.test(String(s ?? '')) ? String(s) : '';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/* segurança: ID de link compartilhado (quem tem o ID lê o documento): 128 bits de crypto.getRandomValues, nunca Math.random */
const sidForte = (p = '') => p + Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
const mod = v => Math.floor(((+v || 0) - 10) / 2);
const sig = n => (n >= 0 ? '+' : '−') + Math.abs(n);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ATTRS = [['FOR', 'Força'], ['DES', 'Destreza'], ['CON', 'Constituição'], ['INT', 'Inteligência'], ['SAB', 'Sabedoria'], ['PRE', 'Presença']];
const ATTR_NAME = Object.fromEntries(ATTRS);
const MINOR = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'a', 'o', 'com', 'para', 'por', 'à', 'ao', 'no', 'na']);
const tc = s => String(s || '').toLowerCase().split(' ').map((w, i) => (i && MINOR.has(w)) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
function setPath(o, p, v) { const ks = p.split('.'); if (ks.some(k => k === '__proto__' || k === 'constructor' || k === 'prototype')) return; let a = o; for (let i = 0; i < ks.length - 1; i++) { if (a[ks[i]] == null) a[ks[i]] = /^(0|[1-9]\d{0,3})$/.test(ks[i + 1]) ? [] : {}; a = a[ks[i]]; } /* índice no caminho cria lista (ex.: talentos.0.ch.0 → ch = ['FOR'], não {0:'FOR'}) */ a[ks.at(-1)] = v; }

/* ---------- estado ---------- */
const S = { ents: {}, route: 'portao', cur: null, cat: [], gm: null, log: [], cloud: 'local', ui: {} };
const LS = 'santuario:v1';
/* dados antigos: completa só os campos que faltam com os valores de uma entidade nova (não muda nada que já existe) */
const ENT_NOVO = { char: 'newChar', threat: 'newThreat', summon: 'newSummon', campaign: 'newCampaign' };
function entPreenche(e) { if (e && e.kind === 'meta') return metaSaneia(e); const f = e && window[ENT_NOVO[e.kind]]; if (typeof f !== 'function') { limpaNums(e); return e; } try { const d = f(); Object.keys(d).forEach(k => { if (e[k] === undefined && k !== 'id' && k !== 'mestreUid') e[k] = d[k]; }); entSaneia(e, d); } catch (x) { fmLog('core.js:28', x); } return e; }
/* segurança: dados vindos de fora (arquivo, link, nuvem) com os tipos que o site espera; nunca muda texto, só corrige número, lista e chave inválidos */
/* campos que o site mostra como número sem escapar: tira < > " ' ` & se vierem como texto (nunca acontece em dado legítimo) */
const NUMK = /^(pe|nivel|crit|bonus|qtd|pv|pvt|max|def|rd|ini|nd|grau|x|y|w|h|z|tam|round|turn|rodada|turno|v|r)$/;
function limpaNums(o, n = 0) { if (!o || typeof o !== 'object' || n > 5) return o; if (Array.isArray(o)) { o.forEach(x => limpaNums(x, n + 1)); return o; }
  Object.keys(o).forEach(k => { const v = o[k]; if (k === '__proto__' || k === 'constructor') { delete o[k]; return; } if (typeof v === 'string' && NUMK.test(k) && /[<>"'`&]/.test(v)) o[k] = v.replace(/[<>"'`&]/g, ''); else if (v && typeof v === 'object') limpaNums(v, n + 1); }); return o; }
function entSaneia(e, d) {
  const num = (v, p) => typeof v === 'number' ? v : v == null ? v : Number.isFinite(+v) && String(v).trim() !== '' ? +v : p;
  Object.keys(d).forEach(k => { const t = d[k], v = e[k]; if (k === 'id' || v == null) return;
    if (typeof t === 'number') e[k] = num(v, t);
    else if (typeof t === 'string' && (typeof v === 'number' || typeof v === 'boolean')) e[k] = String(v);
    else if (Array.isArray(t) && typeof v !== 'object') e[k] = t;
    else if (t && typeof t === 'object' && !Array.isArray(t)) { if (typeof v !== 'object') e[k] = t; else Object.keys(t).forEach(j => { if (typeof t[j] === 'number' && v[j] != null) v[j] = num(v[j], t[j]); }); } });
  Object.keys(e).forEach(k => { if (k === '__proto__' || k === 'constructor') delete e[k]; const v = e[k]; if (!Array.isArray(v)) return;
    v.forEach(it => { if (it && typeof it === 'object' && !Array.isArray(it) && 'id' in it && !safeId(it.id)) it.id = uid(); }); }); limpaNums(e);
  const tem = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  if (e.kind === 'char') { if (!Array.isArray(e.niveis) || !e.niveis.every(s => tem(SPECS, s))) e.niveis = (Array.isArray(e.niveis) ? e.niveis.filter(s => tem(SPECS, s)) : []).slice(0, 20); if (!e.niveis.length) e.niveis = ['lutador']; if (!tem(ORIGENS, e.origem) && e.origem !== 'homebrew') e.origem = 'inato'; }
  if (e.kind === 'threat') { if (!tem(PATAMAR, e.patamar)) e.patamar = 'comum'; if (!tem(TAM, e.tam)) e.tam = 'Médio'; }
  if (e.kind === 'summon' && typeof INV_TIPOS === 'object' && !tem(INV_TIPOS, e.tipo)) { if (e.tipoOrig == null && e.tipo != null) e.tipoOrig = String(e.tipo).slice(0, 80); e.tipo = d.tipo; }
  if ((e.kind === 'threat' || e.kind === 'summon') && typeof GRAUS === 'object') e.grau = Math.min(GRAUS.length - 1, Math.max(0, Math.round(+e.grau || 0)));
  return e;
}
/* segurança: meta (Mesa de combate, docs, tema) vindo de fora: só objetos nas listas, números como número, condições como texto */
function metaSaneia(m) { if (!m || typeof m !== 'object') return m; limpaNums(m);
  const n = (v, p) => String(v ?? '').trim() !== '' && Number.isFinite(+v) ? +v : p, obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  if (typeof m.theme !== 'string' || !/^[\w-]{0,40}$/.test(m.theme)) m.theme = '';
  m.docs = (Array.isArray(m.docs) ? m.docs : []).filter(obj); m.docs.forEach(d => { if (!safeId(d.id)) d.id = uid(); });
  if (m.mesaLive != null && !(obj(m.mesaLive) && safeId(m.mesaLive.sid))) delete m.mesaLive;
  if (!obj(m.mesa)) m.mesa = { round: 1, turn: 0, list: [], amb: '' }; const M = m.mesa; M.round = n(M.round, 1); M.turn = n(M.turn, 0); if (typeof M.amb !== 'string') M.amb = '';
  M.list = (Array.isArray(M.list) ? M.list : []).filter(obj);
  M.list.forEach(x => { if (!safeId(x.id)) x.id = uid(); ['ini', 'bonus', 'def', 'pv', 'max'].forEach(k => { if (x[k] != null || k !== 'bonus') x[k] = n(x[k], k === 'max' ? 1 : 0); }); if (typeof x.nome !== 'string') x.nome = String(x.nome ?? '');
    x.conds = (Array.isArray(x.conds) ? x.conds : []).filter(c => typeof c === 'string' || typeof c === 'number').map(String); });
  return m; }
const store = {
  db: null, uidv: null, timers: {}, queue: Promise.resolve(),
  /* armazenamento por entidade no IndexedDB (dados.js): carregar é assíncrono; salvar só marca a entidade e grava em tempo ocioso */
  loadLocal() { return armCarrega(); },
  saveLocal(id) { armSuja(id); },
  async initFirebase() {
    const v = '/__/firebase/10.14.1/';
    for (const f of ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js']) await loadScript(v + f);
    await loadScript('/__/firebase/init.js');
    const auth = firebase.auth(), fs = firebase.firestore(); this.fb = { auth }; this.sb = null;
    const btn = $('#acct'); btn.hidden = false;
    const user = await new Promise(r => { const un = auth.onAuthStateChanged(u => { un(); r(u); }); });
    this.user = user && !user.isAnonymous ? { id: user.uid, email: user.email || user.displayName } : null; btn.textContent = this.user ? 'Conta' : 'Entrar';
    auth.onAuthStateChanged(u => { if ((u && !u.isAnonymous ? u.uid : null) !== (this.user ? this.user.id : null)) location.reload(); });
    /* jogador sem conta num link (ver-, vtt-, aovivo-): login anônimo só para as regras do servidor exigirem login na edição; não vira "conta" */
    const anon = () => { if (!auth.currentUser && /^#(ver|vtt|aovivo)-/.test(location.hash) && auth.signInAnonymously) auth.signInAnonymously().catch(e => { fmLog('core.js:76', e); }); };
    anon(); window.addEventListener('hashchange', anon);
    if (!this.user) return null;
    /* nuvem da conta: users/{uid}/fichas/{id} = { json, updated, rev, at, dev } e imagens grandes em users/{uid}/img/{hash}-{i} */
    const raiz = fs.collection('users').doc(user.uid), col = raiz.collection('fichas'), img = raiz.collection('img'), FV = firebase.firestore.FieldValue;
    return { id: user.uid, nuvem: {
      lista: async () => (await col.get()).docs.map(d => ({ id: d.id, d: d.data() })),
      tx: (id, fn) => fs.runTransaction(async t => { const r = col.doc(id), sn = await t.get(r), res = fn(sn.exists ? sn.data() : null); if (res && res.grava) t.set(r, { ...res.grava, dev: ARM.dev, at: FV.serverTimestamp() }); return res; }),
      ouve: (cb, er) => col.onSnapshot(sn => cb(sn.docChanges().filter(c => c.type !== 'removed' && !(c.doc.metadata && c.doc.metadata.hasPendingWrites)).map(c => ({ id: c.doc.id, d: c.doc.data() }))), er),
      imgTem: async h => (await img.doc(h + '-0').get()).exists,
      imgPoe: async (h, P) => { for (let i = 0; i < P.length; i++) await img.doc(h + '-' + i).set({ d: P[i], i, n: P.length }); },
      imgLe: async h => { const s0 = await img.doc(h + '-0').get(); if (!s0.exists) return null; const d0 = s0.data(), P = [d0.d]; for (let i = 1; i < d0.n; i++) { const s = await img.doc(h + '-' + i).get(); if (!s.exists) return null; P.push(s.data().d); } return P.join(''); } } };
  },
  async initCloud() {
    try {
      const cfg = window.SANTUARIO_CONFIG;
      if (!(/\.(web\.app|firebaseapp\.com)$/.test(location.hostname) || (cfg && cfg.firebase))) return;
      const r = await this.initFirebase(); return armEntrou(r);   /* troca o espaço da conta se precisar e liga a sincronia contínua */
    } catch (e) { S.cloud = typeof ARM === 'object' && ARM.ns !== 'local' ? 'falha' : 'local'; paintCloud(); }
  },
  sync() { return armSync(); },
  /* marca como pendente para a conta e envia 1,5 s depois da última mudança (transação com revisão; ver dados.js) */
  push(id) { armMarca(id); if (!ARM.nuvem) return; clearTimeout(this.timers[id]); this.timers[id] = setTimeout(() => armEnfileira(id), 1500); }
};
function save(e) { if (!e) return; e.updated = Date.now(); S.ents[e.id] = e; store.saveLocal(e.id); store.push(e.id); }
function remove(id) { const e = S.ents[id]; if (!e) return; S.ents[id] = { id, kind: e.kind, deleted: true, updated: Date.now() }; store.saveLocal(id); store.push(id); }
const list = kind => Object.values(S.ents).filter(e => e.kind === kind && !e.deleted).sort((a, b) => (b.updated || 0) - (a.updated || 0));
const ent = id => { const e = S.ents[id]; return e && !e.deleted ? e : null; };
function meta() { let m = S.ents.meta; if (!m || m.deleted) { m = { id: 'meta', kind: 'meta', theme: '', docs: [], mesa: { round: 1, turn: 0, list: [], amb: '' } }; S.ents.meta = m; } m.docs = m.docs || []; m.mesa = m.mesa || { round: 1, turn: 0, list: [], amb: '' }; return m; }
function paintCloud() { const el = $('#cloud'); if (!el) return; const nc = typeof ARM === 'object' ? ARM.conflitos.length : 0, ng = typeof ARM === 'object' ? ARM.grandes.size : 0;
  el.textContent = nc ? (nc === 1 ? '1 conflito: toque para resolver' : nc + ' conflitos: toque para resolver') : S.lsCheio && S.cloud !== 'conta' ? 'Sem espaço: não salvo' : ng ? (ng === 1 ? 'Ficha grande demais para a conta: salva neste aparelho' : ng + ' fichas grandes demais para a conta') : S.cloud === 'conta' ? 'Salvo na sua conta' : S.cloud === 'falha' ? 'Sem conexão: salvo neste aparelho' : S.cloud === 'negado' ? 'A conta recusou: salvo neste aparelho' : S.cloud === 'cota' ? 'Limite da nuvem: salvo neste aparelho' : store.fb && !store.user ? 'Entre para salvar na conta' : 'Salvo neste aparelho';
  el.dataset.s = nc ? 'conflito' : S.cloud; if (nc) { el.dataset.act = 'cf-abrir'; el.setAttribute('role', 'button'); el.tabIndex = 0; } else if (el.dataset.act) { delete el.dataset.act; el.removeAttribute('role'); el.removeAttribute('tabindex'); } }

/* ---------- arquivos locais (IndexedDB) ---------- */
const idb = {
  open() { return this._p || (this._p = new Promise((res, rej) => { try { const r = indexedDB.open('santuario-docs', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } })); },
  async put(k, v) { const d = await this.open(); return new Promise((res, rej) => { const t = d.transaction('f', 'readwrite'); t.objectStore('f').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); },
  async get(k) { const d = await this.open(); return new Promise((res, rej) => { const r = d.transaction('f').objectStore('f').get(k); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async del(k) { const d = await this.open(); return new Promise(res => { const t = d.transaction('f', 'readwrite'); t.objectStore('f').delete(k); t.oncomplete = res; t.onerror = res; }); }
};

/* ---------- dados de regra ---------- */
/* D-01: na abertura só as tabelas do Grimório (24 KB). O catálogo (1 MB) chega quando uma tela precisa dele (catCarrega). */
async function loadData() {
  try { S.gm = await fetch('data/gmtables.json').then(r => r.json()); } catch (e) { fmLog('core.js:loadData', e); S.dataErr = true; }
  S.cat = (window.EXTRA_CAT || []).slice(); S.cat.forEach((e, i) => e.i = i);
}
function catCarrega() {
  if (S.catOk) return Promise.resolve(true);
  return S._catP || (S._catP = fetch('data/catalog.json').then(r => r.json()).then(c => { S.cat = c.concat(window.EXTRA_CAT || []); }, e => { fmLog('core.js:catCarrega', e); S.cat = window.EXTRA_CAT || []; S.dataErr = true; })
    .then(() => { S.cat.forEach((e, i) => e.i = i); S.catOk = true; return true; }));
}
/* telas que abrem sem o catálogo; as demais esperam por ele. Outras cargas sob demanda entram em CARGA (vtt-carga.js: Forjas) */
const CAT_LIVRE = ['portao', 'mapas', 'mapa', 'vtt', 'arquivo', 'saude', 'aovivo', 'publicas'];
const CARGA = [{ precisa: b => !CAT_LIVRE.includes(b), pronto: () => !!S.catOk, carrega: catCarrega }];
const cat = (c, g) => S.cat.filter(e => (Array.isArray(c) ? c.includes(e.c) : e.c === c) && (!g || e.g === g));
const fonte = e => e.b === 'LR' ? 'Livro de Regras p.' + e.p : e.b === 'GM' ? 'Grimório p.' + e.p : e.b === 'EXTRA' ? 'Mecânicas Extras: ' + e.p : 'Homebrew';

/* ---------- rolagens ---------- */
function rollExpr(expr) {
  const src = String(expr).replace(/\s+/g, '').replace(/−/g, '-').toLowerCase(); if (!src) return null;
  const re = /([+-]?)(?:(\d*)d(\d+)(?:k([hl])(\d+))?|(\d+))/g; let m, total = 0, parts = [], used = 0;
  while ((m = re.exec(src))) {
    used += m[0].length; const sg = m[1] === '-' ? -1 : 1;
    if (m[3]) {
      const n = clamp(+m[2] || 1, 1, 100), f = +m[3]; if (f < 1) return null;
      let r = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * f)); let keep = r.map(() => true);
      if (m[4]) { const k = clamp(+m[5], 1, n); const ord = r.map((v, i) => [v, i]).sort((a, b) => m[4] === 'h' ? b[0] - a[0] : a[0] - b[0]); keep = r.map(() => false); ord.slice(0, k).forEach(o => keep[o[1]] = true); }
      const sum = r.reduce((a, v, i) => a + (keep[i] ? v : 0), 0); total += sg * sum;
      parts.push({ t: (sg < 0 ? '−' : parts.length ? '+' : '') + n + 'd' + f, r, keep, f });
    } else { total += sg * +m[6]; parts.push({ t: (sg < 0 ? '−' : parts.length ? '+' : '') + m[6] }); }
  }
  if (used !== src.length || !parts.length) return null;
  return { total, parts };
}
function logRoll(label, html, total, cls) { S.log.unshift({ label, html, total, cls, t: Date.now() }); S.log = S.log.slice(0, 40); paintTray(true); }
function rollD20(bonus, label, mode) {
  const a = 1 + Math.floor(Math.random() * 20), b = 1 + Math.floor(Math.random() * 20);
  const d = mode === 'v' ? Math.max(a, b) : mode === 'd' ? Math.min(a, b) : a;
  const dice = mode ? `<span class="die ${d === a ? '' : 'off'}">${a}</span><span class="die ${d === b && d !== a || (a === b) ? '' : 'off'}">${b}</span>` : `<span class="die">${a}</span>`;
  logRoll(label + (mode === 'v' ? ' (vantagem)' : mode === 'd' ? ' (desvantagem)' : ''), `${dice} ${sig(bonus)}`, d + bonus, d === 20 ? 'crit' : d === 1 ? 'fail' : '');
  return d + bonus;
}
function rollDice(expr, label) {
  const r = rollExpr(expr); if (!r) { toast('Não entendi a rolagem "' + expr + '". Use o formato 2d10+4.'); return null; }
  const html = r.parts.map(p => p.r ? `${esc(p.t)} ${p.r.map((v, i) => `<span class="die ${p.keep[i] ? '' : 'off'} ${v === p.f ? 'max' : ''}">${v}</span>`).join('')}` : esc(p.t)).join(' ');
  logRoll(label || expr, html, r.total, ''); return r.total;
}
function paintTray(open) {
  const t = $('#tray'); if (!t) return; if (open) S.ui.tray = true; const foco = S.ui.tray && document.activeElement && document.activeElement.name === 'x' && t.contains(document.activeElement);
  t.classList.toggle('open', !!S.ui.tray);
  const last = S.log[0];
  t.innerHTML = `<button class="tray-tab" data-act="tray" aria-expanded="${!!S.ui.tray}" aria-label="${last ? `${last.total}, última rolagem. Abrir rolagens` : 'd20, abrir rolagens'}">${last ? `<b>${last.total}</b>` : 'd20'}</button>
  <div class="tray-body" role="log" aria-live="polite">
    <form class="row" data-form="roll"><input name="x" placeholder="2d10+4" aria-label="Rolagem" autocomplete="off"><button class="btn sm">Rolar</button></form>
    ${S.log.length ? S.log.slice(0, 12).map((l, i) => `<div class="roll ${l.cls} ${i === 0 ? 'new' : ''}"><div class="roll-l">${esc(l.label)}</div><div class="roll-d">${l.html}</div><div class="roll-t">${l.total}${l.cls === 'crit' ? '<span class="koku" aria-label="Crítico">黒閃</span>' : ''}</div></div>`).join('') : '<p class="muted">Clique em uma perícia, teste ou ataque para rolar.</p>'}
  </div>`;
  if (foco) { const i = t.querySelector('[name=x]'); if (i) i.focus(); }
}

/* ---------- interface: toast, modal, popover ---------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 3200); }
function modal(html, cls) { const m = $('#modal'), aberto = m.classList.contains('on'); S._mHash = location.hash; if (!aberto) { const a = document.activeElement; S._volta = a && a !== document.body ? { el: a, act: a.dataset && a.dataset.act, id: a.id } : null; }
  m.innerHTML = `<div class="modal-box ${cls || ''}" role="dialog" aria-modal="true" tabindex="-1"><button class="x" data-act="close-modal" aria-label="Fechar">×</button>${html}</div>`; m.classList.add('on');
  const box = $('.modal-box', m), h = $('h2,h3', box); if (h) { h.id = h.id || 'modal-tit'; box.setAttribute('aria-labelledby', h.id); }
  if (!aberto || !m.contains(document.activeElement)) { const f = $('input:not([type=hidden]),select,textarea,button:not(.x),[href]', box); (f || box).focus(); } }
/* foco preso no diálogo enquanto ele estiver aberto (Tab e Shift+Tab circulam dentro) */
document.addEventListener('keydown', ev => { const m = document.getElementById('modal'); if (ev.key !== 'Tab' || !m || !m.classList.contains('on')) return; const F = [...m.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(e => e.offsetParent !== null || e === document.activeElement); if (!F.length) return;
  const i = F.indexOf(document.activeElement); if (!m.contains(document.activeElement)) { ev.preventDefault(); F[0].focus(); } else if (ev.shiftKey && i <= 0) { ev.preventDefault(); F[F.length - 1].focus(); } else if (!ev.shiftKey && i === F.length - 1) { ev.preventDefault(); F[0].focus(); } });
function closeModal() { const m = $('#modal'), estava = m.classList.contains('on'); m.classList.remove('on'); m.innerHTML = ''; S.ui.pick = null; const v = S._volta; S._volta = null;
  if (estava && v) { const el = document.contains(v.el) ? v.el : (v.id && document.getElementById(v.id)) || (v.act && document.querySelector(`[data-act="${v.act}"]`)); if (el && el.focus) el.focus(); } }
/* número derivado com origem: parts = [[rótulo, valor, fonte?]] */
function der(parts) { const p = parts.filter(x => x && x[1] !== 0 || (x && x[2] === 'base')); return { total: parts.reduce((a, x) => a + (x ? x[1] : 0), 0), parts: p }; }
/* D-09: plural certo e número com vírgula */
const plN = (n, um, varios) => `${n} ${+n === 1 ? um : varios}`;
const fmtDec = x => Number(x).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmtN = x => typeof x === 'number' && !Number.isInteger(x) ? String(+x.toFixed(1)).replace('.', ',') : x;
function num(d, label, fmt) { const v = fmt === 'sig' ? String(sig(d.total)).replace('.', ',') : fmtN(d.total) + (fmt || ''); return `<button class="num" data-act="parts" data-label="${esc(label)}" data-parts="${esc(JSON.stringify(d.parts))}" title="Ver de onde vem">${v}</button>`; }
function showParts(el) {
  const parts = JSON.parse(el.dataset.parts || '[]'); const tot = parts.reduce((a, x) => a + x[1], 0);
  const p = $('#pop'); p.innerHTML = `<h4>${esc(el.dataset.label)} ${tot}</h4><ul>${parts.map(x => `<li><span>${esc(x[0])}${x[2] && x[2] !== 'base' ? ` <i>${esc(x[2])}</i>` : ''}</span><b>${sig(x[1])}</b></li>`).join('')}</ul>`;
  const r = el.getBoundingClientRect(); p.classList.add('on');
  const w = p.offsetWidth; p.style.left = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8) + 'px'; p.style.top = (r.bottom + 8 + scrollY) + 'px';
}
function loadScript(src) { loadScript.c = loadScript.c || {}; return loadScript.c[src] || (loadScript.c[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Falha ao carregar ' + src)); document.head.appendChild(s); })); }
async function copyText(t, okMsg) { try { await navigator.clipboard.writeText(t); toast(okMsg || 'Copiado'); } catch (e) { modal(`<h3>Copie o texto</h3><textarea class="code" rows="14" readonly>${esc(t)}</textarea>`); } }
async function download(filename, data) {
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: /\.json$/i.test(filename) ? 'application/json' : /\.ics$/i.test(filename) ? 'text/calendar' : 'text/plain' })); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return; } catch (e) { fmLog('core.js:193', e); }
  copyText(typeof data === 'string' ? data : '', 'Download indisponível aqui: o conteúdo foi copiado');
}
function fileToAvatar(file) { return new Promise((res, rej) => { const img = new Image(); const u = URL.createObjectURL(file); img.onload = () => { const s = 256, c = document.createElement('canvas'); c.width = c.height = s; const m = Math.min(img.width, img.height); c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .82)); }; img.onerror = rej; img.src = u; }); }

/* ---------- seletor do catálogo ---------- */
function pick(opts) { S.ui.pick = Object.assign({ q: '', g: '' }, opts); paintPick(); }
function paintPick() {
  const P = S.ui.pick; if (!P) return;
  const all = S.cat.filter(e => P.cats.includes(e.c) && (!P.filter || P.filter(e)));
  const groups = [...new Set(all.map(e => e.g).filter(Boolean))];
  const q = P.q.toLowerCase();
  const res = all.filter(e => (!P.g || e.g === P.g) && (!q || e.n.toLowerCase().includes(q) || e.t.toLowerCase().includes(q))).slice(0, 60);
  const body = `<h3>${esc(P.title)}</h3>
    <div class="row wrap"><input id="pick-q" placeholder="Buscar por nome ou texto" value="${esc(P.q)}" aria-label="Buscar">
    ${groups.length > 1 ? `<select id="pick-g" aria-label="Grupo"><option value="">Todos os grupos</option>${groups.map(g => `<option ${g === P.g ? 'selected' : ''} value="${esc(g)}">${esc(tc(g))}</option>`).join('')}</select>` : ''}</div>
    <div class="pick-list">${res.map(e => `<article class="rule"><header><h4>${esc(tc(e.n))}</h4><button class="btn sm" data-act="pick-add" data-i="${e.i}">Adicionar</button></header><p class="src">${esc(e.g ? tc(e.g) + ' · ' : '')}${esc(fonte(e))}</p><p class="clampd">${esc(e.t)}</p></article>`).join('') || '<p class="muted">Nada encontrado. Use "Criar em branco" para registrar uma homebrew.</p>'}</div>
    <div class="row"><button class="btn ghost" data-act="pick-custom">Criar em branco (homebrew)</button></div>`;
  if ($('#modal .pick-list')) { $('#modal .pick-list').innerHTML = body.split('<div class="pick-list">')[1].split('</div>\n    <div class="row"><button class="btn ghost"')[0]; }
  else modal(body, 'wide');
}

/* ---------- rotas e eventos ---------- */
const V = {}, A = {}, AFTER = {};
const NAV = [['portao', 'Portão'], ['feiticeiros', 'Feiticeiros'], ['grimorio', 'Grimório'], ['invocacoes', 'Invocações'], ['forja', 'Forja'], ['mesa', 'Mesa'], ['compendio', 'Compêndio'], ['arquivo', 'Arquivo']];
function go(route, cur) { if (cur !== undefined) S.cur = cur; if (location.hash.slice(1) !== route) { S._nav = true; location.hash = route; } S.route = route; render(); scrollTo(0, 0); }
function render() {
  const y = scrollY; const base = S.route.split('-')[0];
  $('#nav').innerHTML = NAV.map(([r, l]) => `<a href="#${r}" class="${base === r || (r === 'feiticeiros' && base === 'ficha') || (r === 'grimorio' && base === 'ameaca') || (r === 'invocacoes' && base === 'invocacao') ? 'on' : ''}">${l}</a>`).join('');
  const falta = CARGA.filter(c => !c.pronto() && c.precisa(base));
  if (falta.length) { $('#app').innerHTML = '<div class="page"><p class="muted" role="status">Abrindo…</p></div>';
    Promise.all(falta.map(c => c.carrega())).then(() => { if (S.route.split('-')[0] === base) render(); }, e => { fmLog('core.js:render-carga', e); if (S.route.split('-')[0] !== base) return; $('#app').innerHTML = '<div class="page"><div class="empty" role="alert"><p>Esta tela não abriu: parte do código não chegou. Confira a conexão e tente de novo.</p><button class="btn" data-act="carga-tenta">' + fi('refazer') + 'Tentar de novo</button> <a class="btn ghost" href="#portao">Voltar ao Início</a></div></div>'; }); return; }
  const v = V[base] || V.portao; let h; try { h = v(); } catch (err0) { let err = err0; try { const ce = curEnt(); if (!ce) throw err0; fmLog('core.js:render-saneia', err0); entPreenche(ce); h = v(); err = null; } catch (e2) { err = err0; } if (err) { h = typeof armSeguro === 'function' ? armSeguro(base, err, v) : (setTimeout(() => { throw err; }, 0), '<div class="page"><h1>Esta tela não abriu</h1></div>'); } } $('#app').innerHTML = h; decorate(base); (AFTER[base] || (() => { }))(); paintCloud(); if (!S._nav) scrollTo(0, y); S._nav = false;
  const on = $('#nav a.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
}
const PG_ART = { feiticeiros: 'feiticeiros', grimorio: 'grimorio', invocacoes: 'invocacoes', forja: 'forja', mesa: 'mesa', compendio: 'compendio', arquivo: 'arquivo' };
const EMPTY_ART = { feiticeiros: 'yuji', grimorio: 'mahito', invocacoes: 'megumi', mesa: 'panda', arquivo: 'nanami1', compendio: 'inu', ficha: 'nobara', ameaca: 'nobara', invocacao: 'nobara' };
/* arte do sistema de design (F6/F10): ilustração da seção, estados vazios ilustrados e o selo "Ficha concluída" */
const ILU_SECAO = { feiticeiros: 'feiticeiros', grimorio: 'grimorio', pacotes: 'grimorio', compendio: 'grimorio', invocacoes: 'forjas', forja: 'forjas', feiticos: 'forjas', dominio: 'forjas', campanha: 'campanha', mesa: 'mesa', arquivo: 'campanha' };
const ILU_VAZIO = { feiticeiros: 'sem-fichas', grimorio: 'sem-ameacas', pacotes: 'sem-ameacas', compendio: 'busca-vazia', ficha: 'erro', ameaca: 'erro', invocacao: 'erro', ver: 'sem-conexao', publicas: 'sem-conexao', aovivo: 'sem-conexao' };
function decorate(base) {
  const ilu = typeof dsIlu === 'function' ? dsIlu : () => '';
  const pg = $('#app .page'); if (pg && PG_ART[base] && !pg.querySelector('.pg-art')) pg.insertAdjacentHTML('afterbegin', `<span class="ink pg-art" style="--m:url(img/sec-${PG_ART[base]}-960.webp);--m2:url(img/sec-${PG_ART[base]}-960.avif)" aria-hidden="true"></span>`);
  const h1 = pg && pg.querySelector(':scope > h1'); if (h1 && ILU_SECAO[base] && !pg.querySelector('.ds-secao')) h1.insertAdjacentHTML('beforebegin', `<span class="ds-secao" aria-hidden="true">${ilu(ILU_SECAO[base])}</span>`);
  $$('#app .empty').forEach(e => { if (!e.querySelector('.ds-vazio')) e.insertAdjacentHTML('afterbegin', `<span class="ds-vazio" aria-hidden="true">${ilu(ILU_VAZIO[base] || 'vazio')}</span>`); });
  $$('#app .steps button > i:not(.ds-marco)').forEach(i => { const bt = i.parentElement; i.classList.add('ds-marco'); i.innerHTML = ilu(bt.classList.contains('on') ? 'passo-atual' : bt.classList.contains('past') ? 'passo-feito' : 'passo-pendente'); });
  if (base === 'ficha') { const c = curEnt(); const alvo = c && c.done && c.modo === 'jogo' && $('#app .fp-brand, #app .sh-id'); if (alvo && !alvo.querySelector('.ds-selo')) alvo.insertAdjacentHTML('beforeend', `<p class="ds-selo"><span aria-hidden="true">${ilu('selo-concluida')}</span>Ficha concluída</p>`); }
}
const tabHtml = e => (e.tab || []).map(t => { const cap = t[0] && t[0].length === 1 && /^§ /.test(t[0][0]) ? t[0][0].slice(2) : ''; const rows = cap ? t.slice(1) : t; return `<div class="tblwrap"><table class="tbl">${cap ? `<caption>${esc(cap)}</caption>` : ''}<thead><tr>${rows[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => r.length === 1 || r.slice(1).every(c => !c) ? `<tr class="tsub"><th colspan="${rows[0].length}">${esc(r[0])}</th></tr>` : `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }).join('');
function curEnt() { return ent(S.cur); }
/* D-04: um registro com defeito não derruba a lista: o cartão dele vira "dado com defeito" (com Excluir) e os outros abrem */
function cardSeguro(e, fn) { try { return fn(e); } catch (x) { fmLog('core.js:cardSeguro', x);
  return `<article class="card card-defeito"><div class="card-main"><span class="ava ph" aria-hidden="true">!</span><div><h3>${esc(typeof e.nome === 'string' && e.nome ? e.nome : 'Sem nome')}</h3><p class="muted">Dado com defeito: este cartão não abriu. Os outros não foram afetados.</p></div></div><div class="card-acts"><button class="btn ghost sm" data-act="ent-del" data-id="${esc(e.id)}">Excluir</button></div></article>`; } }
document.addEventListener('click', ev => {
  const pop = $('#pop'); if (pop.classList.contains('on') && !ev.target.closest('[data-act="parts"]')) pop.classList.remove('on');
  const el = ev.target.closest('[data-act]'); if (!el) { if (ev.target.id === 'modal') closeModal(); return; }
  const f = A[el.dataset.act]; if (f) { if (el.tagName === 'A' || el.tagName === 'BUTTON') ev.preventDefault(); f(el, ev); }
});
document.addEventListener('submit', ev => { ev.preventDefault(); const f = A['form:' + ev.target.dataset.form]; if (!f) return; let d; try { d = new FormData(ev.target, ev.submitter || undefined); } catch (e) { d = new FormData(ev.target); } f(ev.target, d); }); /* com o botão que enviou: Enter e o toque no iPhone (que não foca o botão) não dependem mais de activeElement */
function bindSet(el) {
  const e = el.dataset.ent ? ent(el.dataset.ent) : curEnt(); if (!e) return null;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'number' || el.dataset.num != null) { v = v === '' ? 0 : +v; if (isNaN(v)) v = 0; if (el.min !== '' && el.min != null && v < +el.min) v = +el.min; if (el.max !== '' && el.max != null && el.max !== undefined && el.max !== '' && v > +el.max) v = +el.max; }
  setPath(e, el.dataset.bind, v); save(e); return e;
}
document.addEventListener('input', ev => {
  const el = ev.target;
  if (el.id === 'pick-q') { S.ui.pick.q = el.value; paintPick(); return; }
  if (el.dataset.search) { S.ui[el.dataset.search] = el.value; const f = AFTER['search:' + el.dataset.search]; if (f) f(); return; }
  if (!el.dataset.bind) return;
  if (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio') return;
  bindSet(el); $$('[data-live]').forEach(n => { const f = AFTER['live:' + n.dataset.live]; if (f) n.innerHTML = f(); });
});
document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.id === 'pick-g') { S.ui.pick.g = el.value; paintPick(); return; }
  if (el.dataset.file) { const f = A['file:' + el.dataset.file]; const lim = el.dataset.file === 'docs' || el.dataset.file === 'restaurar' ? 200 : /^(import|gt|issan)$/.test(el.dataset.file) ? 15 : el.dataset.file === 'vt-import' ? 80 : 25; /* vt-import: o .owlbear do Owlbear Legacy vai até 80 MB (o vtt-owlbear.js confere cada formato) */ /* segurança: tamanho máximo em MB por tipo de arquivo */
    if ([...el.files].some(x => x.size > lim * 1048576)) { toast(`Arquivo grande demais (máximo ${lim} MB).`); el.value = ''; return; } if (f && el.files.length) f(el.files, el); el.value = ''; return; }
  if (!el.dataset.bind) return;
  if (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio' || el.type === 'number' || el.dataset.rerender != null) { bindSet(el); render(); }
});
window.addEventListener('hashchange', () => { const md = $('#modal'); if (md && md.classList.contains('on') && S._mHash !== location.hash) closeModal(); /* voltar/avançar não deixa a janela da página anterior aberta */
  const r = location.hash.slice(1) || 'portao'; if (r !== S.route) { S.route = r; if (/^(ficha|ameaca|invocacao|mapa)-/.test(r)) S.cur = r.split('-').slice(1).join('-'); S._nav = true; render(); scrollTo(0, 0); } });
A['close-modal'] = closeModal;
A['carga-tenta'] = () => render();
A.parts = el => showParts(el);
A.tray = () => { S.ui.tray = !S.ui.tray; paintTray(); };
A['form:roll'] = (f, d) => { const x = d.get('x'); if (x) rollDice(x); };
A.go = el => go(el.dataset.r, el.dataset.id);
A.acct = () => { const u = store.user; modal(u ? `<h3>Sua conta</h3><p>Você entrou como <b>${esc(u.email || (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || 'usuário')}</b>. Suas fichas são salvas na conta e aparecem em qualquer aparelho.</p><button class="btn ghost" data-act="logout">Sair</button>` : `<h3>Entrar no Feiticeiros&amp;MaldiçõesOnigiri</h3><p>Entre para salvar suas fichas na conta e abrir em qualquer aparelho. Sem conta, elas ficam só neste navegador.</p><div class="stack">${store.fb ? `<form data-form="fbmail" class="stack"><label class="fld"><span>E-mail</span><input name="email" type="email" required autocomplete="email"></label><label class="fld"><span>Senha (mínimo 6 caracteres)</span><input name="senha" type="password" required minlength="6" autocomplete="current-password"></label><div class="row wrap"><button class="btn" name="k" value="in">Entrar</button><button class="btn ghost" name="k" value="up">Criar conta</button><button class="btn ghost" name="k" value="rs" formnovalidate>Esqueci a senha</button></div></form>${(window.SANTUARIO_CONFIG || {}).firebaseGoogle ? '<button class="btn ghost" data-act="login" data-p="google">Entrar com Google</button>' : ''}` : `<button class="btn" data-act="login" data-p="discord">Entrar com Discord</button><button class="btn ghost" data-act="login" data-p="google">Entrar com Google</button><form data-form="magic" class="stack"><label class="fld"><span>Ou receba um link por e-mail</span><input name="email" type="email" required placeholder="voce@exemplo.com"></label><button class="btn ghost">Enviar link de acesso</button></form>`}</div>`); };
A.login = async el => { if (store.fb) { const p = new firebase.auth.GoogleAuthProvider(); try { await store.fb.auth.signInWithPopup(p); } catch (e) { if (e && /popup/.test(e.code || '')) store.fb.auth.signInWithRedirect(p); else toast('Não foi possível entrar: ' + (e.message || e.code)); } return; } const { error } = await store.sb.auth.signInWithOAuth({ provider: el.dataset.p, options: { redirectTo: location.origin + location.pathname } }); if (error) toast('Não foi possível iniciar o login: ' + error.message); };
A['form:magic'] = async (f, d) => { const { error } = await store.sb.auth.signInWithOtp({ email: d.get('email'), options: { emailRedirectTo: location.origin + location.pathname } }); toast(error ? 'Não foi possível enviar o link: ' + error.message : 'Link enviado. Abra seu e-mail neste aparelho.'); if (!error) closeModal(); };
A['form:fbmail'] = async (f, d) => { const k = d.get('k') || (/^(in|up|rs)$/.test((document.activeElement || {}).value) ? document.activeElement.value : 'in'), em = String(d.get('email')).trim(), pw = String(d.get('senha')), au = store.fb.auth; const msg = { 'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'E-mail ou senha incorretos.', 'auth/user-not-found': 'E-mail ou senha incorretos.', 'auth/email-already-in-use': 'Não foi possível criar a conta com este e-mail. Se ela já existe, use "Entrar" ou "Esqueci a senha".', 'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.', 'auth/invalid-email': 'Confira o e-mail digitado.', 'auth/missing-email': 'Digite o e-mail para receber o link de nova senha.', 'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.' };
  const rsOk = () => toast('Se existir uma conta com ' + em + ', enviamos um link de nova senha. Confira também o spam.');
  try { if (k === 'rs') { await au.sendPasswordResetEmail(em); rsOk(); } else if (k === 'up') await au.createUserWithEmailAndPassword(em, pw); else await au.signInWithEmailAndPassword(em, pw); } catch (e) { if (k === 'rs' && e.code === 'auth/user-not-found') { rsOk(); return; } toast(msg[e.code] || 'Não foi possível entrar. Tente de novo em instantes.'); } };
A.logout = () => armSair();   /* pergunta se mantém ou apaga a cópia deste aparelho (as contas ficam separadas) */
A.theme = () => { const m = meta(); const dark = document.documentElement.dataset.theme === 'dominio'; m.theme = dark ? 'livro' : 'dominio'; save(m); applyTheme(); };
function applyTheme() { const t = meta().theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dominio' : 'livro'); document.documentElement.dataset.theme = t; }
A['pick-add'] = el => { const e = S.cat[+el.dataset.i]; S.ui.pick.on({ n: tc(e.n), t: e.t, src: fonte(e), g: e.g || '' }); el.textContent = 'Adicionado'; el.disabled = true; };
A['pick-custom'] = () => { const on = S.ui.pick.on; closeModal(); on({ n: 'Nova homebrew', t: '', src: 'Homebrew', g: '', hb: true }); render(); };

/* E-10: no HTML, o ✦ entre itens é só enfeite: some para o leitor de tela, que ouve uma vírgula */
const starHtml = s => String(s).replace(/ ✦ /g, '<span class="sr-only">,</span> <span class="star-i" aria-hidden="true">✦</span> ');
/* selo: progresso circular que se desenha */
function seal(done, total, complete) {
  const C = 2 * Math.PI * 44, f = total ? done / total : 0;
  return `<svg class="seal ${complete ? 'done' : ''}" viewBox="0 0 100 100" role="img" aria-label="${complete ? `Todos os ${total} passos concluídos` : `Passo ${done} de ${total}`}">
    <circle cx="50" cy="50" r="44" class="seal-bg"/><circle cx="50" cy="50" r="44" class="seal-fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f)}" transform="rotate(-90 50 50)"/>
    <circle cx="50" cy="50" r="35" class="seal-in"/>${Array.from({ length: total }, (_, i) => { const a = (i / total) * 2 * Math.PI - Math.PI / 2; return `<line class="seal-tick ${i < done ? 'on' : ''}" x1="${50 + 35 * Math.cos(a)}" y1="${50 + 35 * Math.sin(a)}" x2="${50 + 44 * Math.cos(a)}" y2="${50 + 44 * Math.sin(a)}"/>`; }).join('')}
    <text x="50" y="${complete ? 61 : 58}" text-anchor="middle" class="seal-t">${complete ? '完' : done}</text></svg>`;
}
/* listas editáveis genéricas: data-act="li-add|li-del" data-path="feiticos" */
A['li-del'] = el => { const e = curEnt(); const arr = getPath(e, el.dataset.path); arr.splice(+el.dataset.i, 1); save(e); render(); };
A['li-add'] = el => { const e = curEnt(); let arr = getPath(e, el.dataset.path); if (!arr) { arr = []; setPath(e, el.dataset.path, arr); } arr.push(JSON.parse(el.dataset.tpl || '{}')); arr.at(-1).id = uid(); save(e); render(); };
function field(label, bind, val, o = {}) {
  /* o.bindAttr troca o data-bind por outro atributo, o.bindNome só o nome dele; o.pre entra logo depois do nome da tag (F9: no lugar de .replace no HTML pronto) */
  const a = `${o.bindAttr != null ? o.bindAttr : `${o.bindNome || 'data-bind'}="${bind}"`} ${o.ent ? `data-ent="${o.ent}"` : ''} ${o.rr ? 'data-rerender' : ''}`, pre = o.pre ? ' ' + o.pre : '';
  let inp;
  if (o.opts) inp = `<select${pre} ${a}>${o.opts.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
  else if (o.area) inp = `<textarea${pre} ${a} rows="${o.area}" placeholder="${esc(o.ph || '')}">${esc(val)}</textarea>`;
  else inp = `<input${pre} ${a} type="${o.type || 'text'}" value="${esc(val)}" placeholder="${esc(o.ph || '')}" ${o.min != null ? `min="${o.min}"` : ''} ${o.max != null ? `max="${o.max}"` : ''} ${o.type === 'number' ? 'inputmode="numeric"' : ''}>`;
  return `<label class="fld ${o.cls || ''}"><span>${esc(label)}</span>${inp}</label>`;
}

/* pacote do site para hospedagem externa */
V.pacote = () => `<div class="page narrow"><h1>Pacote</h1><p id="pk-st">Preparando…</p><div class="row wrap" id="pk-b"></div></div>`;
AFTER.pacote = async () => { try { const names = ['index.html', 'config.js', 'core.js', 'extras.js', 'player.js', 'world.js', 'docs.js', 'data/catalog.json', 'data/gmtables.json']; const o = {}; for (const n of names) o[n] = await (await fetch(n)).text();
  const gz = new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let bin = ''; for (let i = 0; i < gz.length; i += 0x8000) bin += String.fromCharCode.apply(null, gz.subarray(i, i + 0x8000)); const b64 = btoa(bin).replace(/(.{76})/g, '$1\n'); const lines = b64.split('\n'), per = 900; S.ui.pk = []; for (let i = 0; i < lines.length; i += per) S.ui.pk.push(lines.slice(i, i + per).join('\n') + '\n');
  $('#pk-st').textContent = `PRONTO ${S.ui.pk.length} partes ${b64.length} bytes`; $('#pk-b').innerHTML = S.ui.pk.map((_, i) => `<button class="btn" data-act="pk" data-i="${i}">Copiar parte ${i + 1}</button>`).join(''); } catch (e) { $('#pk-st').textContent = 'ERRO ' + e.message; } };
A.pk = async el => { try { await navigator.clipboard.writeText(S.ui.pk[+el.dataset.i]); el.textContent = 'Copiada ' + (+el.dataset.i + 1); } catch (e) { el.textContent = 'Falhou: ' + e.message; } };

/* E-09: "Pular para o conteúdo" leva o foco ao conteúdo sem trocar a rota (o site navega pelo hash) */
document.addEventListener('click', ev => { const a = ev.target.closest && ev.target.closest('a[data-pular]'); if (!a) return; ev.preventDefault(); const m = document.getElementById('app'); if (m) { m.focus(); m.scrollIntoView(); } });

/* Dados do aparelho e da conta (frente F3).
   - Armazenamento: um registro por entidade no IndexedDB (um banco por espaço: sem conta = "local", cada conta = "u-<uid>").
     save() só marca a entidade; a gravação acontece em tempo ocioso e só do que mudou. Ao fechar a aba, um diário síncrono
     guarda o que ainda não foi gravado. Outras abas recebem as mudanças (BroadcastChannel).
   - Sincronia: users/{uid}/fichas/{id} = { json, updated, rev, at, dev }. Cada gravação é uma transação que confere a revisão
     (rev) que este aparelho conhece (base). Se outra pessoa/aparelho gravou antes, mescla a três (base, aqui, nuvem) por campo
     e por id em listas; se o mesmo campo mudou dos dois lados, abre o aviso de conflito. Escuta contínua (onSnapshot).
     Imagens grandes vão para users/{uid}/img/{hash}-{i} e o documento guarda só "fmimg:<hash>".
   - Backup completo v2 e restauração que mantém os ids (não duplica). Saúde mostra espaço, permanência e pendências.
   Glossário e desenho: analise/plano_f3_dados.md */
'use strict';
const ARM_IMG = 40000, ARM_MAX = 1000000, ARM_PARTE = 800000, ARM_GAP = 3 * 60 * 1000, ARM_HMAX = 20, ARM_HDIAS = 30;
const ARM = {
  NS_K: 'fm:ns', JOR: 'santuario:jornal:', ns: 'local', db: null, pers: new Map(), sujas: new Set(), tudo: false, metaSuja: false,
  hfila: new Map(), hult: new Map(), hc: new Map(), base: new Map(), bsujas: new Set(), pend: new Set(), lver: new Map(), conflitos: [],
  grandes: new Map(), enviando: new Map(), hcache: new Map(), imgMem: new Map(), imgUp: new Set(), nuvem: null, fila: Promise.resolve(),
  aba: Math.random().toString(36).slice(2), dev: '', bc: null, _ag: null, _gravando: null
};
try { ARM.dev = localStorage.getItem('fm:dev') || (localStorage.setItem('fm:dev', ARM.dev = Math.random().toString(36).slice(2, 12)), ARM.dev); } catch (e) { ARM.dev = 'x'; }

/* ---------- IndexedDB ---------- */
const armNome = ns => ns === 'local' ? 'santuario-dados' : 'santuario-dados-' + ns;
const armNsOk = s => s === 'local' || /^u-[\w-]{1,80}$/.test(String(s || ''));
function armAbre(nome) { return new Promise((res, rej) => { let r; try { r = indexedDB.open(nome, 1); } catch (e) { rej(e); return; }
  r.onupgradeneeded = () => { const d = r.result; ['ents', 'hist', 'base', 'kv', 'img'].forEach(s => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); }); };
  r.onsuccess = () => { const d = r.result; d.onversionchange = () => d.close(); res(d); }; r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('bloqueado')); }); }
function armTx(db, stores, modo, fn) { return new Promise((res, rej) => { let t, out; try { t = db.transaction(stores, modo); out = fn(t); } catch (e) { try { t && t.abort(); } catch (x) { fmLog('dados.js:27', x); } rej(e); return; }
  t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abortado')); }); }
const armReq = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function armTudoDe(db, st) { const t = db.transaction(st), os = t.objectStore(st); const [ks, vs] = await Promise.all([armReq(os.getAllKeys()), armReq(os.getAll())]); const o = {}; ks.forEach((k, i) => { o[k] = vs[i]; }); return o; }
async function armKvDe(db, k) { try { return await armReq(db.transaction('kv').objectStore('kv').get(k)); } catch (e) { return undefined; } }
const armKvLe = k => ARM.db ? armKvDe(ARM.db, k) : Promise.resolve(undefined);
const armPoeKv = (db, k, v) => armTx(db, ['kv'], 'readwrite', t => { t.objectStore('kv').put(v, k); });
function armApagaDb(nome) { return new Promise(res => { try { const r = indexedDB.deleteDatabase(nome); r.onsuccess = r.onerror = r.onblocked = () => res(); } catch (e) { res(); } }); }
const armClone = x => JSON.parse(JSON.stringify(x));
const armObj = x => !!x && typeof x === 'object' && !Array.isArray(x);

/* ---------- carregar o espaço (com a migração dos dados antigos) ---------- */
async function armCarrega() {
  store.carregando = true;
  try {
    let ns = null; try { ns = localStorage.getItem(ARM.NS_K); } catch (e) { fmLog('dados.js:42', e); }
    ARM.ns = armNsOk(ns) ? ns : 'local';
    try { ARM.db = await armAbre(armNome(ARM.ns)); } catch (e) { ARM.db = null; }
    if (!ARM.db) { store._lsFallback = true; armCarregaLS(); return; }
    await armLeEspaco();
    armCanal();
  } finally { store.carregando = false; }
}
/* sem IndexedDB (navegador antigo ou modo privado restrito): o jeito antigo, tudo num item do localStorage */
function armCarregaLS() { try { S.ents = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { S.ents = {}; } if (!armObj(S.ents)) S.ents = {}; armValida(S.ents); }
function armValida(o) { Object.keys(o).forEach(k => { const e = o[k]; if (!armObj(e) || !safeId(k)) delete o[k]; else { if (!e.id || !safeId(e.id)) e.id = k; entPreenche(e); } }); }
async function armLeEspaco() {
  const db = ARM.db; const ents = await armTudoDe(db, 'ents'); const mud = new Set(); let migradas = 0;
  /* 1. diário (vem primeiro: é o estado mais recente deste aparelho): o que não chegou a ser gravado antes de a aba fechar */
  let jor = null; try { jor = localStorage.getItem(ARM.JOR + ARM.ns); } catch (e) { fmLog('dados.js:56', e); }
  let jpend = []; if (jor) { let J = null; try { J = JSON.parse(jor); } catch (e) { fmLog('dados.js:57', e); } if (armObj(J) && armObj(J.e)) { jpend = Array.isArray(J.p) ? J.p : []; J = J.e; }
    if (armObj(J)) { await armTx(db, ['ents'], 'readwrite', t => { const os = t.objectStore('ents'); Object.keys(J).forEach(k => { if (!safeId(k)) return; if (J[k] === null) { delete ents[k]; os.delete(k); } else if (armObj(J[k])) { ents[k] = J[k]; os.put(J[k], k); } }); }); }
    try { localStorage.removeItem(ARM.JOR + ARM.ns); } catch (e) { fmLog('dados.js:59', e); } }
  /* 2. blob antigo do localStorage (versões anteriores do site e #migrar= do endereço antigo): entra o que falta ou é mais novo; o resto vai para o histórico */
  let bruto = null; try { bruto = localStorage.getItem(LS); } catch (e) { fmLog('dados.js:61', e); }
  if (bruto != null) {
    let v = null; try { v = JSON.parse(bruto); } catch (e) { fmLog('dados.js:63', e); }
    if (armObj(v)) Object.keys(v).forEach(k => { const x = v[k]; if (!armObj(x) || !safeId(k) || x.id != null && x.id !== k) return; x.id = k; const cur = ents[k];
      if (!cur || (+x.updated || 0) > (+cur.updated || 0)) { if (cur && !cur.deleted) armHistGuarda(k, cur, 'Versão substituída pela migração'); ents[k] = x; mud.add(k); if (x.kind !== 'meta' && !x.deleted) migradas++; }
      else if (JSON.stringify(x) !== JSON.stringify(cur) && !x.deleted) armHistGuarda(k, x, 'Versão antiga deste aparelho'); });
    await armTx(db, ['ents', 'kv'], 'readwrite', t => { const os = t.objectStore('ents'); mud.forEach(k => os.put(ents[k], k)); t.objectStore('kv').put(bruto, 'legadoBruto'); });
    const conf = await armTudoDe(db, 'ents'); if ([...mud].every(k => k in conf)) { try { localStorage.removeItem(LS); } catch (e) { fmLog('dados.js:68', e); } }
    if (window.__migradas > 0) window.__migradas = migradas;
  }
  /* 3. histórico antigo fm:hist:<id> */
  const hk = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('fm:hist:')) hk.push(k); } } catch (e) { fmLog('dados.js:72', e); }
  if (hk.length) { const H = await armTudoDe(db, 'hist'); const novo = {};
    hk.forEach(k => { const id = k.slice(8); if (!safeId(id)) return; let L = []; try { L = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { fmLog('dados.js:74', e); } if (!Array.isArray(L)) return; novo[id] = armHistJunta(H[id] || [], L.filter(x => armObj(x) && armObj(x.d))); });
    await armTx(db, ['hist'], 'readwrite', t => { Object.keys(novo).forEach(id => t.objectStore('hist').put(novo[id], id)); });
    hk.forEach(k => { try { localStorage.removeItem(k); } catch (e) { fmLog('dados.js:76', e); } }); }
  armValida(ents);
  S.ents = ents; ARM.pers.clear(); Object.keys(ents).forEach(k => ARM.pers.set(k, { ref: ents[k], u: ents[k].updated }));
  ARM.sujas.clear(); ARM.tudo = false;
  const B = await armTudoDe(db, 'base'); ARM.base.clear(); Object.keys(B).forEach(k => { if (armObj(B[k]) && typeof B[k].j === 'string') ARM.base.set(k, { rev: B[k].rev | 0, j: B[k].j }); });
  const p = await armKvDe(db, 'pend'); ARM.pend.clear(); (Array.isArray(p) ? p : []).concat(jpend).forEach(id => safeId(id) && ARM.pend.add(id)); if (jpend.length) ARM.metaSuja = true;
  const c = await armKvDe(db, 'conflitos'); ARM.conflitos.length = 0; (Array.isArray(c) ? c : []).forEach(x => armObj(x) && safeId(x.id) && ARM.conflitos.push(x));
  const u = await armKvDe(db, 'imgUp'); ARM.imgUp = new Set(Array.isArray(u) ? u : []);
  if (hk.length || mud.size) ARM.metaSuja = true;
  setTimeout(() => { try { const d = +localStorage.getItem('fm:histLimpo') || 0; if (Date.now() - d > 86400000) { localStorage.setItem('fm:histLimpo', Date.now()); armLimpaHist(); } } catch (e) { fmLog('dados.js:85', e); } }, 4000);
}

/* ---------- gravar só o que mudou, fora do clique ---------- */
function armSuja(id) { if (id != null) ARM.sujas.add(String(id)); else ARM.tudo = true; armAgenda(); }
function armAgenda() { if (ARM._ag) return; const f = () => { ARM._ag = null; armGrava(); };
  ARM._ag = typeof requestIdleCallback === 'function' ? { i: requestIdleCallback(f, { timeout: 1000 }) } : { t: setTimeout(f, 300) }; }
function armIdsSujas() { const ids = new Set(ARM.sujas); if (ARM.tudo) { Object.keys(S.ents).forEach(id => { const p = ARM.pers.get(id), e = S.ents[id]; if (!p || p.ref !== e || p.u !== (e && e.updated)) ids.add(id); }); ARM.pers.forEach((_, id) => { if (!(id in S.ents)) ids.add(id); }); } return ids; }
let _armAvisou = 0;
function armGrava() {
  if (ARM._ag) { if (ARM._ag.i != null && typeof cancelIdleCallback === 'function') cancelIdleCallback(ARM._ag.i); if (ARM._ag.t) clearTimeout(ARM._ag.t); ARM._ag = null; }
  if (store._lsFallback) return Promise.resolve(armGravaLS());
  if (!ARM.db || store._idbBloqueado) return Promise.resolve();
  if (ARM._gravando) { ARM._denovo = true; return ARM._gravando; }
  const ids = armIdsSujas(); ARM.sujas.clear(); ARM.tudo = false;
  const hq = new Map(ARM.hfila); ARM.hfila.clear(); const bs = new Set(ARM.bsujas); ARM.bsujas.clear(); const meta = ARM.metaSuja; ARM.metaSuja = false;
  if (!ids.size && !hq.size && !bs.size && !meta) return Promise.resolve();
  const snap = [...ids].map(id => [id, S.ents[id]]);
  const p = armTx(ARM.db, ['ents', 'hist', 'base', 'kv'], 'readwrite', t => {
    const os = t.objectStore('ents');
    snap.forEach(([id, e]) => { if (!e) { os.delete(id); return; } try { os.put(e, id); } catch (x) { if (x && x.name === 'DataCloneError') os.put(armClone(e), id); else throw x; } });
    const hs = t.objectStore('hist'); hq.forEach((itens, id) => { const r = hs.get(id); r.onsuccess = () => { let L = Array.isArray(r.result) ? r.result : [];
      itens.forEach(it => { const last = L[L.length - 1]; if (!it.force && last && it.t - last.t < ARM_GAP) return; L.push({ t: it.t, r: it.r, d: it.d }); }); while (L.length > ARM_HMAX) L.shift(); hs.put(L, id); ARM.hc.set(id, L); }; });
    const bo = t.objectStore('base'); bs.forEach(id => { const b = ARM.base.get(id); if (b) bo.put(b, id); else bo.delete(id); });
    if (meta || bs.size) { const kv = t.objectStore('kv'); kv.put([...ARM.pend], 'pend'); kv.put(ARM.conflitos.slice(), 'conflitos'); kv.put([...ARM.imgUp], 'imgUp'); }
  }).then(() => {
    snap.forEach(([id, e]) => { if (e) ARM.pers.set(id, { ref: e, u: e.updated }); else ARM.pers.delete(id); });
    S.lsCheio = false; if (snap.length && ARM.bc) try { ARM.bc.postMessage({ de: ARM.aba, ids: snap.map(x => x[0]), base: [...bs] }); } catch (e) { fmLog('dados.js:112', e); }
    if (!ARM.sujas.size && !ARM.tudo) { try { localStorage.removeItem(ARM.JOR + ARM.ns); } catch (e) { fmLog('dados.js:113', e); } }
    if (snap.length) armPersist();
  }).catch(err => {
    snap.forEach(([id]) => ARM.sujas.add(id)); hq.forEach((it, id) => ARM.hfila.set(id, (ARM.hfila.get(id) || []).concat(it))); bs.forEach(id => ARM.bsujas.add(id)); if (meta) ARM.metaSuja = true;
    S.lsCheio = true; if (Date.now() - _armAvisou > 20000) { _armAvisou = Date.now(); toast(ARM.nuvem ? 'Sem espaço neste navegador: a cópia deste aparelho não foi atualizada, mas a conta continua salvando.' : 'Sem espaço neste navegador: a última mudança NÃO foi salva. Baixe o backup completo em Saúde e apague mapas ou imagens grandes que não usa.'); }
    clearTimeout(ARM._retry); ARM._retry = setTimeout(armAgenda, 4000);
  }).finally(() => { ARM._gravando = null; if (typeof paintCloud === 'function') paintCloud(); if (ARM._denovo || ARM.sujas.size || ARM.hfila.size || ARM.bsujas.size) { ARM._denovo = false; if (!S.lsCheio) armAgenda(); } });
  ARM._gravando = p; return p;
}
function armGravaLS() { try { localStorage.setItem(LS, JSON.stringify(S.ents)); S.lsCheio = false; } catch (e) { S.lsCheio = true; if (Date.now() - _armAvisou > 20000) { _armAvisou = Date.now(); toast('Sem espaço neste navegador: a última mudança NÃO foi salva. Baixe o backup completo em Saúde e apague mapas ou imagens grandes.'); } } ARM.sujas.clear(); ARM.tudo = false; if (typeof paintCloud === 'function') paintCloud(); }
async function armGravaAgora() { for (let i = 0; i < 4; i++) { if (ARM._gravando) { try { await ARM._gravando; } catch (e) { fmLog('dados.js:123', e); } } await armGrava().catch(e => { fmLog('dados.js:123', e); }); if (!ARM.sujas.size && !ARM.tudo && !ARM.hfila.size && !ARM.bsujas.size && !ARM.metaSuja) break; if (S.lsCheio) break; } }
/* diário síncrono ao fechar ou esconder a aba: só o que ainda não foi gravado */
function armDiario() { if (store._lsFallback) { if (ARM.sujas.size || ARM.tudo) armGravaLS(); return; } if (!ARM.db) return; const ids = armIdsSujas(); if (!ids.size && !ARM.metaSuja) return;
  const o = {}; ids.forEach(id => { o[id] = S.ents[id] || null; }); try { localStorage.setItem(ARM.JOR + ARM.ns, JSON.stringify({ e: o, p: [...ARM.pend] })); } catch (e) { fmLog('dados.js:126', e); } armGrava(); }
addEventListener('pagehide', armDiario); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') armDiario(); });
async function armLerLocal() { await armGravaAgora(); return ARM.db ? armTudoDe(ARM.db, 'ents') : JSON.parse(localStorage.getItem(LS) || '{}'); }
/* armazenamento permanente: pede uma vez por aparelho, depois que há algo salvo (o Safari apaga dados de sites sem uso) */
function armPersist(forca) { const N = navigator.storage; if (!N || !N.persist) return Promise.resolve(false); if (store.persistPedido && !forca) return Promise.resolve(false); store.persistPedido = true;
  let ja = false; try { ja = localStorage.getItem('fm:persist') === '1'; localStorage.setItem('fm:persist', '1'); } catch (e) { fmLog('dados.js:131', e); } if (ja && !forca) return Promise.resolve(false);
  return N.persisted().then(p => p || N.persist()).catch(e => (fmLog('dados.js:132', e), false)); }

/* ---------- outras abas do mesmo aparelho ---------- */
function armCanal() { try { if (ARM.bc) ARM.bc.close(); ARM.bc = typeof BroadcastChannel === 'function' ? new BroadcastChannel('santuario-' + ARM.ns) : null; } catch (e) { ARM.bc = null; } if (!ARM.bc) return;
  ARM.bc.onmessage = ev => { const m = ev.data; if (!m || m.de === ARM.aba || !Array.isArray(m.ids)) return; armDeOutraAba(m.ids, m.base || []); }; }
async function armDeOutraAba(ids, bs) { const db = ARM.db; if (!db) return; let mud = false;
  for (const id of ids) { if (!safeId(id) || ARM.sujas.has(id)) continue; const v = await armReq(db.transaction('ents').objectStore('ents').get(id)).catch(e => (fmLog('dados.js:138', e), undefined));
    if (armObj(v)) { S.ents[id] = entPreenche(v); ARM.pers.set(id, { ref: S.ents[id], u: S.ents[id].updated }); } else { delete S.ents[id]; ARM.pers.delete(id); } mud = true; }
  for (const id of bs) { const b = await armReq(db.transaction('base').objectStore('base').get(id)).catch(e => (fmLog('dados.js:140', e), undefined)); if (armObj(b)) ARM.base.set(id, { rev: b.rev | 0, j: b.j }); }
  const p = await armKvDe(db, 'pend'); if (Array.isArray(p)) { ARM.pend.clear(); p.forEach(x => ARM.pend.add(x)); }
  if (mud) { ARM._render = true; armRender(); } }
const armDigitando = () => { const a = document.activeElement; return !!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.closest('#app')); };
function armRender() { if (!ARM._render) return; ARM._render = false; if (armDigitando()) { ARM._rpend = true; return; } render(); }
document.addEventListener('focusout', () => setTimeout(() => { if (ARM._rpend && !armDigitando()) { ARM._rpend = false; render(); } }, 300));

/* ---------- histórico (no IndexedDB) ---------- */
const armHistOk = e => !!e && ['char', 'threat', 'campaign'].includes(e.kind) && !e.sh;
function armHistTira(e) { const b = armClone(e); if (['char', 'threat', 'campaign'].includes(b.kind)) { delete b.retrato; delete b.img; if (b.avatar && String(b.avatar).startsWith('data:')) delete b.avatar; } delete b.share; delete b.sh; return b; }
function armHistPoe(id, it) { ARM.hfila.set(id, (ARM.hfila.get(id) || []).concat([it])); armAgenda(); }
function armHistSnap(e, force) { if (!armHistOk(e)) return; const id = e.id, t = Date.now();
  if (!force && !ARM.pers.has(id)) return;                                   /* sem cópia na criação */
  if (!force && t - (ARM.hult.get(id) || 0) < ARM_GAP) return; ARM.hult.set(id, t);
  let r = ''; try { if (e.kind === 'char') { const k = calcChar(e); r = `Nível ${k.n} · PV ${k.pv.total} · Defesa ${k.def.total}`; } } catch (x) { fmLog('dados.js:154', x); }
  armHistPoe(id, { t, r, d: armHistTira(e), force: !!force }); }
/* guarda uma versão que ia ser substituída (sincronia, migração, conflito): qualquer tipo, sempre */
function armHistGuarda(id, e, rotulo) { if (!armObj(e) || e.deleted) return; armHistPoe(id, { t: Date.now(), r: rotulo || '', d: armHistTira(e), force: true }); }
function armHistJunta(A, B) { const m = new Map(); [...A, ...B].forEach(v => { if (armObj(v) && v.t) m.set(v.t, v); }); return [...m.values()].sort((a, b) => a.t - b.t).slice(-ARM_HMAX); }
async function histCarrega(id) { await armGravaAgora(); if (!ARM.db) return []; const L = await armReq(ARM.db.transaction('hist').objectStore('hist').get(id)).catch(e => (fmLog('dados.js:159', e), undefined)); const R = Array.isArray(L) ? L : []; ARM.hc.set(id, R); return R; }
/* limpeza: histórico de ficha excluída (ou que não existe mais) fica 30 dias, para dar tempo de desfazer */
async function armLimpaHist(agora) { agora = agora || Date.now(); await armGravaAgora(); if (!ARM.db) return 0; const H = await armTudoDe(ARM.db, 'hist'), lim = agora - ARM_HDIAS * 86400000, fora = [];
  Object.keys(H).forEach(id => { const e = S.ents[id], L = Array.isArray(H[id]) ? H[id] : []; if (e && !e.deleted) return; const t = e ? +e.updated || 0 : (L.length ? L[L.length - 1].t : 0); if (t < lim) fora.push(id); });
  if (fora.length) await armTx(ARM.db, ['hist'], 'readwrite', t => fora.forEach(id => t.objectStore('hist').delete(id))); fora.forEach(id => ARM.hc.delete(id)); return fora.length; }

/* ---------- espaços por conta (T-05) ---------- */ /* rascunhos das Forjas também são do espaço: ao trocar, os do espaço "de" ficam à parte (chave@espaço) e voltam os do "para" */ const ARM_RASC = ['fm:forjaRasc', 'ff:rascunho', 'fd:rascunho', 'ff:base']; function armRascTroca(de, para) { try { ARM_RASC.forEach(k => { const v = localStorage.getItem(k), w = localStorage.getItem(k + '@' + para); if (v != null) localStorage.setItem(k + '@' + de, v); else localStorage.removeItem(k + '@' + de); if (w != null) { localStorage.setItem(k, w); localStorage.removeItem(k + '@' + para); } else localStorage.removeItem(k); }); } catch (e) { fmLog('dados.js:165', e); } S.ui.forja = null; if (typeof FF !== 'undefined' && FF) { clearTimeout(FF.t); FF.s = null; FF.ficha = ''; } if (typeof FD !== 'undefined' && FD) { clearTimeout(FD.t); FD.s = null; FD.ficha = ''; } }
async function armTroca(alvo) {
  await armGravaAgora(); try { if (ARM.db) ARM.db.close(); } catch (e) { fmLog('dados.js:167', e); }
  if (alvo !== ARM.ns) armRascTroca(ARM.ns, alvo); ARM.db = null; ARM.ns = alvo; try { localStorage.setItem(ARM.NS_K, alvo); } catch (e) { fmLog('dados.js:168', e); }
  try { ARM.db = await armAbre(armNome(alvo)); } catch (e) { ARM.db = null; }
  if (!ARM.db) { store._lsFallback = true; armCarregaLS(); } else await armLeEspaco();
  armCanal(); render();
}
async function armEntrou(r) {
  const alvo = r ? 'u-' + r.id : 'local', de = ARM.ns;
  if (r && !safeId(r.id)) return;
  if (alvo !== de) { await armTroca(alvo); if (!r && de !== 'local') toast('Você não está mais na conta. As fichas dela ficam guardadas à parte neste aparelho e voltam quando você entrar de novo.'); }
  if (!r) { S.cloud = 'local'; paintCloud(); return; }
  store.db = r.nuvem; store.uidv = r.id; ARM.nuvem = r.nuvem; ARM._deLocal = de === 'local';
  return armSync();
}
/* fichas feitas sem conta: as que já estão na conta (mesmo id) e o meta passam em silêncio; as outras, só se a pessoa quiser */
async function armLeva(L) {
  let ldb; try { ldb = await armAbre(armNome('local')); } catch (e) { return; }
  try {
    const le = await armTudoDe(ldb, 'ents'), nao = new Set((await armKvDe(ldb, 'levaNao')) || []), naNuvem = new Set(L.map(x => x.id)), sil = [], perg = [];
    Object.keys(le).forEach(id => { const e = le[id]; if (!armObj(e) || e.deleted || !safeId(id) || /^sh-/.test(id)) return; if (naNuvem.has(id) || id === 'meta') sil.push(id); else if (!nao.has(id)) perg.push(id); });
    if (sil.length) { const H = await armTudoDe(ldb, 'hist');
      sil.forEach(id => { if (!S.ents[id]) { S.ents[id] = entPreenche(le[id]); armSuja(id); } if (H[id]) H[id].forEach(v => armHistPoe(id, { ...v, force: true })); });
      await armTx(ldb, ['ents', 'hist'], 'readwrite', t => sil.forEach(id => { t.objectStore('ents').delete(id); t.objectStore('hist').delete(id); })); }
    if (perg.length) { ARM._perg = perg.map(id => le[id]); setTimeout(armPergLeva, 0); }
  } finally { ldb.close(); }
}
function armPergLeva() { const L = ARM._perg; if (!L || !L.length) return; const u = store.user || {};
  const nomeK = { char: 'personagem', threat: 'ameaça', summon: 'invocação', campaign: 'campanha', mapa: 'mapa', item: 'item' };
  modal(`<h3>Levar fichas para a sua conta?</h3><p>Neste aparelho há ${L.length} ${L.length === 1 ? 'ficha feita' : 'fichas feitas'} sem conta. Se levar, ${L.length === 1 ? 'ela passa' : 'elas passam'} a ser ${L.length === 1 ? 'salva' : 'salvas'} na conta ${u.email ? '<b>' + esc(u.email) + '</b>' : ''} e ${L.length === 1 ? 'aparece' : 'aparecem'} nos seus outros aparelhos.</p>
  <ul class="arm-lista">${L.slice(0, 12).map(e => `<li>${esc(e.nome || 'Sem nome')} <span class="muted">(${esc(nomeK[e.kind] || e.kind || '')})</span></li>`).join('')}${L.length > 12 ? `<li class="muted">e mais ${L.length - 12}</li>` : ''}</ul>
  <div class="row wrap arm-acts"><button class="btn arm-alvo" data-act="leva-sim">Levar para a conta</button><button class="btn ghost arm-alvo" data-act="leva-nao">Deixar fora da conta</button></div>
  <p class="muted sm">Se deixar fora, elas continuam neste aparelho e aparecem quando você usar o site sem entrar.</p>`); }
A['leva-sim'] = async () => { const L = ARM._perg || []; ARM._perg = null; closeModal(); if (!L.length) return; let ldb; try { ldb = await armAbre(armNome('local')); } catch (e) { fmLog('dados.js:199', e); }
  L.forEach(e => { const x = entPreenche(armClone(e)); S.ents[x.id] = x; armSuja(x.id); store.push(x.id); });
  if (ldb) { await armTx(ldb, ['ents'], 'readwrite', t => L.forEach(e => t.objectStore('ents').delete(e.id))).catch(e => { fmLog('dados.js:201', e); }); ldb.close(); }
  render(); toast(`${L.length} ${L.length === 1 ? 'ficha levada' : 'fichas levadas'} para a conta.`); };
A['leva-nao'] = async () => { const L = ARM._perg || []; ARM._perg = null; closeModal(); try { const ldb = await armAbre(armNome('local')); const v = new Set((await armKvDe(ldb, 'levaNao')) || []); L.forEach(e => v.add(e.id)); await armPoeKv(ldb, 'levaNao', [...v]); ldb.close(); } catch (e) { fmLog('dados.js:203', e); } toast('As fichas continuam só neste aparelho, fora da conta.'); };
function armSair() { const n = ARM.pend.size;
  modal(`<h3>Sair da conta</h3><p>As fichas da conta continuam salvas na nuvem. Neste aparelho elas ficam separadas: depois de sair, o site mostra só as fichas feitas sem conta, e as da conta voltam quando você entrar de novo.</p>
  ${n ? `<p class="arm-aviso" role="alert"><b>${n} ${n === 1 ? 'mudança ainda não chegou' : 'mudanças ainda não chegaram'} à nuvem.</b> Se apagar a cópia deste aparelho agora, ${n === 1 ? 'ela se perde' : 'elas se perdem'}. Conecte-se à internet e espere aparecer "Salvo na sua conta".</p>` : ''}
  <div class="stack arm-acts"><button class="btn arm-alvo" data-act="sair-manter">Sair e manter as fichas neste aparelho</button><button class="btn ghost arm-alvo" data-act="sair-apagar">Sair e apagar as fichas deste aparelho</button><button class="btn ghost arm-alvo" data-act="close-modal">Cancelar</button></div>`); }
async function armDeslogar() { if (ARM.ns !== 'local') armRascTroca(ARM.ns, 'local'); try { localStorage.setItem(ARM.NS_K, 'local'); } catch (e) { fmLog('dados.js:208', e); } try { if (store.fb) await store.fb.auth.signOut(); } catch (e) { fmLog('dados.js:208', e); } location.reload(); }
A['sair-manter'] = async () => { await armGravaAgora(); await armDeslogar(); };
A['sair-apagar'] = async el => { const n = ARM.pend.size; if (n && el.dataset.ok !== '1') { el.dataset.ok = '1'; el.textContent = `Apagar mesmo assim (perde ${n} ${n === 1 ? 'mudança' : 'mudanças'})`; return; }
  const ns = ARM.ns; if (ns === 'local') return armDeslogar(); try { if (ARM.db) ARM.db.close(); } catch (e) { fmLog('dados.js:211', e); } ARM.db = null; store._idbBloqueado = true; await armApagaDb(armNome(ns)); try { localStorage.removeItem(ARM.JOR + ns); ARM_RASC.forEach(k => localStorage.removeItem(k)); } catch (e) { fmLog('dados.js:211', e); } await armDeslogar(); };

/* ---------- mesclagem a três: base (o que os dois conheciam), aqui (este aparelho), nuvem (o outro) ---------- */
function armIgual(a, b) { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => armIgual(x, b[i]));
  const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined); return ka.length === kb.length && ka.every(k => armIgual(a[k], b[k])); }
const armSemUpd = o => { if (!armObj(o)) return o; const c = { ...o }; delete c.updated; return c; };
function armMescla3(b, a, n) {
  const conf = [], cp = x => x === undefined ? undefined : armClone(x);
  const lid = L => Array.isArray(L) && L.every(x => armObj(x) && typeof x.id === 'string' && x.id) && new Set(L.map(x => x.id)).size === L.length;
  function m(bv, av, nv, tb, p) {
    if (armIgual(av, nv)) return cp(av);
    if (tb && armIgual(av, bv)) return cp(nv);
    if (tb && armIgual(nv, bv)) return cp(av);
    if (armObj(av) && armObj(nv) && (bv === undefined || armObj(bv))) { const o = {}, bb = bv || {}; [...new Set([...Object.keys(av), ...Object.keys(nv)])].forEach(k => { if (!p && k === 'updated') return; const r = m(bb[k], av[k], nv[k], tb, p ? p + '.' + k : k); if (r !== undefined) o[k] = r; }); return o; }
    if (tb && lid(av) && lid(nv) && (bv === undefined || lid(bv))) return ml(bv || [], av, nv, p);
    conf.push(p || '(tudo)'); return cp(av);
  }
  function ml(bL, aL, nL, p) { const B = new Map(bL.map(x => [x.id, x])), N = new Map(nL.map(x => [x.id, x])), Aq = new Set(aL.map(x => x.id)), out = [];
    aL.forEach(x => { const bx = B.get(x.id), nx = N.get(x.id); if (nx) out.push(m(bx, x, nx, !!bx, `${p}[${x.id}]`)); else if (!bx || !armIgual(x, bx)) out.push(cp(x)); });
    nL.forEach(x => { if (Aq.has(x.id)) return; const bx = B.get(x.id); if (!bx || !armIgual(x, bx)) out.push(cp(x)); });
    return out; }
  const tb = armObj(b); const ent = m(tb ? b : undefined, a, n, tb, '');
  if (armObj(ent) && armObj(a) && armObj(n)) { const u = Math.max(+a.updated || 0, +n.updated || 0); if (u) ent.updated = u; }
  return { ent, conf };
}

/* ---------- imagens fora do documento (T-08) ---------- */
async function armHash(s) { try { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(h)].slice(0, 20).map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let a = 0x811c9dc5, b = 0x01000193; for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 16777619) >>> 0; b = Math.imul(b + s.charCodeAt(i), 2246822519) >>> 0; } return 'f' + a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0') + s.length.toString(16); } }
function armImgsDe(o) { const L = []; (function w(x, d) { if (d > 10 || !x || typeof x !== 'object') return; for (const k in x) { const v = x[k]; if (typeof v === 'string') { if (v.length > ARM_IMG && v.startsWith('data:image/')) L.push(v); } else if (v && typeof v === 'object') w(v, d + 1); } })(o, 0); return L; }
async function armExterna(e, sobe) { const M = new Map();
  for (const v of armImgsDe(e)) { let h = ARM.hcache.get(v); if (!h) { h = await armHash(v); ARM.hcache.set(v, h); } M.set(v, h); ARM.imgMem.set(h, v); if (sobe) await armSobeImg(h, v); }
  return { j: JSON.stringify(e, (k, v) => typeof v === 'string' && M.has(v) ? 'fmimg:' + M.get(v) : v) }; }
async function armSobeImg(h, v) { if (ARM.imgUp.has(h)) return; const n = ARM.nuvem; if (!n) return;
  if (ARM.db) armTx(ARM.db, ['img'], 'readwrite', t => t.objectStore('img').put(v, h)).catch(e => { fmLog('dados.js:246', e); });
  if (!(await n.imgTem(h))) { const P = []; for (let i = 0; i < v.length; i += ARM_PARTE) P.push(v.slice(i, i + ARM_PARTE)); await n.imgPoe(h, P); }
  ARM.imgUp.add(h); ARM.metaSuja = true; }
async function armImgLe(h) { if (ARM.imgMem.has(h)) return ARM.imgMem.get(h);
  let v = ARM.db ? await armReq(ARM.db.transaction('img').objectStore('img').get(h)).catch(e => (fmLog('dados.js:250', e), undefined)) : undefined;
  if (typeof v !== 'string' && ARM.nuvem) { v = await ARM.nuvem.imgLe(h).catch(e => (fmLog('dados.js:251', e), null)); if (typeof v === 'string' && v.startsWith('data:image/') && await armHash(v) === h) { if (ARM.db) armTx(ARM.db, ['img'], 'readwrite', t => t.objectStore('img').put(v, h)).catch(e => { fmLog('dados.js:251', e); }); ARM.imgUp.add(h); } else v = null; }
  if (typeof v === 'string') { ARM.imgMem.set(h, v); ARM.hcache.set(v, h); } return typeof v === 'string' ? v : null; }
async function armInterna(o) { const refs = new Set(); (function w(x, d) { if (d > 10 || !x || typeof x !== 'object') return; for (const k in x) { const v = x[k]; if (typeof v === 'string') { if (/^fmimg:[0-9a-f]{16,64}$/.test(v)) refs.add(v.slice(6)); } else if (v && typeof v === 'object') w(v, d + 1); } })(o, 0);
  if (!refs.size) return o; const M = new Map(); for (const h of refs) M.set(h, await armImgLe(h));
  (function w(x, d) { if (d > 10 || !x || typeof x !== 'object') return; for (const k in x) { const v = x[k]; if (typeof v === 'string' && /^fmimg:[0-9a-f]{16,64}$/.test(v)) x[k] = M.get(v.slice(6)) || ''; else if (v && typeof v === 'object') w(v, d + 1); } })(o, 0); return o; }

/* ---------- sincronia com a conta (T-02) ---------- */
const armTempo = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => { const e = new Error('tempo'); e.code = 'deadline-exceeded'; r(e); }, ms))]);
const armNaFila = fn => (ARM.fila = ARM.fila.then(fn).catch(e => armErro(e)));
const armDocC = d => ({ rev: d && Number.isInteger(d.rev) ? d.rev : 0, j: d && typeof d.json === 'string' ? d.json : '', updated: d ? +d.updated || 0 : 0 });
function armBase(id, c) { ARM.base.set(id, { rev: c.rev | 0, j: c.j }); ARM.bsujas.add(id); armAgenda(); }
function armPend(id) { ARM.pend.add(id); ARM.metaSuja = true; armAgenda(); }
function armMarca(id) { if (ARM.ns === 'local' || /^sh-/.test(id) || !safeId(id)) return; ARM.lver.set(id, (ARM.lver.get(id) || 0) + 1); if (!ARM.pend.has(id)) armPend(id); }
function armEnfileira(id) { armNaFila(() => armEnvia(id)); }
async function armAplica(id, ent) { const x = entPreenche(await armInterna(ent)); x.id = id; S.ents[id] = x; armSuja(id); ARM._render = true; }
async function armEnvia(id) {
  const n = ARM.nuvem; if (!n || /^sh-/.test(id) || !safeId(id)) return;
  if (ARM.conflitos.some(x => x.id === id)) return;
  const e = S.ents[id]; if (!e) { ARM.pend.delete(id); return; }
  const v0 = ARM.lver.get(id) || 0, b = ARM.base.get(id);
  let x; try { x = await armExterna(e, true); } catch (err) { armErro(err); return; }
  if (x.j.length > ARM_MAX) { armGrande(id, e, x.j.length); return; } if (ARM.grandes.delete(id)) paintCloud();
  ARM.enviando.set(id, x.j); let r;
  try { r = await armTempo(n.tx(id, cur => { const cr = cur && Number.isInteger(cur.rev) ? cur.rev : 0, cj = cur && typeof cur.json === 'string' ? cur.json : null;
      if (cur && cj === x.j) return { igual: 1, rev: cr, j: cj };
      if (!cur || (b && cr === b.rev)) return { grava: { json: x.j, updated: +e.updated || Date.now(), rev: cr + 1 }, rev: cr + 1, j: x.j };
      return { diverge: 1, rev: cr, j: cj }; }), 20000); }
  catch (err) { ARM.enviando.delete(id); armErro(err, id); return; }
  ARM.enviando.delete(id);
  if (r.diverge) { await armConcilia(id, { rev: r.rev, j: r.j }); return; }
  armBase(id, r); if ((ARM.lver.get(id) || 0) === v0) { ARM.pend.delete(id); ARM.metaSuja = true; armAgenda(); }
  S.cloud = 'conta'; paintCloud();
}
async function armConcilia(id, c) {
  if (!safeId(id) || /^sh-/.test(id) || !c.j) return;
  const b = ARM.base.get(id), loc = S.ents[id];
  if (b && b.rev === c.rev && b.j === c.j) return;
  if (ARM.enviando.get(id) === c.j) { armBase(id, c); return; }
  let nuv; try { nuv = JSON.parse(c.j); } catch (e) { return; } if (!armObj(nuv)) return; nuv.id = id;
  if (!loc) { await armAplica(id, nuv); armBase(id, c); return; }
  if (b && !ARM.pend.has(id)) { await armAplica(id, nuv); armBase(id, c); return; }
  const aqui = JSON.parse((await armExterna(loc)).j);
  if (!b) {                                                         /* dados de antes desta versão: sem ancestral comum */
    if (armIgual(armSemUpd(aqui), armSemUpd(nuv))) { armBase(id, c); ARM.pend.delete(id); ARM.metaSuja = true; return; }
    if ((+nuv.updated || 0) >= (+loc.updated || 0)) { armHistGuarda(id, loc, 'Versão deste aparelho substituída na sincronização'); await armAplica(id, nuv); armBase(id, c); ARM.pend.delete(id); ARM.metaSuja = true; }
    else { armHistGuarda(id, await armInterna(armClone(nuv)), 'Versão da nuvem substituída na sincronização'); armBase(id, c); armPend(id); armEnfileira(id); }
    return;
  }
  const base = JSON.parse(b.j), nome = loc.nome || nuv.nome || 'Uma ficha';
  if (aqui.deleted || nuv.deleted) {
    if (aqui.deleted && nuv.deleted) { armBase(id, c); ARM.pend.delete(id); ARM.metaSuja = true; return; }
    if (nuv.deleted) { if (armIgual(armSemUpd(aqui), armSemUpd(base))) { await armAplica(id, nuv); armBase(id, c); ARM.pend.delete(id); ARM.metaSuja = true; return; }
      armBase(id, c); armEnfileira(id); toast(`"${nome}" foi excluída em outro aparelho, mas tinha mudanças aqui: ela foi mantida.`); return; }
    if (armIgual(armSemUpd(nuv), armSemUpd(base))) { armBase(id, c); armEnfileira(id); return; }
    await armAplica(id, nuv); armBase(id, c); ARM.pend.delete(id); ARM.metaSuja = true; toast(`"${nuv.nome || 'Uma ficha'}" foi editada em outro aparelho depois de ser excluída aqui: ela voltou.`); return;
  }
  const r = armMescla3(base, aqui, nuv);
  if (!r.conf.length) { await armAplica(id, r.ent); armBase(id, c); armEnfileira(id); return; }
  armHistGuarda(id, await armInterna(armClone(nuv)), 'Versão de outro aparelho (conflito)');
  const i = ARM.conflitos.findIndex(x => x.id === id), reg = { id, kind: loc.kind, nome, crev: c.rev, cj: c.j, bj: b.j, conf: r.conf.slice(0, 40), t: Date.now() };
  if (i >= 0) ARM.conflitos[i] = reg; else ARM.conflitos.push(reg); ARM.metaSuja = true; armAgenda(); paintCloud();
  if (i < 0) toast(`"${nome}" mudou aqui e em outro aparelho ao mesmo tempo. Toque no aviso de conflito para escolher.`);
}
function armGrande(id, e, tam) { const ja = ARM.grandes.has(id); ARM.grandes.set(id, tam); paintCloud();
  if (!ja) toast(`"${e.nome || 'Esta ficha'}" ficou grande demais para a conta (${armTam(tam)}; o limite é ${armTam(ARM_MAX)}). Ela continua salva neste aparelho. Para sincronizar, diminua o texto dela.`); }
function armTextoErro(err) { const c = err && err.code || '';
  if (c === 'permission-denied' || c === 'unauthenticated') return 'A conta recusou a gravação (sem permissão). As fichas continuam salvas neste aparelho. Saia e entre de novo na conta.';
  if (c === 'resource-exhausted') return 'O limite diário de gravações da nuvem foi atingido. As fichas continuam salvas neste aparelho e sobem quando o limite renovar.';
  if (c === 'invalid-argument') return 'Uma ficha ficou grande demais para a conta. Ela continua salva neste aparelho.';
  return 'Sem conexão com a conta. As fichas continuam salvas neste aparelho e sobem quando a internet voltar.'; }
function armErro(err, id) { const c = err && err.code || '';
  S.cloud = c === 'permission-denied' || c === 'unauthenticated' ? 'negado' : c === 'resource-exhausted' ? 'cota' : c === 'invalid-argument' ? 'grande' : 'falha';
  if (id && c === 'invalid-argument') ARM.grandes.set(id, ARM_MAX + 1);
  if (S.cloud !== 'falha' && Date.now() - (ARM._avErr || 0) > 30000) { ARM._avErr = Date.now(); toast(armTextoErro(err)); }
  paintCloud(); }
function armReenvia() { if (!ARM.nuvem) return; ARM.pend.forEach(id => { if (!ARM.grandes.has(id)) armEnfileira(id); }); }
addEventListener('online', armReenvia); setInterval(() => { if (ARM.nuvem && ARM.pend.size) armReenvia(); }, 30000);
async function armSync() {
  const n = ARM.nuvem; if (!n) return; let L;
  try { L = await armTempo(n.lista(), 15000); } catch (e) { armErro(e); armOuve(); return; }
  if (ARM._deLocal) { ARM._deLocal = false; await armLeva(L); }
  /* mudança local sem marca de pendente (aba fechada no meio da gravação): a ficha é mais nova que a versão que a nuvem conhece */
  for (const [id, b] of ARM.base) { const e = S.ents[id]; if (!e || ARM.pend.has(id)) continue; let u = 0; try { u = +JSON.parse(b.j).updated || 0; } catch (x) { fmLog('dados.js:333', x); } if ((+e.updated || 0) > u) ARM.pend.add(id); }
  S.cloud = 'conta';
  await armNaFila(async () => { for (const x of L) await armConcilia(x.id, armDocC(x.d)); });
  const naNuvem = new Set(L.map(x => x.id));
  Object.keys(S.ents).forEach(id => { const e = S.ents[id]; if (/^sh-/.test(id) || !safeId(id) || naNuvem.has(id)) return; if (e && e.deleted && !ARM.base.has(id)) return; ARM.pend.add(id); });
  ARM.metaSuja = true; armAgenda(); armReenvia(); armOuve(); paintCloud(); armRender();
}
function armOuve() { const n = ARM.nuvem; if (!n || ARM._un) return;
  try { ARM._un = n.ouve(L => armNaFila(async () => { for (const x of L) await armConcilia(x.id, armDocC(x.d)); armRender(); }), err => { ARM._un = null; armErro(err); setTimeout(armOuve, 15000); }); } catch (e) { ARM._un = null; } }

/* ---------- aviso de conflito ---------- */
const ARM_ROT = { nome: 'Nome', notas: 'Anotações', bio: 'História', attrs: 'Atributos', niveis: 'Níveis', origem: 'Origem', feiticos: 'Feitiços', habs: 'Habilidades', inv: 'Inventário', conds: 'Condições', rec: 'Recursos (PV, PE)', tokens: 'Peças do mapa', bg: 'Fundo do mapa', mesa: 'Mesa', docs: 'Documentos', theme: 'Tema', pericias: 'Perícias', tecnica: 'Técnica', deleted: 'Excluída' };
const armRot = p => { const [a, ...r] = String(p).split('.'); const k = a.replace(/\[.*$/, ''); return (ARM_ROT[k] || k) + (a.length > k.length ? ' (item)' : '') + (r.length ? ' › ' + r.join(' › ') : ''); };
const armPega = (o, p) => String(p).split('.').reduce((x, k) => { if (x == null) return x; const m = /^(.*)\[(.+)\]$/.exec(k); if (m) { const L = m[1] ? x[m[1]] : x; return Array.isArray(L) ? L.find(i => i && i.id === m[2]) : undefined; } return x[k]; }, o);
const armVal = v => { if (v === undefined || v === null || v === '') return '<i class="muted">vazio</i>'; let s = typeof v === 'string' ? v : JSON.stringify(v); if (/^fmimg:/.test(s) || /^data:image\//.test(s)) return '<i class="muted">imagem</i>'; s = s.length > 120 ? s.slice(0, 117) + '…' : s; return esc(s); };
A['cf-abrir'] = async () => { if (!ARM.conflitos.length) { toast('Nenhum conflito para resolver.'); return; }
  const blocos = []; for (const c of ARM.conflitos) { const loc = S.ents[c.id]; let aqui = {}, nuv = {}; try { aqui = loc ? JSON.parse((await armExterna(loc)).j) : {}; nuv = JSON.parse(c.cj); } catch (e) { fmLog('dados.js:349', e); }
    blocos.push(`<section class="arm-cf"><h4>${esc(c.nome || 'Sem nome')}</h4><div class="tblwrap"><table class="tbl"><thead><tr><th>Campo</th><th>Neste aparelho</th><th>No outro aparelho</th></tr></thead><tbody>${c.conf.slice(0, 8).map(p => `<tr><th>${esc(armRot(p))}</th><td>${armVal(armPega(aqui, p))}</td><td>${armVal(armPega(nuv, p))}</td></tr>`).join('')}</tbody></table></div>${c.conf.length > 8 ? `<p class="muted sm">e mais ${c.conf.length - 8} campo(s)</p>` : ''}
    <div class="row wrap arm-acts"><button class="btn arm-alvo" data-act="cf-aqui" data-id="${esc(c.id)}">Ficar com a deste aparelho</button><button class="btn ghost arm-alvo" data-act="cf-nuvem" data-id="${esc(c.id)}">Ficar com a do outro aparelho</button><button class="btn ghost arm-alvo" data-act="cf-duas" data-id="${esc(c.id)}">Manter as duas</button></div></section>`); }
  modal(`<h3>${ARM.conflitos.length === 1 ? 'Uma ficha mudou em dois lugares' : ARM.conflitos.length + ' fichas mudaram em dois lugares'}</h3><p>O mesmo campo foi alterado neste aparelho e em outro antes de eles se falarem. As demais mudanças já foram juntadas; aqui só falta escolher estes campos. A versão que não ficar vai para o histórico da ficha.</p>${blocos.join('')}`, 'wide'); };
async function armResolve(id, modo) {
  const i = ARM.conflitos.findIndex(x => x.id === id); if (i < 0) return; const c = ARM.conflitos[i], loc = S.ents[id];
  const aqui = loc ? JSON.parse((await armExterna(loc)).j) : {}, base = JSON.parse(c.bj), nuv = JSON.parse(c.cj);
  const mA = armMescla3(base, aqui, nuv).ent, mN = armMescla3(base, nuv, aqui).ent;
  ARM.conflitos.splice(i, 1); armBase(id, { rev: c.crev, j: c.cj });
  if (modo === 'aqui') { await armAplica(id, mA); armPend(id); armEnfileira(id); }
  else { await armAplica(id, mN); if (!armIgual(armSemUpd(mN), armSemUpd(nuv))) { armPend(id); armEnfileira(id); } else { ARM.pend.delete(id); ARM.metaSuja = true; }
    if (modo === 'duas') { const cp = await armInterna(armClone(aqui)); cp.id = uid(); cp.nome = (cp.nome || 'Ficha') + ' (cópia deste aparelho)'; delete cp.share; delete cp.sh; S.ents[cp.id] = entPreenche(cp); save(cp); } }
  armAgenda(); closeModal(); render(); paintCloud();
  toast(modo === 'duas' ? 'As duas versões ficaram: a deste aparelho virou uma cópia.' : modo === 'aqui' ? 'Ficou a versão deste aparelho.' : 'Ficou a versão do outro aparelho.');
  if (ARM.conflitos.length) setTimeout(A['cf-abrir'], 300);
}
A['cf-aqui'] = el => armResolve(el.dataset.id, 'aqui'); A['cf-nuvem'] = el => armResolve(el.dataset.id, 'nuvem'); A['cf-duas'] = el => armResolve(el.dataset.id, 'duas');

/* ---------- backup completo (T-03) e restauração que não duplica (T-04) ---------- */
const ARM_KINDS = ['char', 'threat', 'summon', 'campaign', 'item', 'mapa', 'meta'];
const armLsOk = k => typeof k === 'string' && k.length < 200 && !/^(santuario:|FAKEUSER|firebase|__|fm:ns$|fm:dev$|fm:persist$|migrado$)/.test(k);
const armTam = n => n >= 1073741824 ? (n / 1073741824).toFixed(1).replace('.', ',') + ' GB' : n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const armB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
async function armDocsTodos() { try { const d = await idb.open(); return await armTudoDe(d, 'f'); } catch (e) { return {}; } }
async function armBackup() {
  await armGravaAgora();
  const ents = Object.values(S.ents).filter(e => armObj(e) && !e.deleted && !/^sh-/.test(e.id) && ARM_KINDS.includes(e.kind));
  const ls = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (armLsOk(k)) ls[k] = localStorage.getItem(k); } } catch (e) { fmLog('dados.js:376', e); }
  const hist = {}; if (ARM.db) { const H = await armTudoDe(ARM.db, 'hist'); ents.forEach(e => { if (Array.isArray(H[e.id]) && H[e.id].length) hist[e.id] = H[e.id]; }); }
  const F = await armDocsTodos(), arq = []; for (const k of Object.keys(F)) { const v = F[k]; try { if (v instanceof Blob) arq.push({ k, tipo: v.type || '', nome: v.name || '', d: await armB64(v) }); else if (typeof v === 'string') arq.push({ k, tipo: 'text/plain', nome: '', t: v }); } catch (e) { fmLog('dados.js:378', e); } }
  const o = { formato: 'fm-onigiri-backup', versao: 2, criado: new Date().toISOString(), origem: location.host, ents, ls, hist, idb: arq };
  download(`fm-onigiri-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(o));
  try { localStorage.setItem('fm:bk', Date.now()); } catch (e) { fmLog('dados.js:381', e); }
  const q = k => ents.filter(e => e.kind === k).length;
  toast(`Backup completo: ${plN(q('char'), 'personagem', 'personagens')}, ${plN(q('threat'), 'ameaça', 'ameaças')}, ${plN(q('summon'), 'invocação', 'invocações')}, ${plN(q('campaign'), 'campanha', 'campanhas')}, ${plN(q('mapa'), 'mapa', 'mapas')} e ${plN(arq.length, 'arquivo', 'arquivos')}.`);
}
/* lê um arquivo e devolve o backup normalizado, ou null se não for um */
function armLeBackup(o) {
  let ents = [], ls = {}, hist = {}, arq = [], v2 = false, lista = false;
  if (armObj(o) && o.formato === 'fm-onigiri-backup') { v2 = true; ents = Array.isArray(o.ents) ? o.ents : []; ls = armObj(o.ls) ? o.ls : {}; hist = armObj(o.hist) ? o.hist : {}; arq = Array.isArray(o.idb) ? o.idb : []; }
  else if (Array.isArray(o)) { ents = o; lista = true; } else if (armObj(o) && typeof o.kind === 'string') ents = [o]; else return null;
  ents = ents.filter(e => armObj(e) && typeof e.id === 'string' && safeId(e.id) && !/^sh-/.test(e.id) && ARM_KINDS.includes(e.kind) && (e.id === 'meta') === (e.kind === 'meta'));
  return { v2, lista, ents, ls, hist, arq, criado: v2 ? o.criado : '' };
}
/* ficha avulsa (um objeto, como o "Exportar" da ficha) continua virando cópia; backup v2 ou lista de fichas é restauração */
const armEhRestauracao = bk => !!bk && bk.ents.length > 0 && (bk.v2 || bk.lista && (bk.ents.length > 1 || bk.ents.some(e => S.ents[e.id] && !S.ents[e.id].deleted)));
/* chamado pelo "Importar" das listas: backup ou lista de fichas com id vai para a restauração; ficha avulsa segue como cópia */
async function armTalvezRestaura(file) { let o; try { o = JSON.parse(await file.text()); } catch (e) { return false; } const bk = armLeBackup(o); if (!armEhRestauracao(bk)) return false; armPerguntaRestaura(bk); return true; }
A['file:restaurar'] = async files => { let o; try { o = JSON.parse(await files[0].text()); } catch (e) { toast('Não foi possível ler o arquivo. Escolha um backup .json baixado em Saúde.'); return; }
  const bk = armLeBackup(o); if (!bk || !(bk.ents.length || Object.keys(bk.ls).length || bk.arq.length)) { toast('Este arquivo não é um backup do site. Escolha o .json baixado em "Baixar backup completo".'); return; } armPerguntaRestaura(bk); };
function armPerguntaRestaura(bk) {
  ARM._rest = bk; const nomes = { char: ['personagem', 'personagens'], threat: ['ameaça', 'ameaças'], summon: ['invocação', 'invocações'], campaign: ['campanha', 'campanhas'], item: ['item', 'itens'], mapa: ['mapa', 'mapas'], meta: ['configuração e Mesa', 'configurações e Mesa'] };
  const cont = {}; bk.ents.forEach(e => { cont[e.kind] = (cont[e.kind] || 0) + 1; });
  let novas = 0, maisNovas = 0, maisVelhas = 0; bk.ents.forEach(e => { const c = S.ents[e.id]; if (!c || c.deleted) novas++; else if ((+e.updated || 0) > (+c.updated || 0)) maisNovas++; else maisVelhas++; });
  const nls = Object.keys(bk.ls).filter(armLsOk).length, nh = Object.keys(bk.hist).length;
  modal(`<h3>Restaurar backup</h3><p>${bk.criado ? `Backup de ${esc(new Date(bk.criado).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}: ` : ''}${Object.keys(cont).map(k => (nomes[k] ? plN(cont[k], nomes[k][0], nomes[k][1]) : `${cont[k]} ${k}`)).join(', ') || 'sem fichas'}.</p>
  <p>${novas} ${novas === 1 ? 'é nova' : 'são novas'} neste aparelho; ${maisNovas} ${maisNovas === 1 ? 'está mais nova' : 'estão mais novas'} no backup; ${maisVelhas} ${maisVelhas === 1 ? 'está mais nova' : 'estão mais novas'} aqui. A mesma ficha é reconhecida pelo código dela, então restaurar de novo não duplica nada.</p>
  <fieldset class="arm-modo"><legend>Como restaurar</legend>
  <label class="rad arm-rad"><input type="radio" name="rest-modo" value="mesclar" checked> <span><b>Mesclar</b>: entra o que falta e, quando a mesma ficha existe nos dois, fica a versão mais nova.</span></label>
  <label class="rad arm-rad"><input type="radio" name="rest-modo" value="substituir"> <span><b>Substituir</b>: o backup vence em tudo o que ele tem. O que não está no backup continua aqui.</span></label></fieldset>
  ${nls ? `<label class="chk arm-chk"><input type="checkbox" name="rest-ls" checked> Preferências e modelos das Forjas (${nls})</label>` : ''}${bk.arq.length ? `<label class="chk arm-chk"><input type="checkbox" name="rest-idb" checked> Arquivos do Arquivo (${bk.arq.length})</label>` : ''}${nh ? `<label class="chk arm-chk"><input type="checkbox" name="rest-hist" checked> Histórico de versões (${nh} ficha(s))</label>` : ''}
  <div class="row wrap arm-acts"><button class="btn arm-alvo" data-act="rest-ok">Restaurar</button><button class="btn ghost arm-alvo" data-act="close-modal">Cancelar</button></div>`);
}
A['rest-ok'] = async () => {
  const bk = ARM._rest; if (!bk) return; const box = $('#modal'), marc = n => { const i = box.querySelector(`[name="${n}"]`); return !!(i && i.checked); };
  const modo = (box.querySelector('[name="rest-modo"]:checked') || {}).value === 'substituir' ? 'substituir' : 'mesclar';
  const usaLs = marc('rest-ls'), usaIdb = marc('rest-idb'), usaH = marc('rest-hist'); ARM._rest = null; closeModal();
  let novas = 0, troc = 0, mant = 0;
  bk.ents.forEach(e0 => { const cur = S.ents[e0.id]; const leva = !cur || cur.deleted || modo === 'substituir' || (+e0.updated || 0) > (+cur.updated || 0); if (!leva) { mant++; return; }
    if (cur && !cur.deleted && armHistOk(cur)) armHistGuarda(cur.id, cur, 'Versão anterior à restauração');
    const x = armClone(e0); if (!(cur && cur.share && x.share && cur.share.sid === x.share.sid)) delete x.share; if (!(cur && cur.webhook === x.webhook)) delete x.webhook; delete x.sh; delete x.deleted;
    entPreenche(x); if (!x.updated) x.updated = Date.now(); S.ents[x.id] = x; armSuja(x.id); store.push(x.id); if (!cur || cur.deleted) novas++; else troc++; });
  let nls = 0; if (usaLs) Object.keys(bk.ls).forEach(k => { const v = bk.ls[k]; if (!armLsOk(k) || typeof v !== 'string' || v.length > 5e6) return; try { if (modo === 'substituir' || localStorage.getItem(k) == null) { localStorage.setItem(k, v); nls++; } } catch (e) { fmLog('dados.js:421', e); } });
  let narq = 0; if (usaIdb) for (const f of bk.arq) { if (!armObj(f) || !safeId(f.k)) continue; try { if (modo !== 'substituir' && await idb.get(f.k)) continue; let b = null;
      if (typeof f.d === 'string' && /^data:[\w.+/-]*;base64,/.test(f.d)) { const r = await fetch(f.d); b = await r.blob(); b = new Blob([b], { type: /^(application\/pdf|image\/(png|jpeg|webp|gif)|text\/plain|application\/msword|application\/vnd\.[\w.+-]{1,80})$/.test(f.tipo || '') ? f.tipo : 'application/octet-stream' }); } else if (typeof f.t === 'string') b = new Blob([f.t], { type: 'text/plain' });
      if (b) { await idb.put(f.k, b); narq++; } } catch (e) { fmLog('dados.js:424', e); } }
  if (usaH && ARM.db) { const ids = Object.keys(bk.hist).filter(id => safeId(id) && Array.isArray(bk.hist[id])); const H = await armTudoDe(ARM.db, 'hist');
    await armTx(ARM.db, ['hist'], 'readwrite', t => ids.forEach(id => { const L = armHistJunta(H[id] || [], bk.hist[id].filter(v => armObj(v) && armObj(v.d) && Number.isFinite(+v.t)).map(v => ({ t: +v.t, r: String(v.r || '').slice(0, 200), d: v.d }))); t.objectStore('hist').put(L, id); ARM.hc.set(id, L); })).catch(e => { fmLog('dados.js:426', e); }); }
  await armGravaAgora(); render();
  toast(`Backup restaurado: ${novas} nova(s), ${troc} atualizada(s)${mant ? `, ${mant} mantida(s) porque a versão daqui era mais nova` : ''}${nls ? `, ${nls} preferência(s)` : ''}${narq ? `, ${narq} arquivo(s)` : ''}.`);
};

/* ---------- Saúde ---------- */
function armOnde() { const p = ARM.pend.size, c = ARM.conflitos.length, g = ARM.grandes.size;
  const base = S.cloud === 'conta' ? 'Na sua conta e neste aparelho.' : ARM.ns !== 'local' ? 'Neste aparelho; a conta ainda não confirmou as últimas mudanças.' : store.fb && !store.user ? 'Só neste aparelho. Entre na conta para guardar também na nuvem.' : 'Só neste aparelho.';
  return base + (p ? ` ${p} ${p === 1 ? 'mudança espera' : 'mudanças esperam'} para subir.` : '') + (c ? ` ${c} ${c === 1 ? 'conflito espera' : 'conflitos esperam'} sua escolha.` : '') + (g ? ` ${g} ${g === 1 ? 'ficha é grande demais' : 'fichas são grandes demais'} para a conta.` : ''); }
function armSaude(errs) { errs = errs || []; const n = k => list(k).length, bk = +(localStorage.getItem('fm:bk') || 0);
  return `<div class="page arm-saude"><h1>Saúde do site</h1><div class="cp-stats">${[['Fichas', n('char')], ['Ameaças', n('threat')], ['Invocações', n('summon')], ['Campanhas', n('campaign')], ['Mapas', n('mapa')], ['Entradas do Compêndio', S.cat.length], ['Erros nesta visita', errs.length]].map(([l, v]) => `<div class="cv-box"><span>${l}</span><b>${v}</b></div>`).join('')}</div>
  <h2>Onde suas fichas estão salvas</h2><p>${esc(armOnde())}</p>${ARM.conflitos.length ? '<div class="row wrap"><button class="btn" data-act="cf-abrir">Resolver conflitos</button></div>' : ''}
  <h2>Armazenamento</h2><p id="arm-uso">Calculando o espaço usado…</p><p id="arm-perm">Armazenamento permanente: verificando…</p><p>Último backup: ${bk ? new Date(bk).toLocaleDateString('pt-BR') : 'nunca'}.</p>
  <h2>Backup</h2><p class="muted">O backup completo leva personagens, ameaças, invocações, campanhas, mapas, a Mesa, os documentos e arquivos do Arquivo, os modelos das Forjas, as preferências e o histórico de versões. Restaurar reconhece cada ficha pelo código dela: fazer duas vezes não duplica nada.</p>
  <div class="row wrap"><button class="btn" data-act="backup">Baixar backup completo</button><label class="btn ghost">Restaurar backup<input type="file" accept=".json,application/json" data-file="restaurar" hidden></label><a class="btn ghost" href="CONTRIBUINDO.md" target="_blank" rel="noopener noreferrer">Guia de contribuição</a></div>
  <h2>Erros recentes</h2>${errs.length ? `<ol>${errs.slice(-20).reverse().map(([t, m]) => `<li><b>${new Date(t).toLocaleTimeString('pt-BR')}</b> ${esc(m)}</li>`).join('')}</ol>` : '<p class="muted">Nenhum erro nesta visita.</p>'}${armFmLog()}${fmExt.secoes('saude-fim')}</div>`; }
/* F9: erros que o código tratou sem avisar (catch que antes era vazio); a lista fica só neste aparelho */
function armFmLog() { const L = window.fmLog && fmLog.lista ? fmLog.lista() : []; if (!L.length) return '';
  return `<details class="arm-fmlog"><summary>Erros tratados em silêncio nesta visita (${L.length})</summary><p class="muted sm">O site seguiu funcionando nesses pontos. A lista fica só neste aparelho e ajuda a achar defeitos.</p><ol>${L.slice(-30).reverse().map(x => `<li><b>${esc(x.onde)}</b> ${esc(x.msg)}${x.n > 1 ? ` <span class="muted">(${x.n} vezes)</span>` : ''}</li>`).join('')}</ol></details>`; }
async function armSaudeDepois() { const u = $('#arm-uso'), p = $('#arm-perm'), N = navigator.storage;
  try { if (N && N.estimate) { const e = await N.estimate(); if (u) u.textContent = `${armTam(e.usage || 0)} usados neste navegador, de ${armTam(e.quota || 0)} disponíveis.`; } else throw 0; }
  catch (x) { const t = new Blob([JSON.stringify(S.ents)]).size; if (u) u.textContent = `Cerca de ${armTam(t)} usados pelas fichas neste navegador.`; }
  let per = false; try { per = N && N.persisted ? await N.persisted() : false; } catch (x) { fmLog('dados.js:445', x); }
  if (p) p.innerHTML = per ? 'Armazenamento permanente: <b>sim</b>. O navegador não apaga estes dados sozinho.' : 'Armazenamento permanente: <b>não</b>. Sem uso por muito tempo, o navegador pode apagar os dados deste site (o Safari faz isso depois de 7 dias). Baixe o backup ou entre na conta. <button class="btn ghost sm arm-alvo" data-act="arm-persist">Pedir armazenamento permanente</button>'; }
A['arm-persist'] = async () => { const ok = await armPersist(true); toast(ok ? 'Pronto: o navegador vai manter estes dados.' : 'O navegador não liberou agora. Ele costuma liberar para sites usados com frequência ou instalados na tela inicial.'); armSaudeDepois(); };

/* ---------- tela que falhou: modo seguro em vez de página em branco (T-06) ---------- */
const ARM_ROTA_K = { feiticeiros: 'char', ficha: 'char', grimorio: 'threat', ameaca: 'threat', invocacoes: 'summon', invocacao: 'summon', campanha: 'campaign', mapas: 'mapa', mapa: 'mapa', comparar: 'char' };
function armSeguro(base, err, v) {
  const k = ARM_ROTA_K[base], sus = [], cur = S.cur && S.ents[S.cur];
  if (cur && /^(ficha|ameaca|invocacao|campanha|mapa)$/.test(base)) sus.push(cur);
  else if (k && typeof v === 'function') { const L = Object.values(S.ents).filter(e => armObj(e) && e.kind === k && !e.deleted).slice(0, 400);
    for (const e of L) { e.deleted = true; let ok = false; try { v(); ok = true; } catch (x) { fmLog('dados.js:455', x); } delete e.deleted; if (ok) sus.push(e); if (sus.length > 10) break; } }
  const nk = { char: 'personagem', threat: 'ameaça', summon: 'invocação', campaign: 'campanha', mapa: 'mapa' };
  setTimeout(() => { throw err; }, 0);                       /* continua aparecendo em Saúde e no console */
  return `<div class="page narrow arm-seguro"><h1>Esta tela não abriu</h1><p>Um dado salvo neste aparelho parece estar com defeito e a tela não conseguiu ser montada. Nada foi apagado.</p>
  ${sus.length ? `<p>${sus.length === 1 ? 'Dado que causa o problema' : 'Dados que causam o problema'}:</p><ul class="arm-lista">${sus.map(e => `<li><b>${esc(e.nome || 'Sem nome')}</b> <span class="muted">(${esc(nk[e.kind] || e.kind)})</span><div class="row wrap"><button class="btn ghost sm arm-alvo" data-act="seg-baixa" data-id="${esc(e.id)}">Baixar uma cópia</button><button class="btn ghost sm arm-alvo" data-act="seg-del" data-id="${esc(e.id)}">Excluir</button></div></li>`).join('')}</ul>` : '<p>Recarregue a página. Se continuar, baixe o backup em Saúde e avise no Discord da comunidade.</p>'}
  <div class="row wrap"><a class="btn arm-alvo" href="#saude">Ir para a Saúde do site</a><a class="btn ghost arm-alvo" href="#portao">Voltar ao início</a></div><p class="muted sm">Detalhe técnico: ${esc(String(err && err.message || err).slice(0, 200))}</p></div>`;
}
A['seg-baixa'] = el => { const e = S.ents[el.dataset.id]; if (e) download(String(e.nome || 'ficha').replace(/[^\w\-À-ú ]/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '-com-defeito.json', JSON.stringify(e, null, 1)); };
A['seg-del'] = el => { if (el.dataset.ok !== '1') { el.dataset.ok = '1'; el.textContent = 'Confirmar exclusão'; return; } const e = S.ents[el.dataset.id]; if (!e) return; armHistGuarda(e.id, e, 'Antes de excluir no modo seguro'); remove(e.id); render(); toast('Excluída. Uma cópia ficou guardada no histórico deste aparelho por 30 dias.'); };

/* ---------- ganchos no núcleo ---------- */
Object.assign(store, { gravaAgora: armGravaAgora, gravaJa: armDiario, lerLocal: armLerLocal, kv: armKvLe, limpaHist: armLimpaHist, textoErro: armTextoErro, pend: ARM.pend, persistPedido: false });
Object.defineProperty(store, 'ns', { get: () => ARM.ns }); Object.defineProperty(store, 'conflitos', { get: () => ARM.conflitos });
ARM.mescla3 = armMescla3; ARM.histSnap = armHistSnap; ARM.histGuarda = armHistGuarda;

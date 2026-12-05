/* vtt-aovivo.js: Agente R6-A (jogo ao vivo), rodada 6 da mesa virtual.
   Corrige, por embrulho, defeitos de sincronia da mesa aberta para os jogadores (shared/{sid} no Firestore):
   1. jogada pendente: cada operação ganha um _id; até o servidor confirmar (o _id aparece em st._vivoIds),
      ela é reaplicada sobre cada snapshot que chega. Assim o token solto não "pula de volta" quando chega
      a jogada de outra pessoa feita antes da nossa transação terminar.
   2. desfazer e refazer do mestre ao vivo: em vez de trocar o estado inteiro pela foto (o que apagava as jogadas
      dos jogadores), vira um remendo só do que o mestre mudou. Cada item só volta se ainda estiver como o mestre
      o deixou; o que outra pessoa mexeu depois da foto fica como está.
   3. a foto do desfazer depois de um arrasto guarda o ponto de partida (antes, guardava o ponto onde se soltou).
   4. o jogador não move nem apaga token alheio, nem por uma operação direta.
   5. névoa: para o jogador, o token coberto pela névoa não é escolhido, nem aparece no cartão, na dica ou no Tab.
   6. sem conexão: a jogada fica numa fila e vai para a mesa quando a internet volta (antes, se perdia).
   Funções com prefixo vivo*. Não renomeia nada do vtt.js. */
'use strict';
const VIVO = { st: VT.st, pend: [], seq: 0, outros: new Map(), atual: null, ini: null, avisou: false, cache: null, cv: null, max: 200, LISTAS: ['tokens', 'props', 'textos', 'desenhos', 'areas', 'paredes'] };
VIVO.FORA = new Set([...VIVO.LISTAS, 'log', '_owner', 'updated', 'presenca', 'pings', '_vivoIds', 'id', 'kind', 'vtt', 'deleted']);

/* ---------- utilidades ---------- */
function vivoJ(o) { if (o === undefined) return '∅'; return JSON.stringify(o, function (k, v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => { a[x] = v[x]; return a; }, {}) : v; }); }
function vivoCopia(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
function vivoNovoId() { return 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function vivoDono(t) { return !!t && (t.dono === VT_ME || !!(store.user && t.dono === store.user.id)); }
function vivoSemMascara() { try { if (typeof camFimMascara === 'function') camFimMascara(); } catch (e) { fmLog('vtt-aovivo.js:23', e); } }
function vivoMestreDe(st) { return !!(st && st._owner && store.user && store.user.id === st._owner); }
function vivoRede(e) { const c = e && e.code || ''; return ['unavailable', 'deadline-exceeded', 'aborted', 'resource-exhausted'].includes(c) || /offline|network|fetch/i.test(e && e.message || ''); }

/* ---------- 1. o estado passa por um acessor: cada snapshot novo recebe as jogadas ainda pendentes ---------- */
function vivoRebase(st) { if (!st || !Array.isArray(st.tokens)) return st;
  const ids = new Set(st._vivoIds || []), agora = Date.now();
  VIVO.pend = VIVO.pend.filter(p => p.sid === VT.sid && !ids.has(p.id) && (p.fila || (p.ok ? agora - p.ok < 6000 : agora - p.t < 30000)));
  VIVO.pend.forEach(p => { try { vtAplica(st, vivoCopia(p.op)); } catch (e) { fmLog('vtt-aovivo.js:31', e); } });
  return st; }
/* o que outra pessoa mudou (snapshot novo comparado com o estado da tela): marca o item com a hora (seq) */
function vivoMarca(velho, novo) { if (!velho || !novo || velho === novo) return; const s = ++VIVO.seq;
  VIVO.LISTAS.forEach(L => { const a = new Map((velho[L] || []).filter(o => o && o.id != null).map(o => [o.id, o])), b = new Map((novo[L] || []).filter(o => o && o.id != null).map(o => [o.id, o]));
    new Set([...a.keys(), ...b.keys()]).forEach(id => { if (vivoJ(a.get(id)) !== vivoJ(b.get(id))) VIVO.outros.set(L + ':' + id, s); }); });
  new Set([...Object.keys(velho), ...Object.keys(novo)]).forEach(k => { if (!VIVO.FORA.has(k) && vivoJ(velho[k]) !== vivoJ(novo[k])) VIVO.outros.set('k:' + k, s); }); }
/* durante um arrasto de objeto, grupo ou tamanho, o snapshot que chega mantém o que está na mão */
function vivoSegura(velho, novo) { const dg = VT.drag; if (!velho || !novo) return;
  const poe = id => { const o = vivoAchaEm(velho, id), n = vivoAchaEm(novo, id); if (o && n) { n.x = o.x; n.y = o.y; if (o.tam != null) n.tam = o.tam; } };
  if (dg && dg.k === 'prop') poe(dg.id); if (dg && dg.k === 'grupo' && dg.orig) dg.orig.forEach(([id]) => poe(id));
  if (typeof MAPA2 !== 'undefined' && MAPA2.tam) poe(MAPA2.tam.id); }
function vivoAchaEm(st, id) { return (st.tokens || []).find(x => x.id === id) || (st.props || []).find(x => x.id === id) || (st.textos || []).find(x => x.id === id); }
Object.defineProperty(VT, 'st', { configurable: true, enumerable: true, get() { return VIVO.st; },
  set(v) { const velho = VIVO.st;
    if (v && v !== velho && VT.sid && v._owner) { if (VIVO.pend.length) vivoRebase(v); if (velho && Array.isArray(velho.tokens)) { vivoSemMascara(); vivoSegura(velho, v); if (vivoMestreDe(v)) vivoMarca(velho, v); } }
    if (!v || !VT.sid) { VIVO.outros.clear(); }
    VIVO.st = v; } });

/* ---------- vtAplica: guarda o _id da operação no estado e aplica o remendo do desfazer ---------- */
fmExt.envolve('vtAplica', 'vtt-aovivo:vivoAplica', _vivoAplica => function (st, op) {
  if (op && op._id && VIVO.atual && VIVO.atual.id === op._id && st === VIVO.st && !VIVO.atual.op) VIVO.atual.op = vivoCopia(op);
  let r;
  if (op && op.t === 'vivoDesfaz') r = vivoRemenda(st, op); else r = _vivoAplica.apply(this, arguments);
  if (op && op._id && st && typeof st === 'object') { const L = st._vivoIds || (st._vivoIds = []); if (!L.includes(op._id)) { L.push(op._id); if (L.length > VIVO.max) L.splice(0, L.length - VIVO.max); } }
  return r; });
function vivoRemenda(st, op) { vtNorm(st); let n = 0;
  (op.P || []).forEach(p => {
    if (p.L) { const A = st[p.L] || (st[p.L] = []), i = A.findIndex(o => o && o.id === p.id); if (vivoJ(i >= 0 ? A[i] : undefined) !== p.de) return; n++;
      if (p.sem) { if (i >= 0) A.splice(i, 1); if (p.L === 'tokens' && st.ini && st.ini.ordem) st.ini.ordem = st.ini.ordem.filter(x => x.id !== p.id); }
      else { const v = vivoCopia(p.para); if (i >= 0) A[i] = v; else A.splice(Math.min(p.i == null ? A.length : p.i, A.length), 0, v); } }
    else { if (vivoJ(st[p.k]) !== p.de) return; n++; if (p.sem) delete st[p.k]; else st[p.k] = vivoCopia(p.para); } });
  st.log = st.log || []; st.log.push({ t: Date.now(), txt: op.refaz ? 'O mestre refez a última ação' : 'O mestre desfez a última ação', k: '', who: op._who || '' }); if (st.log.length > 60) st.log.splice(0, st.log.length - 60);
  st.updated = Date.now(); return st; }

/* ---------- 3. a foto do desfazer: sem máscara de camadas, com a hora (seq) e com o ponto de partida do arrasto ---------- */
const _vivoFoto = vtFoto;
vtFoto = function () { vivoSemMascara(); const c = _vivoFoto.apply(this, arguments); try { Object.defineProperty(c, '_vivoSeq', { value: VIVO.seq, enumerable: false, configurable: true }); } catch (e) { fmLog('vtt-aovivo.js:68', e); } return c; };
window.addEventListener('pointerdown', ev => { if (!ev.target || ev.target.id !== 'vt-cv' || !VT.st) return; const st = VT.st, m = new Map();
  [st.tokens || [], st.props || [], st.textos || []].forEach(L => L.forEach(o => m.set(o.id, [o.x, o.y]))); VIVO.ini = m; }, true);
['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, () => setTimeout(() => { VIVO.ini = null; }, 0)));
function vivoPartida(op, foto) { const m = VIVO.ini; if (!m || !foto || !op) return; let ids = [];
  if (op.t === 'mv') ids = [op.id]; else if (op.t === 'mvN') ids = (op.L || []).map(l => l[0]); else if ((op.t === 'prop~' || op.t === 'txt~') && op.set && ('x' in op.set || 'y' in op.set)) ids = [op.id];
  ids.forEach(id => { const p = m.get(id), o = p && vivoAchaEm(foto, id); if (o) { o.x = p[0]; o.y = p[1]; } }); }

/* ---------- 4. o jogador só mexe no que é dele ---------- */
function vivoBarra(op) { if (!VT.sid || !VT.st || vtGM() || !op) return ''; const st = VT.st, T = id => st.tokens.find(t => t.id === id);
  const mexe = t => !t || vtPodeMover(t), apaga = t => !t || vivoDono(t);
  if (op.t === 'mv' && !mexe(T(op.id))) return 'mover';
  if (op.t === 'mvN' && (op.L || []).some(l => !mexe(T(l[0])))) return 'mover';
  if (op.t === 'tok~' && op.set && ('x' in op.set || 'y' in op.set) && !mexe(T(op.id))) return 'mover';
  if (op.t === 'z' && op.k !== 'prop' && op.k !== 'txt' && !mexe(T(op.id))) return 'mover';
  if (op.t === 'tok-' && !apaga(T(op.id))) return 'apagar';
  if (op.t === 'del' && (op.ids || []).some(id => !apaga(T(id)))) return 'apagar';
  return ''; }

/* ---------- vtOp: _id, jogada pendente, foto do arrasto, desfazer ao vivo e bloqueio do jogador ---------- */
fmExt.envolve('vtOp', 'vtt-aovivo:vivoOp', _vivoOp => function (op) { if (!op || !VT.st) return _vivoOp.apply(this, arguments); vivoSemMascara();
  const b = vivoBarra(op); if (b) { toast(b === 'mover' ? 'Só o mestre ou o dono mexe neste token.' : 'Só o mestre ou o dono apaga este token.'); return; }
  const u0 = VT.undo, n0 = VT.undo.length, topo0 = VT.undo[n0 - 1], esp = op.t === 'vivoDesfaz', uS = esp && VT.undo.slice(), rS = esp && VT.redo.slice();
  if (!VT.sid) { const r = _vivoOp.apply(this, arguments); vivoFotoNova(op, u0, n0, topo0); return r; }
  if (!op._id) op._id = vivoNovoId();
  const ant = VIVO.atual, fr = { id: op._id, op: null, t: Date.now(), sid: VT.sid, tx: false }; VIVO.atual = fr; let r;
  try { r = _vivoOp.apply(this, arguments); } finally { VIVO.atual = ant; }
  if (fr.op && !(typeof vs2Ativo === 'function' && vs2Ativo())) VIVO.pend.push(fr);
  if (esp) { VT.undo = uS; VT.redo = rS; } else vivoFotoNova(op, u0, n0, topo0);
  vivoLinha(); return r; });
function vivoFotoNova(op, u0, n0, topo0) { const U = VT.undo; if (U !== u0 || !U.length) return; const f = U[U.length - 1]; if (U.length > n0 || f !== topo0) vivoPartida(op, f); }

/* ---------- 2. desfazer e refazer do mestre ao vivo: remendo do que o mestre mudou ---------- */
function vivoPatch(B, C) { const sB = B._vivoSeq || 0, P = [], fora = k => (VIVO.outros.get(k) || 0) > sB; B = vivoCopia(B);
  if (B.bg && B.bg.url === '=') B.bg = { ...B.bg, url: C.bg ? C.bg.url : '' };
  if (Array.isArray(B.cenas) && Array.isArray(C.cenas)) B.cenas.forEach(x => { const y = C.cenas.find(c => c.id === x.id); if (x.bg && !x.bg.url && y && y.bg && y.bg.url) x.bg.url = y.bg.url; });
  VIVO.LISTAS.forEach(L => { const a = new Map((B[L] || []).filter(o => o && o.id != null).map((o, i) => [o.id, [o, i]])), c = new Map((C[L] || []).filter(o => o && o.id != null).map(o => [o.id, o]));
    new Set([...a.keys(), ...c.keys()]).forEach(id => { const ob = a.get(id), jb = vivoJ(ob && ob[0]), jc = vivoJ(c.get(id)); if (jb === jc || fora(L + ':' + id)) return;
      P.push(ob ? { L, id, de: jc, para: ob[0], i: ob[1] } : { L, id, de: jc, sem: 1 }); }); });
  new Set([...Object.keys(B), ...Object.keys(C)]).forEach(k => { if (VIVO.FORA.has(k)) return; const jb = vivoJ(B[k]), jc = vivoJ(C[k]); if (jb === jc || fora('k:' + k)) return;
    P.push(k in B ? { k, de: jc, para: B[k] } : { k, de: jc, sem: 1 }); });
  return P; }
function vivoDesfazAoVivo(refaz) { const de = refaz ? VT.redo : VT.undo, para = refaz ? VT.undo : VT.redo, f = de.pop();
  if (!f) { toast(refaz ? 'Nada para refazer.' : 'Nada para desfazer.'); return; }
  vivoSemMascara(); const P = vivoPatch(f, VT.st); if (!P.length) { toast('Nada mudou: o que você fez já foi mexido por outra pessoa.'); return; }
  para.push(vtFoto()); if (para.length > 20) para.shift();
  vtOp({ t: 'vivoDesfaz', P, refaz: !!refaz }); }
const _vivoUndo = A['vt-undo'], _vivoRedo = A['vt-redo'];
A['vt-undo'] = function () { if (VT.sid && vtGM()) return vivoDesfazAoVivo(false); return _vivoUndo.apply(this, arguments); };
A['vt-redo'] = function () { if (VT.sid && vtGM()) return vivoDesfazAoVivo(true); return _vivoRedo.apply(this, arguments); };

/* ---------- 6. transações: fila quando a conexão cai ---------- */
const VIVO_FS = new WeakMap();
function vivoFs(f) { if (!f || typeof f !== 'object') return f; let p = VIVO_FS.get(f); if (p) return p;
  p = new Proxy(f, { get(t, k) { if (k === 'runTransaction') return fn => vivoTx(t, fn); const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
  VIVO_FS.set(f, p); return p; }
const _vivoSHfs = SH.fs; SH.fs = function () { return vivoFs(_vivoSHfs.apply(this, arguments)); };
function vivoTx(f, fn) { const fr = VIVO.atual && !VIVO.atual.tx ? VIVO.atual : null; if (fr) fr.tx = true;
  if (!fr) return f.runTransaction(fn);
  if (navigator.onLine === false) { vivoNaFila(fr); return Promise.resolve(); }
  return f.runTransaction(fn).then(r => { fr.ok = Date.now(); return r; }, e => { if (e && e.message !== 'sumiu' && vivoRede(e)) { vivoNaFila(fr); return; } VIVO.pend = VIVO.pend.filter(p => p !== fr); throw e; }); }
function vivoNaFila(fr) { if (!fr.op || ['ping', 'eu'].includes(fr.op.t)) { VIVO.pend = VIVO.pend.filter(p => p !== fr); return; }
  fr.fila = true; if (!VIVO.pend.includes(fr)) VIVO.pend.push(fr);
  if (!VIVO.avisou) { VIVO.avisou = true; toast('Sem conexão: suas jogadas ficam guardadas e vão para a mesa quando a internet voltar.'); } vivoLinha(); }
async function vivoEnvia() { if (VIVO.enviando || navigator.onLine === false) return; const L = VIVO.pend.filter(p => p.fila); if (!L.length) return;
  const f = _vivoSHfs.call(SH); if (!f) return; VIVO.enviando = true; const porSid = new Map(); L.forEach(p => { if (!porSid.has(p.sid)) porSid.set(p.sid, []); porSid.get(p.sid).push(p); });
  try { for (const [sid, ops] of porSid) { const ref = f.collection('shared').doc(sid);
      await f.runTransaction(async tx => { const sn = await tx.get(ref); if (!sn.exists) throw new Error('sumiu'); const st = JSON.parse(sn.data().json), ja = new Set(st._vivoIds || []);
        ops.forEach(p => { if (!ja.has(p.id)) vtAplica(st, vivoCopia(p.op)); }); tx.update(ref, { json: JSON.stringify(st), updated: Date.now() }); });
      const ag = Date.now(); ops.forEach(p => { p.fila = false; p.ok = ag; }); }
    VIVO.avisou = false; toast('Conexão de volta: suas jogadas foram para a mesa.'); }
  catch (e) { if (e && e.message === 'sumiu') { VIVO.pend = VIVO.pend.filter(p => !p.fila); toast('Este mapa não está mais aberto para a mesa.'); } }
  finally { VIVO.enviando = false; vivoLinha(); } }
window.addEventListener('online', () => setTimeout(vivoEnvia, 300));
setInterval(() => { if (VIVO.pend.some(p => p.fila)) vivoEnvia(); }, 4000);
/* aviso discreto ao lado de "Ao vivo" enquanto há jogadas na fila */
function vivoLinha() { const lv = document.getElementById('vt-live'); if (!lv) return; const n = VIVO.pend.filter(p => p.fila).length;
  lv.classList.toggle('vivo-fila', !!n); if (n) { lv.textContent = (VT.sid ? (vtGM() ? 'Ao vivo · Mestre' : 'Ao vivo') : '') + ` · sem conexão (${n} na fila)`; lv.title = 'As jogadas vão para a mesa quando a internet voltar'; } else lv.removeAttribute('title'); }
fmExt.filtro('vtPinta', 'vtt-aovivo:vivoPinta', function (r) { if (VIVO.pend.length) vivoLinha(); return r; });
['offline', 'online'].forEach(n => window.addEventListener(n, vivoLinha));

/* ---------- 5. névoa: para o jogador, token coberto não está à vista ---------- */
function vivoSobNevoa(st, x, y) { const nv = st && st.nevoa; if (!nv || !nv.on) return false; const ops = nv.ops || [], k = ops.length + '|' + (VT.opVer | 0);
  if (!VIVO.cache || VIVO.cache.k !== k || VIVO.cache.ops !== ops) VIVO.cache = { k, ops, m: new Map() };
  const ch = Math.round(x) + ',' + Math.round(y); if (VIVO.cache.m.has(ch)) return VIVO.cache.m.get(ch);
  const cv = VIVO.cv || (VIVO.cv = Object.assign(document.createElement('canvas'), { width: 1, height: 1 })), c = cv.getContext('2d', { willReadFrequently: true }), v = VT.view;
  let cob = true;
  try { VT.view = { x: x - 0.5, y: y - 0.5, z: 1 }; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 1, 1); c.fillStyle = '#000'; c.fillRect(0, 0, 1, 1);
    ops.forEach(r => { c.globalCompositeOperation = r.m === 'r' ? 'destination-out' : 'source-over'; c.fillStyle = c.strokeStyle = '#000'; vtFogForma(c, r, 1); });
    c.globalCompositeOperation = 'source-over'; cob = c.getImageData(0, 0, 1, 1).data[3] > 127; }
  catch (e) { cob = false; } finally { VT.view = v; }
  VIVO.cache.m.set(ch, cob); return cob; }
const _vivoAVista = vtAVista;
vtAVista = function (t) { if (!_vivoAVista.apply(this, arguments)) return false; const st = VT.st;
  if (!t || !st || !st.nevoa || !st.nevoa.on || vtGM() || t.aliado || vivoDono(t)) return true;
  return !vivoSobNevoa(st, t.x, t.y); };
/* se o token escolhido some sob a névoa, a escolha sai (o cartão não mostra o que está coberto) */
fmExt.antes('vtPainel', 'vtt-aovivo:vivoPainel', function () { const st = VT.st; if (st && VT.sel && !vtGM()) { const t = st.tokens.find(x => x.id === VT.sel); if (t && !vtVisivel(t)) VT.sel = null; } });

/* ---------- estilo do aviso de fila ---------- */
(function () { if (document.getElementById('aovivo-css')) return; const s = document.createElement('style'); s.id = 'aovivo-css';
  s.textContent = '#vt-live.vivo-fila{color:var(--ds-mesa-aviso);background:var(--ds-mesa-aviso-fundo);border-radius:999px;padding:.1rem .55rem}';
  document.head.appendChild(s); })();

/* vtt-sync2.js: Mesa ao vivo v2 (frente F4). Decisão e desenho: analise/adr_mesa_aovivo.md
   O mapa ao vivo deixa de ser um JSON único em shared/{sid}. Cada coisa vira um documento:
     shared/{sid}/tokens/{id} · props/{id} · textos/{id} · estado/cena · estado/fog · log/{h}
     shared/{sid}/gm/...      (só o mestre lê: ocultos, segredos de inimigo, outras cenas, alfinetes e ordem completa)
     shared/{sid}/img/{hash}  (imagens em pedaços, com cache local por hash)
     shared/{sid}/efem/{uid}  (laser, sinal, régua, presença: no máximo 1 gravação por segundo por pessoa)
     shared/{sid}/pedidos/{id} (jogada do jogador que só o mestre grava; o mestre confere e aplica)
   VT.st continua sendo o estado em memória que todos os módulos usam; aqui só muda o transporte.
   Prefixo vs2. Carrega depois de todos os vtt*.js. Não renomeia nada. */
'use strict';
const VS2_MARCA = '{"v":2}', VS2_LIM = 880000, VS2_LIMTOK = 200000, VS2_PEDACO = 700000, VS2_EFEM_MS = 1100;
const VS2_COLS = ['tokens', 'props', 'textos', 'estado', 'log', 'efem'], VS2_COLS_GM = ['gm', 'pedidos'];
/* campos que não vão para o documento da cena: têm documento próprio ou são efêmeros */
const VS2_FORA = new Set(['tokens', 'props', 'textos', 'nevoa', 'log', 'presenca', 'pings', 'm1laser', 'm2seg', 'm2bal', 'vs2reguas', '_owner', '_vivoIds', 'updated', 'vtt', 'deleted']);
const VS2 = { on: false, sid: null, owner: '', gm: false, srv: new Map(), loc: new Map(), ult: null, un: [], q: [], voo: false, fila: new Map(), ordem: new Map(),
  hs: new Map(), dados: new Map(), subiu: new Set(), baixando: new Map(), logGM: new Set(), meus: new Set(), meusBal: new Set(), efs: new Map(),
  ef: { ult: '', prox: null, voo: false, t: 0, to: 0 }, prontos: new Set(), pedEspera: new Map(), vis: new Map(), rb: new Set(), presSig: '', rede: 'ok', avisouOff: false, regua: null, rf: [], fixar: false, comoJog: false, pedFeito: new Set(), seq: 0, agJ: 0, salvaT: 0, quem: '' };
function vs2Ativo() { return !!(VS2.on && VT.sid && VT.sid === VS2.sid); }
VS2.ativo = vs2Ativo;
function vs2Eu() { try { const u = window.firebase && firebase.auth && firebase.auth().currentUser; if (u && u.uid) return u.uid; } catch (e) { fmLog('vtt-sync2.js:20', e); } return store.user && store.user.id || VT_ME; }
function vs2NovoR() { return VT_ME.slice(0, 12) + '.' + Date.now().toString(36) + '.' + (++VS2.seq).toString(36) + Math.random().toString(36).slice(2, 6); }
function vs2TS() { try { return firebase.firestore.FieldValue.serverTimestamp(); } catch (e) { return Date.now(); } }
function vs2Raiz(sid) { const fs = SH.fs(); return fs && fs.collection('shared').doc(sid || VS2.sid); }
function vs2Ref(k, sid) { const i = k.indexOf('/'); return vs2Raiz(sid).collection(k.slice(0, i)).doc(k.slice(i + 1)); }
/* o SDK tem subcoleções e serverTimestamp (o Firebase de verdade sempre tem; um ambiente sem isso segue no formato antigo) */
function vs2Suporta() { try { const fs = SH.fs(), r = fs && fs.collection('shared').doc('x'); return !!(r && typeof r.collection === 'function' && typeof fs.batch === 'function' && firebase.firestore.FieldValue && firebase.firestore.FieldValue.serverTimestamp); } catch (e) { return false; } }
/* jogador sem conta: espera o login anônimo terminar antes de gravar (as regras comparam com o login) */
async function vs2Auth(ms = 6000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (!(window.firebase && firebase.auth)) return store.user && store.user.id || ''; try { const u = firebase.auth().currentUser; if (u && u.uid) return u.uid; } catch (e) { return ''; } if (store.user && store.user.id) return store.user.id; await new Promise(r => setTimeout(r, 150)); } return ''; }
function vs2Ms(v) { return v && typeof v.toMillis === 'function' ? v.toMillis() : typeof v === 'number' ? v : 0; }
function vs2GMReal() { const st = VT.st; if (!st) return false; if (!VT.sid) return true; return !!(store.user && st._owner && store.user.id === st._owner); }

/* ---------- hash de texto (FNV-1a duplo, 64 bits): identifica imagens e entradas do registro ---------- */
function vs2Fnv(s) { let a = 0x811c9dc5, b = 0x9747b28c; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 13; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36); }
function vs2Hash(s) { let h = VS2.hs.get(s); if (h) return h; h = 'h' + vs2Fnv(s); VS2.hs.set(s, h); VS2.dados.set(h, s); return h; }
/* data URL grande vira referência: o documento leva só "vs2img:{hash}" */
function vs2Rep(k, v) { return typeof v === 'string' && v.length > 1000 && v.startsWith('data:') ? 'vs2img:' + vs2Hash(v) : v; }
function vs2J(o) { return JSON.stringify(o, vs2Rep); }
/* na volta, a referência vira a imagem do cache (ou fica como referência enquanto baixa) */
function vs2Rev(k, v) { if (typeof v === 'string' && v.startsWith('vs2img:')) { const h = v.slice(7), d = VS2.dados.get(h); if (d) return d; vs2Baixa(h); } return v; }

/* ---------- partição: estado -> documentos ---------- */
function vs2Ord(k, id, i) { const c = k + id; if (!VS2.ordem.has(c)) { let m = -1; VS2.ordem.forEach((v, x) => { if (x[0] === k && v > m) m = v; }); VS2.ordem.set(c, Math.max(i, m + 1)); } return VS2.ordem.get(c); }
function vs2Inimigo(t) { return !!t && !t.aliado && !t.dono; }
function vs2Segredos(st) { return st && st.inimigosPV ? ['r', 'rd', 'notas'] : ['pv', 'max', 'def', 'r', 'rd', 'notas']; }
function vs2DonoDoc(t) { const s = VS2.srv.get('tokens/' + t.id); if (s && s.x) return s.x.dono || ''; const ld = VS2.loc.get('tokens/' + t.id); if (ld && ld.d && ld.d.x) return ld.d.x.dono || '';
  return t.dono && (t.dono === VT_ME || (store.user && t.dono === store.user.id)) ? vs2Eu() : ''; }
function vs2LogK(e) { return vs2Fnv(`${e.t}|${e.txt}|${e.who}|${e.k}`); }
function vs2IniPub(ini, oc) { if (!ini || !Array.isArray(ini.ordem) || !oc.size || !ini.ordem.some(o => oc.has(o.id))) return ini;
  const L = ini.ordem.filter(o => !oc.has(o.id)); let t = 0; ini.ordem.forEach((o, i) => { if (i < ini.turno && !oc.has(o.id)) t++; });
  return Object.assign({}, ini, { ordem: L, turno: Math.min(t, Math.max(0, L.length - 1)) }); }
function vs2Parte(st) { const P = new Map(), gm = VS2.gm;
  const put = (k, j, x) => P.set(k, { j, x: x || null, s: j + '\u0001' + (x ? JSON.stringify(x) : '') });
  const oc = new Set();
  (st.tokens || []).forEach((t, i) => { if (!t || t.id == null) return; const id = String(t.id); if (!safeId(id)) return; const o = vs2Ord('t', id, i);
    if (t.oculto) { if (gm) { put('gm/t_' + id, vs2J(t), { o }); oc.add(id); } return; }
    let pub = t; if (gm && vs2Inimigo(t)) { const seg = {}; let tem = false; pub = Object.assign({}, t); vs2Segredos(st).forEach(k => { if (k in pub) { seg[k] = pub[k]; delete pub[k]; tem = true; } }); if (tem) put('gm/s_' + id, vs2J(seg)); }
    put('tokens/' + id, vs2J(pub), { dono: vs2DonoDoc(t), livre: !!t.livre, trava: !!t.trava, o }); });
  [['props', 'p', 'p_'], ['textos', 'x', 'x_']].forEach(([L, c, g]) => (st[L] || []).forEach((o, i) => { if (!o || o.id == null) return; const id = String(o.id); if (!safeId(id)) return; const ord = vs2Ord(c, id, i);
    if (o.oculto) { if (gm) put('gm/' + g + id, vs2J(o), { o: ord }); return; } put(L + '/' + id, vs2J(o), { o: ord }); }));
  put('estado/fog', vs2J(st.nevoa || { on: false, ops: [] }));
  const c = {}; Object.keys(st).forEach(k => { if (VS2_FORA.has(k)) return;
    if (k === 'cenas') c.cenas = (st.cenas || []).map(x => ({ id: x.id, nome: x.nome }));
    else if (k === 'm2pins') c.m2pins = (st.m2pins || []).filter(p => p && !p.gm);
    else if (k === 'ini') c.ini = vs2IniPub(st.ini, oc);
    else c[k] = st[k]; });
  put('estado/cena', vs2J(c));
  if (gm) { if ((st.cenas || []).some(x => x && Object.keys(x).some(k => k !== 'id' && k !== 'nome'))) put('gm/cenas', vs2J(st.cenas));
    const pg = (st.m2pins || []).filter(p => p && p.gm); if (pg.length) put('gm/pinos', vs2J(pg));
    if (c.ini !== st.ini) put('gm/ini', vs2J(st.ini)); }
  (st.log || []).slice(-60).forEach(e => { if (!e) return; const h = vs2LogK(e), gk = 'gm/l_' + h; if (VS2.logGM.has(gk)) { if (gm) put(gk, vs2J(e)); } else put('log/' + h, vs2J(e)); });
  return P; }

/* ---------- montagem: documentos -> estado (o inverso exato da partição) ---------- */
function vs2Pega(k) { const l = VS2.loc.get(k); if (l && !(l.exp && l.exp < Date.now())) return l.d; return VS2.srv.get(k) || null; }
function vs2Chaves() { const K = new Set(VS2.srv.keys()); VS2.loc.forEach((l, k) => { if (!(l.exp && l.exp < Date.now())) K.add(k); }); return K; }
function vs2Le(d) { if (!d || typeof d.j !== 'string') return null; try { return JSON.parse(d.j, vs2Rev); } catch (e) { return null; } }
function vs2Junta(K, G) { K = K || vs2Chaves(); G = G || vs2Pega; const cena = vs2Le(G('estado/cena')); if (!cena || typeof cena !== 'object') return null;
  const st = {}; Object.keys(cena).forEach(k => { st[k] = cena[k]; });
  if (VS2.gm) { const gc = vs2Le(G('gm/cenas')); if (Array.isArray(gc)) st.cenas = gc; const gp = vs2Le(G('gm/pinos')); if (Array.isArray(gp)) st.m2pins = [...(st.m2pins || []), ...gp]; const gi = vs2Le(G('gm/ini')); if (gi && typeof gi === 'object') st.ini = gi; }
  const nv = vs2Le(G('estado/fog')); st.nevoa = nv && typeof nv === 'object' ? nv : { on: false, ops: [] };
  const tok = [], pr = [], tx = [], lg = [], seg = new Map(); VS2.logGM = new Set();
  K.forEach(k => { const d = G(k); if (!d) return; const i = k.indexOf('/'), col = k.slice(0, i), id = k.slice(i + 1);
    const poe = (L, c) => { const o = vs2Le(d); if (o && typeof o === 'object' && o.id != null && safeId(String(o.id))) { const ord = d.x && typeof d.x.o === 'number' ? d.x.o : 1e9; VS2.ordem.set(c + o.id, ord); L.push([ord, o]); } };
    if (col === 'tokens') poe(tok, 't'); else if (col === 'props') poe(pr, 'p'); else if (col === 'textos') poe(tx, 'x');
    else if (col === 'log') { const e = vs2Le(d); if (e && typeof e === 'object') lg.push(e); }
    else if (col === 'gm' && VS2.gm) { if (id.startsWith('t_')) poe(tok, 't'); else if (id.startsWith('p_')) poe(pr, 'p'); else if (id.startsWith('x_')) poe(tx, 'x');
      else if (id.startsWith('s_')) { const s = vs2Le(d); if (s && typeof s === 'object') seg.set(id.slice(2), s); }
      else if (id.startsWith('l_')) { const e = vs2Le(d); if (e && typeof e === 'object') { lg.push(e); VS2.logGM.add(k); } } } });
  const ord = L => L.sort((a, b) => a[0] - b[0] || String(a[1].id).localeCompare(String(b[1].id))).map(x => x[1]);
  st.tokens = ord(tok); st.props = ord(pr); st.textos = ord(tx);
  st.tokens.forEach(t => { const s = seg.get(String(t.id)); if (s) Object.keys(s).forEach(k => { t[k] = s[k]; }); });
  st.log = lg.filter(e => e && typeof e.txt === 'string').sort((a, b) => (+a.t || 0) - (+b.t || 0)).slice(-60);
  if (!Array.isArray(st.desenhos)) st.desenhos = []; if (!st.grid) st.grid = { size: 70, on: true }; if (!st.bg) st.bg = { url: '', w: 1400, h: 1000 };
  if (!st.ini || !Array.isArray(st.ini.ordem)) st.ini = { on: false, ordem: [], turno: 0, rodada: 1 };
  limpaNums(st); st._owner = VS2.owner; st.updated = Date.now(); vs2EfemPoe(st, VT.st); vtNorm(st); return st; }

/* aplica no VT.st o que chegou do servidor (agrupado: vários documentos num quadro só) */
function vs2Agenda() { if (VS2.agJ) return; VS2.agJ = setTimeout(vs2Aplica, 16); }
function vs2Pronto() { return ['tokens', 'props', 'textos', 'estado', 'log', ...(VS2.gm ? ['gm'] : [])].every(c => VS2.prontos.has(c)); }
function vs2Aplica() { VS2.agJ = 0; if (!vs2Ativo() || !vs2Pronto()) return; const st = vs2Junta(); if (!st) return;
  if (VT.drag && VT.drag.k === 'tok' && VT.drag.cx != null) { const td = st.tokens.find(x => x.id === VT.drag.id); if (td) { td.x = VT.drag.cx; td.y = VT.drag.cy; } }
  const primeiro = !VT.st; VT.st = st; VS2.ult = vs2Parte(st); vs2Visto();
  if (primeiro || !VT.view._ok) vtCentra(); vtDesenha(); vtPainel(); vs2SalvaLocal();
  if (VS2.pedEspera.size) { const L = [...VS2.pedEspera]; VS2.pedEspera.clear(); L.forEach(([id, d]) => vs2Atende(id, d)); } }
/* cópia local do mestre (o mapa continua salvo no aparelho) */
function vs2SalvaLocal() { if (!VS2.gm || !VT.id) return; clearTimeout(VS2.salvaT); VS2.salvaT = setTimeout(() => { const e = ent(VT.id), st = VT.st; if (!e || !st || !vs2Ativo()) return;
    const j = JSON.stringify(st); if (/"vs2img:/.test(j)) { VS2.salvaT = 0; return vs2SalvaLocal(); }
    const c = JSON.parse(j); ['_owner', 'presenca', 'pings', 'm1laser', 'vs2reguas', 'm2bal', '_vivoIds'].forEach(k => delete c[k]); const keep = e.vtt; Object.assign(e, c, { id: e.id, vtt: keep }); _save(e); }, 1500); }

/* ---------- jogada: o que mudou vira gravação (ou pedido ao mestre) ---------- */
function vs2PodeEu(k, v) { if (VS2.gm) return true; const i = k.indexOf('/'), col = k.slice(0, i), eu = vs2Eu();
  if (col === 'log') return !!v;
  if (col !== 'tokens') return false;
  const s = VS2.srv.get(k);
  if (!v) return !!(s && s.x && s.x.dono === eu);
  if (!s) return v.x.dono === eu && !v.x.trava;
  const meu = s.x && (s.x.dono === eu || (s.x.livre && !s.x.trava));
  return !!meu && v.x.dono === s.x.dono && v.x.livre === s.x.livre && v.x.trava === s.x.trava; }
function vs2Alvos(op) { return [op.id, ...(op.ids || []), ...((op.L || []).map(l => Array.isArray(l) ? l[0] : null))].filter(x => x != null); }
function vs2Sinc(op, logAntes) { const antes = VS2.ult; if (!antes || !VT.st) return; const st = VT.st;
  /* registro: quem pediu (pedido do jogador) e o que é só do mestre (jogada em token oculto) */
  const novos = (st.log || []).filter(e => e && !logAntes.has(e));
  if (VS2.quem) novos.forEach(e => { e.who = VS2.quem; });
  if (VS2.gm && novos.length && vs2Alvos(op).some(id => { const t = (st.tokens || []).find(x => x.id === id); return t && t.oculto; })) novos.forEach(e => VS2.logGM.add('gm/l_' + vs2LogK(e)));
  const depois = vs2Parte(st), muda = new Map();
  depois.forEach((v, k) => { const a = antes.get(k); if (!a || a.s !== v.s) muda.set(k, v); });
  antes.forEach((v, k) => { if (!depois.has(k) && !k.startsWith('log/') && !k.startsWith('gm/l_')) muda.set(k, null); });
  VS2.ult = depois; if (!muda.size) return;
  if (VS2.gm) return vs2Enfila(op, muda);
  const dir = new Map([...muda].filter(([k, v]) => vs2PodeEu(k, v)));
  if (dir.size === muda.size) return vs2Enfila(op, muda);
  const exp = Date.now() + 6000; muda.forEach((v, k) => { if (!dir.has(k)) VS2.loc.set(k, { d: v, r: null, exp }); });
  if (op && (op.t === 'mv' || op.t === 'mvN') && dir.size) vs2Enfila(op, dir);
  vs2Pedido(op); }
/* revisão que o VT.st mostra para cada documento: é contra ela que a transação confere (não contra o que acabou de chegar e ainda não foi montado) */
function vs2Base(k) { const l = VS2.loc.get(k); if (l && l.r && l.r !== 'local') return l.r; if (VS2.vis.has(k)) return VS2.vis.get(k); const s = VS2.srv.get(k); return s ? s.r || null : null; }
function vs2Visto() { const V = new Map(); vs2Chaves().forEach(k => { const l = VS2.loc.get(k); if (l && !(l.exp && l.exp < Date.now()) && l.r && l.r !== 'local') V.set(k, l.r); else { const s = VS2.srv.get(k); V.set(k, s ? s.r || null : null); } }); VS2.vis = V; }
function vs2EhMov(op) { return !!op && (op.t === 'mv' || op.t === 'mvN'); }
function vs2Enfila(op, muda) { const e = { op: op ? JSON.parse(JSON.stringify(op)) : null, muda, r: vs2NovoR(), t: Date.now(), base: new Map(), tent: 0 };
  muda.forEach((v, k) => e.base.set(k, vs2Base(k)));
  const u = VS2.q[VS2.q.length - 1], k1 = muda.size === 1 ? [...muda.keys()][0] : null;
  if (u && !u.voo && k1 && u.muda.size === 1 && u.muda.has(k1) && vs2EhMov(u.op) && vs2EhMov(e.op)) { e.base = u.base; VS2.q[VS2.q.length - 1] = e; } else VS2.q.push(e);
  muda.forEach((v, k) => VS2.loc.set(k, { d: v, r: e.r }));
  if (!vs2Online()) { VS2.q = VS2.q.filter(x => x !== e); vs2ParaFila(e); return; }
  setTimeout(vs2Vai, 0); }
async function vs2Vai() { if (VS2.voo || !VS2.q.length || !vs2Ativo()) return; if (!vs2Online()) { VS2.q.splice(0).forEach(vs2ParaFila); return; }
  const e = VS2.q[0]; VS2.voo = true; e.voo = true; vs2Linha();
  try { await vs2Imagens(e); await vs2Grava(e); VS2.q.shift(); vs2Confirma(e); }
  catch (err) { VS2.q.shift(); vs2Falha(e, err); }
  finally { VS2.voo = false; vs2Linha(); if (VS2.q.length) setTimeout(vs2Vai, 0); } }
function vs2Corpo(k, v, r) { return Object.assign({ j: v.j, r, by: vs2Eu(), at: vs2TS() }, v.x || {}); }
function vs2Grande(e) { const fora = []; e.muda.forEach((v, k) => { const lim = k.startsWith('tokens/') || k.startsWith('props/') || k.startsWith('textos/') ? VS2_LIMTOK : k.startsWith('log/') || k.startsWith('gm/l_') ? 4000 : VS2_LIM; if (v && v.j.length > lim) fora.push([k, v.j.length, lim]); });
  fora.forEach(([k]) => { e.muda.delete(k); VS2.loc.set(k, { d: VS2.loc.get(k) ? VS2.loc.get(k).d : null, r: 'local' }); });
  if (fora.length) { const [k, n, lim] = fora[0]; toast(`A mesa ao vivo não recebeu esta mudança: ${vs2NomeDoc(k)} ficou com ${Math.round(n / 1024)} KB, e o limite é ${Math.round(lim / 1024)} KB. Ela ficou salva só no seu aparelho. Apague desenhos ou névoa antigos, ou use uma imagem menor.`); } }
function vs2NomeDoc(k) { return k.startsWith('tokens/') || k.startsWith('gm/t_') ? 'o token' : k === 'estado/fog' ? 'a névoa' : k === 'estado/cena' ? 'a cena (desenhos, paredes e áreas)' : k === 'gm/cenas' ? 'a lista de cenas' : 'um item'; }
/* D-07: o que o jogador cria no registro e nas imagens gasta a cota dele (firestore.rules: cota/{uid}_log e _img): um documento
   por transação, junto com a cota (n + 1, ult = id). As entradas do registro do jogador vão numa fila, uma por 1,1 s. */
async function vs2CriaCota(t, k, corpo, sid) { const fs = SH.fs(); if (!fs) throw Object.assign(new Error('sem fs'), { code: 'unavailable' }); const c = vs2Ref('cota/' + vs2Eu() + '_' + t, sid), alvo = vs2Ref(k, sid);
  await fs.runTransaction(async tx => { const sn = await tx.get(c); const n = (sn.exists ? +(sn.data() || {}).n || 0 : 0) + 1; tx.set(c, { n, ult: k.slice(k.indexOf('/') + 1), at: vs2TS() }); tx.set(alvo, corpo); }); }
function vs2LogCota(LG, r) { VS2.logEnv = VS2.logEnv || new Set(); VS2.logFila = VS2.logFila || [];
  LG.forEach(([k, v]) => { if (!VS2.logEnv.has(k)) { VS2.logEnv.add(k); VS2.logFila.push([k, vs2Corpo(k, v, r)]); } }); vs2LogVai(); }
async function vs2LogVai() { if (VS2.logVoo) return; VS2.logVoo = true;
  try { while (VS2.logFila.length) { const [k, c] = VS2.logFila.shift(); try { await vs2CriaCota('log', k, c); } catch (x) { fmLog('vtt-sync2.js:logCota', x); } await new Promise(ok => setTimeout(ok, 1100)); } }
  finally { VS2.logVoo = false; } }
async function vs2Grava(e) { vs2Grande(e); if (!VS2.gm) { const LG = [...e.muda].filter(([k, v]) => v && k.startsWith('log/')); LG.forEach(([k]) => e.muda.delete(k)); if (LG.length) vs2LogCota(LG, e.r); }
  const L = [...e.muda]; if (!L.length) { e.escrito = []; return; } const fs = SH.fs(); if (!fs) throw Object.assign(new Error('sem fs'), { code: 'unavailable' });
  if (L.length <= 12) {
    await fs.runTransaction(async tx => { const sn = await Promise.all(L.map(([k]) => tx.get(vs2Ref(k)))); let W = L, conf = false;
      sn.forEach((s, i) => { const rs = s.exists ? (s.data() || {}).r || null : null, b = e.base.get(L[i][0]); if (rs !== b || (b && VS2.rb.has(b))) conf = true; });
      if (conf && e.op) W = vs2Rebase(e, L, sn); e.conf = conf;
      W.forEach(([k, v]) => { if (v) tx.set(vs2Ref(k), vs2Corpo(k, v, e.r)); else tx.delete(vs2Ref(k)); }); e.escrito = W; });
    return; }
  for (let i = 0; i < L.length; i += 400) { const b = fs.batch(); L.slice(i, i + 400).forEach(([k, v]) => { if (v) b.set(vs2Ref(k), vs2Corpo(k, v, e.r)); else b.delete(vs2Ref(k)); }); await b.commit(); }
  e.escrito = L; }
/* outra pessoa mexeu no mesmo item: a jogada é refeita em cima da versão do servidor (nada se perde) */
function vs2Rebase(e, L, sn) { const srvD = new Map(); L.forEach(([k], i) => { const s = sn[i]; if (!s.exists) { srvD.set(k, null); return; } const d = s.data() || {}, x = Object.assign({}, d); ['j', 'r', 'by', 'at'].forEach(c => delete x[c]); srvD.set(k, { j: d.j, x: Object.keys(x).length ? x : null, r: d.r }); });
  const ult = VS2.ult || new Map(), K = new Set([...ult.keys(), ...L.map(([k]) => k)]), G = k => srvD.has(k) ? srvD.get(k) : ult.get(k) || null;
  const tmp = vs2Junta(K, G); if (!tmp) return L; try { vtAplica(tmp, JSON.parse(JSON.stringify(e.op))); } catch (x) { return L; }
  const P = vs2Parte(tmp), W = []; L.forEach(([k]) => { const v = P.get(k) || null, s = srvD.get(k); if (v && s && v.j === s.j && JSON.stringify(v.x) === JSON.stringify(s.x)) return; if (!v && !s) return; W.push([k, v]); });
  e.rebase = true; VS2.rb.add(e.r); if (VS2.rb.size > 400) VS2.rb = new Set([...VS2.rb].slice(-200)); return W; }
function vs2Confirma(e) { (e.escrito || []).forEach(([k, v]) => { const cur = VS2.srv.get(k), b = e.base.get(k);
    if (!cur || (cur.r || null) === b || cur.r === e.r) { if (v) VS2.srv.set(k, Object.assign({}, v, { r: e.r })); else VS2.srv.delete(k); }
    if (!e.rebase) VS2.vis.set(k, v ? e.r : null); const l = VS2.loc.get(k); if (l && l.r === e.r) VS2.loc.delete(k); });
  e.muda.forEach((v, k) => { const l = VS2.loc.get(k); if (l && l.r === e.r) VS2.loc.delete(k); });
  if (e.rebase) vs2Agenda(); }
function vs2Falha(e, err) { const c = err && err.code || '';
  if (c === 'unavailable' || c === 'deadline-exceeded' || (!c && /offline|network|fetch/i.test(err && err.message || ''))) { vs2Rede('off'); vs2ParaFila(e); return; }
  if ((c === 'aborted' || c === 'resource-exhausted') && e.tent < 6) { e.tent++; e.voo = false; VS2.q.unshift(e); return; }
  e.muda.forEach((v, k) => { const l = VS2.loc.get(k); if (l && l.r === e.r) VS2.loc.delete(k); }); vs2Agenda();
  toast(c === 'permission-denied' ? (VS2.gm ? 'O servidor recusou esta mudança. Recarregue a página e tente de novo.' : 'Esta jogada não foi para a mesa: só o mestre ou o dono do token mexe nisso.')
    : c === 'aborted' ? 'Muita gente mexeu no mesmo item ao mesmo tempo e esta jogada não entrou. Faça de novo.' : 'Esta jogada não foi para a mesa. Tente de novo.'); }

/* ---------- pedidos do jogador (o mestre confere e aplica) ---------- */
const VS2_PED_TIPOS = new Set(['mv', 'mvN', 'porta', 'draw', 'draw~', 'draw-', 'm2-apaga', 'area+', 'area-', 'pv', 'pvs', 'cond', 'fx+', 'fx-', 'm2-pin+', 'turno', 'txt+', 'm2-rola', 'log']);
function vs2Pedido(op) { if (!op || !VS2_PED_TIPOS.has(op.t)) return; const o = JSON.parse(JSON.stringify(op)); delete o._id; const j = JSON.stringify(o);
  if (j.length > 20000) { toast('Esta jogada é grande demais para enviar ao mestre.'); return; }
  const id = vs2NovoR().replace(/[^\w.-]/g, ''), body = { j, by: vs2Eu(), nome: vtNome().slice(0, 60), at: vs2TS() };
  if (!vs2Online()) { VS2.fila.set('pedidos/' + id, { ped: body, t: Date.now() }); vs2AvisaOff(); vs2Linha(); return; }
  vs2Ref('pedidos/' + id).set(body).catch(err => { if (err && (err.code === 'unavailable' || /offline/i.test(err.message || ''))) { VS2.fila.set('pedidos/' + id, { ped: body, t: Date.now() }); vs2Rede('off'); } else toast('O mestre não recebeu esta jogada. Tente de novo.'); }); }
function vs2PedidoOk(op, by) { const st = VT.st; if (!st || !op || typeof op.t !== 'string' || !VS2_PED_TIPOS.has(op.t)) return false; const P = st.perm || {};
  const tok = id => (st.tokens || []).find(t => t.id === id), vis = id => { const t = tok(id); return !!t && !t.oculto; };
  const mexe = id => { const t = tok(id), d = VS2.srv.get('tokens/' + id); return !!t && !t.trava && !t.oculto && !!d && !!d.x && (d.x.dono === by || !!d.x.livre); };
  switch (op.t) {
    case 'mv': return mexe(op.id);
    case 'mvN': return Array.isArray(op.L) && op.L.length <= 50 && op.L.every(l => Array.isArray(l) && mexe(l[0]));
    case 'porta': { const w = (st.paredes || []).find(x => x.id === op.id); return !!w && !!w.porta && !w.trancada; }
    case 'draw': case 'draw~': case 'draw-': case 'm2-apaga': case 'txt+': return P.desenho !== false;
    case 'area+': case 'area-': return P.areas !== false;
    case 'pv': case 'cond': case 'fx+': case 'fx-': return vis(op.id);
    case 'pvs': return Array.isArray(op.L) && op.L.every(l => Array.isArray(l) && vis(l[0]));
    case 'm2-pin+': return !!op.p && !op.p.gm;
    case 'm2-rola': case 'log': return P.dados !== false;
    case 'turno': { const o = st.ini && (st.ini.ordem || [])[st.ini.turno], d = o && VS2.srv.get('tokens/' + o.id); return op.d === 1 && !!d && !!d.x && d.x.dono === by; }
  } return false; }
function vs2Atende(id, d) { if (VS2.pedFeito.has(id)) return; if (!VT.st || !vs2Pronto()) { VS2.pedEspera.set(id, d); return; } VS2.pedFeito.add(id); let op = null; try { op = JSON.parse(d.j); } catch (e) { fmLog('vtt-sync2.js:206', e); }
  const ref = vs2Ref('pedidos/' + id), apaga = () => ref.delete().catch(e => { fmLog('vtt-sync2.js:207', e); });
  if (!op || !vs2PedidoOk(op, d.by) || !VT.st) return apaga();
  const u = VT.undo.slice(), rd = VT.redo.slice(); VS2.quem = String(d.nome || 'Jogador').slice(0, 60);
  try { vtOp(op); } catch (e) { fmLog('vtt-sync2.js:210', e); } finally { VS2.quem = ''; VT.undo = u; VT.redo = rd; } apaga(); }

/* ---------- imagens: sobem uma vez, em pedaços; descem uma vez e ficam no IndexedDB ---------- */
function vs2Idb() { if (VS2.idb) return VS2.idb; VS2.idb = new Promise(res => { try { const r = indexedDB.open('fm-vs2', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } }); return VS2.idb; }
async function vs2IdbLe(h) { const db = await vs2Idb(); if (!db) return null; return new Promise(res => { try { const q = db.transaction('img').objectStore('img').get(h); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } }); }
async function vs2IdbPoe(h, s) { const db = await vs2Idb(); if (!db) return; try { db.transaction('img', 'readwrite').objectStore('img').put(s, h); } catch (e) { fmLog('vtt-sync2.js:215', e); } }
async function vs2Imagens(e) { const H = new Set(); e.muda.forEach(v => { if (v) (v.j.match(/vs2img:h[0-9a-z]+/g) || []).forEach(x => H.add(x.slice(7))); }); for (const h of H) await vs2Sobe(h); }
async function vs2Sobe(h, sid, gm) { if (VS2.subiu.has(h)) return; const s = VS2.dados.get(h); if (!s) return; const n = Math.ceil(s.length / VS2_PEDACO);
  if (n > 40) { toast('Esta imagem é grande demais para a mesa ao vivo (mais de 28 MB). Use uma imagem menor.'); VS2.subiu.add(h); return; }
  const m = vs2Ref('img/' + h, sid), sn = await m.get(); if (sn.exists) { VS2.subiu.add(h); return; }
  const poe = (k, corpo) => (gm || VS2.gm) ? vs2Ref(k, sid).set(corpo) : vs2CriaCota('img', k, corpo, sid);   /* D-07: o jogador gasta a cota _img */
  for (let i = 0; i < n; i++) await poe('img/' + h + '_' + i, { c: s.slice(i * VS2_PEDACO, (i + 1) * VS2_PEDACO), by: vs2Eu(), at: vs2TS() });
  await poe('img/' + h, { n, tam: s.length, by: vs2Eu(), at: vs2TS() }); VS2.subiu.add(h); vs2IdbPoe(h, s); }
function vs2Baixa(h) { if (VS2.dados.has(h) || VS2.baixando.has(h) || !/^h[0-9a-z]+$/.test(h)) return; const tent = (VS2.tentImg = VS2.tentImg || new Map()).get(h) || 0; if (tent > 30) return; VS2.tentImg.set(h, tent + 1);
  const p = (async () => { let s = await vs2IdbLe(h);
    if (!s && vs2Ativo()) { const m = await vs2Ref('img/' + h).get(); if (!m.exists) { setTimeout(() => { VS2.baixando.delete(h); vs2Baixa(h); }, 1200); return 'espera'; }
      const n = Math.min(40, +(m.data() || {}).n || 0), R = await Promise.all(Array.from({ length: n }, (x, i) => vs2Ref('img/' + h + '_' + i).get())); s = R.map(x => (x.data() || {}).c || '').join('');
      if (s) vs2IdbPoe(h, s); }
    if (s && /^data:image\/[a-z0-9.+-]+[;,]/i.test(s)) { VS2.dados.set(h, s); VS2.hs.set(s, h); VS2.subiu.add(h); vs2Agenda(); } })()
    .catch(() => setTimeout(() => { VS2.baixando.delete(h); vs2Baixa(h); }, 2000)).then(r => { if (r !== 'espera') VS2.baixando.delete(h); });
  VS2.baixando.set(h, p); }

/* ---------- efêmeros: um documento por pessoa, no máximo 1 gravação por segundo ---------- */
function vs2EfemMeu() { const st = VT.st || {}, ag = Date.now(), bal = {};
  Object.keys(st.m2bal || {}).forEach(k => { const b = st.m2bal[k]; if (VS2.meusBal.has(k) && b && ag - (b.t || 0) < 60000) bal[k] = b; });
  const pr = st.presenca && st.presenca[VT_ME];
  return { id: VT_ME, n: vtNome().slice(0, 60), gm: VS2.gm, t: pr && pr.t || 0,
    pings: (st.pings || []).filter(p => p && VS2.meus.has(p.id) && ag - (p.t || 0) < 60000).slice(-4),
    laser: (st.m1laser || []).filter(s => s && s.de === VT_ME && ag - (s.t || 0) < 8000).slice(-3), bal,
    regua: VS2.regua, rf: VS2.rf.slice(-3), seg: VS2.gm ? st.m2seg || null : null }; }
function vs2EfemAgenda() { if (!vs2Ativo()) return; let j = JSON.stringify(vs2EfemMeu()); if (j.length > 19000) { const o = vs2EfemMeu(); o.laser = o.laser.slice(-1).map(s => Object.assign({}, s, { p: (s.p || []).slice(-60) })); j = JSON.stringify(o).slice(0, 19000); }
  if (j === VS2.ef.ult && VS2.ef.prox == null) return; VS2.ef.prox = j; vs2EfemVai(); }
function vs2EfemVai() { const E = VS2.ef; if (E.voo || E.prox == null || !vs2Ativo() || !vs2Online()) return; const espera = E.t + VS2_EFEM_MS - Date.now();
  if (espera > 0) { clearTimeout(E.to); E.to = setTimeout(vs2EfemVai, espera); return; }
  const j = E.prox; E.prox = null; if (j === E.ult) return; E.voo = true;
  vs2Ref('efem/' + vs2Eu()).set({ j, nome: vtNome().slice(0, 60), at: vs2TS() }).then(() => { E.ult = j; }, () => { if (E.prox == null) E.prox = j; })
    .finally(() => { E.voo = false; E.t = Date.now(); if (E.prox != null) vs2EfemVai(); }); }
function vs2EfemPoe(st, velho) { if (!st) return; const ag = Date.now(), eu = vs2Eu(), O = [...VS2.efs].filter(([u]) => u !== eu).map(([, v]) => v), v = velho || st;
  const arr = x => Array.isArray(x) ? x : [];
  st.pings = [...arr(v.pings).filter(p => p && VS2.meus.has(p.id)), ...O.flatMap(o => arr(o.pings))].filter(p => p && ag - (+p.t || 0) < 60000).slice(-10);
  st.m1laser = [...arr(v.m1laser).filter(s => s && s.de === VT_ME), ...O.flatMap(o => arr(o.laser))].filter(s => s && ag - (+s.t || 0) < 8000);
  const pr = {}; if (v.presenca && v.presenca[VT_ME]) pr[VT_ME] = v.presenca[VT_ME];
  O.forEach(o => { if (o.id && typeof o.id === 'string' && o.id !== VT_ME) pr[o.id] = { id: o.id, n: String(o.n || 'Jogador').slice(0, 60), gm: !!o.gm, t: +o.t || o._at || 0 }; }); st.presenca = pr;
  const bal = {}; Object.keys(v.m2bal || {}).forEach(k => { if (VS2.meusBal.has(k)) bal[k] = v.m2bal[k]; }); O.forEach(o => Object.assign(bal, o.bal && typeof o.bal === 'object' ? o.bal : {})); st.m2bal = bal;
  st.vs2reguas = O.flatMap(o => [o.regua, ...arr(o.rf)].filter(r => r && typeof r === 'object').map(r => ({ x0: +r.x0 || 0, y0: +r.y0 || 0, x1: +r.x1 || 0, y1: +r.y1 || 0, way: arr(r.way).slice(0, 30), n: String(o.n || '') })));
  if (!VS2.gm) { const d = VS2.efs.get(VS2.owner); st.m2seg = d && d.seg || null; } else st.m2seg = v.m2seg || st.m2seg || null; }

/* ---------- conexão verdadeira e fila sem conexão (só a jogada mais nova de cada item; a superada é descartada) ---------- */
function vs2Online() { return navigator.onLine !== false && VS2.rede !== 'off'; }
function vs2Rede(r) { const era = VS2.rede; VS2.rede = r; if (r === 'off' && era !== 'off') vs2AvisaOff(); if (r === 'ok' && era === 'off') { VS2.avisouOff = false; setTimeout(vs2Reenvia, 200); setTimeout(vs2Vai, 250); setTimeout(vs2EfemVai, 300); } vs2Linha(); }
function vs2AvisaOff() { if (VS2.avisouOff || !vs2Ativo()) return; VS2.avisouOff = true; toast('Sem conexão: suas jogadas ficam guardadas aqui e vão para a mesa quando a internet voltar. Se alguém mexer no mesmo item antes, vale a jogada mais nova.'); }
function vs2ParaFila(e) { e.muda.forEach((v, k) => { const f = VS2.fila.get(k); VS2.fila.set(k, { v, base: f ? f.base : e.base.get(k), t: f ? f.t : e.t, r: e.r }); VS2.loc.set(k, { d: v, r: e.r }); });
  if (e.op && !VS2.gm) { /* pedido que ainda não foi: segue como pedido */ } vs2AvisaOff(); vs2Linha(); }
async function vs2Reenvia() { if (VS2.reenv || !VS2.fila.size || !vs2Online() || !vs2Ativo()) return; const fs = SH.fs(); if (!fs) return; VS2.reenv = true; let foi = 0, desc = 0;
  try { for (const [k, f] of [...VS2.fila]) {
      if (k.startsWith('pedidos/')) { if (Date.now() - f.t < 120000) { await vs2Ref(k).set(f.ped); foi++; } else desc++; VS2.fila.delete(k); continue; }
      const r = vs2NovoR(); let ok = true;
      const imgs = f.v ? (f.v.j.match(/vs2img:h[0-9a-z]+/g) || []) : []; for (const x of imgs) await vs2Sobe(x.slice(7));
      await fs.runTransaction(async tx => { const s = await tx.get(vs2Ref(k)), d = s.exists ? s.data() || {} : null, rs = d ? d.r || null : null;
        if (rs !== (f.base || null) && !(d && d.by === vs2Eu() && String(rs || '').startsWith(VT_ME.slice(0, 12) + '.'))) { ok = false; return; }
        if (f.v) tx.set(vs2Ref(k), vs2Corpo(k, f.v, r)); else if (s.exists) tx.delete(vs2Ref(k)); });
      VS2.fila.delete(k); const l = VS2.loc.get(k); if (l && l.r === f.r) VS2.loc.delete(k);
      if (ok) { foi++; if (f.v) VS2.srv.set(k, Object.assign({}, f.v, { r })); else VS2.srv.delete(k); } else desc++; }
    if (desc) toast(desc === 1 ? 'Conexão de volta. Uma jogada feita sem conexão foi descartada: alguém mexeu no mesmo item depois, e vale a jogada mais nova.' : `Conexão de volta. ${desc} jogadas feitas sem conexão foram descartadas: alguém mexeu nos mesmos itens depois, e vale a jogada mais nova.`);
    else if (foi) toast(foi === 1 ? 'Conexão de volta: sua jogada foi para a mesa.' : `Conexão de volta: ${foi} jogadas foram para a mesa.`); }
  catch (err) { if (err && err.code === 'unavailable') vs2Rede('off'); }
  finally { VS2.reenv = false; vs2Agenda(); vs2Linha(); } }
function vs2Linha() { const lv = document.getElementById('vt-live'); if (!lv || !vs2Ativo()) return; const n = VS2.fila.size, off = !vs2Online();
  const base = (vs2GMReal() ? 'Ao vivo · Mestre' : 'Ao vivo') + (VS2.comoJog ? ' · vendo como jogador' : '');
  const t = off ? base + ' · sem conexão' + (n ? ` (${n} na fila)` : '') : n || VS2.reenv ? base + ' · enviando…' : base;
  if (lv.textContent !== t) lv.textContent = t; lv.classList.toggle('vs2-off', off); lv.classList.add('on');
  lv.title = off ? 'Sem conexão com o servidor. As jogadas ficam guardadas aqui e vão quando a internet voltar.' : 'Conectado à mesa ao vivo'; lv.setAttribute('role', 'status'); }
window.addEventListener('offline', () => { if (vs2Ativo()) vs2Rede('off'); });
window.addEventListener('online', () => { if (vs2Ativo()) setTimeout(() => { if (navigator.onLine !== false) vs2Rede('ok'); }, 400); });
setInterval(() => { if (vs2Ativo() && VS2.fila.size && vs2Online()) vs2Reenvia(); }, 4000);

/* ---------- ligar: ouvir os documentos da mesa ---------- */
function vs2Desliga() { VS2.un.forEach(f => { try { f(); } catch (e) { fmLog('vtt-sync2.js:286', e); } }); VS2.un = []; const tinha = VS2.fila.size;
  Object.assign(VS2, { on: false, sid: null, owner: '', gm: false, ult: null, q: [], voo: false, comoJog: false, regua: null, rede: 'ok', avisouOff: false });
  VS2.srv.clear(); VS2.loc.clear(); VS2.fila.clear(); VS2.efs.clear(); VS2.ordem.clear(); VS2.pedFeito.clear(); VS2.prontos.clear(); VS2.pedEspera.clear(); VS2.vis.clear(); VS2.ef = { ult: '', prox: null, voo: false, t: 0, to: 0 };
  if (tinha) toast(`${tinha} jogada(s) feitas sem conexão não foram enviadas porque você saiu do mapa.`); }
function vs2DocSnap(col, sn) { const d = sn.data() || {}, x = Object.assign({}, d); ['j', 'r', 'by', 'at'].forEach(c => delete x[c]); return { j: typeof d.j === 'string' ? d.j : '', x: Object.keys(x).length ? x : null, r: d.r || null, by: d.by || '', at: vs2Ms(d.at) }; }
function vs2Col(col, sn) { const pref = col + '/', vistos = new Set(); let mudou = !VS2.prontos.has(col), ef = false; VS2.prontos.add(col);
  (sn.docs || []).forEach(dc => { if (dc.metadata && dc.metadata.hasPendingWrites) { vistos.add(pref + dc.id); return; } const k = pref + dc.id; vistos.add(k);
    if (col === 'pedidos') { if (VS2.gm) vs2Atende(dc.id, dc.data() || {}); return; }
    if (col === 'img') return;
    if (col === 'efem') { const d = dc.data() || {}; let o = null; try { o = JSON.parse(d.j); } catch (e) { fmLog('vtt-sync2.js:295', e); } if (o && typeof o === 'object') { o._at = vs2Ms(d.at); VS2.efs.set(dc.id, o); ef = true; } return; }
    const v = vs2DocSnap(col, dc), a = VS2.srv.get(k); if (a && a.r === v.r && a.j === v.j) return; VS2.srv.set(k, v); mudou = true;
    const l = VS2.loc.get(k); if (l && (l.r === v.r || l.r === null)) VS2.loc.delete(k); });
  if (col === 'efem') { [...VS2.efs.keys()].forEach(u => { if (!vistos.has(pref + u)) { VS2.efs.delete(u); ef = true; } }); if (ef && VT.st) { vs2EfemPoe(VT.st, VT.st); vtDesenha(); const sg = Object.values(VT.st.presenca || {}).map(p => p.id + p.n + p.gm).sort().join('|'); if (sg !== VS2.presSig) { VS2.presSig = sg; if (document.querySelector('.vt-pres')) vtPainel(); } } return; }
  if (col === 'pedidos' || col === 'img') return;
  [...VS2.srv.keys()].forEach(k => { if (k.startsWith(pref) && !vistos.has(k)) { VS2.srv.delete(k); mudou = true; const l = VS2.loc.get(k); if (l && l.r === null) VS2.loc.delete(k); } });
  if (mudou) { if (col === 'log' && VS2.gm) vs2LimpaLog(); vs2Agenda(); } }
function vs2LimpaLog() { const L = [...VS2.srv.keys()].filter(k => k.startsWith('log/') || k.startsWith('gm/l_')); if (L.length <= 90) return;
  const ord = L.map(k => { const e = vs2Le(VS2.srv.get(k)) || {}; return [+e.t || 0, k]; }).sort((a, b) => a[0] - b[0]).slice(0, L.length - 60);
  const fs = SH.fs(); if (!fs) return; const b = fs.batch(); ord.forEach(([, k]) => b.delete(vs2Ref(k))); b.commit().catch(e => { fmLog('vtt-sync2.js:304', e); }); }
function vs2Comeca(sid, raiz) { if ((VS2.on && VS2.sid === sid) || VT.sid !== sid) return; vs2Desliga();
  const u = store.user && store.user.id; Object.assign(VS2, { on: true, sid, owner: raiz.owner || '', gm: !!(u && (u === raiz.owner || (raiz.edit === 'mestre' && u === raiz.mestre))) });
  const R = vs2Raiz(sid); if (!R) return; const ouve = col => VS2.un.push(R.collection(col).onSnapshot(sn => { if (VS2.sid === sid) vs2Col(col, sn); }, err => { if (err && err.code !== 'permission-denied') vs2Rede('off'); }));
  VS2_COLS.forEach(ouve); if (VS2.gm) VS2_COLS_GM.forEach(ouve);
  VS2.un.push(R.onSnapshot({ includeMetadataChanges: true }, sn => { if (VS2.sid !== sid) return; if (!sn.exists) { vs2Desliga(); return; } vs2Rede(sn.metadata && sn.metadata.fromCache ? 'off' : 'ok'); }, () => { }));
  if (VS2.gm) setTimeout(() => vs2Faxina(sid), 5000);
  vtPresenca(); vs2Linha(); }
/* o mestre limpa efêmeros de quem saiu há mais de um dia */
function vs2Faxina(sid) { if (!VS2.gm || VS2.sid !== sid) return; const ag = Date.now(); VS2.efs.forEach((o, u) => { if (u !== vs2Eu() && o._at && ag - o._at > 86400000) vs2Ref('efem/' + u).delete().catch(e => { fmLog('vtt-sync2.js:313', e); }); }); }
/* publica um estado completo como documentos v2 (mesa nova ou migração) */
async function vs2Publica(sid, st) { const fs = SH.fs(), velhoGm = VS2.gm, velhoSid = VS2.sid; VS2.gm = true;
  let P; try { P = vs2Parte(st); } finally { VS2.gm = velhoGm; }
  const H = new Set(); P.forEach(v => (v.j.match(/vs2img:h[0-9a-z]+/g) || []).forEach(x => H.add(x.slice(7)))); for (const h of H) await vs2Sobe(h, sid, true);   /* quem publica é o mestre: imagens fora da cota do jogador */
  const r = vs2NovoR(), L = [...P], grandes = L.filter(([k, v]) => v.j.length > (k.startsWith('tokens/') || k.startsWith('props/') || k.startsWith('textos/') ? VS2_LIMTOK : VS2_LIM));
  if (grandes.length) throw Object.assign(new Error('grande'), { code: 'vs2-grande', k: grandes[0][0], n: grandes[0][1].j.length });
  let b = fs.batch(), n = 0, tam = 0; for (const [k, v] of L) { const c = vs2Corpo(k, v, r); if (n >= 400 || tam + v.j.length > 8000000) { await b.commit(); b = fs.batch(); n = 0; tam = 0; } b.set(vs2Ref(k, sid), c); n++; tam += v.j.length; }
  if (n) await b.commit(); VS2.sid = velhoSid; return P; }
async function vs2Abre(e, sid, st) { const fs = SH.fs(); try {
    await fs.collection('shared').doc(sid).set({ owner: store.user.id, kind: 'mapa', nome: e.nome || 'Mapa', mode: 'link', edit: 'todos', mestre: '', json: VS2_MARCA, updated: Date.now() });
    await vs2Publica(sid, st); e.vtt = { sid, v: 2 }; _save(e); copyText(location.origin + location.pathname + '#vtt-' + sid, 'Link da mesa copiado: mande para os jogadores'); go('vtt-' + sid); }
  catch (err) { try { await fs.collection('shared').doc(sid).delete(); } catch (x) { fmLog('vtt-sync2.js:325', x); }
    toast(err && err.code === 'vs2-grande' ? `O mapa não abriu ao vivo: ${vs2NomeDoc(err.k)} tem ${Math.round(err.n / 1024)} KB e o limite é ${Math.round(VS2_LIM / 1024)} KB. Apague desenhos ou névoa antigos.` : err && err.code === 'permission-denied' ? 'O servidor não deixou abrir o mapa. Entre de novo na sua conta e tente outra vez.' : 'Não foi possível abrir o mapa agora. Confira a internet e tente de novo.'); } }
/* mesa antiga (JSON único): o dono migra ao abrir; os outros esperam a marca v2 */
async function vs2Liga(sid) { const R = vs2Suporta() && vs2Raiz(sid); if (!R || (VS2.on && VS2.sid === sid) || VS2.legSid === sid) return; if (VS2.ligando === sid) return; VS2.ligando = sid;
  try { await vs2Auth(); const sn = await R.get(); if (!sn.exists || VT.sid !== sid) return; const d = sn.data() || {};
    if (d.json === VS2_MARCA) return vs2Comeca(sid, d);
    if (store.user && store.user.id === d.owner) { let st = null; try { st = JSON.parse(d.json); } catch (e) { fmLog('vtt-sync2.js:331', e); }
      if (st && Array.isArray(st.tokens)) { delete st._owner; delete st._vivoIds; await vs2Publica(sid, st); await R.update({ json: VS2_MARCA, updated: Date.now() }); const own = list('mapa').find(m => m.vtt && m.vtt.sid === sid); if (own) { own.vtt.v = 2; _save(own); } return vs2Comeca(sid, d); } }
    /* jogador numa mesa antiga: o leitor antigo continua até o dono migrar */
    const un = R.onSnapshot(s2 => { const x = s2.exists ? s2.data() || {} : null; if (x && x.json === VS2_MARCA && VT.sid === sid) { un(); VS2.unLeg = null; VS2.legSid = null; if (VT.un) { VT.un(); VT.un = null; } vs2Comeca(sid, x); } }, () => { });
    VS2.unLeg = un; VS2.legSid = sid; }
  catch (e) { fmLog('vtt-sync2.js:336', e); } finally { if (VS2.ligando === sid) VS2.ligando = null; } }
/* vigia: se a mesa aberta na tela não está ligada (troca rápida de mapa, migração em andamento), liga de novo */
setInterval(() => { const sid = VT.sid; if (!sid || !vs2Suporta() || !/^#vtt-/.test(location.hash) || vs2Ativo() || VS2.ligando || VS2.legSid === sid || !safeId(sid)) return; vs2Liga(sid); }, 2000);

/* ---------- embrulhos ---------- */
const _vs2After = AFTER.vtt;
AFTER.vtt = async function () { const sid = S.route.split('-').slice(1).join('-'); const r = await _vs2After.apply(this, arguments);
  if (safeId(sid) && VT.sid === sid) { if (VS2.on && VS2.sid === sid) { if (VT.st) { vtDesenha(); vs2Linha(); } } else vs2Liga(sid); } return r; };
const _vs2Solta = vtSolta; vtSolta = function () { vs2Desliga(); if (VS2.unLeg) { try { VS2.unLeg(); } catch (e) { fmLog('vtt-sync2.js:344', e); } VS2.unLeg = null; } VS2.legSid = null; return _vs2Solta.apply(this, arguments); };
const VS2_EFEM_OPS = new Set(['ping', 'eu', 'm1-laser', 'm2-vista', 'm2-segue']);
fmExt.envolve('vtOp', 'vtt-sync2:vs2Op', _vs2Op => function (op) { if (!op || !vs2Ativo() || !VT.st) { const r = _vs2Op.apply(this, arguments); if (op && op.t === 'ini' && VS2.desempata) vs2DesempataMapa(); return r; }
  if (op.t === 'ping' && op.p) VS2.meus.add(op.p.id); if (op.t === 'm2-rola' && op.id != null) VS2.meusBal.add(String(op.id));
  const logAntes = new Set(VT.st.log || []), r = _vs2Op.apply(this, arguments);
  if (op.t === 'ini' && VS2.desempata) vs2DesempataMapa();
  if (VS2_EFEM_OPS.has(op.t)) { vs2EfemAgenda(); return r; }
  try { vs2Sinc(op, logAntes); } catch (e) { fmLog('vtt-sync2.js:351', e); } vs2EfemAgenda(); if (VS2.gm) vs2SalvaLocal(); return r; });
/* desfazer/refazer do mestre (vtt-aovivo) e mudanças diretas também passam pela partição: vtOp acima cobre */

/* ---------- régua compartilhada (V-09) e réguas fixas ---------- */
document.addEventListener('pointermove', () => { const dg = VT.drag; if (!dg || dg.k !== 'regua') return; VS2.regua = { x0: Math.round(dg.x0), y0: Math.round(dg.y0), x1: Math.round(dg.x1), y1: Math.round(dg.y1), way: (dg.way || []).map(p => [Math.round(p[0]), Math.round(p[1])]) }; vs2EfemAgenda(); });
window.addEventListener('pointerup', () => { if (!VS2.regua) return; const r = VS2.regua; VS2.regua = null; if (VS2.fixar && Math.hypot(r.x1 - r.x0, r.y1 - r.y0) > 4) { VS2.rf.push(r); VS2.rf = VS2.rf.slice(-3); } vs2EfemAgenda(); vtDesenha(); }, true);
A['vs2-fixar'] = el => { VS2.fixar = !VS2.fixar; if (el && el.setAttribute) el.setAttribute('aria-pressed', String(VS2.fixar)); toast(VS2.fixar ? 'Réguas fixas: a próxima medição fica no mapa para todos.' : 'Réguas voltam a sumir ao soltar.'); vtPainel(); };
A['vs2-limpar-reguas'] = () => { VS2.rf = []; vs2EfemAgenda(); vtDesenha(); vtPainel(); };
function vs2PintaRegua(c, r, cor, rot) { const st = VT.st, P = [...(r.way || []), [r.x0, r.y0], [r.x1, r.y1]]; let m = 0, q = 0; c.strokeStyle = cor; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath();
  P.forEach(([x, y], i) => { const [a, b] = vtTela(x, y); i ? c.lineTo(a, b) : c.moveTo(a, b); if (i) { const d = vtMede(st, P[i - 1][0], P[i - 1][1], x, y); m += d.m; q += d.q; } }); c.stroke(); c.setLineDash([]);
  const [e2, f] = vtTela(r.x1, r.y1), txt = `${rot ? rot + ': ' : ''}${fmtN(Math.round(m * 10) / 10)} m (${fmtN(Math.round(q * 10) / 10)} ${vtCelN(st, q)})`; c.font = '700 13px system-ui,sans-serif'; const tw = c.measureText(txt).width;
  c.fillStyle = 'rgba(0,0,0,.75)'; c.fillRect(e2 + 10, f - 12, tw + 12, 24); c.fillStyle = cor; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, e2 + 16, f); }

/* ---------- pintura: ver como jogador (V-10), réguas dos outros, ferramentas por papel (V-08), indicador ---------- */
fmExt.envolve('vtPinta', 'vtt-sync2:vs2Pinta', _vs2Pinta => function () { const st = VT.st; let r;
  if (VS2.comoJog && st && vs2GMReal()) { const sid = VT.sid, dono = st._owner; VT.sid = sid || '__previa'; st._owner = '__previa'; try { r = _vs2Pinta.apply(this, arguments); } finally { VT.sid = sid; st._owner = dono; } }
  else r = _vs2Pinta.apply(this, arguments);
  const c = VT.cx; if (c && st) { const L = [...(st.vs2reguas || []).map(x => [x, '#7dd3fc', x.n]), ...VS2.rf.map(x => [x, '#fde68a', 'Fixa'])];
    if (L.length) { c.save(); c.setTransform(devicePixelRatio || 1, 0, 0, devicePixelRatio || 1, 0, 0); L.forEach(([x, cor, n]) => { try { vs2PintaRegua(c, x, cor, n); } catch (e) { fmLog('vtt-sync2.js:369', e); } }); c.restore(); } }
  const vt = document.getElementById('vt'); if (vt) { const jog = !!VT.sid && !vs2GMReal(); if (vt.classList.contains('vs2-jog') !== jog) vt.classList.toggle('vs2-jog', jog); vs2BotaoPrevia(vt); }
  if (vs2Ativo()) vs2Linha(); else if (VS2.comoJog && !VT.sid) { const lv = document.getElementById('vt-live'); if (lv) lv.textContent = 'Só neste aparelho · vendo como jogador'; }
  return r; });
function vs2BotaoPrevia(vt) { const stg = document.getElementById('vt-stage'); if (!stg) return; let b = document.getElementById('vs2-comojog'); const gm = vs2GMReal(), st = VT.st || {};
  /* só aparece quando há o que esconder dos jogadores: névoa ligada ou algo oculto */
  const util = VS2.comoJog || (st.nevoa && st.nevoa.on) || [st.tokens, st.props, st.textos].some(L => (L || []).some(o => o && o.oculto));
  if (!gm || !util) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'vs2-comojog'; b.className = 'vs2-chip'; b.dataset.act = 'vs2-comojog'; stg.appendChild(b); }
  const t = VS2.comoJog ? 'Voltar à visão do mestre' : 'Ver como jogador'; if (b.textContent !== t) { b.textContent = t; b.setAttribute('aria-pressed', String(VS2.comoJog)); b.title = VS2.comoJog ? 'Você está vendo o mapa como os jogadores veem: névoa fechada, ocultos escondidos.' : 'Mostra o mapa como os jogadores veem (névoa e ocultos), sem mudar nada para eles.'; } }
A['vs2-comojog'] = () => { VS2.comoJog = !VS2.comoJog; vtDesenha(); try { vtPinta(); } catch (e) { fmLog('vtt-sync2.js:379', e); } };
/* régua: opção de fixar no cartão da régua */
fmExt.filtro('vtPainel', 'vtt-sync2:vs2Painel', function (r) { const s = document.getElementById('vt-side'); if (!s || VT.tool !== 'regua' || s.querySelector('.vs2-regua')) return r;
  const card = s.querySelector('.vt-reguadica'); const h = `<div class="vt-row wrap vs2-regua"><button type="button" class="btn sm ghost" data-act="vs2-fixar" aria-pressed="${VS2.fixar}">${VS2.fixar ? 'Réguas fixas: ligado' : 'Deixar a medição fixa'}</button>${VS2.rf.length ? '<button type="button" class="btn sm ghost" data-act="vs2-limpar-reguas">Limpar réguas fixas</button>' : ''}</div><p class="muted sm vs2-regua">${VT.sid ? 'Na mesa ao vivo, todos veem a sua medição enquanto você mede.' : ''}</p>`;
  if (card) card.insertAdjacentHTML('beforeend', h); return r; });

/* ---------- Espaço + arrastar move a vista em qualquer ferramenta (V-11) ---------- */
function vs2CampoTexto(a) { return !!a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }
document.addEventListener('keydown', ev => { if (ev.code !== 'Space' || !document.getElementById('vt-cv') || vs2CampoTexto(document.activeElement) || document.querySelector('#modal.on')) return;
  if (VT.drag && VT.drag.k === 'regua') return; ev.preventDefault(); if (!VS2.espaco) { VS2.espaco = true; const cv = VT.cv; if (cv) cv.style.cursor = 'grab'; } }, true);
document.addEventListener('keyup', ev => { if (ev.code !== 'Space' || !VS2.espaco) return; VS2.espaco = false; const cv = VT.cv; if (cv) cv.style.cursor = ''; }, true);
window.addEventListener('blur', () => { VS2.espaco = false; VS2.pan = null; });
window.addEventListener('pointerdown', ev => { if (!VS2.espaco || !ev.target || ev.target.id !== 'vt-cv') return; ev.preventDefault(); ev.stopImmediatePropagation();
  VS2.pan = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, vx: VT.view.x, vy: VT.view.y }; try { ev.target.setPointerCapture(ev.pointerId); } catch (e) { fmLog('vtt-sync2.js:392', e); } ev.target.style.cursor = 'grabbing'; }, true);
window.addEventListener('pointermove', ev => { const p = VS2.pan; if (!p || ev.pointerId !== p.id) return; ev.stopImmediatePropagation(); const z = VT.view.z || 1; VT.view.x = p.vx - (ev.clientX - p.x) / z; VT.view.y = p.vy - (ev.clientY - p.y) / z; VT.view._ok = true; vtDesenha(); }, true);
['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, ev => { const p = VS2.pan; if (!p || ev.pointerId !== p.id) return; ev.stopImmediatePropagation(); VS2.pan = null; if (VT.cv) VT.cv.style.cursor = VS2.espaco ? 'grab' : ''; }, true));

/* ---------- diálogos do site no lugar de prompt() (V-20) ---------- */
A['vt-nomemapa'] = () => { if (!VT.st) return; modal(`<h3>Nome do mapa</h3><form data-form="vs2-nomemapa" class="stack"><label class="fld"><span>Nome</span><input name="n" maxlength="80" required value="${esc(VT.st.nome || '')}"></label><div class="row wrap"><button class="btn" type="submit">Salvar</button><button class="btn ghost" type="button" data-act="close-modal">Cancelar</button></div></form>`); };
A['form:vs2-nomemapa'] = (f, d) => { const n = String(d.get('n') || '').trim(); closeModal(); vtOp({ t: 'cfg', set: { nome: n || 'Mapa' } }); };
A['vt-meunome'] = () => modal(`<h3>Seu nome na mesa</h3><form data-form="vs2-meunome" class="stack"><label class="fld"><span>Como os outros veem você</span><input name="n" maxlength="40" required value="${esc(vtNome())}"></label><div class="row wrap"><button class="btn" type="submit">Salvar</button><button class="btn ghost" type="button" data-act="close-modal">Cancelar</button></div></form>`);
A['form:vs2-meunome'] = (f, d) => { const n = String(d.get('n') || '').trim(); if (n) { try { localStorage.setItem('fm:vttnome', n); } catch (e) { fmLog('vtt-sync2.js:400', e); } } closeModal(); vtPresenca(); vtPainel(); };
A['vt-cena+'] = () => { if (!VT.st || !vs2GMReal()) return; modal(`<h3>Nova cena</h3><form data-form="vs2-cena" class="stack"><label class="fld"><span>Nome da cena</span><input name="n" maxlength="60" required value="${esc('Cena ' + (((VT.st.cenas || []).length || 1) + 1))}"></label><label class="chk"><input type="checkbox" name="levar" ${($('#vt-levar') || {}).checked ? 'checked' : ''}> Levar os personagens aliados</label><div class="row wrap"><button class="btn" type="submit">Criar cena</button><button class="btn ghost" type="button" data-act="close-modal">Cancelar</button></div></form>`); };
A['form:vs2-cena'] = (f, d) => { const n = String(d.get('n') || '').trim(); closeModal(); vtOp({ t: 'cena', para: 'c' + uid(), nome: n || 'Nova cena', levar: !!d.get('levar') }); VT.view._ok = false; vtCentra(); vtDesenha(); vtPainel(); };

/* ---------- tirar do ar: confirma e apaga todos os documentos da mesa (V-24) ---------- */
const _vs2Fechar = A['vt-fechar'];
A['vt-fechar'] = () => { const e = VT.id && ent(VT.id); if (!e || !e.vtt) return; modal(`<h3>Tirar a mesa do ar?</h3><p>Os jogadores saem do mapa e o link deixa de funcionar. O mapa continua salvo neste aparelho, com tudo o que foi feito.</p><div class="row wrap"><button class="btn danger" type="button" data-act="vs2-fechar-sim">Tirar do ar</button><button class="btn ghost" type="button" data-act="close-modal">Continuar ao vivo</button></div>`); };
A['vs2-fechar-sim'] = async () => { closeModal(); const e = VT.id && ent(VT.id); if (!e || !e.vtt) return; const sid = e.vtt.sid, fs = SH.fs();
  if (fs && VS2.sid === sid && VS2.gm) { try { for (const col of [...VS2_COLS, ...VS2_COLS_GM, 'img', 'cota']) { const sn = await vs2Raiz(sid).collection(col).get(); const D = sn.docs || [];
        for (let i = 0; i < D.length; i += 400) { const b = fs.batch(); D.slice(i, i + 400).forEach(dc => b.delete(vs2Raiz(sid).collection(col).doc(dc.id))); await b.commit(); } } } catch (x) { fmLog('vtt-sync2.js:409', x); } }
  return _vs2Fechar(); };

/* ---------- um rastreador de iniciativa só (V-12): Mesa de combate <-> combate do mapa ---------- */
VS2.iniSnap = null;
function vs2IniSinc() { const st = VT.st; if (!st || !document.getElementById('vt') || !vs2GMReal()) return; const m = meta().mesa; if (!m || !Array.isArray(m.list) || !m.list.length) { VS2.iniSnap = null; return; }
  const porMesa = new Map((st.tokens || []).filter(t => t.mesa).map(t => [t.mesa, t])), lig = m.list.filter(x => porMesa.has(x.id)); if (!lig.length) { VS2.iniSnap = null; return; }
  const sMesa = JSON.stringify([lig.map(x => x.id + ':' + x.ini), m.turn, m.round]), ini = st.ini || {}, sMapa = JSON.stringify([(ini.ordem || []).map(o => o.id + ':' + o.v), ini.turno, ini.rodada, !!ini.on]);
  const S0 = VS2.iniSnap || { mesa: '', mapa: '' };
  if (sMesa !== S0.mesa) { const cur = m.list[m.turn]; let t = lig.indexOf(cur); if (t < 0) { t = lig.findIndex(x => m.list.indexOf(x) > m.turn); if (t < 0) t = 0; }
    const ordem = lig.map(x => { const tk = porMesa.get(x.id); return { id: tk.id, nome: tk.nome || x.nome, v: +x.ini || 0, d: 0 }; }), novo = { on: true, ordem, turno: t, rodada: Math.max(1, +m.round || 1) };
    if (JSON.stringify([ordem.map(o => o.id + ':' + o.v), novo.turno, novo.rodada, true]) !== sMapa) vtOp({ t: 'ini', ini: novo, log: `Combate: a ordem da Mesa (rodada ${novo.rodada})` });
    const i2 = VT.st.ini || {}; VS2.iniSnap = { mesa: sMesa, mapa: JSON.stringify([(i2.ordem || []).map(o => o.id + ':' + o.v), i2.turno, i2.rodada, !!i2.on]) }; return; }
  if (sMapa !== S0.mapa) { const o = (ini.ordem || [])[ini.turno], tk = o && (st.tokens || []).find(t => t.id === o.id), i = tk && tk.mesa ? m.list.findIndex(x => x.id === tk.mesa) : -1;
    if (i >= 0 && (i !== m.turn || (+ini.rodada || 1) !== m.round)) { const mm = meta(); if (i !== mm.mesa.turn) (mm.mesa.list[i] || {}).acts = {}; mm.mesa.turn = i; mm.mesa.round = Math.max(1, +ini.rodada || 1); save(mm); }
    VS2.iniSnap = { mesa: JSON.stringify([lig.map(x => x.id + ':' + x.ini), meta().mesa.turn, meta().mesa.round]), mapa: sMapa }; } }
setInterval(vs2IniSinc, 1000);
/* desempate da iniciativa do mapa: maior modificador de Destreza; se persistir, nova rolagem entre os empatados (LR p.290) */
const _vs2Ini = A['vt-ini']; if (typeof _vs2Ini === 'function') A['vt-ini'] = function () { VS2.desempata = true; try { return _vs2Ini.apply(this, arguments); } finally { VS2.desempata = false; } };
function vs2DesMod(t) { const e = t && t.ref ? ent(t.ref) : null; try { if (e && e.attrs && e.attrs.DES != null) return mod(e.attrs.DES); } catch (x) { fmLog('vtt-sync2.js:428', x); } return t && t.r && t.r.des != null ? +t.r.des || 0 : 0; }
function vs2DesempataMapa() { VS2.desempata = false; const st = VT.st; if (!st || !st.ini || !Array.isArray(st.ini.ordem) || st.ini.ordem.length < 2) return; const T = id => (st.tokens || []).find(t => t.id === id);
  const L = st.ini.ordem.map(o => Object.assign({}, o, { _des: vs2DesMod(T(o.id)), _r: 0 })); L.forEach(o => { if (L.some(x => x !== o && x.v === o.v && x._des === o._des)) { o._r = 1 + Math.floor(Math.random() * 20); o.emp = 'Empate: desempate por nova rolagem (' + o._r + ')'; } });
  L.sort((a, b) => b.v - a.v || b._des - a._des || b._r - a._r); const ordem = L.map(({ _des, _r, ...o }) => o);
  if (JSON.stringify(ordem) !== JSON.stringify(st.ini.ordem)) vtOp({ t: 'ini', ini: Object.assign({}, st.ini, { ordem, turno: 0 }), log: 'Iniciativa: empates resolvidos pela Destreza (LR p.290)' }); }

/* ---------- placa de nome: corta com reticências na largura da casa (V-23) ---------- */
/* F8: largura guardada por fonte e texto (a mesa mede as mesmas placas a cada quadro) e corte por busca binária
   (o mesmo resultado do corte letra a letra: o maior começo do texto que, com "…", cabe na largura) */
const VS2_LARG = new Map();
function vs2LargDe(c) { const f = c.font; let M = VS2_LARG.get(f); if (!M) { if (VS2_LARG.size >= 12) VS2_LARG.clear(); M = new Map(); VS2_LARG.set(f, M); } return M; }
function vs2LargM(c, M, s) { let w = M.get(s); if (w === undefined) { w = c.measureText(s).width; if (M.size > 2000) M.clear(); M.set(s, w); } return w; }
function vs2Larg(c, s) { return vs2LargM(c, vs2LargDe(c), s); }
function vs2Corta(c, txt, max) { txt = String(txt || ''); const M = vs2LargDe(c); if (vs2LargM(c, M, txt) <= max) return txt; let lo = 1, hi = txt.length - 1, L = 1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (vs2LargM(c, M, txt.slice(0, m) + '…') <= max) { L = m; lo = m + 1; } else hi = m - 1; }
  return txt.slice(0, L).trimEnd() + '…'; }

/* ---------- estilo ---------- */
(function () { if (document.getElementById('vs2-css')) return; const s = document.createElement('style'); s.id = 'vs2-css';
  s.textContent = `#vt.vs2-jog #vt-ferr [data-t=nevoa],#vt.vs2-jog #vt-ferr [data-t=parede],#vt.vs2-jog #vt-ferr [data-t=objeto],#vt.vs2-jog #vt-ferr [data-t=texto],
#vt.vs2-jog .vt-tools [data-t=nevoa],#vt.vs2-jog .vt-tools [data-t=parede],#vt.vs2-jog .vt-tools [data-t=objeto],#vt.vs2-jog .vt-tools [data-t=texto],
#vt.vs2-jog .vt-dock [data-k=mapa],#vt.vs2-jog .vt-dock [data-k=cenas],#vt.vs2-jog .vt-dock [data-k=combate],#vt.vs2-jog .vt-dock [data-k=montagem],#vt.vs2-jog .vt-dock [data-k=objeto],#vt.vs2-jog .vt-dock [data-k=anexo],#vt.vs2-jog .vt-dock [data-k=nota]{display:none!important}
#vt-live.vs2-off{color:var(--ds-mesa-aviso);background:var(--ds-mesa-aviso-fundo);border-radius:999px;padding:.1rem .55rem}
.vs2-chip{position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:6;min-height:36px;padding:.3rem .8rem;border-radius:999px;border:1px solid color-mix(in srgb,var(--ds-mesa-branco) 25%,transparent);background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);font:600 .85rem system-ui,sans-serif;cursor:pointer}
.vs2-chip[aria-pressed=true]{background:var(--ds-mesa-aviso-fundo);border-color:var(--ds-mesa-aviso)}
.vs2-chip:focus-visible{outline:3px solid var(--ds-mesa-aviso);outline-offset:2px}
@media (max-width:760px){.vs2-chip{left:8px;transform:none;min-height:44px}}`;
  document.head.appendChild(s); })();

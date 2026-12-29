/* Guarda dos dados. O aparelho (IndexedDB) sempre tem uma cópia de tudo; com conta, a mesma coisa sincroniza em users/{uid}/fichas,
   e as campanhas ao vivo usam shared/{id}, com as regras do Firestore que já estão publicadas. */
import { idb } from '../dados/idb'; import { arrumaK } from './contas-criatura.js';
import { Uso, abre, aperta, cheio, inteiro, leve, mini } from './leve.js';
export const COL = ['feiticeiros', 'ameacas', 'homebrew'];
const LOJA = { feiticeiros: 'personagens', ameacas: 'ameacas', homebrew: 'homebrew' };
export const S = { user: null, pronto: false, nuvem: false, salvo: 'local', d: { feiticeiros: {}, ameacas: {}, homebrew: {} }, camp: {}, uso: new Uso(), fora: new Set() };
const ouv = new Set(); export const ouvir = f => { ouv.add(f); return () => ouv.delete(f); }; const avisa = (o = 'dados') => ouv.forEach(f => f(o));
export const nid = (n = 20) => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => A[x % A.length]).join(''); };
const puro = x => JSON.parse(JSON.stringify(x));
const certo = (c, x) => c === 'ameacas' ? arrumaK(x) : x;
const mod = x => +(x.mod ?? x.atualizado) || 0;
const guarda = async (c, x) => { try { await idb.put(LOJA[c], x.id, puro(x)); return true; } catch (e) { console.error('[guardar]', e); return false; } };
const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('fm-onigiri') : null;
canal?.addEventListener('message', async ev => { const { c, id } = ev.data || {}; if (!LOJA[c]) return; const x = await idb.get(LOJA[c], id); if (x) S.d[c][id] = certo(c, x); else delete S.d[c][id]; avisa(); });

export async function carregarLocal() {
  void navigator.storage?.persist?.();
  for (const c of COL) for (const x of await idb.todos(LOJA[c])) if (x?.id) S.d[c][x.id] = certo(c, x);
  await daPressa(); await traduzAntigas(); S.pronto = true; avisa();
}
/** o que mudou no último instante antes de fechar a página pode não ter chegado ao banco: volta da cópia rápida */
async function daPressa() {
  try { const t = localStorage.getItem('fm:pressa'); if (!t) return; for (const [c, x] of JSON.parse(t)) if (LOJA[c] && x?.id && (!S.d[c][x.id] || mod(S.d[c][x.id]) < mod(x))) { S.d[c][x.id] = x; await guarda(c, x); } localStorage.removeItem('fm:pressa'); }
  catch (e) { console.warn('cópia rápida', e); }
}
/** depois de trazer fichas direto para o aparelho, põe na tela (e na conta) o que ainda não estava */
export async function recarrega() { for (const c of COL) for (const x of await idb.todos(LOJA[c])) if (x?.id && (!S.d[c][x.id] || mod(S.d[c][x.id]) < mod(x))) { S.d[c][x.id] = certo(c, x); if (S.user && !x.dono) { x.dono = S.user.uid; pend[c + '/' + x.id] = [c, x]; } } await traduzAntigas(); avisa(); void descarrega(); }
/** ameaças e invocações do site antigo, guardadas inteiras em "antigas", ganham uma ficha aqui; a original fica */
export async function traduzAntigas() {
  const feitas = new Set((await idb.get('campanhas', 'antigas-feitas')) || []); let n = 0;
  for (const x of await idb.todos('antigas')) { if (!x?.id || feitas.has(x.id) || !['threat', 'summon'].includes(x.kind) || x.deleted) continue; feitas.add(x.id); n++; if (S.d.ameacas[x.id]) continue; const k = { ...puro(x), mod: +x.updated || Date.now() }; if (k.kind === 'summon') { k.invocador = k.dono || ''; delete k.dono; } S.d.ameacas[k.id] = arrumaK(k); await guarda('ameacas', k); }
  if (n) { await idb.put('campanhas', 'antigas-feitas', [...feitas]); avisa(); } return n;
}

// ---------- conta
let FB = null, au = null, db = null, M = null, subs = [], pend = {}, tm = {};
const temSessao = () => { try { return localStorage.getItem('fm:conta') === '1'; } catch { return false; } };
/** a parte da conta só carrega quando alguém entra, ou quando já tinha entrado aqui */
export async function ligar() {
  if (FB) return FB;
  return FB = (async () => {
    const [ap, a, f] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]); M = { ...a, ...f };
    const cfg = window.__CONFIG ?? await fetch('/__/firebase/init.json').then(r => { if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) throw Error('sem configuração'); return r.json(); });
    const app = ap.getApps()[0] ?? ap.initializeApp(cfg); au = a.getAuth(app); au.languageCode = 'pt-BR'; const teste = cfg.projectId?.startsWith('demo-'); if (teste && cfg.teto) S.uso.teto = cfg.teto; if (teste) a.connectAuthEmulator(au, 'http://127.0.0.1:9099', { disableWarnings: true });
    try { db = f.initializeFirestore(app, { ignoreUndefinedProperties: true }); } catch { db = f.getFirestore(app); }
    if (teste) f.connectFirestoreEmulator(db, '127.0.0.1', 8080);
    S.nuvem = true; await new Promise(ok => { let p = true; a.onAuthStateChanged(au, async u => { await entrou(u); if (p) { p = false; ok(); } }); });
  })().catch(e => { FB = null; throw e; });
}
export async function iniciar() { await carregarLocal(); if (temSessao()) ligar().catch(e => { console.warn('sem nuvem agora', e); avisa('conta'); }); }
const fichas = () => M.collection(db, 'users', S.user.uid, 'fichas'), doc = id => M.doc(db, 'users', S.user.uid, 'fichas', id);
async function entrou(u) {
  subs.forEach(f => f()); subs = []; for (const k in olhos) { olhos[k](); delete olhos[k]; } S.camp = {}; S.uso.m.clear(); S.fora.clear(); S.user = u && !u.isAnonymous ? { uid: u.uid, nome: u.displayName || (u.email || 'Feiticeiro').split('@')[0], email: u.email } : null;
  try { S.user ? localStorage.setItem('fm:conta', '1') : localStorage.removeItem('fm:conta'); } catch { /* sem localStorage */ }
  if (!S.user) { S.salvo = 'local'; return avisa('conta'); }
  let primeira = true;
  subs.push(M.onSnapshot(M.query(fichas(), M.where(M.documentId(), '>=', 'nv-'), M.where(M.documentId(), '<', 'nv.')), q => {
    const nuvem = new Set(); if (primeira) q.forEach(x => nuvem.add(x.id));
    q.docChanges().forEach(x => { if (x.type !== 'removed') recebe(x.doc); else S.uso.poe(x.doc.id, 0); });
    if (primeira) { primeira = false; for (const c of COL) for (const x of Object.values(S.d[c])) if ((!x.dono || x.dono === S.user?.uid) && !nuvem.has(`nv-${c}-${x.id}`)) { x.dono = S.user.uid; pend[c + '/' + x.id] = [c, x]; } void descarrega(); }
    espiaTudo(); avisa();
  }, e => { console.warn('conta', e); S.salvo = 'erro'; avisa('salvo'); }));
  S.salvo = 'nuvem'; avisa('conta');
}
function recebe(dc) {
  const cru = dc.data().json; let o; try { o = JSON.parse(abre(cru)); } catch { return; } const { c, id, x, apagada } = o; S.uso.poe(dc.id, apagada ? 0 : cru.length);
  if (c === 'camp') { S.uso.tira(`c-${id}-`); if (!apagada && x.mestre === S.user?.uid) for (const [k, n] of Object.entries(x.pes || {})) S.uso.poe(`c-${id}-${k}`, n); }
  if (c === 'perfil') { if (S.user) S.user.foto = /^(data:image\/|https:)/.test(x?.foto || '') ? x.foto : ''; return avisa('conta'); }
  if (c === 'camp') { if (apagada) delete S.camp[id]; else S.camp[id] = { ...S.camp[id], ...x }; return avisa('camp'); }
  if (!LOJA[c]) return; const aqui = S.d[c][id], k = c + '/' + id; S.uso.poe('l-' + id, !apagada && x.temLink ? cru.length : 0);
  if (apagada) { if (aqui && mod(aqui) <= (+dc.data().updated || 0)) { delete S.d[c][id]; delete pend[k]; void idb.del(LOJA[c], id); } return; }
  if (pend[k] || (aqui && mod(aqui) >= mod(x))) { if (aqui && mod(aqui) > mod(x) && !pend[k]) { pend[k] = [c, aqui]; tm[k] = setTimeout(() => manda(k), 500); }
    // guardada antes da versão leve: troca uma vez, só quando este aparelho já tem a inteira
    else if (aqui && !pend[k] && mod(aqui) === mod(x) && !cru.startsWith('z:') && cru.length > 20000) { pend[k] = [c, aqui]; tm[k] = setTimeout(() => manda(k), 3000 + 1500 * Object.keys(pend).length); } return; }
  inteiro(x, aqui); S.d[c][id] = certo(c, x); void guarda(c, x);
}
export function salvar(c, x, ja = false) {
  if (!x.id) x.id = nid(); x.criada ??= Date.now(); x.mod = x.atualizado = Date.now(); if (S.user && !x.dono) x.dono = S.user.uid; S.d[c][x.id] = x; const k = c + '/' + x.id;
  clearTimeout(tm['l' + k]); tm['l' + k] = setTimeout(async () => { const ok = await guarda(c, x); if (!ok) S.salvo = 'erro'; else if (!S.user) S.salvo = 'local'; canal?.postMessage({ c, id: x.id }); avisa('salvo'); }, ja ? 0 : 250);
  if (S.user && x.dono === S.user.uid) { pend[k] = [c, x]; S.salvo = 'salvando'; clearTimeout(tm[k]); tm[k] = setTimeout(() => manda(k), ja ? 0 : 2500); } else S.salvo = 'local';
  return x;
}
async function manda(k) {
  const p = pend[k]; if (!p || !S.user) return; const [c, x] = p, eu = S.user.uid, d = `nv-${c}-${x.id}`; const { pdf, ...cru } = x; void pdf;
  try {
    const json = aperta(JSON.stringify({ kind: 'nv', c, id: x.id, x: await leve(cru) })); if (S.user?.uid !== eu || pend[k] !== p) return; if (json.length > 990000) throw Error('ficha grande demais para a conta');
    if (!S.uso.cabe(d, json.length)) { delete pend[k]; S.fora.add(k); }
    else { const antes = S.uso.m.get(d); S.uso.poe(d, json.length); await M.setDoc(doc(d), { json, updated: mod(x) }).catch(e => { S.uso.poe(d, antes); throw e; }); if (pend[k] === p) delete pend[k]; S.fora.delete(k); await link.acerta(c, x).catch(e => console.warn('link', e)); }
    if (c === 'feiticeiros' && x.campanha) camp.espelha(x); S.salvo = Object.keys(pend).length ? 'salvando' : S.fora.has(k) ? 'cheio' : 'nuvem';
  } catch (e) { console.warn('salvar', e); S.salvo = 'erro'; } avisa('salvo');
}
/** abriu espaço: o que tinha ficado só no aparelho tenta subir de novo */
function retenta() { for (const k of [...S.fora]) { const [c, id] = k.split('/'), x = S.d[c]?.[id]; S.fora.delete(k); if (x) { pend[k] = [c, x]; clearTimeout(tm[k]); tm[k] = setTimeout(() => manda(k), 600); } } }
export async function descarrega() { for (const k of Object.keys(pend)) { clearTimeout(tm[k]); await manda(k); } }
/** o que ainda não foi gravado no aparelho grava agora, antes de a página fechar */
const fecha = () => { const L = []; for (const c of COL) for (const x of Object.values(S.d[c])) if (Date.now() - mod(x) < 1500) { L.push([c, x]); void guarda(c, x); } if (L.length) try { localStorage.setItem('fm:pressa', JSON.stringify(L)); } catch { /* sem espaço: o banco já recebeu */ } void descarrega(); };
addEventListener('pagehide', fecha); addEventListener('visibilitychange', () => document.hidden && fecha());
export async function apagar(c, id) {
  const h = S.d[c][id], k = c + '/' + id; if (h?.temLink && S.user) await link.tira(c, h).catch(e => console.warn('link', e)); try { localStorage.removeItem('fm:pressa'); } catch { /* sem localStorage */ } delete S.d[c][id]; delete pend[k]; clearTimeout(tm[k]); clearTimeout(tm['l' + k]); if (h?.local) await idb.del('arquivos', h.local).catch(() => {}); await idb.del(LOJA[c], id); canal?.postMessage({ c, id });
  if (S.user && (!h?.dono || h.dono === S.user.uid)) await M.setDoc(doc(`nv-${c}-${id}`), { json: JSON.stringify({ kind: 'nv', c, id, apagada: true }), updated: Date.now() }); S.uso.poe(`nv-${c}-${id}`, 0); S.uso.poe('l-' + id, 0); S.fora.delete(k); retenta(); avisa();
}
export const buscar = async (c, id) => S.d[c][id] ?? null;
export const conta = {
  criar: async (n, e, s) => { await ligar(); const r = await M.createUserWithEmailAndPassword(au, e, s); await M.updateProfile(r.user, { displayName: n }); S.user.nome = n; avisa('conta'); },
  entrar: async (e, s) => { await ligar(); await M.signInWithEmailAndPassword(au, e, s); },
  google: async () => { await ligar(); const p = new M.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); await M.signInWithPopup(au, p); },
  sair: async () => { await descarrega(); await M.signOut(au); }, esqueci: async e => { await ligar(); await M.sendPasswordResetEmail(au, e); },
  nome: async n => { await M.updateProfile(au.currentUser, { displayName: n }); S.user.nome = n; avisa('conta'); },
  foto: async v => { S.user.foto = v; await M.setDoc(doc('nv-perfil-eu'), { json: JSON.stringify({ kind: 'nv', c: 'perfil', id: 'eu', x: { foto: v } }), updated: Date.now() }); avisa('conta'); },
  temSenha: () => !!au?.currentUser?.providerData.some(p => p.providerId === 'password'),
  /** apaga a conta e tudo dela na nuvem. O que está neste aparelho fica. Confirma quem é antes de apagar qualquer coisa */
  excluir: async senha => {
    const u = au.currentUser, eu = u.uid; if (senha) await M.reauthenticateWithCredential(u, M.EmailAuthProvider.credential(u.email, senha)); else await M.reauthenticateWithPopup(u, new M.GoogleAuthProvider());
    subs.forEach(f => f()); subs = []; for (const k of Object.keys(pend)) { clearTimeout(tm[k]); delete pend[k]; }
    for (const c of COL) for (const x of Object.values(S.d[c])) if (x.temLink) await link.tira(c, x).catch(e => console.warn('link', e));
    for (const k of Object.values(S.camp)) await (k.mestre === eu ? camp.apagar(k.id) : camp.sair(k.id)).catch(e => console.warn('campanha', e));
    for (const c of ['fichas', 'img']) { const L = (await M.getDocs(M.collection(db, 'users', eu, c))).docs; for (let i = 0; i < L.length; i += 20) await Promise.all(L.slice(i, i + 20).map(d => M.deleteDoc(d.ref))); }
    for (const k of Object.keys(pend)) { clearTimeout(tm[k]); delete pend[k]; }
    await M.deleteUser(u); for (const c of COL) for (const x of Object.values(S.d[c])) if (x.dono === eu) { delete x.dono; await guarda(c, x); }
  },
};

// ---------- links: shared/{letra}-{id}, um documento por coisa. "privado" com edit "mestre" só abre para quem narra
const LET = { feiticeiros: 'f', homebrew: 'h', ameacas: 'a' }, olhos = {};
const narra = x => x.mestreEd && x.campanha && S.camp[x.campanha] && S.camp[x.campanha].mestre !== S.user.uid ? S.camp[x.campanha].mestre : '';
/** o diário, os documentos e as marcas de sincronia não saem do dono */
const paraFora = x => { const { pdf, docs, notas, vis, mestreEd, temLink, ult, dono, ...o } = puro(x); void pdf; void docs; void notas; void vis; void mestreEd; void temLink; void ult; return { ...o, dono, notas: '', docs: [] }; };
export const link = {
  acerta: async (c, x) => {
    if (!S.user || x.dono && x.dono !== S.user.uid) return; const m = c === 'feiticeiros' ? narra(x) : '', deve = x.vis === 'link' || !!m; if (!deve) { if (x.temLink) await link.tira(c, x); return; }
    await ligar(); const json = aperta(JSON.stringify({ ...await leve(paraFora(x)), ed: S.user.uid })); if (!S.uso.cabe('l-' + x.id, json.length)) throw cheio(); await M.setDoc(raiz(LET[c] + '-' + x.id), { owner: S.user.uid, kind: { feiticeiros: 'ficha', homebrew: 'homebrew', ameacas: 'ameaca' }[c], nome: String(x.nome || '').slice(0, 200), mode: x.vis === 'link' ? 'link' : 'privado', edit: m ? 'mestre' : 'dono', mestre: m, json, resumo: JSON.stringify({ autor: S.user.nome }), updated: mod(x) || Date.now() }); S.uso.poe('l-' + x.id, json.length);
    if (!x.temLink) { x.temLink = 1; void guarda(c, x); } if (m) espia(x.id);
  },
  tira: async (c, x) => { olhos[x.id]?.(); delete olhos[x.id]; await M.deleteDoc(raiz(LET[c] + '-' + x.id)); S.uso.poe('l-' + x.id, 0); delete x.temLink; void guarda(c, x); },
  olha: async (id, f) => { await ligar(); return M.onSnapshot(raiz(id), d => { if (!d.exists()) return f(null); const o = d.data(); try { f({ owner: o.owner, mestre: o.mestre, edit: o.edit, autor: JSON.parse(o.resumo || '{}').autor, x: JSON.parse(abre(o.json)) }); } catch { f(null); } }, () => f(null)); },
  /** quem narra grava na ficha do jogador; o aparelho do jogador recebe e guarda */
  muda: async (id, x) => { x.mod = x.atualizado = Date.now(); await M.updateDoc(raiz(id), { nome: String(x.nome || '').slice(0, 200), json: aperta(JSON.stringify({ ...await leve(paraFora(x)), ed: S.user.uid })), updated: x.mod }); if (x.campanha) await camp.espelha(x); },
};
/** escuta o que quem narra mudou nesta ficha */
function espia(id) {
  if (olhos[id]) return; olhos[id] = M.onSnapshot(raiz('f-' + id), d => { const a = S.d.feiticeiros[id]; if (!d.exists() || !a) return; let x; try { x = JSON.parse(abre(d.data().json)); } catch { return; } if (!x.ed || x.ed === S.user?.uid || mod(x) <= mod(a)) return; delete x.ed; inteiro(x, a); const k = 'feiticeiros/' + id;
    const n = { ...x, id, dono: a.dono, notas: a.notas, docs: a.docs, campanha: a.campanha, vis: a.vis, mestreEd: a.mestreEd, temLink: a.temLink }; S.d.feiticeiros[id] = n; clearTimeout(tm[k]); pend[k] = ['feiticeiros', n]; void guarda('feiticeiros', n).then(() => canal?.postMessage({ c: 'feiticeiros', id })); tm[k] = setTimeout(() => manda(k), 1500); avisa(); }, () => {});
}
const espiaTudo = () => { for (const x of Object.values(S.d.feiticeiros)) if (x.temLink && x.dono === S.user?.uid && narra(x)) espia(x.id); };

// ---------- campanhas ao vivo
const raiz = id => M.doc(db, 'shared', id), sub = (id, s, d) => d ? M.doc(db, 'shared', id, s, d) : M.collection(db, 'shared', id, s);
const corpo = (o, mais = {}) => ({ j: JSON.stringify(o), r: nid(12), by: S.user.uid, at: M.serverTimestamp(), ...mais });
const le = d => { try { return JSON.parse(d.data().j); } catch { return null; } };
const guardaCamp = async k => { S.camp[k.id] = k; await M.setDoc(doc('nv-camp-' + k.id), { json: JSON.stringify({ kind: 'nv', c: 'camp', id: k.id, x: k }), updated: Date.now() }); avisa('camp'); };
const tiraCamp = async id => { delete S.camp[id]; await M.setDoc(doc('nv-camp-' + id), { json: JSON.stringify({ kind: 'nv', c: 'camp', id, apagada: true }), updated: Date.now() }); avisa('camp'); };
let resumo = null; export const usaResumo = f => resumo = f;
/** cenas e peças pesam para quem narra: o peso fica anotado na campanha, para contar também nos outros aparelhos */
const pesa = (id, P) => { const k = S.camp[id]; if (!k || k.mestre !== S.user?.uid) return; const pes = { ...k.pes, ...P }; for (const q of Object.keys(pes)) if (!pes[q]) delete pes[q]; for (const [q, n] of Object.entries(P)) S.uso.poe(`c-${id}-${q}`, n); const t = o => Object.values(o || {}).reduce((a, b) => a + b, 0); if (Math.abs(t(pes) - t(k.pes)) > 4096) { k.pes = pes; clearTimeout(tm['p' + id]); tm['p' + id] = setTimeout(() => { if (S.camp[id] === k && S.user) void guardaCamp(k).catch(e => console.warn('peso', e)); }, 2000); } };
const tam = L => L.reduce((a, { d }) => a + d.data().j.length, 0);
const token = (dono, o, mais) => corpo(o, { dono, livre: false, trava: false, ...mais });
const olha = (id, s, f, ref) => M.onSnapshot(ref ?? sub(id, s), q => f(q.docs.map(d => ({ d, o: le(d) })).filter(x => x.o)), e => { console.warn(s, e); f([]); });
export const camp = {
  criar: async ({ nome, desc, capa }) => { const id = nid(); await M.setDoc(raiz(id), { owner: S.user.uid, kind: 'mapa', nome, mode: 'link', edit: 'todos', json: '{"v":2}', resumo: JSON.stringify({ campanha: 1, desc, capa, mestreNome: S.user.nome }), updated: Date.now() }); await guardaCamp({ id, nome, desc, capa, mestre: S.user.uid, mestreNome: S.user.nome, criada: Date.now() }); return id; },
  mudar: async (id, o) => { const k = { ...S.camp[id], ...o }; await M.updateDoc(raiz(id), { nome: k.nome, resumo: JSON.stringify({ campanha: 1, desc: k.desc, capa: k.capa, mestreNome: k.mestreNome }), updated: Date.now() }); await guardaCamp(k); },
  convite: async id => { const d = await M.getDoc(raiz(id)); if (!d.exists()) return null; const x = d.data(); let r = {}; try { r = JSON.parse(x.resumo || '{}'); } catch { /* resumo antigo */ } return r.campanha && x.mode !== 'privado' ? { id, nome: x.nome, desc: r.desc || '', capa: r.capa || '', mestre: x.owner, mestreNome: r.mestreNome || 'Narrador' } : null; },
  entrar: async k => { await M.setDoc(sub(k.id, 'tokens', 'j-' + S.user.uid), token(S.user.uid, { t: 'gente', nome: S.user.nome })); await guardaCamp({ ...k, criada: Date.now() }); },
  sair: async id => { for (const f of Object.values(S.d.feiticeiros)) if (f.campanha === id) await camp.tirar(f); await M.deleteDoc(sub(id, 'tokens', 'j-' + S.user.uid)).catch(() => {}); await tiraCamp(id); },
  apagar: async id => { for (const f of Object.values(S.d.feiticeiros)) if (f.campanha === id) { f.campanha = ''; salvar('feiticeiros', f, true); } for (const s of ['tokens', 'gm', 'estado', 'props', 'log', 'cota']) for (const d of (await M.getDocs(sub(id, s)).catch(() => ({ docs: [] }))).docs) await M.deleteDoc(d.ref).catch(() => {}); await M.deleteDoc(raiz(id)); await tiraCamp(id); S.uso.tira(`c-${id}-`); retenta(); },
  por: async (f, k) => { if (f.campanha && f.campanha !== k.id) await camp.tirar(f); f.campanha = k.id; salvar('feiticeiros', f, true); await camp.espelha(f); },
  espelha: async x => { if (!resumo || !M) return; try { const o = resumo(x), id = x.campanha; o.foto = await mini(o.foto || ''); await M.setDoc(sub(id, 'tokens', 'f-' + x.id), token(x.dono, { t: 'ficha', ...o })); } catch (e) { console.warn('espelho', e); } },
  tirar: async f => { const id = f.campanha; f.campanha = ''; salvar('feiticeiros', f, true); await camp.apagaFicha(id, f.id).catch(() => {}); },
  apagaFicha: (id, f) => M.deleteDoc(sub(id, 'tokens', 'f-' + f)), tiraGente: (id, u) => M.deleteDoc(sub(id, 'tokens', 'j-' + u)),
  /** fichas, jogadores e peças chegam pela mesma lista */
  tokens: (id, f) => olha(id, 'tokens', L => { pesa(id, { pecas: tam(L) }); f(L.map(({ d, o }) => ({ ...o, id: o.t === 'peca' ? d.id : d.id.slice(2), dono: d.data().dono }))); }),
  ficha: async (id, fid, f) => { await ligar(); return M.onSnapshot(sub(id, 'tokens', 'f-' + fid), d => f(d.exists() ? le(d) : null), () => f(null)); },
  rolagens: (id, f) => olha(id, 'log', L => f(L.map(({ d, o }) => ({ ...o, t: d.data().at?.toMillis?.() || Date.now() }))), M.query(sub(id, 'log'), M.orderBy('at', 'desc'), M.limit(40))),
  rolou: async (id, o) => { try { const h = nid(16), w = M.writeBatch(db); w.set(sub(id, 'log', h), corpo(o)); if (S.camp[id]?.mestre !== S.user.uid) { const c = sub(id, 'cota', S.user.uid + '_log'), a = await M.getDoc(c); w.set(c, { n: (a.exists() ? a.data().n : 0) + 1, ult: h, at: M.serverTimestamp() }); } await w.commit(); } catch (e) { console.warn('rolagem', e); } },
  mesa: (id, f) => M.onSnapshot(sub(id, 'gm', 'mesa'), d => f(d.exists() ? le(d) : { notas: '', comb: [], dados: [] }), () => f(null)),
  /** o que a mesa inteira pode ler: configuração do escudo, combate à vista, investigações e relatórios. Só quem narra grava */
  mural: (id, f) => M.onSnapshot(sub(id, 'props', 'mural'), d => f((d.exists() && le(d)) || {}), () => f({})),
  salvaMural: (id, o) => M.setDoc(sub(id, 'props', 'mural'), corpo(o)),
  salvaMesa: (id, o) => M.setDoc(sub(id, 'gm', 'mesa'), corpo(o)),
  /** cenas ficam no ramo do Narrador; a que está à mostra é copiada para "estado/cena" */
  cenas: (id, m, f) => m ? olha(id, 'gm', L => { pesa(id, { cenas: L.reduce((a, { d, o }) => a + d.data().j.length * (o.visivel ? 2 : 1), 0) }); f(L.map(x => x.o)); }, M.query(sub(id, 'gm'), M.where(M.documentId(), '>=', 'cena-'), M.where(M.documentId(), '<', 'cena.'))) : M.onSnapshot(sub(id, 'estado', 'cena'), d => { const o = d.exists() ? le(d) : null; f(o?.id ? [o] : []); }, () => f([])),
  salvaCena: async (id, c, velho = 0) => { const q = `c-${id}-cenas`; if (!S.uso.cabe(q, (S.uso.m.get(q) || 0) - velho + JSON.stringify(c).length * (c.visivel ? 2 : 1))) throw cheio(); await M.setDoc(sub(id, 'gm', 'cena-' + c.id), corpo(c)); if (c.visivel) await M.setDoc(sub(id, 'estado', 'cena'), corpo(c)); },
  mostra: async (id, c, L) => { for (const x of L) if (x.visivel !== (x.id === c)) await M.setDoc(sub(id, 'gm', 'cena-' + x.id), corpo({ ...x, visivel: x.id === c })); const v = L.find(x => x.id === c); await M.setDoc(sub(id, 'estado', 'cena'), corpo(v ? { ...v, visivel: true } : {})); },
  apagaCena: async (id, c, P) => { for (const p of P) await camp.apagaPeca(id, p); await M.deleteDoc(sub(id, 'gm', 'cena-' + c.id)); if (c.visivel) await M.setDoc(sub(id, 'estado', 'cena'), corpo({})); retenta(); },
  /** peça escondida mora no ramo do Narrador: o jogador nem recebe */
  ocultas: (id, f) => olha(id, 'gm', L => { pesa(id, { ocultas: tam(L) }); f(L.map(({ d, o }) => ({ ...o, id: d.id }))); }, M.query(sub(id, 'gm'), M.where(M.documentId(), '>=', 'p-'), M.where(M.documentId(), '<', 'p.'))),
  salvaPeca: async (id, x) => { const { id: k, ...o } = x; o.img = await mini(o.img || ''); if (S.camp[id]?.mestre === S.user.uid && o.img.length > 2000 && !S.uso.cabe('novo', o.img.length)) throw cheio(); o.t = 'peca'; await M.setDoc(sub(id, x.oculto ? 'gm' : 'tokens', k), x.oculto ? corpo(o) : token(x.uid || S.user.uid, o)); await M.deleteDoc(sub(id, x.oculto ? 'tokens' : 'gm', k)).catch(() => {}); },
  mudaPeca: async (id, x) => { const { id: k, dono, ...o } = x; o.t = 'peca'; if (x.oculto) await M.setDoc(sub(id, 'gm', k), corpo(o)); else await M.setDoc(sub(id, 'tokens', k), token(dono || x.uid || S.user.uid, o)); },
  apagaPeca: (id, x) => M.deleteDoc(sub(id, x.oculto ? 'gm' : 'tokens', x.id)),
};

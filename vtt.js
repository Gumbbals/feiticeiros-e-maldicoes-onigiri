/* VTT — mesa virtual do site: mapa, tokens ligados às fichas, camadas, régua, desenho, névoa, luz,
   iniciativa, dados e registro, com sincronização ao vivo por transações no Firestore (coleção shared, kind 'mapa'). */
'use strict';
const VT = { st: null, id: null, sid: null, un: null, view: { x: 0, y: 0, z: 1 }, tool: 'mover', sel: null, drag: null, imgs: {}, alvo: null, fogMode: 'r', cor: '#e11d48', pend: [], raf: 0 };
const VT_ME = (() => { let id = ''; try { id = localStorage.getItem('fm:vttid') || ''; if (!id) { id = 'p' + Math.random().toString(36).slice(2, 10); localStorage.setItem('fm:vttid', id); } } catch (e) { id = 'p' + Math.random().toString(36).slice(2, 10); } return id; })();
const vtNome = () => { try { return localStorage.getItem('fm:vttnome') || (store.user && store.user.email ? store.user.email.split('@')[0] : '') || 'Jogador'; } catch (e) { return 'Jogador'; } };
const vtNovo = () => ({ id: uid(), kind: 'mapa', nome: 'Novo mapa', areas: [], paredes: [], bg: { url: '', w: 1400, h: 1000 }, grid: { size: 70, on: true, cor: '#ffffff', alpha: 0.18 }, tokens: [], desenhos: [], nevoa: { on: false, ops: [] }, luz: { on: false, escuro: 0.85 }, ini: { on: false, ordem: [], turno: 0, rodada: 1 }, log: [], inimigosPV: false, updated: Date.now() });
const vtGM = () => { const st = VT.st; if (!st) return false; if (!VT.sid) return true; return !!(store.user && st._owner && store.user.id === st._owner); };
const vtPodeMover = t => !t.trava && (vtGM() || t.livre || t.dono === VT_ME || (store.user && t.dono === store.user.id));

/* ---------- operações (aplicadas igual em todos os clientes) ---------- */
function vtAplica(st, op) { vtNorm(st);
  const T = id => st.tokens.find(t => t.id === id), logp = (txt, k) => { st.log.push({ t: Date.now(), txt, k: k || '', who: op._who || '' }); if (st.log.length > 60) st.log.splice(0, st.log.length - 60); };
  switch (op.t) {
    case 'mv': { const t = T(op.id); if (t) { const dx = op.x - t.x, dy = op.y - t.y; vtRastro(st, t, op.x, op.y); t.x = op.x; t.y = op.y; vtArrasta(st, t.id, dx, dy); vtExplora(st, t); } break; }
    case 'mvN': op.L.forEach(([id, x, y]) => { const t = T(id) || (st.props || []).find(o => o.id === id) || (st.textos || []).find(o => o.id === id); if (t) { const dx = x - t.x, dy = y - t.y; t.x = x; t.y = y; if (T(id)) vtArrasta(st, id, dx, dy); } }); break;
    case 'z': { const L = op.k === 'prop' ? st.props : op.k === 'txt' ? st.textos : st.tokens, o = L.find(x => x.id === op.id); if (o) { const zs = L.map(x => x.z || 0); o.z = op.d > 0 ? Math.max(...zs) + 1 : Math.min(...zs) - 1; } break; }
    case 'txt+': st.textos.push(op.o); break;
    case 'txt~': { const o = st.textos.find(x => x.id === op.id); if (o) Object.assign(o, op.set); break; }
    case 'txt-': st.textos = st.textos.filter(x => x.id !== op.id); break;
    case 'del': st.tokens = st.tokens.filter(x => !op.ids.includes(x.id)); st.props = (st.props || []).filter(x => !op.ids.includes(x.id)); st.textos = st.textos.filter(x => !op.ids.includes(x.id)); st.ini.ordem = st.ini.ordem.filter(x => !op.ids.includes(x.id)); break;
    case 'cola': (op.tok || []).forEach(t => st.tokens.push(t)); (op.prop || []).forEach(o => { st.props = st.props || []; st.props.push(o); }); (op.txt || []).forEach(o => st.textos.push(o)); break;
    case 'tok+': st.tokens.push(op.tok); break;
    case 'tok-': st.tokens = st.tokens.filter(t => t.id !== op.id); st.ini.ordem = st.ini.ordem.filter(x => x.id !== op.id); break;
    case 'tok~': { const t = T(op.id); if (t) Object.assign(t, op.set); break; }
    case 'pv': { const t = T(op.id); if (t) { t.pv = Math.min(t.max || 9999, (+t.pv || 0) + op.d); if (op.log) logp(op.log, op.k); } break; }
    case 'cond': { const t = T(op.id); if (t) { t.conds = t.conds || []; const i = t.conds.indexOf(op.c); if (i >= 0) t.conds.splice(i, 1); else t.conds.push(op.c); } break; }
    case 'draw': st.desenhos.push(op.d); if (st.desenhos.length > 300) st.desenhos.shift(); break;
    case 'draw0': st.desenhos = []; break;
    case 'fog': st.nevoa.ops.push(op.r); if (st.nevoa.ops.length > 400) st.nevoa.ops.shift(); break;
    case 'fog0': st.nevoa.ops = []; break;
    case 'cfg': Object.keys(op.set).forEach(k => { if (typeof op.set[k] === 'object' && op.set[k] && !Array.isArray(op.set[k]) && st[k]) Object.assign(st[k], op.set[k]); else st[k] = op.set[k]; }); break;
    case 'log': logp(op.txt, op.k); break;
    case 'area+': st.areas = st.areas || []; st.areas.push(op.a); if (st.areas.length > 30) st.areas.shift(); break;
    case 'area-': st.areas = (st.areas || []).filter(a => a.id !== op.id); break;
    case 'parede+': st.paredes = st.paredes || []; st.paredes.push(op.w); break;
    case 'parede-': st.paredes = (st.paredes || []).filter(w => w.id !== op.id); break;
    case 'parede0': st.paredes = []; break;
    case 'fx+': { const t = T(op.id); if (t) { t.efeitos = t.efeitos || []; t.efeitos.push(op.e); logp(`${t.nome}: ${op.e.n} por ${op.e.r} rodada(s)`, 'fx'); } break; }
    case 'fx-': { const t = T(op.id); if (t) t.efeitos = (t.efeitos || []).filter((e, i) => i !== op.i); break; }
    case 'cena': { const CAM = ['bg', 'grid', 'tokens', 'desenhos', 'nevoa', 'paredes', 'areas', 'props', 'som', 'textos', 'clima']; st.cenas = st.cenas || [];
      if (!st.cenaId) { st.cenaId = 'c0'; st.cenaNome = st.cenaNome || 'Cena 1'; }
      let cur = st.cenas.find(c => c.id === st.cenaId); if (!cur) { cur = { id: st.cenaId, nome: st.cenaNome || 'Cena' }; st.cenas.push(cur); } CAM.forEach(k => cur[k] = st[k]); cur.nome = st.cenaNome || cur.nome;
      let nx = st.cenas.find(c => c.id === op.para); if (!nx) { nx = { id: op.para, nome: op.nome || 'Nova cena', bg: { url: '', w: 1400, h: 1000 }, grid: JSON.parse(JSON.stringify(st.grid)), tokens: op.levar ? JSON.parse(JSON.stringify(st.tokens.filter(t => t.aliado))) : [], desenhos: [], nevoa: { on: false, ops: [] }, paredes: [], areas: [], props: [], som: { url: '' }, textos: [] }; st.cenas.push(nx); }
      CAM.forEach(k => { st[k] = nx[k]; delete nx[k]; }); st.cenaId = nx.id; st.cenaNome = nx.nome; st.cenas = st.cenas.map(c => c.id === nx.id ? { id: c.id, nome: c.nome } : c); st.ini = { on: false, ordem: [], turno: 0, rodada: 1 }; logp(`Cena: ${nx.nome}`, 'ini'); break; }
    case 'restaura': { const bg = st.bg; Object.keys(st).forEach(k => { if (!(k in op.st) && k !== 'log') delete st[k]; }); Object.assign(st, JSON.parse(JSON.stringify(op.st))); if (st.bg && st.bg.url === '=') st.bg = bg; logp('O mestre desfez a última ação', ''); break; }
    case 'ping': st.pings = (st.pings || []).filter(x => Date.now() - x.t < 60000).slice(-4); st.pings.push(op.p); break;
    case 'prop+': st.props = st.props || []; st.props.push(op.o); break;
    case 'prop~': { const o = (st.props || []).find(x => x.id === op.id); if (o) Object.assign(o, op.set); break; }
    case 'prop-': st.props = (st.props || []).filter(x => x.id !== op.id); break;
    case 'eu': st.presenca = st.presenca || {}; st.presenca[op.p.id] = op.p; Object.keys(st.presenca).forEach(k => { if (Date.now() - st.presenca[k].t > 600000) delete st.presenca[k]; }); break;
    case 'porta': { const w = (st.paredes || []).find(x => x.id === op.id); if (w && w.porta) { w.aberta = !w.aberta; logp(`${op._who || 'Alguém'} ${w.aberta ? 'abriu' : 'fechou'} uma porta`, ''); } break; }
    case 'tranca': { const w = (st.paredes || []).find(x => x.id === op.id); if (w) w.trancada = !w.trancada; break; }
    case 'fogEx0': st.nevoa.ops = st.nevoa.ops.filter(o => !o.ex); break;
    case 'pvs': op.L.forEach(([id, d]) => { const t = T(id); if (t) t.pv = Math.min(t.max || 9999, (+t.pv || 0) + d); }); if (op.log) logp(op.log, op.k); break;
    case 'ini': st.ini = op.ini; if (op.log) logp(op.log, 'ini'); break;
    case 'turno': { const n = st.ini.ordem.length; if (!n) break; st.ini.turno += op.d; if (st.ini.turno >= n) { st.ini.turno = 0; st.ini.rodada++; st.tokens.forEach(t => { (t.efeitos || []).forEach(e => { e.r--; if (e.r <= 0) logp(`${e.n} terminou em ${t.nome}`, 'fx'); }); t.efeitos = (t.efeitos || []).filter(e => e.r > 0); }); } if (st.ini.turno < 0) { st.ini.turno = n - 1; st.ini.rodada = Math.max(1, st.ini.rodada - 1); } const c = st.ini.ordem[st.ini.turno]; st.tokens.forEach(t => { delete t.rastro; delete t.andou; delete t.corrida; delete t.semLimite; }); if (c) logp(`Rodada ${st.ini.rodada}: vez de ${c.nome}`, 'ini'); break; }
  }
  st.updated = Date.now(); return st;
}
/* envia uma operação: aplica já na tela e grava (transação ao vivo ou salvamento local) */
VT.undo = [];
function vtFoto() { const c = JSON.parse(JSON.stringify(VT.st)); delete c._owner; delete c.log; if (c.bg && c.bg.url && c.bg.url.startsWith('data:')) c.bg = { ...c.bg, url: '=' }; (c.cenas || []).forEach(x => { if (x.bg && x.bg.url && x.bg.url.startsWith('data:')) x.bg = { ...x.bg, url: '' }; }); return c; }
function vtOp(op) { if (!VT.st) return; if (vtGM() && !['log', 'restaura'].includes(op.t)) { VT.undo.push(vtFoto()); if (VT.undo.length > 20) VT.undo.shift(); } op._who = vtNome(); vtAplica(VT.st, JSON.parse(JSON.stringify(op))); vtDesenha(); vtPainel();
  if (VT.sid) { if (typeof vs2Ativo === 'function' && vs2Ativo()) return; const fs = SH.fs(); if (!fs) { toast('Sem conexão: a mudança só aparece para você.'); return; } const ref = fs.collection('shared').doc(VT.sid);
    fs.runTransaction(async tx => { const sn = await tx.get(ref); if (!sn.exists) throw new Error('sumiu'); const st = JSON.parse(sn.data().json); vtAplica(st, op); tx.update(ref, { json: JSON.stringify(st), updated: Date.now() }); })
      .catch(e => toast(e.message === 'sumiu' ? 'Este mapa não está mais aberto para a mesa.' : 'Não foi possível sincronizar (' + (e.code || 'erro') + ').')); }
  else { const e = ent(VT.id); if (e) { Object.assign(e, VT.st); save(e); } } }

/* ---------- vista e montagem ---------- */
V.mapas = () => { const L = list('mapa');
  return `<div class="page"><h1>Mapas</h1><p class="lead">Mesa virtual com grade, tokens ligados às fichas, névoa, luz, régua, desenho, iniciativa e dados. Abra um mapa para os jogadores e todos veem as mudanças ao vivo.</p>
  <div class="row wrap"><button class="btn" data-act="vt-novo">Criar mapa</button><button class="btn ghost" data-act="vt-entrar">Entrar com um link</button><label class="btn ghost">Importar mapa<input type="file" accept=".json,.owlbear,.ob2,application/json" data-file="vt-import" hidden></label></div>
  ${L.length ? `<div class="cards">${L.map(m => `<article class="card"><a class="card-main" href="#mapa-${m.id}"><span class="ava ph" aria-hidden="true" lang="ja">図</span><div><h3>${esc(m.nome || 'Sem nome')}</h3><p class="muted">${m.tokens.length} token(s)${m.vtt ? ' · aberto para a mesa' : ''}</p></div></a></article>`).join('')}</div>` : '<div class="empty"><p>Nenhum mapa ainda. Crie um para começar.</p></div>'}</div>`; };
A['vt-novo'] = () => { const m = vtNovo(); save(m); go('mapa-' + m.id, m.id); };
A['vt-entrar'] = () => modal(`<h3>Entrar num mapa</h3><form data-form="vt-entrar" class="stack"><label class="fld"><span>Link ou código do mapa</span><input name="l" required placeholder="https://…#vtt-…"></label><label class="fld"><span>Seu nome na mesa</span><input name="n" value="${esc(vtNome())}"></label><button class="btn">Entrar</button></form>`);
A['form:vt-entrar'] = (f, d) => { const l = String(d.get('l') || '').trim(), sid = (l.match(/#vtt-([\w-]+)/) || [, l])[1]; try { localStorage.setItem('fm:vttnome', String(d.get('n') || '').trim() || 'Jogador'); } catch (e) { fmLog('vtt.js:77', e); } closeModal(); go('vtt-' + sid); };
const vtShell = () => `<div class="vt" id="vt"><div class="vt-bar" role="toolbar" aria-label="Ferramentas do mapa">
  ${fmExt.secoes('vt-bar-inicio')}<button class="btn ghost sm vt-menub" data-act="vt-menu" aria-label="F&amp;M, menu da sala" aria-haspopup="dialog"><span aria-hidden="true">☰</span><span class="vt-marca">F&amp;M</span></button><b class="vt-nome" id="vt-nome"></b>
  <span class="vt-tools">${[['mover', 'Mover', '✥'], ['regua', 'Régua', '📏'], ['area', 'Área', '◎'], ['desenho', 'Desenhar', '✎'], ['nevoa', 'Névoa', '☁'], ['parede', 'Paredes', '▦'], ['objeto', 'Objetos', '⬚']].map(([k, l, i]) => `<button class="vt-t" data-act="vt-tool" data-t="${k}" title="${l}" aria-label="${l}">${i}<span>${l}</span></button>`).join('')}</span>
  <button class="vt-t" data-act="vt-tool" data-t="texto" title="Texto" aria-label="Texto"><b class="vt-ico-t" aria-hidden="true"></b><span>Texto</span></button><span class="vt-sp"></span><button class="btn ghost sm vt-redo" data-act="vt-redo" title="Refazer (Ctrl+Y)" aria-label="Refazer">↷</button><button class="btn ghost sm vt-undo" data-act="vt-undo" title="Desfazer (Ctrl+Z)" aria-label="Desfazer">↶</button><span id="vt-live" class="vt-live"></span><button class="btn ghost sm" data-act="vt-zoom" data-z="1.2" aria-label="Aproximar">+</button><button class="btn ghost sm" data-act="vt-zoom" data-z="0.83" aria-label="Afastar">−</button><button class="btn ghost sm" data-act="vt-ajuda" aria-label="Ajuda do mapa" title="Ajuda (?)">?</button><button class="btn ghost sm" data-act="vt-painel" aria-label="Mostrar ou esconder o painel">☰</button></div>
  <div class="vt-body"><div class="vt-stage" id="vt-stage"><canvas id="vt-cv"></canvas><div class="vt-hint" id="vt-hint"></div><nav class="vt-dock" aria-label="Barra de baixo">${VT_DOCK.map(([k, l, i]) => `<button data-act="vt-dock" data-k="${k}" title="${l}"><span aria-hidden="true">${i}</span><small>${l}</small></button>`).join('')}</nav></div><aside class="vt-side" id="vt-side"></aside></div></div>`;
V.mapa = () => vtShell(); V.vtt = () => vtShell();
AFTER.mapa = () => { const e = curEnt(); if (!e || e.kind !== 'mapa') { $('#app').innerHTML = '<div class="page"><div class="empty"><p>Mapa não encontrado.</p><a class="btn" href="#mapas">Ver mapas</a></div></div>'; return; }
  if (e.vtt && e.vtt.sid) { go('vtt-' + e.vtt.sid); return; } vtSolta(); VT.id = e.id; VT.sid = null; VT.st = JSON.parse(JSON.stringify(e)); vtMonta(); };
AFTER.vtt = async () => { const sid = S.route.split('-').slice(1).join('-'); if (!safeId(sid)) { go('mapas'); return; } const own = list('mapa').find(m => m.vtt && m.vtt.sid === sid);
  if (VT.sid !== sid) { vtSolta(); VT.sid = sid; VT.id = own ? own.id : null; VT.st = null; }
  vtMonta(); if (VT.un) return; const fs = await SH.ready(); if (!fs) { vtHint('Sem conexão com o servidor. Recarregue a página.'); return; }
  VT.un = fs.collection('shared').doc(sid).onSnapshot(sn => { if (!sn.exists) { vtHint('Este mapa não está mais aberto para a mesa.'); return; } const d = sn.data(); if (sn.metadata && sn.metadata.hasPendingWrites) return; if (d.updated && d.updated === VT.ultimo && VT.st) return; VT.ultimo = d.updated; const st = limpaNums(JSON.parse(d.json)); if (!st || typeof st !== 'object' || !Array.isArray(st.tokens)) return; (st.tokens || []).forEach(t => { if (t && !safeId(t.id)) t.id = uid(); }); st._owner = d.owner; if (VT.drag && VT.drag.k === 'tok' && VT.drag.cx != null) { const td = st.tokens.find(x => x.id === VT.drag.id); if (td) { td.x = VT.drag.cx; td.y = VT.drag.cy; } } VT.st = st;
    if (VT.id) { const e = ent(VT.id); if (e) { const keep = e.vtt; Object.assign(e, st, { id: e.id, vtt: keep }); delete e._owner; _save(e); } }
    if (!VT.view._ok) vtCentra(); vtDesenha(); vtPainel(); }, err => vtHint(err.code === 'permission-denied' ? 'Este mapa é privado.' : 'A conexão com o mapa caiu. Recarregue a página.')); };
function vtSolta() { if (VT.un) { VT.un(); VT.un = null; } VT.sel = null; VT.alvo = null; VT.view = { x: 0, y: 0, z: 1 }; }
window.addEventListener('hashchange', () => { if (!/^#(vtt|mapa)-/.test(location.hash)) vtSolta(); });
const vtHint = t => { const h = $('#vt-hint'); if (h) { h.textContent = t; h.classList.toggle('on', !!t); } };

function vtMonta() { const cv = $('#vt-cv'); if (!cv) return; const vt = $('#vt'); if (vt) vt.style.setProperty('--vt-top', Math.round(vt.getBoundingClientRect().top + scrollY + 8) + 'px'); VT.cv = cv; VT.cx = cv.getContext('2d');
  const fit = () => { const r = cv.parentElement.getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d); cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; vtDesenha(); };
  if (VT.ro) VT.ro.disconnect(); VT.ro = new ResizeObserver(fit); VT.ro.observe(cv.parentElement); fit();
  vtEventos(cv); if (VT.st && !VT.view._ok) vtCentra(); vtDesenha(); vtPainel(); vtFerr(); }
function vtCentra() { const st = VT.st, cv = VT.cv; if (!st || !cv) return; const W = cv.width / (devicePixelRatio || 1), H = cv.height / (devicePixelRatio || 1), z = Math.min(1.2, Math.max(0.2, Math.min(W / (st.bg.w || 1400), H / (st.bg.h || 1000)))); VT.view = { z, x: (st.bg.w || 1400) / 2 - W / 2 / z, y: (st.bg.h || 1000) / 2 - H / 2 / z, _ok: true }; }
const vtTela = (x, y) => [(x - VT.view.x) * VT.view.z, (y - VT.view.y) * VT.view.z];
const vtMundo = (sx, sy) => [sx / VT.view.z + VT.view.x, sy / VT.view.z + VT.view.y];
/* F8: contorno de visão/luz em coordenadas de tela, com a mesma conta do vtTela, sem criar um par por ponto */
function vtPolTela(oc, pol) { const vx = VT.view.x, vy = VT.view.y, z = VT.view.z; for (let i = 0; i < pol.length; i++) { const p = pol[i], qx = (p[0] - vx) * z, qy = (p[1] - vy) * z; i ? oc.lineTo(qx, qy) : oc.moveTo(qx, qy); } }
const vtImg = url => { if (!url) return null; let i = VT.imgs[url]; if (!i) { i = VT.imgs[url] = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => vtDesenha(); i.src = url; } return i.complete && i.naturalWidth ? i : null; };
const vtVisivel = t => vtGM() || (!t.oculto && vtAVista(t));

/* ---------- desenho ---------- */
function vtDesenha() { if (VT.raf) return; VT.raf = requestAnimationFrame(() => { VT.raf = 0; vtPinta(); }); }
function vtPinta() { const cv = VT.cv, c = VT.cx, st = VT.st; if (!cv || !c || !document.body.contains(cv)) return; const d = devicePixelRatio || 1, W = cv.width / d, H = cv.height / d, z = VT.view.z;
  c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = '#121016'; c.fillRect(0, 0, W, H); if (!st) return; const nm = $('#vt-nome'), nmT = st.nome || 'Mapa'; if (nm && nm.textContent !== nmT) nm.textContent = nmT; /* F8: só troca o texto quando muda (trocar a cada quadro disparava os observadores da sala) */
  const lv = $('#vt-live'); if (lv) { const lvT = VT.sid ? (vtGM() ? 'Ao vivo · Mestre' : 'Ao vivo') : 'Só neste aparelho'; if (lv.textContent !== lvT) lv.textContent = lvT; lv.classList.toggle('on', !!VT.sid); }
  c.save(); c.translate(-VT.view.x * z, -VT.view.y * z); c.scale(z, z);
  const bw = st.bg.w || 1400, bh = st.bg.h || 1000, bi = vtImg(st.bg.url), g = st.grid.size || 70;
  /* camada de base (mapa, grade, desenhos) em cache: só redesenha quando a vista, a grade, o mapa ou um desenho mudam */
  const bk = [VT.view.x, VT.view.y, z, W, H, d, bw, bh, !!bi, JSON.stringify(st.grid), st.desenhos.length, VT.opVer | 0, (st.props || []).filter(o => o.tipo === 'mapa').map(o => [o.x, o.y, o.w, o.h, o.rot, o.oculto, !!vtImg(o.url)].join(',')).join(';')].join('|'), BC = VT.baseC || (VT.baseC = {});
  /* F8: durante um gesto que muda o zoom a base é refeita em todo quadro; ela vai direto para a tela (uma passada de pixels a menos)
     e o cache fica para depois do gesto. VT.baseDireta vem do vtt-polimento.js. */
  const bDir = typeof VT.baseDireta === 'function' && VT.baseDireta(z); VT.baseZ = z;
  if (bDir || BC.k !== bk || BC.des !== st.desenhos || BC.url !== st.bg.url || !BC.cv || BC.cv.width !== cv.width || BC.cv.height !== cv.height) { const o = bDir ? null : BC.cv && BC.cv.width === cv.width && BC.cv.height === cv.height ? BC.cv : Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }), b = bDir ? c : o.getContext('2d');
    if (bDir) c.save(); b.setTransform(d, 0, 0, d, 0, 0); if (!bDir) b.clearRect(0, 0, W, H); b.translate(-VT.view.x * z, -VT.view.y * z); b.scale(z, z);
    const vx0 = VT.view.x, vy0 = VT.view.y, vw = W / z, vh = H / z; b.fillStyle = '#1d1a24'; b.fillRect(vx0, vy0, vw, vh); if (bi) b.drawImage(bi, 0, 0, bw, bh);
    vtOrd((st.props || []).filter(o => o.tipo === 'mapa' && (vtGM() || !o.oculto))).forEach(o => { const im = vtImg(o.url); if (!im) return; b.save(); b.translate(o.x, o.y); b.rotate((o.rot || 0) * Math.PI / 180); b.globalAlpha = o.oculto ? 0.5 : 1; b.drawImage(im, -o.w / 2, -o.h / 2, o.w, o.h); b.restore(); });
    b.save(); b.setLineDash(st.grid.linha === 'trac' ? [8 / z, 6 / z] : st.grid.linha === 'pont' ? [1.5 / z, 5 / z] : []); const [gpx, gpy] = vtGradePer(st), gox = Math.floor(vx0 / gpx) * gpx, goy = Math.floor(vy0 / gpy) * gpy, gw = vw + 2 * gpx, gh = vh + 2 * gpy; b.translate(gox, goy);
    if (st.grid.on && st.grid.tipo && st.grid.tipo !== 'quad') vtGradeHex(b, st, gw, gh, z); else if (st.grid.on) { b.strokeStyle = st.grid.cor || '#fff'; b.globalAlpha = st.grid.alpha ?? 0.18; b.lineWidth = (st.grid.largura || 1) / z; b.beginPath(); for (let x = 0; x <= gw; x += g) { b.moveTo(x, 0); b.lineTo(x, gh); } for (let y = 0; y <= gh; y += g) { b.moveTo(0, y); b.lineTo(gw, y); } b.stroke(); b.globalAlpha = 1; } b.restore();
    st.desenhos.forEach(dw => { if (dw.f) { vtFormaPinta(b, dw); return; } if (!dw.p || dw.p.length < 2) return; b.strokeStyle = dw.c || '#e11d48'; b.lineWidth = (dw.w || 4); b.lineCap = b.lineJoin = 'round'; b.beginPath(); b.moveTo(dw.p[0], dw.p[1]); for (let i = 2; i < dw.p.length; i += 2) b.lineTo(dw.p[i], dw.p[i + 1]); b.stroke(); });
    if (bDir) { c.restore(); BC.k = null; } else Object.assign(BC, { k: bk, des: st.desenhos, url: st.bg.url, cv: o }); }
  if (!bDir) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(BC.cv, 0, 0); c.restore(); }
  if (VT.drag && VT.drag.k === 'desenho' && VT.drag.p.length > 2) { const p = VT.drag.p; c.strokeStyle = VT.cor; c.lineWidth = 4; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }
  /* objetos (props) */
  vtOrd(st.props || []).filter(o => o.tipo !== 'mapa' && (vtGM() || !o.oculto)).forEach(o => { const im = vtImg(o.url); c.save(); c.translate(o.x, o.y); c.rotate((o.rot || 0) * Math.PI / 180); if (im) c.drawImage(im, -o.w / 2, -o.h / 2, o.w, o.h); else { c.strokeStyle = '#94a3b8'; c.setLineDash([6, 4]); c.strokeRect(-o.w / 2, -o.h / 2, o.w, o.h); c.setLineDash([]); }
    if (VT.propSel === o.id && vtGM()) { c.strokeStyle = '#38bdf8'; c.lineWidth = 2 / z; c.strokeRect(-o.w / 2 - 3, -o.h / 2 - 3, o.w + 6, o.h + 6); } c.restore(); });
  /* áreas e paredes */
  (st.areas || []).forEach(a => vtAreaPinta(c, a, a.id === VT.areaSel)); if (VT.drag && VT.drag.k === 'area') vtAreaPinta(c, vtAreaDe(VT.drag), true);
  if (vtGM() || (st.paredes || []).length && VT.tool === 'parede') { c.lineCap = 'round'; (st.paredes || []).forEach(w => { c.strokeStyle = '#fb923c'; c.globalAlpha = vtGM() ? 0.9 : 0; c.lineWidth = 5 / Math.sqrt(z); c.beginPath(); c.moveTo(w.a[0], w.a[1]); c.lineTo(w.a[2], w.a[3]); c.stroke(); }); c.globalAlpha = 1; }
  if (VT.drag && VT.drag.k === 'parede') { c.strokeStyle = '#fb923c'; c.lineWidth = 5; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(VT.drag.x0, VT.drag.y0); c.lineTo(VT.drag.x1, VT.drag.y1); c.stroke(); c.setLineDash([]); }
  /* tokens */
  const vez = st.ini.on && st.ini.ordem[st.ini.turno] ? st.ini.ordem[st.ini.turno].id : '';
  vtOrd(st.tokens).filter(vtVisivel).forEach(t => { const r = (t.tam || 1) * g / 2, x = t.x, y = t.y;
    if (VT.drag && VT.drag.k === 'tok' && VT.drag.id === t.id) { c.globalAlpha = 0.35; }
    if (t.oculto) c.globalAlpha = 0.45;
    if (t.id === vez) { c.beginPath(); c.arc(x, y, r + 7, 0, Math.PI * 2); c.strokeStyle = '#facc15'; c.lineWidth = 4; c.stroke(); }
    c.beginPath(); c.arc(x, y, r - 2, 0, Math.PI * 2); c.fillStyle = t.cor || '#7c3aed'; c.fill();
    const im = vtImg(t.img); if (im) { c.save(); c.beginPath(); c.arc(x, y, r - 4, 0, Math.PI * 2); c.clip(); c.translate(x, y); c.rotate((t.rot || 0) * Math.PI / 180); c.drawImage(im, -r, -r, r * 2, r * 2); c.restore(); }
    else { c.fillStyle = '#fff'; c.font = `700 ${Math.max(10, r * 0.8)}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((t.nome || '?').trim().slice(0, 2).toUpperCase(), x, y + 1); }
    const mostraPV = t.max && (vtGM() || t.aliado || st.inimigosPV || t.dono === VT_ME);
    if (t.max) { const f = Math.max(0, Math.min(1, (t.pv || 0) / t.max)); c.beginPath(); c.arc(x, y, r - 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (mostraPV ? f : 1)); c.strokeStyle = !mostraPV ? 'rgba(255,255,255,.5)' : f > 0.5 ? '#22c55e' : f > 0.25 ? '#f59e0b' : '#ef4444'; c.lineWidth = 4; c.stroke(); }
    if (VT.multi.has(t.id) && VT.sel !== t.id) { c.beginPath(); c.arc(x, y, r + 3, 0, Math.PI * 2); c.strokeStyle = '#38bdf8'; c.lineWidth = 2; c.stroke(); }
    if (VT.sel === t.id) { c.beginPath(); c.arc(x, y, r + 3, 0, Math.PI * 2); c.strokeStyle = '#38bdf8'; c.lineWidth = 2.5; c.setLineDash([6, 4]); c.stroke(); c.setLineDash([]); }
    if (VT.alvo && t.id !== VT.alvo.de) { c.beginPath(); c.arc(x, y, r + 3, 0, Math.PI * 2); c.strokeStyle = 'rgba(239,68,68,.8)'; c.lineWidth = 2; c.stroke(); }
    c.globalAlpha = 1; c.font = `600 ${Math.max(9, 12 / Math.sqrt(z))}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'top';
    const nmc = (t.nome || '').length > 12 ? (t.nome || '').slice(0, 11) + '…' : (t.nome || ''), lab = nmc + (mostraPV ? `  ${t.pv}/${t.max}` : ''); const lab2 = typeof vs2Corta === 'function' ? vs2Corta(c, lab, (t.tam || 1) * g - 4) : lab, tw = typeof vs2Larg === 'function' ? vs2Larg(c, lab2) : c.measureText(lab2).width; c.fillStyle = 'rgba(0,0,0,.62)'; c.fillRect(x - tw / 2 - 4, y + r + 2, tw + 8, 16 / Math.sqrt(z) + 2); c.fillStyle = '#fff'; c.fillText(lab2, x, y + r + 3);
    vtAneis(c, t, r, x, y); [].forEach((cn, i) => { const a = -Math.PI / 2 + i * 0.55 - 1.2; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 5, 0, Math.PI * 2); c.fillStyle = '#f472b6'; c.fill(); }); });
  /* textos */
  vtOrd(st.textos || []).filter(o => vtGM() || !o.oculto).forEach(o => vtTxtDesenha(c, o, z));
  c.restore();
  /* escuridão e luz */
  if (st.luz.on) { const o = vtOff('luz', cv), oc = o.getContext('2d'); oc.setTransform(d, 0, 0, d, 0, 0); oc.clearRect(0, 0, W, H); oc.globalCompositeOperation = 'source-over'; oc.fillStyle = `rgba(0,0,0,${(st.luz.escuro ?? 0.85) * (vtGM() ? 0.55 : 1)})`; oc.fillRect(0, 0, W, H); oc.globalCompositeOperation = 'destination-out';
    st.tokens.filter(t => +t.visao > 0 && vtVisivel(t) && (vtGM() || t.dono === VT_ME || (store.user && t.dono === store.user.id))).forEach(t => { const [sx, sy] = vtTela(t.x, t.y), Rw = (+t.visao / vtEsc()) * g, R = Rw * z, pol = vtVisaoTok(t, Rw, vtParedes(st)); oc.fillStyle = 'rgba(0,0,0,.7)'; oc.beginPath(); if (pol) vtPolTela(oc, pol); else oc.arc(sx, sy, R, 0, Math.PI * 2); oc.closePath(); oc.fill(); });
    [...st.tokens.filter(t => +t.luz > 0 && vtVisivel(t)), ...(st.props || []).filter(o => +o.luz > 0 && (vtGM() || !o.oculto))].forEach(t => { const [sx, sy] = vtTela(t.x, t.y), Rw = (+t.luz / vtEsc()) * g, R = Rw * z; const gr = oc.createRadialGradient(sx, sy, R * 0.15, sx, sy, R); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); oc.fillStyle = gr;
      const pol = vtVisao(t.x, t.y, Rw, vtParedes(st)); oc.beginPath(); if (pol) vtPolTela(oc, pol); else oc.arc(sx, sy, R, 0, Math.PI * 2); oc.closePath(); oc.fill(); });
    oc.globalCompositeOperation = 'source-over'; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(o, 0, 0); c.setTransform(d, 0, 0, d, 0, 0); }
  /* névoa */
  if (st.nevoa.on) { const o = vtOff('fog', cv), oc = o.getContext('2d'), fk = [VT.view.x, VT.view.y, z, W, H, d, VT.opVer | 0, st.nevoa.ops.length, st.nevoa.cor, vtGM()].join('|'); if (VT.fogK === fk && VT.fogOps === st.nevoa.ops) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(o, 0, 0); c.setTransform(d, 0, 0, d, 0, 0); } else { VT.fogK = fk; VT.fogOps = st.nevoa.ops; oc.setTransform(d, 0, 0, d, 0, 0); oc.globalCompositeOperation = 'source-over'; oc.clearRect(0, 0, W, H); oc.fillStyle = (vtGM() ? 'rgba(20,16,28,.5)' : (st.nevoa.cor || '#0b0a0e')); oc.fillRect(0, 0, W, H);
    st.nevoa.ops.forEach(r => { if (r.m === 'r') { oc.globalCompositeOperation = 'destination-out'; oc.fillStyle = oc.strokeStyle = '#000'; } else { oc.globalCompositeOperation = 'source-over'; oc.fillStyle = oc.strokeStyle = (vtGM() ? 'rgba(20,16,28,.5)' : (st.nevoa.cor || '#0b0a0e')); } vtFogForma(oc, r, z); });
    oc.globalCompositeOperation = 'source-over'; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(o, 0, 0); c.setTransform(d, 0, 0, d, 0, 0); } }
  /* régua e retângulo de névoa */
  const dg = VT.drag; if (dg && dg.k === 'regua') { const [a, b] = vtTela(dg.x0, dg.y0), [e2, f] = vtTela(dg.x1, dg.y1); c.strokeStyle = '#facc15'; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(a, b); c.lineTo(e2, f); c.stroke(); c.setLineDash([]);
    const md = vtMede(st, dg.x0, dg.y0, dg.x1, dg.y1), q = md.q, txt = `${fmtN(md.m)} m (${fmtN(q)} ${vtCelN(st, q)})`; c.font = '700 14px system-ui,sans-serif'; const tw = c.measureText(txt).width; c.fillStyle = 'rgba(0,0,0,.75)'; c.fillRect(e2 + 10, f - 12, tw + 12, 24); c.fillStyle = '#facc15'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, e2 + 16, f); }
  if (dg && dg.k === 'forma') { c.save(); c.translate(-VT.view.x * z, -VT.view.y * z); c.scale(z, z); vtFormaPinta(c, { f: VT.formaDes, x0: dg.x0, y0: dg.y0, x1: dg.x1, y1: dg.y1, c: VT.cor, w: VT.espDes || 4, fill: !!VT.encheDes }); c.restore(); }
  if (dg && dg.k === 'caixa') { const [a, b] = vtTela(Math.min(dg.x0, dg.x1), Math.min(dg.y0, dg.y1)); c.strokeStyle = '#38bdf8'; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.fillStyle = 'rgba(56,189,248,.08)'; c.fillRect(a, b, Math.abs(dg.x1 - dg.x0) * z, Math.abs(dg.y1 - dg.y0) * z); c.strokeRect(a, b, Math.abs(dg.x1 - dg.x0) * z, Math.abs(dg.y1 - dg.y0) * z); c.setLineDash([]); }
  if (dg && dg.k === 'nevoa') { const [a, b] = vtTela(Math.min(dg.x0, dg.x1), Math.min(dg.y0, dg.y1)); c.strokeStyle = VT.fogMode === 'r' ? '#38bdf8' : '#f472b6'; c.lineWidth = 2; c.setLineDash([6, 4]); c.strokeRect(a, b, Math.abs(dg.x1 - dg.x0) * z, Math.abs(dg.y1 - dg.y0) * z); c.setLineDash([]); } }
function vtOff(k, cv) { let o = VT['off_' + k]; if (!o) o = VT['off_' + k] = document.createElement('canvas'); if (o.width !== cv.width || o.height !== cv.height) { o.width = cv.width; o.height = cv.height; } return o; }

/* ---------- ponteiro: mover, pan, zoom, régua, desenho, névoa, alvo ---------- */
function vtEventos(cv) { if (cv._vt) return; cv._vt = 1; const P = new Map(); let pinch = null;
  const pos = ev => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  const tokAt = (wx, wy) => { const st = VT.st, g = st.grid.size || 70; return vtOrd(st.tokens).reverse().find(t => vtVisivel(t) && Math.hypot(t.x - wx, t.y - wy) <= (t.tam || 1) * g / 2); };
  cv.addEventListener('pointerdown', ev => { if (!VT.st) return; cv.setPointerCapture(ev.pointerId); const [sx, sy] = pos(ev); P.set(ev.pointerId, [sx, sy]);
    if (P.size === 2) { const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: VT.view.z, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; VT.drag = null; return; }
    const [wx, wy] = vtMundo(sx, sy), t = tokAt(wx, wy);
    if (VT.alvo) { if (t && t.id !== VT.alvo.de) vtResolveAtaque(VT.alvo, t); else toast('Ataque cancelado.'); VT.alvo = null; vtHint(''); vtDesenha(); return; }
    if (VT.tool === 'regua') VT.drag = { k: 'regua', x0: wx, y0: wy, x1: wx, y1: wy };
    else if (VT.tool === 'desenho' && !vtPode('desenho')) { toast('O mestre não liberou desenho para jogadores.'); }
    else if (VT.tool === 'desenho' && VT.formaDes && VT.formaDes !== 'livre') VT.drag = { k: 'forma', x0: wx, y0: wy, x1: wx, y1: wy };
    else if (VT.tool === 'desenho') VT.drag = { k: 'desenho', p: [Math.round(wx), Math.round(wy)] };
    else if (VT.tool === 'nevoa' && vtGM()) VT.drag = { k: 'nevoa', x0: wx, y0: wy, x1: wx, y1: wy };
    else if (VT.tool === 'area') { const g = VT.st.grid.size || 70, sn = VT.forma === 'esfera' || VT.forma === 'quadrado'; const ox = sn ? Math.round(wx / g) * g : wx, oy = sn ? Math.round(wy / g) * g : wy; VT.drag = { k: 'area', x0: ox, y0: oy, x1: ox + 1, y1: oy }; }
    else if (VT.tool === 'objeto' && vtGM()) { const o = [...(VT.st.props || [])].reverse().find(p => Math.abs(wx - p.x) <= p.w / 2 && Math.abs(wy - p.y) <= p.h / 2); VT.propSel = o ? o.id : null; vtPainel(); VT.drag = o ? { k: 'prop', id: o.id, dx: o.x - wx, dy: o.y - wy, x: o.x, y: o.y } : { k: 'pan', sx, sy, vx: VT.view.x, vy: VT.view.y }; }
    else if (VT.tool === 'parede' && vtGM()) { const g = VT.st.grid.size || 70; VT.drag = { k: 'parede', x0: Math.round(wx / g) * g, y0: Math.round(wy / g) * g, x1: Math.round(wx / g) * g, y1: Math.round(wy / g) * g }; }
    else if (t && ev.shiftKey) { VT.multi.has(t.id) ? VT.multi.delete(t.id) : VT.multi.add(t.id); if (VT.sel) VT.multi.add(VT.sel); VT.sel = t.id; vtPainel(); VT.drag = null; }
    else if (VT.tool === 'mover' && !t && ev.shiftKey) VT.drag = { k: 'caixa', x0: wx, y0: wy, x1: wx, y1: wy };
    else if (t && VT.multi.size > 1 && VT.multi.has(t.id) && vtGM()) { VT.drag = { k: 'grupo', x0: wx, y0: wy, orig: vtGrupo().map(o => [o.id, o.x, o.y]) }; }
    else if (t) { if (!VT.multi.has(t.id)) VT.multi.clear(); VT.sel = t.id; vtPainel(); if (innerWidth < 760) { const sd = $('#vt-side'); if (sd) sd.classList.add('on'); } VT.drag = vtPodeMover(t) ? { k: 'tok', id: t.id, dx: t.x - wx, dy: t.y - wy, x: t.x, y: t.y } : { k: 'pan', sx, sy, vx: VT.view.x, vy: VT.view.y }; }
    else { if (VT.sel) { VT.sel = null; vtPainel(); } VT.drag = { k: 'pan', sx, sy, vx: VT.view.x, vy: VT.view.y }; }
    vtDesenha(); });
  cv.addEventListener('pointermove', ev => { if (!P.has(ev.pointerId)) return; const [sx, sy] = pos(ev); P.set(ev.pointerId, [sx, sy]);
    if (pinch && P.size === 2) { const [a, b] = [...P.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; VT.view.x -= (mx - pinch.mx) / VT.view.z; VT.view.y -= (my - pinch.my) / VT.view.z; pinch.mx = mx; pinch.my = my; vtZoomEm(mx, my, pinch.z * dd / pinch.d / VT.view.z); return; }
    const dg = VT.drag; if (!dg) return; const [wx, wy] = vtMundo(sx, sy);
    if (dg.k === 'pan') { VT.view.x = dg.vx - (sx - dg.sx) / VT.view.z; VT.view.y = dg.vy - (sy - dg.sy) / VT.view.z; }
    else if (dg.k === 'tok') { const t = VT.st.tokens.find(x => x.id === dg.id); dg.cx = wx + dg.dx; dg.cy = wy + dg.dy; if (t) { t.x = dg.cx; t.y = dg.cy; } }
    else if (dg.k === 'desenho') { const p = dg.p, lx = p[p.length - 2], ly = p[p.length - 1]; if (Math.hypot(wx - lx, wy - ly) > 3 / VT.view.z) p.push(Math.round(wx), Math.round(wy)); }
    else if (dg.k === 'prop') { const o = VT.st.props.find(x => x.id === dg.id); if (o) { o.x = wx + dg.dx; o.y = wy + dg.dy; } }
    else if (dg.k === 'grupo') { const dx = wx - dg.x0, dy = wy - dg.y0; dg.orig.forEach(([id, x, y]) => { const o = vtAcha(id); if (o) { o.x = x + dx; o.y = y + dy; } }); }
    else if (dg.k === 'parede') { const g = VT.st.grid.size || 70; dg.x1 = Math.round(wx / g) * g; dg.y1 = Math.round(wy / g) * g; }
    else { dg.x1 = wx; dg.y1 = wy; } vtDesenha(); });
  const fim = ev => { P.delete(ev.pointerId); if (P.size < 2) pinch = null; const dg = VT.drag; VT.drag = null; if (!dg || !VT.st) { vtDesenha(); return; }
    const g = VT.st.grid.size || 70;
    if (dg.k === 'tok') { const t = VT.st.tokens.find(x => x.id === dg.id); if (t && vtPassouLimite(t, dg.x, dg.y)) { t.x = dg.x; t.y = dg.y; } else if (t) { const [nx, ny] = vtEncaixa(VT.st, t.x, t.y, t.tam || 1); if (Math.abs(nx - dg.x) > 1 || Math.abs(ny - dg.y) > 1) { t.x = dg.x; t.y = dg.y; vtOp({ t: 'mv', id: t.id, x: nx, y: ny }); } else { t.x = dg.x; t.y = dg.y; } } }
    else if (dg.k === 'desenho' && dg.p.length >= 4) vtOp({ t: 'draw', d: { id: uid(), p: dg.p, c: VT.cor, w: VT.espDes || 4, autor: VT_ME } });
    else if (dg.k === 'nevoa') { const r = { m: VT.fogMode, x: Math.min(dg.x0, dg.x1), y: Math.min(dg.y0, dg.y1), w: Math.abs(dg.x1 - dg.x0), h: Math.abs(dg.y1 - dg.y0) }; if (r.w > 4 && r.h > 4) vtOp({ t: 'fog', r }); }
    else if (dg.k === 'caixa') { const x0 = Math.min(dg.x0, dg.x1), x1 = Math.max(dg.x0, dg.x1), y0 = Math.min(dg.y0, dg.y1), y1 = Math.max(dg.y0, dg.y1); VT.st.tokens.filter(t => vtVisivel(t) && t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1).forEach(t => VT.multi.add(t.id)); if (vtGM()) (VT.st.props || []).filter(o => o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1).forEach(o => VT.multi.add(o.id)); vtPainel(); }
    else if (dg.k === 'grupo') { const g2 = VT.st.grid.size || 70, L = dg.orig.map(([id]) => { const o = vtAcha(id); if (!o) return null; const tk = VT.st.tokens.some(t => t.id === id), off = tk && ((o.tam || 1) % 2) ? g2 / 2 : 0; return [id, tk ? Math.round((o.x - off) / g2) * g2 + off : Math.round(o.x), tk ? Math.round((o.y - off) / g2) * g2 + off : Math.round(o.y)]; }).filter(Boolean); vtOp({ t: 'mvN', L }); }
    else if (dg.k === 'prop') { const o = VT.st.props.find(x => x.id === dg.id); if (o && (Math.abs(o.x - dg.x) > 1 || Math.abs(o.y - dg.y) > 1)) vtOp({ t: 'prop~', id: o.id, set: { x: Math.round(o.x), y: Math.round(o.y) } }); }
    else if (dg.k === 'forma' && Math.hypot(dg.x1 - dg.x0, dg.y1 - dg.y0) > 4) vtOp({ t: 'draw', d: { id: uid(), f: VT.formaDes, x0: Math.round(dg.x0), y0: Math.round(dg.y0), x1: Math.round(dg.x1), y1: Math.round(dg.y1), c: VT.cor, w: VT.espDes || 4, fill: !!VT.encheDes, autor: VT_ME } });
    else if (dg.k === 'area') { const a = vtAreaDe(dg); VT.areaSel = a.id; vtOp({ t: 'area+', a }); }
    else if (dg.k === 'parede' && (dg.x0 !== dg.x1 || dg.y0 !== dg.y1)) vtOp({ t: 'parede+', w: { id: uid(), a: [dg.x0, dg.y0, dg.x1, dg.y1] } });
    vtDesenha(); };
  cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
  cv.addEventListener('wheel', ev => { ev.preventDefault(); const [sx, sy] = pos(ev); vtZoomEm(sx, sy, ev.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
  cv.addEventListener('dblclick', ev => { const [sx, sy] = pos(ev), [wx, wy] = vtMundo(sx, sy), t = tokAt(wx, wy); if (t) { VT.sel = t.id; vtPainel(); const s = $('#vt-side'); if (s) s.classList.add('on'); } });
  cv.tabIndex = 0; cv.setAttribute('aria-label', 'Mapa. Arraste para mover a vista, role para aproximar.');
  cv.addEventListener('keydown', ev => { const t = VT.sel && VT.st.tokens.find(x => x.id === VT.sel); if (!t || !vtPodeMover(t)) return; const g = VT.st.grid.size || 70, k = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[ev.key]; if (k) { ev.preventDefault(); vtOp({ t: 'mv', id: t.id, x: t.x + k[0] * g, y: t.y + k[1] * g }); } }); }
function vtZoomEm(sx, sy, f) { const z0 = VT.view.z, z = Math.max(0.15, Math.min(4, z0 * f)); const [wx, wy] = vtMundo(sx, sy); VT.view.z = z; VT.view.x = wx - sx / z; VT.view.y = wy - sy / z; VT.view._ok = true; vtDesenha(); }
A['vt-zoom'] = el => { const cv = VT.cv; if (!cv) return; const r = cv.getBoundingClientRect(); vtZoomEm(r.width / 2, r.height / 2, +el.dataset.z); };
A['vt-tool'] = el => { VT.tool = el.dataset.t; if ((VT.tool === 'nevoa' || VT.tool === 'parede' || VT.tool === 'objeto') && !vtGM()) { VT.tool = 'mover'; toast('Só o mestre mexe nisso.'); } vtFerr(); vtPainel(); };
A['vt-painel'] = () => { const s = $('#vt-side'); if (s) s.classList.toggle('on'); };
const vtFerr = () => document.querySelectorAll('.vt-t').forEach(b => b.classList.toggle('on', b.dataset.t === VT.tool));

/* ---------- dados e combate ---------- */
const d20 = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return 1 + (a[0] % 20); };
function vtResolveAtaque(A2, alvo) { const at = VT.st.tokens.find(t => t.id === A2.de); if (!at) return; const o = A2.atk, nat = d20v(), tot = nat + (+o.b || 0), def = +alvo.def || 10, hit = nat === 20 || (nat !== 1 && tot >= def);
  let txt = `${at.nome} → ${alvo.nome} (${o.n}): d20 ${nat}${vtVantTxt()} ${sig(+o.b || 0)} = ${tot} contra Defesa ${def}: ${hit ? (nat === 20 ? 'acerto crítico' : 'acerto') : 'erro'}`;
  if (hit && o.dano) { const r = rollExpr(o.dano); if (r) { const rd = +alvo.rd || 0, fin = Math.max(0, r.total - rd); txt += ` · dano ${r.total}${rd ? ` − RD ${rd}` : ''} = ${fin}`; if (nat === 20) txt += ' (confira o crítico da arma)'; vtOp({ t: 'pv', id: alvo.id, d: -fin, log: txt, k: nat === 20 ? 'crit' : 'hit' }); return; } }
  vtOp({ t: 'log', txt, k: hit ? 'hit' : 'miss' }); }
A['vt-atk'] = el => { const t = VT.st.tokens.find(x => x.id === VT.sel); if (!t || !t.r) return; const o = t.r.atk[+el.dataset.i]; if (!o) return; VT.alvo = { de: t.id, atk: o }; vtHint(`Toque no alvo de ${o.n}. Toque fora para cancelar.`); vtDesenha(); };
A['vt-teste'] = el => { const t = VT.st.tokens.find(x => x.id === VT.sel); if (!t || !t.r) return; const g = el.dataset.g, n = el.dataset.n || ($('#vt-per') || {}).value; const b = g === 'tr' ? (t.r.tr || {})[n] : g === 'ini' ? t.r.ini : g === 'aten' ? 0 : (t.r.per || {})[n]; if (b == null) return; const nat = d20v();
  vtOp({ t: 'log', txt: `${t.nome}: ${g === 'tr' ? 'TR de ' : ''}${g === 'ini' ? 'Iniciativa' : n} → d20 ${nat}${vtVantTxt()} ${sig(b)} = ${nat + b}`, k: nat === 20 ? 'crit' : nat === 1 ? 'fail' : '' }); };
A['vt-pv'] = el => { const t = VT.st.tokens.find(x => x.id === VT.sel), inp = $('#vt-pvv'); if (!t || !inp) return; const v = Math.abs(parseInt(inp.value, 10) || 0); if (!v) { inp.focus(); return; } const cura = el.dataset.m === 'cura', rd = !cura && ($('#vt-rd') || {}).checked ? (+t.rd || 0) : 0, fin = cura ? v : Math.max(0, v - rd);
  inp.value = ''; vtOp({ t: 'pv', id: t.id, d: cura ? fin : -fin, log: `${t.nome} ${cura ? 'recupera' : 'sofre'} ${fin}${rd ? ` (${v} − RD ${rd})` : ''} PV`, k: cura ? 'cura' : 'hit' }); };
A['vt-dado'] = () => { const inp = $('#vt-expr'); const ex = (inp && inp.value.trim()) || '1d20'; const r = rollExpr(ex); if (!r) { toast('Expressão inválida. Exemplo: 2d6+3'); return; } vtOp({ t: 'log', txt: `${vtNome()} rolou ${ex} = ${r.total}`, k: '' }); };
A['vt-cond'] = el => vtOp({ t: 'cond', id: VT.sel, c: el.dataset.c });
A['vt-ini'] = () => { const L = VT.st.tokens.filter(t => !t.oculto || vtGM()).map(t => { const b = t.r ? +t.r.ini || 0 : 0, n = d20(); return { id: t.id, nome: t.nome, v: n + b, d: n }; }).sort((a, b) => b.v - a.v);
  if (!L.length) { toast('Coloque tokens no mapa primeiro.'); return; } vtOp({ t: 'ini', ini: { on: true, ordem: L, turno: 0, rodada: 1 }, log: 'Iniciativa: ' + L.map(x => `${x.nome} ${x.v}`).join(', ') }); };
A['vt-turno'] = el => vtOp({ t: 'turno', d: +el.dataset.d });
A['vt-ini0'] = () => vtOp({ t: 'ini', ini: { on: false, ordem: [], turno: 0, rodada: 1 }, log: 'Combate encerrado' });

/* ---------- tokens ---------- */
const TAM_Q = { 'Minúsculo': 1, 'Pequeno': 1, 'Médio': 1, 'Grande': 2, 'Enorme': 3, 'Colossal': 4 };
function vtTokDe(e) { const r = resumoVtt(e) || { atk: [], per: {}, tr: {} }, cx = VT.view.x + (VT.cv ? VT.cv.width / (devicePixelRatio || 1) / VT.view.z / 2 : 300), cy = VT.view.y + (VT.cv ? VT.cv.height / (devicePixelRatio || 1) / VT.view.z / 2 : 300), g = VT.st.grid.size || 70;
  const img = e.avatar && (!e.avatar.startsWith('data:') || e.avatar.length < 90000) ? e.avatar : '';
  return { id: uid(), nome: e.nome || 'Sem nome', ref: e.id, img, cor: e.kind === 'char' ? '#2563eb' : e.kind === 'summon' ? '#0d9488' : '#b91c1c', tam: TAM_Q[e.tam] || 1, x: Math.round(cx / g) * g + g / 2, y: Math.round(cy / g) * g + g / 2, pv: r.pvAtual ?? r.pv ?? 0, max: r.pv || 0, def: r.def || 10, rd: r.rd || 0, conds: [], luz: 0, oculto: false, aliado: e.kind !== 'threat', livre: false, dono: '', r }; }
A['vt-add'] = () => { const L = [...list('char'), ...list('threat'), ...list('summon')];
  modal(`<h3>Colocar token</h3>${L.length ? `<div class="vt-addl">${L.map(e => `<button class="chip" data-act="vt-add1" data-id="${e.id}">${esc(e.nome || 'Sem nome')} <i>${e.kind === 'char' ? 'personagem' : e.kind === 'threat' ? 'ameaça' : 'invocação'}</i></button>`).join('')}</div>` : '<p class="muted">Nenhuma ficha salva neste aparelho.</p>'}
  <h4>Token simples</h4><form data-form="vt-add" class="grid3"><label class="fld"><span>Nome</span><input name="n" required></label><label class="fld"><span>PV</span><input name="pv" type="number" value="10"></label><label class="fld"><span>Defesa</span><input name="def" type="number" value="10"></label><label class="fld"><span>Ataque (bônus)</span><input name="b" type="number" value="0"></label><label class="fld"><span>Dano</span><input name="d" placeholder="1d8+2"></label><label class="fld"><span>Tamanho (quadrados)</span><input name="tam" type="number" value="1" min="1" max="6"></label><button class="btn">Colocar</button></form>`); };
function vtLivre(t) { const g = VT.st.grid.size || 70, oc = (x, y) => VT.st.tokens.some(o => Math.hypot(o.x - x, o.y - y) < g * 0.6); if (!oc(t.x, t.y)) return t;
  for (let r = 1; r < 8; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = t.x + dx * g, y = t.y + dy * g; if (!oc(x, y)) { t.x = x; t.y = y; return t; } } return t; }
A['vt-add1'] = el => { const e = ent(el.dataset.id); if (!e) return; const t = vtLivre(vtTokDe(e)); if (!vtGM()) { t.dono = VT_ME; t.livre = false; } vtOp({ t: 'tok+', tok: t }); closeModal(); VT.sel = t.id; vtPainel(); };
A['form:vt-add'] = (f, d) => { const g = VT.st.grid.size || 70, t = { id: uid(), nome: String(d.get('n') || 'Token'), img: '', cor: '#b91c1c', tam: Math.max(1, Math.min(6, +d.get('tam') || 1)), x: VT.view.x + 300, y: VT.view.y + 300, pv: +d.get('pv') || 0, max: +d.get('pv') || 0, def: +d.get('def') || 10, rd: 0, conds: [], luz: 0, oculto: false, aliado: false, livre: false, dono: vtGM() ? '' : VT_ME,
  r: { atk: d.get('d') ? [{ n: 'Ataque', b: +d.get('b') || 0, dano: String(d.get('d')) }] : [], per: {}, tr: {}, ini: 0 } }; t.x = Math.round(t.x / g) * g + g / 2; t.y = Math.round(t.y / g) * g + g / 2; vtLivre(t); vtOp({ t: 'tok+', tok: t }); closeModal(); VT.sel = t.id; vtPainel(); };
A['vt-tokset'] = el => { const t = VT.st.tokens.find(x => x.id === VT.sel); if (!t) return; const k = el.dataset.k; let v; if (el.type === 'checkbox') v = el.checked; else if (el.type === 'number') v = +el.value; else v = el.value; if (k === 'dono') v = el.checked ? VT_ME : ''; vtOp({ t: 'tok~', id: t.id, set: { [k]: v } }); };
A['vt-tokdel'] = () => { const t = VT.st.tokens.find(x => x.id === VT.sel); if (!t) return; vtOp({ t: 'tok-', id: t.id }); VT.sel = null; vtPainel(); };
A['vt-tokfix'] = () => { const t = VT.st.tokens.find(x => x.id === VT.sel); if (!t || !t.ref) return; const e = ent(t.ref); if (!e) { toast('A ficha deste token não está neste aparelho.'); return; } const r = resumoVtt(e); if (!r) return; vtOp({ t: 'tok~', id: t.id, set: { r, max: r.pv, def: r.def, rd: r.rd, nome: e.nome || t.nome } }); toast('Token atualizado com a ficha'); };
document.addEventListener('change', ev => { const el = ev.target; if (el.closest && el.closest('#vt-side') && el.dataset.vt) A['vt-' + el.dataset.vt](el); });

/* ---------- configurações do mapa (mestre) ---------- */
A['vt-cfg'] = el => { const k = el.dataset.k, v = el.type === 'checkbox' ? el.checked : el.type === 'range' || el.type === 'number' ? +el.value : el.value; const [a, b] = k.split('.'); vtOp({ t: 'cfg', set: b ? { [a]: { [b]: v } } : { [a]: v } }); };
A['vt-bg'] = () => modal(`<h3>Imagem do mapa</h3><form data-form="vt-bg" class="stack"><label class="fld"><span>Endereço da imagem (https)</span><input name="u" value="${esc(VT.st.bg.url && !VT.st.bg.url.startsWith('data:') ? VT.st.bg.url : '')}" placeholder="https://…/mapa.jpg"></label><p class="muted sm">Ou envie um arquivo: ele é reduzido para caber no mapa ao vivo.</p><input type="file" accept="image/*" data-file="vt-bg"><button class="btn">Usar endereço</button></form>`);
A['form:vt-bg'] = async (f, d) => { const u = String(d.get('u') || '').trim(); if (!u) return; const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { vtOp({ t: 'cfg', set: { bg: { url: u, w: im.naturalWidth, h: im.naturalHeight } } }); closeModal(); VT.view._ok = false; vtCentra(); vtDesenha(); }; im.onerror = () => toast('Não consegui abrir essa imagem.'); im.src = u; };
A['file:vt-bg'] = async files => { const f = files[0]; if (!f) return; const url = URL.createObjectURL(f), im = new Image(); im.onload = () => { let w = im.naturalWidth, h = im.naturalHeight; const max = 2000; if (Math.max(w, h) > max) { const s = max / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h); let q = 0.82, du = cv.toDataURL('image/jpeg', q); while (du.length > 560000 && q > 0.3) { q -= 0.1; du = cv.toDataURL('image/jpeg', q); }
  if (du.length > 560000) { const s = Math.sqrt(560000 / du.length); cv.width = Math.round(w * s); cv.height = Math.round(h * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); du = cv.toDataURL('image/jpeg', 0.6); w = cv.width * (w / cv.width); }
  vtOp({ t: 'cfg', set: { bg: { url: du, w, h } } }); closeModal(); VT.view._ok = false; vtCentra(); vtDesenha(); URL.revokeObjectURL(url); }; im.src = url; };
A['vt-limpa'] = el => vtOp({ t: el.dataset.k === 'fog' ? 'fog0' : 'draw0' });
A['vt-fogm'] = el => { VT.fogMode = el.dataset.m; vtPainel(); };
A['vt-cor'] = el => { VT.cor = el.dataset.c; vtPainel(); };
A['vt-nomemapa'] = () => { const n = prompt('Nome do mapa', VT.st.nome || ''); if (n != null) vtOp({ t: 'cfg', set: { nome: n.trim() || 'Mapa' } }); };
A['vt-abrir'] = async () => { const e = ent(VT.id); if (!e) return; if (!store.fb || !store.user) { modal('<h3>Abrir para a mesa</h3><p>Abrir para a mesa cria um link: os jogadores entram por ele, sem conta, e veem as mudanças no mapa ao vivo.</p><p>Para isso, e só para isso, você precisa entrar na sua conta. O mapa continua salvo neste aparelho.</p><div class="row wrap vt-avisob"><button class="btn" data-act="acct">Entrar</button><button class="btn ghost" data-act="close-modal">Agora não</button></div>'); return; }
  const fs = await SH.ready(); if (!fs) { toast('Sem conexão com o servidor.'); return; } const sid = sidForte('vtt'), st =JSON.parse(JSON.stringify(e)); delete st.vtt; if (typeof vs2Abre === 'function' && vs2Suporta()) return vs2Abre(e, sid, st); const json = JSON.stringify(st);
  if (json.length > 880000) { toast('O mapa ficou grande demais para abrir ao vivo. Use uma imagem menor.'); return; }
  try { await fs.collection('shared').doc(sid).set({ owner: store.user.id, kind: 'mapa', nome: e.nome || 'Mapa', mode: 'link', edit: 'todos', mestre: '', json, updated: Date.now() }); e.vtt = { sid }; _save(e); copyText(location.origin + location.pathname + '#vtt-' + sid, 'Link da mesa copiado: mande para os jogadores'); go('vtt-' + sid); }
  catch (err) { toast('Não foi possível abrir o mapa (' + (err.code || 'erro') + ').'); } };
A['vt-link'] = () => copyText(location.origin + location.pathname + '#vtt-' + VT.sid, 'Link da mesa copiado');
A['vt-fechar'] = async () => { const e = VT.id && ent(VT.id); if (!e || !e.vtt) return; try { await SH.fs().collection('shared').doc(e.vtt.sid).delete(); } catch (x) { fmLog('vtt.js:284', x); } const id = e.id; delete e.vtt; _save(e); vtSolta(); VT.sid = null; toast('O mapa saiu do ar. Continua salvo aqui.'); go('mapa-' + id, id); };
A['vt-meunome'] = () => { const n = prompt('Seu nome na mesa', vtNome()); if (n) { try { localStorage.setItem('fm:vttnome', n.trim()); } catch (e) { fmLog('vtt.js:285', e); } vtPainel(); } };

/* ---------- painel lateral ---------- */
function vtPainel() { const s = $('#vt-side'), st = VT.st; if (!s || !st) return; const gm = vtGM(), t = VT.sel && st.tokens.find(x => x.id === VT.sel && vtVisivel(x)), pode = t && vtPodeMover(t);
  const ver = t && (gm || t.aliado || st.inimigosPV || t.dono === VT_ME);
  let h = '';
  if (t) { const r = t.r || {}; h += `<section class="vt-card"><h3>${esc(t.nome)}</h3>${ver && t.max ? `<div class="vt-pv"><div style="width:${Math.max(0, Math.min(100, 100 * t.pv / t.max))}%"></div><span>PV ${t.pv} / ${t.max}</span></div>` : ''}
    ${ver ? `<p class="vt-st">Defesa <b>${t.def}</b>${t.rd ? ` · RD <b>${t.rd}</b>` : ''}${r.aten ? ` · Atenção <b>${r.aten}</b>` : ''}${r.desl ? ` · ${fmtN(r.desl)} m` : ''}</p>` : ''}
    ${pode || gm ? `<div class="vt-row"><input id="vt-pvv" type="number" inputmode="numeric" min="0" placeholder="Valor" aria-label="Valor de dano ou cura"><button class="btn sm" data-act="vt-pv" data-m="dano">Dano</button><button class="btn sm ghost" data-act="vt-pv" data-m="cura">Cura</button></div><label class="vt-chk"><input type="checkbox" id="vt-rd" ${t.rd ? 'checked' : ''}> Descontar RD</label>` : ''}
    ${(r.atk || []).length && (pode || gm) ? `<h4>Ataques</h4><div class="vt-row wrap">${r.atk.map((a, i) => `<button class="chip" data-act="vt-atk" data-i="${i}">${esc(a.n)} ${sig(+a.b || 0)}${a.dano ? ' · ' + esc(a.dano) : ''}</button>`).join('')}</div>` : ''}
    ${pode || gm ? `<h4>Testes</h4><div class="vt-row wrap">${Object.keys(r.tr || {}).map(n => `<button class="chip" data-act="vt-teste" data-g="tr" data-n="${esc(n)}">${esc(n)} ${sig(r.tr[n])}</button>`).join('')}<button class="chip" data-act="vt-teste" data-g="ini">Iniciativa ${sig(+r.ini || 0)}</button></div>
      ${Object.keys(r.per || {}).length ? `<div class="vt-row"><select id="vt-per" aria-label="Perícia">${Object.entries(r.per).map(([n, v]) => `<option value="${esc(n)}">${esc(n)} ${sig(v)}</option>`).join('')}</select><button class="btn sm ghost" data-act="vt-teste" data-g="per">Rolar</button></div>` : ''}
      <details class="vt-conds" ${(t.conds || []).length ? 'open' : ''}><summary>Condições${(t.conds || []).length ? ': ' + t.conds.map(esc).join(', ') : ''}</summary><div class="vt-row wrap">${CONDS.map(c => `<button class="chip ${(t.conds || []).includes(c) ? 'on' : ''}" data-act="vt-cond" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div></details>` : (t.conds || []).length ? `<p class="vt-st">${t.conds.map(esc).join(', ')}</p>` : ''}
    ${gm ? `<details class="vt-det"><summary>Token</summary><div class="grid2"><label class="fld"><span>Nome</span><input data-vt="tokset" data-k="nome" value="${esc(t.nome)}"></label><label class="fld"><span>Cor</span><input type="color" data-vt="tokset" data-k="cor" value="${esc(t.cor || '#7c3aed')}"></label><label class="fld"><span>PV máximo</span><input type="number" data-vt="tokset" data-k="max" value="${t.max}"></label><label class="fld"><span>Defesa</span><input type="number" data-vt="tokset" data-k="def" value="${t.def}"></label><label class="fld"><span>RD</span><input type="number" data-vt="tokset" data-k="rd" value="${t.rd || 0}"></label><label class="fld"><span>Tamanho (quadrados)</span><input type="number" min="1" max="6" data-vt="tokset" data-k="tam" value="${t.tam || 1}"></label><label class="fld"><span>Luz (metros)</span><input type="number" min="0" step="1.5" data-vt="tokset" data-k="luz" value="${t.luz || 0}"></label><label class="fld"><span>Imagem (https)</span><input data-vt="tokset" data-k="img" value="${esc(t.img && !t.img.startsWith('data:') ? t.img : '')}"></label></div>
      <label class="vt-chk"><input type="checkbox" data-vt="tokset" data-k="oculto" ${t.oculto ? 'checked' : ''}> Escondido dos jogadores</label><label class="vt-chk"><input type="checkbox" data-vt="tokset" data-k="aliado" ${t.aliado ? 'checked' : ''}> Aliado (jogadores veem o PV)</label><label class="vt-chk"><input type="checkbox" data-vt="tokset" data-k="livre" ${t.livre ? 'checked' : ''}> Qualquer jogador pode mover</label>
      <div class="vt-row wrap">${t.ref ? '<button class="btn sm ghost" data-act="vt-tokfix">Atualizar pela ficha</button>' : ''}<button class="btn sm ghost danger" data-act="vt-tokdel">Tirar do mapa</button></div></details>` : ''}</section>`; }
  else h += `<section class="vt-card"><p class="muted sm">Toque num token para ver a ficha, rolar testes, atacar e aplicar dano. Toque fora para mover a vista; role ou use dois dedos para aproximar.</p></section>`;
  h += `<section class="vt-card"><div class="vt-row wrap"><button class="btn sm" data-act="vt-add">Colocar token</button>${gm ? '<button class="btn sm ghost" data-act="vt-ini">Rolar iniciativa</button>' : ''}</div>
    ${st.ini.on ? `<ol class="vt-ini">${st.ini.ordem.map((x, i) => `<li class="${i === st.ini.turno ? 'on' : ''}">${esc(x.nome)} <i>${x.v}</i></li>`).join('')}</ol><div class="vt-row"><span class="muted sm">Rodada ${st.ini.rodada}</span>${gm ? '<button class="btn sm ghost" data-act="vt-turno" data-d="-1" aria-label="Turno anterior">‹</button><button class="btn sm" data-act="vt-turno" data-d="1">Próximo turno</button><button class="btn sm ghost" data-act="vt-ini0">Encerrar</button>' : ''}</div>` : ''}
    <div class="vt-row"><input id="vt-expr" placeholder="1d20, 2d6+3…" aria-label="Expressão de dados"><button class="btn sm ghost" data-act="vt-dado">Rolar</button></div></section>`;
  if (VT.tool === 'desenho') h += `<section class="vt-card"><h4>Desenho</h4><div class="vt-row wrap">${['#e11d48', '#f59e0b', '#22c55e', '#38bdf8', '#a78bfa', '#ffffff'].map(c => `<button class="vt-cor ${VT.cor === c ? 'on' : ''}" style="background:${c}" data-act="vt-cor" data-c="${c}" aria-label="Cor ${c}"></button>`).join('')}${gm ? '<button class="btn sm ghost" data-act="vt-limpa" data-k="draw">Apagar desenhos</button>' : ''}</div></section>`;
  if (VT.tool === 'nevoa' && gm) h += `<section class="vt-card"><h4>Névoa</h4><p class="muted sm">Arraste um retângulo no mapa.</p><div class="vt-row wrap"><button class="chip ${VT.fogMode === 'r' ? 'on' : ''}" data-act="vt-fogm" data-m="r">Revelar</button><button class="chip ${VT.fogMode === 'c' ? 'on' : ''}" data-act="vt-fogm" data-m="c">Cobrir</button><button class="btn sm ghost" data-act="vt-limpa" data-k="fog">Cobrir tudo</button></div></section>`;
  if (gm) h += `<details class="vt-card vt-det"><summary>Mapa</summary><div class="vt-row wrap"><button class="btn sm ghost" data-act="vt-nomemapa">Renomear</button><button class="btn sm ghost" data-act="vt-bg">Imagem do mapa</button></div>
    <div class="grid2"><label class="fld"><span>Tamanho do quadrado na tela (px)</span><input type="number" min="20" max="300" data-vt="cfg" data-k="grid.size" value="${st.grid.size}"></label><label class="vt-chk"><input type="checkbox" data-vt="cfg" data-k="grid.on" ${st.grid.on ? 'checked' : ''}> Grade</label></div>
    <label class="vt-chk"><input type="checkbox" data-vt="cfg" data-k="nevoa.on" ${st.nevoa.on ? 'checked' : ''}> Névoa de guerra</label><label class="vt-chk"><input type="checkbox" data-vt="cfg" data-k="luz.on" ${st.luz.on ? 'checked' : ''}> Escuridão (tokens com luz iluminam)</label>
    <label class="fld"><span>Escuridão</span><input type="range" min="0.3" max="1" step="0.05" data-vt="cfg" data-k="luz.escuro" value="${st.luz.escuro ?? 0.85}"></label><label class="vt-chk"><input type="checkbox" data-vt="cfg" data-k="inimigosPV" ${st.inimigosPV ? 'checked' : ''}> Jogadores veem o PV dos inimigos</label>
    <div class="vt-row wrap">${VT.sid ? '<button class="btn sm" data-act="vt-link">Copiar link da mesa</button><button class="btn sm ghost danger" data-act="vt-fechar">Tirar do ar</button>' : '<button class="btn sm" data-act="vt-abrir">Abrir para a mesa</button>'}</div></details>`;
  else h += `<p class="muted sm vt-eu">Você é <b>${esc(vtNome())}</b>. <button class="btn sm ghost" data-act="vt-meunome">Trocar</button></p>`;
  h += `<section class="vt-card vt-log" aria-live="polite"><h4>Registro</h4><ol>${st.log.slice(-25).reverse().map(l => `<li class="${l.k}"><span>${esc(l.txt)}</span>${l.who ? `<i>${esc(l.who)}</i>` : ''}</li>`).join('') || '<li class="muted">Nada ainda.</li>'}</ol></section>`;
  const sc = s.scrollTop, foco = document.activeElement && document.activeElement.id; s.innerHTML = h; s.scrollTop = sc; if (foco && $('#' + foco)) $('#' + foco).focus(); }

/* menu: Mapas */
/* o item Mapas do menu do site foi para o vtt-carga.js (F8: ele vale mesmo antes de o mapa carregar) */

/* ---------- áreas (LR p.202: esfera/cilindro, cone, linha com 1,5 m de largura, quadrado) ---------- */
VT.forma = 'esfera'; VT.tamM = 6; VT.areaSel = null;
function vtAreaDe(dg) { const g = VT.st.grid.size || 70, L = (+VT.tamM || 6) / vtEsc() * g, ang = Math.atan2(dg.y1 - dg.y0, dg.x1 - dg.x0);
  return { id: uid(), f: VT.forma, x: dg.x0, y: dg.y0, ang: Math.abs(dg.x1 - dg.x0) + Math.abs(dg.y1 - dg.y0) < 2 ? 0 : ang, L, m: +VT.tamM || 6, cor: VT.cor }; }
function vtAreaPath(c, a) { c.beginPath();
  if (a.f === 'esfera') c.arc(a.x, a.y, a.L, 0, Math.PI * 2);
  else if (a.f === 'quadrado') c.rect(a.x - a.L / 2, a.y - a.L / 2, a.L, a.L);
  else { const g = VT.st.grid.size || 70, ca = Math.cos(a.ang), sa = Math.sin(a.ang), px = -sa, py = ca, P = [];
    if (a.f === 'linha') { const w = g / 2; P.push([a.x + px * w, a.y + py * w], [a.x + ca * a.L + px * w, a.y + sa * a.L + py * w], [a.x + ca * a.L - px * w, a.y + sa * a.L - py * w], [a.x - px * w, a.y - py * w]); }
    else { const w = a.L / 2; P.push([a.x, a.y], [a.x + ca * a.L + px * w, a.y + sa * a.L + py * w], [a.x + ca * a.L - px * w, a.y + sa * a.L - py * w]); }
    P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); } }
function vtAreaPinta(c, a, on) { vtAreaPath(c, a); c.fillStyle = (a.cor || '#e11d48') + (on ? '55' : '33'); c.fill(); c.strokeStyle = a.cor || '#e11d48'; c.lineWidth = on ? 3 : 1.5; c.stroke(); }
function vtNaArea(a, t) { const o = VT.hit || (VT.hit = document.createElement('canvas').getContext('2d')); o.setTransform(1, 0, 0, 1, 0, 0); vtAreaPath(o, a); return o.isPointInPath(t.x, t.y); }
const AREA_N = { esfera: 'Esfera (raio)', cone: 'Cone', linha: 'Linha', quadrado: 'Quadrado (lado)' };
A['vt-forma'] = el => { VT.forma = el.dataset.f; vtPainel(); };
A['vt-areasel'] = el => { VT.areaSel = el.dataset.id; vtDesenha(); vtPainel(); };
A['vt-area-'] = el => { vtOp({ t: 'area-', id: el.dataset.id }); if (VT.areaSel === el.dataset.id) VT.areaSel = null; };
A['vt-areatr'] = () => { const a = (VT.st.areas || []).find(x => x.id === VT.areaSel); if (!a) return; const n = ($('#vt-atr') || {}).value, cd = +($('#vt-acd') || {}).value || 0, dn = (($('#vt-adn') || {}).value || '').trim(), meia = ($('#vt-ameia') || {}).checked;
  const alvos = VT.st.tokens.filter(t => vtVisivel(t) && vtNaArea(a, t)); if (!alvos.length) { toast('Nenhum token dentro da área.'); return; }
  const dano = dn ? rollExpr(dn) : null, L = [], partes = [];
  alvos.forEach(t => { const b = (t.r && t.r.tr && t.r.tr[n]) || 0, nat = d20(), tot = nat + b, ok = cd ? tot >= cd : null; let d = 0;
    if (dano) { d = ok && meia ? Math.floor(dano.total / 2) : ok && !meia ? 0 : dano.total; d = Math.max(0, d - (+t.rd || 0)); if (d) L.push([t.id, -d]); }
    partes.push(`${t.nome} ${tot}${ok == null ? '' : ok ? ' ✓' : ' ✗'}${dano ? ` (−${d})` : ''}`); });
  const txt = `Área ${AREA_N[a.f].split(' ')[0]} ${fmtN(a.m)} m — TR de ${n}${cd ? ` CD ${cd}` : ''}${dano ? `, dano ${dano.total}${meia ? ' (metade no sucesso)' : ' (nada no sucesso)'}` : ''}: ${partes.join('; ')}`;
  vtOp(L.length ? { t: 'pvs', L, log: txt, k: 'hit' } : { t: 'log', txt, k: '' }); };

/* ---------- linha de visão da luz com paredes ---------- */
function vtVisao(x, y, R, W) { if (!W.length) return null; const segs = W.map(w => w.a).filter(a => Math.min(Math.hypot(a[0] - x, a[1] - y), Math.hypot(a[2] - x, a[3] - y), vtDistSeg(x, y, a)) < R); if (!segs.length) return null;
  const angs = []; for (let i = 0; i < 72; i++) angs.push(i / 72 * Math.PI * 2); segs.forEach(a => [[a[0], a[1]], [a[2], a[3]]].forEach(([px, py]) => { const t = Math.atan2(py - y, px - x); angs.push(t - 1e-4, t, t + 1e-4); }));
  angs.sort((p, q) => p - q); return angs.map(t => { const dx = Math.cos(t), dy = Math.sin(t); let best = R; segs.forEach(a => { const d = vtRaio(x, y, dx, dy, a); if (d != null && d < best) best = d; }); return [x + dx * best, y + dy * best]; }); }
function vtRaio(x, y, dx, dy, a) { const sx = a[2] - a[0], sy = a[3] - a[1], den = dx * sy - dy * sx; if (Math.abs(den) < 1e-9) return null; const t = ((a[0] - x) * sy - (a[1] - y) * sx) / den, u = ((a[0] - x) * dy - (a[1] - y) * dx) / den; return t > 0 && u >= 0 && u <= 1 ? t : null; }
function vtDistSeg(x, y, a) { const vx = a[2] - a[0], vy = a[3] - a[1], L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / L2)); return Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy); }

/* ---------- imagem do token por arquivo ---------- */
A['file:vt-tokimg'] = files => { const f = files[0], t = VT.st.tokens.find(x => x.id === VT.sel); if (!f || !t) return; const u = URL.createObjectURL(f), im = new Image();
  im.onload = () => { const s = 128, cv = document.createElement('canvas'); cv.width = cv.height = s; const k = Math.max(s / im.naturalWidth, s / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; cv.getContext('2d').drawImage(im, (s - w) / 2, (s - h) / 2, w, h);
    let q = 0.85, du = cv.toDataURL('image/jpeg', q); while (du.length > 60000 && q > 0.3) { q -= 0.1; du = cv.toDataURL('image/jpeg', q); } URL.revokeObjectURL(u); vtOp({ t: 'tok~', id: t.id, set: { img: du } }); }; im.src = u; };

/* ---------- ponte com a ficha e com a Mesa de combate ---------- */
A['vt-pv2ficha'] = () => { const t = VT.st.tokens.find(x => x.id === VT.sel), e = t && t.ref && ent(t.ref); if (!e) { toast('A ficha deste token não está neste aparelho.'); return; } e.rec = e.rec || {}; e.rec.pv = t.pv; save(e); toast(`PV de ${e.nome || 'ficha'} agora é ${t.pv}`); };
A['vt-mesa2mapa'] = () => { const L = list('mapa'), m = meta(); if (!m.mesa.list.length) { toast('A Mesa de combate está vazia.'); return; }
  modal(`<h3>Levar combatentes ao mapa</h3><p class="muted sm">Os ${m.mesa.list.length} combatentes entram com o PV atual da Mesa.</p><div class="vt-addl">${L.map(x => `<button class="chip" data-act="vt-mesa2" data-id="${x.id}">${esc(x.nome || 'Mapa')}</button>`).join('')}<button class="chip" data-act="vt-mesa2" data-id="">Mapa novo</button></div>`); };
A['vt-mesa2'] = el => { let mp = el.dataset.id ? ent(el.dataset.id) : null; if (!mp) { mp = vtNovo(); mp.nome = 'Combate'; } const g = mp.grid.size || 70; let i = 0;
  meta().mesa.list.forEach(x => { const e = x.ref ? ent(x.ref) : null; const r = e ? resumoVtt(e) : null; const t = { id: uid(), nome: x.nome, ref: x.ref || '', img: e && e.avatar && (!e.avatar.startsWith('data:') || e.avatar.length < 90000) ? e.avatar : '', cor: !e || e.kind === 'threat' ? '#b91c1c' : e.kind === 'summon' ? '#0d9488' : '#2563eb', tam: 1,
    x: g * (2 + (i % 6) * 2) + g / 2, y: g * (2 + Math.floor(i / 6) * 2) + g / 2, pv: x.pv, max: x.max || (r && r.pv) || x.pv, def: x.def || (r && r.def) || 10, rd: r ? r.rd : 0, conds: [...(x.conds || [])], luz: 0, oculto: false, aliado: !!e && e.kind !== 'threat', livre: false, dono: '', mesa: x.id, r: r || { atk: [], per: {}, tr: {}, ini: x.bonus || 0 } }; mp.tokens.push(t); i++; });
  save(mp); closeModal(); if (mp.vtt && mp.vtt.sid) { toast('Esse mapa está aberto para a mesa: coloque os tokens por lá.'); } go('mapa-' + mp.id, mp.id); };
/* o botão "Levar combatentes ao mapa" da página Mesa foi para o vtt-carga.js (F8) */

/* ---------- painel: ferramentas novas ---------- */
fmExt.depois('vtPainel', 'vtt:painelV2', function () { const s = $('#vt-side'), st = VT.st; if (!s || !st) return; const gm = vtGM(); let h = '';
  if (VT.tool === 'area') { const a = (st.areas || []).find(x => x.id === VT.areaSel), dentro = a ? st.tokens.filter(t => vtVisivel(t) && vtNaArea(a, t)) : [];
    h += `<section class="vt-card"><h4>Área de efeito</h4><div class="vt-row wrap">${Object.entries(AREA_N).map(([k, l]) => `<button class="chip ${VT.forma === k ? 'on' : ''}" data-act="vt-forma" data-f="${k}">${l}</button>`).join('')}</div>
      <div class="vt-row"><label class="vt-chk">Tamanho <input id="vt-atam" type="number" min="1.5" step="1.5" value="${VT.tamM}" style="width:5rem"> m</label></div><p class="muted sm">Esfera e quadrado: toque no ponto. Cone e linha: arraste na direção. Linha tem 1,5 m de largura (LR p.202); no cone, a largura final é igual ao comprimento.</p>
      ${(st.areas || []).length ? `<div class="vt-row wrap">${st.areas.map(x => `<span class="chip ${x.id === VT.areaSel ? 'on' : ''}"><button class="vt-lnk" data-act="vt-areasel" data-id="${x.id}">${AREA_N[x.f].split(' ')[0]} ${fmtN(x.m)} m</button><button class="vt-lnk" data-act="vt-area-" data-id="${x.id}" aria-label="Apagar área">×</button></span>`).join('')}</div>` : ''}
      ${a ? `<p class="vt-st">Dentro: ${dentro.map(t => esc(t.nome)).join(', ') || 'ninguém'}</p><div class="grid2 vt-g"><label class="fld"><span>TR</span><select id="vt-atr">${['Fortitude', 'Reflexos', 'Vontade', 'Astúcia', 'Integridade'].map(n => `<option>${n}</option>`).join('')}</select></label><label class="fld"><span>CD</span><input id="vt-acd" type="number" min="0"></label><label class="fld"><span>Dano (opcional)</span><input id="vt-adn" placeholder="4d8"></label><label class="vt-chk"><input type="checkbox" id="vt-ameia" checked> Metade no sucesso</label></div><button class="btn sm" data-act="vt-areatr">Rolar para todos dentro</button>` : ''}</section>`; }
  if (VT.tool === 'parede' && gm) h += `<section class="vt-card"><h4>Paredes</h4><p class="muted sm">Arraste de um canto da grade a outro. As paredes bloqueiam a luz dos tokens e só o mestre as vê.</p><div class="vt-row wrap"><button class="btn sm ghost" data-act="vt-limpa" data-k="parede">Apagar paredes</button></div></section>`;
  if (h) s.insertAdjacentHTML('afterbegin', h);
  const t = VT.sel && st.tokens.find(x => x.id === VT.sel); const det = s.querySelector('.vt-card .vt-det'); if (t && gm && det) det.insertAdjacentHTML('beforeend', `<div class="vt-row wrap"><label class="btn sm ghost">Imagem do token<input type="file" accept="image/*" data-file="vt-tokimg" hidden></label>${t.ref && ent(t.ref) ? '<button class="btn sm ghost" data-act="vt-pv2ficha">Aplicar o PV na ficha</button>' : ''}</div>`); });
document.addEventListener('change', ev => { if (ev.target.id === 'vt-atam') VT.tamM = Math.max(1.5, +ev.target.value || 6); });
const _limpaV2 = A['vt-limpa']; A['vt-limpa'] = el => el.dataset.k === 'parede' ? vtOp({ t: 'parede0' }) : _limpaV2(el);

/* ---------- rodada 3: efeitos com duração, cenas, desfazer, visão, alça no celular ---------- */
A['vt-fx+'] = () => { const n = (($('#vt-fxn') || {}).value || '').trim(), r = Math.max(1, +($('#vt-fxr') || {}).value || 1); if (!n || !VT.sel) { toast('Escreva o nome do efeito.'); return; } $('#vt-fxn').value = ''; vtOp({ t: 'fx+', id: VT.sel, e: { n, r } }); };
A['vt-fx-'] = el => vtOp({ t: 'fx-', id: VT.sel, i: +el.dataset.i });
A['vt-cena'] = el => vtOp({ t: 'cena', para: el.dataset.id });
A['vt-cena+'] = () => { if (VT.sid && !(typeof vs2Ativo === 'function' && vs2Ativo()) && JSON.stringify(VT.st).length > 650000) { toast('O mapa ao vivo está perto do limite de tamanho. Use imagens por link (https) nas cenas.'); return; } const n = prompt('Nome da nova cena', 'Cena ' + (((VT.st.cenas || []).length || 1) + 1)); if (n == null) return; vtOp({ t: 'cena', para: 'c' + uid(), nome: n.trim() || 'Nova cena', levar: !!($('#vt-levar') || {}).checked }); VT.view._ok = false; vtCentra(); };
A['vt-undo'] = () => { if (!vtGM()) return; const f = VT.undo.pop(); if (!f) { toast('Nada para desfazer.'); return; } const op = { t: 'restaura', st: f, _who: vtNome() }; vtAplica(VT.st, JSON.parse(JSON.stringify(op))); vtDesenha(); vtPainel();
  if (VT.sid && !(typeof vs2Ativo === 'function' && vs2Ativo())) { const fs = SH.fs(), ref = fs && fs.collection('shared').doc(VT.sid); if (ref) fs.runTransaction(async tx => { const sn = await tx.get(ref); const st = JSON.parse(sn.data().json); vtAplica(st, op); tx.update(ref, { json: JSON.stringify(st), updated: Date.now() }); }).catch(() => toast('Não foi possível desfazer ao vivo.')); }
  else { const e = ent(VT.id); if (e) { Object.assign(e, VT.st); save(e); } } };
document.addEventListener('keydown', ev => { if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && $('#vt') && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { ev.preventDefault(); A['vt-undo'](); } });
fmExt.depois('vtPainel', 'vtt:painelV3', function () { const s = $('#vt-side'), st = VT.st; if (!s || !st) return; const gm = vtGM(), t = VT.sel && st.tokens.find(x => x.id === VT.sel && vtVisivel(x)), pode = t && (gm || vtPodeMover(t));
  const ub = $('.vt-undo'); if (ub) ub.hidden = !gm;
  /* alça do painel no celular */
  s.insertAdjacentHTML('afterbegin', `<button class="vt-alca" data-act="vt-painel" aria-label="Abrir ou fechar o painel"><span></span>${t ? esc(t.nome) : 'Painel'}${st.ini.on && st.ini.ordem[st.ini.turno] ? ` · vez de ${esc(st.ini.ordem[st.ini.turno].nome)}` : ''}</button>`);
  /* efeitos no token */
  const card = [...s.querySelectorAll('.vt-card')].find(c => c.querySelector('h3')); if (t && card) { const fx = t.efeitos || [];
    const h = `<h4>Efeitos</h4>${fx.length ? `<div class="vt-row wrap">${fx.map((e, i) => `<span class="chip on">${esc(e.n)} · ${e.r} rod.${pode ? ` <button class="vt-lnk" data-act="vt-fx-" data-i="${i}" aria-label="Tirar efeito">×</button>` : ''}</span>`).join('')}</div>` : '<p class="muted sm">Nenhum. Os efeitos perdem uma rodada a cada rodada nova e somem sozinhos.</p>'}
      ${pode ? `<div class="vt-row"><input id="vt-fxn" placeholder="Efeito (ex.: Fúria)" aria-label="Nome do efeito"><input id="vt-fxr" type="number" min="1" value="1" style="max-width:4.5rem" aria-label="Rodadas"><button class="btn sm ghost" data-act="vt-fx+">Pôr</button></div>` : ''}`;
    const det = card.querySelector('details.vt-det'); det ? det.insertAdjacentHTML('beforebegin', h) : card.insertAdjacentHTML('beforeend', h);
    const dg = card.querySelector('details.vt-det .grid2'); if (dg && gm) dg.insertAdjacentHTML('beforeend', `<label class="fld"><span>Visão no escuro (m)</span><input type="number" min="0" step="1.5" data-vt="tokset" data-k="visao" value="${t.visao || 0}"></label>`); }
  /* cenas e desfazer (mestre) */
  const mapa = [...s.querySelectorAll('details.vt-det')].find(d => /Mapa/.test(d.querySelector('summary').textContent)); if (gm && mapa) { const C = st.cenas || [];
    mapa.insertAdjacentHTML('beforeend', `<h4>Cenas</h4><div class="vt-row wrap"><span class="chip on">${esc(st.cenaNome || 'Cena 1')}</span>${C.filter(c => c.id !== st.cenaId).map(c => `<button class="chip" data-act="vt-cena" data-id="${c.id}">${esc(c.nome)}</button>`).join('')}</div><label class="vt-chk"><input type="checkbox" id="vt-levar" checked> Levar os aliados para a nova cena</label><button class="btn sm ghost" data-act="vt-cena+">Nova cena</button>`); } });
/* F9: o botão Desfazer já vem no vtShell (antes entrava por replace no HTML) */

/* ---------- rodada 4: sinal no mapa, biblioteca do Grimório, atalho da ficha, teclado ---------- */
VT.pingVisto = {};
function vtPingsAtivos() { const agora = performance.now(); return (VT.st && VT.st.pings || []).filter(p => { if (!(p.id in VT.pingVisto)) VT.pingVisto[p.id] = Date.now() - p.t < 30000 ? agora : 0; return VT.pingVisto[p.id] && agora - VT.pingVisto[p.id] < 3500; }); }
fmExt.depois('vtPinta', 'vtt:pintaV4', function () { const L = vtPingsAtivos(); if (!L.length || !VT.cx) return; const c = VT.cx, agora = performance.now();
  L.forEach(p => { const k = (agora - VT.pingVisto[p.id]) / 3500, [sx, sy] = vtTela(p.x, p.y); for (let i = 0; i < 2; i++) { const f = (k * 2 + i * 0.5) % 1; c.beginPath(); c.arc(sx, sy, 10 + f * 46, 0, Math.PI * 2); c.strokeStyle = `rgba(250,204,21,${1 - f})`; c.lineWidth = 3; c.stroke(); }
    c.font = '700 13px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#facc15'; c.fillText(p.who || '', sx, sy - 14); });
  if (!VT.pingRaf) VT.pingRaf = requestAnimationFrame(() => { VT.pingRaf = 0; vtDesenha(); }); });
/* toque longo (ou Alt+clique) manda um sinal */
document.addEventListener('pointerdown', ev => { const cv = ev.target; if (cv.id !== 'vt-cv' || !VT.st) return; const r = cv.getBoundingClientRect(), sx = ev.clientX - r.left, sy = ev.clientY - r.top;
  const manda = () => { const [wx, wy] = vtMundo(sx, sy); vtOp({ t: 'ping', p: { id: uid(), x: Math.round(wx), y: Math.round(wy), t: Date.now(), who: vtNome() } }); };
  if (ev.altKey) { manda(); return; } clearTimeout(VT.lp); const x0 = ev.clientX, y0 = ev.clientY;
  VT.lp = setTimeout(() => { if (VT.drag && VT.drag.k === 'tok') return; VT.drag = null; manda(); }, 650);
  const mv = e => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 8) { clearTimeout(VT.lp); off(); } }, off = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); }, up = () => { clearTimeout(VT.lp); off(); };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); }, true);
/* os sinais não entram no desfazer */
fmExt.envolve('vtOp', 'vtt:opV4', _opV4 => function (op) { if (op.t === 'ping') { const u = VT.undo.slice(); _opV4(op); VT.undo = u; return; } return _opV4(op); });

/* biblioteca: ameaça pronta pelas tabelas do Grimório */
const _addV4 = A['vt-add'];
A['vt-add'] = () => { _addV4(); const box = $('#modal .modal-box'); if (!box) return;
  box.insertAdjacentHTML('beforeend', `<h4>Ameaça pelo Grimório</h4><p class="muted sm">PV, Defesa, TRs, acerto e dano saem das tabelas do Grimório para o patamar e o ND.</p><form data-form="vt-amea" class="grid3"><label class="fld"><span>Nome</span><input name="n" value="Maldição"></label><label class="fld"><span>Patamar</span><select name="p">${Object.entries(PATAMAR).map(([k, v]) => `<option value="${k}" ${k === 'comum' ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label><label class="fld"><span>ND</span><input name="nd" type="number" min="1" max="30" value="4"></label><label class="fld"><span>Quantidade</span><input name="q" type="number" min="1" max="12" value="1"></label><button class="btn">Colocar</button></form>`);
  const fl = box.querySelector('.vt-addl'); if (fl && fl.children.length > 8) fl.insertAdjacentHTML('beforebegin', '<input class="vt-busca" placeholder="Buscar ficha" aria-label="Buscar ficha">'); };
/* busca de fichas sem atributo oninput (a CSP não permite script inline) */
document.addEventListener('input', ev => { const i = ev.target; if (!i.classList || !i.classList.contains('vt-busca') || !i.nextElementSibling) return; const q = i.value.toLowerCase(); i.nextElementSibling.querySelectorAll('.chip').forEach(c => { c.hidden = !c.textContent.toLowerCase().includes(q); }); });
A['form:vt-amea'] = (f, d) => { const t0 = newThreat(); t0.nome = String(d.get('n') || 'Maldição').trim() || 'Maldição'; t0.patamar = d.get('p'); const [lo, hi] = ndRange(t0.patamar); t0.nd = clamp(+d.get('nd') || lo, lo, hi); const q = Math.max(1, Math.min(12, +d.get('q') || 1));
  for (let i = 0; i < q; i++) { const t = vtLivre(vtTokDe({ ...t0, id: '', nome: q > 1 ? `${t0.nome} ${i + 1}` : t0.nome })); t.ref = ''; t.aliado = false; vtOp({ t: 'tok+', tok: t }); } closeModal(); toast(`${q} ${PATAMAR[t0.patamar][0]}${q > 1 ? 's' : ''} ND ${t0.nd} no mapa`); };

/* atalho na ficha: abrir no mapa (o botão é posto pelo vtt-carga.js, F8) */
A['vt-abrirmapa'] = el => { const L = list('mapa'); let m = L[0]; if (!m) { m = vtNovo(); save(m); } VT.foco = el.dataset.id; m.vtt && m.vtt.sid ? go('vtt-' + m.vtt.sid) : go('mapa-' + m.id, m.id); };
fmExt.depois('vtMonta', 'vtt:montaV4', function () { vtFoco(); });
fmExt.depois('vtPainel', 'vtt:painelV4', function () { if (VT.foco && VT.st) setTimeout(vtFoco, 0); });
function vtFoco() { if (!VT.foco || !VT.st || !VT.cv) return; const id = VT.foco; VT.foco = null; let t = VT.st.tokens.find(x => x.ref === id); const e = ent(id);
  if (!t && e) { t = vtLivre(vtTokDe(e)); vtOp({ t: 'tok+', tok: t }); } if (t) { VT.sel = t.id; vtCentraEm(t); vtPainel(); } };
function vtCentraEm(t) { const cv = VT.cv; if (!cv) return; const W = cv.width / (devicePixelRatio || 1), H = cv.height / (devicePixelRatio || 1); VT.view.x = t.x - W / 2 / VT.view.z; VT.view.y = t.y - H / 2 / VT.view.z; VT.view._ok = true; vtDesenha(); }

/* teclado: Tab chega ao mapa; [ e ] trocam de token; Enter abre o painel; C centraliza; Delete tira (mestre) */
document.addEventListener('keydown', ev => { if (!$('#vt') || document.activeElement !== VT.cv || !VT.st) return; const L = VT.st.tokens.filter(vtVisivel); if (!L.length) return; const i = L.findIndex(t => t.id === VT.sel);
  if (ev.key === ']' || ev.key === '[') { ev.preventDefault(); const t = L[(i + (ev.key === ']' ? 1 : -1) + L.length) % L.length]; VT.sel = t.id; vtCentraEm(t); vtPainel(); vtHint(`${t.nome} selecionado. Setas movem; Enter abre o painel.`); setTimeout(() => vtHint(''), 1800); }
  else if (ev.key === 'Enter' && VT.sel) { const s = $('#vt-side'); if (s) { s.classList.add('on'); const b = s.querySelector('button, input'); if (b) b.focus(); } }
  else if ((ev.key === 'c' || ev.key === 'C') && VT.sel) { const t = L.find(x => x.id === VT.sel); if (t) vtCentraEm(t); }
  else if (ev.key === 'Delete' && VT.sel && vtGM()) A['vt-tokdel'](); });

/* ---------- rodada 5: objetos, som, notas do mestre, exportar/importar, painel estável ---------- */
A['vt-prop+'] = () => { const u = (($('#vt-propu') || {}).value || '').trim(); if (!/^https:\/\//.test(u)) { toast('Use um endereço de imagem que comece com https://'); return; } $('#vt-propu').value = ''; const g = VT.st.grid.size || 70, cv = VT.cv, W = cv ? cv.width / (devicePixelRatio || 1) : 600, H = cv ? cv.height / (devicePixelRatio || 1) : 400;
  const im = new Image(); im.onload = () => { const k = Math.min(1, (g * 3) / Math.max(im.naturalWidth, im.naturalHeight)); const o = { id: uid(), url: u, x: Math.round(VT.view.x + W / 2 / VT.view.z), y: Math.round(VT.view.y + H / 2 / VT.view.z), w: Math.round(im.naturalWidth * k), h: Math.round(im.naturalHeight * k), rot: 0 }; VT.propSel = o.id; vtOp({ t: 'prop+', o }); }; im.onerror = () => toast('Não consegui abrir essa imagem.'); im.src = u; };
A['vt-prop-'] = () => { if (!VT.propSel) return; vtOp({ t: 'prop-', id: VT.propSel }); VT.propSel = null; };
A['vt-propset'] = el => { const o = (VT.st.props || []).find(x => x.id === VT.propSel); if (!o) return; const k = el.dataset.k, v = +el.value || 0; const set = { [k]: v }; if (k === 'w' && ($('#vt-proplock') || {}).checked && o.w) set.h = Math.round(o.h * v / o.w); vtOp({ t: 'prop~', id: o.id, set }); };
/* som ambiente: cada um ouve no próprio aparelho, com volume próprio */
VT.audio = null;
function vtSom() { const st = VT.st, url = st && st.som && st.som.url || ''; if (!VT.audio) { VT.audio = new Audio(); VT.audio.loop = true; }
  const a = VT.audio; let vol = 0.5; try { vol = +(localStorage.getItem('fm:vttvol') ?? 0.5); } catch (e) { fmLog('vtt.js:455', e); } a.volume = Math.max(0, Math.min(1, vol));
  if (!url || !$('#vt')) { if (!a.paused) a.pause(); return; } if (a.dataset.u !== url) { a.dataset.u = url; a.src = url; } if (a.paused && !VT.mudo) a.play().then(() => { VT.somBloq = false; }).catch(() => { VT.somBloq = true; }); }
A['vt-somset'] = () => { const u = (($('#vt-somu') || {}).value || '').trim(); if (u && !/^https:\/\//.test(u)) { toast('Use um endereço de áudio que comece com https://'); return; } vtOp({ t: 'cfg', set: { som: { url: u } } }); };
A['vt-somtoca'] = () => { VT.mudo = !VT.mudo; if (VT.mudo && VT.audio) VT.audio.pause(); else { VT.somBloq = false; vtSom(); } vtPainel(); };
document.addEventListener('input', ev => { if (ev.target.id === 'vt-vol') { try { localStorage.setItem('fm:vttvol', ev.target.value); } catch (e) { fmLog('vtt.js:459', e); } if (VT.audio) VT.audio.volume = +ev.target.value; } });
window.addEventListener('hashchange', () => { if (!/^#(vtt|mapa)-/.test(location.hash) && VT.audio) VT.audio.pause(); });
/* notas do mestre: ficam só no aparelho do mestre, fora do mapa ao vivo */
const vtNotaK = () => 'fm:vtnota:' + (VT.id || VT.sid) + ':' + ((VT.st && VT.st.cenaId) || 'c0');
document.addEventListener('input', ev => { if (ev.target.id === 'vt-nota') { try { localStorage.setItem(vtNotaK(), ev.target.value); } catch (e) { fmLog('vtt.js:463', e); } } });
/* exportar e importar */
A['vt-export'] = () => { const st = JSON.parse(JSON.stringify(VT.st)); delete st._owner; delete st.vtt; st.kind = 'mapa'; const b = new Blob([JSON.stringify({ formato: 'fm-onigiri-mapa', versao: 1, mapa: st })], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (st.nome || 'mapa').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '.mapa.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
A['file:vt-import'] = async files => { if (files[0].size > 25 * 1048576) { toast('Arquivo grande demais (máximo 25 MB).'); return; } try { const d = JSON.parse(await files[0].text()); const m = d && d.formato === 'fm-onigiri-mapa' ? d.mapa : d; if (!m || typeof m !== 'object' || !Array.isArray(m.tokens) || !m.grid || typeof m.grid !== 'object') throw new Error('formato'); delete m.__proto__; delete m.constructor; delete m.share; delete m.sh; m.tokens = m.tokens.filter(t => t && typeof t === 'object'); m.tokens.forEach(t => { if (!safeId(t.id)) t.id = uid(); }); limpaNums(m); const e = Object.assign(vtNovo(), m, { id: uid(), kind: 'mapa', updated: Date.now() }); delete e.vtt; delete e._owner; save(e); toast('Mapa importado'); go('mapa-' + e.id, e.id); }
  catch (x) { toast('Este arquivo não é um mapa exportado pelo site.'); } };
/* F9: o botão Importar mapa já vem no V.mapas */
/* painel: ferramentas novas + manter o que está sendo digitado quando o mapa muda */
fmExt.envolve('vtPainel', 'vtt:painelV5', _painelV5 => function () { const s = $('#vt-side'); const keep = {}; let foco = null, sel = null; if (s) { s.querySelectorAll('input[id],select[id],textarea[id]').forEach(i => { if (i.type !== 'checkbox' && i.type !== 'file') keep[i.id] = i.value; }); const a = document.activeElement; if (a && s.contains(a) && a.id) { foco = a.id; try { sel = [a.selectionStart, a.selectionEnd]; } catch (e) { fmLog('vtt.js:470', e); } } }
  _painelV5(); const st = VT.st; if (!s || !st) return; const gm = vtGM();
  let h = '';
  if (VT.tool === 'objeto' && gm) { const o = (st.props || []).find(x => x.id === VT.propSel);
    h += `<section class="vt-card"><h4>Objetos</h4><p class="muted sm">Imagens soltas no mapa, como portas, móveis e marcas. Toque num objeto para escolher e arraste para mover.</p><div class="vt-row"><input id="vt-propu" placeholder="https://…/porta.png" aria-label="Endereço da imagem do objeto"><button class="btn sm" data-act="vt-prop+">Pôr</button></div>
      ${o ? `<div class="vt-g"><label class="fld"><span>Largura</span><input type="number" min="10" data-vt="propset" data-k="w" value="${o.w}"></label><label class="fld"><span>Altura</span><input type="number" min="10" data-vt="propset" data-k="h" value="${o.h}"></label><label class="fld"><span>Giro (graus)</span><input type="number" step="15" data-vt="propset" data-k="rot" value="${o.rot || 0}"></label><label class="vt-chk"><input type="checkbox" id="vt-proplock" checked> Manter proporção</label></div><button class="btn sm ghost danger" data-act="vt-prop-">Tirar objeto</button>` : ''}</section>`; }
  const somU = st.som && st.som.url; let vol = 0.5; try { vol = +(localStorage.getItem('fm:vttvol') ?? 0.5); } catch (e) { fmLog('vtt.js:476', e); }
  if (somU || gm) h += `<section class="vt-card"><h4>Som ambiente</h4>${gm ? `<div class="vt-row"><input id="vt-somu" value="${esc(somU || '')}" placeholder="https://…/chuva.mp3" aria-label="Endereço do áudio da cena"><button class="btn sm ghost" data-act="vt-somset">Usar</button></div>` : ''}
    ${somU ? `<div class="vt-row"><button class="btn sm ghost" data-act="vt-somtoca">${VT.mudo || VT.somBloq ? 'Tocar' : 'Silenciar'}</button><input id="vt-vol" type="range" min="0" max="1" step="0.05" value="${vol}" aria-label="Volume só neste aparelho"></div>${VT.somBloq ? '<p class="muted sm">O navegador pediu um toque antes de tocar o som.</p>' : ''}` : '<p class="muted sm">Cada pessoa ouve no próprio aparelho e escolhe o volume.</p>'}</section>`;
  if (gm) { let nota = ''; try { nota = localStorage.getItem(vtNotaK()) || ''; } catch (e) { fmLog('vtt.js:479', e); } h += `<details class="vt-card vt-det" ${nota ? 'open' : ''}><summary>Notas do mestre</summary><p class="muted sm">Ficam só neste aparelho e não vão para o mapa ao vivo.</p><textarea id="vt-nota" rows="4" class="vt-nota" aria-label="Notas do mestre desta cena">${esc(nota)}</textarea></details>`; }
  if (h) { const log = s.querySelector('.vt-log'); log ? log.insertAdjacentHTML('beforebegin', h) : s.insertAdjacentHTML('beforeend', h); }
  const mapa = [...s.querySelectorAll('details.vt-det')].find(d => /Mapa/.test((d.querySelector('summary') || {}).textContent || '')); if (gm && mapa) mapa.insertAdjacentHTML('beforeend', '<div class="vt-row wrap"><button class="btn sm ghost" data-act="vt-export">Baixar cópia do mapa</button></div>');
  Object.entries(keep).forEach(([id, v]) => { const i = s.querySelector('#' + CSS.escape(id)); if (i && i.id !== 'vt-nota' && i.value !== v && i.type !== 'range') i.value = v; });
  if (foco) { const i = s.querySelector('#' + CSS.escape(foco)); if (i) { i.focus(); try { if (sel) i.setSelectionRange(sel[0], sel[1]); } catch (e) { fmLog('vtt.js:483', e); } } }
  vtSom(); });

/* ---------- rodada 6: ajuda, presença, ficha do jogador por link ---------- */
fmExt.envolve('vtOp', 'vtt:opV6', _opV6 => function (op) { if (op.t === 'eu') { const u = VT.undo.slice(); _opV6(op); VT.undo = u; return; } return _opV6(op); });
function vtPresenca() { if (!VT.sid || !VT.st || document.hidden) return; vtOp({ t: 'eu', p: { id: VT_ME, n: vtNome(), gm: vtGM(), t: Date.now() } }); }
setInterval(() => { if ($('#vt') && VT.sid) vtPresenca(); }, 90000);
fmExt.depois('vtMonta', 'vtt:montaV6', function () { if (VT.sid) setTimeout(vtPresenca, 2500); });
A['vt-ajuda'] = () => modal(`<h3>Como usar o mapa</h3><div class="vt-ajuda">
  <h4>Ferramentas</h4><ul><li><b>Mover</b>: arraste tokens; arraste o fundo para mover a vista; roda do mouse ou dois dedos para zoom.</li><li><b>Régua</b>: arraste para medir; cada quadrado vale 1,5 m.</li><li><b>Área</b>: esfera, cone, linha e quadrado em metros (LR p.202), com TR em grupo.</li><li><b>Desenhar</b>: traço livre com cores.</li><li><b>Névoa, Paredes e Objetos</b>: só o mestre.</li></ul>
  <h4>Atalhos</h4><ul><li><kbd>Tab</kbd> chega ao mapa · <kbd>[</kbd> <kbd>]</kbd> trocam de token · setas movem · <kbd>Enter</kbd> abre o painel · <kbd>C</kbd> centraliza</li><li><kbd>Alt</kbd>+clique ou toque longo: sinal para todos</li><li><kbd>Ctrl</kbd>+<kbd>Z</kbd>: desfazer (mestre) · <kbd>Delete</kbd>: tirar token (mestre) · <kbd>?</kbd>: esta ajuda</li></ul>
  <h4>Combate</h4><ul><li>Escolha um token, toque num ataque e depois no alvo: o site rola contra a Defesa e aplica o dano menos a RD.</li><li>Efeitos com rodadas somem sozinhos quando a rodada avança.</li></ul>
  <h4>Mesa ao vivo</h4><ul><li>O mestre usa Abrir para a mesa e manda o link. Os jogadores entram sem conta e trazem a ficha deles por um link de compartilhamento.</li></ul></div>`);
document.addEventListener('keydown', ev => { if (ev.key === '?' && $('#vt') && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { ev.preventDefault(); A['vt-ajuda'](); } });
/* jogador traz a própria ficha por link de compartilhamento */
A['vt-minha'] = () => modal(`<h3>Trazer minha ficha</h3><p class="muted sm">Na sua ficha, use Compartilhar e copie o link. O token entra como seu: só você e o mestre movem.</p><form data-form="vt-minha" class="stack"><label class="fld"><span>Link da ficha</span><input name="l" required placeholder="https://…#ver-…"></label><button class="btn">Trazer</button></form>`);
A['form:vt-minha'] = async (f, d) => { const l = String(d.get('l') || '').trim(), sid = (l.match(/#ver-([\w-]+)/) || [, l])[1]; const fs = await SH.ready(); if (!fs) { toast('Sem conexão com o servidor.'); return; }
  try { const sn = await fs.collection('shared').doc(sid).get(); if (!sn.exists) { toast('Esse link não existe mais.'); return; } const x = sn.data(), e = JSON.parse(x.json); if (!['char', 'threat', 'summon'].includes(e.kind)) { toast('Esse link não é de uma ficha.'); return; }
    e.id = 'sh-' + sid; const t = vtLivre(vtTokDe(e)); t.ref = ''; t.dono = VT_ME; t.fonte = sid; t.aliado = e.kind !== 'threat'; closeModal(); VT.sel = t.id; vtOp({ t: 'tok+', tok: t }); toast(`${t.nome} entrou no mapa`); }
  catch (err) { toast(err.code === 'permission-denied' ? 'Essa ficha é privada. Mude a visibilidade para quem tem o link.' : 'Não foi possível trazer a ficha.'); } };
/* F9: o botão de ajuda (?) já vem no vtShell */
fmExt.depois('vtPainel', 'vtt:painelV6', function () { const s = $('#vt-side'), st = VT.st; if (!s || !st) return;
  const card = s.querySelector('[data-act=vt-add]'); if (card && VT.sid && !vtGM()) card.insertAdjacentHTML('afterend', '<button class="btn sm ghost" data-act="vt-minha">Trazer minha ficha</button>');
  if (VT.sid) { const P = Object.values(st.presenca || {}).filter(p => Date.now() - p.t < 240000).sort((a, b) => (b.gm - a.gm) || a.n.localeCompare(b.n));
    const log = s.querySelector('.vt-log'); const h = `<section class="vt-card"><h4>Na mesa agora</h4>${P.length ? `<ul class="vt-pres">${P.map(p => `<li><span class="vt-dot" aria-hidden="true"></span>${esc(p.n)}${p.gm ? ' <i>mestre</i>' : ''}${p.id === VT_ME ? ' <i>você</i>' : ''}</li>`).join('')}</ul>` : '<p class="muted sm">Ninguém ainda.</p>'}</section>`;
    log ? log.insertAdjacentHTML('beforebegin', h) : s.insertAdjacentHTML('beforeend', h); } });

/* ---------- rodada 7: modelo de itens, seleção e transformação ---------- */
VT.multi = new Set(); VT.redo = []; VT.txtSel = null; VT.clip = null;
/* garante os campos de item em mapas antigos: ordem (z), trava, giro, textos */
function vtNorm(st) { if (!st || st._n7) return st; st.textos = st.textos || []; st.props = st.props || [];
  [st.tokens || [], st.props, st.textos].forEach(L => L.forEach((o, i) => { if (o.z == null) o.z = i; if (o.trava == null) o.trava = false; if (o.rot == null) o.rot = 0; }));
  Object.defineProperty(st, '_n7', { value: true, enumerable: false, configurable: true }); return st; }
const vtOrd = L => [...(L || [])].sort((a, b) => (a.z || 0) - (b.z || 0));
const vtAcha = id => VT.st.tokens.find(x => x.id === id) || (VT.st.props || []).find(x => x.id === id) || (VT.st.textos || []).find(x => x.id === id);
const vtGrupo = () => [...VT.multi, VT.sel].filter((v, i, a) => v && a.indexOf(v) === i).map(vtAcha).filter(Boolean);
/* anexos: objetos e textos presos a um token andam com ele */
function vtArrasta(st, id, dx, dy) { if (!dx && !dy) return; [...(st.props || []), ...(st.textos || [])].forEach(o => { if (o.preso === id) { o.x += dx; o.y += dy; } }); }
/* a cada snapshot, o estado novo passa pela normalização */
const _apV7 = vtAplica;
/* desfazer e refazer */
const _undoV7 = A['vt-undo'];
A['vt-undo'] = () => { if (!vtGM() || !VT.undo.length) return _undoV7(); VT.redo.push(vtFoto()); if (VT.redo.length > 20) VT.redo.shift(); _undoV7(); };
A['vt-redo'] = () => { if (!vtGM()) return; const f = VT.redo.pop(); if (!f) { toast('Nada para refazer.'); return; } VT.undo.push(vtFoto()); const op = { t: 'restaura', st: f, _who: vtNome() }; vtAplica(VT.st, JSON.parse(JSON.stringify(op))); vtDesenha(); vtPainel();
  if (VT.sid && !(typeof vs2Ativo === 'function' && vs2Ativo())) { const fs = SH.fs(), ref = fs && fs.collection('shared').doc(VT.sid); if (ref) fs.runTransaction(async tx => { const sn = await tx.get(ref); const st = JSON.parse(sn.data().json); vtAplica(st, op); tx.update(ref, { json: JSON.stringify(st), updated: Date.now() }); }).catch(() => toast('Não foi possível refazer ao vivo.')); }
  else { const e = ent(VT.id); if (e) { Object.assign(e, VT.st); save(e); } } };
fmExt.antes('vtOp', 'vtt:opV7', function (op) { if (vtGM() && !['log', 'restaura', 'ping', 'eu'].includes(op.t)) VT.redo = []; });
/* copiar e colar */
A['vt-copia'] = () => { const G = vtGrupo(); if (!G.length) { toast('Escolha o que copiar.'); return; } VT.clip = JSON.parse(JSON.stringify(G.map(o => ({ k: VT.st.tokens.includes(o) ? 'tok' : (VT.st.props || []).includes(o) ? 'prop' : 'txt', o })))); toast(`${G.length} item(ns) copiado(s)`); };
A['vt-cola'] = () => { if (!VT.clip || !VT.clip.length) { toast('Nada copiado.'); return; } const g = VT.st.grid.size || 70, novo = { tok: [], prop: [], txt: [] }; VT.multi.clear();
  VT.clip.forEach(({ k, o }) => { const n = JSON.parse(JSON.stringify(o)); n.id = uid(); n.x += g; n.y += g; n.z = 9999 + Math.random(); if (k === 'tok') { n.dono = vtGM() ? n.dono : VT_ME; } novo[k].push(n); VT.multi.add(n.id); });
  if (!vtGM()) { novo.prop = []; novo.txt = []; } vtOp({ t: 'cola', ...novo }); VT.sel = [...VT.multi][0] || null; vtPainel(); };
A['vt-apaga'] = () => { const ids = vtGrupo().map(o => o.id); if (!ids.length || !vtGM()) return; vtOp({ t: 'del', ids }); VT.multi.clear(); VT.sel = null; VT.propSel = null; VT.txtSel = null; vtPainel(); };
A['vt-trava'] = () => { const G = vtGrupo(); if (!G.length || !vtGM()) return; const v = !G.every(o => o.trava); G.forEach(o => { const k = VT.st.tokens.includes(o) ? 'tok~' : (VT.st.props || []).includes(o) ? 'prop~' : 'txt~'; vtOp({ t: k, id: o.id, set: { trava: v } }); }); toast(v ? 'Travado' : 'Destravado'); };
A['vt-z'] = el => { const G = vtGrupo(); G.forEach(o => vtOp({ t: 'z', id: o.id, d: +el.dataset.d, k: VT.st.tokens.includes(o) ? 'tok' : (VT.st.props || []).includes(o) ? 'prop' : 'txt' })); };
A['vt-gira'] = el => { const G = vtGrupo(); G.forEach(o => { const k = VT.st.tokens.includes(o) ? 'tok~' : (VT.st.props || []).includes(o) ? 'prop~' : 'txt~'; vtOp({ t: k, id: o.id, set: { rot: ((o.rot || 0) + +el.dataset.d + 360) % 360 } }); }); };
A['vt-escala'] = el => { const G = vtGrupo(), f = +el.dataset.f; G.forEach(o => { if (VT.st.tokens.includes(o)) vtOp({ t: 'tok~', id: o.id, set: { tam: Math.max(1, Math.min(6, (o.tam || 1) + (f > 1 ? 1 : -1))) } }); else if ((VT.st.props || []).includes(o)) vtOp({ t: 'prop~', id: o.id, set: { w: Math.max(10, Math.round(o.w * f)), h: Math.max(10, Math.round(o.h * f)) } }); else vtOp({ t: 'txt~', id: o.id, set: { tam: Math.max(10, Math.round((o.tam || 22) * f)) } }); }); };
A['vt-prende'] = () => { const t = VT.sel && VT.st.tokens.find(x => x.id === VT.sel), outros = [...VT.multi].filter(id => id !== VT.sel); if (!t || !outros.length) { toast('Selecione o token e, com Shift, os objetos ou textos que vão junto.'); return; }
  outros.forEach(id => { if ((VT.st.props || []).some(o => o.id === id)) vtOp({ t: 'prop~', id, set: { preso: t.id } }); else if (VT.st.textos.some(o => o.id === id)) vtOp({ t: 'txt~', id, set: { preso: t.id } }); }); toast(`Preso a ${t.nome}`); };
/* texto */
A['vt-txt+'] = () => { const txt = (($('#vt-txtv') || {}).value || '').trim(); if (!txt) { toast('Escreva o texto.'); return; } $('#vt-txtv').value = ''; const cv = VT.cv, W = cv.width / (devicePixelRatio || 1), H = cv.height / (devicePixelRatio || 1);
  const o = { id: uid(), txt, x: Math.round(VT.view.x + W / 2 / VT.view.z), y: Math.round(VT.view.y + H / 2 / VT.view.z), tam: 24, cor: VT.cor === '#e11d48' ? '#ffffff' : VT.cor, rot: 0, z: 9999, trava: false, oculto: !!($('#vt-txto') || {}).checked }; VT.txtSel = o.id; vtOp({ t: 'txt+', o }); };
A['vt-txt-'] = () => { if (VT.txtSel) { vtOp({ t: 'txt-', id: VT.txtSel }); VT.txtSel = null; } };
/* ferramenta Texto: tocar num texto escolhe e arrasta */
document.addEventListener('pointerdown', ev => { if (ev.target.id !== 'vt-cv' || VT.tool !== 'texto' || !VT.st || !vtGM()) return; const r = ev.target.getBoundingClientRect(), [wx, wy] = vtMundo(ev.clientX - r.left, ev.clientY - r.top), c = VT.cx;
  const o = vtOrd(VT.st.textos).reverse().find(o => { const b = vtTxtCaixa(c, o); return Math.abs(wx - o.x) <= b.w / 2 + 6 && Math.abs(wy - o.y) <= b.h / 2 + 6; });
  VT.txtSel = o ? o.id : null; if (o && !o.trava) { ev.stopImmediatePropagation(); const dx = o.x - wx, dy = o.y - wy, x0 = o.x, y0 = o.y; const mv = e => { const [a, b] = vtMundo(e.clientX - r.left, e.clientY - r.top); o.x = a + dx; o.y = b + dy; vtDesenha(); }, up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); if (Math.abs(o.x - x0) > 1 || Math.abs(o.y - y0) > 1) vtOp({ t: 'txt~', id: o.id, set: { x: Math.round(o.x), y: Math.round(o.y) } }); }; document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); }
  vtPainel(); vtDesenha(); }, true);
/* ferramenta e painel */
/* F9: a ferramenta Texto e o botão Refazer já vêm no vtShell */
const _toolV7 = A['vt-tool']; A['vt-tool'] = el => { if (el.dataset.t === 'texto' && !vtGM()) { toast('Só o mestre põe texto no mapa.'); return; } _toolV7(el); };
fmExt.depois('vtPainel', 'vtt:painelV7', function () { const s = $('#vt-side'), st = VT.st; if (!s || !st) return; const gm = vtGM(); const rb = $('.vt-redo'); if (rb) rb.hidden = !gm; let h = '';
  const G = vtGrupo();
  if (gm && G.length) h += `<section class="vt-card"><h4>${G.length > 1 ? `${G.length} itens selecionados` : 'Transformar'}</h4><div class="vt-row wrap">
    <button class="btn sm ghost" data-act="vt-gira" data-d="-15" aria-label="Girar 15° para a esquerda"><span aria-hidden="true">⟲</span> 15°</button><button class="btn sm ghost" data-act="vt-gira" data-d="15" aria-label="Girar 15° para a direita"><span aria-hidden="true">⟳</span> 15°</button>
    <button class="btn sm ghost" data-act="vt-escala" data-f="0.8" aria-label="Diminuir">−</button><button class="btn sm ghost" data-act="vt-escala" data-f="1.25" aria-label="Aumentar">+</button>
    <button class="btn sm ghost" data-act="vt-z" data-d="1">Para frente</button><button class="btn sm ghost" data-act="vt-z" data-d="-1">Para trás</button>
    <button class="btn sm ghost" data-act="vt-trava">${G.every(o => o.trava) ? 'Destravar' : 'Travar'}</button><button class="btn sm ghost" data-act="vt-copia">Copiar</button><button class="btn sm ghost" data-act="vt-cola">Colar</button>
    ${G.length > 1 && VT.sel && st.tokens.some(t => t.id === VT.sel) ? '<button class="btn sm ghost" data-act="vt-prende">Prender ao token</button>' : ''}<button class="btn sm ghost danger" data-act="vt-apaga">Apagar</button></div>
    <p class="muted sm">Shift+toque soma itens; Shift+arrastar no vazio seleciona por área. Ctrl+C, Ctrl+V, Ctrl+Z e Ctrl+Y também funcionam.</p></section>`;
  if (VT.tool === 'texto' && gm) { const o = st.textos.find(x => x.id === VT.txtSel);
    h += `<section class="vt-card"><h4>Texto</h4><div class="vt-row"><input id="vt-txtv" placeholder="Ex.: Sala do Trono" aria-label="Texto para pôr no mapa"><button class="btn sm" data-act="vt-txt+">Pôr</button></div><label class="vt-chk"><input type="checkbox" id="vt-txto"> Só o mestre vê</label>
      ${o ? `<div class="vt-g"><label class="fld"><span>Texto</span><input data-vt="txtset" data-k="txt" value="${esc(o.txt)}"></label><label class="fld"><span>Tamanho</span><input type="number" min="10" max="200" data-vt="txtset" data-k="tam" value="${o.tam || 22}"></label><label class="fld"><span>Cor</span><input type="color" data-vt="txtset" data-k="cor" value="${esc(o.cor || '#ffffff')}"></label><label class="vt-chk"><input type="checkbox" data-vt="txtset" data-k="oculto" ${o.oculto ? 'checked' : ''}> Só o mestre vê</label></div><button class="btn sm ghost danger" data-act="vt-txt-">Apagar texto</button>` : '<p class="muted sm">Toque num texto para mudar ou arrastar.</p>'}</section>`; }
  if (h) s.querySelector('.vt-alca') ? s.querySelector('.vt-alca').insertAdjacentHTML('afterend', h) : s.insertAdjacentHTML('afterbegin', h); });
A['vt-txtset'] = el => { if (!VT.txtSel) return; const k = el.dataset.k, v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? +el.value : el.value; vtOp({ t: 'txt~', id: VT.txtSel, set: { [k]: v } }); };
document.addEventListener('keydown', ev => { if (!$('#vt') || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return; const k = ev.key.toLowerCase(), mod = ev.ctrlKey || ev.metaKey;
  if (mod && (k === 'y' || (k === 'z' && ev.shiftKey))) { ev.preventDefault(); ev.stopImmediatePropagation(); A['vt-redo'](); }
  else if (mod && k === 'c' && vtGrupo().length) { ev.preventDefault(); A['vt-copia'](); }
  else if (mod && k === 'v' && VT.clip) { ev.preventDefault(); A['vt-cola'](); }
  else if (k === 'escape' && (VT.multi.size || VT.sel)) { VT.multi.clear(); VT.sel = null; VT.txtSel = null; vtPainel(); vtDesenha(); } }, true);

/* ---------- rodada 8: névoa por formas, névoa dinâmica, portas, grade hexagonal, medidas, rastro ---------- */
VT.fogForma = 'ret'; VT.fogPrev = null; VT.portaModo = false;
const S3 = Math.sqrt(3);
/* grade e distância */
function vtHex(st) { const g = st.grid.size || 70, s = g / S3, v = st.grid.tipo === 'hexV';
  return { s, v, ax: (x, y) => v ? [(S3 / 3 * x - y / 3) / s, (2 / 3 * y) / s] : [(2 / 3 * x) / s, (-x / 3 + S3 / 3 * y) / s],
    px: (q, r) => v ? [s * (S3 * q + S3 / 2 * r), s * 1.5 * r] : [s * 1.5 * q, s * (S3 / 2 * q + S3 * r)],
    arred: (q, r) => { let x = q, z = r, y = -x - z, rx = Math.round(x), ry = Math.round(y), rz = Math.round(z); const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z); if (dx > dy && dx > dz) rx = -ry - rz; else if (dy <= dz) rz = -rx - ry; return [rx, rz]; } }; }
function vtEncaixa(st, x, y, tam) { const g = st.grid.size || 70; if (st.grid.encaixe === false) return [Math.round(x), Math.round(y)]; if (st.grid.tipo && st.grid.tipo !== 'quad') { const H = vtHex(st), [q, r] = H.arred(...H.ax(x, y)); return H.px(q, r).map(Math.round); } const off = (tam % 2) ? g / 2 : 0; return [Math.round((x - off) / g) * g + off, Math.round((y - off) / g) * g + off]; }
function vtMede(st, x0, y0, x1, y1) { const g = st.grid.size || 70;
  if (st.grid.tipo && st.grid.tipo !== 'quad') { const H = vtHex(st), [a, b] = H.arred(...H.ax(x0, y0)), [c, d] = H.arred(...H.ax(x1, y1)), q = (Math.abs(a - c) + Math.abs(b - d) + Math.abs(a + b - c - d)) / 2; return { q, m: q * vtEsc(st) }; }
  const dx = Math.round(Math.abs(x1 - x0) / g), dy = Math.round(Math.abs(y1 - y0) / g), md = st.grid.medida || 'cheb';
  const q = md === 'manh' ? dx + dy : md === 'alt' ? Math.max(dx, dy) + Math.floor(Math.min(dx, dy) / 2) : md === 'eucl' ? Math.round(Math.hypot(x1 - x0, y1 - y0) / g * 10) / 10 : Math.max(dx, dy);
  return { q, m: Math.round(q * vtEsc(st) * 10) / 10 }; }
function vtGradeHex(c, st, bw, bh, z) { const H = vtHex(st), s = H.s; c.strokeStyle = st.grid.cor || '#fff'; c.globalAlpha = st.grid.alpha ?? 0.18; c.lineWidth = (st.grid.largura || 1) / z; c.beginPath(); const ang = H.v ? 30 : 0;
  const [A1, B1] = H.v ? [Math.ceil(bh / (1.5 * s)) + 2, Math.ceil(bw / (S3 * s)) + 2] : [Math.ceil(bw / (1.5 * s)) + 2, Math.ceil(bh / (S3 * s)) + 2];
  for (let a = -2; a <= A1; a++) for (let b = -Math.ceil(a / 2) - 2; b <= B1 - Math.floor(a / 2); b++) { const [cx, cy] = H.v ? H.px(b, a) : H.px(a, b); if (cx < -s * 2 || cy < -s * 2 || cx > bw + s * 2 || cy > bh + s * 2) continue;
    for (let i = 0; i <= 6; i++) { const an = (60 * i + ang) * Math.PI / 180, x = cx + s * Math.cos(an), y = cy + s * Math.sin(an); i ? c.lineTo(x, y) : c.moveTo(x, y); } }
  c.stroke(); c.globalAlpha = 1; }
/* paredes e portas: luz e visão passam por porta aberta */
let vtParedes = st => (st.paredes || []).filter(w => !(w.porta && w.aberta));
/* névoa: formas */
function vtFogForma(oc, r, z) { if (r.f === 'circ') { const [sx, sy] = vtTela(r.x, r.y); oc.beginPath(); oc.arc(sx, sy, r.raio * z, 0, Math.PI * 2); oc.fill(); }
  else if (r.f === 'poli' && r.p && r.p.length >= 6) { oc.beginPath(); for (let i = 0; i < r.p.length; i += 2) { const [sx, sy] = vtTela(r.p[i], r.p[i + 1]); i ? oc.lineTo(sx, sy) : oc.moveTo(sx, sy); } oc.closePath(); oc.fill(); }
  else if (r.f === 'pincel' && r.p && r.p.length >= 2) { oc.lineCap = oc.lineJoin = 'round'; oc.lineWidth = (r.w || 70) * z; oc.beginPath(); for (let i = 0; i < r.p.length; i += 2) { const [sx, sy] = vtTela(r.p[i], r.p[i + 1]); i ? oc.lineTo(sx, sy) : oc.moveTo(sx, sy); } if (r.p.length === 2) { const [sx, sy] = vtTela(r.p[0], r.p[1]); oc.lineTo(sx + 0.1, sy); } oc.stroke(); }
  else { const [sx, sy] = vtTela(r.x, r.y); oc.fillRect(sx, sy, r.w * z, r.h * z); } }
/* névoa dinâmica: o que os tokens dos jogadores veem fica revelado */
function vtExplora(st, t) { if (!st.nevoa || !st.nevoa.on || !st.nevoa.din || !(t.aliado || t.dono)) return; const g = st.grid.size || 70, R = (+t.visao || +t.luz || 9) / vtEsc() * g, pol = vtVisaoTok(t, R, vtParedes(st));
  st.nevoa.ops.push(pol ? { ex: 1, m: 'r', f: 'poli', p: pol.filter((_, i) => i % 2 === 0).flat().map(Math.round) } : { ex: 1, m: 'r', f: 'circ', x: Math.round(t.x), y: Math.round(t.y), raio: Math.round(R) }); if (st.nevoa.ops.length > 400) st.nevoa.ops.shift(); }
/* rastro do turno */
function vtRastro(st, t, x, y) { const c = st.ini && st.ini.on && st.ini.ordem[st.ini.turno]; if (!c || c.id !== t.id) return; t.rastro = t.rastro || [[Math.round(t.x), Math.round(t.y)]]; t.rastro.push([Math.round(x), Math.round(y)]); t.andou = Math.round(((t.andou || 0) + vtMede(st, t.x, t.y, x, y).m) * 10) / 10; }
/* desenho por cima: rastro, portas, prévia da névoa */
fmExt.depois('vtPinta', 'vtt:pintaV8', function () { const st = VT.st, c = VT.cx; if (!st || !c) return; const z = VT.view.z, g = st.grid.size || 70;
  const cur = st.ini && st.ini.on && st.ini.ordem[st.ini.turno], t = cur && st.tokens.find(x => x.id === cur.id);
  if (t && t.rastro && t.rastro.length > 1 && vtVisivel(t)) { c.save(); c.strokeStyle = '#facc15'; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); t.rastro.forEach(([x, y], i) => { const [sx, sy] = vtTela(x, y); i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); }); c.stroke(); c.setLineDash([]);
    const desl = t.r && t.r.desl, txt = `${fmtN(t.andou || 0)} m${desl ? ` de ${fmtN(desl)} m` : ''}`, [sx, sy] = vtTela(t.x, t.y); c.font = '700 13px system-ui,sans-serif'; const tw = c.measureText(txt).width; c.fillStyle = desl && t.andou > desl ? 'rgba(127,29,29,.9)' : 'rgba(0,0,0,.75)'; c.fillRect(sx - tw / 2 - 6, sy - (t.tam || 1) * g / 2 * z - 30, tw + 12, 20); c.fillStyle = '#fde68a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, sx, sy - (t.tam || 1) * g / 2 * z - 20); c.restore(); }
  const meus = st.tokens.filter(x => x.dono === VT_ME || (store.user && x.dono === store.user.id));
  (st.paredes || []).filter(w => w.porta).forEach(w => { const mx = (w.a[0] + w.a[2]) / 2, my = (w.a[1] + w.a[3]) / 2; if (!vtGM() && !meus.some(x => Math.hypot(x.x - mx, x.y - my) <= g * 3)) return;
    const [a, b] = vtTela(w.a[0], w.a[1]), [e, f] = vtTela(w.a[2], w.a[3]); c.save(); c.lineCap = 'round'; c.strokeStyle = w.aberta ? '#86efac' : '#b45309'; c.lineWidth = Math.max(4, 7 * Math.sqrt(z)); if (w.aberta) c.setLineDash([6, 8]); c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); c.restore(); });
  const p = VT.fogPrev; if (p) { c.save(); c.strokeStyle = VT.fogMode === 'r' ? '#38bdf8' : '#f472b6'; c.fillStyle = VT.fogMode === 'r' ? 'rgba(56,189,248,.15)' : 'rgba(244,114,182,.15)'; c.lineWidth = 2; c.setLineDash([6, 4]);
    if (p.f === 'circ') { const [sx, sy] = vtTela(p.x, p.y); c.beginPath(); c.arc(sx, sy, p.raio * z, 0, Math.PI * 2); c.fill(); c.stroke(); }
    else if (p.p && p.p.length >= 2) { c.beginPath(); for (let i = 0; i < p.p.length; i += 2) { const [sx, sy] = vtTela(p.p[i], p.p[i + 1]); i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); } if (p.f === 'pincel') { c.setLineDash([]); c.lineWidth = (p.w || g) * z; c.lineCap = c.lineJoin = 'round'; c.globalAlpha = 0.3; } else c.closePath(); c.stroke(); } c.restore(); } });
/* ponteiro: névoa por forma e portas (antes do tratamento padrão) */
document.addEventListener('pointerdown', ev => { const cv = ev.target; if (cv.id !== 'vt-cv' || !VT.st || ev.button > 0) return; const r = cv.getBoundingClientRect(), [wx, wy] = vtMundo(ev.clientX - r.left, ev.clientY - r.top), st = VT.st, g = st.grid.size || 70;
  /* porta */
  if (VT.tool === 'mover' || VT.tool === 'parede') { const w = (st.paredes || []).find(w => w.porta && vtDistSeg(wx, wy, w.a) < Math.max(10 / VT.view.z, g * 0.18)); if (w && (VT.tool === 'mover' || ev.altKey)) { const mx = (w.a[0] + w.a[2]) / 2, my = (w.a[1] + w.a[3]) / 2, perto = st.tokens.some(t => (t.dono === VT_ME || (store.user && t.dono === store.user.id)) && Math.hypot(t.x - mx, t.y - my) <= g * 2.5);
      if (vtGM() || perto) { ev.stopImmediatePropagation(); vtOp({ t: 'porta', id: w.id }); return; } } }
  if (VT.tool !== 'nevoa' || !vtGM() || VT.fogForma === 'ret') return; ev.stopImmediatePropagation();
  if (VT.fogForma === 'poli') { const P = VT.fogPrev && VT.fogPrev.f === 'poli' ? VT.fogPrev : (VT.fogPrev = { f: 'poli', p: [] }); if (P.p.length >= 6 && Math.hypot(P.p[0] - wx, P.p[1] - wy) < 14 / VT.view.z) { A['vt-polifecha'](); return; } P.p.push(Math.round(wx), Math.round(wy)); vtDesenha(); vtPainel(); return; }
  VT.fogPrev = VT.fogForma === 'circ' ? { f: 'circ', x: wx, y: wy, raio: 1 } : { f: 'pincel', p: [Math.round(wx), Math.round(wy)], w: g };
  const mv = e => { const [a, b] = vtMundo(e.clientX - r.left, e.clientY - r.top), P = VT.fogPrev; if (!P) return; if (P.f === 'circ') P.raio = Math.hypot(a - P.x, b - P.y); else { const lx = P.p[P.p.length - 2], ly = P.p[P.p.length - 1]; if (Math.hypot(a - lx, b - ly) > g / 6) P.p.push(Math.round(a), Math.round(b)); } vtDesenha(); };
  const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); const P = VT.fogPrev; VT.fogPrev = null; if (!P) return;
    if (P.f === 'circ' && P.raio > 4) vtOp({ t: 'fog', r: { m: VT.fogMode, f: 'circ', x: Math.round(P.x), y: Math.round(P.y), raio: Math.round(P.raio) } }); else if (P.f === 'pincel') vtOp({ t: 'fog', r: { m: VT.fogMode, f: 'pincel', p: P.p, w: P.w } }); vtDesenha(); };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); }, true);
A['vt-polifecha'] = () => { const P = VT.fogPrev; VT.fogPrev = null; if (P && P.f === 'poli' && P.p.length >= 6) vtOp({ t: 'fog', r: { m: VT.fogMode, f: 'poli', p: P.p } }); else toast('O polígono precisa de pelo menos 3 pontos.'); vtDesenha(); vtPainel(); };
A['vt-fogf'] = el => { VT.fogForma = el.dataset.f; VT.fogPrev = null; vtPainel(); vtDesenha(); };
A['vt-portam'] = () => { VT.portaModo = VT.portaModo === 'desenha' ? false : 'desenha'; vtPainel(); };
document.addEventListener('keydown', ev => { if (!$('#vt') || !VT.fogPrev || VT.fogPrev.f !== 'poli') return; if (ev.key === 'Enter') { ev.preventDefault(); A['vt-polifecha'](); } else if (ev.key === 'Escape') { VT.fogPrev = null; vtDesenha(); vtPainel(); } }, true);
/* paredes criadas no modo porta viram porta */
fmExt.antes('vtOp', 'vtt:opV8', function (op) { if (op.t === 'parede+' && VT.portaModo === 'desenha') op.w.porta = true; });
/* painel */
fmExt.depois('vtPainel', 'vtt:painelV8', function () { const s = $('#vt-side'), st = VT.st; if (!s || !st) return; const gm = vtGM();
  const cards = [...s.querySelectorAll('.vt-card')], fogC = cards.find(x => /^Névoa/.test((x.querySelector('h4') || {}).textContent || '')), parC = cards.find(x => /^Paredes/.test((x.querySelector('h4') || {}).textContent || ''));
  if (fogC && gm) fogC.insertAdjacentHTML('beforeend', `<h4>Forma</h4><div class="vt-row wrap">${[['ret', 'Retângulo'], ['circ', 'Círculo'], ['poli', 'Polígono'], ['pincel', 'Pincel']].map(([k, l]) => `<button class="chip ${VT.fogForma === k ? 'on' : ''}" data-act="vt-fogf" data-f="${k}">${l}</button>`).join('')}</div>
    ${VT.fogForma === 'poli' ? `<p class="muted sm">Toque para pôr os pontos. Toque no primeiro ponto, use Enter ou o botão para fechar.</p>${VT.fogPrev && VT.fogPrev.p && VT.fogPrev.p.length >= 6 ? '<button class="btn sm" data-act="vt-polifecha">Fechar polígono</button>' : ''}` : VT.fogForma === 'pincel' ? '<p class="muted sm">O pincel tem a largura de um quadrado.</p>' : ''}
    <label class="vt-chk"><input type="checkbox" data-vt="cfg" data-k="nevoa.din" ${st.nevoa.din ? 'checked' : ''}> Névoa dinâmica: o que os tokens dos jogadores veem fica revelado</label>`);
  if (parC && gm) parC.insertAdjacentHTML('beforeend', `<div class="vt-row wrap"><button class="chip ${VT.portaModo === 'desenha' ? 'on' : ''}" data-act="vt-portam">Desenhar porta</button></div><p class="muted sm">Com Mover, toque numa porta para abrir ou fechar (com Paredes, use Alt+toque). Jogadores abrem portas perto dos próprios tokens.</p>`);
  const mapa = [...s.querySelectorAll('details.vt-det')].find(d => /Mapa/.test((d.querySelector('summary') || {}).textContent || ''));
  if (gm && mapa) { const gr = mapa.querySelector('.grid2'); (gr || mapa).insertAdjacentHTML('beforeend', `<label class="fld"><span>Grade</span><select data-vt="cfg" data-k="grid.tipo">${[['quad', 'Quadrada'], ['hexV', 'Hexagonal (pontas em cima)'], ['hexH', 'Hexagonal (lados em cima)'], ['iso', 'Isométrica'], ['dim', 'Dimétrica (losangos 2:1)']].map(([k, l]) => `<option value="${k}" ${(st.grid.tipo || 'quad') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="fld"><span>Medir distância</span><select data-vt="cfg" data-k="grid.medida" ${/^hex/.test(st.grid.tipo || '') ? 'disabled' : ''}>${[['cheb', 'Cada quadrado conta 1'], ['alt', 'Diagonal alterna 1 e 2'], ['eucl', 'Linha reta'], ['manh', 'Só em cruz']].map(([k, l]) => `<option value="${k}" ${(st.grid.medida || 'cheb') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`); }
  const t = VT.sel && st.tokens.find(x => x.id === VT.sel), card = [...s.querySelectorAll('.vt-card')].find(c => c.querySelector('h3'));
  if (t && card && st.ini.on && t.andou) card.querySelector('h3').insertAdjacentHTML('afterend', `<p class="vt-st">Andou ${fmtN(t.andou)} m neste turno${t.r && t.r.desl ? ` de ${fmtN(t.r.desl)} m` : ''}</p>`); });

/* ---------- bloco A (análise a fundo): limite de movimento, cone, janelas, portas trancadas,
   inimigos fora de vista, vista do mestre e cronômetro de cena ---------- */
/* limite de movimento: Deslocamento da ficha; correr dobra; o mestre pode liberar o turno */
function vtLimite(t) { const d = t.r && +t.r.desl; if (!d) return 0; return d * (t.corrida ? 2 : 1); }
function vtPassouLimite(t, x0, y0) { const st = VT.st, c = st.ini && st.ini.on && st.ini.ordem[st.ini.turno]; if (!c || c.id !== t.id || t.semLimite || !st.limiteMov) return false; const L = vtLimite(t); if (!L) return false;
  const [nx, ny] = vtEncaixa(st, t.x, t.y, t.tam || 1), seria = (t.andou || 0) + vtMede(st, x0, y0, nx, ny).m;
  if (seria > L + 0.01) { toast(`Passa do Deslocamento: ${fmtN(seria)} m de ${fmtN(L)} m. ${t.corrida ? '' : 'Use Correr para dobrar, '}ou peça ao mestre para liberar.`); return true; } return false; }
A['vt-corre'] = () => { const t = VT.sel && VT.st.tokens.find(x => x.id === VT.sel); if (!t) return; vtOp({ t: 'tok~', id: t.id, set: { corrida: !t.corrida } }); vtOp({ t: 'log', txt: `${t.nome} ${t.corrida ? 'parou de correr' : 'corre: Deslocamento dobrado neste turno'}`, k: '' }); };
A['vt-libera'] = () => { const t = VT.sel && VT.st.tokens.find(x => x.id === VT.sel); if (!t || !vtGM()) return; vtOp({ t: 'tok~', id: t.id, set: { semLimite: !t.semLimite } }); };
/* cone de visão: gira com o token (rot); 0 = visão completa */
const _visaoA = vtVisao;
function vtVisaoTok(t, R, W) { const pol = _visaoA(t.x, t.y, R, W); const cone = +t.cone || 0; if (!cone || cone >= 360) return pol;
  const meio = ((t.rot || 0) - 90) * Math.PI / 180, ab = cone / 2 * Math.PI / 180, P = [[t.x, t.y]];
  for (let i = 0; i <= 48; i++) { const a = meio - ab + (2 * ab) * i / 48, dx = Math.cos(a), dy = Math.sin(a); let best = R; (W || []).forEach(w => { const d = vtRaio(t.x, t.y, dx, dy, w.a); if (d != null && d < best) best = d; }); P.push([t.x + dx * best, t.y + dy * best]); }
  return P; }
/* janelas deixam ver; portas trancadas só o mestre abre */
const _parA = vtParedes; vtParedes = st => _parA(st).filter(w => !w.janela);
/* jogador só vê inimigos que algum token dele (ou aliado com visão) enxerga, quando o mestre liga isso */
function vtAVista(t) { const st = VT.st; if (!st || !st.ocultaFora || t.aliado || t.dono === VT_ME || (store.user && t.dono === store.user.id)) return true;
  const g = st.grid.size || 70, obs = st.tokens.filter(o => (o.aliado || o.dono === VT_ME || (store.user && o.dono === store.user.id)) && !o.oculto); if (!obs.length) return true;
  const ctx = VT.hit || (VT.hit = document.createElement('canvas').getContext('2d'));
  return obs.some(o => { const R = (+o.visao || +o.luz || 9) / vtEsc() * g; if (Math.hypot(o.x - t.x, o.y - t.y) > R) return false; const pol = vtVisaoTok(o, R, vtParedes(st)); if (!pol) return true; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); pol.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); return ctx.isPointInPath(t.x, t.y); }); }
/* a visão desenhada e a névoa dinâmica passam a respeitar o cone */
/* porta trancada */
fmExt.envolve('vtOp', 'vtt:opA', _opA => function (op) { if (op.t === 'porta' && !vtGM()) { const w = (VT.st.paredes || []).find(x => x.id === op.id); if (w && w.trancada) { toast('A porta está trancada.'); return; } } if (op.t === 'parede+' && VT.paredeModo === 'janela') op.w.janela = true; return _opA(op); });
A['vt-janelam'] = () => { VT.paredeModo = VT.paredeModo === 'janela' ? '' : 'janela'; if (VT.paredeModo) VT.portaModo = false; vtPainel(); };
A['vt-tranca'] = el => vtOp({ t: 'tranca', id: el.dataset.id });
/* vista do mestre para todos */
A['vt-vista'] = () => { const cv = VT.cv, W = cv.width / (devicePixelRatio || 1), H = cv.height / (devicePixelRatio || 1); vtOp({ t: 'cfg', set: { vistaM: { cx: Math.round(VT.view.x + W / 2 / VT.view.z), cy: Math.round(VT.view.y + H / 2 / VT.view.z), z: VT.view.z, t: Date.now() } } }); toast('Todos foram levados para a sua vista'); };
VT.vistaVista = 0;
fmExt.antes('vtPinta', 'vtt:pintaA', function () { const st = VT.st; if (st && st.vistaM && !vtGM() && st.vistaM.t > VT.vistaVista && VT.cv) { VT.vistaVista = st.vistaM.t; const W = VT.cv.width / (devicePixelRatio || 1), H = VT.cv.height / (devicePixelRatio || 1); VT.view.z = st.vistaM.z; VT.view.x = st.vistaM.cx - W / 2 / VT.view.z; VT.view.y = st.vistaM.cy - H / 2 / VT.view.z; VT.view._ok = true; } });
/* cronômetro de cena */
function vtRestante(st) { const T = st.timer; if (!T) return 0; return Math.max(0, T.corre ? Math.round((T.fim - Date.now()) / 1000) : (T.resto || 0)); }
A['vt-tmais'] = el => { const st = VT.st, T = st.timer || { resto: 0, corre: false, oculto: false }, d = +el.dataset.s, r = Math.max(0, vtRestante(st) + d); vtOp({ t: 'cfg', set: { timer: T.corre ? { ...T, fim: Date.now() + r * 1000 } : { ...T, resto: r } } }); };
A['vt-tplay'] = () => { const st = VT.st, T = st.timer || { resto: 0 }, r = vtRestante(st); if (!r) { toast('Ponha tempo no cronômetro.'); return; } vtOp({ t: 'cfg', set: { timer: T.corre ? { ...T, corre: false, resto: r } : { ...T, corre: true, fim: Date.now() + r * 1000 } } }); };
A['vt-tzero'] = () => vtOp({ t: 'cfg', set: { timer: { resto: 0, corre: false, oculto: (VT.st.timer || {}).oculto } } });
A['vt-toculto'] = () => vtOp({ t: 'cfg', set: { timer: { ...(VT.st.timer || { resto: 0 }), oculto: !(VT.st.timer || {}).oculto } } });
VT.tDing = 0;
setInterval(() => { const st = VT.st, el = $('#vt-relogio'); if (!st || !$('#vt')) return; const T = st.timer, r = vtRestante(st);
  if (!el) { const sp = $('.vt-bar .vt-sp'); if (sp && T && (T.corre || T.resto)) sp.insertAdjacentHTML('afterend', '<span id="vt-relogio" class="vt-relogio" role="timer" aria-live="off"></span>'); return; }
  if (!T || (!T.corre && !T.resto)) { el.remove(); return; }
  el.textContent = T.oculto && !vtGM() ? 'O tempo está acabando' : `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}${T.oculto ? ' (escondido)' : ''}`; el.classList.toggle('fim', T.corre && r <= 10);
  if (T.corre && r === 0 && VT.tDing !== T.fim) { VT.tDing = T.fim; try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.2, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 1.2); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 1.2); } catch (e) { fmLog('vtt.js:689', e); } toast('O tempo acabou'); } }, 500);
/* painel */
fmExt.depois('vtPainel', 'vtt:painelA', function () { const s = $('#vt-side'), st = VT.st; if (!s || !st) return; const gm = vtGM(), t = VT.sel && st.tokens.find(x => x.id === VT.sel), card = [...s.querySelectorAll('.vt-card')].find(c => c.querySelector('h3'));
  if (t && card && st.ini.on && st.limiteMov) { const c = st.ini.ordem[st.ini.turno]; if (c && c.id === t.id && vtLimite(t)) card.querySelector('h3').insertAdjacentHTML('afterend', `<div class="vt-row wrap"><button class="btn sm ghost" data-act="vt-corre">${t.corrida ? 'Parar de correr' : 'Correr (dobra o Deslocamento)'}</button>${gm ? `<button class="btn sm ghost" data-act="vt-libera">${t.semLimite ? 'Voltar o limite' : 'Liberar o limite neste turno'}</button>` : ''}</div>`); }
  const dg = card && card.querySelector('details.vt-det .grid2'); if (t && gm && dg) dg.insertAdjacentHTML('beforeend', `<label class="fld"><span>Cone de visão (graus, 0 = tudo)</span><input type="number" min="0" max="360" step="15" data-vt="tokset" data-k="cone" value="${t.cone || 0}"></label>`);
  const parC = [...s.querySelectorAll('.vt-card')].find(x => /^Paredes/.test((x.querySelector('h4') || {}).textContent || '')); if (parC && gm) { const portas = (st.paredes || []).filter(w => w.porta);
    parC.insertAdjacentHTML('beforeend', `<div class="vt-row wrap"><button class="chip ${VT.paredeModo === 'janela' ? 'on' : ''}" data-act="vt-janelam">Desenhar janela</button></div><p class="muted sm">Janela deixa ver e iluminar, mas continua sendo parede.</p>${portas.length ? `<h4>Portas</h4><div class="vt-row wrap">${portas.map((w, i) => `<button class="chip ${w.trancada ? 'on' : ''}" data-act="vt-tranca" data-id="${w.id}">Porta ${i + 1}: ${w.trancada ? 'trancada' : w.aberta ? 'aberta' : 'fechada'}</button>`).join('')}</div><p class="muted sm">Toque para trancar ou destrancar. Trancada, só o mestre abre.</p>` : ''}`); }
  const mapa = [...s.querySelectorAll('details.vt-det')].find(d => /Mapa/.test((d.querySelector('summary') || {}).textContent || ''));
  if (gm && mapa) mapa.insertAdjacentHTML('beforeend', `<label class="vt-chk"><input type="checkbox" data-vt="cfg" data-k="limiteMov" ${st.limiteMov ? 'checked' : ''}> Limitar o movimento ao Deslocamento da ficha durante a iniciativa</label><label class="vt-chk"><input type="checkbox" data-vt="cfg" data-k="ocultaFora" ${st.ocultaFora ? 'checked' : ''}> Jogadores só veem inimigos que os tokens deles enxergam</label><div class="vt-row wrap"><button class="btn sm ghost" data-act="vt-vista">Levar todos para a minha vista</button></div>`);
  const T = st.timer || {}; if (gm) { const ini = [...s.querySelectorAll('.vt-card')].find(c => c.querySelector('[data-act=vt-add]')); const r = vtRestante(st);
    (ini || s).insertAdjacentHTML(ini ? 'afterend' : 'beforeend', `<section class="vt-card"><h4>Cronômetro da cena</h4><p class="vt-st"><b>${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}</b>${T.corre ? ' correndo' : ''}</p><div class="vt-row wrap">${[[10, '+10 s'], [60, '+1 min'], [300, '+5 min'], [600, '+10 min'], [-60, '−1 min']].map(([v, l]) => `<button class="btn sm ghost" data-act="vt-tmais" data-s="${v}">${l}</button>`).join('')}</div><div class="vt-row wrap"><button class="btn sm" data-act="vt-tplay">${T.corre ? 'Pausar' : 'Iniciar'}</button><button class="btn sm ghost" data-act="vt-tzero">Zerar</button><label class="vt-chk"><input type="checkbox" data-act="vt-toculto" ${T.oculto ? 'checked' : ''}> Esconder o tempo dos jogadores</label></div></section>`); } });

/* ---------- bloco B: grade completa, formas, permissões, rolagens, distâncias, anéis, auras, barras, clima ---------- */
function vtEsc(st) { st = st || VT.st; return (st && st.grid && +st.grid.escala) || 1.5; }
/* formas de desenho */
function vtFormaPinta(c, d) { c.save(); c.strokeStyle = d.c || '#e11d48'; c.fillStyle = (d.c || '#e11d48') + '55'; c.lineWidth = d.w || 4; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  const x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0);
  if (d.f === 'linha') { c.moveTo(d.x0, d.y0); c.lineTo(d.x1, d.y1); c.stroke(); c.restore(); return; }
  if (d.f === 'ret') c.rect(x, y, w, h); else if (d.f === 'circ') c.arc(d.x0, d.y0, Math.hypot(d.x1 - d.x0, d.y1 - d.y0), 0, Math.PI * 2);
  else if (d.f === 'tri') { c.moveTo(x + w / 2, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); }
  if (d.fill) c.fill(); c.stroke(); c.restore(); }
A['vt-formad'] = el => { VT.formaDes = el.dataset.f; vtPainel(); };
A['vt-enche'] = () => { VT.encheDes = !VT.encheDes; vtPainel(); };
A['vt-esp'] = el => { VT.espDes = +el.dataset.w; vtPainel(); };
/* permissões por camada para jogadores (o mestre sempre pode) */
const PERM_N = { tokens: 'Colocar tokens', desenho: 'Desenhar', areas: 'Áreas de efeito', ponteiro: 'Sinal no mapa', dados: 'Rolar dados no mapa' };
function vtPode(k) { if (vtGM()) return true; const P = (VT.st && VT.st.perm) || {}; return P[k] !== false; }
fmExt.envolve('vtOp', 'vtt:opB', _opB => function (op) { const mapa = { 'tok+': 'tokens', 'cola': 'tokens', draw: 'desenho', 'area+': 'areas', ping: 'ponteiro' }; const k = mapa[op.t];
  if (k && !vtPode(k)) { toast(`O mestre não liberou: ${PERM_N[k].toLowerCase()}.`); return; } return _opB(op); });
const _dadoB = A['vt-dado']; A['vt-dado'] = () => { if (!vtPode('dados')) { toast('O mestre não liberou rolar dados no mapa.'); return; } const ex = (($('#vt-expr') || {}).value || '').trim() || '1d20'; VT.hist = [ex, ...(VT.hist || []).filter(x => x !== ex)].slice(0, 6);
  if (VT.privado && vtGM()) { const r = rollExpr(ex); if (!r) { toast('Expressão inválida. Exemplo: 2d6+3'); return; } VT.logLocal = [...(VT.logLocal || []), { t: Date.now(), txt: `Só você viu: ${ex} = ${r.total}`, k: 'priv' }].slice(-20); vtPainel(); return; } _dadoB(); };
A['vt-hist'] = el => { const i = $('#vt-expr'); if (i) i.value = el.dataset.e; A['vt-dado'](); };
A['vt-priv'] = () => { VT.privado = !VT.privado; vtPainel(); };
/* vantagem e desvantagem nos testes e ataques do mapa */
VT.vant = 'n';
function d20v() { const a = d20(); if (VT.vant === 'n') { VT.ultV = ''; return a; } const b = d20(), r = VT.vant === 'v' ? Math.max(a, b) : Math.min(a, b); VT.ultV = ` (${a} e ${b}, ${VT.vant === 'v' ? 'vantagem' : 'desvantagem'})`; return r; }
const vtVantTxt = () => VT.ultV || '';
A['vt-vant'] = el => { VT.vant = el.dataset.v; vtPainel(); };
/* anéis de condição: uma cor por condição */
const COR_COND = c => { let h = 0; for (const ch of c) h = (h * 31 + ch.charCodeAt(0)) % 360; return `hsl(${h} 80% 60%)`; };
function vtAneis(c, t, r, x, y) { (t.conds || []).slice(0, 6).forEach((cn, i) => { c.beginPath(); c.arc(x, y, r + 4 + i * 4, 0, Math.PI * 2); c.strokeStyle = COR_COND(cn); c.lineWidth = 3; c.stroke(); }); }
/* auras e barras (por cima do mapa; para jogadores, só onde não há névoa ou em aliados) */
fmExt.depois('vtPinta', 'vtt:pintaB', function () { const st = VT.st, c = VT.cx; if (!st || !c) return; const z = VT.view.z, g = st.grid.size || 70, gm = vtGM();
  st.tokens.filter(t => vtVisivel(t) && (gm || !st.nevoa.on || t.aliado || t.dono === VT_ME)).forEach(t => { const [sx, sy] = vtTela(t.x, t.y), r = (t.tam || 1) * g / 2 * z;
    (t.auras || []).forEach(a => { const R = (+a.m / vtEsc()) * g * z; c.save(); c.beginPath(); c.arc(sx, sy, R, 0, Math.PI * 2); c.fillStyle = (a.cor || '#a78bfa') + '22'; c.fill(); c.strokeStyle = a.cor || '#a78bfa'; c.lineWidth = 2; c.setLineDash([6, 5]); c.stroke(); c.restore(); });
    const meu = gm || t.dono === VT_ME || (store.user && t.dono === store.user.id); const bw = Math.max(26, r * 1.6), by = sy + r + 4 + 16;
    if (t.peMax && meu) { const f = Math.max(0, Math.min(1, (t.pe ?? t.peMax) / t.peMax)); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(sx - bw / 2, by, bw, 5); c.fillStyle = '#c026d3'; c.fillRect(sx - bw / 2, by, bw * f, 5); } }); });
A['vt-aura+'] = () => { const t = VT.sel && VT.st.tokens.find(x => x.id === VT.sel); if (!t) return; const m = +($('#vt-auram') || {}).value || 3, cor = ($('#vt-aurac') || {}).value || '#a78bfa', n = (($('#vt-auran') || {}).value || '').trim() || 'Aura'; vtOp({ t: 'tok~', id: t.id, set: { auras: [...(t.auras || []), { n, m, cor }] } }); };
A['vt-aura-'] = el => { const t = VT.sel && VT.st.tokens.find(x => x.id === VT.sel); if (!t) return; vtOp({ t: 'tok~', id: t.id, set: { auras: (t.auras || []).filter((_, i) => i !== +el.dataset.i) } }); };
A['vt-pe'] = el => { const t = VT.sel && VT.st.tokens.find(x => x.id === VT.sel); if (!t || !t.peMax) return; const v = Math.max(0, Math.min(t.peMax, (t.pe ?? t.peMax) + +el.dataset.d)); vtOp({ t: 'tok~', id: t.id, set: { pe: v } }); };
/* tokens novos guardam o máximo de PE da ficha */
const _tokB = vtTokDe; vtTokDe = function (e) { const t = _tokB(e); if (t.r && t.r.pe) { t.peMax = t.r.pe; t.pe = t.r.pe; } return t; };
/* clima: partículas leves por cima do mapa, cada um no próprio aparelho */
VT.part = [];
function vtClima() { const st = VT.st, cv = VT.cv; if (!st || !cv || !$('#vt')) { VT.climaRaf = 0; return; } const tipo = st.clima && st.clima.tipo; if (!tipo) { VT.climaRaf = 0; VT.part = []; vtDesenha(); return; }
  const d = devicePixelRatio || 1, W = cv.width / d, H = cv.height / d, n = Math.round((st.clima.int || 0.5) * (tipo === 'neblina' ? 18 : 160)), c = VT.cx, red = matchMedia('(prefers-reduced-motion: reduce)').matches;
  while (VT.part.length < n) VT.part.push({ x: Math.random() * W, y: Math.random() * H, v: 0.5 + Math.random(), s: Math.random() }); VT.part.length = n;
  vtPinta(); c.save(); c.setTransform(d, 0, 0, d, 0, 0);
  VT.part.forEach(p => { if (!red) { if (tipo === 'chuva') { p.y += 14 * p.v; p.x += 3; } else if (tipo === 'neve') { p.y += 1.2 * p.v; p.x += Math.sin(p.y / 30) * 0.6; } else if (tipo === 'brasas') { p.y -= 1.1 * p.v; p.x += Math.sin(p.y / 20); } else { p.x += 0.25 * p.v; } if (p.y > H) p.y = -10; if (p.y < -12) p.y = H; if (p.x > W) p.x = -10; }
    if (tipo === 'chuva') { c.strokeStyle = 'rgba(180,200,255,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - 3, p.y - 12); c.stroke(); }
    else if (tipo === 'neve') { c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(p.x, p.y, 1 + p.s * 2, 0, Math.PI * 2); c.fill(); }
    else if (tipo === 'brasas') { c.fillStyle = `rgba(251,${140 + p.s * 80 | 0},60,.8)`; c.beginPath(); c.arc(p.x, p.y, 1 + p.s * 1.5, 0, Math.PI * 2); c.fill(); }
    else { const gr = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 120 + p.s * 120); gr.addColorStop(0, 'rgba(210,210,220,.12)'); gr.addColorStop(1, 'rgba(210,210,220,0)'); c.fillStyle = gr; c.fillRect(p.x - 240, p.y - 240, 480, 480); } });
  c.restore(); VT.climaRaf = red ? 0 : requestAnimationFrame(vtClima); }
fmExt.depois('vtMonta', 'vtt:montaB', function () { if (!VT.climaRaf) vtClima(); });
fmExt.depois('vtPainel', 'vtt:painelB0', function () { if (VT.st && VT.st.clima && VT.st.clima.tipo && !VT.climaRaf) vtClima(); });
/* painel */
fmExt.depois('vtPainel', 'vtt:painelB', function () { const s = $('#vt-side'), st = VT.st; if (!s || !st) return; const gm = vtGM(), t = VT.sel && st.tokens.find(x => x.id === VT.sel && vtVisivel(x)), card = [...s.querySelectorAll('.vt-card')].find(c => c.querySelector('h3'));
  if (t && card) { const h3 = card.querySelector('h3'), meu = gm || t.dono === VT_ME || (store.user && t.dono === store.user.id);
    if (t.peMax && meu) h3.insertAdjacentHTML('afterend', `<div class="vt-row"><span class="vt-st">${esc(t.r && t.r.peNome || 'PE')} <b>${t.pe ?? t.peMax}</b> / ${t.peMax}</span><button class="btn sm ghost" data-act="vt-pe" data-d="-1" aria-label="Gastar 1">−1</button><button class="btn sm ghost" data-act="vt-pe" data-d="-5" aria-label="Gastar 5">−5</button><button class="btn sm ghost" data-act="vt-pe" data-d="1" aria-label="Recuperar 1">+1</button></div>`);
    const outros = st.tokens.filter(o => o.id !== t.id && vtVisivel(o)).map(o => [o, vtMede(st, t.x, t.y, o.x, o.y).m]).sort((a, b) => a[1] - b[1]).slice(0, 8);
    const au = (t.auras || []).map((a, i) => { const R = a.m / vtEsc() * (st.grid.size || 70), dentro = st.tokens.filter(o => o.id !== t.id && vtVisivel(o) && Math.hypot(o.x - t.x, o.y - t.y) <= R).map(o => esc(o.nome)); return `<li><span class="vt-dot" style="background:${esc(a.cor)}"></span>${esc(a.n)} · ${fmtN(a.m)} m${dentro.length ? ` — dentro: ${dentro.join(', ')}` : ''}${meu ? ` <button class="vt-lnk" data-act="vt-aura-" data-i="${i}" aria-label="Tirar aura">×</button>` : ''}</li>`; }).join('');
    card.insertAdjacentHTML('beforeend', `<h4>Distâncias</h4>${outros.length ? `<ul class="vt-pres">${outros.map(([o, m]) => `<li>${esc(o.nome)} <i>${fmtN(m)} m</i></li>`).join('')}</ul>` : '<p class="muted sm">Nenhum outro token visível.</p>'}
      <h4>Auras</h4>${au ? `<ul class="vt-pres">${au}</ul>` : ''}${meu ? `<div class="vt-row"><input id="vt-auran" placeholder="Domínio, aura…" aria-label="Nome da aura"><input id="vt-auram" type="number" min="1.5" step="1.5" value="4.5" style="max-width:4.5rem" aria-label="Raio em metros"><input id="vt-aurac" type="color" value="#a78bfa" aria-label="Cor da aura" style="max-width:2.6rem;padding:0"><button class="btn sm ghost" data-act="vt-aura+">Pôr</button></div>` : ''}`); }
  /* rolagens */
  const dado = [...s.querySelectorAll('.vt-card')].find(c => c.querySelector('#vt-expr')); if (dado) dado.insertAdjacentHTML('beforeend', `<div class="vt-row wrap">${[['n', 'Normal'], ['v', 'Vantagem'], ['d', 'Desvantagem']].map(([k, l]) => `<button class="chip ${VT.vant === k ? 'on' : ''}" data-act="vt-vant" data-v="${k}">${l}</button>`).join('')}${gm ? `<button class="chip ${VT.privado ? 'on' : ''}" data-act="vt-priv">Rolagem só para mim</button>` : ''}</div>${(VT.hist || []).length ? `<div class="vt-row wrap">${VT.hist.map(e => `<button class="chip" data-act="vt-hist" data-e="${esc(e)}">${esc(e)}</button>`).join('')}</div>` : ''}`);
  const log = s.querySelector('.vt-log ol'); if (log && gm && (VT.logLocal || []).length) log.insertAdjacentHTML('afterbegin', VT.logLocal.slice(-5).reverse().map(l => `<li class="priv"><span>${esc(l.txt)}</span><i>só você</i></li>`).join(''));
  /* desenho */
  const des = [...s.querySelectorAll('.vt-card')].find(c => /^Desenho/.test((c.querySelector('h4') || {}).textContent || ''));
  if (des) des.insertAdjacentHTML('beforeend', `<div class="vt-row wrap">${[['livre', 'Livre'], ['linha', 'Linha'], ['ret', 'Retângulo'], ['circ', 'Círculo'], ['tri', 'Triângulo']].map(([k, l]) => `<button class="chip ${(VT.formaDes || 'livre') === k ? 'on' : ''}" data-act="vt-formad" data-f="${k}">${l}</button>`).join('')}</div><div class="vt-row wrap"><button class="chip ${VT.encheDes ? 'on' : ''}" data-act="vt-enche">Preencher</button>${[2, 4, 8].map(w => `<button class="chip ${(VT.espDes || 4) === w ? 'on' : ''}" data-act="vt-esp" data-w="${w}">${w} px</button>`).join('')}</div>`);
  /* mestre: grade, permissões e clima */
  const mapa = [...s.querySelectorAll('details.vt-det')].find(d => /Mapa/.test((d.querySelector('summary') || {}).textContent || ''));
  if (gm && mapa) { const P = st.perm || {}, C = st.clima || {};
    mapa.insertAdjacentHTML('beforeend', `<h4>Grade</h4><div class="grid2"><label class="fld"><span>Metros por quadrado</span><input type="number" min="0.5" step="0.5" data-vt="cfg" data-k="grid.escala" value="${vtEsc()}"></label><label class="fld"><span>Linha</span><select data-vt="cfg" data-k="grid.linha">${[['cheia', 'Cheia'], ['trac', 'Tracejada'], ['pont', 'Pontilhada']].map(([k, l]) => `<option value="${k}" ${(st.grid.linha || 'cheia') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="fld"><span>Espessura (px)</span><input type="number" min="0.5" max="6" step="0.5" data-vt="cfg" data-k="grid.largura" value="${st.grid.largura || 1}"></label><label class="fld"><span>Cor da grade</span><input type="color" data-vt="cfg" data-k="grid.cor" value="${esc(st.grid.cor || '#ffffff')}"></label></div><label class="fld"><span>Opacidade da grade</span><input type="range" min="0.05" max="1" step="0.05" data-vt="cfg" data-k="grid.alpha" value="${st.grid.alpha ?? 0.18}"></label><label class="vt-chk"><input type="checkbox" data-vt="cfg" data-k="grid.encaixe" ${st.grid.encaixe === false ? '' : 'checked'}> Encaixar tokens na grade</label><p class="muted sm">O livro usa quadrados de 1,5 m.</p>
      <h4>O que os jogadores podem fazer</h4>${Object.entries(PERM_N).map(([k, l]) => `<label class="vt-chk"><input type="checkbox" data-vt="cfg" data-k="perm.${k}" ${P[k] === false ? '' : 'checked'}> ${l}</label>`).join('')}
      <h4>Clima da cena</h4><div class="grid2"><label class="fld"><span>Tipo</span><select data-vt="cfg" data-k="clima.tipo">${[['', 'Nenhum'], ['chuva', 'Chuva'], ['neve', 'Neve'], ['neblina', 'Neblina'], ['brasas', 'Brasas']].map(([k, l]) => `<option value="${k}" ${(C.tipo || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="fld"><span>Intensidade</span><input type="range" min="0.1" max="1" step="0.1" data-vt="cfg" data-k="clima.int" value="${C.int || 0.5}"></label></div>`); } });

/* ---------- bloco C: névoa (cor, zerar explorado), tochas em objetos, mapas por campanha,
   PV/PE/condições de volta à ficha, biblioteca de imagens ---------- */
A['vt-fogex0'] = () => { vtOp({ t: 'fogEx0' }); toast('O explorado foi zerado para todos'); };
/* biblioteca de imagens no aparelho (IndexedDB) */
const BIB = { db: null,
  abre() { return this.db ? Promise.resolve(this.db) : new Promise((ok, er) => { const r = indexedDB.open('fm-biblioteca', 1); r.onupgradeneeded = () => r.result.createObjectStore('img', { keyPath: 'id' }); r.onsuccess = () => ok(this.db = r.result); r.onerror = () => er(r.error); }); },
  async todos() { const db = await this.abre(); return new Promise(ok => { const q = db.transaction('img').objectStore('img').getAll(); q.onsuccess = () => ok(q.result || []); q.onerror = () => ok([]); }); },
  async poe(o) { const db = await this.abre(); return new Promise(ok => { const tx = db.transaction('img', 'readwrite'); tx.objectStore('img').put(o); tx.oncomplete = () => ok(); tx.onerror = () => ok(); }); },
  async tira(id) { const db = await this.abre(); return new Promise(ok => { const tx = db.transaction('img', 'readwrite'); tx.objectStore('img').delete(id); tx.oncomplete = () => ok(); }); } };
const BIB_ABAS = { mapa: ['Mapas', 2000, 560000], token: ['Tokens', 128, 60000], objeto: ['Objetos', 512, 120000] };
function bibReduz(file, max, lim) { return new Promise((ok, er) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { let w = im.naturalWidth, h = im.naturalHeight; const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h); const png = lim <= 120000 && file.type === 'image/png'; let q = 0.85, du = png ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', q);
  if (du.length > lim) { du = cv.toDataURL('image/webp', q); while (du.length > lim && q > 0.3) { q -= 0.1; du = cv.toDataURL('image/webp', q); } }
  while (du.length > lim && w > 64) { w = Math.round(w * 0.8); h = Math.round(h * 0.8); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h); du = cv.toDataURL('image/webp', 0.6); }
  URL.revokeObjectURL(u); ok({ data: du, w, h }); }; im.onerror = () => er(new Error('imagem')); im.src = u; }); }
VT.bib = { aba: 'mapa', q: '', uso: null };
A['vt-bib'] = async el => { VT.bib.uso = el && el.dataset.uso || VT.bib.uso || null; if (el && el.dataset.aba) VT.bib.aba = el.dataset.aba; const L = (await BIB.todos()).filter(o => o.aba === VT.bib.aba && (!VT.bib.q || norm(o.nome).includes(norm(VT.bib.q)))).sort((a, b) => b.t - a.t);
  modal(`<h3>Biblioteca de imagens</h3><p class="muted sm">Fica só neste aparelho. Ao usar, a imagem vai reduzida para o mapa.</p><div class="vt-row wrap" role="tablist">${Object.entries(BIB_ABAS).map(([k, [l]]) => `<button class="chip ${VT.bib.aba === k ? 'on' : ''}" role="tab" aria-selected="${VT.bib.aba === k}" data-act="vt-bib" data-aba="${k}">${l}</button>`).join('')}</div>
    <div class="vt-row"><input id="vt-bibq" value="${esc(VT.bib.q)}" placeholder="Buscar pelo nome" aria-label="Buscar na biblioteca"><label class="btn sm">Adicionar<input type="file" accept="image/*" multiple data-file="vt-bibadd" hidden></label></div>
    ${L.length ? `<div class="vt-bibg">${L.map(o => `<figure class="vt-bibi"><button data-act="vt-bibusa" data-id="${o.id}" aria-label="Usar ${esc(o.nome)}"><img src="${safeImg(o.data)}" alt=""></button><figcaption>${esc(o.nome)} <button class="vt-lnk" data-act="vt-bibtira" data-id="${o.id}" aria-label="Apagar ${esc(o.nome)}">×</button></figcaption></figure>`).join('')}</div>` : `<p class="muted">Nenhuma imagem em ${BIB_ABAS[VT.bib.aba][0].toLowerCase()} ainda. Use Adicionar.</p>`}`, 'wide'); };
document.addEventListener('input', ev => { if (ev.target.id === 'vt-bibq') { VT.bib.q = ev.target.value; clearTimeout(VT.bibT); VT.bibT = setTimeout(async () => { const pos = ev.target.selectionStart; await A['vt-bib'](); const i = $('#vt-bibq'); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }, 250); } });
A['file:vt-bibadd'] = async files => { const [, max, lim] = BIB_ABAS[VT.bib.aba]; let n = 0; for (const f of files) { try { const r = await bibReduz(f, max, lim); await BIB.poe({ id: uid(), nome: f.name.replace(/\.[^.]+$/, ''), aba: VT.bib.aba, t: Date.now(), ...r }); n++; } catch (e) { fmLog('vtt.js:797', e); } } toast(`${n} imagem(ns) na biblioteca`); A['vt-bib'](); };
A['vt-bibtira'] = async el => { await BIB.tira(el.dataset.id); A['vt-bib'](); };
A['vt-bibusa'] = async el => { const o = (await BIB.todos()).find(x => x.id === el.dataset.id); if (!o || !VT.st) return; const uso = VT.bib.uso || o.aba;
  if (uso === 'mapa') { vtOp({ t: 'cfg', set: { bg: { url: o.data, w: o.w, h: o.h } } }); VT.view._ok = false; vtCentra(); }
  else if (uso === 'token') { const t = VT.sel && VT.st.tokens.find(x => x.id === VT.sel); if (!t) { toast('Escolha um token no mapa primeiro.'); return; } vtOp({ t: 'tok~', id: t.id, set: { img: o.data } }); }
  else { const cv = VT.cv, W = cv.width / (devicePixelRatio || 1), H = cv.height / (devicePixelRatio || 1), g = VT.st.grid.size || 70, k = Math.min(1, g * 3 / Math.max(o.w, o.h)); const p = { id: uid(), url: o.data, x: Math.round(VT.view.x + W / 2 / VT.view.z), y: Math.round(VT.view.y + H / 2 / VT.view.z), w: Math.round(o.w * k), h: Math.round(o.h * k), rot: 0, z: 9999 }; VT.propSel = p.id; vtOp({ t: 'prop+', o: p }); }
  closeModal(); vtDesenha(); vtPainel(); };
/* mapas por campanha */
const _vtNovoC = A['vt-novo']; A['vt-novo'] = el => { const camp = el && el.dataset && el.dataset.camp; if (!camp) return _vtNovoC(el); const m = vtNovo(); m.camp = camp; m.nome = 'Mapa de ' + ((ent(camp) || {}).nome || 'campanha'); save(m); go('mapa-' + m.id, m.id); };
fmExt.depois('decorate', 'vtt:decC', function (base) { if (base !== 'campanha') return; const cp = curEnt(); if (!cp || cp.kind !== 'campaign' || $('.vt-campmapas')) return; const pg = $('#app .page'); if (!pg) return;
  const meus = list('mapa').filter(m => m.camp === cp.id), aoVivo = cp.mapasAoVivo || [];
  const h = `<section class="blk vt-campmapas"><header class="blk-h"><h3>Mapas da campanha</h3>${isSh(cp.id) ? '' : `<button class="btn sm" data-act="vt-novo" data-camp="${cp.id}">Novo mapa</button>`}</header>
    ${meus.length ? `<ul class="vt-pres">${meus.map(m => `<li><a href="#mapa-${m.id}">${esc(m.nome || 'Mapa')}</a>${m.vtt ? ' <i>aberto para a mesa</i>' : ''}</li>`).join('')}</ul>` : ''}
    ${aoVivo.length ? `<p class="muted sm">Abertos para a mesa:</p><ul class="vt-pres">${aoVivo.map(m => `<li><a href="#vtt-${esc(m.sid)}">${esc(m.nome || 'Mapa')}</a> <i>entrar</i></li>`).join('')}</ul>` : (meus.length ? '' : '<p class="muted sm">Nenhum mapa ainda. Mapas abertos para a mesa aparecem aqui para os jogadores da campanha.</p>')}</section>`;
  const h1 = pg.querySelector('h1'); h1 ? h1.insertAdjacentHTML('afterend', h) : pg.insertAdjacentHTML('afterbegin', h); });
/* ao abrir ou tirar do ar, a campanha guarda o link (vai junto quando a campanha é compartilhada) */
function vtCampLinks(m) { if (!m || !m.camp) return; const cp = ent(m.camp); if (!cp || isSh(cp.id)) return; const L = (cp.mapasAoVivo || []).filter(x => x.id !== m.id); if (m.vtt && m.vtt.sid) L.push({ id: m.id, sid: m.vtt.sid, nome: m.nome || 'Mapa' }); cp.mapasAoVivo = L; save(cp); }
const _abrirC = A['vt-abrir']; A['vt-abrir'] = async () => { const id = VT.id; await _abrirC(); vtCampLinks(ent(id)); };
const _fecharC = A['vt-fechar']; A['vt-fechar'] = async () => { const id = VT.id; await _fecharC(); vtCampLinks(ent(id)); };
/* PV, PE e condições do token voltam para a ficha deste aparelho (que vai para a ficha compartilhada) */
function vtFichaDe(t) { if (t.ref) { const e = ent(t.ref); if (e && !isSh(e.id)) return e; } if (t.fonte) return Object.values(S.ents).find(e => !e.deleted && e.share && e.share.sid === t.fonte) || null; return null; }
setInterval(() => { const st = VT.st; if (!st || !st.syncFicha || !$('#vt')) return; st.tokens.forEach(t => { const e = vtFichaDe(t); if (!e || !['char', 'summon'].includes(e.kind)) return; e.rec = e.rec || {}; let mud = false;
  if (t.max && e.rec.pv !== t.pv) { e.rec.pv = t.pv; mud = true; } if (t.peMax && t.pe != null && e.rec.pe !== t.pe) { e.rec.pe = t.pe; mud = true; }
  if (e.kind === 'char') { const atual = (e.conds || []).map(c => c.n).sort().join('|'), novo = [...(t.conds || [])].sort().join('|'); if (atual !== novo) { const velho = Object.fromEntries((e.conds || []).map(c => [c.n, c])); e.conds = (t.conds || []).map(n => velho[n] || { n, r: 0, perm: 1 }); mud = true; } }
  if (mud) save(e); }); }, 2500);
/* painel */
fmExt.depois('vtPainel', 'vtt:painelC', function () { const s = $('#vt-side'), st = VT.st; if (!s || !st) return; const gm = vtGM();
  const fogC = [...s.querySelectorAll('.vt-card')].find(x => /^Névoa/.test((x.querySelector('h4') || {}).textContent || '')); if (fogC && gm) fogC.insertAdjacentHTML('beforeend', `<div class="vt-row wrap"><label class="vt-chk">Cor para os jogadores <input type="color" data-vt="cfg" data-k="nevoa.cor" value="${esc(st.nevoa.cor || '#0b0a0e')}" style="width:2.6rem;padding:0"></label>${st.nevoa.din ? '<button class="btn sm ghost" data-act="vt-fogex0">Zerar o explorado</button>' : ''}</div>`);
  const objC = [...s.querySelectorAll('.vt-card')].find(x => /^Objetos/.test((x.querySelector('h4') || {}).textContent || '')); if (objC && gm) { const o = (st.props || []).find(x => x.id === VT.propSel); objC.insertAdjacentHTML('beforeend', `<div class="vt-row wrap"><button class="btn sm ghost" data-act="vt-bib" data-uso="objeto" data-aba="objeto">Biblioteca</button></div>${o ? `<label class="fld"><span>Luz do objeto (m), como tocha ou lareira</span><input type="number" min="0" step="1.5" data-vt="propset" data-k="luz" value="${o.luz || 0}"></label>` : ''}`); }
  const card = [...s.querySelectorAll('.vt-card')].find(c => c.querySelector('h3')), det = card && card.querySelector('details.vt-det'); if (det && gm) det.insertAdjacentHTML('beforeend', '<div class="vt-row wrap"><button class="btn sm ghost" data-act="vt-bib" data-uso="token" data-aba="token">Imagem da biblioteca</button></div>');
  const mapa = [...s.querySelectorAll('details.vt-det')].find(d => /Mapa/.test((d.querySelector('summary') || {}).textContent || '')); if (gm && mapa) { const cps = list('campaign'), cur = VT.id && ent(VT.id);
    mapa.insertAdjacentHTML('beforeend', `<h4>Ligações</h4><div class="vt-row wrap"><button class="btn sm ghost" data-act="vt-bib" data-uso="mapa" data-aba="mapa">Imagem do mapa pela biblioteca</button></div><label class="vt-chk"><input type="checkbox" data-vt="cfg" data-k="syncFicha" ${st.syncFicha ? 'checked' : ''}> Levar PV, PE e condições dos tokens para as fichas (cada um atualiza as fichas que tem no aparelho)</label>
      ${cur && cps.length ? `<label class="fld"><span>Campanha deste mapa</span><select data-vt="campmapa"><option value="">Nenhuma</option>${cps.map(c => `<option value="${c.id}" ${cur.camp === c.id ? 'selected' : ''}>${esc(c.nome || 'Campanha')}</option>`).join('')}</select></label>` : ''}`); } });
A['vt-campmapa'] = el => { const m = VT.id && ent(VT.id); if (!m) return; const antes = m.camp; m.camp = el.value || ''; save(m); if (antes && antes !== m.camp) { const cp = ent(antes); if (cp && cp.mapasAoVivo) { cp.mapasAoVivo = cp.mapasAoVivo.filter(x => x.id !== m.id); save(cp); } } vtCampLinks(m); toast(m.camp ? 'Mapa ligado à campanha' : 'Mapa sem campanha'); };
/* ---------- bloco E: a barra de arquivos (Dock) do Owlbear, refeita para o site ----------
   tipos (mapa, adereço, montagem, token, anexo, nota), coleções, tags, ordenação, seleção múltipla,
   padrões por imagem, efeitos prontos, notas coloridas, busca global (Ctrl+K) */
Object.assign(BIB_ABAS, { objeto: ['Adereços', 512, 120000], montagem: ['Montagens', 512, 120000], anexo: ['Anexos', 256, 60000], nota: ['Notas', 1200, 300000] });
const BIB_ORDEM = ['mapa', 'objeto', 'montagem', 'token', 'anexo', 'nota', 'efeito'];
const BIB_LAB = { mapa: 'Mapas', objeto: 'Adereços', montagem: 'Montagens', token: 'Tokens', anexo: 'Anexos', nota: 'Notas', efeito: 'Efeitos prontos' };
const BIB_DICA = { mapa: 'Vira o fundo do mapa.', objeto: 'Objetos parados e visuais de técnica, acima do mapa.', montagem: 'Fica embaixo do token escolhido e anda com ele.', token: 'Troca a imagem do token escolhido.', anexo: 'Marcador pequeno preso ao token escolhido (condição, item).', nota: 'Imagens para entregar à mesa (cartas, mapas de tesouro). Abaixo, notas de texto coloridas.', efeito: 'Áreas de técnica prontas, no tamanho em metros. Saem do token escolhido ou do centro da tela.' };
const NOTA_CORES = [['Amarelo', '#fde68a'], ['Laranja', '#fdba74'], ['Rosa', '#f9a8d4'], ['Lilás', '#c4b5fd'], ['Azul', '#93c5fd'], ['Verde', '#86efac'], ['Cinza', '#d6d3d1'], ['Branco', '#fafaf9']];
const EFEITOS = [
  { n: 'Explosão de energia', f: 'esfera', m: 6, cor: '#f97316' }, { n: 'Bola de fogo', f: 'esfera', m: 3, cor: '#ef4444' },
  { n: 'Cone de chamas', f: 'cone', m: 4.5, cor: '#f97316' }, { n: 'Sopro gélido', f: 'cone', m: 6, cor: '#67e8f9' },
  { n: 'Raio', f: 'linha', m: 9, cor: '#facc15' }, { n: 'Rajada amaldiçoada', f: 'linha', m: 18, cor: '#a855f7' },
  { n: 'Poça de água', f: 'quadrado', m: 3, cor: '#38bdf8' }, { n: 'Névoa ácida', f: 'quadrado', m: 6, cor: '#84cc16' },
  { n: 'Domínio (raio 15 m)', f: 'esfera', m: 15, cor: '#7c3aed' }];
try { Object.assign(VT.bib, JSON.parse(localStorage.getItem('fm:bibpref') || '{}'), { q: '', uso: null }); } catch (e) { fmLog('vtt.js:845', e); }
VT.bib.marc = new Set(); VT.bib.ord = VT.bib.ord || 'criado'; VT.bib.col = VT.bib.col || ''; VT.bib.tag = VT.bib.tag || '';
function bibPref() { try { localStorage.setItem('fm:bibpref', JSON.stringify({ aba: VT.bib.aba, ord: VT.bib.ord, col: VT.bib.col, tag: VT.bib.tag })); } catch (e) { fmLog('vtt.js:847', e); } }
const bibTags = L => [...new Set(L.flatMap(o => o.tags || []))].sort((a, b) => a.localeCompare(b));
const bibCols = L => [...new Set(L.map(o => o.col).filter(Boolean))].sort((a, b) => a.localeCompare(b));
function bibFiltra(L, aba) { const q = norm(VT.bib.q || ''); return L.filter(o => (!aba || o.aba === aba) && (!VT.bib.col || o.col === VT.bib.col) && (!VT.bib.tag || (o.tags || []).includes(VT.bib.tag)) && (!q || norm(o.nome).includes(q) || (o.tags || []).some(t => norm(t).includes(q))))
  .sort(VT.bib.ord === 'nome' ? (a, b) => a.nome.localeCompare(b.nome) : (a, b) => b.t - a.t); }
function bibEfeitosHTML() { return `<div class="vt-row wrap"><label class="fld" style="max-width:8rem"><span>Tamanho (m)</span><input id="vt-efm" type="number" min="1.5" step="1.5" placeholder="padrão"></label></div>
  <div class="vt-efg">${EFEITOS.map((e, i) => `<button class="vt-efi" data-act="vt-efusa" data-i="${i}"><span class="vt-efv vt-ef-${e.f}" style="--c:${e.cor}"></span><b>${esc(e.n)}</b><small>${AREA_N[e.f].split(' ')[0]} ${fmtN(e.m)} m</small></button>`).join('')}</div>`; }
function bibNotasHTML() { return `<h4>Nota de texto no mapa</h4><label class="fld"><span>Texto (a primeira linha é o título; linhas com "- " viram lista)</span><textarea id="vt-notat" rows="4" placeholder="Pista: o selo está atrás do altar"></textarea></label>
  <label class="vt-chk"><input type="checkbox" id="vt-notao" checked> Só o mestre vê (mostre depois no painel de texto)</label>
  <div class="vt-row wrap" role="group" aria-label="Cor da nota">${NOTA_CORES.map(([n, c]) => `<button class="vt-notac" style="background:${c}" data-act="vt-notanova" data-cor="${c}" aria-label="Nota ${n}"></button>`).join('')}</div>`; }
A['vt-bib'] = async el => { const d = (el && el.dataset) || {}; if (d.uso !== undefined) VT.bib.uso = d.uso || null; if (d.aba) { VT.bib.aba = d.aba; VT.bib.marc.clear(); } if (d.col !== undefined) VT.bib.col = d.col; if (d.tag !== undefined) VT.bib.tag = VT.bib.tag === d.tag ? '' : d.tag; bibPref();
  const T = await BIB.todos(), aba = VT.bib.aba, L = aba === 'efeito' ? [] : bibFiltra(T, aba), tags = bibTags(T), cols = bibCols(T), nm = VT.bib.marc.size, img = aba !== 'efeito';
  modal(`<h3>Biblioteca</h3><p class="muted sm">${BIB_DICA[aba]} As imagens ficam só neste aparelho; ao usar, vão reduzidas para o mapa.</p>
    <div class="vt-row wrap" role="tablist" aria-label="Tipos">${BIB_ORDEM.map(k => `<button class="chip ${aba === k ? 'on' : ''}" role="tab" aria-selected="${aba === k}" data-act="vt-bib" data-aba="${k}">${BIB_LAB[k]} <small>${k === 'efeito' ? EFEITOS.length : T.filter(o => o.aba === k).length}</small></button>`).join('')}</div>
    ${img ? `<div class="vt-row wrap"><input id="vt-bibq" value="${esc(VT.bib.q)}" placeholder="Buscar por nome ou tag" aria-label="Buscar na biblioteca">
      <select id="vt-bibord" aria-label="Ordenar"><option value="criado" ${VT.bib.ord !== 'nome' ? 'selected' : ''}>Mais novas primeiro</option><option value="nome" ${VT.bib.ord === 'nome' ? 'selected' : ''}>Por nome</option></select>
      <label class="btn sm">Adicionar<input type="file" accept="image/*" multiple data-file="vt-bibadd" hidden></label></div>
    <div class="vt-row wrap" aria-label="Coleções"><span class="muted sm">Coleção:</span><button class="chip ${!VT.bib.col ? 'on' : ''}" data-act="vt-bib" data-col="">Todas</button>${cols.map(c => `<button class="chip ${VT.bib.col === c ? 'on' : ''}" data-act="vt-bib" data-col="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    ${tags.length ? `<div class="vt-row wrap" aria-label="Tags"><span class="muted sm">Tags:</span>${tags.map(t => `<button class="chip ${VT.bib.tag === t ? 'on' : ''}" aria-pressed="${VT.bib.tag === t}" data-act="vt-bib" data-tag="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}
    ${nm ? `<div class="vt-row wrap vt-bibmarc"><b>${nm} marcada(s)</b><input id="vt-bibtg" placeholder="tag ou coleção" aria-label="Tag ou coleção"><button class="btn sm ghost" data-act="vt-bibmassa" data-k="tag">Pôr tag</button><button class="btn sm ghost" data-act="vt-bibmassa" data-k="col">Mover para coleção</button><button class="btn sm ghost" data-act="vt-bibmassa" data-k="apaga">Apagar</button><button class="btn sm ghost" data-act="vt-bibmassa" data-k="limpa">Desmarcar</button></div>` : ''}
    ${L.length ? `<div class="vt-bibg">${L.map(o => `<figure class="vt-bibi ${VT.bib.marc.has(o.id) ? 'on' : ''}"><button data-act="vt-bibusa" data-id="${o.id}" aria-label="Usar ${esc(o.nome)}"><img src="${safeImg(o.data)}" alt="${esc(o.desc || '')}"></button>
      <figcaption><input type="checkbox" data-act="vt-bibmarca" data-id="${o.id}" ${VT.bib.marc.has(o.id) ? 'checked' : ''} aria-label="Marcar ${esc(o.nome)}"> <span>${esc(o.nome)}</span> <button class="vt-lnk" data-act="vt-bibedita" data-id="${o.id}" aria-label="Padrões de ${esc(o.nome)}">✎</button> <button class="vt-lnk" data-act="vt-bibtira" data-id="${o.id}" aria-label="Apagar ${esc(o.nome)}">×</button></figcaption>${(o.tags || []).length ? `<small class="vt-bibtags">${o.tags.map(t => '#' + esc(t)).join(' ')}</small>` : ''}</figure>`).join('')}</div>`
      : `<p class="muted">${VT.bib.q || VT.bib.tag || VT.bib.col ? 'Nada com esse filtro.' : `Nenhuma imagem em ${BIB_LAB[aba].toLowerCase()} ainda. Use Adicionar.`}</p>`}` : bibEfeitosHTML()}
    ${aba === 'nota' ? bibNotasHTML() : ''}`, 'wide'); };
document.addEventListener('change', ev => { if (ev.target.id === 'vt-bibord') { VT.bib.ord = ev.target.value; A['vt-bib'](); } });
A['vt-bibmarca'] = el => { const id = el.dataset.id; VT.bib.marc.has(id) ? VT.bib.marc.delete(id) : VT.bib.marc.add(id); A['vt-bib'](); };
A['vt-bibmassa'] = async el => { const k = el.dataset.k, v = (($('#vt-bibtg') || {}).value || '').trim().replace(/^#/, ''), ids = [...VT.bib.marc];
  if (k === 'limpa') { VT.bib.marc.clear(); return A['vt-bib'](); } if ((k === 'tag' || k === 'col') && !v) { toast('Escreva a tag ou a coleção.'); return; }
  const T = await BIB.todos(); for (const o of T.filter(x => ids.includes(x.id))) { if (k === 'apaga') await BIB.tira(o.id); else { if (k === 'tag') o.tags = [...new Set([...(o.tags || []), v])]; else o.col = v; await BIB.poe(o); } }
  if (k === 'apaga') VT.bib.marc.clear(); toast(k === 'apaga' ? `${ids.length} apagada(s)` : k === 'tag' ? `Tag #${v} posta` : `Movidas para ${v}`); A['vt-bib'](); };
const _bibAddE = A['file:vt-bibadd']; A['file:vt-bibadd'] = async files => { files = [...files]; if (VT.bib.aba === 'efeito') VT.bib.aba = 'objeto'; const antes = new Set((await BIB.todos()).map(o => o.id)); await _bibAddE(files);
  if (VT.bib.col || VT.bib.tag) { for (const o of (await BIB.todos()).filter(x => !antes.has(x.id))) { if (VT.bib.col) o.col = VT.bib.col; if (VT.bib.tag) o.tags = [VT.bib.tag]; await BIB.poe(o); } A['vt-bib'](); } };
/* padrões por imagem (como o "Editar padrões" do Owlbear) */
A['vt-bibedita'] = async el => { const o = (await BIB.todos()).find(x => x.id === el.dataset.id); if (!o) return; const p = o.pad || {};
  modal(`<h3>Padrões da imagem</h3><div class="vt-bibed"><img src="${safeImg(o.data)}" alt="" style="transform:rotate(${p.rot || 0}deg)"><div>
    <input type="hidden" id="vt-pdid" value="${o.id}">
    <label class="fld"><span>Nome</span><input id="vt-pdn" value="${esc(o.nome)}"></label>
    <label class="fld"><span>Descrição (lida por leitores de tela)</span><input id="vt-pdd" value="${esc(o.desc || '')}"></label>
    <div class="vt-g"><label class="fld"><span>Tipo</span><select id="vt-pda">${BIB_ORDEM.filter(k => k !== 'efeito').map(k => `<option value="${k}" ${o.aba === k ? 'selected' : ''}>${BIB_LAB[k]}</option>`).join('')}</select></label>
      <label class="fld"><span>Tamanho (quadrados de largura)</span><input id="vt-pdq" type="number" min="0.25" step="0.25" value="${p.q || ''}" placeholder="automático"></label>
      <label class="fld"><span>Rotação (graus)</span><input id="vt-pdr" type="number" step="15" value="${p.rot || 0}"></label></div>
    <div class="vt-g"><label class="fld"><span>Coleção</span><input id="vt-pdc" value="${esc(o.col || '')}" placeholder="ex.: Ciclo Amaldiçoado"></label><label class="fld"><span>Tags (separe por vírgula)</span><input id="vt-pdt" value="${esc((o.tags || []).join(', '))}"></label></div>
    <label class="fld"><span>Texto ao inserir</span><select id="vt-pdx"><option value="">Nenhum</option><option value="nome" ${p.txt === 'nome' ? 'selected' : ''}>O nome da imagem</option></select></label>
    <label class="vt-chk"><input type="checkbox" id="vt-pdo" ${p.oculto ? 'checked' : ''}> Entra oculta (só o mestre vê)</label>
    <label class="vt-chk"><input type="checkbox" id="vt-pdtr" ${p.trava || o.aba === 'mapa' ? 'checked' : ''}> Entra travada</label>
    <div class="vt-row"><button class="btn" data-act="vt-bibsalva">Salvar padrões</button><button class="btn ghost" data-act="vt-bib">Voltar</button></div></div></div>`, 'wide'); };
A['vt-bibsalva'] = async () => { const id = $('#vt-pdid').value, o = (await BIB.todos()).find(x => x.id === id); if (!o) return; const v = s => ($(s) || {}).value || '';
  o.nome = v('#vt-pdn').trim() || o.nome; o.desc = v('#vt-pdd').trim(); o.aba = v('#vt-pda') || o.aba; o.col = v('#vt-pdc').trim(); o.tags = v('#vt-pdt').split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);
  o.pad = { q: +v('#vt-pdq') || 0, rot: +v('#vt-pdr') || 0, txt: v('#vt-pdx'), oculto: $('#vt-pdo').checked, trava: $('#vt-pdtr').checked }; await BIB.poe(o); toast('Padrões salvos'); VT.bib.aba = o.aba; A['vt-bib'](); };
/* usar uma imagem conforme o tipo e os padrões */
function vtCentroTela() { const cv = VT.cv, W = cv.width / (devicePixelRatio || 1), H = cv.height / (devicePixelRatio || 1); return [Math.round(VT.view.x + W / 2 / VT.view.z), Math.round(VT.view.y + H / 2 / VT.view.z)]; }
const _bibUsaE = A['vt-bibusa']; A['vt-bibusa'] = async el => { const o = (await BIB.todos()).find(x => x.id === el.dataset.id); if (!o) return; if (!VT.st || !$('#vt')) { toast('Abra um mapa para usar a imagem.'); return; }
  const uso = o.aba === 'mapa' || o.aba === 'token' ? (VT.bib.uso && VT.bib.uso !== 'objeto' ? VT.bib.uso : o.aba) : o.aba, p = o.pad || {};
  if (uso === 'mapa' || uso === 'token') return _bibUsaE(Object.assign({ dataset: { id: o.id } }), VT.bib.uso = uso);
  const g = VT.st.grid.size || 70, t = VT.sel && VT.st.tokens.find(x => x.id === VT.sel);
  if ((uso === 'montagem' || uso === 'anexo') && !t) { toast('Escolha um token no mapa primeiro.'); return; }
  const qDef = { objeto: 0, montagem: (t && (t.tam || 1)) * 2, anexo: 0.5, nota: 3 }[uso], q = p.q || qDef, k = q ? (q * g) / Math.max(o.w, o.h) : Math.min(1, g * 3 / Math.max(o.w, o.h));
  const w = Math.round(o.w * k), h = Math.round(o.h * k); let [x, y] = vtCentroTela();
  if (uso === 'montagem') { x = t.x; y = t.y; } if (uso === 'anexo') { const r = (t.tam || 1) * g / 2; x = Math.round(t.x + r * 0.7); y = Math.round(t.y - r * 0.7); }
  const zs = (VT.st.props || []).map(a => a.z || 0), pr = { id: uid(), url: o.data, nome: o.nome, x, y, w, h, rot: p.rot || 0, z: uso === 'montagem' ? Math.min(0, ...zs) - 1 : 9999, oculto: !!p.oculto, trava: !!p.trava, tipo: uso };
  if (t && (uso === 'montagem' || uso === 'anexo')) pr.preso = t.id; VT.propSel = pr.id; vtOp({ t: 'prop+', o: pr });
  if (p.txt === 'nome') vtOp({ t: 'txt+', o: { id: uid(), txt: o.nome, x, y: Math.round(y + h / 2 + 16), tam: 18, cor: '#ffffff', rot: 0, z: 9999, trava: false, oculto: !!p.oculto, preso: pr.preso } });
  toast(uso === 'montagem' ? `Montagem sob ${t.nome}: anda com o token` : uso === 'anexo' ? `Anexo preso a ${t.nome}` : 'Imagem no mapa'); closeModal(); vtDesenha(); vtPainel(); };
/* efeitos prontos = áreas de técnica */
A['vt-efusa'] = el => { const e = EFEITOS[+el.dataset.i]; if (!e || !VT.st || !$('#vt')) { toast('Abra um mapa para pôr o efeito.'); return; } if (!vtPode('areas')) { toast('O mestre não liberou áreas.'); return; }
  const m = +(($('#vt-efm') || {}).value) || e.m, g = VT.st.grid.size || 70, t = VT.sel && VT.st.tokens.find(x => x.id === VT.sel), [cx, cy] = vtCentroTela(), x = t ? t.x : cx, y = t ? t.y : cy;
  const a = { id: uid(), f: e.f, x, y, ang: 0, L: m / vtEsc() * g, m, cor: e.cor, nome: e.n }; vtOp({ t: 'area+', a }); VT.areaSel = a.id; VT.tool = 'area'; closeModal(); vtDesenha(); vtPainel(); toast(`${e.n}: ${fmtN(m)} m. Gire e confira quem está dentro em Áreas.`); };
/* notas coloridas (texto com fundo, título e lista) */
A['vt-notanova'] = el => { const txt = (($('#vt-notat') || {}).value || '').trim(); if (!txt) { toast('Escreva o texto da nota.'); $('#vt-notat') && $('#vt-notat').focus(); return; } if (!VT.st || !$('#vt')) { toast('Abra um mapa para pôr a nota.'); return; }
  const [x, y] = vtCentroTela(), o = { id: uid(), txt, x, y, tam: 18, cor: '#1c1917', fundo: el.dataset.cor, rot: 0, z: 9999, trava: false, oculto: !!($('#vt-notao') || {}).checked }; VT.txtSel = o.id; VT.tool = 'texto'; vtOp({ t: 'txt+', o }); closeModal(); vtDesenha(); vtPainel(); };
function vtNotaLinhas(o) { return String(o.txt || '').split('\n').map((l, i) => { const li = /^\s*[-*]\s+/.test(l); return { t: li ? '• ' + l.replace(/^\s*[-*]\s+/, '') : l.replace(/^#+\s*/, ''), tit: i === 0 && !!o.fundo || /^#\s/.test(l) }; }); }
function vtTxtCaixa(c, o) { const tam = o.tam || 22; if (!o.fundo && !/\n/.test(o.txt || '')) { c.font = `700 ${tam}px system-ui,sans-serif`; return { w: c.measureText(o.txt || '').width, h: tam }; }
  const L = vtNotaLinhas(o); let w = 0; L.forEach(l => { c.font = `${l.tit ? 700 : 500} ${l.tit ? tam * 1.15 : tam}px system-ui,sans-serif`; w = Math.max(w, c.measureText(l.t).width); }); const pad = o.fundo ? tam * 0.8 : 0;
  return { w: Math.max(o.fundo ? tam * 8 : 0, w + pad * 2), h: L.reduce((s, l) => s + (l.tit ? tam * 1.15 : tam) * 1.3, 0) + pad * 2, pad, L }; }
function vtTxtDesenha(c, o, z) { c.save(); c.translate(o.x, o.y); c.rotate((o.rot || 0) * Math.PI / 180); c.globalAlpha = o.oculto ? 0.5 : 1; const tam = o.tam || 22, b = vtTxtCaixa(c, o);
  if (!b.L) { c.font = `700 ${tam}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(o.txt, 0, 0); c.fillStyle = o.cor || '#fff'; c.fillText(o.txt, 0, 0); }
  else { if (o.fundo) { c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 10; c.shadowOffsetY = 3; c.fillStyle = o.fundo; c.beginPath(); c.roundRect ? c.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 6) : c.rect(-b.w / 2, -b.h / 2, b.w, b.h); c.fill(); c.shadowColor = 'transparent'; }
    let y = -b.h / 2 + b.pad; c.textAlign = 'left'; c.textBaseline = 'top'; b.L.forEach(l => { const s = l.tit ? tam * 1.15 : tam; c.font = `${l.tit ? 700 : 500} ${s}px system-ui,sans-serif`; if (!o.fundo) { c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(l.t, -b.w / 2, y); } c.fillStyle = o.fundo ? (o.cor && o.cor !== '#ffffff' ? o.cor : '#1c1917') : (o.cor || '#fff'); c.fillText(l.t, -b.w / 2 + b.pad, y); y += s * 1.3; }); }
  if ((VT.txtSel === o.id || VT.multi.has(o.id)) && vtGM()) { c.strokeStyle = '#38bdf8'; c.lineWidth = 1.5 / z; c.globalAlpha = 1; c.strokeRect(-b.w / 2 - 4, -b.h / 2 - 4, b.w + 8, b.h + 8); } c.restore(); }
/* painel: texto das notas em várias linhas, cor de fundo, trocar imagem do objeto, atalhos para a biblioteca */
fmExt.depois('vtPainel', 'vtt:painelE', function () { const s = $('#vt-side'), st = VT.st; if (!s || !st) return; const gm = vtGM();
  const ti = s.querySelector('input[data-vt="txtset"][data-k="txt"]'), o = ti && st.textos.find(x => x.id === VT.txtSel);
  if (ti && o) { const ta = document.createElement('textarea'); ta.rows = Math.min(8, Math.max(2, String(o.txt).split('\n').length + 1)); ta.dataset.vt = 'txtset'; ta.dataset.k = 'txt'; ta.value = o.txt; ti.replaceWith(ta);
    ta.closest('.vt-g') && ta.closest('.vt-g').insertAdjacentHTML('afterend', `<div class="vt-row wrap" role="group" aria-label="Fundo da nota"><span class="muted sm">Fundo:</span><button class="vt-notac sem ${!o.fundo ? 'on' : ''}" data-act="vt-notafundo" data-cor="" aria-label="Sem fundo">∅</button>${NOTA_CORES.map(([n, c]) => `<button class="vt-notac ${o.fundo === c ? 'on' : ''}" style="background:${c}" data-act="vt-notafundo" data-cor="${c}" aria-label="Fundo ${n}"></button>`).join('')}</div>`); }
  const objC = [...s.querySelectorAll('.vt-card')].find(x => /^Objetos/.test((x.querySelector('h4') || {}).textContent || '')), pr = (st.props || []).find(x => x.id === VT.propSel);
  if (objC && gm) objC.insertAdjacentHTML('beforeend', `<div class="vt-row wrap">${pr ? `<button class="btn sm ghost" data-act="vt-trocaimg">Trocar imagem</button>${pr.tipo ? `<span class="muted sm">${BIB_LAB[pr.tipo] || ''}</span>` : ''}` : ''}<button class="btn sm ghost" data-act="vt-bib" data-aba="efeito" data-uso="">Efeitos prontos</button><button class="btn sm ghost" data-act="vt-bib" data-aba="nota" data-uso="">Notas</button></div>`);
  const tk = st.tokens.find(x => x.id === VT.sel), card = [...s.querySelectorAll('.vt-card')].find(c => c.querySelector('h3')), det = card && card.querySelector('details.vt-det');
  if (det && gm && tk) det.insertAdjacentHTML('beforeend', '<div class="vt-row wrap"><button class="btn sm ghost" data-act="vt-bib" data-aba="montagem" data-uso="">Montagem</button><button class="btn sm ghost" data-act="vt-bib" data-aba="anexo" data-uso="">Anexo</button></div>'); });
A['vt-notafundo'] = el => { if (!VT.txtSel) return; const o = VT.st.textos.find(x => x.id === VT.txtSel), set = { fundo: el.dataset.cor || null }; if (o) set.cor = el.dataset.cor ? (o.cor === '#ffffff' ? '#1c1917' : o.cor) : (o.cor === '#1c1917' ? '#ffffff' : o.cor); vtOp({ t: 'txt~', id: VT.txtSel, set }); vtDesenha(); vtPainel(); };
A['vt-trocaimg'] = () => { VT.troca = VT.propSel; A['vt-bib']({ dataset: { aba: ((VT.st.props || []).find(x => x.id === VT.propSel) || {}).tipo || 'objeto', uso: '' } }); };
const _bibUsaT = A['vt-bibusa']; A['vt-bibusa'] = async el => { if (VT.troca && VT.st) { const pr = (VT.st.props || []).find(x => x.id === VT.troca), o = (await BIB.todos()).find(x => x.id === el.dataset.id); VT.troca = null;
    if (pr && o) { const k = Math.max(pr.w, pr.h) / Math.max(o.w, o.h); vtOp({ t: 'prop~', id: pr.id, set: { url: o.data, nome: o.nome, w: Math.round(o.w * k), h: Math.round(o.h * k) } }); closeModal(); vtDesenha(); vtPainel(); toast('Imagem trocada'); return; } }
  return _bibUsaT(el); };
/* busca global (Ctrl+K), como a lupa do Dock */
VT.busca = { q: '' };
A['vt-busca'] = async () => { const q = norm(VT.busca.q || ''), naMapa = !!($('#vt') && VT.st), T = await BIB.todos().catch(e => (fmLog('vtt.js:942', e), [])), tags = bibTags(T);
  const fichas = ['char', 'threat', 'summon', 'campaign', 'mapa'].flatMap(k => list(k).map(e => ({ k, e }))).filter(({ e }) => q && norm(e.nome || '').includes(q)).slice(0, 12);
  const rota = { char: 'ficha', threat: 'ameaca', summon: 'invocacao', campaign: 'campanha', mapa: 'mapa' }, rot = { char: 'Ficha', threat: 'Ameaça', summon: 'Invocação', campaign: 'Campanha', mapa: 'Mapa' };
  const imgs = q ? T.filter(o => norm(o.nome).includes(q) || (o.tags || []).some(t => norm(t) === q || norm(t).includes(q))).slice(0, 18) : [];
  const noMapa = naMapa && q ? [...VT.st.tokens.filter(vtVisivel).map(t => ({ t, k: 'Token' })), ...(VT.st.textos || []).filter(o => vtGM() || !o.oculto).map(t => ({ t, k: 'Texto', n: String(t.txt).split('\n')[0] }))].filter(x => norm(x.n || x.t.nome || '').includes(q)).slice(0, 10) : [];
  const vazio = q && !fichas.length && !imgs.length && !noMapa.length;
  modal(`<h3>Buscar</h3><input id="vt-buscaq" value="${esc(VT.busca.q)}" placeholder="Nome de ficha, token, imagem ou tag" aria-label="Buscar em tudo" autocomplete="off">
    ${!q ? (tags.length ? `<p class="muted sm">Tags da biblioteca:</p><div class="vt-row wrap">${tags.map(t => `<button class="chip" data-act="vt-buscatag" data-tag="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : '<p class="muted sm">Digite para buscar fichas, ameaças, campanhas, mapas, tokens e imagens.</p>') : ''}
    ${noMapa.length ? `<h4>Neste mapa</h4><ul class="vt-busl">${noMapa.map(x => `<li><button class="vt-lnk" data-act="vt-buscavai" data-id="${x.t.id}">${esc(x.n || x.t.nome)}</button> <span class="vt-selo">${x.k}</span></li>`).join('')}</ul>` : ''}
    ${fichas.length ? `<h4>No site</h4><ul class="vt-busl">${fichas.map(({ k, e }) => `<li><a href="#${rota[k]}-${e.id}" data-act="close-modal">${esc(e.nome || 'Sem nome')}</a> <span class="vt-selo">${rot[k]}</span></li>`).join('')}</ul>` : ''}
    ${imgs.length ? `<h4>Na biblioteca</h4><div class="vt-bibg">${imgs.map(o => `<figure class="vt-bibi"><button data-act="${naMapa ? 'vt-bibusa' : 'vt-bib'}" data-id="${o.id}" data-aba="${o.aba}" aria-label="${naMapa ? 'Usar' : 'Abrir'} ${esc(o.nome)}"><img src="${safeImg(o.data)}" alt=""></button><figcaption><span>${esc(o.nome)}</span> <span class="vt-selo">${BIB_LAB[o.aba] || o.aba}</span></figcaption></figure>`).join('')}</div>` : ''}
    ${vazio ? '<p class="muted">Nada encontrado com esse nome.</p>' : ''}`, 'wide');
  const i = $('#vt-buscaq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };
A['vt-buscatag'] = el => { VT.busca.q = el.dataset.tag; A['vt-busca'](); };
A['vt-buscavai'] = el => { const id = el.dataset.id, t = VT.st.tokens.find(x => x.id === id) || (VT.st.textos || []).find(x => x.id === id); if (!t) return; if (VT.st.tokens.includes(t)) VT.sel = id; else { VT.txtSel = id; VT.tool = 'texto'; } closeModal(); vtCentraEm(t); vtDesenha(); vtPainel(); };
document.addEventListener('input', ev => { if (ev.target.id !== 'vt-buscaq') return; VT.busca.q = ev.target.value; clearTimeout(VT.buscaT); VT.buscaT = setTimeout(() => A['vt-busca'](), 200); });
document.addEventListener('keydown', ev => { if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && ev.key.toLowerCase() === 'k') { ev.preventDefault(); VT.busca.q = ''; A['vt-busca'](); } });
/* ---------- bloco D: grade isométrica/dimétrica e edição de desenhos ---------- */
/* losangos: largura g; altura g/√3 (isométrica) ou g/2 (dimétrica). Coordenadas (i, j) da grade: i = x/(g/2)·½ + y/h, j = y/h − x/g */
const vtIsoT = st => st.grid.tipo === 'iso' || st.grid.tipo === 'dim';
function vtIso(st) { const g = st.grid.size || 70, h = st.grid.tipo === 'dim' ? g / 2 : g / S3;
  return { g, h, ij: (x, y) => [x / g + y / h, y / h - x / g], px: (i, j) => [(i - j) * g / 2, (i + j) * h / 2] }; }
function vtCelN(st, q) { const n = /^hex/.test(st.grid.tipo || '') ? 'hexágono' : vtIsoT(st) ? 'losango' : 'quadrado'; return `${n}${q === 1 ? '' : 's'}`; }
const _encD = vtEncaixa; vtEncaixa = function (st, x, y, tam) { if (!vtIsoT(st) || st.grid.encaixe === false) return _encD(st, x, y, tam); const I = vtIso(st), [i, j] = I.ij(x, y), off = (tam || 1) % 2 ? 0.5 : 0;
  return I.px(Math.round(i - off) + off, Math.round(j - off) + off).map(Math.round); };
const _medeD = vtMede; vtMede = function (st, x0, y0, x1, y1) { if (!vtIsoT(st)) return _medeD(st, x0, y0, x1, y1); const I = vtIso(st), [a, b] = I.ij(x0, y0), [c, d] = I.ij(x1, y1), di = Math.round(Math.abs(c - a)), dj = Math.round(Math.abs(d - b)), md = st.grid.medida || 'cheb';
  const q = md === 'manh' ? di + dj : md === 'alt' ? Math.max(di, dj) + Math.floor(Math.min(di, dj) / 2) : md === 'eucl' ? Math.round(Math.hypot(c - a, d - b) * 10) / 10 : Math.max(di, dj); return { q, m: Math.round(q * vtEsc(st) * 10) / 10 }; };
const _gradeD = vtGradeHex; vtGradeHex = function (c, st, bw, bh, z) { if (!vtIsoT(st)) return _gradeD(c, st, bw, bh, z); const I = vtIso(st), { g, h } = I;
  c.save(); c.beginPath(); c.rect(0, 0, bw, bh); c.clip(); c.strokeStyle = st.grid.cor || '#fff'; c.globalAlpha = st.grid.alpha ?? 0.18; c.lineWidth = (st.grid.largura || 1) / z; c.beginPath();
  const iMax = Math.ceil(bw / g + bh / h), jMin = Math.floor(-bw / g), jMax = Math.ceil(bh / h);
  for (let k = 0; k <= iMax; k++) { c.moveTo(k * g, 0); c.lineTo((k - bh / h) * g, bh); }   /* i = k */
  for (let k = jMin; k <= jMax; k++) { c.moveTo(-k * g, 0); c.lineTo((bh / h - k) * g, bh); } /* j = k */
  c.stroke(); c.restore(); c.globalAlpha = 1; };
/* desenhos: tocar seleciona; mudar cor, espessura, preenchimento, mover, apagar (mestre ou autor) */
fmExt.envolve('vtAplica', 'vtt:aplD', _aplD => function (st, op) {
  if (op.t === 'draw~' || op.t === 'draw-') { vtNorm(st); const d = (st.desenhos || []).find(x => x.id === op.id); if (!d) return;
    if (op.t === 'draw-') { st.desenhos = st.desenhos.filter(x => x.id !== op.id); return; }
    const { dx, dy, ...set } = op.set || {}; if (dx || dy) { if (d.p) d.p = d.p.map((v, i) => Math.round(v + (i % 2 ? dy || 0 : dx || 0))); else { d.x0 += dx || 0; d.x1 += dx || 0; d.y0 += dy || 0; d.y1 += dy || 0; } } Object.assign(d, set); return; }
  return _aplD(st, op); });
const vtPodeDes = d => !!d && (vtGM() || (d.autor && d.autor === VT_ME));
function vtDistPts(px, py, ax, ay, bx, by) { const vx = bx - ax, vy = by - ay, L = vx * vx + vy * vy, t = L ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / L)) : 0; return Math.hypot(px - ax - t * vx, py - ay - t * vy); }
function vtDesAcerta(d, x, y, tol) { tol += (d.w || 4) / 2;
  if (d.p) { for (let i = 2; i < d.p.length; i += 2) if (vtDistPts(x, y, d.p[i - 2], d.p[i - 1], d.p[i], d.p[i + 1]) <= tol) return true; return false; }
  if (d.f === 'linha') return vtDistPts(x, y, d.x0, d.y0, d.x1, d.y1) <= tol;
  if (d.f === 'circ') { const r = Math.hypot(d.x1 - d.x0, d.y1 - d.y0), q = Math.hypot(x - d.x0, y - d.y0); return d.fill ? q <= r + tol : Math.abs(q - r) <= tol; }
  const x0 = Math.min(d.x0, d.x1), x1 = Math.max(d.x0, d.x1), y0 = Math.min(d.y0, d.y1), y1 = Math.max(d.y0, d.y1), dentro = x >= x0 - tol && x <= x1 + tol && y >= y0 - tol && y <= y1 + tol;
  if (!dentro) return false; if (d.fill || d.f === 'tri') return true; return x <= x0 + tol || x >= x1 - tol || y <= y0 + tol || y >= y1 - tol; }
function vtDesCaixa(d) { const xs = d.p ? d.p.filter((_, i) => !(i % 2)) : d.f === 'circ' ? [d.x0 - Math.hypot(d.x1 - d.x0, d.y1 - d.y0), d.x0 + Math.hypot(d.x1 - d.x0, d.y1 - d.y0)] : [d.x0, d.x1], ys = d.p ? d.p.filter((_, i) => i % 2) : d.f === 'circ' ? [d.y0 - Math.hypot(d.x1 - d.x0, d.y1 - d.y0), d.y0 + Math.hypot(d.x1 - d.x0, d.y1 - d.y0)] : [d.y0, d.y1];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
function vtDesEm(wx, wy) { const L = (VT.st.desenhos || []).slice().reverse(); return L.find(d => vtDesAcerta(d, wx, wy, 6 / VT.view.z)) || null; }
/* toque: sobre o desenho escolhido arrasta; toque curto escolhe outro desenho */
document.addEventListener('pointerdown', ev => { if (ev.target.id !== 'vt-cv' || VT.tool !== 'desenho' || !VT.st || ev.button > 0) return; const r = ev.target.getBoundingClientRect(), [wx, wy] = vtMundo(ev.clientX - r.left, ev.clientY - r.top);
  VT.desToque = { x: ev.clientX, y: ev.clientY, wx, wy };
  const d = VT.desSel && (VT.st.desenhos || []).find(x => x.id === VT.desSel); if (!d || !vtPodeDes(d) || !vtDesAcerta(d, wx, wy, 8 / VT.view.z)) return;
  ev.stopImmediatePropagation(); ev.preventDefault(); const orig = JSON.parse(JSON.stringify(d)); let dx = 0, dy = 0;
  const mv = e => { const [a, b] = vtMundo(e.clientX - r.left, e.clientY - r.top); dx = Math.round(a - wx); dy = Math.round(b - wy); Object.assign(d, JSON.parse(JSON.stringify(orig))); if (d.p) d.p = d.p.map((v, i) => v + (i % 2 ? dy : dx)); else { d.x0 += dx; d.x1 += dx; d.y0 += dy; d.y1 += dy; } VT.opVer = (VT.opVer | 0) + 1; vtDesenha(); };
  const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); Object.assign(d, orig); if (orig.p) d.p = orig.p; VT.desToque = null; VT.opVer = (VT.opVer | 0) + 1; if (dx || dy) vtOp({ t: 'draw~', id: d.id, set: { dx, dy } }); vtDesenha(); };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); }, true);
document.addEventListener('pointerup', ev => { const t = VT.desToque; if (!t || VT.tool !== 'desenho' || !VT.st) return; VT.desToque = null; if (Math.hypot(ev.clientX - t.x, ev.clientY - t.y) > 5) return;
  const d = vtDesEm(t.wx, t.wy), antes = VT.desSel; VT.desSel = d && vtPodeDes(d) ? d.id : null; if (antes !== VT.desSel || d) { vtDesenha(); vtPainel(); } });
fmExt.depois('vtPinta', 'vtt:pintaD', function () { const st = VT.st, c = VT.cx, d = VT.desSel && st && (st.desenhos || []).find(x => x.id === VT.desSel); if (!d || VT.tool !== 'desenho' || !c) return;
  const z = VT.view.z, [x0, y0, x1, y1] = vtDesCaixa(d), p = (d.w || 4) / 2 + 6; c.save(); c.translate(-VT.view.x * z, -VT.view.y * z); c.scale(z, z); c.setLineDash([6 / z, 4 / z]); c.strokeStyle = '#38bdf8'; c.lineWidth = 1.5 / z; c.strokeRect(x0 - p, y0 - p, x1 - x0 + 2 * p, y1 - y0 + 2 * p); c.restore(); });
fmExt.depois('vtPainel', 'vtt:painelD', function () { const s = $('#vt-side'), st = VT.st; if (!s || !st || VT.tool !== 'desenho') return; const d = VT.desSel && (st.desenhos || []).find(x => x.id === VT.desSel);
  const card = [...s.querySelectorAll('.vt-card')].find(x => /^Desenho/.test((x.querySelector('h4') || {}).textContent || '')); if (!card) return;
  if (!d) { card.insertAdjacentHTML('beforeend', '<p class="muted sm">Toque num desenho para escolher e mudar cor, espessura, preenchimento ou posição.</p>'); return; }
  const forma = !d.p && d.f !== 'linha';
  card.insertAdjacentHTML('beforeend', `<div class="vt-desed"><h4>Desenho escolhido</h4><div class="vt-row wrap" role="group" aria-label="Cor do desenho">${['#e11d48', '#f59e0b', '#22c55e', '#38bdf8', '#a78bfa', '#ffffff', '#111111'].map(c => `<button class="vt-cor ${d.c === c ? 'on' : ''}" style="background:${c}" data-act="vt-descor" data-c="${c}" aria-label="Cor ${c}"></button>`).join('')}</div>
    <div class="vt-row wrap"><label class="fld" style="max-width:9rem"><span>Espessura</span><input type="number" min="1" max="40" data-vt="desset" data-k="w" value="${d.w || 4}"></label>${forma ? `<label class="vt-chk"><input type="checkbox" data-vt="desset" data-k="fill" ${d.fill ? 'checked' : ''}> Preenchido</label>` : ''}</div>
    <p class="muted sm">Arraste o desenho para mover.</p><div class="vt-row wrap"><button class="btn sm ghost" data-act="vt-des-">Apagar este desenho</button><button class="btn sm ghost" data-act="vt-desnada">Soltar</button></div></div>`); });
A['vt-descor'] = el => { if (!VT.desSel) return; vtOp({ t: 'draw~', id: VT.desSel, set: { c: el.dataset.c } }); vtDesenha(); vtPainel(); };
A['vt-desset'] = el => { if (!VT.desSel) return; const k = el.dataset.k, v = el.type === 'checkbox' ? el.checked : Math.max(1, Math.min(40, +el.value || 4)); vtOp({ t: 'draw~', id: VT.desSel, set: { [k]: v } }); vtDesenha(); };
A['vt-des-'] = () => { if (!VT.desSel) return; vtOp({ t: 'draw-', id: VT.desSel }); VT.desSel = null; vtDesenha(); vtPainel(); };
A['vt-desnada'] = () => { VT.desSel = null; vtDesenha(); vtPainel(); };
document.addEventListener('keydown', ev => { if (!$('#vt') || !VT.desSel || VT.tool !== 'desenho' || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return; if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); A['vt-des-'](); } else if (ev.key === 'Escape') A['vt-desnada'](); });
/* ---------- melhorias contínuas ---------- */
/* navegadores sem overflow:clip: se o contêiner da mesa rolar, volta ao lugar */
document.addEventListener('scroll', ev => { const t = ev.target; if (t && t.id === 'vt' && (t.scrollTop || t.scrollLeft)) { t.scrollTop = 0; t.scrollLeft = 0; } }, true);
/* contador de operações: invalida o cache da camada de base */
fmExt.antes('vtAplica', 'vtt:aplV', function (st, op) { VT.opVer = (VT.opVer | 0) + 1; });
/* celular: foco (teclado, leitor de tela) num controle do painel recolhido abre o painel, em vez de rolar a mesa */
document.addEventListener('focusin', ev => { const s = $('#vt-side'); if (!s || !s.contains(ev.target) || ev.target.classList.contains('vt-alca') || s.classList.contains('on')) return; if (matchMedia('(max-width:760px)').matches) s.classList.add('on'); });
/* tabelas que rolam de lado: focaTabelas foi para o vtt-carga.js (F8: vale em todas as telas) */
/* névoa dinâmica revela sem passar por operação: invalida o cache da névoa */
const _explV = vtExplora; vtExplora = function () { const r = _explV.apply(this, arguments); VT.opVer = (VT.opVer | 0) + 1; return r; };
/* régua com pontos intermediários: Espaço (ou parar o dedo por 0,7 s) fixa um ponto e a medida continua dali; mostra o total */
function vtReguaPonto() { const dg = VT.drag; if (!dg || dg.k !== 'regua') return false; if (Math.hypot(dg.x1 - dg.x0, dg.y1 - dg.y0) < (VT.st.grid.size || 70) / 3) return false;
  (dg.way = dg.way || []).push([dg.x0, dg.y0]); dg.x0 = dg.x1; dg.y0 = dg.y1; try { navigator.vibrate && navigator.vibrate(15); } catch (e) { fmLog('vtt.js:1028', e); } vtDesenha(); return true; }
document.addEventListener('keydown', ev => { if (ev.code !== 'Space' || !VT.drag || VT.drag.k !== 'regua') return; ev.preventDefault(); vtReguaPonto(); }, true);
document.addEventListener('pointermove', () => { if (!VT.drag || VT.drag.k !== 'regua') return; clearTimeout(VT.reguaT); VT.reguaT = setTimeout(vtReguaPonto, 700); });
document.addEventListener('pointerup', () => clearTimeout(VT.reguaT));
fmExt.depois('vtPinta', 'vtt:pintaR', function () { const dg = VT.drag, c = VT.cx, st = VT.st; if (!dg || dg.k !== 'regua' || !dg.way || !dg.way.length || !c || !st) return;
  const P = [...dg.way, [dg.x0, dg.y0]]; let tot = 0, q = 0; c.save(); c.setTransform(devicePixelRatio || 1, 0, 0, devicePixelRatio || 1, 0, 0); c.strokeStyle = '#facc15'; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath();
  P.forEach(([x, y], i) => { const [a, b] = vtTela(x, y); i ? c.lineTo(a, b) : c.moveTo(a, b); if (i) { const m = vtMede(st, P[i - 1][0], P[i - 1][1], x, y); tot += m.m; q += m.q; } }); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#facc15'; dg.way.forEach(([x, y]) => { const [a, b] = vtTela(x, y); c.beginPath(); c.arc(a, b, 5, 0, Math.PI * 2); c.fill(); });
  const ult = vtMede(st, dg.x0, dg.y0, dg.x1, dg.y1); tot += ult.m; q += ult.q; const [e2, f] = vtTela(dg.x1, dg.y1), txt = `Total ${fmtN(Math.round(tot * 10) / 10)} m (${fmtN(Math.round(q * 10) / 10)} ${vtCelN(st, q)})`;
  c.font = '700 14px system-ui,sans-serif'; const tw = c.measureText(txt).width; c.fillStyle = 'rgba(0,0,0,.8)'; c.fillRect(e2 + 10, f + 14, tw + 12, 24); c.fillStyle = '#fde68a'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, e2 + 16, f + 26); c.restore(); });
fmExt.depois('vtPainel', 'vtt:painelR', function () { const s = $('#vt-side'); if (!s || VT.tool !== 'regua' || s.querySelector('.vt-reguadica')) return; const alca = s.querySelector('.vt-alca'), h = '<section class="vt-card vt-reguadica"><h4>Régua</h4><p class="muted sm">Arraste para medir. Para fazer um caminho com curvas, aperte Espaço (no celular, pare o dedo por um instante) em cada ponto; o total aparece embaixo.</p></section>'; alca ? alca.insertAdjacentHTML('afterend', h) : s.insertAdjacentHTML('afterbegin', h); });
/* ---------- mesa imersiva (como abrir uma sala do Owlbear) ----------
   #mapas abre direto o último mapa em tela cheia; tudo o que ficava na página (criar, importar, entrar por link,
   trocar de mapa, conta, tema) vira o menu da sala e a barra de baixo (Dock) */
const vtUltimo = () => { try { return localStorage.getItem('fm:ultimoMapa') || ''; } catch (e) { return ''; } };
V.mapas = () => '<div class="page"><p class="muted">Abrindo a mesa…</p></div>';
AFTER.mapas = () => { let m = ent(vtUltimo()); if (!m || m.deleted || m.kind !== 'mapa') m = list('mapa')[0]; if (!m) { m = vtNovo(); m.nome = 'Primeiro mapa'; save(m); }
  S.cur = m.id; location.replace('#mapa-' + m.id); };
fmExt.depois('decorate', 'vtt:decImers', function (base) { const im = base === 'mapa' || base === 'vtt'; document.body.classList.toggle('vt-imersivo', im);
  if (base === 'mapa' && VT.id) try { localStorage.setItem('fm:ultimoMapa', VT.id); } catch (e) { fmLog('vtt.js:1047', e); } });
/* barra de cima: o "←" vira o menu da sala; embaixo do mapa, o Dock com os mesmos atalhos do Owlbear */
const VT_DOCK = [['busca', 'Buscar', '⌕'], ['cenas', 'Cenas', '▤'], ['mapa', 'Mapas', '▦'], ['objeto', 'Adereços', '❖'], ['montagem', 'Montagens', '♞'], ['personagens', 'Personagens', '☺'], ['anexo', 'Anexos', '◉'], ['nota', 'Notas', '✎'], ['efeito', 'Efeitos', '✺']];
/* F9: o botão do menu da sala (no lugar da seta ←) e a barra de baixo já vêm no vtShell (VT_DOCK acima) */
A['vt-dock'] = el => { const k = el.dataset.k;
  if (k === 'busca') { VT.busca.q = ''; return A['vt-busca'](); }
  if (k === 'cenas') return A['vt-cenas']();
  if (k === 'personagens') return A['vt-add']();
  A['vt-bib']({ dataset: { aba: k, uso: '' } }); };
/* menu da sala */
A['vt-menu'] = () => { const gm = vtGM(), e = VT.id && ent(VT.id), aoVivo = !!VT.sid; vtMenuCss();
  /* grupos com título curto; só um botão em vinho (o principal do grupo "Jogar com a mesa") */
  const jogar = aoVivo ? `<button class="btn vt-mprinc" data-act="vt-link">Copiar o link da mesa</button><p class="vt-mfrase">${gm ? 'Mande o link para os jogadores. Eles veem as mudanças ao vivo.' : 'Mande o link para quem vai jogar com você.'}</p>`
    : e && gm ? '<button class="btn vt-mprinc" data-act="vt-abrir">Abrir para a mesa</button><p class="vt-mfrase">Os jogadores entram pelo link, sem conta, e veem as mudanças ao vivo.</p>' : '';
  const g = (k, t, h) => `<section class="vt-mgrp" data-grp="${k}" aria-labelledby="vt-mg-${k}"><h4 id="vt-mg-${k}">${t}</h4><div class="vt-mgb">${h}</div></section>`;
  modal(`<h3>${esc((VT.st && VT.st.nome) || 'Mesa')}</h3><p class="muted sm">${aoVivo ? (gm ? 'Ao vivo, você é o mestre.' : 'Ao vivo, você é jogador.') : 'Só neste aparelho.'}</p>
    <div class="vt-menu">
      ${jogar ? g('jogar', 'Jogar com a mesa', jogar) : ''}
      ${g('mapas', 'Mapas', `<button class="btn ghost" data-act="vt-cenas">Mapas e cenas</button>
        <button class="btn ghost" data-act="vt-novo">Novo mapa</button>
        <label class="btn ghost">Importar mapa<input type="file" accept=".json,.owlbear,.ob2,application/json" data-file="vt-import" hidden></label>
        ${e && gm ? '<button class="btn ghost" data-act="vt-export">Baixar cópia do mapa</button>' : ''}
        <button class="btn ghost" data-act="vt-entrar">Entrar num mapa com um link</button>`)}
      ${g('sala', 'Sala', '<button class="btn ghost" data-act="vt-ajuda">Ajuda e atalhos</button>')}
      ${g('site', 'Site', `<button class="btn ghost" data-act="acct">Conta</button>
        <button class="btn ghost" data-act="theme">Trocar tema</button>
        <a class="btn ghost" href="#portao" data-act="close-modal">Voltar ao site</a>`)}
    </div>`); };
/* link com data-act="close-modal" (Voltar ao site, cenas, busca): o clique geral cancela a navegação do <a>, então fecha e segue o href */
const _vtFechaIr = A['close-modal']; A['close-modal'] = function (el) { const r = _vtFechaIr.apply(this, arguments); const h = el && el.tagName === 'A' && el.getAttribute('href');
  if (h && h[0] === '#' && h.length > 1 && location.hash !== h) location.hash = h; return r; };
/* estilo dos grupos do menu (injetado uma vez; segue a paleta da sala) */
function vtMenuCss() { if (document.getElementById('vt-menu-css')) return; const st = document.createElement('style'); st.id = 'vt-menu-css';
  st.textContent = `#modal .vt-menu{display:grid;gap:.9rem;margin-top:.5rem}
#modal .vt-mgrp{margin:0;padding:0;border:0}
#modal .vt-mgrp+.vt-mgrp{padding-top:.75rem;border-top:1px solid var(--ds-mesa-borda)}
#modal .vt-mgrp h4{margin:0 0 .4rem;font:700 .86rem/1.2 var(--guia-fonte,inherit);color:var(--ds-mesa-tx2)}
#modal .vt-mgb{display:grid;grid-template-columns:repeat(auto-fill,minmax(10.5rem,1fr));gap:.4rem}
#modal .vt-mgb .btn{margin:0;min-height:44px;justify-content:flex-start;text-align:left}
#modal .vt-mgrp[data-grp=jogar] .vt-mgb{grid-template-columns:1fr}
body #modal .vt-menu .vt-mgrp[data-grp=jogar] .vt-mprinc{justify-content:center;font-weight:700;min-height:48px}
#modal .vt-mfrase{margin:0;font-size:.88rem;line-height:1.4;color:var(--ds-mesa-tx2)}
#modal .vt-mgrp[data-grp=sala] .cfg-atalho{margin-left:auto}`;
  document.head.appendChild(st); }
/* Cenas: a lista de mapas, como a bandeja de cenas do Owlbear */
A['vt-cenas'] = () => { const L = list('mapa'), cps = Object.fromEntries(list('campaign').map(c => [c.id, c.nome || 'Campanha']));
  modal(`<h3>Mapas e cenas</h3><div class="vt-row wrap"><button class="btn sm" data-act="vt-novo">Novo mapa</button><label class="btn sm ghost">Importar<input type="file" accept=".json,.owlbear,.ob2,application/json" data-file="vt-import" hidden></label><button class="btn sm ghost" data-act="vt-entrar">Entrar com link</button></div>
    ${L.length ? `<ul class="vt-cenas">${L.map(m => `<li class="${m.id === VT.id ? 'on' : ''}"><a href="#mapa-${m.id}" data-act="close-modal"${m.id === VT.id ? ' aria-current="page"' : ''}><b>${esc(m.nome || 'Sem nome')}</b><small>${(m.tokens || []).length} token(s)${m.vtt ? ' · aberto para a mesa' : ''}</small></a>
      <button class="vt-lnk" data-act="vt-cenanome" data-id="${m.id}" aria-label="Renomear ${esc(m.nome || 'mapa')}">✎</button>${m.id !== VT.id ? `<button class="vt-lnk" data-act="vt-cenatira" data-id="${m.id}" aria-label="Apagar ${esc(m.nome || 'mapa')}">×</button>` : ''}</li>`).join('')}</ul>` : '<p class="muted">Nenhum mapa ainda.</p>'}
    <div id="vt-cenaed"></div>`, 'wide'); };
A['vt-cenanome'] = el => { const m = ent(el.dataset.id); if (!m) return; $('#vt-cenaed').innerHTML = `<form data-form="vt-cenanome" class="vt-row"><input type="hidden" name="id" value="${m.id}"><label class="fld" style="flex:1"><span>Novo nome</span><input name="n" value="${esc(m.nome || '')}" required></label><button class="btn sm">Salvar</button></form>`; $('#vt-cenaed input[name=n]').focus(); };
A['form:vt-cenanome'] = (f, d) => { const m = ent(String(d.get('id'))); if (!m) return; m.nome = String(d.get('n') || '').trim() || m.nome; save(m); if (m.id === VT.id && VT.st) { VT.st.nome = m.nome; vtDesenha(); } A['vt-cenas'](); toast('Mapa renomeado'); };
A['vt-cenatira'] = el => { const m = ent(el.dataset.id); if (!m) return; $('#vt-cenaed').innerHTML = `<div class="vt-row wrap" role="alert"><span>Apagar "${esc(m.nome || 'mapa')}"? Dá para desfazer pela lixeira do Arquivo.</span><button class="btn sm" data-act="vt-cenatira2" data-id="${m.id}">Apagar</button><button class="btn sm ghost" data-act="vt-cenas">Cancelar</button></div>`; };
A['vt-cenatira2'] = el => { const m = ent(el.dataset.id); if (!m) return; m.deleted = true; save(m); toast('Mapa apagado'); A['vt-cenas'](); };
/* ---------- mapa ligado à Mesa de combate (e não à campanha) ---------- */
/* fora a ligação com campanha: seção na página da campanha, seletor no mapa, links ao vivo guardados na campanha */
vtCampLinks = function () { };
fmExt.depois('decorate', 'vtt:decSemCamp', function (base) { if (base === 'campanha') { document.querySelectorAll('.vt-campmapas, .vt-mesa-btn').forEach(e => e.remove()); }
  if (base === 'mapa' || base === 'vtt') { const m = $('#modal'); if (m && m.classList.contains('on') && m.querySelector('.vt-menu, .vt-cenas')) closeModal(); } });
fmExt.depois('vtPainel', 'vtt:painelSemCamp', function () { const sel = document.querySelector('#vt-side select[data-vt="campmapa"]'); if (sel) (sel.closest('label') || sel).remove(); });
/* criar ou importar pelo menu fecha o menu */
const _novoIm = A['vt-novo']; A['vt-novo'] = el => { closeModal(); _novoIm(el); };
const _impIm = A['file:vt-import']; A['file:vt-import'] = async (f, el) => { closeModal(); return _impIm(f, el); };
/* Mesa de combate <-> tokens: PV e condições nos dois sentidos */
const vtCn = c => typeof c === 'string' ? c : (c && c.n) || '';
const vtMesaDe = t => t && t.mesa ? (meta().mesa.list || []).find(x => x.id === t.mesa) || null : null;
VT.mesaSnap = {};
function vtMesaSinc() { const st = VT.st; if (!st || !$('#vt') || (VT.sid && !vtGM())) return; const m = meta(); let mudouMesa = false;
  st.tokens.forEach(t => { const c = vtMesaDe(t); if (!c) return; const tk = { pv: t.pv, conds: [...(t.conds || [])].sort().join('|') }, ms = { pv: c.pv, conds: (c.conds || []).map(vtCn).sort().join('|') }, sn = t.mesaSync || ms;
    const tokMudou = tk.pv !== sn.pv || tk.conds !== sn.conds, mesaMudou = ms.pv !== sn.pv || ms.conds !== sn.conds;
    if (tokMudou) { c.pv = t.pv; const velho = Object.fromEntries((c.conds || []).map(x => [vtCn(x), x])); c.conds = (t.conds || []).map(n => velho[n] || (typeof (c.conds || [])[0] === 'object' ? { n, r: 0, perm: 1 } : n)); mudouMesa = true; vtOp({ t: 'tok~', id: t.id, set: { mesaSync: tk } }); }
    else if (mesaMudou) { vtOp({ t: 'tok~', id: t.id, set: { pv: c.pv, conds: (c.conds || []).map(vtCn), mesaSync: ms } }); }
    else if (!t.mesaSync) vtOp({ t: 'tok~', id: t.id, set: { mesaSync: ms } }); });
  if (mudouMesa) save(m); }
setInterval(vtMesaSinc, 1500);
/* destaque do token da vez na Mesa */
fmExt.depois('vtPinta', 'vtt:pintaMesa', function () { const st = VT.st, c = VT.cx; if (!st || !c) return; const ms = meta().mesa, x = (ms.list || [])[ms.turn]; if (!x) return; const t = st.tokens.find(k => k.mesa === x.id && vtVisivel(k)); if (!t) return;
  const g = st.grid.size || 70, z = VT.view.z, [sx, sy] = vtTela(t.x, t.y), r = (t.tam || 1) * g / 2 * z + 6; c.save(); c.setTransform(devicePixelRatio || 1, 0, 0, devicePixelRatio || 1, 0, 0); c.strokeStyle = '#fbbf24'; c.lineWidth = 3; c.setLineDash([10, 6]); c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2); c.stroke(); c.restore(); });
/* painel Combate (Dock) */
function vtSemRender(fn) { const r = render; render = () => { }; try { fn(); } finally { render = r; } }
A['vt-combate'] = () => { const ms = meta().mesa, L = ms.list || [], st = VT.st, noMapa = id => st && st.tokens.some(t => t.mesa === id), faltam = L.filter(x => !noMapa(x.id)).length, gm = vtGM();
  modal(`<h3>Combate</h3><p class="muted sm">Ligado à Mesa de combate: PV e condições mudam nos dois lugares. Rodada ${ms.round || 1}.</p>
    ${L.length ? `<ol class="vt-comb">${L.map((x, i) => `<li class="${i === ms.turn ? 'vez' : ''}"${i === ms.turn ? ' aria-current="true"' : ''}><span>${esc(x.nome)}</span><small>Ini ${x.ini ?? '—'} · ${x.pv}/${x.max} PV${(x.conds || []).length ? ' · ' + x.conds.map(vtCn).map(esc).join(', ') : ''}</small>${noMapa(x.id) ? `<button class="vt-lnk" data-act="vt-combvai" data-id="${x.id}">ver no mapa</button>` : '<i class="muted sm">fora do mapa</i>'}</li>`).join('')}</ol>` : '<p class="muted">A Mesa de combate está vazia. Ponha tokens do mapa nela ou adicione fichas na Mesa.</p>'}
    ${gm ? `<div class="vt-row wrap">${L.length ? '<button class="btn sm" data-act="vt-combprox">Próximo turno</button><button class="btn sm ghost" data-act="vt-combini">Rolar iniciativa</button>' : ''}${faltam && VT.id ? `<button class="btn sm ghost" data-act="vt-combpoe">Pôr no mapa os ${faltam} que faltam</button>` : ''}${VT.sel ? '<button class="btn sm ghost" data-act="vt-comb+">Pôr o token escolhido na Mesa</button>' : ''}<a class="btn sm ghost" href="#mesa" data-act="close-modal">Abrir a Mesa de combate</a></div>` : ''}`, 'wide'); };
A['vt-combprox'] = () => { vtSemRender(() => A['mesa-next']()); const ms = meta().mesa, x = ms.list[ms.turn], t = x && VT.st && VT.st.tokens.find(k => k.mesa === x.id); if (t) { VT.sel = t.id; vtCentraEm(t); } if (x) vtOp({ t: 'log', txt: `Vez de ${x.nome} (rodada ${ms.round || 1})` }); vtDesenha(); vtPainel(); A['vt-combate'](); };
A['vt-combini'] = () => { vtSemRender(() => A['mesa-ini']()); A['vt-combate'](); };
A['vt-combvai'] = el => { const t = VT.st && VT.st.tokens.find(k => k.mesa === el.dataset.id); if (!t) return; VT.sel = t.id; closeModal(); vtCentraEm(t); vtDesenha(); vtPainel(); };
A['vt-combpoe'] = () => { const ms = meta().mesa, st = VT.st, g = st.grid.size || 70, [cx, cy] = vtCentroTela(); let i = 0;
  ms.list.filter(x => !st.tokens.some(t => t.mesa === x.id)).forEach(x => { const e = x.ref ? ent(x.ref) : null, r = e ? resumoVtt(e) : null; const base = e ? vtTokDe(e) : { id: uid(), nome: x.nome, img: '', cor: '#b91c1c', tam: 1, pv: x.pv, max: x.max, def: x.def || 10, conds: [], r: { atk: [], per: {}, tr: {}, ini: x.bonus || 0 } };
    const [px, py] = vtEncaixa(st, cx + (i % 5 - 2) * g, cy + Math.floor(i / 5) * g, base.tam || 1); const t = Object.assign(base, { id: uid(), nome: x.nome, x: px, y: py, pv: x.pv, max: x.max || base.max, conds: (x.conds || []).map(vtCn), mesa: x.id, mesaSync: { pv: x.pv, conds: (x.conds || []).map(vtCn).sort().join('|') } }); if (r) t.r = r; vtOp({ t: 'tok+', tok: t }); i++; });
  toast(`${i} combatente(s) no mapa`); A['vt-combate'](); vtDesenha(); };
A['vt-comb+'] = () => { const t = VT.st && VT.st.tokens.find(k => k.id === VT.sel); if (!t) return; if (vtMesaDe(t)) { toast(`${t.nome} já está na Mesa`); return; } const m = meta(), r = t.r || {}, x = { id: uid(), ref: t.ref || '', nome: t.nome, bonus: r.ini || 0, ini: r.ini || 0, pv: t.pv, max: t.max, def: t.def || 10, conds: [...(t.conds || [])] };
  m.mesa.list.push(x); save(m); vtOp({ t: 'tok~', id: t.id, set: { mesa: x.id, mesaSync: { pv: t.pv, conds: [...(t.conds || [])].sort().join('|') } } }); toast(`${t.nome} entrou na Mesa de combate`); A['vt-combate'](); };
/* Dock: botão Combate */
VT_DOCK.splice(2, 0, ['combate', 'Combate', '⚔']);
const _dockComb = A['vt-dock']; A['vt-dock'] = el => el.dataset.k === 'combate' ? A['vt-combate']() : _dockComb(el);
const _afterUlt = AFTER.mapa; AFTER.mapa = function () { const r = _afterUlt.apply(this, arguments); const e = curEnt(); if (e && e.kind === 'mapa') try { localStorage.setItem('fm:ultimoMapa', e.id); } catch (x) { fmLog('vtt.js:1145', x); } return r; };
/* ---------- grade infinita, camada de mapas e arrastar e soltar (como no Owlbear) ---------- */
/* período da grade em unidades do mundo: deslocar a grade por múltiplos dele não muda o desenho */
function vtGradePer(st) { const g = st.grid.size || 70, s = g / S3, t = st.grid.tipo || 'quad';
  if (t === 'hexV') return [g, 3 * s]; if (t === 'hexH') return [3 * s, g]; if (t === 'iso' || t === 'dim') return [g, t === 'dim' ? g / 2 : g / S3]; return [g, g]; }
/* contorno do mapa escolhido (os mapas ficam na camada de baixo, em cache) */
fmExt.depois('vtPinta', 'vtt:pintaMp', function () { const st = VT.st, c = VT.cx, o = st && VT.propSel && (st.props || []).find(x => x.id === VT.propSel && x.tipo === 'mapa'); if (!o || !c || !vtGM()) return; const z = VT.view.z;
  c.save(); c.setTransform(devicePixelRatio || 1, 0, 0, devicePixelRatio || 1, 0, 0); c.translate((o.x - VT.view.x) * z, (o.y - VT.view.y) * z); c.rotate((o.rot || 0) * Math.PI / 180); c.strokeStyle = '#38bdf8'; c.setLineDash([6, 4]); c.lineWidth = 1.5; c.strokeRect(-o.w / 2 * z, -o.h / 2 * z, o.w * z, o.h * z); c.restore(); });
/* ponto de soltura: quem usa vtCentroTela coloca ali o que foi arrastado */
const _centroDrop = vtCentroTela; vtCentroTela = function () { return VT.dropPt ? VT.dropPt.map(Math.round) : _centroDrop(); };
function vtTokEm(wx, wy) { const g = VT.st.grid.size || 70; return [...VT.st.tokens].reverse().find(t => vtVisivel(t) && Math.hypot(t.x - wx, t.y - wy) <= (t.tam || 1) * g / 2) || null; }
/* imagem do tipo "mapa": se o mapa ainda não tem fundo, vira o fundo; se tem, ou se foi solta num ponto, vira mais um mapa na camada de mapas */
const _bibUsaMapa = A['vt-bibusa']; A['vt-bibusa'] = async el => { const o = (await BIB.todos()).find(x => x.id === el.dataset.id); if (o && !VT.troca && VT.st && $('#vt') && o.aba === 'mapa' && (VT.dropPt || (VT.st.bg && VT.st.bg.url))) {
    const [x, y] = vtCentroTela(), zs = (VT.st.props || []).map(a => a.z || 0), p = o.pad || {}, g = VT.st.grid.size || 70, k = p.q ? (p.q * g) / Math.max(o.w, o.h) : 1;
    const pr = { id: uid(), url: o.data, nome: o.nome, x, y, w: Math.round(o.w * k), h: Math.round(o.h * k), rot: p.rot || 0, z: Math.min(0, ...zs) - 1, oculto: !!p.oculto, trava: true, tipo: 'mapa' }; VT.propSel = pr.id; vtOp({ t: 'prop+', o: pr }); closeModal(); vtDesenha(); vtPainel(); toast('Mapa colocado (travado). Destrave em Objetos para mover.'); return; }
  return _bibUsaMapa(el); };
/* colocar algo num ponto do mundo */
async function vtSoltaEm(kind, id, wx, wy) { const st = VT.st; if (!st) return; const alvo = vtTokEm(wx, wy), selAntes = VT.sel; VT.dropPt = [wx, wy];
  try {
    if (kind === 'cena') { const m = ent(id); if (m) { closeModal(); vtFechaTray(); go('mapa-' + m.id, m.id); } return; }
    if (kind === 'ficha') { const e = ent(id); if (!e) return; const t = vtTokDe(e), [x, y] = vtEncaixa(st, wx, wy, t.tam || 1); t.x = x; t.y = y; vtOp({ t: 'tok+', tok: t }); VT.sel = t.id; toast(`${t.nome} no mapa`); return; }
    if (kind === 'efeito') { VT.sel = null; A['vt-efusa']({ dataset: { i: id } }); return; }
    const o = (await BIB.todos()).find(x => x.id === id); if (!o) return;
    if (o.aba === 'token') { if (alvo) { vtOp({ t: 'tok~', id: alvo.id, set: { img: o.data } }); toast(`Imagem de ${alvo.nome} trocada`); return; }
      const [x, y] = vtEncaixa(st, wx, wy, 1), t = { id: uid(), nome: o.nome, img: o.data, cor: '#b91c1c', tam: 1, x, y, pv: 0, max: 0, def: 10, rd: 0, conds: [], luz: 0, oculto: !!(o.pad || {}).oculto, aliado: false, livre: false, dono: vtGM() ? '' : VT_ME, r: { atk: [], per: {}, tr: {}, ini: 0 } }; vtOp({ t: 'tok+', tok: t }); VT.sel = t.id; toast(`${t.nome} no mapa`); return; }
    if ((o.aba === 'montagem' || o.aba === 'anexo') && alvo) VT.sel = alvo.id;
    if ((o.aba === 'montagem' || o.aba === 'anexo') && !alvo) { const zs = (st.props || []).map(a => a.z || 0), g = st.grid.size || 70, q = (o.pad || {}).q || (o.aba === 'anexo' ? 0.5 : 2), k = (q * g) / Math.max(o.w, o.h); vtOp({ t: 'prop+', o: { id: uid(), url: o.data, nome: o.nome, x: Math.round(wx), y: Math.round(wy), w: Math.round(o.w * k), h: Math.round(o.h * k), rot: 0, z: Math.max(0, ...zs) + 1, tipo: o.aba } }); return; }
    await A['vt-bibusa']({ dataset: { id } });
  } finally { VT.dropPt = null; if (kind !== 'ficha' && VT.sel === null) VT.sel = selAntes; vtDesenha(); vtPainel(); } }
/* bandejas do Dock (sem cobrir o mapa): clicar coloca no centro, arrastar até o mapa coloca no ponto */
const TRAY_ABA = { mapa: 'mapa', objeto: 'objeto', montagem: 'montagem', anexo: 'anexo', nota: 'nota', personagens: 'token' };
VT.tray = null;
function vtFechaTray() { VT.tray = null; const t = $('#vt-tray'); if (t) t.remove(); document.querySelectorAll('.vt-dock button[aria-expanded]').forEach(b => b.setAttribute('aria-expanded', 'false')); }
async function vtAbreTray(k) { const stg = $('#vt-stage'); if (!stg) return; VT.tray = k; let itens = [], extra = '';
  if (k === 'cenas') itens = list('mapa').map(m => ({ kind: 'cena', id: m.id, nome: m.nome || 'Sem nome', ico: '▦', on: m.id === VT.id }));
  else if (k === 'efeito') itens = EFEITOS.map((e, i) => ({ kind: 'efeito', id: String(i), nome: e.n, sub: `${AREA_N[e.f].split(' ')[0]} ${fmtN(e.m)} m`, cor: e.cor, f: e.f }));
  else { const T = await BIB.todos(), aba = TRAY_ABA[k]; if (k === 'personagens') itens = [...list('char'), ...list('threat'), ...list('summon')].map(e => ({ kind: 'ficha', id: e.id, nome: e.nome || 'Sem nome', img: e.avatar && (!e.avatar.startsWith('data:') || e.avatar.length < 200000) ? e.avatar : '', ico: e.kind === 'threat' ? '鬼' : e.kind === 'summon' ? '式' : '人' }));
    itens = itens.concat(T.filter(o => o.aba === aba).sort((a, b) => b.t - a.t).map(o => ({ kind: 'img', id: o.id, nome: o.nome, img: o.data }))); extra = `<label class="vt-trayadd" title="Adicionar imagens">+<input type="file" accept="image/*" multiple data-file="vt-trayadd" hidden></label>`; }
  const nomes = { cenas: 'Cenas', mapa: 'Mapas', objeto: 'Adereços', montagem: 'Montagens', personagens: 'Personagens', anexo: 'Anexos', nota: 'Notas', efeito: 'Efeitos' };
  const h = `<section class="vt-tray" id="vt-tray" aria-label="${nomes[k]}"><header><b>${nomes[k]}</b><small>Toque para pôr no centro; arraste até o mapa para pôr no ponto.</small>${extra}<button class="vt-lnk" data-act="vt-bib" data-aba="${k === 'personagens' ? 'token' : k === 'cenas' ? 'mapa' : k}" data-uso="">Gerenciar</button><button class="vt-lnk" data-act="vt-trayfecha" aria-label="Fechar bandeja">×</button></header>
    <div class="vt-trayl">${itens.length ? itens.map(i => `<button class="vt-trayi${i.on ? ' on' : ''}" data-kind="${i.kind}" data-id="${esc(i.id)}" title="${esc(i.nome)}">${i.img ? `<img src="${safeImg(i.img)}" alt="" draggable="false">` : i.kind === 'efeito' ? `<span class="vt-efv vt-ef-${i.f}" style="--c:${i.cor}"></span>` : `<span class="vt-trayico" aria-hidden="true">${i.ico || '?'}</span>`}<small>${esc(i.nome)}</small></button>`).join('') : `<p class="muted sm">Nada aqui ainda.${extra ? ' Use + ou arraste imagens do computador para o mapa.' : ''}</p>`}</div></section>`;
  const velho = $('#vt-tray'); velho ? velho.outerHTML = h : stg.insertAdjacentHTML('beforeend', h);
  document.querySelectorAll('.vt-dock button').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.k === k))); }
A['vt-trayfecha'] = () => vtFechaTray();
A['file:vt-trayadd'] = async files => { files = [...files]; const aba = TRAY_ABA[VT.tray] || 'objeto', [, max, lim] = BIB_ABAS[aba]; let n = 0; for (const f of files) { try { const r = await bibReduz(f, max, lim); await BIB.poe({ id: uid(), nome: f.name.replace(/\.[^.]+$/, ''), aba, t: Date.now(), ...r }); n++; } catch (e) { fmLog('vtt.js:1189', e); } } toast(`${n} imagem(ns) adicionada(s)`); vtAbreTray(VT.tray); };
const _dockTray = A['vt-dock']; A['vt-dock'] = el => { const k = el.dataset.k; if (['cenas', 'mapa', 'objeto', 'montagem', 'personagens', 'anexo', 'nota', 'efeito'].includes(k)) { if (VT.tray === k) return vtFechaTray(); return vtAbreTray(k); } return _dockTray(el); };
/* arrastar com ponteiro (mouse e toque): no toque, arrastar para cima tira da bandeja; para o lado rola a bandeja */
document.addEventListener('pointerdown', ev => { const b = ev.target.closest && ev.target.closest('.vt-trayi'); if (!b || ev.button > 0) return; const x0 = ev.clientX, y0 = ev.clientY, toque = ev.pointerType !== 'mouse'; let fant = null;
  const mv = e => { const dx = e.clientX - x0, dy = e.clientY - y0; if (!fant) { if (Math.hypot(dx, dy) < 8) return; if (toque && !(dy < -8 && Math.abs(dy) > Math.abs(dx))) { fim(); return; }
      fant = b.cloneNode(true); fant.className = 'vt-fantasma'; document.body.appendChild(fant); VT.arrastou = true; }
    e.preventDefault(); fant.style.left = e.clientX + 'px'; fant.style.top = e.clientY + 'px'; const sob = document.elementFromPoint(e.clientX, e.clientY); fant.classList.toggle('ok', !!(sob && sob.id === 'vt-cv')); };
  const up = async e => { fim(); if (!fant) return; fant.remove(); setTimeout(() => VT.arrastou = false, 0); const sob = document.elementFromPoint(e.clientX, e.clientY); if (!sob || sob.id !== 'vt-cv') return; const r = VT.cv.getBoundingClientRect(), [wx, wy] = vtMundo(e.clientX - r.left, e.clientY - r.top); await vtSoltaEm(b.dataset.kind, b.dataset.id, wx, wy); if (b.dataset.kind !== 'cena') vtAbreTray(VT.tray); };
  const fim = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', fim); };
  document.addEventListener('pointermove', mv, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', fim); });
/* toque/clique simples: põe no centro da tela */
document.addEventListener('click', async ev => { const b = ev.target.closest && ev.target.closest('.vt-trayi'); if (!b || VT.arrastou) return; const [wx, wy] = _centroDrop(); await vtSoltaEm(b.dataset.kind, b.dataset.id, wx, wy); if (b.dataset.kind !== 'cena') vtAbreTray(VT.tray); });
/* arquivos do computador soltos no mapa: escolher o tipo (como a roda do Owlbear) */
document.addEventListener('dragover', ev => { if (!$('#vt') || !ev.target.closest || !ev.target.closest('#vt-stage') || !ev.dataTransfer || ![...ev.dataTransfer.types].includes('Files')) return; ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; $('#vt-stage').classList.add('vt-soltando'); });
document.addEventListener('dragleave', ev => { if (ev.target.id === 'vt-cv') { const s = $('#vt-stage'); s && s.classList.remove('vt-soltando'); } });
document.addEventListener('drop', ev => { const stg = $('#vt-stage'); if (!stg || !ev.target.closest || !ev.target.closest('#vt-stage') || !ev.dataTransfer || !ev.dataTransfer.files.length) return; ev.preventDefault(); stg.classList.remove('vt-soltando');
  const fs = [...ev.dataTransfer.files].filter(f => /^image\//.test(f.type)); if (!fs.length) { toast('Solte imagens (PNG, JPG, WebP).'); return; } const r = VT.cv.getBoundingClientRect(), [wx, wy] = vtMundo(ev.clientX - r.left, ev.clientY - r.top); VT.soltos = { fs, wx, wy };
  const alvo = vtTokEm(wx, wy); modal(`<h3>O que é ${fs.length > 1 ? 'cada imagem' : 'esta imagem'}?</h3><p class="muted sm">${fs.map(f => esc(f.name)).join(', ')}${alvo ? ` · solta sobre ${esc(alvo.nome)}` : ''}</p><div class="vt-roda">${[['mapa', 'Mapa', '▦'], ['objeto', 'Adereço', '❖'], ['token', alvo ? 'Imagem do token' : 'Personagem', '☺'], ['montagem', 'Montagem', '♞'], ['anexo', 'Anexo', '◉'], ['nota', 'Nota', '✎']].map(([k, l, i]) => `<button class="vt-rodai" data-act="vt-soltatipo" data-k="${k}"><span aria-hidden="true">${i}</span>${l}</button>`).join('')}</div>`); });
A['vt-soltatipo'] = async el => { const S0 = VT.soltos; if (!S0) return; VT.soltos = null; const aba = el.dataset.k, [, max, lim] = BIB_ABAS[aba]; closeModal(); const g = VT.st.grid.size || 70; let i = 0;
  for (const f of S0.fs) { try { const r = await bibReduz(f, max, lim), id = uid(); await BIB.poe({ id, nome: f.name.replace(/\.[^.]+$/, ''), aba, t: Date.now(), ...r }); await vtSoltaEm('img', id, S0.wx + i * g, S0.wy); i++; } catch (e) { fmLog('vtt.js:1208', e); } }
  toast(`${i} imagem(ns) no mapa e na biblioteca`); };
/* trocar de mapa fecha a bandeja */
const _afterTray = AFTER.mapa; AFTER.mapa = function () { VT.tray = null; return _afterTray.apply(this, arguments); };
const _afterTrayV = AFTER.vtt; if (_afterTrayV) AFTER.vtt = function () { VT.tray = null; return _afterTrayV.apply(this, arguments); };
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && VT.tray && !$('#modal.on')) vtFechaTray(); });
/* ---------- layout de sala do Owlbear: ferramentas na vertical à direita, Dock só de ícones, escala e coleção nos cantos ---------- */
VT_DOCK.push(['ativos', 'Ativos', '⊞']);
const _dockAt = A['vt-dock']; A['vt-dock'] = el => el.dataset.k === 'ativos' ? (vtFechaTray(), A['vt-bib']({ dataset: { uso: '' } })) : _dockAt(el);
function vtArrumaSala() { const stg = $('#vt-stage'), bar = $('.vt-bar'); if (!stg || !bar || $('#vt-ferr')) return;
  const box = document.createElement('div'); box.id = 'vt-ferr'; box.className = 'vt-ferr'; box.setAttribute('role', 'toolbar'); box.setAttribute('aria-label', 'Ferramentas'); box.setAttribute('aria-orientation', 'vertical');
  bar.querySelectorAll('.vt-t').forEach(b => box.appendChild(b)); const ud = [bar.querySelector('.vt-undo'), bar.querySelector('.vt-redo')].filter(Boolean); if (ud.length) { const sep = document.createElement('hr'); box.appendChild(sep); ud.forEach(b => box.appendChild(b)); }
  stg.appendChild(box); const vt = bar.querySelector('.vt-tools'); if (vt && !vt.children.length) vt.remove();
  stg.insertAdjacentHTML('beforeend', `<button class="vt-chipesc" data-act="vt-chipesc" title="Grade e escala"></button><button class="vt-chipcol" data-act="vt-dock" data-k="ativos" title="Coleção ativa"></button>`); vtChips();
  document.querySelectorAll('.vt-dock button').forEach(b => { if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title); }); }
function vtChips() { const e = $('.vt-chipesc'), c = $('.vt-chipcol'); if (e && VT.st) e.textContent = `${fmtN(vtEsc())} m`; if (c) c.textContent = `✦ ${VT.bib.col || 'Todas as coleções'}`; }
A['vt-chipesc'] = () => { const s = $('#vt-side'); if (s && !s.classList.contains('on') && matchMedia('(max-width:760px)').matches) s.classList.add('on'); const d = [...document.querySelectorAll('#vt-side details.vt-det')].find(x => /Mapa/.test((x.querySelector('summary') || {}).textContent || '')); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); const f = d.querySelector('input,select'); f && f.focus(); } };
const _afterSala = AFTER.mapa; AFTER.mapa = function () { const r = _afterSala.apply(this, arguments); vtArrumaSala(); return r; };
if (AFTER.vtt) { const _afterSalaV = AFTER.vtt; AFTER.vtt = function () { const r = _afterSalaV.apply(this, arguments); vtArrumaSala(); return r; }; }
fmExt.depois('vtPainel', 'vtt:painelChip', function () { vtChips(); });
/* ---------- "Ativos" no formato do Owlbear: coleções e tags à esquerda; título, ordem, busca e Adicionar no topo; abas com ícone; cartões ---------- */
const BIB_ICO = { mapa: '▦', objeto: '❖', montagem: '♞', token: '☺', anexo: '◉', nota: '✎', efeito: '✺' };
const corTag = t => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) % 360; return `hsl(${h} 70% 62%)`; };
const bibLista = k => { try { return JSON.parse(localStorage.getItem('fm:bib' + k) || '[]'); } catch (e) { return []; } };
const bibGuarda = (k, L) => { try { localStorage.setItem('fm:bib' + k, JSON.stringify([...new Set(L)])); } catch (e) { fmLog('vtt.js:1232', e); } };
A['vt-bib'] = async el => { const d = (el && el.dataset) || {}; if (d.uso !== undefined) VT.bib.uso = d.uso || null; if (d.aba) { VT.bib.aba = d.aba; VT.bib.marc.clear(); } if (d.col !== undefined) VT.bib.col = d.col; if (d.tag !== undefined) VT.bib.tag = VT.bib.tag === d.tag ? '' : d.tag; bibPref(); vtChips();
  const T = await BIB.todos(), aba = VT.bib.aba, L = aba === 'efeito' ? [] : bibFiltra(T, aba), tags = [...new Set([...bibTags(T), ...bibLista('tags')])].sort(), cols = [...new Set([...bibCols(T), ...bibLista('cols')])].sort(), nm = VT.bib.marc.size, img = aba !== 'efeito';
  modal(`<div class="vt-ativos"><aside class="vt-at-lado" aria-label="Coleções e tags">
      <div class="vt-at-h"><span>Coleções</span><button class="vt-lnk" data-act="vt-atnova" data-k="cols" aria-label="Nova coleção">+</button></div>
      <button class="vt-at-it ${!VT.bib.col ? 'on' : ''}" data-act="vt-bib" data-col="">✦ Todas</button>${cols.map(c => `<button class="vt-at-it ${VT.bib.col === c ? 'on' : ''}" data-act="vt-bib" data-col="${esc(c)}">✦ ${esc(c)}</button>`).join('')}
      <div class="vt-at-h"><span>Tags</span><button class="vt-lnk" data-act="vt-atnova" data-k="tags" aria-label="Nova tag">+</button></div>
      ${tags.map(t => `<button class="vt-at-it ${VT.bib.tag === t ? 'on' : ''}" aria-pressed="${VT.bib.tag === t}" data-act="vt-bib" data-tag="${esc(t)}"><i style="background:${corTag(t)}"></i>${esc(t)}</button>`).join('') || '<p class="vt-at-vazio">Nenhuma tag.</p>'}
      <div id="vt-atform"></div></aside>
    <section class="vt-at-main"><header class="vt-at-top"><h3>Ativos</h3>
      ${img ? `<select id="vt-bibord" aria-label="Ordenar"><option value="criado" ${VT.bib.ord !== 'nome' ? 'selected' : ''}>◷ Criado</option><option value="nome" ${VT.bib.ord === 'nome' ? 'selected' : ''}>A–Z Nome</option></select>
      <input id="vt-bibq" value="${esc(VT.bib.q)}" placeholder="⌕ Pesquisar" aria-label="Pesquisar nos ativos">
      <label class="btn sm vt-at-add">Adicionar +<input type="file" accept="image/*" multiple data-file="vt-bibadd" hidden></label>` : ''}</header>
      <nav class="vt-at-abas" role="tablist" aria-label="Tipos">${BIB_ORDEM.map(k => `<button class="${aba === k ? 'on' : ''}" role="tab" aria-selected="${aba === k}" data-act="vt-bib" data-aba="${k}"><span aria-hidden="true">${BIB_ICO[k]}</span>${BIB_LAB[k]}<small>${k === 'efeito' ? EFEITOS.length : T.filter(o => o.aba === k).length}</small></button>`).join('')}</nav>
      <div class="vt-at-corpo"><p class="vt-at-dica">${BIB_DICA[aba]}</p>
      ${nm ? `<div class="vt-row wrap vt-bibmarc"><b>${nm} marcada(s)</b><input id="vt-bibtg" placeholder="tag ou coleção" aria-label="Tag ou coleção"><button class="btn sm ghost" data-act="vt-bibmassa" data-k="tag">Pôr tag</button><button class="btn sm ghost" data-act="vt-bibmassa" data-k="col">Mover para coleção</button><button class="btn sm ghost" data-act="vt-bibmassa" data-k="apaga">Apagar</button><button class="btn sm ghost" data-act="vt-bibmassa" data-k="limpa">Desmarcar</button></div>` : ''}
      ${img ? (L.length ? `<div class="vt-bibg vt-at-grade">${L.map(o => `<figure class="vt-bibi vt-at-card ${VT.bib.marc.has(o.id) ? 'on' : ''}"><button data-act="vt-bibusa" data-id="${o.id}" aria-label="Usar ${esc(o.nome)}"><img src="${safeImg(o.data)}" alt="${esc(o.desc || '')}"></button>
          <input type="checkbox" class="vt-at-marca" data-act="vt-bibmarca" data-id="${o.id}" ${VT.bib.marc.has(o.id) ? 'checked' : ''} aria-label="Marcar ${esc(o.nome)}">
          <figcaption><span>${esc(o.nome)}</span><button class="vt-lnk" data-act="vt-bibedita" data-id="${o.id}" aria-label="Editar padrões de ${esc(o.nome)}">✎</button><button class="vt-lnk" data-act="vt-bibtira" data-id="${o.id}" aria-label="Apagar ${esc(o.nome)}">×</button></figcaption>${(o.tags || []).length ? `<small class="vt-bibtags">${o.tags.map(t => `<i style="background:${corTag(t)}"></i>`).join('')}</small>` : ''}</figure>`).join('')}</div>`
        : `<p class="vt-at-vazio">${VT.bib.q || VT.bib.tag || VT.bib.col ? 'Nada com esse filtro.' : `Nenhuma imagem em ${BIB_LAB[aba].toLowerCase()} ainda. Use Adicionar ou arraste imagens do computador para o mapa.`}</p>`) : bibEfeitosHTML()}
      ${aba === 'nota' ? bibNotasHTML() : ''}</div></section></div>`, 'vt-ativos-m'); };
A['vt-atnova'] = el => { const k = el.dataset.k; $('#vt-atform').innerHTML = `<form data-form="vt-atnova" class="vt-at-form"><input type="hidden" name="k" value="${k}"><label class="fld"><span>${k === 'cols' ? 'Nova coleção' : 'Nova tag'}</span><input name="n" required maxlength="40"></label><button class="btn sm">Criar</button></form>`; $('#vt-atform input[name=n]').focus(); };
A['form:vt-atnova'] = (f, d) => { const k = String(d.get('k')), n = String(d.get('n') || '').trim().replace(/^#/, ''); if (!n) return; bibGuarda(k, [...bibLista(k), n]); if (k === 'cols') VT.bib.col = n; A['vt-bib'](); toast(k === 'cols' ? `Coleção ${n} criada` : `Tag ${n} criada`); };
/* a sincronização com a Mesa de combate não entra no desfazer (só grava o instantâneo da última sincronização) */
fmExt.envolve('vtOp', 'vtt:opSync', _opSync => function (op) { if (op && op.t === 'tok~' && op.set && Object.keys(op.set).length === 1 && op.set.mesaSync) { const u = VT.undo.slice(); _opSync(op); VT.undo = u; return; } return _opSync(op); });
/* teclas + e − aproximam e afastam pelo centro da tela (como no Owlbear) */
document.addEventListener('keydown', ev => { if (!$('#vt') || ev.ctrlKey || ev.metaKey || ev.altKey || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || $('#modal.on')) return;
  const f = ev.key === '+' || ev.key === '=' ? 1.2 : ev.key === '-' || ev.key === '_' ? 1 / 1.2 : 0; if (!f || !VT.cv) return; ev.preventDefault(); const r = VT.cv.getBoundingClientRect(); vtZoomEm(r.width / 2, r.height / 2, f); });

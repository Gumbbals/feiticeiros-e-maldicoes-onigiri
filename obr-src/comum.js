/* Ficha F&M para Owlbear Rodeo — código próprio, usa só o kit oficial (@owlbear-rodeo/sdk, MIT) */
import OBR, { buildShape, buildLabel } from '@owlbear-rodeo/sdk';
export const O = (typeof window !== 'undefined' && window.__OBR_MOCK__) || OBR;
export const K = 'rodeo.onigiri.fm', KF = K + '/ficha', KLOG = K + '/log', CANAL = K + '/canal', KB = K + '/barra', KOP = K + '/opcoes', KTURNO = K + '/turno', KR = K + '/rotulo';
export const SITE = 'https://feiticeiros-e-maldicoes-online-onigiri.web.app/';
const FS = 'https://firestore.googleapis.com/v1/projects/santuario-fm-onigiri/databases/(default)/documents/shared/';
/* aceita o link de compartilhamento do site (…#ver-ID) ou só o ID */
export function sidDe(txt) { const s = String(txt || '').trim(); const m = s.match(/#(?:ver|vtt)-([A-Za-z0-9_-]{6,})/) || s.match(/^([A-Za-z0-9_-]{6,})$/); return m ? m[1] : ''; }
export async function buscaResumo(sid) { const r = await fetch(FS + encodeURIComponent(sid)); if (r.status === 404 || r.status === 403) throw new Error('Ficha não encontrada ou não compartilhada por link. No site, abra a ficha, toque em Compartilhar e escolha "qualquer pessoa com o link".'); if (!r.ok) throw new Error('A ficha não pôde ser lida (' + r.status + '). Ela precisa estar compartilhada por link.');
  const j = await r.json(), f = j.fields || {}, res = f.resumo && f.resumo.stringValue; if (!res) throw new Error('Esta ficha ainda não tem resumo de combate. Abra e salve a ficha no site uma vez.'); return JSON.parse(res); }
/* dados: "2d6+3", "1d10+1d6", "d20" */
export function rola(expr, rnd = Math.random) { const s = String(expr || '').replace(/\s+/g, '').toLowerCase(); if (!s) return { total: 0, txt: '' }; let total = 0; const partes = [];
  for (const m of s.matchAll(/([+-]?)(\d*)d(\d+)|([+-]?)(\d+)/g)) { if (m[3]) { const n = Math.min(50, +m[2] || 1), f = +m[3], sg = m[1] === '-' ? -1 : 1, r = Array.from({ length: n }, () => 1 + Math.floor(rnd() * f)); total += sg * r.reduce((a, b) => a + b, 0); partes.push(`${m[1] || ''}${n}d${f}[${r.join(',')}]`); }
    else { const v = (m[4] === '-' ? -1 : 1) * +m[5]; total += v; partes.push((v < 0 ? '' : '+') + v); } }
  return { total, txt: partes.join(' ').replace(/^\+/, '') }; }
export const sinal = n => (n >= 0 ? '+' : '') + n;
/* quem aplica as mudanças: o mestre de menor id na sala (evita aplicar duas vezes) */
export async function souOAplicador() { const [role, id, party] = await Promise.all([O.player.getRole(), O.player.getId(), O.party.getPlayers()]); if (role !== 'GM') return false; return !party.some(p => p.role === 'GM' && p.id < id); }
export async function aplica(msg) { const { t, id } = msg;
  if (t === 'log') { const m = await O.room.getMetadata(), L = [...((m[KLOG]) || []), { txt: String(msg.txt).slice(0, 300), quem: String(msg.quem || '').slice(0, 40), em: Date.now() }].slice(-30); await O.room.setMetadata({ [KLOG]: L }); return; }
  if (t === 'vinc') { await O.scene.items.updateItems([id], ds => ds.forEach(d => { d.metadata[KF] = { sid: msg.sid, nome: msg.nome, pv: msg.pv, max: msg.max, def: msg.def }; })); return; }
  if (t === 'solta') { await O.scene.items.updateItems([id], ds => ds.forEach(d => { delete d.metadata[KF]; })); return; }
  if (t === 'ini') { await O.scene.items.updateItems([id], ds => ds.forEach(d => { const f = d.metadata[KF]; if (f) d.metadata[KF] = { ...f, ini: +msg.v || 0 }; })); return; }
  if (t === 'inilimpa') { const L = await O.scene.items.getItems(i => !!i.metadata[KF]); if (L.length) await O.scene.items.updateItems(L.map(i => i.id), ds => ds.forEach(d => { const { ini, ...f } = d.metadata[KF]; d.metadata[KF] = f; })); await O.room.setMetadata({ [KTURNO]: null }); return; }
  if (t === 'pv') { await O.scene.items.updateItems([id], ds => ds.forEach(d => { const f = d.metadata[KF]; if (!f) return; const v = Math.max(-(f.max || 0), Math.min(f.max || 0, (f.pv || 0) + (+msg.d || 0))); d.metadata[KF] = { ...f, pv: v }; })); } }
export const envia = msg => O.broadcast.sendMessage(CANAL, msg, { destination: 'ALL' });

/* barra de PV presa ao token: mantida só pelo cliente que aplica (o mestre) */
const corPV = fr => fr > 0.5 ? '#2e9e45' : fr > 0.25 ? '#d97706' : '#dc2626';
const fabrica = () => (O.buildShape ? O.buildShape() : buildShape());
function barra(dono, parte, x, y, w, h, cor, vis, z) { return fabrica().shapeType('RECTANGLE').width(w).height(h).position({ x, y }).fillColor(cor).fillOpacity(parte === 'f' ? 0.75 : 1).strokeWidth(0).strokeOpacity(0)
  .attachedTo(dono.id).disableAttachmentBehavior(['ROTATION']).layer('ATTACHMENT').locked(true).disableHit(true).visible(vis).zIndex(z).name(parte === 'f' ? 'Fundo da barra de PV' : 'Barra de PV').metadata({ [KB]: { de: dono.id, p: parte } }).build(); }
let ocupado = false, pend = false;
export async function sincBarras() { if (ocupado) { pend = true; return; } ocupado = true; try { do { pend = false; await sinc1(); } while (pend); } finally { ocupado = false; } }
async function sinc1() { if (!(await souOAplicador())) return; if (O.scene.isReady && !(await O.scene.isReady())) return; const modo = ((await O.room.getMetadata())[KOP] || {}).barra || 'todos', vis = modo === 'todos';
  const items = await O.scene.items.getItems(i => !!(i.metadata[KF] || i.metadata[KB])), lig = items.filter(i => i.metadata[KF]), bars = items.filter(i => i.metadata[KB]);
  const del = bars.filter(b => modo === 'nao' || !lig.some(l => l.id === b.metadata[KB].de)).map(b => b.id), add = [], upd = [];
  if (modo !== 'nao') for (const l of lig) { const f = l.metadata[KF], fr = f.max ? Math.max(0, Math.min(1, f.pv / f.max)) : 0, meus = bars.filter(b => b.metadata[KB].de === l.id), fu = meus.find(b => b.metadata[KB].p === 'f'), pv = meus.find(b => b.metadata[KB].p === 'v');
    if (!fu || !pv) { del.push(...meus.map(b => b.id)); const bb = await O.scene.items.getItemBounds([l.id]), w = bb.width, h = Math.max(6, Math.round(w * 0.08)), x = bb.min.x, y = bb.max.y + 4;
      add.push(barra(l, 'f', x, y, w, h, '#1f1a1c', vis, 1), barra(l, 'v', x, y, Math.max(0.01, w * fr), h, corPV(fr), vis, 2)); }
    else { const w = Math.max(0.01, fu.width * fr), c = corPV(fr); if (Math.abs(pv.width - w) > 0.5 || pv.visible !== vis || fu.visible !== vis || (pv.style || {}).fillColor !== c) upd.push({ id: pv.id, w, c, vis }, { id: fu.id, vis }); } }
  if (del.length) await O.scene.items.deleteItems([...new Set(del)]); if (add.length) await O.scene.items.addItems(add);
  if (upd.length) await O.scene.items.updateItems(upd.map(u => u.id), ds => ds.forEach(d => { const u = upd.find(x => x.id === d.id); d.visible = u.vis; if (u.w != null) { d.width = u.w; d.style.fillColor = u.c; } }));
  const modoR = ((await O.room.getMetadata())[KOP] || {}).rotulo || 'nao'; await sincRotulos(await O.scene.items.getItems(i => !!(i.metadata[KF] || i.metadata[KR])), modoR); }

/* rótulo com PV e Defesa sobre o token (opcional, escolhido pelo mestre) */
const fabRot = () => (O.buildLabel ? O.buildLabel() : buildLabel());
export const txtRot = f => `${f.pv}/${f.max} PV` + (f.def != null ? ` · Def ${f.def}` : '');
async function sincRotulos(items, modo) { const lig = items.filter(i => i.metadata[KF]), rots = items.filter(i => i.metadata[KR]), vis = modo === 'todos';
  const del = rots.filter(r => modo === 'nao' || !lig.some(l => l.id === r.metadata[KR].de)).map(r => r.id), add = [], upd = [];
  if (modo !== 'nao') for (const l of lig) { const f = l.metadata[KF], txt = txtRot(f), r = rots.find(x => x.metadata[KR].de === l.id);
    if (!r) { const bb = await O.scene.items.getItemBounds([l.id]); add.push(fabRot().plainText(txt).position({ x: bb.center.x, y: bb.min.y - 6 }).pointerDirection('DOWN').backgroundColor('#1f1a1c').backgroundOpacity(0.85).fillColor('#f3efe9').fontSize(14)
      .attachedTo(l.id).disableAttachmentBehavior(['ROTATION', 'SCALE']).layer('ATTACHMENT').locked(true).disableHit(true).visible(vis).name('PV e Defesa').metadata({ [KR]: { de: l.id } }).build()); }
    else if (((r.text || {}).plainText) !== txt || r.visible !== vis) upd.push({ id: r.id, txt, vis }); }
  if (del.length) await O.scene.items.deleteItems(del); if (add.length) await O.scene.items.addItems(add);
  if (upd.length) await O.scene.items.updateItems(upd.map(u => u.id), ds => ds.forEach(d => { const u = upd.find(x => x.id === d.id); d.visible = u.vis; d.text.plainText = u.txt; })); }

/* v4.2: imprimir/PDF, histórico de versões, sincronização ao vivo das fichas compartilhadas e comparador de fichas */
'use strict';

/* ---------- imprimir ou salvar em PDF ---------- */
A['fp-print'] = () => { document.body.classList.add('printing'); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); }, 50); };

/* ---------- histórico de versões (neste aparelho) ---------- */
const HK = id => 'fm:hist:' + id, HIST_MAX = 20, HIST_GAP = 3 * 60 * 1000;
/* histórico no IndexedDB (dados.js): limite de 20 por ficha, sem cópia na criação, limpo 30 dias depois de excluir; histGet lê o que histCarrega trouxe */
const histGet = id => ARM.hc.get(id) || [];
function histSnap(e, force) { ARM.histSnap(e, force); }
const _saveH = save; save = function (e) { histSnap(e); _saveH(e); };
const histStrip = e => { const b = JSON.parse(JSON.stringify(e)); ['retrato', 'img', 'share', 'updated', 'rec', 'modo', 'step', 'recursos'].forEach(k => delete b[k]); if (b.avatar && b.avatar.startsWith('data:')) delete b.avatar; return JSON.stringify(b, (key, v) => (Array.isArray(v) && !v.length) || (v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length) ? undefined : v); };
A['hist-open'] = async el => { const e = ent(el.dataset.id || S.cur); if (!e) return; const cur = histStrip(e); const L = (await histCarrega(e.id)).slice().reverse();
  modal(`<h3>Histórico de ${esc(e.nome || 'sem nome')}</h3><p class="muted">Uma versão é guardada a cada 3 minutos de edição, até ${HIST_MAX}. Fica salva neste aparelho. Restaurar não apaga a versão atual: ela vira a mais recente do histórico.</p>
  ${L.length ? `<ol class="hist">${L.map((v, i) => `<li><div><b>${new Date(v.t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</b><span>${esc(v.d.nome || '')}${v.r ? ' · ' + esc(v.r) : ''}</span></div>${histStrip(v.d) === cur ? '<span class="src">Versão atual</span>' : `<button class="btn ghost sm" data-act="hist-rest" data-id="${e.id}" data-i="${L.length - 1 - i}">Restaurar</button>`}</li>`).join('')}</ol>` : '<p>Ainda não há versões anteriores. Elas aparecem depois das próximas edições.</p>'}`); };
A['hist-rest'] = el => { const e = ent(el.dataset.id), v = histGet(e.id)[+el.dataset.i]; if (!v) return; histSnap(e, true); const keep = { id: e.id, retrato: e.retrato, img: e.img, avatar: v.d.avatar || e.avatar, share: e.share }; const n = { ...v.d, ...Object.fromEntries(Object.entries(keep).filter(([, x]) => x !== undefined)) }; S.ents[e.id] = n; _saveH(n); closeModal(); render(); toast('Versão restaurada. A anterior ficou no histórico.'); };

/* ---------- ao vivo: fichas compartilhadas atualizam sozinhas ---------- */
const LIVE = { sid: null, un: null, mine: 0 };
function liveWatch(e) {
  const sid = e ? (e.sh ? e.sh.sid : e.share ? e.share.sid : null) : null; if (sid === LIVE.sid) return;
  if (LIVE.un) { LIVE.un(); LIVE.un = null; } LIVE.sid = sid; if (!sid) return; const fs = SH.fs(); if (!fs) return;
  LIVE.un = fs.collection('shared').doc(sid).onSnapshot(sn => {
    if (!sn.exists || sn.metadata.hasPendingWrites) return; const d = sn.data(); const cur = ent(e.id); if (!cur) return;
    const known = cur.sh ? cur.sh.seen || 0 : cur.updated || 0; if ((d.updated || 0) <= known + 1500) return;
    const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.closest('#app')) { LIVE.pend = d; return; }
    liveApply(cur, d);
  }, () => { });
}
function liveApply(cur, d) { const b = JSON.parse(d.json); if (!b || typeof b !== 'object') return; b.kind = cur.kind; delete b.share; delete b.sh; entPreenche(b);
  if (cur.sh) { const n = { ...b, id: cur.id, modo: cur.modo, sh: { ...cur.sh, can: SH.can(d), seen: d.updated } }; n.sh.orig = JSON.stringify(n); S.ents[cur.id] = n; }
  else { S.ents[cur.id] = { ...b, id: cur.id, share: cur.share, retrato: cur.retrato, img: cur.img, updated: d.updated }; store.saveLocal(); }
  render(); toast('Ficha atualizada por outra pessoa'); }
document.addEventListener('focusout', () => setTimeout(() => { if (LIVE.pend && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) { const cur = curEnt(); if (cur) liveApply(cur, LIVE.pend); LIVE.pend = null; } }, 300));

/* ---------- botões extras nas fichas ---------- */
fmExt.depois('decorate', 'extras4:dec42', function (base) { const e = curEnt();
  if (['ficha', 'ameaca', 'campanha'].includes(base) && e) { liveWatch(e);
    const bar = $('.fp-acts, .sh-acts, .page > .row.wrap, .cp-acts');
    if (bar && !$('.hist-btn')) bar.insertAdjacentHTML('beforeend', `<button class="btn ghost sm hist-btn" data-act="hist-open" data-id="${e.id}">Histórico</button>${base === 'ficha' ? '<button class="btn ghost sm" data-act="fp-print">Imprimir ou PDF</button>' : ''}`); }
  else liveWatch(null);
  if (base === 'feiticeiros' && list('char').length > 1 && !$('.cmp-btn')) { const r = $('#app .page .row.wrap'); if (r) r.insertAdjacentHTML('beforeend', '<a class="btn ghost cmp-btn" href="#comparar">Comparar fichas</a>'); } });

/* ---------- comparador de fichas ---------- */
V.comparar = () => {
  const L = list('char'); if (L.length < 2) return `<div class="page"><h1>Comparar fichas</h1><p class="muted">Crie pelo menos duas fichas para comparar.</p><a class="btn" href="#feiticeiros">Ver feiticeiros</a></div>`;
  S.ui.cmp = (S.ui.cmp || [L[0].id, L[1].id]).slice(0, L.length > 2 ? 3 : 2).map((id, i) => ent(id) ? id : L[i].id); if (S.ui.cmp.length < 3 && L.length > 2 && S.ui.cmp3) S.ui.cmp.push(L[2].id);
  const cs = S.ui.cmp.map(ent), ks = cs.map(calcChar);
  const rows = [['Nível', k => k.n], ['Grau', k => k.grau], ['Pontos de Vida', k => k.pv.total], ['Energia ou Estamina', k => k.pe.total], ['Defesa', k => k.def.total], ['Deslocamento (m)', k => +k.desl.total.toFixed(1)], ['Iniciativa', k => k.ini.total], ['Atenção', k => k.aten.total], ['CD amaldiçoada', k => k.cdTec.total], ['CD de especialização', k => k.cdEsp.total], ['Ataque amaldiçoado', k => k.atkTec.total], ['Redução de dano', k => k.rd.total],
    ...ATTRS.map(([a, n]) => [n, k => k.A[a]]), ...TRS.map(([t]) => ['TR de ' + t, k => k.tr[t].total]), ...PERICIAS.map(([p]) => [p, k => k.per[p].total]),
    ...AU.map(a => ['Aptidão: ' + APTN[a], k => (k.aptEf || {})[a] || 0])];
  const best = vals => { const nums = vals.filter(v => typeof v === 'number'); if (nums.length < 2) return -1; const m = Math.max(...nums); return nums.filter(v => v === m).length === nums.length ? -1 : vals.indexOf(m); };
  return `<div class="page"><h1>Comparar fichas</h1><p class="lead">Valores finais, já com habilidades, treinos, equipamento e condições.</p>
  <div class="row wrap">${cs.map((c, i) => `<label class="fld"><span>Ficha ${i + 1}</span><select data-cmp="${i}">${L.map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.nome || 'Sem nome')}</option>`).join('')}</select></label>`).join('')}${L.length > 2 ? `<button class="btn ghost sm" data-act="cmp3">${S.ui.cmp3 ? 'Comparar só duas' : 'Adicionar uma terceira'}</button>` : ''}</div>
  <div class="tblwrap"><table class="tbl cmp"><thead><tr><th>Valor</th>${cs.map(c => `<th><a href="#ficha-${c.id}">${esc(c.nome || 'Sem nome')}</a></th>`).join('')}</tr></thead><tbody>
  ${rows.map(([l, f]) => { const v = ks.map(k => f(k)); const b = best(v); return `<tr><th>${l}</th>${v.map((x, i) => `<td class="${i === b ? 'best' : ''}">${typeof x === 'number' && /TR|Iniciativa|Ataque|^[A-ZÁ][a-zé]+$/.test(l) && !ATTRS.some(a => a[1] === l) && !/Nível|Pontos|Energia|Defesa|Atenção|CD|Redução|Desloc|Aptidão/.test(l) ? sig(x) : x}</td>`).join('')}</tr>`; }).join('')}
  </tbody></table></div><p class="muted sm">O maior valor de cada linha fica destacado.</p></div>`;
};
A.cmp3 = () => { S.ui.cmp3 = !S.ui.cmp3; if (!S.ui.cmp3) S.ui.cmp = S.ui.cmp.slice(0, 2); else S.ui.cmp = null; render(); };
document.addEventListener('change', ev => { const el = ev.target; if (el.dataset.cmp != null) { S.ui.cmp[+el.dataset.cmp] = el.value; render(); } });

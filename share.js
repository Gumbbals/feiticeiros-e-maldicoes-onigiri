/* Compartilhar fichas (personagem, ameaça e campanha) por link, com visibilidade e permissão de edição.
   Firestore: shared/{sid} = { owner, kind, nome, mode: privado|link|publico, edit: dono|mestre|todos, mestre, json, updated } */
'use strict';
const SH = {
  fs() { try { return window.firebase && firebase.firestore && (!firebase.apps || firebase.apps.length) ? firebase.firestore() : null; } catch (e) { return null; } },
  uid() { return store.user && store.user.id || ''; },
  async ready(ms = 8000) { const t0 = Date.now(); while (!this.fs() && Date.now() - t0 < ms) await new Promise(r => setTimeout(r, 200)); return this.fs(); },
  can(d) { const u = this.uid(); return !!d && (u && u === d.owner || d.edit === 'todos' || (d.edit === 'mestre' && u && u === d.mestre)); },
  link(sid) { return location.origin + location.pathname + '#ver-' + sid; },
  timers: {},
};
const isSh = id => String(id || '').startsWith('sh-');
/* o que vai para a nuvem do usuário: nunca as cópias abertas por link */
const _push = store.push.bind(store);
store.push = function (id) { const e = S.ents[id]; if (isSh(id)) return pushShared(e); _push(id); if (e && e.share && e.share.sid) pushShared(e); };
function shBody(e) { const b = JSON.parse(JSON.stringify(e)); delete b.share; delete b.sh; b.docs = (b.docs || []).filter(d => d.tipo !== 'arquivo'); return b; }
function pushShared(e) {
  if (!e) return; const sid = e.share ? e.share.sid : e.sh && e.sh.sid; if (!sid) return; const fs = SH.fs(); if (!fs) return;
  clearTimeout(SH.timers[sid]); SH.timers[sid] = setTimeout(async () => {
    try {
      const ref = fs.collection('shared').doc(sid), body = shBody(e);
      if (e.share) await ref.set({ owner: SH.uid(), kind: e.kind, nome: e.nome || '', mode: e.share.mode, edit: e.share.edit, mestre: e.share.mestre || '', json: JSON.stringify(body), updated: Date.now() });
      else await ref.update({ json: JSON.stringify({ ...body, id: e.sh.oid }), nome: e.nome || '', updated: Date.now() });
      S.cloud = 'conta'; paintCloud();
    } catch (err) { toast('Não foi possível salvar a ficha compartilhada: ' + (err.code === 'permission-denied' ? 'sem permissão de edição.' : 'sem conexão.')); }
  }, 1200);
}
/* cópia aberta por link sem permissão: desfaz a mudança local */
const _save = save;
save = function (e) { if (e && e.sh && !e.sh.can) { if (e.sh.orig) S.ents[e.id] = JSON.parse(e.sh.orig); toast('Esta ficha é só de leitura para você.'); setTimeout(render, 0); return; } _save(e); };

/* janela de compartilhamento */
A['sh-open'] = async el => {
  const e = ent(el.dataset.id || S.cur); if (!e) return;
  if (isSh(e.id)) { modal(`<h3>Ficha compartilhada</h3><p>Você abriu esta ficha por um link de ${esc(e.sh.ownerName || 'outra pessoa')}.</p><p>${e.sh.can ? 'Você pode editar: as mudanças vão para a versão compartilhada.' : 'Você só pode ler.'}</p><div class="row wrap"><button class="btn" data-act="sh-copy" data-sid="${e.sh.sid}">Copiar o link</button><button class="btn ghost" data-act="sh-clone" data-id="${e.id}">Salvar uma cópia minha</button></div>`); return; }
  if (!store.fb) { modal('<h3>Compartilhar</h3><p>O compartilhamento por link funciona no endereço oficial do site, com login.</p>'); return; }
  if (!store.user) { modal('<h3>Compartilhar</h3><p>Entre na sua conta para criar um link. A ficha continua salva neste aparelho enquanto isso.</p><button class="btn" data-act="acct">Entrar</button>'); return; }
  const s = e.share || { mode: 'link', edit: 'dono', mestre: '' };
  const camp = e.camp ? ent(e.camp) : null; const sugM = s.mestre || (camp && (camp.mestreUid || (camp.sh && camp.sh.owner))) || '';
  const opt = (name, v, l, d) => `<label class="sh-opt"><input type="radio" name="${name}" value="${v}" ${(name === 'mode' ? s.mode : s.edit) === v ? 'checked' : ''}><span><b>${l}</b><i>${d}</i></span></label>`;
  modal(`<h3>Compartilhar ${esc(e.nome || 'ficha')}</h3><form data-form="sh" class="stack" data-id="${e.id}">
    <fieldset><legend>Quem pode ver</legend>${opt('mode', 'privado', 'Só quem pode editar', 'O link não abre para mais ninguém.')}${opt('mode', 'link', 'Qualquer pessoa com o link', 'Não aparece em listas.')}${opt('mode', 'publico', 'Pública', 'Aparece em Fichas públicas no Portão.')}</fieldset>
    <fieldset><legend>Quem pode editar</legend>${opt('edit', 'dono', 'Só eu', 'Os outros só leem.')}${opt('edit', 'mestre', 'Eu e o mestre da campanha', 'Informe o código do mestre abaixo.')}${opt('edit', 'todos', 'Qualquer pessoa com o link', 'Útil para mesa aberta; qualquer um pode mudar.')}</fieldset>
    <label class="fld"><span>Código do mestre da campanha</span><input name="mestre" value="${esc(sugM)}" placeholder="O mestre vê o código dele na página Campanha"></label>
    <div class="row wrap"><button class="btn">${e.share ? 'Atualizar link' : 'Criar link'}</button>${e.share ? `<button type="button" class="btn ghost" data-act="sh-copy" data-sid="${e.share.sid}">Copiar link</button><button type="button" class="btn ghost danger" data-act="sh-stop" data-id="${e.id}">Parar de compartilhar</button>` : ''}</div>
    ${e.share ? `<p class="muted sm">${esc(SH.link(e.share.sid))}</p>` : ''}</form>`);
};
A['form:sh'] = async (f, d) => {
  const e = ent(f.dataset.id); const sid = (e.share && e.share.sid) || sidForte('');
  e.share = { sid, mode: d.get('mode') || 'link', edit: d.get('edit') || 'dono', mestre: (d.get('mestre') || '').trim() };
  if (e.share.edit === 'mestre' && !e.share.mestre) { toast('Informe o código do mestre ou escolha outra opção de edição.'); return; }
  const fs = await SH.ready(); if (!fs) { toast('Sem conexão com o servidor.'); return; }
  try { await fs.collection('shared').doc(sid).set({ owner: SH.uid(), kind: e.kind, nome: e.nome || '', mode: e.share.mode, edit: e.share.edit, mestre: e.share.mestre, json: JSON.stringify(shBody(e)), updated: Date.now() }); _save(e); render(); copyText(SH.link(sid), 'Link copiado'); A['sh-open']({ dataset: { id: e.id } }); }
  catch (err) { toast('Não foi possível criar o link (' + (err.code || 'erro') + ').'); }
};
A['sh-copy'] = el => copyText(SH.link(el.dataset.sid), 'Link copiado');
A['sh-stop'] = async el => { const e = ent(el.dataset.id); const fs = SH.fs(); try { if (fs) await fs.collection('shared').doc(e.share.sid).delete(); } catch (err) { fmLog('share.js:57', err); } delete e.share; _save(e); closeModal(); toast('O link deixou de funcionar.'); render(); };
A['sh-clone'] = el => { const e = JSON.parse(JSON.stringify(ent(el.dataset.id))); delete e.sh; e.id = uid(); e.nome = (e.nome || 'Ficha') + ' (cópia)'; _save(e); closeModal(); go((e.kind === 'threat' ? 'ameaca-' : e.kind === 'campaign' ? 'campanha-' : 'ficha-') + e.id, e.id); toast('Cópia salva nas suas fichas.'); };

/* abrir um link: #ver-<sid> */
V.ver = () => `<div class="page narrow"><div class="empty"><p id="ver-st">Abrindo a ficha compartilhada…</p></div></div>`;
AFTER.ver = async () => {
  const sid = S.route.split('-').slice(1).join('-'); const st = () => $('#ver-st');
  if (!safeId(sid)) { if (st()) st().textContent = 'Este link não é válido.'; return; }
  const fs = await SH.ready(); if (!fs) { if (st()) st().textContent = 'Não foi possível conectar. Verifique a internet e recarregue.'; return; }
  await new Promise(r => setTimeout(r, store.user || !store.fb ? 0 : 600));
  try {
    const sn = await fs.collection('shared').doc(sid).get(); if (!sn.exists) { if (st()) st().textContent = 'Este link não existe mais.'; return; }
    const d = sn.data(); const body = JSON.parse(d.json); const id = 'sh-' + sid;
    const mine = SH.uid() && SH.uid() === d.owner; const orig = Object.values(S.ents).find(x => x.share && x.share.sid === sid);
    if (mine && orig) { go((orig.kind === 'threat' ? 'ameaca-' : orig.kind === 'campaign' ? 'campanha-' : 'ficha-') + orig.id, orig.id); return; }
    if (!body || typeof body !== 'object' || !['char', 'threat', 'campaign', 'summon'].includes(body.kind)) { if (st()) st().textContent = 'Este link não é de uma ficha.'; return; } delete body.share; delete body.webhook;
    const e = entPreenche({ ...body, id, sh: { sid, owner: d.owner, oid: body.id, can: SH.can(d), mode: d.mode, edit: d.edit, ownerName: d.ownerName || '' } }); e.sh.orig = JSON.stringify(e);
    if (e.kind === 'char') e.modo = 'jogo'; if (e.kind === 'threat') e.modo = 'jogo';
    S.ents[id] = e; store.saveLocal();
    go((e.kind === 'threat' ? 'ameaca-' : e.kind === 'campaign' ? 'campanha-' : 'ficha-') + id, id);
  } catch (err) { if (st()) st().textContent = err.code === 'permission-denied' ? 'Esta ficha é privada. Peça ao dono para mudar a visibilidade ou entre com a conta que pode editá-la.' : 'Não foi possível abrir a ficha.'; }
};
/* ao abrir de novo uma cópia compartilhada, busca a versão mais nova */
async function refreshShared(e) { const fs = SH.fs(); if (!fs || !e || !e.sh) return; try { const sn = await fs.collection('shared').doc(e.sh.sid).get(); if (!sn.exists) return; const d = sn.data(); const body = JSON.parse(d.json); if ((d.updated || 0) > (e.sh.seen || 0)) { if (!body || body.kind !== e.kind) return; delete body.share; const n = entPreenche({ ...body, id: e.id, modo: e.modo, sh: { ...e.sh, can: SH.can(d), seen: d.updated } }); n.sh.orig = JSON.stringify(n); S.ents[e.id] = n; render(); } } catch (err) { fmLog('share.js:80', err); } }
/* o dono recebe as edições feitas por outros (mestre ou qualquer um) */
async function pullOwned() { const fs = await SH.ready(15000); if (!fs || !store.user) return; for (const e of Object.values(S.ents)) { if (!e.share || e.deleted) continue; try { const sn = await fs.collection('shared').doc(e.share.sid).get(); if (!sn.exists) continue; const d = sn.data(); if ((d.updated || 0) > (e.updated || 0) + 2000) { const b = JSON.parse(d.json); if (!b || typeof b !== 'object' || Array.isArray(b)) continue; delete b.sh; delete b.webhook; delete b.notasN; const n = entPreenche({ ...b, kind: e.kind, id: e.id, share: e.share, updated: d.updated }); if (e.webhook) n.webhook = e.webhook; if (e.notasN !== undefined) n.notasN = e.notasN; S.ents[e.id] = n; store.saveLocal(); _push(e.id); } } catch (err) { fmLog('share.js:82', err); } } }
setTimeout(pullOwned, 4000);

/* botões nas fichas e faixa de aviso */
fmExt.depois('decorate', 'share:dec', function (base) { const e = curEnt();
  if (['ficha', 'ameaca', 'campanha'].includes(base) && e && !$('.sh-btn')) {
    const bar = $('.fp-acts, .sh-acts, .page > .row.wrap, .cp-acts'); if (bar) { const b = document.createElement('button'); b.className = 'btn sm sh-btn' + (e.share ? ' on' : ''); b.dataset.act = 'sh-open'; b.dataset.id = e.id; b.textContent = e.share ? 'Compartilhada' : 'Compartilhar'; bar.appendChild(b); }
    if (e.sh) { const p = document.createElement('p'); p.className = 'note sh-note'; p.innerHTML = `Ficha compartilhada por link · ${e.sh.can ? 'você pode editar' : 'somente leitura'} <button class="btn ghost sm" data-act="sh-clone" data-id="${e.id}">Salvar uma cópia minha</button>`; const pg = $('#app .page'); if (pg) pg.prepend(p); if (!e.sh.can) document.body.classList.add('ro'); if (!e.sh._r) { e.sh._r = 1; refreshShared(e); } }
  }
  if (!(e && e.sh && !e.sh.can && ['ficha', 'ameaca', 'campanha'].includes(base))) document.body.classList.remove('ro');
  if (base === 'portao' && !$('.pub-sec')) paintPublic(); });
async function paintPublic() { const host = $('#app .page'); if (!host) return; const fs = await SH.ready(6000); if (!fs || S.route.split('-')[0] !== 'portao') return;
  try { const q = await fs.collection('shared').where('mode', '==', 'publico').limit(40).get(); if (!q.size || $('.pub-sec')) return; const docs = q.docs.filter(d => safeId(d.id)).sort((a, b) => (b.data().updated || 0) - (a.data().updated || 0)).slice(0, 12);
    const sec = document.createElement('section'); sec.className = 'pub-sec'; sec.innerHTML = `<h2>Fichas públicas</h2><div class="cards">${docs.map(d => { const x = d.data(); return `<a class="card pub" href="#ver-${d.id}"><div><h3>${esc(x.nome || 'Sem nome')}</h3><p class="muted">${{ char: 'Personagem', threat: 'Ameaça', campaign: 'Campanha' }[x.kind] || ''}</p></div></a>`; }).join('')}</div>`; host.appendChild(sec); } catch (err) { fmLog('share.js:95', err); } }

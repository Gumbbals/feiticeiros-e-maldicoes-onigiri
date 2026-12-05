/* Frente A: condições automáticas (LR p.208–209; lista de condições LR p.317).
   Quando um ataque ou feitiço com condições acerta (Mesa, mapa ou conjurado da ficha / Ações rápidas), abre
   "Aplicar condições": rola o TR do alvo contra a CD do atacante, aplica as que falharam na ficha do alvo, na linha
   da Mesa (que vai para a Mesa ao vivo pelo save) e nos tokens do mapa (vtOp, que sincroniza a sala), com a duração
   do feitiço, registra no log e mostra "Desfazer" em 1 toque.
   Regras (LR p.208): feitiço de TR aplica as condições na falha do TR; feitiço de Teste de Ataque: o alvo acertado faz
   um TR e recebe as condições na falha (o livro não diz qual TR: fica à escolha do mestre).
   LR p.209: duração padrão pela tabela; o alvo repete o TR com a mesma CD no fim de cada turno dele e se livra ao passar. */
(function () {
  'use strict';
  const CA = { o: null, cap: null, mapa: false, log0: null };
  const TEM_VT = () => typeof VT !== 'undefined' && VT.st && Array.isArray(VT.st.tokens);
  const REGRA_TR = 'O alvo recebe as condições se falhar no TR <span class="src">LR p.208</span>.';
  const REGRA_ATQ = 'Acertado, o alvo faz um TR e recebe as condições na falha; o livro não diz qual TR, o mestre escolhe <span class="src">LR p.208</span>.';
  const REGRA_DUR = 'Duração pela tabela do feitiço; no fim de cada turno dele, o alvo repete o TR com a mesma CD e se livra ao passar <span class="src">LR p.209</span>.';

  /* condições de um feitiço da ficha: a linha "Condições: Nome (duração); ..." que a Forja escreve; sem ela, forja.conds */
  function caCondsFeit(f) {
    if (!f) return [];
    const out = [], ln = String(f.desc || '').split('\n').find(l => l.startsWith('Condições: '));
    if (ln) { const re = /([A-ZÀ-Ý][A-Za-zÀ-ÿ]+) \(([^)]*)\)/g; let m; while ((m = re.exec(ln.slice(11)))) { const r = /^(\d+) rodadas?/.exec(m[2]); out.push({ n: m[1], r: r ? +r[1] : 0, dur: m[2] }); } }
    if (!out.length && f.forja && Array.isArray(f.forja.conds)) f.forja.conds.forEach(c => { if (c && c.n) out.push({ n: String(c.n), r: 0, dur: '' }); });
    return out.slice(0, 8);
  }
  const caTemConds = f => caCondsFeit(f).length > 0;

  /* alvos: linhas da Mesa e, com o mapa aberto, tokens que não estão na Mesa */
  function caAlvos() {
    const L = [], m = meta();
    ((m.mesa && m.mesa.list) || []).forEach((x, i) => L.push({ k: 'm:' + i, nome: x.nome || 'Sem nome', ref: x.ref || '' }));
    if (TEM_VT()) VT.st.tokens.forEach(t => { if (t.ref && L.some(a => a.ref === t.ref)) return; L.push({ k: 't:' + t.id, nome: (t.nome || 'Token') + ' (mapa)', ref: t.ref || '', tok: t.id }); });
    return L;
  }
  const caTok = a => TEM_VT() ? VT.st.tokens.find(t => (a.tok && t.id === a.tok) || (a.ref && t.ref === a.ref)) : null;
  function caChaveTok(t) { const i = t && t.ref ? meta().mesa.list.findIndex(x => x.ref === t.ref) : -1; return i >= 0 ? 'm:' + i : 't:' + (t && t.id); }

  function caTrB(alvo, tr) {
    const e = alvo.ref ? ent(alvo.ref) : null;
    try {
      if (e && e.kind === 'char') { const v = calcChar(e).tr[tr]; return v ? v.total : null; }
      if (e && e.kind === 'threat') { const v = calcThreat(e).tr[tr]; return v ? v.total : null; }
    } catch (er) { fmLog('condicoes-auto.js:tr', er); }
    const t = caTok(alvo); return t && t.r && t.r.tr && t.r.tr[tr] != null ? +t.r.tr[tr] : null;
  }
  function caCD(de, f) {
    const e = de && de.ref ? ent(de.ref) : null; let cd = null;
    try { if (e && e.kind === 'char') cd = calcChar(e).cdTec.total; else if (e && e.kind === 'threat') cd = calcThreat(e).cd.total; else if (de && de.tok && de.tok.r) cd = +de.tok.r.cd || null; }
    catch (er) { fmLog('condicoes-auto.js:cd', er); }
    const m = f && /CD ([+−-]\d+) \(troca de aspectos\)/.exec(f.desc || ''); if (cd != null && m) cd += +m[1].replace('−', '-');
    return cd;
  }

  function caHtml(o) {
    const al = caAlvos(), atq = o.tr === 'ataque', livre = !o.feit;
    const alvo = o.alvo && al.some(a => a.k === o.alvo) ? o.alvo : (al.find(a => !o.de || !o.de.ref || a.ref !== o.de.ref) || al[0]).k;
    const trSel = livre ? '' : atq || !o.tr ? (o.feit.forja && o.feit.forja.trAttr) || 'Fortitude' : o.tr;
    const cd = o.cd != null ? o.cd : caCD(o.de, o.feit);
    const fichaF = o.cid && ent(o.cid) ? (ent(o.cid).feiticos || []).map((f, i) => [f, i]).filter(([f]) => caTemConds(f)) : [];
    return `<h3>Aplicar condições</h3><form data-form="ca-aplica" class="stack">
      ${o.cid ? `<label class="fld"><span>Origem</span><select name="fonte" data-ca-fonte><option value="">Condição avulsa</option>${fichaF.map(([f, i]) => `<option value="${i}" ${o.feit === f ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}</select></label>` : `<p class="muted">${esc(o.fonte || '')}${o.de ? ' · ' + esc(o.de.nome || '') : ''}</p>`}
      <label class="fld"><span>Alvo</span><select name="t">${al.map(a => `<option value="${a.k}" ${a.k === alvo ? 'selected' : ''}>${esc(a.nome)}</option>`).join('')}</select></label>
      ${livre ? `<div class="grid2"><label class="fld"><span>Condição</span><select name="cn">${CONDS.map(n => `<option>${n}</option>`).join('')}</select></label><label class="fld"><span>Rodadas (0 = sem prazo)</span><input name="cr" type="number" min="0" max="99" inputmode="numeric" value="0"></label></div>`
        : `<fieldset class="stack"><legend>Condições</legend>${o.conds.map((c, i) => `<label class="chk"><input type="checkbox" name="c" value="${i}" checked> ${esc(c.n)}${c.dur ? ` <span class="muted">· ${esc(c.dur)}</span>` : ''}</label>`).join('')}</fieldset>`}
      <div class="grid2"><label class="fld"><span>Teste de resistência</span><select name="tr"><option value="" ${trSel ? '' : 'selected'}>Sem teste (aplica direto)</option>${TRS.map(([n]) => `<option ${n === trSel ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="fld"><span>CD</span><input name="cd" type="number" min="1" max="99" inputmode="numeric" value="${cd != null ? cd : ''}"></label></div>
      <label class="fld"><span>Bônus do TR (vazio = o da ficha do alvo)</span><input name="b" type="number" min="-20" max="60" inputmode="numeric"></label>
      <div class="row wrap"><button class="btn" data-ca-ok>${livre || !trSel ? 'Aplicar' : 'Rolar TR e aplicar'}</button><button type="button" class="btn ghost" data-act="ca-fecha">Agora não</button></div></form>
      <p class="muted sm">${atq ? REGRA_ATQ : REGRA_TR} ${REGRA_DUR}${atq && o.cast ? ' Aplique só se o ataque acertou a Defesa do alvo.' : ''}</p>`;
  }
  function caAbre(o) {
    if (!caAlvos().length) { toast('Ponha o alvo na Mesa (ou abra o mapa) para aplicar condições.'); return false; }
    CA.o = Object.assign({ conds: [] }, o); if (CA.o.feit && !CA.o.conds.length) CA.o.conds = caCondsFeit(CA.o.feit);
    modal(caHtml(CA.o)); return true;
  }
  A['ca-fecha'] = () => closeModal();
  /* E-08: o botão diz o que vai acontecer: sem teste escolhido, só "Aplicar" */
  document.addEventListener('change', ev => { const s = ev.target; if (!s || s.name !== 'tr' || !s.closest('form[data-form="ca-aplica"]')) return;
    const b = s.form.querySelector('[data-ca-ok]'); if (b) b.textContent = s.value ? 'Rolar TR e aplicar' : 'Aplicar'; });
  document.addEventListener('change', ev => {
    const el = ev.target; if (!el.dataset || el.dataset.caFonte == null || !CA.o) return;
    const c = ent(CA.o.cid), f = el.value === '' || !c ? null : (c.feiticos || [])[+el.value];
    const al = $('#modal select[name="t"]'); caAbre({ cid: CA.o.cid, de: CA.o.de, alvo: al && al.value, feit: f, tr: f ? f.tr : '', fonte: f ? f.nome : '' });
  });

  /* aplica nas três pontas e devolve como desfazer */
  function caAplica(alvo, cs) {
    const snap = { ents: {}, tok: [] }, guarda = e => { if (e && e.id && !snap.ents[e.id]) snap.ents[e.id] = JSON.stringify(e); };
    const m = meta(), ref = alvo.ref, e = ref ? ent(ref) : null; guarda(m);
    if (e && e.kind === 'char') {
      guarda(e); e.conds = e.conds || [];
      cs.forEach(c => { const x = e.conds.find(y => y.n === c.n); if (x) { x.r = Math.max(+x.r || 0, c.r); x.perm = x.r ? 0 : 1; } else e.conds.push({ n: c.n, r: c.r, perm: c.r ? 0 : 1 }); });
      save(e);
    }
    m.mesa.list.forEach((x, i) => {
      if (alvo.k !== 'm:' + i && !(ref && x.ref === ref)) return; x.conds = x.conds || [];
      cs.forEach(c => { const base = s => String(s).replace(/ \(\d+\)$/, '');
        if (e && e.kind === 'char') { if (!x.conds.includes(c.n)) x.conds.push(c.n); return; }   /* a ficha guarda o prazo (mesaSync) */
        x.conds = x.conds.filter(s => base(s) !== c.n); x.conds.push(c.r ? `${c.n} (${c.r})` : c.n); });   /* formato de prazo da Mesa (v3.js) */
    });
    save(m);
    if (TEM_VT()) VT.st.tokens.forEach(t => { if (!(alvo.tok === t.id || (ref && t.ref === ref))) return;
      cs.forEach(c => { if ((t.conds || []).includes(c.n)) return; vtOp({ t: 'cond', id: t.id, c: c.n }); snap.tok.push([t.id, c.n]); }); });
    Object.values(S.ents).forEach(mp => { if (!mp || mp.kind !== 'mapa' || !ref || (TEM_VT() && VT.id === mp.id) || !Array.isArray(mp.tokens)) return;   /* mapas fechados */
      let mud = false; mp.tokens.forEach(t => { if (t.ref !== ref) return; t.conds = t.conds || []; cs.forEach(c => { if (!t.conds.includes(c.n)) { if (!mud) guarda(mp); t.conds.push(c.n); mud = true; } }); }); if (mud) save(mp); });
    return snap;
  }
  function caDesfaz() {
    const s = CA.desf; CA.desf = null; const ub = $('#undo'); if (ub) ub.classList.remove('on'); if (!s) { toast('Nada para desfazer'); return; }
    Object.keys(s.ents).forEach(id => { const o = JSON.parse(s.ents[id]); S.ents[id] = o; save(o); });
    if (TEM_VT()) s.tok.forEach(([id, n]) => { const t = VT.st.tokens.find(x => x.id === id); if (t && (t.conds || []).includes(n)) vtOp({ t: 'cond', id, c: n }); });
    render(); toast('Condições desfeitas');
  }
  A['ca-desfaz'] = caDesfaz;
  function caMostraDesfaz(snap, msg) {
    CA.desf = snap; const ub = $('#undo'); if (!ub) return;
    ub.innerHTML = `<span>${esc(msg)}</span><button data-act="ca-desfaz">Desfazer</button>`; ub.classList.add('on');
    clearTimeout(caMostraDesfaz.t); caMostraDesfaz.t = setTimeout(() => ub.classList.remove('on'), 10000);
  }

  A['form:ca-aplica'] = (f, d) => {
    const o = CA.o; if (!o) { closeModal(); return; }
    const alvo = caAlvos().find(a => a.k === d.get('t')); if (!alvo) { toast('Escolha um alvo.'); return; }
    const cs = (!o.feit ? [{ n: String(d.get('cn') || ''), r: clamp(parseInt(d.get('cr'), 10) || 0, 0, 99), dur: '' }] : d.getAll('c').map(i => o.conds[+i])).filter(c => c && CONDS.concat('Sangramento', 'Desmembramento').includes(c.n));
    if (!cs.length) { toast('Marque ao menos uma condição.'); return; }
    const tr = String(d.get('tr') || ''), cd = parseInt(d.get('cd'), 10), nomes = cs.map(c => c.n).join(', ');
    let txt = 'Sem teste', total = '—', falhou = true;
    if (tr) {
      if (!(cd > 0)) { toast('Informe a CD.'); const i = $('#modal input[name="cd"]'); if (i) i.focus(); return; }
      const bs = String(d.get('b') || '').trim(); let b = bs === '' ? caTrB(alvo, tr) : parseInt(bs, 10); const semB = b == null || isNaN(b); if (semB) b = 0;
      const nat = 1 + Math.floor(Math.random() * 20); total = nat + b; falhou = total < cd;
      txt = `TR de ${tr}: <span class="die">${nat}</span> ${sig(b)}${semB ? ' (bônus não encontrado)' : ''} = ${total} contra CD ${cd}: ${falhou ? 'falhou' : 'passou'}`;
    }
    closeModal();
    const quem = `${o.de && o.de.nome ? o.de.nome + ' → ' : ''}${alvo.nome}`, plano = txt.replace(/<[^>]+>/g, '');
    if (!falhou) { logRoll(`${alvo.nome} resiste: ${nomes}`, `${txt} · nenhuma condição aplicada`, total, ''); if (TEM_VT()) vtOp({ t: 'log', txt: `${alvo.nome} resiste a ${nomes} (${plano})`, k: 'miss' }); render(); return; }
    const snap = caAplica(alvo, cs);
    const lista = cs.map(c => esc(c.n) + (c.r ? ` (${c.r} ${c.r === 1 ? 'rodada' : 'rodadas'})` : c.dur ? ` (${esc(c.dur)})` : '')).join(', ');
    logRoll(`${quem}: condições`, `${txt} · aplica ${lista}${tr ? ` · repete o TR (CD ${cd}) no fim de cada turno dele` : ''}`, total, tr ? 'fail' : '');
    if (TEM_VT()) vtOp({ t: 'log', txt: `${quem}: ${nomes} (${plano})`, k: 'hit' });
    caMostraDesfaz(snap, `${nomes} em ${alvo.nome}`); render();
  };

  /* ---------- ganchos ---------- */
  fmExt.raiz('A', A);
  /* Mesa e mapa: feitiços de Teste de Ataque com condição entram na lista de ataques (os de TR não: não são contra a Defesa) */
  fmExt.filtro('atkOptions', 'condicoes-auto:feiticos', (r, x) => {
    const e = x && x.ref ? ent(x.ref) : null; if (!e || e.kind !== 'char' || !Array.isArray(r)) return r;
    const k = calcChar(e), atq = f => { const m = /Acerto ([+−-]\d+) \(troca de aspectos\)/.exec(f.desc || ''); return m ? +m[1].replace('−', '-') : 0; };
    (e.feiticos || []).forEach((f, i) => { if (f && f.tr === 'ataque' && caTemConds(f)) r.push({ id: 'caf' + i, n: f.nome || 'Feitiço', b: k.atkTec.total + atq(f), dano: f.dano || '', melee: false, conds: caCondsFeit(f), feit: f }); });
    return r;
  });
  fmExt.envolve('A.form:mesa-atk', 'condicoes-auto:mesa', prox => function (f, d) {
    const L = meta().mesa.list, a = L[+d.get('a')], ti = +d.get('t'), o = a && atkOptions(a).find(z => z.id === d.get('w')), l0 = S.log[0];
    const r = prox.apply(this, arguments);
    if (o && o.conds && o.conds.length && S.log[0] !== l0 && /: acerto/.test(S.log[0].html || '')) caAbre({ fonte: o.n, de: { nome: a.nome, ref: a.ref }, feit: o.feit, conds: o.conds, tr: 'ataque', alvo: 'm:' + ti });
    return r;
  });
  /* ficha / Ações rápidas: depois de conjurar um feitiço com condições */
  function caDepoisCast(c, sp) {
    if (!c || !sp || !caTemConds(sp) || S.log[0] === CA.log0 || $('#modal.on form[data-form="fund"]')) return;
    const al = caAlvos().filter(a => a.ref !== c.id); if (!al.length) return;
    const cdL = S.log.slice(0, 4).map(l => /CD (\d+)/.exec(l.html || '')).find(Boolean);
    caAbre({ fonte: sp.nome, de: { nome: c.nome, ref: c.id }, feit: sp, tr: sp.tr || '', cd: cdL ? +cdL[1] : null, cast: true });
  }
  fmExt.antes('A.cast', 'condicoes-auto:cast0', () => { CA.log0 = S.log[0]; });
  fmExt.depois('A.cast', 'condicoes-auto:cast', el => { const c = curEnt(); caDepoisCast(c, c && c.feiticos && c.feiticos[+el.dataset.i]); });
  fmExt.antes('A.form:fund', 'condicoes-auto:fund0', () => { CA.log0 = S.log[0]; });
  fmExt.depois('A.form:fund', 'condicoes-auto:fund', f => { const c = curEnt(); caDepoisCast(c, c && c.feiticos && c.feiticos[+f.dataset.i]); });
  A['ca-ficha'] = () => { const c = curEnt(); if (!c || c.kind !== 'char') return; caAbre({ cid: c.id, de: { nome: c.nome, ref: c.id } }); };

  /* o mapa carrega sob demanda: os ganchos dele entram quando ele existe */
  function caGanchosMapa() {
    if (CA.mapa || typeof vtResolveAtaque !== 'function' || typeof vtOp !== 'function') return; CA.mapa = true;
    fmExt.antes('vtOp', 'condicoes-auto:captura', op => { if (CA.cap) CA.cap.push(op); });
    fmExt.envolve('vtResolveAtaque', 'condicoes-auto:mapa', prox => function (A2, alvo) {
      CA.cap = []; let ops; try { prox.apply(this, arguments); } finally { ops = CA.cap; CA.cap = null; }
      if (!ops.some(op => op.k === 'hit' || op.k === 'crit') || !TEM_VT()) return;
      const at = VT.st.tokens.find(t => t.id === A2.de), o = at && at.ref && ent(at.ref) ? atkOptions({ ref: at.ref }).find(z => z.n === A2.atk.n) : null;
      if (o && o.conds && o.conds.length) caAbre({ fonte: o.n, de: { nome: at.nome, ref: at.ref, tok: at }, feit: o.feit, conds: o.conds, tr: 'ataque', alvo: caChaveTok(alvo) });
    });
  }
  if (typeof vtcCarrega === 'function') fmExt.envolve('vtcCarrega', 'condicoes-auto:mapa-carregou', prox => function () {
    const p = prox.apply(this, arguments); if (p && p.then) p.then(caGanchosMapa, e => fmLog('condicoes-auto.js:carga', e)); return p; });
  caGanchosMapa();
  fmExt.depois('decorate', 'condicoes-auto:decora', base => {
    caGanchosMapa();
    if (base !== 'ficha' || $('#app [data-act="ca-ficha"]')) return; const c = curEnt(); if (!c || c.kind !== 'char') return;
    const B = '<button type="button" class="btn sm ghost ca-btn" data-act="ca-ficha">Aplicar condição a um alvo</button>', r = $('#app .fp-rest');   /* a linha de descanso fica à vista também no celular */
    if (r) r.insertAdjacentHTML('beforeend', B); else { const h = $('#app .fp-conds .fp-t') || $('#app .conds > span'); if (h) h.insertAdjacentHTML('afterend', B); }
  });
  window.caAbre = caAbre; window.caCondsFeit = caCondsFeit;
})();

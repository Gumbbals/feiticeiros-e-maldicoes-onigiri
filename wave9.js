/* onda 9 — resumo de combate para mesas virtuais (Owlbear Rodeo) */
function resumoVtt(e) { const tmp = e && e.id && !S.ents[e.id]; if (tmp) S.ents[e.id] = e; try { return resumoVtt0(e); } finally { if (tmp) delete S.ents[e.id]; } }
function resumoVtt0(e) { try {
  const T = (d) => d && typeof d.total === 'number' ? d.total : 0, ob = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, T(v)]));
  if (e.kind === 'char') { const k = calcChar(e);
    return { v: 1, kind: 'char', nome: e.nome || 'Sem nome', pv: T(k.pv), pvAtual: e.rec && e.rec.pv != null ? e.rec.pv : T(k.pv), pe: T(k.pe), peNome: k.peName || 'PE', def: T(k.def), rd: T(k.rd), aten: T(k.aten), ini: T(k.ini), desl: T(k.desl), cd: T(k.cdTec),
      per: ob(k.per), tr: ob(k.tr), atk: atkOptions({ ref: e.id }).map(o => ({ n: o.n, b: o.b, dano: o.dano })) }; }
  if (e.kind === 'threat') { const k = calcThreat(e), salvo = e.id && ent(e.id);
    return { v: 1, kind: 'threat', nome: e.nome || 'Sem nome', pv: T(k.pv), pvAtual: T(k.pv), def: T(k.def), rd: +k.rd || 0, aten: T(k.aten), ini: T(k.ini), cd: T(k.cd), per: {}, tr: ob(k.tr), atk: salvo ? atkOptions({ ref: e.id }).map(o => ({ n: o.n, b: o.b, dano: o.dano })) : [{ n: 'Ataque (tabela)', b: T(k.acerto), dano: k.dn && k.dn.dado || '' }] }; }
  if (e.kind === 'summon') { const k = calcSummon(e);
    return { v: 1, kind: 'summon', nome: e.nome || 'Sem nome', pv: T(k.pv), pvAtual: e.rec && e.rec.pv != null ? e.rec.pv : T(k.pv), def: T(k.def), rd: 0, aten: 10, ini: 0, desl: T(k.desl), per: {}, tr: {}, atk: atkOptions({ ref: e.id }).map(o => ({ n: o.n, b: o.b, dano: o.dano })) }; }
} catch (x) { fmLog('wave9.js:12', x); } return null; }
/* inclui o resumo no documento compartilhado */
pushShared = function (e) {
  if (!e) return; const sid = e.share ? e.share.sid : e.sh && e.sh.sid; if (!sid) return; const fs = SH.fs(); if (!fs) return;
  clearTimeout(SH.timers[sid]); SH.timers[sid] = setTimeout(async () => {
    try { const ref = fs.collection('shared').doc(sid), body = shBody(e), r = resumoVtt(e), resumo = r ? JSON.stringify(r) : '';
      if (e.share) await ref.set({ owner: SH.uid(), kind: e.kind, nome: e.nome || '', mode: e.share.mode, edit: e.share.edit, mestre: e.share.mestre || '', json: JSON.stringify(body), resumo, updated: Date.now() });
      else await ref.update({ json: JSON.stringify({ ...body, id: e.sh.oid }), nome: e.nome || '', resumo, updated: Date.now() });
      S.cloud = 'conta'; paintCloud();
    } catch (err) { toast('Não foi possível salvar a ficha compartilhada: ' + (err.code === 'permission-denied' ? 'sem permissão de edição.' : 'sem conexão.')); }
  }, 1200); };

/* ---------- F1 (regras do personagem, rodada A do Prompt_Correcao_99) ---------- */
/* render sem reentrada: um change disparado pelo blur durante o innerHTML (R1-27) espera o render atual terminar */
{ const _rF1 = window.render; let ocupado = false, deNovo = false;
  window.render = function () { if (ocupado) { deNovo = true; return; } ocupado = true; try { _rF1.apply(this, arguments); f1Rbar(); } finally { ocupado = false; } if (deNovo) { deNovo = false; queueMicrotask(() => window.render()); } }; }
/* núcleo secundário do Corpo Amaldiçoado Mutante limitado pelos PV e PE máximos do primário (LR p.40) */
{ fmExt.envolve('calcChar', 'wave9:ccF1', _ccF1 => function (c) { const k = _ccF1(c);
  if (c && c.origem === 'mutante' && Array.isArray(c.nucleos) && !c.__nucPri && (c.nucleoAt || 0) !== (c.nucleoPri || 0)) { const P = c.nucleos[c.nucleoPri || 0]; if (P) { const cp = { ...c, __nucPri: 1 }; NUC_F.forEach(f => { if (P[f] != null) cp[f] = P[f]; }); cp.niveis = nucNiv(cp, k.n);
    const kp = _ccF1(cp); if (k.pv.total > kp.pv.total) addP(k.pv, 'Limite do núcleo primário (LR p.40)', kp.pv.total - k.pv.total); if (k.pe.total > kp.pe.total) addP(k.pe, 'Limite do núcleo primário (LR p.40)', kp.pe.total - k.pe.total); } }
  return k; }); }
/* o − rápido da barra de PV segue as regras das Portas da Morte (LR p.313) */
{ const _hsF1 = A['hp-step']; A['hp-step'] = el => { const c = curEnt(); if (c && c.kind === 'char' && +el.dataset.v < 0) { const k = calcChar(c); const m = danoPV(c, k, -el.dataset.v); save(c); render(); if (m.length) toast(m.join(' · ')); return; } return _hsF1 && _hsF1(el); }; }
/* decisões do Narrador nas Configurações da ficha (R1-13, R1-14, LR p.40) */
{ const _cfgF1 = A['fp-cfg']; A['fp-cfg'] = el => { const r = _cfgF1(el); const c = curEnt(), box = $('#modal .cfg-box') || $('#modal .modal-box'); if (!c || c.kind !== 'char' || !box || box.querySelector('.f1-narr')) return r; const k = calcChar(c), it = [];
  if (k.n >= 19) it.push(`<label class="fld"><span>Grau nos níveis 19 e 20 (decisão do Narrador; a referência do livro vai até o 18, LR p.45)</span><select data-bind="grauN"><option value="">1° Grau (padrão)</option>${GRAUS.map(g => `<option value="${g}" ${c.grauN === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>`);
  if (!SPECS[c.niveis[0]].peMod && c.niveis.some(s => SPECS[s].peMod)) it.push(`<label class="chk"><input type="checkbox" data-bind="peModMulti" ${c.peModMulti ? 'checked' : ''}> Somar o modificador de ${ATTR_NAME[c.attrTec]} na energia mesmo com o 1° nível fora de Técnica, Controlador ou Suporte (leitura da p.46; a p.44 diz que não; decisão do Narrador)</label>`);
  if (c.origem === 'mutante' && k.n >= 15) it.push(`<label class="chk"><input type="checkbox" data-bind="tamGrande" ${c.tamGrande ? 'checked' : ''}> Tornar-se uma criatura Grande (opcional a partir do 15° nível, LR p.40)</label>`);
  if (it.length) { const last = box.querySelector('.row.wrap:last-child'); const h = `<section class="f1-narr"><h4>Decisões do Narrador</h4><div class="stack">${it.join('')}</div></section>`; if (last) last.insertAdjacentHTML('beforebegin', h); else box.insertAdjacentHTML('beforeend', h); }
  return r; }; }
/* barra fixa da ficha no celular: botão "Ações rápidas" com dano e cura, descanso, dados de vida, ataques e Feitiços (R1-23) */
function f1Rbar() { const b = $('#rbar'); if (!b || !b.querySelector('.rb') || b.querySelector('[data-act="f1-acoes"]')) return; b.insertAdjacentHTML('beforeend', '<button class="st f1-qa-b" data-act="f1-acoes" aria-label="Ações rápidas" title="Ações rápidas">' + fi('mais') + '</button>'); }
A['f1-acoes'] = () => { const c = curEnt(); if (!c || c.kind !== 'char') return; const k = calcChar(c);
  modal(`<div class="f1-qa"><h3>Ações rápidas</h3>
    <form data-form="hp" class="row wrap"><input name="v" type="number" min="0" inputmode="numeric" placeholder="Valor" aria-label="Valor de dano ou cura" required><button class="btn danger" name="k" value="dano">Dano</button><button class="btn heal" name="k" value="cura">Cura</button></form>
    <div class="row wrap"><button class="btn ghost" data-act="rest" data-k="curto">Descanso curto</button><button class="btn ghost" data-act="rest" data-k="longo">Descanso longo</button>${dvHtml(c, k)}</div>
    ${c.ataques.length ? `<h4>Ataques</h4><div class="row wrap">${c.ataques.map(a => { const v = atkB(k, a); return `<button class="btn ghost" data-act="roll20" data-b="${v}" data-l="${esc(a.nome)}">${esc(a.nome)} ${sig(v)}</button>`; }).join('')}</div>` : ''}
    ${c.feiticos.length ? `<h4>${c.origem === 'restringido' ? 'Técnicas' : 'Feitiços'}</h4><div class="row wrap">${c.feiticos.map((f, i) => `<button class="btn ghost" data-act="cast" data-i="${i}" data-ok="1">${esc(f.nome)} · ${feitCusto(c, f)} ${k.peName}</button>`).join('')}</div>` : ''}</div>`); };
document.addEventListener('click', ev => { if (ev.target.closest('#modal .f1-qa [data-act]')) setTimeout(() => { if ($('#modal .f1-qa')) closeModal(); }, 0); }, true);
/* Mesa de combate: dano num personagem segue as Portas da Morte, a Exaustão 4 e o dano massivo (LR p.313, p.324) */
{ const _mwF1 = mesaWrite; mesaWrite = function (x) { const e = x && x.ref ? ent(x.ref) : null; if (!e || e.kind !== 'char') return _mwF1(x);
  const k = calcChar(e), antes = e.rec.pv ?? k.pv.total, dano = antes - x.pv; if (!(dano > 0)) return _mwF1(x);
  e.rec.pv = antes; const m = danoPV(e, k, dano); x.pv = e.rec.pv; e.rec.pv = antes; const r = _mwF1(x); if (m.length) toast(`${x.nome}: ${m.join(' · ')}`); return r; }; }

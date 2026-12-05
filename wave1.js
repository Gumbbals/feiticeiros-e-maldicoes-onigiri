/* Onda 1 do prompt v5 (prioridade A): recursos e usos, Preparo e Empolgação, Mudanças de Fundamento, dano de Feitiço pela tabela,
   Mesa com turno guiado, ataque contra alvo, sincronia com as fichas e Portas da Morte, Segunda Fase, XP e Criação de Itens na Campanha,
   busca por efeito e links de condições no Compêndio, animação do d20 e Kokusen, recap no Discord */
'use strict';
const tabRows = name => { const e = S.cat.find(x => x.n === name); return e && e.tab ? e.tab[0].filter(r => r.length > 1 && /^(Nível|Técnica)/.test(r[0])) : []; };

/* ---------- 1–3. recursos com usos ---------- */
function recSuggest(c, k) {
  const out = [], items = [...(c.habs || []), ...(c.talentos || []), ...(c.aptidoes || [])];
  items.forEach(h => { const t = h.t || ''; const m = /(?:uma quantidade de vezes igual (?:a|ao) (metade do seu |metade do )?(?:seu )?(b[ôo]nus de treinamento|modificador de (?:Presença|Sabedoria|Constituição|Inteligência))|\b(uma|duas|três|quatro) vez(?:es)? (?=por|a cada))/i.exec(t); if (!m) return;
    const rest = t.slice(m.index, m.index + 600); const p = /(?:por|a cada|em um) (descanso curto ou longo|descanso longo|descanso curto|cena|dia)/i.exec(rest); if (!p) return;
    let max; if (m[3]) max = { uma: 1, duas: 2, 'três': 3, quatro: 4 }[m[3].toLowerCase()]; else { const base = /treinamento/i.test(m[2]) ? k.bt : k.M[{ presença: 'PRE', sabedoria: 'SAB', constituição: 'CON', inteligência: 'INT' }[m[2].split(' ').pop().toLowerCase()]] || 0; max = Math.max(1, m[1] ? Math.floor(base / 2) : base); }
    const half = /metade em um descanso curto/i.test(rest); const r = half ? 'preparo' : /curto/.test(p[1]) ? 'curto' : /cena/.test(p[1]) ? 'cena' : 'longo'; out.push({ n: tc(h.n), max, rec: r, auto: 1 }); });
  const co = specLv(c, 'combate'); if (co) out.push({ n: 'Pontos de Preparo', max: specFx(c, 'combate') + k.M.SAB, rec: 'preparo', auto: 1, src: 'Artes do Combate' });
  return out;
}
function recursos(c, k) { c.recursos = c.recursos || []; const sug = recSuggest(c, k);
  sug.forEach(s => { const x = c.recursos.find(r => r.n === s.n && r.auto); if (x) { x.max = s.max; x.rec = s.rec; if (x.cur > x.max) x.cur = x.max; } else c.recursos.push({ ...s, cur: s.max }); });
  c.recursos = c.recursos.filter(r => !r.auto || sug.some(s => s.n === r.n)); return c.recursos; }
/* F1: contadores das características de origem e das habilidades base (LR p.30, p.32–34, p.102–103) */
const _recSugF1 = recSuggest;
recSuggest = function (c, k) { const out = _recSugF1(c, k), add = r => { if (!out.some(x => x.n.split(' (')[0] === r.n.split(' (')[0])) out.push({ ...r, auto: 1 }); }, n = k.n;
  if (c.origem === 'feto') { const q = 1 + [4, 8, 12].filter(x => n >= x).length; add({ n: `Vigor Maldito (cura ${5 * q} ${sig(k.M.CON)} por uso, Ação Bônus)`, max: q, rec: 'longo', src: 'LR p.34' }); }
  if (c.origem === 'derivado') add({ n: `Energia Antinatural (recupera ${2 * k.bt} ${k.peName}, 1 vez por dia)`, max: 1, rec: 'longo', src: 'LR p.32' });
  if (c.origem === 'restringido') add({ n: `Resiliência Imediata (reduz ${Math.max(1, Math.floor(n / 2)) * 5} de dano)`, max: k.bt, rec: 'longo', src: 'LR p.33' });
  if (c.origem === 'herdado' && c.cla === 'Clã Inumaki') add({ n: 'Olhos de Cobra e Presas (comando de ação bônus a um aliado)', max: k.bt, rec: 'longo', src: 'LR p.30' });
  const su = typeof specLv === 'function' ? specLv(c, 'suporte') : 0;
  if (su) { const a = ['PRE', 'SAB'].includes(c.attrEsp) ? c.attrEsp : (k.M.PRE >= k.M.SAB ? 'PRE' : 'SAB'), q = Math.max(0, k.M[a]) * (su >= 20 ? 2 : 1), dado = su >= 16 ? '6d10' : su >= 12 ? '6d8' : su >= 8 ? '3d12' : su >= 4 ? '2d12' : '2d6';
    if (q) add({ n: `Suporte em Combate (cura ${dado} ${sig(k.M[a])}, Ação Bônus)`, max: q, rec: 'curto', src: 'LR p.102' });
    if (su >= 5 && k.M.SAB > 0) add({ n: 'Versatilidade do Suporte (1 PE: perícia como treinado)', max: k.M.SAB, rec: 'curto', src: 'LR p.103' });
    if (su >= 10) add({ n: 'Medicina Infalível (maximiza um dado de cura)', max: Math.floor(su / 2) + k.bt, rec: 'curto', src: 'LR p.103' }); }
  return out; };
const REC_L = { curto: 'descanso curto', longo: 'descanso longo', cena: 'cena', preparo: 'metade no curto, tudo no longo' };
function recursosHtml(c, k) { const L = recursos(c, k), lu = specLv(c, 'lutador');
  return `<section class="frame fp-rec"><h2 class="fp-t">Recursos e usos</h2>
  ${lu ? `<div class="rec-row emp"><span>Nível de Empolgação <i>Lutador · começa em 1, máximo 5</i></span><div class="pips">${[1, 2, 3, 4, 5].map(n => `<button class="pip ${(c.rec.emp || 1) >= n ? 'done' : ''}" data-act="rec-emp" data-v="${n}" aria-label="Empolgação ${n}">${n}</button>`).join('')}</div><b>${empDado(c, specFx(c, "lutador"))}</b></div>` : ''}
  ${L.map((r, i) => `<div class="rec-row"><span>${esc(r.n)} <i>${r.auto ? 'do texto da habilidade · ' : ''}recupera: ${REC_L[r.rec] || r.rec}</i></span><div class="rec-ctl"><button class="btn sm ghost" data-act="rec-d" data-i="${i}" data-v="-1" aria-label="Gastar um uso">−</button><b>${r.cur ?? r.max}/${r.max}</b><button class="btn sm ghost" data-act="rec-d" data-i="${i}" data-v="1" aria-label="Recuperar um uso">+</button>${r.auto ? '' : `<button class="x sm" data-act="li-del" data-path="recursos" data-i="${i}" aria-label="Remover">×</button>`}</div></div>`).join('') || '<p class="muted sm">Nenhuma habilidade com usos limitados.</p>'}
  <form class="row wrap rec-new" data-form="rec-new"><input name="n" placeholder="Novo contador (ex.: usos do voto)" required><input name="max" type="number" min="1" value="1" aria-label="Máximo"><select name="rec" aria-label="Recupera em"><option value="longo">Descanso longo</option><option value="curto">Descanso curto</option><option value="cena">Cena</option></select><button class="btn sm ghost">Adicionar</button></form></section>`; }
function empDado(c, lu) { const n = c.rec.emp || 1; const t = lu >= 11 ? ['—', '2d4', '2d6', '2d8', '3d6'] : ['—', '1d4', '1d6', '1d8', '1d10']; return n > 1 ? 'Dado ' + t[n - 1] : 'sem dado'; }
A['rec-d'] = el => { const c = curEnt(), r = c.recursos[+el.dataset.i]; r.cur = clamp((r.cur ?? r.max) + +el.dataset.v, 0, r.max); save(c); render(); };
A['rec-emp'] = el => { const c = curEnt(); c.rec.emp = +el.dataset.v; save(c); render(); };
A['form:rec-new'] = (f, d) => { const c = curEnt(); (c.recursos = c.recursos || []).push({ n: d.get('n'), max: +d.get('max') || 1, cur: +d.get('max') || 1, rec: d.get('rec') }); save(c); render(); };
const _restW = A.rest; A.rest = el => { const c = curEnt(); const longo = el.dataset.k === 'longo'; (c.recursos || []).forEach(r => { if (longo || r.rec === 'curto') r.cur = r.max; else if (r.rec === 'preparo') r.cur = Math.min(r.max, (r.cur || 0) + Math.floor(r.max / 2)); }); if (longo) c.rec.emp = 1; _restW(el); };
A['rec-cena'] = () => { const c = curEnt(); (c.recursos || []).forEach(r => { if (r.rec === 'cena') r.cur = r.max; }); c.rec.emp = 1; save(c); render(); toast('Nova cena: usos por cena recuperados'); };

/* ---------- 4. dano de Feitiço pela tabela (LR p.205–206, p.228) ---------- */
function feitSug(f) { const nv = { 0: 'Nível 0', 1: 'Nível 1', 2: 'Nível 2', 3: 'Nível 3', 4: 'Nível 4', 5: 'Nível 5', Máx: 'Técnica Máxima' }[f.nivel]; if (!nv) return null;
  const area = /área|cone|raio|esfera|linha|alvos/i.test(f.alcance || ''); const cura = /cura/i.test((f.tipo || '') + ' ' + (f.nome || ''));
  if (cura) { const r = tabRows('TABELA DE CURA').find(x => x[0] === nv); return r ? [area ? r[2] : r[1], 'Tabela de Cura, LR p.228'] : null; }
  if (area) { const r = tabRows('TABELA DE DANO EM ALVOS MÚLTIPLOS/ÁREAS').find(x => x[0] === nv); return r ? [r[1], 'Dano em alvos múltiplos/áreas, LR p.206'] : null; }
  const r = tabRows('TABELA DE DANO EM ALVO ÚNICO').find(x => x[0] === nv); return r ? [f.tr === 'ataque' ? r[2] : r[1], `Dano em alvo único (${f.tr === 'ataque' ? 'teste de ataque' : 'teste de resistência'}), LR p.205`] : null; }
/* F9: a sugestão do livro entra pelas seções do feiticosEdit (player.js), antes do botão Remover, que ganha data-sug */
fmExt.secao('feiticos-edit-antes-remover', 'wave1:sugestao', (c, f, i) => { const s = feitSug(f); if (!s) return ''; const dice = s[0].replace(/\s*\(.*\)/, '');
  return `<p class="fx-on">Pelo livro: <b>${esc(s[0])}</b> <i>${esc(s[1])}</i> <button class="btn ghost sm" data-act="feit-sug" data-i="${i}" data-v="${esc(dice)}">Usar ${esc(dice)}</button></p>`; });
fmExt.secao('feiticos-edit-remover-attr', 'wave1:sugestao', (c, f) => feitSug(f) ? ' data-sug="1"' : '');
A['feit-sug'] = el => { const c = curEnt(); c.feiticos[+el.dataset.i].dano = el.dataset.v; save(c); render(); };

/* ---------- 5. Mudanças de Fundamento ao conjurar (LR p.78) ---------- */
const FUND = [['cruel1', 'Feitiço Cruel', 1, 'CD +2', f => f.tr && f.tr !== 'ataque'], ['cruel2', 'Feitiço Cruel', 2, 'CD +4', f => f.tr && f.tr !== 'ataque'], ['prec1', 'Feitiço Preciso', 1, '+2 no acerto', f => f.tr === 'ataque'], ['prec2', 'Feitiço Preciso', 2, '+4 no acerto', f => f.tr === 'ataque'], ['dist', 'Feitiço Distante', 2, 'alcance dobrado (ou 9 m se corpo a corpo)', () => true], ['exp', 'Feitiço Expansivo', 3, 'área 1,5×', f => /área|cone|raio|esfera|linha/i.test(f.alcance || '')], ['pot', 'Feitiço Potente', 2, 'rerrola dados de dano (até o mod. de INT ou SAB)', f => !!f.dano], ['dup', 'Feitiço Duplicado', f => 2 * (+f.nivel || 1), 'segundo alvo', f => !!f.dano], ['rap', 'Feitiço Rápido', f => 2 * (+f.nivel || 1), 'reduz o tempo de ação em um passo (nível 6)', () => true]];
const _cast = A.cast;
A.cast = el => { const c = curEnt(), i = +el.dataset.i, f = c.feiticos[i]; if (!specLv(c, 'tecnica') || el.dataset.ok) return _cast(el);
  const k = calcChar(c), op = FUND.filter(o => o[4](f) && (o[0] !== 'rap' || k.n >= 6));
  modal(`<h3>Conjurar ${esc(f.nome)}</h3><p class="muted">Domínio dos Fundamentos: marque as mudanças que você conhece e quer usar. <span class="src">LR p.78</span></p><form data-form="fund" data-i="${i}" class="stack">${op.map(o => { const cost = typeof o[2] === 'function' ? o[2](f) : o[2]; return `<label class="chk"><input type="checkbox" name="${o[0]}" value="${cost}"> ${o[1]} · ${cost} PE · ${o[3]}</label>`; }).join('')}<button class="btn">Conjurar</button></form>`); };
A['form:fund'] = (f, d) => { const c = curEnt(), i = +f.dataset.i, sp = c.feiticos[i]; let extra = 0, ef = [], atk = 0, cd = 0; for (const [name, v] of d.entries()) { extra += +v; const o = FUND.find(x => x[0] === name); ef.push(o[1] + ' (' + o[3] + ')'); if (name === 'prec1') atk = 2; if (name === 'prec2') atk = 4; if (name === 'cruel1') cd = 2; if (name === 'cruel2') cd = 4; }
  const k = calcChar(c), total = feitCusto(c, sp) + extra; if (c.rec.pe < total) { toast(`${k.peName} insuficiente: precisa de ${total}.`); return; }
  c.rec.pe -= total; save(c); closeModal(); logRoll(sp.nome, `Conjurado · ${total ? `−${total} ${k.peName}` : 'sem custo'}${ef.length ? ' · ' + ef.join(' ✦ ') : ''}${cd ? ` · CD ${k.cdTec.total + cd}` : ''}`, c.rec.pe, '');
  if (sp.tr === 'ataque') rollD20(k.atkTec.total + atk, sp.nome + ': ataque'); if (sp.dano) rollDice(sp.dano, sp.nome + ': ' + (sp.tipo || 'dano')); if (sp.nivel === 'Dom') domainFx(sp.nome); render(); };

/* ---------- 16–19. Mesa: turno guiado, ataque contra alvo, sincronia e Portas da Morte ---------- */
/* sincronia nos dois sentidos: o que mudou na Mesa (vida, condições, prazo) vai para a ficha; o que mudou na ficha vem para a Mesa */
const _csK = L => JSON.stringify([...(L || [])].sort());
function mesaSync() { const m = meta(); let mud = false; m.mesa.list.forEach(x => { const e = x.ref ? ent(x.ref) : null; if (!e || e.kind !== 'char') return; e.rec = e.rec || {}; e.conds = e.conds || []; const k = calcChar(e); let pv = e.rec.pv ?? k.pv.total, cs = e.conds.map(c => c.n);
  const sv = x._sv, fichaIgual = sv && sv.pv === pv && sv.cs === _csK(cs); if (fichaIgual && (x.pv !== pv || _csK(x.conds) !== sv.cs)) { mesaWrite(x); pv = e.rec.pv; cs = e.conds.map(c => c.n); }
  if (!x._sv || x._sv.pv !== pv || x._sv.cs !== _csK(cs)) { x._sv = { pv, cs: _csK(cs) }; mud = true; } if (_csK(x.conds) === _csK(cs)) cs = x.conds; if (x.pv !== pv || x.max !== k.pv.total || x.def !== k.def.total || JSON.stringify(x.conds) !== JSON.stringify(cs)) { x.pv = pv; x.max = k.pv.total; x.def = k.def.total; x.conds = cs; mud = true; } }); if (mud) { S.ents.meta = m; store.saveLocal(); } }
function mesaWrite(x) { const e = x.ref ? ent(x.ref) : null; if (!e || e.kind !== 'char') return; e.rec.pv = x.pv; const have = new Set((e.conds || []).map(c => c.n)); x.conds.forEach(n => { if (!have.has(n)) e.conds.push({ n, r: 0, perm: 1 }); }); e.conds = e.conds.filter(c => x.conds.includes(c.n)); save(e); }
const _mhp = A['form:mesa-hp']; A['form:mesa-hp'] = (f, d) => { _mhp(f, d); const x = meta().mesa.list[+f.dataset.i]; if (x) mesaWrite(x); };
const _mcd = A['mesa-cdel']; A['mesa-cdel'] = el => { _mcd(el); const x = meta().mesa.list[+el.dataset.i]; if (x) { mesaWrite(x); render(); } };
document.addEventListener('change', ev => { const el = ev.target; if (el.dataset.mcond != null && el.value) setTimeout(() => { const x = meta().mesa.list[+el.dataset.mcond]; if (x) mesaWrite(x); }, 0); });
const ACT_T = [['c', 'Comum'], ['b', 'Bônus'], ['m', 'Movimento'], ['r', 'Reação']];
function atkOptions(x) { const e = x.ref ? ent(x.ref) : null; if (!e) return [];
  if (e.kind === 'char') { const k = calcChar(e); return [...e.ataques.map((a, i) => ({ id: 'a' + i, n: a.nome, b: atkB(k, a), dano: `${a.dano}+${k.M[a.attr]}`, melee: !/arremess|dist|alcance|arco|pistola|rifle/i.test(a.nome + ' ' + (a.tipo || '')) })), { id: 'tec', n: 'Ataque amaldiçoado', b: k.atkTec.total, dano: '', melee: false }]; }
  if (e.kind === 'threat') { const k = calcThreat(e); return [{ id: 'base', n: 'Ataque (tabela)', b: k.acerto.total, dano: k.dn.dado, melee: true }, ...e.acoes.filter(a => a.tipo === 'acerto').map((a, i) => ({ id: 'ac' + i, n: a.nome, b: a.acerto !== '' && a.acerto != null && !isNaN(+a.acerto) ? +a.acerto : k.acerto.total, dano: a.dano || k.dn.dado, melee: /corpo/i.test(a.alcance || '') }))]; }
  if (e.kind === 'summon') { const k = calcSummon(e); return [{ id: 'inv', n: 'Ataque', b: k.atk.total, dano: e.dano, melee: true }]; } return []; }
function rdOf(x) { const e = x.ref ? ent(x.ref) : null; if (!e) return 0; if (e.kind === 'char') return calcChar(e).rd.total; if (e.kind === 'threat') return +calcThreat(e).rd || 0; return 0; }
function hasKokusen(x) { const e = x.ref ? ent(x.ref) : null; return !!(e && e.kind === 'char' && (e.aptidoes || []).some(a => nrm(a.n) === 'RAIO NEGRO')); }
A['mesa-atk'] = () => { const m = meta().mesa, L = m.list; if (L.length < 2) { toast('Coloque pelo menos dois combatentes na Mesa.'); return; } const a = L[m.turn] || L[0];
  modal(`<h3>Atacar</h3><form data-form="mesa-atk" class="stack"><div class="grid2"><label class="fld"><span>Atacante</span><select name="a" data-atk-src>${L.map((x, i) => `<option value="${i}" ${x === a ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label><label class="fld"><span>Alvo</span><select name="t">${L.map((x, i) => `<option value="${i}" ${x !== a && i === (m.turn + 1) % L.length ? 'selected' : ''}>${esc(x.nome)} · Defesa ${x.def}</option>`).join('')}</select></label></div>
  <label class="fld"><span>Ataque</span><select name="w" id="atk-w">${atkOptions(a).map(o => `<option value="${o.id}">${esc(o.n)} (${sig(o.b)}${o.dano ? ', ' + esc(o.dano) : ''})</option>`).join('')}</select></label>
  <div class="grid2"><label class="fld"><span>Dano manual (opcional)</span><input name="dm" placeholder="ex.: 2d8+4"></label><label class="fld"><span>Rolagem</span><select name="mode"><option value="">Normal</option><option value="v">Vantagem</option><option value="d">Desvantagem</option></select></label></div>
  <button class="btn">Rolar ataque</button></form><p class="muted sm">O acerto é comparado com a Defesa do alvo. Ao acertar, o dano desconta a RD do alvo e sai do PV. Efeitos de crítico das armas ficam a seu cargo.</p>`); };
document.addEventListener('change', ev => { if (ev.target.dataset.atkSrc == null) return; const x = meta().mesa.list[+ev.target.value]; const w = $('#atk-w'); if (w) w.innerHTML = atkOptions(x).map(o => `<option value="${o.id}">${esc(o.n)} (${sig(o.b)}${o.dano ? ', ' + esc(o.dano) : ''})</option>`).join(''); });
A['form:mesa-atk'] = (f, d) => { const m = meta(), L = m.mesa.list, a = L[+d.get('a')], t = L[+d.get('t')]; const o = atkOptions(a).find(z => z.id === d.get('w')) || { n: 'Ataque', b: 0, dano: '' };
  const r1 = 1 + Math.floor(Math.random() * 20), r2 = 1 + Math.floor(Math.random() * 20), md = d.get('mode'), nat = md === 'v' ? Math.max(r1, r2) : md === 'd' ? Math.min(r1, r2) : r1, tot = nat + o.b, hit = nat === 20 || (nat !== 1 && tot >= t.def);
  let html = `<span class="die">${nat}</span> ${sig(o.b)} = ${tot} contra Defesa ${t.def}: ${hit ? (nat === 20 ? 'acerto crítico' : 'acerto') : 'erro'}`;
  if (hit) { const expr = (d.get('dm') || o.dano || '').trim(); const r = expr ? rollExpr(expr) : null;
    if (r) { let dmg = r.total; const kk = nat === 20 && o.melee && hasKokusen(a); let rd = kk ? 0 : rdOf(t); if (kk) { dmg = Math.floor(dmg * 1.5); kokusenFx(); }
      const fin = Math.max(0, dmg - rd); t.pv -= fin; html += ` · dano ${dmg}${kk ? ' (Kokusen, ignora RD)' : rd ? ` − RD ${rd}` : ''} = <b>${fin}</b> · ${esc(t.nome)} fica com ${t.pv} PV`; mesaWrite(t); }
    else html += ' · role o dano manualmente'; }
  save(m); closeModal(); logRoll(`${a.nome} → ${t.nome}: ${o.n}`, html, tot, nat === 20 ? 'crit' : nat === 1 ? 'fail' : ''); render(); };
A['mesa-acao'] = el => { const m = meta(); const x = m.mesa.list[m.mesa.turn]; if (!x) return; x.acts = x.acts || {}; x.acts[el.dataset.k] = !x.acts[el.dataset.k]; save(m); render(); };
const _mnext = A['mesa-next']; A['mesa-next'] = function () { const m = meta(); const nx = m.mesa.list[(m.mesa.turn + 1) % Math.max(1, m.mesa.list.length)]; if (nx) nx.acts = {}; return _mnext.apply(this, arguments); };
A['mesa-morte'] = el => { const m = meta(), x = m.mesa.list[+el.dataset.i], e = x.ref ? ent(x.ref) : null; if (e && e.kind === 'char') { S.cur = e.id; A['fp-morte'](); S.cur = null; mesaSync(); render(); return; } const d = 1 + Math.floor(Math.random() * 20); logRoll(`${x.nome}: teste de morte`, `d20 = ${d}: ${d === 1 ? 'duas falhas' : d <= 9 ? 'uma falha' : d <= 19 ? 'um sucesso' : 'dois sucessos'}`, d, d >= 10 ? '' : 'fail'); };
const _vMesa = V.mesa; V.mesa = () => { mesaSync(); return _vMesa(); };
fmExt.depois('decorate', 'wave1:decW1', function (base) { if (modOff('wave1')) return;
  if (base === 'mesa') { const m = meta().mesa, x = m.list[m.turn]; const bar = $('#app .page .row.wrap:nth-of-type(2), #app .round'); const pg = $('.init');
    if (pg && x && !$('.turn-guide')) { const e = x.ref ? ent(x.ref) : null; const thr = e && e.kind === 'threat' ? calcThreat(e) : null;
      pg.insertAdjacentHTML('beforebegin', `<div class="turn-guide"><b>Turno de ${esc(x.nome)}</b><div class="row wrap">${(thr ? [['c', `Comum ×${thr.ac[0]}`], ...(thr.ac[1] ? [['q', `Rápida ×${thr.ac[1]}`]] : []), ['b', 'Bônus'], ['m', 'Movimento'], ['r', 'Reação']] : ACT_T).map(([k2, l]) => `<button class="chip ${(x.acts || {})[k2] ? 'on' : ''}" data-act="mesa-acao" data-k="${k2}" aria-pressed="${!!(x.acts || {})[k2]}">${l}${(x.acts || {})[k2] ? ' ' + fi('confirmar', 'fi-sm') : ''}</button>`).join('')}<button class="btn sm" data-act="mesa-atk">Atacar</button></div></div>`); }
    $$('.init > li').forEach((li, i) => { const y = m.list[i]; if (y && y.pv <= 0 && !li.querySelector('.morte-b')) li.querySelector('.ini-b').insertAdjacentHTML('beforeend', `<button class="btn sm danger morte-b" data-act="mesa-morte" data-i="${i}">Teste de morte</button>`); }); }
  if (base === 'ficha') { const c = curEnt(); const cond = $('.fp-conds'); if (c && c.kind === 'char' && cond && !$('.fp-rec')) { cond.insertAdjacentHTML('beforebegin', recursosHtml(c, calcChar(c))); const rr = $('.fp-rest'); if (rr && !$('[data-act="rec-cena"]')) rr.insertAdjacentHTML('beforeend', '<button class="btn sm ghost" data-act="rec-cena">Nova cena</button>'); } }
  if (base === 'ameaca') { const t = curEnt(); if (t && t.kind === 'threat' && t.modo === 'jogo' && (t.fase2 || '').trim() && !$('.f2-box')) { const pg = $('#app .page'); pg.insertAdjacentHTML('beforeend', `<section class="f2-box ${t.f2on ? 'on' : ''}"><div class="row wrap"><b>Segunda Fase</b><button class="btn sm ${t.f2on ? '' : 'ghost'}" data-act="f2-tog">${t.f2on ? 'Voltar à primeira fase' : 'Ativar a Segunda Fase'}</button></div>${t.f2on ? `<p class="pre">${esc(t.fase2)}</p>` : '<p class="muted sm">O gatilho e as mudanças ficam visíveis quando você ativar.</p>'}</section>`); if (t.f2on) pg.classList.add('fase2'); } }
  if (base === 'compendio' && !$('.fx-search')) compFx();
  linkConds(); });
A['f2-tog'] = () => { const t = curEnt(); t.f2on = !t.f2on; save(t); if (t.f2on) toast('Segunda Fase ativada'); render(); };

/* ---------- 44–45. Campanha: XP para os presentes e Criação de Itens no interlúdio ---------- */
const OFIC_CD = { 'Alquimia, Canalizador, Ferreiro': [15, 20, 25, 30], 'Entalhador, Farmacêutico': [15, 20, 25, 35], 'Alfaiate': [15, 20, 30, 40] };
A['cp-xp'] = el => { const cp = ent(el.dataset.id), s = cp.sessoes[+el.dataset.i]; const xp = parseInt(String(s.xp).replace(/\D/g, ''), 10); if (!xp) { toast('Escreva um número de XP na sessão.'); return; } if (s.xpDado) { toast('O XP desta sessão já foi entregue.'); return; }
  const ids = Object.entries(s.pres || {}).filter(([, v]) => v).map(([id]) => id); ids.forEach(id => { const c = ent(id); if (c) { c.xp = (+c.xp || 0) + xp; save(c); } }); s.xpDado = 1; save(cp); toast(`${xp} XP para ${plN(ids.length, 'personagem', 'personagens')}`); render(); };
A['cp-oficio'] = el => { const c = ent(el.dataset.c), k = calcChar(c); const n = 1 + k.bt, b = k.per['Ofício'].total; const res = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 20) + b);
  modal(`<h3>Criação de Itens: ${esc(c.nome)}</h3><p class="muted">${n} testes de Ofício (${sig(b)}${c.oficio ? ', ' + esc(c.oficio) : ''}). Compare com a tabela do livro. <span class="src">LR p.336</span></p>
  <table class="tbl"><thead><tr><th>Teste</th>${Object.keys(OFIC_CD).map(g => `<th>${g}</th>`).join('')}</tr></thead><tbody>${res.map((r, i) => `<tr><th>${i + 1}º: ${r}</th>${Object.values(OFIC_CD).map(cds => { const cu = cds.filter(cd => r >= cd).length; return `<td>${cu ? 'até custo ' + cu : '—'}</td>`; }).join('')}</tr>`).join('')}</tbody></table>
  <p class="muted sm">Escolha o item de cada teste no inventário da ficha (Adicionar do livro ou Item próprio). Um teste pode virar vantagem na próxima rolagem do mesmo Ofício.</p><a class="btn" href="#ficha-${c.id}">Abrir a ficha</a>`, 'wide'); };
/* F9: XP da sessão e Criação de Itens entram pelas seções das abas da campanha (campanha.js) */
fmExt.secao('campanha-sessao-antes-apagar', 'wave1:xp', (cp, s, i) => `<button class="btn sm ${s.xpDado ? 'ghost' : ''}" data-act="cp-xp" data-id="${cp.id}" data-i="${i}">${s.xpDado ? 'XP entregue' : 'Dar XP aos presentes'}</button>`);
/* o primeiro personagem do elenco com o mesmo nome (como já era) */
const cpIntDe = (ks, c) => ks.find(([x]) => esc(x.nome || 'Sem nome') === esc(c.nome || 'Sem nome'));
fmExt.secao('campanha-interludio-depois-nome', 'wave1:oficio', (cp, ks, c) => { const k = cpIntDe(ks, c); return k ? `<button class="btn ghost sm" data-act="cp-oficio" data-c="${k[0].id}">Rolar Criação de Itens</button>` : ''; });

/* ---------- 55–56. Compêndio: habilidades por efeito e condições com link ---------- */
const FX_STAT = [['def', 'Defesa'], ['pv', 'Pontos de vida'], ['pe', 'Energia'], ['desl', 'Deslocamento'], ['ini', 'Iniciativa'], ['aten', 'Atenção'], ['rd', 'Redução de dano'], ['atk', 'Ataque'], ['cdTec', 'CD'], ['per:', 'Perícias'], ['tr:', 'Testes de resistência'], ['apt', 'Nível de aptidão'], ['attr', 'Atributos']];
function fxIndex() { if (fxIndex.c) return fxIndex.c; const k0 = { n: 10, bt: 4, M: { FOR: 2, DES: 2, CON: 2, INT: 2, SAB: 2, PRE: 2 }, A: { CON: 14 }, apt: { AU: 2 }, h: {}, c: { niveis: Array(10).fill('lutador').concat(Array(10).fill('tecnica')), estilos: [] } };
  fxIndex.c = Object.entries(FX).map(([n, f]) => { const st = new Set(); try { (f.e ? f.e(k0) : []).forEach(e => st.add(e.s.startsWith('per:') ? 'per:' : e.s.startsWith('tr:') ? 'tr:' : e.s === 'trAll' ? 'tr:' : e.s === 'perAll' ? 'per:' : e.s === 'cdEsp' ? 'cdTec' : e.s === 'atkTec' ? 'atk' : e.s)); } catch (er) { fmLog('wave1.js:130', er); } (f.ch || []).forEach(q => st.add(q.k === 'apt' ? 'apt' : q.k === 'attr' ? 'attr' : q.k === 'tr' || q.k === 'trUp' ? 'tr:' : q.k === 'per' ? 'per:' : 'x')); return [n, st]; }); return fxIndex.c; }
function compFx() { const pg = $('#app .page'); if (!pg) return; const s = S.ui.fxs || ''; const hits = s ? fxIndex().filter(([, st]) => st.has(s)).map(([n]) => S.cat.find(e => nrm(e.n) === n)).filter(Boolean) : [];
  pg.querySelector('h1').insertAdjacentHTML('afterend', `<div class="fx-search"><label class="fld"><span>Habilidades que mudam</span><select data-fxs><option value="">Escolha um valor da ficha…</option>${FX_STAT.map(([v, l]) => `<option value="${v}" ${s === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>${s ? `<div class="row wrap">${hits.map(e => `<button class="chip" data-act="rule" data-i="${e.i}">${esc(tc(e.n))}</button>`).join('') || '<span class="muted">Nenhuma.</span>'}</div><p class="muted sm">${hits.length === 1 ? '1 habilidade, talento ou aptidão aplica' : hits.length + ' habilidades, talentos ou aptidões aplicam'} esse efeito sozinhos na ficha.</p>` : ''}</div>`); }
document.addEventListener('change', ev => { if (ev.target.dataset.fxs != null) { S.ui.fxs = ev.target.value; render(); } });
const COND_RE = new RegExp(`\\b(${CONDS.slice().sort((a, b) => b.length - a.length).join('|')})\\b`, 'g');
function linkConds() { $$('#app .ruletext, #app details.rule > p, #modal .ruletext').forEach(p => { if (p.dataset.lk || p.closest('.fp-conds')) return; p.dataset.lk = 1; const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  nodes.forEach(n => { if (!COND_RE.test(n.nodeValue)) return; COND_RE.lastIndex = 0; const f = document.createDocumentFragment(); let last = 0, m; while ((m = COND_RE.exec(n.nodeValue))) { f.append(n.nodeValue.slice(last, m.index)); const b = document.createElement('button'); b.className = 'cond-lk'; b.dataset.act = 'cond-info'; b.dataset.n = m[1]; b.textContent = m[1]; f.append(b); last = m.index + m[1].length; } f.append(n.nodeValue.slice(last)); n.replaceWith(f); }); }); }
A['cond-info'] = el => { const n = el.dataset.n; const grp = COND_GRP.find(g => g[1].includes(n)); const e = S.cat.find(x => x.c === 'condicao' && x.t.includes(n + ' (')); let t = ''; if (e) { const m = e.t.match(new RegExp('•\\s*' + n + ' \\(([^)]*)\\)\\.\\s*([^•]*)')); if (m) t = `<p><b>${esc(n)}</b> (${esc(m[1])}). ${esc(m[2].trim())}</p>`; }
  const pop = $('#pop'); if (pop) { pop.innerHTML = `<h4>${esc(n)} · ${grp ? grp[0] : ''}</h4>${t || '<p>Veja a lista de condições.</p>'}<p class="src">LR p.318–319</p>`; const r = el.getBoundingClientRect(); pop.style.left = Math.min(innerWidth - 320, Math.max(8, r.left)) + 'px'; pop.style.top = (r.bottom + scrollY + 6) + 'px'; pop.classList.add('on'); } };

/* ---------- 71–72. animação do d20 e Kokusen ---------- */
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function d20Fx(nat, tot, label) { if (reduce()) return; const d = document.createElement('div'); d.className = 'd20fx' + (nat === 20 ? ' crit' : nat === 1 ? ' fail' : ''); d.innerHTML = `<div class="d20-die"><span>${nat}</span></div><b>${esc(label)}: ${tot}</b>`; document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 900); setTimeout(() => d.remove(), 1300); }
const _rd20 = rollD20; rollD20 = function (bonus, label, mode) { const tot = _rd20(bonus, label, mode); d20Fx(tot - bonus, tot, label); return tot; };
function kokusenFx() { toast('黒閃 Kokusen: dano 1,5× e ignora RD'); if (reduce()) return; const d = document.createElement('div'); d.className = 'kokusen'; d.innerHTML = '<span>黒閃</span>'; document.body.appendChild(d); setTimeout(() => d.remove(), 1400); }

/* ---------- 81. Discord: recap e rolagens pelo webhook da campanha ---------- */
function discordSend(url, content) { if (!/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//.test(url)) { toast('Use um link de webhook do Discord (Configurações do canal › Integrações › Webhooks).'); return; } const fd = new FormData(); fd.append('payload_json', JSON.stringify({ content: content.slice(0, 1900), username: 'F&M Online Onigiri' })); fetch(url, { method: 'POST', body: fd, mode: 'no-cors' }).then(() => toast('Enviado ao Discord')).catch(() => toast('Não foi possível enviar ao Discord.')); }
A['cp-discord'] = el => { const cp = ent(el.dataset.id); if (!cp.webhook) { toast('Cole o webhook do canal na aba Notas.'); return; } const s = cp.sessoes.at(-1); const t = `**${cp.nome}**${s ? ` — ${s.titulo || 'Sessão ' + cp.sessoes.length} (${s.data || ''})\n${s.resumo || ''}` : ''}\nElenco: ${cp.membros.map(ent).filter(Boolean).map(c => c.nome).join(' ✦ ')}`; discordSend(cp.webhook, t); };
const _notas = CPT.notas; CPT.notas = cp => `<section class="frame"><h2 class="fp-t">Discord</h2>${field('Webhook do canal da campanha', 'webhook', cp.webhook || '', { ent: cp.id, ph: 'https://discord.com/api/webhooks/…' })}<label class="chk"><input type="checkbox" data-bind="dRolls" data-ent="${cp.id}" ${cp.dRolls ? 'checked' : ''}> Enviar as rolagens das fichas desta campanha</label><div class="row"><button class="btn sm" data-act="cp-discord" data-id="${cp.id}">Enviar recap da última sessão</button></div><p class="muted sm">O link do webhook fica guardado só nesta campanha. Quem tiver o link pode postar no canal: não o compartilhe.</p></section>` + _notas(cp);
const _logR = logRoll; logRoll = function (label, html, total, cls) { _logR(label, html, total, cls); const e = curEnt(); const cp = e && e.camp ? ent(e.camp) : null; if (cp && cp.webhook && cp.dRolls) { const txt = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); discordSend(cp.webhook, `🎲 **${e.nome || ''}** · ${label}: **${total}** (${txt})`); } };
/* ---------- F4: Mesa de combate (V-15, V-16, V-22, V-19, V-21). Embrulhos depois de todos os scripts (o wave2 troca A['mesa-ini']) ---------- */
function vs2mDes(x) { if (x && typeof x.des === 'number') return x.des; const e = x && x.ref ? ent(x.ref) : null; return e && e.attrs && e.attrs.DES != null ? mod(e.attrs.DES) : 0; }
/* empate de iniciativa (LR p.290): maior modificador de Destreza age primeiro; se persistir, os empatados rolam de novo entre si */
function vs2mDesempata(m) { const L = m.mesa.list; L.forEach(x => { delete x.desempate; delete x.empate; }); const grupos = new Map(); L.forEach(x => { const k = +x.ini || 0; (grupos.get(k) || grupos.set(k, []).get(k)).push(x); });
  grupos.forEach(G => { if (G.length < 2) return; G.forEach(x => { x.empate = true; x._d = vs2mDes(x); x._r = 0; x.desempate = 'Empate na iniciativa: age antes quem tem mais Destreza (LR p.290)'; });
    const porD = new Map(); G.forEach(x => (porD.get(x._d) || porD.set(x._d, []).get(x._d)).push(x));
    porD.forEach(E => { if (E.length < 2) return; for (let t = 0; t < 6; t++) { E.forEach(x => { x._r = 1 + Math.floor(Math.random() * 20); }); if (new Set(E.map(x => x._r)).size === E.length) break; }
      E.forEach(x => { x.desempate = `Empate com a mesma Destreza: nova rolagem entre os empatados, tirou ${x._r} (LR p.290)`; }); }); });
  L.sort((a, b) => (+b.ini || 0) - (+a.ini || 0) || (b._d || 0) - (a._d || 0) || (b._r || 0) - (a._r || 0)); L.forEach(x => { delete x._d; delete x._r; }); }
A['mesa-prev'] = () => { const m = meta(), L = m.mesa.list; if (!L.length) return; m.mesa.turn--; if (m.mesa.turn < 0) { if (m.mesa.round > 1) { m.mesa.round--; m.mesa.turn = L.length - 1; } else m.mesa.turn = 0; } save(m); render(); };
document.addEventListener('DOMContentLoaded', () => {
  const _del = A['mesa-del']; A['mesa-del'] = function (el) { const m = meta(), i = +el.dataset.i, era = m.mesa.turn, n = m.mesa.list.length; const r = _del.apply(this, arguments); const m2 = meta();
    if (i === era && i === n - 1 && m2.mesa.list.length) { m2.mesa.turn = 0; m2.mesa.round = (+m2.mesa.round || 1) + 1; (m2.mesa.list[0] || {}).acts = {}; save(m2); render(); } return r; };
  const _ini = A['mesa-ini']; A['mesa-ini'] = function () { const r = _ini.apply(this, arguments); const m = meta(); if (m.mesa.list.length > 1) { vs2mDesempata(m); m.mesa.turn = 0; save(m); render(); } return r; };
});
fmExt.depois('decorate', 'wave1:decVs2m', function (base) { if (base !== 'mesa') return; const m = meta().mesa, L = m.list || [], pg = $('#app .page'); if (!pg) return;
  const nx = pg.querySelector('[data-act="mesa-next"]'); if (nx && !pg.querySelector('[data-act="mesa-prev"]')) nx.insertAdjacentHTML('afterend', '<button class="btn ghost" data-act="mesa-prev">Turno anterior</button>');
  $$('.init > li').forEach((li, i) => { const y = L[i]; if (y && y.empate && !li.querySelector('.vs2-emp')) { const b = li.querySelector('.ini-b > b') || li.querySelector('.ini-b'); if (b) b.insertAdjacentHTML('afterend', `<span class="chip sm vs2-emp" title="${esc(y.desempate || '')}">${esc(y.desempate || 'Empate')}</span>`); } });
  const x = L[m.turn], e = x && x.ref ? ent(x.ref) : null;
  if (x && x.pv <= 0 && (!e || e.kind !== 'char') && !pg.querySelector('.vs2-zero')) { const alvo = pg.querySelector('.turn-guide') || pg.querySelector('.init');
    if (alvo) alvo.insertAdjacentHTML('beforebegin', `<div class="note vs2-zero" role="status"><b>${esc(x.nome)} está com 0 PV.</b> <span>Ameaça com 0 PV sai do combate ou fica caída: decisão do Narrador.</span><div class="row wrap"><button class="btn sm danger" data-act="mesa-del" data-i="${m.turn}">Remover da Mesa</button><button class="btn sm ghost" data-act="mesa-next">Pular a vez</button></div></div>`); }
  const sel = $('#mesa-sel'); if (sel && !sel.options.length) { sel.insertAdjacentHTML('beforeend', '<option value="" disabled selected>Nenhuma ficha: crie em Feiticeiros ou no Grimório</option>'); }
  setTimeout(() => { const tr = pg.querySelector('.turns'), now = tr && tr.querySelector('.now'); if (now && tr.firstElementChild !== now) { const K = [...tr.children], i = K.indexOf(now); [...K.slice(i), ...K.slice(0, i)].forEach(k => tr.appendChild(k)); } }, 0); });
(function () { if (document.getElementById('vs2m-css')) return; const s = document.createElement('style'); s.id = 'vs2m-css';
  s.textContent = '.init .x{min-width:44px;min-height:44px}@media (max-width:760px){.pend-q{min-width:44px;min-height:44px}}.vs2-emp{margin-left:.4rem;font-size:.72rem}.vs2-zero{margin:.6rem 0}.vs2-zero .row{margin-top:.4rem}'; document.head.appendChild(s); })();

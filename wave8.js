/* onda 8 — painel do dono (interruptores remotos) */
/* UID do dono (Firebase Console > Authentication > Usuários); o mesmo valor vai em firestore.rules (donoSite) */
const DONO_UID = 'PREENCHER_UID_DO_DONO';
const ehDono = () => !!(store.user && store.user.id && store.user.id === DONO_UID);
/* F9: as duas caixas entram pela seção "saude-antes-privacidade" (wave7.js) */
fmExt.secao('saude-antes-privacidade', 'wave8:dono', () => { if (!ehDono()) return ''; const R = window.FLAGS_REMOTE || {};
  const box = `<h2>Interruptores para todos os usuários</h2><p class="muted sm">Só você vê esta parte. Desligar aqui desliga o recurso no site de todo mundo na próxima vez que a página abrir.</p><ul class="mod-list">${Object.entries(MODS).map(([k, l]) => `<li><span><b>${esc(l)}</b>${R[k] === false ? ' <i>desligado para todos</i>' : ''}</span><button class="btn ghost sm" data-act="flag-rem" data-m="${k}">${R[k] === false ? 'Religar para todos' : 'Desligar para todos'}</button></li>`).join('')}</ul>`;
  /* frente D: medidor de uso do Firebase (uso.js, sob demanda); o alerta de 70%/90% sai da última medição guardada, sem ler o servidor */
  let um = null; try { um = JSON.parse(localStorage.getItem('fm:uso') || 'null'); } catch (e) { fmLog('wave8.js:uso', e); }
  const al = um && um.pct >= 0.7 ? `<p class="note ${um.pct >= 0.9 ? 'danger' : ''}" role="alert">O Firestore estava em ${Math.round(um.pct * 100)}% do armazenamento gratuito na última medição (${new Date(um.at).toLocaleDateString('pt-BR')}).</p>` : '';
  return box + `<h2>Uso do Firebase</h2>${al}<p class="muted sm">Tamanho por coleção, imagens, registros e mesas paradas, com triagem do lixo. Mede com contagens baratas para não gastar a cota.</p><div class="row wrap"><button class="btn ghost sm" data-act="uso-abrir">Abrir o medidor de uso</button></div>`; });
A['uso-abrir'] = async () => { try { if (typeof window.usoAbre !== 'function') await vtcUm('uso.js'); window.usoAbre(); } catch (e) { fmLog('wave8.js:uso-abrir', e); toast('Não foi possível abrir o medidor.'); } };
A['flag-rem'] = async el => { const k = el.dataset.m, fs = await SH.ready(); if (!fs || !ehDono()) { toast('Entre na conta do dono para mudar isso.'); return; }
  const R = window.FLAGS_REMOTE || {}, novo = R[k] === false; el.disabled = true;
  try { await fs.collection('config').doc('flags').set({ [k]: novo }, { merge: true }); window.FLAGS_REMOTE = { ...R, [k]: novo }; toast(novo ? 'Religado para todos' : 'Desligado para todos'); render(); }
  catch (e) { el.disabled = false; toast('Não foi possível salvar: ' + (e.code || e.message || 'erro')); } };

/* Narrador Assistente: lembretes das condições de quem está no turno (LR p.318) */
const COND_TURNO = [
  [/Atordoado|Indefeso/, n => `${n} está atordoado: fica desprevenido e não pode fazer ações nem reações neste turno.`],
  [/Inconsciente/, n => `${n} está inconsciente: não age, está caído e falha automaticamente em TR de Reflexos. Desperta ao tomar dano ou ser chacoalhado (ação comum).`],
  [/Paralisado/, n => `${n} está paralisado: só ações puramente mentais; −10 de Defesa e ataques corpo a corpo que acertam são críticos.`],
  [/Envenenado/, n => `${n} está envenenado: −2 em ataques, testes de resistência e perícias.`],
  [/Enjoado/, n => `${n} está enjoado: não pode converter ações na Hierarquia de Ações.`],
  [/Sofrendo/, n => `${n} está sofrendo: −5 em concentração e Prestidigitação de rituais, e 3 m a menos de movimento.`],
  [/Engasgando/, n => `${n} está engasgando: fica mudo e precisa segurar o ar.`]];
const _sugW8 = sugestoesMesa;
sugestoesMesa = function () { const out = _sugW8(); try { const m = meta(), cur = (m.mesa.list || [])[m.mesa.turn]; if (!cur) return out;
    const e = cur.ref ? ent(cur.ref) : null, cs = [...(cur.conds || []), ...((e && e.conds) || []).map(c => c.n || c)];
    COND_TURNO.forEach(([re, f]) => { if (cs.some(c => re.test(c)) && !out.some(s => s[1] === f(cur.nome))) out.unshift(['cond', f(cur.nome), 'LR p.318']); });
  } catch (x) { fmLog('wave8.js:27', x); } return out.slice(0, 6); };

/* Importador que aprende: nomes da planilha que você ligou a uma entrada do livro voltam resolvidos na próxima importação */
const IMPMAP_K = 'fm:impmap';
const impMap = () => { try { return JSON.parse(localStorage.getItem(IMPMAP_K) || '{}'); } catch (e) { return {}; } };
const impLearn = (nome, alvo) => { try { const m = impMap(); m[norm(nome)] = alvo; localStorage.setItem(IMPMAP_K, JSON.stringify(m)); tel('ajuste', 'importador aprendeu'); } catch (e) { fmLog('wave8.js:32', e); } };
const _impHbW8 = A['imp-hb'];
A['imp-hb'] = el => { const c = curEnt(), h = c && (c[el.dataset.p] || [])[+el.dataset.i];
  if (h) { if (el.dataset.e === 'busca') S.ui.impLearn = h.n; else impLearn(h.n, el.dataset.e === '' ? '' : S.cat[+el.dataset.e].n); }
  return _impHbW8(el); };
const _pickW8 = pick;
pick = function (opts) { const nome = S.ui.impLearn; S.ui.impLearn = null;
  if (nome && opts && opts.on) { const on = opts.on; opts.on = x => { impLearn(nome, x.n); return on(x); }; } return _pickW8(opts); };
const _pendW8 = pendOf;
pendOf = function (c) { const m = impMap(); let mud = 0;
  if (c && c.imp && Object.keys(m).length) ['habs', 'talentos', 'aptidoes'].forEach(p => { const L = c[p] || [];
    for (let i = L.length - 1; i >= 0; i--) { const h = L[i]; if (!h || !h.imp) continue; const k = norm(h.n); if (!(k in m)) continue;
      if (m[k] === '') { delete h.imp; mud++; continue; }
      const e = S.cat.find(x => norm(x.n) === norm(m[k])); if (!e) continue;
      const d = e.c === 'talento' ? 'talentos' : e.c === 'aptidao' ? 'aptidoes' : 'habs'; L.splice(i, 1); c[d] = c[d] || []; c[d].push({ n: tc(e.n), t: e.t, src: fonte(e), g: e.g || '' }); mud++; } });
  if (mud) { save(c); toast(`${mud === 1 ? '1 item resolvido' : mud + ' itens resolvidos'} com o que você escolheu em importações anteriores.`); }
  return _pendW8(c); };
fmExt.secao('saude-antes-privacidade', 'wave8:importador', () => { const n = Object.keys(impMap()).length; if (!n) return '';
  return `<h2>Importador</h2><p class="muted sm">O importador lembra ${n} nome(s) de habilidade que você já ligou a uma entrada do livro, e resolve esses nomes sozinho nas próximas planilhas. Isso fica só neste navegador.</p><div class="row wrap"><button class="btn ghost sm" data-act="impmap-zero">Esquecer o que o importador aprendeu</button></div>`; });
A['impmap-zero'] = () => { localStorage.removeItem(IMPMAP_K); toast('O importador esqueceu os nomes aprendidos'); render(); };

/* Invocações: efeitos do invocador Controlador (LR p.93–99) */
const donoDe = s => s && s.dono ? list('char').find(c => (c.nome || 'Sem nome') === s.dono) : null;
const temHab = (c, n) => !!c && (c.habs || []).some(h => norm(h.n || h) === norm(n));
const btDe = c => 2 + Math.floor((c.niveis.length - 1) / 4);
const _calcSumW8 = calcSummon;
calcSummon = function (s) { const k = _calcSumW8(s); const c = donoDe(s);
  if (c && s.fantoche && temHab(c, 'FANTOCHE SUPREMO')) { const bt = btDe(c);
    k.pv = der([...k.pv.parts, ['Fantoche Supremo (BT × 5)', bt * 5, 'LR p.99']]);
    k.def = der([...k.def.parts, ['Fantoche Supremo (2 × BT)', bt * 2, 'LR p.99']]);
    if (k.desl) k.desl = der([...k.desl.parts, ['Fantoche Supremo', 4.5, 'LR p.99']]); }
  return k; };
let notasInvocador = s => { const c = donoDe(s); if (!c) return []; const bt = btDe(c), mb = Math.floor(bt / 2), N = [];
  if (temHab(c, 'POTENCIAL SUPERIOR')) N.push(['Potencial Superior', `+${2 * (+s.grau + 1)} pontos de atributo na criação (2 por grau: 2 no 4° grau, 10 no grau especial).`, 'LR p.96']);
  if (temHab(c, 'INVOCAÇÕES TREINADAS')) N.push(['Invocações Treinadas', `treinada em +${mb} perícia(s).`, 'LR p.94']);
  if (temHab(c, 'VISIONÁRIO')) N.push(['Visionário', `+${mb} ação(ões) e/ou característica(s) na criação; o custo da invocação sobe normalmente.`, 'LR p.94']);
  if (temHab(c, 'CRÍTICO BRUTAL')) N.push(['Crítico Brutal', `crítico causa +1 dado de dano; pode reduzir o Deslocamento do alvo em ${1.5 * bt} m ou a Defesa em ${mb} até o começo do próximo turno do invocador.`, 'LR p.96']);
  if (temHab(c, 'CRÍTICO APRIMORADO')) N.push(['Crítico Aprimorado', `crítico também no 19; opções extras: −${mb} no acerto do alvo ou −${bt} em todas as RDs dele; escolhe dois efeitos.`, 'LR p.98']);
  if (temHab(c, 'ACELERAÇÃO')) N.push(['Aceleração', 'uma vez por rodada, uma invocação pode se mover duas vezes.', 'LR p.93']);
  if (temHab(c, 'INVOCAÇÕES ECONÔMICAS')) { const lv = specFx(c, 'controlador'), lim = 2 + (lv >= 12) + (lv >= 18), usadas = list('summon').filter(x => x.dono === s.dono && x.econ).length;
    N.push(['Invocações Econômicas', s.econ ? `custo de invocação ou ativação: ${Math.max(0, (+s.custo || 0) - 2)} PE (−2). Escolhidas: ${usadas} de ${lim}.` : `até ${lim} invocações têm o custo de invocação ou ativação reduzido em 2 (escolhidas: ${usadas}).`, 'LR p.97', usadas < lim || s.econ ? 'inv-econ' : 0]); }
  if (temHab(c, 'FANTOCHE SUPREMO')) N.push(['Fantoche Supremo', s.fantoche ? `ativo: +${bt * 5} PV, +${bt * 2} Defesa, +4,5 m e uma ação complexa adicional por turno; só pode ser invocado uma vez por descanso longo.` : 'escolhido num descanso longo. Marque esta invocação para aplicar os bônus.', 'LR p.99', 'inv-fantoche']);
  return N; };
/* F9: a caixa entra pela seção "invocacao-depois-ficha" (world.js), depois do bloco de estatísticas ou do título */
fmExt.secao('invocacao-depois-ficha', 'wave8:invocador', s => { const N = notasInvocador(s); if (!N.length) return '';
  const box = `<section class="blk inv-dono"><header class="blk-h"><h3>Do invocador (${esc(s.dono)})</h3></header><ul>${N.map(([n, t, src, tg]) => `<li><b>${n}:</b> ${t} <span class="src">${src}</span>${tg === 'melh' ? ' ' + invMelhChips(s) : tg ? ` <button class="btn ghost sm" data-act="${tg}">${({ 'inv-fantoche': s.fantoche ? 'Desmarcar' : 'Marcar como Fantoche Supremo', 'inv-econ': s.econ ? 'Desmarcar' : 'Marcar como econômica', 'inv-marca': s.marcada ? 'Desmarcar' : 'Marcar para Concentrar Poder', melh: 'Escolher' })[tg]}</button>` : ''}</li>`).join('')}</ul></section>`;
  return box; });
A['inv-fantoche'] = () => { const s = curEnt(); if (!s) return; if (!s.fantoche) list('summon').forEach(x => { if (x.id !== s.id && x.dono === s.dono && x.fantoche) { x.fantoche = false; save(x); } }); s.fantoche = !s.fantoche; save(s); render(); };
A['inv-econ'] = () => { const s = curEnt(); if (!s) return; s.econ = !s.econ; save(s); render(); };

/* Melhoria de Controlador (LR p.100), Concentrar Poder (LR p.101), Invocação Às (LR p.100) */
const MELH = { agressividade: 'Agressividade', resistencia: 'Resistência', mobilidade: 'Mobilidade', precisao: 'Precisão' };
const nLv = (lv, L) => L.filter(x => lv >= x).length;
const melhEf = (m, lv) => {
  if (m === 'resistencia') return { def: 2 + nLv(lv, [8, 16]) + (lv >= 18 ? 2 : 0), rd: (lv >= 4 ? 2 : 0) + (lv >= 12 ? 3 : 0) };
  if (m === 'mobilidade') return { desl: 1.5 * (1 + nLv(lv, [4, 8, 12, 16, 18])) };
  if (m === 'precisao') return { prec: 2 + (lv >= 4 ? 2 : 0) + (lv >= 8 ? 1 : 0) + (lv >= 16 ? 2 : 0) + (lv >= 18 ? 2 : 0), rerola: lv >= 12 ? 'uma vez por rodada' : lv >= 8 ? 'uma vez por cena' : '' };
  if (m === 'agressividade') return { dado: lv >= 18 ? '1d12' : lv >= 16 ? '1d10' : lv >= 8 ? '1d8' : '1d6', fixo: lv >= 12 ? 6 : lv >= 4 ? 3 : 0 };
  return {}; };
const melhQtd = c => (c.habs || []).filter(h => norm(h.n || h) === norm('MELHORIA DE CONTROLADOR')).length;
const _calcSumW8b = calcSummon;
calcSummon = function (s) { const k = _calcSumW8b(s), c = donoDe(s);
  if (c && s.melhoria && melhQtd(c)) { const f = melhEf(s.melhoria, specFx(c, 'controlador'));
    if (f.def) k.def = der([...k.def.parts, ['Melhoria de Controlador: Resistência', f.def, 'LR p.100']]);
    if (f.desl && k.desl) k.desl = der([...k.desl.parts, ['Melhoria de Controlador: Mobilidade', f.desl, 'LR p.100']]); }
  return k; };
const _notasW8 = notasInvocador;
notasInvocador = s => { const N = _notasW8(s), c = donoDe(s); if (!c) return N; const lv = specFx(c, 'controlador'), bt = btDe(c);
  const q = melhQtd(c); if (q) { const f = s.melhoria ? melhEf(s.melhoria, lv) : null, usadas = s.melhoria ? list('summon').filter(x => x.dono === s.dono && x.melhoria === s.melhoria).length : 0;
    const t = !f ? `você tem ${q} melhoria(s); cada uma vale para até ${bt} invocações. Escolha abaixo.` :
      s.melhoria === 'resistencia' ? `+${f.def} de Defesa (já somado)${f.rd ? ` e RD ${f.rd} contra todos os tipos` : ''}.` :
      s.melhoria === 'mobilidade' ? `+${fmtN(f.desl)} m de Deslocamento (já somado).` :
      s.melhoria === 'precisao' ? `+${f.prec} em jogadas de ataque ou na CD das ações (escolha ao pegar a melhoria)${f.rerola ? `; pode rolar de novo um ataque ou forçar um inimigo a rolar de novo um TR, ${f.rerola}` : ''}.` :
      `ataques causam +${f.dado}${f.fixo ? ` +${f.fixo}` : ''} de dano.`;
    N.push([`Melhoria de Controlador${s.melhoria ? ': ' + MELH[s.melhoria] : ''}`, t + (s.melhoria ? ` Invocações com esta melhoria: ${usadas} de ${bt}.` : ''), 'LR p.100', 'melh']); }
  if (temHab(c, 'CONCENTRAR PODER')) { const lim = Math.floor(bt / 2), m = list('summon').filter(x => x.dono === s.dono && x.marcada).length;
    const T = lv >= 18 ? [5, 10, 30, 5, 1] : lv >= 12 ? [3, 5, 20, 3, 1] : lv >= 6 ? [2, 3, 10, 2, 1] : [1, 0, 5, 1, 0];
    N.push(['Concentrar Poder', s.marcada ? `marcada. Sozinha em campo: dano e cura +${T[0]} nível(is)${T[1] ? ` e +${T[1]} no total` : ''}, +${T[2]} PV, +${T[3]} de Defesa${T[4] ? ' e nos TRs' : ''}. Marcadas: ${m} de ${lim}.` : `até ${lim} invocação(ões) marcada(s) num descanso (marcadas: ${m}).`, 'LR p.101', m < lim || s.marcada ? 'inv-marca' : 0]); }
  if (temHab(c, 'INVOCAÇÃO ÀS') && temHab(c, 'COMPANHEIRO AMALDIÇOADO')) { const d = [[17, '8d10'], [13, '8d8'], [9, '5d10'], [5, '4d8']].find(([n]) => lv >= n), cura = 2 + nLv(lv, [5, 9, 13, 17]), area = 9 + 3 * nLv(lv, [5, 9, 13, 17]);
    N.push(['Invocação Às (se for o companheiro)', `ação livre, cada efeito uma vez por descanso: curar você em ${cura}d10 + SAB ou PRE; ${d ? d[1] : '2d8'} + SAB ou PRE de dano num inimigo a até 6 m; TR de Fortitude para inimigos a até ${area} m ou ficam cegos por 2 turnos.`, 'LR p.100']); }
  return N; };
/* F9: as fichas de melhoria saem direto na caixa do invocador, no lugar do botão "Escolher" */
function invMelhChips(s) { return `<span class="row wrap inl">${[['', 'Nenhuma'], ...Object.entries(MELH)].map(([k, l]) => `<button class="chip ${(s.melhoria || '') === k ? 'on' : ''}" data-act="inv-melh" data-m="${k}">${l}</button>`).join('')}</span>`; }
A['inv-melh'] = el => { const s = curEnt(); if (!s) return; s.melhoria = el.dataset.m || ''; save(s); render(); };
A['inv-marca'] = () => { const s = curEnt(); if (!s) return; s.marcada = !s.marcada; save(s); render(); };

/* Dádivas do Céu (Restringido, LR p.126): uma a cada 4 níveis de Restringido */
const DADIVAS = { agilidade: 'Agilidade Exímia', fisico: 'Físico Robusto', forca: 'Força Devastadora', indulgente: 'Indulgente a Feitiçaria', mente: 'Mente Afiada', percepcao: 'Percepção Aguçada', reposicao: 'Reposição Sanguinária', semblante: 'Semblante Cativante', vigor: 'Vigor Infindável' };
const DAD_ATTR = { agilidade: ['DES', 1], fisico: ['CON', 1], forca: ['FOR', 0], mente: ['INT', 1], percepcao: ['SAB', 1], semblante: ['PRE', 0] };
const dadQtd = c => { const re = specLv(c, 'restringido'); return re ? Math.floor(re / 4) + ((+((c.treinos || {}).fisico) || 0) >= 4 ? 1 : 0) : 0; }; /* +1 da 4ª etapa do Treino de Potencial Físico (LR p.346) */
fmExt.filtro('calcChar', 'wave8:calcW8', function (k, c) { const D = (c && c.dadivas || []).slice(0, dadQtd(c)); if (!D.length) return k;
  const n = c.niveis.length, src = 'LR p.126', nt = (key, t) => (k.notes[key] = k.notes[key] || []).push(t);
  D.forEach(d => { const lab = 'Dádiva: ' + DADIVAS[d], A2 = DAD_ATTR[d];
    if (A2) { PERICIAS.forEach(([p, a]) => { if (a === A2[0] && k.per[p]) { addP(k.per[p], lab, 2, src); if (p === 'Percepção') addP(k.aten, lab + ' (via Percepção)', 2, 'LR p.19'); } }); if (A2[1]) TRS.forEach(([p, a]) => { if (a === A2[0] && k.tr[p]) addP(k.tr[p], lab, 2, src); }); }
    if (d === 'agilidade') { addP(k.desl, lab, 3, src); nt('desl', 'sempre ignora terreno difícil (Agilidade Exímia)'); }
    if (d === 'fisico') addP(k.rd, lab + ' (todos os tipos)', Math.floor(n / 2), src);
    if (d === 'forca') nt('desl', 'pulos e saltos +3 m; Empurrar +4,5 m (Força Devastadora)');
    if (d === 'indulgente') nt('rd', `RD ${Math.floor(n / 2)} contra dano de técnicas e aptidões amaldiçoadas; +${n >= 10 ? 2 : 1} em TR de Vontade${n >= 15 ? ', Fortitude e Reflexos' : ''} contra esses efeitos (Indulgente a Feitiçaria)`);
    if (d === 'mente') nt('perAll', 'Mente Afiada: treinado em mais duas perícias e mestre em uma (marque nas perícias)');
    if (d === 'percepcao') { addP(k.aten, lab, Math.floor(n / 2), src); if (k.per['Percepção']) { addP(k.per['Percepção'], lab, 3, src); addP(k.aten, lab + ' (via Percepção)', 3, 'LR p.19'); } }
    if (d === 'reposicao') nt('pe', 'recupera 3 de estamina quando morre um inimigo que você feriu, sem passar do que tinha no início do combate (Reposição Sanguinária)');
    if (d === 'semblante') nt('perAll', 'Semblante Cativante: em testes de Presença, resultado abaixo de metade da Presença conta como essa metade; mestre em uma perícia de Presença (marque nas perícias)');
    if (d === 'vigor') { addP(k.pv, lab, n, src); addP(k.pe, lab, Math.floor(n / 2), src); } });
  return k; });
const _cfgW8 = A['fp-cfg'];
A['fp-cfg'] = el => { const r = _cfgW8(el); const c = curEnt(), q = c && c.kind === 'char' ? dadQtd(c) : 0, box = $('#modal .modal-box');
  if (q && box && !box.querySelector('.cfg-dad')) { const D = c.dadivas || [];
    box.insertAdjacentHTML('beforeend', `<section class="cfg-dad"><h4>Dádivas do Céu</h4><p class="muted sm">Uma a cada 4 níveis de Restringido: escolha ${q}. Escolhidas: ${D.length}. <span class="src">LR p.126</span></p><div class="row wrap">${Object.entries(DADIVAS).map(([k2, l]) => `<button class="chip ${D.includes(k2) ? 'on' : ''}" data-act="dad-tg" data-d="${k2}" ${!D.includes(k2) && D.length >= q ? 'disabled' : ''}>${l}</button>`).join('')}</div></section>`); }
  return r; };
A['dad-tg'] = el => { const c = curEnt(); if (!c) return; const d = el.dataset.d, D = c.dadivas = c.dadivas || []; const i = D.indexOf(d); if (i >= 0) D.splice(i, 1); else if (D.length < dadQtd(c)) D.push(d); save(c); render(); A['fp-cfg'](); };

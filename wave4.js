/* Onda 4: configurações da ficha sempre editáveis e importação do "Modelo de Ficha - Feiticeiros & Maldições 2.5" (as duas versões) */
'use strict';

/* ---------- configurações da ficha, disponíveis em qualquer modo ---------- */
const CFG_FX = c => ['habs', 'talentos', 'aptidoes'].flatMap(p => (c[p] || []).map((h, i) => [p, i, h])).filter(([, , h]) => { const f = fxOf(h); return f && f.ch; });
A['fp-cfg'] = () => { const c = curEnt(); if (!c || c.kind !== 'char') return; S.ui.cfgFn = 'fp-cfg'; const k = calcChar(c);
  const sel = (path, val, opts, lab) => `<label class="fld"><span>${lab}</span><select data-bind="${path}">${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select></label>`;
  const inp = (path, val, lab, t = 'text') => `<label class="fld"><span>${lab}</span><input type="${t}" data-bind="${path}" value="${esc(val ?? '')}" ${t === 'number' ? 'data-num' : ''}></label>`;
  const at = ATTRS.map(a => [a[0], ATTR_NAME[a[0]]]);
  const fx = CFG_FX(c);
  modal(`<h3>Configurações da ficha</h3><p class="muted sm">Tudo aqui vale na hora, no modo de jogo ou de edição.</p>
  <h4>Personagem</h4><div class="grid2">${inp('nome', c.nome, 'Nome')}${inp('jogador', c.jogador, 'Jogador')}
    ${sel('origem', c.origem, Object.entries(ORIGENS).map(([key, o]) => [key, o.n]), 'Origem')}${inp('cla', c.cla, 'Clã ou linhagem')}
    ${sel('attrTec', c.attrTec, at, 'Atributo da técnica')}${sel('attrEsp', c.attrEsp, at, 'Atributo da especialização')}
    ${sel('pvModo', c.pvModo || 'max', [['max', 'Vida máxima por nível'], ['fixo', 'Valor fixo por nível']], 'Vida por nível')}${inp('oficio', c.oficio, 'Ofício')}
    ${sel('visual', c.visual || 'planilha', [['planilha', 'Planilha'], ['classico', 'Clássico']], 'Visual da ficha')}${inp('xp', c.xp || 0, 'Experiência', 'number')}</div>
  <h4>Especialização por nível</h4><div class="cfg-lv">${c.niveis.map((s, i) => sel(`niveis.${i}`, s, Object.entries(SPECS).map(([key, x]) => [key, x.n]), `Nível ${i + 1}`)).join('')}</div>
  <div class="row wrap"><button class="btn ghost sm" data-act="cfg-lv" data-v="1" ${c.niveis.length >= 20 ? 'disabled' : ''}>Subir um nível</button><button class="btn ghost sm" data-act="cfg-lv" data-v="-1" ${c.niveis.length <= 1 ? 'disabled' : ''}>Remover o último nível</button></div>
  <h4>Treinos e graus de perícia</h4><div class="grid3">${TRS.map(([t]) => sel(`trs.${t}`, (c.trs || {})[t] || 0, [[0, 'Sem treino'], [1, 'Treinado'], [2, 'Mestre']], 'TR de ' + t)).join('')}</div>
  <div class="grid3">${PERICIAS.map(([p]) => sel(`pericias.${p}.t`, ((c.pericias || {})[p] || {}).t || 0, [[0, '—'], [1, 'Treinado'], [2, 'Mestre']], p)).join('')}</div>
  <h4>Níveis de aptidão</h4><div class="grid3">${AU.map(a => inp(`apt.${a}`, (c.apt || {})[a] || 0, APTN[a], 'number')).join('')}</div>
  <h4>Ajustes manuais</h4><p class="muted sm">Para bônus que o site não calcula sozinho, como itens ou decisões do narrador.</p><div class="grid3">${[['def', 'Defesa'], ['pv', 'PV máximos'], ['pe', k.peName + ' máximos'], ['desl', 'Deslocamento'], ['ini', 'Iniciativa'], ['aten', 'Atenção']].map(([key, l]) => inp(`bonus.${key}`, (c.bonus || {})[key] || 0, l, 'number')).join('')}</div>
  ${fx.length ? `<h4>Escolhas das habilidades</h4>${fx.map(([p, i, h]) => `<div class="cfg-ch"><b>${esc(h.n)}</b>${choiceUI(c, p, i, h)}</div>`).join('')}` : ''}
  <div class="row wrap"><button class="btn" data-act="close-modal">Pronto</button><button class="btn ghost" data-act="cfg-full">Abrir a edição completa</button></div>`, 'wide cfg-box'); };
A['cfg-lv'] = el => { const c = curEnt(); if (+el.dataset.v > 0) c.niveis.push(c.niveis[c.niveis.length - 1]); else c.niveis.pop(); save(c); render(); A['fp-cfg'](); };
A['cfg-full'] = () => { closeModal(); const c = curEnt(); c.modo = 'edicao'; save(c); render(); };
document.addEventListener('change', ev => { const box = $('#modal .cfg-box'); if (!box || !box.contains(ev.target) || !ev.target.dataset.bind) return; const s = box.scrollTop, nm = ev.target.dataset.bind; setTimeout(() => { A[S.ui.cfgFn || 'fp-cfg'](); const b2 = $('#modal .cfg-box'); if (b2) { b2.scrollTop = s; const el = b2.querySelector(`[data-bind="${nm}"]`); if (el) el.focus({ preventScroll: true }); } }, 30); });

/* ---------- importar o "Modelo de Ficha - F&M 2.5" (aba Ficha Pessoal) ---------- */
const MF_SPEC = { 'lutador': 'lutador', 'especialista em combate': 'combate', 'especialista em tecnica': 'tecnica', 'suporte': 'suporte', 'controlador': 'controlador', 'restringido': 'restringido' };
const MF_TREINO = { 'treino de agilidade': 'agilidade', 'treino de barreiras': 'barreiras', 'treino de compreensao': 'compreensao', 'controle de energia': 'energia', 'treino de dominios': 'dominios', 'energia reversa': 'reversa', 'treino de luta': 'luta', 'treino de resistencia': 'resistencia', 'potencial fisico': 'fisico', 'treino de pericia': 'pericia', 'manejo de arma': 'arma' };
const MF_APT = { 'aptidao em aura': 'AU', 'aptidao em controle e leitura': 'CL', 'aptidao em barreira': 'BAR', 'aptidao em dominio': 'DOM', 'aptidao em energia reversa': 'ER' };
const MF_ATTR = { 'FORÇA': 'FOR', 'DESTREZA': 'DES', 'CONSTITUIÇÃO': 'CON', 'INTELIGÊNCIA': 'INT', 'SABEDORIA': 'SAB', 'PRESENÇA': 'PRE' };
function mfGrid(ws) { const g = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '', blankrows: true }); const mg = ws['!merges'] || [];
  const at = (r, c) => String(((g[r] || [])[c]) ?? '').trim();
  const end = (r, c) => { const m = mg.find(x => r >= x.s.r && r <= x.e.r && c >= x.s.c && c <= x.e.c); return m ? m.e.c : c; };
  const find = (t, from = 0) => { const n = norm(t); for (let r = from; r < g.length; r++) for (let c = 0; c < (g[r] || []).length; c++) if (norm(at(r, c)) === n) return [r, c]; return null; };
  const all = t => { const n = norm(t), out = []; g.forEach((row, r) => row.forEach((v, c) => { if (norm(v) === n) out.push([r, c]); })); return out; };
  const right = t => { const p = find(t); return p ? at(p[0], end(p[0], p[1]) + 1) : ''; };
  const below = (t, k = 1) => { const p = find(t); return p ? at(p[0] + k, p[1]) : ''; };
  const yes = v => /^(true|verdadeiro|sim|x|✓|1)$/i.test(String(v).trim());
  const num = v => { const x = parseFloat(String(v).replace(',', '.')); return isNaN(x) ? 0 : x; };
  return { g, at, end, find, all, right, below, yes, num, rows: g.length }; }
const blank = s => !s || s === '-' || /^0(\.0)?$/.test(s) || /^#/.test(s);
function catMatch(name, cats) { const n = norm(name).replace(/\s+/g, ' '); return S.cat.find(e => cats.includes(e.c) && norm(e.n).replace(/\s+/g, ' ') === n); }
function mfList(G, r0, c, stop) { const out = []; let empty = 0; for (let r = r0; r < G.rows && empty < 3; r++) { const v = G.at(r, c); if (stop && stop.test(norm(v))) break; if (!v) { empty++; continue; } empty = 0; out.push([r, v]); } return out; }
function mfModelo(wb) {
  const sh = n => wb.Sheets[wb.SheetNames.find(x => norm(x) === norm(n))];
  const F = mfGrid(sh('Ficha Pessoal')); const c = newChar(); c.imp = {}; const avisos = [];
  c.nome = F.right('NOME') || 'Ficha importada'; c.jogador = F.right('JOGADOR');
  const on = F.right('ORIGEM'); const o = origFromName(on); if (o) c.origem = o; else if (on) { c.origem = 'homebrew'; c.ohb = { nome: on, bonus: '', carac: [] }; c.imp.origem = on; avisos.push(`Origem "${on}" entrou como homebrew.`); }
  const sp = MF_SPEC[norm(F.right('ESPECIALIZAÇÃO'))] || specFromName(F.right('ESPECIALIZAÇÃO')) || 'lutador';
  const nv = Math.max(1, Math.min(20, Math.round(F.num(F.below('Nível'))) || 1)); c.niveis = Array(nv).fill(sp); if (sp === 'restringido') c.origem = 'restringido';
  c.tecnica.nome = blank(F.right('TÉCNICA')) ? '' : F.right('TÉCNICA'); c.xp = F.num(F.right('EXPERIÊNCIA'));
  c.metodo = 'rolagem'; c.bonusOrigem = {}; Object.entries(MF_ATTR).forEach(([l, a]) => { const p = F.find(l); if (!p) return; const v = F.num(F.at(p[0] + 2, p[1])); c.base[a] = v || 10; });
  const atual = titulo => { const p = F.find(titulo); if (!p) return null; for (let cc = p[1]; cc < p[1] + 12; cc++) if (/^atua/.test(norm(F.at(p[0] + 1, cc)))) { const v = F.num(F.at(p[0] + 2, cc)); return v > 0 ? v : null; } return null; };
  const pv = atual('PONTOS DE VIDA'), pe = atual('PONTOS DE ENERGIA'), al = atual('INTEGRIDADE');
  /* TRs: a linha com os nomes e, abaixo, as marcações T (treinado) e M (mestre) */
  TRS.forEach(([t]) => { F.all(t).forEach(([r, cc]) => { for (let rr = r + 1; rr <= r + 5; rr++) if (F.at(rr, cc) === 'T') { const tt = F.yes(F.at(rr + 1, cc)), mm = F.at(rr, cc + 1) === 'M' && F.yes(F.at(rr + 1, cc + 1)); const lv = mm ? 2 : tt ? 1 : 0; if (lv) c.trs[t] = lv; break; } }); });
  /* Perícias: cada bloco começa no cabeçalho "Perícia" e tem as colunas Outros, T e M */
  const oficios = [];
  F.all('Perícia').forEach(([hr, pc]) => { const cols = {}; for (let cc = pc + 1; cc < pc + 14; cc++) { const h = F.at(hr, cc); if (h === 'Perícia') break; if (['Outros', 'T', 'M'].includes(h) && cols[h] == null) cols[h] = cc; }
    mfList(F, hr + 1, pc).forEach(([r, nome]) => { let p = PERICIAS.find(x => norm(x[0]) === norm(nome)); const of = nome.match(/^of[ií]cio\s*\(([^)]*)\)/i); if (of) { p = ['Ofício']; if (of[1] && !/^_+$/.test(of[1].trim())) oficios.push(of[1].trim()); } if (!p) return;
      const lv = cols.M != null && F.yes(F.at(r, cols.M)) ? 2 : cols.T != null && F.yes(F.at(r, cols.T)) ? 1 : 0; const ou = cols.Outros != null ? F.num(F.at(r, cols.Outros)) : 0; const cur = c.pericias[p[0]];
      if (lv || ou) c.pericias[p[0]] = { t: Math.max(lv, cur ? cur.t : 0), o: (cur ? cur.o : 0) || ou }; }); });
  if (oficios.length) c.oficio = oficios.join(', ');
  /* Habilidades e talentos */
  const hp = F.find('HABILIDADES E TALENTOS'); if (hp) { const nh = F.find('Nome', hp[0]); if (nh) mfList(F, nh[0] + 1, nh[1]).forEach(([, n]) => { const e = catMatch(n, ['talento']) ? ['talentos', catMatch(n, ['talento'])] : catMatch(n, ['aptidao']) ? ['aptidoes', catMatch(n, ['aptidao'])] : catMatch(n, ['lutador', 'combate', 'tecnica_esp', 'suporte', 'controlador', 'restringido']) ? ['habs', catMatch(n, ['lutador', 'combate', 'tecnica_esp', 'suporte', 'controlador', 'restringido'])] : null;
    if (e) c[e[0]].push({ n: tc(e[1].n), t: e[1].t, src: fonte(e[1]), g: e[1].g || '' }); else { c.habs.push({ n, t: '', src: 'Importada da planilha', hb: 1, imp: 1 }); } }); }
  const semLivro = c.habs.filter(h => h.hb).length; if (semLivro) avisos.push(`${semLivro} habilidade(s) não foram encontradas no livro com o mesmo nome; entraram como texto livre para você revisar.`);
  /* Ataques */
  const ap = F.find('ARMA'); if (ap) { const col = h => { for (let cc = ap[1]; cc < ap[1] + 30; cc++) if (norm(F.at(ap[0], cc)) === norm(h)) return cc; return -1; }; const cb = col('BÔNUS'), cd = col('DANO'), cc2 = col('CRÍT.'), ct = col('TIPO');
    mfList(F, ap[0] + 1, ap[1], /^anotacoes$/).forEach(([r, n]) => c.ataques.push({ nome: n, attr: 'FOR', dano: cd >= 0 ? F.at(r, cd) || '1d6' : '1d6', crit: parseInt(cc2 >= 0 ? F.at(r, cc2) : '', 10) || 20, tr: 1, bonus: 0, tipo: ct >= 0 ? F.at(r, ct) : '' })); }
  const txt = t => { const p = F.find(t); if (!p) return ''; const L = []; for (let r = p[0] + 1; r < Math.min(F.rows, p[0] + 12); r++) { const v = F.at(r, p[1]); if (v && v.length > 1 && !/^(nome|arma)$/i.test(v)) L.push(v); } return L.join('\n'); };
  const notas = [], carac = txt('CARACTERÍSTICAS'), anot = txt('ANOTAÇÕES'); if (carac) notas.push('Características (da planilha):\n' + carac); if (anot) notas.push('Anotações (da planilha):\n' + anot);
  /* Registro e Inventário */
  const R = sh('Registro e Inventário') ? mfGrid(sh('Registro e Inventário')) : null;
  if (R) { const ap2 = ['IDADE', 'ALTURA', 'PESO', 'GÊNERO', 'CABELOS', 'OLHOS', 'PELE', 'ROUPAS', 'MARCA'].map(l => [l, R.right(l)]).filter(x => x[1]); const apar = R.below('APARÊNCIA');
    if (ap2.length || apar) notas.push('Aparência:\n' + [apar, ...ap2.map(([l, v]) => `${tc(l)}: ${v}`)].filter(Boolean).join('\n'));
    const asp = { tracos: 'TRAÇOS DE PERSONALIDADE', ideais: 'IDEAIS', ligacoes: 'LIGAÇÕES', complicacoes: 'COMPLICAÇÕES', dominio: 'DOMÍNIO INATO' };
    Object.entries(asp).forEach(([key, l]) => { const p = R.find(l); if (!p) return; const L = []; for (let r = p[0] + 1; r < p[0] + 4; r++) { const v = R.at(r, p[1]); if (v && !Object.values(asp).includes(v)) L.push(v); } if (L.length) c.aspectos[key] = L.join('\n'); });
    R.all('NOME DO ITEM').forEach(([hr, nc]) => { const col = h => { for (let cc = nc + 1; cc < nc + 16; cc++) { const v = R.at(hr, cc); if (v === 'NOME DO ITEM') return -1; if (norm(v) === norm(h)) return cc; } return -1; }; const cq = col('QUANT.'), cp = col('PESO'), cpr = col('PREÇO');
      mfList(R, hr + 1, nc, /^espacos ocupados$/).forEach(([r, n]) => c.inv.push({ id: uid(), nome: n, qtd: cq >= 0 ? R.num(R.at(r, cq)) || 1 : 1, peso: cp >= 0 ? R.num(R.at(r, cp)) : 1, tipo: 'outro', custo: 0, desc: cpr >= 0 && R.at(r, cpr) ? 'Preço na planilha: ' + R.at(r, cpr) : '' })); }); }
  /* Perfil Amaldiçoado */
  const P = sh('Perfil Amaldiçoado') ? mfGrid(sh('Perfil Amaldiçoado')) : null;
  if (P) { const nt = P.below('NOME DA TÉCNICA'); if (nt && !c.tecnica.nome) c.tecnica.nome = nt; const dt = []; const pd = P.find('DESCRIÇÃO DA TÉCNICA'); if (pd) for (let r = pd[0] + 1; r < pd[0] + 6; r++) { const v = P.at(r, pd[1]); if (v && norm(v) !== 'perfil amaldicoado') dt.push(v); } if (dt.length) c.tecnica.func = dt.join('\n');
    const atp = (() => { const q = P.find('ATRIBUTO PRINCIPAL'); if (!q) return ''; for (let r = q[0]; r <= q[0] + 3; r++) for (let cc = q[1]; cc < q[1] + 10; cc++) { const v = norm(P.at(r, cc)); if (v && v !== 'atributo principal') return v; } return ''; })(); const am = ATTRS.find(([a]) => norm(ATTR_NAME[a]) === atp || norm(a) === atp); if (am) c.attrTec = am[0]; else if (c.origem !== 'restringido' && c.origem !== 'semtecnica') c.imp.attrTec = 1;
    for (let lv = 0; lv <= 5; lv++) { const p = P.find('FEITIÇOS NÍVEL ' + lv); if (!p) continue; mfList(P, p[0] + 1, p[1], /^feiticos nivel|^niveis de aptidao/).forEach(([, n]) => c.feiticos.push({ nome: n, nivel: lv, pe: '', acao: '', alcance: '', dano: '', tipo: '', tr: '', desc: '' })); }
    const exp = P.below('NOME DA EXPANSÃO'); if (exp) c.feiticos.push({ nome: exp, nivel: 'Dom', pe: '', acao: '', alcance: '', dano: '', tipo: P.below('TIPO DE EXPANSÃO'), tr: '', desc: P.below('DESCRIÇÃO DA EXPANSÃO') });
    const pm = P.find('TÉCNICA MÁXIMA'); if (pm) { const nm = P.find('NOME DA TÉCNICA', pm[0]); const n = nm ? P.at(nm[0] + 1, nm[1]) : ''; if (n) c.feiticos.push({ nome: n, nivel: 'Máx', pe: '', acao: '', alcance: '', dano: '', tipo: '', tr: '', desc: P.below('DESCRIÇÃO DA TÉCNICA MÁXIMA') }); }
    const pa = P.find('APTIDÕES AMALDIÇOADAS'); if (pa) { const nh = P.find('Nome', pa[0]); if (nh) mfList(P, nh[0] + 1, nh[1], /^niveis de aptidao/).forEach(([, n]) => { const e = catMatch(n, ['aptidao']); if (e && !c.aptidoes.some(x => nrm(x.n) === nrm(e.n))) c.aptidoes.push({ n: tc(e.n), t: e.t, src: fonte(e), g: e.g || '' }); else if (!e) c.aptidoes.push({ n, t: '', src: 'Importada da planilha', hb: 1, imp: 1 }); }); }
    Object.entries(MF_APT).forEach(([l, a]) => { const p = P.find(l); if (p) c.apt[a] = Math.round(P.num(P.at(p[0] - 3, p[1]))); }); }
  else if (c.origem !== 'restringido' && c.origem !== 'semtecnica') c.imp.attrTec = 1; /* sem a aba, o atributo da técnica é desconhecido: perguntar */
  /* Treinamentos (só na versão com a aba) */
  const T = sh('Treinamentos') ? mfGrid(sh('Treinamentos')) : null;
  if (T) { c.treinos = {}; Object.entries(MF_TREINO).forEach(([l, id]) => { const p = T.find(l); if (!p) return; let n = 0; for (let r = p[0] + 1; r <= p[0] + 4; r++) for (let cc = p[1] + 1; cc <= p[1] + 8; cc++) if (T.yes(T.at(r, cc))) { n++; break; }
      if (!n) return; if (TREINO_REP[id]) c.treinos[id] = [{ e: n }]; else if (TREINOS[id]) c.treinos[id] = n; }); }
  c.rec = { pv, pvt: 0, pe, exa: 0, ...(al != null ? { alma: al } : {}) };
  c.step = 10; c.done = true; c.modo = 'jogo'; c.notas = [`Importada do "Modelo de Ficha - Feiticeiros & Maldições 2.5" em ${new Date().toLocaleDateString('pt-BR')}.`, ...avisos, ...notas].join('\n\n');
  return { c, avisos };
}
/* ---------- "Ficha F&M 2.5 Bonita" (abas Ficha Pessoal, Inf. Extra, Perfil Amaldiçoado, Registro e Inventário, Treinamentos) ---------- */
const BON_SPEC = s => { const n = norm(s); if (!n || /^nenhum/.test(n)) return null; if (/combate/.test(n)) return 'combate'; if (/tecnica/.test(n)) return 'tecnica'; return MF_SPEC[n] || specFromName(s); };
const BON_OFICIO = ['Ferreiro', 'Cozinheiro', 'Entalhador', 'Alquimista', 'Alfaiate', 'Farmacêutico', 'Canalizador'];
const BON_ATTR = { for: 'FOR', des: 'DES', dex: 'DES', con: 'CON', int: 'INT', sab: 'SAB', pre: 'PRE', car: 'PRE' };
function addHab(c, n, cats, dest) { if (!n || /^[-–]$|^nenhum/i.test(n.trim())) return; const e = catMatch(n, cats); if (e) { const d = e.c === 'talento' ? 'talentos' : e.c === 'aptidao' ? 'aptidoes' : dest; if (!c[d].some(x => nrm(x.n) === nrm(e.n))) c[d].push({ n: tc(e.n), t: e.t, src: fonte(e), g: e.g || '' }); } else c[dest].push({ n: n.trim(), t: '', src: 'Importada da planilha', hb: 1, imp: 1 }); }
function mfBonita(wb) {
  const sh = n => wb.Sheets[wb.SheetNames.find(x => norm(x) === norm(n))];
  const F = mfGrid(sh('Ficha Pessoal')); const c = newChar(); c.imp = {}; const notas = [];
  c.nome = F.right('Nome') || 'Ficha importada'; c.jogador = blank(F.right('Jogador')) ? '' : F.right('Jogador');
  const on = F.right('Origem'); const o = origFromName(on) || Object.keys(ORIGENS).find(k => norm(ORIGENS[k].n).startsWith(norm(on).split(' ')[0])); if (o) c.origem = o; else if (on) { c.origem = 'homebrew'; c.ohb = { nome: on, bonus: '', carac: [] }; c.imp.origem = on; }
  const s1 = BON_SPEC(F.right('Especialização')), s2 = BON_SPEC(F.right('Multiclasse')); const pe = F.find('Especialização'), pm = F.find('Multiclasse');
  const n1 = pe ? Math.round(F.num(F.at(pe[0], F.end(pe[0], F.end(pe[0], pe[1]) + 1) + 1))) : 0, n2 = pm ? Math.round(F.num(F.at(pm[0], F.end(pm[0], F.end(pm[0], pm[1]) + 1) + 1))) : 0;
  const nt = Math.max(1, Math.round(F.num(F.right('Nível'))) || 1);
  if (!s1) c.imp.spec = 1; c.niveis = [...Array(Math.max(1, n1 || (nt - (s2 ? n2 : 0)))).fill(s1 || 'lutador'), ...Array(s2 ? n2 : 0).fill(s2)].slice(0, 20); if (s1 === 'restringido') c.origem = 'restringido';
  c.tecnica.nome = blank(F.right('Técnica')) ? '' : F.right('Técnica'); c.xp = F.num(F.right('Experiência'));
  c.metodo = 'rolagem'; c.bonusOrigem = {}; Object.entries(MF_ATTR).forEach(([l, a]) => { const v = F.num(F.right(tc(l))); c.base[a] = v || 10; });
  const pvm = norm(F.right('Vida Média')); c.pvModo = pvm === 'min' ? 'fixo' : 'max'; if (pvm === 'roll') c.imp.pv = 1;
  const val = (lab, dr = 1) => { const p = F.find(lab); if (!p) return null; const v = F.num(F.at(p[0] + dr, p[1])); return v > 0 ? v : null; };
  /* perícias e salvaguardas: blocos "Nome / Atributo / Outros / Tr / Ms" */
  const ofs = [];
  F.all('Nome').forEach(([hr, nc]) => { const cols = {}; for (let cc = nc + 1; cc < nc + 12; cc++) { const h = F.at(hr, cc); if (h === 'Nome') break; if (['Outros', 'Tr', 'Ms'].includes(h) && cols[h] == null) cols[h] = cc; } if (cols.Tr == null) return;
    mfList(F, hr + 1, nc).forEach(([r, nome]) => { const lv = cols.Ms != null && F.yes(F.at(r, cols.Ms)) ? 2 : F.yes(F.at(r, cols.Tr)) ? 1 : 0; const ou = cols.Outros != null ? F.num(F.at(r, cols.Outros)) : 0;
      const tr = TRS.find(x => norm(x[0]) === norm(nome)); if (tr) { if (lv) c.trs[tr[0]] = lv; return; }
      let p = PERICIAS.find(x => norm(x[0]) === norm(nome)); if (!p && BON_OFICIO.some(x => norm(x) === norm(nome))) { p = ['Ofício']; ofs.push(nome); } if (!p) return;
      const cur = c.pericias[p[0]]; if (lv || ou) c.pericias[p[0]] = { t: Math.max(lv, cur ? cur.t : 0), o: (cur ? cur.o : 0) || ou }; }); });
  if (ofs.length) c.oficio = ofs.join(', ');
  /* habilidades: colunas da especialização e da multiclasse, talentos e "outros" */
  const hb = F.find('Habilidades de Especialização'); if (hb) { const r0 = hb[0] + 2; [hb[1], F.end(r0, hb[1]) + 1].forEach(col => mfList(F, r0 + 1, col, /^talentos$/).forEach(([, n]) => addHab(c, n, ['lutador', 'combate', 'tecnica_esp', 'suporte', 'controlador', 'restringido'], 'habs'))); }
  const tl = F.find('Talentos'); if (tl) { const nh = F.find('Nome', tl[0]); if (nh) mfList(F, nh[0] + 1, nh[1], /^outros$/).forEach(([, n]) => addHab(c, n, ['talento'], 'talentos')); }
  const ot = tl && F.all('Outros').find(x => x[1] === tl[1] && x[0] > tl[0]); if (ot) { const nh = F.find('Nome', ot[0]); if (nh) mfList(F, nh[0] + 1, nh[1]).forEach(([, n]) => addHab(c, n, ['lutador', 'combate', 'tecnica_esp', 'suporte', 'controlador', 'restringido', 'talento', 'aptidao'], 'habs')); }
  /* ataques */
  const ap = F.find('Arma'); if (ap) { const col = h => { for (let cc = ap[1]; cc < ap[1] + 30; cc++) if (norm(F.at(ap[0], cc)) === norm(h)) return cc; return -1; }; const cpp = col('Pericia'), cd = col('Dano'), cr = col('Crítico'), ct = col('Tipo');
    mfList(F, ap[0] + 1, ap[1], /^anotacoes$/).forEach(([r, n]) => { const pp = norm(F.at(r, cpp)); c.ataques.push({ nome: n, attr: pp === 'dis' ? 'DES' : 'FOR', dano: F.at(r, cd) || '1d6', crit: parseInt(F.at(r, cr), 10) || 20, tr: 1, bonus: 0, tipo: F.at(r, ct) }); if (pp === 'n/a' || !pp) c.imp.atk = 1; }); }
  const an = F.find('Anotações'); if (an) { const L = []; for (let r = an[0] + 1; r < F.rows; r++) { const v = F.at(r, an[1]); if (v) L.push(v); } if (L.length) notas.push('Anotações (da planilha):\n' + L.join('\n')); }
  /* recursos atuais */
  const pvA = F.find('Pontos de Vida'); const pv = pvA ? (() => { const q = F.find('Atual', pvA[0]); return q ? F.num(F.at(q[0] + 1, q[1])) || null : null; })() : null;
  c.rec = { pv, pvt: 0, pe: val('Atual (PE)'), exa: (() => { const ex = F.find('Exaustão'); return ex ? Math.round(F.num(F.at(ex[0] + 1, F.end(ex[0] + 1, ex[1]) + 1))) || 0 : 0; })() };
  /* condições e votos (Inf. Extra) */
  const X = sh('Inf. Extra') ? mfGrid(sh('Inf. Extra')) : null;
  if (X) { CONDS.forEach(n => { const p = X.find(n); if (!p) return; for (let cc = p[1] + 1; cc < p[1] + 7; cc++) if (X.yes(X.at(p[0], cc))) { c.conds.push({ n, r: 0, perm: 1 }); break; } });
    const vt = X.find('Nome e Efeito'); if (vt) mfList(X, vt[0] + 1, vt[1]).forEach(([, n]) => { if (!/^ficha alterada/i.test(n)) c.votos.push({ nome: n, peso: 'Leve', desc: '' }); }); }
  /* Perfil Amaldiçoado */
  const P = sh('Perfil Amaldiçoado') ? mfGrid(sh('Perfil Amaldiçoado')) : null;
  if (P) { const d1 = P.below('Descrição da Técnica'), d2 = P.below('Funcionamento Básico'); c.tecnica.func = [d1, d2].filter(Boolean).join('\n');
    const av = norm(P.right('Atributo')); const am = BON_ATTR[av.slice(0, 3)]; if (am) c.attrTec = am; else if (c.origem !== 'restringido' && c.origem !== 'semtecnica') c.imp.attrTec = 1;
    P.g.forEach((row, r) => row.forEach((v, cc) => { const m = String(v).match(/^Habilidades N[ií]vel (\d)\s*(?:\((\d+) PE\))?/i); if (!m || cc > 60) return; mfList(P, r + 1, cc, /^habilidades nivel|^niveis de aptidao|^funcionamento/).forEach(([, n]) => { if (!/^[-–]$/.test(n)) c.feiticos.push({ nome: n, nivel: +m[1], pe: m[2] != null ? +m[2] : '', acao: '', alcance: '', dano: '', tipo: '', tr: '', desc: '' }); }); }));
    const ex = P.below('Nome da Expansão'); if (ex) c.feiticos.push({ nome: ex, nivel: 'Dom', pe: '', acao: '', alcance: '', dano: '', tipo: P.below('Tipo de Expansão'), tr: '', desc: P.below('Descrição da Expansão') });
    const mx = P.below('Nome da Habilidade'); if (mx) c.feiticos.push({ nome: mx, nivel: 'Máx', pe: '', acao: '', alcance: '', dano: '', tipo: '', tr: '', desc: P.below('Descrição da Habilidade') });
    const aa = P.find('Aptidões Amaldiçoadas'); if (aa) { const nh = P.find('Nome', aa[0]); if (nh) mfList(P, nh[0] + 1, nh[1]).forEach(([, n]) => addHab(c, n, ['aptidao'], 'aptidoes')); }
    const APB = { 'aptidao de aura': 'AU', 'aptidao em controle e leitura': 'CL', 'aptidao em barreira': 'BAR', 'aptidao em dominio': 'DOM', 'aptidao em energia reversa': 'ER' };
    P.g.forEach((row, r) => row.forEach((v, cc) => { const k = Object.keys(APB).find(x => norm(v).startsWith(x.slice(0, 24))); if (k && r > 3) c.apt[APB[k]] = Math.round(P.num(P.at(r - 4, cc))); })); }
  else if (c.origem !== 'restringido' && c.origem !== 'semtecnica') c.imp.attrTec = 1;
  /* Registro e Inventário */
  const R = sh('Registro e Inventário') ? mfGrid(sh('Registro e Inventário')) : null;
  if (R) { const ap2 = ['Idade', 'Altura', 'Peso', 'Gênero', 'Cabelos', 'Olhos', 'Carteira'].map(l => [l, R.right(l)]).filter(x => x[1] && !blank(x[1])); const apar = R.below('Aparência');
    if (ap2.length || apar) notas.push('Aparência:\n' + [apar, ...ap2.map(([l, v]) => `${l}: ${v}`)].filter(Boolean).join('\n'));
    const asp = { tracos: 'Traços de Personalidade', ideais: 'Ideais' }; Object.entries(asp).forEach(([key, l]) => { const v = R.below(l); if (v) c.aspectos[key] = v; }); const hi = R.below('Historia'); if (hi) notas.push('História:\n' + hi);
    R.all('Nome do Item').forEach(([hr, nc]) => { const col = h => { for (let cc = nc + 1; cc < nc + 20; cc++) { const v = R.at(hr, cc); if (v === 'Nome do Item') return -1; if (norm(v) === norm(h)) return cc; } return -1; }; const cq = col('Quant.'), ce = col('Espaços'), cu = col('Custo');
      mfList(R, hr + 1, nc, /^espacos ocupados$/).forEach(([r, n]) => c.inv.push({ id: uid(), nome: n, qtd: cq >= 0 ? R.num(R.at(r, cq)) || 1 : 1, peso: ce >= 0 ? R.num(R.at(r, ce)) : 1, tipo: 'outro', custo: cu >= 0 ? Math.round(R.num(R.at(r, cu))) : 0, desc: '' })); }); }
  /* Treinamentos */
  const T = sh('Treinamentos') ? mfGrid(sh('Treinamentos')) : null;
  if (T) { c.treinos = {}; Object.entries(MF_TREINO).forEach(([l, id]) => { const p = T.find(l); if (!p) return; let n = 0;
      for (let r = p[0] + 1; r <= p[0] + 4; r++) for (let cc = p[1] + 1; cc <= p[1] + 8; cc++) if (T.yes(T.at(r, cc))) { n++; break; } if (!n) return; if (TREINO_REP[id]) c.treinos[id] = [{ e: n }]; else c.treinos[id] = n; }); }
  return { c, notas };
}


/* ---------- aba Invocações (os dois modelos) ---------- */
const GRAU_IDX = g => { const n = norm(g); return /especial/.test(n) ? 4 : /1/.test(n) ? 3 : /2/.test(n) ? 2 : /3/.test(n) ? 1 : /4/.test(n) ? 0 : null; };
function mfInvocacoes(wb, c) { const sh = wb.Sheets[wb.SheetNames.find(x => norm(x) === 'invocacoes')]; if (!sh) return []; const G = mfGrid(sh); const out = [];
  const near = (r, cc, up = 5, down = 2) => { for (let d = 1; d <= Math.max(up, down); d++) { for (const rr of [r - d, r + d]) { if ((rr < r && d > up) || (rr > r && d > down)) continue; const v = G.at(rr, cc); if (/^-?\d+([.,]\d+)?$/.test(v)) return G.num(v); } } return null; };
  const anchors = []; G.g.forEach((row, r) => row.forEach((v, cc) => { if (norm(v) === 'nome:') anchors.push([r, cc]); else if (norm(v) === 'grau da invocacao') anchors.push([r - 2, cc - 1]); }));
  anchors.forEach(([r0, c0]) => { const nxt = anchors.filter(([r, cc]) => r === r0 && cc > c0).map(a => a[1]).sort((a, b) => a - b)[0] || c0 + 17; const below = anchors.filter(([r, cc]) => r > r0 && cc === c0).map(a => a[0]).sort((a, b) => a - b)[0] || G.rows;
    const inB = (r, cc) => r >= r0 && r < below && cc >= c0 - 1 && cc < nxt; const find = t => { for (let r = r0; r < below; r++) for (let cc = c0 - 1; cc < nxt; cc++) if (norm(G.at(r, cc)) === norm(t)) return [r, cc]; return null; };
    const isNome = norm(G.at(r0, c0)) === 'nome:'; const nome = isNome ? G.at(r0, G.end(r0, c0) + 1) : G.at(r0, c0);
    const s = newSummon(); s.nome = nome; s.dono = c.nome || ''; let usado = !/^invoca[cç][aã]o \d+$/i.test(nome.trim()) && !!nome.trim();
    const ATT = { 'Força': 'FOR', 'Destreza': 'DES', 'Constituição': 'CON', 'Inteligência': 'INT', 'Sabedoria': 'SAB', 'Presença': 'PRE' };
    Object.entries(ATT).forEach(([l, a]) => { const p = find(l); if (!p) return; let v = null; for (let cc = p[1] + 1; cc < p[1] + 8 && v == null; cc++) { const x = G.at(p[0], cc); if (/^\d+([.,]\d+)?$/.test(x)) v = G.num(x); } if (v != null) { s.attrs[a] = v; if (v !== 10) usado = true; } });
    for (let r = r0; r < Math.min(below, r0 + 20); r++) for (let cc = c0 - 1; cc < nxt; cc++) { const g = GRAU_IDX(G.at(r, cc)); if (g != null && /grau/i.test(G.at(r, cc)) && !/grau da invoca/i.test(G.at(r, cc))) { s.grau = g; r = below; break; } }
    const gp = find('Grau da Invocação'); if (gp) for (let r = gp[0] + 1; r < gp[0] + 4; r++) { const g = GRAU_IDX(G.at(r, gp[1])); if (g != null && G.at(r, gp[1])) { s.grau = g; break; } }
    const pv = find('MÁXIMOS') || find('Máxima'); if (pv) { const v = near(pv[0], pv[1], 2, 2); if (v) s.pv = v; }
    const at = find('ATUAIS') || find('Atual'); if (at) { const v = near(at[0], at[1], 2, 2); if (v != null && v !== s.pv) s.rec.pv = v; }
    const df = find('DEFESA') || find('Defesa'); if (df) { const v = near(df[0], df[1], 5, 2); if (v) s.def = v; }
    const cu = find('Custo:'); if (cu) { const v = G.num(G.at(cu[0], G.end(cu[0], cu[1]) + 1)); if (v) s.custo = v; }
    const lista = (lab, dest) => { const p = find(lab); if (!p) return; mfList(G, p[0] + 1, p[1], /^(acerto|pericias treinadas|acoes simples|caracteristicas|reducoes de dano)$/).forEach(([, t]) => { if (/^[-–]$/.test(t)) return; s[dest].push({ nome: t.split(/[.:]/)[0].slice(0, 60), pe: 0, dano: '', desc: t }); usado = true; }); };
    lista('Ações Complexas', 'complexas'); lista('Ações Simples', 'simples'); const ae = find('Ações e Características') || find('Ações e Característica'); if (ae) [ae[1], G.end(ae[0] + 1, ae[1]) + 1].forEach(col => mfList(G, ae[0] + 1, col, /^(pericias treinadas|nome)$/).forEach(([, t]) => { if (/^[-–]$/.test(t)) return; s.simples.push({ nome: t.split(/[.:]/)[0].slice(0, 60), pe: 0, dano: '', desc: t }); usado = true; }));
    const ca = find('Características'); if (ca) mfList(G, ca[0] + 1, ca[1], /^(acerto|reducoes de dano)$/).forEach(([, t]) => { s.carac.push({ n: t.split(/[.:]/)[0].slice(0, 60), t, src: 'Importada da planilha', hb: 1 }); usado = true; });
    if (usado) { s.notas = 'Importada da planilha. Confira os valores pelo construtor de invocações (LR p.259).'; out.push(s); } });
  return out; }
/* ---------- identificação do modelo ---------- */
const MODELOS = [
  { id: 'issan', n: 'Ficha F&M 2.5 (aba Valores)', test: wb => wb.SheetNames.some(n => norm(n) === 'valores') },
  { id: 'bonita', n: 'Ficha F&M 2.5 Bonita', test: wb => wb.SheetNames.some(n => norm(n) === 'inf. extra') || (() => { const ws = wb.Sheets[wb.SheetNames.find(n => norm(n) === 'ficha pessoal')]; return ws && /salvaguardas/i.test(JSON.stringify(XLSX.utils.sheet_to_json(ws, { header: 1 }).slice(30, 40))); })() },
  { id: 'modelo', n: 'Modelo de Ficha - Feiticeiros & Maldições 2.5', test: wb => wb.SheetNames.some(n => norm(n) === 'ficha pessoal') },
];

/* ---------- decisões que faltam depois de importar ---------- */
function pendOf(c) { const P = []; const im = c.imp || {}; if (!im.modelo) return P;
  if (c.origem === 'homebrew' && im.origem) P.push(['origem', `A origem "${im.origem}" não existe no livro com esse nome. Escolha a origem certa ou mantenha como homebrew.`]);
  if (c.origem === 'herdado' && !c.cla) P.push(['cla', 'Origem Herdado: informe o clã para aplicar a herança (LR p.28).']);
  if (im.spec) P.push(['spec', 'A planilha não diz a especialização. Escolha a de cada nível.']);
  if (im.pv) P.push(['pv', 'A planilha usa vida rolada. Escolha como o site calcula a vida por nível.']);
  if (im.attrTec && c.origem !== 'restringido' && c.origem !== 'semtecnica') P.push(['attrTec', 'Escolha o atributo da técnica (usado na CD e no ataque amaldiçoado).']);
  if ((c.pericias['Ofício'] || {}).t && !c.oficio) P.push(['oficio', 'Ofício está treinado, mas sem o tipo (Ferreiro, Entalhador, Canalizador…).']);
  if (im.atk && c.ataques.length) P.push(['atk', 'Escolha o atributo de cada ataque importado.']);
  ['habs', 'talentos', 'aptidoes'].forEach(p => (c[p] || []).forEach((h, i) => { if (h.imp) P.push(['hb', `"${h.n}" não foi encontrada no livro com esse nome.`, p, i]); }));
  CFG_FX(c).forEach(([p, i, h]) => { const f = fxOf(h); if (f.ch.some((q, j) => !(h.ch || [])[j])) P.push(['ch', `${h.n}: falta escolher a opção.`, p, i]); });
  ['pericia', 'arma'].forEach(k => ((c.treinos || {})[k] || []).forEach((x, j) => { if (!(k === 'pericia' ? x.p : x.a)) P.push(['rep', `${TREINO_REP[k].n === 'Perícia' ? 'Treino de Perícia' : 'Manejo de Arma'} (${x.e}ª etapa): escolha ${k === 'pericia' ? 'a perícia' : 'a arma'}.`, k, j]); }));
  return P; }
function sugestoes(n) { const w = nrm(n).split(/\s+/).filter(x => x.length > 2); return S.cat.filter(e => ['lutador', 'combate', 'tecnica_esp', 'suporte', 'controlador', 'restringido', 'talento', 'aptidao'].includes(e.c) && !/^(TABELA|HABILIDADES|APTIDÕES DE|TALENTOS)\b/.test(e.n) && !Object.values(SPECS).some(x => nrm(x.n) === nrm(e.n))).map(e => [e, w.filter(x => nrm(e.n).includes(x)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]); }
A['imp-pend'] = () => { const c = curEnt(); if (!c) return; S.ui.cfgFn = 'imp-pend'; const P = pendOf(c); const at = ATTRS.map(a => [a[0], ATTR_NAME[a[0]]]);
  const sel = (path, val, opts, lab) => `<label class="fld"><span>${lab}</span><select data-bind="${path}"><option value="">Escolha…</option>${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select></label>`;
  const body = P.map(([t, msg, p, i]) => { let ctl = '';
    if (t === 'origem') ctl = sel('origem', '', [['homebrew', 'Manter como homebrew'], ...Object.entries(ORIGENS).map(([k, o]) => [k, o.n])], 'Origem');
    if (t === 'cla') ctl = `<label class="fld"><span>Clã</span><input data-bind="cla" data-rerender value="${esc(c.cla || '')}" placeholder="Gojo, Zenin, Kamo…"></label>`;
    if (t === 'spec') ctl = `<div class="cfg-lv">${c.niveis.map((s, j) => sel(`niveis.${j}`, s, Object.entries(SPECS).map(([k, x]) => [k, x.n]), `Nível ${j + 1}`)).join('')}</div><button class="btn sm" data-act="imp-ok" data-k="spec">Está certo</button>`;
    if (t === 'pv') ctl = sel('pvModo', '', [['max', 'Vida máxima por nível'], ['fixo', 'Valor fixo por nível']], 'Vida por nível');
    if (t === 'attrTec') ctl = sel('attrTec', '', at, 'Atributo da técnica');
    if (t === 'oficio') ctl = `<label class="fld"><span>Ofício</span><input data-bind="oficio" data-rerender value="" placeholder="Entalhador"></label>`;
    if (t === 'atk') ctl = c.ataques.map((a, j) => sel(`ataques.${j}.attr`, a.attr, at, a.nome)).join('') + '<button class="btn sm" data-act="imp-ok" data-k="atk">Está certo</button>';
    if (t === 'hb') { const h = c[p][i]; ctl = `<div class="row wrap">${sugestoes(h.n).map(e => `<button class="chip" data-act="imp-hb" data-p="${p}" data-i="${i}" data-e="${e.i}">${esc(tc(e.n))}</button>`).join('')}<button class="chip" data-act="imp-hb" data-p="${p}" data-i="${i}" data-e="busca">Buscar no livro</button><button class="chip" data-act="imp-hb" data-p="${p}" data-i="${i}" data-e="">Manter como texto livre</button></div>`; }
    if (t === 'ch') ctl = choiceUI(c, p, i, c[p][i]);
    if (t === 'rep') ctl = p === 'pericia' ? sel(`treinos.pericia.${i}.p`, '', PERICIAS.map(x => x[0]), 'Perícia') : `<label class="fld"><span>Arma</span><input data-bind="treinos.arma.${i}.a" data-rerender placeholder="Katana"></label>`;
    return `<div class="cfg-ch"><p>${esc(msg)}</p>${ctl}</div>`; }).join('');
  modal(`<h3>Decisões que faltam</h3><p class="muted sm">Modelo identificado: <b>${esc(c.imp.modelo)}</b>. ${P.length ? `Restam ${P.length}. O resto da planilha já está na ficha.` : 'Tudo resolvido.'}</p>${body || '<p>Nenhuma decisão pendente. A ficha está pronta.</p>'}<div class="row wrap"><button class="btn" data-act="close-modal">${P.length ? 'Decidir depois' : 'Pronto'}</button></div>`, 'wide cfg-box'); };
/* escolher na janela "Decisões que faltam" resolve a pendência (antes a marca c.imp ficava e o aviso não sumia) */
document.addEventListener('change', ev => { const el = ev.target, d = el.dataset || {}, path = d.bind || d.fb; if (!path || !el.value) return; const c = curEnt(); if (!c || c.kind !== 'char' || !c.imp) return;
  const k = { attrTec: 'attrTec', pvModo: 'pv', origem: 'origem' }[path]; if (k) delete c.imp[k]; }, true);
A['imp-ok'] = el => { const c = curEnt(); delete c.imp[el.dataset.k]; save(c); render(); A['imp-pend'](); };
A['imp-hb'] = el => { const c = curEnt(), p = el.dataset.p, i = +el.dataset.i, h = c[p][i];
  if (el.dataset.e === 'busca') { closeModal(); pick({ title: `Trocar "${h.n}"`, cats: ['lutador', 'combate', 'tecnica_esp', 'suporte', 'controlador', 'restringido', 'talento', 'aptidao'], on: x => { const cc = curEnt(); const d = /TALENTO/i.test(x.src) ? 'talentos' : p; cc[p].splice(i, 1); cc[d].push(x); save(cc); closeModal(); render(); A['imp-pend'](); } }); S.ui.pick.q = h.n.split(' ')[0]; paintPick(); return; }
  if (el.dataset.e === '') { delete h.imp; } else { const e = S.cat[+el.dataset.e]; const d = e.c === 'talento' ? 'talentos' : e.c === 'aptidao' ? 'aptidoes' : 'habs'; c[p].splice(i, 1); c[d].push({ n: tc(e.n), t: e.t, src: fonte(e), g: e.g || '' }); }
  save(c); render(); A['imp-pend'](); };
const _issan = A['file:issan'];
A['file:issan'] = async (files, el) => { const file = files[0]; const buf = file.arrayBuffer();
  try { await loadXLSX(); const wb = XLSX.read(await buf); const md = MODELOS.find(m => m.test(wb));
    if (!md) { toast('Não reconheci o modelo desta planilha. Modelos aceitos: ' + MODELOS.map(m => m.n).join(', ') + '.'); return; }
    if (md.id === 'issan') { const antes = new Set(list('char').map(x => x.id)); await _issan([file], el); const n = list('char').find(x => !antes.has(x.id)); if (n) { n.imp = { modelo: md.n, attrTec: 1 }; save(n); setTimeout(() => A['imp-pend'](), 400); } return; }
    let c; if (md.id === 'bonita') { const r = mfBonita(wb); c = r.c; c.notas = [`Importada da "${md.n}" em ${new Date().toLocaleDateString('pt-BR')}.`, ...r.notas].join('\n\n'); c.step = 10; c.done = true; c.modo = 'jogo'; } else { c = mfModelo(wb).c; }
    c.imp.modelo = md.n; const invs = mfInvocacoes(wb, c); invs.forEach(x => save(x)); if (invs.length) c.notas += `\n\n${invs.length === 1 ? '1 invocação importada' : invs.length + ' invocações importadas'} da aba Invocações: confira na seção Invocações.`; save(c); go('ficha-' + c.id, c.id); const P = pendOf(c); toast(`Modelo identificado: ${md.n}.` + (P.length ? ` ${P.length === 1 ? 'Falta 1 decisão' : 'Faltam ' + P.length + ' decisões'}.` : ' Ficha pronta.')); if (P.length) setTimeout(() => A['imp-pend'](), 400);
  } catch (e) { console.error(e); toast('Não foi possível ler a planilha: ' + (e.message || 'arquivo inválido')); } };

/* ---------- botões ---------- */
fmExt.depois('decorate', 'wave4:decW4', function (base) { if (modOff('wave4')) return; const e = curEnt();
  if (base === 'ficha' && e && e.kind === 'char') { const a = $('.fp-acts') || $('.ed-acts, .wiz-acts, #app .page h1'); if (a && !$('[data-act="fp-cfg"]')) { const b = '<button class="btn ghost sm" data-act="fp-cfg">Configurações</button>'; if (a.tagName === 'H1') a.insertAdjacentHTML('afterend', `<div class="row wrap cfg-row">${b}</div>`); else a.insertAdjacentHTML('afterbegin', b); } }
  if (base === 'ficha' && e && e.kind === 'char' && e.imp && !$('.imp-bar')) { const n = pendOf(e).length; const pg = $('#app .page'); if (n && pg) pg.insertAdjacentHTML('afterbegin', `<p class="note imp-bar">Ficha importada da planilha: ${n === 1 ? 'falta 1 decisão' : 'faltam ' + n + ' decisões'}. <button class="btn sm" data-act="imp-pend">Resolver agora</button></p>`); }
  if (base === 'feiticeiros') { const b = $('.issan-btn'); if (b) { b.title = 'Identifica sozinho o modelo: Ficha F&M 2.5 (aba Valores), Modelo de Ficha - F&M 2.5 e Ficha F&M 2.5 Bonita. Na planilha: Arquivo › Fazer download › Microsoft Excel (.xlsx)'; } } });

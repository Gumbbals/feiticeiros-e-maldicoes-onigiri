/* v4.3: importar a planilha F&M 2.5 (Issan), importar e exportar ameaças do Grimório Tracker, gerador de ameaças */
'use strict';
const loadXLSX = () => window.XLSX ? Promise.resolve() : loadScript('lib/xlsx.full.min.js');
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/* ---------- planilha "Ficha F&M 2.5" (aba Valores) ---------- */
const ISSAN = { nome: 'AC3', origem: 'AW3', nivel: 'BO3', xp: 'BU3', espec: 'AC5', especN: 'AO5', tecnica: 'AW5', multi: 'AC7', multiN: 'AO7', jogador: 'AW7',
  attrs: { FOR: 'AB33', DES: 'AH25', CON: 'AR21', INT: 'BT33', SAB: 'BN25', PRE: 'BD21' }, pv: 'W71', pe: 'AQ71', exa: null };
const ISSAN_ROWS = { 'Astúcia': 23, 'Fortitude': 25, 'Integridade': 27, 'Reflexos': 29, 'Vontade': 31, 'Acrobacia': 35, 'Atletismo': 37, 'Direção': 39, 'Enganação': 41, 'Feitiçaria': 43, 'Furtividade': 45, 'História': 47, 'Intimidação': 51, 'Intuição': 53, 'Investigação': 55, 'Medicina': 57, 'Ocultismo': 59, 'Ofício': 61, 'Percepção': 63, 'Performance': 65, 'Persuasão': 67, 'Prestidigitação': 69, 'Sobrevivência': 71, 'Tecnologia': 73, 'Teologia': 75 };
function specFromName(s) { const n = norm(s); if (!n || n === '-') return null; return Object.keys(SPECS).find(k => norm(SPECS[k].n) === n || norm(SPECS[k].n).includes(n) || n.includes(norm(SPECS[k].n).split(' ').pop())) || null; }
function origFromName(s) { const n = norm(s); if (!n || n === '-') return null; return Object.keys(ORIGENS).find(k => norm(ORIGENS[k].n) === n) || null; }
A['file:issan'] = async files => {
  const file = files[0]; const buf = file.arrayBuffer();
  try {
    await loadXLSX(); const wb = XLSX.read(await buf);
    const ws = wb.Sheets['Valores'] || wb.Sheets[wb.SheetNames.find(n => norm(n) === 'valores')]; if (!ws) { toast('Não encontrei a aba "Valores". Use a planilha Ficha F&M 2.5 baixada em .xlsx.'); return; }
    const v = a => { const c = ws[a]; return c ? (c.w ?? c.v) : ''; }, num = a => { const x = parseFloat(String(v(a)).replace(',', '.')); return isNaN(x) ? 0 : x; };
    const c = newChar(); c.nome = String(v(ISSAN.nome)).replace(/^-$/, '') || 'Ficha importada'; c.jogador = String(v(ISSAN.jogador)).replace(/^-$/, '');
    const o = origFromName(v(ISSAN.origem)); if (o) c.origem = o; else if (String(v(ISSAN.origem)).replace(/^-$/, '')) { c.origem = 'homebrew'; c.ohb = { nome: String(v(ISSAN.origem)), bonus: '', carac: [] }; }
    const s1 = specFromName(v(ISSAN.espec)) || 'lutador', s2 = specFromName(v(ISSAN.multi));
    const n1 = Math.max(1, num(ISSAN.especN) || num(ISSAN.nivel) || 1), n2 = s2 ? num(ISSAN.multiN) : 0;
    c.niveis = [...Array(n1).fill(s1), ...Array(n2).fill(s2)].slice(0, 20); if (!c.niveis.length) c.niveis = ['lutador'];
    if (s1 === 'restringido') c.origem = 'restringido';
    c.metodo = 'rolagem'; ATTRS.forEach(([a]) => { const x = num(ISSAN.attrs[a]); c.base[a] = x || 10; }); c.bonusOrigem = {};
    c.tecnica.nome = String(v(ISSAN.tecnica)).replace(/^-$/, ''); c.xp = num(ISSAN.xp);
    Object.entries(ISSAN_ROWS).forEach(([p, r]) => { const t = norm(v('I' + r)); const lvl = /mestre|especialista/.test(t) ? 2 : /treinado/.test(t) ? 1 : 0; const outros = num('O' + r);
      if (TRS.some(x => x[0] === p)) { if (lvl) c.trs[p] = lvl; } else { if (lvl || outros) c.pericias[p] = { t: lvl, o: outros }; } });
    c.step = 10; c.done = true; c.modo = 'jogo'; c.notas = 'Importada da planilha Ficha F&M 2.5 (aba Valores). Confira atributos de origem, habilidades, aptidões e inventário: eles não ficam em células fixas da planilha.';
    save(c); toast('Ficha importada. Revise o passo Atributos e as habilidades.'); go('ficha-' + c.id, c.id);
  } catch (e) { toast('Não foi possível ler a planilha: ' + (e.message || 'arquivo inválido')); }
};

/* ---------- Grimório Tracker (medicegabriel/grimorio-fm): JSON de criaturas ---------- */
const GT_TIPO = { maldicao: 'Espírito Amaldiçoado', feiticeiro: 'Feiticeiro', nao_feiticeiro: 'Humano', restringido: 'Restrito Celeste', corpo_amaldicoado: 'Corpo Amaldiçoado' };
const GT_TAM = { minusculo: 'Minúsculo', pequeno: 'Pequeno', medio: 'Médio', grande: 'Grande', enorme: 'Enorme', colossal: 'Colossal' };
const GT_GRAU = { '4': 0, '3': 1, '2': 2, '1': 3, especial: 4 };
const GT_DIF = { iniciante: 0, intermediario: 1, experiente: 2 };
const GT_ACT = { acerto: 'acerto', tr_individual: 'tr', tr_area: 'area' };
const cap = s => String(s || '').replace(/_/g, ' ').replace(/^./, m => m.toUpperCase());
function gtToThreat(g) {
  const t = newThreat(), core = g.core || {}, at = g.attributes || {};
  t.nome = g.name || 'Ameaça importada'; t.patamar = PATAMAR[core.patamar] ? core.patamar : 'comum'; t.nd = +core.nd || 1; t.dif = GT_DIF[core.difficulty] ?? 1; t.grau = GT_GRAU[String(core.grau)] ?? 0;
  t.tipo = GT_TIPO[(core.origin || {}).type] || 'Outro'; t.tam = GT_TAM[core.size] || 'Médio';
  t.attrs = { FOR: +at.forca || 10, DES: +at.destreza || 10, CON: +at.constituicao || 10, INT: +at.inteligencia || 10, SAB: +at.sabedoria || 10, PRE: +at.presenca || 10 };
  const ap = g.aptidoes || {}; t.apt = { EA: +ap.au || 0, CL: +ap.cl || 0, BAR: +ap.bar || 0, DOM: +ap.dom || 0, ER: +ap.er || 0 };
  t.pericias = (g.skills || []).map(s => ({ n: s.name, dom: !!s.mastered }));
  const df = g.defenses || {}, lst = a => (a || []).map(x => cap(x.tipo) + (x.nivel ? ` (${x.nivel})` : '')).join(', ');
  t.res = lst(df.resistencias); t.imu = [lst(df.imunidades), (df.condicoesImunes || []).map(cap).join(', ')].filter(Boolean).join('; '); t.vul = lst(df.vulnerabilidades);
  t.acoes = ((g.actions || {}).list || []).map(a => { const cd0 = (a.conditions || [])[0]; return { nome: a.name || 'Ação', tipo: GT_ACT[a.attackType] || 'aux', cond: cd0 && cd0.level ? cap(cd0.level === 'fraca' ? 'Fraca' : cd0.level === 'media' ? 'Média' : cd0.level) : '', qual: (a.conditions || []).map(x => cap(x.name)).join(', '), alcance: [a.range, a.area].filter(Boolean).join(', '), tdano: cap((a.damage || {}).type), dano: (a.damage || {}).roll || '', pe: +a.cost || 0, desc: a.description || '' }; });
  (g.features || []).forEach(f => (/^dote/.test(f.category) ? t.dotes : t.carac).push({ n: f.name, t: f.description || '', src: 'Grimório Tracker' }));
  t.conceito = g.narratorNotes || ''; if (g.portraitUrl && /^(data:image|https:)/.test(g.portraitUrl)) t.img = g.portraitUrl; t.modo = 'jogo'; return t;
}
function threatToGt(t) {
  const k = calcThreat(t), inv = o => Object.fromEntries(Object.entries(o).map(([a, b]) => [b, a]));
  return { id: t.id, name: t.nome, createdAt: new Date(t.created || Date.now()).toISOString(), updatedAt: new Date(t.updated || Date.now()).toISOString(), portraitUrl: t.img || null,
    core: { grau: inv(GT_GRAU)[t.grau] || '4', nd: k.nd, patamar: t.patamar, difficulty: inv(GT_DIF)[t.dif] || 'intermediario', origin: { type: inv(GT_TIPO)[t.tipo] || 'maldicao' }, size: inv(GT_TAM)[t.tam] || 'medio', bonusTreinamento: k.bt },
    attributes: { forca: t.attrs.FOR, destreza: t.attrs.DES, constituicao: t.attrs.CON, inteligencia: t.attrs.INT, sabedoria: t.attrs.SAB, presenca: t.attrs.PRE },
    aptidoes: { au: t.apt.EA, cl: t.apt.CL, bar: t.apt.BAR, dom: t.apt.DOM, er: t.apt.ER },
    stats: { hpMax: k.pv.total, peMax: k.pe, defesa: k.def.total, atencao: k.aten.total, iniciativa: k.ini.total, deslocamento: k.desl, rdGeral: k.rd, guardaInabavalMax: k.guarda, resistenciaParcialMax: k.parcial, resistenciaTotalMax: k.total },
    saves: { astucia: k.tr['Astúcia'].total, fortitude: k.tr['Fortitude'].total, reflexos: k.tr['Reflexos'].total, vontade: k.tr['Vontade'].total },
    skills: t.pericias.map(p => ({ name: p.n, mastered: !!p.dom })),
    actions: { total: { comum: k.ac[0], rapida: k.ac[1], bonus: 1, movimento: 1, reacao: 1 }, list: t.acoes.map((a, i) => ({ id: 'act-' + (i + 1), name: a.nome, type: 'comum', cost: +a.pe || 0, attackType: inv(GT_ACT)[a.tipo] || 'acerto', toHit: k.acerto.total, cd: k.cd.total, damage: { roll: a.dano || k.dn.dado, type: norm(a.tdano) }, range: a.alcance, conditions: a.qual ? a.qual.split(/,\s*/).map(n => ({ name: norm(n), level: norm(a.cond) })) : [], description: a.desc })) },
    features: [...t.carac.map((c, i) => ({ id: 'feat-' + (i + 1), category: 'geral', name: c.n, description: c.t, trigger: 'passiva' })), ...t.dotes.map((c, i) => ({ id: 'dote-' + (i + 1), category: 'dote_geral', name: c.n, description: c.t, trigger: 'passiva' }))],
    narratorNotes: t.conceito || '' };
}
A['file:gt'] = async files => { const tx = files[0].text(); try { const o = JSON.parse(await tx); const arr = Array.isArray(o) ? o : o.creatures; if (!Array.isArray(arr)) throw new Error('sem criaturas'); let q = 0, last; arr.forEach(g => { if (!g || !g.core) return; const t = gtToThreat(g); save(t); q++; last = t; }); toast(q ? `${q} ameaça(s) importada(s) do Grimório Tracker` : 'O arquivo não tem criaturas do Grimório Tracker'); if (q === 1) go('ameaca-' + last.id, last.id); else render(); } catch (e) { toast('Arquivo inválido. Use o JSON exportado pelo Grimório Tracker.'); } };
A['gt-export'] = el => { const t = ent(el.dataset.id || S.cur); download((t.nome || 'ameaca').replace(/[^\w\-À-ú ]/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '.grimorio.json', JSON.stringify({ version: '2.0', exportedAt: new Date().toISOString(), system: 'Feiticeiros & Maldições 2.5', count: 1, creatures: [threatToGt(t)], folders: [] }, null, 2)); };

/* ---------- gerador de ameaças pelas tabelas do Grimório ---------- */
const GEN_NOMES = { 'Espírito Amaldiçoado': [['Maldição', 'Espírito', 'Aparição', 'Sombra'], ['do Medo de Altura', 'da Estação Abandonada', 'do Hospital Fechado', 'da Escola à Noite', 'do Rio Sem Ponte', 'do Elevador Parado', 'da Floresta Silenciosa', 'do Túnel Alagado', 'das Correntes', 'do Espelho Quebrado']], 'Feiticeiro': [['Feiticeiro', 'Usuário de Maldições', 'Mercenário Jujutsu', 'Exilado'], ['da Lâmina Partida', 'do Clã Esquecido', 'das Mil Agulhas', 'do Fio Vermelho', 'da Voz Rachada', 'do Olho Fechado']], 'Restrito Celeste': [['Caçador', 'Assassino', 'Lutador'], ['sem Energia', 'da Corrente Pesada', 'do Punho Liso', 'das Sombras']], 'Corpo Amaldiçoado': [['Corpo Amaldiçoado', 'Marionete', 'Boneco'], ['de Pano', 'de Porcelana', 'de Ferro Velho', 'de Retalhos']] };
const rnd = a => a[Math.floor(Math.random() * a.length)];
A['th-gen'] = () => modal(`<h3>Gerar ameaça</h3><p class="muted">O site sorteia atributos, ações, perícias e características dentro dos limites das tabelas do Grimório. Revise e ajuste depois.</p><form data-form="th-gen" class="stack">
  <div class="grid3"><label class="fld"><span>Patamar</span><select name="pat">${Object.entries(PATAMAR).map(([k, p]) => `<option value="${k}" ${k === 'comum' ? 'selected' : ''}>${p[0]}</option>`).join('')}</select></label>
  <label class="fld"><span>ND</span><input name="nd" type="number" min="1" max="32" value="5"></label>
  <label class="fld"><span>Dificuldade</span><select name="dif"><option value="0">Iniciante</option><option value="1" selected>Intermediário</option><option value="2">Experiente</option></select></label></div>
  <label class="fld"><span>Tipo</span><select name="tipo">${Object.keys(GEN_NOMES).map(x => `<option>${x}</option>`).join('')}</select></label><button class="btn">Gerar</button></form>`);
A['form:th-gen'] = (f, d) => {
  const t = newThreat(); t.patamar = d.get('pat'); const [lo, hi] = ndRange(t.patamar); t.nd = clamp(+d.get('nd') || 1, lo, hi); t.dif = +d.get('dif'); t.tipo = d.get('tipo');
  const N = GEN_NOMES[t.tipo]; t.nome = rnd(N[0]) + ' ' + rnd(N[1]); t.grau = t.nd <= 4 ? 0 : t.nd <= 8 ? 1 : t.nd <= 13 ? 2 : t.nd <= 18 ? 3 : 4;
  t.attrTec = t.tipo === 'Restrito Celeste' ? rnd(['FOR', 'DES']) : rnd(['INT', 'SAB', 'PRE']);
  let k = calcThreat(t); const order = [t.attrTec, ...(t.tipo === 'Restrito Celeste' ? ['CON', 'DES', 'FOR'] : ['CON', 'DES', 'FOR']).filter(a => a !== t.attrTec), 'SAB', 'INT', 'PRE'].filter((a, i, s) => s.indexOf(a) === i);
  let pts = k.pts || 0; const lim = k.limite, w = [0.34, 0.24, 0.18, 0.1, 0.08, 0.06];
  order.forEach((a, i) => { const add = Math.min(lim - 10, Math.round((k.pts || 0) * w[i]), pts); t.attrs[a] = 10 + Math.max(0, add); pts -= Math.max(0, add); });
  for (let i = 0; pts > 0 && i < 60; i++) { const a = order[i % order.length]; if (t.attrs[a] < lim) { t.attrs[a]++; pts--; } }
  k = calcThreat(t);
  const per = ['Percepção', 'Atletismo', 'Furtividade', 'Intimidação', 'Feitiçaria', 'Acrobacia', 'Intuição'].sort(() => Math.random() - .5); t.pericias = per.slice(0, Math.max(0, k.maxPer)).map((n, i) => ({ n, dom: i === 0 }));
  const fis = t.tipo === 'Espírito Amaldiçoado' ? ['Garras', 'Mordida', 'Investida'] : t.tipo === 'Corpo Amaldiçoado' ? ['Soco Pesado', 'Pancada'] : ['Golpe', 'Corte', 'Disparo'];
  const conds = [['Fraca', 'Abalado'], ['Fraca', 'Desprevenido'], ['Média', 'Envenenado'], ['Média', 'Lento'], ['Forte', 'Imóvel'], ['Forte', 'Cego']];
  t.acoes = [{ nome: rnd(fis), tipo: 'acerto', cond: '', qual: '', alcance: 'corpo a corpo', tdano: t.tipo === 'Espírito Amaldiçoado' ? 'Cortante' : 'Impacto', dano: '', pe: 0, desc: '' }];
  const c1 = rnd(conds); t.acoes.push({ nome: rnd(['Grito Amaldiçoado', 'Onda de Energia', 'Toque Sombrio', 'Rajada']), tipo: rnd(['tr', 'area']), cond: c1[0], qual: c1[1], alcance: '9 m', tdano: rnd(['Energético', 'Psíquico', 'Necrótico']), dano: '', pe: 0, desc: '' });
  if (k.ac[0] > 2) t.acoes.push({ nome: 'Ataque Extra', tipo: 'acerto', cond: '', qual: '', alcance: 'corpo a corpo', tdano: 'Impacto', dano: '', pe: 0, desc: '' });
  const pool = cat('gm_carac').filter(e => e.g === 'CARACTERÍSTICAS GERAIS').sort(() => Math.random() - .5); t.carac = pool.slice(0, k.simple ? 1 : 2).map(e => ({ n: tc(e.n), t: e.t, src: fonte(e) }));
  if (!k.simple && k.dotes) t.dotes = cat('gm_carac').filter(e => e.g === 'DOTES GERAIS').sort(() => Math.random() - .5).slice(0, k.dotes).map(e => ({ n: tc(e.n), t: e.t, src: fonte(e) }));
  t.conceito = `Gerada automaticamente: ${PATAMAR[t.patamar][0]}, ND ${t.nd}. Ajuste o conceito e a estratégia.`; t.modo = 'jogo';
  save(t); closeModal(); toast('Ameaça gerada. Revise os textos das ações.'); go('ameaca-' + t.id, t.id);
};

/* ---------- filtro nanquim no editor de imagem ---------- */
function inkify(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const l = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; const v = l < 70 ? 18 : l < 140 ? 60 : l < 200 ? 200 : 236; p[i] = v * (v > 150 ? 0.92 : 1.05); p[i + 1] = v * 0.9; p[i + 2] = v * 0.88; }
  x.putImageData(d, 0, 0); return ieLoad(c.toDataURL('image/png')); }
A['ie-ink'] = async () => { if (!IE.img) return; if (!IE.orig) IE.orig = IE.img; IE.ink = !IE.ink; IE.img = IE.ink ? await inkify(IE.orig) : IE.orig; iePaint(); const b = $('[data-act="ie-ink"]'); if (b) { b.classList.toggle('on', IE.ink); b.textContent = IE.ink ? 'Tirar filtro nanquim' : 'Filtro nanquim'; } };
const _ieOpen = ieOpen; ieOpen = function (e) { IE.ink = false; IE.orig = null; _ieOpen(e); const r = $('.ie-tools .row'); if (r) r.insertAdjacentHTML('beforeend', '<button class="btn ghost sm" data-act="ie-ink">Filtro nanquim</button>'); };
const _ieSrc = A['file:ie-src']; A['file:ie-src'] = f => { IE.ink = false; IE.orig = null; return _ieSrc(f); };

/* ---------- botões nas páginas ---------- */
fmExt.depois('decorate', 'imports:dec43', function (base) { const row = $('#app .page .row.wrap');
  if (base === 'feiticeiros' && row && !$('.issan-btn')) row.insertAdjacentHTML('beforeend', '<label class="btn ghost issan-btn" title="Arquivo › Fazer download › Microsoft Excel (.xlsx) na planilha Ficha F&M 2.5">Importar planilha (.xlsx)<input type="file" accept=".xlsx,.xls,.ods" data-file="issan" hidden></label>');
  if (base === 'grimorio' && row && !$('.gt-btn')) row.insertAdjacentHTML('beforeend', '<button class="btn ghost gt-gen" data-act="th-gen">Gerar ameaça</button><label class="btn ghost gt-btn">Importar do Grimório Tracker<input type="file" accept=".json,application/json" data-file="gt" hidden></label>');
  const e = curEnt(); if (base === 'ameaca' && e && e.kind === 'threat' && row && !$('.gt-exp')) row.insertAdjacentHTML('beforeend', `<button class="btn ghost sm gt-exp" data-act="gt-export" data-id="${e.id}">Exportar para o Grimório Tracker</button>`); });

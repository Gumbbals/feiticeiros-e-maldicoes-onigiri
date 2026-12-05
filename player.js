/* Santuário — Feiticeiros: Despertar (criação passo a passo) e ficha em jogo */
'use strict';
function newChar() {
  return { id: uid(), kind: 'char', nome: '', jogador: '', avatar: '', aspectos: { tracos: '', ideais: '', ligacoes: '', complicacoes: '', dominio: '' }, metodo: 'fixos', base: { FOR: 10, DES: 10, CON: 10, INT: 10, SAB: 10, PRE: 10 }, bonusOrigem: {}, incr: {}, origem: 'inato', cla: '', tipoMaldicao: '', niveis: ['lutador'], pvModo: 'max', attrTec: 'INT', attrEsp: 'FOR', pericias: {}, oficio: '', trs: {}, apt: { AU: 0, CL: 0, BAR: 0, DOM: 0, ER: 0 }, habs: [], talentos: [], aptidoes: [], tecnica: { nome: '', func: '' }, feiticos: [], ataques: [], inv: [], votos: [], bonus: { def: 0, pv: 0, pe: 0, desl: 0, ini: 0, aten: 0 }, rec: { pv: null, pvt: 0, pe: null, exa: 0 }, conds: [], dedos: 0, hospedeiro: false, notas: '', docs: [], step: 0, done: false, modo: 'edicao' };
}
function calcChar(c) {
  const n = c.niveis.length, half = Math.floor(n / 2), bt = 2 + Math.floor((n - 1) / 4);
  const A = {}, M = {};
  ATTRS.forEach(([k]) => { A[k] = (+c.base[k] || 0) + (+c.bonusOrigem[k] || 0) + (+c.incr[k] || 0); M[k] = mod(A[k]); });
  const s0 = SPECS[c.niveis[0]]; const stamina = c.niveis.every(s => SPECS[s].stamina);
  const pvParts = [[s0.n + ' no 1° nível', s0.pv1, 'LR p.20']];
  const byS = {}; c.niveis.slice(1).forEach(s => byS[s] = (byS[s] || 0) + 1);
  Object.entries(byS).forEach(([s, q]) => pvParts.push([`${q} ${q > 1 ? 'níveis' : 'nível'} de ${SPECS[s].n} (${c.pvModo === 'max' ? 'máximo do d' + SPECS[s].die : 'valor fixo ' + SPECS[s].fix})`, q * (c.pvModo === 'max' ? SPECS[s].die : SPECS[s].fix), 'LR p.' + SPECS[s].p]));
  pvParts.push([`Constituição ${sig(M.CON)} × ${n} níveis`, M.CON * n, 'LR p.20'], ['Outros bônus', +c.bonus.pv || 0]);
  const pv = der(pvParts);
  const peParts = []; const byP = {}; c.niveis.forEach(s => byP[s] = (byP[s] || 0) + 1);
  Object.entries(byP).forEach(([s, q]) => peParts.push([`${q} × ${SPECS[s].pe} de ${SPECS[s].n}`, q * SPECS[s].pe, 'LR p.' + SPECS[s].p]));
  /* p.44: o mod. só soma se o 1° nível for Técnica/Controlador/Suporte; a leitura da p.46 (qualquer nível) fica como decisão do Narrador (c.peModMulti) */
  if (SPECS[c.niveis[0]].peMod || (c.peModMulti && c.niveis.some(s => SPECS[s].peMod))) peParts.push([`${ATTR_NAME[c.attrTec]} (uma vez)`, M[c.attrTec], SPECS[c.niveis[0]].peMod ? 'LR p.21 e p.44' : 'LR p.46 (decisão do Narrador)']);
  if (c.origem === 'maldicao') peParts.push(['Maldição: metade do nível', half, 'Origem de Maldição']);
  if (c.hospedeiro && c.aptidoes.some(a => /energia profunda/i.test(a.n))) peParts.push(['Energia Profunda: dedos', +c.dedos || 0, 'Origem de Maldição']);
  peParts.push(['Outros bônus', +c.bonus.pe || 0]);
  const pe = der(peParts);
  const def = der([['Base', 10, 'base'], ['Destreza', M.DES], ['Metade do nível', half, 'LR p.19'], ['Outros bônus', +c.bonus.def || 0]]);
  const desl = der([['Base', 9, 'base'], ['Físico Abençoado', c.origem === 'restringido' ? 3 : 0, 'LR p.33'], ['Outros bônus', +c.bonus.desl || 0]]);
  const ini = der([['Destreza', M.DES, 'LR p.20'], ['Outros bônus', +c.bonus.ini || 0]]);
  const prof = t => t === 2 ? Math.floor(bt * 1.5) : t === 1 ? bt : 0;
  const per = {}; PERICIAS.forEach(([p, a]) => { const st = c.pericias[p] || {}; per[p] = der([[ATTR_NAME[a], M[a], 'LR p.278'], ['Metade do nível', half], [st.t === 2 ? 'Mestre (1,5 × BT)' : 'Treinado (BT)', prof(st.t || 0), 'LR p.278'], ['Outros bônus', +st.o || 0]]); });
  const tr = {}; TRS.forEach(([p, a]) => { const t = c.trs[p] || 0; tr[p] = der([[ATTR_NAME[a], M[a], 'LR p.280'], ['Metade do nível', half], [t === 2 ? 'Mestre (1,5 × BT)' : 'Treinado (BT)', prof(t), 'LR p.278']]); });
  const aten = der([['Base', 10, 'base'], ['Percepção', per['Percepção'].total, 'LR p.19'], ['Outros bônus', +c.bonus.aten || 0]]);
  const cd = k => der([['Base', 10, 'base'], ['Metade do nível', half], [ATTR_NAME[k], M[k]], ['Bônus de Treinamento', bt, 'LR p.280']]);
  const atk = k => der([[ATTR_NAME[k], M[k]], ['Metade do nível', half], ['Bônus de Treinamento', bt, 'LR p.279']]);
  /* p.45 só vai até o N18 ("embora não seja uma regra"): no N19–20 o grau é decisão do Narrador (c.grauN), padrão 1° Grau */
  const grauNarr = n >= 19, grau = n <= 4 ? '4° Grau' : n <= 7 ? '3° Grau' : n <= 13 ? '2° Grau' : n <= 18 ? '1° Grau' : (GRAUS.includes(c.grauN) ? c.grauN : '1° Grau');
  return { n, half, bt, A, M, pv, pe, def, desl, ini, per, tr, aten, cdTec: cd(c.attrTec), cdEsp: cd(c.attrEsp), atkTec: atk(c.attrTec), atk, stamina, grau, grauNarr, peName: stamina ? 'Estamina' : 'PE' };
}
function charWarnings(c, k) {
  const w = []; const B = c.base, vals = ATTRS.map(([a]) => +B[a] || 0);
  if (c.metodo === 'fixos' && [...vals].sort((a, b) => a - b).join() !== '8,10,12,13,14,15') w.push(['aviso', 'Valores fixos: distribua exatamente 15, 14, 13, 12, 10 e 8 (LR p.18).']);
  if (c.metodo === 'compra') { const cost = vals.reduce((s, v) => s + (COMPRA[v] ?? 99), 0); if (vals.some(v => v < 8 || v > 15)) w.push(['bloqueio', 'Compra por pontos: cada atributo fica entre 8 e 15 (LR p.18).']); else if (cost > 17) w.push(['bloqueio', `Compra por pontos: você gastou ${cost} de 17 pontos.`]); else if (cost < 17) w.push(['info', `Compra por pontos: sobram ${17 - cost} pontos.`]); }
  const bo = ATTRS.map(([a]) => +c.bonusOrigem[a] || 0), sum = bo.reduce((a, b) => a + b, 0), tp = ORIGENS[c.origem].bonus;
  if (tp === 'p21' && [...bo].sort().join() !== '0,0,0,0,1,2') w.push(['aviso', `${ORIGENS[c.origem].n}: aumente um atributo em 2 e outro em 1.`]);
  if (tp === 'p4' && (sum !== 4 || Math.max(...bo) > 3)) w.push(['aviso', `${ORIGENS[c.origem].n}: distribua 4 pontos, no máximo 3 no mesmo atributo.`]);
  if (tp === 'restr' && (bo[0] < 1 || bo[1] < 1 || bo[2] < 1 || sum !== 5 || bo[3] + bo[4] + bo[5] > 0)) w.push(['aviso', 'Restringido: Força, Destreza e Constituição +1 e mais 2 pontos entre os atributos físicos (LR p.33).']);
  if (tp === 'livre' && !c.cla) w.push(['aviso', 'Herdado: escolha o clã e aplique os bônus dele.']);
  if (tp === 'p2' && (sum !== 2 || Math.min(...bo) < 0)) w.push(['aviso', `${ORIGENS[c.origem].n}: distribua 2 pontos entre os atributos (LR p.39).`]);
  /* limite de atributo: 20 (p.277); Restringido 30 em FOR/DES/CON (p.33); Derivado +1 a cada 4 níveis no atributo escolhido (p.32) */
  const derExtra = c.origem === 'derivado' ? Math.floor(k.n / 4) : 0; let derUso = 0;
  ATTRS.forEach(([a, n]) => { const lim = attrLimite(c, k, a); if (k.A[a] > lim) w.push(['info', `${n} ${k.A[a]} passa do limite de ${lim}${lim === 30 ? ' do Ápice Corporal Humano (LR p.33)' : derExtra ? ' do Desenvolvimento Inesperado (LR p.32)' : ' (LR p.277)'}. Confirme a habilidade que permite isso.`]); if (derExtra) derUso += Math.max(0, k.A[a] - 20); });
  if (derExtra && derUso > derExtra && ATTRS.every(([a]) => k.A[a] <= attrLimite(c, k, a))) w.push(['info', `Desenvolvimento Inesperado: o limite sobe 1 por ponto, ${derExtra} no total até aqui; os atributos acima de 20 somam ${derUso} (LR p.32).`]);
  const rs = c.niveis.includes('restringido');
  if (rs !== (c.origem === 'restringido')) w.push(['bloqueio', 'A especialização Restringido é exclusiva da origem Restringido, e vice-versa (LR p.33 e p.114).']);
  if (rs && new Set(c.niveis).size > 1) w.push(['bloqueio', 'Restringidos não fazem Multiclasse (LR p.114).']);
  if (c.origem === 'semtecnica' && c.niveis.includes('tecnica')) w.push(['bloqueio', 'Sem Técnica não pode ser Especialista em Técnica (LR p.37).']);
  if (c.origem === 'semtecnica' && c.feiticos.length) w.push(['aviso', 'Sem Técnica não tem acesso a Feitiços (LR p.37).']);
  if (c.origem === 'mutante' && new Set(c.niveis).size > 1) w.push(['bloqueio', 'Corpo Amaldiçoado Mutante não faz Multiclasse com nenhum núcleo (LR p.41).']);
  [...new Set(c.niveis.slice(1))].filter(s => s !== c.niveis[0]).forEach(s => w.push(['conf', `Multiclasse em ${SPECS[s].n}: requisito ${SPECS[s].multi}.`]));
  const pa = attrPontos(c, k), esperaAttr = pa.total, temAttr = ATTRS.reduce((s, [a]) => s + (+c.incr[a] || 0), 0);
  if (temAttr < esperaAttr) w.push(['info', `Você tem ${esperaAttr - temAttr} ponto(s) de atributo de nível para distribuir (${pa.txt}).`]);
  if (temAttr > esperaAttr) w.push(['aviso', `Há ${temAttr - esperaAttr} ponto(s) de atributo de nível a mais do que o nível permite (${pa.txt}).`]);
  const picks = c.habs.length + c.talentos.length;
  if (k.n > 1 && picks < k.n - 1) w.push(['info', `Cada nível acima do 1° dá uma habilidade de especialização ou um talento. Registrados: ${picks}; níveis subidos: ${k.n - 1}.`]);
  if (!rs && k.n > 1 && c.aptidoes.length < k.n - 1) w.push(['info', `Cada nível acima do 1° dá uma aptidão amaldiçoada. Registradas: ${c.aptidoes.length}; níveis subidos: ${k.n - 1}.`]);
  f1Avisos(c, k).forEach(x => w.push(x));
  if (!c.nome) w.push(['info', 'A ficha ainda não tem nome.']);
  return w;
}
/* ---------- F1: limites, pontos, Feitiços, aptidões e decisões do Narrador ---------- */
function attrLimite(c, k, a) { if (c.origem === 'restringido' && ['FOR', 'DES', 'CON'].includes(a)) return 30; return 20 + (c.origem === 'derivado' ? Math.floor(k.n / 4) : 0); }
function attrPontos(c, k) { const n = k.n, t = [['2 a cada 4 níveis, LR p.46', 2 * Math.floor(n / 4)]];
  if (c.origem === 'derivado') t.push(['+1 a cada 4 níveis do Desenvolvimento Inesperado, LR p.32', Math.floor(n / 4)]);
  if (c.origem === 'restringido') t.push(['+2 a cada 6 níveis em Força, Destreza ou Constituição do Ápice Corporal Humano, LR p.33', 2 * Math.floor(n / 6)]);
  if (+((c.treinos || {}).fisico) >= 2 && n >= 4) t.push(['+2 em atributos físicos do Treino de Potencial Físico, LR p.346', 2]);
  const u = t.filter(x => x[1]); return { total: u.reduce((s, x) => s + x[1], 0), txt: (u.length ? u : t).map(x => x[0]).join('; ') }; }
const FEIT_CUSTO = [0, 2, 5, 8, 12, 20]; /* LR p.199 */
const feitNv = f => (f.nivel === '' || f.nivel == null || isNaN(f.nivel)) ? null : +f.nivel;
function feitAcesso(c, k) { const n = k.n; if (typeof specLv === 'function' && specLv(c, 'tecnica') >= 4) return n >= 15 ? 5 : n >= 11 ? 4 : n >= 7 ? 3 : 2; return n >= 17 ? 5 : n >= 13 ? 4 : n >= 9 ? 3 : n >= 5 ? 2 : 1; }
function feitCota(c, k) { if (c.origem === 'semtecnica' || c.origem === 'restringido') return 0; const n = k.n; let q = 2;
  for (let L = 2; L <= n; L++) if (L % 2 === 0 || c.niveis[L - 1] === 'tecnica') q++;
  if (n >= 10) q++; if (n >= 20) q++; if (c.origem === 'inato') q++;
  if (c.origem === 'herdado' && c.cla === 'Clã Gojo') q += 1 + [5, 10, 15, 20].filter(x => n >= x).length; return q; }
const feitCusto = (c, f) => { const v = +f.pe || 0; return f.marca && c.origem === 'inato' && v > 0 ? Math.max(1, v - 1) : v; };
function f1Avisos(c, k) { const w = [], rs = c.origem === 'restringido';
  if (!SPECS[c.niveis[0]].peMod && c.niveis.some(s => SPECS[s].peMod)) w.push(['conf', `Energia na Multiclasse: o modificador de ${ATTR_NAME[c.attrTec]} só soma se o 1° nível for Técnica, Controlador ou Suporte (LR p.44); a p.46 permite somar em qualquer caso. Decisão do Narrador: ${c.peModMulti ? 'somando' : 'sem somar'} (mude em Configurações).`]);
  if (k.grauNarr) w.push(['conf', `Grau no nível ${k.n}: a referência do livro vai até o nível 18 (LR p.45). O grau é decisão do Narrador: ${k.grau}${c.grauN ? '' : ' por padrão'} (mude em Configurações).`]);
  if (typeof specLv === 'function' && specLv(c, 'lutador') >= 4 && specLv(c, 'combate') >= 4) w.push(['conf', 'Implemento Marcial de Lutador e de Especialista em Combate: a ficha usa só o maior bônus, sem somar os dois. Decisão do Narrador (LR p.51 e p.65).']);
  /* Feitiços (LR p.199, p.27, p.30, p.79) */
  const F = (c.feiticos || []).filter(f => feitNv(f) != null), ac = feitAcesso(c, k), cota = feitCota(c, k);
  if (!rs && c.origem !== 'semtecnica') {
    F.forEach(f => { const nv = feitNv(f), pe = +f.pe || 0;
      if (nv > ac) w.push(['aviso', `Feitiço "${f.nome}" é de Nível ${nv}, mas no nível de personagem ${k.n} o acesso vai até o Nível ${ac} (LR p.199${ac !== (k.n >= 17 ? 5 : k.n >= 13 ? 4 : k.n >= 9 ? 3 : k.n >= 5 ? 2 : 1) ? ' e Adiantar a Evolução, p.79' : ''}).`]);
      if (nv <= 5 && pe < FEIT_CUSTO[nv]) w.push(['conf', `Feitiço "${f.nome}": ${pe} PE é menos que o custo do Nível ${nv} (${FEIT_CUSTO[nv]} PE; tabela 0/2/5/8/12/20, LR p.199). Confirme a habilidade que reduz o custo.`]);
      if (nv > 0 && pe < 1) w.push(['aviso', `Feitiço "${f.nome}": todo Feitiço acima do Nível 0 custa pelo menos 1 PE (LR p.199).`]); });
    if (F.length > cota) w.push(['aviso', `Feitiços registrados: ${F.length}; a quantidade de Feitiços do nível ${k.n} é ${cota} (2 iniciais, 1 em todo nível par e mais 1 no 10 e no 20${c.niveis.includes('tecnica') ? '; Técnica: 1 em todo nível dela' : ''}${c.origem === 'inato' ? '; +1 da Marca Registrada' : ''}${c.cla === 'Clã Gojo' && c.origem === 'herdado' ? '; +Potencial Lendário' : ''}; LR p.199). Confirme com o Narrador.`]);
    else if (F.length < cota) w.push(['info', `Ainda cabem ${cota - F.length} Feitiço(s) na sua cota (LR p.199).`]); }
  const marcas = (c.feiticos || []).filter(f => f.marca);
  if (marcas.length && c.origem !== 'inato') w.push(['aviso', 'Marca Registrada é uma característica do Inato (LR p.27).']);
  else if (marcas.length > 1) w.push(['aviso', `Só um Feitiço pode ser a Marca Registrada; marcados: ${marcas.map(f => f.nome).join(', ')} (LR p.27).`]);
  /* níveis de aptidão (LR p.173) */
  if (!rs) { const esp = Math.floor(k.n / 2) + (k.n >= 10 ? 1 : 0) + (k.n >= 20 ? 1 : 0), tem = AU_KEYS.reduce((s, a) => s + (+(c.apt || {})[a] || 0), 0);
    if (tem > esp) w.push(['conf', `Níveis de aptidão: ${tem} distribuídos, mas o nível ${k.n} dá ${esp} (1 em todo nível par e mais 1 no 10 e no 20, LR p.173). Confirme a origem, o treino ou a habilidade que dá o restante.`]);
    else if (tem < esp) w.push(['info', `Você tem ${esp - tem} nível(is) de aptidão para distribuir (LR p.173).`]);
    const ef = k.aptEf || c.apt || {}; AU_KEYS.filter(a => (+ef[a] || 0) > 5).forEach(a => w.push(['aviso', `${AU_NOME[a]} ${ef[a]}: os níveis de aptidão vão até o máximo 5 (LR p.173).`])); }
  /* requisitos dos treinos (LR p.338–346) */
  if (typeof TREINOS === 'object') { const kx = { ...k, apt: k.aptEf || c.apt || {} }; Object.entries(TREINOS).forEach(([id, L]) => { const e = +((c.treinos || {})[id]) || 0; L.et.slice(0, e).forEach(([req, , , fn], i) => { if (fn && !fn(kx)) w.push(['aviso', `Treino de ${L.n}, ${i + 1}ª etapa: requisito ${req} não atendido; o benefício fica pendente (LR p.${L.p}).`]); }); }); }
  /* Corpo Amaldiçoado Mutante: núcleos são realocação dos mesmos valores (LR p.40) */
  if (c.origem === 'mutante' && Array.isArray(c.nucleos)) { const P = c.nucleoPri || 0, vals = b => ATTRS.map(([a]) => +(b || {})[a] || 0).sort((x, y) => x - y).join(); const ref = vals(P === (c.nucleoAt || 0) ? c.base : c.nucleos[P].base);
    c.nucleos.forEach((x, i) => { const b = i === (c.nucleoAt || 0) ? c.base : x.base; if (vals(b) !== ref) w.push(['aviso', `${x.nome || 'Núcleo ' + (i + 1)}: os atributos do núcleo têm de ser os mesmos valores do núcleo primário, só realocados (LR p.40).`]); }); }
  return w; }
const AU_KEYS = ['AU', 'CL', 'BAR', 'DOM', 'ER'], AU_NOME = { AU: 'Aura', CL: 'Controle e Leitura', BAR: 'Barreira', DOM: 'Domínio', ER: 'Energia Reversa' };
const WSTEPS = [['Conceito', 'conceito'], ['Atributos', 'atributos'], ['Origem', 'origem'], ['Especialização', 'espec'], ['Perícias', 'pericias'], ['Habilidades', 'habs'], ['Técnica', 'tecnica'], ['Equipamento', 'equip'], ['Votos', 'votos'], ['Documentos', 'docsstep'], ['Revisão', 'revisao']];
function originText(c) {
  const o = ORIGENS[c.origem]; if (o.extra) return S.cat.filter(e => e.c === 'x_maldicao_tipo');
  const i = S.cat.findIndex(e => e.c === 'origem' && e.n === o.cat); const out = [];
  if (i >= 0) { out.push(S.cat[i]); if (S.cat[i + 1] && /CARACTER/.test(S.cat[i + 1].n)) out.push(S.cat[i + 1]); }
  if (c.origem === 'herdado' && c.cla) { const j = S.cat.findIndex(e => e.c === 'origem' && e.n === c.cla.toUpperCase()); if (j >= 0) out.push(S.cat[j], S.cat[j + 1]); }
  return out.filter(Boolean);
}
let ruleBox = (es, open) => es.map(e => `<details class="rule" ${open ? 'open' : ''}><summary>${esc(tc(e.n))} <span class="src">${esc(fonte(e))}</span></summary>${tabHtml(e)}<p>${esc(e.t)}</p></details>`).join('');
const warnHtml = w => w.length ? `<ul class="warns">${w.map(x => `<li class="w-${x[0]}"><b>${{ bloqueio: 'Erro de regra', aviso: 'Aviso', conf: 'Confirmar com o Narrador', info: 'Pendência' }[x[0]]}</b> ${esc(x[1])}</li>`).join('')}</ul>` : '<p class="ok">Nenhuma pendência de regra.</p>';
function refList(c, path, title, cats, filter, emptyMsg) {
  const arr = getPath(c, path) || [];
  return `<section class="blk"><header class="blk-h"><h3>${title}</h3><button class="btn sm" data-act="ch-pick" data-path="${path}" data-cats="${cats.join(',')}" data-title="${esc(title)}" ${filter ? `data-filter="${filter}"` : ''}>Adicionar</button></header>
  ${arr.length ? arr.map((h, i) => `<details class="rule"><summary>${esc(h.n)} <span class="src">${esc(h.src || '')}</span>${docBtn(c, h.n)}</summary>
    ${h.hb ? `<div class="grid2">${field('Nome', `${path}.${i}.n`, h.n, { rr: 1 })}${field('Fonte', `${path}.${i}.src`, h.src)}</div>${field('Texto', `${path}.${i}.t`, h.t, { area: 4 })}` : `<p>${esc(h.t)}</p>`}
    <button class="btn ghost sm" data-act="li-del" data-path="${path}" data-i="${i}">Remover</button></details>`).join('') : `<p class="muted">${emptyMsg || 'Nada registrado ainda.'}</p>`}</section>`;
}
A['ch-pick'] = el => { const c = curEnt(); const path = el.dataset.path; const fk = el.dataset.filter; pick({ title: el.dataset.title, cats: el.dataset.cats.split(','), filter: fk ? e => new RegExp(fk, 'i').test(e.g + ' ' + e.n) : null, on: h => { if (!getPath(c, path)) setPath(c, path, []); getPath(c, path).push(h); save(c); if (!$('#modal').classList.contains('on')) render(); else S.ui.dirty = true; } }); };
const _cm = A['close-modal']; A['close-modal'] = () => { _cm(); if (S.ui.dirty) { S.ui.dirty = false; render(); } };

/* ---------- lista ---------- */
V.feiticeiros = () => {
  const L = list('char');
  return `<div class="page"><h1>Feiticeiros</h1>
  <div class="row wrap"><button class="btn" data-act="ch-new">Despertar novo feiticeiro</button><button class="btn ghost" data-act="ch-quick">Criação rápida</button><label class="btn ghost">Importar ficha<input type="file" accept=".json,application/json" data-file="import" hidden></label></div>
  ${L.length ? `<div class="cards">${L.map(c => cardSeguro(c, c => { const k = calcChar(c); return `<article class="card g${GRAUS.indexOf(k.grau)}"><a href="#ficha-${c.id}" class="card-main">${avatar(c)}<div><h3>${esc(c.nome || 'Sem nome')}</h3><p>${esc(ORIGENS[c.origem].n)} · ${esc(specLabel(c))}</p><p class="muted">Nível ${k.n} · ${k.grau}${c.done ? '' : ' · em criação'}</p></div></a>
    <div class="card-acts"><button class="btn ghost sm" data-act="ch-dup" data-id="${c.id}">Duplicar</button><button class="btn ghost sm" data-act="ent-del" data-id="${c.id}">Excluir</button></div></article>`; })).join('')}</div>`
      : `<div class="empty"><p>Nenhum feiticeiro ainda.</p><p class="muted">O Despertar leva você pelos 11 passos do Livro de Regras e calcula tudo sozinho.</p></div>`}</div>`;
};
const avaSrc = s => /^img\/chibi-/.test(s) ? s.replace('chibi-yuta', 'chibi-todo').replace('chibi-nanami2', 'chibi-nanami1').replace('img/chibi-', 'img/bust-') : s;
const avatar = c => c.avatar ? `<img class="ava" src="${safeImg(avaSrc(c.avatar))}" alt="">` : `<span class="ava ph" aria-hidden="true">${esc((c.nome || '呪').trim().charAt(0).toUpperCase())}</span>`;
const specLabel = c => { const m = {}; c.niveis.forEach(s => m[s] = (m[s] || 0) + 1); return Object.entries(m).map(([s, q]) => SPECS[s].n + (Object.keys(m).length > 1 ? ' ' + q : '')).join(' / '); };
A['ch-new'] = () => { const c = newChar(); save(c); go('ficha-' + c.id, c.id); };
A['ch-quick'] = () => modal(`<h3>Criação rápida</h3><p class="muted">O site preenche valores fixos sugeridos para a especialização. Revise tudo depois na edição.</p><form data-form="quick" class="stack">
  <label class="fld"><span>Nome</span><input name="nome" required></label>
  <label class="fld"><span>Origem</span><select name="origem">${Object.entries(ORIGENS).map(([k, o]) => `<option value="${k}">${o.n}</option>`).join('')}</select></label>
  <label class="fld"><span>Especialização</span><select name="spec">${Object.entries(SPECS).map(([k, o]) => `<option value="${k}">${o.n}</option>`).join('')}</select></label>
  <label class="fld"><span>Nível</span><input name="nivel" type="number" min="1" max="20" value="1"></label><button class="btn">Criar ficha</button></form>`);
A['form:quick'] = (f, d) => {
  const c = newChar(); c.nome = d.get('nome'); c.origem = d.get('origem'); let sp = d.get('spec');
  if (c.origem === 'restringido') sp = 'restringido'; else if (sp === 'restringido') c.origem = 'restringido';
  if (c.origem === 'semtecnica' && sp === 'tecnica') sp = 'combate';
  c.niveis = Array(clamp(+d.get('nivel') || 1, 1, 20)).fill(sp);
  const order = { lutador: ['FOR', 'CON', 'DES', 'SAB', 'PRE', 'INT'], combate: ['DES', 'CON', 'FOR', 'SAB', 'INT', 'PRE'], tecnica: ['INT', 'CON', 'DES', 'SAB', 'PRE', 'FOR'], controlador: ['PRE', 'CON', 'DES', 'SAB', 'INT', 'FOR'], suporte: ['SAB', 'CON', 'PRE', 'DES', 'INT', 'FOR'], restringido: ['FOR', 'DES', 'CON', 'SAB', 'INT', 'PRE'] }[sp];
  [15, 14, 13, 12, 10, 8].forEach((v, i) => c.base[order[i]] = v);
  const tp = ORIGENS[c.origem].bonus; if (tp === 'p21') { c.bonusOrigem[order[0]] = 2; c.bonusOrigem[order[1]] = 1; } if (tp === 'p4') { c.bonusOrigem[order[0]] = 3; c.bonusOrigem[order[1]] = 1; } if (tp === 'restr') c.bonusOrigem = { FOR: 2, DES: 2, CON: 1 }; if (tp === 'p2') { c.bonusOrigem[order[0]] = 1; c.bonusOrigem[order[1]] = 1; }
  c.attrEsp = SPECS[sp].keys[0]; c.attrTec = SPECS[sp].peMod ? SPECS[sp].keys[0] : 'INT'; c.step = 10; save(c); closeModal(); toast('Ficha criada. Os valores são sugestões: revise cada passo.'); go('ficha-' + c.id, c.id);
};
A['ch-dup'] = el => { const c = JSON.parse(JSON.stringify(ent(el.dataset.id))); c.id = uid(); c.nome += ' (cópia)'; c.docs = (c.docs || []).filter(d => d.tipo !== 'arquivo'); save(c); render(); toast('Ficha duplicada'); };
A['ent-del'] = el => { const e = ent(el.dataset.id); modal(`<h3>Excluir ${esc(e.nome || 'esta ficha')}?</h3><p>A exclusão não pode ser desfeita.</p><div class="row"><button class="btn danger" data-act="ent-del-ok" data-id="${e.id}">Excluir</button><button class="btn ghost" data-act="close-modal">Cancelar</button></div>`); };
A['ent-del-ok'] = el => { const e = ent(el.dataset.id); (e.docs || []).forEach(d => d.tipo === 'arquivo' && idb.del(d.id).catch(e => { fmLog('player.js:161', e); })); remove(el.dataset.id); closeModal(); const back = { char: 'feiticeiros', threat: 'grimorio', summon: 'invocacoes' }[e.kind]; toast('Ficha excluída'); go(back || 'portao'); };
A['file:import'] = async files => { if (files[0].size > 15 * 1048576) { toast('Arquivo grande demais (máximo 15 MB).'); return; } files = [files[0]]; if (await armTalvezRestaura(files[0])) return; /* backup: restaura mantendo os ids (não duplica) */ try { const o = JSON.parse(await files[0].text()); const arr = Array.isArray(o) ? o : [o]; let q = 0; const KS = ['char', 'threat', 'summon', 'item', 'campaign'], novo = {}; arr.forEach(e => { if (e && e.id && KS.includes(e.kind)) novo[e.id] = uid(); }); arr.forEach(e => { if (e && KS.includes(e.kind)) { e.id = novo[e.id] || uid(); if (e.camp && novo[e.camp]) e.camp = novo[e.camp]; if (e.kind === 'campaign') { e.membros = (e.membros || []).map(x => novo[x] || x); (e.aliados || []).forEach(a => { if (a.de && novo[a.de]) a.de = novo[a.de]; }); const rk = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [novo[k] || k, v])); (e.sessoes || []).forEach(s => { s.pres = rk(s.pres); }); (e.interludios || []).forEach(it => { it.focos = rk(it.focos); }); } e.docs = (Array.isArray(e.docs) ? e.docs : []).filter(d => d && d.tipo !== 'arquivo'); delete e.share; delete e.sh; delete e.deleted; delete e.webhook; entPreenche(e); save(e); q++; } }); toast(q ? `${q} ficha(s) importada(s)` : 'O arquivo não tem fichas deste site'); render(); } catch (e) { toast('Não foi possível ler o arquivo. Ele precisa ser um JSON exportado por este site.'); } };
A['ent-export'] = el => { const e = ent(el.dataset.id || S.cur); download((e.nome || 'ficha').replace(/[^\w\-À-ú ]/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '.santuario.json', JSON.stringify({ ...e, webhook: undefined, share: undefined, sh: undefined }, null, 1)); };

/* ---------- ficha ---------- */
V.ficha = () => {
  const c = curEnt(); if (!c || c.kind !== 'char') return `<div class="page"><div class="empty"><p>Ficha não encontrada.</p><a class="btn" href="#feiticeiros">Ver feiticeiros</a></div></div>`;
  return c.modo === 'jogo' ? fichaJogo(c) : fichaEdicao(c);
};
A['ch-modo'] = el => { const c = curEnt(); c.modo = el.dataset.m; if (el.dataset.m === 'jogo') { const k = calcChar(c); if (c.rec.pv == null) c.rec.pv = k.pv.total; if (c.rec.pe == null) c.rec.pe = k.pe.total; } save(c); S._nav = true; render(); scrollTo(0, 0); };
A['ch-step'] = el => { const c = curEnt(); const s = clamp(+el.dataset.s, 0, WSTEPS.length - 1); if (s > c.step && WSTEPS[c.step][1] === 'atributos') { const f = rolFalta(c); if (f.length) { toast(`Antes de avançar, escolha o total rolado de ${rolLista(f)}.`); return; } } c.step = s; save(c); S._nav = true; render(); scrollTo(0, 0); };
A['ch-done'] = () => { const c = curEnt(); const er = charWarnings(c, calcChar(c)).filter(w => w[0] === 'bloqueio'); if (er.length) { toast(`Erro de regra: ${er[0][1]}${er.length > 1 ? ` (e mais ${er.length - 1})` : ''} Corrija antes de concluir.`); return; } c.done = true; save(c); rolGrava(c, null); S.ui.stamp = true; A['ch-modo']({ dataset: { m: 'jogo' } }); toast('Ficha concluída'); };
function preview(c) {
  const k = calcChar(c);
  return `<div class="pv-head">${avatar(c)}<div><b>${esc(c.nome || 'Sem nome')}</b><span>${esc(ORIGENS[c.origem].n)} · ${esc(specLabel(c))} · Nível ${k.n}</span></div></div>
  <div class="stats"><div><span>PV</span>${num(k.pv, 'Pontos de Vida')}</div><div><span>${k.peName}</span>${num(k.pe, k.stamina ? 'Pontos de Estamina' : 'Pontos de Energia')}</div><div><span>Defesa</span>${num(k.def, 'Defesa')}</div><div><span>BT</span><b class="numv">+${k.bt}</b></div><div><span>CD</span>${num(k.cdTec, 'CD Amaldiçoada')}</div><div><span>Atenção</span>${num(k.aten, 'Atenção')}</div></div>
  <div class="attrs">${ATTRS.map(([a]) => `<div><span>${a}</span><b>${k.A[a]}</b><i>${sig(k.M[a])}</i></div>`).join('')}</div>`;
}
AFTER['live:preview'] = () => preview(curEnt());
function fichaEdicao(c) {
  const k = calcChar(c), st = WSTEPS[c.step][1], W = charWarnings(c, k);
  return `<div class="page wiz"><aside class="wiz-side"><div class="wiz-seal">${c.done ? seal(WSTEPS.length, WSTEPS.length, true) : seal(c.step + 1, WSTEPS.length, false)}<div><b>Despertar</b><span>${c.done ? `Ficha concluída · ${WSTEPS.length} de ${WSTEPS.length} passos` : `Passo ${c.step + 1} de ${WSTEPS.length}`}</span></div></div>
    <ol class="steps">${WSTEPS.map((s, i) => `<li><button data-act="ch-step" data-s="${i}" class="${i === c.step ? 'on' : i < c.step || c.done ? 'past' : ''}" ${i === c.step ? 'aria-current="step"' : ''}><i>${i + 1}</i>${s[0]}</button></li>`).join('')}</ol></aside>
  <section class="wiz-main"><h1>${WSTEPS[c.step][0]}</h1>${STEP[st](c, k, W)}
    <nav class="wiz-nav">${c.step ? `<button class="btn ghost" data-act="ch-step" data-s="${c.step - 1}">Voltar</button>` : '<span></span>'}${c.step < WSTEPS.length - 1 ? `<button class="btn" data-act="ch-step" data-s="${c.step + 1}"${st === 'atributos' && rolFalta(c).length ? ' aria-disabled="true" aria-describedby="rol-falta"' : ''}>Avançar</button>` : `<button class="btn" data-act="ch-done"${fmExt.secoes('ficha-concluir-attr', c)}>Concluir ficha</button>`}</nav></section>
  <aside class="wiz-prev">${fmExt.secoes('ficha-prev-inicio', c)}<div data-live="preview">${preview(c)}</div><button class="btn ghost sm" data-act="docs-open" data-id="${c.id}">Documentos (${(c.docs || []).length})</button>${c.done ? `<button class="btn ghost sm" data-act="ch-modo" data-m="jogo">Voltar ao modo jogo</button>` : ''}</aside></div>`;
}
const STEP = {
  conceito: c => `<p class="lead">Quem é o seu feiticeiro? Estes aspectos guiam a interpretação (LR p.15).</p>
    <div class="grid2">${field('Nome do personagem', 'nome', c.nome)}${field('Jogador', 'jogador', c.jogador)}</div>
    <div class="row ret-row"><label class="btn ghost sm">Escolher retrato<input type="file" accept="image/*" data-file="avatar" hidden></label><button class="btn ghost sm" data-act="ava-chibi">Usar um retrato pronto</button>${c.avatar ? '<button class="btn ghost sm" data-act="ava-del">Remover retrato</button>' : ''}</div>
    ${field('Traços de personalidade', 'aspectos.tracos', c.aspectos.tracos, { area: 2 })}${field('Ideais', 'aspectos.ideais', c.aspectos.ideais, { area: 2 })}${field('Ligações', 'aspectos.ligacoes', c.aspectos.ligacoes, { area: 2 })}${field('Complicações', 'aspectos.complicacoes', c.aspectos.complicacoes, { area: 2 })}${field('Domínio inato', 'aspectos.dominio', c.aspectos.dominio, { area: 2, ph: 'O espaço interior que reflete a mente e a alma' })}`,
  atributos: (c, k) => {
    const cost = ATTRS.reduce((s, [a]) => s + (COMPRA[c.base[a]] ?? 0), 0);
    return `<div class="seg" role="radiogroup">${[['fixos', 'Valores fixos'], ['rolagem', 'Rolagem'], ['compra', 'Compra por pontos']].map(([v, l]) => `<button class="${c.metodo === v ? 'on' : ''}" data-act="ch-met" data-v="${v}" role="radio" aria-checked="${c.metodo === v}">${l}</button>`).join('')}</div>
    <p class="lead">${{ fixos: 'Distribua 15, 14, 13, 12, 10 e 8 entre os atributos.', rolagem: 'Role 4d6 para cada atributo, descarte o menor dado e some os outros três.', compra: `Todos começam em 10. Você tem 17 pontos, com limite de 15 por atributo. Gastos: ${cost} de 17.` }[c.metodo]} <span class="src">LR p.18</span></p>
    ${c.metodo === 'rolagem' ? rolHtml(c) : ''}
    ${c.metodo === 'fixos' ? `<div class="row"><button class="btn ghost sm" data-act="ch-fixos">Aplicar 15, 14, 13, 12, 10, 8 na ordem</button></div>` : ''}
    <table class="tbl attrt"><thead><tr><th>Atributo</th><th>Base</th><th>Origem</th><th>Níveis e outros</th><th>Total</th><th>Mod.</th></tr></thead><tbody>
    ${ATTRS.map(([a, n]) => `<tr><th>${n}</th><td>${c.metodo === 'fixos' ? `<select data-bind="base.${a}" data-num aria-label="${n} base">${[15, 14, 13, 12, 10, 8].map(v => `<option ${+c.base[a] === v ? 'selected' : ''}>${v}</option>`).join('')}${[15, 14, 13, 12, 10, 8].includes(+c.base[a]) ? '' : `<option selected>${c.base[a]}</option>`}</select>` : c.metodo === 'rolagem' && rolLe(c) ? `<span class="rol-base">${rolLe(c).at[a] != null ? c.base[a] : '<span aria-label="sem total">—</span>'}</span>` : `<input type="number" data-bind="base.${a}" value="${c.base[a]}" min="${c.metodo === 'compra' ? 8 : 3}" max="${c.metodo === 'compra' ? 15 : 18}" aria-label="${n} base">`}</td>
      <td><input type="number" data-bind="bonusOrigem.${a}" value="${c.bonusOrigem[a] || 0}" min="0" max="3" aria-label="${n} bônus de origem"></td><td><input type="number" data-bind="incr.${a}" value="${c.incr[a] || 0}" min="-10" max="20" aria-label="${n} outros"></td><td class="big">${k.A[a]}</td><td class="big">${sig(k.M[a])}</td></tr>`).join('')}</tbody></table>
    <p class="muted">Bônus de origem de ${esc(ORIGENS[c.origem].n)}: ${esc(ORIGENS[c.origem].res)}</p>`;
  },
  origem: c => `<div class="choices">${Object.entries(ORIGENS).map(([id, o]) => `<button class="choice ${c.origem === id ? 'on' : ''}" data-act="ch-set" data-k="origem" data-v="${id}" aria-pressed="${c.origem === id}"><span class="ink choice-art" style="--m:url(img/orig-${id}-360.webp);--m2:url(img/orig-${id}-360.avif)" aria-hidden="true"></span><b>${o.n}</b><span>${esc(o.res)}</span><i class="src">${o.extra ? 'Mecânicas Extras' : 'LR p.' + o.p}</i></button>`).join('')}</div>
    ${c.origem === 'herdado' ? field('Clã', 'cla', c.cla, { opts: [['', 'Escolha o clã'], ...ORIGENS.herdado.clas, 'Outro clã (homebrew)'] }) : ''}
    ${c.origem === 'maldicao' ? field('Tipo de maldição', 'tipoMaldicao', c.tipoMaldicao, { opts: [['', 'Escolha o tipo'], ...ORIGENS.maldicao.tipos] }) + `<label class="chk"><input type="checkbox" data-bind="hospedeiro" ${c.hospedeiro ? 'checked' : ''}> Também é Hospedeiro do Sukuna</label>` : `<label class="chk"><input type="checkbox" data-bind="hospedeiro" ${c.hospedeiro ? 'checked' : ''}> Hospedeiro do Sukuna (Receptáculo do Rei)</label>`}
    ${fmExt.secoes('passo-origem-antes-caracteristicas', c)}<h3>Características de origem</h3>${ruleBox(originText(c).filter(e => c.origem !== 'maldicao' || !c.tipoMaldicao || e.n.startsWith(c.tipoMaldicao.toUpperCase() + ':')), true)}
    ${c.origem === 'maldicao' ? '<p class="note">Todo Espírito Amaldiçoado recebe 4 pontos de atributo (máximo 3 em um), PE máximo extra igual à metade do nível, uma Aptidão Anatômica no nível 1 e outra a cada 5 níveis, e a Restrição Amaldiçoada: dano de Energia Reversa é tratado como vulnerável.</p>' : ''}`,
  espec: (c, k) => {
    const s0 = SPECS[c.niveis[0]]; const tab = S.cat.find(e => e.c === s0.cat && e.n.startsWith('TABELA DE NÍVEL')); const car = S.cat.find(e => e.c === s0.cat && e.n === 'CARACTERÍSTICAS DE ESPECIALIZAÇÃO');
    return `<div class="choices">${Object.entries(SPECS).map(([id, o]) => `<button class="choice ${c.niveis[0] === id ? 'on' : ''}" data-act="ch-spec" data-v="${id}" aria-pressed="${c.niveis[0] === id}"><span class="ink choice-art" style="--m:url(img/spec-${id}-360.webp);--m2:url(img/spec-${id}-360.avif)" aria-hidden="true"></span><b>${o.n}</b><span>PV ${o.pv1} no 1° nível, d${o.die} depois · ${o.stamina ? '4 de Estamina' : o.pe + ' PE'} por nível${o.peMod ? ' + atributo' : ''}</span><i class="src">LR p.${o.p}</i></button>`).join('')}</div>
    <div class="grid3">${field('Nível', '_n', k.n, { type: 'number', min: 1, max: 20, bindAttr: 'data-nivel' })}${field('Atributo-chave da especialização', 'attrEsp', c.attrEsp, { opts: ATTRS })}${field('Atributo principal do jujutsu', 'attrTec', c.attrTec, { opts: ATTRS })}</div>
    ${field('Pontos de vida por nível', 'pvModo', c.pvModo, { opts: [['max', 'Máximo do dado de vida (padrão da mesa)'], ['fixo', 'Valor fixo do livro']] })}
    <h3>Níveis</h3><p class="muted">Troque a especialização de um nível para fazer Multiclasse.</p>
    <ol class="lvls">${c.niveis.map((s, i) => `<li><span>${i + 1}°</span><select data-lvl="${i}" aria-label="Especialização do nível ${i + 1}">${Object.entries(SPECS).map(([id, o]) => `<option value="${id}" ${s === id ? 'selected' : ''}>${o.n}</option>`).join('')}</select><em>${[5, 9, 13, 17].includes(i + 1) ? 'BT +1 ' : ''}${(i + 1) % 4 === 0 ? '2 pontos de atributo ' : ''}${i + 1 === 10 ? 'Mestre em uma perícia' : ''}</em></li>`).join('')}</ol>
    ${ruleBox([car, tab].filter(Boolean))}`;
  },
  pericias: (c, k) => `<p class="lead">Marque o treinamento de cada perícia e teste de resistência. Treinado soma o BT (+${k.bt}); Mestre soma 1,5 × BT. <span class="src">LR p.278</span></p>
    <h3>Testes de resistência</h3><div class="skl">${TRS.map(([p, a]) => `<div class="skl-r"><span>${p} <i>${a}</i></span>${tsel(`trs.${p}`, c.trs[p] || 0, `Treinamento no teste de resistência de ${p}`)}<b>${num(k.tr[p], p, 'sig')}</b>${fmExt.secoes('passo-pericias-num', p, k.tr[p])}</div>`).join('')}</div>
    <h3>Perícias</h3>${field('Ofício treinado', 'oficio', c.oficio, { ph: 'Ferreiro, Canalizador, Alfaiate...' })}
    <div class="skl">${PERICIAS.map(([p, a]) => { const st = c.pericias[p] || {}; return `<div class="skl-r"><span>${p} <i>${a}</i></span>${tsel(`pericias.${p}.t`, st.t || 0, `Treinamento em ${p}`)}<input type="number" class="mini" data-bind="pericias.${p}.o" value="${st.o || 0}" aria-label="Outros bônus em ${p}" title="Outros bônus"><b>${num(k.per[p], p, 'sig')}</b>${fmExt.secoes('passo-pericias-num', p, k.per[p])}</div>`; }).join('')}</div>`,
  habs: c => { const sp = [...new Set(c.niveis)].map(s => SPECS[s].cat); const rs = c.origem === 'restringido';
    return `<p class="lead">Ao subir de nível você escolhe uma habilidade de especialização ou um talento e recebe uma aptidão amaldiçoada. <span class="src">LR p.46</span></p>
    ${refList(c, 'habs', 'Habilidades de especialização', sp, 'HABILIDADES DE')}
    ${refList(c, 'talentos', 'Talentos', ['talento'])}
    ${rs ? '<p class="note">Restringidos não recebem aptidões amaldiçoadas (LR p.46).</p>' : `<h3>Níveis de aptidão</h3><div class="grid5">${[['AU', 'Aura'], ['CL', 'Controle e Leitura'], ['BAR', 'Barreira'], ['DOM', 'Domínio'], ['ER', 'Energia Reversa']].map(([a, n]) => field(n, 'apt.' + a, c.apt[a] || 0, { type: 'number', min: 0, max: 5 })).join('')}</div>
    ${refList(c, 'aptidoes', 'Aptidões amaldiçoadas', ['aptidao', ...(c.origem === 'maldicao' || c.hospedeiro ? ['x_maldicao_apt'] : [])])}`}`; },
  tecnica: c => c.origem === 'semtecnica' || c.origem === 'restringido' ? `<p class="note">${c.origem === 'restringido' ? 'Restringidos usam Estilos Marciais no lugar de uma técnica amaldiçoada (LR p.247).' : 'Um personagem Sem Técnica não possui técnica nem Feitiços (LR p.37). Ele pode seguir o Novo Estilo da Sombra (LR p.252).'}</p>
      ${field('Estilo', 'tecnica.nome', c.tecnica.nome)}${field('Funcionamento básico do estilo', 'tecnica.func', c.tecnica.func, { area: 4 })}${refList(c, 'estilo', 'Técnicas de estilo', ['x_sombra', 'tecnica'], '', 'Nenhuma técnica de estilo registrada.')}${feiticosEdit(c, 'Técnicas marciais e de estilo')}`
    : `${field('Nome da técnica inata', 'tecnica.nome', c.tecnica.nome)}${field('Funcionamento básico', 'tecnica.func', c.tecnica.func, { area: 5, ph: 'Descreva o que a técnica faz e seus limites (LR p.197)' })}
      ${feiticosEdit(c, 'Feitiços')}
      <details class="rule"><summary>Regras de criação de técnica <span class="src">LR p.196 a 253</span></summary><div class="row wrap">${cat('tecnica').slice(0, 40).map(e => `<button class="chip" data-act="rule" data-i="${e.i}">${esc(tc(e.n))}</button>`).join('')}</div></details>`,
  equip: c => `<p class="lead">Um personagem inicia com dois equipamentos de custo 1, um uniforme comum e um kit de ferramentas. <span class="src">LR p.130</span></p>
    <section class="blk"><header class="blk-h"><h3>Ataques</h3><button class="btn sm" data-act="li-add" data-path="ataques" data-tpl='{"nome":"Novo ataque","attr":"FOR","dano":"1d6","crit":20,"tr":1,"bonus":0,"tipo":""}'>Adicionar</button></header>
    ${c.ataques.map((a, i) => `<div class="edit-row">${field('Nome', `ataques.${i}.nome`, a.nome)}${field('Atributo', `ataques.${i}.attr`, a.attr, { opts: ATTRS.map(x => x[0]) })}${field('Dano', `ataques.${i}.dano`, a.dano, { ph: '1d8' })}${field('Tipo', `ataques.${i}.tipo`, a.tipo, { ph: 'Cortante' })}${field('Crítico', `ataques.${i}.crit`, a.crit, { type: 'number', min: 1, max: 20 })}${field('Outros', `ataques.${i}.bonus`, a.bonus, { type: 'number' })}<label class="chk"><input type="checkbox" data-bind="ataques.${i}.tr" ${a.tr ? 'checked' : ''}> Treinado</label><button class="btn ghost sm" data-act="li-del" data-path="ataques" data-i="${i}">Remover</button></div>`).join('') || '<p class="muted">Nenhum ataque. Adicione sua arma ou o ataque desarmado.</p>'}</section>
    ${fmExt.secoes('passo-equip-inventario', c) || `<section class="blk"><header class="blk-h"><h3>Inventário</h3><div class="row"><button class="btn ghost sm" data-act="go" data-r="forja">Abrir a Forja</button><button class="btn sm" data-act="li-add" data-path="inv" data-tpl='{"nome":"Novo item","qtd":1,"peso":1,"desc":""}'>Adicionar</button></div></header>
    ${c.inv.map((a, i) => `<div class="edit-row">${field('Item', `inv.${i}.nome`, a.nome)}${field('Qtd.', `inv.${i}.qtd`, a.qtd, { type: 'number', min: 0 })}${field('Espaços', `inv.${i}.peso`, a.peso, { type: 'number', min: 0 })}${field('Descrição', `inv.${i}.desc`, a.desc, { cls: 'grow' })}<button class="btn ghost sm" data-act="li-del" data-path="inv" data-i="${i}">Remover</button></div>`).join('') || '<p class="muted">Inventário vazio.</p>'}</section>`}
    <h3>Bônus de equipamento e outros</h3><div class="grid3">${field('Defesa', 'bonus.def', c.bonus.def, { type: 'number' })}${field('PV máximo', 'bonus.pv', c.bonus.pv, { type: 'number' })}${field('PE máximo', 'bonus.pe', c.bonus.pe, { type: 'number' })}${field('Deslocamento (m)', 'bonus.desl', c.bonus.desl, { type: 'number' })}${field('Iniciativa', 'bonus.ini', c.bonus.ini, { type: 'number' })}${field('Atenção', 'bonus.aten', c.bonus.aten, { type: 'number' })}</div>
    <details class="rule"><summary>Tabelas de equipamento do livro <span class="src">LR p.129 a 160</span></summary><div class="row wrap">${cat('equip').map(e => `<button class="chip" data-act="rule" data-i="${e.i}">${esc(tc(e.n))}</button>`).join('')}</div></details>`,
  votos: c => `<p class="lead">Votos de Restrição trocam um malefício por um benefício de mesmo peso. <span class="src">LR p.351</span></p>
    <section class="blk"><header class="blk-h"><h3>Votos</h3><button class="btn sm" data-act="li-add" data-path="votos" data-tpl='{"nome":"Novo voto","peso":"Leve","desc":""}'>Adicionar</button></header>
    ${c.votos.map((a, i) => `<div class="edit-row">${field('Voto', `votos.${i}.nome`, a.nome)}${field('Peso', `votos.${i}.peso`, a.peso, { opts: ['Leve', 'Médio', 'Pesado', 'Extremo', 'Emergencial', 'Contratual', 'Restrição Congênita'] })}${field('Benefício e malefício', `votos.${i}.desc`, a.desc, { area: 2, cls: 'grow' })}<button class="btn ghost sm" data-act="li-del" data-path="votos" data-i="${i}">Remover</button></div>`).join('') || '<p class="muted">Nenhum voto.</p>'}</section>
    ${ruleBox(cat('voto').filter(e => /PESO|EMERGENCIAIS|CONTRATUAIS|CONGÊNITA/.test(e.n)))}`,
  docsstep: c => `<p class="lead">Anexe a homebrew que dá origem a esta ficha: a técnica, o clã, a origem. Você confere o documento sem sair do site e liga cada trecho a um feitiço ou habilidade.</p>
    <div class="row"><button class="btn" data-act="docs-open" data-id="${c.id}">Abrir a gaveta de documentos</button></div>${docsSummary(c)}`,
  revisao: (c, k, W) => `<p class="lead">Confira as pendências antes de concluir a ficha. Um erro de regra impede a conclusão. Você pode voltar a editar quando quiser.</p>${warnHtml(W)}
    <div class="row wrap"><button class="btn ghost" data-act="ch-copy">Copiar ficha em texto</button><button class="btn ghost" data-act="ent-export">Exportar arquivo</button></div>`,
};
const tsel = (bind, v, lab) => `<select data-bind="${bind}" data-num aria-label="${esc(lab || 'Treinamento')}"><option value="0" ${v == 0 ? 'selected' : ''}>—</option><option value="1" ${v == 1 ? 'selected' : ''}>Treinado</option><option value="2" ${v == 2 ? 'selected' : ''}>Mestre</option></select>`;
function feiticosEdit(c, title, o = {}) {
  /* o.bindNome: outro nome para o atributo de ligação (a edição na ficha usa data-fb); as extensões entram pelas seções (F9) */
  const bn = o.bindNome || 'data-bind';
  return `<section class="blk"><header class="blk-h"><h3>${title}</h3>${fmExt.secoes('feiticos-edit-antes-adicionar', c)}<button class="btn sm" data-act="li-add" data-path="feiticos" data-tpl='{"nome":"Novo feitiço","nivel":1,"pe":2,"acao":"Comum","alcance":"","dano":"","tipo":"","tr":"","desc":""}'>Adicionar</button></header>
  ${c.feiticos.map((f, i) => `<details class="rule" ${f.nome === 'Novo feitiço' ? 'open' : ''}><summary>${esc(f.nome)} <span class="src">Nível ${f.nivel} · ${f.pe} PE</span>${docBtn(c, f.nome)}</summary>
    <div class="grid3">${field('Nome', `feiticos.${i}.nome`, f.nome, { rr: 1, bindNome: bn })}${field('Nível', `feiticos.${i}.nivel`, f.nivel, { opts: [[0, 'Nível 0'], 1, 2, 3, 4, 5, ['Máx', 'Técnica Máxima'], ['Dom', 'Expansão de Domínio'], ['Pas', 'Passivo']], rr: 1, bindNome: bn })}${field('Custo em PE', `feiticos.${i}.pe`, f.pe, { type: 'number', min: 0, bindNome: bn })}${c.origem === 'inato' ? `<label class="chk f1-marca"><input type="checkbox" ${bn}="feiticos.${i}.marca" ${f.marca ? 'checked' : ''}> Marca Registrada (−1 PE ao conjurar, LR p.27)</label>` : ''}
    ${field('Ação', `feiticos.${i}.acao`, f.acao, { opts: ['Comum', 'Bônus', 'Movimento', 'Reação', 'Livre', 'Completa', 'Passivo'], bindNome: bn })}${field('Alcance e área', `feiticos.${i}.alcance`, f.alcance, { ph: '9 m, cone de 4,5 m', bindNome: bn })}${field('Dano ou cura', `feiticos.${i}.dano`, f.dano, { ph: '3d8+4', bindNome: bn })}
    ${field('Tipo de dano', `feiticos.${i}.tipo`, f.tipo, { bindNome: bn })}${field('Teste', `feiticos.${i}.tr`, f.tr, { opts: [['', 'Sem teste'], ['ataque', 'Jogada de ataque amaldiçoado'], ...TRS.map(t => [t[0], 'TR de ' + t[0]])], bindNome: bn })}</div>
    ${field('Descrição e efeitos', `feiticos.${i}.desc`, f.desc, { area: 3, bindNome: bn })}${field('Regra própria (o que a Forja não calcula)', `feiticos.${i}.regra`, f.regra || '', { area: 2, bindNome: bn })}${fmExt.secoes('feiticos-edit-antes-remover', c, f, i, bn)}<button class="btn ghost sm" data-act="li-del" data-path="feiticos" data-i="${i}"${fmExt.secoes('feiticos-edit-remover-attr', c, f, i)}>Remover</button></details>`).join('') || '<p class="muted">Nenhum registrado ainda.</p>'}</section>`;
}
A['ch-set'] = el => { const c = curEnt(); c[el.dataset.k] = el.dataset.v; if (el.dataset.k === 'origem') { c.bonusOrigem = {}; if (el.dataset.v === 'restringido') c.niveis = c.niveis.map(() => 'restringido'); else c.niveis = c.niveis.map(s => s === 'restringido' ? 'lutador' : s); } save(c); render(); };
A['ch-spec'] = el => { const c = curEnt(), old = c.niveis[0], v = el.dataset.v; c.niveis = c.niveis.map(s => s === old || v === 'restringido' ? v : s); if (v === 'restringido') { c.origem = 'restringido'; } else if (c.origem === 'restringido') c.origem = 'inato'; c.attrEsp = SPECS[v].keys.includes(c.attrEsp) ? c.attrEsp : SPECS[v].keys[0]; if (SPECS[v].peMod) c.attrTec = SPECS[v].keys.includes(c.attrTec) ? c.attrTec : SPECS[v].keys[0]; save(c); render(); };
A['ch-met'] = el => { const c = curEnt(); c.metodo = el.dataset.v; if (c.metodo === 'compra') ATTRS.forEach(([a]) => c.base[a] = clamp(+c.base[a] || 10, 8, 15)); save(c); render(); };
A['ch-fixos'] = () => { const c = curEnt(); [15, 14, 13, 12, 10, 8].forEach((v, i) => c.base[ATTRS[i][0]] = v); save(c); render(); };
/* ag23: Rolagem (LR p.18) com escolha de onde vai cada total. Os 6 totais ficam disponíveis e a pessoa escolhe o de cada
   atributo (seletor só com os totais livres), troca dois atributos ou distribui em ordem. A rolagem e a atribuição ficam
   fora da ficha (localStorage por id): a ficha salva não muda de formato e o rascunho reabre igual. */
const ROL_NOME = Object.fromEntries(ATTRS);
const rolLe = c => { if (!c || !c.id) return null; S.ui.rol = S.ui.rol || {}; if (c.id in S.ui.rol) return S.ui.rol[c.id]; let r = null;
  try { const j = JSON.parse(localStorage.getItem('fm-rol-' + c.id) || 'null'); if (j && Array.isArray(j.r) && j.r.length === 6 && j.at) r = j; } catch (e) { if (window.fmLog) fmLog('player.js:rolLe', e); }
  return (S.ui.rol[c.id] = r); };
const rolGrava = (c, r) => { if (!c || !c.id) return; S.ui.rol = S.ui.rol || {}; S.ui.rol[c.id] = r;
  try { if (r) localStorage.setItem('fm-rol-' + c.id, JSON.stringify(r)); else localStorage.removeItem('fm-rol-' + c.id); } catch (e) { if (window.fmLog) fmLog('player.js:rolGrava', e); } };
const rolFalta = c => { const r = c && c.metodo === 'rolagem' && rolLe(c); return r ? ATTRS.filter(([a]) => r.at[a] == null).map(x => x[1]) : []; };
const rolLista = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];
const rolAnuncia = t => { let el = document.getElementById('rol-live'); if (!el) { document.body.insertAdjacentHTML('beforeend', '<p id="rol-live" class="sr-only" aria-live="polite"></p>'); el = document.getElementById('rol-live'); }
  el.textContent = ''; setTimeout(() => { el.textContent = t; }, 30); };
const rolFoco = sel => { const e = document.querySelector('#app ' + sel); if (e) e.focus(); };
const rolFim = (c, r, msg, foco) => { ATTRS.forEach(([a]) => { if (r.at[a] != null) c.base[a] = r.r[r.at[a]].t; }); rolGrava(c, r); save(c); render(); if (foco) rolFoco(foco);
  const f = rolFalta(c); rolAnuncia(`${msg} ${f.length ? `Falta escolher ${rolLista(f)}.` : 'Os seis atributos têm total.'}`); };
function rolHtml(c) {
  const r = rolLe(c), tr = S.ui.rolTroca;
  if (!r) return `<div class="rol-box"><div class="row"><button class="btn" data-act="ch-rollattr">Rolar os seis atributos</button></div><p class="muted sm">Depois de rolar, você escolhe em qual atributo fica cada total. Rolou com dados de verdade? Digite os valores na coluna Base.</p></div>`;
  const dono = {}; ATTRS.forEach(([a]) => { if (r.at[a] != null) dono[r.at[a]] = a; });
  const falta = rolFalta(c);
  return `<div class="rol-box">
    <div class="row wrap rol-acoes"><button class="btn ghost" data-act="ch-rollattr">Rolar de novo</button><button class="btn ghost" data-act="rol-ordem">${fi('dados')}Distribuir em ordem</button></div>
    <ul class="rol-pool" aria-label="Totais rolados: 4d6, descartando o menor dado">${r.r.map((x, i) => `<li class="rol-tot${dono[i] ? ' usado' : ''}"><span class="rol-dados" aria-hidden="true">${x.d.map((d, j) => `<i class="die ${j === x.low ? 'off' : ''}">${d}</i>`).join('')}</span><span class="sr-only">Dados ${x.d.join(', ')}, descarta o ${x.d[x.low]}: total </span><b>${x.t}</b><em>${dono[i] ? 'em ' + ROL_NOME[dono[i]] : 'livre'}</em></li>`).join('')}</ul>
    <p id="rol-falta" class="rol-falta${falta.length ? '' : ' ok'}">${falta.length ? `${falta.length === 1 ? 'Falta 1' : `Faltam ${falta.length}`}: ${rolLista(falta)}.` : 'Os seis totais estão atribuídos.'}${tr ? ` Escolha com qual atributo trocar ${ROL_NOME[tr]} (Esc cancela).` : ''}</p>
    <div class="rol-slots">${ATTRS.map(([a, n]) => { const i = r.at[a], vistos = new Set(i != null ? [r.r[i].t] : []);
      const ops = r.r.map((x, j) => j).filter(j => j === i || (dono[j] == null && !vistos.has(r.r[j].t) && vistos.add(r.r[j].t))).sort((p, q) => r.r[q].t - r.r[p].t || p - q);
      return `<div class="rol-slot${i == null ? ' vazio' : ''}${tr === a ? ' troca' : ''}"><label for="rol-${a}">${n}</label>
        <select id="rol-${a}" data-rol="${a}" aria-label="Total rolado em ${n}" aria-describedby="rol-falta"><option value="">—</option>${ops.map(j => `<option value="${j}"${j === i ? ' selected' : ''}>${r.r[j].t}</option>`).join('')}</select>
        <button class="btn ghost rol-troca" data-act="rol-troca" data-a="${a}" aria-pressed="${tr === a}" aria-label="${tr && tr !== a ? `Trocar ${n} com ${ROL_NOME[tr]}` : `Trocar ${n}`}">${tr === a ? 'Cancelar' : tr ? 'Trocar aqui' : 'Trocar'}</button></div>`; }).join('')}</div></div>`;
}
const rolRolar = () => { const c = curEnt(); if (!c) return; S.ui.rolTroca = null;
  const r = { r: ATTRS.map(() => { const d = [0, 0, 0, 0].map(() => 1 + Math.floor(Math.random() * 6)); const low = d.indexOf(Math.min(...d)); return { d, low, t: d.reduce((s, v) => s + v, 0) - d[low] }; }), at: {} };
  rolFim(c, r, `Seis totais rolados: ${r.r.map(x => x.t).join(', ')}. Escolha o atributo de cada um.`, '[data-act="ch-rollattr"]'); };
A['ch-rollattr'] = () => { const c = curEnt(), r = rolLe(c);
  if (r && Object.values(r.at).some(v => v != null)) return modal(`<h2>Rolar de novo?</h2><p>Os seis totais atuais e a escolha de onde cada um vai serão descartados.</p>
    <div class="row wrap"><button class="btn" data-act="rol-rolar-ok">${fi('d20')}Rolar de novo</button><button class="btn ghost" data-act="close-modal">Manter estes totais</button></div>`);
  rolRolar(); };
A['rol-rolar-ok'] = () => { closeModal(); rolRolar(); };
A['rol-ordem'] = () => { const c = curEnt(), r = rolLe(c); if (!r) return; S.ui.rolTroca = null; ATTRS.forEach(([a], i) => { r.at[a] = i; }); rolFim(c, r, 'Totais distribuídos na ordem rolada.', '[data-act="rol-ordem"]'); };
A['rol-troca'] = el => { const c = curEnt(), r = rolLe(c), a = el.dataset.a, tr = S.ui.rolTroca; if (!r) return;
  if (!tr || tr === a) { S.ui.rolTroca = tr === a ? null : a; render(); rolFoco(`[data-act="rol-troca"][data-a="${a}"]`); rolAnuncia(tr === a ? 'Troca cancelada.' : `Escolha com qual atributo trocar ${ROL_NOME[a]}.`); return; }
  const x = r.at[tr]; r.at[tr] = r.at[a]; r.at[a] = x; S.ui.rolTroca = null;
  rolFim(c, r, `${ROL_NOME[tr]} e ${ROL_NOME[a]} trocados.`, `[data-act="rol-troca"][data-a="${a}"]`); };
document.addEventListener('change', ev => { const el = ev.target; if (!el.dataset || !el.dataset.rol) return; const c = curEnt(), r = rolLe(c); if (!r) return;
  const a = el.dataset.rol, j = el.value === '' ? null : +el.value; ATTRS.forEach(([b]) => { if (b !== a && j != null && r.at[b] === j) r.at[b] = null; }); r.at[a] = j;
  rolFim(c, r, j == null ? `${ROL_NOME[a]} ficou sem total.` : `${r.r[j].t} em ${ROL_NOME[a]}.`, `select[data-rol="${a}"]`); });
document.addEventListener('keydown', ev => { if (ev.key !== 'Escape' || !S.ui.rolTroca || document.querySelector('#modal.on')) return; const a = S.ui.rolTroca; S.ui.rolTroca = null; render(); rolFoco(`[data-act="rol-troca"][data-a="${a}"]`); rolAnuncia('Troca cancelada.'); });
A['file:avatar'] = async files => { const c = curEnt(); try { c.avatar = await fileToAvatar(files[0]); save(c); render(); } catch (e) { toast('Não foi possível ler a imagem.'); } };
const CHIBIS = [['yuji', 'Itadori'], ['megumi', 'Megumi'], ['nobara', 'Nobara'], ['maki', 'Maki'], ['inu', 'Inumaki'], ['panda', 'Panda'], ['todo', 'Todo'], ['gojo', 'Gojo'], ['nanami1', 'Nanami'], ['shoko', 'Shoko'], ['toji', 'Toji'], ['geto', 'Geto'], ['choso', 'Choso'], ['mahito', 'Mahito'], ['sukuna', 'Sukuna']];
A['ava-chibi'] = () => modal(`<h3>Retrato pronto</h3><p class="muted">Escolha um personagem para a ficha. Dá para trocar por uma imagem sua quando quiser.</p><div class="chibis">${CHIBIS.map(([k, n]) => `<button data-act="ava-set" data-k="${k}"><picture><source type="image/avif" srcset="img/bust-${k}-160.avif 1x, img/bust-${k}-320.avif 2x"><source type="image/webp" srcset="img/bust-${k}-160.webp 1x, img/bust-${k}-320.webp 2x"><img src="img/bust-${k}-160.jpg" srcset="img/bust-${k}-320.jpg 2x" width="160" height="160" alt="" loading="lazy" decoding="async"></picture>${n}</button>`).join('')}</div>`);
A['ava-set'] = el => { const c = curEnt(); c.avatar = `img/bust-${el.dataset.k}-320.webp`; save(c); closeModal(); render(); toast('Retrato trocado.'); };
A['ava-del'] = () => { const c = curEnt(); c.avatar = ''; save(c); render(); };
A.rule = el => { const e = S.cat[+el.dataset.i]; modal(`<h3>${esc(tc(e.n))}</h3><p class="src">${esc(fonte(e))}</p>${tabHtml(e)}<p class="ruletext">${esc(e.t)}</p>${libBtn(e)}`, 'wide'); };
document.addEventListener('change', ev => {
  const el = ev.target, c = curEnt(); if (!c || c.kind !== 'char') return;
  if (el.dataset.nivel != null) { const n = clamp(+el.value || 1, 1, 20); while (c.niveis.length < n) c.niveis.push(c.niveis.at(-1)); c.niveis.length = n; save(c); render(); }
  if (el.dataset.lvl != null) { c.niveis[+el.dataset.lvl] = el.value; save(c); render(); }
});

/* ---------- modo jogo ---------- */
function fichaJogo(c) {
  const k = calcChar(c), r = c.rec, tab = S.ui.tab || 'combate'; if (r.pv == null) r.pv = k.pv.total; if (r.pe == null) r.pe = k.pe.total;
  const bar = (cur, max, cls, tmp) => `<div class="bar ${cls}" role="progressbar" aria-valuenow="${cur}" aria-valuemax="${max}"><i style="width:${clamp(cur / Math.max(1, max) * 100, 0, 100)}%"></i>${tmp ? `<u style="width:${clamp(tmp / Math.max(1, max) * 100, 0, 100)}%"></u>` : ''}</div>`;
  const stamp = S.ui.stamp; S.ui.stamp = false;
  const tabs = [['combate', 'Combate'], ['pericias', 'Perícias'], ['tecnica', c.origem === 'restringido' || c.origem === 'semtecnica' ? 'Estilo' : 'Técnica'], ['habs', 'Habilidades'], ['inv', 'Inventário'], ['notas', 'Diário'], ['docs', `Documentos (${(c.docs || []).length})`]];
  const morte = r.pv <= 0;
  return `<div class="page sheet ${morte ? 'morte' : ''}">${stamp ? '<div class="stamp" aria-hidden="true">完</div>' : ''}
  <header class="sh-head g${GRAUS.indexOf(k.grau)}">${avatar(c)}<div class="sh-id"><h1>${esc(c.nome || 'Sem nome')}</h1><p>${esc(ORIGENS[c.origem].n)}${c.cla ? ' · ' + esc(c.cla) : ''}${c.tipoMaldicao ? ' · ' + esc(c.tipoMaldicao) : ''} · ${esc(specLabel(c))} · Nível ${k.n} · ${k.grau}</p></div>
    <div class="sh-acts"><button class="btn ghost sm" data-act="ch-modo" data-m="edicao">Editar</button><button class="btn ghost sm" data-act="ch-copy">Copiar</button><button class="btn ghost sm" data-act="ent-export">Exportar</button></div></header>
  <section class="vitals">
    <div class="vital pv"><div class="v-top"><span>Pontos de Vida</span><b>${r.pv}<i>/ ${num(k.pv, 'Pontos de Vida')}</i>${r.pvt ? `<em>+${r.pvt} temp.</em>` : ''}</b></div>${bar(r.pv, k.pv.total, 'pv', r.pvt)}
      <form class="row" data-form="hp"><input name="v" type="number" min="0" inputmode="numeric" placeholder="Valor" aria-label="Valor de dano ou cura"><button class="btn sm danger" name="k" value="dano">Dano</button><button class="btn sm heal" name="k" value="cura">Cura</button><button class="btn sm ghost" name="k" value="temp">Temp.</button></form></div>
    <div class="vital pe"><div class="v-top"><span>${k.stamina ? 'Estamina' : 'Energia Amaldiçoada'}</span><b>${r.pe}<i>/ ${num(k.pe, k.peName)}</i></b></div>${bar(r.pe, k.pe.total, k.stamina ? 'est' : 'pe')}
      <div class="row">${[1, 2, 5].map(v => `<button class="btn sm ghost" data-act="pe" data-v="${-v}">−${v}</button>`).join('')}<button class="btn sm ghost" data-act="pe" data-v="1">+1</button><button class="btn sm ghost" data-act="pe" data-v="5">+5</button></div></div>
    <div class="vital v3"><div class="statline"><div><span>Defesa</span>${num(k.def, 'Defesa')}</div><div><span>Alma</span><b class="numv alma">${k.pv.total}</b></div><div><span>Desloc.</span>${num(k.desl, 'Deslocamento', ' m')}</div><div><span>Atenção</span>${num(k.aten, 'Atenção')}</div><div><span>BT</span><b class="numv">+${k.bt}</b></div>${c.origem === 'restringido' ? `<div><span>CD de especialização</span>${num(k.cdEsp, 'CD de especialização')}</div>` : `<div><span>CD</span>${num(k.cdTec, 'CD Amaldiçoada')}</div>`}</div>
      <div class="row wrap"><button class="btn sm" data-act="roll20" data-b="${k.ini.total}" data-l="Iniciativa">Iniciativa ${sig(k.ini.total)}</button><button class="btn sm ghost" data-act="rest" data-k="curto">Descanso curto</button><button class="btn sm ghost" data-act="rest" data-k="longo">Descanso longo</button>${typeof dvHtml === 'function' ? dvHtml(c, k) : ''}
      <label class="exa">Exaustão <input type="number" min="0" max="10" data-bind="rec.exa" value="${r.exa || 0}"></label></div></div>
  </section>
  ${morte ? '<p class="note danger">Portas da Morte: o personagem está com 0 PV ou menos (LR p.313).</p>' : ''}
  <div class="conds"><span>Condições</span>${c.conds.map((x, i) => `<button class="chip on" data-act="cond-del" data-i="${i}" title="Remover">${esc(x.n)}${x.r ? ` · ${x.r} rod.` : ''} ×</button>`).join('')}<select data-cond aria-label="Aplicar condição"><option value="">Aplicar…</option>${CONDS.map(n => `<option>${n}</option>`).join('')}</select>${c.conds.some(x => x.r) ? '<button class="chip" data-act="cond-tick">Passar rodada</button>' : ''}</div>
  <div class="sh-body"><aside class="sh-side"><div class="attrs big">${ATTRS.map(([a, n]) => `<button data-act="roll20" data-b="${k.M[a]}" data-l="Teste de ${n}"><span>${a}</span><b>${k.A[a]}</b><i>${sig(k.M[a])}</i></button>`).join('')}</div>
    <h3>Testes de resistência</h3><div class="rolls">${TRS.map(([p]) => `<button data-act="roll20" data-b="${k.tr[p].total}" data-l="TR de ${p}"><span>${p}${c.trs[p] ? ' ●' : ''}</span><b>${sig(k.tr[p].total)}</b></button>`).join('')}</div>
    ${c.hospedeiro ? sukunaBox(c, k) : ''}</aside>
  <section class="sh-main"><div class="tabs" role="tablist">${tabs.map(([t, l]) => `<button role="tab" aria-selected="${t === tab}" class="${t === tab ? 'on' : ''}" data-act="tab" data-t="${t}">${l}</button>`).join('')}</div><div class="tabp">${TAB[tab](c, k)}</div></section></div>
  <p class="hint">Segure Shift ao rolar para vantagem e Alt para desvantagem. No celular, toque e segure.</p></div>`;
}
const docBtn = (c, name) => { const a = []; (c.docs || []).forEach(d => (d.anc || []).forEach((x, i) => { if (x.alvo === name) a.push([d.id, i]); })); return a.length ? `<button class="docb" data-act="docs-anchor" data-id="${c.id}" data-doc="${a[0][0]}" data-a="${a[0][1]}" title="Abrir o trecho da homebrew" aria-label="Abrir o trecho da homebrew">文</button>` : ''; };
const TAB = {
  combate: (c, k) => `<section class="blk"><h3>Ataques</h3>${c.ataques.map(a => { const b = k.M[a.attr] + k.half + (a.tr ? k.bt : 0) + (+a.bonus || 0); return `<div class="act"><div><b>${esc(a.nome)}</b><span>${esc(a.dano)} ${esc(a.tipo || '')} · crítico ${a.crit || 20}</span></div><button class="btn sm" data-act="roll20" data-b="${b}" data-l="${esc(a.nome)}">Atacar ${sig(b)}</button><button class="btn sm ghost" data-act="rollx" data-x="${esc(a.dano)}+${k.M[a.attr]}" data-l="Dano: ${esc(a.nome)}">Dano</button></div>`; }).join('') || '<p class="muted">Nenhum ataque. Adicione no passo Equipamento.</p>'}</section>
    ${feiticosPlay(c, k)}`,
  pericias: (c, k) => `<div class="rolls two">${PERICIAS.map(([p, a]) => `<button data-act="roll20" data-b="${k.per[p].total}" data-l="${p}"><span>${p}${p === 'Ofício' && c.oficio ? ` (${esc(c.oficio)})` : ''} <i>${a}</i>${(c.pericias[p] || {}).t === 2 ? ' ◆' : (c.pericias[p] || {}).t ? ' ●' : ''}</span><b>${sig(k.per[p].total)}</b></button>`).join('')}</div><p class="muted">● treinado · ◆ mestre</p>`,
  tecnica: (c, k) => `<h3>${esc(c.tecnica.nome || 'Técnica')}${docBtn(c, c.tecnica.nome)}</h3><p class="pre">${esc(c.tecnica.func || 'Descreva o funcionamento básico na edição.')}</p>
    <div class="statline">${c.origem === 'restringido' ? '' : `<div><span>Ataque amaldiçoado</span>${num(k.atkTec, 'Ataque amaldiçoado', 'sig')}</div><div><span>CD amaldiçoada</span>${num(k.cdTec, 'CD amaldiçoada')}</div>`}<div><span>CD de especialização</span>${num(k.cdEsp, 'CD de especialização')}</div>${c.origem === 'restringido' ? '' : AU_KEYS.map(a => `<div><span title="${a}">${AU_NOME[a]}</span><b class="numv">${(k.aptEf || c.apt)[a] || 0}</b></div>`).join('')}</div>
    ${(c.estilo || []).length ? `<h3>Técnicas de estilo</h3>${c.estilo.map(h => `<details class="rule"><summary>${esc(h.n)}${docBtn(c, h.n)}</summary><p>${esc(h.t)}</p></details>`).join('')}` : ''}${feiticosPlay(c, k)}`,
  habs: c => [['Origem', originText(c).filter(e => /CARACTER|:/.test(e.n)).map(e => ({ n: tc(e.n), t: e.t, src: fonte(e) }))], ['Habilidades de especialização', c.habs], ['Talentos', c.talentos], ['Aptidões amaldiçoadas', c.aptidoes], ['Votos de restrição', c.votos.map(v => ({ n: v.nome + ' (' + v.peso + ')', t: v.desc }))]].filter(g => g[1].length).map(g => `<h3>${g[0]}</h3>${g[1].map(h => `<details class="rule"><summary>${esc(h.n)} <span class="src">${esc(h.src || '')}</span>${docBtn(c, h.n)}</summary><p>${esc(h.t)}</p></details>`).join('')}`).join('') || '<p class="muted">Nada registrado. Adicione no passo Habilidades.</p>',
  inv: c => `${c.inv.length ? `<table class="tbl"><thead><tr><th>Item</th><th>Qtd.</th><th>Espaços</th><th>Descrição</th></tr></thead><tbody>${c.inv.map(i => `<tr><td>${esc(i.nome)}${docBtn(c, i.nome)}</td><td>${i.qtd}</td><td>${i.peso}</td><td>${esc(i.desc)}</td></tr>`).join('')}</tbody></table><p class="muted">Espaços ocupados: ${c.inv.reduce((s, i) => s + (+i.peso || 0) * (+i.qtd || 0), 0)}</p>` : '<p class="muted">Inventário vazio.</p>'}`,
  notas: c => field('Diário e anotações de sessão', 'notas', c.notas, { area: 14 }),
  docs: c => `<div class="row"><button class="btn" data-act="docs-open" data-id="${c.id}">Abrir a gaveta de documentos</button></div>${docsSummary(c)}`,
};
function feiticosPlay(c, k) {
  /* F9: as Forjas entram pelas seções "feiticos-play-*" (antes, replace no HTML pronto) */
  if (!c.feiticos.length) return fmExt.secoes('feiticos-play-vazio', c, k);
  const bb = fmExt.secoes('feiticos-play-botoes', c, k);
  return `<section class="blk"><h3>${c.origem === 'restringido' ? 'Técnicas' : 'Feitiços'}</h3>${bb ? `<div class="ff-blk-b">${bb}</div>` : ''}${c.feiticos.map((f, i) => `<details class="rule spell"><summary><b>${esc(f.nome)}</b> <span class="src">${isNaN(f.nivel) ? esc(f.nivel) : 'Nv ' + f.nivel} · ${esc(feitCusto(c, f))} ${k.peName}${f.marca && c.origem === 'inato' ? ' · Marca Registrada' : ''} · ${esc(f.acao)}${f.dano ? ' · ' + esc(f.dano) : ''}</span>${docBtn(c, f.nome)}</summary>
    <p class="pre">${esc(f.desc)}</p>${f.regra ? `<div class="spell-regra"><h4>Regra própria</h4><p class="pre">${esc(f.regra)}</p></div>` : ''}<p class="muted">${[f.alcance ? 'Alcance: ' + esc(f.alcance) : '', f.tr && f.tr !== 'ataque' ? `TR de ${esc(f.tr)} CD ${k.cdTec.total}` : ''].filter(Boolean).join(' · ')}</p>
    <div class="row wrap"><button class="btn sm" data-act="cast" data-i="${i}">${+f.pe ? `Conjurar (−${esc(f.pe)} ${k.peName})` : 'Conjurar (sem custo)'}</button>${fmExt.secoesInv('feiticos-play-depois-conjurar', c, k, f, i)}${f.tr === 'ataque' ? `<button class="btn sm ghost" data-act="roll20" data-b="${k.atkTec.total}" data-l="${esc(f.nome)}">Ataque ${sig(k.atkTec.total)}</button>` : ''}${f.dano ? `<button class="btn sm ghost" data-act="rollx" data-x="${esc(f.dano)}" data-l="${esc(f.nome)}: ${esc(f.tipo || 'dano')}">Rolar ${esc(f.dano)}</button>` : ''}</div></details>`).join('')}</section>`;
}
function sukunaBox(c, k) {
  const cd = 20 + 2 * (S.ui.dedosVez || 1), vt = c.trs['Vontade'] || 0, rod = Math.min(10, (vt === 2 ? 3 : vt === 1 ? 5 : 10) + Math.floor((+c.dedos || 0) / 3));
  return `<section class="blk suk"><h3>Receptáculo do Rei</h3><label class="fld"><span>Dedos consumidos</span><input type="number" min="0" max="20" data-bind="dedos" value="${c.dedos || 0}"></label>
  <label class="fld"><span>Dedos ingeridos de uma vez</span><input type="number" min="1" max="20" value="${S.ui.dedosVez || 1}" data-dedos></label>
  <p class="muted">CD ${cd} para Fortitude e Vontade. Se dominar, Sukuna controla por ${rod} rodada(s). O primeiro dedo domina sem teste.</p>
  <button class="btn sm" data-act="sukuna" data-cd="${cd}" data-f="${k.tr['Fortitude'].total}" data-v="${k.tr['Vontade'].total}" data-rod="${rod}">Teste de dominação</button>${S.ui.suk ? `<p class="note">${esc(S.ui.suk)}</p>` : ''}</section>`;
}
A.tab = el => { S.ui.tab = el.dataset.t; render(); };
A.roll20 = (el, ev) => rollD20(+el.dataset.b, el.dataset.l, ev.shiftKey ? 'v' : ev.altKey ? 'd' : S.ui.hold || '');
A.rollx = el => rollDice(el.dataset.x.replace(/\+-/g, '-'), el.dataset.l);
A['form:hp'] = (f, d) => { const c = curEnt(), k = calcChar(c), r = c.rec; let v = Math.abs(+d.get('v') || 0); const kind = d.get('k') || (document.activeElement && /^(dano|cura|temp)$/.test(document.activeElement.value) ? document.activeElement.value : 'dano'); if (!v) return; let msg = [];
  if (r.pv == null) r.pv = k.pv.total;
  if (kind === 'dano') msg = danoPV(c, k, v); else if (kind === 'cura') { const antes = r.pv; r.pv = Math.min(k.pv.total, r.pv + v); if (antes <= 0 && r.pv > 0) { r.ds = 0; msg.push('estabilizado pela cura (LR p.313)'); } } else r.pvt = Math.max(r.pvt || 0, v);
  save(c); render(); if (msg.length) toast(msg.join(' · ')); };
/* dano com as regras das Portas da Morte (LR p.313) e da Exaustão 4 (LR p.324) */
function danoPV(c, k, v) { const r = c.rec, msg = []; const antes = r.pv ?? k.pv.total; const t = Math.min(r.pvt || 0, v); r.pvt = (r.pvt || 0) - t; const liq = v - t; r.pv = antes - liq; if (liq <= 0) return msg;
  if (antes <= 0) { r.df = Math.min(3, (r.df || 0) + 1); msg.push('dano nas Portas da Morte: 1 falha (LR p.313)'); }
  else if (r.pv <= 0) { if ((+r.exa || 0) >= 4) { r.df = Math.max(+r.df || 0, 2); msg.push('Portas da Morte com 2 falhas por causa da Exaustão 4 (LR p.324)'); } else msg.push('Portas da Morte: role o teste de morte no começo do turno (LR p.313)'); }
  if (r.pv < 0 && -r.pv > k.pv.total) { r.morto = 1; r.df = 3; msg.push('dano massivo: a vida negativa passou do máximo e o personagem morre sem passar pelas Portas da Morte (LR p.313)'); }
  else if ((r.df || 0) >= 3) { r.morto = 1; msg.push('três falhas: o personagem morre (LR p.313)'); }
  if (v >= Math.max(50, Math.ceil(k.pv.total / 2))) msg.push('Ferimento Complexo: o ataque causou metade da vida máxima ou mais, mínimo 50 (LR p.313)');
  return msg; }
A.pe = el => { const c = curEnt(), k = calcChar(c); c.rec.pe = clamp(c.rec.pe + +el.dataset.v, 0, k.pe.total + 99); save(c); render(); };
A.cast = el => { const c = curEnt(), f = c.feiticos[+el.dataset.i], k = calcChar(c), custo = feitCusto(c, f); if (c.rec.pe == null) c.rec.pe = k.pe.total; if (c.rec.pe < custo) { toast(`${k.peName} insuficiente: ${f.nome} custa ${custo} e você tem ${c.rec.pe}.`); return; } c.rec.pe -= custo; save(c); logRoll(f.nome, `Conjurado · ${custo ? `−${custo} ${k.peName}` : 'sem custo'}${custo !== (+f.pe || 0) ? ' (Marca Registrada, LR p.27)' : ''}`, c.rec.pe, ''); if (f.nivel === 'Dom') domainFx(f.nome); render(); };
function domainFx(n) { const d = document.createElement('div'); d.className = 'domain'; d.innerHTML = `<span>領域展開</span><b></b>`; d.querySelector('b').textContent = n; document.body.appendChild(d); setTimeout(() => d.remove(), 2400); }
/* descansos (LR p.335): o longo recupera PV, dados de vida, PE e usos; o curto, metade do máximo de PE para todos. Nenhum dos dois remove condições. */
A.rest = el => { const c = curEnt(), k = calcChar(c), r = c.rec; if (r.pe == null) r.pe = k.pe.total; if (el.dataset.k === 'longo') { r.pv = k.pv.total; r.pe = Math.max(r.pe, k.pe.total); r.pvt = 0; r.dvg = {}; toast(`Descanso longo: PV, ${k.peName} e dados de vida restaurados. As condições continuam, cada uma com a própria duração.`); } else { const g = Math.max(0, Math.min(k.pe.total, r.pe + Math.floor(k.pe.total / 2)) - r.pe); r.pe += g; toast(`Descanso curto: +${g} ${k.peName} recuperados (metade do máximo, LR p.335). Gaste dados de vida para curar PV.`); } save(c); render(); };
A['dv-gastar'] = el => { const c = curEnt(), k = calcChar(c), r = c.rec, dv = k.dv; if (!dv) return; r.dvg = r.dvg || {}; const livres = d => (dv.dados[d] || 0) - (+r.dvg[d] || 0);
  const d = +el.dataset.d && livres(+el.dataset.d) > 0 ? +el.dataset.d : Object.keys(dv.dados).map(Number).sort((a, b) => b - a).find(x => livres(x) > 0); if (!d) { toast('Sem dados de vida disponíveis: eles voltam no descanso longo (LR p.335).'); return; }
  if (r.pv == null) r.pv = k.pv.total; const rol = 1 + Math.floor(Math.random() * d), cura = Math.max(0, rol + k.M.CON); r.dvg[d] = (+r.dvg[d] || 0) + 1; r.pv = Math.min(k.pv.total, r.pv + cura);
  save(c); logRoll('Dado de vida', `d${d} = ${rol} ${sig(k.M.CON)} (Constituição) → +${cura} PV`, cura, ''); render(); };
A['cond-del'] = el => { const c = curEnt(); c.conds.splice(+el.dataset.i, 1); save(c); render(); };
A['cond-tick'] = () => { const c = curEnt(); c.conds = c.conds.map(x => x.r ? { ...x, r: x.r - 1 } : x).filter(x => x.r !== 0 || x.perm); save(c); render(); };
document.addEventListener('change', ev => { const el = ev.target; if (el.dataset.cond != null && el.value) { const c = curEnt(); (c.conds = c.conds || []).push({ n: el.value, r: 0, perm: 1 }); save(c); render(); } if (el.dataset.dedos != null) { S.ui.dedosVez = clamp(+el.value || 1, 1, 20); render(); } });
A.sukuna = el => { const d = el.dataset, f = 1 + Math.floor(Math.random() * 20) + +d.f, v = 1 + Math.floor(Math.random() * 20) + +d.v, cd = +d.cd; const pf = f >= cd, pv = v >= cd;
  S.ui.suk = `Fortitude ${f}, Vontade ${v} contra CD ${cd}. ` + (pf && pv ? 'Você mantém o controle por completo e suprime Sukuna.' : pv ? 'Sukuna assume o corpo, mas você interfere: ele tem desvantagem nas rolagens e, uma vez por rodada, você pode forçar um teste de Vontade para cancelar uma ação dele.' : `Sukuna assume o controle por ${d.rod} rodada(s). O Narrador passa a controlar o personagem.`);
  logRoll('Dominação de Sukuna', `Fortitude ${f} · Vontade ${v}`, cd, pf && pv ? '' : 'fail'); render(); };
/* segurar ~0,55 s num teste rola com vantagem; cancela se o dedo andar (rolagem da página) ou o toque for cancelado */
let holdT, holdXY = null; const holdPara = () => { clearTimeout(holdT); holdXY = null; };
document.addEventListener('pointerdown', ev => { const el = ev.target.closest('[data-act="roll20"]'); if (!el || ev.pointerType === 'mouse') return; holdXY = [ev.clientX, ev.clientY]; holdT = setTimeout(() => { holdXY = null; S.ui.hold = 'v'; toast('Solte para rolar com vantagem'); }, 550); });
document.addEventListener('pointermove', ev => { if (holdXY && Math.hypot(ev.clientX - holdXY[0], ev.clientY - holdXY[1]) > 8) holdPara(); }, { passive: true });
document.addEventListener('pointercancel', () => { holdPara(); S.ui.hold = ''; });
window.addEventListener('scroll', holdPara, { passive: true, capture: true });
document.addEventListener('pointerup', () => { holdPara(); setTimeout(() => S.ui.hold = '', 50); });
A['ch-copy'] = () => { const c = curEnt(), k = calcChar(c);
  const t = `**${c.nome || 'Sem nome'}** — ${ORIGENS[c.origem].n}, ${specLabel(c)}, nível ${k.n} (${k.grau})\nPV ${k.pv.total} | ${k.peName} ${k.pe.total} | Defesa ${k.def.total} | Deslocamento ${k.desl.total} m | BT +${k.bt}\n${ATTRS.map(([a]) => `${a} ${k.A[a]} (${sig(k.M[a])})`).join(' · ')}\nTRs: ${TRS.map(([p]) => `${p} ${sig(k.tr[p].total)}`).join(', ')}\nIniciativa ${sig(k.ini.total)} | Atenção ${k.aten.total} | CD ${k.cdTec.total}\nPerícias treinadas: ${PERICIAS.filter(([p]) => (c.pericias[p] || {}).t).map(([p]) => `${p} ${sig(k.per[p].total)}`).join(' ✦ ') || '—'}\n${c.ataques.length ? 'Ataques: ' + c.ataques.map(a => `${a.nome} ${sig(k.M[a.attr] + k.half + (a.tr ? k.bt : 0) + (+a.bonus || 0))} (${a.dano})`).join(' ✦ ') + '\n' : ''}${c.tecnica.nome ? 'Técnica: ' + c.tecnica.nome + '\n' : ''}${c.feiticos.length ? 'Feitiços: ' + c.feiticos.map(f => `${f.nome} (${f.pe} PE)`).join(' ✦ ') + '\n' : ''}${[['Habilidades', c.habs], ['Talentos', c.talentos], ['Aptidões', c.aptidoes]].filter(g => g[1].length).map(g => g[0] + ': ' + g[1].map(h => h.n).join(' ✦ ')).join('\n')}`;
  copyText(t, 'Ficha copiada em texto'); };

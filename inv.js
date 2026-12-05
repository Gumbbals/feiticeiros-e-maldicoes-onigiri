/* Inventário no estilo do C.R.I.S., com as regras de Inventário e Carregamento do LR (p.129–141) */
'use strict';
const INVT = [['arma', 'Arma'], ['uniforme', 'Uniforme'], ['escudo', 'Escudo'], ['especial', 'Item especial'], ['kit', 'Kit de ferramentas'], ['consumivel', 'Consumível'], ['outro', 'Outro']];
const GRAU_COTA = { '4° Grau': [2, 0, 0, 0], '3° Grau': [3, 1, 0, 0], '2° Grau': [3, 2, 1, 0], '1° Grau': [3, 3, 2, 1], 'Grau Especial': [Infinity, 4, 3, 2] };
const UNIF = { '': ['Uniforme comum', 0, 0, 0, 0], leve: ['Revestimento Leve', 2, 0, 1, 0], medio: ['Revestimento Médio', 4, -2, 2, 2], robusto: ['Revestimento Robusto', 6, -4, 3, 4], medida: ['Sob Medida', 1, 0, 2, 0] };
const ESC = { pequeno: ['Escudo Pequeno', 2, 0, 2, '1d3'], leve: ['Escudo Leve', 2, -1, 1, '1d4'], medio: ['Escudo Médio', 4, -2, 2, '1d6'], pesado: ['Escudo Pesado', 6, -4, 3, '1d8'] };
const invOf = c => (c.inv || []).map(i => ({ tipo: 'outro', custo: 0, qtd: 1, peso: 1, ...i }));
function invCarga(c, k) { const lim = 8 + 2 * k.M.FOR; const uso = invOf(c).reduce((s, i) => s + (+i.peso || 0) * (+i.qtd || 0), 0); return { lim, uso: +uso.toFixed(1), max: lim * 2, sobre: uso > lim }; }
function weaponRows() { const out = []; S.cat.filter(e => e.b === 'LR' && /^TABELA DE ARMAS/.test(e.n)).forEach(e => (e.tab || []).forEach(t => { let sub = ''; t.slice(1).forEach(r => { if (r.length === 1 || r.slice(1).every(x => !x)) { sub = (r[0] || '').replace(/^§ /, ''); return; } out.push({ nome: r[0], dano: r[1], crit: r[2], prop: r[3], peso: r[4] === '-' ? 0 : +String(r[4]).replace(',', '.') || 1, custo: +r[5] || 0, grupo: r[6], sub: sub || 'Corpo a corpo', tab: e.n.replace('TABELA DE ', '') }); }); })); return out; }

/* efeitos do inventário: uniforme e escudo equipados, sobrecarga */
fmExt.filtro('calcChar', 'inv:calcInv', function (k, c) { const L = invOf(c);
  L.filter(i => i.eq).forEach(i => {
    if (i.tipo === 'uniforme') { const u = UNIF[i.rev || ''] || UNIF['']; if (u[1]) addP(k.def, `${i.nome || u[0]} (uniforme)`, u[1]); if (u[2]) PERICIAS.filter(p => p[1] === 'DES').forEach(([p]) => addP(k.per[p], `Penalidade de ${i.nome || u[0]}`, u[2])); if (i.rev === 'medida') ['Acrobacia', 'Furtividade'].forEach(p => addP(k.per[p], `${i.nome || u[0]} (Sob Medida, LR p.140)`, 2)); }
    if (i.tipo === 'escudo') { const s = ESC[i.esc] || null; const rd = s ? s[1] : +i.rd || 0; if (rd) addP(k.rd, `${i.nome || 'Escudo'} (escudo)`, rd); const pen = s ? s[2] : 0; if (pen) PERICIAS.filter(p => p[1] === 'DES').forEach(([p]) => addP(k.per[p], `Penalidade de ${i.nome || 'escudo'}`, pen)); }
    if (+i.def && i.tipo !== 'uniforme') addP(k.def, `${i.nome} (equipado)`, +i.def);
    if (+i.rd && i.tipo !== 'escudo') addP(k.rd, `${i.nome} (equipado)`, +i.rd);
  });
  const cg = invCarga(c, k); k.carga = cg;
  if (cg.sobre) { addP(k.def, 'Sobrecarregado', -5); addP(k.desl, 'Sobrecarregado', -Math.min(4.5, k.desl.total)); }
  return k; });

function invHtml(c, k, edit) {
  const L = invOf(c), cg = k.carga || invCarga(c, k), q = (S.ui.invq || '').toLowerCase(), cota = GRAU_COTA[k.grau] || [2, 0, 0, 0];
  const usoC = [1, 2, 3, 4].map(n => L.filter(i => +i.custo === n).reduce((s, i) => s + (+i.qtd || 1), 0));
  const box = (l, v, cls) => `<div class="cv-box ${cls || ''}"><span>${l}</span><b>${v}</b></div>`;
  const resumo = i => i.tipo === 'arma' ? `<em>Dano:</em> ${esc(i.dano || '—')} <em>Crítico:</em> ${esc(i.crit || '20')}` : i.tipo === 'uniforme' ? `<em>Defesa:</em> ${sig((UNIF[i.rev || ''] || UNIF[''])[1])}` : i.tipo === 'escudo' ? `<em>RD:</em> ${(ESC[i.esc] || [0, +i.rd || 0])[1]}` : `<em>Custo:</em> ${i.custo || 0} <em>Espaços:</em> ${i.peso ?? 1}`;
  const items = L.map((i, n) => [i, n]).filter(([i]) => !q || (i.nome + ' ' + (i.desc || '') + ' ' + (i.prop || '')).toLowerCase().includes(q));
  const grupos = INVT.map(([t, l]) => [l, items.filter(([i]) => i.tipo === t)]).filter(g => g[1].length);
  const card = ([i, n]) => `<details class="cv-item ${i.eq ? 'eq' : ''}"><summary><span class="cv-chev" aria-hidden="true"></span><div class="cv-t"><b>${esc(i.nome || 'Item sem nome')}${+i.qtd > 1 ? ` <i>×${i.qtd}</i>` : ''}</b><span>${resumo(i)}</span></div>
      ${['arma', 'uniforme', 'escudo'].includes(i.tipo) || +i.def || +i.rd ? `<label class="cv-eq" title="Equipar"><input type="checkbox" data-bind="inv.${n}.eq" ${i.eq ? 'checked' : ''} aria-label="Equipar ${esc(i.nome)}"><span>${i.eq ? 'Equipado' : 'Equipar'}</span></label>` : ''}</summary>
    <div class="cv-body">
      ${edit === false ? `<p class="cv-meta">${esc(INVT.find(t => t[0] === i.tipo)[1])} · Custo ${i.custo || 0} · ${i.peso ?? 1} espaço(s)${i.prop ? ' · ' + esc(i.prop) : ''}</p><p class="pre">${esc(i.desc || '')}</p>` : `
      <div class="grid3">${field('Nome', `inv.${n}.nome`, i.nome)}${field('Tipo', `inv.${n}.tipo`, i.tipo, { opts: INVT })}${field('Quantidade', `inv.${n}.qtd`, i.qtd, { type: 'number', min: 0 })}
      ${field('Custo', `inv.${n}.custo`, i.custo, { opts: [[0, 'Sem custo'], 1, 2, 3, 4] })}${field('Espaços', `inv.${n}.peso`, i.peso, { opts: [[0, '0'], [0.5, '½'], [1, '1'], [2, '2'], [4, '4']] })}
      ${i.tipo === 'arma' ? field('Dano', `inv.${n}.dano`, i.dano, { ph: '1d8 Ct' }) + field('Crítico', `inv.${n}.crit`, i.crit, { ph: '19' }) + field('Propriedades', `inv.${n}.prop`, i.prop) + field('Grupo', `inv.${n}.grupo`, i.grupo) : ''}
      ${i.tipo === 'uniforme' ? field('Revestimento', `inv.${n}.rev`, i.rev || '', { opts: Object.entries(UNIF).map(([v, u]) => [v, `${u[0]} (Defesa ${sig(u[1])}${u[2] ? ', ' + u[2] + ' em perícias de Destreza' : ''})`]) }) : ''}
      ${i.tipo === 'escudo' ? field('Escudo', `inv.${n}.esc`, i.esc || '', { opts: [['', 'Outro (RD abaixo)'], ...Object.entries(ESC).map(([v, s]) => [v, `${s[0]} (RD ${s[1]}${s[2] ? ', ' + s[2] + ' em Destreza' : ''})`])] }) : ''}
      ${!['uniforme'].includes(i.tipo) ? field('Bônus na Defesa', `inv.${n}.def`, i.def || 0, { type: 'number' }) : ''}${!(i.tipo === 'escudo' && i.esc) ? field('RD', `inv.${n}.rd`, i.rd || 0, { type: 'number' }) : ''}</div>
      ${field('Descrição e efeitos', `inv.${n}.desc`, i.desc || '', { area: 3 })}`}
      <div class="row wrap">${i.tipo === 'arma' ? `<button class="btn sm" data-act="inv-atk" data-i="${n}">Usar como ataque</button>` : ''}${i.tipo === 'consumivel' && +i.qtd > 0 ? `<button class="btn sm ghost" data-act="inv-usar" data-i="${n}">Usar um (−1)</button>` : ''}<button class="btn ghost sm" data-act="li-del" data-path="inv" data-i="${n}">Remover</button></div></div></details>`;
  return `<section class="cv-inv">
    <div class="cv-top">${box('Grau', k.grau)}${box('Carga', `${cg.uso} / ${cg.lim}`, cg.sobre ? 'bad' : '')}${box('Carga máx.', cg.max)}</div>
    <div class="cv-lims"><span class="cv-l">Itens por missão</span>${[0, 1, 2, 3].map(j => `<div class="cv-box ${usoC[j] > cota[j] ? 'bad' : ''}"><span>Custo ${j + 1}</span><b>${usoC[j]} / ${cota[j] === Infinity ? '∞' : cota[j]}</b></div>`).join('')}</div>
    ${cg.sobre ? `<p class="note danger">Sobrecarregado: −5 na Defesa e −4,5 m de Deslocamento (já aplicados). ${cg.uso > cg.max ? 'Acima do dobro do limite: é impossível carregar tudo isso.' : ''} <span class="src">LR p.129</span></p>` : ''}
    <div class="row wrap cv-acts"><input class="cv-q" data-search="invq" value="${esc(S.ui.invq || '')}" placeholder="Filtrar itens" aria-label="Filtrar itens"><button class="btn sm" data-act="inv-livro">Adicionar do livro</button><button class="btn sm ghost" data-act="li-add" data-path="inv" data-tpl='{"nome":"Novo item","tipo":"especial","custo":1,"qtd":1,"peso":1,"desc":""}'>Item próprio</button><button class="btn sm ghost" data-act="go" data-r="forja">Forja</button></div>
    ${grupos.map(([l, g]) => `<h3 class="cv-g">${l}</h3>${g.map(card).join('')}`).join('') || `<p class="muted">${q ? 'Nenhum item com esse nome.' : 'Inventário vazio. Comece pelo uniforme e pelos dois itens de custo 1 do equipamento inicial (LR p.130).'}</p>`}
    <p class="muted sm">Limite: 8 espaços + o dobro do modificador de Força. Itens por missão seguem o grau (LR p.130).</p></section>`;
}
AFTER['search:invq'] = () => { const el = document.activeElement, pos = el && el.selectionStart; render(); const n = $('.cv-q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { fmLog('inv.js:50', e); } } };
A['inv-livro'] = () => { const W = weaponRows(); const g = S.ui.invg || 'arma';
  const lists = { arma: W.map((w, i) => [i, `${w.nome}`, `${w.dano} · crít. ${w.crit} · ${w.peso} esp. · custo ${w.custo} · ${w.sub}`]), uniforme: Object.entries(UNIF).map(([v, u]) => [v, u[0], `Defesa ${sig(u[1])} · custo ${u[3]} · ${u[4]} esp.`]), escudo: Object.entries(ESC).map(([v, s]) => [v, s[0], `RD ${s[1]} · penalidade ${s[2]} · custo ${s[3]} · dano ${s[4]}`]) };
  modal(`<h3>Adicionar do livro</h3><div class="seg">${[['arma', 'Armas'], ['uniforme', 'Uniformes'], ['escudo', 'Escudos']].map(([v, l]) => `<button class="${g === v ? 'on' : ''}" data-act="inv-lg" data-g="${v}">${l}</button>`).join('')}</div>
  <div class="pick-list">${lists[g].map(([v, n, d]) => `<button class="pick-it" data-act="inv-add-livro" data-g="${g}" data-v="${v}"><b>${esc(n)}</b><span>${esc(d)}</span></button>`).join('')}</div><p class="src">LR p.132–141</p>`, 'wide'); };
A['inv-lg'] = el => { S.ui.invg = el.dataset.g; A['inv-livro'](); };
A['inv-add-livro'] = el => { const c = curEnt(); c.inv = c.inv || []; const g = el.dataset.g, v = el.dataset.v; let it;
  if (g === 'arma') { const w = weaponRows()[+v]; it = { nome: w.nome, tipo: 'arma', dano: w.dano, crit: w.crit, prop: w.prop, peso: w.peso, custo: w.custo, grupo: w.grupo, qtd: 1, desc: `${w.tab.toLowerCase()} · ${w.sub}` }; }
  if (g === 'uniforme') { const u = UNIF[v]; it = { nome: u[0] === 'Uniforme comum' ? 'Uniforme' : 'Uniforme · ' + u[0], tipo: 'uniforme', rev: v, custo: u[3], peso: u[4], qtd: 1, desc: '' }; }
  if (g === 'escudo') { const s = ESC[v]; it = { nome: s[0], tipo: 'escudo', esc: v, custo: s[3], peso: 2, qtd: 1, desc: `Dano ${s[4]} ao atacar com o escudo; sem RD até o seu próximo turno.` }; }
  c.inv.push(it); save(c); el.classList.add('done'); el.querySelector('span').textContent = 'Adicionado'; S.ui.dirty = true; };
/* atributo da arma (LR p.279, p.135 e p.305): corpo a corpo usa Força, ou Destreza com Fineza; a distância usa Destreza; arremesso, Força ou Destreza. "Marcial" não troca o atributo. Nunca o atributo da técnica. */
const invAtkAttr = (i, k) => { const cls = String(i.desc || ''), dist = /dist[âa]ncia/i.test(cls) || (!/arremesso|corpo a corpo/i.test(cls) && /recarga/i.test(i.prop || '')), arr = /arremesso/i.test(cls), melhor = k.M.DES > k.M.FOR ? 'DES' : 'FOR';
  return dist ? 'DES' : arr || /fineza/i.test(i.prop || '') ? melhor : 'FOR'; };
A['inv-atk'] = el => { const c = curEnt(), i = c.inv[+el.dataset.i]; const d = String(i.dano || '1d6').match(/^[\dd+\/ ]+/); const k = calcChar(c); c.ataques.push({ nome: i.nome, attr: invAtkAttr(i, k), dano: (d ? d[0].split('/')[0] : '1d6').trim(), crit: parseInt(i.crit, 10) || 20, tr: 1, bonus: 0, tipo: (String(i.dano).match(/(Ct|Pf|Im)\b/) || [''])[0] }); save(c); toast(`${i.nome} virou um ataque. Confira o treinamento na edição.`); render(); };
A['inv-usar'] = el => { const c = curEnt(), i = c.inv[+el.dataset.i]; i.qtd = Math.max(0, (+i.qtd || 0) - 1); save(c); toast(`${i.nome}: restam ${i.qtd}`); render(); };
TAB.inv = (c, k) => invHtml(c, k, true);
/* F9: o passo Equipamento abre a seção "passo-equip-inventario" e esta troca a lista simples pelo inventário completo */
fmExt.secao('passo-equip-inventario', 'inv:inventario', c => { const k = calcChar(c); return `<section class="blk"><header class="blk-h"><h3>Inventário</h3></header>${invHtml(c, k, true)}</section>`; });

/* Feitiços Passivos reduzem o máximo de energia amaldiçoada no dobro do nível do feitiço (Livro p.235: todo Passivo tem nível de 0 a 5).
   Vale para os gravados pela Forja, para os editados à mão com Ação "Passivo" e para os com Nível "Passivo" (o nível numérico fica em nvPas).
   Nível 0 não reduz. Sem nível numérico não reduz: a ficha mostra o aviso pedindo o nível. */
const invPassivo = f => !!f && (/^passiv/i.test(String(f.acao || '')) || /^passiv/i.test(String(f.tipo || '')) || f.nivel === 'Pas');
const invNvPassivo = f => { const n = parseInt(f.nivel === 'Pas' ? f.nvPas : f.nivel, 10); return n >= 0 && n <= 5 ? n : null; };
const invPasSemNivel = c => (c && Array.isArray(c.feiticos) ? c.feiticos : []).filter(f => invPassivo(f) && invNvPassivo(f) == null);
fmExt.filtro('calcChar', 'inv:pePassivos', function (k, c) {
  if (!k || !k.pe || !c || !Array.isArray(c.feiticos)) return k;
  c.feiticos.forEach(f => { if (!invPassivo(f)) return;
    const nv = invNvPassivo(f); if (!(nv > 0)) return;
    addP(k.pe, `Feitiço Passivo: ${f.nome || 'sem nome'} (nível ${nv})`, -2 * nv, 'LR p.235'); });
  if (k.pe.total < 0) k.pe.total = 0;
  return k; });
const INV_PAS_AV = fs => `<p class="note inv-pas-av">Feitiço Passivo sem nível: ${fs.map(f => esc(f.nome || 'sem nome')).join(', ')}. Todo Passivo tem nível de 0 a 5 e reduz o PE máximo em 2 × o nível; escolha o nível na edição do feitiço. <span class="src">LR p.235</span></p>`;
/* edição: com Nível "Passivo", pede o nível numérico (0 a 5) */
fmExt.secao('feiticos-edit-antes-remover', 'inv:nvPas', (c, f, i, bn) => f && f.nivel === 'Pas' ? `<label class="fld inv-nvpas"><span>Nível do Passivo (reduz o PE máximo em 2 × o nível, LR p.235)</span><select ${bn || 'data-bind'}="feiticos.${i}.nvPas" data-rerender><option value="" ${f.nvPas == null || f.nvPas === '' ? 'selected' : ''}>Escolha o nível</option>${[0, 1, 2, 3, 4, 5].map(n => `<option value="${n}" ${String(f.nvPas) === String(n) ? 'selected' : ''}>Nível ${n}</option>`).join('')}</select></label>` : '');
/* ficha em jogo: aviso no topo da lista de feitiços */
fmExt.secao('feiticos-play-botoes', 'inv:pasAviso', c => { const fs = invPasSemNivel(c); return fs.length ? INV_PAS_AV(fs) : ''; });

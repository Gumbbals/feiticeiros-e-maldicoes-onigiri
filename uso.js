/* uso.js: frente D (uso do Firebase sem lotar). Medidor e triagem do painel do dono; entra sob demanda pelo botão
   "Abrir o medidor de uso" do painel do dono (wave8.js), só para a conta do dono (DONO_UID / donoSite() nas regras).
   Limites do plano gratuito (Spark), conferidos na documentação oficial em 30/11/2026:
   - Firestore: 1 GiB armazenado; 50.000 leituras, 20.000 gravações e 20.000 exclusões por dia (zeram por volta da meia-noite
     do horário do Pacífico); 10 GiB/mês de saída. firebase.google.com/docs/firestore/quotas
   - Hosting: 10 GB armazenados e 10 GB/mês de transferência. firebase.google.com/docs/hosting/usage-quotas-pricing
   - Authentication: 100 contas novas por hora por IP; e-mails de redefinir senha 150/dia. firebase.google.com/docs/auth/limits
   Medição barata: count() (1 leitura a cada 1.000 entradas de índice; firebase.google.com/docs/firestore/query-data/aggregation-queries)
   e amostras de 2 ou 3 documentos por coleção, pela API REST com o token do dono (as regras valem igual; o SDK compat 10.14.1 não
   tem count()). O medidor conta as próprias leituras. O site não consegue ler o contador diário de leituras/gravações do projeto
   (isso só existe no Console), então o alerta de 70%/90% é do armazenamento estimado e do gasto do próprio medidor.
   Triagem sozinha (só lixo comprovado): pedaços de imagem órfãos e registros das mesas além dos USO.LOG_N últimos.
   Com confirmação do dono na tela: arquivar (baixar) e apagar links e mesas sem uso. Nunca toca em users/{uid}/fichas.
   Prefixo: uso. */
'use strict';
const USO = {
  COTA: { arm: 1073741824, leit: 50000, grav: 20000, excl: 20000 },
  COLS: [['shared', 0, 'Links e mesas (raiz)'], ['fichas', 1, 'Fichas nas contas'], ['img', 1, 'Pedaços de imagem'], ['log', 1, 'Registros das mesas'], ['tokens', 1, 'Tokens'],
    ['props', 1, 'Objetos'], ['textos', 1, 'Textos do mapa'], ['estado', 1, 'Cena e névoa'], ['gm', 1, 'Ramo do mestre'], ['efem', 1, 'Presença'], ['pedidos', 1, 'Pedidos'], ['cota', 1, 'Cotas dos jogadores']],
  SUB: ['tokens', 'props', 'textos', 'estado', 'gm', 'log', 'img', 'efem', 'pedidos', 'cota'],
  LOG_N: 100, DIAS: 90, PAG: 300, MESAS: 20, gasto: { leit: 0, excl: 0 }, inativas: [], marcadas: new Set(), arquivo: new Map(), ocupado: '', rel: null
};
const USO_K = 'fm:uso', usoDia = 864e5;

/* ---------- API REST do Firestore (com o token do dono) ---------- */
async function usoBase() { const a = store.fb && store.fb.auth, u = a && a.currentUser;
  if (!u || !ehDono()) throw new Error('Entre na conta do dono para medir.');
  const p = ((a.app && a.app.options) || {}).projectId; if (!p) throw new Error('Projeto do Firebase não encontrado.');
  return { url: `https://firestore.googleapis.com/v1/projects/${p}/databases/(default)/documents`, tk: await u.getIdToken() }; }
async function usoPost(caminho, corpo) { const b = await usoBase();
  const r = await fetch(b.url + caminho, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + b.tk }, body: JSON.stringify(corpo) });
  let j = null; try { j = await r.json(); } catch (e) { fmLog('uso.js:json', e); }
  if (!r.ok) throw new Error((j && (j.error || (j[0] && j[0].error)) || {}).message || 'HTTP ' + r.status); return j; }
const usoF = (campo, op, v) => ({ fieldFilter: { field: { fieldPath: campo }, op, value: v } });
const usoNome = n => String(n).split('/documents/')[1] || '';
async function usoConta(col, todos, pai, where) { const q = { from: [{ collectionId: col, allDescendants: !!todos }] }; if (where) q.where = where;
  const r = await usoPost((pai || '') + ':runAggregationQuery', { structuredAggregationQuery: { structuredQuery: q, aggregations: [{ alias: 'n', count: {} }] } });
  const f = (((r || [])[0] || {}).result || {}).aggregateFields || {}, n = +((f.n || {}).integerValue || 0);
  USO.gasto.leit += Math.max(1, Math.ceil(n / 1000)); return n; }
async function usoBusca(col, todos, pai, o) { o = o || {}; const q = { from: [{ collectionId: col, allDescendants: !!todos }], limit: o.limit || 3 };
  if (o.campos) q.select = { fields: (o.campos.length ? o.campos : ['__name__']).map(f => ({ fieldPath: f })) };
  if (o.where) q.where = o.where; if (o.ordem) q.orderBy = o.ordem.map(([f, d]) => ({ field: { fieldPath: f }, direction: d || 'ASCENDING' }));
  if (o.depois) q.startAt = { values: [{ referenceValue: o.depois }], before: false };
  const D = (await usoPost((pai || '') + ':runQuery', { structuredQuery: q }) || []).filter(x => x && x.document).map(x => x.document);
  USO.gasto.leit += Math.max(1, D.length); return D; }
/* existe? (máscara mínima, 1 leitura por nome, mesmo quando falta) */
async function usoExiste(nomes) { const S2 = new Set(); for (let i = 0; i < nomes.length; i += 100) { const L = nomes.slice(i, i + 100);
    const r = await usoPost(':batchGet', { documents: L, mask: { fieldPaths: ['n'] } }); USO.gasto.leit += L.length;
    (r || []).forEach(x => { if (x && x.found) S2.add(x.found.name); }); } return S2; }
async function usoApaga(nomes) { let n = 0; for (let i = 0; i < nomes.length; i += 400) { const L = nomes.slice(i, i + 400);
    await usoPost(':commit', { writes: L.map(d => ({ delete: d })) }); n += L.length; USO.gasto.excl += L.length; } return n; }
const usoVal = v => !v ? null : 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'stringValue' in v ? v.stringValue
  : 'booleanValue' in v ? v.booleanValue : 'timestampValue' in v ? Date.parse(v.timestampValue) : 'mapValue' in v ? usoObj(v.mapValue.fields)
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(usoVal) : 'referenceValue' in v ? v.referenceValue : null;
const usoObj = F => Object.fromEntries(Object.entries(F || {}).map(([k, v]) => [k, usoVal(v)]));
/* tamanho aproximado de um documento (nome + campos + 32 bytes, como o Firestore conta; sem os índices) */
const usoTam = d => new Blob([usoNome(d.name), JSON.stringify(usoObj(d.fields))]).size + 32;
const usoMB = b => b >= 1073741824 ? (b / 1073741824).toFixed(2).replace('.', ',') + ' GiB' : b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MiB' : Math.round(b / 1024) + ' KiB';
const usoPct = x => Math.round(x * 100) + '%';

/* ---------- medidor ---------- */
async function usoMede() { const R = { at: Date.now(), cols: [], total: 0 }, l0 = USO.gasto.leit;
  for (const [c, todos, nome] of USO.COLS) { const n = await usoConta(c, todos); let med = 0;
    if (n) { const A = await usoBusca(c, todos, '', { limit: c === 'img' ? 2 : 3 }); med = A.length ? A.reduce((s, d) => s + usoTam(d), 0) / A.length : 0; }
    R.cols.push({ c, nome, n, est: Math.round(n * med) }); R.total += n * med; }
  R.mesas = await usoConta('shared', false, '', usoF('kind', 'EQUAL', { stringValue: 'mapa' }));
  R.parados = await usoConta('shared', false, '', usoF('updated', 'LESS_THAN', { integerValue: String(Date.now() - USO.DIAS * usoDia) }));
  R.leit = USO.gasto.leit - l0; R.pct = R.total / USO.COTA.arm;
  try { localStorage.setItem(USO_K, JSON.stringify({ at: R.at, total: Math.round(R.total), pct: R.pct })); } catch (e) { fmLog('uso.js:cache', e); }
  return R; }
/* alerta guardado (sem ler o servidor): o painel do dono mostra quando passa de 70% */
function usoAlertaGuardado() { try { const c = JSON.parse(localStorage.getItem(USO_K) || 'null'); return c && c.pct >= 0.7 ? c : null; } catch (e) { fmLog('uso.js:alerta', e); return null; } }
window.usoAlertaGuardado = usoAlertaGuardado;

/* ---------- triagem sozinha: só lixo comprovado ---------- */
/* pedaços de imagem: anda a coleção "img" (todas) em páginas de USO.PAG, só nome e n/i/at, e retoma de onde parou na próxima vez.
   Órfão comprovado: mesa apagada (raiz não existe); pedaço da mesa com número >= n do manifesto; pedaço da mesa sem manifesto há mais
   de 24 h (o manifesto é gravado por último, vtt-sync2.js); pedaço da conta com i >= n; pedaço da conta sem o pedaço 0 (gravado primeiro, core.js). */
async function usoOrfaos() { const cur = localStorage.getItem(USO_K + ':cur') || '';
  const D = await usoBusca('img', true, '', { limit: USO.PAG, campos: ['n', 'i', 'at'], ordem: [['__name__']], depois: cur || null });
  try { localStorage.setItem(USO_K + ':cur', D.length === USO.PAG ? D[D.length - 1].name : ''); } catch (e) { fmLog('uso.js:cur', e); }
  if (!D.length) return { vistos: 0, apagados: 0 };
  const pre = D[0].name.split('/documents/')[0] + '/documents/', V = new Map(D.map(d => [d.name, usoObj(d.fields)])), precisa = new Set(), C = [];
  for (const d of D) { const p = usoNome(d.name).split('/'), f = V.get(d.name);
    if (p[0] === 'shared' && p.length === 4) { const raiz = pre + 'shared/' + p[1], m = /^(h[0-9a-z]+)_([0-9]+)$/.exec(p[3]);
      precisa.add(raiz); if (m) { const man = pre + p.slice(0, 3).join('/') + '/' + m[1]; if (!V.has(man)) precisa.add(man); C.push({ d: d.name, raiz, man, k: +m[2], at: f.at }); } else C.push({ d: d.name, raiz }); }
    else if (p[0] === 'users' && p.length === 4) { const m = /^([0-9a-f]+)-([0-9]+)$/.exec(p[3]); if (!m) continue; const zero = pre + p.slice(0, 3).join('/') + '/' + m[1] + '-0';
      if (+m[2] > 0 && !V.has(zero)) precisa.add(zero); C.push({ d: d.name, zero, i: +m[2], n: f.n }); } }
  const ex = await usoExiste([...precisa]), tem = n => V.has(n) || ex.has(n), velho = Date.now() - usoDia, lixo = [];
  for (const x of C) {
    if (x.raiz) { if (!ex.has(x.raiz)) lixo.push(x.d); else if (x.man) { const man = V.get(x.man);
        if (man ? x.k >= (+man.n || 0) : !tem(x.man) && x.at && x.at < velho) lixo.push(x.d); } }
    else if ((typeof x.n === 'number' && x.i >= x.n) || (x.i > 0 && !tem(x.zero))) lixo.push(x.d); }
  return { vistos: D.length, apagados: lixo.length ? await usoApaga(lixo) : 0 }; }
/* registros: nas mesas (em lotes de USO.MESAS, retomando de onde parou), mantém os USO.LOG_N mais novos e apaga os mais velhos */
async function usoLogs() { const cur = localStorage.getItem(USO_K + ':curm') || '';
  const M = await usoBusca('shared', false, '', { limit: USO.MESAS, campos: ['kind'], where: usoF('kind', 'EQUAL', { stringValue: 'mapa' }), ordem: [['__name__']], depois: cur || null });
  try { localStorage.setItem(USO_K + ':curm', M.length === USO.MESAS ? M[M.length - 1].name : ''); } catch (e) { fmLog('uso.js:curm', e); }
  let apagados = 0;
  for (const m of M) { const pai = '/' + usoNome(m.name), n = await usoConta('log', false, pai); if (n <= USO.LOG_N) continue;
    const V = await usoBusca('log', false, pai, { limit: Math.min(2000, n - USO.LOG_N), campos: [], ordem: [['at']] });
    apagados += await usoApaga(V.map(d => d.name)); }
  return { mesas: M.length, apagados }; }

/* ---------- com confirmação do dono: links e mesas sem uso ---------- */
async function usoParados() { const cut = Date.now() - USO.DIAS * usoDia;
  const D = await usoBusca('shared', false, '', { limit: 100, campos: ['owner', 'kind', 'nome', 'mode', 'updated'], where: usoF('updated', 'LESS_THAN', { integerValue: String(cut) }), ordem: [['updated']] });
  USO.inativas = D.map(d => ({ name: d.name, sid: usoNome(d.name).split('/')[1], ...usoObj(d.fields) })); USO.marcadas = new Set(); }
/* baixa tudo das marcadas (raiz + subcoleções) num arquivo para o computador do dono; guarda os nomes para poder apagar depois */
async function usoArquiva() { const out = [], L = USO.inativas.filter(x => USO.marcadas.has(x.sid));
  for (const x of L) { const raiz = await usoPost(':batchGet', { documents: [x.name] }); USO.gasto.leit++;
    const r = ((raiz || [])[0] || {}).found; if (!r) continue; const item = { sid: x.sid, raiz: usoObj(r.fields), sub: {} }, nomes = [];
    for (const s of USO.SUB) { const D = await usoBusca(s, false, '/' + usoNome(x.name), { limit: 5000 });
      if (D.length) item.sub[s] = D.map(d => { nomes.push(d.name); return { id: d.name.split('/').pop(), dados: usoObj(d.fields) }; }); }
    nomes.push(x.name); USO.arquivo.set(x.sid, nomes); out.push(item); }
  if (!out.length) return 0;
  await download(`fm-arquivo-servidor-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ tipo: 'fm-arquivo-servidor', v: 1, em: new Date().toISOString(), itens: out }));
  return out.length; }

/* ---------- tela (no modal) ---------- */
const USO_TIPO = { mapa: 'Mesa/mapa', char: 'Ficha', threat: 'Ameaça', summon: 'Invocação', campaign: 'Campanha' };
function usoHtml() { const R = USO.rel, oc = USO.ocupado, dis = oc ? ' disabled' : '', g = usoAlertaGuardado();
  const alerta = R ? (R.pct >= 0.9 ? 'danger' : R.pct >= 0.7 ? '' : null) : g ? (g.pct >= 0.9 ? 'danger' : '') : null, pct = R ? R.pct : g ? g.pct : 0;
  const cab = `<h2>Uso do Firebase (plano gratuito)</h2><p class="muted sm">Limites do Spark: Firestore com 1 GiB guardado, 50.000 leituras, 20.000 gravações e 20.000 exclusões por dia; Hosting com 10 GB e 10 GB/mês de transferência. As leituras e gravações do dia só aparecem no Console do Firebase (Firestore › Uso); aqui fica o que dá para medir sem gastar a cota.</p>`
    + (alerta !== null ? `<p class="note ${alerta}" role="alert"><b>${pct >= 0.9 ? 'Acima de 90%' : 'Acima de 70%'}</b> do armazenamento gratuito do Firestore (${usoPct(pct)}, estimado). ${pct >= 0.9 ? 'Faça a triagem e arquive o que está parado agora: perto de 100% o site deixa de gravar.' : 'Vale fazer a triagem e arquivar o que está parado.'}</p>` : '')
    + `<p class="sm" aria-live="polite">${oc ? esc(oc) : `Este medidor gastou ${USO.gasto.leit} leitura(s) (${(USO.gasto.leit / USO.COTA.leit * 100).toFixed(2).replace('.', ',')}% da cota do dia) e ${USO.gasto.excl} exclusão(ões) nesta visita.`}</p>`;
  const med = R ? `<div class="cp-stats">${[['Armazenamento estimado', usoMB(R.total) + ' · ' + usoPct(R.pct)], ['Mesas', R.mesas], [`Links parados há ${USO.DIAS}+ dias`, R.parados]].map(([l, v]) => `<div class="cv-box"><span>${l}</span><b>${v}</b></div>`).join('')}</div>
    <table class="uso-tab"><thead><tr><th>Coleção</th><th>Documentos</th><th>Tamanho (amostra)</th></tr></thead><tbody>${R.cols.map(x => `<tr><td>${esc(x.nome)}</td><td>${x.n}</td><td>${x.n ? usoMB(x.est) : '—'}</td></tr>`).join('')}</tbody></table>
    <p class="muted sm">Contagem exata (count()); tamanho por amostra de 2 ou 3 documentos, sem os índices. Medido em ${new Date(R.at).toLocaleString('pt-BR')} com ${R.leit} leitura(s).</p>` : '';
  const tri = `<h3>Triagem automática (só lixo comprovado)</h3><p class="muted sm">Apaga sozinha, sem perguntar: pedaços de imagem órfãos (de mesa apagada, de envio interrompido há mais de 24 h ou além do fim da imagem) e registros das mesas além dos ${USO.LOG_N} mais novos. Anda ${USO.PAG} pedaços e ${USO.MESAS} mesas por vez e continua de onde parou. Nunca apaga fichas.</p>
    ${USO.tri ? `<p class="sm">Última triagem: ${USO.tri.vistos} pedaço(s) conferido(s), ${USO.tri.img} órfão(s) apagado(s); ${USO.tri.mesas} mesa(s) conferida(s), ${USO.tri.log} registro(s) antigo(s) apagado(s).</p>` : ''}`;
  const L = USO.inativas, arq = L.filter(x => USO.marcadas.has(x.sid) && USO.arquivo.has(x.sid)).length;
  const par = `<h3>Parados há ${USO.DIAS}+ dias (pede sua confirmação)</h3><p class="muted sm">Nada aqui é apagado sozinho. Marque, baixe o arquivo para o seu computador e só então apague do servidor. Apagar um link de ficha não apaga a ficha da conta nem do aparelho da pessoa: só o link deixa de abrir.</p>
    ${L.length ? `<ul class="mod-list uso-lista">${L.map(x => `<li><label><input type="checkbox" data-act="uso-marca" data-s="${esc(x.sid)}"${USO.marcadas.has(x.sid) ? ' checked' : ''}${dis}> <b>${esc(x.nome || 'Sem nome')}</b> <span class="muted sm">${esc(USO_TIPO[x.kind] || x.kind || '?')} · ${esc(x.mode || '')} · parado há ${Math.floor((Date.now() - (+x.updated || 0)) / usoDia)} dias${USO.arquivo.has(x.sid) ? ' · arquivado' : ''}</span></label></li>`).join('')}</ul>
      <div class="row wrap"><button class="btn ghost sm" data-act="uso-arquiva"${dis || (USO.marcadas.size ? '' : ' disabled')}>Baixar arquivo das marcadas (${USO.marcadas.size})</button><button class="btn danger sm" data-act="uso-apaga"${dis || (arq ? '' : ' disabled')}>Apagar do servidor as arquivadas (${arq})</button></div>` : USO.listou ? '<p class="muted sm">Nenhum link parado.</p>' : ''}`;
  return `<div class="uso-painel">${cab}<div class="row wrap"><button class="btn sm" data-act="uso-mede"${dis}>Medir agora</button><button class="btn ghost sm" data-act="uso-triagem"${dis}>Fazer a triagem automática</button><button class="btn ghost sm" data-act="uso-lista"${dis}>Procurar links e mesas parados</button></div>${med}${tri}${par}</div>`; }
function usoPinta() { const b = $('#modal .modal-box .uso-painel'); if (b) b.outerHTML = usoHtml(); }
function usoAbre() { if (!ehDono()) { toast('Só o dono do site vê o medidor.'); return; } modal(usoHtml(), 'uso-modal'); }
async function usoRoda(txt, fn) { if (USO.ocupado) return; USO.ocupado = txt; usoPinta();
  try { await fn(); } catch (e) { fmLog('uso.js:' + txt, e); toast('Não deu certo: ' + (e.message || e)); } finally { USO.ocupado = ''; usoPinta(); } }
A['uso-mede'] = () => usoRoda('Medindo…', async () => { USO.rel = await usoMede(); });
A['uso-triagem'] = () => usoRoda('Fazendo a triagem…', async () => { const a = await usoOrfaos(), b = await usoLogs();
  USO.tri = { vistos: a.vistos, img: a.apagados, mesas: b.mesas, log: b.apagados }; toast(`Triagem: ${a.apagados + b.apagados} documento(s) de lixo apagado(s)`); });
A['uso-lista'] = () => usoRoda('Procurando…', async () => { await usoParados(); USO.listou = true; });
A['uso-marca'] = el => { const s = el.dataset.s; if (el.checked) USO.marcadas.add(s); else USO.marcadas.delete(s); usoPinta(); };
A['uso-arquiva'] = () => usoRoda('Baixando o arquivo…', async () => { const n = await usoArquiva(); toast(n ? `${n} item(ns) arquivado(s) no seu computador` : 'Nada para arquivar'); });
/* confirmação explícita na tela: lista o que vai sair e só apaga no "Sim" */
A['uso-apaga'] = () => { const L = USO.inativas.filter(x => USO.marcadas.has(x.sid) && USO.arquivo.has(x.sid)); if (!L.length) return;
  const n = L.reduce((s, x) => s + USO.arquivo.get(x.sid).length, 0);
  modal(`<h2>Apagar do servidor?</h2><p>Estes ${L.length} item(ns) já foram baixados para o seu computador e vão sair do servidor (${n} documento(s)). Não dá para desfazer pelo site; para voltar, só reenviando o arquivo.</p><ul>${L.map(x => `<li><b>${esc(x.nome || 'Sem nome')}</b> <span class="muted sm">${esc(USO_TIPO[x.kind] || x.kind || '')}</span></li>`).join('')}</ul>
    <div class="row wrap"><button class="btn danger" data-act="uso-apaga-sim">Sim, apagar ${L.length} do servidor</button><button class="btn ghost" data-act="uso-volta">Cancelar</button></div>`, 'uso-modal'); };
A['uso-volta'] = () => usoAbre();
A['uso-apaga-sim'] = async () => { const L = USO.inativas.filter(x => USO.marcadas.has(x.sid) && USO.arquivo.has(x.sid)); usoAbre();
  await usoRoda('Apagando…', async () => { let n = 0; for (const x of L) { n += await usoApaga(USO.arquivo.get(x.sid)); USO.arquivo.delete(x.sid); USO.marcadas.delete(x.sid); }
    const fora = new Set(L.map(x => x.sid)); USO.inativas = USO.inativas.filter(x => !fora.has(x.sid)); toast(`${L.length} item(ns) apagado(s) do servidor (${n} documento(s))`); }); };
window.usoAbre = usoAbre;

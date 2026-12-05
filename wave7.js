/* Onda 7: auto-aprimoramento (prompt v6). Observação local e anônima, interruptores com desligamento automático,
   personalização visível e reversível, Narrador Assistente na Mesa e Importador Adaptativo. */
'use strict';

/* ---------- 1. Observação: contadores só neste aparelho (nada sai sem o usuário pedir) ---------- */
const TEL_K = 'fm:tel';
const telGet = () => { try { return JSON.parse(localStorage.getItem(TEL_K) || '{}'); } catch (e) { return {}; } };
const telSet = t => { try { localStorage.setItem(TEL_K, JSON.stringify(t)); } catch (e) { fmLog('wave7.js:8', e); } };
function tel(tipo, nome, n = 1) { const t = telGet(); if (t.off) return; const d = new Date().toISOString().slice(0, 10); t.d = t.d || {}; const dia = t.d[d] = t.d[d] || {}; const k = tipo + ':' + nome; dia[k] = (dia[k] || 0) + n;
  const dias = Object.keys(t.d).sort(); while (dias.length > 28) delete t.d[dias.shift()]; telSet(t); }
const telSoma = (filtro, dias = 28) => { const t = telGet(), out = {}; Object.keys(t.d || {}).sort().slice(-dias).forEach(d => Object.entries(t.d[d]).forEach(([k, v]) => { if (!filtro || k.startsWith(filtro)) out[k] = (out[k] || 0) + v; })); return out; };
/* uso de cada ação e de cada tela; tarefas concluídas; ajustes manuais (sinal de atrito de regra) */
document.addEventListener('click', ev => { const a = ev.target.closest && ev.target.closest('[data-act]'); if (a) tel('acao', a.dataset.act); }, true);
window.addEventListener('hashchange', () => tel('tela', (location.hash.slice(1) || 'portao').split('-')[0]));
document.addEventListener('change', ev => { const b = ev.target.dataset && ev.target.dataset.bind; if (b && /^bonus\.|\.o$|^rec\./.test(b)) tel('ajuste', b.replace(/\d+/g, '#')); }, true);
const telDone = new Set(JSON.parse(localStorage.getItem('fm:teldone') || '[]')); fmExt.filtro('save', 'wave7:saveW7', function (r, e) { try { if (e && e.kind === 'char' && e.done && !telDone.has(e.id)) { telDone.add(e.id); localStorage.setItem('fm:teldone', JSON.stringify([...telDone].slice(-500))); tel('tarefa', 'ficha concluida'); } } catch (x) { fmLog('wave7.js:16', x); } return r; });

/* ---------- 2. Interruptores e desligamento automático (kill switch) ---------- */
const OFF_K = 'fm:off', ERR_K = 'fm:errw';
const offGet = () => { try { return JSON.parse(localStorage.getItem(OFF_K) || '{}'); } catch (e) { return {}; } };
function modSet(n, off, motivo) { const o = offGet(); if (off) o[n] = { em: Date.now(), motivo: motivo || 'manual' }; else delete o[n]; try { localStorage.setItem(OFF_K, JSON.stringify(o)); } catch (e) { fmLog('wave7.js:21', e); } }
window.addEventListener('error', e => { const f = String(e.filename || '').split('/').pop().split('?')[0]; const m = f.match(/^(wave\d)\.js$/); tel('erro', f || 'desconhecido'); if (!m) return;
  let w; try { w = JSON.parse(sessionStorage.getItem(ERR_K) || '{}'); } catch (x) { w = {}; } w[m[1]] = (w[m[1]] || 0) + 1; try { sessionStorage.setItem(ERR_K, JSON.stringify(w)); } catch (x) { fmLog('wave7.js:23', x); }
  if (w[m[1]] >= 3 && !modOff(m[1])) { modSet(m[1], true, `3 erros seguidos em ${f}`); toast(`Desliguei um recurso que estava falhando (${m[1]}). O resto do site segue normal; veja em Saúde do site.`); setTimeout(() => location.reload(), 1500); } });
/* interruptores remotos: documento config/flags no Firestore (só o dono escreve) */
(async () => { try { const fs = await Promise.race([SH.ready(), new Promise(r => setTimeout(() => r(null), 5000))]); if (!fs) return; const sn = await fs.collection('config').doc('flags').get(); if (sn.exists) { window.FLAGS_REMOTE = sn.data() || {}; if (Object.values(window.FLAGS_REMOTE).some(v => v === false)) render(); } } catch (e) { fmLog('wave7.js:26', e); } })();
const MODS = { wave1: 'Recursos, feitiços, Mesa de combate, Discord', wave2: 'Efeitos próprios, linha do tempo, exportações, Mesa avançada', wave3: 'Aliados, Mesa ao vivo interativa, encontros, quiz, backup', wave4: 'Configurações e importação de planilhas', wave5: 'Livros oficiais e bandeja de rolagens', wave6: 'Mesa e Campanha unificadas', wave7: 'Personalização, Narrador Assistente e leitura adaptativa' };

/* ---------- 3. Personalização: aprende abas e atalhos, sempre visível e reversível ---------- */
const PERS_K = 'fm:pers';
const persGet = () => { try { return JSON.parse(localStorage.getItem(PERS_K) || '{"on":true}'); } catch (e) { return { on: true }; } };
const persSet = p => { try { localStorage.setItem(PERS_K, JSON.stringify(p)); } catch (e) { fmLog('wave7.js:32', e); } };
document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('[data-act="tab"]'); if (!t || !S.route.startsWith('ficha')) return; const p = persGet(); p.tabs = p.tabs || {}; p.tabs[t.dataset.t] = (p.tabs[t.dataset.t] || 0) + 1; persSet(p); }, true);
const ATALHO_OK = { 'fp-cfg': 'Configurações', 'lv-up': 'Subir de nível', 'fp-limpa': 'Ficha limpa', 'fp-morte': 'Teste de morte', 'adv': 'Vantagem', 'rest': 'Descanso', 'hist-open': 'Histórico', 'sh-open': 'Compartilhar', 'fp-print': 'Imprimir', 'vtt': 'Mesa virtual' };
function atalhosTop() { const u = telSoma('acao:'); return Object.entries(u).map(([k, v]) => [k.slice(5), v]).filter(([a, v]) => ATALHO_OK[a] && v >= 3).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]); }
A['pers-toggle'] = () => { const p = persGet(); p.on = !p.on; persSet(p); toast(p.on ? 'Personalização automática ligada' : 'Personalização automática desligada'); render(); };
A['pers-reset'] = () => { persSet({ on: persGet().on }); const t = telGet(); Object.values(t.d || {}).forEach(d => Object.keys(d).forEach(k => { if (k.startsWith('acao:')) delete d[k]; })); telSet(t); toast('Personalização zerada'); render(); };

/* ---------- 4. Narrador Assistente: sugestões do turno, com página do livro. Só sugere, nunca decide ---------- */
function sugestoesMesa() { const m = meta(), L = m.mesa.list || [], cur = L[m.mesa.turn], S2 = [];
  L.forEach(x => { const e = x.ref ? ent(x.ref) : null, foe = !e || e.kind !== 'char';
    if (!foe && x.pv <= 0) S2.push(['morte', `${x.nome} está nas Portas da Morte: teste no começo do turno dele (1 = duas falhas, 20 = dois sucessos).`, 'LR p.313']);
    else if (foe && x.max && x.pv > 0 && x.pv <= x.max / 4) S2.push(['beira', `${x.nome} está com um quarto da vida ou menos.`, '']);
    if (x.dom) S2.push(['dom', `${x.nome} está com a expansão (${x.dom.n}): ao encerrar, a técnica fica travada por ${x.dom.r} rodada(s).`, 'LR p.187']);
    (x.conds || []).forEach(c => { if (/Sangramento/.test(c)) S2.push(['cond', `${x.nome} sangra: perde vida no início do turno e faz TR de Fortitude no fim.`, 'LR p.318']); }); });
  if (cur) { const e = cur.ref ? ent(cur.ref) : null; if (e && e.kind === 'char') { const k = calcChar(e), r = e.rec || {}, pv = r.pv ?? k.pv.total;
      if ((e.habs || []).some(h => /sobrevivente/i.test(h.n)) && pv < k.pv.total / 2 && pv > 0) S2.push(['hab', `${cur.nome}: Sobrevivente cura 1d6 + Constituição no começo do turno (menos da metade da vida).`, 'LR p.56']);
      if ((e.treinos || {}).energia >= 4) S2.push(['hab', `${cur.nome}: Controle de Energia completo dá PE temporário igual a metade do BT no começo da rodada.`, 'LR p.340']);
      if ((e.conds || []).some(c => c.n === 'Condenado')) S2.push(['cond', `${cur.nome} está Condenado: habilidades custam +1 PE.`, 'LR p.318']); } }
  if (m.mesa.amb) S2.push(['amb', `Ambiente ativo: ${m.mesa.amb}. Quem estiver marcado recebe o dano no começo da rodada.`, 'Estilos de Combate']);
  return S2.slice(0, 6); }

/* ---------- 5. Importador Adaptativo: planilha de modelo desconhecido ---------- */
const _issanW7 = A['file:issan'];
A['file:issan'] = async (files, el) => { const file = files[0];
  try { await loadXLSX(); const wb = XLSX.read(await file.arrayBuffer()); if (MODELOS.some(m => m.test(wb))) return _issanW7([file], el);
    /* procura rótulos conhecidos em qualquer aba e lê o valor ao lado ou abaixo */
    const c = newChar(); c.imp = { modelo: 'Modelo desconhecido (leitura adaptativa)' }; let achou = 0;
    for (const n of wb.SheetNames) { const G = mfGrid(wb.Sheets[n]); const val = (lab) => { const p = G.find(lab); if (!p) return ''; const r = G.at(p[0], G.end(p[0], p[1]) + 1); return r || G.at(p[0] + 1, p[1]); };
      if (!c.nome) { const v = val('Nome') || val('NOME') || val('Personagem'); if (v) { c.nome = v; achou++; } }
      Object.entries({ 'Força': 'FOR', 'Destreza': 'DES', 'Constituição': 'CON', 'Inteligência': 'INT', 'Sabedoria': 'SAB', 'Presença': 'PRE' }).forEach(([l, a]) => { const v = G.num(val(l)); if (v >= 1 && v <= 30) { c.base[a] = v; achou++; } });
      const nv = G.num(val('Nível')); if (nv >= 1 && nv <= 20) { c.niveis = Array(Math.round(nv)).fill('lutador'); c.imp.spec = 1; achou++; } }
    if (achou < 3) { toast('Não reconheci esta planilha. Modelos aceitos: ' + MODELOS.map(m => m.n).join(', ') + '.'); return; }
    c.metodo = 'rolagem'; c.bonusOrigem = {}; c.imp.attrTec = 1; c.step = 10; c.done = true; c.modo = 'jogo'; c.notas = `Importada por leitura adaptativa de "${file.name}". Confira os valores.`; save(c); tel('tarefa', 'importacao adaptativa'); go('ficha-' + c.id, c.id); setTimeout(() => A['imp-pend'](), 400);
  } catch (e) { toast('Não foi possível ler a planilha: ' + (e.message || 'arquivo inválido')); } };

/* ---------- 6. Saúde do site: aptidão, atrito, desempenho, interruptores ---------- */
const PERF = (() => { try { const n = performance.getEntriesByType('navigation')[0]; const js = performance.getEntriesByType('resource').filter(r => /\.js(\?|$)/.test(r.name) && r.name.startsWith(location.origin)); return { carga: n ? Math.round(n.loadEventEnd || n.domContentLoadedEventEnd) : null, js: Math.round(js.reduce((s, r) => s + (r.encodedBodySize || r.transferSize || 0), 0) / 1024) }; } catch (e) { return {}; } })();
/* F9: o bloco entra pela seção "saude-fim" da Saúde (antes era replace no fim do HTML) */
fmExt.secao('saude-fim', 'wave7:uso', () => { const acoes = telSoma('acao:'), telas = telSoma('tela:'), aj = telSoma('ajuste:'), er = telSoma('erro:'), tf = telSoma('tarefa:'); const off = offGet(), t = telGet(), p = persGet();
  const top = (o, n = 8) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `<li><b>${esc(k.split(':').slice(1).join(':'))}</b> ${v}</li>`).join('') || '<li class="muted">Sem dados ainda</li>';
  const extra = `<h2>Desempenho</h2><div class="cp-stats">${[['Carregamento', PERF.carga ? (PERF.carga / 1000).toFixed(1).replace('.', ',') + ' s' : '—'], ['JavaScript', PERF.js ? PERF.js + ' KB' : '—'], ['Habilidades automáticas', Object.keys(FX).length], ['Fichas concluídas (28 dias)', tf['tarefa:ficha concluida'] || 0]].map(([l, v]) => `<div class="cv-box"><span>${l}</span><b>${v}</b></div>`).join('')}</div>
  <h2>O que mais ajuda (28 dias, só neste aparelho)</h2><div class="grid2"><div><h4>Telas</h4><ol>${top(telas)}</ol></div><div><h4>Ações</h4><ol>${top(acoes)}</ol></div></div>
  <h2>Atrito</h2><p class="muted sm">Valores ajustados à mão com frequência podem indicar uma regra que o site calcula diferente do livro. Erros por arquivo ajudam a achar recursos frágeis.</p><div class="grid2"><div><h4>Ajustes manuais</h4><ol>${top(aj)}</ol></div><div><h4>Erros</h4><ol>${top(er)}</ol></div></div>
  <h2>Interruptores</h2><p class="muted sm">Um recurso que falha 3 vezes seguidas se desliga sozinho neste aparelho. Você pode religar aqui.</p><ul class="mod-list">${Object.entries(MODS).map(([k, l]) => { const o = off[k], rem = (window.FLAGS_REMOTE || {})[k] === false; return `<li><span><b>${l}</b>${o ? ` <i>desligado: ${esc(o.motivo || '')}</i>` : rem ? ' <i>desligado pelo site</i>' : ''}</span><button class="btn ghost sm" data-act="mod-tg" data-m="${k}">${o ? 'Religar' : 'Desligar'}</button></li>`; }).join('')}</ul>
  ${fmExt.secoes('saude-antes-privacidade')}<h2>Privacidade e personalização</h2><p class="muted sm">Os números acima ficam só neste navegador. Nada é enviado para o servidor.</p><div class="row wrap"><button class="btn ghost sm" data-act="tel-tg">${t.off ? 'Ligar a contagem de uso' : 'Desligar a contagem de uso'}</button><button class="btn ghost sm" data-act="tel-exp">Copiar relatório anônimo</button><button class="btn ghost sm" data-act="tel-zero">Apagar dados de uso</button><button class="btn ghost sm" data-act="pers-toggle">${p.on ? 'Desligar personalização' : 'Ligar personalização'}</button><button class="btn ghost sm" data-act="pers-reset">Zerar personalização</button></div>`;
  return extra; });
A['mod-tg'] = el => { const k = el.dataset.m; modSet(k, !offGet()[k], 'desligado à mão'); toast('Recarregando com a mudança'); setTimeout(() => location.reload(), 600); };
A['tel-tg'] = () => { const t = telGet(); t.off = !t.off; telSet(t); render(); };
A['tel-zero'] = () => { telSet({ off: telGet().off }); toast('Dados de uso apagados'); render(); };
A['tel-exp'] = () => { const rel = { versao: 'fm-v7', dias: Object.keys(telGet().d || {}).length, telas: telSoma('tela:'), acoes: telSoma('acao:'), ajustes: telSoma('ajuste:'), erros: telSoma('erro:'), tarefas: telSoma('tarefa:'), carga: PERF.carga, jsKB: PERF.js }; copyText(JSON.stringify(rel, null, 1), 'Relatório anônimo copiado: só contagens, sem fichas nem nomes'); };

/* ---------- ganchos nas telas ---------- */
fmExt.depois('decorate', 'wave7:decW7', function (base) { if (modOff('wave7')) return; const e = curEnt(); const p = persGet();
  if (base === 'ficha' && e && e.kind === 'char' && e.modo === 'jogo' && p.on) {
    /* abre na aba que a pessoa mais usa, uma vez por visita */
    if (!S.ui.persTab && p.tabs) { const best = Object.entries(p.tabs).sort((a, b) => b[1] - a[1])[0]; S.ui.persTab = 1; const b = best && best[1] >= 3 && $(`[data-act="tab"][data-t="${best[0]}"]`); if (b && !b.classList.contains('on')) setTimeout(() => b.click(), 0); }
    const at = atalhosTop(); const acts = $('.fp-acts'); if (at.length && acts && !$('.pers-at')) acts.insertAdjacentHTML('beforebegin', `<div class="pers-at" title="Seus atalhos mais usados. Desligue em Saúde do site ou nas Configurações."><span>Seus atalhos</span>${at.map(a => `<button class="btn sm" data-act="${a}">${ATALHO_OK[a]}</button>`).join('')}</div>`); }
  if (base === 'mesa' && !$('.nar-ass')) { const L = sugestoesMesa(); const pg = $('#app .page h1'); if (L.length && pg) pg.insertAdjacentHTML('afterend', `<aside class="nar-ass" aria-label="Narrador Assistente"><b>Narrador Assistente</b><ul>${L.map(([, t, src]) => `<li>${esc(t)}${src ? ` <span class="src">${esc(src)}</span>` : ''}</li>`).join('')}</ul><p class="muted sm">Sugestões a partir do estado da Mesa. A decisão é sempre do narrador.</p></aside>`); } });
/* Configurações da ficha: o interruptor de personalização também fica lá */
const _cfgW7 = A['fp-cfg']; A['fp-cfg'] = () => { _cfgW7(); const b = $('#modal .cfg-box'); if (b && !b.querySelector('[data-act="pers-toggle"]')) { const r = b.querySelector('.row.wrap:last-child'); if (r) r.insertAdjacentHTML('beforebegin', `<h4>Personalização automática</h4><p class="muted sm">O site aprende a aba que você mais abre e mostra seus atalhos mais usados. Tudo fica só neste aparelho.</p><div class="row wrap"><button class="btn ghost sm" data-act="pers-toggle">${persGet().on ? 'Desligar' : 'Ligar'}</button><button class="btn ghost sm" data-act="pers-reset">Zerar</button></div>`); } };

/* Santuário — Gaveta de Documentos: anexar e conferir homebrew sem sair da ficha */
'use strict';
const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/';
const DR = () => S.ui.dr;
const drEnt = () => DR() && (DR().id === 'meta' ? meta() : ent(DR().id));
const fmtSize = b => b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const kindOf = d => d.tipo === 'link' ? 'link' : d.tipo === 'nota' ? 'texto' : /pdf/.test(d.mime) || /\.pdf$/i.test(d.nome) ? 'pdf' : /^image\//.test(d.mime) ? 'imagem' : /wordprocessingml|msword/.test(d.mime) || /\.docx$/i.test(d.nome) ? 'docx' : 'texto';
function docsSummary(e) { const d = e.docs || []; return d.length ? `<ul class="links">${d.map(x => `<li><button class="lnk" data-act="docs-open" data-id="${e.id}" data-doc="${x.id}">${esc(x.nome)}</button> <span class="muted">${{ pdf: 'PDF', docx: 'Word', imagem: 'imagem', texto: 'texto', link: 'link' }[kindOf(x)]}${(x.anc || []).length ? ` · ${x.anc.length} trecho(s) ligado(s)` : ''}</span></li>`).join('')}</ul>` : '<p class="muted">Nenhum documento anexado. Solte um arquivo sobre a ficha ou abra a gaveta.</p>'; }
function libBtn(e) { if (e.b !== 'LR' && e.b !== 'GM') return ''; const d = meta().docs.find(x => x.papel === e.b); return d ? `<div class="row"><button class="btn ghost sm" data-act="docs-open" data-id="meta" data-doc="${d.id}" data-page="${e.p}">Abrir no livro, p.${e.p}</button>${fmExt.secoes('lib-btn-fim', e)}</div>` : fmExt.secoes('lib-btn-vazio', e); }
function targets(e) { if (!e || e.kind === 'meta') return []; const t = []; const add = (arr, f) => (arr || []).forEach(x => { const n = f(x); if (n) t.push(n); });
  if (e.kind === 'char') { if (e.tecnica && e.tecnica.nome) t.push(e.tecnica.nome); add(e.feiticos, x => x.nome); add(e.habs, x => x.n); add(e.talentos, x => x.n); add(e.aptidoes, x => x.n); add(e.estilo, x => x.n); add(e.inv, x => x.nome); }
  if (e.kind === 'threat') { add(e.acoes, x => x.nome); add(e.carac, x => x.n); add(e.dotes, x => x.n); }
  if (e.kind === 'summon') { add(e.simples, x => x.nome); add(e.complexas, x => x.nome); add(e.carac, x => x.n); }
  return [...new Set(t)]; }

A['docs-open'] = el => { S.ui.dr = { id: el.dataset.id, doc: el.dataset.doc || null, page: +el.dataset.page || 1, zoom: 1, q: '' }; if ($('#modal').classList.contains('on')) closeModal(); paintDrawer(); };
A['docs-anchor'] = el => { const e = ent(el.dataset.id), d = e.docs.find(x => x.id === el.dataset.doc), a = d.anc[+el.dataset.a]; S.ui.dr = { id: e.id, doc: d.id, page: a.pag || 1, zoom: 1, q: '', hl: a.quote || '' }; paintDrawer(); };
A['docs-close'] = () => { S.ui.dr = null; paintDrawer(); render(); };
A['docs-back'] = () => { DR().doc = null; DR().hl = ''; paintDrawer(); };
A['docs-view'] = el => { DR().doc = el.dataset.doc; DR().page = 1; DR().hl = ''; paintDrawer(); };
A['docs-del'] = el => { const e = drEnt(), i = e.docs.findIndex(d => d.id === el.dataset.doc); if (i < 0) return; if (el.dataset.ok !== '1') { el.dataset.ok = '1'; el.textContent = 'Confirmar exclusão'; return; } if (e.docs[i].tipo === 'arquivo') idb.del(e.docs[i].id).catch(e => { fmLog('docs.js:21', e); }); e.docs.splice(i, 1); save(e); DR().doc = null; paintDrawer(); };
A['docs-link'] = () => { DR().form = 'link'; paintDrawer(); };
A['docs-note'] = () => { const e = drEnt(), d = { id: uid(), nome: 'Nova nota', tipo: 'nota', texto: '', tags: '', anc: [] }; e.docs.push(d); save(e); DR().doc = d.id; DR().edit = true; paintDrawer(); };
A['form:doclink'] = (f, fd) => { const e = drEnt(), url = String(fd.get('url')).trim(); if (!/^https:\/\//.test(url)) { toast('O link precisa começar com https://'); return; } e.docs.push({ id: uid(), nome: fd.get('nome') || url.replace(/^https:\/\//, '').slice(0, 50), tipo: 'link', url, tags: '', anc: [] }); save(e); DR().form = null; paintDrawer(); };
A['file:docs'] = files => addFiles(drEnt(), files);
async function addFiles(e, files) {
  if (!e) return; let ok = 0;
  for (const f of files) {
    if (f.size > 40 * 1048576) { toast(`${f.name} tem mais de 40 MB e não foi anexado.`); continue; }
    const d = { id: uid(), nome: f.name, tipo: 'arquivo', mime: f.type || '', size: f.size, tags: '', anc: [] };
    const isText = /^text\/|json|markdown/.test(f.type) || /\.(md|txt|json|markdown)$/i.test(f.name);
    try { if (isText && f.size < 120000) { d.texto = await f.text(); d.tipo = 'nota'; d.arquivoTexto = true; } else await idb.put(d.id, f); e.docs.push(d); ok++; }
    catch (err) { toast(`Não foi possível guardar ${f.name} neste aparelho.`); }
  }
  if (ok) { save(e); toast(ok > 1 ? `${ok} documentos anexados` : 'Documento anexado'); } paintDrawer(); if (!DR()) render();
}
A['docs-edit'] = () => { DR().edit = !DR().edit; paintDrawer(); };
A['docs-anc-form'] = () => { DR().form = DR().form === 'anc' ? null : 'anc'; DR().sel = String(getSelection() || '').trim().slice(0, 300); paintDrawer(); };
A['form:docanc'] = (f, fd) => { const e = drEnt(), d = e.docs.find(x => x.id === DR().doc); (d.anc = d.anc || []).push({ rot: fd.get('rot') || 'Trecho', alvo: fd.get('alvo') || '', pag: kindOf(d) === 'pdf' ? DR().page : 0, quote: DR().sel || '' }); save(e); DR().form = null; toast('Trecho ligado à ficha'); paintDrawer(); };
A['docs-anc-go'] = el => { const d = drEnt().docs.find(x => x.id === DR().doc), a = d.anc[+el.dataset.i]; DR().page = a.pag || 1; DR().hl = a.quote || ''; paintDrawer(); };
A['docs-anc-del'] = el => { const e = drEnt(), d = e.docs.find(x => x.id === DR().doc); d.anc.splice(+el.dataset.i, 1); save(e); paintDrawer(); };
A['pdf-nav'] = el => { const st = pdfState; if (!st.doc) return; DR().page = clamp(DR().page + +el.dataset.d, 1, st.doc.numPages); renderPdfPage(); };
A['pdf-zoom'] = el => { DR().zoom = clamp(DR().zoom + +el.dataset.d, .6, 3); renderPdfPage(); };
A['form:pdfgo'] = (f, fd) => { const p = +fd.get('p'); if (p && pdfState.doc) { DR().page = clamp(p, 1, pdfState.doc.numPages); renderPdfPage(); } };
A['form:pdffind'] = async (f, fd) => { const q = String(fd.get('q')).toLowerCase().trim(); if (!q || !pdfState.doc) return; const st = pdfState, n = st.doc.numPages; $('#pdf-msg').textContent = 'Buscando…';
  for (let i = 1; i <= n; i++) { const p = ((DR().page - 1 + i) % n) + 1; const tx = await pdfPageText(p); if (tx.toLowerCase().includes(q)) { DR().page = p; DR().hl = q; await renderPdfPage(); $('#pdf-msg').textContent = `"${q}" encontrado na página ${p}`; return; } }
  $('#pdf-msg').textContent = `"${q}" não aparece neste documento.`; };
A['form:docsearch'] = async (f, fd) => { const q = String(fd.get('q')).toLowerCase().trim(); DR().q = q; if (!q) { DR().hits = null; paintDrawer(); return; } const e = drEnt(), hits = [];
  for (const d of e.docs) { if (d.texto && d.texto.toLowerCase().includes(q)) { const i = d.texto.toLowerCase().indexOf(q); hits.push({ d, tx: d.texto.slice(Math.max(0, i - 50), i + 90), page: 1 }); }
    else if (kindOf(d) === 'pdf') { try { const pdf = await openPdf(d); for (let p = 1; p <= pdf.numPages && p <= 400; p++) { const tx = await pdfPageText(p, pdf, d.id); const i = tx.toLowerCase().indexOf(q); if (i >= 0) { hits.push({ d, tx: tx.slice(Math.max(0, i - 50), i + 90), page: p }); if (hits.filter(h => h.d === d).length >= 5) break; } } } catch (err) { fmLog('docs.js:50', err); } } }
  DR().hits = hits; paintDrawer(); };
A['docs-hit'] = el => { DR().doc = el.dataset.doc; DR().page = +el.dataset.page || 1; DR().hl = DR().q; paintDrawer(); };

const pdfState = { doc: null, id: null, text: {} };
async function pdfLib() { if (!pdfLib.p) pdfLib.p = import('./lib/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', document.baseURI).href; return m; }); return pdfLib.p; }
async function openPdf(d) { if (pdfState.id === d.id && pdfState.doc) return pdfState.doc; const blob = await idb.get(d.id); if (!blob) throw new Error('ausente'); const lib = await pdfLib(); const doc = await lib.getDocument({ isEvalSupported: false, data: await blob.arrayBuffer() }).promise; pdfState.doc = doc; pdfState.id = d.id; return doc; }
async function pdfPageText(p, doc, id) { doc = doc || pdfState.doc; id = id || pdfState.id; const key = id + ':' + p; if (pdfState.text[key] != null) return pdfState.text[key]; const pg = await doc.getPage(p); const tc_ = await pg.getTextContent(); return (pdfState.text[key] = tc_.items.map(i => i.str).join(' ')); }
async function renderPdfPage() {
  const st = pdfState, box = $('#pdf-box'); if (!box || !st.doc) return; const p = clamp(DR().page, 1, st.doc.numPages); DR().page = p;
  const pg = await st.doc.getPage(p), v1 = pg.getViewport({ scale: 1 }), scale = (box.clientWidth - 2) / v1.width * DR().zoom, dpr = Math.min(2, devicePixelRatio || 1), vp = pg.getViewport({ scale: scale * dpr });
  const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.style.width = vp.width / dpr + 'px'; c.setAttribute('aria-label', 'Página ' + p);
  if (st.task) { try { st.task.cancel(); } catch (e) { fmLog('docs.js:62', e); } } st.task = pg.render({ canvasContext: c.getContext('2d'), viewport: vp }); try { await st.task.promise; } catch (e) { return; }
  box.innerHTML = ''; box.appendChild(c); const pi = $('#pdf-p'); if (pi) pi.value = p; const tt = $('#pdf-t'); if (tt) tt.textContent = st.doc.numPages;
  if (DR().hl) { const tx = await pdfPageText(p); const i = tx.toLowerCase().indexOf(DR().hl.toLowerCase().slice(0, 60)); $('#pdf-msg').innerHTML = i >= 0 ? `Trecho nesta página: <mark>${esc(tx.slice(Math.max(0, i - 40), i + 160))}</mark>` : ''; }
}
/* destaque da busca: marca só nós de texto já inseridos na página, nunca atributos nem HTML (sem reinterpretar o HTML limpo) */
function hlNo(root, q) { if (!root || !q) return; const s = q.slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); try { const re = new RegExp(s.replace(/\s+/g, '\\s+'), 'i'), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const m = re.exec(n.data); if (!m || !m[0]) continue; const a = n.splitText(m.index); a.splitText(m[0].length); const k = document.createElement('mark'); k.id = 'hl'; a.parentNode.replaceChild(k, a); k.appendChild(a); return; } } catch (e) { fmLog('docs.js:68', e); } }
async function renderDocBody(d) {
  const box = $('#doc-body'); if (!box) return; const k = kindOf(d);
  try {
    if (k === 'pdf') { box.innerHTML = `<div class="pdf-bar"><button class="btn sm ghost" data-act="pdf-nav" data-d="-1" aria-label="Página anterior">‹</button><form data-form="pdfgo" class="row"><input id="pdf-p" name="p" type="number" min="1" value="${DR().page}" aria-label="Página"><span>de <b id="pdf-t">…</b></span></form><button class="btn sm ghost" data-act="pdf-nav" data-d="1" aria-label="Próxima página">›</button><button class="btn sm ghost" data-act="pdf-zoom" data-d="-0.2" aria-label="Diminuir">−</button><button class="btn sm ghost" data-act="pdf-zoom" data-d="0.2" aria-label="Aumentar">+</button><form data-form="pdffind" class="row grow"><input name="q" placeholder="Buscar no PDF" aria-label="Buscar no PDF"><button class="btn sm ghost">Buscar</button></form></div><p id="pdf-msg" class="muted" aria-live="polite"></p><div id="pdf-box" class="pdf-box"><p class="muted">Abrindo o PDF…</p></div>`; await openPdf(d); await renderPdfPage(); }
    else if (k === 'imagem') { const b = await idb.get(d.id); if (!b) throw new Error('ausente'); const u = URL.createObjectURL(b); box.innerHTML = `<img class="doc-img" src="${u}" alt="${esc(d.nome)}">`; }
    else if (k === 'docx') { const b = await idb.get(d.id); if (!b) throw new Error('ausente'); box.innerHTML = '<p class="muted">Convertendo o documento…</p>'; await Promise.all([loadScript('lib/mammoth-1.6.0.browser.min.js'), loadScript('lib/purify-3.0.9.min.js')]); const r = await window.mammoth.convertToHtml({ arrayBuffer: await b.arrayBuffer() }); box.innerHTML = `<div class="doc-text">${window.DOMPurify.sanitize(r.value, { FORBID_TAGS: ['style', 'script', 'iframe', 'form'], FORBID_ATTR: ['style'] })}</div>`; hlNo(box.firstElementChild, DR().hl); }
    else if (k === 'link') { const g = /docs\.google\.com\/document\/d\/([\w-]+)/.exec(d.url), dr = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(d.url); box.innerHTML = `<div class="doc-text"><p><a class="btn" href="${safeHref(d.url)}" target="_blank" rel="noopener noreferrer">Abrir o link</a></p><p class="muted">${esc(d.url)}</p><p>Links abrem fora do site. Para ler e buscar aqui dentro, baixe o documento em PDF e solte na gaveta.</p>${g ? `<p><a href="https://docs.google.com/document/d/${g[1]}/export?format=pdf" target="_blank" rel="noopener noreferrer">Baixar este Google Doc em PDF</a> (o documento precisa estar público)</p>` : ''}${dr ? `<p><a href="https://drive.google.com/uc?export=download&id=${dr[1]}" target="_blank" rel="noopener noreferrer">Baixar este arquivo do Drive</a></p>` : ''}</div>`; }
    else { const tx = d.texto != null ? d.texto : await (await idb.get(d.id)).text();
      if (DR().edit && d.tipo === 'nota') { box.innerHTML = `<label class="fld"><span>Título</span><input data-doc-f="nome" value="${esc(d.nome)}"></label><label class="fld"><span>Texto (aceita Markdown)</span><textarea data-doc-f="texto" rows="18">${esc(tx)}</textarea></label>`; return; }
      let html; const md = /\.(md|markdown)$/i.test(d.nome) || d.tipo === 'nota' && !d.arquivoTexto || /^#|\n#|\*\*|\n[-*] /.test(tx);
      if (md) { try { await Promise.all([loadScript('lib/marked-12.0.0.min.js'), loadScript('lib/purify-3.0.9.min.js')]); html = window.DOMPurify.sanitize(window.marked.parse(tx), { FORBID_TAGS: ['style', 'script', 'iframe', 'form', 'img'], FORBID_ATTR: ['style'] }); } catch (e) { html = null; } }
      box.innerHTML = `<div class="doc-text ${html ? '' : 'pre'}">${html || esc(tx)}</div>`; hlNo(box.firstElementChild, DR().hl); }
    const m = $('#hl'); if (m) m.scrollIntoView({ block: 'center' });
  } catch (err) { box.innerHTML = `<div class="empty"><p>Este arquivo não está neste aparelho.</p><p class="muted">Arquivos anexados ficam guardados no navegador onde foram enviados. Anexe o arquivo de novo aqui, ou use um link.</p></div>`; }
}
document.addEventListener('input', ev => { const el = ev.target; if (!el.dataset.docF) return; const e = drEnt(), d = e.docs.find(x => x.id === DR().doc); d[el.dataset.docF] = el.value; save(e); });
document.addEventListener('change', ev => { const el = ev.target; if (!el.dataset.docMeta) return; const e = drEnt(), d = e.docs.find(x => x.id === el.dataset.doc); if (el.dataset.docMeta === 'papel' && el.value) e.docs.forEach(x => { if (x.papel === el.value) x.papel = ''; }); d[el.dataset.docMeta] = el.value; save(e); });
function paintDrawer() {
  const dw = $('#drawer'), st = DR(); document.body.classList.toggle('with-drawer', !!st); if (!st) { dw.classList.remove('on'); dw.innerHTML = ''; return; }
  const e = drEnt(); if (!e) { S.ui.dr = null; return paintDrawer(); } e.docs = e.docs || []; const isLib = e.kind === 'meta';
  const d = st.doc && e.docs.find(x => x.id === st.doc); dw.classList.add('on');
  const head = `<header class="dw-h"><div><b>${isLib ? 'Biblioteca da mesa' : 'Documentos'}</b><span>${esc(isLib ? 'Livros e homebrews gerais' : e.nome || 'Ficha sem nome')}</span></div><button class="x" data-act="docs-close" aria-label="Fechar a gaveta">×</button></header>`;
  if (!d) {
    dw.innerHTML = `${head}<div class="dw-b"><div class="drop" id="drop"><p><b>Solte arquivos aqui</b></p><p class="muted">PDF, Word (.docx), Markdown, texto ou imagem, até 40 MB cada</p><div class="row wrap center"><label class="btn">Escolher arquivos<input type="file" multiple accept=".pdf,.docx,.md,.markdown,.txt,.json,image/*" data-file="docs" hidden></label><button class="btn ghost" data-act="docs-link">Adicionar link</button><button class="btn ghost" data-act="docs-note">Escrever nota</button></div></div>
      ${st.form === 'link' ? `<form data-form="doclink" class="stack blk"><label class="fld"><span>Link (Google Docs, Drive, Notion, GitHub)</span><input name="url" type="url" placeholder="https://" required></label><label class="fld"><span>Nome</span><input name="nome" placeholder="HB da técnica"></label><button class="btn">Salvar link</button></form>` : ''}
      ${e.docs.length ? `<form data-form="docsearch" class="row"><input name="q" value="${esc(st.q)}" placeholder="Buscar dentro dos documentos" aria-label="Buscar dentro dos documentos" class="grow"><button class="btn ghost">Buscar</button></form>` : ''}
      ${st.hits ? `<h4>${st.hits.length} trecho(s) com "${esc(st.q)}"</h4>${st.hits.map(h => `<button class="hit" data-act="docs-hit" data-doc="${h.d.id}" data-page="${h.page}"><b>${esc(h.d.nome)}${kindOf(h.d) === 'pdf' ? ' · p.' + h.page : ''}</b><span>…${esc(h.tx)}…</span></button>`).join('') || '<p class="muted">Nada encontrado.</p>'}` : ''}
      <ul class="doclist">${e.docs.map(x => `<li><button class="doc-open" data-act="docs-view" data-doc="${x.id}"><i class="dk dk-${kindOf(x)}">${{ pdf: 'PDF', docx: 'DOC', imagem: 'IMG', texto: 'TXT', link: 'URL' }[kindOf(x)]}</i><span><b>${esc(x.nome)}</b><em>${x.size ? fmtSize(x.size) + ' · ' : ''}${x.tipo === 'arquivo' ? 'neste aparelho' : 'sincroniza com a conta'}${(x.anc || []).length ? ` · ${x.anc.length} trecho(s)` : ''}</em></span></button>
        ${isLib && kindOf(x) === 'pdf' ? `<select data-doc-meta="papel" data-doc="${x.id}" aria-label="Papel do livro"><option value="">Homebrew ou outro</option><option value="LR" ${x.papel === 'LR' ? 'selected' : ''}>É o Livro de Regras</option><option value="GM" ${x.papel === 'GM' ? 'selected' : ''}>É o Grimório</option></select>` : `<select data-doc-meta="tags" data-doc="${x.id}" aria-label="Etiqueta">${['', 'Técnica', 'Origem', 'Clã', 'Item', 'Ameaça', 'Regra de mesa', 'Lore'].map(t => `<option ${x.tags === t ? 'selected' : ''} value="${t}">${t || 'Sem etiqueta'}</option>`).join('')}</select>`}</li>`).join('')}</ul>
      ${e.docs.length ? '' : '<p class="muted">Anexe a homebrew desta ficha para conferir os números sem trocar de aba.</p>'}</div>`;
    return;
  }
  const k = kindOf(d), tg = targets(e);
  dw.innerHTML = `${head}<div class="dw-b"><div class="row wrap"><button class="btn ghost sm" data-act="docs-back">‹ Todos</button><b class="grow dname">${esc(d.nome)}</b>${d.tipo === 'nota' && !d.arquivoTexto ? `<button class="btn ghost sm" data-act="docs-edit">${st.edit ? 'Ver' : 'Editar'}</button>` : ''}${k !== 'link' && k !== 'imagem' ? `<button class="btn sm" data-act="docs-anc-form">${k === 'pdf' ? 'Ligar esta página' : 'Ligar trecho'}</button>` : ''}<button class="btn ghost sm" data-act="docs-del" data-doc="${d.id}">Excluir</button></div>
    ${st.form === 'anc' ? `<form data-form="docanc" class="stack blk"><p class="muted">${k === 'pdf' ? `Página ${st.page}.` : st.sel ? `Trecho: "${esc(st.sel.slice(0, 90))}…"` : 'Dica: selecione um trecho do texto antes de clicar em "Ligar trecho".'}</p><label class="fld"><span>Rótulo</span><input name="rot" placeholder="Regra do feitiço" required></label>${tg.length ? `<label class="fld"><span>Ligar a um elemento da ficha</span><select name="alvo"><option value="">Nenhum (só marcar)</option>${tg.map(t => `<option>${esc(t)}</option>`).join('')}</select></label>` : ''}<button class="btn">Salvar ligação</button></form>` : ''}
    ${(d.anc || []).length ? `<div class="ancs">${d.anc.map((a, i) => `<span class="chip on"><button data-act="docs-anc-go" data-i="${i}">${esc(a.rot)}${a.pag ? ' · p.' + a.pag : ''}${a.alvo ? ' → ' + esc(a.alvo) : ''}</button><button data-act="docs-anc-del" data-i="${i}" aria-label="Remover ligação">×</button></span>`).join('')}</div>` : ''}
    <div id="doc-body" class="doc-body"></div></div>`;
  renderDocBody(d);
}
/* soltar arquivos sobre a ficha */
let dragN = 0;
document.addEventListener('dragenter', ev => { if (![...(ev.dataTransfer?.types || [])].includes('Files')) return; dragN++; document.body.classList.toggle('dragging', !(ev.target && ev.target.closest && ev.target.closest('#vt-stage'))); });
document.addEventListener('dragleave', () => { dragN = Math.max(0, dragN - 1); if (!dragN) document.body.classList.remove('dragging'); });
document.addEventListener('dragover', ev => { if ([...(ev.dataTransfer?.types || [])].includes('Files')) ev.preventDefault(); });
document.addEventListener('drop', ev => { if (ev.target && ev.target.closest && ev.target.closest('#vt-stage')) { dragN = 0; document.body.classList.remove('dragging'); return; } if (!ev.dataTransfer || !ev.dataTransfer.files.length) return; ev.preventDefault(); dragN = 0; document.body.classList.remove('dragging');
  let e = drEnt(); if (!e) { e = curEnt() && ['ficha', 'ameaca', 'invocacao'].includes(S.route.split('-')[0]) ? curEnt() : meta(); S.ui.dr = { id: e.id, doc: null, page: 1, zoom: 1, q: '' }; }
  addFiles(e, ev.dataTransfer.files); });
window.addEventListener('resize', () => { clearTimeout(window._rz); window._rz = setTimeout(() => { if (DR() && DR().doc && pdfState.doc && $('#pdf-box')) renderPdfPage(); }, 200); });

/* ---------- início ---------- */
(async function boot() {
  await store.loadLocal(); applyTheme();   /* IndexedDB por entidade (dados.js) */ S.route = location.hash.slice(1) || 'portao';
  if (/^(ficha|ameaca|invocacao|mapa)-/.test(S.route)) S.cur = S.route.split('-').slice(1).join('-');
  await loadData(); Object.values(S.ents).forEach(entPreenche); if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true })); render(); paintTray(); store.initCloud().then(applyTheme);
})();

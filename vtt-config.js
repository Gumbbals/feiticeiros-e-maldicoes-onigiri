/* vtt-config.js: criado pelo plano de clareza da mesa virtual
   Agente 2 (Configurações): tira do painel lateral tudo o que não depende da seleção nem da ferramenta
   e leva para o diálogo "Configurações da sala" (com abas) e para o botão "Dados" no canto do mapa.
   Só estende por embrulho; não renomeia data-act, data-vt, ids nem funções do vtt.js. */
'use strict';
const CFG = { html: {}, aba: 'grade', pop: false, abas: null };

/* ---------- estilo próprio ---------- */
(function cfgCss() {
  if (document.getElementById('cfg-css')) return;
  const st = document.createElement('style'); st.id = 'cfg-css';
  st.textContent = `
.modal-box.cfg-m{width:min(880px,96vw);max-width:none;padding:1.1rem 1.2rem 1.2rem;background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);border:1px solid var(--ds-mesa-borda)}
.modal-box.cfg-m > .x{color:var(--ds-mesa-tx)}
.modal-box.cfg-m,.cfg-m p,.cfg-m label,.cfg-m li,.cfg-m button,.cfg-m input,.cfg-m select,.cfg-m textarea{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.cfg-m h3{color:var(--ds-mesa-tx)}
.cfg-m label,.cfg-m p,.cfg-m .vt-st{color:var(--ds-mesa-tx)}
.cfg-m .chip,.cfg-m .btn.ghost{background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);border:1px solid var(--ds-mesa-borda)}
.cfg-m .btn.ghost:hover,.cfg-m .chip:hover{background:var(--ds-mesa-sup2)}
.cfg-m .btn.ghost.danger{color:var(--ds-mesa-pv);border-color:var(--ds-mesa-pv)}
.cfg-m .chip.on{background:var(--ds-mesa-pri);border-color:var(--ds-mesa-foco);color:var(--ds-mesa-branco)}
.cfg-m .fld span{color:var(--ds-mesa-tx2)}
.cfg-m input:not([type=checkbox]):not([type=range]):not([type=color]),.cfg-m select,.cfg-m textarea{background:var(--ds-mesa-bg);color:var(--ds-mesa-tx);border:1px solid var(--ds-mesa-borda)}
.cfg-m input::placeholder,.cfg-m textarea::placeholder{color:var(--ds-mesa-tx2)}
.cfg-m input[type=checkbox]{accent-color:var(--ds-mesa-pri);width:18px;height:18px;flex:none}
.cfg-m .vt-log li{border-bottom-color:var(--ds-mesa-linha)}
.cfg-m h3{margin:0 2.4rem .7rem 0;font-size:1.15rem}
.cfg-corpo{display:grid;grid-template-columns:200px 1fr;gap:1rem;height:min(66vh,600px)}
.cfg-tabs{display:flex;flex-direction:column;gap:2px;border-right:1px solid var(--ds-mesa-linha);padding-right:.6rem}
.cfg-tab{display:flex;align-items:center;gap:.55rem;min-height:40px;padding:.45rem .7rem;border:0;border-radius:8px;background:none;color:var(--ds-mesa-tx2);font:600 .92rem system-ui,sans-serif;text-align:left;cursor:pointer}
.cfg-tab svg{flex:none;width:18px;height:18px}
.cfg-tab:hover{background:var(--ds-mesa-sup2);color:var(--ds-mesa-branco)}
.cfg-tab[aria-selected=true]{background:var(--ds-mesa-pri);color:var(--ds-mesa-branco);box-shadow:inset 3px 0 0 var(--ds-mesa-foco)}
.cfg-tab:focus-visible,.cfg-dadosb:focus-visible,.cfg-pop :focus-visible,.cfg-pan :focus-visible{outline:3px solid var(--ds-mesa-foco);outline-offset:2px}
.cfg-pan{min-width:0;max-height:100%;overflow:auto;padding:0 .2rem .4rem}
.cfg-pan:focus-visible{outline:3px solid var(--ds-mesa-foco);outline-offset:2px;border-radius:6px}
.cfg-pan .cfg-intro{margin:0 0 .7rem;color:var(--ds-mesa-tx2)}
.cfg-pan h4{margin:1rem 0 .4rem;font-size:.95rem;color:var(--ds-mesa-tx)}
.cfg-pan > h4:first-of-type,.cfg-pan .cfg-sec > h4:first-child{margin-top:0}
.cfg-pan .vt-card{background:none;border:0;padding:0;margin:0 0 .6rem;box-shadow:none}
.cfg-pan .vt-chk{display:flex;align-items:flex-start;gap:.5rem;margin:.35rem 0;line-height:1.35}
.cfg-pan .vt-row{margin:.35rem 0}
.cfg-pan .muted{color:var(--ds-mesa-tx2)}
.cfg-pan .vt-log ol{max-height:none}
.cfg-pan textarea.vt-nota{width:100%;min-height:12rem}
.cfg-vazio{color:var(--ds-mesa-tx2)}
.cfg-dadosb{position:absolute;right:14px;bottom:56px;z-index:3;display:flex;align-items:center;gap:.4rem;min-height:40px;padding:.4rem .8rem;border:1px solid var(--ds-mesa-borda);border-radius:999px;background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);font:600 .85rem system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px color-mix(in srgb,var(--ds-mesa-preto) 40%,transparent)}
.cfg-dadosb:hover,.cfg-dadosb[aria-expanded=true]{background:var(--ds-mesa-pri);border-color:var(--ds-mesa-pri)}
.cfg-dadosb svg{width:20px;height:20px}
.cfg-badge{padding:0 .4rem;border-radius:999px;background:var(--ds-mesa-foco);color:var(--ds-mesa-bg);font-size:.72rem;line-height:1.3rem}
.cfg-pop{position:absolute;right:14px;bottom:104px;z-index:4;width:min(330px,calc(100% - 28px));max-height:calc(100% - 130px);overflow:auto;padding:.8rem .9rem;border:1px solid var(--ds-mesa-borda);border-radius:12px;background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);box-shadow:0 10px 30px color-mix(in srgb,var(--ds-mesa-preto) 50%,transparent)}
.cfg-pop[hidden]{display:none}
.cfg-pop h4{margin:0 0 .45rem;font-size:.95rem;color:var(--ds-mesa-tx)}
.cfg-pop .vt-card{background:none;border:0;padding:0;margin:0;box-shadow:none}
.cfg-pop .vt-row{margin:.35rem 0}
.cfg-pop input#vt-expr{flex:1;min-width:0}
.cfg-pop .cfg-ult{list-style:none;margin:.5rem 0 0;padding:.5rem 0 0;border-top:1px solid var(--ds-mesa-linha);font-size:.85rem}
.cfg-pop .cfg-ult li{display:flex;justify-content:space-between;gap:.5rem;padding:.15rem 0}
.cfg-pop .cfg-ult li i{color:var(--ds-mesa-tx2);font-size:.78rem}
.cfg-pop .cfg-vertudo{margin-top:.3rem}
@media (max-width:760px){
  .cfg-corpo{grid-template-columns:1fr;grid-template-rows:auto 1fr;height:auto;min-height:0}
  .cfg-tabs{flex-direction:row;overflow-x:auto;border-right:0;border-bottom:1px solid var(--ds-mesa-linha);padding:0 0 .4rem;scrollbar-width:thin}
  .cfg-tab{flex:none;min-height:44px;white-space:nowrap}
  .cfg-tab[aria-selected=true]{box-shadow:inset 0 -3px 0 var(--ds-mesa-foco)}
  .cfg-pan{max-height:62vh}
  .cfg-dadosb{right:8px;bottom:148px;min-height:44px;min-width:44px}
  .cfg-pop{right:8px;left:8px;width:auto;bottom:198px;max-height:calc(100% - 214px)}
  .cfg-pop button,.cfg-pop input,.cfg-pan button,.cfg-pan input:not([type=checkbox]):not([type=range]),.cfg-pan select{min-height:44px}
  .vt-side.on ~ .cfg-dadosb,.vt-side.on ~ .cfg-pop{display:none}
}
@media (prefers-reduced-motion:reduce){.cfg-tab,.cfg-dadosb{transition:none}}`;
  document.head.appendChild(st);
})();

/* ---------- ícones de linha (24×24, traço 2) ---------- */
const CFG_ICO = {
  grade: '<path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/>',
  nevoa: '<path d="M12 3v2M5.6 5.6l1.4 1.4M3 12h2M18.4 5.6 17 7M8 12a4 4 0 0 1 8 0M3 17h18M6 21h12"/>',
  som: '<path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  crono: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
  jog: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
  lig: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  notas: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M8.5 13h7M8.5 17h5"/>',
  log: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  d20: '<path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M12 7 7 15h10zM12 2v5M3 7l4 8M21 7l-4 8M7 15l5 7 5-7"/>'
};
const cfgSvg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${CFG_ICO[k]}</svg>`;

/* abas: id, nome, só do mestre, frase curta */
const CFG_ABAS = [
  ['grade', 'Grade e mapa', true, 'Imagem do mapa, cenas, grade, escala e medidas.'],
  ['nevoa', 'Névoa e luz', true, 'Névoa de guerra, escuridão e clima da cena.'],
  ['som', 'Som', false, 'Música ou ambiente da cena.'],
  ['crono', 'Cronômetro', true, 'Tempo da cena. Os jogadores veem o relógio na barra de cima.'],
  ['jog', 'Jogadores', true, 'O que os jogadores veem e podem fazer.'],
  ['lig', 'Ligações', false, 'Fichas e Mesa de combate.'],
  ['notas', 'Notas do mestre', true, ''],
  ['log', 'Registro', false, 'Tudo o que aconteceu na mesa.']
];

/* ---------- achar os blocos fixos do painel ---------- */
function cfgTit(el) { const h = el.querySelector(':scope > h4, :scope > h3, :scope > summary'); return h ? h.textContent.trim() : ''; }
function cfgAchaBlocos(s) {
  const B = {};
  s.querySelectorAll('.vt-card, p.vt-eu').forEach(c => {
    if (c.closest('.cfg-pop')) return;
    const t = cfgTit(c);
    if (c.matches('p.vt-eu')) B.eu = c;
    else if (c.querySelector('#vt-expr, [data-act=vt-dado]') && !c.querySelector('h3')) B.dados = c;
    else if (/^Cronômetro da cena/.test(t)) B.crono = c;
    else if (c.matches('details') && /^Mapa/.test(t)) B.mapa = c;
    else if (/^Som ambiente/.test(t)) B.som = c;
    else if (c.matches('details') && /^Notas do mestre/.test(t)) B.notas = c;
    else if (c.classList.contains('vt-log')) B.log = c;
    else if (!t && c.children.length === 1 && /^Toque num token/.test(c.textContent.trim())) B.dica = c;
  });
  return B;
}

/* ---------- painel: guarda os blocos e tira do painel ---------- */
fmExt.filtro('vtPainel', 'vtt-config:cfgPainel', function (r) { const s = document.getElementById('vt-side');
  if (!s || !VT.st) return r;
  const B = cfgAchaBlocos(s), H = {};
  Object.entries(B).forEach(([k, el]) => { H[k] = el.outerHTML; el.remove(); });
  /* F9: o Registro vai para a aba sem o título "Registro" (tirado de uma cópia, sem replace no HTML) */
  CFG.logSem = ''; if (B.log) { const cl = B.log.cloneNode(true), t = [...cl.querySelectorAll('h4')].find(x => !x.attributes.length && x.innerHTML === 'Registro'); if (t) t.remove(); CFG.logSem = cl.outerHTML; }
  CFG.html = H;
  cfgPoeBotaoDados();
  cfgAtualiza();
  return r; });

/* ---------- conteúdo das abas ---------- */
function cfgFrag(html) { const t = document.createElement('template'); t.innerHTML = html || ''; return t.content; }
function cfgClasseEl(el) {
  const ks = [...el.querySelectorAll('[data-k]')].concat(el.dataset && el.dataset.k ? [el] : []).map(x => x.dataset.k || '');
  const acts = [...el.querySelectorAll('[data-act]')].concat(el.dataset && el.dataset.act ? [el] : []).map(x => x.dataset.act);
  const ids = [...el.querySelectorAll('[id]')].map(x => x.id);
  if (ks.some(k => /^(nevoa|luz|clima)\./.test(k)) || acts.some(a => /^vt-fog/.test(a))) return 'nevoa';
  if (ks.some(k => /^perm\./.test(k) || ['inimigosPV', 'limiteMov', 'ocultaFora'].includes(k)) || acts.some(a => ['vt-abrir', 'vt-link', 'vt-fechar', 'vt-vista'].includes(a))) return 'jog';
  if (ks.includes('syncFicha')) return 'lig';
  if (ks.length || acts.length || ids.length) return 'grade';
  return null;
}
function cfgPartesMapa() {
  const P = { grade: [], nevoa: [], jog: [], lig: [], cenas: [] }, det = cfgFrag(CFG.html.mapa).firstElementChild;
  if (!det) return P;
  const L = [...det.children].filter(c => c.tagName !== 'SUMMARY'), cl = L.map(cfgClasseEl);
  // títulos (h4) vão com o que vem depois; textos soltos vão com o que vem antes
  for (let i = 0; i < L.length; i++) if (!cl[i]) { if (L[i].tagName === 'H4') { let j = i + 1; while (j < L.length && !cl[j]) j++; cl[i] = cl[j] || 'grade'; } else cl[i] = cl[i - 1] || 'grade'; }
  let cur = '';
  L.forEach((el, i) => { const tx = el.textContent.trim(); if (el.tagName === 'H4') { cur = tx; if (/^(Ligações|Grade|Cenas)$/.test(tx)) return; }
    if (cl[i] === 'grade' && cur === 'Cenas') P.cenas.push(el.outerHTML); else P[cl[i]].push(el.outerHTML); });
  return P;
}
function cfgSemDetalhe(html) { const d = cfgFrag(html).firstElementChild; if (!d) return ''; return [...d.children].filter(c => c.tagName !== 'SUMMARY').map(c => c.outerHTML).join(''); }
function cfgConteudo(id) {
  const H = CFG.html, gm = vtGM(), P = cfgPartesMapa();
  switch (id) {
    case 'grade': { if (!P.grade.length) return ''; const eM = /data-act="vt-(nomemapa|bg|bib|export)"/, todos = P.grade.concat(P.cenas);
      const mapa = todos.filter(h => eM.test(h)), gr = P.grade.filter(h => !eM.test(h)), ce = P.cenas.filter(h => !eM.test(h));
      return `<h4>Mapa</h4>${mapa.join('')}<h4>Grade</h4>${gr.join('')}${ce.length ? `<h4>Cenas</h4>${ce.join('')}` : ''}`; }
    case 'nevoa': { if (!P.nevoa.length) return ''; const st = VT.st, nv = st.nevoa || {}, eN = P.nevoa.filter(h => /data-k="nevoa\./.test(h)), eL = P.nevoa.filter(h => !/data-k="nevoa\./.test(h));
      return `<h4>Névoa</h4>${eN.join('')}<label class="vt-chk"><input type="checkbox" data-vt="cfg" data-k="nevoa.din" ${nv.din ? 'checked' : ''}> Névoa dinâmica: o que os tokens dos jogadores veem fica revelado</label>
        <div class="vt-row wrap"><label class="vt-chk">Cor da névoa para os jogadores <input type="color" data-vt="cfg" data-k="nevoa.cor" value="${esc(nv.cor || '#0b0a0e')}" style="width:2.6rem;padding:0"></label>${nv.din ? '<button class="btn sm ghost" data-act="vt-fogex0">Zerar o explorado</button>' : ''}</div>
        <div class="vt-row wrap"><button class="btn sm ghost" data-act="cfg-ferr" data-t="nevoa">Revelar ou cobrir no mapa</button></div><h4>Escuridão e luz</h4>${eL.join('')}`; }
    case 'som': return H.som || '';
    case 'crono': return H.crono || '';
    case 'jog': { if (!P.jog.length) return ''; const eV = /data-act="vt-(abrir|link|fechar)"/, viv = P.jog.filter(h => eV.test(h)), out = P.jog.filter(h => !eV.test(h)), i = out.findIndex(h => /^<h4/.test(h));
      const vis = i < 0 ? out : out.slice(0, i), resto = i < 0 ? [] : out.slice(i);
      return `<h4>Visão e movimento</h4>${vis.join('')}${resto.join('')}${viv.length ? `<h4>Mesa ao vivo</h4><p class="muted sm">Abra o mapa para os jogadores entrarem pelo link.</p>${viv.join('')}` : ''}`; }
    case 'lig': return `${H.eu || ''}${P.lig.length ? `<h4>Fichas</h4>${P.lig.join('')}` : ''}<h4>Mesa de combate</h4><p class="muted sm">Iniciativa, PV e condições ligados à Mesa de combate do site.</p><div class="vt-row wrap"><button class="btn sm" data-act="cfg-combate">Abrir a Mesa de combate</button></div>`;
    case 'notas': return gm && H.notas ? cfgSemDetalhe(H.notas) : '';
    case 'log': return H.log ? CFG.logSem : '';
  }
  return '';
}
function cfgAbasVisiveis() { const gm = vtGM(); return CFG_ABAS.filter(([id, , soGM]) => (!soGM || gm) && cfgConteudo(id)); }

/* ---------- diálogo ---------- */
function cfgPan(id) {
  const a = CFG_ABAS.find(x => x[0] === id), intro = a && a[3] ? `<p class="muted sm cfg-intro">${a[3]}</p>` : '';
  return `${intro}<div class="cfg-sec" data-cfg="${id}">${cfgConteudo(id) || '<p class="cfg-vazio">Nada aqui por enquanto.</p>'}</div>`;
}
function cfgAbre(aba, foco) {
  if (!VT.st || !document.getElementById('vt')) return;
  if (!CFG.html || !Object.keys(CFG.html).length) vtPainel();
  const L = cfgAbasVisiveis(); if (!L.length) return;
  CFG.aba = L.some(x => x[0] === aba) ? aba : L.some(x => x[0] === CFG.aba) ? CFG.aba : L[0][0];
  CFG.abas = L.map(x => x[0]).join();
  modal(`<h3>Configurações da sala</h3><div class="cfg-corpo"><div class="cfg-tabs" role="tablist" aria-label="Seções das configurações" aria-orientation="${matchMedia('(max-width:760px)').matches ? 'horizontal' : 'vertical'}">
    ${L.map(([id, n]) => `<button type="button" class="cfg-tab" role="tab" id="cfg-tab-${id}" data-act="cfg-aba" data-aba="${id}" aria-controls="cfg-pan" aria-selected="${id === CFG.aba}" tabindex="${id === CFG.aba ? 0 : -1}">${cfgSvg(id)}<span>${n}</span></button>`).join('')}
    </div><div class="cfg-pan" id="cfg-pan" role="tabpanel" tabindex="0" aria-labelledby="cfg-tab-${CFG.aba}">${cfgPan(CFG.aba)}</div></div>`, 'cfg-m');
  const f = foco && document.querySelector(`.cfg-m ${foco}`), t = document.getElementById('cfg-tab-' + CFG.aba);
  (f || t) && (f || t).focus();
}
function cfgVaiAba(id, focaTab) {
  const box = document.querySelector('.modal-box.cfg-m'); if (!box) return;
  CFG.aba = id;
  box.querySelectorAll('.cfg-tab').forEach(b => { const on = b.dataset.aba === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  const p = document.getElementById('cfg-pan'); p.setAttribute('aria-labelledby', 'cfg-tab-' + id); p.innerHTML = cfgPan(id); p.scrollTop = 0;
  if (focaTab) { const t = document.getElementById('cfg-tab-' + id); t && t.focus(); }
}
function cfgChaveFoco(el) {
  if (!el) return '';
  if (el.id) return '#' + CSS.escape(el.id);
  if (el.dataset.k) return `[data-k="${el.dataset.k}"]`;
  if (el.dataset.act) return `[data-act="${el.dataset.act}"]${el.dataset.s ? `[data-s="${el.dataset.s}"]` : ''}${el.dataset.v ? `[data-v="${el.dataset.v}"]` : ''}`;
  return '';
}
/* redesenha o que está aberto (diálogo e Dados) com os blocos novos */
function cfgAtualiza() {
  const box = document.querySelector('#modal.on .modal-box.cfg-m');
  if (box) {
    const L = cfgAbasVisiveis();
    if (L.map(x => x[0]).join() !== CFG.abas) { const a = document.activeElement, tab = a && a.classList.contains('cfg-tab'); cfgAbre(CFG.aba); if (!tab) { const p = document.getElementById('cfg-pan'); p && p.focus(); } }
    else {
      const p = document.getElementById('cfg-pan'), a = document.activeElement, dentro = p && p.contains(a);
      const digitando = dentro && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/checkbox|radio|range|color|button|file/.test(a.type)));
      if (p && !digitando) { const ch = dentro ? cfgChaveFoco(a) : '', sc = p.scrollTop; p.innerHTML = cfgPan(CFG.aba); p.scrollTop = sc; if (ch) { const n = p.querySelector(ch); if (n) n.focus(); else p.focus(); } }
    }
  }
  cfgPintaDados();
}
A['cfg-abrir'] = el => cfgAbre(el && el.dataset && el.dataset.aba);
A['cfg-aba'] = el => cfgVaiAba(el.dataset.aba, true);
A['cfg-combate'] = () => A['vt-combate']();
A['cfg-ferr'] = el => { closeModal(); A['vt-tool']({ dataset: { t: el.dataset.t } }); };
/* teclado nas abas: setas, Home e End */
document.addEventListener('keydown', ev => {
  const t = ev.target; if (!t || !t.classList || !t.classList.contains('cfg-tab')) return;
  const L = [...document.querySelectorAll('.cfg-m .cfg-tab')], i = L.indexOf(t); let j = -1;
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') j = (i + 1) % L.length;
  else if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') j = (i - 1 + L.length) % L.length;
  else if (ev.key === 'Home') j = 0; else if (ev.key === 'End') j = L.length - 1;
  if (j < 0) return; ev.preventDefault(); ev.stopPropagation(); cfgVaiAba(L[j].dataset.aba, true);
}, true);
/* campos com data-vt dentro do diálogo e do Dados fazem o mesmo que no painel */
document.addEventListener('change', ev => { const el = ev.target; if (!el || !el.closest || !el.dataset || !el.dataset.vt) return; if (!el.closest('.cfg-m, .cfg-pop')) return; const f = A['vt-' + el.dataset.vt]; if (f) f(el); });
/* cronômetro vivo no diálogo */
setInterval(() => {
  const b = document.querySelector('.cfg-m [data-cfg=crono] .vt-st b'); if (!b || !VT.st) return;
  const r = vtRestante(VT.st), txt = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; if (b.textContent !== txt) b.textContent = txt;
}, 500);

/* ---------- pontos de entrada ---------- */
const _cfgMenu = A['vt-menu'];
A['vt-menu'] = function () {
  const r = _cfgMenu.apply(this, arguments);
  const m = document.querySelector('#modal .vt-menu');
  if (m && !m.querySelector('[data-act=cfg-abrir]')) { const h = '<button class="btn ghost" data-act="cfg-abrir" aria-keyshortcuts=",">Configurações da sala <small class="cfg-atalho">( , )</small></button>', g = m.querySelector('[data-grp=sala] .vt-mgb');
    g ? g.insertAdjacentHTML('afterbegin', h) : m.insertAdjacentHTML('afterbegin', h); }
  return r;
};
A['vt-chipesc'] = () => cfgAbre('grade', '[data-k="grid.escala"]');
document.addEventListener('keydown', ev => {
  if (ev.key !== ',' || ev.ctrlKey || ev.metaKey || ev.altKey || !document.getElementById('vt') || document.querySelector('#modal.on')) return;
  const a = document.activeElement; if (a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable)) return;
  ev.preventDefault(); cfgAbre();
});

/* ---------- Dados: botão fixo no canto do mapa e janelinha ---------- */
function cfgPoeBotaoDados() {
  const stg = document.getElementById('vt-stage'); if (!stg || !CFG.html.dados) return;
  if (!document.getElementById('cfg-dadosb')) {
    stg.insertAdjacentHTML('beforeend', `<button type="button" class="cfg-dadosb" id="cfg-dadosb" data-act="cfg-dados" aria-expanded="false" aria-controls="cfg-dados" title="Dados e iniciativa">${cfgSvg('d20')}<span>Dados</span></button><div class="cfg-pop" id="cfg-dados" role="dialog" aria-label="Dados e iniciativa" hidden></div>`);
    CFG.pop = false;
  }
  const b = document.getElementById('cfg-dadosb'), st = VT.st, bad = b.querySelector('.cfg-badge');
  if (st.ini && st.ini.on) { const t = `Rodada ${st.ini.rodada || 1}`; if (bad) bad.textContent = t; else b.insertAdjacentHTML('beforeend', `<span class="cfg-badge">${t}</span>`); }
  else if (bad) bad.remove();
  cfgPosDados();
}
/* posição: logo acima do chip de escala, fora do d20 do site (#tray), do Dock e da barra de ferramentas */
function cfgRet(el) { if (!el) return null; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return null; const r = el.getBoundingClientRect(); return r.width && r.height ? r : null; }
const cfgCruza = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
function cfgPosDados() {
  const stg = document.getElementById('vt-stage'), b = document.getElementById('cfg-dadosb'), p = document.getElementById('cfg-dados'); if (!stg || !b) return;
  const S = stg.getBoundingClientRect(), ch = cfgRet(document.querySelector('.vt-chipesc')), bw = b.offsetWidth || 96, bh = b.offsetHeight || 44, mg = 8;
  let right = ch ? Math.max(mg, S.right - ch.right) : 14, bottom = ch ? S.bottom - ch.top + mg : 56;
  const obst = [document.getElementById('tray'), document.querySelector('.vt-dock'), document.querySelector('.vt-ferr')].map(cfgRet).filter(Boolean);
  for (let i = 0; i < 12; i++) { const r = { left: S.right - right - bw, right: S.right - right, top: S.bottom - bottom - bh, bottom: S.bottom - bottom }, o = obst.find(x => cfgCruza(r, x)); if (!o) break; bottom = S.bottom - o.top + mg; }
  b.style.right = right + 'px'; b.style.bottom = bottom + 'px';
  if (p) { const fe = cfgRet(document.querySelector('.vt-ferr')), pr = fe && S.right - fe.left + mg, larg = S.width - (pr || 0) - mg;
    p.style.bottom = (bottom + bh + mg) + 'px'; p.style.maxHeight = Math.max(160, S.height - bottom - bh - 2 * mg - 8) + 'px';
    if (pr && larg >= 270) { p.style.right = pr + 'px'; p.style.left = matchMedia('(max-width:760px)').matches ? mg + 'px' : ''; } else { p.style.right = right + 'px'; p.style.left = ''; } }
}
addEventListener('resize', () => cfgPosDados());
function cfgPintaDados() {
  const p = document.getElementById('cfg-dados'); if (!p || !CFG.pop) return;
  const old = document.getElementById('vt-expr'), val = old ? old.value : (CFG.expr || ''), a = document.activeElement, ch = p.contains(a) ? cfgChaveFoco(a) : '';
  let sel = null; if (a === old) { try { sel = [a.selectionStart, a.selectionEnd]; } catch (e) { fmLog('vtt-config.js:290', e); } }
  const log = cfgFrag(CFG.html.log).querySelector('ol'), ult = log ? [...log.children].filter(li => !li.classList.contains('muted')).slice(0, 3) : [];
  p.innerHTML = `<h4>Dados</h4>${CFG.html.dados || ''}${ult.length ? `<ol class="cfg-ult" aria-label="Últimas rolagens">${ult.map(li => li.outerHTML).join('')}</ol>` : ''}<button class="btn sm ghost cfg-vertudo" data-act="cfg-abrir" data-aba="log">Ver o registro</button>`;
  const e = document.getElementById('vt-expr'); if (e) e.value = val;
  if (ch) { const n = p.querySelector(ch); if (n) { n.focus(); if (sel && n === e) try { n.setSelectionRange(sel[0], sel[1]); } catch (x) { fmLog('vtt-config.js:294', x); } } }
}
function cfgDados(abre) {
  const p = document.getElementById('cfg-dados'), b = document.getElementById('cfg-dadosb'); if (!p || !b) return;
  if (!abre) { const e = document.getElementById('vt-expr'); if (e) CFG.expr = e.value; }
  CFG.pop = !!abre; p.hidden = !abre; b.setAttribute('aria-expanded', !!abre);
  if (abre) { cfgPosDados(); cfgPintaDados(); const e = document.getElementById('vt-expr'); (e || p).focus(); } else p.innerHTML = '';
}
A['cfg-dados'] = () => { cfgDados(!CFG.pop); if (!CFG.pop) { const b = document.getElementById('cfg-dadosb'); b && b.focus(); } };
document.addEventListener('keydown', ev => {
  if (!CFG.pop) return;
  if (ev.key === 'Escape' && !document.querySelector('#modal.on')) { const p = document.getElementById('cfg-dados'); if (p && (p.contains(document.activeElement) || document.activeElement === document.getElementById('cfg-dadosb'))) { ev.preventDefault(); ev.stopPropagation(); cfgDados(false); const b = document.getElementById('cfg-dadosb'); b && b.focus(); } }
  else if (ev.key === 'Enter' && ev.target && ev.target.id === 'vt-expr' && ev.target.closest('.cfg-pop')) { ev.preventDefault(); A['vt-dado'](); }
}, true);
document.addEventListener('pointerdown', ev => { if (!CFG.pop) return; const t = ev.target; if (t.closest && (t.closest('#cfg-dados') || t.closest('#cfg-dadosb') || t.closest('#modal'))) return; cfgDados(false); }, true);
window.addEventListener('hashchange', () => { CFG.pop = false; });

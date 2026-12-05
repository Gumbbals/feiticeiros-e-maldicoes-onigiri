/* Agente E — ficha editável no lugar.
   Na ficha pronta (modo jogo), "Editar" liga a edição na própria ficha: os valores viram campos,
   salvam com save(c) e os totais recalculam ao digitar (o foco e o cursor são preservados).
   "Concluir edição" (ou Esc) volta à leitura. Os passos de criação ficam no link "Refazer pelos passos de criação".
   Estado em memória: S.fed (ligado) e S.fedId (ficha). Corpo marcado com body.fed-on.
   Exposto: fedLiga(c), fedDesliga(), fedAplica(raiz), window.fedRefresh (troque para redesenhar outro contêiner). */
'use strict';
S.fed = false; S.fedId = null;

function fedCss() {
  if (document.getElementById('fed-css')) return;
  const s = document.createElement('style'); s.id = 'fed-css';
  s.textContent = `
body.fed-on #app .page{padding-bottom:5.5rem}
#fed-bar{position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:70;display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;justify-content:center;
  background:var(--ds-marca);color:var(--ds-marca-tx);border:2px solid var(--ds-marca-borda);border-radius:var(--ds-r-painel);padding:.5rem .7rem;box-shadow:var(--ds-sombra-2);max-width:calc(100vw - 20px)}
#fed-bar .fed-st{font-weight:700;font-size:.95rem}
#fed-bar .fed-st i{font-style:normal;font-weight:400;opacity:.85;font-size:.82rem;margin-left:.35rem}
#fed-bar .btn{min-height:40px}
#fed-bar .fed-ok{background:var(--ds-marca-tx);color:var(--ds-marca);border-color:var(--ds-marca-tx)}
#fed-bar .fed-passos{background:none;border:0;color:var(--ds-marca-tx);text-decoration:underline;text-underline-offset:3px;font-size:.85rem;cursor:pointer;min-height:40px;padding:0 .3rem}
#fed-bar button:focus-visible{outline:3px solid var(--ds-marca-tx);outline-offset:2px}
.fed-in,.fed-sel{font:inherit;min-height:32px;padding:.15rem .35rem;border-radius:4px;max-width:100%;box-sizing:border-box}
.fed-in[type=number]{width:4.6rem;text-align:center}
.fed-in.w-name{width:100%;font-weight:700}
.fed-lab{display:grid;gap:.1rem;font-size:.72rem;color:var(--tx2);text-align:center;justify-items:center}
.fed-lab.fed-lin{display:flex;align-items:center;gap:.35rem;justify-content:center;flex-wrap:wrap}
.fed-attr{cursor:default}
.fed-attr .fed-in{width:3.8rem}
.fed-tot{font-size:.75rem;color:var(--tx2)}
.fed-aj{display:flex;flex-wrap:wrap;gap:.5rem;align-items:end;margin-top:.4rem}
.fed-aj .fed-lab{text-align:left;justify-items:start}
.fed-cur{font-size:1.6rem!important;font-weight:700;width:5.2rem!important}
.fed-blk{display:grid;gap:.5rem;margin:.4rem 0}
.fed-card{border:1px solid var(--line);border-radius:6px;padding:.5rem;display:grid;gap:.4rem;background:var(--card)}
.fed-card .fed-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(7.5rem,1fr));gap:.4rem;align-items:end}
.fed-card .fed-g .fld{margin:0}
.fed-card .fld input,.fed-card .fld select,.fed-card .fld textarea{width:100%;box-sizing:border-box;min-height:34px}
.fed-card header{display:flex;justify-content:space-between;align-items:center;gap:.4rem;flex-wrap:wrap}
.fed-card header b{font-size:.9rem}
.fed-add{display:flex;gap:.4rem;flex-wrap:wrap}
.fed-hint{font-size:.78rem;color:var(--tx2);margin:.2rem 0}
.fed-per{display:grid;grid-template-columns:1fr auto auto auto;gap:.4rem;align-items:center;margin:3px 0}
.fed-per>span{min-width:0}
.fed-row-tr{display:grid;grid-template-columns:1fr auto auto;gap:.4rem;align-items:center;margin:3px 0}
body.fed-on .fp-bar form[data-form=hp],body.fed-on .vital form[data-form=hp],body.fed-on .fp-bar.pv>.row,body.fed-on .fp-bar.pe>.row,body.fed-on .vital.pe>.row{display:none}
.fed-ret{display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.3rem}
.sh-id .fed-in.w-name{font-size:1.5rem}
.fed-on .fp-id .fp-c .fed-in{width:100%}
[data-act=ch-modo][aria-pressed=true]{outline:2px solid var(--acc);outline-offset:1px}
@media(max-width:759px){
  #fed-bar{bottom:calc(62px + env(safe-area-inset-bottom));width:calc(100vw - 16px);gap:0 .5rem;padding:.25rem .5rem;border-radius:10px}
  #fed-bar .fed-st i{display:none}
  #fed-bar .fed-passos{flex-basis:100%;font-size:.8rem}
  #fed-bar .btn,#fed-bar .fed-passos{min-height:44px}
  body.fed-on #app .page{padding-bottom:9rem}
  .fed-in,.fed-sel,.fed-card .fld input,.fed-card .fld select{min-height:44px;font-size:16px}
  .fed-card .fld textarea{font-size:16px}
  .fed-per{grid-template-columns:1fr auto auto}
  .fed-per>b{display:none}
  .fed-card .btn,.fed-add .btn{min-height:44px}
}`;
  document.head.appendChild(s);
}

const fedEsc = s => esc(s == null ? '' : String(s));
function fedAtivo(c) { return !!(S.fed && c && c.kind === 'char' && c.modo === 'jogo' && S.fedId === c.id); }

/* campo com rótulo acessível; data-fb = caminho no objeto da ficha */
function fedCampo(label, path, val, o = {}) {
  const at = `data-fb="${path}" ${o.calc ? 'data-fbcalc' : ''} ${o.rr ? 'data-rerender' : ''}`;
  let inp;
  if (o.opts) inp = `<select class="fed-sel" ${at} ${o.num ? 'data-num' : ''}>${o.opts.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${fedEsc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${fedEsc(l)}</option>`; }).join('')}</select>`;
  else if (o.area) inp = `<textarea class="fed-in" ${at} rows="${o.area}" placeholder="${fedEsc(o.ph || '')}">${fedEsc(val)}</textarea>`;
  else inp = `<input class="fed-in" ${at} type="${o.type || 'text'}" value="${fedEsc(val)}" placeholder="${fedEsc(o.ph || '')}" ${o.min != null ? `min="${o.min}"` : ''} ${o.max != null ? `max="${o.max}"` : ''} ${o.type === 'number' ? 'inputmode="numeric"' : ''}>`;
  return `<label class="fld ${o.cls || ''}"><span>${fedEsc(label)}</span>${inp}</label>`;
}
/* campo compacto (sem a moldura .fld), para células da ficha */
function fedMini(label, path, val, o = {}) {
  const num = o.type !== 'text';
  return `<label class="fed-lab ${o.row ? 'fed-lin' : ''}"><span>${fedEsc(label)}</span><input class="fed-in ${o.cls || ''}" data-fb="${path}" ${num ? 'data-fbcalc' : ''} type="${num ? 'number' : 'text'}" ${num ? 'inputmode="numeric"' : ''} value="${fedEsc(val)}" ${o.min != null ? `min="${o.min}"` : ''} ${o.max != null ? `max="${o.max}"` : ''} aria-label="${fedEsc(o.aria || label)}"></label>`;
}
const fedTreinoSel = (path, v, aria) => `<select class="fed-sel" data-fb="${path}" data-num data-fbcalc aria-label="${fedEsc(aria)}">${[[0, '—'], [1, 'Treinado'], [2, 'Mestre']].map(([x, l]) => `<option value="${x}" ${+v === x ? 'selected' : ''}>${l}</option>`).join('')}</select>`;

/* ---------- blocos editáveis ---------- */
function fedAtaques(c, k) {
  const tpl = `{"nome":"Novo ataque","attr":"FOR","dano":"1d6","crit":20,"tr":1,"bonus":0,"tipo":""}`;
  return `<div class="fed-blk" data-fed-blk="ataques">${c.ataques.map((a, i) => { const b = typeof atkB === 'function' ? atkB(k, a) : k.M[a.attr] + k.half + (a.tr ? k.bt : 0) + (+a.bonus || 0);
    return `<div class="fed-card" role="group" aria-label="Ataque ${i + 1}: ${fedEsc(a.nome)}"><header><b>Ataque ${sig(b)}</b><button class="btn ghost sm" data-act="li-del" data-path="ataques" data-i="${i}" aria-label="Remover o ataque ${fedEsc(a.nome)}">Remover</button></header>
    <div class="fed-g">${fedCampo('Nome', `ataques.${i}.nome`, a.nome, { cls: 'grow' })}${fedCampo('Atributo', `ataques.${i}.attr`, a.attr, { opts: ATTRS.map(x => [x[0], x[1]]), calc: 1 })}${fedCampo('Dano', `ataques.${i}.dano`, a.dano, { ph: '1d8' })}${fedCampo('Tipo de dano', `ataques.${i}.tipo`, a.tipo || '', { ph: 'Cortante' })}${fedCampo('Crítico', `ataques.${i}.crit`, a.crit || 20, { type: 'number', min: 1, max: 20, calc: 1 })}${fedCampo('Outros bônus', `ataques.${i}.bonus`, +a.bonus || 0, { type: 'number', calc: 1 })}
    <label class="chk"><input type="checkbox" data-fb="ataques.${i}.tr" data-fbcalc ${a.tr ? 'checked' : ''}> Treinado</label></div></div>`; }).join('') || '<p class="fed-hint">Nenhum ataque ainda. Adicione a arma ou o ataque desarmado.</p>'}
    <div class="fed-add"><button class="btn sm" data-act="li-add" data-path="ataques" data-tpl='${tpl}'>Adicionar ataque</button></div></div>`;
}
function fedLista(c, path, titulo, cats, filtro) {
  const L = getPath(c, path) || [];
  return `<section class="blk fed-blk" data-fed-blk="${path}"><header class="blk-h"><h3>${titulo}</h3></header>
  ${L.map((h, i) => `<div class="fed-card" role="group" aria-label="${fedEsc(titulo)}: ${fedEsc(h.n)}"><header>${h.hb ? '<b>Texto próprio</b>' : `<b>${fedEsc(h.n)}</b> <span class="src">${fedEsc(h.src || '')}</span>`}<button class="btn ghost sm" data-act="li-del" data-path="${path}" data-i="${i}" aria-label="Remover ${fedEsc(h.n)}">Remover</button></header>
    ${h.hb ? `<div class="fed-g">${fedCampo('Nome', `${path}.${i}.n`, h.n)}${fedCampo('Fonte', `${path}.${i}.src`, h.src || '')}</div>` : ''}${typeof choiceUI === 'function' ? choiceUI(c, path, i, h) : ''}${fedCampo(h.hb ? 'Texto' : 'Texto de ' + h.n, `${path}.${i}.t`, h.t || '', { area: 3 })}</div>`).join('') || '<p class="fed-hint">Nada registrado ainda.</p>'}
  <div class="fed-add"><button class="btn sm ghost" data-act="ch-pick" data-path="${path}" data-cats="${cats.join(',')}" data-title="${fedEsc(titulo)}" ${filtro ? `data-filter="${filtro}"` : ''}>Escolher do livro</button><button class="btn sm ghost" data-act="li-add" data-path="${path}" data-tpl='{"n":"Novo texto","t":"","src":"Homebrew","hb":true}'>Escrever um texto próprio</button></div></section>`;
}
function fedHabs(c) {
  const sp = [...new Set(c.niveis)].map(s => SPECS[s].cat); const rs = c.origem === 'restringido';
  return `<p class="fed-hint">As habilidades do livro mantêm o nome para que o efeito automático continue valendo; o texto pode ser ajustado.</p>
  ${fedLista(c, 'habs', 'Habilidades de especialização', sp, 'HABILIDADES DE')}${fedLista(c, 'talentos', 'Talentos', ['talento'])}
  ${rs ? '' : fedLista(c, 'aptidoes', 'Aptidões amaldiçoadas', ['aptidao', ...(c.origem === 'maldicao' || c.hospedeiro ? ['x_maldicao_apt'] : [])])}
  <section class="blk fed-blk" data-fed-blk="votos"><header class="blk-h"><h3>Votos de restrição</h3></header>
  ${c.votos.map((v, i) => `<div class="fed-card" role="group" aria-label="Voto: ${fedEsc(v.nome)}"><header><b>Voto ${i + 1}</b><button class="btn ghost sm" data-act="li-del" data-path="votos" data-i="${i}" aria-label="Remover o voto ${fedEsc(v.nome)}">Remover</button></header>
    <div class="fed-g">${fedCampo('Voto', `votos.${i}.nome`, v.nome)}${fedCampo('Peso', `votos.${i}.peso`, v.peso, { opts: ['Leve', 'Médio', 'Pesado', 'Extremo', 'Emergencial', 'Contratual', 'Restrição Congênita'] })}</div>${fedCampo('Benefício e malefício', `votos.${i}.desc`, v.desc || '', { area: 2 })}</div>`).join('') || '<p class="fed-hint">Nenhum voto.</p>'}
  <div class="fed-add"><button class="btn sm ghost" data-act="li-add" data-path="votos" data-tpl='{"nome":"Novo voto","peso":"Leve","desc":""}'>Adicionar voto</button></div></section>`;
}
function fedTecnica(c, k) {
  const est = c.origem === 'restringido' || c.origem === 'semtecnica';
  const fe = feiticosEdit(c, est ? 'Técnicas marciais e de estilo' : 'Feitiços', { bindNome: 'data-fb' }); /* F9: o nome do atributo vai como opção, sem replace */
  return `<div class="fed-card"><div class="fed-g">${fedCampo(est ? 'Estilo' : 'Nome da técnica', 'tecnica.nome', c.tecnica.nome || '')}</div>${fedCampo(est ? 'Funcionamento do estilo' : 'Funcionamento básico', 'tecnica.func', c.tecnica.func || '', { area: 4 })}
  ${est ? '' : `<div class="fed-g">${AU.map(a => fedCampo(`${APTN[a]} (${a})`, 'apt.' + a, c.apt[a] || 0, { type: 'number', min: 0, max: 5, calc: 1 })).join('')}</div>`}</div>${fe}`;
}
function fedPericias(c, k) {
  return `<h3>Perícias</h3><div class="fed-blk">${fedCampo('Ofício treinado', 'oficio', c.oficio || '', { ph: 'Ferreiro, Canalizador…' })}
  ${PERICIAS.map(([p, a]) => { const st = c.pericias[p] || {}; return `<div class="fed-per"><span>${p} <i class="muted">${a}</i></span>${fedTreinoSel(`pericias.${p}.t`, st.t || 0, 'Treino em ' + p)}<input class="fed-in" type="number" inputmode="numeric" data-fb="pericias.${p}.o" data-fbcalc value="${+st.o || 0}" aria-label="Outros bônus em ${p}"><b>${sig(k.per[p].total)}</b></div>`; }).join('')}</div>`;
}

/* ---------- transforma a ficha desenhada em campos ---------- */
function fedAplica(root) {
  root = root || document.getElementById('app'); const c = curEnt(); if (!root || !fedAtivo(c)) return;
  const k = calcChar(c), fp = root.querySelector('.fp'), cl = root.querySelector('.sheet');
  const btnEd = root.querySelector('[data-act="ch-modo"][data-m="edicao"]'); if (btnEd) { btnEd.textContent = 'Concluir edição'; btnEd.setAttribute('aria-pressed', 'true'); }
  const ret = `<div class="fed-ret"><button class="btn ghost sm" data-act="img-edit" data-id="${c.id}">${c.avatar || c.retrato ? 'Trocar retrato' : 'Enviar retrato'}</button><button class="btn ghost sm" data-act="ava-chibi">Usar um retrato pronto</button>${c.avatar || c.retrato ? '<button class="btn ghost sm" data-act="fed-semret">Remover retrato</button>' : ''}</div>`;
  if (fp) {
    /* identificação */
    root.querySelectorAll('.fp-id .fp-c').forEach(cell => { const l = (cell.querySelector('span') || {}).textContent, b = cell.querySelector('b'); if (!b) return;
      if (l === 'Personagem') b.innerHTML = `<input class="fed-in w-name" data-fb="nome" value="${fedEsc(c.nome)}" aria-label="Nome do personagem" placeholder="Nome">`;
      if (l === 'Jogador') b.innerHTML = `<input class="fed-in" data-fb="jogador" value="${fedEsc(c.jogador)}" aria-label="Jogador" placeholder="Jogador">`; });
    const por = root.querySelector('.fp-por'); if (por && !por.querySelector('.fed-ret')) por.insertAdjacentHTML('beforeend', ret);
    /* atributos */
    root.querySelectorAll('.fp-attrs .fp-attr').forEach((bt, i) => { const [a, n] = ATTRS[i] || []; if (!a) return;
      const d = document.createElement('div'); d.className = 'frame fp-attr fed-attr'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', n);
      d.innerHTML = `<i aria-hidden="true">${ATTR_ICON[a]}</i><span>${n}</span><b>${sig(k.M[a])}</b>${fedMini('Base', 'base.' + a, c.base[a], { min: 1, max: 30, aria: n + ' base' })}<em class="fed-tot">Total ${k.A[a]}</em>`; bt.replaceWith(d); });
    /* ataques: troca as linhas pelos cartões editáveis */
    const rows = [...root.querySelectorAll('.fp-rolls .fp-row')].filter(r => r.querySelector('.rollb.dmg'));
    const vazio = [...root.querySelectorAll('.fp-rolls p.muted')].find(p => /ataque/i.test(p.textContent));
    const ancora = rows[0] || vazio || [...root.querySelectorAll('.fp-rolls h3.fp-s')].find(h => /Resist/.test(h.textContent));
    if (ancora && !root.querySelector('.fp-rolls [data-fed-blk=ataques]')) { const w = document.createElement('div'); w.innerHTML = fedAtaques(c, k); ancora.parentNode.insertBefore(w.firstElementChild, ancora.classList.contains('fp-s') ? ancora : ancora); }
    rows.forEach(r => r.remove()); if (vazio) vazio.remove();
    /* testes de resistência e perícias: treino */
    root.querySelectorAll('.fp-rolls .fp-row').forEach(r => { const rb = r.querySelector('.rollb[data-l]'), em = r.querySelector('em'); if (!rb || !em) return; const l = rb.dataset.l;
      if (l.startsWith('TR de ')) { const p = l.slice(6); em.replaceWith(Object.assign(document.createElement('span'), { innerHTML: fedTreinoSel(`trs.${p}`, c.trs[p] || 0, 'Treino em ' + p) })); }
      else if (PERICIAS.some(x => x[0] === l)) em.replaceWith(Object.assign(document.createElement('span'), { innerHTML: fedTreinoSel(`pericias.${l}.t`, (c.pericias[l] || {}).t || 0, 'Treino em ' + l) })); });
    const pS = [...root.querySelectorAll('.fp-rolls h3.fp-s')].find(h => h.textContent === 'Perícias');
    if (pS && !root.querySelector('[data-fb=oficio]')) pS.insertAdjacentHTML('afterend', `<div class="fed-aj">${fedMini('Ofício treinado', 'oficio', c.oficio || '', { type: 'text', row: 1 })}</div>`);
    /* Defesa, deslocamento, iniciativa, atenção */
    const bx = root.querySelectorAll('.fp-big .fp-bx');
    if (bx[0]) bx[0].insertAdjacentHTML('beforeend', fedMini('Ajuste', 'bonus.def', +c.bonus.def || 0, { aria: 'Ajuste da Defesa', row: 1 }));
    if (bx[1]) bx[1].insertAdjacentHTML('beforeend', fedMini('Ajuste (m)', 'bonus.desl', +c.bonus.desl || 0, { aria: 'Ajuste do deslocamento em metros', row: 1 }));
    root.querySelectorAll('.fp-st .fp-row').forEach(r => { const t = (r.querySelector('span') || {}).textContent; const m = { Iniciativa: ['bonus.ini', 'Ajuste da Iniciativa'], 'Atenção': ['bonus.aten', 'Ajuste da Atenção'] }[t];
      if (m && !r.nextElementSibling?.classList.contains('fed-aj')) r.insertAdjacentHTML('afterend', `<div class="fed-aj">${fedMini('Ajuste', m[0], +getPath(c, m[0]) || 0, { aria: m[1], row: 1 })}</div>`); });
    /* PV e PE */
    const pv = root.querySelector('.fp-bar.pv'), pe = root.querySelector('.fp-bar.pe');
    if (pv) { const cur = pv.querySelector('.fp-cur'); if (cur) cur.outerHTML = `<input class="fed-in fed-cur" type="number" inputmode="numeric" data-fb="rec.pv" data-fbcalc value="${c.rec.pv}" aria-label="Pontos de Vida atuais">`;
      const tb = [...pv.querySelectorAll('.fp-nums > div')].find(d => /Temp/.test(d.textContent)); if (tb) tb.innerHTML = fedMini('Temp.', 'rec.pvt', c.rec.pvt || 0, { min: 0, aria: 'Pontos de Vida temporários' });
      pv.insertAdjacentHTML('beforeend', `<div class="fed-aj">${fedMini('Ajuste do máximo', 'bonus.pv', +c.bonus.pv || 0, { aria: 'Ajuste do máximo de Pontos de Vida', row: 1 })}</div>`); }
    if (pe) { const cur = pe.querySelector('.fp-cur'); if (cur) cur.outerHTML = `<input class="fed-in fed-cur" type="number" inputmode="numeric" data-fb="rec.pe" data-fbcalc value="${c.rec.pe}" aria-label="${k.stamina ? 'Estamina atual' : 'Energia Amaldiçoada atual'}">`;
      pe.insertAdjacentHTML('beforeend', `<div class="fed-aj">${fedMini('Ajuste do máximo', 'bonus.pe', +c.bonus.pe || 0, { aria: 'Ajuste do máximo de ' + (k.stamina ? 'Estamina' : 'Energia Amaldiçoada'), row: 1 })}</div>`); }
  }
  if (cl) {
    const h1 = cl.querySelector('.sh-id h1'); if (h1) h1.innerHTML = `<input class="fed-in w-name" data-fb="nome" value="${fedEsc(c.nome)}" aria-label="Nome do personagem" placeholder="Nome">`;
    const id = cl.querySelector('.sh-id'); if (id && !id.querySelector('.fed-ret')) id.insertAdjacentHTML('beforeend', `<div class="fed-aj">${fedMini('Jogador', 'jogador', c.jogador || '', { type: 'text', row: 1 })}</div>${ret}`);
    cl.querySelectorAll('.sh-side .attrs.big > button').forEach((bt, i) => { const [a, n] = ATTRS[i] || []; if (!a) return;
      const d = document.createElement('div'); d.className = 'fed-attr'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', n);
      d.innerHTML = `<span>${a}</span><b>${k.A[a]}</b><i>${sig(k.M[a])}</i>${fedMini('Base', 'base.' + a, c.base[a], { min: 1, max: 30, aria: n + ' base' })}`; bt.replaceWith(d); });
    cl.querySelectorAll('.sh-side .rolls > button[data-l^="TR de "]').forEach(bt => { const p = bt.dataset.l.slice(6);
      const d = document.createElement('div'); d.className = 'fed-row-tr'; d.innerHTML = `<span>${p}</span>${fedTreinoSel(`trs.${p}`, c.trs[p] || 0, 'Treino em ' + p)}<b>${sig(k.tr[p].total)}</b>`; bt.replaceWith(d); });
    const vp = cl.querySelector('.vital.pv'), ve = cl.querySelector('.vital.pe');
    if (vp) { const b = vp.querySelector('.v-top b'); if (b) b.innerHTML = `<input class="fed-in fed-cur" type="number" inputmode="numeric" data-fb="rec.pv" data-fbcalc value="${c.rec.pv}" aria-label="Pontos de Vida atuais"><i>/ ${k.pv.total}</i>`;
      vp.insertAdjacentHTML('beforeend', `<div class="fed-aj">${fedMini('Temporários', 'rec.pvt', c.rec.pvt || 0, { min: 0, aria: 'Pontos de Vida temporários', row: 1 })}${fedMini('Ajuste do máximo', 'bonus.pv', +c.bonus.pv || 0, { aria: 'Ajuste do máximo de Pontos de Vida', row: 1 })}</div>`); }
    if (ve) { const b = ve.querySelector('.v-top b'); if (b) b.innerHTML = `<input class="fed-in fed-cur" type="number" inputmode="numeric" data-fb="rec.pe" data-fbcalc value="${c.rec.pe}" aria-label="${k.stamina ? 'Estamina atual' : 'Energia Amaldiçoada atual'}"><i>/ ${k.pe.total}</i>`;
      ve.insertAdjacentHTML('beforeend', `<div class="fed-aj">${fedMini('Ajuste do máximo', 'bonus.pe', +c.bonus.pe || 0, { aria: 'Ajuste do máximo de ' + (k.stamina ? 'Estamina' : 'Energia Amaldiçoada'), row: 1 })}</div>`); }
    const sl = cl.querySelector('.vital.v3 .statline'); if (sl) sl.insertAdjacentHTML('afterend', `<div class="fed-aj">${[['Defesa', 'bonus.def'], ['Deslocamento (m)', 'bonus.desl'], ['Iniciativa', 'bonus.ini'], ['Atenção', 'bonus.aten']].map(([l, p]) => fedMini('Ajuste ' + l, p, +getPath(c, p) || 0, { row: 1 })).join('')}</div>`);
  }
  /* o restante (inventário, diário, resistências, XP...) passa a usar o mesmo salvamento sem perder o foco */
  root.querySelectorAll('.fp [data-bind], .sheet [data-bind]').forEach(el => { if (el.dataset.ent) return; el.dataset.fb = el.dataset.bind; el.removeAttribute('data-bind'); if (el.type === 'number' || el.tagName === 'SELECT' || el.type === 'checkbox') el.dataset.fbcalc = ''; });
}

/* abas em modo de edição */
const _fedTab = {}; ['combate', 'pericias', 'tecnica', 'habs'].forEach(t => { _fedTab[t] = TAB[t]; });
TAB.combate = (c, k) => fedAtivo(c) ? `<section class="blk"><h3>Ataques</h3>${fedAtaques(c, k)}</section>${fmExt.secoes('tab-combate-depois-ataques', c, k)}` : _fedTab.combate(c, k);
TAB.pericias = (c, k) => fedAtivo(c) ? fedPericias(c, k) : _fedTab.pericias(c, k);
TAB.tecnica = (c, k) => fedAtivo(c) ? fedTecnica(c, k) : _fedTab.tecnica(c, k);
TAB.habs = (c, k) => fedAtivo(c) ? fedHabs(c, k) : _fedTab.habs(c, k);

/* ---------- salvar e recalcular sem perder o foco ---------- */
function fedSet(el) {
  const c = el.dataset.ent ? ent(el.dataset.ent) : curEnt(); if (!c) return null;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'number' || el.dataset.num != null) { v = v === '' ? 0 : +v; if (isNaN(v)) v = 0; if (el.min !== '' && v < +el.min) v = +el.min; if (el.max !== '' && v > +el.max) v = +el.max; }
  setPath(c, el.dataset.fb, v);
  if (el.dataset.fb === 'rec.pv' || el.dataset.fb === 'rec.pe') { const k = calcChar(c); if (el.dataset.fb === 'rec.pv') c.rec.pv = clamp(c.rec.pv, -k.pv.total * 2, k.pv.total + 999); }
  save(c); return c;
}
function fedChave(el) {
  if (!el || el === document.body) return null;
  if (el.dataset && el.dataset.fb) return { fb: el.dataset.fb };
  const app = document.getElementById('app'); if (!app || !app.contains(el)) return null;
  const L = [...app.querySelectorAll('input,select,textarea,button,a[href]')]; return { i: L.indexOf(el), tag: el.tagName };
}
let fedT = 0;
function fedRedesenha() {
  clearTimeout(fedT); fedT = 0;
  const a = document.activeElement, ch = fedChave(a); let ss = null, se = null, raw = null;
  try { if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) { raw = a.value; ss = a.selectionStart; se = a.selectionEnd; } } catch (e) { fmLog('ficha-edita.js:209', e); }
  (window.fedRefresh || render)();
  if (!ch) return;
  const app = document.getElementById('app'); let n = null;
  if (ch.fb) n = [...document.querySelectorAll('[data-fb]')].find(x => x.dataset.fb === ch.fb);
  else if (app && ch.i >= 0) { const L = [...app.querySelectorAll('input,select,textarea,button,a[href]')]; if (L[ch.i] && L[ch.i].tagName === ch.tag) n = L[ch.i]; }
  if (!n) return;
  if (raw != null && (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA') && n.type !== 'checkbox') n.value = raw;
  n.focus({ preventScroll: true });
  try { if (ss != null && n.setSelectionRange) n.setSelectionRange(ss, se); } catch (e) { fmLog('ficha-edita.js:218', e); }
}
function fedAgenda(ms) { clearTimeout(fedT); fedT = setTimeout(fedRedesenha, ms); }
document.addEventListener('input', ev => {
  const el = ev.target; if (!el.dataset || !el.dataset.fb) return;
  if (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio') return;
  fedSet(el); if (el.dataset.fbcalc != null || el.type === 'number') fedAgenda(180);
});
document.addEventListener('change', ev => {
  const el = ev.target; if (!el.dataset || !el.dataset.fb) return;
  fedSet(el);
  /* números já redesenham ao digitar; aqui só listas, caixas e nomes que aparecem em títulos */
  if (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio' || el.dataset.rerender != null) fedAgenda(0);
});

/* ---------- ligar e desligar ---------- */
function fedBarra(on) {
  let b = document.getElementById('fed-bar');
  if (!on) { if (b) b.remove(); return; }
  if (b) return;
  b = document.createElement('div'); b.id = 'fed-bar'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Edição da ficha');
  b.innerHTML = `<span class="fed-st" role="status">Editando a ficha<i>salva sozinha</i></span><button class="btn sm fed-ok" data-act="fed-ok">Concluir edição</button><button class="fed-passos" data-act="fed-passos">Refazer pelos passos de criação</button>`;
  document.body.appendChild(b);
}
function fedLiga(c) {
  c = c || curEnt(); if (!c || c.kind !== 'char') return;
  if (c.modo !== 'jogo') { c.modo = 'jogo'; save(c); }
  S.fed = true; S.fedId = c.id; render();
  const n = document.querySelector('#app [data-fb=nome]'); if (n) n.focus({ preventScroll: true });
}
function fedDesliga(foco) {
  if (!S.fed) return; clearTimeout(fedT); fedT = 0; S.fed = false; S.fedId = null; render();
  if (foco !== false) { const b = document.querySelector('#app [data-act="ch-modo"][data-m="edicao"]'); if (b) b.focus({ preventScroll: true }); }
  toast('Edição concluída');
}
window.fedLiga = fedLiga; window.fedDesliga = fedDesliga; window.fedAplica = fedAplica;

const _fedModo = A['ch-modo'];
A['ch-modo'] = (el, ev) => {
  const c = curEnt(), m = el && el.dataset ? el.dataset.m : null;
  if (c && c.kind === 'char' && m === 'edicao' && c.modo === 'jogo' && (c.done || c.modo === 'jogo')) { if (fedAtivo(c)) fedDesliga(); else fedLiga(c); return; }
  S.fed = false; S.fedId = null; return _fedModo(el, ev);
};
A['fed-ok'] = () => fedDesliga();
A['fed-passos'] = () => { S.fed = false; S.fedId = null; fedBarra(false); document.body.classList.remove('fed-on'); _fedModo({ dataset: { m: 'edicao' } }); };
A['fed-semret'] = () => { const c = curEnt(); if (!c) return; c.avatar = ''; delete c.retrato; save(c); fedRedesenha(); toast('Retrato removido'); };

fmExt.filtro('decorate', 'ficha-edita:fedDec', function (r, base) { fedCss();
  const c = curEnt();
  if (S.fed && !(base === 'ficha' && fedAtivo(c))) { S.fed = false; S.fedId = null; }
  if (base === 'ficha') document.querySelectorAll('#app .vital .bar[role=progressbar]:not([aria-label])').forEach(b => b.setAttribute('aria-label', b.classList.contains('pv') ? 'Pontos de Vida' : 'Energia'));
  const on = !!S.fed;
  document.body.classList.toggle('fed-on', on); fedBarra(on);
  if (on) fedAplica(document.getElementById('app'));
  return r; });
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape' || !S.fed) return;
  const m = document.getElementById('modal'); if (m && m.classList.contains('on')) return;
  if (document.querySelector('#pop.on')) return;
  ev.preventDefault(); ev.stopPropagation(); fedDesliga();
}, true);

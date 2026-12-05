/* ===== Combos (Agente C): a pessoa monta a própria rolagem de dano com as partes da ficha =====
   Dados na própria ficha: c.combos = [{ id, nome, pe, nota, partes: [{ tipo: 'ataque'|'hab'|'dados'|'fixo', ref, expr, n, dano }] }]
     ataque: ref = nome do ataque em c.ataques; o dano é o mesmo do botão Dano da ficha (dano da arma + modificador do atributo).
     hab:    ref = nome do feitiço ou técnica em c.feiticos que tem "Dano ou cura" rolável; usa f.dano e f.tipo.
     dados:  expr = expressão de dados validada por rollExpr; dano = tipo de dano.
     fixo:   n = número inteiro; dano = tipo de dano.
   O site não inventa números: soma exatamente o que o jogador montou, com os valores que a ficha já calcula (calcChar, atkB).
   Expõe window.cmbSecao(c, o), window.cmbRolar(c, id) -> { partes, totais, total, acerto }, window.cmbLista(c). */
(function () {
  'use strict';
  const PFX = 'cmb';

  /* ---------- estilo, injetado uma vez ---------- */
  if (!document.getElementById('cmb-css')) {
    const st = document.createElement('style'); st.id = 'cmb-css';
    st.textContent = `
.cmb-sec{margin:1rem 0}
.cmb-sec .cmb-h{display:flex;justify-content:space-between;align-items:center;gap:.6rem;flex-wrap:wrap;border-bottom:2px solid var(--line);margin-bottom:.5rem;padding-bottom:.2rem}
.cmb-sec .cmb-h :is(h2,h3){margin:.2em 0}
.cmb-sec.frame .cmb-h{border-bottom:0;justify-content:center;position:relative}
.cmb-sec.frame .cmb-h .fp-t{margin:0}
.cmb-sec .cmb-int{margin:.2rem 0 .6rem;color:var(--tx2)}
.cmb-list{list-style:none;margin:0;padding:0;display:grid;gap:.55rem}
.cmb-it{border:1px solid var(--line);border-radius:8px;padding:.6rem .7rem;background:var(--bg);min-width:0}
.cmb-it h4{margin:0 0 .2rem;font:700 1.12rem var(--disp);overflow-wrap:anywhere}
.cmb-it .cmb-cus{font:600 .9rem var(--disp);color:var(--tx);border:1px solid var(--line);border-radius:999px;padding:.05rem .5rem;margin-left:.4rem;white-space:nowrap;vertical-align:.1em}
.cmb-it .cmb-pts{margin:.1rem 0 .35rem;font-size:.92rem;color:var(--tx2);overflow-wrap:anywhere}
.cmb-it .cmb-nota{margin:.1rem 0 .4rem;font-size:.9rem;font-style:italic;overflow-wrap:anywhere}
.cmb-acts{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}
.cmb-acts .cmb-sp{flex:1 1 auto}
.cmb-ico{min-width:40px;padding-left:.4rem!important;padding-right:.4rem!important}
.cmb-ico svg{width:18px;height:18px;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.cmb-conf{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin-top:.45rem;padding:.45rem .55rem;border-left:4px solid var(--pv,var(--acc));background:var(--card);border-radius:0 6px 6px 0}
.cmb-conf span{flex:1 1 12rem}
.cmb-ult{margin:.45rem 0 0;font-size:.92rem;overflow-wrap:anywhere}
.cmb-ult:empty{display:none}
.cmb-ult b{font:700 1.05rem var(--disp)}
.cmb-vazio{padding:.6rem .7rem;border:1.5px dashed var(--line);border-radius:8px;color:var(--tx2)}
.cmb-vazio p{margin:.15rem 0}
body.fed-on .cmb-sec [data-act="cmb-rolar"]{display:none}
/* registro de rolagens: uma linha por parte */
.roll-d .cmb-r{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:.2rem;align-items:center}
.roll-d .cmb-r b{font-weight:700}
.roll-d .cmb-tot{border-top:1px solid var(--line2);padding-top:.2rem;margin-top:.1rem;color:var(--tx)}
.roll-d .cmb-av{color:var(--pv,var(--acc))}
/* editor */
.modal-box.cmb-ed{width:min(620px,100%)}
.cmb-ed .cmb-g2{display:grid;grid-template-columns:1fr 12rem;gap:0 .7rem}
.cmb-ed select{width:100%}
.cmb-ed fieldset{border:1px solid var(--line);border-radius:8px;padding:.5rem .7rem .7rem;margin:0 0 .8rem;min-width:0}
.cmb-ed legend{font:700 1.05rem var(--disp);padding:0 .3rem}
.cmb-ed .cmb-pl{list-style:none;margin:0 0 .3rem;padding:0;display:grid;gap:.35rem}
.cmb-ed .cmb-pi{display:flex;align-items:center;gap:.35rem;border-bottom:1px solid var(--line2);padding:.25rem 0}
.cmb-ed .cmb-pi .cmb-pn{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
.cmb-ed .cmb-pi .cmb-pn i{color:var(--tx2);font-style:normal;font-size:.9rem}
.cmb-ed .cmb-pi .cmb-num{font:700 .95rem var(--disp);color:var(--tx2);min-width:1.4rem}
.cmb-ed .cmb-add{display:grid;gap:0 .7rem;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));align-items:end}
.cmb-ed .cmb-add .fld{margin-bottom:.5rem}
.cmb-ed .cmb-err{color:var(--pv,#b00020);font-size:.9rem;margin:.1rem 0 .4rem;font-weight:600}
.cmb-ed .cmb-err:empty{display:none}
.cmb-ed [aria-invalid="true"]{border-color:var(--pv,#b00020)}
.cmb-ed .cmb-dica{font-size:.88rem;color:var(--tx2);margin:.1rem 0 .5rem}
.cmb-ed .cmb-foot{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:flex-end;margin-top:.4rem}
.cmb-sec :is(.btn,button):focus-visible,.cmb-ed :is(.btn,button,input,select,textarea):focus-visible{outline:3px solid var(--acc);outline-offset:2px}
@media (max-width:759px),(pointer:coarse){
  .cmb-sec .btn,.cmb-ed .btn,.cmb-ed input,.cmb-ed select{min-height:44px}
  .cmb-ico{min-width:44px}
  .cmb-ed .cmb-g2{grid-template-columns:1fr}
}
@media print{.cmb-acts,.cmb-sec .cmb-h .btn,.cmb-conf{display:none!important}}`;
    document.head.appendChild(st);
  }

  /* ---------- utilidades ---------- */
  const ICO = {
    up: fi('acima'),
    down: fi('abaixo'),
    del: fi('fechar'),
  };
  const TIPOS = { ataque: 'Ataque da ficha', hab: 'Feitiço ou técnica com dano', dados: 'Dados livres', fixo: 'Bônus fixo' };
  const SEM_TIPO = 'Sem tipo';
  const lista = c => (c && Array.isArray(c.combos)) ? c.combos : [];
  const achaCombo = (c, id) => lista(c).find(x => x && x.id === id) || null;
  const charDe = el => { const id = el && el.dataset && el.dataset.c; return (id && ent(id)) || curEnt(); };
  const limpa = x => String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
  const exprOk = x => { const s = limpa(x); return s.length > 0 && s.length <= 60 && /d/i.test(s) && !!rollExpr(s); };
  const exprNorm = x => String(x).replace(/\+-/g, '-');
  const peNome = k => k && k.peName === 'Estamina' ? 'Estamina' : 'Pontos de Energia';
  const peCur = (c, k) => c.rec && c.rec.pe != null ? +c.rec.pe : k.pe.total;
  const fmtTipo = t => limpa(t) || SEM_TIPO;
  /* feitiços ou técnicas com "Dano ou cura" rolável (o campo da ficha) */
  const habsComDano = c => (c.feiticos || []).filter(f => f && f.nome && f.dano && rollExpr(String(f.dano)));
  const achaAtk = (c, ref) => (c.ataques || []).find(a => a && a.nome === ref) || null;
  const achaHab = (c, ref) => (c.feiticos || []).find(f => f && f.nome === ref) || null;

  /* expressão e tipo de cada parte, a partir do que a ficha já calcula */
  function resolve(c, k, p) {
    if (!p) return { erro: 'Parte vazia.' };
    if (p.tipo === 'ataque') {
      const a = achaAtk(c, p.ref); if (!a) return { rot: p.ref || 'Ataque', erro: 'Ataque não está mais na ficha.' };
      const m = k.M[a.attr] || 0, expr = exprNorm(`${limpa(a.dano)}+${m}`);
      if (!limpa(a.dano) || !rollExpr(expr)) return { rot: a.nome, erro: `O dano "${limpa(a.dano)}" não é uma rolagem.` };
      return { rot: a.nome, expr, mostra: `${limpa(a.dano)}${m ? sig(m) : ''}`, tipoDano: fmtTipo(a.tipo), atk: { b: atkB(k, a), crit: +a.crit || 20, nome: a.nome } };
    }
    if (p.tipo === 'hab') {
      const f = achaHab(c, p.ref); if (!f) return { rot: p.ref || 'Feitiço', erro: 'Feitiço ou técnica não está mais na ficha.' };
      const expr = exprNorm(limpa(f.dano)); if (!expr || !rollExpr(expr)) return { rot: f.nome, erro: 'Sem "Dano ou cura" rolável na ficha.' };
      return { rot: f.nome, expr, mostra: expr, tipoDano: fmtTipo(f.tipo), atk: f.tr === 'ataque' ? { b: k.atkTec.total, crit: 20, nome: f.nome, tec: 1 } : null, pe: +f.pe || 0 };
    }
    if (p.tipo === 'dados') {
      const expr = exprNorm(limpa(p.expr)); if (!exprOk(expr)) return { rot: 'Dados', erro: `"${limpa(p.expr)}" não é uma rolagem válida.` };
      return { rot: 'Dados', expr, mostra: expr, tipoDano: fmtTipo(p.dano) };
    }
    if (p.tipo === 'fixo') {
      const n = Math.trunc(+p.n); if (!Number.isFinite(n)) return { rot: 'Bônus fixo', erro: 'Bônus sem número.' };
      return { rot: 'Bônus fixo', n, mostra: sig(n).replace('−', '-'), tipoDano: fmtTipo(p.dano) };
    }
    return { erro: 'Tipo de parte desconhecido.' };
  }
  const resumoParte = (c, k, p) => { const r = resolve(c, k, p); return r.erro ? `${r.rot || 'Parte'} (indisponível)` : `${p.tipo === 'dados' || p.tipo === 'fixo' ? '' : r.rot + ' '}${r.mostra}${r.tipoDano !== SEM_TIPO ? ' ' + r.tipoDano : ''}`.trim(); };
  const custoHabs = (c, partes) => partes.reduce((s, p) => { if (p.tipo !== 'hab') return s; const f = achaHab(c, p.ref); return s + (f ? (+f.pe || 0) : 0); }, 0);

  /* ---------- seção ---------- */
  function cmbSecao(c, o) {
    if (!c || c.kind !== 'char') return '';
    o = o || {}; const k = calcChar(c), L = lista(c), cid = esc(c.id), H = o.h || 'h3', frame = !!o.frame;
    const ult = (S.ui.cmbUlt || {})[c.id] || {}, conf = S.ui.cmbApaga;
    const tit = `${PFX}-t-${cid}`;
    const itens = L.map((x, i) => {
      const nm = esc(x.nome || 'Combo sem nome'), pts = (x.partes || []).map(p => esc(resumoParte(c, k, p))).join(' + ');
      return `<li class="cmb-it" data-cmb="${esc(x.id)}"><h4>${nm}${+x.pe > 0 ? `<span class="cmb-cus">${+x.pe} ${esc(k.peName)}</span>` : ''}</h4>
        <p class="cmb-pts">${pts || 'Sem partes.'}</p>${x.nota ? `<p class="cmb-nota">${esc(x.nota)}</p>` : ''}
        <div class="cmb-acts"><button class="btn sm" data-act="cmb-rolar" data-c="${cid}" data-id="${esc(x.id)}">Rolar combo</button><button class="btn sm ghost" data-act="cmb-editar" data-c="${cid}" data-id="${esc(x.id)}">Editar</button><button class="btn sm ghost" data-act="cmb-dup" data-c="${cid}" data-id="${esc(x.id)}">Duplicar</button><button class="btn sm ghost" data-act="cmb-apagar" data-c="${cid}" data-id="${esc(x.id)}">Apagar</button><span class="cmb-sp"></span>
          <button class="btn sm ghost cmb-ico" data-act="cmb-mover" data-c="${cid}" data-id="${esc(x.id)}" data-d="-1" aria-label="Subir ${nm}" title="Subir" ${i === 0 ? 'disabled' : ''}>${ICO.up}</button><button class="btn sm ghost cmb-ico" data-act="cmb-mover" data-c="${cid}" data-id="${esc(x.id)}" data-d="1" aria-label="Descer ${nm}" title="Descer" ${i === L.length - 1 ? 'disabled' : ''}>${ICO.down}</button></div>
        ${conf === x.id ? `<div class="cmb-conf" role="alert"><span>Apagar o combo "${nm}"? Isso não mexe nos ataques nem nos feitiços.</span><button class="btn sm danger" data-act="cmb-apagar-ok" data-c="${cid}" data-id="${esc(x.id)}">Apagar combo</button><button class="btn sm ghost" data-act="cmb-apagar-nao" data-c="${cid}" data-id="${esc(x.id)}">Cancelar</button></div>` : ''}
        <p class="cmb-ult" role="status" aria-live="polite">${ult.id === x.id ? ult.txt : ''}</p></li>`;
    }).join('');
    const vazio = `<div class="cmb-vazio"><p>Nenhum combo ainda.</p><p>Um combo junta várias rolagens de dano num toque: ${(c.ataques || []).length ? 'seus ataques' : 'ataques'}${habsComDano(c).length ? ', feitiços com dano' : ''}, dados livres como 2d8+3 e bônus fixos. Toque em "Criar combo" para montar o primeiro.</p></div>`;
    return `<section class="cmb-sec${frame ? ' frame' : ''}" data-c="${cid}" aria-labelledby="${tit}"><div class="cmb-h"><${H} id="${tit}"${frame ? ' class="fp-t"' : ''}>Combos</${H}><button class="btn sm" data-act="cmb-novo" data-c="${cid}">Criar combo</button></div>
      ${L.length ? `<p class="cmb-int muted">Rola todas as partes juntas e soma o dano por tipo.</p><ul class="cmb-list">${itens}</ul>` : vazio}</section>`;
  }

  /* repinta: na ficha aberta redesenha tudo (a barra de energia muda junto); em outro lugar (painel do mapa) troca só a seção */
  function repinta(c, foco) {
    const naFicha = /^ficha/.test(S.route || '') && curEnt() === c;
    if (naFicha) render();
    else document.querySelectorAll(`.cmb-sec[data-c="${CSS.escape(c.id)}"]`).forEach(s => { const fr = s.classList.contains('frame'), h = (s.querySelector('.cmb-h > :is(h2,h3)') || {}).tagName; s.outerHTML = cmbSecao(c, { frame: fr, h: h ? h.toLowerCase() : 'h3' }); });
    try { document.dispatchEvent(new CustomEvent('cmb:muda', { detail: { id: c.id } })); } catch (e) { fmLog('ficha-combos.js:148', e); }
    if (foco) { const el = document.querySelector(foco); if (el) el.focus(); }
  }

  /* ---------- rolar ---------- */
  function dadosHtml(r) { return r.parts.map(p => p.r ? `${esc(p.t)} ${p.r.map((v, i) => `<span class="die ${p.keep[i] ? '' : 'off'} ${v === p.f ? 'max' : ''}">${v}</span>`).join('')}` : esc(p.t)).join(' '); }
  function cmbRolar(c, id) {
    const x = achaCombo(c, id); if (!x) return { erro: 'Combo não encontrado.', partes: [], totais: {}, total: 0 };
    const k = calcChar(c), custo = Math.max(0, Math.trunc(+x.pe || 0)), tem = peCur(c, k);
    if (custo && tem < custo) { const m = `${peNome(k)} insuficiente: ${x.nome || 'o combo'} custa ${custo} e você tem ${tem}.`; toast(m); return { erro: m, partes: [], totais: {}, total: 0 }; }
    const partes = [], totais = {}; let total = 0, acerto = null;
    (x.partes || []).forEach(p => {
      const r = resolve(c, k, p);
      if (r.erro) { partes.push({ tipo: p.tipo, rot: r.rot || 'Parte', erro: r.erro, total: 0, dano: null }); return; }
      if (!acerto && r.atk) { const nat = 1 + Math.floor(Math.random() * 20); acerto = { nome: r.atk.nome, nat, bonus: r.atk.b, total: nat + r.atk.b, crit: r.atk.crit, tec: !!r.atk.tec }; }
      let v, html;
      if (p.tipo === 'fixo') { v = r.n; html = esc(r.mostra); }
      else { const rr = rollExpr(r.expr); v = rr.total; html = dadosHtml(rr); }
      partes.push({ tipo: p.tipo, rot: r.rot, expr: r.expr || String(r.n), total: v, dano: r.tipoDano, html });
      totais[r.tipoDano] = (totais[r.tipoDano] || 0) + v; total += v;
    });
    if (!partes.some(p => !p.erro)) { const m = 'Este combo não tem nenhuma parte que dê para rolar. Edite o combo.'; toast(m); return { erro: m, partes, totais, total: 0 }; }
    if (custo) { c.rec.pe = tem - custo; save(c); }
    /* registro de rolagens: o acerto como uma rolagem de d20 comum, depois o combo */
    if (acerto) logRoll(`${x.nome || 'Combo'}: acerto (${acerto.nome})`, `<span class="die">${acerto.nat}</span> ${sig(acerto.bonus)}${acerto.nat >= acerto.crit && acerto.nat < 20 ? ' · na margem de crítico' : ''}`, acerto.total, acerto.nat === 20 ? 'crit' : acerto.nat === 1 ? 'fail' : '');
    const tipos = Object.keys(totais), porTipo = tipos.map(t => `${esc(t)} ${totais[t]}`).join(' · ');
    const html = partes.map(p => p.erro ? `<span class="cmb-r cmb-av"><b>${esc(p.rot)}</b> ${esc(p.erro)}</span>` : `<span class="cmb-r"><b>${esc(p.rot)}</b> ${p.html} = ${p.total}${p.dano !== SEM_TIPO ? ' ' + esc(p.dano) : ''}</span>`).join('')
      + `<span class="cmb-r cmb-tot">${tipos.length > 1 ? 'Por tipo: ' + porTipo : 'Total' + (tipos[0] !== SEM_TIPO ? ' ' + esc(tipos[0]) : '')}${custo ? ` · −${custo} ${esc(k.peName)}` : ''}</span>`;
    logRoll(`Combo: ${x.nome || 'sem nome'}`, html, total, '');
    S.ui.cmbUlt = S.ui.cmbUlt || {};
    S.ui.cmbUlt[c.id] = { id: x.id, txt: `Último resultado: <b>${total}</b>${tipos.length > 1 ? ' (' + porTipo + ')' : tipos[0] !== SEM_TIPO ? ' ' + esc(tipos[0]) : ''}${acerto ? ` · acerto ${acerto.total}` : ''}${partes.some(p => p.erro) ? ' · alguma parte não rolou, veja o registro' : ''}` };
    return { id: x.id, nome: x.nome, partes, totais, total, acerto, custo };
  }

  /* barra de desfazer (a mesma do site, #undo) para devolver a energia gasta */
  function mostraDesfazer(c, custo, nome) {
    let ub = document.getElementById('undo'); if (!ub) { ub = document.createElement('div'); ub.id = 'undo'; ub.setAttribute('role', 'status'); document.body.appendChild(ub); }
    const k = calcChar(c);
    ub.innerHTML = `<span>${esc(nome || 'Combo')}: −${custo} ${esc(k.peName)}</span><button data-act="cmb-desfaz" data-c="${esc(c.id)}" data-v="${custo}">Desfazer</button>`; ub.classList.add('on');
    const tt = document.getElementById('toast'); if (tt) tt.classList.remove('on'); /* o aviso anterior não cobre a barra */
    clearTimeout(mostraDesfazer.t); mostraDesfazer.t = setTimeout(() => { if (ub.querySelector('[data-act="cmb-desfaz"]')) ub.classList.remove('on'); }, 8000);
  }

  /* ---------- ações da lista ---------- */
  A['cmb-rolar'] = el => { const c = charDe(el); if (!c) return; const r = cmbRolar(c, el.dataset.id); if (r.erro && !r.partes.length) return;
    repinta(c, `.cmb-sec[data-c="${CSS.escape(c.id)}"] [data-act="cmb-rolar"][data-id="${CSS.escape(el.dataset.id)}"]`); if (r.custo) mostraDesfazer(c, r.custo, r.nome); };
  A['cmb-desfaz'] = el => { const c = charDe(el); if (!c) return; const v = +el.dataset.v || 0, k = calcChar(c); c.rec.pe = clamp(peCur(c, k) + v, 0, k.pe.total + 99); save(c);
    const ub = document.getElementById('undo'); if (ub) ub.classList.remove('on'); repinta(c); toast(`${v} ${k.peName} devolvido${v === 1 ? '' : 's'}.`); };
  A['cmb-mover'] = el => { const c = charDe(el); if (!c) return; const L = lista(c), i = L.findIndex(x => x.id === el.dataset.id), j = i + (+el.dataset.d); if (i < 0 || j < 0 || j >= L.length) return;
    [L[i], L[j]] = [L[j], L[i]]; save(c); const d = j === 0 ? 1 : j === L.length - 1 ? -1 : +el.dataset.d;
    repinta(c, `.cmb-sec[data-c="${CSS.escape(c.id)}"] [data-act="cmb-mover"][data-id="${CSS.escape(el.dataset.id)}"][data-d="${d}"]`); };
  A['cmb-dup'] = el => { const c = charDe(el); if (!c) return; const L = lista(c), i = L.findIndex(x => x.id === el.dataset.id); if (i < 0) return;
    const n = JSON.parse(JSON.stringify(L[i])); n.id = uid(); n.nome = `${L[i].nome || 'Combo'} (cópia)`; L.splice(i + 1, 0, n); save(c);
    repinta(c, `.cmb-sec[data-c="${CSS.escape(c.id)}"] [data-act="cmb-editar"][data-id="${CSS.escape(n.id)}"]`); toast(`Combo duplicado: ${n.nome}`); };
  A['cmb-apagar'] = el => { const c = charDe(el); if (!c) return; S.ui.cmbApaga = el.dataset.id; repinta(c, `.cmb-sec[data-c="${CSS.escape(c.id)}"] [data-act="cmb-apagar-nao"]`); };
  A['cmb-apagar-nao'] = el => { const c = charDe(el); if (!c) return; S.ui.cmbApaga = null; repinta(c, `.cmb-sec[data-c="${CSS.escape(c.id)}"] [data-act="cmb-apagar"][data-id="${CSS.escape(el.dataset.id)}"]`); };
  A['cmb-apagar-ok'] = el => { const c = charDe(el); if (!c) return; const L = lista(c), i = L.findIndex(x => x.id === el.dataset.id); S.ui.cmbApaga = null; if (i < 0) return;
    const nm = L[i].nome; L.splice(i, 1); save(c); const viz = L[Math.min(i, L.length - 1)];
    repinta(c, `.cmb-sec[data-c="${CSS.escape(c.id)}"] ${viz ? `[data-act="cmb-rolar"][data-id="${CSS.escape(viz.id)}"]` : '[data-act="cmb-novo"]'}`); toast(`Combo apagado: ${nm || 'sem nome'}`); };

  /* ---------- editor (diálogo) ---------- */
  const ED = () => S.ui.cmbEd;
  function abreEditor(c, x) {
    S.ui.cmbEd = { cid: c.id, id: x ? x.id : null, nome: x ? x.nome || '' : '', pe: x && +x.pe > 0 ? +x.pe : '', nota: x ? x.nota || '' : '', partes: x ? JSON.parse(JSON.stringify(x.partes || [])) : [], add: (c.ataques || []).length ? 'ataque' : habsComDano(c).length ? 'hab' : 'dados' };
    const k = calcChar(c), ed = ED();
    const tiposDano = [...new Set([...(c.ataques || []).map(a => limpa(a.tipo)), ...(c.feiticos || []).map(f => limpa(f.tipo)), ...lista(c).flatMap(y => (y.partes || []).map(p => limpa(p.dano)))].filter(Boolean))];
    modal(`<h3>${x ? 'Editar combo' : 'Criar combo'}</h3>
      <form data-form="cmb-salvar" novalidate>
      <div class="cmb-g2"><label class="fld"><span>Nome do combo</span><input id="cmb-nome" maxlength="60" value="${esc(ed.nome)}" placeholder="Ex.: Punho e chama" autocomplete="off" aria-describedby="cmb-nome-err"></label>
        <label class="fld"><span>Custo em ${esc(peNome(k))} (opcional)</span><input id="cmb-pe" type="number" min="0" max="999" inputmode="numeric" value="${ed.pe}" placeholder="0" aria-describedby="cmb-pe-d"></label></div>
      <p class="cmb-err" id="cmb-nome-err" role="alert"></p>
      <p class="cmb-dica" id="cmb-pe-d">Com custo, rolar o combo desconta da energia atual da ficha (dá para desfazer).<span id="cmb-pe-sug"></span></p>
      <fieldset><legend>Partes do combo</legend><div id="cmb-partes"></div></fieldset>
      <fieldset><legend>Adicionar parte</legend><div id="cmb-addw"></div></fieldset>
      <datalist id="cmb-tipos">${tiposDano.map(t => `<option value="${esc(t)}">`).join('')}</datalist>
      <label class="fld"><span>Nota (opcional)</span><textarea id="cmb-nota" rows="2" maxlength="300" placeholder="Ex.: só com o alvo agarrado">${esc(ed.nota)}</textarea></label>
      <div class="cmb-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancelar</button><button class="btn" type="submit">${x ? 'Salvar combo' : 'Criar combo'}</button></div></form>`, 'cmb-ed');
    pintaPartes(); pintaAdd();
  }
  function pintaPartes(foco) {
    const ed = ED(), c = ed && ent(ed.cid), w = document.getElementById('cmb-partes'); if (!c || !w) return; const k = calcChar(c), n = ed.partes.length;
    w.innerHTML = n ? `<ol class="cmb-pl">${ed.partes.map((p, i) => { const r = resolve(c, k, p), nm = esc(r.rot || 'Parte'), desc = r.erro ? esc(r.erro) : `${esc(r.mostra)}${r.tipoDano !== SEM_TIPO ? ' ' + esc(r.tipoDano) : ''}`;
      return `<li class="cmb-pi"><span class="cmb-num" aria-hidden="true">${i + 1}.</span><span class="cmb-pn"><b>${nm}</b> <i>${desc}</i></span>
        <button type="button" class="btn sm ghost cmb-ico" data-act="cmb-pmove" data-i="${i}" data-d="-1" aria-label="Subir parte ${i + 1}, ${nm}" title="Subir" ${i === 0 ? 'disabled' : ''}>${ICO.up}</button><button type="button" class="btn sm ghost cmb-ico" data-act="cmb-pmove" data-i="${i}" data-d="1" aria-label="Descer parte ${i + 1}, ${nm}" title="Descer" ${i === n - 1 ? 'disabled' : ''}>${ICO.down}</button><button type="button" class="btn sm ghost cmb-ico" data-act="cmb-pdel" data-i="${i}" aria-label="Tirar parte ${i + 1}, ${nm}" title="Tirar">${ICO.del}</button></li>`; }).join('')}</ol>`
      : '<p class="muted" id="cmb-pvazio">Nenhuma parte ainda. Adicione abaixo o que entra na rolagem.</p>';
    const sug = document.getElementById('cmb-pe-sug'), ch = custoHabs(c, ed.partes);
    if (sug) sug.innerHTML = ch > 0 ? ` <button type="button" class="btn sm ghost" data-act="cmb-pe-sug" data-v="${ch}">Usar o custo dos feitiços: ${ch}</button>` : '';
    if (foco) { const el = w.querySelector(foco) || w.querySelector('[data-act="cmb-pdel"]') || document.getElementById('cmb-addt'); if (el) el.focus(); }
  }
  function pintaAdd() {
    const ed = ED(), c = ed && ent(ed.cid), w = document.getElementById('cmb-addw'); if (!c || !w) return; const k = calcChar(c), t = ed.add, hs = habsComDano(c), at = c.ataques || [];
    const opT = Object.entries(TIPOS).map(([v, l]) => `<option value="${v}" ${v === t ? 'selected' : ''}>${l}</option>`).join('');
    let campos = '';
    if (t === 'ataque') campos = at.length ? `<label class="fld"><span>Ataque</span><select id="cmb-aref">${at.map(a => `<option value="${esc(a.nome)}">${esc(a.nome)}: ${esc(resumoParte(c, k, { tipo: 'ataque', ref: a.nome }).slice(a.nome.length + 1) || limpa(a.dano))}</option>`).join('')}</select></label>` : '<p class="cmb-dica">A ficha não tem ataques. Adicione em Editar, na parte de equipamento.</p>';
    else if (t === 'hab') campos = hs.length ? `<label class="fld"><span>Feitiço ou técnica</span><select id="cmb-href">${hs.map(f => `<option value="${esc(f.nome)}">${esc(f.nome)}: ${esc(limpa(f.dano))}${f.tipo ? ' ' + esc(f.tipo) : ''}</option>`).join('')}</select></label>` : '<p class="cmb-dica">Nenhum feitiço ou técnica tem "Dano ou cura" preenchido com dados (ex.: 3d8+4). Preencha esse campo do feitiço para usá-lo aqui.</p>';
    else if (t === 'dados') campos = `<label class="fld"><span>Dados</span><input id="cmb-expr" maxlength="60" placeholder="2d8+3" autocomplete="off" inputmode="text" aria-describedby="cmb-expr-err"></label><label class="fld"><span>Tipo de dano (opcional)</span><input id="cmb-dano" list="cmb-tipos" maxlength="30" placeholder="Ex.: Fogo" autocomplete="off"></label>`;
    else campos = `<label class="fld"><span>Valor</span><input id="cmb-n" type="number" step="1" min="-999" max="999" inputmode="numeric" placeholder="3" aria-describedby="cmb-expr-err"></label><label class="fld"><span>Tipo de dano (opcional)</span><input id="cmb-dano" list="cmb-tipos" maxlength="30" placeholder="Ex.: Fogo" autocomplete="off"></label>`;
    const pode = !(t === 'ataque' && !at.length) && !(t === 'hab' && !hs.length);
    w.innerHTML = `<div class="cmb-add"><label class="fld"><span>Tipo de parte</span><select id="cmb-addt">${opT}</select></label>${campos}</div>
      <p class="cmb-err" id="cmb-expr-err" role="alert"></p>${t === 'ataque' && at.length ? '<p class="cmb-dica">Usa o mesmo dano do botão Dano da ficha (dano da arma mais o modificador do atributo). O primeiro ataque do combo também rola o acerto.</p>' : ''}
      ${pode ? '<button type="button" class="btn sm" data-act="cmb-padd">Adicionar parte</button>' : ''}`;
  }
  const erro = (id, msg, campo) => { const e = document.getElementById(id); if (e) e.textContent = msg || ''; if (campo) { campo.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (msg) campo.focus(); } };

  A['cmb-novo'] = el => { const c = charDe(el); if (c) abreEditor(c, null); };
  A['cmb-editar'] = el => { const c = charDe(el); if (!c) return; const x = achaCombo(c, el.dataset.id); if (x) abreEditor(c, x); };
  A['cmb-padd'] = () => { const ed = ED(); if (!ed) return; const t = ed.add; let p = null;
    if (t === 'ataque') { const s = document.getElementById('cmb-aref'); if (s && s.value) p = { tipo: 'ataque', ref: s.value }; }
    else if (t === 'hab') { const s = document.getElementById('cmb-href'); if (s && s.value) p = { tipo: 'hab', ref: s.value }; }
    else if (t === 'dados') { const i = document.getElementById('cmb-expr'), v = limpa(i && i.value).toLowerCase().replace(/\s+/g, '');
      if (!exprOk(v)) { erro('cmb-expr-err', v ? `"${v}" não é uma rolagem. Use dados no formato 2d8+3.` : 'Escreva os dados, por exemplo 2d8+3.', i); return; }
      p = { tipo: 'dados', expr: v, dano: limpa((document.getElementById('cmb-dano') || {}).value) }; }
    else { const i = document.getElementById('cmb-n'), raw = i && i.value, v = Math.trunc(+raw);
      if (raw === '' || !Number.isFinite(v) || v === 0 || Math.abs(v) > 999) { erro('cmb-expr-err', 'Escreva um número inteiro diferente de zero (até 999).', i); return; }
      p = { tipo: 'fixo', n: v, dano: limpa((document.getElementById('cmb-dano') || {}).value) }; }
    if (!p) return; if (ed.partes.length >= 20) { erro('cmb-expr-err', 'Um combo tem no máximo 20 partes.'); return; }
    ed.partes.push(p); erro('cmb-nome-err', ''); pintaPartes(); pintaAdd();
    const f = document.getElementById('cmb-addt'); if (f) f.focus();
    toast(`Parte ${ed.partes.length} adicionada.`); };
  A['cmb-pmove'] = el => { const ed = ED(); if (!ed) return; const i = +el.dataset.i, j = i + (+el.dataset.d), L = ed.partes; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]];
    const d = j === 0 ? 1 : j === L.length - 1 ? -1 : +el.dataset.d; pintaPartes(`[data-act="cmb-pmove"][data-i="${j}"][data-d="${d}"]`); };
  A['cmb-pdel'] = el => { const ed = ED(); if (!ed) return; const i = +el.dataset.i; ed.partes.splice(i, 1); const j = Math.min(i, ed.partes.length - 1); pintaPartes(j >= 0 ? `[data-act="cmb-pdel"][data-i="${j}"]` : '#cmb-nada'); };
  A['cmb-pe-sug'] = el => { const i = document.getElementById('cmb-pe'); if (i) { i.value = el.dataset.v; const ed = ED(); if (ed) ed.pe = +el.dataset.v; i.focus(); } };
  A['form:cmb-salvar'] = () => { const ed = ED(), c = ed && ent(ed.cid); if (!c) { closeModal(); return; }
    const ni = document.getElementById('cmb-nome'), nome = limpa(ni && ni.value).slice(0, 60);
    const pi = document.getElementById('cmb-pe'), peRaw = pi && pi.value, pe = peRaw === '' ? 0 : Math.trunc(+peRaw);
    if (!nome) { erro('cmb-nome-err', 'Dê um nome ao combo.', ni); return; }
    if (!Number.isFinite(pe) || pe < 0 || pe > 999) { erro('cmb-nome-err', 'O custo precisa ser um número de 0 a 999.', pi); return; }
    if (!ed.partes.length) { erro('cmb-nome-err', 'Adicione pelo menos uma parte ao combo.'); const f = document.getElementById('cmb-addt'); if (f) f.focus(); return; }
    const nota = limpa((document.getElementById('cmb-nota') || {}).value).slice(0, 300);
    c.combos = Array.isArray(c.combos) ? c.combos : [];
    const obj = { id: ed.id || uid(), nome, pe, nota, partes: ed.partes.map(p => p.tipo === 'ataque' || p.tipo === 'hab' ? { tipo: p.tipo, ref: p.ref } : p.tipo === 'dados' ? { tipo: 'dados', expr: p.expr, dano: p.dano || '' } : { tipo: 'fixo', n: p.n, dano: p.dano || '' }) };
    const i = c.combos.findIndex(x => x.id === obj.id); if (i >= 0) c.combos[i] = obj; else c.combos.push(obj);
    S.ui.cmbEd = null; save(c); closeModal(); repinta(c, `.cmb-sec[data-c="${CSS.escape(c.id)}"] [data-act="cmb-rolar"][data-id="${CSS.escape(obj.id)}"]`); toast(i >= 0 ? `Combo salvo: ${nome}` : `Combo criado: ${nome}`); };

  /* campos do editor: guardam o rascunho (sem data-bind, para não escrever na ficha) */
  document.addEventListener('input', ev => { const el = ev.target, ed = ED(); if (!ed || !el.id || el.id.indexOf('cmb-') !== 0) return;
    if (el.id === 'cmb-nome') { ed.nome = el.value; if (limpa(el.value)) { erro('cmb-nome-err', ''); el.setAttribute('aria-invalid', 'false'); } }
    else if (el.id === 'cmb-pe') ed.pe = el.value;
    else if (el.id === 'cmb-nota') ed.nota = el.value;
    else if (el.id === 'cmb-expr' || el.id === 'cmb-n') { if (el.getAttribute('aria-invalid') === 'true') { const ok = el.id === 'cmb-expr' ? exprOk(el.value.replace(/\s+/g, '')) : (el.value !== '' && +el.value !== 0); if (ok) erro('cmb-expr-err', '', el); } } });
  document.addEventListener('change', ev => { const el = ev.target, ed = ED(); if (!ed || el.id !== 'cmb-addt') return; ed.add = el.value; pintaAdd(); const s = document.getElementById('cmb-addt'); if (s) s.focus(); });
  /* Enter num campo de "Adicionar parte" adiciona a parte em vez de salvar o combo */
  document.addEventListener('keydown', ev => { if (ev.key !== 'Enter' || !ED()) return; const el = ev.target; if (el && ['cmb-expr', 'cmb-n', 'cmb-dano'].includes(el.id)) { ev.preventDefault(); A['cmb-padd'](); } }, true);

  /* ---------- encaixe na ficha ---------- */
  /* visual clássico: aba Combate (depois da seção Ataques) */
  /* F9: aba Combate: o quadro de combos entra pela seção logo depois de Ataques (ficha2.js e ficha-edita.js), sem cortar o HTML */
  fmExt.secao('tab-combate-depois-ataques', 'ficha-combos:combate', c => cmbSecao(c, { h: 'h3' }));
  /* visual planilha (padrão): quadro próprio antes das abas */
  /* F9: a ficha planilha abre a seção "ficha-planilha-antes-abas" logo antes das abas */
  fmExt.secao('ficha-planilha-antes-abas', 'ficha-combos:planilha', c => cmbSecao(c, { h: 'h2', frame: true }));

  window.cmbSecao = cmbSecao;
  window.cmbRolar = cmbRolar;
  window.cmbLista = c => JSON.parse(JSON.stringify(lista(c)));
})();

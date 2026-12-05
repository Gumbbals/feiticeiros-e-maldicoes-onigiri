/* texto-regras.js: formatador único dos textos de regra e seção "Habilidades da especialização" da ficha.
   1) fmTexto.html(texto): escapa o HTML e só então quebra em parágrafos (quebras de linha, "•", listas 1./a), rótulos como
      "Custo:", "[Pré-Requisito: …]", "No nível N, você recebe…", "Além disso,", "Ao atingir"), destaca rótulos e deixa
      "(p.N)"/"LR p.N" como rodapé discreto. Nenhuma palavra muda: só a apresentação. Usa só <span>, então cabe dentro de <p>.
      Um observador aplica o formatador nos textos longos já desenhados (Compêndio, escolhas, ficha, prévias).
   2) Seção recolhível "Habilidades da especialização" (aba Habilidades da ficha em jogo, planilha e clássico, e passo
      Habilidades da edição): habilidades base que o personagem já tem pelo nível de cada especialização (multiclasse),
      com o texto do livro tirado do catálogo ("HABILIDADES BASE DE …"). */
(function () {
  'use strict';
  const ESC = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ORD = 'primeiro|segundo|terceiro|quarto|quinto|sexto|sétimo|oitavo|nono|décimo|vigésimo';
  const ORDN = { primeiro: 1, segundo: 2, terceiro: 3, quarto: 4, quinto: 5, sexto: 6, 'sétimo': 7, oitavo: 8, nono: 9, 'décimo': 10, 'vigésimo': 20 };
  /* início de seção: "No 4° nível, você recebe a habilidade…", "No nível 6, você recebe a aptidão…" */
  const FORTE = new RegExp(`(?:No|Ao|A partir do) (?:(?:${ORD}|\\d+[°º]?) nível|nível \\d+),? você (?:também )?recebe`);
  const FRACO = /Além disso,|Ao atingir /;
  const ROT = /(?:Nível \d+|Custo|Alcance|Duração|Ação|Execução|Alvos?|Área|Efeito|Especial|Requisitos?|Pré-? ?[Rr]equisitos?|Teste de Resistência|Conjuração|Gatilho|Componentes?):/;
  const REQ = /\[(?:Pré-? ?[Rr]equisitos?|Prérequisito)/;
  const LIGA = /^(?:de|do|da|dos|das|e|em|a|o|as|os|ao|à|no|na|nos|nas|pelo|pela|com|sem|para|por|–|-|—)$/;
  const BORDA = '(^|[.!?:;”")\\]]\\s+)';

  /* pontos onde começa um novo parágrafo (depois de fim de frase ou no começo) */
  function cortes(s, regs) {
    const pos = new Set();
    regs.forEach(r => { const g = new RegExp(BORDA + '(' + r.source + ')', 'g'); let m; while ((m = g.exec(s))) { const i = m.index + m[1].length; if (i > 0) pos.add(i); g.lastIndex = m.index + m[0].length; } });
    /* "…a habilidade Reflexo Evasivo: Reflexo Evasivo. Você…": o nome repetido abre o parágrafo da habilidade */
    const h = /habilidade ([^:.]{2,60}): /g; let m;
    while ((m = h.exec(s))) { const i = m.index + m[0].length; if (s.startsWith(m[1] + '.', i)) pos.add(i); }
    return [...pos].sort((a, b) => a - b);
  }
  const fatia = (s, ps) => { const out = []; let a = 0; ps.forEach(p => { out.push(s.slice(a, p)); a = p; }); out.push(s.slice(a)); return out.map(x => x.trim()).filter(Boolean); };

  /* listas numeradas na mesma linha: "…passos abaixo: 1. Caso… 2. Caso…" (pelo menos 1 e 2 em sequência) */
  function numerada(s) {
    const g = new RegExp(BORDA + '(?:(\\d{1,2})\\.|([a-h])\\)) (?=[A-ZÀ-Ý])', 'g'); const ach = []; let m;
    while ((m = g.exec(s))) ach.push({ i: m.index + m[1].length, k: m[2] || m[3], tam: m[0].length - m[1].length });
    const seq = []; let esp = null;
    for (const a of ach) {
      const num = /\d/.test(a.k), v = num ? +a.k : a.k.charCodeAt(0) - 96;
      if (v === 1 && (!seq.length || seq.length < 2)) { seq.length = 0; seq.push(a); esp = { num, v: 2 }; continue; }
      if (esp && num === esp.num && v === esp.v) { seq.push(a); esp.v++; }
    }
    if (seq.length < 2) return null;
    const antes = s.slice(0, seq[0].i).trim(), itens = seq.map((a, j) => ({ marca: a.k, t: s.slice(a.i + a.tam, j + 1 < seq.length ? seq[j + 1].i : s.length).trim() }));
    return { antes, itens, num: /\d/.test(seq[0].k) };
  }

  /* trechos inline já escapados: rodapé de página e rótulo inicial em negrito */
  function inline(t, lead) {
    let h = ESC(t);
    h = h.replace(/\((?:LR )?p\. ?\d+(?:[–-]\d+)?\)|\bLR p\. ?\d+(?:[–-]\d+)?/g, x => `<span class="tr-ref" title="Livro de Regras">${x}</span>`);
    if (!lead) return h;
    const r = h.match(new RegExp('^(' + ROT.source + ')'));
    if (r) return `<b class="tr-rot">${r[1]}</b>` + h.slice(r[1].length);
    /* "Estilo do Duelista. Você…", "Ajuste. Às vezes…": título curto no começo do bloco */
    const m = h.match(/^([A-ZÀ-Ý0-9][^.:!?<]{0,70}?)\.(\s|$)/);
    if (m) { const w = m[1].split(/\s+/); if (w.length <= 7 && w.every((x, i) => LIGA.test(x) && i > 0 || /^[A-ZÀ-Ý0-9("“]/.test(x))) return `<b class="tr-tit">${m[1]}.</b>` + h.slice(m[1].length + 1); }
    return h;
  }
  function par(t, cls) {
    const rq = t.match(new RegExp('^' + REQ.source + ':?\\s*([^\\]]*)\\]\\s*$'));
    if (rq) { const rot = t.slice(1, t.indexOf(':') > 0 ? t.indexOf(':') + 1 : rq[0].length).trim(); return `<span class="tr-p tr-req"><b class="tr-rot">${ESC(rot)}</b> ${inline(rq[1], false)}</span>`; }
    return `<span class="tr-p${cls ? ' ' + cls : ''}">${inline(t, true)}</span>`;
  }
  function lista(itens, ord) { return `<span class="tr-ul${ord ? ' tr-ol' : ''}">${itens.map(x => `<span class="tr-li">${ord ? `<span class="tr-n">${ESC(x.marca)}${/\d/.test(x.marca) ? '.' : ')'}</span> ` : ''}${blocosItem(x.t)}</span>`).join(' ')}</span>`; }
  /* dentro de um item de lista só quebra o pré-requisito final; "Além disso," continua no item */
  function blocosItem(t) {
    const ps = cortes(t, [REQ]); const fs = fatia(t, ps);
    return fs.map((f, i) => i === 0 ? inline(f, true) : par(f)).join(' ');
  }
  /* "Pontos de Vida (PV). Representando…  Treinamentos. Ela…": termos definidos em sequência (2 ou mais no mesmo trecho) */
  const DEF = new RegExp(BORDA + '((?:[A-ZÀ-Ý][\\wÀ-ÿ-]*|\\([A-ZÀ-Ý]{1,5}\\))(?: (?:de|do|da|dos|das|e|em|para|pelo|pela|[A-ZÀ-Ý][\\wÀ-ÿ-]*|\\([A-ZÀ-Ý]{1,5}\\))){0,5})\\. (?=[A-ZÀ-Ý])', 'g');
  function defs(s) { const ps = []; let m; DEF.lastIndex = 0; while ((m = DEF.exec(s))) { const i = m.index + m[1].length; if (i > 0) ps.push(i); DEF.lastIndex = i + m[2].length; } return ps.length >= 2 ? ps : []; }
  function paragrafos(s) {
    const out = [];
    fatia(s, [...new Set([...cortes(s, [FORTE, FRACO, ROT, REQ]), ...defs(s)])].sort((a, b) => a - b)).forEach(p => {
      const sec = new RegExp('^' + FORTE.source).test(p) ? 'tr-sec' : '';
      const n = numerada(p);
      if (n) { if (n.antes) out.push(par(n.antes, sec)); out.push(lista(n.itens, true)); } else out.push(par(p, sec));
    });
    return out;
  }
  /* uma linha: parágrafo inicial + itens "•"; um início de seção dentro do último item fecha a lista */
  function linha(l) {
    const out = [];
    if (/^\s*[-*–]\s+/.test(l)) l = '• ' + l.replace(/^\s*[-*–]\s+/, '');
    const partes = l.split(/\s*•\s*/); const lead = partes.shift();
    if (lead && lead.trim()) out.push(...paragrafos(lead));
    let itens = [];
    const fecha = () => { if (itens.length) out.push(lista(itens.map(t => ({ t })), false)); itens = []; };
    partes.forEach(it => {
      if (!it.trim()) return;
      const ps = cortes(it, [FORTE]).filter(p => p > 0);
      if (ps.length) { itens.push(it.slice(0, ps[0]).trim()); fecha(); out.push(...paragrafos(it.slice(ps[0]))); } else itens.push(it);
    });
    fecha();
    return out;
  }
  function html(t) {
    const s = String(t == null ? '' : t).replace(/\r\n?/g, '\n').trim();
    if (!s) return '';
    try {
      const out = [];
      /* linhas que começam com "-", "•", "1." ou "a)" continuam a linha anterior, para formar uma lista só */
      const ls = []; s.split(/\n/).map(l => l.trim()).filter(Boolean).forEach(l => { if (ls.length && /^(?:[-*–•]\s|\d{1,2}\.\s|[a-h]\)\s)/.test(l)) ls[ls.length - 1] += ' ' + l.replace(/^[-*–]\s+/, '• '); else ls.push(l); });
      ls.forEach(l => out.push(...linha(l)));
      return out.join(' ');
    } catch (e) { if (window.fmLog) fmLog('texto-regras.js:html', e); return ESC(s); }
  }
  const bloco = (t, cls) => `<div class="tr-txt${cls ? ' ' + cls : ''}" data-trf="1">${html(t)}</div>`;

  /* ---------- aplicação automática nos textos já desenhados ---------- */
  const ALVOS = 'details.rule > p:not([class]), p.ruletext, .pick-list p.clampd, details.rule.spell > p.pre, [data-tr-auto]';
  function aplica(el) {
    if (el.dataset.trf || el.children.length || el.closest('[contenteditable], .tr-no')) return;
    const t = el.textContent; if (!t || t.length < 40) return;
    el.dataset.trf = '1'; el.classList.add('tr-txt'); el.innerHTML = html(t);
  }
  function varre(raiz) { try { if (raiz.matches && raiz.matches(ALVOS)) aplica(raiz); if (raiz.querySelectorAll) raiz.querySelectorAll(ALVOS).forEach(aplica); } catch (e) { if (window.fmLog) fmLog('texto-regras.js:varre', e); } }
  let fila = new Set(), agendado = false;
  const roda = () => { agendado = false; const L = [...fila]; fila = new Set(); L.forEach(n => n.isConnected && varre(n)); };
  function observa() {
    varre(document.body);
    new MutationObserver(ms => {
      for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && !(n.closest && n.closest('#vtt, .vtt, canvas'))) fila.add(n);
      if (fila.size && !agendado) { agendado = true; (window.queueMicrotask || setTimeout)(roda); }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) observa(); else document.addEventListener('DOMContentLoaded', observa);

  /* ---------- habilidades base da especialização (catálogo "HABILIDADES BASE DE …") ---------- */
  const CAB = new RegExp(`No (?:(${ORD}) nível|(\\d+)[°º] nível|nível (\\d+)),? você (?:também )?recebe (?:a habilidade ([^:]{2,60}): \\4\\.|a aptidão amaldiçoada [“"]([^”"]+)[”"]\\.)`, 'g');
  const cacheBase = {};
  function baseDe(s) {
    if (cacheBase[s]) return cacheBase[s];
    const sp = (window.SPECS || (typeof SPECS !== 'undefined' ? SPECS : {}))[s]; if (!sp) return null;
    const cat = (window.S && S.cat) || (typeof S !== 'undefined' ? S.cat : []) || [];
    const e = cat.find(x => x.c === sp.cat && /^HABILIDADES BASE DE /.test(x.n)); if (!e) return null;
    const t = e.t, hs = []; let m; CAB.lastIndex = 0;
    while ((m = CAB.exec(t))) hs.push({ i: m.index, fim: m.index + m[0].length, nv: m[1] ? ORDN[m[1]] : +(m[2] || m[3]), n: m[4] || ('Aptidão amaldiçoada: ' + m[5]), apt: !m[4], frase: m[0] });
    hs.forEach((h, j) => { h.t = h.apt ? h.frase.replace(/^No [^,]+,\s*/, '').replace(/^v/, 'V') : t.slice(h.fim, j + 1 < hs.length ? hs[j + 1].i : t.length).trim(); if (!h.apt && h.t.startsWith(h.n + '. ')) h.t = h.t.slice(h.n.length + 2); });
    return (cacheBase[s] = { p: e.p, b: e.b || 'LR', hs, ok: S.catOk });
  }
  const temCat = () => typeof S !== 'undefined' && S.catOk;
  function nivelEsp(c, s) { try { if (typeof specLv === 'function') return specLv(c, s); } catch (e) { fmLog('texto-regras.js:specLv', e); } return (c.niveis || []).filter(x => x === s).length; }
  const celular = () => window.matchMedia && matchMedia('(max-width: 760px)').matches;
  let aberto = null; /* escolha do usuário nesta sessão; padrão: aberta no computador, recolhida no celular */
  function secao(c) {
    if (!c || c.kind !== 'char') return '';
    const esp = [...new Set(c.niveis || [])].filter(s => (window.SPECS || SPECS)[s]); if (!esp.length) return '';
    const corpo = esp.map(s => {
      const sp = SPECS[s], nv = nivelEsp(c, s), B = temCat() ? baseDe(s) : null;
      let itens;
      if (B && B.hs.length) itens = B.hs.filter(h => h.nv <= nv).map(h => `<article class="tr-hab"><header><h4>${ESC(h.n)}</h4><span class="tr-nv">${h.nv}° nível</span></header>${bloco(h.t)}<p class="src">${ESC(B.b)} p.${B.p}</p></article>`);
      else { const F = (typeof F1_BASE !== 'undefined' && F1_BASE[s]) || {}; itens = Object.keys(F).filter(k => +k && +k <= nv).flatMap(k => F[k].map(n => `<article class="tr-hab"><header><h4>${ESC(n === 'TRM' ? 'Teste de Resistência Mestre' : n)}</h4><span class="tr-nv">${k}° nível</span></header><p class="src">LR p.${sp.p}</p></article>`)); }
      return `<div class="tr-esp-g"><h4 class="tr-esp-h">${ESC(sp.n)} <span class="src">nível ${nv} na especialização</span></h4>${itens.join('') || '<p class="muted">Nenhuma habilidade base ainda.</p>'}</div>`;
    }).join('');
    const open = aberto == null ? !celular() : aberto;
    return `<details class="tr-esp frame" data-tr-esp ${open ? 'open' : ''}><summary><h3>Habilidades da especialização</h3><span class="src">habilidades base pelo nível</span></summary>${corpo}</details>`;
  }
  document.addEventListener('toggle', ev => { if (ev.target.matches && ev.target.matches('[data-tr-esp]')) aberto = ev.target.open; }, true);
  function encaixa() {
    try {
      if (typeof TAB !== 'undefined' && TAB.habs) { fmExt.raiz('TAB', TAB); fmExt.filtro('TAB.habs', 'texto-regras:habs', (r, c) => secao(c) + r); }
      if (typeof STEP !== 'undefined' && STEP.habs) { fmExt.raiz('STEP', STEP); fmExt.filtro('STEP.habs', 'texto-regras:passo-habs', (r, c) => secao(c) + r); }
    } catch (e) { if (window.fmLog) fmLog('texto-regras.js:encaixa', e); }
  }
  encaixa();
  window.fmTexto = { html, bloco, aplica, varre, esc: ESC, base: baseDe, secao };
})();

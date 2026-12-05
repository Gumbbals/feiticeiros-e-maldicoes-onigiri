/* F9: base de extensões do site.
   1) fmLog: registro local dos erros tratados em silêncio (nada sai do aparelho). A Saúde do site mostra a lista.
   2) fmExt: registro de extensões com ganchos nomeados, no lugar de "const _x = f; f = function () { _x(); ... }".
      fmExt.antes('decorate', 'arquivo:nome', function (base) { ... })    roda antes da função original
      fmExt.depois('decorate', 'arquivo:nome', function (base) { ... })   roda depois (o retorno do gancho é ignorado)
      fmExt.filtro('calcChar', 'arquivo:nome', function (k, c) { ... return k; })  recebe o resultado e pode trocá-lo
      fmExt.envolve('vtPainel', 'arquivo:nome', prox => function () { ... prox.apply(this, arguments) ... })  camada completa
   A ordem é a mesma dos embrulhos à mão: cada registro vale como uma camada por fora das anteriores
   (os "antes" mais novos rodam primeiro; os "depois" mais novos rodam por último).
   Nomes: 'decorate' (função global) ou 'AFTER.mapa' / 'A.vt-ajuda' (raízes registradas com fmExt.raiz). */
(function (w) {
  'use strict';
  const LOG = new Map(), MAX = 200;
  function fmLog(onde, e) {
    try {
      const msg = e == null ? String(e) : (e.name && e.message ? e.name + ': ' + e.message : String(e.message || e.name || e));
      const k = onde + '|' + msg, it = LOG.get(k), t = Date.now();
      if (it) { it.n++; it.t = t; return; }
      LOG.set(k, { onde: String(onde), msg: msg.slice(0, 300), n: 1, t0: t, t });
      if (LOG.size > MAX) LOG.delete(LOG.keys().next().value);
    } catch (_) { /* o registro nunca pode lançar: ele é chamado de dentro de outros catch */ }
  }
  fmLog.lista = () => [...LOG.values()].map(x => Object.assign({}, x));
  fmLog.total = () => { let n = 0; LOG.forEach(x => { n += x.n; }); return n; };
  fmLog.limpa = () => LOG.clear();

  const MARCA = typeof Symbol === 'function' ? Symbol('fmExt') : '__fmExt';
  const RAIZ = {}, ALVOS = new Set();
  function acha(nome) {
    const i = nome.indexOf('.');
    if (i < 0) return [w, nome];
    const r = nome.slice(0, i), o = RAIZ[r] || w[r];
    if (!o) throw new Error('fmExt: raiz desconhecida em ' + nome);
    return [o, nome.slice(i + 1)];
  }
  function atual(nome) {
    const [o, k] = acha(nome), f = o[k];
    if (typeof f !== 'function') throw new Error('fmExt: ' + nome + ' não é uma função');
    return [o, k, f];
  }
  function despacho(nome, base) {
    const L = { nome, base, antes: [], depois: [], todos: [] };
    const d = function () {
      const a = L.antes, p = L.depois;
      for (let i = a.length - 1; i >= 0; i--) a[i].fn.apply(this, arguments);
      let r = L.base.apply(this, arguments);
      for (let i = 0; i < p.length; i++) {
        const h = p[i];
        if (h.filtro) { const v = h.fn.apply(this, [r].concat(Array.prototype.slice.call(arguments))); if (v !== undefined) r = v; }
        else h.fn.apply(this, arguments);
      }
      return r;
    };
    d[MARCA] = L;
    return d;
  }
  /* só acrescenta no despacho que está por fora; se alguém embrulhou por cima dele, abre um despacho novo por fora
     (assim a ordem fica idêntica à de uma cadeia de embrulhos) */
  function gancho(tipo, nome, id, fn) {
    if (typeof fn !== 'function') throw new Error('fmExt: o gancho ' + id + ' de ' + nome + ' não é uma função');
    const [o, k, f] = atual(nome);
    let d = f;
    if (!(f[MARCA] && f[MARCA].nome === nome && !f[MARCA].camada)) { d = despacho(nome, f); o[k] = d; }
    const L = d[MARCA], h = { tipo, id: String(id), fn, filtro: tipo === 'filtro' };
    if (tipo === 'antes') L.antes.push(h); else L.depois.push(h);
    L.todos.push(h); ALVOS.add(nome);
    return d;
  }
  function envolve(nome, id, fabrica) {
    const [o, k, f] = atual(nome);
    const nova = fabrica(f);
    if (typeof nova !== 'function') throw new Error('fmExt: a camada ' + id + ' de ' + nome + ' não devolveu uma função');
    nova[MARCA] = { nome, camada: true, id: String(id), prox: f };
    o[k] = nova; ALVOS.add(nome);
    return nova;
  }
  /* ordem de registro, da camada mais de dentro para a de fora */
  function lista(nome) {
    const out = [];
    const anda = f => {
      const L = f && f[MARCA];
      if (!L) { out.push('base'); return; }
      if (L.camada) { anda(L.prox); out.push('envolve:' + L.id); return; }
      anda(L.base); L.todos.forEach(h => out.push(h.tipo + ':' + h.id));
    };
    anda(atual(nome)[2]);
    return out;
  }
  /* seções nomeadas: o gerador de HTML chama fmExt.secoes('nome', ...) no ponto certo e as extensões se registram com
     fmExt.secao('nome', 'arquivo:id', (...) => '<html>'), em vez de remendar a string pronta com replace */
  const SEC = {};
  function secao(nome, id, fn) { if (typeof fn !== 'function') throw new Error('fmExt: a seção ' + id + ' de ' + nome + ' não é uma função'); (SEC[nome] = SEC[nome] || []).push({ id: String(id), fn }); }
  function secoes(nome) {
    const L = SEC[nome]; if (!L) return '';
    const a = Array.prototype.slice.call(arguments, 1); let h = '';
    for (let i = 0; i < L.length; i++) { const v = L[i].fn.apply(null, a); if (v != null && v !== false) h += v; }
    return h;
  }
  /* "logo depois de X": a mais nova fica mais perto de X (igual a vários replace seguidos que inserem depois de X) */
  function secoesInv(nome) {
    const L = SEC[nome]; if (!L) return '';
    const a = Array.prototype.slice.call(arguments, 1); let h = '';
    for (let i = L.length - 1; i >= 0; i--) { const v = L[i].fn.apply(null, a); if (v != null && v !== false) h += v; }
    return h;
  }
  w.fmLog = fmLog;
  w.fmExt = {
    antes: (nome, id, fn) => gancho('antes', nome, id, fn),
    depois: (nome, id, fn) => gancho('depois', nome, id, fn),
    filtro: (nome, id, fn) => gancho('filtro', nome, id, fn),
    envolve,
    raiz(nome, obj) { RAIZ[nome] = obj; return obj; },
    lista,
    alvos: () => [...ALVOS],
    secao, secoes, secoesInv,
    listaSecoes: nome => (SEC[nome] || []).map(x => x.id),
    nomesSecoes: () => Object.keys(SEC)
  };
})(window);

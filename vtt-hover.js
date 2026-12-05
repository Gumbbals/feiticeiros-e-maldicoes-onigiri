/* vtt-hover.js: rodada 10, Agente H (mini menu, setas de tamanho, esticar pela beirada, item travado, acessibilidade)
   Como no Owlbear Rodeo (pela documentação pública):
   1. Passar o mouse num token, imagem, objeto ou texto mostra, depois de 250 ms, um mini menu ao lado do item
      (as ações mais usadas, as setas − e + de tamanho e "Mais…"). Só para quem pode mexer no item (mestre ou dono).
      No toque: tocar no item que já está escolhido mostra o mesmo mini menu.
   2. Setas de tamanho: token de meia em meia casa, imagem, mapa e fundo de 10 em 10 %, texto de 2 em 2 px.
      Shift dá passos finos. Cada clique é um vtOp (entra no desfazer e vai para a mesa ao vivo).
   3. Beirada: com um mapa ou imagem escolhido e destravado (ou o fundo, escolhido com duplo clique), a borda e os
      cantos esticam o item. Lateral muda só um lado; canto mantém a proporção (Shift solta); encaixa na grade (Ctrl solta).
   4. Item travado: o mouse mostra um cadeado e "Travado: clique duas vezes para opções". Duplo clique (ou toque longo)
      escolhe e abre o menu do item. O menu do item é o #sala-menu do vtt-sala.js, embrulhado: um menu só.
   5. Teclado: com um item escolhido, tecla Menu ou Shift+F10 abre o menu; [ e ] mudam o tamanho (sem item escolhido,
      [ e ] continuam trocando de token). O menu é role=menu com setas; alvos de 44 px no toque.

   API para os outros agentes (vtt-mais1.js e vtt-mais2.js carregam depois deste arquivo):
     window.hvAcoes.registra(tipo, { id, rotulo, icone, fn, quando, mini, fica, perigo, dica })
       tipo    'tok' | 'prop' | 'mapa' | 'txt' | 'bg' | '*', ou uma lista deles. 'prop' vale para todo objeto e imagem,
               'mapa' para as imagens do tipo mapa e para o fundo, 'bg' só para o fundo do mapa.
       id      nome único da ação (registrar de novo com o mesmo id troca a anterior).
               Os ids 'gira' e 'espelha' substituem as linhas Girar e Espelhar do menu (a de Espelhar só aparece registrada).
       rotulo  texto do item, ou função (o, k) => texto.
       icone   chave de guiaSvg (vtt-guia.js) ou deste arquivo (HV_ICO), ou um <svg> pronto. Opcional.
       fn      (o, k, ctx) => {...}: o = o item, k = o tipo; ctx = { origem: 'menu' | 'mini', ev }. Use vtOp para mudar.
       quando  (o, k) => true para mostrar. Sem quando: mestre, ou o dono no caso de token.
       mini    true: também aparece no mini menu (com o ícone; o rótulo vira a dica).
       fica    true: o menu não fecha depois do clique (bom para + e −).
       perigo  true: aparece em vermelho, junto de Apagar.
       dica    texto da dica (title), com o atalho, se houver.
     window.hvAcoes.remove(id) · .lista(k, o) · .abreMenu(k, id) · .tamanho(k, id, direção, fino) · .fechaMini()
   Operação nova: { t: 'hv-z1', k, id, d } sobe (d = 1) ou desce (d = −1) o item uma posição dentro da lista dele.
   Este arquivo é carregado duas vezes pelo index.html: tudo fica dentro de uma função e a segunda carga não faz nada. */
(function () {
  'use strict';
  if (window.hvAcoes) return;

  /* ---------- estado ---------- */
  const HV = { hov: null, mini: null, trv: null, tShow: 0, tHide: 0, raf: 0, ult: null, naMini: false, bgSel: false, propMover: false,
    estica: null, toque: null, acoes: [], cur: '' };
  const HV_ESPERA = 250, HV_SAI = 280;
  const hvG = () => (VT.st && VT.st.grid && VT.st.grid.size) || 70;
  const hvNum = n => String(Math.round(n * 100) / 100).replace('.', ',');
  const hvToque = ev => !!ev && !!ev.pointerType && ev.pointerType !== 'mouse';
  const hvGrosso = () => matchMedia('(pointer:coarse)').matches;
  const hvCampo = el => !!el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable);
  const hvFerrOk = () => ['mover', 'objeto', 'texto'].includes(VT.tool);
  const HV_OP = { tok: 'tok~', prop: 'prop~', txt: 'txt~' };

  /* ---------- ícones (mesmo traço dos ícones da sala) ---------- */
  const HV_ICO = {
    trava: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
    destrava: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 7.6-1.7"/>',
    olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    olhoNao: '<path d="M3 3l18 18"/><path d="M10.6 5.6A9.7 9.7 0 0 1 12 5.5C18 5.5 21.5 12 21.5 12a17 17 0 0 1-3.1 3.9M6.4 6.5C3.9 8.2 2.5 12 2.5 12S6 18.5 12 18.5c1.7 0 3.2-.5 4.5-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    apaga: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/><path d="M10.5 11v5.5M13.5 11v5.5"/>',
    frente: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 15V5.5A1.5 1.5 0 0 1 5.5 4H15"/>',
    fundo: '<rect x="4" y="4" width="12" height="12" rx="2"/><path d="M20 9v9.5a1.5 1.5 0 0 1-1.5 1.5H9"/>',
    sobe: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    desce: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    giraE: '<path d="M4 4v5h5"/><path d="M4.6 9A8 8 0 1 1 4 13"/>',
    giraD: '<path d="M20 4v5h-5"/><path d="M19.4 9A8 8 0 1 0 20 13"/>',
    espelha: '<path d="M12 3v18"/><path d="M9 7 4 17h5zM15 7l5 10h-5z"/>',
    nome: '<path d="M4 20l4.2-1L19.5 7.7a2.1 2.1 0 0 0-3-3L5.2 15.8z"/><path d="M14.5 6.5l3 3"/>',
    pontos: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    painel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    menos: '<path d="M5 12h14"/>'
  };
  function hvSvg(k) { if (!k) return ''; if (/^\s*</.test(k)) return k;
    if (HV_ICO[k]) return `<svg class="guia-ico hv-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${HV_ICO[k]}</svg>`;
    if (typeof guiaSvg === 'function') { const s = guiaSvg(k, 'hv-ico'); if (s) return s; }
    return `<span class="hv-ico" aria-hidden="true">${esc(k)}</span>`; }

  /* ---------- itens ---------- */
  function hvBg() { const st = VT.st; if (!st || !st.bg || !st.bg.url) return null; const w = st.bg.w || 1400, h = st.bg.h || 1000;
    return { id: 'bg', nome: 'Mapa de fundo', x: w / 2, y: h / 2, w, h, rot: 0, trava: false }; }
  function hvItem(k, id) { const st = VT.st; if (!st) return null; if (k === 'bg') return hvBg();
    const L = k === 'tok' ? st.tokens : k === 'prop' ? st.props : k === 'txt' ? st.textos : null; return (L || []).find(x => x.id === id) || null; }
  function hvNome(k, o) { return k === 'tok' ? (o.nome || 'Token') : k === 'txt' ? String(o.txt || 'Texto').split('\n')[0].slice(0, 30) : k === 'bg' ? 'Mapa de fundo' : (o.nome || (o.tipo === 'mapa' ? 'Mapa' : 'Objeto')); }
  const hvDono = t => typeof salaEhDono === 'function' ? salaEhDono(t) : (vtGM() || t.livre || t.dono === VT_ME);
  function hvPode(k, o) { if (!o || !VT.st) return false; if (vtGM()) return true; return k === 'tok' && hvDono(o); }
  /* camadas escondidas ou travadas (vtt-camadas.js) não mostram menu: os cliques passam direto por elas */
  function hvBloq(k, o) { if (typeof camBloq !== 'function') return false; try { if (typeof camCarrega === 'function') camCarrega();
    if (k === 'tok') return camBloq('personagem'); if (k === 'bg') return camBloq('mapa'); if (k === 'txt') return camBloq(camDeTxt(o)); return camBloq(camDeProp(o)); } catch (e) { return false; } }
  function hvDentro(o, wx, wy, folga) { const a = -(o.rot || 0) * Math.PI / 180, dx = wx - o.x, dy = wy - o.y, x = dx * Math.cos(a) - dy * Math.sin(a), y = dx * Math.sin(a) + dy * Math.cos(a);
    return Math.abs(x) <= o.w / 2 + (folga || 0) && Math.abs(y) <= o.h / 2 + (folga || 0); }
  /* item sob um ponto do mundo, na mesma ordem do menu de contexto: texto, token, objeto (os mapas por último) */
  function hvItemEm(wx, wy) { const st = VT.st, gm = vtGM(), c = VT.cx; if (!st) return null; vtNorm(st); const g = hvG();
    if (gm && c) { const t = vtOrd(st.textos).reverse().find(o => { if (hvBloq('txt', o)) return false; const b = vtTxtCaixa(c, o); return hvDentro({ x: o.x, y: o.y, w: b.w + 12, h: b.h + 12, rot: o.rot }, wx, wy); }); if (t) return { k: 'txt', o: t }; }
    const tk = vtOrd(st.tokens).reverse().find(t => vtVisivel(t) && !hvBloq('tok', t) && Math.hypot(t.x - wx, t.y - wy) <= (t.tam || 1) * g / 2); if (tk) return { k: 'tok', o: tk };
    if (!gm) return null;
    const P = vtOrd(st.props).reverse().filter(o => !hvBloq('prop', o) && hvDentro(o, wx, wy)), p = P.find(o => o.tipo !== 'mapa') || P[0]; return p ? { k: 'prop', o: p } : null; }
  function hvNoFundo(wx, wy) { const b = hvBg(); return !!b && vtGM() && !hvBloq('bg', b) && wx >= 0 && wy >= 0 && wx <= b.w && wy <= b.h; }
  /* caixa do item na tela (coordenadas da janela) */
  function hvCaixa(k, o) { const cv = VT.cv; if (!cv || !o) return null; const r = cv.getBoundingClientRect(), z = VT.view.z;
    let w, h; if (k === 'tok') { const d = (o.tam || 1) * hvG(); w = h = d; } else if (k === 'txt') { const b = vtTxtCaixa(VT.cx, o); w = b.w + 8; h = b.h + 8; } else { w = o.w; h = o.h; }
    const a = (k === 'tok' ? 0 : o.rot || 0) * Math.PI / 180, ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a)), W = (w * ca + h * sa) / 2, H = (w * sa + h * ca) / 2, [sx, sy] = vtTela(o.x, o.y);
    return { L: r.left + sx - W * z, R: r.left + sx + W * z, T: r.top + sy - H * z, B: r.top + sy + H * z, cv: r }; }

  /* ---------- tamanho ---------- */
  function hvTamTxt(k, o) { if (!o) return ''; if (k === 'tok') { const n = o.tam || 1; return `${hvNum(n)}×${hvNum(n)} ${n === 1 ? 'casa' : 'casas'}`; }
    if (k === 'txt') return `${Math.round(o.tam || 22)} px`;
    if (k === 'bg') { const b = VT.st.bg; return Math.round((b.w || 1400) / (b.w0 || b.w || 1400) * 100) + '%'; }
    return Math.round(o.w / (o.w0 || o.w) * 100) + '%'; }
  function hvTamDica(k, dir) { const pp = { tok: 'meia casa', txt: '2 px', prop: '10%', bg: '10%' }[k], fino = { tok: '¼ de casa', txt: '1 px', prop: '1%', bg: '1%' }[k];
    return `${dir > 0 ? 'Aumentar' : 'Diminuir'} ${pp} (tecla ${dir > 0 ? ']' : '['}; Shift: ${fino})`; }
  function hvTamanho(k, o, dir, fino) { const st = VT.st; if (!st || !o || !hvPode(k, o)) return false;
    if (k === 'tok') { const passo = fino ? 0.25 : 0.5, n0 = o.tam || 1, n = Math.max(fino ? 0.25 : 0.5, Math.min(12, Math.round((n0 + dir * passo) / passo) * passo)); if (n === n0) return false;
      if (Number.isInteger(n) && Number.isInteger(n0) && n >= 1 && n <= 6 && typeof mapa2PoeTam === 'function') mapa2PoeTam(o, n); /* a alça do vtt-mapa2.js: reencaixa 2×2 no cruzamento das linhas */
      else { const u = VT.undo ? VT.undo.length : 0; vtOp({ t: 'tok~', id: o.id, set: { tam: n } }); const t = st.tokens.find(x => x.id === o.id);
        if (t && Number.isInteger(n)) { const [x, y] = vtEncaixa(st, t.x, t.y, n); if (Math.abs(x - t.x) >= 1 || Math.abs(y - t.y) >= 1) { vtOp({ t: 'mvN', L: [[t.id, x, y]] }); if (VT.undo && VT.undo.length > u + 1) VT.undo.splice(u + 1); } } }
      return true; }
    if (k === 'txt') { const passo = fino ? 1 : 2, n = Math.max(8, Math.min(300, Math.round((o.tam || 22) + dir * passo))); if (n === (o.tam || 22)) return false; vtOp({ t: 'txt~', id: o.id, set: { tam: n } }); return true; }
    const b = k === 'bg' ? st.bg : o, w = b.w || 1400, h = b.h || 1000, w0 = b.w0 || w, h0 = b.h0 || h, passo = fino ? 0.01 : 0.1;
    const p = Math.max(0.1, Math.min(10, Math.round((w / w0 + dir * passo) / passo) * passo)), nw = Math.max(10, Math.round(w0 * p)), nh = Math.max(10, Math.round(h0 * p)); if (nw === w && nh === h) return false;
    if (k === 'bg') vtOp({ t: 'cfg', set: { bg: { w: nw, h: nh, w0, h0 } } }); else vtOp({ t: 'prop~', id: o.id, set: { w: nw, h: nh, w0, h0 } });
    return true; }
  function hvAnuncia(t) { let r = document.getElementById('hv-vivo'); if (!r) { r = document.createElement('p'); r.id = 'hv-vivo'; r.className = 'hv-so-leitor'; r.setAttribute('role', 'status'); r.setAttribute('aria-live', 'polite'); document.body.appendChild(r); } r.textContent = ''; setTimeout(() => { r.textContent = t; }, 30); }
  function hvTamFaz(k, id, dir, fino) { const o = hvItem(k, id); if (!hvTamanho(k, o, dir, fino)) return; const n = hvItem(k, id); if (n) hvAnuncia(`${hvNome(k, n)}: ${hvTamTxt(k, n)}`); hvMiniAtualiza(); hvMenuTamAtualiza(); }

  /* ---------- item escolhido ---------- */
  function hvSelAtual() { const st = VT.st; if (!st) return null; const t = VT.sel && st.tokens.find(x => x.id === VT.sel && vtVisivel(x)); if (t) return { k: 'tok', o: t };
    const x = VT.txtSel && (st.textos || []).find(o => o.id === VT.txtSel); if (x) return { k: 'txt', o: x };
    const p = VT.propSel && (st.props || []).find(o => o.id === VT.propSel); if (p) return { k: 'prop', o: p };
    if (HV.bgSel && hvBg()) return { k: 'bg', o: hvBg() }; return null; }

  /* ---------- ações (mini menu e menu do item) ---------- */
  const hvTipoOk = (def, k, o) => def.tipos.some(t => t === '*' || t === k || (t === 'mapa' && (k === 'bg' || (k === 'prop' && o.tipo === 'mapa'))));
  function hvRegistradas(k, o) { return HV.acoes.filter(d => hvTipoOk(d, k, o) && (d.quando ? !!safe(() => d.quando(o, k)) : hvPode(k, o))); }
  function safe(f) { try { return f(); } catch (e) { console.warn('hvAcoes', e); return null; } }
  const hvRot = (d, k, o) => typeof d.rotulo === 'function' ? String(safe(() => d.rotulo(o, k)) || d.id) : String(d.rotulo || d.id);
  /* lista do menu completo: [ação, rótulo, ícone, dica] ou grupos ['#nome', ...] */
  function hvMenuLista(k, o) { const gm = vtGM(), dono = gm || (k === 'tok' && hvDono(o)), L = [], R = hvRegistradas(k, o), tem = id => R.some(d => d.id === id);
    /* mesma ordem do menu de contexto de antes (Ocultar, Travar); num item travado, Destravar vem primeiro */
    const trava = o.trava ? ['trava', 'Destravar', 'destrava', 'Deixa mover de novo'] : ['trava', 'Travar', 'trava', 'Impede mover sem querer'], podeTr = k !== 'bg' && dono;
    if (podeTr && o.trava) L.push(trava);
    if (k !== 'bg' && gm) L.push(o.oculto ? ['oculta', 'Mostrar', 'olho', 'Os jogadores passam a ver'] : ['oculta', 'Ocultar', 'olhoNao', 'Só o mestre vê']);
    if (podeTr && !o.trava) L.push(trava);
    if (k !== 'bg' && gm) L.push(['dup', 'Duplicar', 'dup', 'Cria uma cópia ao lado']);
    if (k !== 'bg' && gm) L.push(['#camada']);
    if (k === 'prop' && gm) L.push(['#tipo']);
    if (dono) L.push(['#tamanho']);
    if (k !== 'bg' && gm) L.push(tem('gira') ? ['#reg', 'gira'] : ['#girar']);
    if (k !== 'bg' && tem('espelha')) L.push(['#reg', 'espelha']);
    R.filter(d => !['gira', 'espelha'].includes(d.id) && !d.perigo).forEach(d => L.push(['#reg', d.id])); /* as ações dos outros arquivos, na ordem em que foram registradas */
    if (k !== 'bg' && dono) L.push(['hv-nome', k === 'txt' ? 'Mudar o texto' : 'Renomear', 'nome', k === 'txt' ? 'Muda o que está escrito' : 'Muda o nome']);
    L.push(['mais', 'Mais opções', 'painel', 'Abre o painel com tudo do item']);
    R.filter(d => d.perigo && !['gira', 'espelha'].includes(d.id)).forEach(d => L.push(['#reg', d.id]));
    if (k !== 'bg' && gm) L.push(['apaga', 'Apagar', 'apaga', 'Tira do mapa (Ctrl+Z desfaz)']);
    return L; }
  /* mini menu: 4 ou 5 ações mais usadas do tipo do item */
  function hvMiniLista(k, o) { const gm = vtGM(), L = [];
    const trava = ['trava', 'Travar', 'trava', 'Travar: impede mover sem querer'], oc = o.oculto ? ['oculta', 'Mostrar', 'olho', 'Mostrar aos jogadores'] : ['oculta', 'Ocultar', 'olhoNao', 'Ocultar: só o mestre vê'];
    const dup = ['dup', 'Duplicar', 'dup', 'Duplicar'], apaga = ['apaga', 'Apagar', 'apaga', 'Apagar (Ctrl+Z desfaz)'], frente = ['frente', 'Trazer para a frente', 'frente', 'Trazer para a frente'];
    if (k === 'tok') { L.push(trava); if (gm) L.push(oc, dup, apaga); }
    else if (k === 'prop') L.push(trava, oc, dup, frente, apaga);
    else if (k === 'txt') L.push(trava, oc, dup, apaga);
    hvRegistradas(k, o).filter(d => d.mini).forEach(d => L.push(['hvr:' + d.id, hvRot(d, k, o), d.icone || 'pontos', d.dica || hvRot(d, k, o)]));
    return L; }
  /* faz uma ação; devolve true se tratou aqui (as outras seguem para o salaFaz do vtt-sala.js) */
  function hvTrata(a, k, id, v, ctx) { const o = hvItem(k, id); if (!o) return a && (a.startsWith('hv') || k === 'bg');
    if (a === 'hv-tam') { hvTamFaz(k, id, +v || 0, !!(ctx && ctx.ev && ctx.ev.shiftKey)); return true; }
    if (a === 'hv-z') { vtOp({ t: 'hv-z1', k, id, d: +v || 0 }); return true; }
    if (a === 'hv-gira') { if (HV_OP[k]) vtOp({ t: HV_OP[k], id, set: { rot: ((o.rot || 0) + (+v || 0) + 360) % 360 } }); return true; }
    if (a === 'hv-nome') { hvRenomeia(k, o); return true; }
    if (a && a.startsWith('hvr:')) { const d = HV.acoes.find(x => x.id === a.slice(4)); if (d) safe(() => d.fn(o, k, ctx || {})); vtDesenha(); return true; }
    if (k === 'bg') { if (a === 'mais') { if (A['vt-chipesc']) A['vt-chipesc'](); } return true; }
    return false; }
  const _hvSalaFaz = salaFaz;
  salaFaz = function (acao, k, id, valor) { if (hvTrata(acao, k, id, valor, HV.ctx || { origem: 'menu' })) { vtDesenha(); return; } return _hvSalaFaz.apply(this, arguments); };

  /* renomear */
  function hvRenomeia(k, o) { const tx = k === 'txt';
    modal(`<h3>${tx ? 'Mudar o texto' : 'Renomear'}</h3><form data-form="hv-nome" class="stack"><input type="hidden" name="k" value="${k}"><input type="hidden" name="id" value="${esc(o.id)}">
      <label class="fld"><span>${tx ? 'Texto' : 'Nome'}</span><input name="n" value="${esc(tx ? o.txt || '' : o.nome || '')}" required maxlength="${tx ? 300 : 80}" autocomplete="off"></label>
      <div class="row wrap"><button class="btn">Salvar</button><button type="button" class="btn ghost" data-act="close-modal">Cancelar</button></div></form>`);
    setTimeout(() => { const i = document.querySelector('#modal form[data-form="hv-nome"] input[name=n]'); if (i) { i.focus(); i.select(); } }, 30); }
  A['form:hv-nome'] = (f, d) => { const k = String(d.get('k')), id = String(d.get('id')), n = String(d.get('n') || '').trim(), o = hvItem(k, id); closeModal(); if (!o || !n || !HV_OP[k]) return;
    vtOp({ t: HV_OP[k], id, set: k === 'txt' ? { txt: n } : { nome: n } }); toast(k === 'txt' ? 'Texto mudado' : `Agora se chama ${n}`); };

  /* ---------- operação nova: subir ou descer uma posição ---------- */
  fmExt.antes('vtAplica', 'vtt-hover:hvAplica', function (st, op) { if (op && op.t === 'hv-z1' && st) { vtNorm(st); const L = op.k === 'prop' ? st.props : op.k === 'txt' ? st.textos : st.tokens, S = vtOrd(L || []), i = S.findIndex(x => x.id === op.id), j = i + (op.d > 0 ? 1 : -1);
      if (i >= 0 && j >= 0 && j < S.length) { const a = S[i], b = S[j], za = a.z || 0, zb = b.z || 0; if (za === zb) a.z = zb + (op.d > 0 ? 0.5 : -0.5); else { a.z = zb; b.z = za; } } } });

  /* ---------- mini menu ---------- */
  function hvMiniEl() { let m = document.getElementById('hv-mini'); if (!m) { m = document.createElement('div'); m.id = 'hv-mini'; m.className = 'hv-mini'; m.setAttribute('role', 'toolbar'); m.hidden = true; document.body.appendChild(m);
      m.addEventListener('pointerenter', () => { HV.naMini = true; hvFica(); });
      m.addEventListener('pointerleave', ev => { HV.naMini = false; if (ev.relatedTarget !== VT.cv) hvMiniSai(); });
      m.addEventListener('click', hvMiniClique); }
    return m; }
  function hvTravaEl() { let e = document.getElementById('hv-trava'); if (!e) { e = document.createElement('div'); e.id = 'hv-trava'; e.className = 'hv-trava'; e.setAttribute('role', 'tooltip'); e.hidden = true; document.body.appendChild(e); } return e; }
  function hvMiniHtml(k, o) { const nome = hvNome(k, o), L = hvMiniLista(k, o);
    const bt = ([a, l, i, d]) => `<button type="button" class="hv-b${a === 'apaga' ? ' perigo' : ''}" data-hv="${esc(a)}" aria-label="${esc(l)}" title="${esc(d || l)}">${hvSvg(i)}</button>`;
    return L.map(bt).join('') + `<span class="hv-sep" aria-hidden="true"></span><span class="hv-tam" role="group" aria-label="Tamanho: ${esc(hvTamTxt(k, o))}">`
      + `<button type="button" class="hv-b" data-hv="hv-tam" data-v="-1" aria-label="Diminuir" title="${esc(hvTamDica(k, -1))}">${hvSvg('menos')}</button><span class="hv-tamv" aria-hidden="true"><span class="hv-tl">${esc(hvTamTxt(k, o))}</span><span class="hv-tc">${esc(hvTamTxt(k, o).replace(/ casas?$/, ''))}</span></span>`
      + `<button type="button" class="hv-b" data-hv="hv-tam" data-v="1" aria-label="Aumentar" title="${esc(hvTamDica(k, 1))}">${hvSvg('mais')}</button></span>`
      + `<span class="hv-sep" aria-hidden="true"></span><button type="button" class="hv-b hv-maisb" data-hv="mais" aria-label="Mais… opções de ${esc(nome)}" aria-haspopup="menu" title="Mais… (todas as ações; tecla Menu ou Shift+F10)">${hvSvg('pontos')}<span>Mais…</span></button>`; }
  function hvMiniMostra(k, o, toque) { hvTravaFecha(); if (!o || !hvPode(k, o) || document.getElementById('sala-menu')) return;
    if (o.trava) { hvTravaMostra(k, o, toque); return; }
    const m = hvMiniEl(), ass = k + ':' + o.id; m.setAttribute('aria-label', 'Ações rápidas: ' + hvNome(k, o)); m.innerHTML = hvMiniHtml(k, o); m.classList.toggle('hv-toque', !!toque); m.hidden = false;
    HV.mini = { k, id: o.id, toque: !!toque, ass, t0: performance.now() }; HV.naMini = false; hvMiniPos(true); }
  function hvMiniAtualiza() { const M = HV.mini; if (!M) return; const o = hvItem(M.k, M.id); if (!o || !hvPode(M.k, o)) { hvMiniFecha(); return; } if (o.trava) { const t = M.toque; hvMiniFecha(); hvTravaMostra(M.k, o, t); return; }
    const m = document.getElementById('hv-mini'); if (!m) return; const a = document.activeElement, sel = a && m.contains(a) ? `[data-hv="${a.dataset.hv}"]${a.dataset.v ? `[data-v="${a.dataset.v}"]` : ''}` : '';
    m.innerHTML = hvMiniHtml(M.k, o); if (sel) { const b = m.querySelector(sel); if (b) b.focus({ preventScroll: true }); } hvMiniPos(); }
  function hvMiniFecha() { clearTimeout(HV.tShow); hvFica(); HV.mini = null; HV.naMini = false; const m = document.getElementById('hv-mini'); if (m && !m.hidden) { if (m.contains(document.activeElement) && VT.cv) VT.cv.focus({ preventScroll: true }); m.hidden = true; m.innerHTML = ''; } hvTravaFecha(); }
  function hvTravaMostra(k, o, toque) { const e = hvTravaEl(); e.innerHTML = `${hvSvg('trava')}<span>Travado: ${toque ? 'toque longo' : 'clique duas vezes'} para opções</span>`; e.hidden = false; HV.trv = { k, id: o.id }; hvTravaPos(); }
  function hvTravaFecha() { HV.trv = null; const e = document.getElementById('hv-trava'); if (e && !e.hidden) { e.hidden = true; } }
  function hvFica() { clearTimeout(HV.tHide); HV.tHide = 0; }
  function hvMiniSai() { if (HV.tHide) return; HV.tHide = setTimeout(() => { HV.tHide = 0; if (HV.naMini) return; hvMiniFecha(); HV.hov = null; }, HV_SAI); }
  /* ao lado do item, sem cobri-lo: à direita; sem espaço, à esquerda; depois embaixo ou em cima */
  function hvLugar(el, cx, gap, gapB) { gapB = gapB || gap; const W = innerWidth, H = innerHeight, r = el.getBoundingClientRect(), w = r.width, h = r.height, cv = cx.cv; let x, y;
    const lim = { L: Math.max(4, cv.left + 4), R: Math.min(W - 4, cv.right - 4), T: Math.max(4, cv.top + 4), B: Math.min(H - 4, cv.bottom - 4) };
    const yLado = Math.max(lim.T, Math.min(cx.T, lim.B - h));
    if (cx.R + gap + w <= lim.R) { x = cx.R + gap; y = yLado; } else if (cx.L - gap - w >= lim.L) { x = cx.L - gap - w; y = yLado; }
    else { x = Math.max(lim.L, Math.min((cx.L + cx.R) / 2 - w / 2, lim.R - w)); y = cx.B + gapB + h <= lim.B ? cx.B + gapB : cx.T - gap - h >= lim.T ? cx.T - gap - h : lim.B - h; }
    el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; }
  function hvMiniPos(forca) { const M = HV.mini, m = document.getElementById('hv-mini'); if (!M || !m || m.hidden || (HV.naMini && !forca)) return; /* com o ponteiro em cima, o mini menu não foge dos dedos */ const o = hvItem(M.k, M.id), cx = o && hvCaixa(M.k, o); if (!cx) { hvMiniFecha(); return; } hvLugar(m, cx, 8, M.k === 'tok' ? 24 : 8); /* embaixo do token fica o nome dele */ }
  function hvTravaPos() { const T = HV.trv, e = document.getElementById('hv-trava'); if (!T || !e || e.hidden) return; const o = hvItem(T.k, T.id), cx = o && hvCaixa(T.k, o); if (!cx) { hvTravaFecha(); return; }
    const r = e.getBoundingClientRect(), W = innerWidth, x = Math.max(cx.cv.left + 4, Math.min((cx.L + cx.R) / 2 - r.width / 2, Math.min(W, cx.cv.right) - r.width - 4));
    /* o cadeado fica em cima do item; se o item ocupa a tela toda (um mapa), fica perto do ponteiro */
    let y = cx.T - r.height - 6; if (y < cx.cv.top + 4) { y = cx.B + 6; } if (y + r.height > cx.cv.bottom - 4 && HV.ult) { y = Math.max(cx.cv.top + 4, HV.ult[1] - r.height - 18); e.style.left = Math.round(Math.max(cx.cv.left + 4, Math.min(HV.ult[0] - r.width / 2, cx.cv.right - r.width - 4))) + 'px'; e.style.top = Math.round(y) + 'px'; return; }
    e.style.left = Math.round(x) + 'px'; e.style.top = Math.round(y) + 'px'; }
  function hvMiniClique(ev) { const b = ev.target.closest && ev.target.closest('[data-hv]'), M = HV.mini; if (!b || !M) return; ev.preventDefault();
    if (M.toque && performance.now() - M.t0 < 300) return; /* o toque que abriu o mini menu não aciona nada */
    const a = b.dataset.hv, o = hvItem(M.k, M.id); if (!o) { hvMiniFecha(); return; }
    if (a === 'mais') { const r = b.getBoundingClientRect(), k = M.k; hvMiniFecha(); salaMenuAbre(r.left, r.bottom + 4, { k, o }, M.toque); return; }
    if (a === 'hv-tam') { hvTamFaz(M.k, M.id, +b.dataset.v, ev.shiftKey); return; }
    if (a === 'apaga') { hvMiniFecha(); HV.hov = null; }
    HV.ctx = { origem: 'mini', ev }; try { salaFaz(a, M.k, M.id, b.dataset.v); } finally { HV.ctx = null; }
    hvMiniAtualiza(); }

  /* ---------- passar o mouse ---------- */
  function hvAvalia() { HV.raf = 0; const u = HV.ult; if (!u || !VT.st || !VT.cv || !document.contains(VT.cv)) return; const [cx, cy, alvoCv] = u;
    if (!alvoCv || !hvFerrOk() || VT.drag || HV.estica || VT.alvo || document.getElementById('sala-menu') || document.querySelector('#modal.on') || (typeof MAPA2 !== 'undefined' && (MAPA2.tam || MAPA2.dup))) { if (!HV.naMini && HV.hov) { HV.hov = null; clearTimeout(HV.tShow); hvMiniSai(); } return; }
    const r = VT.cv.getBoundingClientRect(), [wx, wy] = vtMundo(cx - r.left, cy - r.top), a = hvItemEm(wx, wy), ok = a && hvPode(a.k, a.o) ? a : null, ass = ok ? ok.k + ':' + ok.o.id : '';
    /* cursor da beirada */
    const bd = hvNaBorda(wx, wy, false), cur = bd ? hvCursor(bd) : ''; if (cur !== HV.cur) { VT.cv.classList.remove('hv-ew', 'hv-ns', 'hv-nwse', 'hv-nesw'); if (cur) VT.cv.classList.add('hv-' + cur); HV.cur = cur; }
    if (HV.trv && HV.trv.k + ':' + HV.trv.id === ass) hvTravaPos(); /* o cadeado de um mapa segue o ponteiro */
    if ((HV.hov || '') === ass) { if (ass) hvFica(); else if ((HV.mini || HV.trv) && !HV.naMini) hvMiniSai(); return; }
    HV.hov = ass || null; clearTimeout(HV.tShow);
    if (!ok) { if (HV.mini || HV.trv) hvMiniSai(); return; }
    hvFica();
    if ((HV.mini && HV.mini.ass === ass) || (HV.trv && HV.trv.k + ':' + HV.trv.id === ass)) return; /* voltou do mini menu para o mesmo item */
    const mostra = () => { if (HV.hov !== ass) return; const o = hvItem(ok.k, ok.o.id); if (o) hvMiniMostra(ok.k, o, false); };
    if (HV.mini || HV.trv) hvMiniFecha(); HV.tShow = setTimeout(mostra, HV_ESPERA); }
  window.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse' || ev.buttons) return; const cv = VT.cv; HV.ult = [ev.clientX, ev.clientY, !!cv && ev.target === cv];
    if (!HV.raf) HV.raf = requestAnimationFrame(hvAvalia); }, { passive: true });
  document.addEventListener('pointerout', ev => { if (ev.pointerType !== 'mouse' || !VT.cv || ev.target !== VT.cv) return; const p = ev.relatedTarget, m = document.getElementById('hv-mini'); if (m && p && m.contains(p)) return;
    HV.ult = null; HV.hov = null; clearTimeout(HV.tShow); if (HV.cur) { VT.cv.classList.remove('hv-ew', 'hv-ns', 'hv-nwse', 'hv-nesw'); HV.cur = ''; } if (HV.mini || HV.trv) hvMiniSai(); });

  /* ---------- toque: tocar no item já escolhido mostra o mini menu ---------- */
  window.addEventListener('pointerdown', ev => { const m = document.getElementById('hv-mini'); if (m && m.contains(ev.target)) return;
    if (HV.mini || HV.trv) hvMiniFecha(); HV.hov = null;
    if (!ev.target || ev.target.id !== 'vt-cv' || !VT.st) { HV.toque = null; return; }
    if (!ev.target.closest || ev.button > 0) return;
    HV.toque = hvToque(ev) && ev.isPrimary ? { pid: ev.pointerId, x: ev.clientX, y: ev.clientY, t: performance.now(), antes: [VT.sel, VT.propSel, VT.txtSel], mexeu: false } : null; }, true);
  window.addEventListener('pointermove', ev => { const T = HV.toque; if (T && ev.pointerId === T.pid && Math.hypot(ev.clientX - T.x, ev.clientY - T.y) > 10) T.mexeu = true; }, { capture: true, passive: true });
  window.addEventListener('pointerup', ev => { const T = HV.toque; if (!T || ev.pointerId !== T.pid) return; HV.toque = null; if (T.mexeu || performance.now() - T.t > 450 || !VT.st || !VT.cv) return;
    const r = VT.cv.getBoundingClientRect(), [wx, wy] = vtMundo(T.x - r.left, T.y - r.top);
    setTimeout(() => { if (!hvFerrOk() || document.getElementById('sala-menu') || VT.alvo) return; const a = hvItemEm(wx, wy); if (!a || !hvPode(a.k, a.o)) return;
      const [s, p, x] = T.antes, ja = a.k === 'tok' ? s === a.o.id : a.k === 'prop' ? p === a.o.id : x === a.o.id; if (!ja) return;
      hvMiniMostra(a.k, a.o, true); }, 0); }, true);

  /* ---------- Mover: um clique escolhe e arrasta objetos e imagens destravados (como no Owlbear); travados não arrastam ---------- */
  document.addEventListener('pointerdown', ev => { if (!ev.target || ev.target.id !== 'vt-cv' || !VT.st || ev.button > 0 || !ev.isPrimary) return; const dg = VT.drag;
    if (dg && dg.k === 'prop') { const o = (VT.st.props || []).find(x => x.id === dg.id); if (o && o.trava) { const r = VT.cv.getBoundingClientRect(); VT.drag = { k: 'pan', sx: ev.clientX - r.left, sy: ev.clientY - r.top, vx: VT.view.x, vy: VT.view.y }; } return; }
    if (VT.tool !== 'mover' || !vtGM() || VT.alvo) return;
    const r = VT.cv.getBoundingClientRect(), sx = ev.clientX - r.left, sy = ev.clientY - r.top, [wx, wy] = vtMundo(sx, sy);
    if (!dg || dg.k !== 'pan' || ev.shiftKey) { if (!dg || dg.k !== 'caixa') { if (HV.propMover && VT.propSel) { VT.propSel = null; vtDesenha(); } HV.propMover = false; } return; }
    const a = hvItemEm(wx, wy);
    if (a && a.k === 'prop' && !a.o.trava) { const o = a.o; VT.propSel = o.id; HV.propMover = true; HV.bgSel = false; VT.drag = { k: 'prop', id: o.id, dx: o.x - wx, dy: o.y - wy, x: o.x, y: o.y }; vtDesenha(); return; }
    if (HV.propMover && VT.propSel && !(a && a.k === 'prop' && a.o.id === VT.propSel)) { VT.propSel = null; HV.propMover = false; vtDesenha(); } });
  /* o fundo deixa de estar escolhido ao clicar fora da beirada dele */
  window.addEventListener('pointerdown', ev => { if (ev.target && ev.target.id === 'vt-cv' && HV.bgSel && !HV.estica) { HV.bgSel = false; vtDesenha(); } });

  /* ---------- beirada: esticar mapa, imagem ou fundo ---------- */
  function hvAlvoBorda() { const st = VT.st; if (!st || !vtGM() || !['mover', 'objeto'].includes(VT.tool) || VT.alvo) return null;
    const p = VT.propSel && (st.props || []).find(x => x.id === VT.propSel); if (p && !p.trava && !hvBloq('prop', p) && !p.preso) return { k: 'prop', o: p };
    if (HV.bgSel) { const b = hvBg(); if (b && !hvBloq('bg', b)) return { k: 'bg', o: b }; } return null; }
  function hvNaBorda(wx, wy, toque) { const A0 = hvAlvoBorda(); if (!A0) return null; const o = A0.o, z = VT.view.z, tol = (toque ? 16 : 7) / z, a = -(o.rot || 0) * Math.PI / 180, dx = wx - o.x, dy = wy - o.y;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a), hw = o.w / 2, hh = o.h / 2; if (Math.abs(lx) > hw + tol || Math.abs(ly) > hh + tol) return null;
    const nx = Math.abs(lx - hw) <= tol ? 1 : Math.abs(lx + hw) <= tol ? -1 : 0, ny = Math.abs(ly - hh) <= tol ? 1 : Math.abs(ly + hh) <= tol ? -1 : 0; if (!nx && !ny) return null;
    if (A0.k === 'bg' && (nx < 0 || ny < 0)) return null; /* o fundo começa no canto de cima à esquerda */
    return { k: A0.k, o, nx, ny }; }
  function hvCursor(b) { let ang = ((b.o.rot || 0) % 180 + 180) % 180; const gira = ang > 45 && ang < 135; let nx = b.nx, ny = b.ny; if (gira) [nx, ny] = [ny, nx];
    return nx && ny ? (nx * ny > 0 ? 'nwse' : 'nesw') : nx ? 'ew' : 'ns'; }
  window.addEventListener('pointerdown', ev => { const cv = ev.target; if (!cv || cv.id !== 'vt-cv' || !VT.st || !VT.cv || ev.button > 0 || ev.altKey) return;
    const r = VT.cv.getBoundingClientRect(), [wx, wy] = vtMundo(ev.clientX - r.left, ev.clientY - r.top), b = hvNaBorda(wx, wy, hvToque(ev) || hvGrosso()); if (!b) return;
    ev.stopImmediatePropagation(); ev.preventDefault(); if (typeof mapa2Fecha === 'function') mapa2Fecha(); hvMiniFecha();
    const o = b.k === 'bg' ? VT.st.bg : b.o, w = b.k === 'bg' ? (o.w || 1400) : o.w, h = b.k === 'bg' ? (o.h || 1000) : o.h;
    HV.estica = { k: b.k, id: b.o.id, ref: o, pid: ev.pointerId, nx: b.nx, ny: b.ny, w0: w, h0: h, x0: b.o.x, y0: b.o.y, rot: b.o.rot || 0, w, h, x: b.o.x, y: b.o.y, mexeu: false };
    try { cv.setPointerCapture(ev.pointerId); } catch (e) { fmLog('vtt-hover.js:292', e); } vtDesenha(); }, true);
  function hvEsticaCalc(E, wx, wy, shift, ctrl) { const a = E.rot * Math.PI / 180, dx = wx - E.x0, dy = wy - E.y0, lx = dx * Math.cos(-a) - dy * Math.sin(-a), ly = dx * Math.sin(-a) + dy * Math.cos(-a), g = hvG();
    const sn = v => { if (ctrl) return v; const n = Math.round(v / g); return n >= 1 ? n * g : Math.max(g / 2, Math.round(v / (g / 2)) * (g / 2)); };
    let w = E.w0, h = E.h0; if (E.nx) w = Math.max(10, E.nx > 0 ? lx + E.w0 / 2 : E.w0 / 2 - lx); if (E.ny) h = Math.max(10, E.ny > 0 ? ly + E.h0 / 2 : E.h0 / 2 - ly);
    if (E.nx && E.ny && !shift) { const s = Math.max(w / E.w0, h / E.h0); if (w / E.w0 >= h / E.h0) { w = sn(E.w0 * s); h = w * E.h0 / E.w0; } else { h = sn(E.h0 * s); w = h * E.w0 / E.h0; } }
    else { if (E.nx) w = sn(w); if (E.ny) h = sn(h); }
    w = Math.max(10, Math.round(w)); h = Math.max(10, Math.round(h));
    const cl = E.nx ? E.nx * (w - E.w0) / 2 : 0, cc = E.ny ? E.ny * (h - E.h0) / 2 : 0;
    return { w, h, x: Math.round(E.x0 + cl * Math.cos(a) - cc * Math.sin(a)), y: Math.round(E.y0 + cl * Math.sin(a) + cc * Math.cos(a)) }; }
  function hvEsticaPoe(E, v) { const o = E.k === 'bg' ? (VT.st && VT.st.bg) : hvItem('prop', E.id); if (!o) return; o.w = v.w; o.h = v.h; if (E.k !== 'bg') { o.x = v.x; o.y = v.y; } VT.opVer = (VT.opVer | 0) + 1; }
  window.addEventListener('pointermove', ev => { const E = HV.estica; if (!E || ev.pointerId !== E.pid || !VT.cv) return; ev.stopImmediatePropagation();
    const r = VT.cv.getBoundingClientRect(), [wx, wy] = vtMundo(ev.clientX - r.left, ev.clientY - r.top), v = hvEsticaCalc(E, wx, wy, ev.shiftKey, ev.ctrlKey || ev.metaKey);
    Object.assign(E, v); E.mexeu = E.mexeu || v.w !== E.w0 || v.h !== E.h0; hvEsticaPoe(E, v); vtDesenha(); }, true);
  function hvEsticaFim(ev, cancela) { const E = HV.estica; if (!E || (ev && ev.pointerId !== E.pid)) return; HV.estica = null; if (ev) ev.stopImmediatePropagation();
    hvEsticaPoe(E, { w: E.w0, h: E.h0, x: E.x0, y: E.y0 });
    if (!cancela && E.mexeu && VT.st && (E.w !== E.w0 || E.h !== E.h0)) {
      if (E.k === 'bg') { const b = VT.st.bg; vtOp({ t: 'cfg', set: { bg: { w: E.w, h: E.h, w0: b.w0 || E.w0, h0: b.h0 || E.h0 } } }); }
      else { const o = hvItem('prop', E.id); if (o) vtOp({ t: 'prop~', id: E.id, set: { w: E.w, h: E.h, x: E.x, y: E.y, w0: o.w0 || E.w0, h0: o.h0 || E.h0 } }); }
      hvAnuncia(`${hvCasas(E.w, E.h)}`); }
    vtDesenha(); }
  const hvCasas = (w, h) => { const g = hvG(); return `${hvNum(Math.round(w / g * 10) / 10)}×${hvNum(Math.round(h / g * 10) / 10)} casas`; };
  window.addEventListener('pointerup', ev => hvEsticaFim(ev, false), true);
  window.addEventListener('pointercancel', ev => hvEsticaFim(ev, true), true);

  /* ---------- desenho: alças da beirada, etiqueta do tamanho e contorno do fundo escolhido ---------- */
  function hvEtiqueta(c, txt, x, y) { if (typeof mapa2Etiqueta === 'function') return mapa2Etiqueta(c, txt, x, y); c.font = '700 13px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(txt).width + 12; c.fillStyle = 'rgba(15,23,42,.88)'; c.fillRect(x - w / 2, y - 11, w, 22); c.fillStyle = '#fff'; c.fillText(txt, x, y); }
  fmExt.depois('vtPinta', 'vtt-hover:hvPinta', function () { const c = VT.cx, st = VT.st, cv = VT.cv; if (!c || !st || !cv || !document.body.contains(cv)) return;
    const d = devicePixelRatio || 1, z = VT.view.z, b = hvAlvoBorda(), E = HV.estica;
    if (b && !(VT.drag && VT.drag.k === 'prop')) { const o = b.k === 'bg' ? hvBg() : b.o; if (o) { c.save(); c.setTransform(d, 0, 0, d, 0, 0); const [sx, sy] = vtTela(o.x, o.y); c.translate(sx, sy); c.rotate((o.rot || 0) * Math.PI / 180);
      const hw = o.w / 2 * z, hh = o.h / 2 * z, s = hvGrosso() ? 6 : 4.5;
      if (b.k === 'bg') { c.setLineDash([6, 4]); c.lineWidth = 1.5; c.strokeStyle = '#38bdf8'; c.strokeRect(-hw, -hh, hw * 2, hh * 2); c.setLineDash([]); }
      const P = b.k === 'bg' ? [[1, 0], [0, 1], [1, 1]] : [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
      P.forEach(([nx, ny]) => { c.beginPath(); c.rect(nx * hw - s, ny * hh - s, 2 * s, 2 * s); c.fillStyle = E && E.nx === nx && E.ny === ny ? '#38bdf8' : '#fff'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#0f172a'; c.stroke(); });
      if (E) { const ex = E.nx ? E.nx * hw : 0, ey = E.ny ? E.ny * hh : 0; c.rotate(-(o.rot || 0) * Math.PI / 180); const a = (o.rot || 0) * Math.PI / 180, px = ex * Math.cos(a) - ey * Math.sin(a), py = ex * Math.sin(a) + ey * Math.cos(a);
        hvEtiqueta(c, hvCasas(E.w, E.h), px + (E.nx >= 0 ? 0 : 0), py + (py >= 0 ? 24 : -24)); }
      c.restore(); } }
    if (HV.mini) hvMiniPos(); if (HV.trv) hvTravaPos(); });

  /* ---------- item travado: duplo clique escolhe e abre o menu do item ---------- */
  window.addEventListener('dblclick', ev => { if (!ev.target || ev.target.id !== 'vt-cv' || !VT.st || !hvFerrOk() || VT.alvo) return;
    const r = VT.cv.getBoundingClientRect(), [wx, wy] = vtMundo(ev.clientX - r.left, ev.clientY - r.top); let a = hvItemEm(wx, wy);
    if (!a && hvNoFundo(wx, wy)) a = { k: 'bg', o: hvBg() };
    if (!a || !hvPode(a.k, a.o) || (a.k === 'tok' && !a.o.trava)) return; /* token destravado: o duplo clique segue abrindo o painel */
    ev.stopImmediatePropagation(); ev.preventDefault(); salaMenuAbre(ev.clientX, ev.clientY, a, false); }, true);
  /* clique direito no fundo do mapa (mestre) também abre o menu dele */
  document.addEventListener('contextmenu', ev => { if (!ev.target || ev.target.id !== 'vt-cv' || !VT.st || document.getElementById('sala-menu')) return;
    const r = VT.cv.getBoundingClientRect(), [wx, wy] = vtMundo(ev.clientX - r.left, ev.clientY - r.top); if (hvItemEm(wx, wy) || !hvNoFundo(wx, wy) || !hvFerrOk()) return;
    ev.preventDefault(); salaMenuAbre(ev.clientX, ev.clientY, { k: 'bg', o: hvBg() }, hvToque(ev)); });

  /* ---------- menu do item: o #sala-menu, embrulhado (um menu só) ---------- */
  function hvMenuHtml(k, o) { const nome = hvNome(k, o), R = hvRegistradas(k, o);
    const item = (a, l, i, d, cls, v) => `<button type="button" role="menuitem" tabindex="-1" data-a="${esc(a)}"${v != null ? ` data-v="${esc(v)}"` : ''} class="${cls || ''}"${d ? ` title="${esc(d)}"` : ''}>${hvSvg(i)}<span>${esc(l)}</span></button>`;
    const grupo = (nm, corpo, cls) => `<div class="sala-menu-grupo hv-grupo ${cls || ''}" role="group" aria-label="${esc(nm)}"><span class="sala-menu-sub" aria-hidden="true">${esc(nm)}</span><div class="hv-linha">${corpo}</div></div>`;
    const reg = id => { const d = R.find(x => x.id === id); if (!d) return ''; return item('hvr:' + d.id, hvRot(d, k, o), d.icone, d.dica || '', d.perigo ? 'perigo' : ''); };
    return `<p class="sala-menu-tit" aria-hidden="true">${o.trava ? hvSvg('trava') : ''}${esc(nome)}</p>` + hvMenuLista(k, o).map(e => {
      const [a] = e;
      if (a === '#camada') return grupo('Camada', item('hv-z', 'Subir', 'sobe', 'Sobe uma posição', '', 1) + item('hv-z', 'Descer', 'desce', 'Desce uma posição', '', -1) + item('frente', 'Frente', 'frente', 'Traz para a frente de tudo') + item('tras', 'Fundo', 'fundo', 'Manda para trás de tudo'), 'hv-g2');
      if (a === '#tipo') return `<div class="sala-menu-grupo hv-tipo" role="group" aria-label="Tipo de camada"><span class="sala-menu-sub" aria-hidden="true">Tipo de camada</span><div class="hv-linha">${(typeof SALA_CAMADAS !== 'undefined' ? SALA_CAMADAS : []).map(([v, n]) => `<button type="button" role="menuitemradio" aria-checked="${(o.tipo || 'objeto') === v}" tabindex="-1" data-a="camada" data-v="${v}">${n}</button>`).join('')}</div></div>`;
      if (a === '#tamanho') return `<div class="sala-menu-grupo hv-grupo hv-mtam" role="group" aria-label="Tamanho: ${esc(hvTamTxt(k, o))}"><span class="sala-menu-sub" aria-hidden="true">Tamanho</span><div class="hv-linha">`
        + `<button type="button" role="menuitem" tabindex="-1" data-a="hv-tam" data-v="-1" aria-label="Diminuir" title="${esc(hvTamDica(k, -1))}">${hvSvg('menos')}</button><span class="hv-tamv" aria-hidden="true">${esc(hvTamTxt(k, o))}</span>`
        + `<button type="button" role="menuitem" tabindex="-1" data-a="hv-tam" data-v="1" aria-label="Aumentar" title="${esc(hvTamDica(k, 1))}">${hvSvg('mais')}</button></div></div>`;
      if (a === '#girar') return grupo('Girar', item('hv-gira', '15°', 'giraE', 'Girar 15° para a esquerda', '', -15).replace('role="menuitem"', 'role="menuitem" aria-label="Girar 15° para a esquerda"') + item('hv-gira', '15°', 'giraD', 'Girar 15° para a direita', '', 15).replace('role="menuitem"', 'role="menuitem" aria-label="Girar 15° para a direita"'));
      if (a === '#reg') return reg(e[1]);
      return item(a, e[1], e[2], e[3], a === 'apaga' ? 'perigo' : a === 'trava' && o.trava ? 'hv-destaque' : '');
    }).join(''); }
  function hvMenuPos(m, cx, cy, toque) { const W = innerWidth, H = innerHeight; m.style.maxHeight = ''; let r = m.getBoundingClientRect(), x = cx + 2, y = cy + 2;
    /* no toque, o menu nunca fica embaixo do dedo: acima ou abaixo do ponto; se não couber inteiro, rola por dentro */
    if (toque) { const acima = cy - 28 - 6, abaixo = H - (cy + 36) - 6; x = cx - r.width / 2;
      if (r.height <= acima) y = cy - r.height - 28; else if (r.height <= abaixo) y = cy + 36;
      else { const alt = Math.max(120, Math.max(acima, abaixo)); m.style.maxHeight = alt + 'px'; r = m.getBoundingClientRect(); y = acima >= abaixo ? cy - 28 - r.height : cy + 36; }
      m.style.left = Math.max(6, Math.min(x, W - r.width - 6)) + 'px'; m.style.top = Math.max(6, y) + 'px'; return; }
    m.style.left = Math.max(6, Math.min(x, W - r.width - 6)) + 'px'; m.style.top = Math.max(6, Math.min(y, H - r.height - 6)) + 'px'; }
  function hvMenuTamAtualiza() { const m = document.getElementById('sala-menu'), S = VT.salaMenu; if (!m || !S) return; const o = hvItem(S.k, S.id); if (!o) return; const g = m.querySelector('.hv-mtam'); if (!g) return;
    const t = hvTamTxt(S.k, o); g.setAttribute('aria-label', 'Tamanho: ' + t); const v = g.querySelector('.hv-tamv'); if (v) v.textContent = t; }
  /* cliques que deixam o menu aberto (tamanho, girar, camada passo a passo e ações com fica: true) */
  function hvMenuCaptura(ev) { const b = ev.target.closest && ev.target.closest('[data-a]'), S = VT.salaMenu; if (!b || !S) return; const a = b.dataset.a;
    const fica = a === 'hv-tam' || a === 'hv-gira' || a === 'hv-z' || (a.startsWith('hvr:') && (HV.acoes.find(x => x.id === a.slice(4)) || {}).fica);
    if (!fica) { if (a.startsWith('hvr:') || a === 'hv-nome' || S.k === 'bg') { ev.stopPropagation(); if (S.toque && performance.now() - S.t0 < 400) return; const { k, id } = S; salaMenuFecha(a !== 'hv-nome'); HV.ctx = { origem: 'menu', ev }; try { salaFaz(a, k, id, b.dataset.v); } finally { HV.ctx = null; } } return; }
    ev.stopPropagation(); if (S.toque && performance.now() - S.t0 < 400) return;
    HV.ctx = { origem: 'menu', ev }; try { if (a === 'hv-tam') hvTamFaz(S.k, S.id, +b.dataset.v, ev.shiftKey); else salaFaz(a, S.k, S.id, b.dataset.v); } finally { HV.ctx = null; }
    hvMenuTamAtualiza(); b.focus({ preventScroll: true }); }
  const _hvMenuAbre = salaMenuAbre;
  salaMenuAbre = function (cx, cy, alvo, toque) { hvMiniFecha(); if (alvo && alvo.o && alvo.k === 'bg') alvo = { k: 'bg', o: hvBg() || alvo.o };
    if (alvo && alvo.o) { const { k, o } = alvo; if (k === 'tok') VT.sel = o.id; else if (k === 'prop') { VT.propSel = o.id; HV.propMover = VT.tool === 'mover'; } else if (k === 'txt') VT.txtSel = o.id; HV.bgSel = k === 'bg'; }
    const r = _hvMenuAbre.apply(this, [cx, cy, alvo, toque]); const m = document.getElementById('sala-menu'); if (!m || !alvo || !alvo.o) return r;
    m.innerHTML = hvMenuHtml(alvo.k, alvo.o); m.classList.add('hv-menu'); m.addEventListener('click', hvMenuCaptura, true); hvMenuPos(m, cx, cy, !!toque);
    const it = m.querySelectorAll('[role^=menuitem]'); if (it[0]) it[0].focus({ preventScroll: true }); vtDesenha(); return r; };

  /* ---------- teclado ---------- */
  window.addEventListener('keydown', ev => { if (!document.getElementById('vt') || !VT.st || ev.ctrlKey || ev.metaKey || ev.altKey || document.querySelector('#modal.on') || document.getElementById('sala-menu')) return;
    const a = document.activeElement, m = document.getElementById('hv-mini'); if (hvCampo(a) || !(a === VT.cv || a === document.body || (m && m.contains(a)))) return;
    if (ev.key === 'Escape' && (HV.mini || HV.trv || HV.bgSel)) { hvMiniFecha(); if (HV.bgSel) { HV.bgSel = false; vtDesenha(); } return; }
    const menu = ev.key === 'ContextMenu' || (ev.shiftKey && ev.key === 'F10'), tam = ev.key === '[' || ev.key === ']' || ev.key === '{' || ev.key === '}';
    if (!menu && !tam) return; const s = hvSelAtual(); if (!s || !hvPode(s.k, s.o)) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (menu) { const cx = hvCaixa(s.k, s.o); if (cx) salaMenuAbre(Math.round((cx.L + cx.R) / 2), Math.round((cx.T + cx.B) / 2), s, false); return; }
    const mais = ev.key === ']' || ev.key === '}'; hvTamFaz(s.k, s.o.id, mais ? 1 : -1, ev.shiftKey); }, true);

  /* ---------- limpeza ---------- */
  fmExt.antes('vtMonta', 'vtt-hover:hvMonta', function () { hvMiniFecha(); HV.hov = null; HV.bgSel = false; HV.estica = null; HV.propMover = false; });
  window.addEventListener('hashchange', () => { hvMiniFecha(); HV.hov = null; HV.bgSel = false; });
  window.addEventListener('resize', () => { if (HV.mini) hvMiniPos(); if (HV.trv) hvTravaPos(); });
  window.addEventListener('wheel', () => { if (HV.mini || HV.trv) requestAnimationFrame(() => { hvMiniPos(); hvTravaPos(); }); }, { passive: true, capture: true });
  window.addEventListener('keydown', ev => { if (ev.key === 'Escape' && HV.estica) { hvEsticaFim(null, true); } }, true);
  const _hvTool = A['vt-tool']; A['vt-tool'] = function () { hvMiniFecha(); HV.hov = null; return _hvTool.apply(this, arguments); };

  /* ---------- Ajuda: como usar o mini menu, as setas e a beirada ---------- */
  const _hvAjuda = A['vt-ajuda']; if (_hvAjuda) A['vt-ajuda'] = function () { const r = _hvAjuda.apply(this, arguments);
    /* depois que os outros embrulhos (vtt-mais1.js e vtt-mais2.js) montarem a seção "Novidades", as linhas daqui entram nela (uma seção só) */
    queueMicrotask(hvAjudaPoe); return r; };
  function hvAjudaPoe() { const box = document.querySelector('#modal .vt-ajuda'); if (!box || box.querySelector('[data-hvnov]')) return; const toque = matchMedia('(hover:none)').matches;
    /* F9: troca só o texto depois de [ ] (nó de texto), sem reescrever o HTML da linha */
    box.querySelectorAll('li').forEach(li => { li.querySelectorAll('kbd').forEach(k2 => { const t = k2.nextSibling, k1 = k2.previousSibling && k2.previousSibling.previousSibling, sp = k2.previousSibling;
      if (k2.textContent === ']' && !k2.attributes.length && t && t.nodeType === 3 && t.data.startsWith(': trocar de token') && sp && sp.nodeType === 3 && sp.data === ' ' && k1 && k1.nodeName === 'KBD' && k1.textContent === '[' && !k1.attributes.length) t.data = ': mudar o tamanho do item escolhido (sem item escolhido, trocar de token)' + t.data.slice(': trocar de token'.length); }); });
    const L = [
      `<b>Mini menu do item:</b> ${toque ? 'toque num item já escolhido' : 'passe o mouse sobre um token, imagem, objeto ou texto'} para ver travar, ocultar, duplicar, apagar, as setas <b>−</b> e <b>+</b> de tamanho e <b>Mais…</b> (o menu completo).`,
      '<b>Setas de tamanho:</b> o token muda de meia em meia casa; imagens e mapas, de 10 em 10%; texto, de 2 em 2 px. <kbd>Shift</kbd> dá passos finos.',
      `<b>Esticar pela beirada:</b> com um mapa ou imagem escolhido e destravado, ${toque ? 'arraste a borda' : 'puxe a borda ou o canto'}. O canto mantém a proporção (<kbd>Shift</kbd> solta) e o tamanho encaixa na grade (<kbd>Ctrl</kbd> solta).`,
      `<b>Item travado:</b> não sai do lugar com um clique. ${toque ? 'Toque longo' : 'Clique duas vezes'} nele (ou no fundo do mapa) para abrir o menu do item e destravar.`,
      '<b>Teclado:</b> <kbd>Menu</kbd> ou <kbd>Shift</kbd>+<kbd>F10</kbd> abre o menu do item escolhido; <kbd>[</kbd> e <kbd>]</kbd> diminuem e aumentam.'];
    let h = [...box.querySelectorAll('h4')].find(x => /Novidades/.test(x.textContent)), ul = h && h.nextElementSibling && h.nextElementSibling.tagName === 'UL' ? h.nextElementSibling : null;
    if (!ul) { box.insertAdjacentHTML('beforeend', `<h4 class="nov-tit">${hvSvg('efeito')}Novidades</h4><ul class="nov-lista"></ul>`); ul = box.lastElementChild; }
    ul.insertAdjacentHTML('afterbegin', L.map((t, i) => `<li data-hvnov="${i}">${t}</li>`).join('')); }

  /* ---------- estilos ---------- */
  (function hvCss() { if (document.getElementById('hv-css')) return; const s = document.createElement('style'); s.id = 'hv-css'; s.textContent = `
  .hv-mini{position:fixed;z-index:79;display:flex;flex-wrap:wrap;align-items:center;gap:2px;max-width:calc(100vw - 8px);box-sizing:border-box;padding:3px;background:var(--ds-mesa-sup);color:var(--ds-mesa-tx);border:1px solid var(--ds-mesa-borda);border-radius:var(--guia-raio,12px);box-shadow:0 8px 22px color-mix(in srgb,var(--ds-mesa-preto) 50%,transparent);font-family:var(--guia-fonte,system-ui,sans-serif)}
  .hv-mini[hidden],.hv-trava[hidden]{display:none}
  .hv-mini .hv-b{display:inline-flex;align-items:center;justify-content:center;gap:.3rem;min-width:34px;height:34px;padding:0 .4rem;border:0;border-radius:8px;background:transparent;color:inherit;font:600 .82rem var(--guia-fonte,system-ui,sans-serif);cursor:pointer}
  .hv-mini .hv-b:hover,.hv-mini .hv-b:focus{background:var(--ds-mesa-sup2)}
  .hv-mini .hv-b:focus-visible{outline:2px solid var(--ds-mesa-foco);outline-offset:-2px}
  .hv-mini .hv-b.perigo{color:var(--ds-mesa-pv)}
  .hv-mini .hv-sep{width:1px;align-self:stretch;margin:4px 2px;background:var(--ds-mesa-borda)}
  .hv-mini .hv-tam{display:inline-flex;align-items:center;gap:1px}
  .hv-tamv{min-width:4.6em;text-align:center;font:700 .8rem var(--guia-fonte,system-ui,sans-serif);font-variant-numeric:tabular-nums;white-space:nowrap}
  .hv-ico{width:18px;height:18px;flex:none}
  .hv-trava{position:fixed;z-index:79;display:flex;align-items:center;gap:.35rem;padding:.25rem .55rem;pointer-events:none;background:var(--ds-mesa-sup);color:var(--ds-mesa-branco);border-radius:999px;font:600 .78rem var(--guia-fonte,system-ui,sans-serif);box-shadow:0 4px 14px color-mix(in srgb,var(--ds-mesa-preto) 40%,transparent);white-space:nowrap}
  .hv-trava .hv-ico{width:15px;height:15px}
  .sala-menu.hv-menu{max-width:min(272px,calc(100vw - 12px))}
  .sala-menu.hv-menu button{gap:.55rem}
  .sala-menu.hv-menu .sala-menu-tit{display:flex;align-items:center;gap:.35rem}
  .sala-menu.hv-menu .sala-menu-tit .hv-ico{width:14px;height:14px}
  .sala-menu.hv-menu .hv-destaque{font-weight:700;color:var(--ds-mesa-foco)}
  .sala-menu.hv-menu .hv-linha{display:flex;align-items:center;gap:2px;padding:0 4px}
  .sala-menu.hv-menu .hv-g2 .hv-linha,.sala-menu.hv-menu .hv-tipo .hv-linha{display:grid;grid-template-columns:1fr 1fr}
.sala-menu.hv-menu .hv-tipo .hv-linha button{width:auto}
.hv-tc{display:none}
  .sala-menu.hv-menu .hv-grupo .hv-linha button{width:auto;flex:1;padding-left:.5rem;justify-content:flex-start}
  .sala-menu.hv-menu .hv-mtam .hv-linha button{flex:0 0 auto;min-width:40px;justify-content:center}
  .sala-menu.hv-menu .hv-mtam .hv-tamv{flex:1}
  #vt-cv.hv-ew{cursor:ew-resize!important}#vt-cv.hv-ns{cursor:ns-resize!important}#vt-cv.hv-nwse{cursor:nwse-resize!important}#vt-cv.hv-nesw{cursor:nesw-resize!important}
  .hv-so-leitor{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
    @media (pointer:coarse){.hv-mini .hv-b{min-width:44px;height:44px}.sala-menu.hv-menu .hv-mtam .hv-linha button{min-width:44px}}
  @media (max-width:420px){.hv-mini{flex-wrap:nowrap;gap:0}.hv-mini .hv-maisb span{display:none}.hv-mini .hv-tamv{min-width:0;padding:0 3px}.hv-mini .hv-tl{display:none}.hv-mini .hv-tc{display:inline}.hv-mini .hv-sep{margin:4px 1px}}
  @media (forced-colors:active){.hv-mini,.hv-trava{border:2px solid CanvasText}}
  `; document.head.appendChild(s); })();

  /* ---------- API pública ---------- */
  const HV_TIPOS = { tok: 'tok', token: 'tok', prop: 'prop', objeto: 'prop', imagem: 'prop', mapa: 'mapa', txt: 'txt', texto: 'txt', bg: 'bg', fundo: 'bg', '*': '*' };
  window.hvAcoes = {
    registra(tipo, def) { if (!def || !def.id || typeof def.fn !== 'function') throw new Error('hvAcoes.registra: precisa de id e fn');
      const tipos = (Array.isArray(tipo) ? tipo : [tipo]).map(t => HV_TIPOS[t] || t), d = Object.assign({}, def, { id: String(def.id), tipos });
      HV.acoes = HV.acoes.filter(x => x.id !== d.id); HV.acoes.push(d); return d; },
    remove(id) { HV.acoes = HV.acoes.filter(x => x.id !== id); },
    lista(k, o) { return o ? hvRegistradas(k, o).map(d => d.id) : HV.acoes.map(d => d.id); },
    abreMenu(k, id) { const o = hvItem(k, id); if (!o) return false; const cx = hvCaixa(k, o); salaMenuAbre(cx ? Math.round((cx.L + cx.R) / 2) : 100, cx ? Math.round((cx.T + cx.B) / 2) : 100, { k, o }, false); return true; },
    tamanho(k, id, dir, fino) { hvTamFaz(k, id, dir, fino); },
    tamanhoTexto(k, id) { const o = hvItem(k, id); return o ? hvTamTxt(k, o) : ''; },
    fechaMini() { hvMiniFecha(); },
    mostraMini(k, id) { const o = hvItem(k, id); if (o) hvMiniMostra(k, o, false); },
    estado() { return { mini: HV.mini && { k: HV.mini.k, id: HV.mini.id }, trava: HV.trv && { k: HV.trv.k, id: HV.trv.id }, bgSel: HV.bgSel, estica: !!HV.estica }; }
  };
})();

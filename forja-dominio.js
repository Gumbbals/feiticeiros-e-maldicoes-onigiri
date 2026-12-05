/* Forja de Domínio (rota #dominio, #dominio-<aba> ou #dominio-<aba>-<id da ficha>): três abas ao lado da Forja de Feitiços.
   - Liberação Máxima: assistente da Técnica Máxima (p.194), com o motor da Forja de Feitiços (ffCalc) para os valores.
   - Expansão de Domínio: modelo (Incompleta, Completa, Sem Barreiras), efeitos e custos, Acerto Garantido, barreira e Abertura de 0,2 s.
   - Confronto de Domínios: simulador do Confronto, do Confronto Estendido e da Contestação (p.185-186).
   Todos os números vêm do Livro de Regras F&M v2.5.2, com a página. O que o livro não define fica em texto livre: "decisão do Narrador".
   Fluxo estudado no HB Inator (só o comportamento; nenhum código ou texto dele foi copiado).
   Dados: a expansão salva vai para c.feiticos com nivel 'Dom' (o formato que a ficha e a Mesa já usam) e f.dominio (a receita).
   A Liberação Máxima vai para c.feiticos com nivel 'Máx' e f.forja (abre na Forja de Feitiços). Modelos em meta().fdBib. Rascunho em localStorage. */
'use strict';
const FD_RASC = 'fd:rascunho', FD_MAX_BIB = 100, FD_MAX_JSON = 200 * 1024;
const FD = { s: null, ficha: '', idx: -1, aba: 'expansao', t: 0, onde: false, io: null, msg: '' };
const FD_ABAS = [['liberacao', 'Liberação Máxima'], ['expansao', 'Expansão de Domínio'], ['confronto', 'Confronto de Domínios']];

/* ---------- tabelas do livro ---------- */
/* modelos: custo em PE, rodadas de Exaustão de Técnica, duração base (+ DOM), página */
const FD_MODELOS = { incompleta: { n: 'Incompleta', pe: 15, exa: 1, dur: 1, pg: 183 }, completa: { n: 'Completa', pe: 20, exa: 2, dur: 3, pg: 183 }, semBarreiras: { n: 'Sem Barreiras', pe: 25, exa: 5, dur: null, pg: 184 } };
/* efeitos de expansão (p.240-244): componentes numéricos por Nível de Aptidão em Domínio 1 a 5 */
const FD_EF = {
  tec_dano: { n: 'Aumento de Dano', cat: 'Amplificação de Técnica', pg: 240, c: [['dados', [1, 2, 3, 4, 5]], ['fixo', [5, 5, 10, 10, 15]]] },
  tec_cd: { n: 'Aumento de CD', cat: 'Amplificação de Técnica', pg: 241, c: [['cd', [2, 4, 6, 8, 10]]] },
  tec_negrd: { n: 'Negação de Redução de Dano', cat: 'Amplificação de Técnica', pg: 241, c: [['rd', [3, 6, 10, 12, 15]]] },
  corp_dano: { n: 'Aumento de Dano', cat: 'Amplificação Corporal', pg: 241, c: [['niveis', [2, 4, 6, 8, 10]], ['fixo', [5, 5, 10, 10, 15]]] },
  corp_negrd: { n: 'Negação de Redução de Dano', cat: 'Amplificação Corporal', pg: 241, c: [['rd', [3, 6, 10, 12, 15]]] },
  corp_atr: { n: 'Aumento de Atributo', cat: 'Amplificação Corporal', pg: 242, c: [['atr', [2, 4, 6, 8, 10]]] },
  corp_rd: { n: 'Redução de Dano', cat: 'Amplificação Corporal', pg: 242, c: [['rd', [3, 6, 9, 12, 15]]], tipos: [3, 3, 4, 4, 5] },
  corp_def: { n: 'Aumento de Defesa', cat: 'Amplificação Corporal', pg: 242, c: [['def', [3, 5, 7, 9, 12]]] },
  amb_dano: { n: 'Dano', cat: 'Efeito Ambiental', pg: 242, c: [['dados', [1, 2, 2, 2, 3]], ['fixo', [10, 15, 20, 25, 35]]], faces: [10, 8, 10, 12, 10] },
  amb_cond: { n: 'Condições', cat: 'Efeito Ambiental', pg: 243, c: [['dados', [2, 4, 6, 8, 12]]], gmax: [1, 2, 3, 3, 3] },
  amb_lento: { n: 'Lentidão', cat: 'Efeito Ambiental', pg: 243, c: [['m', [3, 6, 9, 12, 18]]] },
  especial: { n: 'Efeito Especial', cat: 'Efeito Especial', pg: 244, c: [] },
};
const FD_FIS = [['FOR', 'Força'], ['DES', 'Destreza'], ['CON', 'Constituição']];
const FD_AG = [['feiticos', 'Um grupo de Feitiços'], ['armado', 'Ataques armados'], ['desarmado', 'Ataques desarmados'], ['condicao', 'Uma condição garantida'], ['info', 'Informações (não letal)'], ['voto', 'Um voto geral obrigatório (não letal)'], ['outro', 'Outro efeito']];
const FD_RIT = [['dano', 'Feitiços de Dano'], ['especial', 'Feitiços Especiais'], ['auxiliar', 'Feitiços Auxiliares'], ['cura', 'Feitiços de Cura']];
const FD_LM_TIPOS = [['dano', 'Dano'], ['auxiliar', 'Auxiliar'], ['curativo', 'Curativo'], ['especial', 'Especial'], ['passivo', 'Passivo']];

/* ---------- utilidades ---------- */
const fdN = v => String(Math.round(v * 100) / 100).replace('.', ',');
const fdM = v => fdN(v) + ' m';
const fdPg = p => `<span class="src">p.${p}</span>`;
const fdSel = (v, opts) => opts.map(([k, l]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');
const fdBT = n => 2 + Math.floor((Math.max(1, n) - 1) / 4); /* bônus de treinamento pelo nível */
const fdTem = (L, nome) => (L || []).some(x => ffNorm(x && x.n) === ffNorm(nome));

/* ---------- receitas ---------- */
function fdNovoEx() {
  return { v: 1, nome: '', modelo: 'completa', pn: 10, pdom: 3, pbar: 3, pres: false, ptd: 0, ptb: 0, pmc: false, ptam: 0, inv: false,
    efeitos: [{ k: 'tec_dano', forte: 0, atrs: ['FOR', 'DES'], rdTipos: '', tipoDano: '', conds: [], txt: '' }], ag: { on: false, tipo: 'feiticos', alvo: '', letal: true, cond: '', txt: '' },
    rit: { dano: '', especial: '', auxiliar: '', cura: '' }, desc: '' };
}
function fdNovoLm() { return { nome: '', tipo: 'dano', alvo: 'unico', res: 'tr', espSub: 'golpeador', auxEf: 'defesa', auxDur: 'imediata', bt: 2, soN4: false, manual: false }; }
function fdNovoCf() { const l = () => ({ ficha: '', nome: '', modelo: 'completa', dom: 3, n: 10, treino: 0, outros: 0 }); const a = l(), b = l(); a.nome = 'A'; b.nome = 'B'; return { sit: 'reacao', preso: false, a, b, dA: '', dB: '', pvA: '' }; }
function fdNovo() { return { ex: fdNovoEx(), lm: fdNovoLm(), cf: fdNovoCf() }; }
/* segurança: só chaves conhecidas, com o tipo certo, textos com limite */
const fdStr = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const fdInt = (v, a, b, p) => { const x = Math.round(+v); return v !== '' && v != null && Number.isFinite(x) ? clamp(x, a, b) : p; };
const fdEn = (v, L, p) => L.includes(v) ? v : p;
function fdNormEx(o) {
  const d = fdNovoEx(); if (!o || typeof o !== 'object' || Array.isArray(o)) return d;
  d.nome = fdStr(o.nome, 80); d.modelo = fdEn(o.modelo, Object.keys(FD_MODELOS), 'completa');
  d.pn = fdInt(o.pn, 1, 20, 10); d.pdom = fdInt(o.pdom, 0, 5, 3); d.pbar = fdInt(o.pbar, 0, 5, 3); d.pres = !!o.pres; d.ptd = fdInt(o.ptd, 0, 4, 0); d.ptb = fdInt(o.ptb, 0, 4, 0); d.pmc = !!o.pmc; d.ptam = fdInt(o.ptam, -20, 40, 0); d.inv = !!o.inv;
  const ef = (Array.isArray(o.efeitos) ? o.efeitos : []).slice(0, 6).map(e => {
    e = e && typeof e === 'object' ? e : {}; const at = (Array.isArray(e.atrs) ? e.atrs : []).slice(0, 2).map(a => fdEn(a, FD_FIS.map(x => x[0]), 'FOR'));
    return { k: fdEn(e.k, Object.keys(FD_EF), 'tec_dano'), forte: fdInt(e.forte, 0, 4, 0), atrs: at.length === 2 ? at : ['FOR', 'DES'], rdTipos: fdStr(e.rdTipos, 200), tipoDano: fdStr(e.tipoDano, 40),
      conds: (Array.isArray(e.conds) ? e.conds : []).slice(0, 12).map(c => { const g = fdEn(c && c.g, ['fraca', 'media', 'forte'], 'fraca'); return { g, n: fdEn(c && c.n, ffCondNomes(g), FF_CONDS[g][0]) }; }), txt: fdStr(e.txt, 1000) };
  });
  d.efeitos = ef;
  const g = o.ag && typeof o.ag === 'object' ? o.ag : {}; d.ag = { on: !!g.on, tipo: fdEn(g.tipo, FD_AG.map(x => x[0]), 'feiticos'), alvo: fdStr(g.alvo, 200), letal: g.letal === undefined ? true : !!g.letal, cond: fdStr(g.cond, 40), txt: fdStr(g.txt, 1000) };
  const r = o.rit && typeof o.rit === 'object' ? o.rit : {}; FD_RIT.forEach(([k]) => { d.rit[k] = fdEn(r[k], ['', ...FF_MEL.map(m => m[0])], ''); });
  d.desc = fdStr(o.desc, 4000);
  return d;
}
function fdNormLm(o) {
  const d = fdNovoLm(); if (!o || typeof o !== 'object') return d;
  d.nome = fdStr(o.nome, 80); d.tipo = fdEn(o.tipo, FD_LM_TIPOS.map(t => t[0]), 'dano'); d.alvo = fdEn(o.alvo, ['unico', 'area'], 'unico'); d.res = fdEn(o.res, ['tr', 'ataque'], 'tr');
  d.espSub = fdEn(o.espSub, FF_SUBS.map(x => x[0]), 'golpeador'); d.auxEf = fdEn(o.auxEf, Object.keys(FF_AUX), 'defesa'); d.auxDur = fdEn(o.auxDur, Object.keys(FF_DUR), 'imediata');
  d.bt = fdInt(o.bt, 2, 6, 2); d.soN4 = !!o.soN4; d.manual = !!o.manual; return d;
}
function fdNormCf(o) {
  const d = fdNovoCf(); if (!o || typeof o !== 'object') return d;
  d.sit = fdEn(o.sit, ['reacao', 'ativa'], 'reacao'); d.preso = !!o.preso;
  ['a', 'b'].forEach(k => { const x = o[k] && typeof o[k] === 'object' ? o[k] : {}; d[k] = { ficha: safeId(x.ficha), nome: fdStr(x.nome, 60) || k.toUpperCase(), modelo: fdEn(x.modelo, Object.keys(FD_MODELOS), 'completa'), dom: fdInt(x.dom, 0, 5, 3), n: fdInt(x.n, 1, 20, 10), treino: fdInt(x.treino, 0, 2, 0), outros: fdInt(x.outros, -20, 20, 0) }; });
  d.dA = fdInt(o.dA, 1, 10, ''); d.dB = fdInt(o.dB, 1, 10, ''); d.pvA = fdInt(o.pvA, 0, 99999, ''); return d;
}
function fdNorm(o) { o = o && typeof o === 'object' ? o : {}; return { ex: fdNormEx(o.ex), lm: fdNormLm(o.lm), cf: fdNormCf(o.cf) }; }

/* ---------- contexto da ficha ---------- */
function fdFicha(id) { const c = ent(id === undefined ? FD.ficha : id); return c && c.kind === 'char' ? c : null; }
function fdCtx(c) {
  if (!c) return null; let k; try { k = calcChar(c); } catch (e) { return null; }
  const n = k.n || 1, ap = k.aptEf || c.apt || {}, per = (k.perEf || c.pericias || {})['Feitiçaria'] || {}, tre = c.treinos || {};
  const esp = (c.niveis || []).filter(x => x === 'tecnica').length, puro = esp > 0 && esp === (c.niveis || []).length;
  /* acesso a níveis de Feitiço: p.199; Especialista em Técnica puro adianta a evolução (p.78) */
  const maxNv = puro && n >= 4 ? (n >= 15 ? 5 : n >= 11 ? 4 : n >= 7 ? 3 : 2) : (n >= 17 ? 5 : n >= 13 ? 4 : n >= 9 ? 3 : n >= 5 ? 2 : 1);
  const A = [...(c.aptidoes || [])], H = [...(c.habs || [])], T = [...(c.talentos || [])];
  const td = +tre.dominios || 0;
  return { c, k, nome: c.nome || 'Sem nome', n, bt: k.bt, dom: +ap.DOM || 0, bar: +ap.BAR || 0, au: +ap.AU || 0, cl: +ap.CL || 0, er: +ap.ER || 0, maxNv, esp, puro, multi: esp > 0 && !puro,
    feitT: +per.t || 0, td, tb: +tre.barreiras || 0, desl: k.desl && k.desl.total, mod: k.M ? k.M[c.attrTec] : 0, semTec: c.origem === 'semtecnica' || c.origem === 'restringido',
    tm: fdTem(A, 'Técnica Máxima'), libExp: fdTem(H, 'Liberações Expandidas'), manual: fdTem(T, 'Manual de Técnica'), maestral: fdTem(H, 'Expansão Maestral'),
    barreira: fdTem(A, 'Técnicas de Barreira'), pres: fdTem(A, 'Paredes Resistentes'), incomp: fdTem(A, 'Expansão de Domínio Incompleta'), comp: fdTem(A, 'Expansão de Domínio Completa'),
    agApt: fdTem(A, 'Acerto Garantido'), sb: fdTem(A, 'Expansão de Domínio Sem Barreiras'), mc: fdTem(A, 'Modificação Completa') || td >= 4, inato: (c.aspectos || {}).dominio || '' };
}

/* ---------- motor da Expansão de Domínio ---------- */
function fdValores(k, lv, forte) { const D = FD_EF[k]; return D.c.map(([nm, L]) => { const b = L[lv - 1]; return [nm, b + forte * Math.floor(b / 2), b]; }); }
function fdEfTxt(e, lv, V) {
  const v = Object.fromEntries(V.map(x => [x[0], x[1]])), D = FD_EF[e.k];
  if (e.k === 'tec_dano') return `+${v.dados} ${v.dados === 1 ? 'dado' : 'dados'} e +${v.fixo} de dano fixo em todos os Feitiços que você usar dentro da expansão`;
  if (e.k === 'tec_cd') return `+${v.cd} na CD para resistir aos seus Feitiços dentro da expansão`;
  if (e.k === 'tec_negrd' || e.k === 'corp_negrd') return `${e.k === 'tec_negrd' ? 'Seus Feitiços' : 'Seus golpes'} ignoram ${v.rd} de RD dentro da expansão${lv >= 4 ? '; inimigos resistentes perdem a resistência' : ''}`;
  if (e.k === 'corp_dano') return `+${v.niveis} níveis de dano e +${v.fixo} de dano fixo em ataques armados e desarmados dentro da expansão`;
  if (e.k === 'corp_atr') return `+${v.atr} em ${e.atrs.map(a => (FD_FIS.find(x => x[0] === a) || ['', a])[1]).join(' e ')} (até o limite de 30)`;
  if (e.k === 'corp_rd') return `+${v.rd} de RD contra ${D.tipos[lv - 1]} tipos de dano${e.rdTipos.trim() ? ': ' + e.rdTipos.trim() : ''}`;
  if (e.k === 'corp_def') return `+${v.def} de Defesa enquanto a expansão durar`;
  if (e.k === 'amb_dano') return `${v.dados > 0 ? v.dados + 'd' + D.faces[lv - 1] + ' + ' : ''}${v.fixo} de dano${e.tipoDano.trim() ? ' ' + e.tipoDano.trim() : ''} imbuído na área`;
  if (e.k === 'amb_cond') return `Criatura hostil faz um TR no começo de todo turno; na falha, recebe uma condição por 1 rodada (${v.dados} dados para distribuir)`;
  if (e.k === 'amb_lento') return `Criaturas hostis perdem ${fdM(v.m)} de movimento; em 0, não conseguem se mover`;
  return e.txt.trim() || 'Descreva o efeito especial com o Narrador';
}
function fdCalc(s0, cx) {
  const s = fdNormEx(s0); cx = cx || null;
  const R = { s, modelo: s.modelo, custo: 0, area: null, areaTxt: '', dur: null, durTxt: '', exa: 0, efs: [], slots: 0, usados: 0, avisos: [], livres: [], linhas: [], pre: [], abrir: [], domo: null, parede: null, contArea: null, contDano: null, conf: 0, ag: null, expr: '', media: null, lv: 0 };
  const lin = (t, p) => R.linhas.push([t, p || '']), av = (t, p) => R.avisos.push([t, p || '']), livre = (t, p) => R.livres.push([t, p || '']), pre = (t, ok, p) => R.pre.push([t, ok, p || '']);
  const M = FD_MODELOS[s.modelo];
  /* o personagem: da ficha ligada ou dos campos manuais */
  const P = cx ? { n: cx.n, dom: cx.dom, bar: cx.bar, bt: cx.bt, pres: cx.pres, td: cx.td, tb: cx.tb, mc: cx.mc } : { n: s.pn, dom: s.pdom, bar: s.pbar, bt: fdBT(s.pn), pres: s.pres, td: s.ptd, tb: s.ptb, mc: s.pmc || s.ptd >= 4 };
  R.P = P;
  const comAG = s.modelo === 'semBarreiras' || (s.modelo === 'completa' && s.ag.on);
  /* pré-requisitos (p.183-184) */
  const req = (nome, cond, p, tem) => { pre(nome, tem === undefined ? cond : cx ? cond && tem : null, p); if (cx && !(cond && (tem == null || tem))) av(`Pré-requisito: ${nome}`, p); };
  req(`Nível de Aptidão em Domínio ${s.modelo === 'incompleta' ? 1 : s.modelo === 'completa' ? (comAG ? 4 : 3) : 5}`, P.dom >= (s.modelo === 'incompleta' ? 1 : s.modelo === 'completa' ? (comAG ? 4 : 3) : 5), s.modelo === 'incompleta' ? 183 : comAG ? 184 : 183);
  req(`Nível ${s.modelo === 'incompleta' ? 8 : s.modelo === 'completa' ? (comAG ? 14 : 10) : 20}`, P.n >= (s.modelo === 'incompleta' ? 8 : s.modelo === 'completa' ? (comAG ? 14 : 10) : 20), s.modelo === 'incompleta' ? 183 : comAG ? 184 : 183);
  if (s.modelo !== 'incompleta') { req(`Nível de Aptidão em Barreira ${s.modelo === 'completa' ? (comAG ? 4 : 3) : 5}`, P.bar >= (s.modelo === 'completa' ? (comAG ? 4 : 3) : 5), comAG ? 184 : 183); req('Aptidão Técnicas de Barreira', true, 183, cx ? cx.barreira : null); req('Aptidão Expansão de Domínio Incompleta', true, 183, cx ? cx.incomp : null); }
  req(`Aptidão Expansão de Domínio ${M.n}`, true, M.pg, cx ? (s.modelo === 'incompleta' ? cx.incomp : s.modelo === 'completa' ? cx.comp : cx.sb) : null);
  if (comAG) { req('Aptidão Acerto Garantido (Expansão Completa)', true, 184, cx ? cx.agApt && cx.comp : null); req(s.modelo === 'semBarreiras' ? 'Mestre em Feitiçaria' : 'Treinamento em Feitiçaria', true, 184, cx ? cx.feitT >= (s.modelo === 'semBarreiras' ? 2 : 1) : null); }
  if (cx && cx.semTec) av('Esta ficha não tem técnica amaldiçoada: a expansão imbui a técnica nas barreiras (p.184, p.239)', 239);
  /* custo, duração e exaustão (p.183-184, 187) */
  R.custo = M.pe + (s.modelo === 'completa' && s.ag.on ? 5 : 0);
  lin(`Custo da Expansão ${M.n}: ${M.pe} PE`, M.pg); if (s.modelo === 'completa' && s.ag.on) lin('Acerto Garantido na Completa: +5 PE', 184);
  if (s.modelo === 'semBarreiras') lin('Sem Barreiras: mesmos efeitos e custo de uma Completa com Acerto Garantido (25 PE)', 184);
  if (M.dur != null) { R.dur = M.dur + P.dom; R.durTxt = `${R.dur} rodadas`; lin(`Duração: ${M.dur} + Nível de Aptidão em Domínio (${P.dom}) = ${R.dur} rodadas`, M.pg); }
  else { R.durTxt = 'decisão do Narrador'; livre('Duração da Sem Barreiras: o livro dá os mesmos efeitos e custo da Completa com Acerto Garantido, mas não fixa a duração', 184); }
  R.exa = s.modelo === 'completa' && s.ag.on ? 4 : M.exa;
  lin(`Exaustão de Técnica ao encerrar: técnica inutilizável por ${R.exa} ${R.exa === 1 ? 'rodada' : 'rodadas'}`, 187);
  lin('Abrir: Ação Comum, duas mãos livres e capacidade de fala', 239);
  /* área (p.183, 341, 67 do Guia do Mestre via Treino de Domínios) */
  let base = null;
  if (s.modelo === 'incompleta') { base = 4.5 * P.bt; lin(`Área da Incompleta: 4,5 m × bônus de treinamento (${P.bt}) = ${fdM(base)}, adaptando-se ao ambiente`, 183); }
  else if (s.modelo === 'completa') { base = 9; lin('Área da Completa: esfera de 9 m', 183); }
  if (base != null && P.td >= 2) { base += 3; lin('Treino de Domínios (2ª etapa): área +3 m', 341); }
  if (base != null) {
    let a = base;
    if (s.ptam) {
      if (!P.mc) av('Mudar o tamanho da expansão exige Modificação Completa (Treino de Domínios completo)', 341);
      a = base + 1.5 * s.ptam; lin(`Modificação Completa: ${s.ptam > 0 ? 'expandida' : 'encolhida'} em ${fdM(1.5 * Math.abs(s.ptam))}`, 341);
      const comum = s.modelo === 'completa' ? 9 : 4.5 * P.bt;
      if (a < 3) av('A expansão não pode ser encolhida para menos de 3 m', 341);
      if (a > 3 * comum) av(`A expansão não pode passar do triplo do tamanho comum (${fdM(3 * comum)})`, 341);
    }
    R.area = a; R.areaTxt = s.modelo === 'completa' ? `esfera de ${fdM(a)}` : `${fdM(a)} ao redor`;
    R.contArea = base / 2; lin(`Contestação: área igual à metade do padrão da expansão (${fdM(R.contArea)})`, 186);
  } else {
    R.areaTxt = 'sem barreira; alcance do Acerto Garantido superior (sem número no livro)';
    livre('Alcance da Sem Barreiras: o livro diz só "alcance superior para o acerto garantido", que pode superar as barreiras de outras expansões; o número é decisão do Narrador', 184);
    if (P.mc) lin('Modificação Completa: a Sem Barreiras pode dobrar a área afetada, sem custo adicional', 67);
    if (s.ptam) av('A Sem Barreiras não usa a Mudança de Tamanho em metros (com Modificação Completa, ela dobra a área)', 67);
  }
  /* barreira: PV do domo (p.187, 188, 339) */
  if (s.modelo === 'completa') {
    let pw = P.pres ? 10 + P.bar * P.n : 5 + P.bar * Math.floor(P.n / 2);
    lin(P.pres ? `Parede (Paredes Resistentes): 10 + Barreira ${P.bar} × nível ${P.n} = ${pw} PV` : `Parede: 5 + Barreira ${P.bar} × metade do nível (${Math.floor(P.n / 2)}) = ${pw} PV`, 188);
    if (!P.pres) lin('Divisão arredondada para baixo', 365);
    if (!P.pres) livre(`Parede: o texto "5 + seu nível de aptidão em Barreiras multiplicado por metade do seu nível" também admite (5 + Barreira) × metade do nível, que daria ${(5 + P.bar) * Math.floor(P.n / 2)} PV. O site usa 5 + (Barreira × metade do nível); a leitura é decisão do Narrador`, 188);
    const tb = (P.tb >= 1 ? 10 : 0) + (P.tb >= 3 ? 10 : 0); if (tb) { pw += tb; lin(`Treino de Barreiras: paredes +${tb} PV`, 339); }
    R.parede = pw; let domo = 12 * pw; lin(`Domo: o dobro do total de seis paredes = 12 × ${pw} = ${domo} PV`, 187);
    if (s.ptam) { domo -= 20 * s.ptam; lin(`Mudança de Tamanho: ${s.ptam > 0 ? '−' : '+'}${20 * Math.abs(s.ptam)} PV na resistência interna e externa`, 341); }
    R.domo = domo;
    lin(s.inv ? 'Inversão de Resistência: o lado externo fica com a resistência do interno' : 'Atacado pelo interior, o domo é resistente a todos os tipos de dano (resistência que não pode ser ignorada)', s.inv ? 341 : 187);
    if (s.inv && !P.mc) av('Inversão de Resistência exige Modificação Completa', 341);
    lin('Por dentro, a barreira só sofre dano de Feitiços de Nível 3 ou maior (em área de Nível 3+ ou Destrutivos); Energia Reversa sempre causa dano', '187, 239');
    R.contDano = null;
  } else if (s.modelo === 'incompleta') { lin('A Incompleta não fecha uma barreira: não há domo para atacar', 183); if (s.inv) av('Inversão de Resistência só faz sentido numa expansão com barreira', 341); }
  else if (s.inv) av('A Sem Barreiras não levanta barreiras', 184);
  /* efeitos (p.239-244) */
  const lv0 = clamp(P.dom, 0, 5), lv = s.modelo === 'incompleta' ? Math.min(lv0, 3) : lv0; R.lv = lv;
  if (lv0 < 1) av('Sem Nível de Aptidão em Domínio não há expansão', 183);
  if (s.modelo === 'incompleta' && lv0 > 3) lin('Incompleta: os efeitos param nos valores do Nível de Aptidão 3', 240);
  R.slots = (lv0 >= 5 ? 3 : lv0 >= 3 ? 2 : lv0 >= 1 ? 1 : 0) + (P.td >= 4 ? 1 : 0);
  lin(`Efeitos permitidos: ${lv0 >= 5 ? 3 : lv0 >= 3 ? 2 : lv0 >= 1 ? 1 : 0} pelo Nível de Aptidão em Domínio ${lv0}`, 239); if (P.td >= 4) lin('Treino de Domínios (4ª etapa): +1 efeito', 341);
  const vistos = {};
  s.efeitos.forEach((e, j) => {
    const D = FD_EF[e.k]; R.usados += 1 + e.forte;
    const chave = e.k === 'especial' ? 'especial:' + ffNorm(e.txt) : e.k; if (vistos[chave]) av(`${D.n} (${D.cat}) repetido: efeitos do mesmo tipo precisam ser diferentes`, 240); vistos[chave] = true;
    if (!lv) { R.efs.push({ k: e.k, n: D.n, cat: D.cat, pg: D.pg, txt: '—' }); return; }
    const V = fdValores(e.k, lv, e.forte), txt = fdEfTxt(e, lv, V);
    lin(`${D.cat} · ${D.n} (Aptidão ${lv}): ${txt}`, D.pg);
    if (e.forte) { if (!V.length) av('O Efeito Especial não tem número para fortalecer: combine com o Narrador', 240); else lin(`Fortalecido ${e.forte}×: +metade do efeito (${V.map(x => `${x[0]} +${x[1] - x[2]}`).join(', ')}), arredondado para baixo; cada fortalecimento ocupa a vaga de um efeito novo`, 240); }
    const o = { k: e.k, n: D.n, cat: D.cat, pg: D.pg, txt, forte: e.forte, vals: Object.fromEntries(V.map(x => [x[0], x[1]])) };
    if (e.k === 'corp_atr' && e.atrs[0] === e.atrs[1]) av('Aumento de Atributo: escolha dois atributos físicos distintos', 242);
    if (e.k === 'corp_rd') { const t = e.rdTipos.split(/[,;]/).map(x => x.trim()).filter(Boolean); if (t.length > D.tipos[lv - 1]) av(`Redução de Dano: no máximo ${D.tipos[lv - 1]} tipos de dano no Nível de Aptidão ${lv}`, 242); if (!t.length) lin(`Redução de Dano: o Jogador escolhe ${D.tipos[lv - 1]} tipos de dano na criação`, 242); }
    if (e.k === 'amb_dano') { const d = V[0][1], f = D.faces[lv - 1]; o.expr = (d > 0 ? `${d}d${f}+` : '') + V[1][1]; o.media = d * (f + 1) / 2 + V[1][1]; if (!e.tipoDano.trim()) av('Dano ambiental: escolha o tipo de dano', 242); livre('Dano ambiental: o livro não diz em que momento ele é causado nem se há TR; decisão do Narrador', 242); if (!R.expr) { R.expr = o.expr; R.media = o.media; } }
    if (e.k === 'amb_cond') {
      const orc = V[0][1], gm = D.gmax[lv - 1]; let gasto = 0;
      e.conds.forEach(c => { const gi = FF_GRUPOS.findIndex(g => g[0] === c.g); gasto += FF_GRUPOS[gi][2]; if (gi + 1 > gm) av(`${c.n}: no Nível de Aptidão ${lv} o domínio causa só condições ${gm === 1 ? 'fracas' : 'fracas ou médias'}`, 243); });
      o.conds = e.conds.map(c => `${c.n} (${(FF_GRUPOS.find(g => g[0] === c.g) || ['', ''])[1].toLowerCase()})`); o.orc = orc; o.gasto = gasto;
      lin(`Condições: custo em dados pela Gerência de Dano por Condições (fraca 1, média 3, forte 5); ${gasto} de ${orc} dados`, 208);
      if (gasto > orc) av(`As condições custam ${gasto} dados, mas o domínio tem ${orc} para distribuir`, 243);
      if (!e.conds.length) av('Escolha ao menos uma condição para o efeito ambiental', 243);
    }
    if (e.k === 'especial') { if (!e.txt.trim()) av('Descreva o Efeito Especial (feito entre o Jogador e o Narrador)', 244); lin('Efeito Especial: valem as regras de Feitiços Inviáveis, com as ressalvas da p.244 (PE só por acontecimento específico; auxiliar sustentada ou transformação sem custo de sustentação)', 238); livre('Efeito Especial: o efeito e o equilíbrio dele são decididos entre o Jogador e o Narrador', 244); }
    R.efs.push(o);
  });
  if (vistos.amb_cond && s.efeitos.filter(e => e.k === 'amb_cond').length > 1) { /* já avisado como repetido */ }
  if (!s.efeitos.length) av('A expansão precisa de pelo menos um efeito', 239);
  if (R.usados > R.slots) av(`Efeitos acima do limite: ${R.usados} vagas usadas (efeitos + fortalecimentos), o limite é ${R.slots}`, 239);
  /* Acerto Garantido (p.184, 245) */
  if (s.modelo === 'incompleta' && s.ag.on) av('O Acerto Garantido é adicionado na Expansão Completa (a Incompleta não fecha barreira)', 184);
  if (comAG) {
    const g = s.ag, naoLetal = g.tipo === 'info' || g.tipo === 'voto' || (g.tipo === 'outro' && !g.letal);
    R.ag = { tipo: (FD_AG.find(x => x[0] === g.tipo) || ['', ''])[1], naoLetal, alvo: g.alvo, txt: g.txt, cond: g.cond };
    lin('Acerto Garantido: não conta para o limite de efeitos', 239);
    lin('Acerto Garantido: um efeito só, definido antes; aplica no início de todo turno contra os alvos legíveis, uma vez por rodada para cada personagem; ataques sempre acertam (no alcance) e TRs sempre falham, salvo efeito que aumente o sucesso', 245);
    if (g.tipo === 'feiticos' && !g.alvo.trim()) av('Acerto Garantido com Feitiços: escolha o grupo (por exemplo "apenas Feitiços nível 5")', 245);
    if (g.tipo === 'condicao') { if (!g.cond) av('Escolha a condição garantida', 245); if (ffNorm(g.cond) === 'desmembramento') av('Desmembramento não pode ser uma condição garantida', 245); lin('Condição garantida dura 1 rodada; depois de 2 rodadas no total com condição do Grupo de Incapacitação, o alvo recupera uma ação e metade do movimento por rodada', 245); }
    if (naoLetal) lin('Acerto Garantido não letal: a expansão recebe a Abertura de 0,2 Segundos (teste de Feitiçaria contra a Atenção de todos; no sucesso, ninguém faz reações contra a expansão, nem golpes de oportunidade)', 245);
  }
  /* efeitos ao abrir (p.239) e confronto (p.185, 341) */
  const ap = cx ? [['Aura', cx.au], ['Controle e Leitura', cx.cl], ['Energia Reversa', cx.er]] : null;
  R.abrir.push([ap ? `Aptidões +2 (exceto Barreira e Domínio; só as que já têm nível 1): ${ap.map(([n, v]) => `${n} ${v ? v + ' → ' + (v + 2) : '0 (não aumenta)'}`).join(', ')}` : 'Aptidões +2 (exceto Barreira e Domínio; só as que já têm nível 1), podendo passar do limite', 239]);
  R.abrir.push(['+2 em testes de Confronto de Domínio', 239]);
  R.abrir.push([cx && cx.desl ? `Movimento dobra dentro da expansão (${fdM(cx.desl)} → ${fdM(2 * cx.desl)})` : 'Movimento dobra dentro da expansão', 239]);
  R.abrir.push([`Custo dos seus Feitiços −${P.dom} PE dentro da expansão (igual ao Nível de DOM)`, 239]);
  const rit = FD_RIT.filter(([k]) => s.rit[k]).map(([k, n]) => `${n}: ${(FF_MEL.find(m => m[0] === s.rit[k]) || ['', ''])[1]}`);
  R.abrir.push([`Benefício de ritual em todos os Feitiços${rit.length ? ' — ' + rit.join('; ') : ' (escolha um para Dano, Especiais, Auxiliares e Cura)'}`, '239, 323']);
  R.abrir.push(['Esses benefícios não valem durante um Confronto de Domínio', 239]);
  if (FD_RIT.some(([k]) => !s.rit[k])) lin('Benefício de ritual: um efeito escolhido separadamente para Feitiços de Dano, Especiais, Auxiliares e de Cura', 239);
  R.conf = Math.floor(P.n / 2) + P.dom + (P.td >= 1 ? 1 : 0) + (P.td >= 3 ? 1 : 0);
  lin(`Bônus de confronto: metade do nível (${Math.floor(P.n / 2)}) + Domínio (${P.dom})${P.td >= 1 ? ` + Treino de Domínios (${P.td >= 3 ? 2 : 1})` : ''} = ${sig(R.conf)}`, P.td >= 1 ? '185, 341' : 185);
  if (s.modelo !== 'semBarreiras') { R.contDano = P.dom * (s.modelo === 'incompleta' ? 25 : 50); lin(`Contestando: ${P.dom} × ${s.modelo === 'incompleta' ? 25 : 50} = ${R.contDano} de dano na barreira inimiga no começo de toda rodada`, 186); }
  if (cx && cx.maestral) lin('Expansão Maestral: expande com só uma mão livre; ataques a distância não causam golpes de oportunidade enquanto expande', 88);
  lin('Ao abrir, inimigos no alcance podem usar a Reação para um Golpe de Oportunidade; se acertar e você falhar na concentração, perde a ação (sem Exaustão de Técnica)', 239);
  R.ok = !R.avisos.length;
  return R;
}

/* ---------- simulador do Confronto (p.185-186) ---------- */
function fdLado(x) {
  const c = x.ficha ? fdFicha(x.ficha) : null, cx = c ? fdCtx(c) : null;
  const n = cx ? cx.n : x.n, dom = cx ? cx.dom : x.dom, tr = cx ? (cx.td >= 3 ? 2 : cx.td >= 1 ? 1 : 0) : x.treino;
  return { nome: (cx ? cx.nome : x.nome) || '?', modelo: x.modelo, n, dom, treino: tr, outros: x.outros, bonus: Math.floor(n / 2) + dom + tr + x.outros, cx };
}
function fdConfronto(cf0) {
  const cf = fdNormCf(cf0), A = fdLado(cf.a), B = fdLado(cf.b), P = [], av = [], livre = [];
  const p = (t, g) => P.push([t, g || '']);
  const R = { A, B, passos: P, avisos: av, livres: livre, tipo: '', vencedor: null, teste: false, totA: null, totB: null, bonA: A.bonus, bonB: B.bonus, cont: null, sit: cf.sit };
  const nomeM = m => FD_MODELOS[m].n;
  p(cf.sit === 'reacao' ? `${B.nome} usa a Reação para expandir contra a ativação de ${A.nome}; depois perde a Ação Comum do próximo turno` : `${A.nome} já está com o domínio ativo e ${B.nome} expande dentro dele`, 185);
  const contestar = (porque, g) => {
    R.tipo = 'contestacao'; p(porque, g);
    const area = B.modelo === 'incompleta' ? 4.5 * fdBT(B.n) : B.modelo === 'completa' ? 9 : null, dano = B.modelo === 'semBarreiras' ? null : B.dom * (B.modelo === 'incompleta' ? 25 : 50);
    R.cont = { area: area == null ? null : area / 2, dano };
    if (dano != null) p(`Contestação de ${B.nome}: área de ${area == null ? '—' : fdM(area / 2)} (metade do padrão) onde o Acerto Garantido de ${A.nome} fica desativado; ${B.dom} × ${B.modelo === 'incompleta' ? 25 : 50} = ${dano} de dano na barreira no começo de toda rodada`, 186);
    if (B.modelo === 'semBarreiras') livre.push(['Contestar com a Sem Barreiras: a p.186 só fala de Incompleta e Completa; decisão do Narrador', 186]);
    let pv = cf.pvA === '' ? null : +cf.pvA;
    if (pv == null && A.cx && A.modelo === 'completa') { const r = fdCalc({ ...fdNovoEx(), modelo: 'completa' }, A.cx); pv = r.domo; }
    if (A.modelo !== 'completa') { p(`${A.nome} usa a Expansão ${nomeM(A.modelo)}: não há domo de barreira para a Contestação ferir`, A.modelo === 'incompleta' ? 183 : 184); R.cont.pv = null; }
    else if (pv && dano) { const r1 = Math.ceil(pv * 0.25 / dano), r2 = Math.ceil(pv * 0.5 / dano); R.cont.pv = pv; R.cont.r75 = r1; R.cont.r50 = r2; p(`Domo de ${A.nome} com ${pv} PV: chega a 75% em ${r1} ${r1 === 1 ? 'rodada' : 'rodadas'} (uma pessoa sai ou entra por ali com Ação de Movimento) e a 50% em ${r2} (qualquer um sai ou entra)`, 186); }
    else p('Informe os PV do domo para ver em quantas rodadas a passagem abre (75%: uma pessoa; 50%: qualquer um)', 186);
    p('Contestar exige Concentração e as duas mãos livres; se a concentração quebrar, a Contestação acaba e vem a Exaustão de Técnica', 186);
    return R;
  };
  /* Sem Barreiras × Completa */
  const sb = [A, B].find(x => x.modelo === 'semBarreiras'), co = [A, B].find(x => x.modelo === 'completa');
  if (sb && co && !cf.preso) { R.tipo = 'impossivel'; p(`Uma Expansão Completa só confronta uma Sem Barreiras se o usuário da Sem Barreiras estiver preso dentro da expansão com barreiras`, 185); return R; }
  if (cf.sit === 'reacao') {
    if (B.modelo === 'incompleta') { R.tipo = 'impossivel'; p(`${B.nome} tem Expansão Incompleta: ela não entra em Confronto (perderia sempre) e fica limitada à Contestação, depois que o domínio de ${A.nome} estiver ativo`, 185); return R; }
    if (A.modelo === 'incompleta') { R.tipo = 'vitoria'; R.vencedor = 'b'; p(`${A.nome} usa Expansão Incompleta: num Confronto ela perde sempre, de imediato`, 185); return R; }
    if (A.dom !== B.dom) {
      const alto = A.dom > B.dom ? 'a' : 'b', H = alto === 'a' ? A : B, L = alto === 'a' ? B : A;
      const exc = L.bonus >= H.bonus + 5 && H.dom - L.dom === 1;
      if (exc && alto === 'a') { R.teste = true; p(`${B.nome} tem Domínio ${B.dom}, um a menos que ${A.nome} (${A.dom}), mas bônus de confronto ${sig(B.bonus)} contra ${sig(A.bonus)} (5 ou mais acima): confronta com um teste em vez de perder`, 185); }
      else {
        R.tipo = 'vitoria'; R.vencedor = alto; p(`${H.nome} tem Nível de Aptidão em Domínio maior (${H.dom} contra ${L.dom}): vence o confronto imediatamente`, 185);
        if (exc) livre.push([`${L.nome} tem bônus 5 ou mais acima e Domínio só 1 menor, mas é quem expandiu primeiro: a p.185 dá o teste a "aquele que esteja buscando confrontar". Aplicar a exceção a quem expandiu primeiro é decisão do Narrador`, 185]);
        else if (H.dom - L.dom === 1) p(`Exceção (não se aplica): com diferença de 1 no Domínio, ${L.nome} confrontaria com teste se tivesse bônus 5 ou mais acima (${sig(L.bonus)} contra ${sig(H.bonus)})`, 185);
        return R;
      }
    } else { R.teste = true; p(`Mesmo Nível de Aptidão em Domínio (${A.dom}): teste decisivo`, 185); }
  } else {
    if (B.modelo === 'incompleta') return contestar(`${B.nome} expande uma Incompleta dentro de um domínio ativo: é uma Contestação, não um Confronto`, 186);
    if (A.dom !== B.dom) { const r = contestar(`Níveis de Aptidão em Domínio diferentes (${A.dom} contra ${B.dom}) com o domínio de ${A.nome} já ativo: ${B.nome} inicia uma Contestação em vez de um Confronto`, 185); if (B.dom > A.dom) livre.push([`A p.186 descreve a Contestação de quem tem Domínio menor; com o Domínio de ${B.nome} maior, a p.185 também manda contestar. Confirme com o Narrador`, 186]); return r; }
    if (A.modelo === 'incompleta') livre.push([`${A.nome} usa uma Incompleta ativa: a p.185 diz que a Incompleta perderia sempre um Confronto; como fica contra uma Incompleta já aberta é decisão do Narrador`, 185]);
    R.teste = true; p(`Mesmo Nível de Aptidão em Domínio (${A.dom}): teste de confronto; ${A.nome} já está com a expansão ativa e recebe +2`, 185); R.bonA += 2;
  }
  /* teste decisivo: 1d10 + metade do nível + DOM + outros (sem crítico) */
  p(`Teste: 1d10 + metade do nível + Domínio + outros bônus. ${A.nome} ${sig(R.bonA)}, ${B.nome} ${sig(R.bonB)}. Não há sucesso nem falha crítica`, 185);
  if (cf.dA === '' || cf.dB === '') { R.tipo = 'teste'; p('Role 1d10 para cada lado (ou informe os resultados)', 185); return R; }
  R.totA = cf.dA + R.bonA; R.totB = cf.dB + R.bonB; const d = R.totA - R.totB;
  p(`${A.nome}: ${cf.dA} ${sig(R.bonA)} = ${R.totA} · ${B.nome}: ${cf.dB} ${sig(R.bonB)} = ${R.totB}`, 185);
  if (Math.abs(d) >= 5) { R.tipo = 'vitoria'; R.vencedor = d > 0 ? 'a' : 'b'; p(`${d > 0 ? A.nome : B.nome} supera por ${Math.abs(d)} (5 ou mais): vence, cancela a expansão do oponente e completa a sua`, 185); }
  else { R.tipo = 'estendido'; p(`Diferença de ${Math.abs(d)} (menos de 5): Confronto Estendido`, 185); }
  if (R.tipo === 'estendido') p('Confronto Estendido: os dois domínios se expandem, sem Acerto Garantido nem Efeitos de Expansão; todo dano causado ao usuário (sem RD nem Resistência) também vai ao domínio dele, como dano interior; deixar o usuário inconsciente derruba o domínio; quem vencer no combate tem o Acerto Garantido efetivo na hora', 185);
  if (R.tipo === 'vitoria') p('O perdedor tem a expansão cancelada e recebe a Exaustão de Técnica do seu modelo', 187);
  return R;
}

/* ---------- Liberação Máxima (Técnica Máxima, p.194) ---------- */
function fdLmReceita(l) {
  const s = ffNovo(); s.nome = l.nome; s.tipo = l.tipo; s.nivel = 'TM'; s.tmN5 = l.soN4; s.alvo = l.alvo; s.res = l.alvo === 'area' ? 'tr' : l.res; s.espSub = l.espSub; s.er = true;
  s.efeitos = [{ ef: l.auxEf, nivel: 'TM', dur: l.auxDur, acao: '', umAtaque: false, rod: 2, tipos: 0 }]; s.pasEf = 'durante'; return ffNormaliza(s);
}
function fdLmCalc(l0, cx) {
  const l = fdNormLm(l0), s = fdLmReceita(l);
  const cxF = cx ? { ...(ffCtx(cx.c) || {}), maxNv: cx.maxNv, tm: cx.tm } : null;
  const soN4 = cx ? cx.maxNv === 4 : l.soN4;
  s.tmN5 = soN4; const R = ffCalc(s, cxF);
  const X = { l, s, R, pre: [], linhas: [], avisos: [], livres: [], muda: [] };
  const pre = (t, ok, p) => X.pre.push([t, ok, p]);
  const bt = cx ? cx.bt : l.bt, manual = cx ? cx.manual : l.manual, n5 = cx ? cx.maxNv >= 5 : !l.soN4;
  X.rec = Math.max(0, 6 - Math.floor(bt / 2)); X.recTxt = `6 − metade do BT (${Math.floor(bt / 2)}) = ${X.rec} rodadas`; X.recMan = false;
  X.linhas.push(['O livro chama de Liberação Máxima (p.87, p.230) a habilidade definitiva da técnica; a única com regra própria é a Técnica Máxima', 194]);
  X.linhas.push(['Técnica Máxima: custa 25 PE', 194]);
  X.linhas.push([`Recarga depois de usar: ${X.recTxt}`, 194]); X.linhas.push(['Divisão arredondada para baixo', 365]);
  if (manual) { if (n5) { X.rec = Math.max(0, X.rec - 1); X.recMan = true; X.linhas.push([`Manual de Técnica com acesso ao Nível 5: recarga −1 (${X.rec} rodadas)`, 169]); } else X.linhas.push(['Manual de Técnica só reduz a recarga quando você já acessa Feitiços de Nível 5', 169]); }
  X.linhas.push([soN4 ? 'Acesso só ao Nível 4: a Técnica Máxima usa os valores de Nível 5; ao acessar o Nível 5, passa aos valores próprios' : 'Acesso ao Nível 5: a Técnica Máxima usa os valores próprios de uma', 194]);
  if (cx) {
    pre('Mestre em Feitiçaria', cx.feitT >= 2, 194); pre(`Capacidade de conjurar Feitiços de Nível 4 (a ficha acessa até o Nível ${cx.maxNv})`, cx.maxNv >= 4, cx.puro ? '78, 199' : 199); pre('Aptidão Técnica Máxima', cx.tm, 194);
    if (cx.feitT < 2) X.avisos.push(['Pré-requisito: Mestre em Feitiçaria', 194]);
    if (cx.multi) X.livres.push(['Ficha multiclasse com Especialista em Técnica: Adiantar a Evolução (p.78) não foi aplicada ao acesso a níveis; confirme com o Narrador', 78]);
    let tot = cx.tm ? 1 : 0; const parts = cx.tm ? ['1 pela aptidão Técnica Máxima'] : [];
    if (cx.libExp) { const e = 1 + (cx.n >= 12 ? 1 : 0) + (cx.n >= 16 ? 1 : 0); tot += e; parts.push(`${e} por Liberações Expandidas (+1 ao obter, +1 no nível 12 e +1 no 16)`); }
    const usadas = (cx.c.feiticos || []).filter(f => f && String(f.nivel) === 'Máx').length;
    X.total = tot; X.usadas = usadas; X.linhas.push([`Liberações Máximas desta ficha: ${tot}${parts.length ? ' (' + parts.join('; ') + ')' : ''}; já criadas: ${usadas}`, cx.libExp ? '87, 194' : 194]);
    if (tot && usadas >= tot) X.avisos.push([`A ficha já tem ${usadas} de ${tot} ${tot === 1 ? 'Liberação Máxima' : 'Liberações Máximas'}: salvar cria uma a mais`, cx.libExp ? 87 : 194]);
    if (cx.esp) { const b = 3 * (cx.mod || 0) + 3 * cx.n; X.linhas.push([`Conjuração Aprimorada (Especialista em Técnica): Técnica Máxima de dano soma 3 × modificador (${cx.mod || 0}) + 3 × nível (${cx.n}) = +${b} de dano`, 78]); X.bonusEsp = b; }
  } else { pre('Mestre em Feitiçaria', null, 194); pre('Capacidade de conjurar Feitiços de Nível 4', null, 194); pre('Aptidão Técnica Máxima (ou Liberação Máxima extra de Liberações Expandidas)', null, '87, 194'); }
  if (l.tipo === 'passivo') X.avisos.push(['Passivo não tem linha de Técnica Máxima nas tabelas (p.235-236)', 235]);
  if (l.tipo === 'especial' && l.espSub === 'shikigami') X.livres.push(['Shikigami: a p.230 diz que é impossível fazer Liberação Máxima em Feitiços de Shikigami, mas a mesma página trata da recarga de uma Técnica Máxima de Criação de Shikigami (conta depois de dissipar). Decisão do Narrador', 230]);
  if (l.tipo === 'especial' && l.espSub === 'itens') X.avisos.push(['Criação de Itens não tem linha de Técnica Máxima (p.229)', 229]);
  /* o que muda nos feitiços */
  const mu = (t, p) => X.muda.push([t, p]);
  mu('Custo fixo de 25 PE, fora da tabela de custo por nível', 194);
  mu('Dano: 26d12 (TR), 28d12 (ataque), 22d10 em área; alcance 60 m; área 24 m', '205-206');
  mu('Cura: 24d10 em alvo único, 20d10 em área', 228);
  mu('Auxiliares: coluna Técnica Máxima de cada tabela (ex.: Esquiva Garantida dupla, Sucesso Crítico em TR, crítico garantido nos 3 próximos golpes)', '218-227');
  mu('Condições de Técnica Máxima duram a cena (até o alvo passar na CD)', 209);
  mu('Golpeador: 18d12; o prejuízo por golpe extra cai de −3 para −2', 233);
  mu('Dano na Alma: 16d12', 234);
  mu('Transformação de cena: 5 acúmulos de exaustão no fim do combate', 231);
  mu('Shikigami: Grau Especial com +2 ações ou características; PE máximo −12 (a TM conta como "Nível 6" só aqui); recarga conta depois de dissipar', 230);
  mu('Fórmulas que usam o "nível do feitiço" (Ação Completa, Bônus, Vampírico…) não têm número para a Técnica Máxima: decisão do Narrador (a Forja avisa)', 230);
  if (l.tipo === 'dano' || (l.tipo === 'especial' && (l.espSub === 'golpeador' || l.espSub === 'alma'))) {
    const n5 = ffCalc({ ...s, nivel: 5, tmN5: false }, null), tm = ffCalc({ ...s, tmN5: false }, null);
    X.comp = { n5: n5.expr, tm: tm.expr, n5m: n5.media, tmm: tm.media, n5a: n5.alcTxt, tma: tm.alcTxt, n5r: n5.areaTxt, tmr: tm.areaTxt };
  }
  X.ok = !X.avisos.length && !R.avisos.length;
  return X;
}

/* ---------- formato da ficha ---------- */
function fdParaFicha(s, R) {
  const M = FD_MODELOS[s.modelo];
  const L = [`Expansão de Domínio ${M.n} · ${R.custo} PE · Ação Comum, duas mãos livres e fala`, `Área: ${R.areaTxt} · duração: ${R.durTxt} · Exaustão de Técnica: ${R.exa} ${R.exa === 1 ? 'rodada' : 'rodadas'}`];
  if (R.domo != null) L.push(`Domo: ${R.domo} PV (parede ${R.parede} PV × 12)${s.inv ? ', resistência invertida' : ''}`);
  R.efs.forEach(e => L.push(`${e.cat} · ${e.n}${e.forte ? ' (fortalecido)' : ''}: ${e.txt}${e.conds && e.conds.length ? ' — ' + e.conds.join(', ') : ''}`));
  if (R.ag) L.push(`Acerto Garantido (${R.ag.tipo}${R.ag.alvo ? ': ' + R.ag.alvo : ''}${R.ag.cond ? ': ' + R.ag.cond : ''})${R.ag.txt ? ' — ' + R.ag.txt : ''}${R.ag.naoLetal ? '. Abertura de 0,2 Segundos' : ''}`);
  R.abrir.forEach(a => L.push('Ao abrir: ' + a[0]));
  L.push(`Confronto: 1d10 ${sig(R.conf)}`); if (R.contDano) L.push(`Contestação: área ${R.contArea != null ? fdM(R.contArea) : '—'}, ${R.contDano} de dano por rodada na barreira`);
  const desc = (s.desc.trim() ? s.desc.trim() + '\n\n' : '') + L.join('\n') + '\n(Forja de Domínio · LR v2.5.2)';
  const amb = s.efeitos.find(e => e.k === 'amb_dano');
  return { nome: s.nome.trim() || 'Expansão sem nome', nivel: 'Dom', pe: R.custo, acao: 'Comum', alcance: R.areaTxt, dano: R.expr && rollExpr(R.expr) ? R.expr : '', tipo: amb && amb.tipoDano.trim() ? amb.tipoDano.trim() : 'Expansão ' + M.n, tr: '', desc: desc.slice(0, 6000), dominio: JSON.parse(JSON.stringify(s)) };
}

/* ---------- estado: rascunho e rota ---------- */
function fdRascunhoLe() { try { const o = JSON.parse(localStorage.getItem(FD_RASC) || 'null'); if (o && o.s) return o; } catch (e) { fmLog('forja-dominio.js:375', e); } return null; }
function fdRascunho() { clearTimeout(FD.t); FD.t = setTimeout(() => { try { localStorage.setItem(FD_RASC, JSON.stringify({ s: FD.s, ficha: FD.ficha, idx: FD.idx, aba: FD.aba, t: Date.now() })); } catch (e) { fmLog('forja-dominio.js:376', e); } const st = $('#fd-rasc'); if (st) st.textContent = 'Rascunho salvo neste navegador.'; }, 250); }
function fdRota() {
  const p = S.route.split('-'), aba = FD_ABAS.some(a => a[0] === p[1]) ? p[1] : 'expansao', id = p.slice(2).join('-');
  if (!FD.s) { const r = fdRascunhoLe(); FD.s = fdNorm(r && r.s); FD.ficha = r && r.ficha && fdFicha(r.ficha) ? r.ficha : ''; FD.idx = r && typeof r.idx === 'number' ? r.idx : -1; }
  FD.aba = aba;
  if (id && id !== FD.ficha && fdFicha(id)) { FD.ficha = id; FD.idx = -1; }
  if (FD.idx >= 0) { const c = fdFicha(); if (!c || !c.feiticos || !c.feiticos[FD.idx] || !c.feiticos[FD.idx].dominio) FD.idx = -1; }
}
function fdEditando() { const c = fdFicha(); return c && FD.idx >= 0 && c.feiticos[FD.idx] ? c.feiticos[FD.idx] : null; }
const fdAbasHtml = (atual, fid) => `<nav class="fd-abas" aria-label="Forjas da técnica"><a href="#feiticos-forja${fid ? '-' + esc(fid) : ''}"${atual === 'feiticos' ? ' aria-current="page"' : ''}>Feitiços</a>${FD_ABAS.map(([k, n]) => `<a href="#dominio-${k}${fid ? '-' + esc(fid) : ''}"${atual === k ? ' aria-current="page"' : ''}>${esc(n)}</a>`).join('')}</nav>`;

/* ---------- interface ---------- */
V.dominio = () => { fdRota(); const t = FD_ABAS.find(a => a[0] === FD.aba)[1];
  return `<div class="page ff-page fd-page"><p class="ff-volta">${fdFicha() ? `<a class="btn ghost sm" href="#ficha-${esc(FD.ficha)}">Voltar à ficha</a>` : '<a class="btn ghost sm" href="#grimorio">Voltar ao Grimório</a>'}</p>
  <h1>${esc(t)}</h1>${fdAbasHtml(FD.aba, fdFicha() ? FD.ficha : '')}<p class="lead">${FD.aba === 'liberacao' ? 'Assistente da Técnica Máxima: pré-requisitos, custo, recarga e o que muda nos valores do feitiço.' : FD.aba === 'expansao' ? 'Monte a expansão pelo Guia de Criação de Expansão de Domínio: modelo, efeitos, Acerto Garantido e barreira.' : 'Simule quem vence quando dois domínios se encontram: Confronto, Confronto Estendido ou Contestação.'} Todos os números vêm do Livro de Regras v2.5.2, com a página. <span id="fd-rasc" class="muted" role="status"></span></p>
  <div class="ff-grade"><form id="fd-form" class="ff-form" novalidate aria-label="${esc(t)}: dados"></form><aside class="ff-res" id="fd-res" aria-label="${esc(t)}: resultado"></aside></div>
  <div class="ff-mini fd-mini" id="fd-mini"></div>
  ${FD.aba === 'expansao' ? '<section class="ff-bib" id="fd-bib" aria-labelledby="fd-bib-h"></section>' : ''}
  <p class="ff-cred muted">Inspirado no HB Inator · regras: Livro de Regras F&amp;M 2.5.2</p>
  <input type="file" id="fd-imp-f" accept=".json,application/json" data-file="fdimp" hidden tabindex="-1" aria-hidden="true"></div>`; };
AFTER.dominio = () => { fdPinta(); fdPintaBib();
  const r = $('#fd-res'), mi = $('#fd-mini'); if (r && mi && window.IntersectionObserver) { if (FD.io) FD.io.disconnect(); FD.io = new IntersectionObserver(es => es.forEach(e => mi.classList.toggle('ff-mini-off', e.isIntersecting))); FD.io.observe(r); } };

function fdCampo(rot, ctrl, o = {}) { return `<div class="fld ff-f${o.cls ? ' ' + o.cls : ''}"><label for="${o.id}">${esc(rot)}${o.pg ? ' ' + fdPg(o.pg) : ''}</label>${ctrl}${o.dica ? `<span class="ff-dica" id="${o.id}-d">${o.dica}</span>` : ''}</div>`; }
function fdSelect(id, path, v, opts, o = {}) { return fdCampo(o.rot, `<select id="${id}" data-fd="${path}"${o.t ? ` data-fd-t="${o.t}"` : ''}${o.dica ? ` aria-describedby="${id}-d"` : ''}${o.dis ? ' disabled' : ''}>${fdSel(v, opts)}</select>`, { id, dica: o.dica, cls: o.cls, pg: o.pg }); }
function fdNumero(id, path, v, o = {}) { return fdCampo(o.rot, `<input id="${id}" type="number" inputmode="numeric" data-fd="${path}" data-fd-t="${o.vazio ? 'nv' : 'n'}" value="${esc(v)}"${o.min != null ? ` min="${o.min}"` : ''}${o.max != null ? ` max="${o.max}"` : ''}${o.dica ? ` aria-describedby="${id}-d"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>`, { id, dica: o.dica, cls: o.cls, pg: o.pg }); }
function fdTexto(id, path, v, o = {}) { return fdCampo(o.rot, o.area ? `<textarea id="${id}" data-fd="${path}" rows="${o.area}" maxlength="${o.max || 1000}"${o.dica ? ` aria-describedby="${id}-d"` : ''} placeholder="${esc(o.ph || '')}">${esc(v)}</textarea>` : `<input id="${id}" type="text" data-fd="${path}" value="${esc(v)}" maxlength="${o.max || 80}"${o.list ? ` list="${o.list}"` : ''}${o.dica ? ` aria-describedby="${id}-d"` : ''} placeholder="${esc(o.ph || '')}" autocomplete="off">`, { id, dica: o.dica, cls: o.cls, pg: o.pg }); }
function fdCheck(id, path, v, rot, o = {}) { return `<label class="chk ff-chk" for="${id}"><input type="checkbox" id="${id}" data-fd="${path}" data-fd-t="b"${v ? ' checked' : ''}${o.dis ? ' disabled' : ''}> <span>${rot}</span></label>`; }
const fdChars = () => list('char');
function fdLigaHtml(c, cx) {
  const ed = FD.aba === 'expansao' ? fdEditando() : null, L = fdChars();
  return `<fieldset class="ff-set ff-liga fd-liga"><legend>Ficha</legend>${c ? `<p>Ligada a <b>${esc(cx ? cx.nome : c.nome)}</b>${cx ? ` · nível ${cx.n} · BT ${cx.bt} · Domínio ${cx.dom} · Barreira ${cx.bar}${FD.aba === 'liberacao' ? ` · acessa Feitiços até o Nível ${cx.maxNv} ${fdPg(cx.puro ? '78, 199' : 199)}` : ''}` : ''}</p>${cx && cx.inato && FD.aba === 'expansao' ? `<p class="ff-dica">Domínio inato da ficha ${fdPg(16)}: “${esc(String(cx.inato).slice(0, 240))}${String(cx.inato).length > 240 ? '…' : ''}”</p>` : ''}${ed ? `<p class="ff-edit">Editando <b>${esc(ed.nome)}</b> desta ficha. Salvar substitui essa expansão.</p>` : ''}<div class="row wrap"><button type="button" class="btn ghost sm" data-act="fd-desliga">Desligar da ficha</button>${ed ? '<button type="button" class="btn ghost sm" data-act="fd-novo-ed">Criar outra em vez de editar</button>' : ''}</div>`
    : L.length ? fdSelect('fd-ficha', '_ficha', '', [['', 'Nenhuma (valores à mão)'], ...L.map(x => [x.id, x.nome || 'Sem nome'])], { rot: 'Ligar a uma ficha', dica: 'Ligada, a Forja lê o nível, o BT, as aptidões, os treinos e as perícias do personagem e salva direto na ficha.' }) : '<p class="muted">Sem fichas neste navegador: preencha os valores à mão.</p>'}</fieldset>`;
}
function fdPinta() {
  const F = $('#fd-form'); if (!F) return; const foco = document.activeElement && F.contains(document.activeElement) ? document.activeElement.id : '';
  const c = fdFicha(), cx = fdCtx(c);
  F.innerHTML = FD.aba === 'liberacao' ? fdFormLm(c, cx) : FD.aba === 'confronto' ? fdFormCf() : fdFormEx(c, cx);
  if (foco) { const el = document.getElementById(foco); if (el) el.focus({ preventScroll: true }); }
  fdPintaRes();
}
const fdPreHtml = L => L.length ? `<ul class="fd-pre">${L.map(([t, ok, p]) => `<li class="${ok === true ? 'ff-ok' : ok === false ? 'ff-mal' : 'ff-nota'}"><span class="ff-base-i" aria-hidden="true">${ok === true ? fi('confirmar', 'fi-sm') : ok === false ? fi('fechar', 'fi-sm') : '•'}</span><span>${esc(t)}${ok === false ? ' <b class="ff-bad">(falta)</b>' : ok == null ? ' <span class="muted">(confira)</span>' : ''} ${fdPg(p)}</span></li>`).join('')}</ul>` : '';

/* aba Expansão */
function fdFormEx(c, cx) {
  const s = FD.s.ex, R = fdCalc(s, cx); let h = fdLigaHtml(c, cx);
  h += `<fieldset class="ff-set"><legend>A expansão</legend><div class="ff-g2">${fdTexto('fd-nome', 'ex.nome', s.nome, { rot: 'Nome', ph: 'Santuário Malevolente, Vazio Infinito…' })}
    ${fdSelect('fd-modelo', 'ex.modelo', s.modelo, Object.entries(FD_MODELOS).map(([k, m]) => [k, `${m.n} (${m.pe} PE)`]), { rot: 'Modelo', dica: `Incompleta e Completa ${fdPg(183)}; Sem Barreiras ${fdPg(184)}` })}</div>
    <h3 class="fd-h">Pré-requisitos ${cx ? 'da ficha' : '(confira na ficha)'}</h3>${fdPreHtml(R.pre)}</fieldset>`;
  if (!cx) h += `<fieldset class="ff-set"><legend>O personagem</legend><div class="ff-g3">${fdNumero('fd-pn', 'ex.pn', s.pn, { rot: 'Nível do personagem', min: 1, max: 20, dica: `BT ${fdBT(s.pn)} pelo nível ${fdPg(20)}` })}${fdNumero('fd-pdom', 'ex.pdom', s.pdom, { rot: 'Nível de Aptidão em Domínio', min: 0, max: 5 })}${fdNumero('fd-pbar', 'ex.pbar', s.pbar, { rot: 'Nível de Aptidão em Barreira', min: 0, max: 5 })}
    ${fdSelect('fd-ptd', 'ex.ptd', s.ptd, [0, 1, 2, 3, 4].map(n => [n, n ? `${n}ª etapa${n === 4 ? ' (completo)' : ''}` : 'Nenhuma']), { rot: 'Treino de Domínios', t: 'n', pg: 341 })}${fdSelect('fd-ptb', 'ex.ptb', s.ptb, [0, 1, 2, 3, 4].map(n => [n, n ? `${n}ª etapa` : 'Nenhuma']), { rot: 'Treino de Barreiras', t: 'n', pg: 339 })}</div>
    <div class="ff-chks">${fdCheck('fd-pres', 'ex.pres', s.pres, `Tenho Paredes Resistentes ${fdPg(188)}`)}${fdCheck('fd-pmc', 'ex.pmc', s.pmc || s.ptd >= 4, `Tenho Modificação Completa ${fdPg(341)}`, { dis: s.ptd >= 4 })}</div></fieldset>`;
  /* modificação completa */
  if (R.P.mc || s.ptam || s.inv) h += `<fieldset class="ff-set"><legend>Modificação Completa ${fdPg(341)}</legend><div class="ff-g2">${s.modelo !== 'semBarreiras' ? fdNumero('fd-tam', 'ex.ptam', s.ptam, { rot: 'Mudança de Tamanho (passos de 1,5 m; negativo encolhe)', min: -20, max: 40, dica: 'Cada 1,5 m encolhido dá +20 PV ao domo; cada 1,5 m expandido tira 20. Mínimo 3 m, máximo o triplo.' }) : `<p class="ff-dica">A Sem Barreiras pode dobrar a área afetada com a Modificação Completa ${fdPg(67)}.</p>`}${s.modelo === 'completa' ? fdCheck('fd-inv', 'ex.inv', s.inv, 'Inversão de Resistência (troca a resistência interna pela externa)') : ''}</div></fieldset>`;
  /* efeitos */
  const lv = R.lv, opts = Object.entries(FD_EF).map(([k, D]) => [k, `${D.cat} · ${D.n}`]);
  h += `<fieldset class="ff-set"><legend>Efeitos de Expansão ${fdPg('239-244')}</legend><p class="ff-dica">Domínio ${R.P.dom}: ${R.slots} ${R.slots === 1 ? 'vaga' : 'vagas'} (Aptidão 1–2: um efeito; 3–4: dois; 5: três). Em vez de um efeito novo, você pode fortalecer um efeito: +metade dele por vaga. ${s.modelo === 'incompleta' ? 'A Incompleta para nos valores da Aptidão 3.' : ''}</p><ol class="fd-efs">`;
  s.efeitos.forEach((e, j) => {
    const D = FD_EF[e.k], r = R.efs[j] || {};
    h += `<li class="fd-ef"><div class="ff-g3">${fdSelect('fd-ef-' + j, `ex.efeitos.${j}.k`, e.k, opts, { rot: `Efeito ${j + 1}`, pg: D.pg })}${e.k !== 'especial' ? fdNumero('fd-ef-f-' + j, `ex.efeitos.${j}.forte`, e.forte, { rot: 'Fortalecimentos (vagas extras)', min: 0, max: 4 }) : ''}`;
    if (e.k === 'corp_atr') h += e.atrs.map((a, q) => fdSelect(`fd-ef-a${q}-${j}`, `ex.efeitos.${j}.atrs.${q}`, a, FD_FIS, { rot: `Atributo físico ${q + 1}` })).join('');
    if (e.k === 'corp_rd') h += fdTexto('fd-ef-rd-' + j, `ex.efeitos.${j}.rdTipos`, e.rdTipos, { rot: `Tipos de dano (até ${lv ? D.tipos[lv - 1] : '—'}, separados por vírgula)`, max: 200, ph: 'Cortante, Impacto, Perfurante', cls: 'ff-full' });
    if (e.k === 'amb_dano') h += fdTexto('fd-ef-td-' + j, `ex.efeitos.${j}.tipoDano`, e.tipoDano, { rot: 'Tipo de dano', list: 'ff-tipos-dano', max: 40, ph: 'Queimante' });
    if (e.k === 'especial') h += fdTexto('fd-ef-tx-' + j, `ex.efeitos.${j}.txt`, e.txt, { rot: 'Descreva o efeito especial', area: 3, max: 1000, cls: 'ff-full', ph: 'O que muda no combate dentro da expansão' });
    h += `</div>`;
    if (e.k === 'amb_cond') h += `<fieldset class="ff-sub"><legend>Condições ${fdPg(243)}</legend><p class="ff-dica">${r.orc != null ? `${r.gasto} de ${r.orc} dados usados. ` : ''}Fraca custa 1 dado, média 3, forte 5 ${fdPg(208)}. Duram 1 rodada.</p><ul class="ff-conds">${e.conds.map((cd, q) => `<li><div class="ff-g2">${fdSelect(`fd-c-g-${j}-${q}`, `ex.efeitos.${j}.conds.${q}.g`, cd.g, FF_GRUPOS.slice(0, 3).map(g => [g[0], `${g[1]} (${g[2]} ${g[2] > 1 ? 'dados' : 'dado'})`]), { rot: `Condição ${q + 1}: grupo` })}${fdSelect(`fd-c-n-${j}-${q}`, `ex.efeitos.${j}.conds.${q}.n`, cd.n, ffCondNomes(cd.g).map(n => [n, n]), { rot: 'Condição' })}</div><button type="button" class="btn ghost sm" data-act="fd-cond-del" data-j="${j}" data-q="${q}" aria-label="Remover a condição ${q + 1} (${esc(cd.n)})">Remover</button></li>`).join('')}</ul><button type="button" class="btn ghost sm" data-act="fd-cond-add" data-j="${j}">Adicionar condição</button></fieldset>`;
    h += `<p class="fd-ef-v">${esc(r.txt || '')}</p><button type="button" class="btn ghost sm" data-act="fd-ef-del" data-j="${j}" aria-label="Remover efeito ${j + 1} (${esc(D.n)})">Remover efeito</button></li>`;
  });
  h += `</ol><button type="button" class="btn ghost sm" data-act="fd-ef-add">Adicionar efeito</button></fieldset>`;
  /* acerto garantido */
  h += `<fieldset class="ff-set"><legend>Acerto Garantido ${fdPg('184, 245')}</legend>`;
  if (s.modelo === 'incompleta') h += `<p class="ff-dica">O Acerto Garantido entra na Expansão Completa ${fdPg(184)}.</p>${s.ag.on ? fdCheck('fd-ag', 'ex.ag.on', true, 'Acerto Garantido (desmarque: a Incompleta não o recebe)') : ''}`;
  else {
    h += s.modelo === 'semBarreiras' ? `<p class="ff-dica">A Sem Barreiras já tem o Acerto Garantido ${fdPg(184)}.</p>` : fdCheck('fd-ag', 'ex.ag.on', s.ag.on, `Adicionar Acerto Garantido (+5 PE; não conta para o limite) ${fdPg(184)}`);
    if (s.modelo === 'semBarreiras' || s.ag.on) {
      h += `<div class="ff-g2">${fdSelect('fd-ag-t', 'ex.ag.tipo', s.ag.tipo, FD_AG, { rot: 'O que é garantido' })}`;
      if (s.ag.tipo === 'feiticos') h += fdTexto('fd-ag-a', 'ex.ag.alvo', s.ag.alvo, { rot: 'Grupo de Feitiços', max: 200, ph: 'Apenas Feitiços nível 5' });
      if (s.ag.tipo === 'condicao') h += fdSelect('fd-ag-c', 'ex.ag.cond', s.ag.cond, [['', 'Escolha…'], ...[...FF_CONDS.fraca, ...FF_CONDS.media, ...FF_CONDS.forte, ...FF_CONDS.extrema].map(n => [n, n])], { rot: 'Condição garantida', dica: 'Desmembramento não pode.' });
      if (s.ag.tipo === 'outro') h += fdCheck('fd-ag-l', 'ex.ag.letal', s.ag.letal, 'É letal (desmarque para a Abertura de 0,2 Segundos)');
      h += `${fdTexto('fd-ag-x', 'ex.ag.txt', s.ag.txt, { rot: 'Como funciona', area: 2, max: 1000, cls: 'ff-full', ph: 'Os cortes atingem todos na área uma vez por rodada…' })}</div>`;
    }
  }
  h += `</fieldset>`;
  /* benefício de ritual */
  h += `<fieldset class="ff-set"><legend>Benefício de ritual dentro da expansão ${fdPg('239, 323')}</legend><div class="ff-g4">${FD_RIT.map(([k, n]) => fdSelect('fd-rit-' + k, 'ex.rit.' + k, s.rit[k], [['', 'Escolha…'], ...FF_MEL.map(m => [m[0], m[1]])], { rot: n })).join('')}</div></fieldset>`;
  h += `<fieldset class="ff-set"><legend>Descrição</legend>${fdTexto('fd-desc', 'ex.desc', s.desc, { rot: 'Como o domínio aparece na cena', area: 4, max: 4000, ph: 'O domínio inato que se manifesta…' })}</fieldset>`;
  const ed = fdEditando();
  h += `<div class="ff-acts" role="group" aria-label="Salvar e compartilhar"><button type="button" class="btn" data-act="fd-salvar">${ed ? 'Salvar alterações na ficha' : 'Salvar na ficha'}</button><button type="button" class="btn ghost" data-act="fd-modelo">Salvar como modelo</button><button type="button" class="btn ghost" data-act="fd-exp">Exportar arquivo</button><button type="button" class="btn ghost" data-act="fd-imp">Importar JSON</button><button type="button" class="btn ghost" data-act="fd-novo">Começar do zero</button></div>
  <datalist id="ff-tipos-dano">${FF_TIPOS_DANO.map(t => `<option value="${esc(t)}"></option>`).join('')}</datalist>`;
  return h;
}
/* aba Liberação Máxima */
function fdFormLm(c, cx) {
  const l = FD.s.lm, X = fdLmCalc(l, cx); let h = fdLigaHtml(c, cx);
  h += `<fieldset class="ff-set"><legend>Pré-requisitos ${fdPg(194)}</legend>${fdPreHtml(X.pre)}</fieldset>`;
  h += `<fieldset class="ff-set"><legend>A Liberação Máxima</legend><div class="ff-g3">${fdTexto('fd-lm-nome', 'lm.nome', l.nome, { rot: 'Nome', ph: 'Vazio Roxo, Fuga…' })}
    ${fdSelect('fd-lm-tipo', 'lm.tipo', l.tipo, FD_LM_TIPOS, { rot: 'Tipo de feitiço', pg: 201 })}`;
  if (l.tipo === 'dano' || l.tipo === 'curativo') h += fdSelect('fd-lm-alvo', 'lm.alvo', l.alvo, [['unico', 'Alvo único'], ['area', 'Área ou múltiplos alvos']], { rot: 'Alvo' });
  if (l.tipo === 'dano') h += fdSelect('fd-lm-res', 'lm.res', l.alvo === 'area' ? 'tr' : l.res, [['tr', 'Teste de Resistência'], ['ataque', 'Teste de Ataque']], { rot: 'Resolução', dis: l.alvo === 'area', dica: l.alvo === 'area' ? 'Em área é sempre TR.' : '' });
  if (l.tipo === 'especial') h += fdSelect('fd-lm-sub', 'lm.espSub', l.espSub, FF_SUBS, { rot: 'Subtipo' });
  if (l.tipo === 'auxiliar') h += fdSelect('fd-lm-ef', 'lm.auxEf', l.auxEf, Object.entries(FF_AUX).map(([k, a]) => [k, a[0]]), { rot: 'Efeito auxiliar' }) + fdSelect('fd-lm-dur', 'lm.auxDur', l.auxDur, Object.entries(FF_DUR).map(([k, d]) => [k, d[0]]), { rot: 'Duração' });
  h += `</div>`;
  if (!cx) h += `<div class="ff-g3">${fdNumero('fd-lm-bt', 'lm.bt', l.bt, { rot: 'Bônus de treinamento', min: 2, max: 6, pg: 20 })}</div><div class="ff-chks">${fdCheck('fd-lm-n4', 'lm.soN4', l.soN4, `Ainda só acesso Feitiços de Nível 4 (usa os valores do Nível 5) ${fdPg(194)}`)}${fdCheck('fd-lm-man', 'lm.manual', l.manual, `Tenho o talento Manual de Técnica ${fdPg(169)}`)}</div>`;
  h += `<p class="ff-dica">Aqui ficam os valores base. Para trocas de aspecto, condições, dano especial e ritual, continue na Forja de Feitiços: ela já abre como Técnica Máxima.</p></fieldset>`;
  h += `<div class="ff-acts" role="group" aria-label="Salvar"><button type="button" class="btn" data-act="fd-lm-salvar">Salvar na ficha</button><button type="button" class="btn ghost" data-act="fd-lm-forja">Continuar na Forja de Feitiços</button><button type="button" class="btn ghost" data-act="fd-lm-modelo">Salvar como modelo de feitiço</button></div>`;
  return h;
}
/* aba Confronto */
function fdFormCf() {
  const cf = FD.s.cf, L = fdChars(); let h = `<fieldset class="ff-set"><legend>Situação ${fdPg('185-186')}</legend><div class="ff-g2">${fdSelect('fd-cf-sit', 'cf.sit', cf.sit, [['reacao', 'B reage à ativação do domínio de A (Reação)'], ['ativa', 'A já está com o domínio ativo; B expande dentro']], { rot: 'Quando acontece' })}</div>
    ${cf.a.modelo === 'semBarreiras' || cf.b.modelo === 'semBarreiras' ? fdCheck('fd-cf-preso', 'cf.preso', cf.preso, `O usuário da Sem Barreiras está preso dentro da expansão com barreiras ${fdPg(185)}`) : ''}</fieldset>`;
  ['a', 'b'].forEach(k => {
    const x = cf[k], c = x.ficha ? fdFicha(x.ficha) : null, cx = fdCtx(c), Lx = fdLado(x);
    h += `<fieldset class="ff-set fd-lado"><legend>${k === 'a' ? 'A: quem expandiu primeiro' : 'B: quem confronta'}</legend><div class="ff-g3">${L.length ? fdSelect(`fd-cf-${k}-f`, `cf.${k}.ficha`, x.ficha, [['', 'Nenhuma (à mão)'], ...L.map(y => [y.id, y.nome || 'Sem nome'])], { rot: 'Ficha' }) : ''}
      ${cx ? '' : fdTexto(`fd-cf-${k}-n`, `cf.${k}.nome`, x.nome, { rot: 'Nome', max: 60 })}
      ${fdSelect(`fd-cf-${k}-m`, `cf.${k}.modelo`, x.modelo, Object.entries(FD_MODELOS).map(([q, m]) => [q, m.n]), { rot: 'Expansão' })}
      ${cx ? `<p class="ff-dica fd-lado-f">${esc(cx.nome)}: nível ${cx.n}, Domínio ${cx.dom}${Lx.treino ? `, Treino de Domínios +${Lx.treino}` : ''} ${fdPg(Lx.treino ? '185, 341' : 185)}</p>` : `${fdNumero(`fd-cf-${k}-d`, `cf.${k}.dom`, x.dom, { rot: 'Nível de Aptidão em Domínio', min: 0, max: 5 })}${fdNumero(`fd-cf-${k}-l`, `cf.${k}.n`, x.n, { rot: 'Nível do personagem', min: 1, max: 20 })}${fdSelect(`fd-cf-${k}-t`, `cf.${k}.treino`, x.treino, [[0, 'Nenhum'], [1, '+1 (1ª etapa)'], [2, '+2 (3ª etapa)']], { rot: 'Treino de Domínios', t: 'n', pg: 341 })}`}
      ${fdNumero(`fd-cf-${k}-o`, `cf.${k}.outros`, x.outros, { rot: 'Outros bônus', min: -20, max: 20 })}${fdNumero(`fd-cf-d${k.toUpperCase()}`, `cf.d${k.toUpperCase()}`, cf['d' + k.toUpperCase()], { rot: 'Resultado do 1d10', min: 1, max: 10, vazio: true, ph: 'role ou digite' })}</div></fieldset>`;
  });
  h += `<fieldset class="ff-set"><legend>Contestação ${fdPg(186)}</legend><div class="ff-g2">${fdNumero('fd-cf-pv', 'cf.pvA', cf.pvA, { rot: 'PV do domo de A', min: 0, max: 99999, vazio: true, ph: cf.a.ficha ? 'calculado pela ficha' : 'em branco', dica: `O domo tem o dobro do total de seis paredes ${fdPg(187)}.` })}</div></fieldset>`;
  h += `<div class="ff-acts" role="group" aria-label="Rolagem"><button type="button" class="btn" data-act="fd-cf-rola">Rolar 1d10 para A e B</button><button type="button" class="btn ghost" data-act="fd-cf-limpa">Limpar os dados</button><button type="button" class="btn ghost" data-act="fd-cf-troca">Trocar A e B</button></div>`;
  return h;
}

/* cartão de resultado */
function fdLista(cls, tit, L) { return L.length ? `<div class="${cls}"><h3>${esc(tit)}</h3><ul>${L.map(a => `<li>${esc(a[0])}${a[1] !== '' && a[1] != null ? ` <span class="src">p.${esc(a[1])}</span>` : ''}</li>`).join('')}</ul></div>` : ''; }
function fdOnde(L) { return `<details class="ff-onde"${FD.onde ? ' open' : ''}><summary>De onde vem cada valor (${L.length})</summary><ol>${L.map(l => `<li><span>${esc(l[0])}</span>${l[1] !== '' ? `<span class="src">p.${esc(l[1])}</span>` : ''}</li>`).join('')}</ol></details>`; }
function fdPintaRes() {
  const box = $('#fd-res'); if (!box) return; const c = fdFicha(), cx = fdCtx(c); let h = '', mini = '', live = '';
  const nf = v => v == null ? '—' : fdN(Math.round(v * 10) / 10);
  if (FD.aba === 'expansao') {
    const s = FD.s.ex, R = fdCalc(s, cx), M = FD_MODELOS[s.modelo];
    h = `<div class="ff-card fd-card"><p class="ff-card-k"><span>Expansão de Domínio</span> · <span>${esc(M.n)}</span> · <span>LR v2.5.2</span></p><h2 class="ff-card-n">${esc(s.nome.trim() || 'Expansão sem nome')}</h2>
      <dl class="ff-nums fd-nums"><div><dt>Custo</dt><dd>${R.custo} PE</dd></div><div><dt>Duração</dt><dd>${esc(R.dur != null ? R.dur + ' rod.' : 'Narrador')}</dd></div><div><dt>Exaustão</dt><dd>${R.exa} rod.</dd></div><div><dt>Efeitos</dt><dd>${R.usados}/${R.slots}</dd></div><div class="fd-w2"><dt>Área</dt><dd>${esc(R.area != null ? fdM(R.area) : 'Narrador')}</dd></div><div class="fd-w2"><dt>PV do domo</dt><dd>${R.domo != null ? R.domo : '—'}</dd></div></dl>
      <ul class="fd-efl">${R.efs.map(e => `<li><b>${esc(e.cat)} · ${esc(e.n)}${e.forte ? ' (fortalecido)' : ''}</b> <span class="src">p.${e.pg}</span><br>${esc(e.txt)}${e.conds && e.conds.length ? ': ' + esc(e.conds.join(', ')) : ''}</li>`).join('')}${R.ag ? `<li class="fd-ag"><b>Acerto Garantido</b> <span class="src">p.245</span><br>${esc(R.ag.tipo)}${R.ag.alvo ? ': ' + esc(R.ag.alvo) : ''}${R.ag.cond ? ': ' + esc(R.ag.cond) : ''}${R.ag.txt ? ' — ' + esc(R.ag.txt) : ''}${R.ag.naoLetal ? '<br><b>Abertura de 0,2 Segundos</b>' : ''}</li>` : ''}</ul>
      ${R.avisos.length ? fdLista('ff-avisos', `Para ajustar (${R.avisos.length})`, R.avisos) : '<p class="ff-okk">Dentro das regras do livro.</p>'}${fdLista('ff-livres', 'Sem regra no livro: decisão do Narrador', R.livres)}
      ${fdLista('fd-abrir', 'Ao abrir a expansão', R.abrir)}
      <dl class="ff-fatos"><div><dt>Confronto</dt><dd>1d10 ${esc(sig(R.conf))}</dd></div>${R.contDano ? `<div><dt>Contestação</dt><dd>${esc(R.contArea != null ? fdM(R.contArea) : '—')} · ${R.contDano} de dano por rodada</dd></div>` : ''}${R.expr ? `<div><dt>Dano ambiental</dt><dd>${esc(R.expr)} (média ${nf(R.media)})</dd></div>` : ''}</dl>
      ${R.expr ? `<button type="button" class="btn sm ghost" data-act="fd-rola">Rolar ${esc(R.expr)}</button>` : ''}${fdOnde(R.linhas)}</div>`;
    mini = `<b>${R.custo} PE</b> · ${esc(M.n)} · ${R.usados}/${R.slots} efeitos${R.avisos.length ? ` · <b class="ff-mini-av">${R.avisos.length} ${R.avisos.length === 1 ? 'ajuste' : 'ajustes'}</b>` : ''}`;
    live = `${R.custo} PE, ${M.n}, ${R.avisos.length} ${R.avisos.length === 1 ? 'ajuste' : 'ajustes'}`;
  } else if (FD.aba === 'liberacao') {
    const X = fdLmCalc(FD.s.lm, cx), R = X.R, valor = R.expr || R.efeitoTxt || '—';
    h = `<div class="ff-card fd-card"><p class="ff-card-k"><span>Liberação Máxima</span> · <span>Técnica Máxima</span> · <span>LR v2.5.2</span></p><h2 class="ff-card-n">${esc(X.l.nome.trim() || 'Técnica Máxima sem nome')}</h2>
      <dl class="ff-nums fd-nums"><div><dt>Custo</dt><dd>25 PE</dd></div><div><dt>Recarga</dt><dd>${X.rec} rod.</dd></div>${X.total != null ? `<div><dt>Liberações</dt><dd>${X.usadas}/${X.total}</dd></div>` : ''}<div><dt>Média</dt><dd>${nf(R.media)}</dd></div><div class="ff-big"><dt>${esc(R.rotulo)}</dt><dd>${esc(valor)}</dd></div></dl>
      <dl class="ff-fatos">${[['Valores', R.i === 5 ? 'do Nível 5 (acesso só ao Nível 4)' : 'próprios da Técnica Máxima'], ['Alcance', R.alcTxt], ['Área', R.areaTxt], ['Ação', R.acao], ['Conj. Aprimorada', X.bonusEsp ? '+' + X.bonusEsp + ' de dano' : '']].filter(f => f[1]).map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>
      ${X.comp ? `<table class="fd-comp"><caption>Nível 5 × Técnica Máxima</caption><thead><tr><th scope="col">Valor</th><th scope="col">Nível 5</th><th scope="col">Técnica Máxima</th></tr></thead><tbody><tr><th scope="row">Dano</th><td>${esc(X.comp.n5 || '—')}</td><td>${esc(X.comp.tm || '—')}</td></tr><tr><th scope="row">Média</th><td>${nf(X.comp.n5m)}</td><td>${nf(X.comp.tmm)}</td></tr><tr><th scope="row">Alcance</th><td>${esc(X.comp.n5a || '—')}</td><td>${esc(X.comp.tma || '—')}</td></tr>${X.comp.n5r || X.comp.tmr ? `<tr><th scope="row">Área</th><td>${esc(X.comp.n5r || '—')}</td><td>${esc(X.comp.tmr || '—')}</td></tr>` : ''}</tbody></table>` : ''}
      ${X.avisos.length + R.avisos.length ? fdLista('ff-avisos', `Para ajustar (${X.avisos.length + R.avisos.length})`, X.avisos.concat(R.avisos)) : '<p class="ff-okk">Dentro das regras do livro.</p>'}${fdLista('ff-livres', 'Sem regra no livro: decisão do Narrador', X.livres.concat(R.livres))}
      ${fdLista('fd-abrir', 'O que muda nos feitiços', X.muda)}
      ${R.expr ? `<button type="button" class="btn sm ghost" data-act="fd-lm-rola">Rolar ${esc(R.expr)}</button>` : ''}${fdOnde(X.linhas.concat(R.linhas))}</div>`;
    mini = `<b>25 PE</b> · ${esc(valor)} · recarga ${X.rec}`; live = `25 PE, ${valor}, recarga ${X.rec} rodadas`;
  } else {
    const C = fdConfronto(FD.s.cf), res = { vitoria: `${C.vencedor === 'a' ? C.A.nome : C.B.nome} vence`, estendido: 'Confronto Estendido', contestacao: 'Contestação', impossivel: 'Sem confronto', teste: 'Teste de confronto' }[C.tipo];
    h = `<div class="ff-card fd-card"><p class="ff-card-k"><span>Confronto de Domínios</span> · <span>LR v2.5.2</span></p><h2 class="ff-card-n">${esc(C.A.nome)} × ${esc(C.B.nome)}</h2>
      <dl class="ff-nums fd-nums"><div class="ff-big fd-res-t"><dt>Resultado</dt><dd id="fd-cf-res">${esc(res)}</dd></div><div><dt>${esc(C.A.nome)}</dt><dd>${C.totA != null ? C.totA : 'd10 ' + esc(sig(C.bonA))}</dd></div><div><dt>${esc(C.B.nome)}</dt><dd>${C.totB != null ? C.totB : 'd10 ' + esc(sig(C.bonB))}</dd></div>${C.cont && C.cont.dano ? `<div><dt>Dano/rodada</dt><dd>${C.cont.dano}</dd></div>` : ''}${C.cont && C.cont.r50 ? `<div><dt>Saída livre</dt><dd>${C.cont.r50} rod.</dd></div>` : ''}</dl>
      <ol class="fd-passos">${C.passos.map(p => `<li>${esc(p[0])} <span class="src">p.${esc(p[1])}</span></li>`).join('')}</ol>
      ${fdLista('ff-livres', 'Sem regra no livro: decisão do Narrador', C.livres)}
      <details class="ff-onde fd-anti"><summary>Se você não puder expandir: anti-domínios</summary>${fdLista('fd-abrir', 'Anti-domínios', [['Domínio Simples: 5 PE, esfera de 1,5 m + 1,5 m × DOM; anula Acerto Garantido e efeitos de ambiente; Durabilidade = BAR + 1', 193], ['Cesta Oca de Vime: 3 PE; anula só o Acerto Garantido; Durabilidade = BAR + 1', 188], ['Emoção da Pétala Decadente: PE igual ao DOM de quem expandiu, contra Acerto Garantido físico', 181], ['Revestimento de Domínio: 5 PE + 5 PE por turno (+2 por rodada depois da primeira); anula tudo, só no usuário', '182, 246'], ['No máximo dois anti-domínios ao mesmo tempo', 246]])}</details></div>`;
    mini = `<b>${esc(res)}</b> · ${esc(C.A.nome)} × ${esc(C.B.nome)}`; live = res;
  }
  box.innerHTML = h + `<p class="sr-only" aria-live="polite" id="fd-live">${esc(live)}</p>`;
  const d = box.querySelector('.ff-onde'); if (d) d.addEventListener('toggle', () => { FD.onde = d.open; });
  const mi = $('#fd-mini'); if (mi) mi.innerHTML = `<span>${mini}</span><button type="button" class="btn sm ghost" data-act="fd-ver-res">Ver resultado</button>`;
}
function fdPintaBib() {
  const b = $('#fd-bib'); if (!b) return; const L = fdBib();
  b.innerHTML = `<h2 id="fd-bib-h">Meus modelos de expansão</h2><p class="muted">Ficam neste navegador${store && store.db ? ' e na sua conta' : ''}.</p>
  ${L.length ? `<ul class="ff-bib-l">${L.map((m, j) => { const R = fdCalc(m.s, null), nm = m.s.nome || 'expansão sem nome'; return `<li><div><b>${esc(m.s.nome || 'Expansão sem nome')}</b><span class="muted">${esc(FD_MODELOS[m.s.modelo].n)} · ${R.custo} PE · ${m.s.efeitos.length} ${m.s.efeitos.length === 1 ? 'efeito' : 'efeitos'}</span></div><div class="row wrap"><button type="button" class="btn sm" data-act="fd-bib-abrir" data-i="${j}" aria-label="Abrir ${esc(nm)} na Forja">Abrir</button><button type="button" class="btn ghost sm" data-act="fd-bib-exp" data-i="${j}" aria-label="Exportar ${esc(nm)}">Exportar</button><button type="button" class="btn ghost sm" data-act="fd-bib-del" data-i="${j}" aria-label="Excluir ${esc(nm)}">Excluir</button></div></li>`; }).join('')}</ul>` : '<p class="muted">Nenhum modelo salvo ainda.</p>'}`;
}
function fdBib() { const m = meta(); if (!Array.isArray(m.fdBib)) m.fdBib = []; m.fdBib = m.fdBib.filter(x => x && x.s).map(x => ({ id: safeId(x.id) || uid(), s: fdNormEx(x.s), t: +x.t || 0 })); return m.fdBib; }
function fdBibGrava(L) { const m = meta(); m.fdBib = L.slice(0, FD_MAX_BIB); save(m); }

/* ---------- eventos ---------- */
function fdSet(path, v) {
  const ks = path.split('.'); if (ks.some(k => k === '__proto__' || k === 'constructor' || k === 'prototype')) return;
  let o = FD.s; for (let j = 0; j < ks.length - 1; j++) { o = o[ks[j]]; if (o == null) return; } o[ks.at(-1)] = v;
}
function fdValor(el) {
  const t = el.dataset.fdT; if (t === 'b') return el.checked;
  if (t === 'n' || t === 'nv') { if (el.value === '' && t === 'nv') return ''; const n = Math.round(+el.value); return Number.isFinite(n) ? n : 0; }
  return el.value;
}
function fdEv(ev) {
  const el = ev.target; if (!el || !el.closest || !el.closest('#fd-form')) return;
  const p = el.dataset.fd; if (!p) return;
  const estrut = el.tagName === 'SELECT' || el.type === 'checkbox';
  if (ev.type === 'input' && estrut) return;
  if (ev.type === 'change' && !estrut) return;
  if (p === '_ficha') { FD.ficha = el.value; FD.idx = -1; fdRascunho(); fdPinta(); return; }
  fdSet(p, fdValor(el));
  const m = /^ex\.efeitos\.(\d+)\.conds\.(\d+)\.g$/.exec(p); if (m) { const c = FD.s.ex.efeitos[+m[1]].conds[+m[2]]; if (!ffCondNomes(c.g).includes(c.n)) c.n = FF_CONDS[c.g][0]; }
  if (p === 'ex.modelo' && FD.s.ex.modelo === 'incompleta') FD.s.ex.ag.on = false;
  FD.s = fdNorm(FD.s); fdRascunho();
  if (estrut) fdPinta(); else fdPintaRes();
}
document.addEventListener('input', fdEv); document.addEventListener('change', fdEv);
const fdRefaz = fo => { FD.s = fdNorm(FD.s); fdRascunho(); fdPinta(); if (fo) { const e = document.getElementById(fo) || $(fo); if (e) e.focus(); } };
A['fd-ef-add'] = () => { const L = FD.s.ex.efeitos; if (L.length >= 6) { toast('No máximo 6 efeitos.'); return; } const usados = new Set(L.map(e => e.k)); const k = Object.keys(FD_EF).find(x => !usados.has(x)) || 'especial'; L.push({ k, forte: 0, atrs: ['FOR', 'DES'], rdTipos: '', tipoDano: '', conds: [], txt: '' }); fdRefaz('fd-ef-' + (L.length - 1)); };
A['fd-ef-del'] = el => { FD.s.ex.efeitos.splice(+el.dataset.j, 1); fdRefaz('[data-act="fd-ef-add"]'); };
A['fd-cond-add'] = el => { const j = +el.dataset.j, e = FD.s.ex.efeitos[j]; if (!e) return; e.conds.push({ g: 'fraca', n: 'Abalado' }); fdRefaz(`fd-c-g-${j}-${e.conds.length - 1}`); };
A['fd-cond-del'] = el => { const j = +el.dataset.j, e = FD.s.ex.efeitos[j]; if (!e) return; e.conds.splice(+el.dataset.q, 1); fdRefaz(`[data-act="fd-cond-add"][data-j="${j}"]`); };
A['fd-desliga'] = () => { FD.ficha = ''; FD.idx = -1; fdRascunho(); if (S.route.split('-').length > 2) { S._nav = true; location.hash = 'dominio-' + FD.aba; } else fdPinta(); };
A['fd-novo-ed'] = () => { FD.idx = -1; fdRascunho(); fdPinta(); toast('Agora salvar cria uma expansão nova na ficha.'); };
A['fd-novo'] = () => { modal(`<h3>Começar do zero?</h3><p>A expansão do rascunho será descartada. Modelos e fichas não mudam.</p><div class="row"><button class="btn" data-act="fd-novo-ok">Começar do zero</button><button class="btn ghost" data-act="close-modal">Cancelar</button></div>`); };
A['fd-novo-ok'] = () => { closeModal(); FD.s.ex = fdNovoEx(); FD.idx = -1; fdRefaz('fd-nome'); };
A['fd-ver-res'] = () => { const r = $('#fd-res .ff-card'); if (!r) return; r.setAttribute('tabindex', '-1'); r.scrollIntoView({ block: 'start', behavior: 'smooth' }); r.focus({ preventScroll: true }); };
A['fd-rola'] = () => { const R = fdCalc(FD.s.ex, fdCtx(fdFicha())); if (R.expr && rollExpr(R.expr)) rollDice(R.expr, (FD.s.ex.nome || 'Expansão') + ': dano ambiental'); };
const fdEscolheFicha = (form, txt) => { const L = fdChars(); if (!L.length) { toast('Crie uma ficha primeiro, ou salve como modelo.'); return; } modal(`<h3>${esc(txt)}</h3><form data-form="${form}" class="stack"><label class="fld"><span>Ficha</span><select name="id">${L.map(x => `<option value="${esc(x.id)}">${esc(x.nome || 'Sem nome')}</option>`).join('')}</select></label><div class="row"><button class="btn">Salvar nesta ficha</button><button type="button" class="btn ghost" data-act="close-modal">Cancelar</button></div></form>`); };
A['fd-salvar'] = () => { const c = fdFicha(); if (!c) { fdEscolheFicha('fd-escolhe', 'Salvar a expansão em qual ficha?'); return; } fdGravaNaFicha(c); };
A['form:fd-escolhe'] = (f, d) => { const c = fdFicha(d.get('id')); closeModal(); if (!c) return; FD.ficha = c.id; FD.idx = -1; fdGravaNaFicha(c); };
function fdGravaNaFicha(c) {
  const R = fdCalc(FD.s.ex, fdCtx(c)), f = fdParaFicha(R.s, R); c.feiticos = c.feiticos || [];
  const ed = FD.idx >= 0 && c.feiticos[FD.idx] && c.feiticos[FD.idx].dominio ? c.feiticos[FD.idx] : null;
  if (ed) { f.id = ed.id || uid(); c.feiticos[FD.idx] = f; } else { f.id = uid(); c.feiticos.push(f); FD.idx = c.feiticos.length - 1; }
  save(c); fdRascunho(); fdPinta();
  toast(`${f.nome} ${ed ? 'atualizada' : 'salva'} na ficha de ${c.nome || 'Sem nome'}${R.avisos.length ? ` (com ${R.avisos.length} ${R.avisos.length === 1 ? 'ajuste pendente' : 'ajustes pendentes'})` : ''}.`);
}
A['fd-modelo'] = () => { const L = fdBib().slice(); if (L.length >= FD_MAX_BIB) { toast(`No máximo ${FD_MAX_BIB} modelos.`); return; } L.unshift({ id: uid(), s: fdNormEx(FD.s.ex), t: Date.now() }); fdBibGrava(L); fdPintaBib(); toast('Salva nos seus modelos de expansão.'); };
A['fd-bib-abrir'] = el => { const m = fdBib()[+el.dataset.i]; if (!m) return; FD.s.ex = fdNormEx(m.s); FD.idx = -1; fdRefaz('fd-nome'); toast('Modelo aberto na Forja.'); };
A['fd-bib-del'] = el => { const m = fdBib()[+el.dataset.i]; if (!m) return; modal(`<h3>Excluir o modelo ${esc(m.s.nome || 'sem nome')}?</h3><p>Expansões já salvas em fichas não mudam.</p><div class="row"><button class="btn danger" data-act="fd-bib-del-ok" data-i="${+el.dataset.i}">Excluir</button><button class="btn ghost" data-act="close-modal">Cancelar</button></div>`); };
A['fd-bib-del-ok'] = el => { const L = fdBib().slice(); L.splice(+el.dataset.i, 1); closeModal(); fdBibGrava(L); fdPintaBib(); toast('Modelo excluído.'); };
const fdArq = L => JSON.stringify({ formato: 'santuario-dominios', v: 1, livro: 'LR v2.5.2', dominios: L.map(fdNormEx) }, null, 1);
A['fd-exp'] = () => download(`dominio-${ffSlug(FD.s.ex.nome || 'dominio')}.json`, fdArq([FD.s.ex]));
A['fd-bib-exp'] = el => { const m = fdBib()[+el.dataset.i]; if (m) download(`dominio-${ffSlug(m.s.nome || 'dominio')}.json`, fdArq([m.s])); };
A['fd-imp'] = () => { const f = $('#fd-imp-f'); if (f) f.click(); };
function fdImporta(txt) {
  if (txt.length > FD_MAX_JSON) throw new Error('arquivo maior que 200 KB');
  let o; try { o = JSON.parse(txt); } catch (e) { throw new Error('não é um JSON válido'); }
  let L = Array.isArray(o) ? o : o && Array.isArray(o.dominios) ? o.dominios : o && typeof o === 'object' && ('modelo' in o || 'efeitos' in o) ? [o] : null;
  if (!L) throw new Error('não encontrei expansões no arquivo');
  L = L.filter(x => x && typeof x === 'object' && !Array.isArray(x)).map(x => x.dominio && typeof x.dominio === 'object' ? x.dominio : x);
  if (!L.length) throw new Error('nenhuma expansão válida'); if (L.length > 50) throw new Error('mais de 50 expansões');
  return L.map(fdNormEx);
}
A['file:fdimp'] = files => { const f = files[0]; if (!f) return; if (f.size > FD_MAX_JSON) { toast('Arquivo grande demais (máximo 200 KB).'); return; }
  f.text().then(t => { let L; try { L = fdImporta(t); } catch (e) { toast('Não foi possível importar: ' + e.message + '.'); return; }
    const B = fdBib().slice(), cabe = Math.max(0, FD_MAX_BIB - B.length); L.slice(0, cabe).reverse().forEach(s => B.unshift({ id: uid(), s, t: Date.now() })); fdBibGrava(B);
    FD.s.ex = L[0]; FD.idx = -1; fdRefaz('fd-nome'); fdPintaBib(); toast(`${Math.min(L.length, cabe)} ${L.length === 1 ? 'expansão importada' : 'expansões importadas'} para os seus modelos; a primeira está aberta.`); }).catch(() => toast('Não foi possível ler o arquivo.')); };
/* Liberação Máxima */
function fdLmPrepara(c) { const cx = fdCtx(c), X = fdLmCalc(FD.s.lm, cx), f = ffParaFicha(X.s, X.R); f.desc = f.desc.replace('\n(Forja de Feitiços', `\nRecarga: ${X.rec} ${X.rec === 1 ? 'rodada' : 'rodadas'} depois de usar (6 − metade do BT${X.recMan ? '; Manual de Técnica −1' : ''}; p.194)\n(Forja de Feitiços`).slice(0, 6000); return { X, f }; }
A['fd-lm-salvar'] = () => { const c = fdFicha(); if (!c) { fdEscolheFicha('fd-lm-escolhe', 'Salvar a Técnica Máxima em qual ficha?'); return; } fdLmGrava(c); };
A['form:fd-lm-escolhe'] = (f, d) => { const c = fdFicha(d.get('id')); closeModal(); if (!c) return; FD.ficha = c.id; fdLmGrava(c); fdPinta(); };
function fdLmGrava(c) { const { X, f } = fdLmPrepara(c); f.id = uid(); c.feiticos = c.feiticos || []; c.feiticos.push(f); save(c); fdPinta(); const n = X.avisos.length + X.R.avisos.length; toast(`${f.nome} salva na ficha de ${c.nome || 'Sem nome'} como Técnica Máxima${n ? ` (com ${n} ${n === 1 ? 'ajuste pendente' : 'ajustes pendentes'})` : ''}.`); }
A['fd-lm-forja'] = () => { const X = fdLmCalc(FD.s.lm, fdCtx(fdFicha())); FF.s = ffNormaliza(X.s); FF.ficha = fdFicha() ? FD.ficha : ''; FF.idx = -1; ffRascunho(); go('feiticos-forja' + (FF.ficha ? '-' + FF.ficha : '')); };
A['fd-lm-modelo'] = () => { const X = fdLmCalc(FD.s.lm, fdCtx(fdFicha())), L = ffBib().slice(); if (L.length >= FF_MAX_BIB) { toast(`No máximo ${FF_MAX_BIB} modelos.`); return; } L.unshift({ id: uid(), s: ffNormaliza(X.s), t: Date.now() }); ffBibGrava(L); toast('Salva nos seus modelos de feitiço (Forja de Feitiços).'); };
A['fd-lm-rola'] = () => { const X = fdLmCalc(FD.s.lm, fdCtx(fdFicha())); if (X.R.expr && rollExpr(X.R.expr)) rollDice(X.R.expr, (FD.s.lm.nome || 'Técnica Máxima') + ': ' + X.R.rotulo); };
/* Confronto */
A['fd-cf-rola'] = () => { const cf = FD.s.cf, d = () => 1 + Math.floor(Math.random() * 10); cf.dA = d(); cf.dB = d(); const C = fdConfronto(cf); logRoll(`Confronto: ${C.A.nome} × ${C.B.nome}`, `${esc(C.A.nome)} ${cf.dA} ${esc(sig(C.bonA))} = ${C.totA != null ? C.totA : '—'} · ${esc(C.B.nome)} ${cf.dB} ${esc(sig(C.bonB))} = ${C.totB != null ? C.totB : '—'}`, C.totA != null ? C.totA : cf.dA, ''); fdRefaz('[data-act="fd-cf-rola"]'); };
A['fd-cf-limpa'] = () => { FD.s.cf.dA = ''; FD.s.cf.dB = ''; fdRefaz('[data-act="fd-cf-limpa"]'); };
A['fd-cf-troca'] = () => { const cf = FD.s.cf; [cf.a, cf.b] = [cf.b, cf.a]; [cf.dA, cf.dB] = [cf.dB, cf.dA]; cf.pvA = ''; fdRefaz('[data-act="fd-cf-troca"]'); };

/* ---------- entradas: Forja de Feitiços, ficha e menu Mais ---------- */
A['fd-cria'] = () => { const c = curEnt(); FD.s = FD.s || fdNorm(fdRascunhoLe() && fdRascunhoLe().s); if (c) FD.ficha = c.id; FD.idx = -1; fdRascunho(); go('dominio-expansao' + (c ? '-' + c.id : '')); };
A['fd-edita'] = el => { const c = curEnt(); if (!c) return; const f = (c.feiticos || [])[+el.dataset.i]; if (!f || !f.dominio) return; FD.s = FD.s || fdNorm(null); FD.s.ex = fdNormEx(f.dominio); FD.ficha = c.id; FD.idx = +el.dataset.i; fdRascunho(); go('dominio-expansao-' + c.id); };
if (typeof AFTER.feiticos === 'function') { const _fdAfter = AFTER.feiticos; AFTER.feiticos = function () { const r = _fdAfter.apply(this, arguments); const h = $('#app .ff-page > h1'); if (h && !$('#app .fd-abas')) h.insertAdjacentHTML('afterend', fdAbasHtml('feiticos', FF.ficha && ent(FF.ficha) ? FF.ficha : '')); return r; }; }
/* F9: botões da Forja de Domínio pelas seções do feiticosPlay (player.js); sem lista, o quadro "Nenhum feitiço" da Forja de Feitiços abre a seção do topo */
const fdTemFeit = c => c && c.origem !== 'restringido' && c.origem !== 'semtecnica', FD_CRIA = '<button type="button" class="btn sm ghost fd-cria" data-act="fd-cria">Criar Expansão de Domínio</button>';
fmExt.secao('feiticos-play-vazio-topo', 'forja-dominio:cria', c => fdTemFeit(c) ? `<div class="ff-blk-b">${FD_CRIA}</div>` : '');
fmExt.secao('feiticos-play-botoes', 'forja-dominio:cria', c => fdTemFeit(c) ? FD_CRIA : '');
fmExt.secao('feiticos-play-depois-conjurar', 'forja-dominio:edita', (c, k, f, i) => fdTemFeit(c) && f && f.dominio ? `<button type="button" class="btn sm ghost" data-act="fd-edita" data-i="${i}" aria-label="Abrir na Forja de Domínio: ${esc(f.nome)}">Abrir na Forja de Domínio</button>` : '');
if (typeof A.mais === 'function') { const _fdMais = A.mais; A.mais = function () { const r = _fdMais.apply(this, arguments); const box = document.querySelector('#modal .modal-box'); if (box && !box.querySelector('.fd-mais')) { const lin = box.querySelector('.stack > .row:not(.comm-row)'); if (lin) lin.insertAdjacentHTML('beforeend', '<a class="btn ghost fd-mais" href="#dominio-expansao">Forja de Domínio</a>'); } return r; }; }
function fdSecaoGrimorio() { const g = $('#app .ff-gsec'); if (!g || g.querySelector('.fd-gcard')) return; g.insertAdjacentHTML('beforeend', `<a class="pj-card ff-gcard fd-gcard" href="#dominio-expansao"><span class="pj-card-k" lang="ja" aria-hidden="true">領域</span><span class="pj-card-t"><b>Expansão de Domínio e Técnica Máxima</b><span>Modelo, efeitos, Acerto Garantido, barreira e o simulador de Confronto, pelas páginas 183-246 do Livro de Regras v2.5.2.</span></span><span class="pj-card-go" aria-hidden="true">Abrir</span></a>`); }
fmExt.depois('decorate', 'forja-dominio:fdDecBase', function (base) { try { if (base === 'grimorio') fdSecaoGrimorio(); } catch (e) { if (window.console) console.warn('forja-dominio', e); } });
window.fdCalc = fdCalc; window.fdConfronto = fdConfronto; window.fdLmCalc = fdLmCalc; window.fdImporta = fdImporta; window.fdNormEx = fdNormEx; window.fdParaFicha = fdParaFicha; window.fdCtx = fdCtx;

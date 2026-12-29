/* Motor e formulários da Forja de Feitiços e da Forja de Domínio. Todos os números vêm do Livro de Regras 2.5.2, com a página;
   quando o livro não define algo, o campo fica livre e o resultado avisa que a decisão é do Narrador. */
import { $, A, Fm, esc, sig, clamp, TRS, uid, safeId, ent, list, save, meta, toast, modal, closeModal, rollDice, rollExpr, logRoll, download, go, fi, calcChar, store, fmLog } from './forja-ponte.js';
const FF_RASC = 'ff:rascunho', FF_BASE_LS = 'ff:base', FF_MAX_JSON = 200 * 1024, FF_MAX_BIB = 200;
const FF = { s: null, ficha: '', idx: -1, aba: '', t: 0, msg: '' };

/* ---------- tabelas do livro (índice 0 a 5 = nível; 6 = Técnica Máxima) ---------- */
const FF_NIVEIS = [[0, 'Nível 0'], [1, 'Nível 1'], [2, 'Nível 2'], [3, 'Nível 3'], [4, 'Nível 4'], [5, 'Nível 5'], ['TM', 'Técnica Máxima']];
const FF_CUSTO = [0, 2, 5, 8, 12, 20, 25];                       /* p. 199; Técnica Máxima 25 PE: p. 194 */
const FF_TR = [[1, 10], [3, 8], [7, 8], [12, 8], [14, 10], [18, 12], [26, 12]];   /* p. 205 */
const FF_AT = [[1, 10], [4, 8], [8, 8], [14, 8], [16, 10], [20, 12], [28, 12]];   /* p. 205 */
const FF_AREAD = [null, [2, 8], [4, 8], [5, 12], [10, 10], [12, 12], [22, 10]];   /* p. 206 */
const FF_ALC = [9, 12, 18, 24, 30, 48, 60];                       /* p. 205 */
const FF_AREA = [null, 4.5, 6, 9, 12, 18, 24];                    /* p. 206 */
const FF_LINHA = [null, 1, 2, 2, 4, 4, null];                     /* p. 206 (a TM não aparece no texto) */
const FF_CURAU = [null, [3, 6], [6, 6], [7, 8], [10, 10], [16, 10], [24, 10]];    /* p. 228 */
const FF_CURAA = [null, [2, 6], [4, 6], [4, 10], [7, 10], [12, 10], [20, 10]];    /* p. 228 */
const FF_GOLPE = [[1, 4], [2, 6], [5, 6], [7, 8], [10, 10], [14, 12], [18, 12]];  /* p. 233 */
const FF_ALMA = [[1, 6], [2, 6], [4, 8], [7, 8], [8, 10], [12, 10], [16, 12]];    /* p. 234 */
const FF_REQ = { facil: ['Fácil', 2, 1], medio: ['Médio', 4, 2], dificil: ['Difícil', 6, 3], impossivel: ['Impossível', 10, 5] }; /* p. 201 */
const FF_GRUPOS = [['fraca', 'Fraca', 1], ['media', 'Média', 3], ['forte', 'Forte', 5], ['extrema', 'Extrema', 8]]; /* p. 208 */
const FF_CONDS = { fraca: ['Abalado', 'Caído', 'Desorientado', 'Desprevenido', 'Sangramento', 'Sofrendo'], media: ['Agarrado', 'Amedrontado', 'Condenado', 'Confuso', 'Enfeitiçado', 'Engasgando', 'Enjoado', 'Enredado', 'Envenenado', 'Lento', 'Surdo'], forte: ['Aterrorizado', 'Cego', 'Exposto', 'Fragilizado', 'Imóvel'], extrema: ['Atordoado', 'Inconsciente', 'Paralisado', 'Desmembramento'] }; /* p. 210 */
const FF_SANG = { fraca: '2d6', media: '3d8', forte: '4d10', extrema: '6d10' }; /* p. 211 */
const ffCondNomes = g => g === 'fraca' ? FF_CONDS.fraca : [...FF_CONDS[g], 'Sangramento']; /* Sangramento é variável: fraco, médio, forte ou extremo (p. 211) */
const FF_CDUR = [[], [1], [2, 1], [3, 2, 1], [4, 3, 2, 1], [5, 4, 3, 1], ['Cena', 5, 4, 1]]; /* p. 208 */
const FF_PAS = { durante: ['1d2', '1d4', '1d8', '1d12', '1d12+1d4', '2d12'], apos: ['1d4', '1d6', '1d12', '1d12+1d4', '2d12', '2d12+1d6'], fixo: [2, 4, 7, 10, 14, 17], niveis: [null, null, 1, 2, 3, 4], atributo: [null, null, 2, 3, 4, 6], regen: [null, '1d6', '2d6', '2d8', '3d10', '5d10'] }; /* p. 236 */
const FF_SHIKI = ['Quarto Grau com −1 Ações/Características', 'Quarto Grau', 'Terceiro Grau', 'Segundo Grau', 'Primeiro Grau', 'Grau Especial', 'Grau Especial com +2 Ações/Características']; /* p. 230 */
const FF_ITENS = [null, 'Custo 1', 'Custo 2', 'Custo 3', 'Custo 4', null, null]; /* p. 229 */
const FF_TRANSF = [null, 'Dois efeitos auxiliares Duradouros de Nível 0', 'Três efeitos auxiliares Duradouros de Nível 1', 'Um efeito auxiliar Duradouro de Nível 2 e dois Duradouros de Nível 1', 'Três efeitos auxiliares Duradouros de Nível 2', 'Três efeitos auxiliares Duradouros de Nível 3', 'Três efeitos auxiliares Duradouros de Nível 4']; /* p. 231 */
const FF_TIPOS_DANO = ['Cortante', 'Impacto', 'Perfurante', 'Ácido', 'Chocante', 'Congelante', 'Queimante', 'Sônico', 'Energético', 'Psíquico', 'Radiante', 'Necrótico', 'Venenoso', 'na Alma'];
/* efeitos auxiliares: [nome, página, ação padrão, unidade, Imediata, Duradoura, Sustentada] (null = não existe no livro) */
const _ = null;
const FF_AUX = {
  defesa: ['Aumento de Defesa', 218, 'comum', 'def', [1, 2, 4, 6, 9, 'Esquiva Garantida', '2 Esquivas Garantidas'], [_, 1, 2, 4, 6, 9, 12], [_, _, 1, 2, 4, 7, 10]],
  rd: ['Redução de Dano', 219, 'comum', 'rd', [3, 5, 10, 14, 18, 25, 35], [2, 4, 8, 11, 14, 20, 27], [2, 4, 7, 10, 12, 18, 23]],
  atributo: ['Aumento de Atributo', 219, 'bonus', 'atr', [_, _, _, _, _, _, _], [_, _, 6, 8, 10, 14, 18], [_, _, 4, 6, 8, 12, 16]],
  tr: ['Bônus em Teste de Resistência', 220, 'bonus', 'tr', [1, 2, 4, 6, 9, 12, 'Sucesso Crítico'], [_, 1, 2, 4, 6, 9, 12], [_, _, 1, 2, 4, 7, 10]],
  pericia: ['Bônus em Rolagem (perícia)', 220, 'bonus', 'per', [1, 2, 4, 6, 9, 12, 'Garantido'], [_, 1, 2, 4, 6, 9, 12], [_, _, 1, 2, 4, 7, 10]],
  desloc: ['Aumento de Deslocamento', 221, 'bonus', 'm', [4.5, 6, 9, 15, 18, 21, 27], [3, 4.5, 7.5, 13.5, 16.5, 19.5, 24], [3, 4.5, 6, 12, 15, 18, 21]],
  durante: ['Dano adicional (durante o ataque)', 221, 'bonus', 'dado', ['1d8', '2d6', '3d8', '3d10', '4d10', '5d12', '6d12'], [_, _, _, _, _, _, _], ['1d6', '1d10', '2d8', '3d8', '3d10', '4d12', '5d12']],
  apos: ['Dano adicional (após o ataque)', 222, 'bonus', 'dado', ['1d12', '2d12', '3d12', '4d12', '5d12', '7d12', '9d12'], [_, _, _, _, _, _, _], ['1d8', '2d6', '2d12', '3d12', '4d12', '5d12', '6d12']],
  fixo: ['Dano adicional fixo', 222, 'bonus', 'fixo', [6, 12, 21, 28, 35, 50, 62], [_, _, _, _, _, _, _], [4, 8, 15, 21, 28, 35, 42]],
  niveis: ['Níveis de dano adicionais', 223, 'bonus', 'niv', [1, 2, 4, 6, 8, 12, 16], [_, _, _, _, _, _, _], [_, 1, 2, 3, 4, 6, 8]],
  critico: ['Margem de crítico adicional', 223, 'bonus', 'crit', [_, _, 1, 2, 4, 6, 8], [_, _, _, _, _, _, _], [_, _, _, 1, 2, 3, 4]],
  negrd: ['Negação de Redução de Dano', 224, 'comum', 'neg', [3, 5, 10, 14, 18, 25, 35], [2, 4, 8, 11, 14, 20, 27], [2, 4, 7, 10, 12, 18, 23]],
  cd: ['Aumento de Classe de Dificuldade', 224, 'bonus', 'cd', [1, 2, 4, 6, 8, 12, 'Falha Garantida'], [_, 1, 2, 4, 6, 9, 12], [_, _, 1, 2, 4, 7, 10]],
  prejuizo: ['Prejuízo em Rolagem', 225, 'comum', 'pre', [1, 2, 4, 6, 8, 12, 'Falha Garantida'], [_, 1, 2, 4, 6, 9, 12], [_, _, 1, 2, 4, 7, 10]],
  ataque: ['Bônus em testes de ataque', 225, 'bonus', 'atk', [1, 2, 4, 6, 9, 'Garantido', '2 Garantidos'], [_, 1, 2, 4, 6, 9, 12], [_, _, 1, 2, 4, 6, 10]],
  cac: ['Bônus em alcance corpo a corpo', 226, 'bonus', 'm', [3, 6, 9, 12, 18, 'Cena', 'Global'], [1.5, 3, 4.5, 6, 9, 15, 19.5], [_, 1.5, 3, 4.5, 7.5, 12, 15]],
  dist: ['Bônus em alcance a distância', 227, 'bonus', 'm', [6, 9, 12, 15, 21, 'Cena', 'Global'], [3, 6, 9, 12, 16.5, 21, 'Mapa'], [1.5, 3, 6, 9, 12, 15, 18]],
};
/* durações gerais (p. 203): Sustentado custa 1 PE por rodada no Nível 0 a 2 e 2 PE no 3 a 5; durações podem se misturar */
const FF_DURG = [['', 'Pelo tipo do feitiço'], ['imediata', 'Imediata'], ['duradoura', 'Duradoura'], ['sustentada', 'Sustentada'], ['concentrada', 'Concentrada'], ['sustconc', 'Sustentada e Concentrada'], ['variavel', 'Variável']];
/* Feitiços Permutativos (p. 217): o feitiço auxiliar enfraquece um aspecto do usuário para melhorar outro */
const FF_PERM = [['', 'Nenhuma'], ['pericia', 'Perde em uma perícia, ganha na perícia do feitiço (−2 → +1)'], ['defrd', 'Perde Defesa, ganha RD (−2 → +1)'], ['rddef', 'Perde RD, ganha Defesa (−2 → +1)'], ['critico', 'Perde acerto, ganha margem de crítico (−3 → +1)'], ['critatk', 'Perde margem de crítico, ganha acerto (−1 → +3)']];
const FF_DUR = { imediata: ['Imediata', 4], duradoura: ['Duradoura', 5], sustentada: ['Sustentada', 6] };
const FF_PAS_AUX = ['defesa', 'rd', 'tr', 'pericia', 'desloc', 'cd', 'ataque', 'negrd', 'critico', 'cac', 'dist'];
const FF_TIPOS = [['dano', 'Dano'], ['auxiliar', 'Auxiliar'], ['curativo', 'Curativo'], ['passivo', 'Passivo'], ['especial', 'Especial']];
const FF_ESPS = [['', 'Nenhum'], ['destrutivo', 'Destrutivo (p. 213)'], ['cataclismico', 'Cataclísmico (p. 213)'], ['continuo', 'Dano Contínuo (p. 214)'], ['multiplos', 'Múltiplos Disparos (p. 215)'], ['vampirico', 'Vampírico (p. 215)']];
const FF_SUBS = [['golpeador', 'Golpeador (p. 233)'], ['alma', 'Dano na Alma (p. 234)'], ['itens', 'Criação de Itens de Custo (p. 229)'], ['shikigami', 'Criação de Shikigami (p. 230)'], ['transformacao', 'Transformação (p. 231)'], ['invisibilidade', 'Invisibilidade (p. 232)']];
const FF_MEL = [['ajuste', 'Ajuste de Alvos', 1], ['alcance', 'Aumento de Alcance', 1], ['dano', 'Aumento de Dano', 2], ['precisao', 'Aumento de Precisão', 2], ['sustento', 'Conversão de Sustento', 1], ['area', 'Expansão de Área', 2], ['dificuldade', 'Potencialização de Dificuldade', 2], ['efeito', 'Potencialização de Efeito', 1]]; /* p. 323 */
const FF_INV = [['morte', 'Causa morte instantânea sem requisito extremo nem permissão do Narrador'], ['acoes', 'Dá ações extras (Comum, Bônus ou Movimento) sem uso restrito'], ['esquiva', 'Garante porcentagem de esquiva'], ['imunidade', 'É passivo e "anula imunidade"'], ['anula', 'Anula um ataque ou ação por completo sem teste (permitido só no Nível 5)'], ['pe', 'Recupera PE ou reduz o custo de algo que já existe']]; /* p. 238 */
const FF_FB_KINDS = [['tipo', 'Todo dano é do tipo'], ['res', 'Todo feitiço de dano usa'], ['proibe', 'A técnica não permite'], ['nota', 'Outra regra (confira à mão)']];
const FF_PROIBE = [['area', 'feitiços em área'], ['unico', 'feitiços de alvo único'], ['bonus', 'Ação Bônus'], ['completa', 'Ação Completa'], ['reacao', 'Reação'], ['ritual', 'conjuração em ritual'], ['curativo', 'feitiços curativos'], ['passivo', 'feitiços passivos'], ['auxiliar', 'feitiços auxiliares'], ['especial', 'feitiços especiais']];

/* ---------- utilidades ---------- */
const ffNorm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const ffNum = v => String(Math.round(v * 100) / 100).replace('.', ',');
const ffM = v => typeof v === 'number' ? ffNum(v) + ' m' : String(v);
const ffDado = d => d ? d[0] + 'd' + d[1] : '';
const ffMedia = d => d ? d[0] * (d[1] + 1) / 2 : 0;
function ffMediaExpr(x) { const r = String(x || '').replace(/\s+/g, '').replace(/−/g, '-'); let t = 0, m, ok = false; const re = /([+-]?)(\d*)d(\d+)|([+-]?)(\d+)/g; while ((m = re.exec(r))) { ok = true; if (m[3]) t += (m[1] === '-' ? -1 : 1) * (+m[2] || 1) * (+m[3] + 1) / 2; else t += (m[4] === '-' ? -1 : 1) * +m[5]; } return ok ? t : null; }
const ffIdx = s => s.nivel === 'TM' ? 6 : clamp(+s.nivel || 0, 0, 5);
const ffNvNome = i => i === 6 ? 'Técnica Máxima' : 'Nível ' + i;
const ffSel = (v, opts) => opts.map(([k, l]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');

/* ---------- a receita do feitiço ---------- */
function ffNovo() {
  return { v: 1, nome: '', tipo: 'dano', nivel: 1, tmN5: false, tmNivel: '', alvo: 'unico', forma: 'esfera', linhaLarg: 0, linhaAcum: '', res: 'tr', trAttr: 'Reflexos', acao: 'comum', esp: '', contModo: 'sustentado', disparos: 1, destIgn: false, destMorte: false,
    req: '', reqTxt: '', troca: { acerto: 0, alcance: 0, cd: 0, alcArea: 0 }, conds: [], soCond: false, empurra: 0, tipoDano: '', conj: 'normal', mel: { ajuste: 0, alcance: 0, dano: 0, precisao: 0, sustento: 0, area: 0, dificuldade: 0, efeito: 0 }, melPropria: '', ritCD0: '',
    auxAlc: 'padrao', auxAcao: 'padrao', auxConc: '', efeitos: [{ ef: 'defesa', nivel: 1, dur: 'imediata', acao: '', umAtaque: false, rod: 2, tipos: 0 }], er: false, curaConds: [], curaTodas: false,
    pasEf: 'durante', espSub: 'golpeador', golpes: 1, transfAcao: 'comum', transfDur: 'sustentada', invTecnica: false, invAnula: '', itensTxt: '', desc: '', regra: '', varDe: '', durGeral: '', durTxt: '', perm: { k: '', q: 0, de: '' }, inv: { morte: false, acoes: false, esquiva: false, imunidade: false, anula: false, pe: false } };
}
/* segurança: só chaves conhecidas, com o tipo certo, textos com limite */
function ffNormaliza(o) {
  const d = ffNovo(); if (!o || typeof o !== 'object' || Array.isArray(o)) return d;
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const int = (v, a, b, p) => { const x = Math.round(+v); return Number.isFinite(x) ? clamp(x, a, b) : p; };
  const en = (v, L, p) => L.includes(v) ? v : p;
  d.nome = str(o.nome, 80); d.tipo = en(o.tipo, FF_TIPOS.map(t => t[0]), 'dano');
  d.nivel = o.nivel === 'TM' ? 'TM' : int(o.nivel, 0, 5, 1); d.tmN5 = !!o.tmN5; d.tmNivel = o.tmNivel === '' || o.tmNivel == null ? '' : int(o.tmNivel, 0, 10, '');
  d.alvo = en(o.alvo, ['unico', 'area'], 'unico'); d.forma = en(o.forma, ['esfera', 'cone', 'quadrado', 'cilindro', 'linha'], 'esfera'); d.linhaLarg = int(o.linhaLarg, 0, 10, 0); d.linhaAcum = en(o.linhaAcum, ['', 'nao', 'sim'], '');
  d.res = en(o.res, ['tr', 'ataque'], 'tr'); d.trAttr = en(o.trAttr, TRS.map(t => t[0]), 'Reflexos'); d.acao = en(o.acao, ['comum', 'completa', 'bonus', 'reacao'], 'comum');
  d.esp = en(o.esp, FF_ESPS.map(t => t[0]), ''); d.contModo = en(o.contModo, ['sustentado', 'concentrado'], 'sustentado'); d.disparos = int(o.disparos, 1, 12, 1); d.destIgn = !!o.destIgn; d.destMorte = !!o.destMorte;
  d.req = en(o.req, ['', ...Object.keys(FF_REQ)], ''); d.reqTxt = str(o.reqTxt, 500);
  const t = o.troca || {}; d.troca = { acerto: int(t.acerto, -12, 12, 0), alcance: int(t.alcance, -12, 12, 0), cd: int(t.cd, -12, 12, 0), alcArea: int(t.alcArea, -12, 12, 0) };
  d.conds = (Array.isArray(o.conds) ? o.conds : []).slice(0, 8).map(c => { const g = en(c && c.g, Object.keys(FF_CONDS), 'fraca'); return { g, n: en(c && c.n, ffCondNomes(g), FF_CONDS[g][0]) }; });
  d.soCond = !!o.soCond; d.empurra = int(o.empurra, 0, 12, 0); d.tipoDano = str(o.tipoDano, 40); d.conj = en(o.conj, ['normal', 'ritual', 'estendido'], 'normal');
  const m = o.mel || {}; FF_MEL.forEach(([k, , mx]) => { d.mel[k] = int(m[k], 0, 5, 0); }); d.melPropria = str(o.melPropria, 500); d.ritCD0 = o.ritCD0 === '' || o.ritCD0 == null ? '' : int(o.ritCD0, 0, 60, '');
  d.auxAlc = en(o.auxAlc, ['padrao', 'proprio'], 'padrao'); d.auxAcao = en(o.auxAcao, ['padrao', 'completa'], 'padrao'); d.auxConc = en(o.auxConc, ['', 'alvos', 'efeito'], '');
  const ef = (Array.isArray(o.efeitos) ? o.efeitos : []).slice(0, 8).map(e => ({ ef: en(e && e.ef, Object.keys(FF_AUX), 'defesa'), nivel: e && e.nivel === 'TM' ? 'TM' : int(e && e.nivel, 0, 5, 1), dur: en(e && e.dur, Object.keys(FF_DUR), 'imediata'), acao: en(e && e.acao, ['', 'comum', 'bonus', 'reacao'], ''), umAtaque: !!(e && e.umAtaque), rod: int(e && e.rod, 1, 7, 2), tipos: int(e && e.tipos, 0, 14, 0) }));
  d.efeitos = ef.length ? ef : d.efeitos; d.er = !!o.er;
  d.curaConds = (Array.isArray(o.curaConds) ? o.curaConds : []).slice(0, 8).map(c => { const g = en(c && c.g, Object.keys(FF_CONDS), 'fraca'); return { g, n: en(c && c.n, ffCondNomes(g), FF_CONDS[g][0]) }; }); d.curaTodas = !!o.curaTodas;
  d.pasEf = en(o.pasEf, ['durante', 'apos', 'fixo', 'niveis', 'atributo', 'regen', ...FF_PAS_AUX.map(k => 'aux:' + k)], 'durante');
  d.espSub = en(o.espSub, FF_SUBS.map(x => x[0]), 'golpeador'); d.golpes = int(o.golpes, 1, 8, 1); d.transfAcao = en(o.transfAcao, ['comum', 'bonus', 'completa'], 'comum'); d.transfDur = en(o.transfDur, ['sustentada', 'duradoura', 'cena'], 'sustentada');
  d.invTecnica = !!o.invTecnica; d.invAnula = str(o.invAnula, 500); d.itensTxt = str(o.itensTxt, 500); d.desc = str(o.desc, 4000);
  d.regra = str(o.regra, 3000); d.varDe = str(o.varDe, 80); d.durGeral = en(o.durGeral, FF_DURG.map(x => x[0]), ''); d.durTxt = str(o.durTxt, 200);
  const pm = o.perm || {}; d.perm = { k: en(pm.k, FF_PERM.map(x => x[0]), ''), q: int(pm.q, 0, 60, 0), de: str(pm.de, 60) };
  const iv = o.inv || {}; FF_INV.forEach(([k]) => { d.inv[k] = !!iv[k]; });
  return d;
}

/* ---------- contexto da ficha ligada ---------- */
function ffFicha() { const c = FF.ficha && ent(FF.ficha); return c && c.kind === 'char' ? c : null; }
function ffCtx(c) {
  if (!c) return null; let k; try { k = calcChar(c); } catch (e) { return null; }
  const n = k.n || 1, maxNv = n >= 17 ? 5 : n >= 13 ? 4 : n >= 9 ? 3 : n >= 5 ? 2 : 1; /* p. 199 */
  const apts = (c.aptidoes || []).map(a => ffNorm(a.n));
  const er = (+(c.apt || {}).ER || 0) > 0 || apts.some(a => a === 'energia reversa');
  const tm = apts.some(a => a === 'tecnica maxima');
  return { nome: c.nome || 'Sem nome', n, maxNv, cd: k.cdTec ? k.cdTec.total : null, atk: k.atkTec ? k.atkTec.total : null, bt: k.bt, er, tm, prest: k.per && k.per['Prestidigitação'] ? k.per['Prestidigitação'].total : null, peName: k.peName || 'PE', semTec: c.origem === 'semtecnica' || c.origem === 'restringido', feits: (c.feiticos || []).map(f => [String(f.nome || ''), f.nivel]) };
}

/* ---------- o motor: calcula tudo a partir da receita ---------- */
function ffCalc(s0, cx) {
  const s = ffNormaliza(s0); cx = cx || null;
  const R = { s, tipo: s.tipo, custo: 0, dados: null, fixo: 0, expr: '', media: null, rotulo: 'Dano', alc: null, alcTxt: '', area: null, areaTxt: '', res: '', resTxt: '', acao: 'Comum', acoes: 1, linhas: [], avisos: [], livres: [], fatos: [], conds: [], efeitos: [], extra: '', continuo: null, disparos: 1, cdBonus: 0, atkBonus: 0, sustento: '', duracao: '', peMax: 0, cura: false };
  const lin = (t, p) => R.linhas.push([t, p || '']), av = (t, p) => R.avisos.push([t, p || '']), livre = (t, p) => R.livres.push([t, p || '']), fato = (k, v) => R.fatos.push([k, v]);
  const i0 = ffIdx(s); let i = i0;
  const tmN5 = i0 === 6 && (cx ? cx.maxNv === 4 : s.tmN5);
  if (tmN5) i = 5;
  R.i = i; R.i0 = i0;
  const L = i <= 5 ? i : (s.tmNivel === '' ? null : +s.tmNivel);
  R.L = L;
  const precisaL = (o, p) => { if (L != null) return L; livre(`${o}: a fórmula usa o nível do feitiço e o livro não dá um número para a Técnica Máxima. Sem regra no livro: decisão do Narrador (informe o nível usado nas fórmulas)`, p); R.pedeTM = true; return null; };
  if (i0 === 6 && i === 6 && L != null) lin(`Técnica Máxima tratada como nível ${L} nas fórmulas: decisão do Narrador (o livro só fixa "Nível 6" para Shikigami)`, 230);
  /* custo */
  if (s.tipo === 'passivo') { R.custo = 0; }
  else { R.custo = FF_CUSTO[i0]; lin(`Custo: ${R.custo} PE (${ffNvNome(i0)})`, i0 === 6 ? 194 : 199); }
  if (tmN5) lin('Técnica Máxima com acesso só ao Nível 4: usa os valores do Nível 5 (o custo continua 25 PE)', 194);
  if (i0 === 6) { lin('Técnica Máxima: depois de usar, espere 6 − metade do BT rodadas' + (cx ? ` (${6 - Math.floor(cx.bt / 2)} rodadas para esta ficha)` : ''), 194); if (cx && !cx.tm) av('A ficha ligada não tem a aptidão Técnica Máxima (pré-requisito: Mestre em Feitiçaria e conjurar Nível 4)', 194); }
  if (cx) { if (cx.semTec) av('Esta ficha não tem técnica amaldiçoada: Restringidos e Sem Técnica não criam Feitiços', 37); else if (i0 <= 5 && i0 > cx.maxNv) av(`Personagem de nível ${cx.n} só acessa Feitiços até o Nível ${cx.maxNv}`, 199); else if (i0 === 6 && cx.maxNv < 4) av(`Técnica Máxima pede acesso a Feitiços de Nível 4 (a ficha acessa até o Nível ${cx.maxNv})`, 194); }
  /* requisito */
  if (s.req && !s.reqTxt.trim()) av('Descreva o requisito: ele é definido pelo Narrador e pelo Jogador em conjunto', 201);
  /* tipo */
  if (s.tipo === 'dano') ffDano(s, R, 'dano', { lin, av, livre, fato, precisaL }, cx);
  else if (s.tipo === 'curativo') ffCura(s, R, { lin, av, livre, fato, precisaL }, cx);
  else if (s.tipo === 'auxiliar') ffAux(s, R, { lin, av, livre, fato, precisaL }, cx);
  else if (s.tipo === 'passivo') ffPassivo(s, R, { lin, av, livre, fato, precisaL }, cx);
  else ffEspecial(s, R, { lin, av, livre, fato, precisaL }, cx);
  /* ritual (p. 321-323) */
  ffRitual(s, R, { lin, av, livre, fato, precisaL }, cx);
  ffGeral(s, R, { lin, av, livre, fato, precisaL }, cx);
  /* validador (p. 238) */
  FF_INV.forEach(([k, t]) => { if (!s.inv[k]) return; if (k === 'anula' && i >= 5) { lin('Anular ataque ou ação sem teste: permitido no Nível 5', 238); return; } av('Feitiço inviável: ' + t.charAt(0).toLowerCase() + t.slice(1), 238); });
  /* expressão rolável e métricas */
  if (R.dados && R.dados[0] > 0) { R.expr = ffDado(R.dados) + (R.fixo ? '+' + R.fixo : ''); R.media = ffMedia(R.dados) * R.disparos + R.fixo * R.disparos; }
  else if (R.expr) R.media = ffMediaExpr(R.expr);
  if (R.media != null && R.ritDano) R.mediaRit = R.media + R.ritDano;
  R.porPE = R.media != null && R.custo > 0 ? R.media / R.custo : null;
  R.porAcao = R.media != null && R.acoes > 0 ? R.media / R.acoes : null;
  R.porMetro = R.media != null && typeof R.alc === 'number' && R.alc > 0 ? R.media / R.alc : null;
  R.ok = !R.avisos.length;
  return R;
}

/* o que vale para qualquer tipo: Variação de Liberação (p. 200), duração geral (p. 203) e a regra própria */
function ffGeral(s, R, h, cx) {
  const { lin, av, livre } = h, i0 = R.i0;
  R.regra = s.regra.trim(); R.varDe = s.varDe.trim();
  if (R.varDe) {
    lin(`Variação de Liberação de “${R.varDe}”: o mesmo feitiço usado em outro nível; ocupa o lugar de um feitiço novo`, 200);
    lin('Características que consideram o nível do feitiço usam o nível do feitiço base', 200);
    const b = cx && cx.feits ? cx.feits.find(f => ffNorm(f[0]) === ffNorm(R.varDe)) : null;
    if (cx && cx.feits && !b) av(`A ficha não tem um feitiço chamado “${R.varDe}” para ser a base desta Variação de Liberação`, 200);
    const bn = b ? (b[1] === 'Máx' || b[1] === 'TM' ? 6 : +b[1]) : NaN;
    if (Number.isFinite(bn) && i0 < bn) av(`Uma Variação de Liberação não pode ser de nível menor que o feitiço base (${ffNvNome(bn)})`, 200);
  }
  if (s.durGeral && s.tipo !== 'auxiliar' && s.tipo !== 'passivo') {
    const nm = (FF_DURG.find(x => x[0] === s.durGeral) || ['', ''])[1];
    if (!R.duracao) R.duracao = nm + (s.durTxt.trim() ? ` (${s.durTxt.trim()})` : '');
    if (s.durGeral === 'sustentada' || s.durGeral === 'sustconc') {
      if (!R.sustento) { if (R.i <= 5) R.sustento = R.i <= 2 ? '1 PE por rodada' : '2 PE por rodada'; else livre('Sustento da Técnica Máxima: o livro só dá o custo do Nível 0 ao 5', 203); }
      lin('Sustentado: dura enquanto você pagar o sustento; Nível 0 a 2 custa 1 PE por rodada, 3 a 5 custa 2 PE', 203);
    }
    if (s.durGeral === 'concentrada' || s.durGeral === 'sustconc') lin('Concentrado: o feitiço acaba se você perder a concentração', 203);
    if (s.durGeral === 'sustconc') lin('Duas limitações juntas (sustento e concentração): comum em feitiços mais poderosos', 203);
    if (s.durGeral === 'duradoura' && !s.durTxt.trim()) av('Duradoura: diga quanto tempo o efeito dura (minutos, rodadas…)', 203);
    if (s.durGeral === 'variavel') { if (!s.durTxt.trim()) av('Duração variável: diga do que ela depende (por exemplo, a invocação continuar em campo)', 203); else lin('Duração variável: depende de uma condição do próprio feitiço', 203); }
  }
  if (R.regra) livre('Parte deste feitiço segue regra própria, que a Forja não calcula: combine com o Narrador', 204);
}

/* dano (também usado por Golpeador e Dano na Alma) */
function ffDano(s, R, modo, h, cx) {
  const { lin, av, livre, fato, precisaL } = h, i = R.i, L = R.L, esp = modo === 'dano' ? s.esp : '';
  let area = modo === 'dano' && s.alvo === 'area', res = s.res, acao = s.acao;
  if (esp === 'destrutivo' || esp === 'cataclismico') { if (!area) av(`Feitiço ${esp === 'destrutivo' ? 'Destrutivo' : 'Cataclísmico'} sempre é em área`, 213); area = true; }
  if (esp === 'multiplos') { if (area) av('Múltiplos Disparos não pode ser em área', 215); area = false; if (res !== 'ataque') av('Múltiplos Disparos sempre é de Teste de Ataque', 215); res = 'ataque'; }
  if (modo === 'golpe') { res = 'ataque'; }
  if (area && res === 'ataque') { res = 'tr'; lin('Em área a resolução é sempre Teste de Resistência', 206); }
  R.area = null; R.res = res;
  /* dados base */
  let base, pg = 205;
  if (modo === 'golpe') { base = FF_GOLPE[i]; pg = 233; lin(`Dano adicional do Golpeador ${ffNvNome(i)}: ${ffDado(base)} (após o ataque, não multiplica no crítico)`, 233); }
  else if (modo === 'alma') { base = FF_ALMA[i]; pg = 234; lin(`Dano na Alma ${ffNvNome(i)}: ${ffDado(base)}`, 234); if (s.alvo === 'area') av('Dano na Alma não pode ser em área', 234); }
  else if (area) { base = FF_AREAD[i]; pg = 206; if (!base) { av('Nível 0 não tem versão em área', 206); R.dados = null; return; } lin(`Dano em área ${ffNvNome(i)}: ${ffDado(base)}`, 206); }
  else { base = res === 'ataque' ? FF_AT[i] : FF_TR[i]; lin(`Dano em alvo único ${ffNvNome(i)} (${res === 'ataque' ? 'Teste de Ataque' : 'Teste de Resistência'}): ${ffDado(base)}`, 205); }
  let n = base[0]; const f = base[1];
  /* ação */
  if (esp === 'destrutivo' || esp === 'cataclismico') { acao = 'completa'; R.acao = 'Ritual Estendido'; R.acoes = 4; }
  if (modo === 'golpe' && !['comum', 'completa'].includes(acao)) { av('Golpeador usa Ação Comum ou Completa', 233); }
  if (acao === 'completa') { const l = precisaL('Ação Completa (+nível em dados)', 207); if (l != null) { n += l; lin(`${esp === 'destrutivo' || esp === 'cataclismico' ? 'Efeitos de Ação Completa na criação' : 'Ação Completa'}: +${l} dados`, esp ? 213 : 207); } if (!esp || (esp !== 'destrutivo' && esp !== 'cataclismico')) { R.acao = 'Completa'; R.acoes = 2; } }
  else if (acao === 'bonus') { const l = precisaL('Ação Bônus (−(1 + nível) dados)', 207); if (l != null) { n -= 1 + l; lin(`Ação Bônus: −${1 + l} dados`, 207); } R.acao = 'Bônus'; R.acoes = 1; }
  else if (acao === 'reacao') { av('Feitiço de Dano não pode ser reduzido para uma Reação', 207); R.acao = 'Reação'; }
  /* requisito */
  if (s.req) { const q = FF_REQ[s.req]; n += q[2]; lin(`Requisito ${q[0]}: +${q[2]} dados (o custo não muda)`, 201); }
  /* dano especial */
  let alcTxt = '', areaMult = 1;
  if (esp === 'destrutivo') {
    if (i < 4) av('Feitiço Destrutivo só pode ser criado como Nível 4 ou superior', 213);
    const l = precisaL('Destrutivo (+nível em dados)', 213); if (l != null) { n += l; lin(`Destrutivo: +${l} dados`, 213); }
    areaMult = 1.5; lin('Destrutivo: área ×1,5, desvantagem no TR, a área vira Terreno Difícil, conjurado sempre como Ritual Estendido', 213);
    if (s.destIgn) { n -= 4; lin('Ignorar Resistências: −4 dados', 213); }
    if (s.destMorte) { if (i < 5) av('Morte Direta só em Feitiço de Nível 5 ou Técnica Máxima', 213); n -= 2; lin('Morte Direta: −2 dados', 213); }
  } else if (s.destIgn || s.destMorte) { av('Ignorar Resistências e Morte Direta só existem em Feitiços Destrutivos', 213); }
  if (esp === 'cataclismico') {
    if (i < 5) av('Feitiço Cataclísmico só pode ser criado como Nível 5 ou superior', 213);
    if (!['dificil', 'impossivel'].includes(s.req)) av('Feitiço Cataclísmico precisa de um requisito Difícil ou maior', 213);
    const l = precisaL('Cataclísmico (+1,5 × nível em dados)', 213); if (l != null) { const a = Math.floor(1.5 * l); n += a; lin(`Cataclísmico: +${a} dados (1,5 × ${l}, arredondado para baixo, p. 365)`, 213); }
    lin('Cataclísmico: área = todo o mapa da cena, raio de 45 m vira Terreno Difícil, ignora Resistências e RD; 1/3 do dano é Perda de Vida em você', 213);
    if (s.conds.length || s.troca.acerto || s.troca.alcance || s.troca.cd || s.troca.alcArea || s.forma === 'linha' || s.empurra || s.linhaLarg) av('Feitiços Cataclísmicos não podem ser modificados de nenhuma forma (trocas, condições, linha)', 213);
  }
  if (esp === 'continuo') { if (i < 1) av('Feitiço de Dano Contínuo deve ser de Nível 1 ou superior', 214); if (!area) { const l = precisaL('Dano Contínuo (−nível em dados)', 214); if (l != null) { n -= l; lin(`Dano Contínuo: −${l} dados`, 214); } } else lin('Dano Contínuo em área: os dados não são reduzidos e a área causa dano no início do turno de quem está nela', 214); }
  if (esp === 'vampirico') { if (acao === 'bonus') av('Feitiço Vampírico deve ser de Ação Comum ou superior', 215); const l = precisaL('Vampírico (−nível em dados)', 215); if (l != null) { n -= l; lin(`Vampírico: −${l} dados`, 215); } }
  /* alcance e área */
  let alc = FF_ALC[i], areaM = null;
  if (modo === 'alma') { alc = FF_ALC[i] / 2; lin(`Alcance do Dano na Alma: metade do alcance de alvo único (${ffM(alc)})`, 234); }
  else if (modo === 'golpe') { alc = null; const l = L; alcTxt = l != null ? `restante do movimento + ${ffM(1.5 * l)}` : 'restante do movimento + 1,5 m × nível'; lin('Alcance do Golpeador: restante do movimento + 1,5 m × nível', 233); if (l == null) precisaL('Alcance do Golpeador', 233); }
  else lin(`Alcance ${ffNvNome(i)}: ${ffM(alc)}`, 205);
  if (area) {
    if (esp === 'cataclismico') { areaM = null; R.areaTxt = 'todo o mapa da cena'; }
    else {
      areaM = FF_AREA[i]; lin(`Área ${ffNvNome(i)}: ${ffM(areaM)}`, 206);
      if (s.forma === 'linha') {
        let mult = 1.5; if (areaMult > 1) { if (s.linhaAcum === 'sim') mult = 2.25; else { mult = 1.5; } livre(`Linha Destrutiva: o livro não diz se o ×1,5 da linha e o ×1,5 do Destrutivo se acumulam (o exemplo Vazio Roxo, p. 212, não acumula). ${s.linhaAcum === 'sim' ? 'Acumulando' : 'Sem acumular'}: decisão do Narrador`, 213); }
        areaM *= mult; lin(`Linha: área ×${ffNum(mult)} e largura de 1,5 m`, 206);
        const ld = FF_LINHA[i]; if (ld != null) { n += ld; lin(`Linha: +${ld} ${ld > 1 ? 'dados' : 'dado'} (fora do limite de customização)`, 206); } else if (i === 6) livre('Dados extras da linha na Técnica Máxima: sem regra no livro, decisão do Narrador', 206);
        if (s.linhaLarg) { areaM -= 4.5 * s.linhaLarg; lin(`Largura +${ffM(1.5 * s.linhaLarg)}: −${ffM(4.5 * s.linhaLarg)} de área`, 206); }
        alc = null; alcTxt = 'a partir de você';
      } else { areaM *= areaMult; if (areaMult > 1) lin(`Área ×1,5 (Destrutivo): ${ffM(areaM)}`, 213); if (s.linhaLarg) av('Largura extra só existe em linha', 206); if (s.forma === 'cone') { alc = null; alcTxt = 'a partir de você (cone)'; } }
    }
  } else if (s.forma === 'linha' && s.alvo === 'area') { /* nada */ }
  /* trocas de aspecto (p. 207): positivo gasta dados, negativo devolve */
  const T = s.troca, l1 = L;
  let dt = 0;
  if (esp === 'cataclismico') { /* já avisado */ }
  else {
    if (T.acerto) { if (res !== 'ataque') av('Trocar dados por acerto só vale em Teste de Ataque', 207); else { dt += T.acerto; R.atkBonus += 2 * T.acerto; lin(`Troca: ${T.acerto > 0 ? '−' : '+'}${Math.abs(T.acerto)} ${Math.abs(T.acerto) > 1 ? 'dados' : 'dado'} → ${T.acerto > 0 ? '+' : '−'}${2 * Math.abs(T.acerto)} no acerto`, 207); if (l1 != null && Math.abs(2 * T.acerto) > 2 * l1) av(`Acerto alterado em no máximo o dobro do nível (±${2 * l1})`, 207); } }
    if (T.cd) { if (res !== 'tr') av('Trocar dados por CD só vale em Teste de Resistência', 207); else { dt += T.cd; R.cdBonus += T.cd; lin(`Troca: ${T.cd > 0 ? '−' : '+'}${Math.abs(T.cd)} ${Math.abs(T.cd) > 1 ? 'dados' : 'dado'} → ${T.cd > 0 ? '+' : '−'}${Math.abs(T.cd)} na CD`, 207); if (l1 != null && Math.abs(T.cd) > 1 + l1) av(`CD alterada em no máximo 1 + nível (±${1 + l1})`, 207); } }
    if (T.alcance) {
      if (modo === 'golpe' && T.alcance < 0) av('Golpeador não pode diminuir o alcance para ganhar dados', 233);
      dt += T.alcance;
      if (area && s.forma === 'linha') { areaM += 4.5 * T.alcance; lin(`Troca: ${T.alcance > 0 ? '−' : '+'}${Math.abs(T.alcance)} ${Math.abs(T.alcance) > 1 ? 'dados' : 'dado'} → ${T.alcance > 0 ? '+' : '−'}${ffM(4.5 * Math.abs(T.alcance))} de área (linha)`, 207); }
      else if (area) { if (alc != null) alc += 6 * T.alcance; if (areaM != null) areaM += 1.5 * T.alcance; lin(`Troca: ${T.alcance > 0 ? '−' : '+'}${Math.abs(T.alcance)} ${Math.abs(T.alcance) > 1 ? 'dados' : 'dado'} → ${T.alcance > 0 ? '+' : '−'}${ffM(6 * Math.abs(T.alcance))} de alcance e ${T.alcance > 0 ? '+' : '−'}${ffM(1.5 * Math.abs(T.alcance))} de área`, 207); }
      else if (alc != null) { alc += 6 * T.alcance; lin(`Troca: ${T.alcance > 0 ? '−' : '+'}${Math.abs(T.alcance)} ${Math.abs(T.alcance) > 1 ? 'dados' : 'dado'} → ${T.alcance > 0 ? '+' : '−'}${ffM(6 * Math.abs(T.alcance))} de alcance`, 207); }
      else if (modo === 'golpe') { lin(`Troca: −${T.alcance} ${T.alcance > 1 ? 'dados' : 'dado'} → +${ffM(6 * T.alcance)} de alcance`, 207); alcTxt += ` + ${ffM(6 * T.alcance)}`; }
    }
    if (T.alcArea) { if (!area || areaM == null || s.forma === 'linha' || alc == null) av('Trocar alcance por área só vale em área com alcance (esfera, quadrado ou cilindro)', 207); else { alc -= 12 * T.alcArea; areaM += 1.5 * T.alcArea; lin(`Troca: ${T.alcArea > 0 ? '−' : '+'}${ffM(12 * Math.abs(T.alcArea))} de alcance → ${T.alcArea > 0 ? '+' : '−'}${ffM(1.5 * Math.abs(T.alcArea))} de área`, 207); } }
    if (dt) { n -= dt; if (l1 != null && Math.abs(dt) > 1 + l1) av(`Dados de dano alterados por trocas em no máximo 1 + nível (±${1 + l1}; agora ${dt > 0 ? '−' : '+'}${Math.abs(dt)})`, 207); if (l1 == null) precisaL('Limite das trocas (1 + nível)', 207); }
  }
  if (alc != null && alc <= 0) av('O alcance ficou em 0 m ou menos', 207);
  if (areaM != null && areaM <= 0) av('A área ficou em 0 m ou menos', 207);
  R.alc = alc; R.alcTxt = alc != null ? ffM(alc) : alcTxt;
  if (areaM != null) { R.area = areaM; const fm = { esfera: 'Esfera', cone: 'Cone', quadrado: 'Quadrado', cilindro: 'Cilindro', linha: 'Linha' }[s.forma]; R.areaTxt = s.forma === 'linha' ? `${fm} de ${ffM(areaM)} × ${ffM(1.5 + 1.5 * s.linhaLarg)}` : `${fm} de ${ffM(areaM)}`; }
  /* condições (p. 208-211) */
  const n0 = n; let red = 0; const gmax = i === 0 ? 0 : i >= 4 ? 4 : i; /* quantos grupos o nível libera */
  if (s.conds.length) {
    if (i === 0) av('Feitiços de Nível 0 não podem aplicar condições', 208);
    const lmax = L; if (lmax != null && s.conds.length > lmax) av(`Um Feitiço causa no máximo ${lmax} ${lmax === 1 ? 'condição' : 'condições'} (igual ao nível)`, 208); if (lmax == null) precisaL('Número máximo de condições (igual ao nível)', 208);
    let acima = 0;
    s.conds.forEach(c => {
      const gi = FF_GRUPOS.findIndex(g => g[0] === c.g), G = FF_GRUPOS[gi]; red += G[2];
      let dur = FF_CDUR[i][gi], acimaDesta = false;
      if (gi + 1 > gmax) { if (s.soCond && gi + 1 === gmax + 1 && i > 0) { acima++; acimaDesta = true; } else if (i > 0) av(`${c.n} é condição ${G[1].toLowerCase()}: o ${ffNvNome(i)} ${i === 1 ? 'só aplica condições fracas' : i === 2 ? 'aplica condições fracas e médias' : 'aplica condições até fortes'}`, 208); }
      let durTxt;
      if (c.n === 'Sangramento') { durTxt = c.g === 'extrema' ? 'até um sucesso crítico no TR' : 'até um sucesso no TR'; lin(`Sangramento ${G[1].toLowerCase().replace(/a$/, 'o')}: ${FF_SANG[c.g]} de perda de vida por rodada, −${G[2]} ${G[2] > 1 ? 'dados' : 'dado'}, ${durTxt}`, 211); }
      else {
        if (acimaDesta) dur = 1; else if (dur == null) dur = '—'; else if (s.soCond && gi < 3 && typeof dur === 'number') dur += 1;
        durTxt = dur === 'Cena' ? 'cena (até passar na CD)' : dur === '—' ? '—' : `${dur} ${dur === 1 ? 'rodada' : 'rodadas'}`;
        if (c.n === 'Caído') durTxt += '; sai com uma ação de movimento'; if (c.n === 'Desmembramento') durTxt = 'costuma ser permanente';
        lin(`${c.n} (condição ${G[1].toLowerCase()}): −${G[2]} ${G[2] > 1 ? 'dados' : 'dado'}, dura ${durTxt}${acimaDesta ? ' (acima do nível: sempre 1 rodada)' : s.soCond && gi < 3 ? ' (+1 rodada: feitiço só de condição)' : ''}`, 208);
      }
      R.conds.push({ n: c.n, g: G[1], red: G[2], dur: durTxt, sang: c.n === 'Sangramento' ? FF_SANG[c.g] : '' });
    });
    if (acima > 1) av('Feitiço só de condição: só uma condição pode ser de nível acima do normal', 208);
    if (res === 'ataque') lin('Em Teste de Ataque, o alvo acertado faz um TR contra as condições', 208); else lin('Em Teste de Resistência, as condições valem na falha; o alvo repete o TR no fim de cada turno dele', 208);
  }
  if (s.empurra) { red += s.empurra; lin(`Empurrar: −${s.empurra} ${s.empurra > 1 ? 'dados' : 'dado'} → ${ffM(6 * s.empurra)} (metade no sucesso do TR)`, 211); }
  n -= red;
  if (s.soCond) {
    if (!s.conds.length) av('Feitiço só de condição precisa de pelo menos uma condição', 208);
    if (n < 0) av(`As condições pedem ${red} dados, mas o feitiço teria só ${n0}`, 208);
    lin('Feitiço só de condição: não causa dano; conta como um nível acima para escolher condições', 208);
    R.dados = null; R.rotulo = 'Condições';
  } else {
    if (n < 1) av('Um Feitiço deve causar no mínimo 1 dado de dano', 207);
    R.dados = [Math.max(0, n), f];
  }
  /* múltiplos, contínuo, vampírico */
  if (esp === 'multiplos' && R.dados) {
    const l = precisaL('Divisão dos disparos (até nível + 1)', 215), k = s.disparos;
    if (l != null && k > l + 1) av(`Múltiplos Disparos divide em no máximo ${l + 1} disparos (nível + 1)`, 215);
    const per = Math.floor(R.dados[0] / k); if (per < 1) av('Cada disparo precisa de pelo menos 1 dado', 215);
    if (k > 1) { R.dados = [Math.max(per, 0), f]; R.disparos = k; lin(`Múltiplos Disparos: ${k} disparos de ${per}d${f} (dados ÷ ${k}, para baixo); concentrados num alvo, somam ${per * k}d${f}`, 215); }
    lin('Múltiplos Disparos conta como em área para todos os efeitos', 215);
  }
  if (esp === 'continuo' && R.dados) {
    const c = Math.floor(R.dados[0] / 2); R.continuo = c > 0 ? `${c}d${f}` : ''; if (!c) av('O dano contínuo ficou sem dados', 214);
    lin(`Dano contínuo por rodada: metade dos dados (${c}d${f}); ${s.contModo === 'sustentado' ? 'Sustentado, custo de sustento = nível' + (L != null ? ` (${L} PE por rodada)` : '') : 'Concentrado: dura até a concentração cessar'}`, 214);
    if (s.contModo === 'sustentado') { R.sustento = L != null ? `${L} PE por rodada` : 'nível do feitiço por rodada'; if (L == null) precisaL('Custo de sustento do Dano Contínuo', 214); } else R.duracao = 'Concentrado';
    if (!area) lin('Só aplica o dano contínuo se o alvo falhar no TR ou for acertado', 214);
  }
  if (esp === 'vampirico') lin('Vampírico: cura 1/3 do dano causado (PV temporários sem Energia Reversa); uma vez por rodada', 215);
  /* resolução */
  if (res === 'tr') { R.resTxt = `TR de ${s.trAttr}${cx && cx.cd != null ? ` · CD ${cx.cd + R.cdBonus}` : R.cdBonus ? ` · CD ${R.cdBonus > 0 ? '+' : ''}${R.cdBonus}` : ''}`; lin(i === 0 && !area ? 'Nível 0 com TR: sucesso anula o dano' : 'TR: sucesso reduz o dano à metade', area ? 206 : 205); if (esp === 'destrutivo') R.resTxt += ' (com desvantagem)'; }
  else { R.resTxt = `Teste de Ataque${cx && cx.atk != null ? ` · ${sig(cx.atk + R.atkBonus)}` : R.atkBonus ? ` · ${sig(R.atkBonus)}` : ''}`; lin('Teste de Ataque: dano total no acerto, nada no erro', 205); }
  if (modo === 'golpe') {
    R.resTxt = 'Ataque (ação Atacar) com a arma ou desarmado' + (R.atkBonus ? ` · ${sig(R.atkBonus)}` : ''); lin('Golpeador: sempre teste de ataque, conta como a ação Atacar; uma vez por rodada', 233);
    if (s.golpes > 1) { if (i < 3) av('Mais de um golpe só a partir do Nível 3', 233); const mx = i <= 5 ? i - 1 : null; if (mx != null && s.golpes > mx) av(`O ${ffNvNome(i)} faz até ${mx} golpes`, 233); if (mx == null) livre('Número máximo de golpes na Técnica Máxima: o livro só vai até o Nível 5 (4 golpes). Sem regra no livro: decisão do Narrador', 233); if (R.dados) { const per = Math.floor(R.dados[0] / s.golpes); R.dados = [per, f]; R.disparos = s.golpes; const pen = i === 6 ? 2 : 3; lin(`${s.golpes} golpes de ${per}d${f}; −${pen} no acerto por golpe depois do primeiro (cumulativo)`, 233); } }
  }
}

function ffCura(s, R, h, cx) {
  const { lin, av, livre, fato, precisaL } = h, i = R.i, L = R.L; R.rotulo = 'Cura'; R.cura = true;
  const area = s.alvo === 'area', tb = area ? FF_CURAA : FF_CURAU;
  if (!tb[i]) { av('Feitiços de Nível 0 não podem curar', 228); return; }
  let n = tb[i][0]; const f = tb[i][1];
  lin(`Cura ${area ? 'em área' : 'em alvo único'} ${ffNvNome(i)}: ${ffDado(tb[i])}`, 228);
  if (s.acao !== 'comum') livre('Mudar a ação de um Feitiço Curativo: o livro só diz "por padrão, Ação Comum". Sem regra no livro: decisão do Narrador', 228);
  if (s.req) livre('Requisito em Feitiço Curativo: o livro só dá o bônus para Dano (dados) e Auxiliar (PE). Sem regra no livro: decisão do Narrador', 201);
  let alc = FF_ALC[i], areaM = area ? FF_AREA[i] : null; lin(`Alcance ${ffNvNome(i)}: ${ffM(alc)}`, 205); if (area) lin(`Área ${ffNvNome(i)}: ${ffM(areaM)}`, 206);
  const T = s.troca;
  if (T.alcance) { n -= T.alcance; alc += 6 * T.alcance; if (area) areaM += 1.5 * T.alcance; lin(`Troca (mesma proporção dos ofensivos): ${T.alcance > 0 ? '−' : '+'}${Math.abs(T.alcance)} ${Math.abs(T.alcance) > 1 ? 'dados' : 'dado'} → ${T.alcance > 0 ? '+' : '−'}${ffM(6 * Math.abs(T.alcance))} de alcance${area ? ` e ${T.alcance > 0 ? '+' : '−'}${ffM(1.5 * Math.abs(T.alcance))} de área` : ''}`, 228); if (L != null && Math.abs(T.alcance) > 1 + L) av(`Dados alterados por trocas em no máximo 1 + nível (±${1 + L})`, 207); }
  if (T.alcArea) { if (!area) av('Trocar alcance por área só vale em área', 207); else { alc -= 12 * T.alcArea; areaM += 1.5 * T.alcArea; lin(`Troca: ${T.alcArea > 0 ? '−' : '+'}${ffM(12 * Math.abs(T.alcArea))} de alcance → ${T.alcArea > 0 ? '+' : '−'}${ffM(1.5 * Math.abs(T.alcArea))} de área`, 207); } }
  if (T.acerto || T.cd) av('Feitiço Curativo não tem acerto nem CD para trocar', 228);
  s.curaConds.forEach(c => { const G = FF_GRUPOS.find(g => g[0] === c.g); n -= G[2]; lin(`Remove ${c.n} (condição ${G[1].toLowerCase()}): −${G[2]} ${G[2] > 1 ? 'dados' : 'dado'} de cura`, 228); R.conds.push({ n: c.n, g: G[1], red: G[2], dur: 'removida ao curar' }); });
  if (s.curaTodas) { if (i < 5) av('Curar todas as condições pede Nível 5 ou superior', 228); n -= 13; lin('Cura todas as condições (e um Ferimento Complexo): −13 dados', 228); }
  if (n < 1) av('A cura precisa de pelo menos 1 dado', 228);
  R.dados = [Math.max(0, n), f]; R.alc = alc; R.alcTxt = ffM(alc); if (area) { R.area = areaM; R.areaTxt = `Área de ${ffM(areaM)}`; }
  const er = cx ? cx.er : s.er; if (!er) { R.rotulo = 'PV temporários'; lin('Sem Energia Reversa: a cura vira pontos de vida temporários', 228); } else lin('Com Energia Reversa: recupera pontos de vida', 228);
  if (alc <= 0) av('O alcance ficou em 0 m ou menos', 207);
}

function ffAuxValor(e, s, R, h) {
  const { lin, av, livre, precisaL } = h, A = FF_AUX[e.ef], ei = e.nivel === 'TM' ? 6 : +e.nivel, col = FF_DUR[e.dur][1];
  let v = A[col][ei]; const nm = A[0], pg = A[1];
  const Le = ei <= 5 ? ei : (s.tmNivel === '' ? null : +s.tmNivel);
  const pl = (o) => { if (Le != null) return Le; livre(`${nm} (${o}): sem número de nível para a Técnica Máxima. Sem regra no livro: decisão do Narrador`, pg); R.pedeTM = true; return null; };
  if (v == null) { av(`${nm}: não existe versão ${FF_DUR[e.dur][0]} no ${ffNvNome(ei)}`, pg); return { txt: '—', v: null }; }
  lin(`${nm} ${FF_DUR[e.dur][0]} ${ffNvNome(ei)}: ${ffAuxFmt(A[3], v)}`, pg);
  let acao = e.acao || A[2]; const num = typeof v === 'number', dado = typeof v === 'string' && /^\d+d\d+$/.test(v);
  const mods = [];
  if (e.ef === 'tr' && e.dur === 'imediata') { if (acao !== 'reacao') lin(`${nm} Imediato usa uma Reação`, pg); acao = 'reacao'; }
  if (e.ef === 'defesa' && ei === 5 && e.dur === 'imediata' || e.ef === 'defesa' && ei === 6 && e.dur === 'imediata') { acao = 'reacao'; lin('Esquiva Garantida sempre usa Reação', pg); }
  if (acao !== A[2]) {
    const ok = { defesa: ['bonus', 'reacao'], rd: ['bonus', 'reacao'], tr: ['comum', 'reacao'], pericia: ['comum'], durante: ['comum'], apos: ['comum'], fixo: ['comum'], niveis: ['comum'], negrd: ['bonus'], cd: ['comum'], ataque: ['comum'] }[e.ef] || [];
    if (!ok.includes(acao) && !(e.ef === 'tr' && acao === 'reacao') && !(e.ef === 'defesa' && acao === 'reacao' && (ei >= 5))) av(`${nm}: o livro não traz a troca para ${{ comum: 'Ação Comum', bonus: 'Ação Bônus', reacao: 'Reação' }[acao]}`, pg);
    else if (num || dado) {
      if (e.ef === 'defesa' && acao === 'reacao') { if (e.dur !== 'imediata') av('Defesa como Reação só no efeito Imediato', pg); else { v = Math.floor(v * 1.5); mods.push(['Reação: ×1,5 (só um golpe)', pg]); } }
      if (e.ef === 'defesa' && acao === 'bonus') { const l = pl('Ação Bônus'); if (l != null) { v -= Math.floor(l / 2); mods.push([`Ação Bônus: −${Math.floor(l / 2)} (metade do nível)`, pg]); } }
      if (e.ef === 'rd' && acao === 'bonus') { const l = pl('Ação Bônus'); if (l != null) { v -= l; mods.push([`Ação Bônus: −${l}`, pg]); } }
      if (e.ef === 'rd' && acao === 'reacao') { v *= 2; mods.push(['Reação: ×2 (só um golpe)', pg]); }
      if ((e.ef === 'tr' || e.ef === 'cd') && acao === 'comum') { if (e.ef === 'tr' && e.dur === 'imediata') av('Bônus em TR Imediato usa Reação', pg); else { const l = pl('Ação Comum'); if (l != null) { v += l - 1; mods.push([`Ação Comum: +${l - 1} (nível − 1)`, pg]); } } }
      if (e.ef === 'pericia' && acao === 'comum') { const l = pl('Ação Comum'); if (l != null) { const a = Math.max(1, l - 1); v += a; mods.push([`Ação Comum: +${a} (nível − 1, mínimo 1)`, pg]); } }
      if ((e.ef === 'durante' || e.ef === 'apos') && acao === 'comum') { if (e.umAtaque) av('Não dá para usar o bônus de Imediata com a conjuração aumentada para Ação Comum', pg); const l = pl('Ação Comum'); if (l != null) { const [a, b] = v.split('d').map(Number); v = `${a + Math.floor(l / 2)}d${b}`; mods.push([`Ação Comum: +${Math.floor(l / 2)} dados (nível ÷ 2)`, pg]); } }
      if (e.ef === 'fixo' && acao === 'comum') { if (e.umAtaque) av('Não dá para usar o bônus de Imediata com Ação Comum', pg); const l = pl('Ação Comum'); if (l != null) { v += 2 * l; mods.push([`Ação Comum: +${2 * l} (dobro do nível)`, pg]); } }
      if (e.ef === 'niveis' && acao === 'comum') { if (e.umAtaque) av('Não dá para usar o bônus de Imediata com Ação Comum', pg); const l = pl('Ação Comum'); if (l != null) { v += l; mods.push([`Ação Comum: +${l} níveis`, pg]); } }
      if (e.ef === 'negrd' && acao === 'bonus') { const l = pl('Ação Bônus'); if (l != null) { v -= l; mods.push([`Ação Bônus: −${l}`, pg]); } }
      if (e.ef === 'ataque' && acao === 'comum') { if (e.dur === 'imediata') av('Bônus de ataque Imediato não pode ir para Ação Comum ou Completa', pg); else { v += 2; mods.push(['Ação Comum: +2', pg]); } }
    }
  }
  if (e.umAtaque) {
    if (e.dur !== 'imediata') av(`${nm}: "um ataque só" é opção do efeito Imediato`, pg);
    else if (e.ef === 'durante' || e.ef === 'apos') { if (dado) { const [a, b] = v.split('d').map(Number); v = `${a * 2}d${b}`; mods.push(['Um ataque só: dados ×2', pg]); } }
    else if (e.ef === 'fixo') { v *= 2; mods.push(['Um ataque só: ×2', pg]); }
    else if (e.ef === 'niveis') { v = Math.floor(v * 1.5); mods.push(['Um ataque só: ×1,5 (para baixo)', pg]); }
    else if (e.ef === 'critico') { if (ei === 5) { v = 'crítico garantido'; mods.push(['Um ataque só no Nível 5: crítico garantido', pg]); } else if (ei === 6) { v = 'crítico garantido nos próximos 3 golpes'; mods.push(['Um ataque só na Técnica Máxima: crítico garantido em 3 golpes', pg]); } else { v *= 2; mods.push(['Um ataque só: margem ×2', pg]); } }
    else if (e.ef === 'ataque' && typeof v === 'number') { v = Math.floor(v * 1.5); mods.push(['Um golpe só: ×1,5 (para baixo)', pg]); }
    else av(`${nm}: o livro não traz a opção "um ataque só"`, pg);
  }
  if (e.tipos) { if (e.ef === 'rd' && typeof v === 'number') { v -= 2 * e.tipos; mods.push([`+${e.tipos} ${e.tipos > 1 ? 'tipos' : 'tipo'} de dano: −${2 * e.tipos}`, 219]); } else if (e.ef === 'negrd' && typeof v === 'number') { v -= 4 * e.tipos; mods.push([`+${e.tipos} ${e.tipos > 1 ? 'tipos' : 'tipo'} de dano: −${4 * e.tipos}`, 224]); } }
  if (e.dur === 'duradoura' && typeof v === 'number') {
    const l = Le; if (l != null) { if (e.rod > 1 + l) av(`Duradoura dura no máximo ${1 + l} rodadas (1 + nível)`, 216); const dv = e.rod - Math.ceil(l / 2); if (dv > 1) { v = A[3] === 'm' ? v / dv : Math.floor(v / dv); mods.push([`Duradoura por ${e.rod} rodadas: bônus ÷ (${e.rod} − ${Math.ceil(l / 2)}) = ÷${dv}`, 216]); } else mods.push([`Duradoura por ${e.rod} ${e.rod > 1 ? 'rodadas' : 'rodada'}: o divisor (rodadas − metade do nível, para cima) fica em ${dv}, então vale o valor da tabela`, 216]); }
    else pl('Duração Duradoura');
  }
  mods.forEach(m => lin(`${nm}: ${m[0]}`, m[1]));
  if (typeof v === 'number' && v <= 0) av(`${nm}: o valor ficou em ${ffNum(v)}`, pg);
  if (e.ef === 'atributo') lin('Aumento de Atributo: distribua os pontos; nenhum atributo sobe mais que o nível do feitiço, máximo 30', 219);
  if (e.dur === 'sustentada') { const sl = Le; R.sustento = sl == null ? 'sem regra para a Técnica Máxima' : sl <= 2 ? '1 PE por rodada' : '2 PE por rodada'; }
  return { txt: ffAuxFmt(A[3], v), v, acao, nm, dur: FF_DUR[e.dur][0], nivel: ei };
}
function ffAuxFmt(u, v) {
  if (typeof v === 'string' && !/^\d+d\d+$/.test(v)) return v;
  return { def: `+${v} na Defesa`, rd: `RD ${v}`, atr: `${v} pontos de atributo`, tr: `+${v} em TR`, per: `+${v} na perícia`, m: `+${ffM(v)}`, dado: `+${v}`, fixo: `+${v} de dano`, niv: `+${v} ${v === 1 ? 'nível' : 'níveis'} de dano`, crit: `+${v} na margem de crítico`, neg: `ignora ${v} de RD`, cd: `+${v} na CD`, pre: `−${v} na rolagem`, atk: `+${v} no ataque` }[u] || String(v);
}
function ffAux(s, R, h, cx) {
  const { lin, av, livre, fato, precisaL } = h, i = R.i, L = R.L; R.rotulo = 'Efeito';
  let orc = R.custo || 1, extra = [];
  if (s.req) { const q = FF_REQ[s.req]; orc += q[1]; extra.push(`requisito +${q[1]} PE`); lin(`Requisito ${q[0]}: +${q[1]} PE para montar efeitos (o custo não muda)`, 201); }
  if (s.auxAlc === 'proprio') { const l = precisaL('Alcance Próprio (+nível PE)', 216); if (l != null) { orc += l; extra.push(`Próprio +${l} PE`); lin(`Alcance Próprio (só você): +${l} PE para efeitos`, 216); } R.alcTxt = 'Próprio (só você)'; }
  else { R.alcTxt = ffM(FF_ALC[i]); lin(`Alcance: tabela de Feitiços com alvo, ${ffM(FF_ALC[i])}`, 205); }
  if (s.auxAcao === 'completa') { const l = precisaL('Ação Completa (+2 × nível PE)', 216); if (l != null) { orc += 2 * l; extra.push(`Ação Completa +${2 * l} PE`); lin(`Ação Completa: +${2 * l} PE para efeitos, no lugar de bônus no efeito`, 216); } R.acao = 'Completa'; R.acoes = 2; }
  if (s.auxConc === 'efeito') { orc += FF_CUSTO[i] || 1; lin('Concentração: um efeito extra do mesmo nível do feitiço', 216); R.duracao = 'Concentração'; }
  if (s.auxConc === 'alvos') { const l = precisaL('Concentração (+metade do nível em alvos)', 216); if (l != null) lin(`Concentração: +${Math.floor(l / 2)} ${Math.floor(l / 2) === 1 ? 'alvo' : 'alvos'} (metade do nível)`, 216); R.duracao = 'Concentração'; }
  let gasto = 0;
  const custoEf = e => { const ei = e.nivel === 'TM' ? 6 : +e.nivel; return ei === 0 ? 1 : FF_CUSTO[ei]; };
  s.efeitos.forEach(e => { gasto += custoEf(e); const r = ffAuxValor(e, s, R, h); R.efeitos.push(r); });
  const multi = s.efeitos.length > 1 || s.efeitos.some(e => (e.nivel === 'TM' ? 6 : +e.nivel) > R.i0) || extra.length;
  if (multi) { lin(`Múltiplos efeitos: ${gasto} de ${orc} PE usados (efeito de Nível 0 conta 1 PE)`, 218); if (gasto > orc) av(`Os efeitos somam ${gasto} PE e o feitiço só tem ${orc} PE para montar`, 218); }
  R.orc = orc; R.gasto = gasto;
  if (!R.efeitos.length) av('Escolha pelo menos um efeito', 216);
  const a0 = R.efeitos[0]; if (a0 && s.auxAcao !== 'completa') R.acao = { comum: 'Comum', bonus: 'Bônus', reacao: 'Reação' }[a0.acao] || 'Comum';
  R.expr = R.efeitos.filter(e => typeof e.v === 'string' && /^\d+d\d+$/.test(e.v)).map(e => e.v).join('+');
  R.efeitoTxt = R.efeitos.map(e => `${e.nm}: ${e.txt} (${e.dur})`).join(' · ');
  if (s.efeitos.some(e => e.dur === 'duradoura')) lin('Duradoura: dura até 1 + nível rodadas', 216);
  if (s.efeitos.some(e => e.dur === 'sustentada')) lin('Sustentada: Nível 0 a 2 custa 1 PE por rodada, 3 a 5 custa 2 PE; só um sustentado ativo', 216);
  ffPerm(s, R, h);
}
/* Feitiços Permutativos (p. 217) */
function ffPerm(s, R, h) {
  const { lin, av, precisaL } = h, P = s.perm; if (!P.k) return;
  const ef = k => R.efeitos.find((r, j) => s.efeitos[j] && s.efeitos[j].ef === k);
  const q = P.q; if (!q) { av('Feitiço Permutativo: diga quanto o usuário perde', 217); return; }
  let ganho = 0, txt = '';
  if (P.k === 'pericia' || P.k === 'defrd' || P.k === 'rddef') {
    const alvo = { pericia: 'pericia', defrd: 'rd', rddef: 'defesa' }[P.k], r = ef(alvo);
    if (!r) { av(`Feitiço Permutativo: precisa de um efeito de ${{ pericia: 'Bônus em Rolagem (perícia)', rd: 'Redução de Dano', defesa: 'Aumento de Defesa' }[alvo]} para receber o ganho`, 217); return; }
    ganho = Math.floor(q / 2);
    if (P.k === 'pericia') { if (!P.de.trim()) av('Feitiço Permutativo: diga qual perícia perde o bônus', 217); txt = `−${q} em ${P.de.trim() || 'uma perícia'} → +${ganho} na perícia do feitiço`; lin('Permutativo de perícia: −2 em uma perícia dá +1; só entre perícias do mesmo atributo ou de proximidade narrativa', 217); }
    else if (P.k === 'defrd') { txt = `−${q} na Defesa → +${ganho} de RD (em todos os tipos de RD do feitiço)`; lin('Permutativo: −2 de Defesa dá +1 de RD; máximo igual ao dobro do nível do feitiço; não usa se a Defesa cair abaixo de 10 + Destreza', 217); }
    else { txt = `−${q} de RD → +${ganho} na Defesa`; lin('Permutativo: −2 de RD dá +1 de Defesa; máximo igual ao dobro do nível do feitiço; não usa sem RD Geral para perder', 217); }
  } else {
    const l = precisaL('Feitiço Permutativo (nível × 3)', 217);
    if (ef('ataque')) av('Feitiço Permutativo de margem de crítico não pode ir junto de um efeito de aumento de acerto', 217);
    if (P.k === 'critico') { ganho = Math.floor(q / 3); if (l != null && q > 3 * l) av(`Feitiço Permutativo: perde no máximo ${3 * l} de acerto (nível × 3)`, 217); txt = `−${q} no acerto → +${ganho} na margem de crítico`; lin('Permutativo: −3 de acerto dá +1 na margem de crítico; perda máxima de nível × 3', 217); }
    else { ganho = q * 3; if (l != null && ganho > 3 * l) av(`Feitiço Permutativo: ganha no máximo ${3 * l} de acerto (nível × 3)`, 217); txt = `−${q} na margem de crítico → +${ganho} no acerto`; lin('Permutativo: −1 na margem de crítico dá +3 de acerto; não usa sem margem para perder', 217); }
  }
  if (!ganho) av('Feitiço Permutativo: a perda ainda não rende nenhum ganho', 217);
  R.permTxt = txt; R.efeitoTxt = (R.efeitoTxt ? R.efeitoTxt + ' · ' : '') + 'Permutativo: ' + txt;
}

function ffPassivo(s, R, h, cx) {
  const { lin, av, livre, fato } = h, i = R.i;
  if (R.i0 === 6) { av('Não existe Técnica Máxima passiva', 235); return; }
  R.peMax = 2 * i; R.acao = 'Passivo'; R.acoes = 0; R.alcTxt = 'Próprio';
  lin(`Passivo: não gasta PE; reduz o PE máximo em ${2 * i} (dobro do nível)`, 235);
  const k = s.pasEf;
  if (k.startsWith('aux:')) {
    const ef = k.slice(4), A = FF_AUX[ef], v = A[6][i]; R.rotulo = 'Efeito';
    if (v == null || typeof v !== 'number') { av(`${A[0]}: não há valor Sustentado numérico no ${ffNvNome(i)} para usar como base`, 235); return; }
    const pv = A[3] === 'm' ? v / 2 : Math.floor(v / 2); R.efeitoTxt = `${A[0]}: ${ffAuxFmt(A[3], pv)}`; lin(`${A[0]}: metade da Sustentada ${ffNvNome(i)} (${ffAuxFmt(A[3], v)} → ${ffAuxFmt(A[3], pv)})`, 235); lin(`Tabela de origem: ${A[0]}`, A[1]);
    return;
  }
  const T = FF_PAS[k][i], nm = { durante: 'Dano adicional durante o ataque', apos: 'Dano adicional após o ataque', fixo: 'Dano adicional fixo', niveis: 'Níveis de dano', atributo: 'Aumento de Atributo', regen: 'Regeneração por rodada' }[k];
  if (T == null) { av(`${nm} passivo não existe no ${ffNvNome(i)}`, 236); return; }
  if (k === 'durante' || k === 'apos') { R.expr = T; R.rotulo = 'Dano extra'; R.efeitoTxt = `${nm}: +${T}`; lin(`${nm} passivo ${ffNvNome(i)}: +${T}`, 236); lin('Passivos de dano adicional não acumulam entre si: no começo do combate escolha um', 236); }
  else if (k === 'fixo') { R.expr = String(T); R.rotulo = 'Dano extra'; R.efeitoTxt = `${nm}: +${T}`; lin(`${nm} passivo ${ffNvNome(i)}: +${T}`, 236); lin('Passivos de dano adicional não acumulam entre si', 236); }
  else if (k === 'niveis') { R.efeitoTxt = `+${T} ${T === 1 ? 'nível' : 'níveis'} de dano`; lin(`Níveis de dano passivos ${ffNvNome(i)}: +${T} (acumulam com os de dano adicional)`, 236); }
  else if (k === 'atributo') { R.efeitoTxt = `+${T} em um atributo`; lin(`Aumento de Atributo passivo ${ffNvNome(i)}: +${T} em um atributo, sem passar do limite`, 236); }
  else if (k === 'regen') { const er = cx ? cx.er : s.er; R.expr = T; R.rotulo = er ? 'Regeneração' : 'PV temporários'; R.efeitoTxt = `Regenera ${T} por rodada${er ? '' : ' (como PV temporários)'}`; lin(`Regeneração passiva ${ffNvNome(i)}: ${T} por rodada, só em combate${er ? '' : '; sem Energia Reversa vira PV temporários'}`, 236); }
}

function ffEspecial(s, R, h, cx) {
  const { lin, av, livre, fato, precisaL } = h, i = R.i, L = R.L, sub = s.espSub;
  lin('Feitiço Especial: só pode ser criado se a técnica permitir, conversando com o Narrador', 229);
  if (sub === 'golpeador') { ffDano(s, R, 'golpe', h, cx); R.rotulo = 'Dano adicional'; return; }
  if (sub === 'alma') { ffDano(s, R, 'alma', h, cx); R.rotulo = 'Dano na Alma'; return; }
  R.rotulo = 'Efeito';
  if (sub === 'itens') {
    if (i === 0) { av('Criação de Itens não existe no Nível 0', 229); return; }
    if (i === 6) { livre('Criação de Itens na Técnica Máxima: a tabela vai até o Nível 4 e o texto cita o Nível 5. Sem regra no livro: decisão do Narrador', 229); R.efeitoTxt = 'decisão do Narrador'; return; }
    R.efeitoTxt = i === 5 ? '2 itens de Custo 4' : `1 item de ${FF_ITENS[i]}`; R.acao = 'Bônus';
    lin(`Criação de Itens ${ffNvNome(i)}: ${R.efeitoTxt}`, 229); lin('Ação Bônus por padrão; especifique os itens; consumíveis uma vez por descanso longo; não entram no limite de custo', 229);
    if (!s.itensTxt.trim()) av('Especifique os itens criados pelo feitiço', 229);
  } else if (sub === 'shikigami') {
    R.efeitoTxt = FF_SHIKI[i]; R.peMax = i === 6 ? 12 : 2 * i; lin(`Shikigami ${ffNvNome(i)}: ${FF_SHIKI[i]}`, 230);
    lin(`PE máximo −${R.peMax} enquanto o shikigami existir${i === 6 ? ' (Técnica Máxima conta como "Nível 6")' : ''}; invocar custa ${R.custo} PE e uma Ação Comum`, 230);
    if (s.conj !== 'normal') av('Feitiços de Shikigami não podem ser conjurados em ritual', 230);
  } else if (sub === 'transformacao') {
    if (i === 0) { av('Transformação não existe no Nível 0', 231); return; }
    R.efeitoTxt = FF_TRANSF[i]; lin(`Transformação ${ffNvNome(i)}: ${FF_TRANSF[i]}`, 231);
    if (s.transfAcao === 'bonus') { R.acao = 'Bônus'; R.efeitoTxt += ' (−1 efeito: Ação Bônus)'; lin('Ação Bônus: −1 efeito', 231); }
    else if (s.transfAcao === 'completa') { R.acao = 'Completa'; R.acoes = 2; R.efeitoTxt += ' (+1 efeito de nível inferior: Ação Completa)'; lin('Ação Completa: +1 efeito de nível inferior (se não houver, mais um efeito)', 231); }
    if (s.transfDur === 'sustentada') { const l = precisaL('Sustento da Transformação (= nível)', 231); R.sustento = l != null ? `${l} PE por rodada (ou ${5 * l} PV)` : 'nível do feitiço por rodada'; lin('Sustentada: sustento igual ao nível (ou 5 × sustento em PV); 1 ponto de exaustão a cada 2 rodadas seguidas', 231); }
    else if (s.transfDur === 'duradoura') { const l = precisaL('Transformação Duradoura', 231); if (l != null) { R.duracao = `${Math.ceil(l / 2)} ${Math.ceil(l / 2) === 1 ? 'rodada' : 'rodadas'}`; lin(`Duradoura: ${R.duracao} (nível ÷ 2, para cima), +1 efeito, ${Math.floor(l / 2)} de exaustão ao acabar`, 231); } }
    else { const l = i === 6 ? null : L; R.duracao = 'cena de combate'; lin(i === 6 ? 'Cena inteira: 5 de exaustão no fim do combate (Técnica Máxima)' : `Cena inteira: ${Math.max(1, Math.ceil(l / 2))} de exaustão no fim da cena (metade do nível, para cima, mínimo 1)`, 231); }
  } else if (sub === 'invisibilidade') {
    if (i === 0 && !s.invTecnica) av('Invisibilidade de Nível 0 só se a técnica for diretamente a capacidade de ficar invisível', 232);
    if ((i === 1 || i === 2) && !s.invAnula.trim()) av('Invisibilidade de Nível 1 ou 2 precisa de uma forma de ser anulada', 232);
    R.efeitoTxt = 'Invisível (condição Invisível)'; R.duracao = 'Sustentado e Concentração'; const sl = i <= 2 ? 1 : i <= 5 ? 2 : null; R.sustento = sl ? `${sl} PE por rodada` : 'sem regra para a Técnica Máxima';
    lin('Invisibilidade: sempre Sustentado e com Concentração, nunca Imediato nem Duradouro', 232); lin(`Sustento: ${sl ? sl + ' PE por rodada' : 'o livro não dá o valor da Técnica Máxima'}`, 203);
  }
}

function ffRitual(s, R, h, cx) {
  const { lin, av, livre } = h, i = R.i, L = R.L;
  if (s.conj === 'normal') { if (s.esp === 'destrutivo' || s.esp === 'cataclismico') { if (s.tipo === 'dano') av('Destrutivos e Cataclísmicos sempre são conjurados como Ritual Estendido', 213); } return; }
  if (s.tipo === 'passivo') { av('Feitiço Passivo não é conjurado', 235); return; }
  const forc = s.tipo === 'dano' && (s.esp === 'destrutivo' || s.esp === 'cataclismico');
  const a = R.acao; let max;
  if (s.conj === 'ritual') {
    if (forc) av('Destrutivos e Cataclísmicos usam o Ritual Estendido', 213);
    if (a === 'Bônus') { max = 1; lin('Ritual: Ação Bônus → Ação Comum, 1 melhoria', 321); R.acao = 'Comum (ritual)'; }
    else if (a === 'Comum') { max = 2; lin('Ritual: Ação Comum → Ação Completa, 2 melhorias', 321); R.acao = 'Completa (ritual)'; R.acoes = 2; }
    else if (a === 'Reação') { av('Não é possível colocar componentes em um Feitiço que usa Reação', 321); max = 0; }
    else { av('A conjuração só aumenta uma vez: de Ação Completa só se vai para o Ritual Estendido', 321); max = 0; }
  } else {
    if (!forc && !/^Completa/.test(a) && a !== 'Ritual Estendido') av('O Ritual Estendido parte de uma Ação Completa (a conjuração só aumenta uma vez)', 321);
    max = 5; R.acao = 'Ritual Estendido'; R.acoes = 4; lin('Ritual Estendido: 1º turno ação completa + movimento, concentração e Desprevenido; 2º turno ação completa; até 5 melhorias; sem teste', 321);
  }
  const M = s.mel; let tot = 0;
  FF_MEL.forEach(([k, nm, mx]) => { const q = M[k] || 0; if (!q) return; tot += q; if (q > mx) av(`${nm} pode ser escolhida no máximo ${mx === 1 ? '1 vez' : mx + ' vezes'}`, 323); });
  if (s.melPropria.trim()) { tot += 1; lin('Melhoria própria: decisão do Narrador', 321); }
  if (tot > max) av(`Esta conjuração aceita no máximo ${max} ${max === 1 ? 'melhoria' : 'melhorias'} (agora ${tot})`, 321);
  const area = R.area != null || R.areaTxt;
  const pl = o => { if (L != null) return L; livre(`${o}: sem número de nível para a Técnica Máxima. Sem regra no livro: decisão do Narrador`, 323); return null; };
  if (M.ajuste) { if (!area && R.disparos <= 1) av('Ajuste de Alvos só em Feitiço em área', 323); if (forc) av('Destrutivos e Cataclísmicos não podem receber Ajuste de Alvos', 213); const l = pl('Ajuste de Alvos'); if (l != null) lin(`Ajuste de Alvos: ${2 + l} criaturas com sucesso garantido no TR`, 323); }
  if (M.alcance) { const l = pl('Aumento de Alcance'); if (l != null) { const x = 1.5 * l * M.alcance; lin(`Aumento de Alcance: +${ffM(x)}`, 323); R.ritAlc = x; } }
  if (M.dano) { const l = pl('Aumento de Dano'); if (l != null) { const x = 4 * l * M.dano; R.ritDano = x; lin(`Aumento de Dano: +${x} de dano (4 × nível${M.dano > 1 ? ', duas vezes' : ''})`, 323); if (s.esp === 'continuo' && R.continuo) lin(`Dano contínuo também sobe: +${Math.floor(x / 2)} (metade)`, 214); } }
  if (M.precisao) { if (R.res !== 'ataque') av('Aumento de Precisão só em Feitiço de Teste de Ataque', 323); else { R.ritAtk = 2 * M.precisao; lin(`Aumento de Precisão: +${2 * M.precisao} no ataque`, 323); } }
  if (M.sustento) { if (!R.sustento) av('Conversão de Sustento só em Feitiço Sustentado', 323); else lin('Conversão de Sustento: deixa de ser Sustentado e passa a exigir Concentração', 323); }
  if (M.area) { if (!area || R.area == null) av('Expansão de Área só em Feitiço em área', 323); else { const x = (s.forma === 'linha' ? 4.5 : 1.5) * M.area; R.ritArea = x; lin(`Expansão de Área: +${ffM(x)}`, 323); } }
  if (M.dificuldade) { if (R.res !== 'tr' && !R.efeitos.length) av('Potencialização de Dificuldade só em Feitiço com TR', 323); else { R.ritCD = 2 * M.dificuldade; lin(`Potencialização de Dificuldade: +${2 * M.dificuldade} na CD`, 323); } }
  if (M.efeito) { const l = pl('Potencialização de Efeito'); if (l != null) lin(`Potencialização de Efeito: +${l} (Imediata) ou +${Math.floor(l / 2)} (Duradoura/Sustentada) em um benefício numérico; dados adicionais +6 ou +3 níveis`, 323); }
  if (s.conj === 'ritual') {
    if (i === 0) { R.ritCDTxt = s.ritCD0 !== '' ? String(s.ritCD0) : 'decisão do Narrador'; livre('CD do ritual de Nível 0: o livro diz só "adiciona apenas +1 na CD" e não deixa claro o total. Sem regra no livro: decisão do Narrador', 321); }
    else if (L == null) { R.ritCDTxt = 'decisão do Narrador'; livre('CD do ritual da Técnica Máxima: 10 + dobro do nível; o livro não dá o nível da Técnica Máxima. Decisão do Narrador', 321); }
    else { const cd = 10 + 2 * L + 2 * tot; R.ritCDTxt = String(cd); lin(`Teste de Prestidigitação: CD ${cd} (10 + 2 × ${L} + 2 × ${tot} ${tot === 1 ? 'melhoria' : 'melhorias'})${cx && cx.prest != null ? `; seu bônus ${sig(cx.prest)}` : ''}`, 321); }
    lin('Falhou no teste: cancele (perde a ação, mas retoma o turno) ou conjure no começo do próximo turno', 321);
  }
  R.ritTot = tot;
}

/* ---------- funcionamento básico da técnica ---------- */
function ffBaseLista() { const c = ffFicha(); if (c) { c.tecnica = c.tecnica || {}; return Array.isArray(c.tecnica.ffBase) ? c.tecnica.ffBase.filter(b => b && typeof b === 'object') : []; } try { const L = JSON.parse(localStorage.getItem(FF_BASE_LS) || '[]'); return Array.isArray(L) ? L.filter(b => b && typeof b === 'object') : []; } catch (e) { return []; } }
function ffBaseGrava(L) { L = L.slice(0, 20).map(x => ({ k: FF_FB_KINDS.some(k => k[0] === x.k) ? x.k : 'nota', v: String(x.v || '').slice(0, 300) })); const c = ffFicha(); if (c) { c.tecnica = c.tecnica || {}; c.tecnica.ffBase = L; save(c); } else try { localStorage.setItem(FF_BASE_LS, JSON.stringify(L)); } catch (e) { fmLog('forja-feiticos.js:495', e); } }
function ffBaseCheca(s, R, L) {
  const out = [];
  (L || []).forEach(b => {
    if (b.k === 'tipo') { const tem = s.tipo === 'dano' || (s.tipo === 'especial' && (s.espSub === 'golpeador' || s.espSub === 'alma')); if (!tem || !b.v) return out.push([b, null]); out.push([b, ffNorm(s.tipoDano) === ffNorm(b.v) ? true : `o tipo de dano é "${s.tipoDano || 'vazio'}"`]); }
    else if (b.k === 'res') { if (s.tipo !== 'dano' && !(s.tipo === 'especial' && s.espSub === 'alma')) return out.push([b, null]); out.push([b, R.res === b.v ? true : `este feitiço usa ${R.res === 'tr' ? 'Teste de Resistência' : 'Teste de Ataque'}`]); }
    else if (b.k === 'proibe') { const v = b.v, bad = (v === 'area' && (R.area != null || R.areaTxt)) || (v === 'unico' && s.tipo === 'dano' && R.area == null && !R.areaTxt) || (v === 'bonus' && /Bônus/.test(R.acao)) || (v === 'completa' && /Completa|Estendido/.test(R.acao)) || (v === 'reacao' && /Reação/.test(R.acao)) || (v === 'ritual' && s.conj !== 'normal') || s.tipo === v; out.push([b, bad ? 'este feitiço faz isso' : true]); }
    else out.push([b, null]);
  });
  return out;
}
const ffBaseTxt = b => b.k === 'tipo' ? `Todo dano é do tipo ${b.v || '…'}` : b.k === 'res' ? `Todo feitiço de dano usa ${b.v === 'ataque' ? 'Teste de Ataque' : 'Teste de Resistência'}` : b.k === 'proibe' ? `A técnica não permite ${(FF_PROIBE.find(p => p[0] === b.v) || ['', b.v])[1]}` : (b.v || 'Regra livre');

/* ---------- formato da ficha ---------- */
function ffParaFicha(s, R) {
  const acao = s.tipo === 'passivo' ? 'Passivo' : /Estendido/.test(R.acao) ? 'Completa' : (R.acao || 'Comum').replace(/ \(ritual\)$/, '');
  const nv = R.i0 === 6 ? 'Máx' : R.i0;
  let dano = '';
  if (R.dados && R.dados[0] > 0) dano = ffDado(R.dados) + (R.fixo ? '+' + R.fixo : '');
  else if (R.expr && rollExpr(R.expr)) dano = R.expr;
  const tipo = R.cura ? (R.rotulo === 'PV temporários' ? 'PV temporários' : 'Cura') : (s.tipo === 'especial' && s.espSub === 'alma' ? 'na Alma' : s.tipoDano);
  const tr = (s.tipo === 'dano' || (s.tipo === 'especial' && (s.espSub === 'alma' || s.espSub === 'golpeador'))) && !R.dados && !R.conds.length && !s.soCond ? '' : R.res === 'ataque' ? 'ataque' : R.res === 'tr' ? s.trAttr : '';
  const alc = [R.alcTxt, R.areaTxt].filter(Boolean).join(' · ');
  const tipoN = (FF_TIPOS.find(t => t[0] === s.tipo) || ['', ''])[1];
  const linhas = [`${tipoN}${s.tipo === 'dano' && s.esp ? ' ' + (FF_ESPS.find(e => e[0] === s.esp) || ['', ''])[1].replace(/ \(p\. ?\d+\)$/, '') : ''}${s.tipo === 'especial' ? ' · ' + (FF_SUBS.find(e => e[0] === s.espSub) || ['', ''])[1].replace(/ \(p\. ?\d+\)$/, '') : ''} · ${ffNvNome(R.i0)}${s.conj === 'estendido' || /Estendido/.test(R.acao) ? ' · Ritual Estendido' : ''}`];
  if (R.disparos > 1 && R.dados) linhas.push(`${R.disparos} ${s.espSub === 'golpeador' && s.tipo === 'especial' ? 'golpes' : 'disparos'} de ${ffDado(R.dados)}`);
  if (R.continuo) linhas.push(`Dano contínuo: ${R.continuo} por rodada${R.sustento ? ' (sustento ' + R.sustento + ')' : ''}`);
  if (R.efeitoTxt) linhas.push(R.efeitoTxt);
  if (R.conds.length) linhas.push('Condições: ' + R.conds.map(c => `${c.n} (${c.dur})`).join('; '));
  if (R.sustento && !R.continuo) linhas.push('Sustento: ' + R.sustento);
  if (R.duracao) linhas.push('Duração: ' + R.duracao);
  if (R.peMax) linhas.push(`PE máximo −${R.peMax}`);
  if (R.cdBonus) linhas.push(`CD ${sig(R.cdBonus)} (troca de aspectos)`); if (R.atkBonus) linhas.push(`Acerto ${sig(R.atkBonus)} (troca de aspectos)`);
  if (s.req) linhas.push(`Requisito (${FF_REQ[s.req][0]}): ${s.reqTxt}`);
  if (s.conj !== 'normal' && R.ritTot) linhas.push(`Ritual${R.ritCDTxt ? ' (CD ' + R.ritCDTxt + ')' : ''}: ${FF_MEL.filter(m => s.mel[m[0]]).map(m => m[1] + (s.mel[m[0]] > 1 ? ' ×' + s.mel[m[0]] : '')).concat(s.melPropria.trim() ? [s.melPropria.trim()] : []).join(', ')}${R.ritDano ? ` (+${R.ritDano} de dano)` : ''}`);
  if (R.varDe) linhas.push(`Variação de Liberação de: ${R.varDe}`);
  if (s.espSub === 'itens' && s.tipo === 'especial' && s.itensTxt) linhas.push('Itens: ' + s.itensTxt);
  if (s.espSub === 'invisibilidade' && s.tipo === 'especial' && s.invAnula) linhas.push('Anulada por: ' + s.invAnula);
  const desc = (s.desc.trim() ? s.desc.trim() + '\n\n' : '') + linhas.join('\n') + '\n(Forja de Feitiços, Livro 2.5.2)';
  return { nome: s.nome.trim() || 'Feitiço sem nome', nivel: nv, pe: R.custo, acao, alcance: alc, dano, tipo, tr, desc: desc.slice(0, 6000), regra: R.regra || '', forja: JSON.parse(JSON.stringify(s)) };
}

/* ---------- estado: rascunho, rota ---------- */
function ffRascunhoLe() { try { const o = JSON.parse(localStorage.getItem(FF_RASC) || 'null'); if (o && o.s) return o; } catch (e) { fmLog('forja-feiticos.js:537', e); } return null; }
function ffRascunho() { clearTimeout(FF.t); FF.t = setTimeout(() => { try { localStorage.setItem(FF_RASC, JSON.stringify({ s: FF.s, ficha: FF.ficha, idx: FF.idx, t: Date.now() })); } catch (e) { fmLog('forja-feiticos.js:538', e); } const st = $('#ff-rasc'); if (st) st.textContent = 'Rascunho salvo neste aparelho.'; }, 250); }
function ffEditando() { const c = ffFicha(); return c && FF.idx >= 0 && c.feiticos[FF.idx] ? c.feiticos[FF.idx] : null; }

/* ---------- interface ---------- */
function ffCampo(rot, ctrl, o = {}) { return `<div class="fld ff-f${o.cls ? ' ' + o.cls : ''}"><label for="${o.id}">${esc(rot)}${o.pg ? ' ' + ffPg(o.pg) : ''}</label>${ctrl}${o.dica ? `<span class="ff-dica" id="${o.id}-d">${o.dica}</span>` : ''}</div>`; }
function ffSelect(id, path, v, opts, o = {}) { return ffCampo(o.rot, `<select id="${id}" data-ff="${path}"${o.t ? ` data-ff-t="${o.t}"` : ''}${o.dica ? ` aria-describedby="${id}-d"` : ''}${o.dis ? ' disabled' : ''}>${ffSel(v, opts)}</select>`, { id, dica: o.dica, cls: o.cls, pg: o.pg }); }
function ffNumero(id, path, v, o = {}) { return ffCampo(o.rot, `<input id="${id}" type="number" inputmode="numeric" data-ff="${path}" data-ff-t="n" value="${esc(v)}"${o.min != null ? ` min="${o.min}"` : ''}${o.max != null ? ` max="${o.max}"` : ''}${o.dica ? ` aria-describedby="${id}-d"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>`, { id, dica: o.dica, cls: o.cls, pg: o.pg }); }
function ffTexto(id, path, v, o = {}) { return ffCampo(o.rot, o.area ? `<textarea id="${id}" data-ff="${path}" rows="${o.area}" maxlength="${o.max || 500}"${o.dica ? ` aria-describedby="${id}-d"` : ''} placeholder="${esc(o.ph || '')}">${esc(v)}</textarea>` : `<input id="${id}" type="text" data-ff="${path}" value="${esc(v)}" maxlength="${o.max || 80}"${o.list ? ` list="${o.list}"` : ''}${o.dica ? ` aria-describedby="${id}-d"` : ''} placeholder="${esc(o.ph || '')}" autocomplete="off">`, { id, dica: o.dica, cls: o.cls, pg: o.pg }); }
function ffCheck(id, path, v, rot, o = {}) { return `<label class="chk ff-chk${o.cls ? ' ' + o.cls : ''}" for="${id}"><input type="checkbox" id="${id}" data-ff="${path}" data-ff-t="b"${v ? ' checked' : ''}${o.dis ? ' disabled' : ''}> <span>${rot}</span></label>`; }
const ffPg = p => `<span class="src">p. ${p}</span>`;

function ffPintaForm() {
  const F = $('#ff-form'); if (!F) return; const s = FF.s, c = ffFicha(), cx = ffCtx(c), i0 = ffIdx(s), R = ffCalc(s, cx);
  const foco = document.activeElement && F.contains(document.activeElement) ? document.activeElement.id : '';
  const chars = list('char');
  const ed = ffEditando();
  let h = `<fieldset class="ff-set ff-liga"><legend>Ficha</legend>${c ? `<p>Ligada a <b>${esc(cx ? cx.nome : c.nome)}</b>${cx ? ` · personagem nível ${cx.n} · acessa Feitiços até o Nível ${cx.maxNv} ${ffPg(199)}${cx.cd != null ? ` · CD ${cx.cd}` : ''}${cx.atk != null ? ` · ataque ${sig(cx.atk)}` : ''}${cx.er ? ' · tem Energia Reversa' : ''}` : ''}</p>${ed ? `<p class="ff-edit">Editando <b>${esc(ed.nome)}</b> desta ficha. Salvar substitui esse feitiço.</p>` : ''}<div class="row wrap"><button type="button" class="bt mi" data-a="ff-desliga">Desligar da ficha</button>${ed ? '<button type="button" class="bt mi" data-a="ff-novo-ed">Criar outro em vez de editar</button>' : ''}</div>`
    : chars.length ? ffSelect('ff-ficha', '_ficha', '', [['', 'Nenhuma (criar solto)'], ...chars.map(x => [x.id, x.nome || 'Sem nome'])], { rot: 'Ligar a uma ficha', dica: 'Ligada, a Forja usa o nível, a CD, o ataque e a Energia Reversa do personagem e salva direto nos feitiços dele.' }) : '<p class="mu">Sem fichas neste aparelho: o feitiço fica solto (salve como modelo ou exporte).</p>'}</fieldset>`;
  h += `<fieldset class="ff-set"><legend>O feitiço</legend><div class="ff-g2">${ffTexto('ff-nome', 'nome', s.nome, { rot: 'Nome', ph: 'Vazio Roxo, Lâmina de Vento…' })}
    ${ffSelect('ff-tipo', 'tipo', s.tipo, FF_TIPOS, { rot: 'Tipo', dica: `Dano, Auxiliar, Curativo, Passivo ou Especial ${ffPg(201)}` })}
    ${ffSelect('ff-nivel', 'nivel', s.nivel, FF_NIVEIS.map(([v, l]) => [v, `${l} (${v === 'TM' ? 25 : FF_CUSTO[v]} PE)${cx && v !== 'TM' && v > cx.maxNv ? ' · acima do seu acesso' : ''}`]), { rot: 'Nível e custo', t: 'nv', dica: `Custo por nível ${ffPg(199)}; Técnica Máxima 25 PE ${ffPg(194)}` })}</div>`;
  if (i0 === 6) {
    h += `<div class="ff-g2">${cx ? `<p class="ff-dica">${cx.maxNv === 4 ? 'Esta ficha só acessa o Nível 4: a Técnica Máxima usa os valores do Nível 5.' : 'A Técnica Máxima usa os valores próprios dela.'} ${ffPg(194)}</p>` : ffCheck('ff-tmn5', 'tmN5', s.tmN5, `Ainda só acesso Feitiços de Nível 4 (usa os valores do Nível 5) ${ffPg(194)}`)}
      ${R.pedeTM || s.tmNivel !== '' ? ffNumero('ff-tmnivel', 'tmNivel', s.tmNivel, { rot: 'Nível da Técnica Máxima nas fórmulas (decisão do Narrador)', min: 0, max: 10, ph: 'em branco', dica: 'Sem regra no livro: algumas fórmulas usam o nível do feitiço e o livro não dá um número para a Técnica Máxima.' }) : ''}</div>`;
  }
  h += `<div class="ff-g2">${ffTexto('ff-varde', 'varDe', s.varDe, { rot: 'Variação de Liberação de (opcional)', ph: 'Nome do feitiço base', dica: 'O mesmo feitiço em outro nível, no lugar de um feitiço novo (p. 200)' })}${s.tipo !== 'auxiliar' && s.tipo !== 'passivo' ? ffSelect('ff-durg', 'durGeral', s.durGeral, FF_DURG, { rot: 'Duração', pg: 203 }) : ''}</div>`;
  if (s.durGeral && s.tipo !== 'auxiliar' && s.tipo !== 'passivo' && s.durGeral !== 'imediata') h += ffTexto('ff-durtxt', 'durTxt', s.durTxt, { rot: s.durGeral === 'variavel' ? 'Do que a duração depende' : 'Quanto tempo dura (opcional)', ph: s.durGeral === 'variavel' ? 'Enquanto a invocação estiver em campo…' : '1 minuto, 3 rodadas…' });
  h += `</fieldset>`;
  h += ffFormTipo(s, R, cx);
  /* requisito */
  h += `<fieldset class="ff-set"><legend>Requisito de dificuldade ${ffPg(201)}</legend><div class="ff-g2">${ffSelect('ff-req', 'req', s.req, [['', 'Nenhum'], ...Object.entries(FF_REQ).map(([k, q]) => [k, `${q[0]} (+${q[2]} ${q[2] > 1 ? 'dados' : 'dado'} no dano / +${q[1]} PE em efeitos)`])], { rot: 'Dificuldade', dica: 'O custo do feitiço não muda.' })}
    ${s.req ? ffTexto('ff-reqtxt', 'reqTxt', s.reqTxt, { rot: 'Descreva o requisito', area: 2, ph: 'É necessário que o alvo esteja marcado…', cls: 'ff-full' }) : ''}</div></fieldset>`;
  /* conjuração */
  if (s.tipo !== 'passivo') {
    const forc = s.tipo === 'dano' && (s.esp === 'destrutivo' || s.esp === 'cataclismico');
    h += `<fieldset class="ff-set"><legend>Conjuração e ritual ${ffPg('321-323')}</legend><div class="ff-g2">${ffSelect('ff-conj', 'conj', s.conj, [['normal', 'Normal'], ['ritual', 'Ritual (teste de Prestidigitação)'], ['estendido', 'Ritual Estendido (até 5 melhorias, 2 turnos)']], { rot: 'Como conjurar', dica: forc ? 'Destrutivos e Cataclísmicos são sempre Ritual Estendido.' : 'O ritual é escolhido na hora de conjurar; aqui você simula as melhorias.' })}</div>`;
    if (s.conj !== 'normal') {
      h += `<div class="ff-mel">${FF_MEL.map(([k, nm, mx]) => ffNumero('ff-mel-' + k, 'mel.' + k, s.mel[k], { rot: `${nm} (máx. ${mx})`, min: 0, max: mx })).join('')}</div>
      ${ffTexto('ff-melp', 'melPropria', s.melPropria, { rot: 'Melhoria própria (opcional; decisão do Narrador)', ph: 'Descreva a melhoria' })}
      ${s.conj === 'ritual' && R.i === 0 ? ffNumero('ff-ritcd0', 'ritCD0', s.ritCD0, { rot: 'CD do ritual de Nível 0 (decisão do Narrador)', min: 0, max: 60, ph: 'em branco' }) : ''}`;
    }
    h += `</fieldset>`;
  }
  /* validador */
  h += `<fieldset class="ff-set"><legend>O feitiço faz algo inviável? ${ffPg(238)}</legend><div class="ff-chks">${FF_INV.map(([k, t]) => ffCheck('ff-inv-' + k, 'inv.' + k, s.inv[k], esc(t))).join('')}</div></fieldset>`;
  /* funcionamento básico */
  const B = ffBaseLista(), BC = ffBaseCheca(s, R, B);
  h += `<fieldset class="ff-set ff-base"><legend>Funcionamento básico da técnica ${ffPg(197)}</legend><p class="ff-dica">Regras que valem para todos os feitiços da técnica${c ? ', guardadas na ficha' : ', guardadas neste aparelho'}. Os feitiços não podem escapar delas.${c && c.tecnica && c.tecnica.func ? ` Texto da ficha: “${esc(String(c.tecnica.func).slice(0, 220))}${String(c.tecnica.func).length > 220 ? '…' : ''}”` : ''}</p>
    <ul class="ff-base-l">${BC.map(([b, r], j) => `<li class="${r === true ? 'ff-ok' : r ? 'ff-mal' : 'ff-nota'}"><span class="ff-base-i" aria-hidden="true">${r === true ? fi('confirmar', 'fi-sm') : r ? fi('fechar', 'fi-sm') : '•'}</span><span>${esc(ffBaseTxt(b))}${r && r !== true ? ` <b class="ff-bad">: ${esc(r)}</b>` : r == null && b.k !== 'nota' ? ' <span class="mu">(não se aplica a este feitiço)</span>' : ''}</span><button type="button" class="bt mi" data-a="ff-fb-del" data-i="${j}" aria-label="Remover a regra: ${esc(ffBaseTxt(b))}">Remover</button></li>`).join('') || '<li class="mu ff-vazio">Nenhuma regra ainda.</li>'}</ul>
    <div class="ff-g3 ff-base-add">${ffCampo('Nova regra', `<select id="ff-fbk">${ffSel(FF.fbk || 'tipo', FF_FB_KINDS)}</select>`, { id: 'ff-fbk' })}${ffFbValor()}<div class="ff-f fld ff-fb-b"><span class="ff-sp" aria-hidden="true">&nbsp;</span><button type="button" class="bt mi" data-a="ff-fb-add">Adicionar regra</button></div></div>
    ${c && (c.feiticos || []).length ? `<button type="button" class="bt mi" data-a="ff-fb-todos">Conferir todos os feitiços da ficha</button><div id="ff-fb-todos" role="status"></div>` : ''}</fieldset>`;
  /* regra própria: sempre à mão, para o que a Forja não calcula */
  h += `<fieldset class="ff-set ff-regra"><legend>Regra própria (o que a Forja não calcula)</legend><p class="ff-dica">Para o feitiço que segue regras próprias: escreva aqui a parte que não cabe nos campos acima. Não muda custo nem números; vai para a ficha separada da parte calculada. ${ffPg(204)}</p>${ffTexto('ff-regra', 'regra', s.regra, { rot: 'Regra própria', area: 3, max: 3000, ph: 'Ex.: o alvo marcado não pode se afastar de você enquanto a marca durar.' })}</fieldset>`;
  /* descrição */
  h += `<fieldset class="ff-set"><legend>Descrição</legend>${ffTexto('ff-desc', 'desc', s.desc, { rot: 'Descrição e efeitos narrativos', area: 4, max: 4000, ph: 'O que o feitiço faz na cena. A ficha recebe também o resumo das regras.' })}</fieldset>`;
  /* ações */
  h += `<div class="ff-acts" role="group" aria-label="Salvar e compartilhar"><button type="button" class="bt pr" data-a="ff-salvar">${ed ? 'Salvar alterações na ficha' : 'Salvar na ficha'}</button><button type="button" class="bt" data-a="ff-modelo">Salvar como modelo</button><button type="button" class="bt" data-a="ff-dup">Duplicar</button><button type="button" class="bt" data-a="ff-exp">Exportar arquivo</button><button type="button" class="bt" data-a="ff-imp">Importar arquivo</button><button type="button" class="bt" data-a="ff-novo">Começar do zero</button></div>
  <datalist id="ff-tipos-dano">${FF_TIPOS_DANO.map(t => `<option value="${esc(t)}"></option>`).join('')}</datalist>`;
  F.innerHTML = h;
  if (foco) { const el = document.getElementById(foco); if (el) el.focus({ preventScroll: true }); }
}
function ffFbValor() {
  const k = FF.fbk || 'tipo';
  if (k === 'tipo') return ffCampo('Tipo de dano', `<input id="ff-fbv" type="text" list="ff-tipos-dano" maxlength="40" autocomplete="off" placeholder="Queimante">`, { id: 'ff-fbv' });
  if (k === 'res') return ffCampo('Resolução', `<select id="ff-fbv">${ffSel('tr', [['tr', 'Teste de Resistência'], ['ataque', 'Teste de Ataque']])}</select>`, { id: 'ff-fbv' });
  if (k === 'proibe') return ffCampo('Não permite', `<select id="ff-fbv">${ffSel('area', FF_PROIBE)}</select>`, { id: 'ff-fbv' });
  return ffCampo('Regra', `<input id="ff-fbv" type="text" maxlength="300" autocomplete="off" placeholder="Só funciona com a espada em mãos">`, { id: 'ff-fbv' });
}
function ffCondRows(L, path, i, so) {
  return `<ul class="ff-conds">${L.map((c, j) => `<li><div class="ff-g2">${ffSelect(`ff-${path}-g-${j}`, `${path}.${j}.g`, c.g, FF_GRUPOS.map(g => [g[0], `${g[1]} (−${g[2]} ${g[2] > 1 ? 'dados' : 'dado'})`]), { rot: `Condição ${j + 1}: grupo` })}${ffSelect(`ff-${path}-n-${j}`, `${path}.${j}.n`, c.n, ffCondNomes(c.g).map(n => [n, n === 'Sangramento' ? `Sangramento (${FF_SANG[c.g]})` : n]), { rot: 'Condição' })}</div><button type="button" class="bt mi" data-a="ff-cond-del" data-p="${path}" data-i="${j}" aria-label="Remover a condição ${j + 1} (${esc(c.n)})">Remover</button></li>`).join('')}</ul>
  <button type="button" class="bt mi" data-a="ff-cond-add" data-p="${path}">Adicionar condição</button>`;
}
function ffTrocas(s, R, o) {
  const T = s.troca, d = 'Positivo gasta dados; negativo devolve dados.';
  return `<fieldset class="ff-sub"><legend>Troca de aspectos ${ffPg(207)}</legend><p class="ff-dica">1 dado = +2 de acerto = 6 m de alcance = +1 de CD. ${d} Limite: 1 + nível em dados.</p><div class="ff-g4">
    ${o.acerto ? ffNumero('ff-t-acerto', 'troca.acerto', T.acerto, { rot: 'Dados → acerto', min: -12, max: 12 }) : ''}
    ${o.alcance ? ffNumero('ff-t-alc', 'troca.alcance', T.alcance, { rot: o.area ? (s.forma === 'linha' ? 'Dados → área da linha (4,5 m)' : 'Dados → alcance e área (6 m + 1,5 m)') : 'Dados → alcance (6 m)', min: -12, max: 12 }) : ''}
    ${o.cd ? ffNumero('ff-t-cd', 'troca.cd', T.cd, { rot: 'Dados → CD', min: -12, max: 12 }) : ''}
    ${o.alcArea ? ffNumero('ff-t-aa', 'troca.alcArea', T.alcArea, { rot: 'Alcance → área (12 m = 1,5 m)', min: -12, max: 12 }) : ''}</div></fieldset>`;
}
function ffFormTipo(s, R, cx) {
  const i = R.i; let h = '';
  if (s.tipo === 'dano') {
    const forc = s.esp === 'destrutivo' || s.esp === 'cataclismico', area = forc || (s.alvo === 'area' && s.esp !== 'multiplos'), resFix = area || s.esp === 'multiplos';
    h += `<fieldset class="ff-set"><legend>Dano ${ffPg('205-215')}</legend><div class="ff-g3">
      ${ffSelect('ff-alvo', 'alvo', forc ? 'area' : s.alvo, [['unico', 'Alvo único'], ['area', 'Área ou múltiplos alvos']], { rot: 'Alvo', dis: forc || s.esp === 'multiplos', dica: forc ? 'Sempre em área.' : s.esp === 'multiplos' ? 'Múltiplos Disparos não é em área.' : '' })}
      ${area ? ffSelect('ff-forma', 'forma', s.forma, [['esfera', 'Esfera'], ['cone', 'Cone'], ['quadrado', 'Quadrado'], ['cilindro', 'Cilindro'], ['linha', 'Linha (×1,5 e dados extras)']], { rot: 'Forma da área', dica: `Formas ${ffPg(202)}; linha ${ffPg(206)}` }) : ''}
      ${ffSelect('ff-resol', 'res', resFix ? (s.esp === 'multiplos' ? 'ataque' : 'tr') : s.res, [['tr', 'Teste de Resistência'], ['ataque', 'Teste de Ataque']], { rot: 'Resolução', dis: resFix, dica: area ? 'Em área é sempre TR.' : s.esp === 'multiplos' ? 'Sempre Teste de Ataque.' : '' })}
      ${(resFix ? (s.esp === 'multiplos' ? 'ataque' : 'tr') : s.res) === 'tr' ? ffSelect('ff-trattr', 'trAttr', s.trAttr, TRS.map(t => [t[0], t[0]]), { rot: 'TR do alvo' }) : ''}
      ${ffSelect('ff-acao', 'acao', forc ? 'completa' : s.acao, [['comum', 'Ação Comum'], ['completa', 'Ação Completa (+nível em dados)'], ['bonus', 'Ação Bônus (−1 − nível em dados)'], ['reacao', 'Reação (proibida)']], { rot: 'Ação', dis: forc, dica: forc ? 'Ritual Estendido com os efeitos de Ação Completa.' : `${ffPg(207)}` })}
      ${ffSelect('ff-esp', 'esp', s.esp, FF_ESPS, { rot: 'Dano especial', dica: 'Não se combinam entre si.' })}
      ${ffTexto('ff-tdano', 'tipoDano', s.tipoDano, { rot: 'Tipo de dano', list: 'ff-tipos-dano', max: 40, ph: 'Queimante' })}</div>`;
    if (area && s.forma === 'linha' && s.esp !== 'cataclismico') h += `<div class="ff-g3">${ffNumero('ff-larg', 'linhaLarg', s.linhaLarg, { rot: 'Largura extra da linha (passos de 1,5 m; cada um custa 4,5 m de área)', min: 0, max: 10 })}${s.esp === 'destrutivo' ? ffSelect('ff-lacum', 'linhaAcum', s.linhaAcum, [['', 'Não acumular (como o Vazio Roxo)'], ['sim', 'Acumular os dois ×1,5']], { rot: 'Linha Destrutiva (decisão do Narrador)' }) : ''}</div>`;
    if (s.esp === 'continuo') h += `<div class="ff-g3">${ffSelect('ff-cont', 'contModo', s.contModo, [['sustentado', 'Sustentado (sustento = nível)'], ['concentrado', 'Concentrado']], { rot: 'Dano Contínuo', pg: 214 })}</div>`;
    if (s.esp === 'multiplos') h += `<div class="ff-g3">${ffNumero('ff-disp', 'disparos', s.disparos, { rot: 'Divisão em disparos (máx. nível + 1)', pg: 215, min: 1, max: 12 })}</div>`;
    if (s.esp === 'destrutivo') h += `<div class="ff-chks">${ffCheck('ff-dign', 'destIgn', s.destIgn, `Ignorar Resistências (−4 dados) ${ffPg(213)}`)}${ffCheck('ff-dmor', 'destMorte', s.destMorte, `Morte Direta (só Nível 5 ou Técnica Máxima; −2 dados) ${ffPg(213)}`)}</div>`;
    if (s.esp !== 'cataclismico') {
      h += ffTrocas(s, R, { acerto: !resFix && s.res === 'ataque' || s.esp === 'multiplos', cd: (resFix ? s.esp !== 'multiplos' : s.res === 'tr'), alcance: true, area, alcArea: area && s.forma !== 'linha' && s.forma !== 'cone' });
      h += `<fieldset class="ff-sub"><legend>Condições ${ffPg('208-211')}</legend>${ffCheck('ff-socond', 'soCond', s.soCond, 'Feitiço só de condição (sem dano; conta como um nível acima)')}${ffCondRows(s.conds, 'conds', i, s.soCond)}
        ${ffNumero('ff-emp', 'empurra', s.empurra, { rot: 'Empurrar: dados trocados (6 m cada)', pg: 211, min: 0, max: 12 })}</fieldset>`;
    }
    h += `</fieldset>`;
  } else if (s.tipo === 'curativo') {
    const area = s.alvo === 'area';
    h += `<fieldset class="ff-set"><legend>Cura ${ffPg(228)}</legend><div class="ff-g3">${ffSelect('ff-alvo', 'alvo', s.alvo, [['unico', 'Alvo único'], ['area', 'Área ou múltiplos alvos']], { rot: 'Alvo' })}
      ${ffSelect('ff-acao', 'acao', s.acao, [['comum', 'Ação Comum (padrão)'], ['completa', 'Ação Completa (sem regra)'], ['bonus', 'Ação Bônus (sem regra)']], { rot: 'Ação' })}
      ${cx ? `<p class="ff-dica">${cx.er ? 'A ficha tem Energia Reversa: cura PV.' : 'A ficha não tem Energia Reversa: a cura vira PV temporários.'} ${ffPg(228)}</p>` : ffCheck('ff-er', 'er', s.er, `Tenho Energia Reversa (senão vira PV temporários) ${ffPg(228)}`)}</div>
      ${ffTrocas(s, R, { alcance: true, area, alcArea: area })}
      <fieldset class="ff-sub"><legend>Remover condições ${ffPg(228)}</legend>${ffCondRows(s.curaConds, 'curaConds', i)}${ffCheck('ff-curatodas', 'curaTodas', s.curaTodas, 'Curar todas as condições (Nível 5+, −13 dados)')}</fieldset></fieldset>`;
  } else if (s.tipo === 'auxiliar') {
    h += `<fieldset class="ff-set"><legend>Auxiliar ${ffPg('216-227')}</legend><div class="ff-g3">${ffSelect('ff-auxalc', 'auxAlc', s.auxAlc, [['padrao', 'Padrão (tabela de alcance)'], ['proprio', 'Próprio: só você (+nível PE em efeitos)']], { rot: 'Alcance' })}
      ${ffSelect('ff-auxacao', 'auxAcao', s.auxAcao, [['padrao', 'A de cada efeito'], ['completa', 'Ação Completa (+2 × nível PE em efeitos)']], { rot: 'Ação do feitiço' })}
      ${ffSelect('ff-auxconc', 'auxConc', s.auxConc, [['', 'Sem concentração'], ['alvos', 'Concentração: +metade do nível em alvos'], ['efeito', 'Concentração: +1 efeito do mesmo nível']], { rot: 'Concentração' })}</div>
      <ol class="ff-efs">${s.efeitos.map((e, j) => { const A = FF_AUX[e.ef], ok = { defesa: ['bonus', 'reacao'], rd: ['bonus', 'reacao'], tr: ['comum'], pericia: ['comum'], durante: ['comum'], apos: ['comum'], fixo: ['comum'], niveis: ['comum'], negrd: ['bonus'], cd: ['comum'], ataque: ['comum'] }[e.ef] || [];
        const nm = { comum: 'Ação Comum', bonus: 'Ação Bônus', reacao: 'Reação' };
        return `<li><fieldset class="ff-sub"><legend>Efeito ${j + 1}</legend><div class="ff-g4">${ffSelect(`ff-ef-${j}`, `efeitos.${j}.ef`, e.ef, Object.entries(FF_AUX).map(([k, a]) => [k, `${a[0]} (p. ${a[1]})`]), { rot: 'Efeito' })}
        ${ffSelect(`ff-efn-${j}`, `efeitos.${j}.nivel`, e.nivel, FF_NIVEIS, { rot: 'Nível do efeito', t: 'nv' })}
        ${ffSelect(`ff-efd-${j}`, `efeitos.${j}.dur`, e.dur, Object.entries(FF_DUR).map(([k, d]) => [k, d[0]]), { rot: 'Duração' })}
        ${ffSelect(`ff-efa-${j}`, `efeitos.${j}.acao`, e.acao, [['', `${nm[A[2]]} (padrão)`], ...ok.map(a => [a, nm[a]])], { rot: 'Ação' })}
        ${e.dur === 'duradoura' ? ffNumero(`ff-efr-${j}`, `efeitos.${j}.rod`, e.rod, { rot: 'Rodadas (até 1 + nível)', min: 1, max: 7 }) : ''}
        ${e.ef === 'rd' || e.ef === 'negrd' ? ffNumero(`ff-eft-${j}`, `efeitos.${j}.tipos`, e.tipos, { rot: 'Tipos de dano extras', min: 0, max: 14 }) : ''}</div>
        ${['durante', 'apos', 'fixo', 'niveis', 'critico', 'ataque'].includes(e.ef) && e.dur === 'imediata' ? ffCheck(`ff-efu-${j}`, `efeitos.${j}.umAtaque`, e.umAtaque, 'Só por um ataque (aumenta o valor)') : ''}
        ${s.efeitos.length > 1 ? `<button type="button" class="bt mi" data-a="ff-ef-del" data-i="${j}" aria-label="Remover efeito ${j + 1}">Remover efeito</button>` : ''}</fieldset></li>`; }).join('')}</ol>
      <button type="button" class="bt mi" data-a="ff-ef-add">Adicionar efeito (múltiplos efeitos ${ffPg(218)})</button>
      <fieldset class="ff-sub"><legend>Feitiço Permutativo ${ffPg(217)}</legend><div class="ff-g3">${ffSelect('ff-permk', 'perm.k', s.perm.k, FF_PERM, { rot: 'Troca' })}${s.perm.k ? ffNumero('ff-permq', 'perm.q', s.perm.q, { rot: s.perm.k === 'critatk' ? 'Margem de crítico perdida' : 'Quanto perde', min: 0, max: 60 }) : ''}${s.perm.k === 'pericia' ? ffTexto('ff-permde', 'perm.de', s.perm.de, { rot: 'Perícia que perde', ph: 'Atletismo' }) : ''}</div></fieldset></fieldset>`;
  } else if (s.tipo === 'passivo') {
    h += `<fieldset class="ff-set"><legend>Passivo ${ffPg('235-236')}</legend><div class="ff-g2">${ffSelect('ff-pas', 'pasEf', s.pasEf, [['durante', 'Dano adicional durante o ataque'], ['apos', 'Dano adicional após o ataque'], ['fixo', 'Dano adicional fixo'], ['niveis', 'Níveis de dano (Nível 2+)'], ['atributo', 'Aumento de Atributo (Nível 2+)'], ['regen', 'Regeneração por rodada (Nível 1+)'], ...FF_PAS_AUX.map(k => ['aux:' + k, `Auxiliar: ${FF_AUX[k][0]} (metade da Sustentada)`])], { rot: 'Efeito passivo' })}
      ${s.pasEf === 'regen' && !cx ? ffCheck('ff-er', 'er', s.er, 'Tenho Energia Reversa (senão vira PV temporários)') : ''}${s.pasEf === 'durante' || s.pasEf === 'apos' || s.pasEf === 'fixo' ? ffTexto('ff-tdano', 'tipoDano', s.tipoDano, { rot: 'Tipo de dano', list: 'ff-tipos-dano', max: 40 }) : ''}</div></fieldset>`;
  } else {
    const sub = s.espSub;
    h += `<fieldset class="ff-set"><legend>Especial ${ffPg('229-234')}</legend><div class="ff-g3">${ffSelect('ff-sub', 'espSub', sub, FF_SUBS, { rot: 'Subtipo' })}`;
    if (sub === 'golpeador') h += `${ffSelect('ff-acao', 'acao', ['comum', 'completa'].includes(s.acao) ? s.acao : 'comum', [['comum', 'Ação Comum'], ['completa', 'Ação Completa (+nível em dados)']], { rot: 'Ação' })}${ffNumero('ff-golpes', 'golpes', s.golpes, { rot: 'Golpes (a partir do Nível 3)', min: 1, max: 8 })}${ffTexto('ff-tdano', 'tipoDano', s.tipoDano, { rot: 'Tipo de dano', list: 'ff-tipos-dano', max: 40 })}</div>${ffTrocas(s, R, { acerto: true, alcance: true })}<fieldset class="ff-sub"><legend>Condições ${ffPg(233)}</legend>${ffCondRows(s.conds, 'conds', i)}</fieldset>`;
    else if (sub === 'alma') h += `${ffSelect('ff-resol', 'res', s.res, [['tr', 'Teste de Resistência'], ['ataque', 'Teste de Ataque']], { rot: 'Resolução' })}${s.res === 'tr' ? ffSelect('ff-trattr', 'trAttr', s.trAttr, TRS.map(t => [t[0], t[0]]), { rot: 'TR do alvo' }) : ''}${ffSelect('ff-acao', 'acao', s.acao, [['comum', 'Ação Comum'], ['completa', 'Ação Completa (+nível em dados)'], ['bonus', 'Ação Bônus (−1 − nível em dados)']], { rot: 'Ação' })}</div>${ffTrocas(s, R, { acerto: s.res === 'ataque', cd: s.res === 'tr', alcance: true })}<fieldset class="ff-sub"><legend>Condições ${ffPg(208)}</legend>${ffCondRows(s.conds, 'conds', i)}</fieldset>`;
    else if (sub === 'itens') h += `</div>${ffTexto('ff-itens', 'itensTxt', s.itensTxt, { rot: 'Itens criados (obrigatório)', area: 2, ph: 'Uma espada (custo 2)…' })}`;
    else if (sub === 'transformacao') h += `${ffSelect('ff-tacao', 'transfAcao', s.transfAcao, [['comum', 'Ação Comum'], ['bonus', 'Ação Bônus (−1 efeito)'], ['completa', 'Ação Completa (+1 efeito de nível inferior)']], { rot: 'Ação' })}${ffSelect('ff-tdur', 'transfDur', s.transfDur, [['sustentada', 'Sustentada'], ['duradoura', 'Duradoura (+1 efeito, exaustão)'], ['cena', 'Cena inteira (exaustão)']], { rot: 'Duração' })}</div>`;
    else if (sub === 'invisibilidade') h += `</div>${ffCheck('ff-invt', 'invTecnica', s.invTecnica, 'A técnica é diretamente a capacidade de ficar invisível (libera o Nível 0)')}${ffTexto('ff-inva', 'invAnula', s.invAnula, { rot: 'Como o feitiço é anulado (obrigatório nos Níveis 1 e 2)', area: 2 })}`;
    else h += `</div>`;
    h += `</fieldset>`;
  }
  return h;
}

function ffPintaRes() {
  const box = $('#ff-res'); if (!box) return; const s = FF.s, c = ffFicha(), cx = ffCtx(c), R = ffCalc(s, cx);
  const tipoN = (FF_TIPOS.find(t => t[0] === s.tipo) || ['', ''])[1];
  const nf = v => v == null ? '—' : ffNum(Math.round(v * 10) / 10);
  const valor = R.dados && R.dados[0] > 0 ? ffDado(R.dados) + (R.fixo ? '+' + R.fixo : '') + (R.disparos > 1 ? ` × ${R.disparos}` : '') : R.expr || (R.efeitoTxt ? '' : '—');
  const fatos = [['Ação', R.acao], ['Alcance', R.alcTxt], ['Área', R.areaTxt], ['Resolução', R.resTxt], ['Contínuo', R.continuo ? R.continuo + ' por rodada' : ''], ['Sustento', R.sustento], ['Duração', R.duracao], ['PE máximo', R.peMax ? '−' + R.peMax : ''], ['Ritual', s.conj !== 'normal' && s.tipo !== 'passivo' ? (s.conj === 'estendido' ? 'Estendido, sem teste' : `CD ${R.ritCDTxt || '—'} de Prestidigitação`) + (R.ritTot ? ` · ${R.ritTot} ${R.ritTot === 1 ? 'melhoria' : 'melhorias'}` : '') + (R.ritDano ? ` · +${R.ritDano} de dano (média ${nf(R.mediaRit)})` : '') : '']].filter(f => f[1]);
  box.innerHTML = `<div class="ff-card"><p class="ff-card-k"><span>${ffNvNome(R.i0)}</span> · <span>${esc(tipoN)}</span> · <span>Livro 2.5.2</span></p><h2 class="ff-card-n">${esc(s.nome.trim() || 'Feitiço sem nome')}</h2>
    <dl class="ff-nums"><div><dt>Custo</dt><dd>${s.tipo === 'passivo' ? '0 PE' : R.custo + ' PE'}</dd></div><div class="ff-big"><dt>${esc(R.rotulo)}</dt><dd>${esc(valor) || '<span class="mu">ver efeito</span>'}</dd></div><div><dt>Média</dt><dd>${nf(R.media)}</dd></div><div><dt>Por PE</dt><dd>${nf(R.porPE)}</dd></div><div><dt>Por ação</dt><dd>${nf(R.porAcao)}</dd></div><div><dt>Por metro</dt><dd>${nf(R.porMetro)}</dd></div></dl>
    ${R.efeitoTxt ? `<p class="ff-efeito">${esc(R.efeitoTxt)}</p>` : ''}${R.conds.length ? `<ul class="ff-cl">${R.conds.map(x => `<li><b>${esc(x.n)}</b> (${esc(x.g)}${x.sang ? ', ' + esc(x.sang) : ''}): ${esc(x.dur)}</li>`).join('')}</ul>` : ''}
    ${R.regra ? `<div class="ff-regra-r"><h3>Regra própria</h3><p class="pre">${esc(R.regra)}</p></div>` : ''}
    ${fatos.length ? `<dl class="ff-fatos">${fatos.map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>` : ''}
    ${R.avisos.length ? `<div class="ff-avisos"><h3>Para ajustar (${R.avisos.length})</h3><ul>${R.avisos.map(a => `<li>${esc(a[0])}${a[1] ? ` <span class="src">p. ${esc(a[1])}</span>` : ''}</li>`).join('')}</ul></div>` : '<p class="ff-okk">Dentro das regras do livro.</p>'}
    ${R.livres.length ? `<div class="ff-livres"><h3>Sem regra no livro: decisão do Narrador</h3><ul>${R.livres.map(a => `<li>${esc(a[0])}${a[1] ? ` <span class="src">p. ${esc(a[1])}</span>` : ''}</li>`).join('')}</ul></div>` : ''}
    ${R.expr || (R.dados && R.dados[0] > 0) ? `<button type="button" class="bt mi" data-a="ff-rola">Rolar ${esc(R.expr)}</button>` : ''}
    <details class="ff-onde" ${FF.onde ? 'open' : ''}><summary>De onde vem cada valor (${R.linhas.length})</summary><ol>${R.linhas.map(l => `<li><span>${esc(l[0])}</span>${l[1] !== '' ? `<span class="src">p. ${esc(l[1])}</span>` : ''}</li>`).join('')}</ol></details></div>
    <p class="sr-only" aria-live="polite" id="ff-live">${esc(`${R.custo} PE, ${R.rotulo} ${valor || R.efeitoTxt || ''}, ${R.avisos.length} ${R.avisos.length === 1 ? 'ajuste' : 'ajustes'}`)}</p>`;
  const d = box.querySelector('.ff-onde'); if (d) d.addEventListener('toggle', () => { FF.onde = d.open; });
  const mi = $('#ff-mini'); if (mi) mi.innerHTML = `<span><b>${s.tipo === 'passivo' ? 0 : R.custo} PE</b> · ${esc(valor || R.efeitoTxt || '—')}${R.avisos.length ? ` · <b class="ff-mini-av">${R.avisos.length} ${R.avisos.length === 1 ? 'ajuste' : 'ajustes'}</b>` : ''}</span><button type="button" class="bt mi" data-a="ff-ver-res">Ver resultado</button>`;
}

function ffPintaBib() {
  const b = $('#ff-bib'); if (!b) return; const L = ffBib();
  b.innerHTML = `<h2 id="ff-bib-h">Meus modelos de feitiço</h2><p class="mu">Ficam neste aparelho${store && store.db ? ' e na sua conta' : ''}. Use para reaproveitar um feitiço em outra ficha.</p>
  ${L.length ? `<ul class="ff-bib-l">${L.map((m, j) => { const R = ffCalc(m.s, null); return `<li><div><b>${esc(m.s.nome || 'Feitiço sem nome')}</b><span class="mu">${ffNvNome(R.i0)} · ${esc((FF_TIPOS.find(t => t[0] === m.s.tipo) || ['', ''])[1])} · ${R.custo} PE${R.expr ? ' · ' + esc(R.expr) : ''}</span></div><div class="row wrap"><button type="button" class="bt mi" data-a="ff-bib-abrir" data-i="${j}" aria-label="Abrir ${esc(m.s.nome || 'feitiço sem nome')} na Forja">Abrir</button><button type="button" class="bt mi" data-a="ff-bib-dup" data-i="${j}" aria-label="Duplicar ${esc(m.s.nome || 'feitiço sem nome')}">Duplicar</button><button type="button" class="bt mi" data-a="ff-bib-exp" data-i="${j}" aria-label="Exportar ${esc(m.s.nome || 'feitiço sem nome')}">Exportar</button><button type="button" class="bt mi" data-a="ff-bib-del" data-i="${j}" aria-label="Excluir ${esc(m.s.nome || 'feitiço sem nome')}">Excluir</button></div></li>`; }).join('')}</ul><button type="button" class="bt mi" data-a="ff-bib-exptodos">Exportar todos (${L.length})</button>` : '<p class="mu">Nenhum modelo salvo ainda.</p>'}`;
}
function ffBib() { const m = meta(); if (!Array.isArray(m.ffBib)) m.ffBib = []; m.ffBib = m.ffBib.filter(x => x && x.s).map(x => ({ id: safeId(x.id) || uid(), s: ffNormaliza(x.s), t: +x.t || 0 })); return m.ffBib; }
function ffBibGrava(L) { const m = meta(); m.ffBib = L.slice(0, FF_MAX_BIB); save(m); }

/* ---------- eventos ---------- */
function ffSet(path, v) {
  const ks = path.split('.'); if (ks.some(k => k === '__proto__' || k === 'constructor' || k === 'prototype')) return;
  let o = FF.s; for (let j = 0; j < ks.length - 1; j++) { o = o[ks[j]]; if (o == null) return; } o[ks.at(-1)] = v;
}
function ffValor(el) {
  const t = el.dataset.ffT; if (t === 'b') return el.checked; if (t === 'nv') return el.value === 'TM' ? 'TM' : +el.value;
  if (t === 'n') { if (el.value === '' && /tmNivel|ritCD0/.test(el.dataset.ff)) return ''; const n = Math.round(+el.value); return Number.isFinite(n) ? n : 0; }
  return el.value;
}
function ffEv(ev) {
  const el = ev.target; if (!el || !el.closest || !el.closest('#ff-form')) return;
  if (el.id === 'ff-fbk') { if (ev.type === 'change') { FF.fbk = el.value; ffPintaForm(); } return; }
  if (el.id === 'ff-fbv') return;
  const p = el.dataset.ff; if (!p) return;
  const estrut = el.tagName === 'SELECT' || el.type === 'checkbox';
  if (ev.type === 'input' && estrut) return;
  if (ev.type === 'change' && !estrut) return; /* "change" ao sair do campo não redesenha: o próximo toque cairia num campo já trocado */
  if (p === '_ficha') { FF.ficha = el.value; FF.idx = -1; ffAplicaBase(); ffRascunho(); ffPintaForm(); ffPintaRes(); return; }
  ffSet(p, ffValor(el));
  if (/^conds\.\d+\.g$|^curaConds\.\d+\.g$/.test(p)) { const ks = p.split('.'); const c = FF.s[ks[0]][+ks[1]]; if (!ffCondNomes(c.g).includes(c.n)) c.n = FF_CONDS[c.g][0]; }
  if (p === 'esp' && (FF.s.esp === 'destrutivo' || FF.s.esp === 'cataclismico')) { FF.s.alvo = 'area'; FF.s.conj = 'estendido'; FF.s.res = 'tr'; }
  if (p === 'esp' && FF.s.esp === 'multiplos') { FF.s.alvo = 'unico'; FF.s.res = 'ataque'; }
  if (p === 'tipo' && FF.s.tipo === 'passivo' && FF.s.nivel === 'TM') FF.s.nivel = 5;
  FF.s = ffNormaliza(FF.s);
  ffRascunho();
  if (estrut) ffPintaForm(); ffPintaRes();
}
document.addEventListener('input', ffEv); document.addEventListener('change', ffEv);
function ffAplicaBase() { const L = ffBaseLista(), t = L.find(b => b.k === 'tipo'), r = L.find(b => b.k === 'res'); if (t && !FF.s.tipoDano) FF.s.tipoDano = t.v; if (r && FF.s.tipo === 'dano' && FF.s.alvo === 'unico' && !FF.s.esp) FF.s.res = r.v; }
const ffRefaz = (fo) => { FF.s = ffNormaliza(FF.s); ffRascunho(); ffPintaForm(); ffPintaRes(); if (fo) { const e = document.getElementById(fo) || $(fo); if (e) e.focus(); } };
A['ff-cond-add'] = el => { const p = el.dataset.p; FF.s[p].push({ g: 'fraca', n: 'Abalado' }); const j = FF.s[p].length - 1; ffRefaz(`ff-${p}-g-${j}`); };
A['ff-cond-del'] = el => { const p = el.dataset.p; FF.s[p].splice(+el.dataset.i, 1); ffRefaz($(`[data-a="ff-cond-add"][data-p="${p}"]`) ? null : null); const b = $(`[data-a="ff-cond-add"][data-p="${p}"]`); if (b) b.focus(); };
A['ff-ef-add'] = () => { if (FF.s.efeitos.length >= 8) { toast('No máximo 8 efeitos.'); return; } FF.s.efeitos.push({ ef: 'rd', nivel: 0, dur: 'imediata', acao: '', umAtaque: false, rod: 2, tipos: 0 }); ffRefaz(`ff-ef-${FF.s.efeitos.length - 1}`); };
A['ff-ef-del'] = el => { FF.s.efeitos.splice(+el.dataset.i, 1); ffRefaz(); const b = $('[data-a="ff-ef-add"]'); if (b) b.focus(); };
A['ff-fb-add'] = () => { const k = FF.fbk || 'tipo', v = ($('#ff-fbv') || {}).value || ''; if (!String(v).trim()) { toast('Escreva a regra antes de adicionar.'); const e = $('#ff-fbv'); if (e) e.focus(); return; } const L = ffBaseLista().slice(); L.push({ k, v: String(v).trim() }); ffBaseGrava(L); ffAplicaBase(); ffRefaz('ff-fbv'); toast('Regra adicionada ao funcionamento básico.'); };
A['ff-fb-del'] = el => { const L = ffBaseLista().slice(); L.splice(+el.dataset.i, 1); ffBaseGrava(L); ffRefaz('ff-fbk'); };
A['ff-fb-todos'] = () => { const c = ffFicha(), box = $('#ff-fb-todos'); if (!c || !box) return; const L = ffBaseLista(), cx = ffCtx(c);
  const res = (c.feiticos || []).map(f => { if (!f.forja) return [f.nome, null]; const s = ffNormaliza(f.forja), R = ffCalc(s, cx); const bad = ffBaseCheca(s, R, L).filter(x => x[1] && x[1] !== true); return [f.nome, bad.map(x => ffBaseTxt(x[0]) + ': ' + x[1]).concat(R.avisos.map(a => a[0]))]; });
  box.innerHTML = `<ul class="ff-todos">${res.map(([n, b]) => `<li><b>${esc(n)}</b>: ${b == null ? '<span class="mu">criado fora da Forja (confira à mão)</span>' : b.length ? `<span class="ff-bad">${b.map(esc).join('; ')}</span>` : 'dentro das regras'}</li>`).join('')}</ul>`; };
A['ff-desliga'] = () => { FF.ficha = ''; FF.idx = -1; ffRascunho(); ffPintaForm(); ffPintaRes(); };
A['ff-novo-ed'] = () => { FF.idx = -1; ffRascunho(); ffPintaForm(); toast('Agora salvar cria um feitiço novo na ficha.'); };
A['ff-novo'] = () => { modal(`<h3>Começar do zero?</h3><p>O rascunho atual será descartado. Modelos salvos e feitiços da ficha não mudam.</p><div class="row"><button class="bt pr" data-a="ff-novo-ok">Começar do zero</button><button class="bt" data-a="fecha">Cancelar</button></div>`); };
A['ff-novo-ok'] = () => { closeModal(); FF.s = ffNovo(); FF.idx = -1; ffAplicaBase(); ffRefaz('ff-nome'); };
A['ff-dup'] = () => { FF.s = ffNormaliza(JSON.parse(JSON.stringify(FF.s))); FF.s.nome = (FF.s.nome || 'Feitiço') .slice(0, 70) + ' (cópia)'; FF.idx = -1; ffRefaz('ff-nome'); toast('Cópia criada: salvar agora cria um feitiço novo.'); };
A['ff-ver-res'] = () => { const r = $('#ff-res .ff-card'); if (!r) return; r.setAttribute('tabindex', '-1'); r.scrollIntoView({ block: 'start', behavior: 'smooth' }); r.focus({ preventScroll: true }); };
A['ff-rola'] = () => { const R = ffCalc(FF.s, ffCtx(ffFicha())); const x = R.expr; if (x && rollExpr(x)) rollDice(x, (FF.s.nome || 'Feitiço') + ': ' + R.rotulo); };
A['ff-salvar'] = () => {
  const c = ffFicha();
  if (!c) { const L = list('char'); if (!L.length) { toast('Crie uma ficha primeiro, ou salve como modelo.'); return; }
    modal(`<h3 id="ff-esc-h">Salvar em qual ficha?</h3><form data-s="ff-escolhe" class="pil"><label class="fld"><span>Ficha</span><select name="id">${L.map(x => `<option value="${esc(x.id)}">${esc(x.nome || 'Sem nome')}</option>`).join('')}</select></label><div class="row"><button class="bt pr">Salvar nesta ficha</button><button type="button" class="bt" data-a="fecha">Cancelar</button></div></form>`); return; }
  ffGravaNaFicha(c);
};
Fm['ff-escolhe'] = f => { const d = new FormData(f); const id = d.get('id'), c = ent(id); closeModal(); if (!c || c.kind !== 'char') return; FF.ficha = id; FF.idx = -1; ffGravaNaFicha(c); ffPintaForm(); ffPintaRes(); };
function ffGravaNaFicha(c) {
  const R = ffCalc(FF.s, ffCtx(c)); const f = ffParaFicha(R.s, R); c.feiticos = c.feiticos || [];
  const ed = FF.idx >= 0 ? c.feiticos[FF.idx] : null;
  if (ed) { f.id = ed.id || uid(); c.feiticos[FF.idx] = f; } else { f.id = uid(); c.feiticos.push(f); FF.idx = c.feiticos.length - 1; }
  save(c); ffRascunho(); ffPintaForm();
  toast(`${f.nome} ${ed ? 'atualizado' : 'salvo'} na ficha de ${c.nome || 'Sem nome'}${R.avisos.length ? ` (com ${R.avisos.length} ${R.avisos.length === 1 ? 'ajuste pendente' : 'ajustes pendentes'})` : ''}.`);
}
A['ff-modelo'] = () => { const L = ffBib().slice(); if (L.length >= FF_MAX_BIB) { toast(`No máximo ${FF_MAX_BIB} modelos.`); return; } L.unshift({ id: uid(), s: ffNormaliza(FF.s), t: Date.now() }); ffBibGrava(L); ffPintaBib(); toast('Salvo nos seus modelos.'); };
A['ff-bib-abrir'] = el => { const m = ffBib()[+el.dataset.i]; if (!m) return; FF.s = ffNormaliza(m.s); FF.idx = -1; ffRefaz('ff-nome'); const f = $('#ff-form'); if (f) f.scrollIntoView({ block: 'start' }); toast('Modelo aberto na Forja.'); };
A['ff-bib-dup'] = el => { const L = ffBib().slice(), m = L[+el.dataset.i]; if (!m) return; const n = ffNormaliza(m.s); n.nome = (n.nome || 'Feitiço').slice(0, 70) + ' (cópia)'; L.splice(+el.dataset.i + 1, 0, { id: uid(), s: n, t: Date.now() }); ffBibGrava(L); ffPintaBib(); const b = $(`[data-a="ff-bib-abrir"][data-i="${+el.dataset.i + 1}"]`); if (b) b.focus(); };
A['ff-bib-del'] = el => { const m = ffBib()[+el.dataset.i]; if (!m) return; modal(`<h3>Excluir o modelo ${esc(m.s.nome || 'sem nome')}?</h3><p>Feitiços já salvos em fichas não mudam.</p><div class="row"><button class="bt pr" data-a="ff-bib-del-ok" data-i="${+el.dataset.i}">Excluir</button><button class="bt" data-a="fecha">Cancelar</button></div>`); };
A['ff-bib-del-ok'] = el => { const L = ffBib().slice(); L.splice(+el.dataset.i, 1); closeModal(); ffBibGrava(L); ffPintaBib(); toast('Modelo excluído.'); };
const ffArq = L => JSON.stringify({ formato: 'fm-onigiri-feiticos', v: 1, livro: 'LR v2.5.2', feiticos: L.map(ffNormaliza) }, null, 1);
const ffSlug = s => (ffNorm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'feitico').slice(0, 40);
A['ff-exp'] = () => download(`feitico-${ffSlug(FF.s.nome)}.json`, ffArq([FF.s]));
A['ff-bib-exp'] = el => { const m = ffBib()[+el.dataset.i]; if (m) download(`feitico-${ffSlug(m.s.nome)}.json`, ffArq([m.s])); };
A['ff-bib-exptodos'] = () => download('feiticos-modelos.json', ffArq(ffBib().map(m => m.s)));
A['ff-imp'] = () => { const f = $('#ff-imp-f'); if (f) f.click(); };
/* importação validada: só JSON, até 200 KB, até 100 feitiços, cada um passa por ffNormaliza */
function ffImporta(txt) {
  if (txt.length > FF_MAX_JSON) throw new Error('arquivo maior que 200 KB');
  let o; try { o = JSON.parse(txt); } catch (e) { throw new Error('não é um arquivo da Forja'); }
  let L = Array.isArray(o) ? o : o && Array.isArray(o.feiticos) ? o.feiticos : o && typeof o === 'object' && ('tipo' in o || 'nivel' in o) ? [o] : null;
  if (!L) throw new Error('não encontrei feitiços no arquivo');
  L = L.filter(x => x && typeof x === 'object' && !Array.isArray(x)).map(x => x.forja && typeof x.forja === 'object' ? x.forja : x);
  if (!L.length) throw new Error('nenhum feitiço válido'); if (L.length > 100) throw new Error('mais de 100 feitiços');
  return L.map(ffNormaliza);
}
A['ffimp'] = el => { const f = el.files[0]; if (!f) return; if (f.size > FF_MAX_JSON) { toast('Arquivo grande demais (máximo 200 KB).'); return; }
  f.text().then(t => { let L; try { L = ffImporta(t); } catch (e) { toast('Não foi possível importar: ' + e.message + '.'); return; }
    const B = ffBib().slice(); const cabe = Math.max(0, FF_MAX_BIB - B.length); L.slice(0, cabe).reverse().forEach(s => B.unshift({ id: uid(), s, t: Date.now() })); ffBibGrava(B);
    FF.s = L[0]; FF.idx = -1; ffRefaz('ff-nome'); ffPintaBib(); toast(`${Math.min(L.length, cabe)} ${L.length === 1 ? 'feitiço importado' : 'feitiços importados'} para os seus modelos; o primeiro está aberto.`); }).catch(() => toast('Não foi possível ler o arquivo.')); };


/* ================= Domínio ================= */
const FD_RASC = 'fd:rascunho', FD_MAX_BIB = 100, FD_MAX_JSON = 200 * 1024;
const FD = { s: null, ficha: '', idx: -1, aba: 'expansao', t: 0, onde: false, io: null, msg: '' };
const FD_ABAS = [['liberacao', 'Liberação Máxima'], ['expansao', 'Expansão de Domínio'], ['confronto', 'Confronto de Domínios']];

/* ---------- tabelas do livro ---------- */
/* modelos: custo em PE, rodadas de Exaustão de Técnica, duração base (+ DOM), página */
const FD_MODELOS = { incompleta: { n: 'Incompleta', pe: 15, exa: 1, dur: 1, pg: 183 }, completa: { n: 'Completa', pe: 20, exa: 2, dur: 3, pg: 183 }, semBarreiras: { n: 'Sem Barreiras', pe: 25, exa: 5, dur: null, pg: 184 } };
/* efeitos de expansão (p. 240-244): componentes numéricos por Nível de Aptidão em Domínio 1 a 5 */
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
const fdPg = p => `<span class="src">p. ${p}</span>`;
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
function _fdNovo() { return { ex: fdNovoEx(), lm: fdNovoLm(), cf: fdNovoCf() }; }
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
  /* acesso a níveis de Feitiço: p. 199; Especialista em Técnica puro adianta a evolução (p. 78) */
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
  /* pré-requisitos (p. 183-184) */
  const req = (nome, cond, p, tem) => { pre(nome, tem === undefined ? cond : cx ? cond && tem : null, p); if (cx && !(cond && (tem == null || tem))) av(`Pré-requisito: ${nome}`, p); };
  req(`Nível de Aptidão em Domínio ${s.modelo === 'incompleta' ? 1 : s.modelo === 'completa' ? (comAG ? 4 : 3) : 5}`, P.dom >= (s.modelo === 'incompleta' ? 1 : s.modelo === 'completa' ? (comAG ? 4 : 3) : 5), s.modelo === 'incompleta' ? 183 : comAG ? 184 : 183);
  req(`Nível ${s.modelo === 'incompleta' ? 8 : s.modelo === 'completa' ? (comAG ? 14 : 10) : 20}`, P.n >= (s.modelo === 'incompleta' ? 8 : s.modelo === 'completa' ? (comAG ? 14 : 10) : 20), s.modelo === 'incompleta' ? 183 : comAG ? 184 : 183);
  if (s.modelo !== 'incompleta') { req(`Nível de Aptidão em Barreira ${s.modelo === 'completa' ? (comAG ? 4 : 3) : 5}`, P.bar >= (s.modelo === 'completa' ? (comAG ? 4 : 3) : 5), comAG ? 184 : 183); req('Aptidão Técnicas de Barreira', true, 183, cx ? cx.barreira : null); req('Aptidão Expansão de Domínio Incompleta', true, 183, cx ? cx.incomp : null); }
  req(`Aptidão Expansão de Domínio ${M.n}`, true, M.pg, cx ? (s.modelo === 'incompleta' ? cx.incomp : s.modelo === 'completa' ? cx.comp : cx.sb) : null);
  if (comAG) { req('Aptidão Acerto Garantido (Expansão Completa)', true, 184, cx ? cx.agApt && cx.comp : null); req(s.modelo === 'semBarreiras' ? 'Mestre em Feitiçaria' : 'Treinamento em Feitiçaria', true, 184, cx ? cx.feitT >= (s.modelo === 'semBarreiras' ? 2 : 1) : null); }
  if (cx && cx.semTec) av('Esta ficha não tem técnica amaldiçoada: a expansão imbui a técnica nas barreiras (p. 184, p. 239)', 239);
  /* custo, duração e exaustão (p. 183-184, 187) */
  R.custo = M.pe + (s.modelo === 'completa' && s.ag.on ? 5 : 0);
  lin(`Custo da Expansão ${M.n}: ${M.pe} PE`, M.pg); if (s.modelo === 'completa' && s.ag.on) lin('Acerto Garantido na Completa: +5 PE', 184);
  if (s.modelo === 'semBarreiras') lin('Sem Barreiras: mesmos efeitos e custo de uma Completa com Acerto Garantido (25 PE)', 184);
  if (M.dur != null) { R.dur = M.dur + P.dom; R.durTxt = `${R.dur} rodadas`; lin(`Duração: ${M.dur} + Nível de Aptidão em Domínio (${P.dom}) = ${R.dur} rodadas`, M.pg); }
  else { R.durTxt = 'decisão do Narrador'; livre('Duração da Sem Barreiras: o livro dá os mesmos efeitos e custo da Completa com Acerto Garantido, mas não fixa a duração', 184); }
  R.exa = s.modelo === 'completa' && s.ag.on ? 4 : M.exa;
  lin(`Exaustão de Técnica ao encerrar: técnica inutilizável por ${R.exa} ${R.exa === 1 ? 'rodada' : 'rodadas'}`, 187);
  lin('Abrir: Ação Comum, duas mãos livres e capacidade de fala', 239);
  /* área (p. 183, 341, 67 do Guia do Mestre via Treino de Domínios) */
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
  /* barreira: PV do domo (p. 187, 188, 339) */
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
  /* efeitos (p. 239-244) */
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
    if (e.k === 'especial') { if (!e.txt.trim()) av('Descreva o Efeito Especial (feito entre o Jogador e o Narrador)', 244); lin('Efeito Especial: valem as regras de Feitiços Inviáveis, com as ressalvas da p. 244 (PE só por acontecimento específico; auxiliar sustentada ou transformação sem custo de sustentação)', 238); livre('Efeito Especial: o efeito e o equilíbrio dele são decididos entre o Jogador e o Narrador', 244); }
    R.efs.push(o);
  });
  if (vistos.amb_cond && s.efeitos.filter(e => e.k === 'amb_cond').length > 1) { /* já avisado como repetido */ }
  if (!s.efeitos.length) av('A expansão precisa de pelo menos um efeito', 239);
  if (R.usados > R.slots) av(`Efeitos acima do limite: ${R.usados} vagas usadas (efeitos + fortalecimentos), o limite é ${R.slots}`, 239);
  /* Acerto Garantido (p. 184, 245) */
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
  /* efeitos ao abrir (p. 239) e confronto (p. 185, 341) */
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

/* ---------- simulador do Confronto (p. 185-186) ---------- */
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
    if (B.modelo === 'semBarreiras') livre.push(['Contestar com a Sem Barreiras: a p. 186 só fala de Incompleta e Completa; decisão do Narrador', 186]);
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
        if (exc) livre.push([`${L.nome} tem bônus 5 ou mais acima e Domínio só 1 menor, mas é quem expandiu primeiro: a p. 185 dá o teste a "aquele que esteja buscando confrontar". Aplicar a exceção a quem expandiu primeiro é decisão do Narrador`, 185]);
        else if (H.dom - L.dom === 1) p(`Exceção (não se aplica): com diferença de 1 no Domínio, ${L.nome} confrontaria com teste se tivesse bônus 5 ou mais acima (${sig(L.bonus)} contra ${sig(H.bonus)})`, 185);
        return R;
      }
    } else { R.teste = true; p(`Mesmo Nível de Aptidão em Domínio (${A.dom}): teste decisivo`, 185); }
  } else {
    if (B.modelo === 'incompleta') return contestar(`${B.nome} expande uma Incompleta dentro de um domínio ativo: é uma Contestação, não um Confronto`, 186);
    if (A.dom !== B.dom) { const r = contestar(`Níveis de Aptidão em Domínio diferentes (${A.dom} contra ${B.dom}) com o domínio de ${A.nome} já ativo: ${B.nome} inicia uma Contestação em vez de um Confronto`, 185); if (B.dom > A.dom) livre.push([`A p. 186 descreve a Contestação de quem tem Domínio menor; com o Domínio de ${B.nome} maior, a p. 185 também manda contestar. Confirme com o Narrador`, 186]); return r; }
    if (A.modelo === 'incompleta') livre.push([`${A.nome} usa uma Incompleta ativa: a p. 185 diz que a Incompleta perderia sempre um Confronto; como fica contra uma Incompleta já aberta é decisão do Narrador`, 185]);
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

/* ---------- Liberação Máxima (Técnica Máxima, p. 194) ---------- */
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
  X.linhas.push(['O livro chama de Liberação Máxima (p. 87, p. 230) a habilidade definitiva da técnica; a única com regra própria é a Técnica Máxima', 194]);
  X.linhas.push(['Técnica Máxima: custa 25 PE', 194]);
  X.linhas.push([`Recarga depois de usar: ${X.recTxt}`, 194]); X.linhas.push(['Divisão arredondada para baixo', 365]);
  if (manual) { if (n5) { X.rec = Math.max(0, X.rec - 1); X.recMan = true; X.linhas.push([`Manual de Técnica com acesso ao Nível 5: recarga −1 (${X.rec} rodadas)`, 169]); } else X.linhas.push(['Manual de Técnica só reduz a recarga quando você já acessa Feitiços de Nível 5', 169]); }
  X.linhas.push([soN4 ? 'Acesso só ao Nível 4: a Técnica Máxima usa os valores de Nível 5; ao acessar o Nível 5, passa aos valores próprios' : 'Acesso ao Nível 5: a Técnica Máxima usa os valores próprios de uma', 194]);
  if (cx) {
    pre('Mestre em Feitiçaria', cx.feitT >= 2, 194); pre(`Capacidade de conjurar Feitiços de Nível 4 (a ficha acessa até o Nível ${cx.maxNv})`, cx.maxNv >= 4, cx.puro ? '78, 199' : 199); pre('Aptidão Técnica Máxima', cx.tm, 194);
    if (cx.feitT < 2) X.avisos.push(['Pré-requisito: Mestre em Feitiçaria', 194]);
    if (cx.multi) X.livres.push(['Ficha multiclasse com Especialista em Técnica: Adiantar a Evolução (p. 78) não foi aplicada ao acesso a níveis; confirme com o Narrador', 78]);
    let tot = cx.tm ? 1 : 0; const parts = cx.tm ? ['1 pela aptidão Técnica Máxima'] : [];
    if (cx.libExp) { const e = 1 + (cx.n >= 12 ? 1 : 0) + (cx.n >= 16 ? 1 : 0); tot += e; parts.push(`${e} por Liberações Expandidas (+1 ao obter, +1 no nível 12 e +1 no 16)`); }
    const usadas = (cx.c.feiticos || []).filter(f => f && String(f.nivel) === 'Máx').length;
    X.total = tot; X.usadas = usadas; X.linhas.push([`Liberações Máximas desta ficha: ${tot}${parts.length ? ' (' + parts.join('; ') + ')' : ''}; já criadas: ${usadas}`, cx.libExp ? '87, 194' : 194]);
    if (tot && usadas >= tot) X.avisos.push([`A ficha já tem ${usadas} de ${tot} ${tot === 1 ? 'Liberação Máxima' : 'Liberações Máximas'}: salvar cria uma a mais`, cx.libExp ? 87 : 194]);
    if (cx.esp) { const b = 3 * (cx.mod || 0) + 3 * cx.n; X.linhas.push([`Conjuração Aprimorada (Especialista em Técnica): Técnica Máxima de dano soma 3 × modificador (${cx.mod || 0}) + 3 × nível (${cx.n}) = +${b} de dano`, 78]); X.bonusEsp = b; }
  } else { pre('Mestre em Feitiçaria', null, 194); pre('Capacidade de conjurar Feitiços de Nível 4', null, 194); pre('Aptidão Técnica Máxima (ou Liberação Máxima extra de Liberações Expandidas)', null, '87, 194'); }
  if (l.tipo === 'passivo') X.avisos.push(['Passivo não tem linha de Técnica Máxima nas tabelas (p. 235-236)', 235]);
  if (l.tipo === 'especial' && l.espSub === 'shikigami') X.livres.push(['Shikigami: a p. 230 diz que é impossível fazer Liberação Máxima em Feitiços de Shikigami, mas a mesma página trata da recarga de uma Técnica Máxima de Criação de Shikigami (conta depois de dissipar). Decisão do Narrador', 230]);
  if (l.tipo === 'especial' && l.espSub === 'itens') X.avisos.push(['Criação de Itens não tem linha de Técnica Máxima (p. 229)', 229]);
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
  mu('Shikigami: Grau Especial com +2 ações ou características; PE máximo −12 (a Técnica Máxima conta como "Nível 6" só aqui); recarga conta depois de dissipar', 230);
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
  const desc = (s.desc.trim() ? s.desc.trim() + '\n\n' : '') + L.join('\n') + '\n(Forja de Domínio, Livro 2.5.2)';
  const amb = s.efeitos.find(e => e.k === 'amb_dano');
  return { nome: s.nome.trim() || 'Expansão sem nome', nivel: 'Dom', pe: R.custo, acao: 'Comum', alcance: R.areaTxt, dano: R.expr && rollExpr(R.expr) ? R.expr : '', tipo: amb && amb.tipoDano.trim() ? amb.tipoDano.trim() : 'Expansão ' + M.n, tr: '', desc: desc.slice(0, 6000), dominio: JSON.parse(JSON.stringify(s)) };
}

/* ---------- estado: rascunho e rota ---------- */
function fdRascunhoLe() { try { const o = JSON.parse(localStorage.getItem(FD_RASC) || 'null'); if (o && o.s) return o; } catch (e) { fmLog('forja-dominio.js:375', e); } return null; }
function fdRascunho() { clearTimeout(FD.t); FD.t = setTimeout(() => { try { localStorage.setItem(FD_RASC, JSON.stringify({ s: FD.s, ficha: FD.ficha, idx: FD.idx, aba: FD.aba, t: Date.now() })); } catch (e) { fmLog('forja-dominio.js:376', e); } const st = $('#fd-rasc'); if (st) st.textContent = 'Rascunho salvo neste aparelho.'; }, 250); }
function fdEditando() { const c = fdFicha(); return c && FD.idx >= 0 && c.feiticos[FD.idx] ? c.feiticos[FD.idx] : null; }
const fdAbasHtml = (atual, fid) => `<nav class="fd-abas" aria-label="Forjas da técnica"><a href="/forja${fid ? '/' + esc(fid) : ''}"${atual === 'feiticos' ? ' aria-current="page"' : ''}>Feitiços</a>${FD_ABAS.map(([k, n]) => `<a href="/forja/${k}${fid ? '/' + esc(fid) : ''}"${atual === k ? ' aria-current="page"' : ''}>${esc(n)}</a>`).join('')}<a href="/forja/equipamento${fid ? '/' + esc(fid) : ''}"${atual === 'equipamento' ? ' aria-current="page"' : ''}>Equipamentos</a></nav>`;

/* ---------- interface ---------- */
function fdCampo(rot, ctrl, o = {}) { return `<div class="fld ff-f${o.cls ? ' ' + o.cls : ''}"><label for="${o.id}">${esc(rot)}${o.pg ? ' ' + fdPg(o.pg) : ''}</label>${ctrl}${o.dica ? `<span class="ff-dica" id="${o.id}-d">${o.dica}</span>` : ''}</div>`; }
function fdSelect(id, path, v, opts, o = {}) { return fdCampo(o.rot, `<select id="${id}" data-fd="${path}"${o.t ? ` data-fd-t="${o.t}"` : ''}${o.dica ? ` aria-describedby="${id}-d"` : ''}${o.dis ? ' disabled' : ''}>${fdSel(v, opts)}</select>`, { id, dica: o.dica, cls: o.cls, pg: o.pg }); }
function fdNumero(id, path, v, o = {}) { return fdCampo(o.rot, `<input id="${id}" type="number" inputmode="numeric" data-fd="${path}" data-fd-t="${o.vazio ? 'nv' : 'n'}" value="${esc(v)}"${o.min != null ? ` min="${o.min}"` : ''}${o.max != null ? ` max="${o.max}"` : ''}${o.dica ? ` aria-describedby="${id}-d"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>`, { id, dica: o.dica, cls: o.cls, pg: o.pg }); }
function fdTexto(id, path, v, o = {}) { return fdCampo(o.rot, o.area ? `<textarea id="${id}" data-fd="${path}" rows="${o.area}" maxlength="${o.max || 1000}"${o.dica ? ` aria-describedby="${id}-d"` : ''} placeholder="${esc(o.ph || '')}">${esc(v)}</textarea>` : `<input id="${id}" type="text" data-fd="${path}" value="${esc(v)}" maxlength="${o.max || 80}"${o.list ? ` list="${o.list}"` : ''}${o.dica ? ` aria-describedby="${id}-d"` : ''} placeholder="${esc(o.ph || '')}" autocomplete="off">`, { id, dica: o.dica, cls: o.cls, pg: o.pg }); }
function fdCheck(id, path, v, rot, o = {}) { return `<label class="chk ff-chk" for="${id}"><input type="checkbox" id="${id}" data-fd="${path}" data-fd-t="b"${v ? ' checked' : ''}${o.dis ? ' disabled' : ''}> <span>${rot}</span></label>`; }
const fdChars = () => list('char');
function fdLigaHtml(c, cx) {
  const ed = FD.aba === 'expansao' ? fdEditando() : null, L = fdChars();
  return `<fieldset class="ff-set ff-liga fd-liga"><legend>Ficha</legend>${c ? `<p>Ligada a <b>${esc(cx ? cx.nome : c.nome)}</b>${cx ? ` · nível ${cx.n} · BT ${cx.bt} · Domínio ${cx.dom} · Barreira ${cx.bar}${FD.aba === 'liberacao' ? ` · acessa Feitiços até o Nível ${cx.maxNv} ${fdPg(cx.puro ? '78, 199' : 199)}` : ''}` : ''}</p>${cx && cx.inato && FD.aba === 'expansao' ? `<p class="ff-dica">Domínio inato da ficha ${fdPg(16)}: “${esc(String(cx.inato).slice(0, 240))}${String(cx.inato).length > 240 ? '…' : ''}”</p>` : ''}${ed ? `<p class="ff-edit">Editando <b>${esc(ed.nome)}</b> desta ficha. Salvar substitui essa expansão.</p>` : ''}<div class="row wrap"><button type="button" class="bt mi" data-a="fd-desliga">Desligar da ficha</button>${ed ? '<button type="button" class="bt mi" data-a="fd-novo-ed">Criar outra em vez de editar</button>' : ''}</div>`
    : L.length ? fdSelect('fd-ficha', '_ficha', '', [['', 'Nenhuma (valores à mão)'], ...L.map(x => [x.id, x.nome || 'Sem nome'])], { rot: 'Ligar a uma ficha', dica: 'Ligada, a Forja lê o nível, o BT, as aptidões, os treinos e as perícias do personagem e salva direto na ficha.' }) : '<p class="mu">Sem fichas neste aparelho: preencha os valores à mão.</p>'}</fieldset>`;
}
function fdPinta() {
  const F = $('#fd-form'); if (!F) return; const foco = document.activeElement && F.contains(document.activeElement) ? document.activeElement.id : '';
  const c = fdFicha(), cx = fdCtx(c);
  F.innerHTML = FD.aba === 'liberacao' ? fdFormLm(c, cx) : FD.aba === 'confronto' ? fdFormCf() : fdFormEx(c, cx);
  if (foco) { const el = document.getElementById(foco); if (el) el.focus({ preventScroll: true }); }
  fdPintaRes();
}
const fdPreHtml = L => L.length ? `<ul class="fd-pre">${L.map(([t, ok, p]) => `<li class="${ok === true ? 'ff-ok' : ok === false ? 'ff-mal' : 'ff-nota'}"><span class="ff-base-i" aria-hidden="true">${ok === true ? fi('confirmar', 'fi-sm') : ok === false ? fi('fechar', 'fi-sm') : '•'}</span><span>${esc(t)}${ok === false ? ' <b class="ff-bad">(falta)</b>' : ok == null ? ' <span class="mu">(confira)</span>' : ''} ${fdPg(p)}</span></li>`).join('')}</ul>` : '';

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
    if (e.k === 'amb_cond') h += `<fieldset class="ff-sub"><legend>Condições ${fdPg(243)}</legend><p class="ff-dica">${r.orc != null ? `${r.gasto} de ${r.orc} dados usados. ` : ''}Fraca custa 1 dado, média 3, forte 5 ${fdPg(208)}. Duram 1 rodada.</p><ul class="ff-conds">${e.conds.map((cd, q) => `<li><div class="ff-g2">${fdSelect(`fd-c-g-${j}-${q}`, `ex.efeitos.${j}.conds.${q}.g`, cd.g, FF_GRUPOS.slice(0, 3).map(g => [g[0], `${g[1]} (${g[2]} ${g[2] > 1 ? 'dados' : 'dado'})`]), { rot: `Condição ${q + 1}: grupo` })}${fdSelect(`fd-c-n-${j}-${q}`, `ex.efeitos.${j}.conds.${q}.n`, cd.n, ffCondNomes(cd.g).map(n => [n, n]), { rot: 'Condição' })}</div><button type="button" class="bt mi" data-a="fd-cond-del" data-j="${j}" data-q="${q}" aria-label="Remover a condição ${q + 1} (${esc(cd.n)})">Remover</button></li>`).join('')}</ul><button type="button" class="bt mi" data-a="fd-cond-add" data-j="${j}">Adicionar condição</button></fieldset>`;
    h += `<p class="fd-ef-v">${esc(r.txt || '')}</p><button type="button" class="bt mi" data-a="fd-ef-del" data-j="${j}" aria-label="Remover efeito ${j + 1} (${esc(D.n)})">Remover efeito</button></li>`;
  });
  h += `</ol><button type="button" class="bt mi" data-a="fd-ef-add">Adicionar efeito</button></fieldset>`;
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
  h += `<div class="ff-acts" role="group" aria-label="Salvar e compartilhar"><button type="button" class="bt pr" data-a="fd-salvar">${ed ? 'Salvar alterações na ficha' : 'Salvar na ficha'}</button><button type="button" class="bt" data-a="fd-modelo">Salvar como modelo</button><button type="button" class="bt" data-a="fd-exp">Exportar arquivo</button><button type="button" class="bt" data-a="fd-imp">Importar arquivo</button><button type="button" class="bt" data-a="fd-novo">Começar do zero</button></div>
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
  h += `<div class="ff-acts" role="group" aria-label="Salvar"><button type="button" class="bt pr" data-a="fd-lm-salvar">Salvar na ficha</button><button type="button" class="bt" data-a="fd-lm-forja">Continuar na Forja de Feitiços</button><button type="button" class="bt" data-a="fd-lm-modelo">Salvar como modelo de feitiço</button></div>`;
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
  h += `<div class="ff-acts" role="group" aria-label="Rolagem"><button type="button" class="bt pr" data-a="fd-cf-rola">Rolar 1d10 para A e B</button><button type="button" class="bt" data-a="fd-cf-limpa">Limpar os dados</button><button type="button" class="bt" data-a="fd-cf-troca">Trocar A e B</button></div>`;
  return h;
}

/* cartão de resultado */
function fdLista(cls, tit, L) { return L.length ? `<div class="${cls}"><h3>${esc(tit)}</h3><ul>${L.map(a => `<li>${esc(a[0])}${a[1] !== '' && a[1] != null ? ` <span class="src">p. ${esc(a[1])}</span>` : ''}</li>`).join('')}</ul></div>` : ''; }
function fdOnde(L) { return `<details class="ff-onde"${FD.onde ? ' open' : ''}><summary>De onde vem cada valor (${L.length})</summary><ol>${L.map(l => `<li><span>${esc(l[0])}</span>${l[1] !== '' ? `<span class="src">p. ${esc(l[1])}</span>` : ''}</li>`).join('')}</ol></details>`; }
function fdPintaRes() {
  const box = $('#fd-res'); if (!box) return; const c = fdFicha(), cx = fdCtx(c); let h = '', mini = '', live = '';
  const nf = v => v == null ? '—' : fdN(Math.round(v * 10) / 10);
  if (FD.aba === 'expansao') {
    const s = FD.s.ex, R = fdCalc(s, cx), M = FD_MODELOS[s.modelo];
    h = `<div class="ff-card fd-card"><p class="ff-card-k"><span>Expansão de Domínio</span> · <span>${esc(M.n)}</span> · <span>Livro 2.5.2</span></p><h2 class="ff-card-n">${esc(s.nome.trim() || 'Expansão sem nome')}</h2>
      <dl class="ff-nums fd-nums"><div><dt>Custo</dt><dd>${R.custo} PE</dd></div><div><dt>Duração</dt><dd>${esc(R.dur != null ? R.dur + ' rod.' : 'Narrador')}</dd></div><div><dt>Exaustão</dt><dd>${R.exa} rod.</dd></div><div><dt>Efeitos</dt><dd>${R.usados}/${R.slots}</dd></div><div class="fd-w2"><dt>Área</dt><dd>${esc(R.area != null ? fdM(R.area) : 'Narrador')}</dd></div><div class="fd-w2"><dt>PV do domo</dt><dd>${R.domo != null ? R.domo : '—'}</dd></div></dl>
      <ul class="fd-efl">${R.efs.map(e => `<li><b>${esc(e.cat)} · ${esc(e.n)}${e.forte ? ' (fortalecido)' : ''}</b> <span class="src">p. ${e.pg}</span><br>${esc(e.txt)}${e.conds && e.conds.length ? ': ' + esc(e.conds.join(', ')) : ''}</li>`).join('')}${R.ag ? `<li class="fd-ag"><b>Acerto Garantido</b> <span class="src">p. 245</span><br>${esc(R.ag.tipo)}${R.ag.alvo ? ': ' + esc(R.ag.alvo) : ''}${R.ag.cond ? ': ' + esc(R.ag.cond) : ''}${R.ag.txt ? ' — ' + esc(R.ag.txt) : ''}${R.ag.naoLetal ? '<br><b>Abertura de 0,2 Segundos</b>' : ''}</li>` : ''}</ul>
      ${R.avisos.length ? fdLista('ff-avisos', `Para ajustar (${R.avisos.length})`, R.avisos) : '<p class="ff-okk">Dentro das regras do livro.</p>'}${fdLista('ff-livres', 'Sem regra no livro: decisão do Narrador', R.livres)}
      ${fdLista('fd-abrir', 'Ao abrir a expansão', R.abrir)}
      <dl class="ff-fatos"><div><dt>Confronto</dt><dd>1d10 ${esc(sig(R.conf))}</dd></div>${R.contDano ? `<div><dt>Contestação</dt><dd>${esc(R.contArea != null ? fdM(R.contArea) : '—')} · ${R.contDano} de dano por rodada</dd></div>` : ''}${R.expr ? `<div><dt>Dano ambiental</dt><dd>${esc(R.expr)} (média ${nf(R.media)})</dd></div>` : ''}</dl>
      ${R.expr ? `<button type="button" class="bt mi" data-a="fd-rola">Rolar ${esc(R.expr)}</button>` : ''}${fdOnde(R.linhas)}</div>`;
    mini = `<b>${R.custo} PE</b> · ${esc(M.n)} · ${R.usados}/${R.slots} efeitos${R.avisos.length ? ` · <b class="ff-mini-av">${R.avisos.length} ${R.avisos.length === 1 ? 'ajuste' : 'ajustes'}</b>` : ''}`;
    live = `${R.custo} PE, ${M.n}, ${R.avisos.length} ${R.avisos.length === 1 ? 'ajuste' : 'ajustes'}`;
  } else if (FD.aba === 'liberacao') {
    const X = fdLmCalc(FD.s.lm, cx), R = X.R, valor = R.expr || R.efeitoTxt || '—';
    h = `<div class="ff-card fd-card"><p class="ff-card-k"><span>Liberação Máxima</span> · <span>Técnica Máxima</span> · <span>Livro 2.5.2</span></p><h2 class="ff-card-n">${esc(X.l.nome.trim() || 'Técnica Máxima sem nome')}</h2>
      <dl class="ff-nums fd-nums"><div><dt>Custo</dt><dd>25 PE</dd></div><div><dt>Recarga</dt><dd>${X.rec} rod.</dd></div>${X.total != null ? `<div><dt>Liberações</dt><dd>${X.usadas}/${X.total}</dd></div>` : ''}<div><dt>Média</dt><dd>${nf(R.media)}</dd></div><div class="ff-big"><dt>${esc(R.rotulo)}</dt><dd>${esc(valor)}</dd></div></dl>
      <dl class="ff-fatos">${[['Valores', R.i === 5 ? 'do Nível 5 (acesso só ao Nível 4)' : 'próprios da Técnica Máxima'], ['Alcance', R.alcTxt], ['Área', R.areaTxt], ['Ação', R.acao], ['Conj. Aprimorada', X.bonusEsp ? '+' + X.bonusEsp + ' de dano' : '']].filter(f => f[1]).map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>
      ${X.comp ? `<table class="fd-comp"><caption>Nível 5 × Técnica Máxima</caption><thead><tr><th scope="col">Valor</th><th scope="col">Nível 5</th><th scope="col">Técnica Máxima</th></tr></thead><tbody><tr><th scope="row">Dano</th><td>${esc(X.comp.n5 || '—')}</td><td>${esc(X.comp.tm || '—')}</td></tr><tr><th scope="row">Média</th><td>${nf(X.comp.n5m)}</td><td>${nf(X.comp.tmm)}</td></tr><tr><th scope="row">Alcance</th><td>${esc(X.comp.n5a || '—')}</td><td>${esc(X.comp.tma || '—')}</td></tr>${X.comp.n5r || X.comp.tmr ? `<tr><th scope="row">Área</th><td>${esc(X.comp.n5r || '—')}</td><td>${esc(X.comp.tmr || '—')}</td></tr>` : ''}</tbody></table>` : ''}
      ${X.avisos.length + R.avisos.length ? fdLista('ff-avisos', `Para ajustar (${X.avisos.length + R.avisos.length})`, X.avisos.concat(R.avisos)) : '<p class="ff-okk">Dentro das regras do livro.</p>'}${fdLista('ff-livres', 'Sem regra no livro: decisão do Narrador', X.livres.concat(R.livres))}
      ${fdLista('fd-abrir', 'O que muda nos feitiços', X.muda)}
      ${R.expr ? `<button type="button" class="bt mi" data-a="fd-lm-rola">Rolar ${esc(R.expr)}</button>` : ''}${fdOnde(X.linhas.concat(R.linhas))}</div>`;
    mini = `<b>25 PE</b> · ${esc(valor)} · recarga ${X.rec}`; live = `25 PE, ${valor}, recarga ${X.rec} rodadas`;
  } else {
    const C = fdConfronto(FD.s.cf), res = { vitoria: `${C.vencedor === 'a' ? C.A.nome : C.B.nome} vence`, estendido: 'Confronto Estendido', contestacao: 'Contestação', impossivel: 'Sem confronto', teste: 'Teste de confronto' }[C.tipo];
    h = `<div class="ff-card fd-card"><p class="ff-card-k"><span>Confronto de Domínios</span> · <span>Livro 2.5.2</span></p><h2 class="ff-card-n">${esc(C.A.nome)} × ${esc(C.B.nome)}</h2>
      <dl class="ff-nums fd-nums"><div class="ff-big fd-res-t"><dt>Resultado</dt><dd id="fd-cf-res">${esc(res)}</dd></div><div><dt>${esc(C.A.nome)}</dt><dd>${C.totA != null ? C.totA : 'd10 ' + esc(sig(C.bonA))}</dd></div><div><dt>${esc(C.B.nome)}</dt><dd>${C.totB != null ? C.totB : 'd10 ' + esc(sig(C.bonB))}</dd></div>${C.cont && C.cont.dano ? `<div><dt>Dano/rodada</dt><dd>${C.cont.dano}</dd></div>` : ''}${C.cont && C.cont.r50 ? `<div><dt>Saída livre</dt><dd>${C.cont.r50} rod.</dd></div>` : ''}</dl>
      <ol class="fd-passos">${C.passos.map(p => `<li>${esc(p[0])} <span class="src">p. ${esc(p[1])}</span></li>`).join('')}</ol>
      ${fdLista('ff-livres', 'Sem regra no livro: decisão do Narrador', C.livres)}
      <details class="ff-onde fd-anti"><summary>Se você não puder expandir: anti-domínios</summary>${fdLista('fd-abrir', 'Anti-domínios', [['Domínio Simples: 5 PE, esfera de 1,5 m + 1,5 m × DOM; anula Acerto Garantido e efeitos de ambiente; Durabilidade = BAR + 1', 193], ['Cesta Oca de Vime: 3 PE; anula só o Acerto Garantido; Durabilidade = BAR + 1', 188], ['Emoção da Pétala Decadente: PE igual ao DOM de quem expandiu, contra Acerto Garantido físico', 181], ['Revestimento de Domínio: 5 PE + 5 PE por turno (+2 por rodada depois da primeira); anula tudo, só no usuário', '182, 246'], ['No máximo dois anti-domínios ao mesmo tempo', 246]])}</details></div>`;
    mini = `<b>${esc(res)}</b> · ${esc(C.A.nome)} × ${esc(C.B.nome)}`; live = res;
  }
  box.innerHTML = h + `<p class="sr-only" aria-live="polite" id="fd-live">${esc(live)}</p>`;
  const d = box.querySelector('.ff-onde'); if (d) d.addEventListener('toggle', () => { FD.onde = d.open; });
  const mi = $('#fd-mini'); if (mi) mi.innerHTML = `<span>${mini}</span><button type="button" class="bt mi" data-a="fd-ver-res">Ver resultado</button>`;
}
function fdPintaBib() {
  const b = $('#fd-bib'); if (!b) return; const L = fdBib();
  b.innerHTML = `<h2 id="fd-bib-h">Meus modelos de expansão</h2><p class="mu">Ficam neste aparelho${store && store.db ? ' e na sua conta' : ''}.</p>
  ${L.length ? `<ul class="ff-bib-l">${L.map((m, j) => { const R = fdCalc(m.s, null), nm = m.s.nome || 'expansão sem nome'; return `<li><div><b>${esc(m.s.nome || 'Expansão sem nome')}</b><span class="mu">${esc(FD_MODELOS[m.s.modelo].n)} · ${R.custo} PE · ${m.s.efeitos.length} ${m.s.efeitos.length === 1 ? 'efeito' : 'efeitos'}</span></div><div class="row wrap"><button type="button" class="bt mi" data-a="fd-bib-abrir" data-i="${j}" aria-label="Abrir ${esc(nm)} na Forja">Abrir</button><button type="button" class="bt mi" data-a="fd-bib-exp" data-i="${j}" aria-label="Exportar ${esc(nm)}">Exportar</button><button type="button" class="bt mi" data-a="fd-bib-del" data-i="${j}" aria-label="Excluir ${esc(nm)}">Excluir</button></div></li>`; }).join('')}</ul>` : '<p class="mu">Nenhum modelo salvo ainda.</p>'}`;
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
A['fd-ef-del'] = el => { FD.s.ex.efeitos.splice(+el.dataset.j, 1); fdRefaz('[data-a="fd-ef-add"]'); };
A['fd-cond-add'] = el => { const j = +el.dataset.j, e = FD.s.ex.efeitos[j]; if (!e) return; e.conds.push({ g: 'fraca', n: 'Abalado' }); fdRefaz(`fd-c-g-${j}-${e.conds.length - 1}`); };
A['fd-cond-del'] = el => { const j = +el.dataset.j, e = FD.s.ex.efeitos[j]; if (!e) return; e.conds.splice(+el.dataset.q, 1); fdRefaz(`[data-a="fd-cond-add"][data-j="${j}"]`); };
A['fd-desliga'] = () => { FD.ficha = ''; FD.idx = -1; fdRascunho(); fdPinta(); };
A['fd-novo-ed'] = () => { FD.idx = -1; fdRascunho(); fdPinta(); toast('Agora salvar cria uma expansão nova na ficha.'); };
A['fd-novo'] = () => { modal(`<h3>Começar do zero?</h3><p>A expansão do rascunho será descartada. Modelos e fichas não mudam.</p><div class="row"><button class="bt pr" data-a="fd-novo-ok">Começar do zero</button><button class="bt" data-a="fecha">Cancelar</button></div>`); };
A['fd-novo-ok'] = () => { closeModal(); FD.s.ex = fdNovoEx(); FD.idx = -1; fdRefaz('fd-nome'); };
A['fd-ver-res'] = () => { const r = $('#fd-res .ff-card'); if (!r) return; r.setAttribute('tabindex', '-1'); r.scrollIntoView({ block: 'start', behavior: 'smooth' }); r.focus({ preventScroll: true }); };
A['fd-rola'] = () => { const R = fdCalc(FD.s.ex, fdCtx(fdFicha())); if (R.expr && rollExpr(R.expr)) rollDice(R.expr, (FD.s.ex.nome || 'Expansão') + ': dano ambiental'); };
const fdEscolheFicha = (form, txt) => { const L = fdChars(); if (!L.length) { toast('Crie uma ficha primeiro, ou salve como modelo.'); return; } modal(`<h3>${esc(txt)}</h3><form data-s="${form}" class="pil"><label class="fld"><span>Ficha</span><select name="id">${L.map(x => `<option value="${esc(x.id)}">${esc(x.nome || 'Sem nome')}</option>`).join('')}</select></label><div class="row"><button class="bt pr">Salvar nesta ficha</button><button type="button" class="bt" data-a="fecha">Cancelar</button></div></form>`); };
A['fd-salvar'] = () => { const c = fdFicha(); if (!c) { fdEscolheFicha('fd-escolhe', 'Salvar a expansão em qual ficha?'); return; } fdGravaNaFicha(c); };
Fm['fd-escolhe'] = f => { const d = new FormData(f); const c = fdFicha(d.get('id')); closeModal(); if (!c) return; FD.ficha = c.id; FD.idx = -1; fdGravaNaFicha(c); };
function fdGravaNaFicha(c) {
  const R = fdCalc(FD.s.ex, fdCtx(c)), f = fdParaFicha(R.s, R); c.feiticos = c.feiticos || [];
  const ed = FD.idx >= 0 && c.feiticos[FD.idx] && c.feiticos[FD.idx].dominio ? c.feiticos[FD.idx] : null;
  if (ed) { f.id = ed.id || uid(); c.feiticos[FD.idx] = f; } else { f.id = uid(); c.feiticos.push(f); FD.idx = c.feiticos.length - 1; }
  save(c); fdRascunho(); fdPinta();
  toast(`${f.nome} ${ed ? 'atualizada' : 'salva'} na ficha de ${c.nome || 'Sem nome'}${R.avisos.length ? ` (com ${R.avisos.length} ${R.avisos.length === 1 ? 'ajuste pendente' : 'ajustes pendentes'})` : ''}.`);
}
A['fd-modelo'] = () => { const L = fdBib().slice(); if (L.length >= FD_MAX_BIB) { toast(`No máximo ${FD_MAX_BIB} modelos.`); return; } L.unshift({ id: uid(), s: fdNormEx(FD.s.ex), t: Date.now() }); fdBibGrava(L); fdPintaBib(); toast('Salva nos seus modelos de expansão.'); };
A['fd-bib-abrir'] = el => { const m = fdBib()[+el.dataset.i]; if (!m) return; FD.s.ex = fdNormEx(m.s); FD.idx = -1; fdRefaz('fd-nome'); toast('Modelo aberto na Forja.'); };
A['fd-bib-del'] = el => { const m = fdBib()[+el.dataset.i]; if (!m) return; modal(`<h3>Excluir o modelo ${esc(m.s.nome || 'sem nome')}?</h3><p>Expansões já salvas em fichas não mudam.</p><div class="row"><button class="bt pr" data-a="fd-bib-del-ok" data-i="${+el.dataset.i}">Excluir</button><button class="bt" data-a="fecha">Cancelar</button></div>`); };
A['fd-bib-del-ok'] = el => { const L = fdBib().slice(); L.splice(+el.dataset.i, 1); closeModal(); fdBibGrava(L); fdPintaBib(); toast('Modelo excluído.'); };
const fdArq = L => JSON.stringify({ formato: 'fm-onigiri-dominios', v: 1, livro: 'LR v2.5.2', dominios: L.map(fdNormEx) }, null, 1);
A['fd-exp'] = () => download(`dominio-${ffSlug(FD.s.ex.nome || 'dominio')}.json`, fdArq([FD.s.ex]));
A['fd-bib-exp'] = el => { const m = fdBib()[+el.dataset.i]; if (m) download(`dominio-${ffSlug(m.s.nome || 'dominio')}.json`, fdArq([m.s])); };
A['fd-imp'] = () => { const f = $('#fd-imp-f'); if (f) f.click(); };
function fdImporta(txt) {
  if (txt.length > FD_MAX_JSON) throw new Error('arquivo maior que 200 KB');
  let o; try { o = JSON.parse(txt); } catch (e) { throw new Error('não é um arquivo da Forja'); }
  let L = Array.isArray(o) ? o : o && Array.isArray(o.dominios) ? o.dominios : o && typeof o === 'object' && ('modelo' in o || 'efeitos' in o) ? [o] : null;
  if (!L) throw new Error('não encontrei expansões no arquivo');
  L = L.filter(x => x && typeof x === 'object' && !Array.isArray(x)).map(x => x.dominio && typeof x.dominio === 'object' ? x.dominio : x);
  if (!L.length) throw new Error('nenhuma expansão válida'); if (L.length > 50) throw new Error('mais de 50 expansões');
  return L.map(fdNormEx);
}
A['fdimp'] = el => { const f = el.files[0]; if (!f) return; if (f.size > FD_MAX_JSON) { toast('Arquivo grande demais (máximo 200 KB).'); return; }
  f.text().then(t => { let L; try { L = fdImporta(t); } catch (e) { toast('Não foi possível importar: ' + e.message + '.'); return; }
    const B = fdBib().slice(), cabe = Math.max(0, FD_MAX_BIB - B.length); L.slice(0, cabe).reverse().forEach(s => B.unshift({ id: uid(), s, t: Date.now() })); fdBibGrava(B);
    FD.s.ex = L[0]; FD.idx = -1; fdRefaz('fd-nome'); fdPintaBib(); toast(`${Math.min(L.length, cabe)} ${L.length === 1 ? 'expansão importada' : 'expansões importadas'} para os seus modelos; a primeira está aberta.`); }).catch(() => toast('Não foi possível ler o arquivo.')); };
/* Liberação Máxima */
function fdLmPrepara(c) { const cx = fdCtx(c), X = fdLmCalc(FD.s.lm, cx), f = ffParaFicha(X.s, X.R); f.desc = f.desc.replace('\n(Forja de Feitiços', `\nRecarga: ${X.rec} ${X.rec === 1 ? 'rodada' : 'rodadas'} depois de usar (6 − metade do BT${X.recMan ? '; Manual de Técnica −1' : ''}; p. 194)\n(Forja de Feitiços`).slice(0, 6000); return { X, f }; }
A['fd-lm-salvar'] = () => { const c = fdFicha(); if (!c) { fdEscolheFicha('fd-lm-escolhe', 'Salvar a Técnica Máxima em qual ficha?'); return; } fdLmGrava(c); };
Fm['fd-lm-escolhe'] = f => { const d = new FormData(f); const c = fdFicha(d.get('id')); closeModal(); if (!c) return; FD.ficha = c.id; fdLmGrava(c); fdPinta(); };
function fdLmGrava(c) { const { X, f } = fdLmPrepara(c); f.id = uid(); c.feiticos = c.feiticos || []; c.feiticos.push(f); save(c); fdPinta(); const n = X.avisos.length + X.R.avisos.length; toast(`${f.nome} salva na ficha de ${c.nome || 'Sem nome'} como Técnica Máxima${n ? ` (com ${n} ${n === 1 ? 'ajuste pendente' : 'ajustes pendentes'})` : ''}.`); }
A['fd-lm-forja'] = () => { const X = fdLmCalc(FD.s.lm, fdCtx(fdFicha())); FF.s = ffNormaliza(X.s); FF.ficha = fdFicha() ? FD.ficha : ''; FF.idx = -1; ffRascunho(); go('/forja' + (FF.ficha ? '/' + FF.ficha : '')); };
A['fd-lm-modelo'] = () => { const X = fdLmCalc(FD.s.lm, fdCtx(fdFicha())), L = ffBib().slice(); if (L.length >= FF_MAX_BIB) { toast(`No máximo ${FF_MAX_BIB} modelos.`); return; } L.unshift({ id: uid(), s: ffNormaliza(X.s), t: Date.now() }); ffBibGrava(L); toast('Salva nos seus modelos de feitiço (Forja de Feitiços).'); };
A['fd-lm-rola'] = () => { const X = fdLmCalc(FD.s.lm, fdCtx(fdFicha())); if (X.R.expr && rollExpr(X.R.expr)) rollDice(X.R.expr, (FD.s.lm.nome || 'Técnica Máxima') + ': ' + X.R.rotulo); };
/* Confronto */
A['fd-cf-rola'] = () => { const cf = FD.s.cf, d = () => 1 + Math.floor(Math.random() * 10); cf.dA = d(); cf.dB = d(); const C = fdConfronto(cf); logRoll(`Confronto: ${C.A.nome} × ${C.B.nome}`, `${esc(C.A.nome)} ${cf.dA} ${esc(sig(C.bonA))} = ${C.totA != null ? C.totA : '—'} · ${esc(C.B.nome)} ${cf.dB} ${esc(sig(C.bonB))} = ${C.totB != null ? C.totB : '—'}`, C.totA != null ? C.totA : cf.dA, ''); fdRefaz('[data-a="fd-cf-rola"]'); };
A['fd-cf-limpa'] = () => { FD.s.cf.dA = ''; FD.s.cf.dB = ''; fdRefaz('[data-a="fd-cf-limpa"]'); };
A['fd-cf-troca'] = () => { const cf = FD.s.cf; [cf.a, cf.b] = [cf.b, cf.a]; [cf.dA, cf.dB] = [cf.dB, cf.dA]; cf.pvA = ''; fdRefaz('[data-a="fd-cf-troca"]'); };


export { FF, FD, FD_ABAS, ffNovo, ffNormaliza, ffCalc, ffParaFicha, ffFicha, ffAplicaBase, ffRascunho, ffRascunhoLe, ffPintaForm, ffPintaRes, ffPintaBib, fdNorm, fdNormEx, fdCalc, fdConfronto, fdFicha, fdRascunho, fdRascunhoLe, fdPinta, fdPintaBib, fdAbasHtml };

/* Ficha v4 — efeitos passivos, condições do livro, origem homebrew, treinamentos e visual de planilha */
'use strict';

/* ---------- condições (LR p.317–319) ---------- */
const COND_GRP = [
  ['Físicas', ['Condenado', 'Engasgando', 'Enjoado', 'Envenenado', 'Sangramento', 'Sofrendo']],
  ['Mentais', ['Abalado', 'Amedrontado', 'Aterrorizado', 'Confuso', 'Enfeitiçado']],
  ['Sensoriais', ['Cego', 'Desorientado', 'Desprevenido', 'Invisível', 'Surdo', 'Surpreso']],
  ['Movimento', ['Agarrado', 'Caído', 'Enredado', 'Imóvel', 'Lento']],
  ['Incapacitação', ['Atordoado', 'Inconsciente', 'Paralisado', 'Indefeso']],
  ['Vulnerabilidade', ['Exposto', 'Fragilizado']],
];
const COND_NIVEL = { Condenado: 'Média', Engasgando: 'Média', Enjoado: 'Média', Envenenado: 'Média', Sangramento: 'Variável', Sofrendo: 'Leve', Abalado: 'Fraca', Amedrontado: 'Média', Aterrorizado: 'Forte', Confuso: 'Média', Enfeitiçado: 'Média', Cego: 'Forte', Desorientado: 'Fraca', Desprevenido: 'Fraca', Invisível: 'Especial', Surdo: 'Média', Surpreso: 'Especial', Agarrado: 'Média', Caído: 'Fraca', Enredado: 'Média', Imóvel: 'Forte', Lento: 'Média', Atordoado: 'Extrema', Inconsciente: 'Extrema', Paralisado: 'Extrema', Indefeso: 'Especial', Exposto: 'Forte', Fragilizado: 'Forte' };
const COND_IMPLICA = { Agarrado: ['Desprevenido', 'Imóvel'], Cego: ['Surpreso', 'Lento'], Surpreso: ['Desprevenido'], Atordoado: ['Desprevenido'], Inconsciente: ['Caído'], Indefeso: ['Imóvel', 'Atordoado'] };
CONDS.length = 0; COND_GRP.forEach(g => g[1].forEach(n => CONDS.push(n))); CONDS.sort((a, b) => a.localeCompare(b, 'pt'));
function condSet(c, extra) { const s = new Set([...(c.conds || []).map(x => x.n), ...(extra || [])]); let mud = true; while (mud) { mud = false; [...s].forEach(n => (COND_IMPLICA[n] || []).forEach(m => { if (!s.has(m)) { s.add(m); mud = true; } })); } if (c.origem === 'mutante') s.delete('Envenenado'); /* Forma de Vida Sintética (LR p.39) */ return s; }

/* ---------- utilidades ---------- */
const nrm = s => String(s || '').toUpperCase().replace(/\s+/g, ' ').trim();
const specLv = (c, s) => c.niveis.filter(x => x === s).length;
/* LR p.47: com multiclasse, para efeitos de habilidade conta o nível na especialização + metade dos níveis nas outras (pré-requisitos usam só specLv) */
const specFx = (c, s) => { const n = specLv(c, s); return n ? n + Math.floor((c.niveis.length - n) / 2) : 0; };
const mx = (...v) => Math.max(...v);
function addP(d, label, v, src) { if (!d || !v) return; d.parts.push([label, v, src || '']); d.total += v; }

/* ---------- efeitos de habilidades, talentos e aptidões ----------
   e(ctx) → lista de { s: alvo, v: valor, w?: situação }. Com w, o bônus não entra no total: vira nota ao lado do valor.
   Alvos: pv pe def desl ini aten rd atk atkTec cd cdTec cdEsp per:<Perícia> perAll tr:<TR> trAll
   ch: escolhas guardadas no item (h.ch = [..]); attr/apt/treino viram mudanças na base antes do cálculo. */
const AU = ['AU', 'CL', 'BAR', 'DOM', 'ER'], APTN = { AU: 'Aura', CL: 'Controle e Leitura', BAR: 'Barreira', DOM: 'Domínio', ER: 'Energia Reversa' };
/* fxOf: a mesma habilidade pode existir em duas especializações com textos diferentes (ex.: Reação Rápida, LR p.83 e p.121); pg limita o efeito à página certa */
const fxOf = h => { const f = FX[nrm(h.n)]; return f && f.pg && h.src && !String(h.src).endsWith('p.' + f.pg) ? null : f; };
const FX = {
  'DEFESA MARCIAL': { e: x => [{ s: 'def', v: 1 + Math.floor(x.bt / 2), w: 'desarmado ou com arma marcial' }] },
  'MÚSCULOS DESENVOLVIDOS': { e: x => [{ s: 'def', v: mx(0, x.M.FOR - x.M.DES), l: 'Força no lugar de Destreza' }] },
  'CORPO CALEJADO': { e: x => [{ s: 'def', v: Math.floor(x.M.CON / 2) }, { s: 'pv', v: specFx(x.c, 'lutador') }] },
  'FÚRIA DA VINGANÇA': { e: () => [{ s: 'def', v: 2, w: '1 rodada após um aliado cair; ataques +4 de dano' }, { s: 'tr:Fortitude', v: 2, w: '1 rodada após um aliado cair' }, { s: 'tr:Vontade', v: 2, w: '1 rodada após um aliado cair' }] },
  'IGNORAR DOR': { e: () => [{ s: 'rd', v: 'nível de empolgação', w: 'todos os tipos exceto alma; dobrada contra dano físico' }] },
  'CORPO SUPREMO': { e: x => [{ s: 'desl', v: 3 }, { s: 'def', v: 4 }, { s: 'rd', v: Math.floor(x.n / 2), w: 'cortante, perfurante, impacto e um tipo escolhido (1/4 do nível contra os outros, exceto alma)' }] },
  'SEJA ÁGUA': { e: () => [{ s: 'desl', v: 3 }] },
  'BRUTALIDADE': { e: () => [{ s: 'atk', v: 2, w: 'em Brutalidade, corpo a corpo (+2 no dano; nos níveis 8, 12, 16 e 20 pode gastar 2 PE a mais para aumentar o bônus)' }] },
  'ARMAS ABSOLUTAS': { e: () => [{ s: 'def', v: 3, w: '2 PE por 1 rodada com Arma Dedicada (ou +3 no ataque)' }] },
  'CAMINHO DA MÃO VAZIA': { e: x => [{ s: 'atk', v: Math.floor(x.bt / 2), w: 'ataques desarmados' }] },
  'IMPACTO MISTO': { e: () => [{ s: 'atk', v: 2, w: 'desarmado, após acertar com arma marcial; dano +2 (+1 nos níveis 5, 10, 15 e 20); acerto +1 nos níveis 6, 12 e 18' }] },
  'APTIDÕES DE LUTA': { ch: [{ k: 'apt', opts: ['AU', 'CL'] }] },
  'EXTENSÃO DO CORPO': { e: () => [{ s: 'atk', v: 2, w: 'armas corpo a corpo' }] },
  'PRESENÇA SUPRIMIDA': { e: () => [{ s: 'per:Furtividade', v: 2 }] },
  'GUARDA ESTUDADA': { ch: [{ k: 'tr', v: 2 }], e: x => [{ s: 'def', v: Math.min(Math.floor(x.M.SAB / 2), x.n) }] },
  'MENTE OCULTA': { e: x => [{ s: 'per:Furtividade', v: x.M.SAB }] },
  'ESPÍRITO DE LUTA': { e: () => [{ s: 'atk', v: 2, w: '1 PE, até o fim da cena' }] },
  'ASSUMIR POSTURA': { e: () => [{ s: 'def', v: -4, w: 'na Postura do Sol' }, { s: 'def', v: 3, w: 'na Postura da Lua' }] },
  'APTIDÕES DE COMBATE': { ch: [{ k: 'apt', opts: ['AU', 'CL'] }] },
  'REAÇÃO RÁPIDA': { pg: 83,  e: x => [{ s: 'ini', v: mx(x.M.INT, x.M.SAB), l: 'Inteligência ou Sabedoria' }] },
  'REFORÇO AMALDIÇOADO': { e: x => { const L = specFx(x.c, 'tecnica'); const v = L >= 20 ? 4 : L >= 10 ? 3 : 2; return [{ s: 'cdTec', v }, { s: 'cdEsp', v }]; } },
  'ENERGIA INACABÁVEL': { e: x => [{ s: 'pe', v: Math.floor(specFx(x.c, 'tecnica') / 2) }] },
  'FEITIÇOS REFINADOS': { e: x => [{ s: 'cdTec', v: Math.floor(x.bt / 2) }] },
  'MOVIMENTOS IMPREVISÍVEIS': { e: x => [{ s: 'def', v: Math.min(mx(x.M.INT, x.M.SAB), x.n), l: 'Inteligência ou Sabedoria' }] },
  'OLHAR PRECISO': { e: x => [{ s: 'atkTec', v: 2 + Math.floor(specFx(x.c, 'tecnica') / 4) }] },
  'REVESTIMENTO CONSTANTE': { e: x => [{ s: 'rd', v: x.bt, l: 'todos os tipos exceto alma' }] },
  'SENTIDOS AGUÇADOS': { e: x => [{ s: 'per:Percepção', v: Math.floor(mx(x.M.INT, x.M.SAB) / 2) }] },
  'CONJURAÇÃO DEFENSIVA': { e: () => [{ s: 'def', v: 'nível do Feitiço', w: '2 PE ao usar um Feitiço, até seu próximo turno (também RD)' }] },
  'ELEVAR APTIDÃO': { ch: [{ k: 'apt', opts: AU }] },
  'GUARDA VIVA': { e: () => [{ s: 'def', v: 1, w: 'por Invocação a até 3 m' }] },
  'REDE DE DETECÇÃO': { e: () => [{ s: 'per:Percepção', v: 2, w: 'por Invocação a até 3 m' }, { s: 'aten', v: 2, w: 'por Invocação a até 3 m' }] },
  'APTIDÕES DE CONTROLE': { ch: [{ k: 'apt', opts: ['AU', 'CL', 'BAR'] }] },
  'MOBILIDADE AVANÇADA': { e: () => [{ s: 'desl', v: 3 }] },
  'PRONTO PARA AGIR': { e: x => [{ s: 'ini', v: x.M.PRE }] },
  'PRÉ-ANÁLISE': { e: () => [{ s: 'aten', v: 5 }] },
  'EXPANDIR REPERTÓRIO': { ch: [{ k: 'per', v: 2 }] },
  'FÍSICO CONTROLADO': { e: x => [{ s: 'pv', v: (Math.min(4, mx(x.M.PRE, x.M.SAB)) - x.M.CON) * x.n, l: 'Presença ou Sabedoria no lugar de Constituição' }] },
  'APTIDÕES DE SUPORTE': { ch: [{ k: 'apt', opts: ['AU', 'CL', 'ER'] }] },
  'GUARDA SINCRONIZADA': { e: () => [{ s: 'def', v: 1, w: 'por aliado a até 7,5 m (ação bônus)' }] },
  'EXISTÊNCIA IMPERCEPTÍVEL': { e: () => [{ s: 'per:Furtividade', v: 2 }] },
  'CORPO DE AÇO': { e: x => [{ s: 'pv', v: x.A.CON }] },
  'SURTO DE ADRENALINA': { e: x => [{ s: 'rd', v: Math.floor(x.n / 2), w: 'em Surto de Adrenalina' }, { s: 'tr:Fortitude', v: 1 + Math.floor(x.bt / 2), w: 'em Surto de Adrenalina' }, { s: 'tr:Reflexos', v: 1 + Math.floor(x.bt / 2), w: 'em Surto de Adrenalina' }, { s: 'per:Percepção', v: x.bt, w: 'em Surto de Adrenalina' }] },
  'ADRENALINA ABSOLUTA': { e: () => [{ s: 'desl', v: 3, w: 'em Surto de Adrenalina pagando 4 pontos' }, { s: 'def', v: 2, w: 'em Surto de Adrenalina pagando 4 pontos' }] },
  'PINÁCULO FÍSICO': { ch: [{ k: 'attr', opts: ['FOR', 'DES', 'CON'], v: x => specLv(x.c, 'restringido') >= 16 || x.n >= 16 ? 4 : 2 }, { k: 'attr', opts: ['FOR', 'DES', 'CON'], v: x => x.n >= 16 ? 4 : 2 }], e: () => [{ s: 'pe', v: 4 }] },
  'FOCO NO INIMIGO': { e: () => [{ s: 'atk', v: 2, w: 'contra o inimigo em foco' }, { s: 'aten', v: 5, w: 'contra o inimigo em foco' }] },
  'ATENÇÃO INFALÍVEL': { e: () => [{ s: 'aten', v: 5 }] },
  'TÉCNICAS DE REAÇÃO RÁPIDA': { e: () => [{ s: 'ini', v: 5 }] },
  'TÉCNICAS DE MOBILIDADE': { e: () => [{ s: 'desl', v: 3 }] },
  'ROBUSTEZ APRIMORADA': { e: x => [{ s: 'pv', v: x.n }, { s: 'tr:Fortitude', v: 2 }] },
  'TÉCNICAS DE OCULTAMENTO': { e: x => [{ s: 'per:Furtividade', v: x.bt }] },
  'TÉCNICAS DE EMPUNHADURA DUPLA': { e: () => [{ s: 'def', v: 1, w: 'com uma arma em cada mão' }] },
  'TÉCNICAS DE ARREMESSO': { e: () => [{ s: 'atk', v: 2, w: 'armas de arremesso (+3 no dano)' }] },
  'ADEPTO DE BRIGA': { e: () => [{ s: 'atk', v: 3, w: 'desarmado, sem equipamento de Pugilato' }] },
  'ALMA INQUEBRÁVEL': { treinaTR: 'Integridade', e: x => [{ s: 'rd', v: Math.floor(x.n / 4), w: 'apenas dano na alma' }] },
  'NOÇÃO E PREPARAÇÃO': { e: x => [{ s: 'trAll', v: 2 + (x.n >= 16 ? 3 : x.n >= 12 ? 2 : x.n >= 8 ? 1 : 0), w: 'contra aptidões amaldiçoadas' }] },
  'APTIDÃO DESENVOLVIDA': { ch: [{ k: 'apt', opts: AU }] },
  'ESTUDO AMALDIÇOADO': { ch: [{ k: 'apt', opts: AU }, { k: 'apt', opts: AU }] },
  'INCREMENTO DE ATRIBUTO': { ch: [{ k: 'attr', v: 2 }] },
  'TEMPESTADE DE IDEIAS': { ch: [{ k: 'attr', v: 1 }, { k: 'perUp' }] },
  'ESPECIALISTA EM CONCUSSÃO': { ch: [{ k: 'attr', opts: ['FOR', 'CON'], v: 1 }] },
  'ESPECIALISTA EM CORTES': { ch: [{ k: 'attr', opts: ['FOR', 'DES'], v: 1 }] },
  'ESPECIALISTA EM PERFURAÇÃO': { ch: [{ k: 'attr', opts: ['FOR', 'DES'], v: 1 }] },
  'MESTRE DAS ARMAS': { ch: [{ k: 'attr', opts: ['FOR', 'DES'], v: 2 }] },
  'MESTRE DEFENSIVO': { ch: [{ k: 'attr', opts: ['FOR', 'CON'], v: 2 }] },
  'QUEBRA DE LIMITES': { ch: [{ k: 'attr', v: 2 }, { k: 'attr', v: 2 }] },
  'RESILIÊNCIA MELHORADA': { ch: [{ k: 'trUp', opts: ['Astúcia', 'Fortitude', 'Reflexos', 'Vontade'] }] },
  'FÍSICO APERFEIÇOADO': { ch: [{ k: 'opt', opts: [['desl', 'Deslocamento +4,5 m'], ['acro', 'Acrobacia +2'], ['atle', 'Atletismo +2'], ['emp', 'Empurrar e arremessar +3 m'], ['pulo', 'Pulo +50%']] }], e: x => ({ desl: [{ s: 'desl', v: 4.5 }], acro: [{ s: 'per:Acrobacia', v: 2 }], atle: [{ s: 'per:Atletismo', v: 2 }] })[(x.h.ch || [])[0]] || [] },
  'AURA MACIÇA': { e: x => [{ s: 'def', v: x.apt.AU }] },
  'AURA CONTROLADA': { e: x => [{ s: 'per:Furtividade', v: Math.floor((x.apt.AU || 0) / 2) }] },
  'APRIMORAMENTO MARCIAL': { e: x => [{ s: 'cdEsp', v: Math.floor(x.bt / 2) }] },
  'APRIMORAMENTO ESPECIALIZADO': { e: x => [{ s: 'cdEsp', v: Math.floor(x.M[x.c.attrEsp] / 2), l: 'metade do atributo chave' }] },
  'APRIMORAMENTO CELESTE': { e: x => [{ s: 'cdEsp', v: Math.floor(x.M[x.c.attrEsp] / 2), l: 'metade do atributo chave' }] },
  'ENERGIA FOCALIZADA': { ch: [{ k: 'tr', opts: ['Fortitude', 'Reflexos', 'Astúcia', 'Vontade'] }], e: x => (x.h.ch || [])[0] ? [{ s: 'tr:' + x.h.ch[0], v: Math.floor(mx(x.M.SAB, x.M.INT) / 2), l: 'metade de Sabedoria ou Inteligência' }] : [] },
  'GOLPES POTENTES': { e: () => [{ s: 'atk', v: 'dano +1 nível e +2 nas rolagens de dano', w: 'armas em que é treinado' }] },
  'MANEJO SUPERIOR': { e: x => [{ s: 'atk', v: `dano de toda arma +1 nível e +${x.bt} nas rolagens de dano` }] },
  'RAIO NEGRO': { ch: [{ k: 'bool', label: 'Já acertou o primeiro kokusen' }], e: x => (x.h.ch || [])[0] ? [{ s: 'pe', v: x.n }] : [], apt: x => (x.h.ch || [])[0] ? { AU: 1 } : {} },
};

/* habilidades base automáticas por nível de especialização */
function baseFx(c, x) {
  const out = [], L = s => specLv(c, s), E = s => specFx(c, s);
  const lu = L('lutador'), luE = E('lutador'); if (lu >= 2) out.push({ s: 'rd', v: Math.floor(luE / 2), l: 'Reflexo Evasivo (exceto alma)' });
  /* Implemento Marcial: Lutador (p.51) e Especialista em Combate (p.65); com os dois, vale o maior (aviso de decisão do Narrador) */
  const coI = L('combate'), coIE = E('combate'), imL = lu >= 4 ? 2 + (luE >= 8 ? 1 : 0) + (luE >= 16 ? 1 : 0) : 0, imC = coI >= 4 ? 2 + (coIE >= 8 ? 1 : 0) + (coIE >= 16 ? 1 : 0) : 0, im = mx(imL, imC);
  if (im) out.push({ s: 'cdEsp', v: im, l: 'Implemento Marcial' }, { s: 'cdTec', v: im, l: 'Implemento Marcial' });
  if (lu >= 5) { out.push({ s: 'atk', v: 2 + [8, 12, 16, 20].filter(n => luE >= n).length, w: 'desarmado ou arma marcial', l: 'Gosto pela Luta' }, { s: 'tr:Fortitude', v: 1 + [9, 13, 17].filter(n => luE >= n).length, l: 'Gosto pela Luta' }); }
  const co = L('combate'), coE = E('combate'); if (co && (c.estilos || []).includes('Defensivo')) out.push({ s: 'def', v: 2 + [4, 8, 12, 16].filter(n => coE >= n).length, l: 'Estilo Defensivo' });
  if (co && (c.estilos || []).includes('Distante')) out.push({ s: 'atk', v: 1 + [8, 16].filter(n => coE >= n).length, w: 'armas a distância', l: 'Estilo Distante' });
  if (co && (c.estilos || []).includes('Duelista')) out.push({ s: 'atk', v: 1 + [8, 16].filter(n => coE >= n).length, w: 'uma arma em uma mão e a outra livre', l: 'Estilo do Duelista' });
  const te = L('tecnica'); if (te >= 10 && c.foco === 'Economia') out.push({ s: 'pe', v: x.bt, l: 'Foco Amaldiçoado: Economia' });
  if (te >= 10 && c.foco === 'Refino') { const v = Math.floor(x.bt / 2); out.push({ s: 'cdTec', v, l: 'Foco Amaldiçoado: Refino' }, { s: 'cdEsp', v, l: 'Foco Amaldiçoado: Refino' }, { s: 'atkTec', v, l: 'Foco Amaldiçoado: Refino' }); }
  if (te >= 20) out.push({ s: 'cdTec', v: 5, l: 'O Honrado' }, { s: 'atkTec', v: 5, l: 'O Honrado' });
  const re = L('restringido');
  if (re >= 1) out.push({ s: 'def', v: Math.min(mx(x.M.FOR, x.M.CON, 0), x.n), l: 'Restrito pelos Céus (Força ou Constituição)' });
  if (re >= 2) out.push({ s: 'perAll', v: re >= 10 ? 2 : 1, l: 'Versatilidade' });
  if (re >= 3) { const v = 1 + (re >= 9 ? 1 : 0) + (re >= 16 ? 1 : 0); out.push({ s: 'def', v, l: 'Esquiva Sobre-humana' }, { s: 'tr:Reflexos', v, l: 'Esquiva Sobre-humana' }); }
  if (re >= 4) { const v = 2 + (re >= 8 ? 1 : 0) + (re >= 16 ? 1 : 0); out.push({ s: 'cdEsp', v, l: 'Implemento Celeste' }); }
  if (re >= 10) out.push({ s: 'desl', v: 3, l: 'Restrição Definitiva' });
  if (re >= 20) out.push({ s: 'atk', v: 5, l: 'Libertação do Destino' });
  /* características de clã com efeito (LR p.30–31) */
  if (c.origem === 'herdado' && c.cla === 'Clã Gojo') out.push({ s: 'pe', v: Math.floor(x.n / 2), l: 'Potencial Lendário (Clã Gojo, LR p.30)' });
  if (c.origem === 'herdado' && c.cla === 'Clã Kamo') out.push({ s: 'pv', v: (x.n - 1) + (x.n >= 10 ? x.M.CON : 0), l: 'Valor do Sangue (Clã Kamo, LR p.31)' });
  return out;
}

/* ---------- linhas de treinamento (LR p.338–346) ---------- */
const TREINOS = {
  agilidade: { n: 'Agilidade', p: 339, et: [['-', 'Deslocamento +1,5 m', [{ s: 'desl', v: 1.5 }]], ['-', '+2 em Acrobacia', [{ s: 'per:Acrobacia', v: 2 }]], ['Destreza 14', '+2 em Iniciativa', [{ s: 'ini', v: 2 }], c => c.A.DES >= 14], ['Destreza 16', '+2 em Reflexos', [{ s: 'tr:Reflexos', v: 2 }], c => c.A.DES >= 16]], full: ['Crítico em TR de Reflexos com margem 2 menor. Deslocamento +4,5 m.', [{ s: 'desl', v: 4.5 }]] },
  barreiras: { n: 'Barreiras', p: 339, et: [['Técnicas de Barreira', 'Paredes da Técnica de Barreira +10 PV', []], ['-', 'Nível de Aptidão em Barreira +1', [], null, { BAR: 1 }], ['Barreira 2', 'Paredes da Técnica de Barreira +10 PV', [], c => c.apt.BAR >= 2], ['Barreira 3', 'Máximo de paredes +2', [], c => c.apt.BAR >= 3]], full: ['Toda parede de Técnicas de Barreira recebe RD igual ao Nível de Aptidão em Barreira.', []] },
  compreensao: { n: 'Compreensão', p: 340, et: [['-', 'Energia máxima +2', [{ s: 'pe', v: 2 }]], ['-', '+1 em Feitiçaria e Ocultismo', [{ s: 'per:Feitiçaria', v: 1 }, { s: 'per:Ocultismo', v: 1 }]], ['Aura 2', 'Energia máxima +3', [{ s: 'pe', v: 3 }], c => c.apt.AU >= 2], ['Aura 3', '+2 em Feitiçaria e Ocultismo', [{ s: 'per:Feitiçaria', v: 2 }, { s: 'per:Ocultismo', v: 2 }], c => c.apt.AU >= 3]], full: ['Aumenta um Nível de Aptidão à escolha em 1.', [], 'apt'] },
  energia: { n: 'Controle de Energia', p: 340, et: [['-', 'Energia máxima +2', [{ s: 'pe', v: 2 }]], ['-', '4 PE temporários quando um combate começa', [{ s: 'pe', v: 4, w: 'temporários, no início do combate' }]], ['Controle e Leitura 2', 'Energia máxima +3', [{ s: 'pe', v: 3 }], c => c.apt.CL >= 2], ['Controle e Leitura 3', 'Nível de Aptidão em Controle e Leitura +1', [], c => c.apt.CL >= 3, { CL: 1 }]], full: ['Em combate, no começo de toda rodada, PE temporário igual a metade do BT.', []] },
  dominios: { n: 'Domínios', p: 341, et: [['Expansão de Domínio Incompleta', '+1 em confrontos e contestações de expansões', []], ['-', 'Área da Expansão de Domínio +3 m', []], ['Expansão de Domínio Completa', '+1 em confrontos e contestações de expansões', []], ['Domínio 5', 'Um efeito adicional na expansão', [], c => c.apt.DOM >= 5]], full: ['Recebe a aptidão Modificação Completa.', []] },
  reversa: { n: 'Energia Reversa', p: 342, et: [['Energia Reversa', '+1 ponto de energia reversa gasto em Aptidões de Energia Reversa', []], ['-', 'Nível de Aptidão em Energia Reversa +1', [], null, { ER: 1 }], ['Energia Reversa 4', 'Regeneração Aprimorada de membro custa 2 a menos', [], c => c.apt.ER >= 4], ['Energia Reversa 5', 'Fluxo Constante também regenera membros', [], c => c.apt.ER >= 5]], full: ['Regeneração Aprimorada cura a exaustão de técnica após expansão de domínio.', []] },
  luta: { n: 'Luta', p: 343, et: [['-', 'Dano desarmado +1 nível', []], ['-', '+2 na Defesa e em Agarrar, Derrubar e Empurrar', [{ s: 'def', v: 2 }]], ['Força ou Destreza 14', 'Dano desarmado +1 nível', [], c => mx(c.A.FOR, c.A.DES) >= 14], ['Força ou Destreza 16', 'Dano desarmado +2 níveis', [], c => mx(c.A.FOR, c.A.DES) >= 16]], full: ['Efeito de crítico de Pugilato. Uma vez por rodada, Acrobacia ou Atletismo com vantagem.', []] },
  resistencia: { n: 'Resistência', p: 346, et: [['-', 'Pontos de vida máximos +4', [{ s: 'pv', v: 4 }]], ['-', '+2 dados de vida por descanso', []], ['Constituição 14', '+2 em Fortitude', [{ s: 'tr:Fortitude', v: 2 }], c => c.A.CON >= 14], ['Constituição 16', 'Pontos de vida máximos +6', [{ s: 'pv', v: 6 }], c => c.A.CON >= 16]], full: ['Crítico em TR de Fortitude com margem 2 menor. Ignora a primeira falha em testes de morte por cena. PV máximos +10.', [{ s: 'pv', v: 10 }]] },
  fisico: { n: 'Potencial Físico', p: 346, so: 'restringido', et: [['-', 'Estamina máxima +2', [{ s: 'pe', v: 2 }]], ['Nível 4', '2 pontos de atributo em atributos físicos (aplique em Atributos)', [], c => c.n >= 4], ['-', 'Estamina máxima +4', [{ s: 'pe', v: 4 }]], ['-', 'Uma Dádiva do Céu adicional', []]], full: ['Em combate, no começo de toda rodada, estamina temporária igual a metade do BT.', []] },
};
const TREINO_REP = {
  pericia: { n: 'Perícia', p: 345, et: ['Treinado na perícia (ou +1 se já for)', 'Duas vezes por descanso, teste com vantagem', 'Mestre na perícia (ou +2 se já for)', 'Uma vez por cena, sucesso garantido (exceto teste oposto)'], full: 'Resultado menor que 5 no d20: role de novo e fique com o melhor.' },
  arma: { n: 'Manejo de Arma', p: 344, et: ['Treinado na arma (ou +2 no dano se já for)', '+1 no ataque com a arma', 'Efeito crítico da arma', '+1 no ataque e +2 no dano com a arma'], full: 'A arma recebe um Encantamento de ferramenta amaldiçoada adicional.' },
};
function treinoFx(c, k0) {
  const out = [], apt = {}, t = c.treinos || {};
  const kq = { ...k0, apt: c.apt || {} }; /* etapa com requisito não atendido fica pendente (LR p.338–346) */
  Object.entries(TREINOS).forEach(([id, L]) => { const e = +t[id] || 0, okAll = L.et.slice(0, e).every(q => !q[3] || q[3](kq)); L.et.slice(0, e).forEach(([, , fx, req, ap], i) => { if (req && !req(kq)) return; (fx || []).forEach(f => out.push({ ...f, l: `Treino de ${L.n} ${i + 1}ª etapa` })); Object.entries(ap || {}).forEach(([a, v]) => apt[a] = (apt[a] || 0) + v); }); if (e >= 4 && okAll) { L.full[1].forEach(f => out.push({ ...f, l: `Treino de ${L.n} completo` })); if (L.full[2] === 'apt' && t[id + 'Apt']) apt[t[id + 'Apt']] = (apt[t[id + 'Apt']] || 0) + 1; } });
  (t.pericia || []).forEach(r => { if (!r.p) return; const tr = (c.pericias[r.p] || {}).t || 0; if (r.e >= 1 && r.base >= 1) out.push({ s: 'per:' + r.p, v: 1, l: 'Treino de Perícia 1ª etapa' }); if (r.e >= 3 && r.base >= 2) out.push({ s: 'per:' + r.p, v: 2, l: 'Treino de Perícia 3ª etapa' }); });
  (t.arma || []).forEach(r => { if (!r.a) return; const v = (r.e >= 2 ? 1 : 0) + (r.e >= 4 ? 1 : 0); if (v) out.push({ s: 'atk', v, w: 'com ' + r.a + ' (Treino de Manejo)' }); });
  return { out, apt };
}

/* ---------- cálculo com efeitos ---------- */
fmExt.envolve('calcChar', 'ficha2:calcBase', _calcBase => function (c) {
  c.treinos = c.treinos || {}; c.estilos = c.estilos || [];
  const k0 = _calcBase(c), x0 = { c, n: k0.n, bt: k0.bt, M: k0.M, A: k0.A, apt: { ...c.apt } };
  const items = [...(c.habs || []), ...(c.talentos || []), ...(c.aptidoes || []), ...(c.estilo || [])];
  const c2 = { ...c, incr: { ...c.incr }, apt: { ...c.apt }, trs: { ...c.trs }, pericias: JSON.parse(JSON.stringify(c.pericias || {})) };
  if (specLv(c, 'restringido') >= 9) { c2.trs.Fortitude = 2; c2.trs.Reflexos = 2; } /* Teste de Resistência Mestre do Restringido (LR p.115) */
  const attrSrc = [];
  items.forEach(h => { const f = fxOf(h); if (!f) return; (f.ch || []).forEach((q, i) => { const v = (h.ch || [])[i]; if (!v) return; const val = typeof q.v === 'function' ? q.v(x0) : (q.v || 1);
    if (q.k === 'attr') { c2.incr[v] = (+c2.incr[v] || 0) + val; attrSrc.push([v, h.n, val]); }
    if (q.k === 'apt') c2.apt[v] = (+c2.apt[v] || 0) + 1;
    if (q.k === 'perUp') { const st = c2.pericias[v] || {}; c2.pericias[v] = { ...st, t: Math.max(1, +st.t || 0) }; }
    if (q.k === 'tr') { } if (q.k === 'trUp') { c2.trs[v] = Math.min(2, (+c2.trs[v] || 0) + 1); const a = (TRS.find(t => t[0] === v) || [])[1]; if (a) { c2.incr[a] = (+c2.incr[a] || 0) + 1; attrSrc.push([a, h.n, 1]); } } });
    if (f.treinaTR) c2.trs[f.treinaTR] = mx(1, +c2.trs[f.treinaTR] || 0); if (f.apt) Object.entries(f.apt({ ...x0, h })).forEach(([a, v]) => c2.apt[a] = (+c2.apt[a] || 0) + v); });
  const tf = treinoFx(c, k0); Object.entries(tf.apt).forEach(([a, v]) => c2.apt[a] = (+c2.apt[a] || 0) + v);
  (c.treinos.pericia || []).forEach(r => { if (!r.p) return; const cur = (c.pericias[r.p] || {}).t || 0; r.base = cur; const st = c2.pericias[r.p] = c2.pericias[r.p] || {}; if (r.e >= 1) st.t = mx(st.t || 0, 1); if (r.e >= 3) st.t = mx(st.t || 0, 2); });
  const k = _calcBase(c2); k.aptEf = c2.apt; k.notes = {}; k.rd = { total: 0, parts: [] }; k.attrSrc = attrSrc; k.trsEf = c2.trs; k.perEf = c2.pericias;
  k.atkAll = { total: 0, parts: [] };
  const x = { c, h: {}, n: k.n, bt: k.bt, M: k.M, A: k.A, apt: k.aptEf };
  const apply = (f, label) => {
    const tgt = f.s, put = (d, key) => { if (f.w || typeof f.v !== 'number') { (k.notes[key] = k.notes[key] || []).push(`${typeof f.v === 'number' ? sig(f.v) : f.v} ${f.w ? f.w : ''} (${label})`.replace(/\s+/g, ' ')); return; } addP(d, label + (f.l && f.l !== label ? ' · ' + f.l : ''), f.v); if (key === 'per:Percepção') addP(k.aten, label + ' (via Percepção)', f.v); };
    if (tgt === 'pv') put(k.pv, 'pv'); else if (tgt === 'pe') put(k.pe, 'pe'); else if (tgt === 'def') put(k.def, 'def'); else if (tgt === 'desl') put(k.desl, 'desl'); else if (tgt === 'ini') put(k.ini, 'ini'); else if (tgt === 'aten') put(k.aten, 'aten'); else if (tgt === 'rd') put(k.rd, 'rd');
    else if (tgt === 'atk') put(k.atkAll, 'atk'); else if (tgt === 'atkTec') put(k.atkTec, 'atkTec'); else if (tgt === 'cdTec') put(k.cdTec, 'cdTec'); else if (tgt === 'cdEsp') put(k.cdEsp, 'cdEsp');
    else if (tgt.startsWith('per:')) { const p = tgt.slice(4); if (k.per[p]) put(k.per[p], tgt); }
    else if (tgt === 'perAll') PERICIAS.forEach(([p]) => put(k.per[p], 'per:' + p));
    else if (tgt.startsWith('tr:')) { const p = tgt.slice(3); if (k.tr[p]) put(k.tr[p], tgt); }
    else if (tgt === 'trAll') { if (f.w) put(null, 'trAll'); else TRS.forEach(([p]) => put(k.tr[p], 'tr:' + p)); }
  };
  baseFx(c, x).forEach(f => apply(f, f.l || 'Habilidade base'));
  /* Restrição Definitiva: mestre em perícia ou TR de FOR/DES/CON soma o BT inteiro, não a metade (LR p.115) */
  if (specLv(c, 'restringido') >= 10) { const ex = 2 * k.bt - Math.floor(1.5 * k.bt), fis = a => ['FOR', 'DES', 'CON'].includes(a), lab = 'Restrição Definitiva (BT inteiro, LR p.115)';
    PERICIAS.forEach(([p, a]) => { if (fis(a) && ((k.perEf || {})[p] || {}).t === 2) addP(k.per[p], lab, ex); }); TRS.forEach(([p, a]) => { if (fis(a) && (k.trsEf || {})[p] === 2) addP(k.tr[p], lab, ex); }); }
  /* aptidões automáticas do Suporte (LR p.103) */
  k.aptAuto = []; { const su = specLv(c, 'suporte'); if (su >= 6) k.aptAuto.push({ n: 'Energia Reversa', t: 'Recebida no 6° nível de Suporte.', src: 'LR p.103' }); if (su >= 8) k.aptAuto.push({ n: 'Liberação de Energia Reversa', t: 'Recebida no 8° nível de Suporte.', src: 'LR p.103' }); }
  items.forEach(h => { const f = fxOf(h); if (!f) return; x.h = h; const nm = tc ? tc(h.n) : h.n;
    if (f.e) f.e(x).forEach(e => apply(e, nm));
    (f.ch || []).forEach((q, i) => { const v = (h.ch || [])[i]; if (!v) return; if (q.k === 'tr') apply({ s: 'tr:' + v, v: q.v }, nm); if (q.k === 'per') apply({ s: 'per:' + v, v: q.v }, nm); }); });
  tf.out.forEach(f => apply(f, f.l));
  /* exaustão (LR p.324) e estados da alma (LR p.312) */
  const ex = clamp(+(c.rec || {}).exa || 0, 0, 6), extra = []; k.exa = ex; const almaMax = k.pv.total; k.almaMax = almaMax;
  const rollsAll = (v, lab) => { addP(k.atkAll, lab, v); addP(k.atkTec, lab, v); addP(k.ini, lab, v); PERICIAS.forEach(([p]) => addP(k.per[p], lab, v)); TRS.forEach(([p]) => addP(k.tr[p], lab, v)); };
  if (ex) { const lab = `Exaustão ${ex}`; rollsAll(-ex, lab); addP(k.def, lab, -ex); addP(k.cdTec, lab, -ex); addP(k.cdEsp, lab, -ex); addP(k.desl, lab, -1.5 * ex);
    if (ex >= 2) extra.push('Desprevenido'); if (ex >= 3) extra.push('Exposto'); if (ex >= 4) extra.push('Condenado', 'Desorientado'); if (ex >= 5) extra.push('Enjoado');
    if (ex >= 3) { const red = ex >= 5 ? Math.max(50, Math.floor(k.pv.total / 2)) : Math.max(20, Math.floor(k.pv.total / 4)); if (k.pv.total - red > 0) addP(k.pv, lab, -red); else (k.notes.pv = k.notes.pv || []).push(`a perda de vida máxima zeraria a vida: o personagem desmaia por ${ex} descanso(s) longo(s) (Exaustão ${ex})`); }
    if (ex >= 6) (k.notes.pv = k.notes.pv || []).push('Exaustão 6: o personagem morre (LR p.324)'); if (ex >= 4) (k.notes.pv = k.notes.pv || []).push('ao entrar no estado de morrendo, já conta duas falhas (Exaustão 4)'); }
  const alma = (c.rec || {}).alma ?? almaMax, ar = almaMax ? alma / almaMax : 1;
  k.almaEst = ar < 0.25 ? 'Crítico' : ar < 0.5 ? 'Instável' : ar < 0.75 ? 'Danificado' : 'Estável';
  if (k.almaEst !== 'Estável') { const v = { Danificado: -3, Instável: -6, Crítico: -8 }[k.almaEst]; rollsAll(v, 'Alma ' + k.almaEst.toLowerCase()); (k.notes.pe = k.notes.pe || []).push(`habilidades custam +${{ Danificado: 2, Instável: 3, Crítico: 5 }[k.almaEst]} (alma ${k.almaEst.toLowerCase()})`); if (k.almaEst !== 'Danificado') extra.push('Exposto'); if (k.almaEst === 'Crítico') { extra.push('Fragilizado'); (k.notes.atk = k.notes.atk || []).push('desvantagem em todos os testes (alma em estado crítico)'); } }
  /* condições: o efeito mais severo de cada valor vale, sem acumular (LR p.317) */
  const cs = condSet(c, extra); k.condAtivas = cs; const pen = {}; const P = (key, v, n) => { if (!pen[key] || v < pen[key][0]) pen[key] = [v, n]; };
  if (cs.has('Abalado')) { P('atk', -1, 'Abalado'); P('per', -1, 'Abalado'); }
  if (cs.has('Amedrontado')) { P('atk', -3, 'Amedrontado'); P('per', -3, 'Amedrontado'); }
  if (cs.has('Envenenado')) { P('atk', -2, 'Envenenado'); P('per', -2, 'Envenenado'); P('tr', -2, 'Envenenado'); }
  if (cs.has('Enredado')) { P('atk', -2, 'Enredado'); P('def', -2, 'Enredado'); }
  if (cs.has('Desprevenido')) { P('def', -3, 'Desprevenido'); P('tr:Reflexos', -3, 'Desprevenido'); }
  if (cs.has('Paralisado')) P('def', -10, 'Paralisado');
  if (cs.has('Cego')) P('per:Percepção', -5, 'Cego');
  if (cs.has('Surdo')) P('ini', -5, 'Surdo');
  Object.entries(pen).forEach(([key, [v, n]]) => { const lab = 'Condição: ' + n;
    if (key === 'atk') { addP(k.atkAll, lab, v); addP(k.atkTec, lab, v); } else if (key === 'def') addP(k.def, lab, v); else if (key === 'ini') addP(k.ini, lab, v);
    else if (key === 'per') PERICIAS.forEach(([p]) => { const own = pen['per:' + p]; if (!own || own[0] > v) addP(k.per[p], lab, v); });
    else if (key.startsWith('per:')) { const g = pen.per; if (!g || g[0] > v) addP(k.per[key.slice(4)], lab, v); }
    else if (key === 'tr') TRS.forEach(([p]) => { const own = pen['tr:' + p]; if (!own || own[0] > v) addP(k.tr[p], lab, v); });
    else if (key.startsWith('tr:')) { const g = pen.tr; if (!g || g[0] > v) addP(k.tr[key.slice(3)], lab, v); } });
  if (pen['per:Percepção'] || pen.per) { const v = Math.min((pen['per:Percepção'] || [0])[0], (pen.per || [0])[0]); addP(k.aten, 'Condição (via Percepção)', v); }
  if (cs.has('Invisível')) addP(k.per['Furtividade'], 'Condição: Invisível', 10);
  if (cs.has('Imóvel')) addP(k.desl, 'Condição: Imóvel', -k.desl.total);
  else { if (cs.has('Lento') || cs.has('Enredado')) addP(k.desl, 'Condição: ' + (cs.has('Lento') ? 'Lento' : 'Enredado') + ' (metade)', -k.desl.total / 2); if (cs.has('Sofrendo')) addP(k.desl, 'Condição: Sofrendo', -Math.min(3, k.desl.total)); }
  if (cs.has('Fragilizado') && k.rd.total) addP(k.rd, 'Condição: Fragilizado', -k.rd.total);
  const cn = (key, t) => (k.notes[key] = k.notes[key] || []).push(t);
  if (cs.has('Caído')) { cn('def', '−3 contra corpo a corpo e +3 contra ataques a distância (Caído, LR p.319). O exemplo da p.317 aplica o −3 na Defesa toda: decisão do Narrador'); cn('atk', '−3 em ataques corpo a corpo (Caído)'); cn('desl', 'só 4,5 m rastejando (Caído)'); }
  if (cs.has('Confuso')) cn('tr:Fortitude', '−4 para se manter de pé (Confuso)');
  if (cs.has('Enfeitiçado')) cn('atk', '−2 em todos os testes contra quem enfeitiçou (Enfeitiçado)');
  if (cs.has('Condenado')) cn('pe', 'habilidades custam +1 PE (Condenado)');
  if (cs.has('Exposto')) cn('def', 'ataques contra você recebem +4 e, se acertarem, causam dano adicional igual ao nível do atacante (Exposto)');
  if (cs.has('Inconsciente')) cn('def', 'todo ataque contra você acerta e é crítico (Inconsciente)'); else if (cs.has('Paralisado')) cn('def', 'ataques corpo a corpo que acertam são críticos (Paralisado)');
  if (cs.has('Invisível')) cn('ini', 'vantagem na rolagem de Iniciativa (Invisível)');
  if (cs.has('Cego')) cn('atk', 'alvos dos seus ataques têm Camuflagem Total, 50% de errar (Cego)');
  if (cs.has('Sofrendo')) cn('per:Prestidigitação', '−5 para rituais e em testes de concentração (Sofrendo)');
  if (cs.has('Paralisado') || cs.has('Inconsciente')) cn('tr:Reflexos', 'falha automática (' + (cs.has('Paralisado') ? 'Paralisado' : 'Inconsciente') + ')');
  /* dados de vida: 1 por nível, do tamanho da especialização do nível (LR p.20, p.46); Treino de Resistência 2ª etapa: +2 (LR p.346) */
  { const dd = {}; (c.niveis || []).forEach(s => { const d = SPECS[s].die; dd[d] = (dd[d] || 0) + 1; }); const ex2 = (+c.treinos.resistencia || 0) >= 2 ? 2 : 0; if (ex2) { const d0 = SPECS[c.niveis[0]].die; dd[d0] = (dd[d0] || 0) + ex2; }
    k.dv = { dados: dd, extra: ex2, total: Object.values(dd).reduce((a, b) => a + b, 0), txt: Object.entries(dd).sort((a, b) => b[0] - a[0]).map(([d, q]) => q + 'd' + d).join(' + ') }; }
  if (c.origem === 'mutante') k.tam = k.n < 6 ? 'Pequeno' : k.n < 15 ? 'Médio' : (c.tamGrande ? 'Grande' : 'Médio (pode escolher Grande)'); /* LR p.40 */
  return k;
});
const note = (k, key) => { const L = (k.notes || {})[key]; return L && L.length ? `<span class="fp-note" title="${esc(L.join(' · '))}">※ ${esc(L.join(' · '))}</span>` : ''; };
const atkB = (k, a) => k.M[a.attr] + k.half + (a.tr ? k.bt : 0) + (+a.bonus || 0) + (k.atkAll ? k.atkAll.total : 0);

/* ---------- características de origem com ✦ entre aspectos ---------- */
const ASP = /(?:^|(?<=[.:!?»”]\s))((?:[A-ZÀ-ÖØ-Þ][\wÀ-ÿ\-]+)(?:\s(?:(?:de|da|do|das|dos|em|e|a|o)\s)?[A-ZÀ-ÖØ-Þ][\wÀ-ÿ\-]+){1,3})\.\s/g;
function aspects(t) {
  const s = String(t || ''); const idx = []; let m; ASP.lastIndex = 0; while ((m = ASP.exec(s))) idx.push([m.index, m[1]]);
  if (idx.length < 1) return `<p>${esc(s)}</p>`;
  const lead = s.slice(0, idx[0][0]).trim(); const parts = idx.map((p, i) => { const end = i + 1 < idx.length ? idx[i + 1][0] : s.length; const body = s.slice(p[0] + p[1].length + 1, end).trim(); return `<p class="asp"><b>${esc(p[1])}.</b> ${esc(body).replace(/\s•\s/g, '<br>• ')}</p>`; });
  return (lead ? `<p class="asp-lead">${esc(lead)}</p>` : '') + parts.join('<div class="star-sep" aria-hidden="true"><span>✦</span></div>');
}
const isOrigCar = e => /CARACTER|^[A-ZÀ-Ú ]+:/.test(e.n) && ['origem', 'x_maldicao_tipo', 'hb_origem'].includes(e.c);
ruleBox = (es, open) => es.map(e => `<details class="rule" ${open ? 'open' : ''}><summary>${esc(tc(e.n))} <span class="src">${esc(e.c === 'hb_origem' ? 'Homebrew' : fonte(e))}</span></summary>${e.tab ? tabHtml(e) : ''}${isOrigCar(e) ? aspects(e.t) : `<p>${esc(e.t)}</p>`}</details>`).join('');

/* ---------- Corpo Amaldiçoado Mutante (LR p.39–41) ---------- */
{ const mal = ORIGENS.maldicao; delete ORIGENS.maldicao; ORIGENS.mutante = { n: 'Corpo Amaldiçoado Mutante', cat: 'CORPO AMALDIÇOADO MUTANTE', p: 39, bonus: 'p2', res: '2 pontos de atributo livres. Forma de Vida Sintética (imune a veneno), Mutação Abrupta e três Núcleos Múltiplos. Sem Multiclasse.' }; ORIGENS.maldicao = mal; }
const NUC_F = ['base', 'niveis', 'attrEsp', 'attrTec', 'feiticos', 'habs', 'aptidoes'];
const nucCopia = o => JSON.parse(JSON.stringify(o));
/* cria os três núcleos a partir da ficha; o ativo vive na própria ficha, os outros em c.nucleos[i] */
function mutNucleos(c) { if (c.origem !== 'mutante') return null; if (!Array.isArray(c.nucleos) || c.nucleos.length !== 3) { c.nucleos = [0, 1, 2].map(i => { const x = { nome: 'Núcleo ' + (i + 1) }; NUC_F.forEach(f => x[f] = nucCopia(i && /feiticos|habs|aptidoes/.test(f) ? [] : c[f] ?? null)); return x; }); c.nucleoPri = 0; c.nucleoAt = 0; } return c.nucleos; }
const nucNiv = (x, n) => Array(n).fill((x.niveis || [])[0] || 'lutador');
A['nuc-troca'] = el => { const c = curEnt(); if (!c || !mutNucleos(c)) return; const i = +el.dataset.i, at = c.nucleoAt || 0; if (i === at || !c.nucleos[i]) return;
  const k0 = calcChar(c), r = c.rec; if (r.pv == null) r.pv = k0.pv.total; if (r.pe == null) r.pe = k0.pe.total;
  NUC_F.forEach(f => c.nucleos[at][f] = nucCopia(c[f])); const nx = c.nucleos[i]; NUC_F.forEach(f => { if (nx[f] != null) c[f] = nucCopia(nx[f]); }); c.niveis = nucNiv(c, k0.n); c.nucleoAt = i;
  const k1 = calcChar(c); r.pv -= k0.pv.total - k1.pv.total; r.pe = Math.max(0, r.pe - (k0.pe.total - k1.pe.total)); /* os valores atuais seguem a diferença (LR p.40) */
  save(c); render(); toast(`${nx.nome || 'Núcleo ' + (i + 1)} ativo. PV ${r.pv}/${k1.pv.total} · ${k1.peName} ${r.pe}/${k1.pe.total} (LR p.40).`); };
function nucleosHtml(c, edit) { if (!mutNucleos(c)) return ''; const at = c.nucleoAt || 0, P = c.nucleoPri || 0;
  return `<section class="blk f1-nuc"><header class="blk-h"><h3>Núcleos Múltiplos <span class="src">LR p.40–41</span></h3></header>
  <p class="muted">O núcleo ativo usa os passos da ficha. Os outros guardam a própria especialização, a distribuição dos atributos (os mesmos valores, só realocados), os Feitiços, as habilidades e as aptidões. Nenhum núcleo passa dos PV e PE máximos do primário. Trocar de núcleo em combate é uma Ação Bônus.</p>
  <div class="f1-nuc-l">${c.nucleos.map((x, i) => `<div class="frame f1-nuc-i ${i === at ? 'on' : ''}">${edit ? field('Nome', `nucleos.${i}.nome`, x.nome) : `<b>${esc(x.nome || 'Núcleo ' + (i + 1))}</b>`}
    <p class="muted sm">${i === P ? 'Primário' : 'Secundário'} · ${esc(SPECS[(i === at ? c.niveis : x.niveis || c.niveis)[0]].n)}${i === at ? ' · ativo' : ''}</p>
    ${edit && i !== at ? `<label class="fld"><span>Especialização</span><select data-nucspec="${i}" aria-label="Especialização do ${esc(x.nome || 'núcleo ' + (i + 1))}">${Object.entries(SPECS).filter(([id]) => id !== 'restringido').map(([id, o]) => `<option value="${id}" ${((x.niveis || [])[0]) === id ? 'selected' : ''}>${o.n}</option>`).join('')}</select></label>
      <div class="grid3">${ATTRS.map(([a, n]) => field(n, `nucleos.${i}.base.${a}`, (x.base || {})[a], { type: 'number', min: 1, max: 30 })).join('')}</div>` : ''}
    <div class="row wrap">${i !== at ? `<button class="btn sm" data-act="nuc-troca" data-i="${i}">Ativar este núcleo</button>` : ''}${edit && i !== P ? `<button class="btn sm ghost" data-act="nuc-pri" data-i="${i}">Tornar primário</button>` : ''}</div></div>`).join('')}</div></section>`; }
A['nuc-pri'] = el => { const c = curEnt(); if (!mutNucleos(c)) return; c.nucleoPri = +el.dataset.i; save(c); render(); };
document.addEventListener('change', ev => { const el = ev.target; if (el.dataset.nucspec == null) return; const c = curEnt(); if (!c || !mutNucleos(c)) return; const x = c.nucleos[+el.dataset.nucspec]; if (!x || !SPECS[el.value] || el.value === 'restringido') return; x.niveis = Array(c.niveis.length).fill(el.value); x.attrEsp = SPECS[el.value].keys[0]; if (SPECS[el.value].peMod) x.attrTec = SPECS[el.value].keys[0]; save(c); render(); });

/* ---------- origem homebrew ---------- */
ORIGENS.homebrew = { n: 'Homebrew', hb: true, p: '—', bonus: 'livre', res: 'Sua própria origem: nome, bônus de atributo e características escritos por você.' };
const _originText = originText;
originText = function (c) {
  if (c.origem === 'mutante') { const L = _originText(c), j = S.cat.findIndex(e => e.c === 'origem' && e.n === 'NÚCLEOS MÚLTIPLOS'); if (j >= 0 && !L.includes(S.cat[j])) L.push(S.cat[j]); return L; }
  if (c.origem !== 'homebrew') return _originText(c);
  const o = c.ohb || {}; const t = (o.carac || []).filter(x => x.n || x.t).map(x => `${(x.n || 'Característica').trim().replace(/\.$/, '')}. ${x.t || ''}`).join(' ');
  return [{ n: 'CARACTERÍSTICAS DE ORIGEM', t: (o.bonus ? `Bônus em Atributo. ${o.bonus} ` : '') + t, c: 'hb_origem', b: 'HB', p: '' }];
};
/* F9: núcleos do Mutante e editor da origem homebrew entram pela seção antes de "Características de origem" (sem replace no HTML) */
fmExt.secao('passo-origem-antes-caracteristicas', 'ficha2:origem', c => {
  if (c.origem === 'mutante') return nucleosHtml(c, true); if (c.origem !== 'homebrew') return '';
  c.ohb = c.ohb || { nome: '', bonus: '', carac: [{ n: '', t: '' }] };
  const ed = `<section class="blk hb-orig"><header class="blk-h"><h3>Origem homebrew</h3><button class="btn sm" data-act="li-add" data-path="ohb.carac" data-tpl='{"n":"","t":""}'>Adicionar característica</button></header>
    <div class="grid2">${field('Nome da origem', 'ohb.nome', c.ohb.nome, { ph: 'Ex.: Descendente Celestial' })}${field('Bônus em atributo', 'ohb.bonus', c.ohb.bonus, { ph: 'Ex.: +2 em um atributo e +1 em outro' })}</div>
    <p class="muted">Aplique os números do bônus no passo Atributos, na coluna Origem. Cada característica aparece separada por ✦ na ficha.</p>
    ${(c.ohb.carac || []).map((x, i) => `<div class="edit-row">${field('Característica', `ohb.carac.${i}.n`, x.n, { ph: 'Nome' })}${field('Texto', `ohb.carac.${i}.t`, x.t, { area: 3, cls: 'grow' })}<button class="btn ghost sm" data-act="li-del" data-path="ohb.carac" data-i="${i}">Remover</button></div>`).join('')}</section>`;
  return ed;
});
const origemNome = c => c.origem === 'homebrew' ? ((c.ohb || {}).nome || 'Origem homebrew') : ORIGENS[c.origem].n;

/* ---------- escolhas nas habilidades (atributo, aptidão, TR, perícia) ---------- */
function choiceUI(c, path, i, h) {
  if (!c || (c.kind && c.kind !== 'char')) return ''; /* invocações e ameaças usam refList, mas os efeitos (calcChar) só valem para personagens */
  const f = fxOf(h); const tags = [];
  if (f && f.ch) f.ch.forEach((q, j) => { const v = (h.ch || [])[j] || ''; const opts = q.k === 'attr' ? (q.opts || ATTRS.map(a => a[0])).map(a => [a, ATTR_NAME[a]]) : q.k === 'apt' ? (q.opts || AU).map(a => [a, APTN[a]]) : q.k === 'tr' || q.k === 'trUp' ? (q.opts || TRS.map(t => t[0])).map(t => [t, t]) : q.k === 'per' || q.k === 'perUp' ? PERICIAS.map(p => [p[0], p[0]]) : q.k === 'opt' ? q.opts : null;
    if (q.k === 'bool') tags.push(`<label class="chk"><input type="checkbox" data-bind="${path}.${i}.ch.${j}" ${v ? 'checked' : ''}> ${esc(q.label)}</label>`);
    else tags.push(`<label class="fld mini-sel"><span>${{ attr: 'Atributo', apt: 'Nível de aptidão', tr: 'Teste de resistência', trUp: 'TR treinado', per: 'Perícia', perUp: 'Perícia treinada', opt: 'Opção' }[q.k]}</span><select data-bind="${path}.${i}.ch.${j}"><option value="">Escolha…</option>${opts.map(([a, l]) => `<option value="${a}" ${a === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`); });
  const k = f && f.e ? calcChar(c) : null; const x = k && { c, h, n: k.n, bt: k.bt, M: k.M, A: k.A, apt: k.aptEf };
  let fx = ''; if (k) { const L = f.e(x); if (L.length) fx = `<p class="fx-on">Efeito na ficha: ${L.map(e => `${{ pv: 'PV', pe: k.peName, def: 'Defesa', desl: 'Deslocamento', ini: 'Iniciativa', aten: 'Atenção', rd: 'RD', atk: 'Ataque', atkTec: 'Ataque amaldiçoado', cdTec: 'CD amaldiçoada', cdEsp: 'CD de especialização', perAll: 'Perícias', trAll: 'TRs' }[e.s] || e.s.replace(/^(per|tr):/, '')} ${typeof e.v === 'number' ? sig(e.v) : e.v}${e.w ? ` <i>(${esc(e.w)})</i>` : ''}`).join(' ✦ ')}</p>`; }
  if (f && f.ch) fx += `<p class="fx-on">Efeito na ficha: aplicado conforme a escolha abaixo.</p>`;
  return fx + (tags.length ? `<div class="row wrap">${tags.join('')}</div>` : '');
}
refList = function (c, path, title, cats, filter, emptyMsg) {
  const arr = getPath(c, path) || [];
  return `<section class="blk"><header class="blk-h"><h3>${title}</h3><button class="btn sm" data-act="ch-pick" data-path="${path}" data-cats="${cats.join(',')}" data-title="${esc(title)}" ${filter ? `data-filter="${filter}"` : ''}>Adicionar</button></header>
  ${arr.length ? arr.map((h, i) => `<details class="rule" ${fxOf(h) && fxOf(h).ch && !Object.values(h.ch || {}).some(Boolean) ? 'open' : ''}><summary>${esc(h.n)} ${fxOf(h) ? '<span class="fx-tag" title="Muda valores da ficha">' + fi('ajustes', 'fi-sm') + '<span class="sr-only">Muda valores da ficha</span></span>' : ''}<span class="src">${esc(h.src || '')}</span>${docBtn(c, h.n)}</summary>
    ${choiceUI(c, path, i, h)}
    ${h.hb ? `<div class="grid2">${field('Nome', `${path}.${i}.n`, h.n, { rr: 1 })}${field('Fonte', `${path}.${i}.src`, h.src)}</div>${field('Texto', `${path}.${i}.t`, h.t, { area: 4 })}` : `<p>${esc(h.t)}</p>`}
    <button class="btn ghost sm" data-act="li-del" data-path="${path}" data-i="${i}">Remover</button></details>`).join('') : `<p class="muted">${emptyMsg || 'Nada registrado ainda.'}</p>`}</section>`;
};
document.addEventListener('change', ev => { const el = ev.target; if (el.tagName === 'SELECT' && /\.ch\.\d+$/.test(el.dataset.bind || '')) toast('Efeito aplicado na ficha'); });

/* estilos de combate e foco amaldiçoado (escolhas das habilidades base) */
const _stEspec = STEP.espec;
STEP.espec = (c, k) => { let h = _stEspec(c, k); const co = specLv(c, 'combate'), te = specLv(c, 'tecnica'); let x = '';
  if (co) { const q = co >= 12 ? 3 : co >= 6 ? 2 : 1; c.estilos = c.estilos || []; x += `<section class="blk"><h3>Estilos de combate (${q} disponível${q > 1 ? 'is' : ''})</h3><p class="muted">O Estilo Defensivo soma na Defesa; Distante e Duelista aparecem como notas no ataque.</p><div class="row wrap">${['Defensivo', 'do Arremessador', 'Duelista', 'do Interceptador', 'do Protetor', 'Distante', 'Duplo', 'Massivo'].map(s => `<button class="chip ${c.estilos.includes(s) ? 'on' : ''}" data-act="fp-estilo" data-v="${s}" aria-pressed="${c.estilos.includes(s)}">Estilo ${s}</button>`).join('')}</div></section>`; }
  if (te >= 10) x += `<section class="blk"><h3>Foco Amaldiçoado</h3>${field('Foco', 'foco', c.foco || '', { opts: [['', 'Escolha'], 'Destruição', 'Economia', 'Refino'] })}</section>`;
  return h + x; };
A['fp-estilo'] = el => { const c = curEnt(); c.estilos = c.estilos || []; const v = el.dataset.v, i = c.estilos.indexOf(v); if (i >= 0) c.estilos.splice(i, 1); else { const co = specLv(c, 'combate'), q = co >= 12 ? 3 : co >= 6 ? 2 : 1; if (c.estilos.length >= q) { toast(`No seu nível de Especialista em Combate cabem ${q} estilo(s).`); return; } c.estilos.push(v); } save(c); render(); };

/* ---------- treinamentos: interface ---------- */
function treinoReq(c, k, L, i) { const r = L.et[i]; return !r[3] || r[3]({ A: k.A, apt: k.aptEf || c.apt, n: k.n }); }
function treinosHtml(c, k, edit) {
  const t = c.treinos || {}; const linhas = Object.entries(TREINOS).filter(([, L]) => !L.so || c.origem === L.so);
  const row = (id, L) => { const e = +t[id] || 0; return `<div class="tr-line ${e ? 'on' : ''}"><div class="tr-h"><b>${L.n}</b><span class="src">LR p.${L.p}</span></div><ol class="tr-pips">${L.et.map((s, i) => { const ok = treinoReq(c, k, L, i); return `<li><button class="pip ${i < e ? 'done' : ''} ${!ok && i >= e ? 'req' : ''}" data-act="tr-set" data-id="${id}" data-v="${i + 1 === e ? i : i + 1}" title="${esc(`${i + 1}ª etapa (${i === 3 ? 2 : 1} foco${i === 3 ? 's' : ''}): ${s[1]}${s[0] !== '-' ? ' · Requisito: ' + s[0] : ''}`)}" aria-pressed="${i < e}">${i + 1}</button><span>${esc(s[1])}${s[0] !== '-' ? ` <i>Req.: ${esc(s[0])}${ok ? '' : ' (não atendido)'}</i>` : ''}</span></li>`; }).join('')}<li><span class="pip full ${e >= 4 ? 'done' : ''}" title="Completar as 4 etapas dá o bônus completo (LR p.338)">${fi('estrela', 'fi-sm')}</span><span>Completo (ao terminar a 4ª etapa, LR p.338): ${esc(L.full[0])}${L.full[2] === 'apt' && e >= 4 ? ` <select data-bind="treinos.${id}Apt"><option value="">Aptidão…</option>${AU.map(a => `<option value="${a}" ${t[id + 'Apt'] === a ? 'selected' : ''}>${APTN[a]}</option>`).join('')}</select>` : ''}</span></li></ol></div>`; };
  const rep = (key, R, fld, opts) => `<div class="tr-line ${(t[key] || []).length ? 'on' : ''}"><div class="tr-h"><b>${R.n}</b><span class="src">LR p.${R.p} · repetível</span><button class="btn ghost sm" data-act="tr-rep-add" data-k="${key}">Nova linha</button></div>${(t[key] || []).map((r, j) => `<div class="tr-rep">${opts ? `<select data-bind="treinos.${key}.${j}.${fld}" aria-label="${R.n}"><option value="">Escolha…</option>${opts.map(o => `<option ${r[fld] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : `<input data-bind="treinos.${key}.${j}.${fld}" value="${esc(r[fld] || '')}" placeholder="Arma escolhida" data-rerender>`}<ol class="tr-pips">${R.et.map((s, i) => `<li><button class="pip ${i < r.e ? 'done' : ''}" data-act="tr-rep" data-k="${key}" data-j="${j}" data-v="${i + 1 === r.e ? i : i + 1}" aria-pressed="${i < r.e}">${i + 1}</button><span>${esc(s)}</span></li>`).join('')}<li><span class="pip full ${r.e >= 4 ? 'done' : ''}" title="Completar as 4 etapas dá o bônus completo (LR p.338)">${fi('estrela', 'fi-sm')}</span><span>Completo: ${esc(R.full)}</span></li></ol><button class="btn ghost sm" data-act="tr-rep-del" data-k="${key}" data-j="${j}">Remover</button></div>`).join('') || '<p class="muted">Nenhuma linha iniciada.</p>'}</div>`;
  return `<section class="frame fp-treinos"><h2 class="fp-t">Etapas de Treinamento</h2><p class="muted">Cada interlúdio permite dois focos; a 4ª etapa custa dois. Ao marcar uma etapa, o bônus entra na ficha na hora. <span class="src">LR p.338</span></p>
    ${(() => { const all = S.ui.trAll || edit; const on = linhas.filter(([id]) => +t[id]); const vis = all ? linhas : on; const repOn = k2 => all || (t[k2] || []).length;
      return `<div class="tr-grid">${vis.map(([id, L]) => row(id, L)).join('')}${repOn('pericia') ? rep('pericia', TREINO_REP.pericia, 'p', PERICIAS.map(p => p[0])) : ''}${repOn('arma') ? rep('arma', TREINO_REP.arma, 'a') : ''}</div>${!vis.length && !repOn('pericia') && !repOn('arma') ? '<p class="muted">Nenhuma linha iniciada.</p>' : ''}${edit ? '' : `<button class="btn ghost sm tr-more" data-act="tr-all">${all ? 'Mostrar só as linhas iniciadas' : 'Ver todas as linhas de treinamento'}</button>`}`; })()}</section>`;
}
A['tr-all'] = () => { S.ui.trAll = !S.ui.trAll; render(); };
A['tr-set'] = el => { const c = curEnt(); c.treinos = c.treinos || {}; c.treinos[el.dataset.id] = +el.dataset.v; save(c); render(); };
A['tr-rep-add'] = el => { const c = curEnt(); c.treinos = c.treinos || {}; (c.treinos[el.dataset.k] = c.treinos[el.dataset.k] || []).push({ e: 1 }); save(c); render(); };
A['tr-rep'] = el => { const c = curEnt(); c.treinos[el.dataset.k][+el.dataset.j].e = +el.dataset.v; save(c); render(); };
A['tr-rep-del'] = el => { const c = curEnt(); c.treinos[el.dataset.k].splice(+el.dataset.j, 1); save(c); render(); };
const _stHabs = STEP.habs; STEP.habs = (c, k) => _stHabs(c, k) + treinosHtml(c, calcChar(c), true);

/* botão de rolagem ao lado de cada perícia e TR também na edição */
/* F9: o botão de rolar de cada perícia e TR entra pela seção "passo-pericias-num" (antes era regex sobre o HTML do passo) */
fmExt.secao('passo-pericias-num', 'ficha2:rolar', (p, dd) => { const label = esc(p), v = String(sig(dd.total)).replace('.', ','); const d = TRS.some(t => t[0] === label); const bonus = parseInt(v, 10) || 0; return `<button class="rollb" data-act="roll20" data-b="${bonus}" data-l="${d ? 'TR de ' + label : label}" aria-label="Rolar ${esc(label)}" title="Rolar ${esc(label)}">${fi('d20')}</button>`; });

/* ---------- ficha em jogo: visual de planilha ---------- */
const DIE = fi('d20');
const rollBtn = (b, l) => `<button class="rollb" data-act="roll20" data-b="${b}" data-l="${esc(l)}" title="Rolar ${esc(l)}" aria-label="Rolar ${esc(l)}">${DIE}</button>`;
const ATTR_ICON = { FOR: '拳', DES: '速', CON: '体', INT: '知', SAB: '眼', PRE: '声' };
/* dados de vida na ficha em jogo (LR p.20, p.335): restantes, tamanhos e um botão por tamanho */
function dvHtml(c, k) { const dv = k.dv; if (!dv || !dv.total) return ''; const g = (c.rec || {}).dvg || {}, livre = Object.entries(dv.dados).reduce((s, [d, q]) => s + Math.max(0, q - (+g[d] || 0)), 0);
  return `<span class="f1-dv"><span>Dados de Vida <b>${livre}/${dv.total}</b> <i>(${dv.txt}${dv.extra ? ', +2 do Treino de Resistência' : ''})</i></span>${Object.keys(dv.dados).map(Number).sort((a, b) => b - a).map(d => { const q = dv.dados[d] - (+g[d] || 0); return `<button class="btn sm ghost" data-act="dv-gastar" data-d="${d}" ${q > 0 ? '' : 'disabled'} title="Rola d${d} + Constituição e cura (descanso curto, LR p.335)">Gastar 1 DV (d${d})</button>`; }).join('')}${c.origem === 'restringido' ? '<i class="muted sm">Físico Abençoado: no descanso curto, + metade do BT na quantidade de dados curados (LR p.33; como aplicar é decisão do Narrador).</i>' : ''}</span>`; }
A['f1-revive'] = () => { const c = curEnt(); if (!c) return; c.rec.morto = 0; if ((c.rec.df || 0) >= 3) c.rec.df = 2; save(c); render(); };
function fichaPlanilha(c) {
  const k = calcChar(c), r = c.rec; if (r.pv == null) r.pv = k.pv.total; if (r.pe == null) r.pe = k.pe.total; if (r.alma == null) r.alma = k.almaMax;
  const tab = S.ui.tab || 'tecnica', camp = c.camp ? ent(c.camp) : null, cs = k.condAtivas;
  const pct = (a, b) => clamp(a / Math.max(1, b) * 100, 0, 100).toFixed(0);
  const tr = t => ({ 0: '—', 1: 'Treinado', 2: 'Mestre' })[t || 0];
  const cell = (l, v, cls) => `<div class="fp-c ${cls || ''}"><span>${l}</span><b>${v}</b></div>`;
  const tabs = [['tecnica', c.origem === 'restringido' || c.origem === 'semtecnica' ? 'Estilo' : 'Técnica'], ['habs', 'Habilidades'], ['inv', 'Inventário'], ['notas', 'Diário'], ['docs', `Documentos (${(c.docs || []).length})`]];
  const condsUsr = new Set((c.conds || []).map(x => x.n));
  return `<div class="page fp ${r.pv <= 0 ? 'morte' : ''}">
  <header class="frame fp-head"><div class="fp-brand"><b>Feiticeiros e Maldições</b><span>2.5.2 · Onigiri</span></div>
    <div class="fp-id">${cell('Personagem', esc(c.nome || 'Sem nome'), 'w2')}${cell('Origem', esc(origemNome(c)) + (c.cla ? ' · ' + esc(c.cla) : ''))}${cell('Nível', k.n)}${cell('B. Trein.', '+' + k.bt)}
      ${cell('Especialização', esc(specLabel(c)), 'w2')}${cell('Técnica', esc(c.tecnica.nome || '—'))}${cell('Grau', esc(k.grau) + (k.grauNarr ? ' <small>(decisão do Narrador, LR p.45)</small>' : ''), 'w2')}${k.tam ? cell('Tamanho', esc(k.tam)) : ''}
      ${cell('Jogador', esc(c.jogador || '—'), 'w2')}<div class="fp-c w2"><span>Campanha</span><b><select data-bind="camp" aria-label="Campanha"><option value="">—</option>${list('campaign').map(x => `<option value="${x.id}" ${c.camp === x.id ? 'selected' : ''}>${esc(x.nome || 'Sem nome')}</option>`).join('')}</select></b></div>${cell('XP', `<input type="number" min="0" data-bind="xp" value="${c.xp || 0}" aria-label="Pontos de experiência" title="${k.n < 20 ? 'Próximo nível: ' + XP_TAB[k.n].toLocaleString('pt-BR') + ' (LR p.48)' : 'Nível máximo'}">`)}</div>
    <div class="fp-acts"><button class="btn ghost sm" data-act="ch-modo" data-m="edicao">Editar</button><button class="btn ghost sm" data-act="ch-copy">Copiar</button><button class="btn ghost sm" data-act="ent-export">Exportar</button><button class="btn ghost sm" data-act="fp-visual">Visual clássico</button></div></header>
  ${r.pv <= 0 ? '<p class="note danger">Portas da Morte: 0 PV ou menos (LR p.313).</p>' : ''}
  <div class="fp-grid">
    <section class="frame fp-rolls"><h2 class="fp-t">Rolagens de Testes</h2>
      <h3 class="fp-s">Jogadas de Ataque</h3>${note(k, 'atk')}
      <div class="fp-row hd"><span>Ataque</span><span>Bônus</span><span></span></div>
      ${c.origem !== 'restringido' ? `<div class="fp-row"><span>Amaldiçoado</span><b>${num(k.atkTec, 'Ataque amaldiçoado', 'sig')}</b>${rollBtn(k.atkTec.total, 'Ataque amaldiçoado')}</div>${note(k, 'atkTec')}` : ''}
      ${c.ataques.map(a => { const b = atkB(k, a); return `<div class="fp-row"><span>${esc(a.nome)} <i>${esc(a.dano)}${a.tipo ? ' ' + esc(a.tipo) : ''}</i></span><b>${sig(b)}</b><span class="fp-2">${rollBtn(b, a.nome)}<button class="rollb dmg" data-act="rollx" data-x="${esc(a.dano)}+${k.M[a.attr]}" data-l="Dano: ${esc(a.nome)}" title="Rolar dano">${esc(a.dano)}</button></span></div>`; }).join('') || '<p class="muted sm">Adicione ataques em Editar › Equipamento.</p>'}
      <h3 class="fp-s">Testes de Resistência</h3>
      ${TRS.map(([p, a]) => `<div class="fp-row"><span>${p} <i>${a}</i></span><em>${tr((k.trsEf || c.trs)[p])}</em><b>${num(k.tr[p], 'TR de ' + p, 'sig')}</b>${rollBtn(k.tr[p].total, 'TR de ' + p)}</div>${note(k, 'tr:' + p)}`).join('')}${note(k, 'trAll')}
      <h3 class="fp-s">Perícias</h3>${note(k, 'perAll')}
      ${PERICIAS.map(([p, a]) => { const t = ((k.perEf || c.pericias)[p] || {}).t; return `<div class="fp-row ${t ? 'tr' : ''}"><span>${p}${p === 'Ofício' && c.oficio ? ` (${esc(c.oficio)})` : ''} <i>${a}</i></span><em>${tr(t)}</em><b>${num(k.per[p], p, 'sig')}</b>${rollBtn(k.per[p].total, p)}</div>${note(k, 'per:' + p)}`; }).join('')}
    </section>
    <section class="fp-core">
      <div class="fp-attrs">${ATTRS.map(([a, n]) => `<button class="frame fp-attr" data-act="roll20" data-b="${k.M[a]}" data-l="Teste de ${n}" title="Rolar ${n}"><i aria-hidden="true">${ATTR_ICON[a]}</i><span>${n}</span><b>${sig(k.M[a])}</b><em>${k.A[a]}</em></button>`).join('')}</div>
      <div class="fp-big"><div class="frame fp-bx"><span>Defesa</span><b>${num(k.def, 'Defesa')}</b>${note(k, 'def')}</div>
        <div class="fp-por">${avatar(c)}</div>
        <div class="frame fp-bx"><span>Deslocamento</span><b>${num({ ...k.desl, total: +k.desl.total.toFixed(1) }, 'Deslocamento', ' m')}</b>${note(k, 'desl')}</div></div>
      <div class="fp-stats2"><section class="frame fp-st"><h2 class="fp-t">Estatísticas</h2>
        <div class="fp-row"><span>Iniciativa</span><b>${num(k.ini, 'Iniciativa', 'sig')}</b>${rollBtn(k.ini.total, 'Iniciativa')}</div>${note(k, 'ini')}
        <div class="fp-row"><span>Atenção</span><b>${num(k.aten, 'Atenção')}</b></div>${note(k, 'aten')}
        ${c.origem !== 'restringido' ? `<div class="fp-row"><span>CD amaldiçoada</span><b>${num(k.cdTec, 'CD amaldiçoada')}</b></div>${note(k, 'cdTec')}` : ''}
        <div class="fp-row"><span>CD de especialização</span><b>${num(k.cdEsp, 'CD de especialização')}</b></div>${note(k, 'cdEsp')}
        <div class="fp-row"><span>Exaustão</span><b><input type="number" min="0" max="6" data-bind="rec.exa" value="${r.exa || 0}" aria-label="Exaustão"></b></div>
        <div class="fp-row ds"><span>Testes de morte</span><span class="dsb">${[0, 1, 2].map(i => `<button class="dsx ok ${(r.ds || 0) > i ? 'on' : ''}" data-act="fp-ds" data-k="ds" data-v="${(r.ds || 0) > i ? i : i + 1}" aria-label="Sucesso ${i + 1}"></button>`).join('')}</span><button class="rollb" data-act="fp-morte" title="Rolar teste de morte (LR p.313)" aria-label="Rolar teste de morte">${DIE}</button><span class="dsb">${[0, 1, 2].map(i => `<button class="dsx no ${(r.df || 0) > i ? 'on' : ''}" data-act="fp-ds" data-k="df" data-v="${(r.df || 0) > i ? i : i + 1}" aria-label="Falha ${i + 1}"></button>`).join('')}</span></div>
        ${c.origem !== 'restringido' ? `<div class="fp-apt" aria-label="Níveis de aptidão (LR p.173)">${AU.map(a => `<div><span title="${a}">${APTN[a]}</span><b>${(k.aptEf || c.apt)[a] || 0}</b></div>`).join('')}</div>` : ''}</section>
      <section class="frame fp-st"><h2 class="fp-t">RD e resistências</h2>
        <div class="fp-row"><span>Redução de dano</span><b>${num(k.rd, 'Redução de dano')}</b></div>${note(k, 'rd')}
        ${(c.resist || []).map((x, i) => `<div class="fp-row ed"><input data-bind="resist.${i}.t" value="${esc(x.t || '')}" placeholder="Tipo (ex.: Resistência a fogo)"><input type="number" data-bind="resist.${i}.v" value="${x.v || 0}" aria-label="Valor"><button class="x sm" data-act="li-del" data-path="resist" data-i="${i}" aria-label="Remover">×</button></div>`).join('')}
        <button class="btn ghost sm" data-act="li-add" data-path="resist" data-tpl='{"t":"","v":0}'>Adicionar resistência ou imunidade</button></section></div>
    </section>
  </div>
  ${r.morto ? `<div class="frame f1-morto" role="status"><b>O personagem morreu.</b> <span>${(r.df || 0) >= 3 ? 'Três falhas nos testes de morte' : 'Dano massivo'} (LR p.313). Se foi engano, use Desfazer ou corrija aqui.</span> <button class="btn sm ghost" data-act="f1-revive">Corrigir</button></div>` : ''}
  <div class="fp-bars vitals">
    <section class="frame fp-bar pv"><h2 class="fp-t">Pontos de Vida</h2><div class="fp-meter"><i style="width:${pct(r.pv, k.pv.total)}%"></i>${r.pvt ? `<u style="width:${pct(r.pvt, k.pv.total)}%"></u>` : ''}<span>${pct(r.pv, k.pv.total)}%</span></div>
      <div class="fp-nums"><b class="fp-cur">${r.pv}</b><div><span>Máx.</span>${num(k.pv, 'Pontos de Vida')}</div><div><span>Temp.</span><b>${r.pvt || 0}</b></div></div>${note(k, 'pv')}
      <form class="row" data-form="hp"><input name="v" type="number" min="0" inputmode="numeric" placeholder="Valor" aria-label="Dano ou cura"><button class="btn sm danger" name="k" value="dano">Dano</button><button class="btn sm heal" name="k" value="cura">Cura</button><button class="btn sm ghost" name="k" value="temp">Temp.</button></form></section>
    <section class="frame fp-bar pe"><h2 class="fp-t">${k.stamina ? 'Estamina' : 'Energia Amaldiçoada'}</h2><div class="fp-meter"><i style="width:${pct(r.pe, k.pe.total)}%"></i><span>${pct(r.pe, k.pe.total)}%</span></div>
      <div class="fp-nums"><b class="fp-cur">${r.pe}</b><div><span>Máx.</span>${num(k.pe, k.peName)}</div></div>${note(k, 'pe')}
      <div class="row">${[1, 2, 5].map(v => `<button class="btn sm ghost" data-act="pe" data-v="${-v}">−${v}</button>`).join('')}<button class="btn sm ghost" data-act="pe" data-v="1">+1</button><button class="btn sm ghost" data-act="pe" data-v="5">+5</button></div></section>
    <section class="frame fp-bar alma"><h2 class="fp-t">Integridade da Alma <span class="src">${k.almaEst} · LR p.312</span></h2><div class="fp-meter"><i style="width:${pct(r.alma, k.almaMax)}%"></i><span>${pct(r.alma, k.almaMax)}%</span></div>
      <div class="fp-nums"><b class="fp-cur">${r.alma}</b><div><span>Máx.</span><b>${k.almaMax}</b></div></div>
      <div class="row"><button class="btn sm ghost" data-act="fp-alma" data-v="-5">−5</button><button class="btn sm ghost" data-act="fp-alma" data-v="-1">−1</button><button class="btn sm ghost" data-act="fp-alma" data-v="1">+1</button><button class="btn sm ghost" data-act="fp-alma" data-v="max">Restaurar</button></div></section>
  </div>
  <div class="row wrap fp-rest"><button class="btn sm ghost" data-act="rest" data-k="curto">Descanso curto</button><button class="btn sm ghost" data-act="rest" data-k="longo">Descanso longo</button>${dvHtml(c, k)}${c.conds.some(x => x.r) ? '<button class="btn sm ghost" data-act="cond-tick">Passar rodada</button>' : ''}</div>
  <section class="frame fp-conds"><h2 class="fp-t">Condições <span class="src">LR p.317</span></h2><div class="fp-cg">${COND_GRP.map(([g, L]) => `<div class="fp-cgrp"><h3>${g}</h3>${L.map(n => { const on = condsUsr.has(n), imp = !on && cs.has(n); const x = (c.conds || []).find(y => y.n === n); return `<label class="fp-ck ${imp ? 'imp' : ''}" title="${esc(COND_NIVEL[n])}${imp ? ' · causada por outra condição' : ''}"><input type="checkbox" data-fpcond="${n}" ${on || imp ? 'checked' : ''} ${imp ? 'disabled' : ''}><span>${n}</span>${on ? `<input class="rod" type="number" min="0" max="99" value="${x.r || ''}" placeholder="rod." data-fprod="${n}" aria-label="Rodadas de ${n}">` : ''}</label>`; }).join('')}</div>`).join('')}</div></section>
  ${treinosHtml(c, k)}
  ${c.origem === 'mutante' ? nucleosHtml(c, false) : ''}
  ${c.hospedeiro ? sukunaBox(c, k) : ''}
  ${fmExt.secoes('ficha-planilha-antes-abas', c, k)}<section class="frame fp-tabs"><div class="tabs" role="tablist">${tabs.map(([t, l]) => `<button role="tab" aria-selected="${t === tab}" class="${t === tab ? 'on' : ''}" data-act="tab" data-t="${t}">${l}</button>`).join('')}</div><div class="tabp">${(TAB[tab] || TAB.tecnica)(c, k)}</div></section>
  <p class="hint">Toque no dado ${fi('d20', 'fi-sm')} para rolar. Shift para vantagem, Alt para desvantagem; no celular, segure o botão.</p></div>`;
}
const _fichaJogo = fichaJogo;
V.ficha = () => { const c = curEnt(); if (!c || c.kind !== 'char') return `<div class="page"><div class="empty"><p>Ficha não encontrada.</p><a class="btn" href="#feiticeiros">Ver feiticeiros</a></div></div>`; c.conds = c.conds || []; return c.modo === 'jogo' ? (c.visual === 'classico' ? _fichaJogo(c) : fichaPlanilha(c)) : fichaEdicao(c); };
A['fp-visual'] = () => { const c = curEnt(); c.visual = c.visual === 'classico' ? '' : 'classico'; save(c); render(); };
A['fp-ds'] = el => { const c = curEnt(); c.rec[el.dataset.k] = +el.dataset.v; save(c); render(); };
A['fp-alma'] = el => { const c = curEnt(), k = calcChar(c); c.rec.alma = el.dataset.v === 'max' ? k.almaMax : clamp((c.rec.alma ?? k.almaMax) + +el.dataset.v, 0, k.almaMax); save(c); render(); };
document.addEventListener('change', ev => { const el = ev.target; const c = curEnt(); if (!c || c.kind !== 'char') return;
  if (el.dataset.fpcond) { const n = el.dataset.fpcond; c.conds = c.conds || []; const i = c.conds.findIndex(x => x.n === n); if (el.checked && i < 0) c.conds.push({ n, r: 0, perm: 1 }); if (!el.checked && i >= 0) c.conds.splice(i, 1); save(c); render(); }
  if (el.dataset.fprod) { const x = (c.conds || []).find(y => y.n === el.dataset.fprod); if (x) { x.r = clamp(+el.value || 0, 0, 99); x.perm = x.r ? 0 : 1; save(c); render(); } } });
/* a aba Combate antiga somava o ataque sem os efeitos; a nova usa atkB */
TAB.combate = (c, k) => `<section class="blk"><h3>Ataques</h3>${note(k, 'atk')}${c.ataques.map(a => { const b = atkB(k, a); return `<div class="act"><div><b>${esc(a.nome)}</b><span>${esc(a.dano)} ${esc(a.tipo || '')} · crítico ${a.crit || 20}</span></div><button class="btn sm" data-act="roll20" data-b="${b}" data-l="${esc(a.nome)}">Atacar ${sig(b)}</button><button class="btn sm ghost" data-act="rollx" data-x="${esc(a.dano)}+${k.M[a.attr]}" data-l="Dano: ${esc(a.nome)}">Dano</button></div>`; }).join('') || '<p class="muted">Nenhum ataque.</p>'}</section>${fmExt.secoes('tab-combate-depois-ataques', c, k)}${feiticosPlay(c, k)}`;
TAB.habs = c => [['Origem', originText(c).filter(e => /CARACTER|:/.test(e.n))], ['Habilidades de especialização', c.habs], ['Talentos', c.talentos], ['Aptidões amaldiçoadas', [...c.aptidoes, ...((calcChar(c).aptAuto || []).filter(a => !c.aptidoes.some(b => b.n.toUpperCase() === a.n.toUpperCase())))]], ['Votos de restrição', c.votos.map(v => ({ n: v.nome + ' (' + v.peso + ')', t: v.desc }))]].filter(g => g[1].length).map(([g, L]) => `<h3>${g}</h3>${L.map(h => g === 'Origem' ? `<details class="rule" open><summary>${esc(tc(h.n))} <span class="src">${esc(h.c === 'hb_origem' ? 'Homebrew' : fonte(h))}</span></summary>${aspects(h.t)}</details>` : `<details class="rule"><summary>${esc(h.n)} ${fxOf(h) ? '<span class="fx-tag" title="Já aplicada nos valores">' + fi('ajustes', 'fi-sm') + '<span class="sr-only">Já aplicada nos valores</span></span>' : ''}<span class="src">${esc(h.src || '')}</span>${docBtn(c, h.n)}</summary><p>${esc(h.t)}</p></details>`).join('')}`).join('') || '<p class="muted">Nada registrado. Adicione no passo Habilidades.</p>';
/* texto copiado usa os valores com efeitos e o nome da origem homebrew */
const _copy = A['ch-copy']; A['ch-copy'] = () => { const c = curEnt(); if (c.origem !== 'homebrew') return _copy(); const o = ORIGENS.homebrew.n; ORIGENS.homebrew.n = origemNome(c); try { _copy(); } finally { ORIGENS.homebrew.n = o; } };

/* tabela de experiência (LR p.48) e teste de morte (LR p.313) */
const XP_TAB = [0, 1000, 3000, 6000, 10000, 15000, 21000, 28000, 36000, 45000, 55000, 66000, 78000, 91000, 105000, 120000, 136000, 153000, 171000, 190000];
A['fp-morte'] = () => { const c = curEnt(), r = c.rec, d = 1 + Math.floor(Math.random() * 20); let msg;
  if (d === 1) { r.df = Math.min(3, (r.df || 0) + 2); msg = 'duas falhas'; } else if (d <= 9) { r.df = Math.min(3, (r.df || 0) + 1); msg = 'uma falha'; } else if (d <= 19) { r.ds = Math.min(3, (r.ds || 0) + 1); msg = 'um sucesso'; } else { r.ds = Math.min(3, (r.ds || 0) + 2); msg = 'dois sucessos'; }
  logRoll('Teste de morte', `d20 = ${d}: ${msg}${r.ds >= 3 ? ' · estabilizado com 1 PV' : r.df >= 3 ? ' · o personagem morre' : ''}`, d, d >= 10 ? '' : 'fail'); if (r.ds >= 3) { r.pv = Math.max(r.pv, 1); r.ds = 0; } save(c); render(); };
const _rest4 = A.rest; A.rest = el => { const c = curEnt(); if (el.dataset.k === 'longo') { const r = c.rec, k = calcChar(c); r.exa = Math.max(0, (+r.exa || 0) - 1); r.ds = 0; r.df = 0; if (r.alma != null && r.alma < k.almaMax) r.alma = r.alma + Math.ceil((k.almaMax - r.alma) / 2); } _rest4(el); if (el.dataset.k === 'longo') toast('Descanso longo: PV, energia e dados de vida restaurados, 1 nível de exaustão a menos e metade da integridade perdida de volta. As condições continuam (LR p.311, p.324 e p.335).'); };

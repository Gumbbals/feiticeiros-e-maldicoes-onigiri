/* Santuário — tabelas fixas do Livro de Regras e das Mecânicas Extras (Projeto Onigiri) */
'use strict';
/* interruptores de módulo (kill switch): desligado localmente por erro repetido ou remotamente pelo dono do site */
function modOff(n) { try { return !!(JSON.parse(localStorage.getItem('fm:off') || '{}'))[n] || (window.FLAGS_REMOTE || {})[n] === false; } catch (e) { return false; } }
const X = (c, g, n, t, p) => ({ c, g, n: n.toUpperCase(), t, p, b: 'EXTRA' });
const DOC_LINKS = [
  ['Criação de Equipamentos e Itens 2.5.2', 'https://docs.google.com/document/d/1OR5ccCXlUpoupd9AqZNWcENUsXL-y99ZQqym-_AYx5Y/edit'],
  ['Mecânicas para Invocações 2.5.2', 'https://docs.google.com/document/d/1gbjEy1GM6--i7LQULCRYJt0h4nLDc2byq20jmevBECs/edit'],
  ['Adicionais para Invocações', 'https://docs.google.com/document/d/1zu5qzB1nRYbx1lKNpnhpdXogL-603GP8HpKmNMT2ixw/edit'],
  ['Origem de Maldição 2.5.2 (e Hospedeiro do Sukuna)', 'https://docs.google.com/document/d/1Iy_uokRQGGorJDxMKlzSHbERZ4CjKNYWILf989LxnSk/edit'],
  ['Estilos de Combate', 'https://drive.google.com/file/d/1RvSx6Aa66FGpxjcHpy7cGBfjTXToB3kM/view'],
  ['Expansão do Novo Estilo das Sombras', 'https://drive.google.com/file/d/1kGFtHVXjrR1uCICT6n24b236t0lmzhxH/view']
];
const OM = 'Origem de Maldição', AI = 'Adicionais para Invocações', NS = 'Novo Estilo das Sombras';
window.EXTRA_CAT = [
  /* Origem de Maldição: tipos */
  X('x_maldicao_tipo', 'TIPOS DE MALDIÇÃO', 'Comum: Afinidade Amaldiçoada', 'Recebe uma Aptidão Amaldiçoada à sua escolha no 1°, 5° e 9° nível, atendendo aos requisitos.', OM),
  X('x_maldicao_tipo', 'TIPOS DE MALDIÇÃO', 'Medo: Resquícios de Emoções', 'Reduz em 1 o pré-requisito de nível de um Grupo de Aptidões à sua escolha e recebe +1 nível de aptidão no grupo escolhido.', OM),
  X('x_maldicao_tipo', 'TIPOS DE MALDIÇÃO', 'Vingativo: Espírito Vingativo', 'Defina o foco da sua vingança. Lutando contra ele: Níveis de Dano iguais ao BT em ataques armados ou desarmados, CD + metade do BT e BT nas Jogadas de Ataque Amaldiçoado. Concluída a vingança, recebe metade desses benefícios permanentemente e o efeito não pode mais ser ativado.', OM),
  X('x_maldicao_tipo', 'TIPOS DE MALDIÇÃO', 'Vingativo Imaginário: Memórias Esquecidas', 'Ao morrer, revive no local de origem da sua lenda em uma semana ou após 6 Descansos Longos dos outros jogadores. A cada vez, perde PE permanente igual ao maior ganho de PE por nível que possuir. Ao chegar a 0, é exorcizado em definitivo.', OM),
  X('x_maldicao_tipo', 'TIPOS DE MALDIÇÃO', 'Enfermo: Epidemia sem Controle', 'Deve possuir uma Técnica ligada à enfermidade que representa. Redução de 2 PE no custo dos Feitiços. Criaturas com Condições atingidas pelos seus Feitiços viram Portadoras, mesmo passando na TR, até o seu exorcismo. Como Ação Livre, espalha o efeito do Feitiço para criaturas adjacentes às Portadoras (TR normal). Condições têm duração permanente contra civis.', OM),
  /* Origem de Maldição: aptidões exclusivas */
  ...[
    ['Composição Elemental', 'Escolha um tipo de dano elemental. Imunidade a ele, vulnerabilidade ao oposto, e seus ataques desarmados ou armados causam o dano escolhido.'],
    ['Absorção Elemental', 'Ao receber dano do seu elemento, use a reação para receber PV temporários iguais à metade do dano. [Pré-requisito: Nível 5, Composição Elemental]'],
    ['Armas Naturais', 'Arma natural de formato à escolha, 1d8 de um dos três tipos físicos, com Força ou Destreza. Conta como ataque desarmado. Se o dano desarmado já for igual ou maior, ele aumenta em 1 nível.'],
    ['Armas Naturais Aprimoradas', 'Dano 1d10; 1d12 no nível 5; 2d10 no nível 9; 2d12 no nível 13. Se o dano desarmado for igual ou maior, ele aumenta em 2 níveis. [Pré-requisito: Nível 5, Armas Naturais]'],
    ['Crescimento Corporal', 'Aumenta uma categoria de tamanho e recebe +1 de vida máxima por nível. No 10° nível pode ser obtida de novo, até Enorme, sem repetir o ganho de vida. [Pré-requisito: Nível 5]'],
    ['Olhos Adicionais', 'Metade do BT em Percepção, treinamento na perícia e Atenção +2.'],
    ['Revestimento', 'RD a Danos Físicos igual ao BT. [Pré-requisito: Nível 5, Constituição 16]'],
    ['Revestimento Evoluído', 'A RD a Danos Físicos passa a ser o modificador de Constituição. [Pré-requisito: Nível 10, Constituição 20]'],
    ['Revestimento Total', 'Em vez de RD, resistência a um tipo de Dano Físico à escolha, definitiva. [Pré-requisito: Nível 15, Revestimento Evoluído]'],
    ['Superioridade Física', 'Metade do BT em Atletismo ou Acrobacia; uma vez por rodada, 2 PE para vantagem em uma manobra. [Pré-requisito: Nível 9, Mestre em Atletismo]'],
    ['Alma Maldita', 'Dano na alma é reduzido à metade antes do teste de Integridade; anulado a partir do nível 15. Funciona 2 vezes por dia, 3 no nível 6, 4 no nível 12 e 5 no nível 18.'],
    ['Articulações Extensas', 'O alcance dos ataques corpo a corpo aumenta em 1,5 metros.'],
    ['Braços Extras', '+2 em Prestidigitação (e em Atletismo com duas mãos livres). Uma vez por cena, desce em um passo a ritualização de um feitiço. Par adicional de mãos.'],
    ['Capacidade de Voo', 'Uma vez por rodada, como ação livre, transforma o deslocamento de caminhada em deslocamento de voo.'],
    ['Capacidade de Nado', 'Uma vez por rodada, como ação livre, transforma o deslocamento de caminhada em deslocamento de nado.'],
    ['Devorador de Energia', 'Ao passar em um teste de resistência contra um Feitiço, recebe 1 ponto de energia temporário cumulativo.'],
    ['Instinto Sanguinário', 'Soma o BT na Iniciativa e, em cena de combate, na Atenção.'],
    ['Movimentos Erráticos', 'Deslocamento +3 metros e ignora terreno difícil terrestre.'],
    ['Presença Aterrorizante', 'Criaturas hostis, ao vê-lo pela primeira vez, fazem TR de Vontade contra sua CD Amaldiçoada: Aterrorizada por uma rodada na falha, Amedrontada no sucesso.'],
    ['Energia Tóxica', 'Quem lhe causa dano corpo a corpo perde vida igual ao seu modificador de Constituição.'],
    ['Desenvolvimento Físico', 'Um atributo físico aumenta em 2, ignorando o limite natural; +1 nos níveis 15 e 20. [Pré-requisito: Nível 4; não pode ter Desenvolvimento Mental]'],
    ['Desenvolvimento Mental', 'Um atributo mental aumenta em 2, ignorando o limite natural; +1 nos níveis 15 e 20. [Pré-requisito: Nível 4; não pode ter Desenvolvimento Físico]'],
    ['Guia Espiritual', 'Recebe um aliado (Livro de Regras p.348): Iniciante no nível 5, Veterano no 9 e Mestre no 13. [Pré-requisito: Nível 5]'],
  ].map(a => X('x_maldicao_apt', 'APTIDÕES DE ANATOMIA (MALDIÇÃO)', a[0], a[1], OM)),
  ...[
    ['Absorção Amaldiçoada', 'Ao matar uma criatura que use energia amaldiçoada, recupera PE igual à metade do BT (1 PE se for um Lacaio). [Pré-requisito: Treinamento em Feitiçaria]'],
    ['Estoque Ampliado', 'O máximo de energia amaldiçoada aumenta em um valor igual ao BT. [Pré-requisito: Nível 10, Mestre em Feitiçaria]'],
    ['Extração de Potencial', 'Treinamento em Feitiçaria (ou mestre, se já treinado) e um Feitiço adicional; mais um no 10° nível. [Pré-requisito: Nível 5]'],
  ].map(a => X('x_maldicao_apt', 'APTIDÕES DE CONTROLE E LEITURA (MALDIÇÃO)', a[0], a[1], OM)),
  ...[
    ['Regeneração Corporal', 'Ação Comum: para cada 2 PE gastos, cura 2d6 + modificador de Constituição ou Presença. +1d6 nos níveis 10, 15 e 20. Máximo de PE por rodada igual ao BT. Só cura a si mesmo.'],
    ['Regeneração de Membros', 'Ação Comum e 8 PE para regenerar um membro perdido ou ferida interna. [Pré-requisito: Nível 8, Regeneração Corporal]'],
    ['Fluxo Imparável', 'No começo do turno, cura com Regeneração Corporal como Ação Livre; se não o fizer, pode curar como reação ao perder vida. [Pré-requisito: Nível 12, Regeneração Corporal]'],
    ['Regeneração Ampliada', 'O dado de cura vira d8, soma o dobro do modificador e o máximo de PE por rodada vira o dobro do BT. [Pré-requisito: Nível 12, Regeneração Corporal]'],
    ['Regeneração Máxima', 'O dado de cura vira d10. [Pré-requisito: Nível 17, Regeneração Ampliada]'],
  ].map(a => X('x_maldicao_apt', 'APTIDÕES ESPECIAIS (MALDIÇÃO)', a[0], a[1], OM)),
  ...[
    ['Afinidade Superior', 'O requisito de nível de aptidões amaldiçoadas é reduzido em 1 e você recebe uma aptidão amaldiçoada à escolha. [Pré-requisito: Nível 5]'],
    ['Consciência Apurada da Alma', 'Percebe o traçado de almas e recebe treinamento em Integridade (mestre, se já treinado). [Pré-requisito: Nível 5]'],
    ['Energia Profunda', 'O máximo de energia amaldiçoada aumenta em um valor igual à quantidade de dedos consumidos.'],
    ['Resistência a Venenos', 'Vantagem contra a condição Envenenado e resistência a dano venenoso. [Pré-requisito: Nível 5]'],
  ].map(a => X('x_maldicao_apt', 'APTIDÕES DE HOSPEDEIRO DO SUKUNA', a[0], a[1], OM)),
  /* Características de invocação */
  ...[
    ['Inteligente', 'Fala e se comunica com clareza. As informações que recebe passam ao Invocador se ele estiver em até 18 m.'],
    ['Bem Treinada', 'Obedece comandos simples. Enquanto cumpre um comando fora de um combate seu, não conta como Invocação em campo.'],
    ['Invocação Rápida', 'Pode ser invocada durante a iniciativa.'],
    ['Polegares Opositores', 'Segura e usa itens que não sejam Escudos, Uniformes e Armas. Como Ação Complexa, usa o item em um personagem.'],
    ['Alado', 'Recebe deslocamento de voo.'], ['Nadador', 'Recebe deslocamento de nado.'],
    ['Imparável', 'Ignora terreno difícil terrestre e não pode ter o movimento reduzido.'],
    ['Montaria', 'Serve de montaria; montar é ação de movimento. Tamanho mínimo: Médio.'],
    ['Escalador', 'Ignora terreno difícil de escalada e não pode ter o movimento reduzido.'],
    ['Bola de Demolição', 'Trata estruturas e objetos como vulneráveis.'],
    ['Alcance Auxiliar', 'Ações de auxílio usam o alcance normal, sem a regra de redução.'],
    ['Forma de Arma', 'Ação Simples: vira uma arma à escolha (custo segue o grau). Você ataca com suas ações usando o tipo e o dado de dano da Ação Complexa da invocação. Ainda conta como Invocação em campo. [Pré-requisito: Invocador treinado na arma]'],
    ['Forma de Armadura', 'Vira uma armadura ou uniforme à escolha, seguindo o grau. A armadura recebe metade do dano que você recebe; em crítico, ambos recebem tudo. [Pré-requisito: Marionete]'],
    ['Encantada', 'Possui um encantamento. [Pré-requisito: Forma de Arma ou Forma de Armadura]'],
    ['Líder de Horda', 'Recebe uma característica de uma invocação da horda enquanto ela estiver na horda. [Pré-requisito: Inteligente]'],
    ['Pinça Potente', 'Se o oponente estiver contra a parede, a estrutura também sofre dano, Fragilizada.'],
    ['Amorfo', 'Em um descanso, troca de lugar os valores dos Atributos Físicos e muda a aparência.'],
    ['Qualidade', 'Em Ação Complexa com acerto ou TR, pode consumir +1 Ação Complexa para vantagem no acerto ou desvantagem na TR do alvo.'],
    ['Laceração Constante', 'Enquanto agarra uma criatura, a cura dela é reduzida em Grau × 5 (mínimo 1). Não acumula com outra redução de cura.'],
    ['Presença Irritante', 'Um aliado adjacente à escolha recebe vantagem em ataques contra ele e desvantagem em TRs dele; a Invocação sofre o inverso.'],
    ['Bioluminescência', 'Reduz a escuridão em 9 m ao redor em um grau.'],
    ['Autotomia', 'Uma vez por cena, abandona a parte agarrada e encerra o Agarramento. O membro volta em um Descanso Longo.'],
    ['Sentido às Cegas', 'Ignora escuridão parcial e total; recebe um tipo de percepção especial (Livro de Regras p.296).'],
    ['Perceber o Traçado da Alma', 'Vê, entende, cura e causa dano na alma. [Pré-requisito: o invocador também ser capaz]'],
    ['Mudança de Tamanho', 'Tamanho alterado conforme o Livro de Regras p.273.'],
    ['Corrida Perfurante', 'A cada 6 m em linha reta, +1d6 de dano no ataque, limitado ao modificador do atributo de dano.'],
    ['Estilo de Combate', 'Usa outro Atributo para Jogadas de Ataque, CD e Defesa.'],
    ['Resiliência Alternativa', 'Troca o atributo que define os pontos de vida.'],
    ['Resistência', 'Resistência a um tipo de dano. [Pré-requisito: Feitiço Passivo que garanta a mesma resistência]'],
    ['TR Treinada', 'Torna-se treinada em um TR.'], ['TR Mestre', 'Torna-se mestre em um TR em que é treinada.'],
  ].map(a => X('x_inv_carac', 'CARACTERÍSTICAS INTRÍNSECAS', a[0], a[1], AI)),
  ...[
    ['Acerto (Especificar)', '+1 em Jogada de Ataque; +2, +3, +4 e +5 no Grau Especial.', [1, 2, 3, 4, 5]],
    ['Defesa', '+1 em Defesa; +2, +3, +4 e +5 no Grau Especial.', [1, 2, 3, 4, 5]],
    ['TR (Especificar)', '+1 em um TR; +2, +3, +4 e +5 no Grau Especial.', [1, 2, 3, 4, 5]],
    ['Perícia (Especificar)', '+2 em uma Perícia; +4, +6, +8 e +10 no Grau Especial.', [2, 4, 6, 8, 10]],
    ['Arsenal', 'Armazena 2 itens; 4, 6, 8 e 10 no Grau Especial.', [2, 4, 6, 8, 10]],
    ['Vida Extra', '+5 de PV máximo; +10, +15, +20 e +30 no Grau Especial.', [5, 10, 15, 20, 30]],
    ['RD (Especificar)', '+2 em RD; +4, +6, +8 e +12 no Grau Especial.', [2, 4, 6, 8, 12]],
    ['Dano Durante o Ataque', '1d4 de dano durante o ataque; 1d6, 1d8, 1d10 e 1d12 no Grau Especial.', ['1d4', '1d6', '1d8', '1d10', '1d12']],
    ['Aumento de Cura', '+2 de cura; +4, +6, +8 e +10 no Grau Especial.', [2, 4, 6, 8, 10]],
    ['Aumento de Nível de Dano', '+1 nível de dano; +2, +3, +4 e +5 no Grau Especial.', [1, 2, 3, 4, 5]],
  ].map(a => Object.assign(X('x_inv_carac', 'CARACTERÍSTICAS QUE MODIFICAM VALORES', a[0], a[1], AI), { scale: a[2] })),
  ...[
    ['Aura: Acerto (Especificar)', 'Criaturas a 4,5 m recebem +1 em Jogada de Ataque; +2 no Primeiro Grau e +3 no Grau Especial. Só a partir do 2° Grau.'],
    ['Aura: Defesa', 'Criaturas a 4,5 m recebem +1 em Defesa; +2 e +3. Só a partir do 2° Grau.'],
    ['Aura: TR (Especificar)', 'Criaturas a 4,5 m recebem +1 em um TR; +2 e +3. Só a partir do 2° Grau.'],
    ['Aura: Perícia (Especificar)', 'Criaturas a 4,5 m recebem +2 em uma Perícia; +4 e +6. Só a partir do 2° Grau.'],
    ['Aura: RD (Especificar)', 'Criaturas a 4,5 m recebem +2 em RD; +4 e +6. Só a partir do 2° Grau.'],
    ['Aura: Dano Durante o Ataque', 'Criaturas a 4,5 m recebem 1d4 de dano durante o ataque; 1d6 e 1d8. Só a partir do 2° Grau.'],
  ].map(a => X('x_inv_carac', 'CARACTERÍSTICAS DE AURA', a[0], a[1], AI)),
  /* Novo Estilo das Sombras: efeitos do Domínio Simples */
  ...[
    ['Aumento de Defesa', 'Defesa + metade do BT enquanto o Domínio Simples estiver ativo. Colocado de novo, vale também para aliados dentro dele.'],
    ['Aumento de TR (Especificar)', 'TR + metade do BT. Colocado de novo, vale também para aliados.'],
    ['Bônus de Acerto (Especificar)', 'Metade do BT em jogadas de ataque. Pode ser colocado mais vezes, aumentando o bônus.'],
    ['Bônus de Margem Crítica', '−1 na margem crítica no nível 5 e −2 no nível 13. Colocado de novo, vale para aliados.'],
    ['Dano Adicional', 'Ataques com +2 níveis de dano (Durante Ataque). Acumula +2 a cada vez.'],
    ['Alcance Adicional', 'Alcance das Jogadas de Ataque +3 metros.'],
    ['Aumento de Perícia (Especificar)', 'Perícia + metade do BT. Colocado de novo, vale para aliados.'],
    ['Deslocamento Adicional', 'Deslocamento +4,5 metros. Colocado de novo, vale para aliados.'],
    ['Ataque com Gatilho', 'Um ataque por rodada como Ação Livre ao atender um gatilho, como um inimigo cruzar a borda. Acumula a quantidade de ataques.'],
    ['Bônus de CD', 'Metade do BT enquanto o Domínio Simples estiver ativo. Pode ser colocado mais vezes.'],
    ['Efeito Especial', 'Efeito único, desenvolvido pelo Jogador e aprovado pelo Narrador. Não cria shikigami nem consumíveis, não concede Transformação e não usa Feitiços Golpeadores.'],
    ['Contra-Ataque (Barreira)', 'BAR 1 e 2: ataque corpo a corpo contra o ataque da criatura reduz o dano à metade. BAR 3 e 4: anula. BAR 5: anula e rebate uma vez por rodada. Remove a Reação enquanto o Domínio Simples durar.'],
  ].map(a => X('x_sombra', 'TÉCNICAS DE ESTILO', a[0], a[1], NS)),
];

/* ---------- Origens e Especializações (Livro de Regras) ---------- */
const ORIGENS = {
  inato: { n: 'Inato', cat: 'INATO', p: 27, bonus: 'p21', res: 'Aumenta um atributo em 2 e outro em 1. Talento Natural e Marca Registrada.' },
  herdado: { n: 'Herdado', cat: 'HERDADO', p: 28, bonus: 'livre', res: 'Bônus, treinamentos e herança conforme o clã escolhido.', clas: ['Clã Gojo', 'Clã Inumaki', 'Clã Kamo', 'Clã Zenin'] },
  derivado: { n: 'Derivado', cat: 'DERIVADO', p: 32, bonus: 'p21', res: 'Aumenta um atributo em 2 e outro em 1. Energia Antinatural e Desenvolvimento Inesperado.' },
  restringido: { n: 'Restringido', cat: 'RESTRINGIDO', p: 33, bonus: 'restr', res: 'Força, Destreza e Constituição +1 e mais 2 pontos em atributos físicos. Deslocamento +3 m. Só a especialização Restringido.' },
  feto: { n: 'Feto Amaldiçoado Híbrido', cat: 'FETO AMALDIÇOADO HÍBRIDO', p: 34, bonus: 'p21', res: 'Aumenta um atributo em 2 e outro em 1. Herança Maldita, Físico Amaldiçoado e Vigor Maldito.' },
  semtecnica: { n: 'Sem Técnica', cat: 'SEM TÉCNICA', p: 37, bonus: 'p4', res: '4 pontos de atributo (máximo 3 no mesmo). Estudos Dedicados e Empenho Implacável. Sem Feitiços.' },
  maldicao: { n: 'Maldição', extra: true, p: OM, bonus: 'p4', res: '4 pontos de atributo (máximo 3 no mesmo). Tipo de Maldição, PE extra igual à metade do nível, Aptidão Anatômica e Restrição Amaldiçoada.', tipos: ['Comum', 'Medo', 'Vingativo', 'Vingativo Imaginário', 'Enfermo'] },
};
const SPECS = {
  lutador: { n: 'Lutador', cat: 'lutador', p: 49, pv1: 12, die: 10, fix: 6, pe: 4, keys: ['FOR', 'DES'], multi: 'Força ou Destreza 16' },
  combate: { n: 'Especialista em Combate', cat: 'combate', p: 63, pv1: 12, die: 10, fix: 6, pe: 4, keys: ['FOR', 'DES', 'SAB'], multi: 'Força ou Destreza 16' },
  tecnica: { n: 'Especialista em Técnica', cat: 'tecnica_esp', p: 78, pv1: 10, die: 8, fix: 5, pe: 6, peMod: true, keys: ['INT', 'SAB'], multi: 'Inteligência ou Sabedoria 16' },
  controlador: { n: 'Controlador', cat: 'controlador', p: 90, pv1: 10, die: 8, fix: 5, pe: 5, peMod: true, keys: ['PRE', 'SAB'], multi: 'Presença ou Sabedoria 16' },
  suporte: { n: 'Suporte', cat: 'suporte', p: 102, pv1: 10, die: 8, fix: 5, pe: 5, peMod: true, keys: ['PRE', 'SAB'], multi: 'Presença ou Sabedoria 16' },
  restringido: { n: 'Restringido', cat: 'restringido', p: 114, pv1: 16, die: 12, fix: 7, pe: 4, stamina: true, keys: ['FOR', 'DES', 'CON', 'INT', 'SAB', 'PRE'], multi: 'Não faz Multiclasse' },
};
const PERICIAS = [['Acrobacia', 'DES'], ['Atletismo', 'FOR'], ['Direção', 'SAB'], ['Enganação', 'PRE'], ['Feitiçaria', 'INT'], ['Furtividade', 'DES'], ['História', 'INT'], ['Intimidação', 'PRE'], ['Intuição', 'SAB'], ['Investigação', 'INT'], ['Medicina', 'SAB'], ['Ocultismo', 'SAB'], ['Ofício', 'INT'], ['Percepção', 'SAB'], ['Performance', 'PRE'], ['Persuasão', 'PRE'], ['Prestidigitação', 'DES'], ['Sobrevivência', 'SAB'], ['Tecnologia', 'INT'], ['Teologia', 'INT']];
const TRS = [['Astúcia', 'INT'], ['Fortitude', 'CON'], ['Integridade', 'CON'], ['Reflexos', 'DES'], ['Vontade', 'SAB']];
const COMPRA = { 8: -2, 9: -1, 10: 0, 11: 2, 12: 3, 13: 4, 14: 5, 15: 7 };
const CONDS = ['Abalado', 'Agarrado', 'Amedrontado', 'Aterrorizado', 'Atordoado', 'Caído', 'Cego', 'Condenado', 'Confuso', 'Desorientado', 'Desprevenido', 'Enfeitiçado', 'Engasgando', 'Enjoado', 'Enredado', 'Envenenado', 'Exposto', 'Fragilizado', 'Imóvel', 'Inconsciente', 'Lento', 'Paralisado', 'Sangramento', 'Surdo'];
const GRAUS = ['4° Grau', '3° Grau', '2° Grau', '1° Grau', 'Grau Especial'];
const TAM = { 'Minúsculo': [9, '1,5 m', '−5/+5'], 'Pequeno': [9, '1,5 m', '−2/+2'], 'Médio': [9, '1,5 m', '0/0'], 'Grande': [12, '3 m', '+2/−2'], 'Enorme': [13.5, '4,5 m', '+5/−5'], 'Colossal': [18, '9 m', '+10/−10'] };
const PATAMAR = { lacaio: ['Lacaio', 'Muito Fácil', 1, 20], capanga: ['Capanga', 'Fácil', 1, 24], comum: ['Comum', 'Média', 2, 26], desafio: ['Desafio', 'Difícil', 4, 30], calamidade: ['Calamidade', 'Experiente', 6, 32] };
const DANO_AMB = ['1d4', '1d6+1', '1d8+2', '1d10+4', '1d12+4', '1d12+1d4+6', '1d12+1d6+6', '1d12+1d8+8', '1d12+1d10+8', '2d12+10', '2d12+1d4+10', '2d12+1d6+12', '2d12+1d8+12', '2d12+1d10+14', '3d12+14', '3d12+1d4+16', '3d12+1d6+16', '3d12+1d8+18', '3d12+1d10+18', '4d12+20'];
const AMBIENTES = {
  'Furacão': 'Olho de 4,5 m (só por Teleporte; Acrobacia CD 35 no início do turno ou sofre Arremessar), Corpo de 9 m e Extremidade de 18 m. Sem voo fora do olho. Ações: Arremessar (puxa, colide e joga a 18 m, com dano de queda) e Avançar (4,5 m em direção definida por 1d4).',
  'Tempestade': 'Afeta todo o mapa descoberto. Ações: Engrossar Chuva (camuflagem total a 3 m ou mais, parcial se adjacente; uma vez por cena), Granizo (dano de impacto por ND) e Queda de Raios (todos rolam 1d6, o menor recebe dano chocante por ND; a cada 2 rodadas). Dispersa com feitiço em área de Nível 5 ou superior, ou Destrutivo, acima de 100 m.',
  'Incêndio': 'Entrar ou iniciar o turno nas chamas causa dano queimante por ND, +2d10 por cômodo ou 13,5 m de chamas. Ações: Se Espalhar (4,5 m ou um cômodo) e Produção de Fumaça (ambiente fechado: Fortitude CD 25, +2 por uso, ou Engasgando e Cego e dano por ND).',
  'Base Inimiga': 'Câmeras com cone de 4,5 m e ponto cego abaixo, giram a cada rodada. Ações: Lockdown (portas com PV 50 × BT do dono), Tranca Individual (Tecnologia CD 25, 3 sucessos; porta com Defesa 10 e 50 PV), Chamar Reforços (até 5, ND 3 abaixo do líder) e Acionar Torretas (alvos iguais ao BT do dono, acerto +15, dano perfurante por ND).',
  'Domínio Inato': 'Maldições de 2° Grau ou acima. Todos com energia ficam marcados. A técnica ignora RD igual ao dobro do grau e resistências. +1 nível nas aptidões que já possua. Áreas +6 m e +1 de acerto por grau. 25 PV temporários por grau no início do combate e RD igual ao dobro do grau. Uma Expansão de Domínio o subjuga.',
  'Combate Aéreo': 'Subir custa o dobro do deslocamento, descer metade. Quem voa e recebe dano cai 4,5 m. Derrubado, cai no fim do turno (1d6 a cada 3 m, 30 m por turno). Levantar voo provoca ataques de oportunidade e dano impede.',
  'Combate Submerso': 'Sem treino em Atletismo: CD 25 todo turno para subir 3 m ou afunda 3 m. Treinado: nado igual à metade do deslocamento. Mestre: nado igual ao deslocamento. Fôlego: 1 + mod. de Constituição rodadas, depois Portas da Morte. Corpo a corpo −3, Força pela metade, desvantagem em Percepção, Chocante ignora RD e ganha +6 m de área.',
  'Combate Titânico': 'Titã com 20 m ou mais: PV dobrado e dividido entre os membros (normalmente 5), cabeça com o PV inteiro; só morre pela cabeça. −5 para atingir membros mais altos. Ataques do Titã viram TR de Reflexos contra a rolagem dele: sucesso anula, falha recebe o dano crítico.',
};
/* Forja */
const FORJA = {
  arma: { 1: ['1d12', 1], 2: ['2d10', 2], 3: ['2d12', 3], 4: ['3d10', 4] },
  props: [['Ampla', -1], ['Aparar', -1], ['Apunhaladora', -1], ['Fineza', 0], ['Duas Mãos', 1], ['Dupla', -2], ['Energética', -1], ['Estendida', -1], ['Especial', 0], ['Versátil', -1], ['Leve', 0], ['Marcial', -1], ['Modular', -1], ['Oscilante', -1], ['Complexa', 1]],
  pesada: [['', 0, 'Sem Pesada'], ['12-14', 1, 'Pesada [12 a 14]'], ['16-20', 2, 'Pesada [16 a 20]']],
  recarga: [['', 0, 'Sem Recarga'], ['13+', 1, 'Recarga [13 ou mais]'], ['12-', 2, 'Recarga [12 ou menos]'], ['7-', 3, 'Recarga [7 ou menos]'], ['1', 3, 'Recarga [1]']],
  alcA: [['9/18', '18/21', '21/27', '27/36', '36/48'], ['18/21', '21/27', '27/36', '36/48', '—'], ['21/27', '27/36', '36/48', '—', '—'], ['27/36', '36/48', '—', '—', '—']],
  alcB: [['18/30', '30/60', '60/90', '90/120', '120/240'], ['30/60', '60/90', '90/120', '120/240', '—'], ['60/90', '90/120', '120/240', '—', '—'], ['90/120', '120/240', '—', '—', '—']],
  armadura: { 1: [2, 0], 2: [4, -2], 3: [6, -4], 4: [8, -6] }, escudo: { 1: [2, -1], 2: [4, -2], 3: [6, -4], 4: [8, -6] },
  item: [['Acerto (Especificar)', '+1', '+2', '+3', '+4'], ['CD (Especificar)', '+1', '+2', '+3', '+4'], ['Perícia (Especificar)', '+1', '+2', '+3', '+4'], ['Dano', '+2', '+4', '+6', '+8'], ['Alcance', '6 m', '9 m', '12 m', '15 m'], ['PE (Energia ou Estamina)', '+3', '+6', '+10', '+15'], ['PV Máximo', '+5', '+10', '+20', '+25'], ['Tipo de Percepção', '—', '1 tipo', '1 tipo', '1 tipo'], ['Curar Condição', 'Fraca', 'Fraca e Média', 'Fraca, Média e Forte', 'Fraca, Média e Forte'], ['Deslocamento', '1,5 m', '3 m', '4,5 m', '6 m'], ['Atributo', '—', '—', '+2', '+2'], ['Treinamento (Perícia)', '—', '1', '2', '4'], ['Mestre (Perícia)', '—', '—', '1', '2'], ['Área', '1,5 m', '3 m', '4,5 m', '6 m'], ['TR (Especificar)', '+1', '+2', '+3', '+4'], ['Ofício (Especificar)', '+2', '+2', '+3', '+4'], ['Brinco Comunicador', '30 m', '60 m', '90 m', '120 m'], ['Reduzir Exaustão', '—', '1', '2', '3']],
  itemRegra: [['Alcance se arremessável', '6 m', '9 m', '12 m', '18 m'], ['Área se afetar área', '4,5 m', '6 m', '9 m', '12 m'], ['Condição', '3 dados, Fraca ou Média, 1 rodada, nunca no sucesso', '3 dados, Fraca ou Média, 2 rodadas, nunca no sucesso', '8 dados, até Forte, 3 rodadas, pode no sucesso', '18 dados, até Forte, 3 rodadas, pode no sucesso'], ['Cura ou PV temporário', '4 dados de cura do Descanso Longo ou +10', '8 dados ou +20', '12 dados ou +40', 'Maximiza'], ['Totem ou selo', '10 PV, Defesa 10, área 4,5 m', '20 PV, Defesa 15, área 6 m', '30 PV, Defesa 20, área 7,5 m', '40 PV, Defesa 25, área 9 m']],
};

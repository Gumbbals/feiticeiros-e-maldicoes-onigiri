# DESIGN.md: sistema de design "Selo de Contenção"

Este é o sistema visual único do Feiticeiros&MaldiçõesOnigiri. Toda tela usa estes tokens: Início, Feiticeiros, ficha (passos e jogo), Grimório, Forjas, Campanha, Mesa, mapa, Compêndio e Saúde.
Os valores vivem em `ds.css`, como variáveis `--ds-*`. Esse arquivo carrega antes de todos os outros CSS. **Nas telas use sempre o nome do token, nunca o valor cru.**

Para comparar as direções propostas, veja as pranchas em `analise2/visual/direcoes/` (`prancha_a_selo.png`, `prancha_b_nanquim.png`, `prancha_c_dominio.png` e os recortes `_ficha` e `_mapa`).

---

## 1. Direção e por que esta

**Conceito.** O site funciona como um talismã de contenção:
- papel acinzentado de ofuda;
- tinta nanquim;
- o grená que a comunidade já associa ao Onigiri;
- um único vermelhão de carimbo (hanko), guardado para o que é definitivo: crítico, "Ficha concluída" e dano letal.

O elemento memorável é a **faixa-talismã**: uma tarja vertical em grená com o kanji da seção escrito de cima para baixo, à esquerda dos blocos da ficha e das seções. Todo o resto fica quieto e denso, como uma boa ficha de jogo.

**Por que A, e não B (Grimório de Nanquim) nem C (Domínio Expandido).** Crítica feita sobre as pranchas:

1. **O trabalho principal do site é jogar rápido**, muitas vezes no celular e no meio do combate. A dupla Big Shoulders (estreita) e Source Sans 3 (algarismos tabulares) põe PV, PE, Defesa e bônus grandes numa coluna de 390 px.
   - B usa serifa no corpo e números em Gloock, que tem um peso só. Na faixa de combate da prancha, os números de B ficaram menos firmes, e os botões em versalete perdem força como alvo de toque.
2. **Continuidade.** O grená e o sangue já são a cara do Onigiri. Com A, o rework fica reconhecível.
   - C troca a identidade por um violeta-neon sobre índigo, que hoje é um visual genérico, e torna o tema claro secundário (a impressão em PDF sofreria).
3. **Uma linguagem para tudo, inclusive o mapa.** Em A, o mapa usa a mesma paleta numa "superfície de mesa" escura (nanquim-ameixa), com os mesmos botões, raios e fontes. Isso resolve U-02 e U-03 sem um terceiro tema.
   - C também unifica, mas "puxa" o site inteiro para o visual do mapa.
4. **Custo.** As fontes somam 71 KB em woff2 (subconjunto latino, servidas do próprio site) e o sistema usa duas sombras. C depende de brilhos coloridos, que pesam no mapa.

**Riscos aceitos e como tratar cada um:**
- A faixa-talismã ocupa cerca de 28 px de largura. No celular abaixo de 560 px, ela vira uma tarja horizontal de 6 px no topo do bloco, com o kanji pequeno à esquerda do título.
- A fonte Mincho para kanji varia conforme o aparelho. O kanji é **só decoração** (`aria-hidden="true"`), e o significado está sempre no texto em português ao lado.

**O que fica proibido** (evita o "visual de modelo pronto"):
- gradientes decorativos;
- vidro fosco;
- rótulos em CAIXA-ALTA espaçada acima de cada título;
- três cartões iguais lado a lado só para enfeitar;
- emoji como ícone;
- texto em degradê;
- "→" no fim de botões;
- Chilanka ou qualquer fonte manuscrita no corpo do texto.

---

## 2. Cor

O contraste foi conferido por cálculo (WCAG 2.1) contra `bg` e `sup`. Os valores ficam em `ds.css`, e as pranchas mostram o contraste de cada par.

| Token | Papel | Livro (claro) | Domínio (escuro) |
|---|---|---|---|
| `--ds-bg` | Fundo da página | `#ECEAE8` | `#151013` |
| `--ds-sup` | Superfície: cartão, painel, campo, diálogo | `#F7F6F5` | `#211A1E` |
| `--ds-poco` | Poço: trilho de barra, célula de atributo, campo desativado | `#DFDCDA` | `#0E0A0C` |
| `--ds-borda` | Borda de **controle** (campo, botão secundário, chip): ≥3:1 | `#877C7F` (3,4:1) | `#806F76` (4,0:1) |
| `--ds-linha` | Divisória que não identifica controle | `#D3CDCB` | `#33292D` |
| `--ds-tx` | Texto principal | `#1B1416` (15,1:1) | `#F2EAE8` (15,9:1) |
| `--ds-tx2` | Texto secundário, legenda, rótulo | `#5A4F52` (6,5:1) | `#C4B6B3` (9,6:1) |
| `--ds-pri` | Fundo do botão primário, aba ativa, chip ligado | `#7A1528` | `#B02A42` |
| `--ds-pri-hover` | Passar o mouse no primário | `#63101F` | `#C2344F` |
| `--ds-pri-tx` | Texto sobre `--ds-pri` | `#FFFFFF` (10,7:1) | `#FFFFFF` (6,4:1) |
| `--ds-pri-txt` | Ação como **texto**: link, botão secundário, ícone ativo | `#7A1528` (8,9:1) | `#F07A8C` (6,4:1) |
| `--ds-acento` | Vermelhão do selo: crítico, "Ficha concluída", dano letal. **Só isso.** | `#B8321E` (5,0:1) | `#F06A4F` (5,6:1) |
| `--ds-pv` | Pontos de Vida, dano, erro | `#B3263A` | `#F2697B` |
| `--ds-pe` | Energia Amaldiçoada (PE) | `#245E9E` | `#7DB2EE` |
| `--ds-alma` | Integridade da Alma | `#6E3B9A` | `#C59BE8` |
| `--ds-est` | Estamina, valores temporários | `#7A4F00` | `#E8B04B` |
| `--ds-cura` | Cura, sucesso | `#2B7247` | `#6CC896` |
| `--ds-aviso` | Texto de aviso | `#7A4F00` | `#E8B04B` |
| `--ds-aviso-fundo`, `--ds-erro-fundo`, `--ds-ok-fundo` | Fundo de mensagem em linha | `#F6E7C8` / `#F7DEE1` / `#DCEEE2` | `#3A2A10` / `#3B1219` / `#123222` |
| `--ds-foco` | Anel de foco | `#7A1528` | `#F5A3AF` |
| `--ds-g0…g4` | Graus: 4º, 3º, 2º, 1º e Especial | `#5E5759 #2F6B4C #245E9E #7A1528 #7E5B12` | `#B3AAAC #6CC896 #7DB2EE #F2697B #E3BC62` |
| `--ds-marca`, `--ds-marca-tx`, `--ds-marca-tx2`, `--ds-marca-borda` | Barra do topo e barra de baixo (iguais nos dois temas) | `#4F000C` `#F6E3DF` `#E9B7AE` `#9F5141` | igual |

**Superfície de mesa (mapa, Mesa ao vivo, projetar).** É sempre escura, nos dois temas.

| Token | Valor | Uso |
|---|---|---|
| `--ds-mesa-bg` | `#17121A` | Fundo do mapa |
| `--ds-mesa-sup` / `--ds-mesa-sup2` | `#231C26` / `#2E2532` | Painéis, barra de ferramentas, dock; botão em repouso |
| `--ds-mesa-borda` | `#807086` | Borda de controle (4,0:1) |
| `--ds-mesa-linha` | `#3E3443` | Divisórias |
| `--ds-mesa-tx` / `--ds-mesa-tx2` | `#EFE8EC` / `#BDB1B9` | Texto (15,3:1 e 8,9:1) |
| `--ds-mesa-grade` | `rgba(255,255,255,.08)` | Grade |
| `--ds-mesa-pri` / `--ds-mesa-pri-txt` / `--ds-mesa-foco` | `#B02A42` / `#F07A8C` / `#F5A3AF` | Ferramenta ativa, links, foco |

**Regras de uso**
- Uma cor por papel. O grená nunca indica dano: dano é sempre `--ds-pv`.
- O `--ds-acento` aparece no máximo uma vez por tela.
- Cor nunca é a única pista. Condições têm nome; PV e PE têm ícone e rótulo; o crítico tem o texto "Crítico".
- No Domínio, o grená **como texto** usa `--ds-pri-txt`, e **como fundo** usa `--ds-pri` com texto branco. Por isso existem dois tokens.
- Os temas antigos ficam proibidos como padrão: o roxo da planilha (`.fp`, `.cp`) e a ardósia do mapa (`--guia-*`). Na rodada B eles passam a apontar para estes tokens. O roxo pode sobreviver só como "Visual clássico", uma opção do usuário.

---

## 3. Tipografia

| Papel | Família | Pesos | Onde |
|---|---|---|---|
| Display e números | **Big Shoulders** (`--ds-f-disp`, `--ds-f-num`) | 700 (400 só em números grandes secundários) | h1–h3, abas, números de PV/PE/Defesa/bônus, nome na ficha |
| Texto e interface | **Source Sans 3** (`--ds-f-texto`) | 400, 600, 700 (variável); itálico 400–600 | Corpo, rótulos, campos, botões, tabelas, toasts |
| Kanji decorativo | Mincho do sistema (`--ds-f-jp`) | sistema | Faixa-talismã, marca d'água, selo; sempre `aria-hidden` |

- Os arquivos ficam em `fonts/` (woff2, subconjunto latino com acentos do português, licença OFL em `fonts/*-OFL.txt`) e são declarados no `ds.css` com `font-display:swap`.
- **Não usar o Google Fonts.** O `<link>` atual sai na rodada B, quando as telas passarem a usar `--ds-f-*`.
- Os fallbacks (Bahnschrift, Arial Narrow, Segoe UI, system-ui) mantêm a largura parecida enquanto a fonte carrega.

**Escala** (razão de cerca de 1,2; corpo de 16 px):

| Token | Tamanho | Linha | Uso |
|---|---|---|---|
| `--ds-t-8` | 44–72 px (clamp) | 0,95 | Capa do Portão |
| `--ds-t-7` | 36 px | 1,0 | h1 de tela, nome do personagem |
| `--ds-t-6` | 28 px | 1,0 | h2, números grandes (PV 38/52, Defesa) |
| `--ds-t-5` | 22 px | 1,1 | h3, título de bloco, número médio (bônus) |
| `--ds-t-4` | 18 px | 1,45 | Texto de destaque |
| `--ds-t-3` | 16 px | 1,55 | Corpo, campo, botão (**mínimo para campo no celular**) |
| `--ds-t-2` | 14 px | 1,4 | Legenda, rótulo de campo, página do livro |
| `--ds-t-1` | 12 px | 1,35 | Mínimo absoluto (nota de página). Nada abaixo disso |

**Regras**
- Títulos em caixa normal, como numa frase: "Pontos de Vida", não "PONTOS DE VIDA". O h1 em caixa-alta do site atual sai.
- Números com `font-variant-numeric: tabular-nums` em listas e colunas.
- Linhas de texto corrido com no máximo `--ds-medida` (68ch).
- Ênfase com 600 ou 700, nunca com cor sozinha.

---

## 4. Espaçamento, largura e grade

- **Escala base 4:** `--ds-esp-1` (4) · `-2` (8) · `-3` (12) · `-4` (16) · `-5` (20) · `-6` (24) · `-8` (32) · `-10` (40) · `-12` (48) · `-16` (64).
- Entre campos: 12. Entre blocos: 16 a 24. Entre seções: 40 a 48. Respiro interno de cartão: 12 a 16.
- **Largura:** `--ds-largura` de 1180 px para todas as telas, inclusive a Forja de Feitiços e a de Domínio (U-19). Para texto corrido (Compêndio, regras), `--ds-largura-texto` de 860 px. Margem lateral: `--ds-gutter`.
- A barra do topo e a página usam a mesma largura e o mesmo alinhamento à esquerda (U-20).
- O conteúdo fica alinhado à esquerda. Só o estado vazio e o selo de conclusão são centralizados.

## 5. Forma e profundidade

| Token | Valor | Uso |
|---|---|---|
| `--ds-r-campo` | 3 px | Campos, botões, células |
| `--ds-r-cartao` | 6 px | Cartões, blocos da ficha, toasts, painéis do mapa |
| `--ds-r-painel` | 10 px | Diálogos, folhas inferiores, gaveta |
| `--ds-r-pilula` | 999 px | Só chips de condição e o seletor de abas irmãs |
| `--ds-b-1` / `-2` / `-forte` | 1 / 1,5 / 3 px | Divisória / controle / aba ativa e faixa |
| `--ds-sombra-1` | papel prensado | Cartão em destaque, faixa de combate, barras flutuantes do mapa |
| `--ds-sombra-2` | elevado | Popover, bandeja do d20, menu |
| `--ds-sombra-dialogo` | modal | Diálogo e folha |

A hierarquia aparece no raio: quanto maior o objeto, maior o raio. Nunca o mesmo raio em tudo. A maioria dos blocos fica sem sombra; a separação vem da borda e da superfície.

---

## 6. Componentes

Todos os componentes interativos têm no mínimo `--ds-alvo` (44 px) no celular e 36 px nos botões `sm` do computador. Nenhum alvo fica abaixo de 24 px (WCAG 2.5.8).

**Botões**

| Variante | Visual | Quando |
|---|---|---|
| Primário | Fundo `--ds-pri`, texto `--ds-pri-tx`, 600, raio de campo | Uma ação principal por área: "Rolar", "Concluir ficha", "Salvar" |
| Secundário | Fundo transparente, borda `--ds-borda`, texto `--ds-pri-txt` | Ações de apoio: "Editar", "Subir de nível" |
| Quieto | Sem borda, texto `--ds-tx` | Menus, "Mais ações", fechar |
| Perigo | Fundo `--ds-pv`; texto `--ds-pri-tx` no claro e `--ds-bg` no escuro | "Dano", "Excluir" (este sempre com confirmação que diz o que some) |

- **Estados:** passar o mouse (`--ds-pri-hover`, ou o fundo com 8% da cor do texto); foco (anel de 3 px de `--ds-foco` com 2 px de folga); pressionado (desce 1 px); desativado (opacidade de .45, `cursor:not-allowed`, e o motivo em texto ao lado ou em `aria-describedby`); carregando (rótulo "Salvando…" e `aria-busy`).
- **Rótulo:** verbo e objeto ("Aplicar dano", "Concluir ficha"). Nada de "OK", "Enviar" ou "→".

**Campo** (`input`, `select`, `textarea`)
- Fundo `--ds-sup`, borda de 1,5 px `--ds-borda`, raio de campo, altura de 44 px e 16 px de texto.
- Rótulo acima, em `--ds-t-2` 600 `--ds-tx2`. A dica fica abaixo.
- Erro: borda `--ds-pv`, e a mensagem abaixo, com `aria-describedby`, diz o que fazer ("Falta um valor: distribua 15, 14, 13, 12, 10 e 8 (p.18)").

**Abas**
- Texto em `--ds-f-disp` 700, `--ds-tx2`. A aba ativa fica em `--ds-tx`, com sublinhado de 3 px `--ds-pri`.
- `role=tablist`, setas do teclado e `aria-selected`.
- **Abas irmãs entre páginas** (Campanhas · Mesa de combate · Mapas) usam o seletor em pílula (`.mc-seg`): a mesma moldura e o mesmo tema nas três (U-03).

**Chip de condição**
- Pílula com borda `--ds-borda` e texto `--ds-tx`. Ligado: fundo `--ds-pri`.
- O "×" de remover é um botão com `aria-label="Remover Abalado"`.
- No celular, a linha inteira é clicável e tem 44 px.

**Cartão e bloco de ficha**
- Fundo `--ds-sup`, borda de 1 px `--ds-borda` (ou `--ds-linha` quando não é clicável) e raio de cartão.
- O bloco da ficha leva a **faixa-talismã** à esquerda:
  - largura de 28 px, fundo `--ds-pri`, kanji vertical `--ds-f-jp` em `--ds-pri-tx`;
  - abaixo de 560 px, vira uma tarja de 6 px no topo.

**Faixa de combate (ficha em jogo, Despertar, Ameaça, Invocação)**
- Fixa no topo da área da ficha no celular, com `--ds-sombra-1`.
- Mostra PV (barra `--ds-pv`), PE (barra `--ds-pe`), Defesa, Atenção, e o campo de valor com "Dano" e "Cura".
- Nos criadores, a mesma faixa mostra PV, Defesa, CD e ND e abre a prévia inteira numa folha.
- A estrutura é da F7; o estilo vem destes tokens.

**Diálogo e folha**
- Superfície `--ds-sup`, raio de painel e `--ds-sombra-dialogo`. No celular, vira folha inferior.
- Foco preso dentro, Esc fecha e o foco volta ao botão que abriu.
- O título é um h2 e o botão de fechar tem `aria-label`.

**Toast**
- Fundo `--ds-tx`, texto `--ds-bg` e raio de cartão.
- Fica no máximo 6 s e pode trazer uma ação ("Desfazer").
- Aparece acima de folhas e barras, nunca por cima do título de um diálogo aberto (U-14). Usa `role=status`.

**Barra do topo** (computador)
- Fundo `--ds-marca`, links em `--ds-marca-tx` e a página ativa com sublinhado `--ds-marca-tx`.
- O d20 ocupa o canto direito, e a barra reserva esse espaço.

**Barra de baixo** (celular)
- Fundo `--ds-marca`, com cinco destinos e a última casa reservada ao **d20** (U-08).
- Rótulos com no mínimo 12 px.
- Ela some ao digitar, e o d20 some junto.

**d20 e bandeja de rolagens**
- No celular é a última casa da barra de baixo; no computador fica no canto da barra do topo. Nunca flutua sobre o conteúdo.
- A bandeja abre em `--ds-sup` com `--ds-sombra-2`, e o resultado vai para `role=log`.
- O crítico usa `--ds-acento` e a palavra "Crítico".

**Painel do mapa**
- Os mesmos botões, campos, abas e chips, sobre os tokens `--ds-mesa-*`.
- Barra de ferramentas vertical com botões de 44 px; a ferramenta ativa fica em `--ds-mesa-pri`.
- Dock inferior com rótulos de 12 px. Quando não cabe, aparece "Mais".
- O rastreador de iniciativa marca a vez com uma barra de 3 px `--ds-mesa-pri` e o fundo `--ds-mesa-sup2`.

**Tabela**
- Cabeçalho em `--ds-sup`, com texto `--ds-tx` em `--ds-f-disp` (não mais grená cheio).
- Linhas separadas por `--ds-linha` e números alinhados à direita, com algarismos tabulares.

**Estado vazio**
- Ilustração de selo (F10), uma frase que diz o que é e por que está vazio, e um botão primário.
- Exemplo: "Nenhum combatente. Adicione fichas para rolar a iniciativa."

**Selo "Ficha concluída"**
- Carimbo hanko quadrado, com 3 px de `--ds-acento`, girado −6° e com o kanji 完成.
- Sempre acompanhado do texto "Ficha concluída".

---

## 7. Ícones

- **Um conjunto próprio** (F10), desenhado em código: grade de 24 px, traço de 1,75 px (`--ds-icone-traco`), pontas e junções redondas, `fill:none` e `stroke:currentColor`.
- Tamanhos: 16, 20 (padrão, `--ds-icone`) e 24 px.
- Os ícones substituem os emojis e os kanji usados como ícone na barra de baixo. O kanji pode ficar como marca, mas não como único rótulo.
- Ícone ao lado de texto leva `aria-hidden="true"`. Botão só com ícone leva `aria-label`, e no computador também uma dica (`title`).
- As pranchas mostram os primeiros: d20, mover, régua, alvo, pincel, névoa, camadas, alfinete, espada, feitiço, escudo, coração e energia.

## 8. Ilustração e imagem

- **Estilo:** selos, talismãs (ofuda), kanji em pincel, fumaça de energia amaldiçoada e pergaminho. Traço e chapado em `currentColor` com duas tintas: `--ds-pri` e `--ds-acento`.
- **Arte original:** nenhum personagem, logotipo ou arte de Jujutsu Kaisen ou de terceiros (F10).
- **Marca d'água em kanji:** opacidade de no máximo .04 no claro e .06 no escuro, e nunca atrás de um h1 ou do círculo de passos. Desloque para a direita ou para baixo (U-12).
- **Fotos e artes do usuário (`img/`):**
  - duotone ou overlay entre `--ds-marca` e `--ds-bg`;
  - vinheta para o texto por cima ter contraste AA;
  - WebP/AVIF com `srcset`, `width` e `height` definidos.
- Retrato sem imagem: quadrado de raio de cartão em `--ds-pri`, com as iniciais em `--ds-f-disp`.

## 9. Movimento

- **Durações:** `--ds-dur-1` 120 ms (passar o mouse, pressionar), `--ds-dur-2` 200 ms (abrir menu, folha, aba) e `--ds-dur-3` 320 ms (diálogo, d20).
- **Curvas:** `--ds-curva` para entrada e `--ds-curva-saida` para saída.
- **O único momento orquestrado é a rolagem do d20:** o dado gira e o resultado assenta. No crítico, o carimbo 黒閃 bate em `--ds-acento`.
- **A tela de carregamento** (`#crg` no início do `<body>` do `index.html`, removida por `carregando.js`) é a outra exceção: o talismã se desenha em traço, o kanji 呪 é escrito traço a traço, o carimbo 印 bate em `--ds-acento` e o contorno pulsa como barreira enquanto o site abre. Só aparece se a carga passar de 350 ms, sai com um fade de 180 ms quando a primeira tela é desenhada e some em no máximo 8 s (com a barra de erro). Teste: `audit/ag17_carregamento.py`.
- Fora isso, nada se mexe sozinho: sem animação de entrada de seção e sem brilho pulsando.
- `prefers-reduced-motion: reduce` zera as durações (já está no `ds.css`) e troca o giro do d20 pelo número direto.

## 10. Contraste e acessibilidade

- **Texto:** ≥ 4,5:1 nos dois temas (texto grande ≥ 3:1). **Borda de controle e anel de foco:** ≥ 3:1. Todos os pares da tabela acima passam.
- **axe** (wcag2a, wcag2aa, wcag21a, wcag21aa) sem violação nos dois temas e em todas as rotas. O teste é `audit/ag16f6_visual.py`.
- **Foco sempre visível:** 3 px de `--ds-foco`. Nunca usar `outline:none` sem substituto.
- **Títulos:** um h1 por tela e ordem h1 → h2 → h3. Telas de conexão têm h1 visualmente oculto.
- **Texto mínimo:** 12 px em qualquer lugar, e 16 px em campos no celular (o iPhone dá zoom abaixo disso).
- **Modo de alto contraste** (`forced-colors`): os controles mantêm a borda e as barras de PV e PE ganham contorno.

## 11. Escrita na interface

- Sentença normal, verbo no início e a mesma palavra do botão até o toast:
  - "Concluir ficha" gera o toast "Ficha concluída" (sai "Fechar o selo / Selo fechado");
  - "Aplicar dano" gera "Dano aplicado".
- Termos do livro escritos por extenso na primeira menção:
  - "Bônus de Treinamento (BT)";
  - "Nível de Desafio (ND)";
  - "Energia Amaldiçoada (PE)".
- Sem jargão técnico: "Exportar arquivo" (não "Exportar JSON"); "barra de baixo" (não "Dock"); "Adicionar combatente sem ficha" (não "avulso").
- Plural calculado: "1 personagem", "2 sessões".
- Erros dizem o que aconteceu e o que fazer.
- Um nome por recurso: "Forja de Domínio" em todo lugar.

## 12. Como aplicar (rodada B) e o que já está valendo

**Já está no ar (rodada A):**
- `ds.css` carregado primeiro (está no `index.html` e no SHELL do `sw.js`), com os tokens e as fontes locais;
- a aba ativa das abas irmãs com a mesma moldura e o contraste certo nos dois temas (U-03, U-04);
- o grená-texto do Domínio em `--ds-pri-txt` (U-04);
- o d20 na barra de baixo (celular) e no topo (computador), sem cobrir conteúdo (U-08).

**Rodada B, em ordem:**
1. **Ligar os tokens antigos aos novos**, no bloco `:root` do `index.html` e nos escopos `.fp`, `.cp` e `.vt`:
   - `--bg` → `--ds-bg`, `--card` → `--ds-sup`, `--poco` → `--ds-poco`;
   - `--line` → `--ds-borda`, `--line2` → `--ds-linha`;
   - `--tx` → `--ds-tx`, `--tx2` → `--ds-tx2`;
   - `--acc` → `--ds-pri`, `--head` → `--ds-tx`;
   - `--pv`, `--pe`, `--alma`, `--cura` e `--g0…g4` → os equivalentes `--ds-*`;
   - `--disp` → `--ds-f-disp`, `--body` → `--ds-f-texto`;
   - `--guia-*` → `--ds-mesa-*`.

   Um só lugar para mudar; tirar o tema roxo e o ardósia como padrão.
2. Tirar o `<link>` do Google Fonts e trocar Chilanka, Barlow e Noto Serif por `--ds-f-*`. Chilanka fica só no "Visual clássico".
3. Aplicar os componentes (seção 6) por tela, com F7 (estrutura) e F10 (arte).
4. Converter os valores crus restantes. A auditoria de 26/11 encontrou:
   - 152 cores hexadecimais diferentes nos CSS e no `index.html`;
   - 3 famílias de fonte de corpo;
   - mais de 70 declarações de `border-radius`, com 13 valores diferentes só no `index.html`;
   - mais de 30 sombras.

   Meta: zero cor crua fora do `ds.css`, conferida por grep no teste.

**Rodada B, aplicada (26/11):**
- Tokens antigos (`:root` do `index.html`, `.fp`/`.cp` em `ficha2.css`, `--guia-*` em `vtt-visual.css`) apontam para `--ds-*`; o bloco de cores do Domínio no `index.html` saiu. O tema vem só de `ds.css`.
- Sem Google Fonts e sem Chilanka: corpo em Source Sans 3, títulos e números em Big Shoulders 700.
- Zero cor crua nos CSS das telas e do mapa (`v3`, `ficha2`, `forja-*`, `vtt*.css`, `<style>` do `index.html`); as exceções são máscaras (só o alfa conta), o logotipo do Google (cores da marca) e o fundo do `<canvas>` do editor de imagem.
- Tokens novos em `ds.css`: `--ds-pv-tx`, `--ds-cura-tx`, `--ds-acento-tx` (texto sobre dano, cura e selo), `--ds-veu`, `--ds-sombra-cima`, `--ds-marca-ok` e os estados da mesa (`--ds-mesa-pv`, `-pe`, `-cura`, `-aviso`, fundos, `-sombra`). Impressão sempre no Livro.
- Componentes únicos em `ds-telas.css` (carregado depois dos CSS das telas): botões, campos, chips, abas (sublinhado de 3 px), cartões, mensagens, tabela, diálogo (folha no celular), toast, gaveta e bandeja do d20 (no celular, aberta até 34% da altura).
- Arte: `ds-arte.js` (gerado de `art/ilustra/` por `audit/f6b/gera_dsarte.py`) dá `fi(nome)` (ícone do sprite) e `dsIlu(nome)`. O `decorate()` põe a ilustração da seção ao lado do h1, ilustra os estados vazios, troca os números dos passos do assistente pelos marcos e mostra o selo "Ficha concluída" na ficha em jogo concluída. Emojis e SVGs soltos viraram ícones do sprite; a barra de baixo usa ícones no lugar dos kanji.
- Imagens: retratos prontos em `<picture>` AVIF/WebP/JPEG com `srcset` 1x/2x, `width`/`height` e `loading="lazy"`; o topo é pré-carregado em AVIF com `fetchpriority="high"`; as máscaras das artes (`--m`) ganham `--m2` em AVIF via `image-set()`.
- Textos: "Concluir ficha" → toast "Ficha concluída".
- Teste: `audit/ag16f6_visual.py` (axe A/AA completo nos dois temas em todas as rotas, fontes, cores cruas, ícones, ilustrações, selo e imagens). Capturas antes/depois em `analise2/visual/f6b/`.

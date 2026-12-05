# Arte do site (F10)

Desenhos originais feitos em código. Nenhum personagem, logotipo ou arte de terceiros. Tudo é gerado por `audit/f10/gera_arte.py`: edite o script e rode de novo, não edite os SVGs à mão. Teste: `audit/ag16f10_arte.py`. Galeria: `art/demo.html?t=livro` ou `?t=dominio`.

## Ícones (`icons/`)
- São 127 ícones na grade de 24 px, área útil de 3 a 21, traço 1,75, pontas e cantos redondos e raio 2. A cor é sempre `currentColor`.
- `svg/<nome>.svg`: um arquivo por ícone, com `aria-hidden`.
- `sprite.svg`: todos os ícones como `<symbol id="fi-<nome>">`, cada um com `<title>`. 36 KB, ou cerca de 7 KB com gzip.
- `icones.css`: classe `.fi`, com tamanho em `--fi-tam` (padrão 1.25em) e as variações `.fi-sm`, `.fi-lg` e `.fi-acc`.
- `mapa.json` liga cada `data-act` do site (433) a um ícone, cada rota a um ícone e cada emoji atual ao ícone que o substitui. `"mais"` quer dizer que a ação fica só com texto.

Uso:
```html
<button data-act="vt-dado"><svg class="fi" aria-hidden="true"><use href="art/icons/sprite.svg#fi-d20"/></svg>Rolar</button>
<!-- botão só com ícone: o rótulo vai no botão -->
<button data-act="vt-undo" aria-label="Desfazer"><svg class="fi" aria-hidden="true"><use href="art/icons/sprite.svg#fi-desfazer"/></svg></button>
```

## Ilustrações (`ilustra/`)
| Uso | Arquivo |
|---|---|
| Seções | `inicio`, `feiticeiros`, `grimorio`, `forjas`, `campanha`, `mesa`, `mapa-vazio` |
| Estados vazios e de erro | `vazio`, `sem-fichas`, `sem-ameacas`, `busca-vazia`, `erro`, `sem-conexao` |
| Marcos de passo do assistente | `passo-pendente`, `passo-atual`, `passo-feito`, `passo-erro` |
| Selo "Ficha concluída" | `selo-concluida`, o único com `role="img"` e título; os outros são decorativos |

- O estilo usa talismãs (ofuda), kanji desenhados em traço (呪, 力, 火, 印, 完), chamas de energia e pergaminho.
- Cores:

  | O quê | Origem da cor |
  |---|---|
  | Tinta | `currentColor` |
  | Selo vermelho | `--art-acc` |
  | Papel | `--art-papel` |
  | Traço sobre o selo | `--art-sobre-acc` |

  Os valores fixos aparecem só como reserva dentro de `var()`, para quando o SVG é usado como `<img>`.
- Para seguir o tema, o SVG precisa entrar na página em linha. Como `<img>`, ele fica com as cores de reserva.

## Cores (alinhadas ao `DESIGN.md` de F6)
Cada variável `--art-*` só precisa ser definida para fugir do padrão. Sem ela, a arte usa o token do `DESIGN.md`, e sem o token usa o valor fixo.

| Variável da arte | Token do DESIGN.md | Reserva |
|---|---|---|
| `--art-acc` (selo, chama, acento) | `--ds-acento` | `#B8321E` |
| `--art-papel` (talismã, pergaminho) | `--ds-sup` | `#F7F6F5` |
| `--art-sobre-acc` (traço sobre o selo) | `--ds-pri-tx` | `#FFFFFF` |
| tinta | `currentColor` (use `--ds-tx`, `--ds-tx2` ou `--ds-pri-txt`) | n/a |

Os ícones seguem a seção 7 do `DESIGN.md`:
- tamanho em `--ds-icone` (20 px), com `.fi-sm` de 16 px e `.fi-lg` de 24 px;
- traço em `--ds-icone-traco` (1,75).

O selo "Ficha concluída" segue a seção 6: hanko quadrado com contorno de 3 px em `--ds-acento`, girado −6°, com o kanji 完成, sempre acompanhado do texto.

## Imagens do usuário (`img/`, Parte 1, feita)
- Script: `audit/f10/edita_imgs.py`. Ele lê os 76 originais intactos em `img_orig/` e escreve 228 arquivos em `site/img/`. As pranchas antes/depois ficam em `analise2/visual/imagens/`: uma por imagem, mais `inicio_antes_depois_{d,m}.png`.
- Cada arquivo sai com **o mesmo nome e o mesmo tamanho em pixels** do publicado. O número no nome é só um rótulo: em `orig-`/`spec-` ele é a altura. Assim, o código do site não muda.
- `hero-*`, `sec-*`, `orig-*` e `spec-*` são **máscaras** CSS: só o alfa conta e a cor vem do tema. Tratamento:
  - transparência limpa (mediana 3×3, sem halo abaixo de 10 nem acima de 245);
  - RGB numa cor só;
  - transparência em 8 níveis e WebP sem perdas: bordas exatas, nenhum detalhe inventado.
- Hero, para o texto por cima ter contraste AA, medido pelo teste:

  | Onde | O que muda |
  |---|---|
  | Computador (arquivos 1600) | Rampa de alfa de 5% na borda esquerda até 100% em 66% da largura |
  | Celular (arquivos 960 e 480) | Teto de 60% no alfa, porque ali a figura fica atrás de todo o texto |

  O alfa usa 16 níveis com pontilhado Bayer 4×4, para a rampa não formar faixas.
- `bust-*` são opacas (`<img>`). Tratamento: redução de ruído leve, nitidez leve e 6% das sombras puxadas para o vinho `#4F000C`.
- Formatos: WebP (os nomes que o site já usa), AVIF e reserva. A reserva é PNG nas máscaras, porque o JPEG não tem alfa, e JPEG nos `bust`.
- `img/imagens.json` traz largura, altura e bytes de cada arquivo.
- Para refazer só um grupo: `python3 -I edita_imgs.py img_orig site/img analise2/visual/imagens hero`.

| Medida | Antes | Depois |
|---|---|---|
| Imagens do Início no computador | ~575 KB | 284 KB |
| Imagens do Início no celular | ~480 KB | 193 KB |
| Contraste AA do texto do hero | falhava no computador e no celular | passa em 1366, 1920 e 390 |

Aplicação (rodada B):
```css
.hero-fig{--m:image-set(url(img/hero-sukuna-1600.avif) type("image/avif"),url(img/hero-sukuna-1600.webp) type("image/webp"))}
```
```html
<picture><source type="image/avif" srcset="img/bust-yuji-160.avif 1x, img/bust-yuji-320.avif 2x">
<img src="img/bust-yuji-160.webp" srcset="img/bust-yuji-320.webp 2x" width="104" height="104" alt="" loading="lazy"></picture>
```
No topo, use `fetchpriority="high"` no preload do hero. No resto, `loading="lazy"`.

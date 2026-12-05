# Como contribuir com o Feiticeiros & Maldições Online Onigiri

Obrigado por querer ajudar. O site é feito em JavaScript puro, sem etapa de build, e hospedado no Firebase.

## Regra de ouro

Tudo o que muda a ficha precisa vir do Livro de Regras 2.5.2 ou do Grimório, com a página citada. Se não houver regra no livro, o site não inventa uma: oferece uma ferramenta neutra e deixa a decisão com o narrador.

## Como o código está organizado

- `core.js`: estado (`S`), rotas por hash, `render()`, `save()`, modais e utilidades.
- `player.js`, `world.js`: ficha clássica, ameaças, Mesa e Compêndio.
- `ficha2.js`: cálculo da ficha (`calcChar`), efeitos automáticos (`FX`), condições, treinos e a ficha em estilo planilha.
- `inv.js`, `campanha.js`, `share.js`, `imgedit.js`, `mesalive.js`: inventário, campanhas, compartilhamento, editor de imagem e Mesa ao vivo.
- `extras4.js`, `imports.js`, `wave1.js`, `wave2.js`, `wave3.js`: recursos adicionados em ondas. Cada arquivo envolve funções existentes em vez de editá-las.

Padrões:
- Ações ficam em `A[nome]`, ligadas por `data-act="nome"` no HTML.
- Telas ficam em `V[rota]`, e o código que roda depois de desenhar fica em `AFTER[rota]`.
- Para acrescentar algo a uma tela, envolva `decorate(base)`.

## Testes

```
python3 tests/regras.py      # casos de regra com página citada
```

Abra o site localmente com `python3 -m http.server` na pasta e confira a ficha, a Mesa e o Compêndio em tela de celular.

## Enviando

Descreva o que mudou, a página do livro usada e como testou. Erros de regra têm prioridade sobre recursos novos.

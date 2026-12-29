# Feiticeiros & Maldições · Onigiri

Site de fichas para **Feiticeiros & Maldições 2.5.2**: criação passo a passo, ficha que faz as contas do livro, rolagens, Forja de Feitiços e de Domínios, ameaças do Grimório, campanhas, escudo do mestre, mesa virtual e a homebrew (PDF, Word, Google Drive ou Docs) aberta ao lado da ficha.

As fichas ficam sempre guardadas no aparelho e abrem sem internet. Com conta, a mesma cópia sincroniza.

## Rodar no computador
```bash
npm ci
npm run dev        # http://localhost:5173
```
As artes não estão no repositório. Sem elas o site funciona igual, com os espaços vazios.

## Testes e qualidade
```bash
npm test             # regras do livro e unidade, com cobertura
npm run e2e          # telas, celular, sem internet e acessibilidade
npm run test:regras  # permissões do Firestore no emulador
npm run e2e:conta    # duas contas numa campanha, no emulador
npm run textos       # lista de checagem dos textos das telas
npm run qualidade    # auditoria de 22 critérios
```

## Publicação
- **CI** a cada envio: lint, tipos, todos os testes, busca de segredos e auditoria.
- **Vigia** todo dia: abre o site no ar e faz uma ficha rápida; se falhar, o GitHub avisa por e-mail.
- **Pré-visualização** no canal `novo` do Firebase Hosting quando o CI passa. Precisa do segredo `FIREBASE_SERVICE_ACCOUNT`.
- **Produção**: `firebase deploy --only hosting`, com as artes em `dist/img2`.

## Organização
- `src/site/`: as telas. `app.js` tem as rotas; `regras.js` junta o motor com o inventário, as condições e a exaustão; `nuvem.js` guarda e sincroniza.
- `src/site/registro.js`: registro de erros, só no aparelho, com relatório para copiar.
- `src/regras/`: motor de regras, com a página do livro em cada parcela.
- `src/migracao/`: traz as fichas do site antigo sem alterar a origem.
- `public/data/livro.json`: textos e tabelas, gerados por `ferramentas/gerar-livro.mjs`.
- `firebase/firestore.rules`: as regras publicadas.
- `docs/ambiguidades.md`: pontos que o livro deixa para o Narrador.

## Direitos
- O código deste repositório está sob a licença MIT (`LICENSE`).
- Regras, textos e tabelas de Feiticeiros & Maldições pertencem aos seus autores e não estão cobertos pela licença.
- Fontes: Baskervville SC, Barlow e Barlow Condensed, licença SIL OFL (`public/fonts`).

Projeto de fã, sem fins lucrativos.

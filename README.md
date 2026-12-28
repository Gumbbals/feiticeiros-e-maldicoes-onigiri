# Feiticeiros & Maldições · Onigiri

Site de fichas para **Feiticeiros & Maldições 2.5.2**, no formato de uma plataforma de fichas como o C.R.I.S.: personagens, ficha completa com rolagens e, ao lado da ficha, o documento da sua homebrew (PDF, Google Drive ou Docs).

## Rodar no computador
```bash
npm ci
npm run dev        # http://localhost:5173
```

## Testes e qualidade
```bash
npm test           # regras (fidelidade ao livro) e unidade, com cobertura
npm run e2e        # ponta a ponta com Playwright e acessibilidade com axe
npm run qualidade  # auditoria de 22 critérios (relatorios/qualidade.md)
```

## Publicação
Tudo pelo GitHub Actions, sem Cloud Shell:
- **CI** a cada envio: lint, tipos, testes, Playwright, axe, gitleaks e auditoria.
- **Pré-visualização** no canal `novo` do Firebase Hosting quando o CI passa na `main`. Precisa do segredo `FIREBASE_SERVICE_ACCOUNT`.
- **Produção**: `firebase deploy --only hosting`. As regras do Firestore do site antigo continuam no ar para a tela "Trazer fichas" poder ler as contas antigas.

## Organização
- `src/regras/`: motor de regras (tabelas com página do livro e funções testadas).
- `src/dados/`: camada de dados (no navegador agora; Firestore no corte).
- `src/documentos/` e `src/componentes/PainelDocumento.vue`: a homebrew ao lado da ficha.
- `docs/ambiguidades.md`: pontos que o livro deixa para o Narrador.

## Direitos
- O código deste repositório está sob a licença MIT (`LICENSE`).
- Regras, textos e tabelas de Feiticeiros & Maldições pertencem aos seus autores e não estão cobertos pela licença.
- A organização das telas se inspira no C.R.I.S. (de Bruno "Soul" Sargi), mas nenhum código, imagem ou texto do C.R.I.S. foi usado.
- Fontes: Big Shoulders e Source Sans 3, licença SIL OFL (`public/fonts`).

Projeto de fã, sem fins lucrativos.

# Prompt mestre: Feiticeiros & Maldições no modelo C.R.I.S.

> Para quem executa (agente ou pessoa): leia tudo antes de começar. As seções 1 e 2 são inegociáveis. A ordem de execução está na seção 9.

---

## 0. Missão em uma frase
Apagar o site antigo de F&M e, no lugar dele, construir do zero um site de fichas **no formato do C.R.I.S.** (lista de personagens, ficha completa com rolagens, campanhas, escudo do mestre, mesa virtual e homebrew). O site deve ser **fiel ao Livro de Regras de F&M 2.5.2** e ter a ficha **lado a lado com o documento de homebrew**, seja ele PDF, Google Drive, Google Docs ou arquivo enviado. Tudo deve ficar num só repositório, ser publicado automaticamente e passar por auditoria automática de qualidade.

## 1. Critério número 1: fidelidade a F&M
- Toda regra, número e tabela sai do **Livro de Regras de F&M 2.5.2** e dos suplementos oficiais (Grimório das Maldições, Criação de Equipamentos e Itens 2.5.2, Mecânicas para Invocações 2.5.2). Cada valor calculado mostra a página de origem.
- Só entram interpretações de **confiabilidade alta**. Quando o livro for ambíguo ou se contradisser:
  - não chute;
  - registre o ponto em `docs/ambiguidades.md` com as páginas;
  - na ficha, mostre como "decisão do Narrador" e deixe um campo livre.
- O motor de regras é **dado + código testado**:
  - tabelas em `rules/*.json`, cada linha com `pagina`;
  - funções puras em `src/regras/`;
  - um teste para cada tabela, conferindo valores contra o livro.
- **Fichas da comunidade:** a vida máxima por nível segue o livro. Fichas de ameaça mostram só o que se usa em jogo, sem justificativas de cálculo.
- **O que aproveitar do site antigo antes de apagar** (é código e conhecimento do próprio dono):
  - o motor de regras já validado: Forja de Feitiços com as p.194–238, Forja de Expansão de Domínio, Forja de Equipamentos, cálculo de ficha e condições;
  - os testes de regras.
  Porte só a lógica e os dados. A interface antiga não volta.

## 2. Limites legais e de segurança (inegociáveis)
1. **O repositório cris-selfhost é referência, não matéria-prima.**
   - O bundle do C.R.I.S. e as imagens e textos dele são © Bruno "Soul" Sargi. O conteúdo de Ordem Paranormal é © Jambô. Esse material **não tem licença** para ser copiado ou alterado.
   - **Proibido:** copiar `public/assets`, `public/img`, `public/index.html` e textos do C.R.I.S., ou fazer patch no bundle.
   - **Permitido:**
     - estudar o fluxo e a organização de telas, que são ideias e não código;
     - reaproveitar, com a atribuição MIT, o código novo dele: `server/`, `tools/` e `public/__cris/` (padrões de API com semântica de Firestore, store em JSON, importador);
     - escrever tudo do zero, com identidade visual própria de F&M.
2. **Nada de login sem senha.** O cris-selfhost deixa entrar em qualquer conta com um clique, o que é inaceitável num site público. Use o Firebase Auth (Google e e-mail) do projeto que já existe.
3. **Nada de arte oficial de Jujutsu Kaisen** nem de terceiros sem licença. Use imagens de licença livre, com crédito, ou a arte da própria comunidade.
4. **Dados de jogadores só são apagados depois de:**
   - um backup exportado e conferido;
   - a autorização explícita do dono para aquele passo;
   - a migração das fichas para o formato novo.
   Nenhuma ficha de jogador some sem cópia.
5. **Custo zero:** só o plano gratuito (Spark) do Firebase, nada de Blaze. Arquivos de homebrew enviados ficam no navegador da pessoa (IndexedDB) ou como link do Drive. Não use Firebase Storage pago.
6. **Sem segredos no repositório**, com varredura automática (gitleaks) no CI. Sem menção a ferramentas de IA nos commits, no código ou no site.
7. **Não tocar no projeto "bm" / bm-online** nem em arquivos que não sejam deste site.

## 3. Arquitetura alvo: simples, enxuta e automatizada
- **Um repositório:** `Gumbbals/feiticeiros-e-maldicoes-onigiri`, recriado limpo.
- **Frontend:** SPA com **Vite + Vue 3 + TypeScript**, a mesma família de stack do C.R.I.S., o que facilita imitar a experiência.
  - Componentes pequenos e rotas no formato do C.R.I.S.: `/personagens`, `/personagem/:id`, `/novo-personagem`, `/campanhas`, `/campanha/:id`, `/escudo-do-mestre/:id`, `/mesa/:id`, `/homebrew`, `/grimorio`, `/perfil/:id`.
  - Build com hash e divisão por rota. Meta: menos de 150 KB de JS gzip na abertura.
- **Dados:** Firestore do projeto que já existe, atrás de uma **camada adaptadora** (`src/dados/`) com a interface `get/query/set/update/add/delete/onSnapshot`, a mesma ideia do `fs-client` do cris-selfhost. Duas implementações:
  - `firestore`, para produção;
  - `local`, com IndexedDB, para uso sem conta e para testes.
  Opcionalmente, uma terceira: `servidor-node`, para self-host, derivada do `server/` MIT do cris-selfhost, com a atribuição.
- **Regras do Firestore** versionadas em `firebase/firestore.rules` e testadas no emulador dentro do CI.
- **Publicação 100% pelo GitHub Actions**, sem Cloud Shell:
  - **CI** em todo push: lint, testes de regras, testes de componentes, Playwright, axe, Lighthouse, gitleaks e varredura de licenças.
  - **Deploy** em todo push na `main` que passar no CI: Firebase Hosting e regras, com uma conta de serviço guardada em segredo do GitHub. O dono configura isso uma vez.
  - **Pré-visualização** em cada pull request, no canal de preview do Firebase Hosting.
- **O Cloud Shell deixa de ser usado:** depois do corte, ele é esvaziado (seção 8).

## 4. Funcionalidades: paridade com o C.R.I.S., adaptada a F&M

| C.R.I.S. | F&M |
|---|---|
| Agentes | **Feiticeiros**, com criação em passos: atributos pelos três métodos, Origem, Especialização, multiclasse, perícias, habilidades, Técnica Inata, feitiços, equipamento e votos. Também **Maldições** e **Restringidos**. |
| Ficha com rolagens | Ficha com PV e PE por nível, Defesa, RD, perícias, ataques, feitiços com custo e dano pela Forja, Expansão de Domínio, condições automáticas, rolagens com vantagem e desvantagem, histórico de rolagens. |
| Campanhas | Campanhas com convite por link, fichas dos jogadores e log da sessão. |
| Escudo do mestre | Iniciativa, PV e PE de todos, condições, ameaças do Grimório (ND, grau e as três dificuldades) e rolagens secretas. |
| Mesa virtual | Mapa com grade (quadrada e hexagonal), tokens ligados às fichas, névoa, régua, áreas e importação do Owlbear. |
| Homebrew | Técnicas, feitiços, Expansões de Domínio, itens, invocações e ameaças, todos validados pelas Forjas. |
| Stream (OBS) | Retrato da ficha para transmissão. |

## 5. Critério número 2: homebrew externa ao lado da ficha
- **Painel lateral "Documento"** em toda ficha. No celular vira uma aba, e o divisor é arrastável. Ele aceita:
  - **PDF** enviado ou por URL, aberto com pdf.js: busca, salto de página, marcadores e zoom;
  - **link do Google Drive** (`/file/d/<id>/view`), convertido para `/preview`;
  - **Google Docs, Sheets ou Slides**, convertidos para `/preview` ou `pub`;
  - **.docx** (mammoth), **.md** e **.txt**.
- **Vínculo com a ficha:** cada ficha guarda uma lista de documentos `{titulo, tipo, url | idbLocal, paginaAtual}`.
  - Os arquivos enviados ficam no IndexedDB, com aviso claro de que existem só naquele navegador.
  - Os links ficam na conta.
- **"Configurar pela homebrew":**
  - a IA (Firebase AI Logic, plano gratuito, com App Check) lê o documento e propõe técnica, fundamentos, feitiços, Expansão de Domínio, origem e especialização;
  - os números são recalculados pelas Forjas;
  - nada é resumido; o que não cabe vai para "Regra própria";
  - o usuário escolhe item por item, aplica e pode desfazer.
- **Citação de página:** cada feitiço importado guarda a página do documento de origem e abre o painel nela com um clique.

## 6. Migração do site antigo
1. Exportar todas as coleções do Firestore atual para um JSON de backup, guardado fora do site e entregue ao dono. Conferir contagens.
2. Escrever conversores de formato antigo para formato novo, com testes. Rodar primeiro em modo simulação, comparar os números das fichas antes e depois e listar divergências.
3. Importar para o formato novo. As fichas antigas continuam abríveis até a conferência terminar.
4. Só depois da conferência e da autorização do dono, apagar as coleções antigas.

## 7. Auditoria de qualidade contínua: 22 critérios, de 0 a 100, mínimo de 95 em cada
O relatório sai automaticamente do CI (`docs/qualidade/AAAA-MM-DD.md`) e de uma rodada semanal agendada. Um critério abaixo de 95 **bloqueia o deploy**, exceto o 22, que só gera alerta.

| # | Critério | Como medir (automático sempre que possível) |
|---|---|---|
| 1 | **Fidelidade às regras de F&M** (peso 3) | teste de cada tabela e fórmula contra o livro; 100% dos valores com página |
| 2 | **Homebrew externa ao lado da ficha** (peso 2) | Playwright abre PDF, Drive, Docs e .docx no painel; salto de página; vínculo salvo |
| 3 | Criação de personagem completa | teste de ponta a ponta das três origens e da multiclasse |
| 4 | Ficha em jogo (rolagens, PV/PE, condições) | testes de interação; até 2 toques por ação comum no celular |
| 5 | Forjas (feitiço, domínio, equipamento) | bateria portada do site antigo, mais casos novos |
| 6 | Importação de homebrew por IA | IA simulada com respostas ruins (resumo, omissão, invenção) barradas; teste ao vivo semanal |
| 7 | Campanhas e escudo do mestre | dois navegadores simultâneos no emulador |
| 8 | Mesa virtual | grade, tokens, névoa, sincronização e importação do Owlbear com arquivo hostil |
| 9 | Segurança das regras do Firestore | testes no emulador: ninguém lê ou escreve o que não é seu |
| 10 | Segurança do frontend | CSP, cabeçalhos, sanitização (DOMPurify) e gitleaks |
| 11 | Privacidade e dados | backup e exportação de ficha, exclusão de conta, nada sensível no log |
| 12 | Acessibilidade | axe sem violações nas rotas e nos dois temas; navegação por teclado |
| 13 | Desempenho | Lighthouse a partir de 95; LCP abaixo de 2 s no celular 4G simulado; JS na abertura abaixo de 150 KB gzip |
| 14 | Celular | todas as rotas a 360 px, sem rolagem horizontal e com alvos de 44 px |
| 15 | Design próprio e consistente | tokens de design únicos; zero cor solta fora dos tokens; regressão visual |
| 16 | Clareza do texto | linguagem simples, sem jargão solto, siglas explicadas; revisão por lista de checagem |
| 17 | Robustez offline | ficha local funciona sem rede; sincroniza ao voltar |
| 18 | Qualidade de código | TypeScript estrito, lint zero, cobertura a partir de 85% no motor de regras |
| 19 | Automação | CI, deploy, preview e auditoria sem passo manual depois da configuração inicial |
| 20 | Leveza do armazenamento | repositório abaixo de 25 MB sem histórico de binários; Cloud Shell vazio do projeto; nada duplicado |
| 21 | Licenças e créditos | varredura de dependências; zero arquivo do C.R.I.S. ou de JJK; créditos de F&M visíveis |
| 22 | Observabilidade | erros capturados (sem dados pessoais) e painel de uso do dono |

**Nota geral:** média ponderada, com os pesos indicados e 1 para os demais. Ela só conta como aprovada se **cada** critério estiver em 95 ou mais.

## 8. Limpeza ("destruir tudo"), só com o backup feito e o corte pronto
1. **GitHub:** substituir o conteúdo do repositório pelo projeto novo, com histórico novo. Não precisa apagar o repositório.
2. **Firebase Hosting:** o primeiro deploy do site novo substitui o antigo. Depois, apagar as versões antigas guardadas no Hosting.
3. **Firestore:** apagar as coleções antigas só depois da seção 6.
4. **Cloud Shell:**
   - apagar `~/santuario`, `~/_d`, `~/rt`, `~/x*.tgz`, `~/prep*.sh`, `~/dep.sh`, `node_modules` e caches do npm e do Firebase;
   - mostrar o espaço antes e depois;
   - **não tocar** em nada do projeto "bm".
5. **Este ambiente de trabalho:** apagar cópias e temporários do site antigo.
6. **Google Drive:** nada é apagado sem uma lista de arquivos aprovada pelo dono. Os documentos de regras e homebrew dele **ficam**.

## 9. Ordem de execução
1. **Backup** (seção 6.1) e entrega do arquivo ao dono.
2. **Esqueleto:**
   - repositório novo com Vite, Vue e TypeScript;
   - CI com lint e testes;
   - deploy automático para um canal de preview;
   - a auditoria (seção 7) rodando desde o primeiro dia.
3. **Motor de regras:** porte, testes de fidelidade e `docs/ambiguidades.md`.
4. **Telas, nesta ordem:** ficha → criação → painel de documento → importação por IA → campanhas e escudo → mesa → homebrew → stream.
5. **Migração** em simulação, conferência e importação.
6. **Corte:** deploy na produção e anúncio da mudança aos jogadores.
7. **Limpeza** (seção 8).
8. **Auditoria contínua:** corrigir tudo o que ficar abaixo de 95, em blocos, sem esperar "continue".

## 10. Definição de pronto
- Todos os 22 critérios em 95 ou mais em duas rodadas seguidas.
- Backup entregue e fichas migradas, sem perda.
- Site novo no endereço atual.
- Cloud Shell do projeto vazio.
- Deploy só pelo GitHub.
- README em português, curto, dizendo como rodar, como publicar e de quem são os direitos.

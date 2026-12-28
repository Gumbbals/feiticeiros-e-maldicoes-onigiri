# Regras do Firestore

- `firestore.rules.legado`: as regras que estão no ar hoje, do site antigo. Ficam aqui só até o corte, para nada quebrar enquanto os dois sites convivem.
- `firestore.rules`: as regras do site novo. Elas só sobem no **corte** (workflow "Corte para produção", disparado à mão), depois do backup e da migração das fichas.

O site novo guarda tudo no navegador. As regras antigas continuam publicadas porque a tela "Trazer fichas" lê as contas antigas com elas; não publique `firestore.rules` antes de essa migração terminar.

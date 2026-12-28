# Regras do Firestore

- `firestore.rules.legado`: as regras que estão no ar hoje, do site antigo. Ficam aqui só até o corte, para nada quebrar enquanto os dois sites convivem.
- `firestore.rules`: as regras do site novo. Elas só sobem no **corte** (workflow "Corte para produção", disparado à mão), depois do backup e da migração das fichas.

Até o corte, o site novo guarda as fichas no navegador (modo local) e o deploy automático vai só para o canal de pré-visualização.

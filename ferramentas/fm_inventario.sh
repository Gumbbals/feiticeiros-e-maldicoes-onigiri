#!/bin/bash
# Inventário do Cloud Shell, só leitura: espaço total e por pasta, para separar o que é do site de F&M do resto.
echo "== disco"; df -h ~ | tail -1
echo "== pastas e arquivos da home (maiores primeiro)"
du -sh ~/* ~/.[!.]* 2>/dev/null | sort -rh | head -60
echo "== itens do site de F&M (candidatos a limpeza)"
ls -d ~/santuario ~/_d ~/rt ~/x*.tgz ~/prep*.sh ~/dep.sh ~/rt*.tgz 2>/dev/null | head -400 | tr '\n' ' '; echo
du -shc ~/santuario ~/_d ~/rt ~/x*.tgz ~/prep*.sh ~/dep.sh ~/rt*.tgz 2>/dev/null | tail -1
echo "== projetos git na home (para identificar os outros projetos)"
for d in ~/*/; do [ -d "$d/.git" ] && echo "$d -> $(git -C "$d" remote get-url origin 2>/dev/null)"; done
for d in ~/*/; do [ -f "$d/firebase.json" ] && echo "firebase: $d $(cat "$d/.firebaserc" 2>/dev/null | tr -d '\n ' | head -c 200)"; done
echo "INVENTARIO|ok"

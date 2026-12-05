# Ligar o login com Discord

O Firebase não tem o Discord como provedor nativo. O site já tem o botão e o fluxo prontos; falta ligar o servidor que troca o código do Discord por um login do Firebase.

1. **Plano Blaze no Firebase.** Funções exigem o plano Blaze (paga conforme o uso; um site deste tamanho costuma ficar dentro da cota gratuita). Console do Firebase › Fazer upgrade.
2. **Aplicativo no Discord.** Em https://discord.com/developers/applications crie um aplicativo, abra OAuth2 e adicione os redirecionamentos:
   - https://feiticeiros-e-maldicoes-online-onigiri.web.app/
   - https://santuario-fm-onigiri.web.app/
   Copie o Client ID e o Client Secret.
3. **No Cloud Shell, na pasta do projeto:**
   ```
   cd ~/santuario/functions && npm install && cd ..
   firebase functions:secrets:set DISCORD_CLIENT_SECRET   # cole o Client Secret
   ```
   No firebase.json, acrescente em "functions": { "source": "functions" } e, em cada site de "hosting", a regra
   `"rewrites": [{ "source": "/api/discord", "function": "discordAuth" }]`.
   Depois: `firebase deploy --only functions,hosting` (vai pedir o DISCORD_CLIENT_ID: cole o Client ID).
4. **No site:** em config.js, acrescente `discordClientId: 'SEU_CLIENT_ID'`. O botão "Entrar com Discord" aparece sozinho.

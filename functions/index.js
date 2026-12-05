/* Login com Discord para o Feiticeiros & Maldições Online Onigiri.
   O Firebase não tem Discord como provedor nativo: esta função troca o código do Discord por um token do Firebase. */
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret, defineString } = require('firebase-functions/params');
const admin = require('firebase-admin');
admin.initializeApp();
const DISCORD_ID = defineString('DISCORD_CLIENT_ID');
const DISCORD_SECRET = defineSecret('DISCORD_CLIENT_SECRET');
const PERMITIDOS = ['https://feiticeiros-e-maldicoes-online-onigiri.web.app/', 'https://santuario-fm-onigiri.web.app/'];

exports.discordAuth = onRequest({ secrets: [DISCORD_SECRET], region: 'us-central1' }, async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'use POST' });
  const { code, redirect } = req.body || {};
  if (!code || !PERMITIDOS.includes(redirect)) return res.status(400).json({ error: 'pedido inválido' });
  try {
    const tk = await fetch('https://discord.com/api/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: DISCORD_ID.value(), client_secret: DISCORD_SECRET.value(), grant_type: 'authorization_code', code, redirect_uri: redirect }) }).then(r => r.json());
    if (!tk.access_token) return res.status(401).json({ error: 'o Discord recusou o código' });
    const me = await fetch('https://discord.com/api/users/@me', { headers: { Authorization: 'Bearer ' + tk.access_token } }).then(r => r.json());
    const uid = 'discord:' + me.id, nome = me.global_name || me.username;
    try { await admin.auth().updateUser(uid, { displayName: nome }); } catch (e) { await admin.auth().createUser({ uid, displayName: nome }); }
    const token = await admin.auth().createCustomToken(uid, { provedor: 'discord' });
    res.json({ token });
  } catch (e) { res.status(500).json({ error: 'falha no login com Discord' }); }
});

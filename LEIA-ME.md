# Santuário — como colocar no ar com login

O site é estático (HTML, JS e dados). Qualquer hospedagem de arquivos serve.
Recomendado: **Cloudflare Pages** (hospedagem) + **Supabase** (login e fichas na nuvem). Os dois têm plano gratuito.

## 1. Hospedar (5 minutos, sem instalar nada)
1. Crie uma conta em dash.cloudflare.com.
2. Workers & Pages > Create > Pages > **Upload assets**.
3. Dê um nome ao projeto (vira `nome.pages.dev`) e arraste esta pasta inteira.
4. Deploy. O site já funciona, ainda sem login: as fichas ficam no navegador de cada pessoa.

Alternativas equivalentes: Netlify Drop (app.netlify.com/drop), Vercel ou GitHub Pages.

## 2. Ligar o login
1. Crie um projeto em supabase.com.
2. SQL Editor > cole o conteúdo de `supabase.sql` > Run.
3. Authentication > URL Configuration: em **Site URL** e **Redirect URLs** ponha o endereço do site (`https://nome.pages.dev`).
4. Authentication > Providers:
   - **Email**: já vem ligado (link mágico por e-mail).
   - **Discord**: crie um app em discord.com/developers, copie Client ID e Secret para o Supabase, e cole no Discord a "Callback URL" que o Supabase mostra.
   - **Google**: mesmo processo no Google Cloud Console (opcional).
5. Project Settings > API: copie **Project URL** e a chave **anon public**.
6. Abra `config.js`, preencha `supabaseUrl` e `supabaseKey`, e envie a pasta de novo no Cloudflare (Create deployment).

Pronto: aparece o botão **Entrar** no topo. Cada pessoa vê e altera só as próprias fichas (política RLS do `supabase.sql`).

## O que sincroniza
- Fichas, notas e links: na conta.
- Arquivos anexados (PDF, Word, imagem): ficam no navegador onde foram enviados.

## Antes de divulgar
- Peça autorização à equipe do F&M e do Projeto Onigiri: o Compêndio traz o texto das regras.
- Este login não foi testado contra um projeto Supabase real. Faça um teste com duas contas antes de abrir ao servidor.

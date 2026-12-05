# Feiticeiros & Maldições — Onigiri

Site de fichas para o RPG **Feiticeiros & Maldições 2.5.2**, feito pela comunidade Onigiri.

**No ar:** https://feiticeiros-e-maldicoes-online-onigiri.web.app

## O que tem
- **Feiticeiros:** criação de ficha passo a passo (atributos, origem, especialização, perícias, habilidades, técnica, equipamento e votos), com cada número ligado à página do livro.
- **Forjas:** de Feitiços, de Expansão de Domínio e de Equipamentos, que calculam custos e números pelas tabelas do livro.
- **Grimório e Invocações:** ameaças, shikigamis, marionetes e maldições domadas.
- **Mesa e Mapas:** iniciativa, vida, condições automáticas e mapa ao vivo com névoa, grade e tokens. Inclui uma ponte para importar a biblioteca e as cenas do Owlbear Rodeo.
- **Laboratório de HB e leitura de HB por IA** (Firebase AI Logic): a IA traduz o texto em mecânica, e os números sempre saem das Forjas.

## Como rodar localmente
O site é estático: HTML, CSS e JavaScript puro, sem etapa de build.

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Sem login, as fichas ficam no navegador (IndexedDB). O login, a sincronização e a mesa ao vivo usam o Firebase.

## Publicar a sua própria cópia
1. Crie um projeto no Firebase com Authentication, Firestore e Hosting.
2. Troque a configuração em `config.js` pela do seu projeto.
3. Em `firestore.rules` e `wave8.js`, troque `PREENCHER_UID_DO_DONO` pelo UID da sua conta de dono.
4. Os cabeçalhos de segurança (CSP e outros) estão em `deploy/firebase_headers.json`. Copie-os para o `firebase.json`.
5. Rode `firebase deploy --only hosting,firestore:rules`.
6. A IA é opcional: ligue o Firebase AI Logic com App Check (reCAPTCHA Enterprise) e troque a chave do site em `laboratorio.js` (`LAB_CFG`).

## Organização
- `index.html`: lista os scripts carregados na abertura.
- `vtt-carga.js`: carrega mapa, Forjas, Laboratório e IA sob demanda.
- `fm-ext.js`: registro de extensões e o `fmLog` de erros.
- `DESIGN.md`, `ds.css` e `ds-telas.css`: sistema visual.
- `obr/` e `obr-src/`: extensão do Owlbear Rodeo (o build está em `obr/`, o código-fonte em `obr-src/`).
- `functions/`: login com Discord (Cloud Functions, opcional).
- `CONTRIBUINDO.md`: como contribuir.

## Licença e direitos
- O **código** deste repositório está sob a licença MIT (veja `LICENSE`).
- As **regras, textos e tabelas** de Feiticeiros & Maldições pertencem aos seus autores. Eles aparecem aqui só para o site funcionar e **não** estão cobertos pela licença MIT.
- As **ilustrações de personagens** (Jujutsu Kaisen, de Gege Akutami / Shueisha) **não** fazem parte deste repositório. Sem elas, o site usa espaços vazios no lugar das imagens.
- Bibliotecas de terceiros em `lib/` mantêm as próprias licenças: pdf.js (Apache-2.0), mammoth (BSD-2-Clause), marked (MIT), DOMPurify (Apache-2.0 / MPL-2.0), SheetJS (Apache-2.0) e qrcode (MIT).

Este é um projeto de fã, sem fins lucrativos e sem vínculo com os detentores de Jujutsu Kaisen.

<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>
<template>
  <section class="abre">
    <h1>Fichas de Feiticeiros &amp; Maldições</h1>
    <p class="lead">Crie seu feiticeiro pelo Livro de Regras 2.5.2 e jogue com a ficha ao lado do documento da sua homebrew, seja PDF, Google Drive ou Docs.</p>
    <RouterLink class="btn pri" to="/personagens">Ver meus personagens</RouterLink>
    <RouterLink class="btn trazer" to="/trazer-fichas">Trazer fichas do site antigo</RouterLink>
  </section>
</template>
<style scoped>
.trazer{margin-left:var(--e-2)}
@media (max-width:560px){.trazer{margin:var(--e-2) 0 0}}
.abre{max-width:62ch;padding:var(--e-6) 0}
.lead{font-size:var(--t-4);color:var(--tx2);margin:0 0 var(--e-5)}
</style>

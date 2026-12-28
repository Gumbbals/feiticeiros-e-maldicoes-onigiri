<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router';
</script>
<template>
  <a class="pular" href="#conteudo">Pular para o conteúdo</a>
  <header class="topo">
    <RouterLink to="/" class="marca">
      <span class="selo" aria-hidden="true">呪</span><span>F&amp;M <small>Onigiri</small><span class="sr">, página inicial</span></span>
    </RouterLink>
    <nav aria-label="Principal">
      <RouterLink to="/personagens">Personagens</RouterLink>
    </nav>
  </header>
  <main id="conteudo" tabindex="-1"><RouterView /></main>
  <footer class="rodape muted">
    Feiticeiros &amp; Maldições pertence aos seus autores. Site de fã, sem fins lucrativos.
  </footer>
</template>
<style scoped>
.topo{display:flex;align-items:center;gap:var(--e-5);padding:0 var(--e-4);min-height:56px;background:var(--marca);color:var(--marca-tx)}
.marca{display:flex;align-items:center;gap:var(--e-2);color:inherit;text-decoration:none;font:700 var(--t-5) var(--f-disp)}
.marca small{font-weight:400;color:var(--marca-tx2)}
.selo{display:grid;place-items:center;width:32px;height:32px;border-radius:var(--r-1);background:var(--acento);color:#fff;font-size:var(--t-4)}
nav{display:flex;gap:var(--e-4)}
nav a{color:var(--marca-tx);text-decoration:none;min-height:44px;display:flex;align-items:center;border-bottom:3px solid transparent}
nav a.router-link-active{border-bottom-color:var(--marca-tx2)}
main{padding:var(--e-5) var(--e-4);max-width:1400px;margin:0 auto;outline:none}
.rodape{padding:var(--e-5) var(--e-4);font-size:var(--t-2);text-align:center}
</style>

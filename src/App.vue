<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router';
import { onMounted, ref } from 'vue';
const aviso = ref(localStorage.getItem('fm-aviso') ?? '');
/* fica guardado até a pessoa responder: a troca do cache antigo recarrega a página logo na primeira visita */
const avisar = (t: string) => { aviso.value = t; localStorage.setItem('fm-aviso', t); };
const visto = () => { aviso.value = ''; localStorage.removeItem('fm-aviso'); };
/* quem usou o site antigo neste navegador: copia tudo para cá uma vez, sem apagar nada, e avisa */
onMounted(async () => {
  try {
    if (location.hash.startsWith('#migrar=')) {
      const m = await import('./migracao/importar'), r = await m.importarDoLink(location.hash.slice(8), document.referrer);
      history.replaceState(history.state, '', location.pathname);
      avisar(r ? `Trouxemos ${r.guardadas} item(ns) do endereço antigo para este navegador. Baixe uma cópia para não depender só dele.` : 'Este link não veio do endereço antigo do site, então nada foi trazido.');
      return;
    }
    if (localStorage.getItem('fm-trazido') || !(localStorage.getItem('fm:dev') || localStorage.getItem('fm:ns') || localStorage.getItem('santuario:v1'))) return;
    const { importarDoNavegador } = await import('./migracao/importar');
    const r = await importarDoNavegador();
    localStorage.setItem('fm-trazido', String(Date.now()));
    const conta = (localStorage.getItem('fm:ns') ?? '').startsWith('u-');
    avisar((r.guardadas ? `Copiamos ${r.guardadas} item(ns) do site antigo para este navegador.` : 'O site mudou.') + (conta || !r.guardadas ? ' Entre na sua conta para trazer também o que estava nela.' : ' Baixe uma cópia para não depender só dele.'));
  } catch (e) { console.error('[trazer]', e); aviso.value = 'Suas fichas do site antigo continuam intactas, mas a cópia automática falhou.'; }
});
</script>
<template>
  <a class="pular" href="#conteudo">Pular para o conteúdo</a>
  <header class="topo">
    <RouterLink to="/" class="marca">
      <span class="selo" aria-hidden="true">呪</span><span>F&amp;M <small>Onigiri</small><span class="sr">, página inicial</span></span>
    </RouterLink>
    <nav aria-label="Principal">
      <RouterLink to="/personagens">Personagens</RouterLink>
      <RouterLink to="/acervo">Acervo</RouterLink>
    </nav>
  </header>
  <div v-if="aviso" class="migra" role="status"><span>{{ aviso }}</span><RouterLink class="btn peq" to="/trazer-fichas" @click="visto">Conferir e baixar cópia</RouterLink><button class="btn peq" type="button" @click="visto">Fechar aviso</button></div>
  <main id="conteudo" tabindex="-1"><RouterView /></main>
  <footer class="rodape muted">
    Feiticeiros &amp; Maldições pertence aos seus autores. Site de fã, sem fins lucrativos.
  </footer>
</template>
<style scoped>
.migra{display:flex;flex-wrap:wrap;align-items:center;gap:var(--e-3);padding:var(--e-3) var(--e-4);background:var(--aviso-fundo);color:var(--tx)}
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

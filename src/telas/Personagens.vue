<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { dados } from '../dados/adaptador';
import { novoPersonagem, calcular, type Personagem } from '../regras/personagem';
import { ESPECIALIZACOES, ORIGENS } from '../regras/base';

const lista = ref<Personagem[] | null>(null);
const router = useRouter();
onMounted(async () => { lista.value = await (await dados()).listarPersonagens(); });
async function criar() {
  const p = novoPersonagem(); p.nome = 'Novo feiticeiro';
  await (await dados()).salvarPersonagem(p);
  await router.push({ name: 'personagem', params: { id: p.id } });
}
const resumo = (p: Personagem) => {
  const k = calcular(p);
  return `${p.origem === 'homebrew' ? 'Homebrew' : ORIGENS[p.origem].n} · ${ESPECIALIZACOES[p.niveis[0]].n} · nível ${k.n}`;
};
</script>
<template>
  <div class="cab">
    <h1>Personagens</h1>
    <button class="btn pri" type="button" @click="criar">Criar personagem</button>
  </div>
  <p v-if="lista === null" class="muted" role="status">Carregando…</p>
  <div v-else-if="!lista.length" class="bloco vazio">
    <h2>Nenhum personagem ainda</h2>
    <p>Comece pelo botão "Criar personagem". A ficha fica salva neste navegador.</p>
  </div>
  <ul v-else class="grade" aria-label="Seus personagens">
    <li v-for="p in lista" :key="p.id" class="bloco">
      <RouterLink :to="{ name: 'personagem', params: { id: p.id } }" class="nome">{{ p.nome || 'Sem nome' }}</RouterLink>
      <span class="muted">{{ resumo(p) }}</span>
    </li>
  </ul>
</template>
<style scoped>
.cab{display:flex;align-items:center;justify-content:space-between;gap:var(--e-4);flex-wrap:wrap;margin-bottom:var(--e-4)}
.cab h1{margin:0}
.grade{list-style:none;padding:0;margin:0;display:grid;gap:var(--e-3);grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}
.grade li{display:flex;flex-direction:column;gap:var(--e-1)}
.nome{font:700 var(--t-5) var(--f-disp);text-decoration:none}
.vazio{max-width:60ch}
</style>

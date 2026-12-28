<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { idb } from '../dados/idb';
import Antigo from '../componentes/Antigo.vue';
type Obj = Record<string, unknown>;
const todas = ref<Obj[] | null>(null), tipo = ref('todos'), abertas = ref(new Set<string>());
const NOMES: Record<string, string> = { char: 'Personagens', threat: 'Ameaças', summon: 'Invocações', campaign: 'Campanhas', mapa: 'Mapas', meta: 'Preferências e documentos gerais' };
onMounted(async () => { todas.value = await idb.todos<Obj>('antigas'); });
const tipos = computed(() => [...new Set((todas.value ?? []).map(e => String(e.kind)))]);
const lista = computed(() => (todas.value ?? []).filter(e => tipo.value === 'todos' || e.kind === tipo.value).sort((a, b) => String(a.nome ?? '').localeCompare(String(b.nome ?? ''), 'pt-BR')));
const abre = (e: Event, id: string) => { if ((e.target as HTMLDetailsElement).open) abertas.value.add(id); };
</script>
<template>
  <h1>Acervo do site antigo</h1>
  <p>Tudo o que você trouxe, como estava, para consulta. Fica guardado neste navegador.</p>
  <p v-if="todas && !todas.length">Ainda não há nada aqui. <RouterLink to="/trazer-fichas">Trazer do site antigo</RouterLink>.</p>
  <label v-if="tipos.length" class="campo filtro">Mostrar<select v-model="tipo"><option value="todos">Tudo ({{ todas?.length }})</option><option v-for="t in tipos" :key="t" :value="t">{{ NOMES[t] ?? t }}</option></select></label>
  <details v-for="e in lista" :key="String(e.id)" class="bloco item" @toggle.self="abre($event, String(e.id))">
    <summary>{{ e.nome || NOMES[String(e.kind)] || 'Sem nome' }} <span class="muted">{{ NOMES[String(e.kind)] ?? e.kind }}</span></summary>
    <Antigo v-if="abertas.has(String(e.id))" :valor="e" />
  </details>
</template>
<style scoped>
.filtro{max-width:320px;margin-bottom:var(--e-3)}
.item{margin-bottom:var(--e-2)}
summary{min-height:44px;cursor:pointer;font-weight:600;display:flex;align-items:center;gap:var(--e-2);flex-wrap:wrap}
</style>

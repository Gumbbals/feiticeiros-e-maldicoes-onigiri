<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { idb } from '../dados/idb';
import { dados } from '../dados/adaptador';
import { novoPersonagem, calcular, type Personagem } from '../regras/personagem';
import { ESPECIALIZACOES, ORIGENS } from '../regras/base';
import { paraArquivo, baixar, deArquivo } from '../dados/exportar';

const lista = ref<Personagem[] | null>(null);
const router = useRouter();
onMounted(async () => { lista.value = await (await dados()).listarPersonagens(); });
async function criar() {
  const p = novoPersonagem(); p.nome = 'Novo feiticeiro';
  await (await dados()).salvarPersonagem(p);
  await router.push({ name: 'personagem', params: { id: p.id } });
}
const msg = ref('');
async function exportar() { const l = await (await dados()).listarPersonagens(); const antigas = await idb.todos<{ id: string }>('antigas'); baixar(paraArquivo(l, antigas), `fichas-fm-${new Date().toISOString().slice(0, 10)}.json`); msg.value = `${l.length} ficha(s) exportada(s).`; }
async function importar(e: Event) {
  const arq = (e.target as HTMLInputElement).files?.[0]; (e.target as HTMLInputElement).value = ''; if (!arq) return;
  try { const d = await dados(); const ids = new Set((await d.listarPersonagens()).map(x => x.id));
    const r = deArquivo(await arq.text(), ids); for (const f of r.fichas) await d.salvarPersonagem(f); for (const a of r.antigas) if (!await idb.get('antigas', String(a.id))) await idb.put('antigas', String(a.id), a);
    lista.value = await d.listarPersonagens(); msg.value = `${r.fichas.length} ficha(s) importada(s)${r.recusadas ? `; ${r.recusadas} recusada(s) por estarem quebradas` : ''}.`;
  } catch (er) { msg.value = (er as Error).message; }
}
const resumo = (p: Personagem) => {
  const k = calcular(p);
  return `${p.origem === 'homebrew' ? 'Homebrew' : ORIGENS[p.origem].n} · ${ESPECIALIZACOES[p.niveis[0]].n} · nível ${k.n}`;
};
</script>
<template>
  <div class="cab">
    <h1>Personagens</h1>
    <div class="acoes">
      <button class="btn pri" type="button" @click="criar">Criar personagem</button>
      <button class="btn" type="button" :disabled="!lista?.length" @click="exportar">Exportar fichas</button>
      <label class="btn">Importar fichas<input class="sr" type="file" accept=".json,application/json" @change="importar"></label>
    </div>
  </div>
  <p v-if="msg" class="aviso info" role="status">{{ msg }}</p>
  <p v-if="lista === null" class="muted" role="status">Carregando…</p>
  <div v-else-if="!lista.length" class="bloco vazio">
    <h2>Nenhum personagem ainda</h2>
    <p>Comece pelo botão "Criar personagem". A ficha fica salva neste navegador.</p>
    <p>Usava o site antigo? <RouterLink to="/trazer-fichas">Traga as fichas do site antigo</RouterLink>.</p>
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
.acoes{display:flex;gap:var(--e-2);flex-wrap:wrap}
.grade{list-style:none;padding:0;margin:0;display:grid;gap:var(--e-3);grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}
.grade li{display:flex;flex-direction:column;gap:var(--e-1)}
.nome{font:700 var(--t-5) var(--f-disp);text-decoration:none}
.vazio{max-width:60ch}
</style>

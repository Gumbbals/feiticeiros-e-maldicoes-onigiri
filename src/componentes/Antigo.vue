<script setup lang="ts">
/* Mostra, só para leitura, qualquer dado do site antigo que ainda não tem tela própria. */
defineOptions({ name: 'DadoAntigo' });
defineProps<{ valor: unknown }>();
const NOMES: Record<string, string> = { habs: 'Habilidades', talentos: 'Talentos', aptidoes: 'Aptidões', tecnica: 'Técnica', ataques: 'Ataques', inv: 'Inventário', votos: 'Votos', treinos: 'Treinos',
  aspectos: 'Aspectos', docs: 'Documentos', oficio: 'Ofício', avatar: 'Retrato', dominio: 'Domínio', notas: 'Notas', nome: 'Nome', n: 'Nome', t: 'Texto', func: 'Funcionamento', texto: 'Texto', desc: 'Descrição' };
const TECNICOS = new Set(['id', 'kind', 'updated', 'step', 'done', 'modo', 'sh', 'rev', 'dev']);
const cheio = (v: unknown): boolean => v != null && v !== '' && v !== false && !(typeof v === 'object' && !Object.values(v).some(cheio));
const itens = (v: unknown) => Object.entries(v as object).filter(([k, x]) => !TECNICOS.has(k) && cheio(x));
const rotulo = (k: string, v: unknown, pai: unknown) => Array.isArray(pai)
  ? String((v as Record<string, unknown>)?.nome || (v as Record<string, unknown>)?.n || `${+k + 1}`) : NOMES[k] ?? k.charAt(0).toUpperCase() + k.slice(1);
</script>
<template>
  <img v-if="typeof valor === 'string' && valor.startsWith('data:image/')" :src="valor" alt="Imagem da ficha antiga" loading="lazy">
  <span v-else-if="typeof valor !== 'object'" class="txt">{{ valor === true ? 'sim' : valor }}</span>
  <div v-else class="lista">
    <template v-for="[k, v] in itens(valor)" :key="k">
      <details v-if="typeof v === 'object'"><summary>{{ rotulo(k, v, valor) }}</summary><DadoAntigo :valor="v" /></details>
      <div v-else class="par"><span class="muted">{{ rotulo(k, v, valor) }}</span><DadoAntigo :valor="v" /></div>
    </template>
  </div>
</template>
<style scoped>
img{max-width:min(100%,280px);height:auto}
.txt{white-space:pre-wrap;overflow-wrap:anywhere}
.lista{display:flex;flex-direction:column;gap:var(--e-1);min-width:0}
summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600}
summary::before{content:"+";width:1.2em}
details[open]>summary::before{content:"−"}
details>.lista{padding-left:var(--e-3);border-left:2px solid var(--linha)}
.par{display:flex;flex-direction:column}
.par>.muted{font-size:var(--t-2)}
</style>

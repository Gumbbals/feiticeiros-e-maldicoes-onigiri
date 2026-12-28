<script setup lang="ts">
import type { Derivado } from '../regras/personagem';
defineProps<{ rotulo: string; d: Derivado; sinal?: boolean }>();
const fmt = (v: number, s?: boolean) => (s && v >= 0 ? '+' : '') + (v < 0 ? '−' + Math.abs(v) : String(v));
</script>
<template>
  <details class="numero">
    <summary><span class="rot">{{ rotulo }}</span><span class="num val">{{ fmt(d.total, sinal) }}</span></summary>
    <ul>
      <li v-for="(p, i) in d.parcelas" :key="i"><span>{{ p[0] }}</span><span class="num">{{ fmt(p[1], i > 0 || sinal) }}</span><small v-if="p[2] && p[2] !== 'base'" class="muted">{{ p[2] }}</small></li>
    </ul>
  </details>
</template>
<style scoped>
.numero{background:var(--poco);border-radius:var(--r-1)}
summary{display:flex;justify-content:space-between;align-items:baseline;gap:var(--e-2);padding:var(--e-2) var(--e-3);cursor:pointer;min-height:44px;list-style:none}
summary::-webkit-details-marker{display:none}
.rot{font-size:var(--t-2);color:var(--tx2)}
.val{font-size:var(--t-6)}
ul{list-style:none;margin:0;padding:0 var(--e-3) var(--e-2);font-size:var(--t-2)}
li{display:grid;grid-template-columns:1fr auto;gap:0 var(--e-2)}
li small{grid-column:1/-1}
</style>

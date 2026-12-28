<script setup lang="ts">
/* Visor de PDF com pdf.js (Apache-2.0): página, zoom e busca de texto. Carregado só quando um PDF é aberto. */
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import type { PDFDocumentProxy } from 'pdfjs-dist';
const props = defineProps<{ fonte: string | ArrayBuffer; pagina?: number }>();
const emit = defineEmits<{ pagina: [n: number] }>();
const tela = ref<HTMLCanvasElement | null>(null);
const doc = shallowRef<PDFDocumentProxy | null>(null);
const pag = ref(props.pagina ?? 1), zoom = ref(1.2), erro = ref(''), busca = ref(''), achadas = ref<number[]>([]);
let tarefa: { cancel(): void } | null = null;
async function carrega() {
  erro.value = '';
  try {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href;
    const dadosPdf = typeof props.fonte === 'string' ? { url: props.fonte } : { data: new Uint8Array(props.fonte.slice(0)) };
    doc.value = await pdfjs.getDocument(dadosPdf).promise;
    pag.value = Math.min(Math.max(1, pag.value), doc.value.numPages);
    await desenha();
  } catch (e) {
    erro.value = 'Não deu para abrir este PDF. Se for um link de outro site, ele pode bloquear a leitura: baixe o arquivo e envie por "Enviar arquivo".';
    console.error('[visor-pdf]', e);
  }
}
async function desenha() {
  if (!doc.value || !tela.value) return;
  tarefa?.cancel();
  const p = await doc.value.getPage(pag.value), vp = p.getViewport({ scale: zoom.value * (window.devicePixelRatio || 1) });
  const c = tela.value; c.width = vp.width; c.height = vp.height; c.style.width = vp.width / (window.devicePixelRatio || 1) + 'px';
  const t = p.render({ canvasContext: c.getContext('2d')!, viewport: vp }); tarefa = t;
  try { await t.promise; } catch { /* página trocada no meio do desenho */ }
  emit('pagina', pag.value);
}
async function procurar() {
  if (!doc.value || !busca.value.trim()) { achadas.value = []; return; }
  const q = busca.value.trim().toLocaleLowerCase('pt-BR'), r: number[] = [];
  for (let i = 1; i <= doc.value.numPages; i++) {
    const t = await (await doc.value.getPage(i)).getTextContent();
    if (t.items.map(x => ('str' in x ? x.str : '')).join(' ').toLocaleLowerCase('pt-BR').includes(q)) r.push(i);
  }
  achadas.value = r; if (r.length) { pag.value = r[0]; await desenha(); }
}
const vai = async (n: number) => { if (!doc.value) return; pag.value = Math.min(Math.max(1, n), doc.value.numPages); await desenha(); };
watch(() => props.fonte, carrega, { immediate: true });
watch(() => props.pagina, n => { if (n && n !== pag.value) void vai(n); });
watch(zoom, desenha);
onBeforeUnmount(() => { tarefa?.cancel(); void doc.value?.destroy(); });
</script>
<template>
  <div class="visor">
    <div class="barra" role="toolbar" aria-label="Controles do PDF">
      <button class="btn peq" type="button" :disabled="pag <= 1" @click="vai(pag - 1)" aria-label="Página anterior">‹</button>
      <label class="pg">Página <input type="number" :value="pag" min="1" :max="doc?.numPages ?? 1" @change="vai(+($event.target as HTMLInputElement).value)"> de {{ doc?.numPages ?? '…' }}</label>
      <button class="btn peq" type="button" :disabled="!doc || pag >= doc.numPages" @click="vai(pag + 1)" aria-label="Próxima página">›</button>
      <label class="sr" for="zoom-pdf">Zoom</label>
      <select id="zoom-pdf" v-model.number="zoom"><option :value="0.8">80%</option><option :value="1.2">120%</option><option :value="1.6">160%</option><option :value="2">200%</option></select>
      <form class="busca" role="search" @submit.prevent="procurar">
        <label class="sr" for="busca-pdf">Procurar no PDF</label>
        <input id="busca-pdf" v-model="busca" type="search" placeholder="Procurar no PDF">
        <button class="btn peq" type="submit">Procurar</button>
      </form>
    </div>
    <p v-if="achadas.length" class="achadas" role="status">Encontrado nas páginas:
      <button v-for="n in achadas" :key="n" type="button" class="lk" @click="vai(n)">{{ n }}</button></p>
    <p v-if="erro" class="aviso aviso" role="alert">{{ erro }}</p>
    <div class="folha"><canvas ref="tela" :aria-label="`Página ${pag} do PDF`" role="img"></canvas></div>
  </div>
</template>
<style scoped>
.visor{display:flex;flex-direction:column;height:100%;min-height:0}
.barra{display:flex;flex-wrap:wrap;gap:var(--e-2);align-items:center;padding-bottom:var(--e-2)}
.pg input{width:4.5em;min-height:36px}
select,.busca input{min-height:36px;border:1px solid var(--borda);border-radius:var(--r-1);background:var(--sup);color:var(--tx)}
.busca{display:flex;gap:var(--e-1);flex:1;min-width:200px}.busca input{flex:1;padding:0 var(--e-2)}
.achadas{font-size:var(--t-2);margin:0 0 var(--e-2)}
.lk{background:none;border:0;color:var(--pri-txt);text-decoration:underline;cursor:pointer;min-height:32px;min-width:32px}
.folha{flex:1;overflow:auto;background:var(--poco);border-radius:var(--r-1);padding:var(--e-2);min-height:0}
canvas{display:block;margin:0 auto;background:#fff;max-width:none}
</style>

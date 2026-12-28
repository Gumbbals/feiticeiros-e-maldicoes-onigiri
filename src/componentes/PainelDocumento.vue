<script setup lang="ts">
/* Painel "Documento": a homebrew externa ao lado da ficha. Aceita link (PDF, Google Drive, Google Docs/Sheets/Slides)
   e arquivo enviado (PDF, .docx, .md, .txt). Arquivos enviados ficam só neste navegador (IndexedDB). */
import { computed, defineAsyncComponent, ref, watch } from 'vue';
import DOMPurify from 'dompurify';
import { idb } from '../dados/idb';
import { reconhecerLink, tipoDoArquivo } from '../documentos/fontes';
import type { Documento } from '../regras/personagem';

const VisorPdf = defineAsyncComponent(() => import('./VisorPdf.vue'));
const docs = defineModel<Documento[]>({ required: true });
const ativo = ref(0), link = ref(''), msg = ref(''), conteudo = ref<string | ArrayBuffer | null>(null), html = ref('');
const atual = computed(() => docs.value[ativo.value]);
const uid = () => Math.random().toString(36).slice(2, 12);

function adicionarLink() {
  msg.value = '';
  const f = reconhecerLink(link.value);
  if (!f) { msg.value = 'Cole um endereço que comece com https://'; return; }
  if (f.tipo === 'link') { msg.value = f.motivo ?? ''; }
  const titulo = f.tipo === 'gdoc' ? 'Documento do Google' : f.tipo === 'drive' ? 'Arquivo do Drive' : decodeURIComponent(new URL(f.url).pathname.split('/').pop() || 'Documento');
  const novos = [...docs.value, { id: uid(), titulo, tipo: f.tipo, url: f.incorporar ?? f.url }];
  docs.value = novos; ativo.value = novos.length - 1; link.value = '';
}
async function enviar(e: Event) {
  msg.value = '';
  const arq = (e.target as HTMLInputElement).files?.[0]; (e.target as HTMLInputElement).value = '';
  if (!arq) return;
  const tipo = tipoDoArquivo(arq.name, arq.type);
  if (!tipo) { msg.value = 'Envie um PDF, .docx, .md ou .txt.'; return; }
  if (arq.size > 80 * 1024 * 1024) { msg.value = 'Arquivo grande demais (máximo 80 MB).'; return; }
  const id = uid();
  await idb.put('arquivos', id, { nome: arq.name, tipo, dados: await arq.arrayBuffer() });
  const novos = [...docs.value, { id, titulo: arq.name.replace(/\.[^.]+$/, ''), tipo, local: id }];
  docs.value = novos; ativo.value = novos.length - 1;
}
function remover(i: number) {
  const d = docs.value[i]; if (d.local) void idb.del('arquivos', d.local);
  const novos = docs.value.filter((_, j) => j !== i); docs.value = novos; ativo.value = Math.max(0, Math.min(ativo.value, novos.length - 1));
}
watch(() => atual.value && `${atual.value.id}|${atual.value.url ?? ''}|${atual.value.local ?? ''}`, async () => {
  const d = atual.value; conteudo.value = null; html.value = '';
  if (!d) return;
  try {
    let buf: ArrayBuffer | null = null;
    if (d.local) { const a = await idb.get<{ dados: ArrayBuffer }>('arquivos', d.local); if (!a) { msg.value = 'Este arquivo foi enviado em outro navegador e não está aqui. Envie de novo.'; return; } buf = a.dados; }
    if (d.tipo === 'pdf') conteudo.value = buf ?? d.url ?? null;
    else if (d.tipo === 'docx' || d.tipo === 'texto') {
      buf ??= await (await fetch(d.url!)).arrayBuffer();
      if (d.tipo === 'docx') { const mammoth = await import('mammoth'); html.value = DOMPurify.sanitize((await mammoth.convertToHtml({ arrayBuffer: buf })).value); }
      else { const t = new TextDecoder().decode(buf); const el = document.createElement('pre'); el.textContent = t; html.value = el.outerHTML; }
    }
  } catch (e) { msg.value = 'Não deu para abrir este documento.'; console.error('[painel-documento]', e); }
}, { immediate: true });
const mudaPagina = (n: number) => { const d = atual.value; if (d && d.pagina !== n) docs.value = docs.value.map(x => x.id === d.id ? { ...x, pagina: n } : x); };
</script>
<template>
  <section class="painel" aria-labelledby="titulo-doc">
    <h2 id="titulo-doc" class="sr">Documento da homebrew</h2>
    <div class="abas" role="tablist" aria-label="Documentos ligados à ficha">
      <span v-for="(d, i) in docs" :key="d.id" class="aba-c">
        <button role="tab" type="button" :aria-selected="i === ativo" class="aba" @click="ativo = i">{{ d.titulo }}</button>
        <button type="button" class="x" :aria-label="`Remover ${d.titulo}`" @click="remover(i)">×</button>
      </span>
    </div>
    <form class="add" @submit.prevent="adicionarLink">
      <label class="sr" for="link-doc">Link do PDF, Drive ou Docs</label>
      <input id="link-doc" v-model="link" type="url" inputmode="url" placeholder="Cole o link do PDF, Drive ou Docs">
      <button class="btn peq" type="submit">Ligar</button>
      <label class="btn peq">Enviar arquivo<input class="sr" type="file" accept=".pdf,.docx,.md,.txt,application/pdf" @change="enviar"></label>
    </form>
    <p v-if="msg" class="aviso aviso" role="status">{{ msg }}</p>
    <div v-if="!atual" class="vazio muted">
      <p>Ligue aqui o documento da sua homebrew para ler ao lado da ficha. Links do Google Drive e Docs precisam estar compartilhados como "qualquer pessoa com o link".</p>
    </div>
    <div v-else class="corpo">
      <VisorPdf v-if="atual.tipo === 'pdf' && conteudo" :fonte="conteudo" :pagina="atual.pagina" @pagina="mudaPagina" />
      <iframe v-else-if="atual.tipo === 'drive' || atual.tipo === 'gdoc'" :src="atual.url" :title="atual.titulo" loading="lazy" referrerpolicy="no-referrer" allow="fullscreen"></iframe>
      <!-- eslint-disable-next-line vue/no-v-html -- conteúdo passado pelo DOMPurify -->
      <article v-else-if="html" class="texto" v-html="html"></article>
      <p v-else-if="atual.tipo === 'link'"><a :href="atual.url" target="_blank" rel="noopener noreferrer">Abrir {{ atual.titulo }} numa aba nova</a></p>
    </div>
    <p v-if="atual?.local" class="muted nota">Este arquivo está guardado só neste navegador.</p>
  </section>
</template>
<style scoped>
.painel{display:flex;flex-direction:column;gap:var(--e-2);height:100%;min-height:0}
.abas{display:flex;gap:var(--e-1);flex-wrap:wrap}
.aba-c{display:flex;align-items:center;border:1px solid var(--linha);border-radius:var(--r-1);background:var(--poco)}
.aba{background:none;border:0;padding:0 var(--e-3);min-height:40px;color:var(--tx);cursor:pointer;max-width:22ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.aba[aria-selected=true]{font-weight:700;box-shadow:inset 0 -3px 0 var(--pri)}
.x{background:none;border:0;min-width:40px;min-height:40px;cursor:pointer;color:var(--tx2);font-size:var(--t-4)}
.add{display:flex;gap:var(--e-2);flex-wrap:wrap}
.add input[type=url]{flex:1;min-width:200px;min-height:36px;padding:0 var(--e-2);border:1px solid var(--borda);border-radius:var(--r-1);background:var(--sup);color:var(--tx)}
.corpo{flex:1;min-height:0;display:flex;flex-direction:column}
iframe{flex:1;width:100%;min-height:60vh;border:1px solid var(--linha);border-radius:var(--r-1);background:#fff}
.texto{overflow:auto;max-height:75vh;padding:var(--e-3);background:var(--poco);border-radius:var(--r-1)}
.vazio{padding:var(--e-4);border:1px dashed var(--borda);border-radius:var(--r-2)}
.nota{font-size:var(--t-1);margin:0}
</style>

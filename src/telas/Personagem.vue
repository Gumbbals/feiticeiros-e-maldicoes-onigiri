<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { dados } from '../dados/adaptador';
import { calcular, avisos, acessoFeitico, cotaFeiticos, type Personagem, type Derivado } from '../regras/personagem';
import { ATRIBUTOS, ESPECIALIZACOES, ORIGENS, CONDICOES, CUSTO_FEITICO, type Especializacao } from '../regras/base';
import Numero from '../componentes/Numero.vue';
import Antigo from '../componentes/Antigo.vue';
import PainelDocumento from '../componentes/PainelDocumento.vue';

const props = defineProps<{ id: string }>();
const router = useRouter();
const p = ref<Personagem | null>(null), naoAchou = ref(false), salvo = ref<'salvo' | 'salvando' | 'erro'>('salvo');
const k = computed(() => p.value ? calcular(p.value) : null);
const lista = computed(() => p.value && k.value ? avisos(p.value, k.value) : []);
let parar: (() => void) | null = null, espera: ReturnType<typeof setTimeout> | undefined, gravando = false, apagado = false;

onMounted(async () => {
  const d = await dados();
  const inicial = await d.lerPersonagem(props.id);
  if (!inicial) { naoAchou.value = true; return; }
  p.value = inicial;
  parar = d.observarPersonagem(props.id, novo => { if (novo && !gravando && novo.atualizado > (p.value?.atualizado ?? 0)) p.value = novo; });
});
const descarrega = () => { if (espera) { clearTimeout(espera); espera = undefined; void grava(); } };
window.addEventListener('pagehide', descarrega);
onBeforeUnmount(() => { parar?.(); window.removeEventListener('pagehide', descarrega); descarrega(); });
async function grava() {
  if (!p.value || apagado) return; gravando = true; salvo.value = 'salvando';
  try { await (await dados()).salvarPersonagem(p.value); salvo.value = 'salvo'; } catch (e) { salvo.value = 'erro'; console.error('[ficha]', e); } finally { gravando = false; }
}
watch(p, () => { if (!p.value || apagado) return; salvo.value = 'salvando'; clearTimeout(espera); espera = setTimeout(() => { espera = undefined; void grava(); }, 500); }, { deep: true });

/* rolagens: d20 + bônus, com vantagem e desvantagem; histórico curto */
type Rol = { rotulo: string; dados: number[]; usado: number; bonus: number; total: number; modo: string; quando: number };
const rolagens = ref<Rol[]>([]), modo = ref<'normal' | 'vantagem' | 'desvantagem'>('normal');
const d20 = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return 1 + (a[0] % 20); };
function rolar(rotulo: string, d: Derivado) {
  const qt = modo.value === 'normal' ? 1 : 2, ds = Array.from({ length: qt }, d20);
  const usado = modo.value === 'vantagem' ? Math.max(...ds) : modo.value === 'desvantagem' ? Math.min(...ds) : ds[0];
  rolagens.value = [{ rotulo, dados: ds, usado, bonus: d.total, total: usado + d.total, modo: modo.value, quando: Date.now() }, ...rolagens.value].slice(0, 30);
}
const sig = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v);

function nivelMais(s: Especializacao) { if (p.value && p.value.niveis.length < 20) p.value.niveis.push(s); }
function nivelMenos() { if (p.value && p.value.niveis.length > 1) p.value.niveis.pop(); }
function addFeitico() { p.value?.feiticos.push({ nome: '', nivel: 1, pe: CUSTO_FEITICO[1] }); }
const pvAtual = computed({ get: () => p.value?.atual.pv ?? k.value?.pv.total ?? 0, set: v => { if (p.value) p.value.atual.pv = v; } });
const peAtual = computed({ get: () => p.value?.atual.pe ?? k.value?.pe.total ?? 0, set: v => { if (p.value) p.value.atual.pe = v; } });

/* painel do documento ao lado: divisor arrastável e por teclado */
const largura = ref(Number(localStorage.getItem('fm-painel') ?? 45));
watch(largura, v => localStorage.setItem('fm-painel', String(v)));
function arrasta(e: PointerEvent) {
  const alvo = (e.currentTarget as HTMLElement).parentElement!; const r = alvo.getBoundingClientRect();
  const mover = (ev: PointerEvent) => { largura.value = Math.round(Math.min(70, Math.max(25, 100 - ((ev.clientX - r.left) / r.width) * 100))); };
  const soltar = () => { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); };
  window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar);
}
const teclaDivisor = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') largura.value = Math.min(70, largura.value + 5); if (e.key === 'ArrowRight') largura.value = Math.max(25, largura.value - 5); };
const aba = ref<'ficha' | 'documento'>('ficha');
async function apagar() {
  if (!p.value || !confirm(`Apagar "${p.value.nome || 'sem nome'}"? Isso não tem volta.`)) return;
  apagado = true; clearTimeout(espera); espera = undefined;
  await (await dados()).apagarPersonagem(p.value.id); await router.push('/personagens');
}
</script>

<template>
  <div v-if="naoAchou" class="bloco"><h1>Ficha não encontrada</h1><p>Ela pode ter sido apagada ou estar em outro navegador.</p></div>
  <p v-else-if="!p || !k" role="status" class="muted">Carregando a ficha…</p>
  <div v-else class="ficha-tela">
    <div class="cab">
      <label class="nome"><span class="sr">Nome do personagem</span><input v-model="p.nome" placeholder="Nome do personagem"></label>
      <span class="estado muted" role="status" aria-live="polite">{{ salvo === 'salvo' ? 'Salvo' : salvo === 'salvando' ? 'Salvando…' : 'Não salvou: confira a conexão' }}</span>
      <div class="abas-m" role="tablist" aria-label="Ficha ou documento">
        <button role="tab" type="button" :aria-selected="aba === 'ficha'" @click="aba = 'ficha'">Ficha</button>
        <button role="tab" type="button" :aria-selected="aba === 'documento'" @click="aba = 'documento'">Documento</button>
      </div>
    </div>
    <div class="divide" :style="{ '--doc': largura + '%' }">
      <div class="col-ficha" :class="{ oculto: aba !== 'ficha' }">
        <section class="bloco topo" aria-label="Resumo">
          <div class="barra">
            <label class="campo">PV ({{ k.pv.total }} máx.)<input v-model.number="pvAtual" type="number" :max="k.pv.total + (p.atual.pvTemp || 0)"></label>
            <label class="campo">{{ k.nomeEnergia }} ({{ k.pe.total }} máx.)<input v-model.number="peAtual" type="number" :max="k.pe.total"></label>
            <span class="muted grau">{{ k.grau }} · nível {{ k.n }} · BT {{ sig(k.bt) }}</span>
          </div>
          <div class="nums">
            <Numero rotulo="PV máximo" :d="k.pv" /><Numero :rotulo="k.nomeEnergia + ' máximo'" :d="k.pe" /><Numero rotulo="Defesa" :d="k.defesa" />
            <Numero rotulo="Deslocamento (m)" :d="k.deslocamento" /><Numero rotulo="Iniciativa" :d="k.iniciativa" sinal /><Numero rotulo="Atenção" :d="k.atencao" />
            <Numero rotulo="CD de Técnica" :d="k.cdTecnica" /><Numero rotulo="Ataque de Técnica" :d="k.ataqueTecnica" sinal />
          </div>
        </section>

        <section class="bloco" aria-labelledby="h-rol">
          <h2 id="h-rol">Rolagens</h2>
          <fieldset class="modo"><legend class="sr">Modo da rolagem</legend>
            <label><input v-model="modo" type="radio" value="normal"> Normal</label>
            <label><input v-model="modo" type="radio" value="vantagem"> Vantagem</label>
            <label><input v-model="modo" type="radio" value="desvantagem"> Desvantagem</label>
          </fieldset>
          <div class="pericias">
            <button v-for="(d, nome) in k.pericias" :key="nome" type="button" class="per" @click="rolar(String(nome), d)">
              <span>{{ nome }}</span><span class="num">{{ sig(d.total) }}</span></button>
          </div>
          <h3>Testes de resistência</h3>
          <div class="pericias">
            <button v-for="(d, nome) in k.resistencias" :key="nome" type="button" class="per" @click="rolar(String(nome), d)">
              <span>{{ nome }}</span><span class="num">{{ sig(d.total) }}</span></button>
          </div>
          <ol class="hist" aria-label="Últimas rolagens" aria-live="polite">
            <li v-for="r in rolagens" :key="r.quando + r.rotulo">
              <strong>{{ r.rotulo }}</strong>: <span class="num tot" :class="{ crit: r.usado === 20, falha: r.usado === 1 }">{{ r.total }}</span>
              <span class="muted">(d20 {{ r.dados.join(' / ') }} {{ sig(r.bonus) }}{{ r.modo !== 'normal' ? ', ' + r.modo : '' }})</span>
            </li>
          </ol>
        </section>

        <section class="bloco" aria-labelledby="h-cond">
          <h2 id="h-cond">Condições</h2>
          <div class="chips"><label v-for="c in CONDICOES" :key="c" class="chip"><input v-model="p.conds" type="checkbox" :value="c">{{ c }}</label></div>
        </section>

        <section class="bloco" aria-labelledby="h-base">
          <h2 id="h-base">Origem, níveis e atributos</h2>
          <div class="linha">
            <label class="campo">Origem<select v-model="p.origem"><option v-for="(o, oid) in ORIGENS" :key="oid" :value="oid">{{ o.n }} (LR p.{{ o.pagina }})</option></select></label>
            <label v-if="p.origem === 'herdado'" class="campo">Clã<select v-model="p.cla"><option value="">Escolha</option><option v-for="c in ORIGENS.herdado.clas" :key="c">{{ c }}</option></select></label>
            <label class="campo">Método<select v-model="p.metodo"><option value="fixos">Valores fixos</option><option value="compra">Compra por pontos</option><option value="rolagem">Rolagem</option></select></label>
            <label class="campo">Vida por nível<select v-model="p.pvModo"><option value="max">Máximo do dado</option><option value="fixo">Valor fixo</option></select></label>
            <label class="campo">Atributo da técnica<select v-model="p.attrTec"><option v-for="[a, nome] in ATRIBUTOS" :key="a" :value="a">{{ nome }}</option></select></label>
          </div>
          <div class="atribs">
            <div v-for="[a, nome] in ATRIBUTOS" :key="a" class="atr">
              <label class="campo">{{ nome }}<input v-model.number="p.base[a]" type="number" min="1" max="30"></label>
              <label class="campo">Origem<input v-model.number="p.bonusOrigem[a]" type="number" min="0" max="5"></label>
              <span class="num tot">{{ k.A[a] }} <small class="muted">({{ sig(k.M[a]) }})</small></span>
            </div>
          </div>
          <h3>Níveis ({{ k.n }})</h3>
          <p class="muted">{{ p.niveis.map(s => ESPECIALIZACOES[s].n).join(' · ') }}</p>
          <div class="linha">
            <button v-for="(e, s) in ESPECIALIZACOES" :key="s" class="btn peq" type="button" @click="nivelMais(s)">+ {{ e.n }}</button>
            <button class="btn peq" type="button" :disabled="p.niveis.length <= 1" @click="nivelMenos">− último nível</button>
          </div>
        </section>

        <section class="bloco" aria-labelledby="h-feit">
          <h2 id="h-feit">Feitiços <small class="muted">{{ p.feiticos.length }} de {{ cotaFeiticos(p, k.n) }} · acesso até o Nível {{ acessoFeitico(p, k.n) }} (LR p.199)</small></h2>
          <div v-for="(f, i) in p.feiticos" :key="i" class="feit">
            <label class="campo">Nome<input v-model="f.nome"></label>
            <label class="campo">Nível<input v-model.number="f.nivel" type="number" min="0" max="5"></label>
            <label class="campo">PE<input v-model.number="f.pe" type="number" min="0"></label>
            <label class="campo regra">Regra própria (o que a Forja não calcula)<textarea v-model="f.regra" rows="2"></textarea></label>
            <button class="btn peq" type="button" @click="p.feiticos.splice(i, 1)">Remover</button>
          </div>
          <button class="btn" type="button" @click="addFeitico">Adicionar feitiço</button>
        </section>

        <section v-if="p.extras" class="bloco" aria-labelledby="h-ant">
          <h2 id="h-ant">Trazido do site antigo</h2>
          <p class="muted">Habilidades, técnica, ataques, inventário e o resto da sua ficha antiga, para consulta.</p>
          <Antigo :valor="p.extras" />
        </section>

        <section v-if="lista.length" class="bloco" aria-labelledby="h-av">
          <h2 id="h-av">Conferência das regras</h2>
          <ul class="avisos"><li v-for="(a, i) in lista" :key="i" class="aviso" :class="a[0]">{{ a[1] }}</li></ul>
        </section>
        <button class="btn" type="button" @click="apagar">Apagar personagem</button>
      </div>
      <div class="divisor" role="separator" aria-orientation="vertical" tabindex="0" :aria-valuenow="100 - largura" aria-valuemin="30" aria-valuemax="75"
           aria-label="Arraste para mudar a largura do documento" @pointerdown="arrasta" @keydown="teclaDivisor"></div>
      <aside class="col-doc bloco" :class="{ oculto: aba !== 'documento' }"><PainelDocumento v-model="p.docs" /></aside>
    </div>
  </div>
</template>

<style scoped>
.cab{display:flex;align-items:center;gap:var(--e-3);flex-wrap:wrap;margin-bottom:var(--e-3)}
.nome input{font:700 var(--t-6) var(--f-disp);border:0;border-bottom:2px solid var(--linha);background:transparent;color:var(--tx);min-height:48px;width:min(100%,24ch)}
.estado{font-size:var(--t-2)}
.abas-m{display:none;margin-left:auto}
.abas-m button{min-height:44px;padding:0 var(--e-3);border:1px solid var(--borda);background:var(--sup);color:var(--tx)}
.abas-m button[aria-selected=true]{background:var(--pri);color:var(--pri-tx);border-color:var(--pri)}
.divide{display:grid;grid-template-columns:minmax(0,1fr) 12px var(--doc);gap:0;align-items:start}
.col-ficha{display:flex;flex-direction:column;gap:var(--e-4);min-width:0}
.col-doc{position:sticky;top:var(--e-3);height:calc(100vh - 2 * var(--e-3));min-width:0}
.divisor{cursor:col-resize;align-self:stretch;margin:0 3px;border-radius:3px;background:var(--linha)}
.divisor:hover,.divisor:focus-visible{background:var(--pri)}
.barra{display:flex;gap:var(--e-3);flex-wrap:wrap;align-items:end;margin-bottom:var(--e-3)}
.barra input{width:8em}
.grau{margin-left:auto}
.nums{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:var(--e-2)}
.modo{border:0;padding:0;margin:0 0 var(--e-3);display:flex;gap:var(--e-4);flex-wrap:wrap}
.modo label{display:flex;align-items:center;gap:var(--e-1);min-height:44px}
.pericias{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:var(--e-1);margin-bottom:var(--e-3)}
.per{display:flex;justify-content:space-between;align-items:center;min-height:44px;padding:0 var(--e-3);border:1px solid var(--linha);border-radius:var(--r-1);background:var(--sup);color:var(--tx);cursor:pointer;font:var(--t-3) var(--f-texto)}
.per:hover{border-color:var(--pri-txt)}
.hist{list-style:none;padding:0;margin:0;max-height:220px;overflow:auto;font-size:var(--t-2)}
.tot{font-size:var(--t-5)}.crit{color:var(--acento)}.falha{color:var(--tx2)}
.chips{display:flex;flex-wrap:wrap;gap:var(--e-1)}
.chip{display:flex;align-items:center;gap:var(--e-1);min-height:40px;padding:0 var(--e-2);border:1px solid var(--linha);border-radius:999px;font-size:var(--t-2)}
.linha{display:flex;gap:var(--e-3);flex-wrap:wrap;align-items:end;margin-bottom:var(--e-3)}
.atribs{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:var(--e-3)}
.atr{display:grid;grid-template-columns:1fr 5em auto;gap:var(--e-2);align-items:end}
.feit{display:grid;grid-template-columns:2fr 5em 5em;gap:var(--e-2);align-items:end;padding:var(--e-2) 0;border-bottom:1px solid var(--linha)}
.feit .regra{grid-column:1/-1}
.avisos{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:var(--e-1)}
@media (max-width:900px){
  .abas-m{display:flex}
  .divide{grid-template-columns:1fr}
  .divisor{display:none}
  .col-doc{position:static;height:80vh}
  .oculto{display:none}
}
</style>

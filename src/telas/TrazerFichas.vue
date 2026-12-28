<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { baixar } from '../dados/exportar';
import { importar } from '../migracao/importar';
import { idb } from '../dados/idb';
import { fichasDoNavegador, maisNovas, imagensFaltando } from '../migracao/navegador';

type Obj = Record<string, unknown>;
const achadas = ref<Obj[]>([]), ocupado = ref(true), msg = ref(''), erro = ref(''), email = ref(''), senha = ref('');
const NOMES: Record<string, string> = { char: 'personagens', threat: 'ameaças', summon: 'invocações', campaign: 'campanhas', mapa: 'mapas', meta: 'preferências e documentos gerais' };
const contagem = computed(() => {
  const c: Record<string, number> = {}; for (const e of achadas.value) { const k = NOMES[String(e.kind)] ?? 'outros'; c[k] = (c[k] ?? 0) + 1; }
  return Object.entries(c).map(([k, n]) => `${n} ${k}`).join(', ');
});
const semImagem = computed(() => imagensFaltando(achadas.value));
onMounted(async () => { try { achadas.value = maisNovas([...await idb.todos<Obj>('antigas'), ...await fichasDoNavegador()]); } catch (e) { console.error('[trazer]', e); erro.value = 'Não deu para ler as fichas antigas deste navegador.'; } finally { ocupado.value = false; } });
async function conta(google: boolean) {
  ocupado.value = true; erro.value = ''; msg.value = '';
  try {
    const m = await import('../migracao/conta');
    const quem = await m.entrar(google ? { google: true } : { email: email.value.trim(), senha: senha.value }); senha.value = '';
    const r = await m.fichasDaConta(); achadas.value = maisNovas([...achadas.value, ...r.fichas]); await m.sair(); await trazer();
    msg.value = `Conta de ${quem}: ${msg.value}${r.ilegiveis ? ` ${r.ilegiveis} não puderam ser lidas.` : ''}`;
  } catch (e) {
    const c = String((e as { code?: string }).code ?? ''); console.error('[trazer]', e);
    erro.value = /popup/.test(c) ? 'A janela de entrada foi fechada ou bloqueada. Permita pop-ups e tente de novo.' : /credential|password|user-not-found|email/.test(c) ? 'E-mail ou senha não conferem.' : 'Não deu para buscar as fichas da conta. Tente de novo.';
  } finally { ocupado.value = false; }
}
async function trazer() {
  ocupado.value = true; erro.value = '';
  try {
    const r = await importar(achadas.value);
    msg.value = `${r.guardadas} item(ns) guardado(s) neste navegador; ${r.personagens} personagem(ns) novo(s).${r.repetidos ? ` ${r.repetidos} personagem(ns) já estavam aqui e não foram alterados.` : ''} Agora baixe a cópia.`;
  } catch (e) { console.error('[trazer]', e); erro.value = 'Alguma ficha não foi salva. As originais continuam intactas: tente de novo.'; } finally { ocupado.value = false; }
}
const copia = async () => baixar(new Blob([JSON.stringify({ formato: 'fm-onigiri-fichas', versao: 1, exportado: new Date().toISOString(), personagens: await idb.todos('personagens'), antigas: achadas.value })], { type: 'application/json' }), 'copia-site-antigo.json');
</script>
<template>
  <section class="tela">
    <h1>Trazer fichas do site antigo</h1>
    <p>As fichas antigas são só copiadas: nada é apagado nem alterado no lugar de origem.</p>
    <p v-if="msg" class="aviso info" role="status">{{ msg }}</p>
    <p v-if="erro" class="aviso bloqueio" role="alert">{{ erro }}</p>
    <div class="bloco">
      <h2>O que foi encontrado</h2>
      <p>{{ ocupado ? 'Procurando…' : achadas.length ? contagem : 'Nenhuma ficha antiga neste navegador. Se você usava uma conta, entre nela abaixo.' }}</p>
      <p v-if="semImagem" class="aviso aviso">{{ semImagem }} imagem(ns) não estão neste navegador. Entre na sua conta para trazê-las.</p>
      <div class="linha">
        <button class="btn pri" type="button" :disabled="ocupado || !achadas.length" @click="trazer">Guardar tudo neste navegador</button>
        <button class="btn" type="button" :disabled="ocupado || !achadas.length" @click="copia">Baixar cópia de tudo</button>
        <RouterLink class="btn" to="/personagens">Ver personagens</RouterLink>
        <RouterLink class="btn" to="/acervo">Ver acervo</RouterLink>
      </div>
      <p class="muted">Ameaças, invocações, campanhas e mapas ficam no Acervo, para consulta. Arquivos anexados às fichas são copiados neste navegador, mas não entram na cópia baixada.</p>
    </div>
    <div class="bloco">
      <h2>Buscar na sua conta</h2>
      <button class="btn pri" type="button" :disabled="ocupado" @click="conta(true)">Entrar com Google</button>
      <form class="linha" @submit.prevent="conta(false)">
        <label class="campo">E-mail<input v-model="email" type="email" autocomplete="username" required></label>
        <label class="campo">Senha<input v-model="senha" type="password" autocomplete="current-password" required></label>
        <button class="btn" type="submit" :disabled="ocupado">Entrar com e-mail</button>
      </form>
    </div>
  </section>
</template>
<style scoped>
.tela{display:flex;flex-direction:column;gap:var(--e-4);max-width:75ch}
.tela h1,.tela p{margin:0}
.bloco{display:flex;flex-direction:column;gap:var(--e-3);align-items:flex-start}
.linha{display:flex;flex-wrap:wrap;gap:var(--e-2);align-items:end}
</style>

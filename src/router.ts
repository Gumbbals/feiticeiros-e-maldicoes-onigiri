import { createRouter, createWebHistory } from 'vue-router';
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'inicio', component: () => import('./telas/Inicio.vue'), meta: { titulo: 'Início' } },
    { path: '/personagens', name: 'personagens', component: () => import('./telas/Personagens.vue'), meta: { titulo: 'Personagens' } },
    { path: '/personagem/:id', name: 'personagem', component: () => import('./telas/Personagem.vue'), props: true, meta: { titulo: 'Ficha' } },
    { path: '/trazer-fichas', name: 'trazer', component: () => import('./telas/TrazerFichas.vue'), meta: { titulo: 'Trazer fichas do site antigo' } },
    { path: '/acervo', name: 'acervo', component: () => import('./telas/Acervo.vue'), meta: { titulo: 'Acervo do site antigo' } },
    { path: '/:p(.*)*', name: 'nao-achada', component: () => import('./telas/NaoAchada.vue'), meta: { titulo: 'Página não encontrada' } },
  ],
  scrollBehavior: () => ({ top: 0 }),
});
router.afterEach(to => { document.title = `${String(to.meta.titulo ?? '')} · Feiticeiros & Maldições Onigiri`; });

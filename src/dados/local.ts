import { idb } from './idb';
import type { Adaptador } from './adaptador';
import type { Personagem } from '../regras/personagem';

const ouvintes = new Map<string, Set<(p: Personagem | undefined) => void>>();
const avisa = (id: string, p: Personagem | undefined) => ouvintes.get(id)?.forEach(f => f(p));
const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('fm-onigiri') : null;
canal?.addEventListener('message', async e => { const id = (e.data as { id?: string })?.id; if (id) avisa(id, await idb.get<Personagem>('personagens', id)); });

export const adaptadorLocal: Adaptador = {
  nome: 'local',
  listarPersonagens: async () => (await idb.todos<Personagem>('personagens')).sort((a, b) => b.atualizado - a.atualizado),
  lerPersonagem: id => idb.get<Personagem>('personagens', id),
  async salvarPersonagem(p) { p.atualizado = Date.now(); await idb.put('personagens', p.id, JSON.parse(JSON.stringify(p)) as Personagem); avisa(p.id, p); canal?.postMessage({ id: p.id }); },
  async apagarPersonagem(id) { await idb.del('personagens', id); avisa(id, undefined); canal?.postMessage({ id }); },
  observarPersonagem(id, f) {
    let s = ouvintes.get(id); if (!s) ouvintes.set(id, s = new Set());
    s.add(f); void idb.get<Personagem>('personagens', id).then(f);
    return () => { s.delete(f); };
  },
};

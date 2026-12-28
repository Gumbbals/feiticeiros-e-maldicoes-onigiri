/* Camada de dados com a forma do Firestore (mesma ideia do fs-client do cris-selfhost): a interface é uma só,
   e o site escolhe a implementação. "local" guarda no navegador; "firestore" guarda na conta. */
import type { Personagem } from '../regras/personagem';

export interface Adaptador {
  nome: 'local' | 'firestore';
  listarPersonagens(): Promise<Personagem[]>;
  lerPersonagem(id: string): Promise<Personagem | undefined>;
  salvarPersonagem(p: Personagem): Promise<void>;
  apagarPersonagem(id: string): Promise<void>;
  observarPersonagem(id: string, f: (p: Personagem | undefined) => void): () => void;
}
let atual: Adaptador | null = null;
export async function dados(): Promise<Adaptador> {
  if (atual) return atual;
  const { adaptadorLocal } = await import('./local');
  atual = adaptadorLocal;
  return atual;
}
/** Troca para a conta (Firestore) depois do login; as fichas locais continuam no navegador até serem enviadas. */
export function usarAdaptador(a: Adaptador) { atual = a; }

/* IndexedDB mínimo (sem dependência): um banco, objetos por "loja". Usado pelo modo local e pelos arquivos de homebrew enviados. */
const NOME = 'fm-onigiri', VERSAO = 3, LOJAS = ['personagens', 'arquivos', 'campanhas', 'homebrew', 'antigas', 'ameacas'] as const;
export type Loja = typeof LOJAS[number];
let aberto: Promise<IDBDatabase> | null = null;
function banco(): Promise<IDBDatabase> {
  return aberto ??= new Promise((ok, erro) => {
    const r = indexedDB.open(NOME, VERSAO);
    r.onupgradeneeded = () => { for (const l of LOJAS) if (!r.result.objectStoreNames.contains(l)) r.result.createObjectStore(l); };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); aberto = null; }; ok(r.result); }; r.onerror = () => erro(r.error);
  });
}
async function tx<T>(loja: Loja, modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await banco();
  return new Promise((ok, erro) => { const r = f(db.transaction(loja, modo).objectStore(loja)); r.onsuccess = () => ok(r.result as T); r.onerror = () => erro(r.error); });
}
export const idb = {
  get: <T>(loja: Loja, id: string) => tx<T | undefined>(loja, 'readonly', s => s.get(id)),
  put: (loja: Loja, id: string, v: unknown) => tx<IDBValidKey>(loja, 'readwrite', s => s.put(v, id)),
  del: (loja: Loja, id: string) => tx<undefined>(loja, 'readwrite', s => s.delete(id)),
  todos: <T>(loja: Loja) => tx<T[]>(loja, 'readonly', s => s.getAll()),
};

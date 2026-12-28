/* Lê (sem alterar) as fichas que o site antigo deixou neste navegador: bancos "santuario-dados*" e o item "santuario:v1". */
type Obj = Record<string, unknown>;
const ehObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);

async function lerBanco(nome: string, loja = 'ents'): Promise<Map<string, unknown>> {
  const vazio = new Map<string, unknown>();
  const db = await new Promise<IDBDatabase | null>(ok => {
    const r = indexedDB.open(nome);
    r.onupgradeneeded = () => r.transaction?.abort(); // o banco não existia: não cria
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  });
  if (!db) return vazio;
  try {
    if (!db.objectStoreNames.contains(loja)) return vazio;
    return await new Promise((ok, erro) => {
      const t = db.transaction(loja), o = t.objectStore(loja), ks = o.getAllKeys(), vs = o.getAll();
      t.oncomplete = () => ok(new Map(ks.result.map((k, i) => [String(k), vs.result[i] as unknown]))); t.onerror = () => erro(t.error);
    });
  } finally { db.close(); }
}
function lerTexto(chave: string): Obj[] {
  try { const v: unknown = JSON.parse(localStorage.getItem(chave) ?? 'null'); if (!ehObj(v)) return []; const e = ehObj(v.e) ? v.e : v; return Object.values(e).filter(ehObj); }
  catch { return []; }
}
export async function fichasDoNavegador(): Promise<Obj[]> {
  const nomes = new Set(['santuario-dados']);
  const ns = localStorage.getItem('fm:ns'); if (ns && ns !== 'local') nomes.add('santuario-dados-' + ns);
  if (indexedDB.databases) for (const d of await indexedDB.databases()) if (d.name?.startsWith('santuario-dados')) nomes.add(d.name);
  const todas: Obj[] = lerTexto('santuario:v1'), imgs = new Map<string, unknown>();
  for (const n of nomes) {
    const esp = n === 'santuario-dados' ? 'local' : n.slice('santuario-dados-'.length);
    const daqui = [...[...(await lerBanco(n)).values()].filter(ehObj), ...lerTexto('santuario:jornal:' + esp)];
    todas.push(...daqui.map(e => e.kind === 'meta' ? { ...e, id: 'meta-' + esp } : e));
    for (const [h, v] of await lerBanco(n, 'img')) imgs.set(h, v);
  }
  return comImagens(maisNovas(todas), imgs);
}
/** Arquivos que a pessoa anexou no site antigo (banco "santuario-docs"), pela id do documento. */
export const anexosDoNavegador = () => lerBanco('santuario-docs', 'f') as Promise<Map<string, Blob>>;
/** Troca "fmimg:<hash>" pela imagem. Sem a imagem, a referência fica no lugar, para poder ser completada depois. */
export function comImagens(lista: Obj[], imgs: Map<string, unknown>): Obj[] {
  const troca = (x: unknown): unknown => {
    if (typeof x === 'string') { const v = x.startsWith('fmimg:') ? imgs.get(x.slice(6)) : null; return typeof v === 'string' && v.startsWith('data:image/') ? v : x; }
    if (Array.isArray(x)) return x.map(troca);
    return ehObj(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, troca(v)])) : x;
  };
  return lista.map(e => troca(e) as Obj);
}
export const imagensFaltando = (lista: Obj[]) => new Set(JSON.stringify(lista).match(/"fmimg:[0-9a-f]+"/g) ?? []).size;
/** Uma cópia por id: fica a mais nova. As apagadas pela pessoa saem. */
export function maisNovas(lista: Obj[]): Obj[] {
  const m = new Map<string, Obj>();
  for (const e of lista) { const id = String(e.id ?? ''); if (!id) continue; const a = m.get(id); if (!a || Number(e.updated ?? 0) >= Number(a.updated ?? 0)) m.set(id, e); }
  return [...m.values()].filter(e => !e.deleted);
}

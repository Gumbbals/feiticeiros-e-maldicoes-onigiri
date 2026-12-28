/* Guarda neste navegador tudo o que veio do site antigo: o original inteiro na loja "antigas" e, dos personagens, também a
   ficha convertida e os documentos anexados. Nunca altera a origem nem uma ficha que já exista aqui. */
import { idb } from '../dados/idb';
import { adaptadorLocal } from '../dados/local';
import { reconhecerLink, tipoDoArquivo } from '../documentos/fontes';
import type { Documento } from '../regras/personagem';
import { converterFicha } from './legado';
import { anexosDoNavegador, fichasDoNavegador } from './navegador';

type Obj = Record<string, unknown>;
export interface Importacao { guardadas: number; personagens: number; repetidos: number }

async function documentos(e: Obj, anexos: Map<string, Blob>): Promise<Documento[]> {
  const r: Documento[] = [];
  for (const d of (Array.isArray(e.docs) ? e.docs : []) as Obj[]) {
    if (!d || typeof d !== 'object') continue;
    const id = String(d.id ?? ''), titulo = String(d.nome ?? 'Documento'), arq = anexos.get(id);
    if (typeof d.url === 'string') { const f = reconhecerLink(d.url); if (f) r.push({ id: id || crypto.randomUUID(), titulo, tipo: f.tipo, url: f.incorporar ?? f.url }); }
    else if (id && (arq || typeof d.texto === 'string')) {
      const tipo = arq ? tipoDoArquivo(arq instanceof File ? arq.name : titulo, arq.type) : 'texto'; if (!tipo) continue;
      const local = 'antigo-' + id;
      await idb.put('arquivos', local, { nome: titulo, tipo, dados: arq ? await arq.arrayBuffer() : new TextEncoder().encode(String(d.texto)).buffer });
      r.push({ id, titulo, tipo, local });
    }
  }
  return r;
}
export async function importar(lista: Obj[]): Promise<Importacao> {
  void navigator.storage?.persist?.();
  const anexos = await anexosDoNavegador(), r = { guardadas: 0, personagens: 0, repetidos: 0 };
  // arquivos anexados que não são de personagem (ou de tipo sem visor) também ficam guardados aqui
  for (const [id, b] of anexos) if (b instanceof Blob && !await idb.get('arquivos', 'antigo-' + id)) await idb.put('arquivos', 'antigo-' + id, { nome: b instanceof File ? b.name : id, tipo: tipoDoArquivo(b instanceof File ? b.name : '', b.type), dados: await b.arrayBuffer() });
  for (const e of lista) {
    const id = String(e.id);
    await idb.put('antigas', id, JSON.parse(JSON.stringify(e)));
    if (!await idb.get('antigas', id)) throw new Error('não gravou ' + id);
    r.guardadas++;
    const c = converterFicha(e); if (!c) continue;
    if (await adaptadorLocal.lerPersonagem(c.personagem.id)) { r.repetidos++; continue; }
    c.personagem.docs = await documentos(e, anexos);
    await adaptadorLocal.salvarPersonagem(c.personagem); r.personagens++;
  }
  return r;
}
export const importarDoNavegador = async () => importar(await fichasDoNavegador());

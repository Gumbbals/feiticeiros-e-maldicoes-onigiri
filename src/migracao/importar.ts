/* Guarda neste navegador tudo o que veio do site antigo: o original inteiro na loja "antigas" e, dos personagens, também a
   ficha convertida e os documentos anexados. Nunca altera a origem nem uma ficha que já exista aqui. */
import { idb } from '../dados/idb';
import { adaptadorLocal } from '../dados/local';
import { reconhecerLink, tipoDoArquivo } from '../documentos/fontes';
import type { Documento, Personagem } from '../regras/personagem';
import { converterFicha } from './legado';
import { anexosDoNavegador, fichasDoNavegador, maisNovas } from './navegador';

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
/** A primeira conversão deixava de fora as condições com duração e a coluna "outros" das perícias: quem já trouxe recebe agora, sem mexer no que mudou. */
function completa(daqui: Personagem, nova: Personagem): boolean {
  let mudou = false;
  if (!daqui.conds.length && nova.conds.length && !daqui.extras?.condsOriginais) { daqui.conds = nova.conds; mudou = true; }
  for (const [k, v] of Object.entries(nova.pericias)) if (v.b && !daqui.pericias[k]?.b) { daqui.pericias[k] = { ...daqui.pericias[k], b: v.b }; mudou = true; }
  if (mudou) (daqui.extras ??= {}).condsOriginais ??= true;
  return mudou;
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
    const daqui = await adaptadorLocal.lerPersonagem(c.personagem.id);
    if (daqui) { r.repetidos++; if (completa(daqui, c.personagem)) await adaptadorLocal.salvarPersonagem(daqui); continue; }
    c.personagem.docs = await documentos(e, anexos);
    await adaptadorLocal.salvarPersonagem(c.personagem); r.personagens++;
  }
  return r;
}
export const importarDoNavegador = async () => importar(await fichasDoNavegador());

const ENDERECO_ANTIGO = 'https://santuario-fm-onigiri.web.app/';
/** O primeiro endereço do site redireciona com as fichas no link (#migrar=). Só vale vindo de lá: outro site poderia forjar o link. */
export async function importarDoLink(dados: string, origem: string): Promise<Importacao | null> {
  if (!origem.startsWith(ENDERECO_ANTIGO)) return null;
  const bytes = Uint8Array.from(atob(dados.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const o = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, Obj>;
  const lista = Object.entries(o).filter(([k, e]) => /^[\w-]{1,80}$/.test(k) && e && typeof e === 'object' && typeof e.kind === 'string')
    .map(([k, e]) => ({ ...e, id: e.kind === 'meta' ? 'meta-endereco-antigo' : k }));
  return importar(maisNovas([...await idb.todos<Obj>('antigas'), ...lista]));
}

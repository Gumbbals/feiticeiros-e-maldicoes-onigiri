/* Exportar e importar fichas (cópia de segurança e troca entre navegadores). Formato versionado e conferido na entrada. */
import type { Personagem } from '../regras/personagem';
import { novoPersonagem } from '../regras/personagem';

export const FORMATO = 'fm-onigiri-fichas', VERSAO = 1;
export function paraArquivo(lista: Personagem[], antigas: unknown[] = []): Blob {
  return new Blob([JSON.stringify({ formato: FORMATO, versao: VERSAO, exportado: new Date().toISOString(), personagens: lista, antigas }, null, 1)], { type: 'application/json' });
}
export function baixar(blob: Blob, nome: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
/** Lê um arquivo exportado e devolve fichas válidas, cada uma completada com os campos que faltarem e com id novo se já existir. */
export function deArquivo(texto: string, idsExistentes: Set<string>): { fichas: Personagem[]; recusadas: number; antigas: Record<string, unknown>[] } {
  let dados: unknown;
  try { dados = JSON.parse(texto); } catch { throw new Error('O arquivo não é um JSON válido.'); }
  const d = dados as { formato?: string; personagens?: unknown[]; antigas?: unknown[] };
  if (d?.formato !== FORMATO || !Array.isArray(d.personagens)) throw new Error('Este arquivo não é uma exportação de fichas deste site.');
  let recusadas = 0; const fichas: Personagem[] = [];
  for (const bruto of d.personagens) {
    if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) { recusadas++; continue; }
    const base = novoPersonagem(); const p = { ...base, ...(bruto as Partial<Personagem>) } as Personagem;
    if (typeof p.nome !== 'string' || !Array.isArray(p.niveis) || !p.niveis.length || typeof p.base !== 'object') { recusadas++; continue; }
    for (const k of Object.keys(p) as (keyof Personagem)[]) if (!(k in base) && k !== 'extras') delete (p as unknown as Record<string, unknown>)[k];
    if (typeof p.id !== 'string' || !/^[\w-]{6,40}$/.test(p.id) || idsExistentes.has(p.id)) p.id = base.id;
    p.dono = undefined; fichas.push(p);
  }
  const antigas = (Array.isArray(d.antigas) ? d.antigas : []).filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x) && typeof (x as { id?: unknown }).id === 'string');
  return { fichas, recusadas, antigas };
}

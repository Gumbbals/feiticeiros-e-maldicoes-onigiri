/* Migração das fichas do site antigo, a partir do backup do Firestore (ferramentas/fm_backup.py).
   Modo padrão: SIMULAÇÃO. Só lê o backup e escreve um relatório e o arquivo convertido; não toca no Firestore.
   Uso: node migrar.mjs <backup.json.gz> [saida.json] */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { converterFicha, perdidos } from '../src/migracao/legado';
import { calcular, avisos } from '../src/regras/personagem';

type Valor = Record<string, unknown>;
function plano(v: Valor): unknown { // valor tipado do Firestore -> JS
  if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue; if ('nullValue' in v) return null; if ('timestampValue' in v) return v.timestampValue;
  if ('mapValue' in v) return Object.fromEntries(Object.entries(((v.mapValue as Valor).fields ?? {}) as Record<string, Valor>).map(([k, x]) => [k, plano(x)]));
  if ('arrayValue' in v) return (((v.arrayValue as Valor).values ?? []) as Valor[]).map(plano);
  return v;
}
const [, , arq, saida = 'migracao-simulacao.json'] = process.argv;
if (!arq) { console.error('uso: node migrar.mjs <backup.json.gz> [saida.json]'); process.exit(2); }
const bk = JSON.parse(gunzipSync(readFileSync(arq)).toString('utf8')) as { documentos: { path: string; fields: Record<string, Valor> }[] };
const porTipo: Record<string, number> = {}, convertidas: unknown[] = [], problemas: string[] = [];
let fichas = 0, chars = 0, comPerda = 0, comAviso = 0, jsonRuim = 0;
for (const d of bk.documentos) {
  const m = d.path.match(/^users\/([^/]+)\/fichas\/([^/]+)$/); if (!m) continue;
  fichas++;
  const f = Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, plano(v)])) as { json?: string };
  let ent: Record<string, unknown>;
  try { ent = JSON.parse(String(f.json ?? 'null')); } catch { jsonRuim++; problemas.push(`${d.path}: json ilegível`); continue; }
  const tipo = String(ent?.kind ?? 'sem tipo'); porTipo[tipo] = (porTipo[tipo] ?? 0) + 1;
  if (tipo !== 'char') { convertidas.push({ dono: m[1], tipo, original: ent }); continue; }
  const r = converterFicha(ent); if (!r) continue;
  chars++; r.personagem.dono = m[1];
  const perda = perdidos(ent, r.personagem); if (perda.length) { comPerda++; problemas.push(`${d.path}: campos perdidos ${perda.join(', ')}`); }
  if (r.avisos.length) { comAviso++; problemas.push(`${d.path}: ${r.avisos.join(' ')}`); }
  try { calcular(r.personagem); avisos(r.personagem); } catch (e) { problemas.push(`${d.path}: cálculo quebrou (${(e as Error).message})`); }
  convertidas.push({ dono: m[1], tipo, personagem: r.personagem });
}
writeFileSync(saida, JSON.stringify({ gerado: new Date().toISOString(), convertidas }));
console.log(`MIGRACAO|simulacao|documentos de fichas ${fichas}|personagens convertidos ${chars}|com perda ${comPerda}|com aviso ${comAviso}|json ilegivel ${jsonRuim}`);
console.log('por tipo:', JSON.stringify(porTipo));
for (const p of problemas.slice(0, 40)) console.log('  ' + p);
if (problemas.length > 40) console.log(`  (+${problemas.length - 40} linhas; veja o arquivo de saída)`);

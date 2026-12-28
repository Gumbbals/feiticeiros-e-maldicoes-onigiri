/* Lê (sem alterar) as fichas que o site antigo guardou na conta do site antigo: users/{uid}/fichas/{id} = { json, updated, … }. */
import { initializeApp, getApps, type FirebaseOptions } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { comImagens } from './navegador';
import { getFirestore, collection, getDocs } from 'firebase/firestore/lite';

async function app() {
  const pronto = getApps()[0]; if (pronto) return pronto;
  const r = await fetch('/__/firebase/init.json'); if (!r.ok) throw new Error('Configuração da conta indisponível.');
  return initializeApp(await r.json() as FirebaseOptions);
}
export async function fichasDaConta(): Promise<{ fichas: Record<string, unknown>[]; ilegiveis: number }> {
  const a = await app(), u = getAuth(a).currentUser; if (!u) throw new Error('Entre na conta primeiro.');
  const s = await getDocs(collection(getFirestore(a), 'users', u.uid, 'fichas'));
  const partes = new Map<string, string[]>(), total = new Map<string, number>();
  for (const d of (await getDocs(collection(getFirestore(a), 'users', u.uid, 'img'))).docs) {
    const h = d.id.replace(/-\d+$/, ''), x = d.data() as { d: string; i: number; n: number };
    if (!partes.has(h)) partes.set(h, []); partes.get(h)![x.i] = x.d; total.set(h, x.n);
  }
  const imgs = new Map<string, unknown>(); for (const [h, p] of partes) if (Object.keys(p).length === total.get(h)) imgs.set(h, p.join(''));
  const fichas: Record<string, unknown>[] = []; let ilegiveis = 0;
  for (const d of s.docs) { if (d.id.startsWith('nv-')) continue; try { const e: unknown = JSON.parse(String(d.data().json)); if (e && typeof e === 'object') fichas.push({ ...e, id: (e as { kind?: string }).kind === 'meta' ? 'meta-u-' + u.uid : d.id }); else ilegiveis++; } catch { ilegiveis++; } }
  return { fichas: comImagens(fichas, imgs), ilegiveis };
}

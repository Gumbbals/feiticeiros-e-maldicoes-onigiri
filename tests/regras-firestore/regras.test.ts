/* As regras do Firestore em produção, testadas no emulador com os mesmos documentos que o site grava:
   fichas da conta (users/{uid}/fichas/nv-*) e campanhas ao vivo (shared/{id}). */
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, beforeEach, describe, it } from 'vitest';
import { initializeTestEnvironment, assertSucceeds, assertFails, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, documentId, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, where, writeBatch, type Firestore } from 'firebase/firestore';

let env: RulesTestEnvironment;
beforeAll(async () => { env = await initializeTestEnvironment({ projectId: 'demo-fm', firestore: { rules: readFileSync('firebase/firestore.rules', 'utf8') } }); });
afterAll(async () => { await env?.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });
const conta = (uid: string) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'google.com' } }).firestore() as unknown as Firestore;
const corpo = (uid: string, o: unknown, mais = {}) => ({ j: JSON.stringify(o), r: 'r' + Math.random().toString(36).slice(2), by: uid, at: serverTimestamp(), ...mais });
const token = (uid: string, o: unknown) => corpo(uid, o, { dono: uid, livre: false, trava: false });
const camp = (db: Firestore, uid: string) => setDoc(doc(db, 'shared/c1'), { owner: uid, kind: 'mapa', nome: 'Mesa', mode: 'link', edit: 'todos', json: '{"v":2}', resumo: '{"campanha":1}', updated: Date.now() });

describe('fichas da conta', () => {
  const f = { json: JSON.stringify({ kind: 'nv', c: 'feiticeiros', id: 'f1', x: { nome: 'A' } }), updated: 1 };
  it('a pessoa grava, regrava, lista e apaga as próprias', async () => {
    const db = conta('ana'); await assertSucceeds(setDoc(doc(db, 'users/ana/fichas/nv-feiticeiros-f1'), f)); await assertSucceeds(setDoc(doc(db, 'users/ana/fichas/nv-feiticeiros-f1'), { ...f, updated: 2 }));
    await assertSucceeds(getDocs(query(collection(db, 'users/ana/fichas'), where(documentId(), '>=', 'nv-'), where(documentId(), '<', 'nv.')))); await assertSucceeds(deleteDoc(doc(db, 'users/ana/fichas/nv-feiticeiros-f1')));
  });
  it('outra conta não lê nem grava', async () => { await assertSucceeds(setDoc(doc(conta('ana'), 'users/ana/fichas/nv-x'), f)); await assertFails(getDoc(doc(conta('bia'), 'users/ana/fichas/nv-x'))); await assertFails(setDoc(doc(conta('bia'), 'users/ana/fichas/nv-x'), f)); });
  it('login anônimo não grava', async () => { const a = env.authenticatedContext('an', { firebase: { sign_in_provider: 'anonymous' } }).firestore() as unknown as Firestore; await assertFails(setDoc(doc(a, 'users/an/fichas/nv-x'), f)); });
});
describe('campanhas', () => {
  it('quem narra cria a campanha, guarda notas, cenas e mostra uma', async () => {
    const db = conta('ana'); await assertSucceeds(camp(db, 'ana')); await assertSucceeds(setDoc(doc(db, 'shared/c1/gm/mesa'), corpo('ana', { notas: '', comb: [] }))); await assertSucceeds(setDoc(doc(db, 'shared/c1/gm/cena-1'), corpo('ana', { id: '1' }))); await assertSucceeds(setDoc(doc(db, 'shared/c1/estado/cena'), corpo('ana', { id: '1' })));
    await assertSucceeds(getDocs(query(collection(db, 'shared/c1/gm'), where(documentId(), '>=', 'cena-'), where(documentId(), '<', 'cena.')))); await assertSucceeds(setDoc(doc(db, 'shared/c1/log/h1'), corpo('ana', { nome: 'x' })));
  });
  it('o jogador entra, põe a ficha e move só a própria peça', async () => {
    const a = conta('ana'), b = conta('bia'); await camp(a, 'ana'); await assertSucceeds(getDoc(doc(b, 'shared/c1'))); await assertSucceeds(setDoc(doc(b, 'shared/c1/tokens/j-bia'), token('bia', { t: 'gente' }))); await assertSucceeds(setDoc(doc(b, 'shared/c1/tokens/f-f1'), token('bia', { t: 'ficha' }))); await assertSucceeds(getDocs(collection(b, 'shared/c1/tokens')));
    await assertSucceeds(setDoc(doc(a, 'shared/c1/tokens/p-1'), corpo('ana', { t: 'peca' }, { dono: 'bia', livre: false, trava: false }))); await assertSucceeds(setDoc(doc(b, 'shared/c1/tokens/p-1'), token('bia', { t: 'peca', x: 2 })));
    await assertSucceeds(setDoc(doc(a, 'shared/c1/tokens/p-2'), token('ana', { t: 'peca' }))); await assertFails(setDoc(doc(b, 'shared/c1/tokens/p-2'), token('bia', { t: 'peca', x: 9 }))); await assertSucceeds(deleteDoc(doc(a, 'shared/c1/tokens/f-f1')));
  });
  it('o jogador rola gastando a cota, e não lê o ramo do Narrador', async () => {
    const a = conta('ana'), b = conta('bia'); await camp(a, 'ana'); await setDoc(doc(a, 'shared/c1/gm/mesa'), corpo('ana', { notas: 'segredo' })); await assertFails(getDoc(doc(b, 'shared/c1/gm/mesa'))); await assertFails(getDocs(collection(b, 'shared/c1/gm'))); await assertFails(setDoc(doc(b, 'shared/c1/estado/cena'), corpo('bia', {})));
    const w = writeBatch(b); w.set(doc(b, 'shared/c1/log/h2'), corpo('bia', { nome: 'x' })); w.set(doc(b, 'shared/c1/cota/bia_log'), { n: 1, ult: 'h2', at: serverTimestamp() }); await assertSucceeds(w.commit()); await assertFails(setDoc(doc(b, 'shared/c1/log/h3'), corpo('bia', {})));
    await assertSucceeds(getDocs(query(collection(b, 'shared/c1/log'), orderBy('at', 'desc'), limit(40)))); await assertSucceeds(getDoc(doc(b, 'shared/c1/cota/bia_log')));
  });
  it('só quem criou apaga a campanha', async () => { const a = conta('ana'); await camp(a, 'ana'); await assertFails(deleteDoc(doc(conta('bia'), 'shared/c1'))); await assertSucceeds(deleteDoc(doc(a, 'shared/c1'))); });
});

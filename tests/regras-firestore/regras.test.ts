/* Regras do Firestore do site novo, testadas no emulador: ninguém lê ou escreve a ficha de outra pessoa. */
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, beforeEach, describe, it } from 'vitest';
import { initializeTestEnvironment, assertSucceeds, assertFails, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';

let env: RulesTestEnvironment;
const ficha = (dono: string, id = 'f1') => ({ id, dono, nome: 'Teste', niveis: ['lutador'] });
beforeAll(async () => { env = await initializeTestEnvironment({ projectId: 'demo-fm', firestore: { rules: readFileSync('firebase/firestore.rules', 'utf8') } }); });
afterAll(async () => { await env?.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });
const conta = (uid: string) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'google.com' } }).firestore();

describe('personagens', () => {
  it('o dono cria, lê, atualiza e apaga a própria ficha', async () => {
    const db = conta('ana');
    await assertSucceeds(setDoc(doc(db, 'personagens/f1'), ficha('ana')));
    await assertSucceeds(getDoc(doc(db, 'personagens/f1')));
    await assertSucceeds(updateDoc(doc(db, 'personagens/f1'), { nome: 'Outro' }));
    await assertSucceeds(deleteDoc(doc(db, 'personagens/f1')));
  });
  it('outra conta não lê, não altera e não apaga', async () => {
    await assertSucceeds(setDoc(doc(conta('ana'), 'personagens/f1'), ficha('ana')));
    const bia = conta('bia');
    await assertFails(getDoc(doc(bia, 'personagens/f1')));
    await assertFails(updateDoc(doc(bia, 'personagens/f1'), { nome: 'Roubada' }));
    await assertFails(deleteDoc(doc(bia, 'personagens/f1')));
  });
  it('ninguém cria ficha em nome de outra pessoa nem troca o dono', async () => {
    await assertFails(setDoc(doc(conta('bia'), 'personagens/f2'), ficha('ana', 'f2')));
    await assertSucceeds(setDoc(doc(conta('ana'), 'personagens/f1'), ficha('ana')));
    await assertFails(updateDoc(doc(conta('ana'), 'personagens/f1'), { dono: 'bia' }));
  });
  it('id do documento tem de bater com o id da ficha', async () => {
    await assertFails(setDoc(doc(conta('ana'), 'personagens/f9'), ficha('ana', 'outro')));
  });
  it('sem conta e login anônimo não gravam', async () => {
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'personagens/f1'), ficha('x')));
    const anon = env.authenticatedContext('anon', { firebase: { sign_in_provider: 'anonymous' } }).firestore();
    await assertFails(setDoc(doc(anon, 'personagens/f1'), ficha('anon')));
  });
  it('qualquer outra coleção é fechada', async () => {
    await assertFails(setDoc(doc(conta('ana'), 'users/ana/fichas/x'), { a: 1 }));
    await assertFails(getDoc(doc(conta('ana'), 'config/flags')));
  });
});

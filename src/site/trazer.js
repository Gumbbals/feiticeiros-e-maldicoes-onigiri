/* Trazer as fichas do site antigo: deste navegador, da conta ou do link do endereço antigo. Nada é apagado na origem. */
import{relogio}from'./relogio.js';import { $, e, ic, bt, A, Fm, R, N, cab, aviso, vazio } from './ui.js';
import { S, vai, rota } from './app.js'; import { idb } from '../dados/idb';
import { importar, importarDoNavegador, importarDoLink } from '../migracao/importar'; import { fichasDoNavegador, maisNovas, imagensFaltando } from '../migracao/navegador';
const NOMES = { char: ['ficha', 'fichas'], threat: ['ameaça', 'ameaças'], summon: ['invocação', 'invocações'], campaign: ['campanha', 'campanhas'], mapa: ['mapa', 'mapas'], item: ['item', 'itens'] }, le = k => { try { return localStorage.getItem(k); } catch { return null; } }, poe = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* sem localStorage */ } };
const itens = n => `${n} ${n === 1 ? 'item' : 'itens'}`;
let achadas = null, msg = '', erro = '', ocupado = false;
const conta = L => { const c = {}; for (const x of L) { const k = NOMES[x.kind] ? x.kind : 'x'; c[k] = (c[k] || 0) + 1; } return [...Object.keys(NOMES), 'x'].filter(k => c[k]).map(k => `${c[k]} ${(NOMES[k] ?? ['outro registro', 'outros registros'])[c[k] > 1 ? 1 : 0]}`).join(', '); };
async function procura() { achadas = maisNovas([...await idb.todos('antigas'), ...await fichasDoNavegador()]); }
async function guarda(L) { const r = await importar(L); poe('fm-trazido', String(Date.now())); await N.recarrega(); return r; }
export async function trazer(t) {
  if (!S.pronto) { t.dataset.espera = 1; t.innerHTML = relogio('Abrindo…'); return; }
  if (!achadas) { t.innerHTML = relogio('Procurando as fichas antigas neste navegador…'); try { await procura(); } catch (x) { console.error('[trazer]', x); achadas = []; erro = 'Não deu para ler as fichas antigas deste navegador.'; } }
  const F = achadas, si = imagensFaltando(F), fora = F.filter(x => ['campaign', 'mapa'].includes(x.kind));
  t.innerHTML = cab('cab-feiticeiros.webp', 'Trazer do site antigo', 'As suas fichas, ameaças e invocações vêm inteiras. O que estava lá continua lá.', `<a class="bt" href="/feiticeiros"><span>Ver minhas fichas</span></a>`) + `<div class="cx esp pil" style="max-width:760px">${erro ? `<p class="caixa" role="alert">${e(erro)}</p>` : ''}${msg ? `<p class="caixa" role="status">${e(msg)}</p>` : ''}
  <div class="pai"><h3>Neste navegador</h3>${F.length ? `<p>Achamos ${conta(F)}.</p>${si ? `<p class="mu">${si} ${si > 1 ? 'imagens estão' : 'imagem está'} só na conta. Entre abaixo para completar.</p>` : ''}<div class="lin">${bt('trAqui', 'Trazer tudo', { i: 'download', c: 'pr' })}${bt('expTudo', 'Baixar cópia de tudo', { i: 'upload' })}</div>` : '<p class="mu">Nenhuma ficha antiga neste navegador. Se você usava a conta, entre abaixo.</p>'}</div>
  <div class="pai"><h3>Na sua conta</h3>${S.user ? `<p>Você está em ${e(S.user.email || S.user.nome)}.</p>${bt('trConta', 'Buscar as fichas da conta', { i: 'cloud', c: 'pr' })}` : `<p class="mu">É a mesma conta do site antigo.</p><div class="lin">${bt('trGoogle', 'Entrar com o Google e buscar', { i: 'circle-user-round', c: 'pr' })}</div><form class="g2 um esp" data-s="trMail"><label class="campo"><span>E-mail</span><input type="email" name="e" required autocomplete="email"></label><label class="campo"><span>Senha</span><input type="password" name="s" required autocomplete="current-password"></label><button class="bt">Entrar com e-mail e buscar</button></form>`}</div>
  ${fora.length ? `<details><summary><h3>Campanhas e mapas guardados</h3><span class="tag">${fora.length}</span></summary><div class="de"><p class="mu">Ficam guardados inteiros neste aparelho e entram na cópia baixada.</p>${fora.map(x => `<details><summary><h3>${e(x.nome || x.titulo || 'Sem nome')}</h3><span class="tag o">${x.kind === 'mapa' ? 'Mapa' : 'Campanha'}</span></summary><div class="de">${ver(x)}</div></details>`).join('')}</div></details>` : ''}</div>`;
}
/** conteúdo antigo, só para leitura */
const PULA = new Set(['id', 'kind', 'updated', 'share', 'sh', 'webhook', 'avatar', 'img']);
function ver(x, n = 0) { if (x == null || x === '') return ''; if (typeof x !== 'object') { const s = String(x); return /^data:|^fmimg:/.test(s) ? '<span class="mu">imagem</span>' : e(s.slice(0, 4000)); } if (n > 4) return '…'; const E = Object.entries(x).filter(([k, v]) => !PULA.has(k) && v != null && v !== '' && !(Array.isArray(v) && !v.length)); return E.length ? `<dl class="ver">${E.slice(0, 80).map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${ver(v, n + 1)}</dd></div>`).join('')}</dl>` : ''; }
const frase = r => `Pronto: ${r.guardadas} ${r.guardadas === 1 ? 'item guardado' : 'itens guardados'}, ${r.personagens} ${r.personagens === 1 ? 'ficha nova' : 'fichas novas'}${r.repetidos ? `, ${r.repetidos} já ${r.repetidos === 1 ? 'estava' : 'estavam'} aqui` : ''}.`;
const roda = async f => { if (ocupado) return; ocupado = true; erro = msg = ''; try { await f(); } catch (x) { const c = String(x?.code || ''); console.error('[trazer]', x); erro = /popup/.test(c) ? 'A janela de entrada foi fechada ou bloqueada. Permita pop-ups e tente de novo.' : /credential|password|user-not-found|email/.test(c) ? 'E-mail ou senha não conferem.' : 'Não deu certo. Confira a internet e tente de novo.'; } finally { ocupado = false; if (location.pathname === '/trazer-fichas') rota(); } };
A.trAqui = () => roda(async () => { msg = frase(await guarda(achadas)); });
const daConta = async () => { const { fichasDaConta } = await import('../migracao/conta'), r = await fichasDaConta(); achadas = maisNovas([...achadas, ...r.fichas]); msg = frase(await guarda(achadas)) + (r.ilegiveis ? ` ${r.ilegiveis} não puderam ser lidas.` : ''); };
A.trConta = () => roda(daConta); A.trGoogle = () => roda(async () => { await N.conta.google(); await daConta(); }); Fm.trMail = f => { const m = f.e.value.trim(), s = f.s.value; return roda(async () => { await N.conta.entrar(m, s); await daConta(); }); };

/** quem usou o site antigo neste navegador: copia tudo para cá uma vez, sem apagar nada, e avisa */
export async function trazSozinho() {
  try {
    if (location.hash.startsWith('#migrar=')) { const r = await importarDoLink(location.hash.slice(8), document.referrer); history.replaceState({}, '', location.pathname); await N.recarrega(); return avisar(r ? `Trouxemos ${itens(r.guardadas)} do endereço antigo para este aparelho. Baixe uma cópia para não depender só dele.` : 'Este link não veio do endereço antigo do site, então nada foi trazido.'); }
    if (le('fm-trazido') || !(le('fm:dev') || le('fm:ns') || le('santuario:v1'))) return;
    const r = await importarDoNavegador(); poe('fm-trazido', String(Date.now())); await N.recarrega(); const naConta = (le('fm:ns') || '').startsWith('u-');
    avisar((r.guardadas ? `Copiamos ${itens(r.guardadas)} do site antigo para este aparelho.` : 'O site mudou.') + (naConta || !r.guardadas ? ' Entre na sua conta para trazer também o que estava nela.' : ' Baixe uma cópia para não depender só dele.'));
  } catch (x) { console.error('[trazer]', x); aviso('Suas fichas do site antigo continuam intactas, mas a cópia automática falhou.', 'erro'); }
}
const avisar = t => { poe('fm-aviso', t); faixaMigra(); };
/** fica até a pessoa responder: a troca do cache antigo recarrega a página logo na primeira visita */
export function faixaMigra() { const t = le('fm-aviso'); let f = $('.migra'); if (!t) return f?.remove(); if (!f) { f = document.createElement('div'); f.className = 'migra'; f.setAttribute('role', 'status'); $('#topo').after(f); } f.innerHTML = `<div class="cx"><span>${e(t)}</span>${bt('migVer', 'Conferir', { c: 'mi pr' })}${bt('expTudo', 'Baixar cópia de tudo', { c: 'mi' })}${bt('migOk', '', { i: 'x', c: 'so', t2: 'Fechar aviso' })}</div>`; }
A.migOk = () => { poe('fm-aviso', null); faixaMigra(); }; A.migVer = () => { A.migOk(); vai('/trazer-fichas'); };
void ic; void R; void vazio;

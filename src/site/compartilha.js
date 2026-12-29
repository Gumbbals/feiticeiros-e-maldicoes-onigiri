/* Compartilhar por link: ficha, homebrew, ameaça e invocação. Cada uma é um documento só, que o dono liga e desliga. */
import { relogio } from './relogio.js'; import { $, e, ic, bt, A, X, R, N, vazio, cab, janela, fecha, aviso, copia, redesenha, limpaFora } from './ui.js';
import { S, G, vai } from './app.js'; import { vista } from './ficha.js'; import { corpoH, TI } from './livro.js'; import { Acha, blocoAm, blocoInv, PATAMAR } from './criatura.js';
const LET = { feiticeiros: 'f', homebrew: 'h', ameacas: 'a' }, DE = { f: 'feiticeiros', h: 'homebrew', a: 'ameacas' };
const url = (c, x) => `${location.origin}/ver/${LET[c]}-${x.id}`;
A.linkX = t => { const c = t.dataset.t, x = S.d[c][t.dataset.id]; if (!x) return; if (!S.user) return aviso('Entre na conta para criar o link. Sem conta, use Baixar cópia.', 'erro');
  janela(() => ({ t: 'Link para compartilhar', c: x.vis === 'link' ? `<p>Quem tiver o link vê, sem precisar de conta, e o que você mudar aparece para a pessoa. Ninguém mais edita.</p><p class="caixa" style="overflow-wrap:anywhere">${url(c, x)}</p><div class="lin">${bt('linkC', 'Copiar link', { i: 'link', c: 'pr', d: { u: url(c, x) } })}${bt('linkM', 'Parar de compartilhar', { i: 'eye-off', d: { t: c, id: x.id } })}</div>` : `<p>Hoje só você vê ${c === 'feiticeiros' ? 'esta ficha inteira' : 'isto'}. Com o link ligado, quem o receber também vê${c === 'feiticeiros' ? ', menos o diário e os documentos' : ''}.</p>${bt('linkM', 'Criar o link', { i: 'link', c: 'pr', d: { t: c, id: x.id } })}` }), { cl: 'peq' }); };
A.linkC = t => copia(t.dataset.u, 'Link copiado');
A.linkM = async t => { const c = t.dataset.t, x = S.d[c][t.dataset.id]; t.disabled = true; x.vis = x.vis === 'link' ? '' : 'link'; N.salvar(c, x, true); const ok = await N.link.acerta(c, x).then(() => true, z => { console.warn('link', z); return z?.code === 'cheio' ? 'cheio' : false; }); if (ok !== true) { x.vis = ''; N.salvar(c, x, true); aviso(ok ? 'O espaço da sua conta acabou. Em Conta, abra espaço e tente de novo.' : 'Não deu certo. Confira a internet e tente de novo.', 'erro'); } redesenha(); };
export async function ver(t, p) {
  const id = p[0] || '', c = DE[id[0]]; if (!S.pronto) { t.dataset.espera = 1; t.innerHTML = relogio('Abrindo…'); return; }
  const nao = () => { t.innerHTML = vazio('Este link não vale mais, ou quem compartilhou deixou só para si.', '<a class="bt" href="/"><span>Ir ao início</span></a>'); }; if (!c || id[1] !== '-') return nao(); t.innerHTML = relogio('Abrindo o que compartilharam…');
  let tela = null, vivo = true; G.limpa.push(() => { vivo = false; });
  const chega = d => { if (!vivo) return; if (!d) { tela = null; return nao(); } const x = limpaFora(d.x), eu = !!S.user && d.mestre === S.user.uid && d.edit === 'mestre'; if (d.owner === S.user?.uid && S.d[c][x.id]) return vai(`/${{ feiticeiros: 'feiticeiro', homebrew: 'hb', ameacas: 'ameaca' }[c]}/${x.id}`, true);
    if (tela) return tela(x); tela = c === 'feiticeiros' ? vista(t, x, { autor: d.autor, edita: eu, salva: y => N.link.muda(id, y) }) : mostra(t, c, x, d.autor); };
  const fim = await N.link.olha(id, chega).catch(z => { console.warn('link', z); nao(); return () => {}; }); vivo ? G.limpa.push(fim) : fim();
}
function mostra(t, c, x, autor) {
  let k = x; X.o = k; const inv = c === 'ameacas' && k.kind === 'summon';
  const pinta = () => { t.innerHTML = cab(c === 'homebrew' ? 'cab-homebrew.webp' : 'cab-ameacas.webp', e(k.nome || 'Sem nome'), `${c === 'homebrew' ? TI[k.tipo]?.[0] || 'Homebrew' : inv ? R.GRAUS[k.grau] : `${PATAMAR[k.patamar]?.[0]}, ND ${+k.nd}`}. Autor: ${e(autor || 'desconhecido')}`, bt('guardaL', c === 'homebrew' ? 'Guardar na minha homebrew' : 'Guardar nas minhas ameaças', { i: 'plus', c: 'pr' })) + `<div class="cx esp" style="max-width:860px"><div class="pai">${c === 'homebrew' ? corpoH(k) : inv ? blocoInv(k) : blocoAm(k)}</div></div>`; };
  Acha.f = () => k; Acha.salva = pinta; X.mudou = X.digita = pinta; pinta();
  A.guardaL = () => { const n = structuredClone(k); for (const q of ['id', 'dono', 'vis', 'criada', 'rec']) delete n[q]; const g = N.salvar(c, n, true); vai(`/${c === 'homebrew' ? 'hb' : 'ameaca'}/${g.id}`); aviso('Guardado. É uma cópia sua: mude o que quiser.'); };
  return y => { k = y; X.o = k; pinta(); };
}
void $; void ic; void fecha;

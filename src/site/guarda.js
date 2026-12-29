/* Espaço: quanto a conta usa na nuvem, quanto fica no aparelho e a pasta do computador que recebe uma cópia de tudo. */
import { $, e, bt, A, N, aviso, baixa } from './ui.js'; import { idb } from '../dados/idb'; import { pacote } from './app.js'; import { MB } from './leve.js';
const S = N.S, mb = n => (n / MB).toLocaleString('pt-BR', { maximumFractionDigits: n < 10 * MB ? 1 : 0 }) + ' MB', NOME = { feiticeiros: 'Feiticeiros', ameacas: 'Ameaças', homebrew: 'Homebrew' };
export const temPasta = typeof window !== 'undefined' && 'showDirectoryPicker' in window;
let pasta = null, livre = false, t = 0, rodando = null, feito = {}, ultima = 0;

// ---------- pasta do computador
const limpo = s => String(s || 'Sem nome').replace(/[\\/:*?"<>|.\u0000-\u001f]+/g, ' ').trim().slice(0, 60) || 'Sem nome';
const grava = async (d, n, v) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(v); await w.close(); };
/** escreve só o que mudou desde a última vez. Ficha apagada no site continua na pasta: é uma cópia */
async function copiaTudo() {
  if (!pasta || !livre) return 0; let n = 0;
  for (const c of N.COL) {
    const dir = await pasta.getDirectoryHandle(NOME[c], { create: true });
    for (const x of Object.values(S.d[c])) {
      const k = c + '/' + x.id, m = +x.mod || 1, a = feito[k]; if (a?.m === m) continue; const arq = `${limpo(x.nome)} - ${x.id.slice(0, 8)}.json`, y = { ...x, campanha: '', vis: undefined, mestreEd: undefined, temLink: undefined };
      await grava(dir, arq, c === 'feiticeiros' ? pacote([y]) : pacote([], { [c]: [y] })); if (a && a.arq !== arq) await dir.removeEntry(a.arq).catch(() => {}); feito[k] = { m, arq }; n++;
      const doc = c === 'homebrew' ? x.doc || x : null, l = doc?.local; if (l && !feito['doc/' + l]) { const b = await idb.get('arquivos', l); if (b) { const q = await pasta.getDirectoryHandle('Documentos', { create: true }), ext = /\.\w{2,5}$/.exec(b.nome || '')?.[0] || ''; await grava(q, `${limpo(String(b.nome || '').replace(/\.\w{2,5}$/, ''))} - ${l.slice(-6)}${ext}`, b.dados); feito['doc/' + l] = { m: 1 }; } }
    }
  }
  ultima = Date.now(); if (n) await idb.put('campanhas', 'pasta-feito', feito); return n;
}
const copiar = () => rodando ??= copiaTudo().catch(x => { console.warn('pasta', x); if (['NotAllowedError', 'NotFoundError'].includes(x.name)) livre = false; return -1; }).finally(() => { rodando = null; pinta(); });
export async function ligaPasta() {
  if (!temPasta) return; try { pasta = (await idb.get('campanhas', 'pasta')) || null; feito = (await idb.get('campanhas', 'pasta-feito')) || {}; livre = !!pasta && await pasta.queryPermission({ mode: 'readwrite' }) === 'granted'; } catch (x) { console.warn('pasta', x); pasta = null; }
  N.ouvir(o => { if (!livre || !['salvo', 'dados'].includes(o)) return; clearTimeout(t); t = setTimeout(copiar, 4000); }); if (livre) void copiar(); pinta();
}
A.paE = async () => { let d; try { d = await window.showDirectoryPicker({ id: 'fm-onigiri', mode: 'readwrite', startIn: 'documents' }); } catch (x) { if (x.name !== 'AbortError') aviso('O navegador não deixou usar esta pasta. Escolha outra.', 'erro'); return; } pasta = d; livre = true; feito = {}; await idb.put('campanhas', 'pasta', d); const n = await copiar(); aviso(n < 0 ? 'Não deu para gravar nesta pasta. Escolha outra.' : 'Pasta ligada. As próximas mudanças entram sozinhas.', n < 0 ? 'erro' : ''); };
A.paR = async () => { try { livre = await pasta.requestPermission({ mode: 'readwrite' }) === 'granted'; } catch { livre = false; } if (livre) await copiar(); pinta(); };
A.paX = async () => { pasta = null; livre = false; feito = {}; await idb.del('campanhas', 'pasta'); await idb.del('campanhas', 'pasta-feito'); pinta(); aviso('Pasta desligada. Os arquivos continuam nela.'); };
/** traz da pasta o que não está neste aparelho */
A.paT = async () => {
  let n = 0; try { const { importaTexto } = await import('./importa.js');
    for (const c of N.COL) { const dir = await pasta.getDirectoryHandle(NOME[c]).catch(() => null); if (!dir) continue; for await (const h of dir.values()) { if (h.kind !== 'file' || !h.name.endsWith('.json')) continue; const s = await (await h.getFile()).text(); let id; try { const o = JSON.parse(s); id = (c === 'feiticeiros' ? o.personagens : o[c])?.[0]?.id; } catch { continue; } if (!id || S.d[c][id]) continue; await importaTexto(s); n++; } }
    aviso(n ? `${n} ${n > 1 ? 'itens vieram' : 'item veio'} da pasta` : 'Tudo o que está na pasta já está aqui.');
  } catch (x) { console.warn('pasta', x); aviso('Não deu para ler a pasta.', 'erro'); } pinta();
};
A.paB = async () => { baixa('fm-copia-' + new Date().toISOString().slice(0, 10) + '.json', pacote(Object.values(S.d.feiticeiros), { ameacas: Object.values(S.d.ameacas), homebrew: Object.values(S.d.homebrew), antigas: await idb.todos('antigas') })); };

// ---------- quadro na página da conta
function conta() {
  const u = S.uso, n = u.total, p = Math.min(100, n / u.teto * 100), P = [['Feiticeiros', u.soma('nv-feiticeiros-')], ['Ameaças', u.soma('nv-ameacas-')], ['Homebrew', u.soma('nv-homebrew-')], ['Campanhas e mapas', u.soma('c-') + u.soma('nv-camp-')], ['Links', u.soma('l-')]].filter(x => x[1] > 1024);
  const G = [...u.m].filter(([k]) => /^nv-(feiticeiros|ameacas|homebrew)-/.test(k)).map(([k, v]) => { const [, c, ...r] = k.split('-'), x = S.d[c]?.[r.join('-')]; return x && [x.nome || 'Sem nome', v]; }).filter(Boolean).sort((a, b) => b[1] - a[1]).slice(0, 5).filter(x => x[1] > 100000), f = S.fora.size;
  return `<h3>Na conta</h3><p><b>${mb(n)}</b> de ${mb(u.teto)}</p><div class="usob" role="img" aria-label="${Math.round(p)}% do espaço usado"><i style="width:${Math.max(p, .5)}%"${p > 85 ? ' class="q"' : ''}></i></div>${P.length ? `<ul class="usol">${P.map(([a, b]) => `<li><span>${a}</span><b>${b < MB / 10 ? 'menos de 0,1 MB' : mb(b)}</b></li>`).join('')}</ul>` : ''}${G.length ? `<p class="mu">Ocupam mais: ${G.map(([a, b]) => `${e(a)} (${mb(b)})`).join(' • ')}</p>` : ''}
  ${f ? `<p class="caixa" role="status">${f} ${f > 1 ? 'itens estão' : 'item está'} só neste aparelho, porque a conta encheu. Apague uma cena ou uma ficha que não usa e ${f > 1 ? 'eles sobem' : 'ele sobe'} sozinho${f > 1 ? 's' : ''}.</p>` : ''}<p class="mu">Para a conta vai o texto comprimido e uma miniatura de cada imagem. As imagens inteiras e os arquivos de homebrew ficam no aparelho.</p>`;
}
const corpo = () => `${S.user ? conta() : ''}<h3>Neste aparelho</h3><p id="usoA" class="mu">Medindo…</p>
  <h3>Pasta do computador</h3>${!temPasta ? `<p class="mu">Este navegador não grava numa pasta sozinho. No Chrome ou no Edge do computador, sim. Aqui, baixe a cópia de vez em quando.</p>${bt('paB', 'Baixar cópia de tudo', { i: 'download' })}`
  : !pasta ? `<p class="mu">Escolha uma pasta e o site grava nela uma cópia de tudo, sem limite. Se ela for do Google Drive ou do OneDrive no computador, a cópia usa o seu espaço de lá.</p>${bt('paE', 'Escolher uma pasta', { i: 'download' })}`
  : `<p>${livre ? `Ligada em <b>${e(pasta.name)}</b>${ultima ? ` • última cópia às ${new Date(ultima).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : ''}` : `A pasta <b>${e(pasta.name)}</b> espera a sua permissão para continuar.`}</p><div class="lin">${livre ? bt('paT', 'Trazer o que falta aqui', { i: 'upload' }) : bt('paR', 'Permitir de novo', { c: 'pr' })}${bt('paE', 'Trocar de pasta')}${bt('paX', 'Desligar', { c: 'li' })}</div>`}`;
async function mede() { const a = $('#usoA'); if (!a) return; try { const q = await navigator.storage.estimate(), f = await navigator.storage.persisted?.(); a.textContent = `${mb(q.usage || 0)} usados • cabem cerca de ${q.quota > 1024 * MB ? Math.round(q.quota / 1024 / MB) + ' GB' : mb(q.quota || 0)}. ${f ? 'O navegador não apaga sozinho.' : 'O navegador pode limpar se faltar espaço no aparelho: tenha também uma cópia.'}`; } catch { a.textContent = 'Este navegador não informa quanto espaço usa.'; } }
const pinta = () => { const q = $('#espaco'); if (q) { q.innerHTML = '<h2>Espaço</h2>' + corpo(); void mede(); } };
export const espaco = () => { queueMicrotask(mede); return `<section class="pai pil" id="espaco"><h2>Espaço</h2>${corpo()}</section>`; };
N.ouvir(o => { if (['salvo', 'dados', 'camp'].includes(o)) { clearTimeout(pinta.t); pinta.t = setTimeout(pinta, 400); } });

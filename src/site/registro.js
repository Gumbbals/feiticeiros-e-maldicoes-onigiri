/* Registro de erros: fica só neste aparelho, sem nome, e-mail, texto de ficha nem código de convite. Quem quiser manda o relatório. */
const LS = 'fm:erros', MAX = 40, VERSAO = typeof __VERSAO_SITE__ === 'string' ? __VERSAO_SITE__ : 'desenvolvimento';
/** tira o que pode identificar alguém: e-mail, código de ficha ou campanha, endereço completo e dados embutidos */
export const limpa = t => String(t ?? '').replace(/data:[^\s"')]+/g, '(dados)').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '(e-mail)').replace(/https?:\/\/[^\s"')]+/g, u => { try { const x = new URL(u); return x.host + x.pathname.split('/').slice(0, 3).join('/').replace(/[A-Za-z0-9_-]{16,}/g, '(código)'); } catch { return '(endereço)'; } }).replace(/["“«][^"”»]{25,}["”»]/g, '(texto)').replace(/\b(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{16,}\b/g, '(código)').slice(0, 300);
const pagina = () => '/' + location.pathname.split('/').filter(Boolean).map((x, i) => i && !/^[a-z]{3,14}$/.test(x) ? '(código)' : x).join('/');
export const le = () => { try { const L = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(L) ? L.filter(x => x && typeof x.o === 'string') : []; } catch { return []; } };
export const poe = L => { try { localStorage.setItem(LS, JSON.stringify(L)); } catch { /* sem espaço: o erro só não fica guardado */ } };
let anotando = false;
export function anota(onde, x) {
  if (anotando) return; anotando = true;
  try {
    const o = limpa(x?.message || x?.code || x), cod = limpa(x?.code || x?.name || ''), l = /(?:assets|src)\/[^\s:)]+:\d+:\d+/.exec(x?.stack || '')?.[0] ?? '', p = pagina(), L = le(), k = [onde, o, l, p].join('|'), q = Date.now();
    const v = L.find(y => [y.onde, y.o, y.l, y.p].join('|') === k); if (v) { v.n++; v.fim = q; v.v = VERSAO; } else L.unshift({ onde, o: o || 'erro sem mensagem', cod, l, p, n: 1, ini: q, fim: q, v: VERSAO });
    poe(L.sort((a, b) => b.fim - a.fim).slice(0, MAX));
  } catch { /* registrar nunca pode derrubar a página */ } finally { anotando = false; }
}
/** liga o registro: erros soltos, promessas sem tratamento e o que o próprio site já trata e avisa no console */
export function vigia(aviso) {
  let avisou = false; const mostra = () => { if (!avisou) { avisou = true; aviso('Algo falhou nesta página. Se atrapalhar, o relatório está em Créditos.', 'erro'); } };
  addEventListener('error', ev => { if (ev.error || ev.message) { if (/ResizeObserver|^Script error/.test(ev.message) || (ev.filename && !ev.filename.startsWith(location.origin))) return; anota('página', ev.error ?? ev.message); mostra(); } });
  addEventListener('unhandledrejection', ev => { anota('página', ev.reason); mostra(); });
  for (const m of ['warn', 'error']) { const eu = console[m].bind(console); console[m] = (...a) => { eu(...a); const x = a.find(y => y instanceof Error || typeof y?.code === 'string'); if (x) anota(typeof a[0] === 'string' ? a[0].slice(0, 40) : 'página', x); }; }
}
export const hora = t => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
export const relatorio = () => { const L = le(); return [`Relatório de erros do site, versão ${VERSAO} (UTC)`, `Navegador: ${navigator.userAgent}`, `Tela: ${innerWidth} × ${innerHeight}, ${navigator.onLine ? 'com' : 'sem'} internet`, '', ...L.map(x => `${hora(x.fim)}  ${x.n > 1 ? x.n + ' vezes  ' : ''}${x.p}  [${x.onde}] ${x.cod && x.cod !== 'Error' ? x.cod + ': ' : ''}${x.o}${x.l ? '  em ' + x.l : ''}`)].join('\n'); };

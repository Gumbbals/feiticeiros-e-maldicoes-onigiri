/* Forja de Feitiços e de Domínio: /forja, /forja/{ficha}, /forja/{ficha}/{feitiço}, /forja/hb/{homebrew}, /forja/expansao|liberacao|confronto[/{ficha}] */
import{relogio}from'./relogio.js';import { $, e, ic, cab, bt, A, N } from './ui.js';
import { S, G, vai } from './app.js'; import * as M from './forja-motor.js';
import { equipamento } from './forja-item.js';
let hb = null;
export function forja(t, p) {
  if (!S.pronto) { t.dataset.espera = 1; t.innerHTML = relogio('Abrindo a Forja…'); return; }
  if (p[0] === 'equipamento') return equipamento(t, p[1], casca);
  const aba = M.FD_ABAS.some(a => a[0] === p[0]) ? p[0] : 'feiticos'; hb = null; G.limpa.push(() => { hb = null; });
  if (aba !== 'feiticos') return dominio(t, aba, p[1]);
  const { FF } = M;
  if (p[0] === 'hb' && S.d.homebrew[p[1]]) { hb = S.d.homebrew[p[1]]; FF.s = M.ffNormaliza(hb.forja?.forja || { nome: hb.nome, desc: hb.forja?.desc, regra: hb.regra, nivel: hb.nivel ?? 1 }); FF.ficha = ''; FF.idx = -1; }
  else { const c = p[0] && M.fdFicha(p[0]), i = c ? c.feiticos.findIndex(s => s.id === p[1]) : -1;
    if (i >= 0) { const s = c.feiticos[i]; if (s.dominio) { M.FD.s = M.fdNorm(null); M.FD.s.ex = M.fdNormEx(s.dominio); M.FD.ficha = c.id; M.FD.idx = i; return vai('/forja/expansao/' + c.id, true); } if (FF.ficha !== c.id || FF.idx !== i || !FF.s) { FF.s = M.ffNormaliza(s.forja || { nome: s.nome, desc: s.desc, regra: s.regra, nivel: typeof s.nivel === 'number' ? s.nivel : 1 }); FF.ficha = c.id; FF.idx = i; } }
    else { if (!FF.s) { const r = M.ffRascunhoLe(); FF.s = r ? M.ffNormaliza(r.s) : M.ffNovo(); FF.ficha = r?.ficha && M.fdFicha(r.ficha) ? r.ficha : ''; } if (FF.idx >= 0 || hb) FF.s = M.ffNovo(); FF.idx = -1; if (c) FF.ficha = c.id; if (FF.ficha) M.ffAplicaBase(); } }
  t.innerHTML = casca('Forja de Feitiços', 'O resultado mostra o custo, o dano e de onde vem cada número, com a página.', 'feiticos', FF.ficha, 'ff', hb ? `<div class="caixa lin"><span class="cres">Editando <b>${e(hb.nome || 'um feitiço')}</b> da sua homebrew.</span>${bt('fjHb', 'Guardar na homebrew', { c: 'pr mi' })}</div>` : `<div class="lin esp">${bt('fjNovoHb', 'Guardar na homebrew', { i: 'sparkles', c: 'mi' })}</div>`);
  M.ffPintaForm(); M.ffPintaRes(); M.ffPintaBib();
}
function dominio(t, aba, id) {
  const { FD } = M; if (!FD.s) { const r = M.fdRascunhoLe(); FD.s = M.fdNorm(r?.s); FD.ficha = r?.ficha && M.fdFicha(r.ficha) ? r.ficha : ''; FD.idx = -1; } FD.aba = aba; if (id && id !== FD.ficha && M.fdFicha(id)) { FD.ficha = id; FD.idx = -1; } const c = M.fdFicha(); if (FD.idx >= 0 && !c?.feiticos[FD.idx]?.dominio) FD.idx = -1;
  t.innerHTML = casca(M.FD_ABAS.find(a => a[0] === aba)[1], { liberacao: 'Pré-requisitos, custo, recarga e o que a Técnica Máxima muda no feitiço.', expansao: 'Modelo, efeitos, Acerto Garantido e barreira, pelo guia do livro.', confronto: 'Quem vence quando dois domínios se encontram.' }[aba], aba, FD.ficha, 'fd', ''); M.fdPinta(); if (aba === 'expansao') M.fdPintaBib();
}
const casca = (h, s, aba, fid, x, topo) => cab('cab-novo.webp', h, s, fid ? `<a class="bt" href="/feiticeiro/${e(fid)}">${ic('chevron-left')}<span>Voltar à ficha</span></a>` : `<a class="bt" href="/homebrew">${ic('chevron-left')}<span>Homebrew</span></a>`) + `<div class="cx esp">${M.fdAbasHtml(aba, fid)}${topo}<div class="ff-grade esp"><form id="${x}-form" novalidate aria-label="${e(h)}: dados"></form><aside class="ff-res" id="${x}-res" aria-label="${e(h)}: resultado"></aside></div><div id="${x}-mini" hidden></div><section class="esp" id="${x}-bib"></section><p class="mu"><span id="${x}-rasc" role="status"></span></p><input type="file" id="${x}-imp-f" accept=".json,application/json" data-c="${x}imp" hidden tabindex="-1" aria-hidden="true"></div>`;
const pronto = () => { const R = M.ffCalc(M.FF.s, null), f = M.ffParaFicha(R.s, R), { nome, nivel, pe, regra, ...g } = f; return { nome, nivel: typeof nivel === 'number' ? nivel : null, pe, regra, forja: { ...g, nivel } }; };
A.fjHb = () => { Object.assign(hb, pronto()); N.salvar('homebrew', hb, true); vai('/hb/' + hb.id); };
A.fjNovoHb = () => { const h = N.salvar('homebrew', { tipo: 'feitico', ...pronto() }, true); vai('/hb/' + h.id); };
document.addEventListener('submit', ev => { if (/^(ff|fd|eq)-form$/.test(ev.target.id)) ev.preventDefault(); });
void $;

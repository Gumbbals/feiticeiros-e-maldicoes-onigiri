// Peças comuns: texto seguro, janelas, avisos, campos ligados à ficha e dados.
import * as R from './regras.js';import{ic}from'./icones.js';import * as N from './nuvem.js';
export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
export const e=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const neg=t=>e(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
/** texto do livro: negrito, tópicos, tabelas e caixas */
export function md(t){const O=[];let ul=0,tb=null;const fu=()=>{if(ul){O.push('</ul>');ul=0}},ft=()=>{if(tb){const[c,,...r]=tb;O.push(`<div class="rola"><table><thead><tr>${c.map(x=>`<th>${neg(x)}</th>`).join('')}</tr></thead><tbody>${r.map(l=>`<tr>${l.map(x=>`<td>${neg(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);tb=null}};
  for(let l of String(t||'').split('\n')){l=l.trim();if(l[0]=='|'){fu();(tb=tb||[]).push(l.slice(1,-1).split('|').map(x=>x.trim()));continue}ft();const b=/^(?:[-•]|\d+\.) (.+)/.exec(l);if(b){if(!ul){O.push('<ul>');ul=1}O.push(`<li>${neg(b[1])}</li>`);continue}fu();if(!l)continue;
    const h=/^#{2,4} (.+?)( §)?$/.exec(l),c=/^::: ?(\w+)? ?(.*)$/.exec(l);if(h)O.push(`<h4>${neg(h[1])}</h4>`);else if(c)O.push(c[1]?`<div class="caixa"><h4>${neg(c[2])}</h4>`:'</div>');else O.push(`<p>${neg(l)}</p>`)}fu();ft();return O.join('')}
export{corrido}from'./texto.js';
export const tabelas=x=>(x.tab||[]).map(t=>`<div class="rola"><table><thead><tr>${t[0].map(c=>`<th>${e(c)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map(l=>l.length==1||l.slice(1).every(c=>!c)?`<tr><td colspan="${t[0].length}"><b>${e(String(l[0]||'').replace(/^§ /,''))}</b></td></tr>`:`<tr>${l.map(c=>`<td>${e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
export const bt=(a,t,{i='',c='',d={},t2=''}={})=>`<button type="button" class="bt ${c}" data-a="${a}" ${Object.entries(d).map(([k,v])=>`data-${k}="${e(v)}"`).join(' ')} ${t2?`aria-label="${e(t&&!t2.includes(t)?`${String(t).replace(/<[^>]+>/g,'').trim()}, ${t2}`:t2)}" title="${e(t2)}"`:''}>${i?ic(i):''}${t?`<span>${t}</span>`:''}</button>`;
export const imgDe=f=>{const s=f.foto||f.extras?.avatar||f.avatar||'';return /^(data:image\/|https:|\/)/.test(s)?s:/^ret-|^am-/.test(s)?'/img2/'+s:''};
export const foto=(f,cl='')=>{const s=imgDe(f);return`<span class="foto ${cl}"><img src="${e(s||'/img2/ret-233.webp')}" alt="" loading="lazy" ${s?'':'class="sem"'}></span>`};
export const vazio=(t,b='')=>`<div class="vazio"><img src="/img2/vazio.webp" alt="" width="520" height="520" loading="lazy"><p>${t}</p>${b}</div>`;
export const cab=(im,t,s,b='')=>`<section class="cab" style="--im:url(/img2/${im})"><div class="cx"><h1>${t}</h1><p>${s}</p>${b?`<div class="ac">${b}</div>`:''}</div></section>`;

/** lembra os blocos abertos e o foco antes de redesenhar; devolve quem repõe */
export const guarda=el=>{const ch=()=>{const n={};return $$('details',el).map(d=>{const k=(d.querySelector('h3')?.textContent||'').trim();n[k]=(n[k]||0)+1;return[k+'#'+n[k],d]})};const ab=new Map(ch().map(([k,d])=>[k,d.open])),a=document.activeElement,s=el.contains(a)&&a!==el&&['a','b','c','f'].map(k=>a.dataset[k]!=null&&Object.entries(a.dataset).map(([q,v])=>`[data-${q}="${CSS.escape(v)}"]`).join('')).find(Boolean);
  return()=>{for(const[k,d]of ch())if(ab.has(k)&&ab.get(k)!=d.open&&!d.dataset.manda)d.open=ab.get(k);if(s&&document.activeElement===document.body)$(s,el)?.focus({preventScroll:true})}};
// ---------- ações por clique
export const A={};
document.addEventListener('click',ev=>{const t=ev.target.closest('[data-a]');if(!t||t.disabled)return;const f=A[t.dataset.a];if(f){if(t.tagName=='A')ev.preventDefault();f(t,ev)}});

// ---------- campos: data-b="caminho.no.objeto"
export const X={o:null,mudou:()=>{},digita:()=>{}};
const poe=(o,p,v)=>{const k=p.split('/');let x=o;for(const q of k.slice(0,-1))x=x[q]??(x[q]={});x[k.at(-1)]=v};
export const pega=(o,p)=>p.split('/').reduce((x,k)=>x?.[k],o);
const valor=t=>t.type=='checkbox'?t.checked:'n'in t.dataset?(t.value===''?0:Math.max(t.min?+t.min:-9999,Math.min(t.max?+t.max:99999,Number(t.value)||0))):t.value;
document.addEventListener('input',ev=>{const t=ev.target;if(t.dataset.f&&A[t.dataset.f]){A[t.dataset.f](t,ev);return}if(!t.dataset.b||!X.o)return;if(t.tagName=='TEXTAREA'||t.type=='text'){poe(X.o,t.dataset.b,t.value);X.digita(t)}});
document.addEventListener('change',ev=>{const t=ev.target;if(t.dataset.c&&A[t.dataset.c]){A[t.dataset.c](t,ev);return}if(!t.dataset.b||!X.o)return;poe(X.o,t.dataset.b,valor(t));if(t.tagName=='TEXTAREA'||t.type=='text'&&!('r'in t.dataset))X.digita(t);else X.mudou(t)});
document.addEventListener('focusin',ev=>{const t=ev.target;if(t.type=='number')t.select?.()});
export const campo=(p,l,{t='text',o=X.o,ex='',cl='',pl=''}={})=>{const v=pega(o,p);return`<label class="campo ${cl}"><span>${l}</span>${t=='area'?`<textarea data-b="${p}" placeholder="${e(pl)}" ${ex}>${e(v)}</textarea>`:t=='num'?`<input type="number" inputmode="numeric" data-b="${p}" data-n value="${e(v??0)}" ${ex}>`:`<input type="text" data-b="${p}" value="${e(v)}" placeholder="${e(pl)}" ${ex}>`}</label>`};
export const escolha=(p,l,ops,{o=X.o,cl='',ex=''}={})=>{const v=String(pega(o,p)??'');return`<label class="campo ${cl}"><span>${l}</span><select data-b="${p}" ${ex}>${ops.map(x=>{const[k,t]=Array.isArray(x)?x:[x,x];return`<option value="${e(k)}" ${String(k)==v?'selected':''}>${e(t)}</option>`}).join('')}</select></label>`};
export const marca=(p,l,{o=X.o}={})=>`<label class="marca"><input type="checkbox" data-b="${p}" ${pega(o,p)?'checked':''}><span>${l}</span></label>`;

// ---------- janela
let J=null;const jn=$('#janela');
export function janela(r,{cl='',fim}={}){J={r,cl,fim};pinta();if(!jn.open)jn.showModal();jn.scrollTop=0;$('.jc',jn)?.scrollTo(0,0)}
function pinta(){const s=$('.jc',jn)?.scrollTop||0,fo=document.activeElement?.dataset?.f?document.activeElement:null,q=fo&&[fo.dataset.f,fo.selectionStart];jn.className=J.cl;const x=J.r(),rp=guarda(jn);jn.innerHTML=`<div class="jt"><h2>${x.t}</h2>${bt('fecha','',{i:'x',c:'so',t2:'Fechar'})}</div><div class="jc">${x.c}</div>${x.p?`<div class="jp">${x.p}</div>`:''}`;rp();$('.jc',jn).scrollTop=s;if(q){const n=$(`[data-f="${q[0]}"]`,jn);if(n){n.focus();try{n.setSelectionRange(q[1],q[1])}catch{}}}}
export const redesenha=()=>jn.open&&J&&pinta();
export function fecha(){const f=J?.fim;J=null;if(jn.open)jn.close();jn.innerHTML='';f?.()}
A.fecha=fecha;jn.addEventListener('cancel',ev=>{ev.preventDefault();fecha()});jn.addEventListener('mousedown',ev=>{if(ev.target==jn)fecha()});
export const confirma=(t,p,sim,f)=>janela(()=>({t,c:`<p>${p}</p>`,p:bt('fecha','Cancelar')+bt('confirmaSim',sim,{c:'pr'})}),{cl:'peq'})||(A.confirmaSim=()=>{fecha();f()});
export function aviso(t,tipo=''){const d=document.createElement('div');d.className='aviso '+tipo;d.innerHTML=t;const q=$('#avisos');q.append(d);while(q.children.length>2)q.firstChild.remove();setTimeout(()=>d.classList.add('sai'),tipo=='erro'?5200:2800);setTimeout(()=>d.remove(),tipo=='erro'?5600:3200)}
export const copia=async(t,m='Copiado')=>{try{await navigator.clipboard.writeText(t);aviso(m)}catch{janela(()=>({t:'Copie o texto',c:`<textarea readonly rows="4">${e(t)}</textarea>`}),{cl:'peq'})}};
export const baixa=(n,t)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
/** reduz a imagem no aparelho antes de guardar */
export async function reduz(arq,m=360){const b=await createImageBitmap(arq),s=Math.min(1,m/Math.min(b.width,b.height)),c=document.createElement('canvas'),l=Math.round(Math.min(b.width,b.height)*s);c.width=c.height=l;const q=Math.min(b.width,b.height);c.getContext('2d').drawImage(b,(b.width-q)/2,Math.max(0,(b.height-q)*.2),q,q,0,0,l,l);let u=c.toDataURL('image/webp',.82);if(u.length>90000)u=c.toDataURL('image/webp',.6);return u}

// ---------- dados
const CORES=[['','Padrão'],['#7a1a1e','Sangue'],['#3b3f8f','Energia amaldiçoada'],['#1f5f66','Alma'],['#6a4a12','Ouro velho'],['#4a2a63','Vazio'],['#24522f','Floresta']];
let corD='';try{corD=localStorage.getItem('fm:cor-dado')||''}catch{/* sem localStorage */}if(!CORES.some(x=>x[0]==corD))corD='';
const tinge=()=>corD?document.documentElement.style.setProperty('--dado',corD):document.documentElement.style.removeProperty('--dado');tinge();
export const D={modo:'n',h:[],de:null,aberto:false,oculto:false,t:null};
/** o que chega por link vem de outra pessoa: só nomes e textos longos, que a tela escapa, guardam sinais; o resto perde aspas e < > */
const LIVRE=new Set(['desc','t','func','notas','regra','tracos','ideais','ligacoes','complicacoes','dominio','tx','conceito','fase2','nota','obs']);
export function limpaFora(x,k='',n=0){if(n>14)return null;if(Array.isArray(x))return x.map(y=>limpaFora(y,k,n+1));if(x&&typeof x=='object'){const o={};for(const[a,v]of Object.entries(x))if(!/[<>"'&`]|^__proto__$|^constructor$/.test(a))o[a]=limpaFora(v,a,n+1);return o}if(typeof x!='string')return x;if(k=='id')return x.replace(/[^\w-]/g,'').slice(0,60);return LIVRE.has(k)?x:x.replace(/[<>"`]/g,'').replace(/&/g,'e')}
/** apagar o que não volta pede o nome escrito */
export const confirmaNome=(t,p,sim,nome,f)=>{const n=String(nome||'').trim()||'apagar';janela(()=>({t,c:`<p>${p}</p><label class="campo"><span>Para confirmar, escreva: <b>${e(n)}</b></span><input type="text" data-f="confN" autocomplete="off" autofocus></label>`,p:bt('fecha','Cancelar')+`<button type="button" class="bt pr" data-a="confirmaSim" disabled><span>${sim}</span></button>`}),{cl:'peq'});A.confN=i=>{$('#janela [data-a=confirmaSim]').disabled=i.value.trim().toLowerCase()!=n.toLowerCase()};A.confirmaSim=()=>{fecha();f()}};
const face=(r,f,k)=>`<i class="${r==f?'mx':r==1?'mn':''} ${k?'fora':''}">${r}</i>`;
const linha=x=>`<div class="rl ${x.crit?'crit':''} ${x.ruim?'ruim':''}"><div class="rn"><b>${e(x.nome)}</b>${x.quem?`<small>${e(x.quem)}</small>`:''}</div>${x.p.map(p=>`<div class="rp"><span class="rt">${e(p.t)}</span><span class="rf">${p.f}</span><strong>${p.v}</strong></div>`).join('')}${x.nota?`<p>${e(x.nota)}</p>`:''}</div>`;
export function mostra(x){x.quem=D.de?.nome||'';D.h.unshift(x);D.h.length=Math.min(D.h.length,40);desenhaDados();const b=$('#ult');b.innerHTML=linha(x);b.classList.remove('on');void b.offsetWidth;b.classList.add('on');clearTimeout(D.t);D.t=setTimeout(()=>b.classList.remove('on'),7000);
  if(D.de?.campanha&&N.S.user&&!D.oculto)N.S.camp[D.de.campanha]&&N.camp.rolou(D.de.campanha,{quem:x.quem||N.S.user.nome,nome:x.nome,p:JSON.stringify(x.p),nota:x.nota||'',crit:!!x.crit}),D.de.id&&(D.de.ult={n:x.nome,v:x.p.slice(0,2).map(y=>y.v),t:Date.now(),c:!!x.crit},N.camp.espelha(D.de))}
export const parteD20=(t,r)=>({t,f:r.r.map(v=>face(v,20,r.r.length>1&&v!=r.x)).join('')+`<u>${R.sin(r.b)}</u>`,v:r.total});
export const parteDado=(t,r)=>({t,f:r.dados.map(q=>q.r.map((v,i)=>face(v,q.f,q.fora?.includes(i))).join('')).join('')+`<u>${e(r.expr)}${r.dobra?' ×2':''}</u>`,v:r.total});
export function rola20(nome,b,ex={}){const m=ex.modo||D.modo,r=R.d20(b,m);D.modo='n';mostra({nome,p:[parteD20(m=='v'?'Vantagem':m=='d'?'Desvantagem':'d20',r)],crit:r.x==20,ruim:r.x==1,nota:r.x==20?'20 natural':r.x==1?'1 natural':ex.nota||''});return r}
export function rolaExpr(nome,t){const r=R.rolar(t);if(!r)return aviso('Não entendi esses dados. Escreva algo como 2d6+3.','erro');mostra({nome,p:[parteDado('Total',r)]});return r}
/** rolagem livre: um d20 sozinho na conta também obedece à vantagem ou à desvantagem escolhida */
const livre=(nome,t)=>{const m=D.modo,q=String(t).toLowerCase().replace(/\s/g,'').replace(/(^|[+-])1?d20(?=$|[+-])/,(_,a)=>a+(m=='v'?'2d20k1':'2d20kl1'));if(m=='n'||!q.includes('2d20k')||q==String(t).toLowerCase().replace(/\s/g,''))return rolaExpr(nome,t);const r=R.rolar(q);if(!r)return rolaExpr(nome,t);r.expr=String(t);D.modo='n';mostra({nome,p:[parteDado(m=='v'?'Vantagem':'Desvantagem',r)]});return r};
export function desenhaDados(){const d=$('#dados');if(!d.firstChild)d.innerHTML=`<div id="ult" role="status" aria-live="polite"></div><div id="mesa"></div>`;
  $('#mesa').innerHTML=`${D.aberto?`<section class="gav" aria-label="Rolar dados"><div class="jt"><h2>Dados</h2>${bt('dadosF','',{i:'x',c:'so',t2:'Fechar dados'})}</div><div class="dd">${[4,6,8,10,12,20,100].map(n=>`<button type="button" data-a="dado" data-n="${n}">d${n}</button>`).join('')}</div>
  <form class="ex" data-s="expr"><input type="text" name="x" placeholder="2d6+3 ou 3d20k1" title="k1 fica com o maior dado; kl1, com o menor" aria-label="Dados para rolar" autocomplete="off"><button class="bt pr">Rolar</button></form>
  <div class="seg" role="group" aria-label="Próximo d20">${[['d','Desvantagem'],['n','Normal'],['v','Vantagem']].map(([k,t])=>`<button type="button" data-a="modo" data-k="${k}" aria-pressed="${D.modo==k}">${t}</button>`).join('')}</div>${D.modo=='n'?'':`<p class="mu">Vale para o próximo d20 e depois volta ao normal.</p>`}
  <div class="cor" role="group" aria-label="Cor dos dados">${CORES.map(([k,n])=>`<button type="button" data-a="corD" data-k="${k}" style="--c:${k||'#2b2626'}" aria-label="${n}" title="${n}" aria-pressed="${corD==k}"></button>`).join('')}</div>${D.de?.campanha?`<label class="marca"><input type="checkbox" data-c="oculto" ${D.oculto?'checked':''}><span>Não mostrar à campanha</span></label>`:''}<div class="hist">${D.h.map(linha).join('')||'<p class="mu">As rolagens aparecem aqui.</p>'}</div></section>`:''}<button type="button" class="bola" data-a="dadosA" aria-expanded="${D.aberto}" aria-label="Rolar dados">${ic('dices')}${D.modo!='n'?`<em>${D.modo=='v'?'V':'D'}</em>`:''}</button>`}
A.corD=t=>{corD=t.dataset.k;try{localStorage.setItem('fm:cor-dado',corD)}catch{/* sem localStorage */}tinge();desenhaDados()};
A.dadosA=()=>{D.aberto=!D.aberto;desenhaDados()};A.dadosF=()=>{D.aberto=false;desenhaDados()};A.dado=t=>livre('d'+t.dataset.n,'1d'+t.dataset.n);A.modo=t=>{D.modo=t.dataset.k;desenhaDados()};A.oculto=t=>{D.oculto=t.checked};
export const Fm={expr:f=>{const v=f.x.value.trim();if(v)livre(v,v)}};
document.addEventListener('submit',ev=>{const f=ev.target;if(f.dataset.s&&Fm[f.dataset.s]){ev.preventDefault();Fm[f.dataset.s](f)}});
export{R,N,ic};

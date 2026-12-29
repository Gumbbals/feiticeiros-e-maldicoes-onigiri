/* Documentos de homebrew ao lado da ficha: PDF, Word ou texto do aparelho, e arquivos do Google Drive e do Google Docs. */
import{gira,relogio,relogioMini}from'./relogio.js';import{$,$$,e,ic,bt,A,Fm,N,janela,fecha,aviso,redesenha}from'./ui.js';
import{S}from'./app.js';import{idb}from'../dados/idb';import{reconhecerLink,tipoDoArquivo}from'../documentos/fontes';
const TETO=60*1048576;
const mb=n=>(n/1048576).toFixed(1).replace('.',',')+' MB';
const NT={pdf:'PDF',drive:'Google Drive',gdoc:'Google Docs',docx:'Word',texto:'Texto',link:'Link'};
export const deOnde=d=>`${NT[d.tipo]||'Documento'}${d.tam?', '+mb(d.tam):''}${d.local?', neste aparelho':''}`;
/** o homebrew guarda o documento em h.doc; a ficha guarda uma cópia da referência em f.docs */
const cria=(nome,doc)=>N.salvar('homebrew',{id:doc.id,tipo:'documento',nome,doc},true);

// ---------- formulário
let mo='drive',alvo=null,feito=null;
export function formDoc(h,cb){alvo=h;feito=cb;mo=h?.doc?.local?'pdf':'drive';janela(()=>({t:h?'Trocar o arquivo':'Adicionar documento',c:`<div class="seg">${[['drive','Link do Drive'],['pdf','Arquivo do aparelho']].map(([k,n])=>`<button type="button" data-a="docM" data-k="${k}" aria-pressed="${mo==k}">${n}</button>`).join('')}</div><form data-s="doc" class="pil esp">${mo=='drive'?`<label class="campo"><span>Link do Google Drive, do Google Docs ou de um PDF</span><input type="url" name="u" required value="${e(alvo?.doc?.url||'')}" placeholder="https://drive.google.com/file/d/…"></label><p class="mu">Quem abrir a ficha precisa ter acesso ao arquivo. Para a mesa toda ler, deixe como “Qualquer pessoa com o link”.</p>`:`<label class="campo"><span>PDF, Word (.docx) ou texto, até 60 MB</span><input type="file" name="f" accept="application/pdf,.pdf,.docx,.md,.txt" required></label><p class="mu">O arquivo fica só neste aparelho e abre mesmo sem internet. Para abrir em outros, ponha no Drive e use o link.</p>`}<label class="campo"><span>Nome${mo=='pdf'?' (vazio usa o do arquivo)':''}</span><input type="text" name="n" maxlength="60" value="${e(alvo?.nome||'')}" ${mo=='drive'?'required':''}></label><button class="bt pr">${h?'Trocar arquivo':'Adicionar documento'}</button></form>`}),{cl:'peq'})}
A.docM=t=>{mo=t.dataset.k;redesenha()};
Fm.doc=async q=>{const b=$('button.pr',q),txt=b.textContent;let doc,arq=null;const id=alvo?.id||N.nid();
  if(mo=='drive'){const r=reconhecerLink(q.u.value);if(!r)return aviso('Este endereço não é válido. Copie pelo botão Compartilhar do arquivo.','erro');if(r.tipo=='link')return aviso(r.motivo,'erro');doc={id,tipo:r.tipo,url:r.url}}
  else{arq=q.f.files[0];if(!arq)return;if(arq.size>TETO)return aviso(`Este arquivo tem ${mb(arq.size)}. O limite é 60 MB; ponha no Drive e use o link.`,'erro');const tipo=tipoDoArquivo(arq.name,arq.type);if(!tipo)return aviso('Use um PDF, um Word (.docx) ou um arquivo de texto.','erro');doc={id,tipo,local:'doc-'+id+'-'+N.nid(6),tam:arq.size}}
  b.disabled=true;b.innerHTML=relogioMini('Guardando…');const nome=q.n.value.trim()||arq?.name.replace(/\.\w+$/,'').slice(0,60)||'Documento';doc.titulo=nome;
  try{if(arq)await idb.put('arquivos',doc.local,{nome:arq.name,tipo:doc.tipo,dados:await arq.arrayBuffer()});const velho=alvo?.doc?.local;let h=alvo;if(h){h.nome=nome;h.doc=doc;N.salvar('homebrew',h,true);for(const f of Object.values(S.d.feiticeiros)){const i=(f.docs||[]).findIndex(d=>d.id==id);if(i>=0){f.docs[i]={...doc};N.salvar('feiticeiros',f)}}}else h=cria(nome,doc);
    if(velho&&velho!=doc.local)await idb.del('arquivos',velho).catch(()=>{});fecha();aviso('Documento guardado');feito?.(h)}
  catch(x){console.warn('documento',x);b.disabled=false;b.textContent=txt;aviso(x.name=='QuotaExceededError'?'Não há espaço neste aparelho para o arquivo. Use o link do Drive.':'Não deu para guardar o arquivo. Tente de novo.','erro')}};

// ---------- leitor
let lib=null;const pdfjs=()=>lib??=Promise.all([import('pdfjs-dist'),import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([m,w])=>{m.GlobalWorkerOptions.workerSrc=w.default;return m}).catch(x=>{lib=null;throw x});
const chP=h=>'fm:pag:'+h.id,le=k=>{try{return localStorage.getItem(k)}catch{return null}},poe=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}};
const lim=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
/** põe o documento dentro de el; devolve como desligar */
export function leitor(el,h){let vivo=true,doc=null,ob=null,ro=null,tm=0;const fim=()=>{vivo=false;ob?.disconnect();ro?.disconnect();clearTimeout(tm);doc?.destroy();el._v=null};
  const msg=(t,b='')=>el.innerHTML=`<div class="dmsg"><p>${t}</p>${b}</div>`;
  const inc=reconhecerLink(h.url||'')?.incorporar;if(h.url&&inc){el.innerHTML=`<iframe src="${e(inc)}" title="${e(h.titulo||'Documento')}" allow="fullscreen" referrerpolicy="no-referrer-when-downgrade"></iframe>`;return fim}
  if(!h.local&&!h.url){msg('Este documento não tem endereço nem arquivo.');return fim}
  el.innerHTML=relogio('Abrindo o documento…');(async()=>{let m,b;
    try{if(h.local){const a=await idb.get('arquivos',h.local);if(!vivo)return;if(!a)return msg('Este arquivo está em outro aparelho. Abra o site por lá, ou troque por um link do Drive.');b=a.dados instanceof Blob?await a.dados.arrayBuffer():a.dados.slice(0)}else{const r=await fetch(h.url);if(!r.ok)throw Error(r.status);b=await r.arrayBuffer()}if(!vivo)return}
    catch(x){console.warn('documento',x);return msg(h.url?'O endereço não deixou abrir aqui dentro.':'O arquivo não abriu.',h.url?`<a class="bt" href="${e(h.url)}" target="_blank" rel="noopener"><span>Abrir em outra aba</span></a>`:'')}
    if(h.tipo=='texto'){el.innerHTML=`<div class="dtxt"><pre></pre></div>`;$('pre',el).textContent=new TextDecoder().decode(b);return}
    if(h.tipo=='docx'){try{const[mm,dp]=await Promise.all([import('mammoth'),import('dompurify')]),r=await(mm.default??mm).convertToHtml({arrayBuffer:b});if(vivo)el.innerHTML=`<div class="dtxt">${dp.default.sanitize(r.value)}</div>`}catch(x){console.warn('docx',x);if(vivo)msg('Este Word não abriu. Salve como PDF e tente de novo.')}return}
    try{m=await pdfjs();doc=await m.getDocument({data:b,isEvalSupported:false}).promise}
    catch(x){console.warn('pdf',x);if(vivo)msg(x.name=='PasswordException'?'Este PDF tem senha. Tire a senha e envie de novo.':'Este arquivo está com defeito e não abriu.');return}
    if(!vivo)return doc.destroy();const n=doc.numPages,p1=(await doc.getPage(1)).getViewport({scale:1}),sum=await doc.getOutline().catch(()=>null);if(!vivo)return;
    el.innerHTML=`<div class="dbar"><label><span class="oc">Página</span><input type="number" inputmode="numeric" min="1" max="${n}" value="1" data-c="docP"></label><span class="mu">de ${n}</span>${bt('docZ','',{i:'zoom-out',c:'so',d:{n:-1},t2:'Diminuir a página'})}${bt('docZ','',{i:'zoom-in',c:'so',d:{n:1},t2:'Aumentar a página'})}${sum?.length?bt('docS','',{i:'layers',c:'so',t2:'Sumário do documento'}):''}<form data-s="docB"><input type="text" name="q" placeholder="Procurar" aria-label="Procurar no documento" autocomplete="off"><button class="bt so" aria-label="Achar a próxima">${ic('search')}</button></form></div><div class="dpag" tabindex="0" role="region" aria-label="Páginas do documento">${Array.from({length:n},(_,i)=>`<div class="dp" data-i="${i+1}" style="aspect-ratio:${p1.width}/${p1.height}"></div>`).join('')}</div>`;
    const cx=$('.dpag',el),D=$$('.dp',cx),feitas=new Map(),textos=[];let z=1,at=1;
    const solta=i=>{const x=feitas.get(i);if(!x)return;x.r?.cancel();feitas.delete(i);D[i-1].innerHTML=''};
    const faz=async i=>{if(feitas.has(i))return;const x={};feitas.set(i,x);const d=D[i-1];try{const p=await doc.getPage(i);if(feitas.get(i)!==x)return;const v1=p.getViewport({scale:1});d.style.aspectRatio=v1.width+'/'+v1.height;let s=d.clientWidth/v1.width*Math.min(2,devicePixelRatio||1);s=Math.min(s,Math.sqrt(14e6/(v1.width*v1.height)));const v=p.getViewport({scale:s}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;c.setAttribute('role','img');c.setAttribute('aria-label','Página '+i);x.r=p.render({canvasContext:c.getContext('2d'),viewport:v});await x.r.promise;if(feitas.get(i)===x)d.replaceChildren(c)}catch(q){if(q?.name!='RenderingCancelledException')console.warn('página',i,q);if(feitas.get(i)===x)feitas.delete(i)}};
    ob=new IntersectionObserver(L=>{for(const q of L){const i=+q.target.dataset.i;q.isIntersecting?faz(i):solta(i)}},{root:cx,rootMargin:'120% 0px'});
    const vaiP=(i,s)=>{i=Math.max(1,Math.min(n,i||1));cx.scrollTo({top:D[i-1].offsetTop-6,behavior:'instant'});if(!s)marca(i)},marca=i=>{at=i;const c=$('[data-c=docP]',el);if(c&&document.activeElement!==c)c.value=i;poe(chP(h),i)};
    const refaz=()=>{clearTimeout(tm);tm=setTimeout(()=>{for(const i of[...feitas.keys()]){solta(i)}for(const d of D){ob.unobserve(d);ob.observe(d)}},180)};
    let px=0;cx.addEventListener('scroll',()=>{if(px)return;px=requestAnimationFrame(()=>{px=0;const y=cx.scrollTop+cx.clientHeight*.35;let a=0,b=n-1;while(a<b){const k=(a+b+1)>>1;D[k].offsetTop<=y?a=k:b=k-1}if(a+1!=at)marca(a+1)})},{passive:true});
    let lg=cx.clientWidth;ro=new ResizeObserver(()=>{if(Math.abs(cx.clientWidth-lg)<2)return;lg=cx.clientWidth;vaiP(at,1);refaz()});ro.observe(cx);
    el._v={ir:vaiP,zoom:k=>{z=Math.max(.5,Math.min(3,z*(k>0?1.25:.8)));cx.style.setProperty('--dz',z);vaiP(at,1);refaz()},
      sumario:async()=>{const L=[],pega=async(o,nv)=>{for(const q of o){let i=0;try{const d=typeof q.dest=='string'?await doc.getDestination(q.dest):q.dest;if(d?.[0])i=typeof d[0]=='object'?await doc.getPageIndex(d[0])+1:d[0]+1}catch{}L.push([q.title,i,nv]);if(nv<1&&q.items?.length)await pega(q.items,nv+1)}};await pega(sum,0);A.docI=t=>{fecha();vaiP(+t.dataset.n)};janela(()=>({t:'Sumário',c:`<div class="dsum">${L.map(([t,i,nv])=>`<button type="button" data-a="docI" data-n="${i}" ${i?'':'disabled'} style="padding-left:${12+nv*18}px"><span>${e(t)}</span><b>${i||''}</b></button>`).join('')}</div>`}),{cl:'peq'})},
      busca:async q=>{q=lim(q.trim());if(!q)return;for(let k=1;k<=n;k++){const i=(at-1+k)%n+1;textos[i]??=lim((await(await doc.getPage(i)).getTextContent()).items.map(x=>x.str+(x.hasEOL?' ':'')).join('')).replace(/\s+/g,' ');if(!vivo)return;if(textos[i].includes(q)){vaiP(i);return aviso(`Achei na página ${i}`)}}aviso(textos.some(Boolean)?'Não achei isso no documento.':'Este PDF é só imagem, então não dá para procurar texto nele.','erro')}};
    requestAnimationFrame(()=>{vaiP(+le(chP(h))||h.pagina||1);D.forEach(d=>ob.observe(d))})})();return fim}
const vis=t=>t.closest('.visor')?._v;
A.docP=t=>vis(t)?.ir(+t.value);A.docZ=t=>vis(t)?.zoom(+t.dataset.n);A.docS=t=>vis(t)?.sumario();Fm.docB=async f=>{const b=$('button',f);gira(b);await vis(f)?.busca(f.q.value);b.disabled=false};

// ---------- painel ao lado da ficha
let ab=null;const R=document.documentElement,chA=id=>'fm:doc:'+id,larg=()=>innerWidth>=1000;
const medida=()=>{const w=+le('fm:docL')||44,a=+le('fm:docA')||50;R.style.setProperty('--dw',Math.max(26,Math.min(70,w))+'vw');R.style.setProperty('--dh',Math.max(25,Math.min(80,a))+'dvh');ab?.el.querySelector('.dbo').setAttribute('aria-valuenow',Math.round(larg()?w:a))};
export function fechaDoc(lembra){if(!ab)return;ab.fim();ab.el.remove();if(!lembra)poe(chA(ab.f),null);ab=null;R.classList.remove('comdoc','docheio')}
/** L: documentos da ficha, já carregados */
export function abreDoc(fid,L,id){const h=L.find(x=>x.id==id)||L[0];if(!h)return;fechaDoc(true);poe(chA(fid),h.id);medida();
  const el=document.createElement('aside');el.id='dcl';el.setAttribute('aria-label','Documento');el.innerHTML=`<div class="dbo" role="separator" tabindex="0" aria-valuemin="25" aria-valuemax="80" aria-valuenow="50" aria-label="Tamanho do documento. Arraste ou use as setas."></div><div class="dcab">${L.length>1?`<select data-c="docT" aria-label="Documento aberto">${L.map(x=>`<option value="${x.id}" ${x==h?'selected':''}>${e(x.titulo||'Documento')}</option>`).join('')}</select>`:`<h2>${e(h.titulo||'Documento')}</h2>`}${h.url&&/^https?:/.test(h.url)?`<a class="bt so" href="${e(h.url)}" target="_blank" rel="noopener" aria-label="Abrir em outra aba" title="Abrir em outra aba">${ic('log-in')}</a>`:''}${bt('docCh','',{i:'maximize',c:'so',t2:'Tela cheia'})}${bt('docF','',{i:'x',c:'so',t2:'Fechar documento'})}</div><div class="visor"></div>`;
  $('#tela').after(el);R.classList.add('comdoc');ab={f:fid,el,L,fim:leitor($('.visor',el),h)};medida();puxa($('.dbo',el))}
A.docF=()=>{fechaDoc()};A.docT=t=>abreDoc(ab.f,ab.L,t.value);A.docCh=()=>R.classList.toggle('docheio');
export const docAberto=fid=>le(chA(fid));
function puxa(b){const muda=v=>{const l=larg(),k=l?'fm:docL':'fm:docA';poe(k,Math.round(Math.max(l?26:25,Math.min(l?70:80,v))*10)/10);medida()};
  b.addEventListener('pointerdown',ev=>{b.setPointerCapture(ev.pointerId);ab.el.classList.add('pux');ev.preventDefault()});b.addEventListener('pointermove',ev=>{if(!b.hasPointerCapture(ev.pointerId))return;larg()?muda((innerWidth-ev.clientX)/innerWidth*100):muda((innerHeight-ev.clientY)/innerHeight*100)});
  const fim=()=>ab?.el.classList.remove('pux');b.addEventListener('pointerup',fim);b.addEventListener('pointercancel',fim);
  b.addEventListener('keydown',ev=>{const s={ArrowLeft:3,ArrowUp:3,ArrowRight:-3,ArrowDown:-3}[ev.key];if(!s)return;ev.preventDefault();muda((+le(larg()?'fm:docL':'fm:docA')||(larg()?44:50))+s)})}
addEventListener('keydown',ev=>{if(ev.key=='Escape'&&R.classList.contains('docheio'))R.classList.remove('docheio')});

// ---------- documentos de uma ficha
export function janelaDocs(f,dono,mudou){const abre=id=>{fecha();abreDoc(f.id,f.docs,id)};
  const poe1=h=>{f.docs??=[];if(!f.docs.some(d=>d.id==h.id))f.docs.push({...h.doc,titulo:h.nome||'Documento'});mudou();abre(h.id)};
  janela(()=>{const T=f.docs||[],O=Object.values(S.d.homebrew).filter(h=>h.tipo=='documento'&&!T.some(d=>d.id==h.id));return{t:'Documentos da ficha',c:`${T.map(d=>`<div class="gk"><div class="cres"><h3>${e(d.titulo||'Documento')}</h3><p>${deOnde(d)}</p></div><div class="rol">${bt('dfA','Abrir ao lado',{c:'mi pr',d:{id:d.id}})}${dono?bt('dfT','',{i:'x',c:'so',d:{id:d.id},t2:'Tirar '+(d.titulo||'documento')+' da ficha'}):''}</div></div>`).join('')||'<p class="mu">Ponha aqui o PDF da sua técnica, uma homebrew da mesa ou um arquivo do Drive. Ele abre ao lado da ficha.</p>'}${dono&&O.length?`<h3 class="esp">Da sua homebrew</h3>${O.map(h=>`<div class="gk"><div class="cres"><h3>${e(h.nome||'Documento')}</h3><p>${deOnde(h.doc||{})}</p></div>${bt('dfP','Pôr na ficha',{c:'mi',d:{id:h.id}})}</div>`).join('')}`:''}`,p:dono?bt('dfN','Adicionar documento',{i:'plus',c:'pr'}):''}});
  A.dfA=t=>abre(t.dataset.id);A.dfP=t=>poe1(S.d.homebrew[t.dataset.id]);A.dfN=()=>formDoc(null,poe1);
  A.dfT=t=>{const id=t.dataset.id;f.docs=f.docs.filter(d=>d.id!=id);if(docAberto(f.id)==id)fechaDoc();mudou();redesenha()}}
/** ao abrir a ficha, o documento que estava ao lado volta */
export function reabre(f){const id=docAberto(f.id);if(!id||ab?.f==f.id||!larg())return;if(!(f.docs||[]).some(d=>d.id==id))return poe(chA(f.id),null);if(!ab&&location.pathname=='/feiticeiro/'+f.id)abreDoc(f.id,f.docs,id)}

/* Escudo do Narrador, mesa virtual e retrato para transmissão. */
import{gira,relogioMini}from'./relogio.js';import{guarda,$,$$,e,ic,bt,A,Fm,D,R,N,foto,vazio,janela,fecha,confirma,aviso,rolaExpr}from'./ui.js';
import{S,G}from'./app.js';import{Q,Cb,carrega,mestre,salvaM,cartao,listaRol,painelCombate,naoDeu}from'./mesa.js';import{listaAm}from'./ameacas.js';import{PATAMAR}from'./criatura.js';

// ---------- escudo
const LES=[['rol','Resultados'],['fichas','Fichas'],['comb','Combates'],['dados','Dados do Narrador'],['notas','Anotações']];
export function escudo(t,p){
  if(Q.id!=p[0]&&!Cb.aba)Cb.aba='fichas';Cb.aba=Cb.aba||'fichas';if(!carrega(t,p[0],pinta,{so:true}))return;const K=Q.K;
  t.innerHTML=`<div class="cx" style="width:min(1420px,100% - 32px)"><div class="lin esp"><h1 class="cres" style="font-size:1.9rem;flex:1 1 280px">Escudo do Narrador</h1><a class="bt mi" href="/campanha/${K.id}">${ic('chevron-left')}<span>${e(K.nome)}</span></a><a class="bt mi" href="/mesa/${K.id}">${ic('map')}<span>Mesa virtual</span></a>${bt('convida','Convidar',{i:'link',c:'mi'})}</div>
  <div class="esc esp"><aside><h2>Resultados</h2><div id="erol"></div></aside><section><div class="ab" role="tablist" id="eab"></div><div id="ecp"></div></section></div></div>`;pinta();
  function pinta(so){const c=$('#ecp');if(!c)return;if(!so||so=='rol')$('#erol').innerHTML=listaRol();const a=Cb.aba;
    $('#eab').innerHTML=LES.map(([k,n])=>`<button type="button" role="tab" class="${k=='rol'?'so-m':''}" data-a="abE" data-k="${k}" aria-selected="${a==k}">${n}</button>`).join('');
    const fo=document.activeElement;if(so&&(c.contains(fo)&&/INPUT|TEXTAREA/.test(fo.tagName)||{rol:'rol',fichas:'fichas comb',mesa:'comb dados notas'}[so].indexOf(a)<0))return;const rp=guarda(c);c.innerHTML=PE[a]();rp()}
  A.abE=b=>{Cb.aba=b.dataset.k;pinta()}}
const PE={
 rol:()=>listaRol(),
 fichas:()=>Q.FC.length?`<div class="cart cfs">${Q.FC.map(x=>cartao(x,true)).join('')}</div>`:vazio('Nenhuma ficha na campanha ainda.',bt('convida','Convidar jogadores',{i:'link',c:'pr'})),
 comb:painelCombate,
 dados:()=>!Q.MS?relogioMini('Abrindo…'):`<div class="pil" style="max-width:680px"><div class="dd" style="margin:0">${[4,6,8,10,12,20,100].map(n=>`<button type="button" data-a="dado" data-n="${n}">d${n}</button>`).join('')}</div><form class="ex" data-s="expr"><input type="text" name="x" placeholder="Rolar dados: 2d6+3" aria-label="Rolar dados" autocomplete="off"><button class="bt pr">Rolar</button></form>
  <label class="marca"><input type="checkbox" data-c="oculto" ${D.oculto?'checked':''}><span>Rolar em segredo: os jogadores não veem</span></label>
  <h3>Rolagens guardadas</h3>${Q.MS.dados.map((x,i)=>`<div class="gk"><div class="cres"><h3>${e(x.n)}</h3><p>${e(x.x)}</p></div>${bt('rolaG','Rolar',{i:'dices',c:'mi pr',d:{i}})}${bt('tiraG','',{i:'x',c:'so',d:{i},t2:'Apagar '+x.n})}</div>`).join('')||'<p class="mu">Guarde aqui as que você repete, como a armadilha do corredor ou o dano da queda.</p>'}
  <form data-s="guardaD" class="lin e"><label class="campo cres" style="flex:2 1 180px"><span>Nome</span><input type="text" name="n" required maxlength="50"></label><label class="campo cres" style="flex:1 1 110px"><span>Dados</span><input type="text" name="x" required placeholder="3d6+4" maxlength="40"></label><button class="bt">Guardar</button></form></div>`,
 notas:()=>!Q.MS?relogioMini('Abrindo…'):`<label class="campo"><span>Só você lê</span><textarea data-f="notasC" rows="20">${e(Q.MS.notas)}</textarea></label>`};
A.notasC=t=>{Q.MS.notas=t.value;salvaM(1)};A.rolaG=t=>{const x=Q.MS.dados[+t.dataset.i];rolaExpr(x.n,x.x)};A.tiraG=t=>{Q.MS.dados.splice(+t.dataset.i,1);salvaM()};
Fm.guardaD=f=>{const x=f.x.value.trim();if(!R.rolar(x))return aviso('Não entendi esses dados. Escreva algo como 3d6+4.','erro');Q.MS.dados.push({n:f.n.value.trim(),x});document.activeElement.blur();salvaM()};

// ---------- mesa virtual
let L=[],P=[],OC=[],cid='',pan='',sub='cena',v={x:0,y:0,z:1},ouvP=null,pg=null,prim=true,el='';
const cena=()=>L.find(c=>c.id==cid),ALT=1400;
const RAIL=[['cenas','Cenas','map',1],['pecas','Peças','circle-user-round',1],['comb','Combate','swords',1],['rol','Rolagens','history',0],['fichas','Fichas','users',0]];
const arq=s=>/^(data:image\/|https:)/.test(s)?s:'/img2/'+s;
export function mesaV(t,p){
  if(Q.id!=p[0]){L=[];P=[];cid='';pan=''}prim=true;el='';if(!carrega(t,p[0],so=>{if(so=='fichas')junta();painel(so)}))return;const K=Q.K,m=mestre();
  document.body.className='vtt';if(!m&&pan!='fichas')pan='';if(m&&!pan&&innerWidth>900)pan='cenas';
  t.innerHTML=`<h1 class="oc">Mesa virtual: ${e(K.nome)}</h1><div class="vt0"><div id="pal" role="region" tabindex="0" aria-label="Mapa da cena. Arraste para mover, use a roda ou dois dedos para aproximar."><div id="mapa"></div></div><div class="vcab"><a class="bt mi" href="/campanha/${K.id}" aria-label="Voltar à campanha">${ic('chevron-left')}<span>${e(K.nome)}</span></a><b id="vno"></b></div>
  <nav class="rail" aria-label="Mesa">${RAIL.filter(x=>m||!x[3]).map(([k,n,i])=>`<button type="button" data-a="vPan" data-k="${k}">${ic(i)}<span>${n}</span></button>`).join('')}${m?`<a href="/escudo/${K.id}">${ic('shield-half')}<span>Escudo</span></a>`:''}</nav><aside class="vpan" id="vpan"></aside>
  <div class="vzoom">${bt('vZ','',{i:'zoom-out',c:'so',d:{n:-1},t2:'Afastar'})}<output id="vz">100%</output>${bt('vZ','',{i:'zoom-in',c:'so',d:{n:1},t2:'Aproximar'})}${bt('vZ','',{i:'maximize',c:'so',d:{n:0},t2:'Ver o mapa inteiro'})}</div></div>`;
  dedos($('#pal'));painel();
  G.limpa.push(N.camp.cenas(K.id,m,x=>{L=x.sort((a,b)=>(a.criada||0)-(b.criada||0));if(!cena()){const n=(L.find(c=>c.visivel)||L[0])?.id||'';abre(n)}else if(!m&&!cena()?.visivel)abre(L[0]?.id||'');mapa();painel('cenas')}),m?N.camp.ocultas(K.id,x=>{OC=x.map(y=>({...y,oculto:true}));junta()}):()=>{},()=>{ouvP?.();ouvP=null;pg=null;OC=[];document.body.classList.remove('comp')});
  if(cid)abre(cid)}
function abre(id){const mud=id!=cid;cid=id;ouvP?.();ouvP=null;if(mud){P=[];el='';prim=true}if(id)junta();mapa()}
/** peças à vista chegam com as fichas; as escondidas, só para quem narra */
function junta(){P=[...Q.PC,...OC].filter(x=>x.cena==cid);pecas();painel('pecas')}
const px=c=>({l:ALT,a:Math.round(ALT*(c.a/c.l)),g:ALT/c.grade});
function mapa(){const m=$('#mapa'),c=cena();if(!m)return;$('#vno').textContent=c?.nome||'';if(!c){m.dataset.c='';m.style.cssText='';m.innerHTML='';const q=$('#pal');q.classList.add('nada');q.dataset.t=mestre()?'Crie uma cena para começar: dê um nome e escolha a imagem do mapa.':'O Narrador ainda não está mostrando nenhuma cena.';return}
  $('#pal').classList.remove('nada');const k=c.id+c.mapa.length+c.grade+c.linhas+c.mapa.slice(-40);if(m.dataset.c!=k){const s=px(c);m.dataset.c=k;m.style.width=s.l+'px';m.style.height=s.a+'px';m.innerHTML=`${c.mapa?`<img src="${e(arq(c.mapa))}" alt="" draggable="false">`:''}${c.linhas?`<div class="gr" style="background-size:${s.g}px ${s.g}px"></div>`:''}<div id="pcs"></div>`}
  if(prim){prim=false;caber()}else poe();pecas()}
const poe=()=>{const m=$('#mapa');if(!m)return;m.style.transform=`translate(${v.x}px,${v.y}px) scale(${v.z})`;m.style.setProperty('--z',1/v.z);$('#vz').textContent=Math.round(v.z*100)+'%'};
function caber(){const c=cena(),q=$('#pal');if(!c||!q)return;const s=px(c),r=q.getBoundingClientRect(),d=innerWidth>900&&pan?360:0,l=r.width-d-(innerWidth>900?84:0),x0=innerWidth>900?84:0;v.z=Math.min(l/s.l,(r.height-40)/s.a,2);v.x=x0+(l-s.l*v.z)/2;v.y=(r.height-s.a*v.z)/2;poe()}
const zoom=(n,x,y)=>{const z=Math.max(.15,Math.min(4,n)),q=$('#pal').getBoundingClientRect();x??=q.width/2;y??=q.height/2;v.x=x-(x-v.x)*z/v.z;v.y=y-(y-v.y)*z/v.z;v.z=z;poe()};
A.vZ=t=>{const n=+t.dataset.n;n?zoom(v.z*(n>0?1.25:.8)):caber()};
const minha=x=>mestre()||x.dono==S.user.uid;
function pecas(){const q=$('#pcs'),c=cena();if(!q||!c)return;if(pg?.id)return;const g=px(c).g,fo=document.activeElement?.dataset?.pc;
  q.innerHTML=P.map(x=>{const F=x.fid&&Q.FC.find(f=>f.id==x.fid),w=g*x.tam;return`<button type="button" class="pc ${el==x.id?'el':''} ${x.oculto?'oc2':''} ${minha(x)?'mv':''}" data-pc="${x.id}" style="left:${x.x*g}px;top:${x.y*g}px;width:${w}px;height:${w}px;--c:${/^#[0-9a-f]{6}$/i.test(x.cor)?x.cor:'#a92127'}" aria-label="${e(x.nome)}${x.oculto?', escondida dos jogadores':''}">${`<img src="${e(arq(x.img||'ret-233.webp'))}" alt="" draggable="false">`}<span>${e(x.nome)}</span>${F?`<i style="width:${F.pvMax?F.pv/F.pvMax*100:0}%"></i>`:''}</button>`}).join('');if(fo)$(`[data-pc="${fo}"]`,q)?.focus({preventScroll:true})}
/** arrastar o mapa, arrastar peças, pinça e roda */
function dedos(q){const pt=new Map();let di=0,ini=null;pg=null;
  const loc=ev=>{const r=q.getBoundingClientRect();return[ev.clientX-r.left,ev.clientY-r.top]};
  q.addEventListener('pointerdown',ev=>{if(ev.button)return;pt.set(ev.pointerId,loc(ev));q.setPointerCapture(ev.pointerId);const b=ev.target.closest('.pc'),x=b&&P.find(y=>y.id==b.dataset.pc);
    if(pt.size==2){if(pg?.id){pg.id='';pecas()}const[a,z]=[...pt.values()];di=Math.hypot(a[0]-z[0],a[1]-z[1]);ini=null;pg={}}
    else if(x&&minha(x)){pg={id:x.id,x,b,p:loc(ev),x0:x.x,y0:x.y}}else pg={p:loc(ev),v0:{...v},toque:x?.id}});
  q.addEventListener('pointermove',ev=>{if(!pt.has(ev.pointerId)||!pg)return;pt.set(ev.pointerId,loc(ev));
    if(pt.size==2){const[a,z]=[...pt.values()],d=Math.hypot(a[0]-z[0],a[1]-z[1]),c=[(a[0]+z[0])/2,(a[1]+z[1])/2];if(ini){v.x+=c[0]-ini[0];v.y+=c[1]-ini[1]}ini=c;if(di)zoom(v.z*d/di,...c);di=d;return}
    if(!pg.p)return;const[x,y]=loc(ev),dx=x-pg.p[0],dy=y-pg.p[1];if(!pg.foi&&Math.hypot(dx,dy)<5)return;pg.foi=true;
    if(pg.id){const g=px(cena()).g;pg.nx=pg.x0+dx/v.z/g;pg.ny=pg.y0+dy/v.z/g;pg.b.style.left=pg.nx*g+'px';pg.b.style.top=pg.ny*g+'px';pg.b.classList.add('ar');const m=Math.max(Math.abs(Math.round(pg.nx-pg.x0)),Math.abs(Math.round(pg.ny-pg.y0)))*1.5;pg.b.dataset.m=String(m).replace('.',',')+' m'}
    else{v.x=pg.v0.x+dx;v.y=pg.v0.y+dy;poe()}});
  const fim=ev=>{if(!pt.delete(ev.pointerId))return;if(pt.size){pg={};ini=null;di=0;if(pt.size==1)pg={p:[...pt.values()][0],v0:{...v},foi:true};return}const a=pg;pg=null;if(!a)return;
    if(a.id){if(a.foi&&ev.type!='pointercancel'){anda(a.x,Math.round(a.nx),Math.round(a.ny))}else if(!a.foi)toca(a.id);pecas()}else if(!a.foi)toca(a.toque||'')};
  q.addEventListener('pointerup',fim);q.addEventListener('pointercancel',fim);
  q.addEventListener('wheel',ev=>{ev.preventDefault();zoom(v.z*Math.exp(-ev.deltaY*(ev.ctrlKey?.01:.0015)),...loc(ev))},{passive:false});
  q.addEventListener('keydown',ev=>{const s={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];if(!s)return;ev.preventDefault();const x=P.find(y=>y.id==ev.target.dataset.pc);if(x&&minha(x)){anda(x,x.x+s[0],x.y+s[1]);pecas()}else{v.x-=s[0]*60;v.y-=s[1]*60;poe()}});
  q.addEventListener('click',ev=>{if(ev.detail==0&&ev.target.dataset.pc)toca(ev.target.dataset.pc)})}
function anda(x,nx,ny){const c=cena(),H=c.grade*c.a/c.l;x.x=Math.max(0,Math.min(c.grade-x.tam,nx));x.y=Math.max(0,Math.min(Math.max(0,Math.ceil(H)-x.tam),ny));N.camp.mudaPeca(Q.id,x).catch(naoDeu)}
function toca(id){el=id==el?'':id;pecas();if(mestre()){if(el){pan='pecas';sub='cena'}painel()}else if(el){const x=P.find(y=>y.id==el);if(x)aviso(e(x.nome))}}
// painel lateral
A.vPan=t=>{pan=pan==t.dataset.k?'':t.dataset.k;painel()};
function painel(so){const c=$('#vpan');if(!c)return;$$('.rail [data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==pan));document.body.classList.toggle('comp',!!pan);c.hidden=!pan;if(!pan)return c.innerHTML='';
  if(so&&!({cenas:'cenas',pecas:'pecas',fichas:'fichas pecas comb',rol:'rol',mesa:'comb'}[so]||'').includes(pan))return;const fo=document.activeElement;if(so&&c.contains(fo)&&/INPUT|TEXTAREA/.test(fo.tagName))return;
  const rp=guarda(c),s=$('.vco',c)?.scrollTop||0;c.innerHTML=`<div class="jt"><h2>${RAIL.find(x=>x[0]==pan)[1]}</h2>${bt('vPan','',{i:'x',c:'so',d:{k:pan},t2:'Fechar painel'})}</div><div class="vco">${PV[pan]()}</div>`;rp();$('.vco',c).scrollTop=s}
const PV={
 cenas:()=>`${bt('vNova','Criar cena',{i:'plus',c:'pr'})}<div class="pil esp">${L.map(c=>`<article class="cena ${c.id==cid?'on':''}"><button type="button" class="mi_" data-a="vAbre" data-id="${c.id}" aria-label="Abrir ${e(c.nome)}">${c.mapa?`<img src="${e(arq(c.mapa))}" alt="" loading="lazy">`:''}</button><div><h3>${e(c.nome)}</h3><p class="${c.visivel?'vis_':'mu'}">${c.visivel?'Os jogadores estão vendo':'Escondida dos jogadores'}</p></div><div class="lin">${bt('vMos',c.visivel?'Parar de mostrar':'Mostrar',{i:c.visivel?'eye-off':'eye',c:'mi cres '+(c.visivel?'':'pr'),d:{id:c.id}})}${bt('vEd','',{i:'pencil',c:'so',d:{id:c.id},t2:'Editar '+c.nome})}${bt('vDel','',{i:'trash-2',c:'so',d:{id:c.id},t2:'Apagar '+c.nome})}</div></article>`).join('')||'<p class="mu">Cada cena é um mapa com as suas peças. Prepare quantas quiser e mostre uma por vez.</p>'}</div>`,
 pecas:()=>!cid?'<p class="mu">Abra uma cena primeiro.</p>':`<div class="seg">${[['cena','Em cena'],['bib','Adicionar']].map(([k,n])=>`<button type="button" data-a="vSub" data-k="${k}" aria-pressed="${sub==k}">${n}</button>`).join('')}</div>${sub=='cena'?`<div class="esp">${P.map(x=>`<div class="gk ${el==x.id?'on':''}"><span class="foto p"><img src="${e(arq(x.img||'ret-233.webp'))}" alt=""></span><div class="cres"><h3>${e(x.nome)}</h3>${el==x.id?`<div class="lin" style="gap:6px;margin-top:8px"><span class="mu">Tamanho</span><div class="stp">${bt('vTam','',{i:'minus',c:'so',d:{id:x.id,n:-1},t2:'Diminuir'})}<b>${x.tam}</b>${bt('vTam','',{i:'plus',c:'so',d:{id:x.id,n:1},t2:'Aumentar'})}</div>${bt('vTira','Tirar de cena',{c:'mi ve',d:{id:x.id}})}</div>`:''}</div>${bt('vOc','',{i:x.oculto?'eye-off':'eye',c:'so',d:{id:x.id},t2:(x.oculto?'Mostrar ':'Esconder ')+x.nome})}${el==x.id?'':bt('vSel','',{i:'pencil',c:'so',d:{id:x.id},t2:'Ajustar '+x.nome})}</div>`).join('')||'<p class="mu">Nenhuma peça nesta cena.</p>'}</div>`
   :`<h3 class="esp">Fichas da campanha</h3>${Q.FC.map(x=>`<div class="gk">${foto(x,'p')}<div class="cres"><h3>${e(x.nome)}</h3></div>${P.some(y=>y.fid==x.id)?'<span class="tag">Em cena</span>':bt('vPoe','Pôr',{c:'mi pr',d:{k:'F'+x.id}})}</div>`).join('')||'<p class="mu">Nenhuma ficha ainda.</p>'}<h3 class="esp">Peça sua</h3><form class="pil" data-s="vPeca"><label class="campo"><span>Nome</span><input type="text" name="n" required maxlength="40"></label><label class="campo"><span>Imagem do aparelho (opcional)</span><input type="file" name="f" accept="image/*"></label><button class="bt">Pôr em cena</button></form><h3 class="esp">Ameaças</h3>${listaAm().map(x=>`<div class="gk"><div class="cres"><h3>${e(x.nome)}</h3><p>${x.mod?'Modelo':`${PATAMAR[x.p]?.[0]}, ND ${x.nd}`}</p></div>${bt('vPoe','Pôr',{c:'mi pr',d:{k:x.ch,n:x.nome}})}</div>`).join('')}`}`,
 comb:()=>painelCombate(),rol:()=>`<form class="ex" data-s="expr" style="margin-bottom:14px"><input type="text" name="x" placeholder="Rolar dados: 2d6+3" aria-label="Rolar dados" autocomplete="off"><button class="bt pr" aria-label="Rolar">${ic('dices')}</button></form>${listaRol()}`,
 fichas:()=>Q.FC.length?`<div class="pil">${Q.FC.map(x=>cartao(x,mestre())).join('')}</div>`:'<p class="mu">Nenhuma ficha na campanha ainda.</p>'};
A.vSub=t=>{sub=t.dataset.k;painel()};A.vAbre=t=>{abre(t.dataset.id);painel()};A.vSel=t=>{el=t.dataset.id;pecas();painel()};
A.vMos=async t=>{const c=L.find(x=>x.id==t.dataset.id);try{await N.camp.mostra(Q.id,c.visivel?'':c.id,L)}catch(x){naoDeu(x)}};
A.vDel=t=>{const c=L.find(x=>x.id==t.dataset.id);confirma('Apagar cena?',`${e(c.nome)} some com o mapa e as peças.`,'Apagar',async()=>{try{if(cid==c.id)abre('');await N.camp.apagaCena(Q.id,c,[...Q.PC,...OC].filter(x=>x.cena==c.id))}catch(x){naoDeu(x)}})};
const dado=id=>P.find(x=>x.id==id),muda=(x,o)=>{const v=x.oculto;Object.assign(x,o);pecas();painel();(v!=x.oculto?N.camp.salvaPeca:N.camp.mudaPeca)(Q.id,x).catch(naoDeu)};
A.vTam=t=>{const x=dado(t.dataset.id),c=cena();muda(x,{tam:Math.max(1,Math.min(6,c.grade,x.tam+ +t.dataset.n))})};A.vOc=t=>{const x=dado(t.dataset.id);muda(x,{oculto:!x.oculto})};A.vTira=t=>{const x=dado(t.dataset.id);el='';N.camp.apagaPeca(Q.id,x).catch(naoDeu)};
/** casa livre mais perto do meio do que está na tela */
function livre(){const c=cena(),g=px(c).g,q=$('#pal').getBoundingClientRect(),H=Math.floor(c.grade*c.a/c.l)||1,lm=(n,m)=>Math.max(0,Math.min(m-1,n)),cx=lm(Math.floor((q.width/2-v.x)/v.z/g),c.grade),cy=lm(Math.floor((q.height/2-v.y)/v.z/g),H);for(let r=0;r<c.grade;r++)for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++)if(x>=0&&y>=0&&x<c.grade&&y<H&&!P.some(p=>x>=p.x&&x<p.x+p.tam&&y>=p.y&&y<p.y+p.tam))return[x,y];return[cx,cy]}
const poePeca=async o=>{const[x,y]=livre(),k={id:'p-'+N.nid(12),t:'peca',cena:cid,nome:'Peça',img:'',tam:1,cor:'#a92127',uid:'',fid:'',oculto:false,x,y,...o};P.push(k);pecas();try{await N.camp.salvaPeca(Q.id,k)}catch(z){P=P.filter(p=>p!=k);naoDeu(z)}};
A.vPoe=t=>{const k=t.dataset.k;if(k[0]=='F'){const x=Q.FC.find(y=>y.id==k.slice(1));return poePeca({nome:x.nome||'Sem nome',img:x.foto||'',uid:x.dono,fid:x.id,cor:'#8fc79a'}).then(()=>painel())}
  const n=P.filter(p=>p.nome.replace(/ \d+$/,'')==t.dataset.n).length,a=k[0]=='A'?S.d.ameacas[k.slice(1)]:null;poePeca({nome:t.dataset.n+(n?' '+(n+1):''),img:a?.foto||'',tam:{Grande:2,Enorme:3,Colossal:4}[a?.tam]||1,oculto:true}).then(()=>aviso('Entrou escondida. Toque no olho para mostrar.'))};
async function encolhe(f,lado,teto,quad){const b=await createImageBitmap(f),k=Math.min(1,lado/Math.max(b.width,b.height)),c=document.createElement('canvas'),x=c.getContext('2d');if(quad){const q=Math.min(b.width,b.height);c.width=c.height=Math.min(lado,q);x.drawImage(b,(b.width-q)/2,(b.height-q)/2,q,q,0,0,c.width,c.width)}else{c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);x.drawImage(b,0,0,c.width,c.height)}
  for(let e=0;e<5;e++){for(const q of[.84,.7,.55,.4]){let u=c.toDataURL('image/webp',q);if(!u.startsWith('data:image/webp'))u=c.toDataURL('image/jpeg',q);if(u.length<teto)return{u,l:b.width,a:b.height}}const d=document.createElement('canvas');d.width=c.width*.75|0;d.height=c.height*.75|0;d.getContext('2d').drawImage(c,0,0,d.width,d.height);c.width=d.width;c.height=d.height;c.getContext('2d').drawImage(d,0,0)}throw Error('imagem grande demais')}
Fm.vPeca=async f=>{const b=$('button',f);gira(b);try{const a=f.f.files[0],i=a?(await encolhe(a,256,90000,true)).u:'';await poePeca({nome:f.n.value.trim(),img:i});document.activeElement.blur();painel()}catch(x){console.warn(x);aviso('Esta imagem não abriu. Tente outra.','erro')}b.disabled=false};
const formCena=c=>`<form data-s="vCena" data-id="${c?.id||''}" class="pil"><label class="campo"><span>Nome da cena</span><input type="text" name="n" required maxlength="80" value="${e(c?.nome)}" placeholder="Ex.: Estação de Shibuya"></label><label class="campo"><span>Imagem do mapa${c?' (deixe vazio para manter)':''}</span><input type="file" name="f" accept="image/*"></label>${c?'':'<p class="mu">Sem imagem, a cena nasce com um quadriculado liso.</p>'}<div class="g2"><label class="campo"><span>Quadrados na largura</span><input type="number" inputmode="numeric" name="g" min="6" max="80" value="${c?.grade||24}" required></label><label class="marca" style="align-self:end"><input type="checkbox" name="l" ${!c||c.linhas?'checked':''}><span>Mostrar as linhas</span></label></div><p class="mu">Cada quadrado vale 1,5 m.</p><button class="bt pr">${c?'Salvar cena':'Criar cena'}</button></form>`;
A.vNova=()=>janela(()=>({t:'Criar cena',c:formCena()}),{cl:'peq'});A.vEd=t=>{const c=L.find(x=>x.id==t.dataset.id);janela(()=>({t:'Editar cena',c:formCena(c)}),{cl:'peq'})};
Fm.vCena=async f=>{const b=$('button.pr',f);b.disabled=true;b.innerHTML=relogioMini('Preparando o mapa…');let i=null;const a=f.f.files[0];try{if(a)i=await encolhe(a,2000,880000)}catch(x){console.warn(x);b.disabled=false;b.textContent='Tentar de novo';return aviso('Esta imagem não abriu. Tente um JPG ou PNG.','erro')}
  const c=L.find(x=>x.id==f.dataset.id),o={...(c||{id:N.nid(),visivel:!L.length,criada:Date.now(),mapa:'',l:24,a:14}),nome:f.n.value.trim(),grade:Math.max(6,Math.min(80,+f.g.value||24)),linhas:f.l.checked};if(i)Object.assign(o,{mapa:i.u,l:i.l,a:i.a});delete o.mod;
  try{await N.camp.salvaCena(Q.id,o);fecha();if(!c){if(!L.some(x=>x.id==o.id))L.push(o);abre(o.id);painel()}aviso(c?'Cena salva':L.length==1?'Cena criada. Os jogadores já estão vendo.':'Cena criada, ainda escondida dos jogadores.')}catch(x){naoDeu(x);b.disabled=false;b.textContent='Tentar de novo'}};
addEventListener('resize',()=>{if($('#mapa')&&cena())caber()});

// ---------- retrato para transmissão
export async function retrato(t,p){document.documentElement.classList.add('obs');document.body.className='obs';G.limpa.push(()=>document.documentElement.classList.remove('obs'));t.innerHTML='';
  const ver=x=>{if(!x)return t.innerHTML='<p class="obsx">Esta ficha não está mais nesta campanha.</p>';const b=(n,a,m,k)=>`<div class="ob" style="--k:${k}"><i style="width:${m?Math.max(0,a/m*100):0}%"></i><span>${n}</span><b>${a}/${m}</b></div>`;t.innerHTML=`<div class="obsr ${x.pv>0?'':'cai'}">${foto(x)}<div><h1>${e(x.nome||'Sem nome')}</h1>${b('Vida',x.pv,x.pvMax,'var(--pv)')}${b(x.sig=='PE'?'Energia':'Estamina',x.pe,x.peMax,'var(--pe)')}${x.cond?.length?`<p>${x.cond.map(e).join(', ')}</p>`:''}</div></div>`};
  const fim=await N.camp.ficha(p[0],p[1],ver).catch(()=>{ver(null);return()=>{}});G.limpa.push(fim)}

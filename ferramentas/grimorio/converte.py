import json,re,sys,os,collections
from ler import *
ids=json.load(open(sys.argv[1]+'/ids.json'))
NOME={'aatrox':'Aatrox','minato':'Minato Namikaze','dio-brando':'Dio Brando','warwick':'Warwick','mordekaiser':'Mordekaiser','demonio-anjo':'Demônio Anjo','volibear':'Volibear','fiora':'Fiora Laurent','leblanc':'LeBlanc','bondrewd':'Bondrewd','kayn':'Kayn','kindred':'Kindred','tita':'Titã','flash-reverso':'Flash Reverso','noah':'Noah','asta':'Asta','ladybug':'Ladybug','illumi':'Illumi Zoldyck','kaori-itadori':'Kaori Itadori','kevin-levin':'Kevin Levin','joker':'Joker','alma-da-determinacao':'Alma da Determinação','dabura-karaba':'Dabura Karaba','sun-wukong':'Sun Wukong','escanor':'Escanor','hikone':'Hikone Ubuginu'}
LAB=['Pontos de Vida','Defesa','Pontos de Energia','Tamanho','Movimento','Atributos','Níveis de Aptidão','Testes de Resistência','Iniciativa','Atenção','Perícias','Combate','Aspectos de Combate','Confronto de Domínio','Resistências','Resistência','Imunidades','Imunidade','Vulnerabilidades','Vulnerabilidade']
RL=re.compile(r'(?:^|(?<= · )|(?<=\s))('+'|'.join(sorted(LAB,key=len,reverse=True))+r'): ?')
lim=lambda s:re.sub(r'\s+',' ',s.replace('**','')).strip(' ·')
def bom(s):
    s=re.sub(r'\*\*(\s*)([^*]*?)(\s*)\*\*',lambda m:m[1]+(f'**{m[2]}**' if m[2] else '')+m[3],s);s=s.replace('****','')
    return re.sub(r'[ \t]+',' ',s).replace(' \n','\n').strip()
num=lambda s:int(s.replace('−','-').replace('.',''))
SIN=[]
def ficha(k,cab,L):
    f={'nome':cab,'kind':'threat','patamar':'desafio','fixo':{},'taticas':[],'acoes':[],'carac':[],'dotes':[],'extra':[]};x=f['fixo'];sec='topo';sub=False
    for t,l in L:
        if not l:continue
        if t=='H5':
            u=lim(l).lower()
            if 'ações' in u and 'poss' in u or u.startswith('ações'):
                sec='acoes';m=re.search(r'(\d) (?:ações|ação)(?: comuns)? e (\d)',u);x['ac']=[int(m[1]),int(m[2])]
            elif u.startswith('caract'):sec='carac'
            elif u.startswith('aptid'):sec='dotes'
            else:raise Exception(u)
            continue
        if sec=='topo':
            p=lim(l).replace('°','º')
            if re.search(r'\(ND \d+',p) and not sub: f['sub']=p;sub=True;f['patamar']={'Desafio':'desafio','Comum':'comum','Calamidade':'calamidade','Capanga':'capanga','Lacaio':'lacaio'}[re.search(r'\(ND \d+ (\w+)',p)[1]];f['nd']=int(re.search(r'\(ND (\d+)',p)[1]);sec='topo';continue
            if t=='T' or p.upper().startswith('TÁTICAS') or not RL.match(p) and not p.startswith('*') and not any(c[0]=='Tamanho' for c in f['extra']):
                if p.isupper():continue
                p=re.sub(r'^(TÁTICAS|Táticas)\.?\s*','',p);p=p.lstrip('• ').strip()
                if p:f['taticas'].append(p)
                continue
            if RL.match(p):
                M=list(RL.finditer(p))
                for i,m in enumerate(M):f['extra'].append([m[1],p[m.end():M[i+1].start() if i+1<len(M) else None].strip(' ·')])
                continue
            if p.startswith('*'):f['nota']=p;continue
            SIN.append((k,cab,p));f['extra'].append(['',p]);continue
        b=bom(l);m=re.match(r'\*\*(.+?)\*\*\s*(.*)$',b,re.S)
        if not m:
            c=re.match(r'^([A-ZÀ-Ý][^.\[*]{1,70}?)(?:\s*(\[[^\]]+\]))?\. (.*)$',b,re.S)
            if c:m=[0,c[1]+(' '+c[2] if c[2] else ''),c[3]]
        if not m:
            if not f[sec]:
                f[sec].append({'n':'','g':'','x':b});SIN.append((k,cab,'solto '+b[:160]));continue
            q=f[sec][-1];q['x']+='\n'+b;SIN.append((k,cab,'+ '+b[:90]));continue
        n,r=m[1],m[2]
        if r.startswith('['):
            j=r.index(']');n+=' '+r[:j+1];r=r[j+1:]
        r=r.lstrip('. ');n=n.strip().rstrip('.')
        g=re.match(r'^(.*?\])\. (.+)$',n)
        if g:n,r=g[1],'**'+g[2]+'** '+r
        tag=', '.join(re.findall(r'\[([^\]]+)\]',n));n=re.sub(r'\s*\[[^\]]+\]','',n)
        if n.isupper():
            n=' '.join(w if w in('TR','PE','PV','RD') else w.lower() if i and w.lower() in('de','da','do','das','dos','e','a','o','em','no','na','com','por','para','ao','à','um','uma','os','as') else w.capitalize() for i,w in enumerate(n.split(' ')))
            n=re.sub(r'\((\w)',lambda q:'('+q[1].upper(),n)
        f[sec].append({'n':n.rstrip('.'),'g':tag,'x':r})
    f['cru']=[list(q) for q in f['extra']];E=collections.OrderedDict()
    for a,b in f['extra']:E[a]=b
    A=lambda r,s:(re.search(r,s) or [None,None])[1]
    x['pv']=num(A(r'^([\d.]+)',E['Pontos de Vida']));x['def']=int(A(r'^(\d+)',E['Defesa']));x['pe']=int(A(r'^(\d+)',E['Pontos de Energia']))
    x['desl']=float(A(r'^([\d,]+)',E['Movimento']).replace(',','.'));f['tam']=re.match(r'\w+',E['Tamanho'])[0]
    f['attrs']={a:int(v) for a,v in re.findall(r'(FOR|DES|CON|INT|SAB|PRE) (\d+)',E['Atributos'])};mods={a:num(v) for a,_,v in re.findall(r'(FOR|DES|CON|INT|SAB|PRE) (\d+) \(([+−-]\d+)\)',E['Atributos'])}
    assert len(f['attrs'])==6 and all((v-10)//2==mods[a] for a,v in f['attrs'].items()),(k,cab,mods)
    x['tr']={n:num(v) for n,v in re.findall(r'(Astúcia|Fortitude|Reflexos|Vontade|Integridade) ([+−-]\d+)',E['Testes de Resistência'])};assert len(x['tr'])>=4
    x['ini']=num(A(r'([+−-]\d+)',E['Iniciativa']));x['aten']=int(A(r'(\d+)',E['Atenção']))
    x['per']=[[n.strip(' ·*,'),num(v)] for n,v in re.findall(r'([A-ZÀ-Ý][\wÀ-ÿ]*(?: [\wÀ-ÿ()]+)*) (\+\d+)',E['Perícias'].split('·')[0])];assert x['per']
    x['acerto']=int(A(r'Acerto \+(\d+)',E['Combate']));x['cd']=int(A(r'CD[^\d]*(\d+)',E['Combate']))
    v=E['Pontos de Vida']+' · '+E['Aspectos de Combate']+' · '+' · '.join(E.values());z=lambda r:int(A(r,v) or 0)
    x['rd']=z(r'RD Geral (\d+)');x['rdIrr']=z(r'Irredutível (\d+)');x['ign']=z(r'Ignora (?:RD )?(\d+)');x['guarda']=z(r'Guarda Inabalável (\d+)');x['pvt']=z(r'Vida Temporária por Ataque (\d+)')
    u=f['sub'];f['tipo']='Espírito Amaldiçoado' if re.search('Espírito|^Maldição',u) and 'Usuário' not in u else 'Usuário de Maldições' if 'Usuário' in u else 'Corpo Amaldiçoado' if 'Corpo' in u else 'Restrito Celeste' if re.search('Restri|Restring',u) else 'Feiticeiro'
    f['res']=E.pop('Resistências',E.pop('Resistência','')) ;f['imu']=E.pop('Imunidades',E.pop('Imunidade',''));f['vul']=E.pop('Vulnerabilidades',E.pop('Vulnerabilidade',''))
    f['extra']=[[a,b] for a,b in E.items() if a!='Atributos' and b!=f['tam'] and not re.fullmatch(r'\+?[\d.,]+(?: ?[Mm]etros| ?m)?\.?',b)]
    for q in('Tamanho',):
        if E[q]!=f['tam']:SIN.append((k,cab,'tam '+E[q]))
    f['acoes']=[{'nome':a['n'],'tipo':'livre','acao':a['g'],'desc':a['x']} for a in f['acoes']]
    f['carac']=[{'n':a['n'],'g':a['g'],'t':a['x']} for a in f['carac']];f['dotes']=[{'n':a['n'],'g':a['g'],'t':a['x']} for a in f['dotes']]
    return f
T=[]
for k in ids:
    B=list(linhas(json.load(open(sys.argv[1]+'/'+k+'.json'))['blocks']));i0=next(i for i,(a,b) in enumerate(B) if a=='H1' and 'Fichas de Ameaça' in b);cab=lim(B[i0+1][1]);F=[];i=i0+2;intro=[];pend=[]
    H=[j for j in range(i,len(B)) if B[j][0]=='H6' and '(ND' not in B[j][1]];fim=next(j for j in range(len(B)) if B[j][0]=='H2')
    # caixas de táticas em tabela vêm antes do título da ficha
    G=[]
    for n,j in enumerate(H):
        a=j
        while B[a-1][0]=='T' or (not B[a-1][1] and a>i):a-=1
        t0=next((q for q in range(j-1,max(i,j-6),-1) if lim(B[q][1]).upper()=='TÁTICAS'),None)
        if t0 and all(B[q][0]=='P' and (q==t0 or B[q][1].lstrip('*').startswith('•') or not B[q][1]) for q in range(t0,j)):a=t0
        G.append(a)
    intro=[lim(b) for a,b in B[i:G[0]] if b]
    for n,j in enumerate(H):
        L=B[G[n]:j]+[('P' if a=='H6' else a,b) for a,b in B[j+1:(G[n+1] if n+1<len(H) else fim)]]
        # a linha "(ND x)" precisa vir primeiro
        s=next(q for q,(a,b) in enumerate(L) if re.search(r'\(ND \d+',b));L=[L[s]]+L[:s]+L[s+1:]
        F.append(ficha(k,lim(B[j][1]),L))
    cr=' '.join(lim(b) for a,b in B[fim+1:] if b)
    d={'k':k,'nome':NOME[k],'cab':cab,'intro':'\n'.join(intro),'creditos':cr,'fichas':F};T.append(d)
    # conferência: toda palavra e número do documento está na ficha do site
    W=lambda s:collections.Counter(re.findall(r'[\wÀ-ÿ]+(?:[,.]\d+)?',s.lower()))
    doc=W(' '.join(b for a,b in B[i0+1:] if a!='H5'));js=W(re.sub(r'\*\*','',' '.join([cab,d['intro'],cr]+[' '.join([f['nome'],f['sub'],' '.join(f['taticas']),f.get('nota',''),' '.join(a+' '+b for a,b in f['cru'])]+[a['nome']+' '+a['acao']+' '+a['desc'] for a in f['acoes']]+[a['n']+' '+a['g']+' '+a['t'] for a in f['carac']+f['dotes']]) for f in F])))
    falta={w:n-js[w] for w,n in doc.items() if js[w]<n and w!='táticas'}
    print(k,len(F),[(f['nd'],f['tipo'][:12],f['fixo']['pv'],len(f['acoes']),len(f['carac']),len(f['dotes']),len(f['taticas'])) for f in F],'FALTA',dict(list(falta.items())[:14]))
json.dump(T,open(sys.argv[1]+'/todas.json','w'),ensure_ascii=False)
print(len(SIN));[print(s) for s in SIN[:40]]

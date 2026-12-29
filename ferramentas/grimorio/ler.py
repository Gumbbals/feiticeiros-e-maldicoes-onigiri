import json,re,html
def ins(x,b=False):
    """lista de (texto, negrito)"""
    o=[]
    for t in x:
        k=t['t'];c=t.get('c')
        if k=='Str':o.append((c,b))
        elif k in('Space','SoftBreak'):o.append((' ',b))
        elif k=='LineBreak':o.append(('\n',b))
        elif k=='Strong':o+=ins(c,True)
        elif k in('Emph','Underline','Strikeout','SmallCaps','Superscript','Subscript'):o+=ins(c,b)
        elif k in('Link','Span'):o+=ins(c[1],b)
        elif k=='Quoted':q='"' if c[0]['t']=='DoubleQuote' else "'";o+=[(q,b)]+ins(c[1],b)+[(q,b)]
        elif k=='Image':o.append(('\x00'+c[2][0],b))
        elif k=='Note':pass
        else:raise Exception(k)
    return o
def md(L):
    o='';on=False
    for t,b in L:
        if b!=on and t.strip():
            o+='**';on=b
        o+=t
    if on:o+='**'
    o=re.sub(r'\*\*(\s*)\*\*',r'\1',o);o=re.sub(r'\*\*(\s+)([^*]+?)\*\*',r'\1**\2**',o) if False else o
    return o
def linhas(bs):
    for b in bs:
        t=b['t']
        if t=='Header':
            yield ('H%d'%b['c'][0],md([(a,False) for a,_ in ins(b['c'][2])]).strip())
        elif t in('Para','Plain'):yield ('P',md(ins(b['c'])).strip())
        elif t=='Table':
            def cel(x):
                r=[]
                if isinstance(x,dict):
                    if x.get('t') in('Para','Plain','BulletList'):
                        r+=list(linhas([x]))
                    else:
                        for v in x.values():r+=cel(v)
                elif isinstance(x,list):
                    for v in x:r+=cel(v)
                return r
            for _,l in cel(b['c']):yield('T',l)
        elif t in('BulletList','OrderedList'):
            for it in (b['c'] if t=='BulletList' else b['c'][1]):
                for _,l in linhas(it):yield('P','• '+l)
        elif t=='BlockQuote':yield from linhas(b['c'])
        elif t=='Div':yield from linhas(b['c'][1])
        elif t in('HorizontalRule','Null'):pass
        else:raise Exception(t)

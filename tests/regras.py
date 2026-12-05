"""Testes de regra do F&M Online Onigiri. Rode antes de publicar: python3 tests/regras.py (a partir da pasta do site).
Cada caso cita a página do Livro de Regras 2.5.2."""
import asyncio, subprocess, sys, time, json, os
from playwright.async_api import async_playwright
CASOS = [
  ('Lutador N1, CON 16: PV 15 e PE 4 (LR p.20, p.49)', "c.niveis=['lutador'];c.base={FOR:15,DES:14,CON:16,INT:10,SAB:12,PRE:8}", {'pv':15,'pe':4}),
  ('Especialista em Técnica N4, INT 15, CON 13: PV 38 e PE 26 (LR p.20, p.78)', "c.niveis=Array(4).fill('tecnica');c.base={FOR:8,DES:14,CON:13,INT:15,SAB:12,PRE:10};c.attrTec='INT'", {'pv':38,'pe':26}),
  ('Restringido N3: Defesa 18 e Deslocamento 12 (LR p.33, p.114)', "c.origem='restringido';c.niveis=Array(3).fill('restringido');c.base={FOR:15,DES:14,CON:13,INT:10,SAB:12,PRE:8};c.bonusOrigem={FOR:2,DES:2,CON:1}", {'def':18,'desl':12}),
  ('Combate N4 com Estilo Defensivo: Defesa 17 (LR p.64)', "c.niveis=Array(4).fill('combate');c.base={FOR:12,DES:14,CON:13,INT:10,SAB:15,PRE:8};c.estilos=['Defensivo']", {'def':17}),
  ('Desprevenido: −3 na Defesa e em Reflexos (LR p.319)', "c.niveis=['lutador'];c.conds=[{n:'Desprevenido',r:0,perm:1}]", {'def':7,'tr:Reflexos':-3}),
  ('Abalado e Amedrontado não somam: −3 em perícias (LR p.317–318)', "c.niveis=['lutador'];c.conds=[{n:'Abalado',r:0,perm:1},{n:'Amedrontado',r:0,perm:1}]", {'per:Atletismo':-3}),
  ('Exaustão 2: −2 na Defesa, Desprevenido e −3 m (LR p.324)', "c.niveis=['lutador'];c.rec.exa=2", {'def':5,'desl':6}),
  ('Carga: 8 + 2 × For; acima dela −5 Defesa (LR p.129)', "c.niveis=['lutador'];c.base.FOR=10;c.inv=[{nome:'Pesado',tipo:'outro',peso:4,qtd:3}]", {'def':5}),
  ('Treino de Resistência 1ª etapa: PV +4 (LR p.346)', "c.niveis=['lutador'];c.base.CON=10;c.treinos={resistencia:1}", {'pv':16}),
  ('Robustez Aprimorada N5: PV + nível e Fortitude +2 (LR p.169)', "c.niveis=Array(5).fill('lutador');c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.talentos=[{n:'ROBUSTEZ APRIMORADA',t:''}]", {'pv':12+4*10+5}),
]
async def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    srv = subprocess.Popen([sys.executable,'-m','http.server','8791'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
    falhas = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(); await pg.goto('http://localhost:8791/index.html'); await pg.wait_for_timeout(1500)
        for nome, setup, exp in CASOS:
            r = await pg.evaluate("""(s)=>{const c=newChar(); c.metodo='rolagem'; eval(s); const k0=calcChar(newChar()); const k=calcChar(c);
              const get=key=>key==='pv'?k.pv.total:key==='pe'?k.pe.total:key==='def'?k.def.total:key==='desl'?k.desl.total:key.startsWith('tr:')?k.tr[key.slice(3)].total-k0.tr[key.slice(3)].total-(k.M[{Reflexos:'DES',Fortitude:'CON',Vontade:'SAB',Astúcia:'INT',Integridade:'CON'}[key.slice(3)]]-0):key.startsWith('per:')?k.per[key.slice(4)].total-k0.per[key.slice(4)].total-k.M.FOR:null;
              return Object.fromEntries(%s.map(x=>[x,get(x)]));}""" % json.dumps(list(exp)), setup)
            ok = all(abs((r[k] or 0) - v) < 0.01 for k, v in exp.items()); falhas += not ok
            print(('OK   ' if ok else 'FALHA'), nome, '' if ok else f'→ esperado {exp}, obtido {r}')
        await b.close()
    srv.kill(); print(f'\n{len(CASOS) - falhas}/{len(CASOS)} casos corretos'); sys.exit(1 if falhas else 0)
asyncio.run(main())

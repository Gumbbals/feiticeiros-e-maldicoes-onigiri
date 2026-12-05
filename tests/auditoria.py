"""Auditoria de regras: personagens de referência calculados à mão pelo Livro de Regras 2.5.2.
Rode a partir da pasta do site: python3 tests/auditoria.py. Cada caso cita a página."""
import asyncio, subprocess, sys, time, json, os
from playwright.async_api import async_playwright
B = "c.metodo='rolagem';c.bonusOrigem={};"
CASOS = [
  ('Técnica N5, INT 16, CON 12, vida máxima: PV 10+4×8+5×1=47 (LR p.20, p.78)', B+"c.niveis=Array(5).fill('tecnica');c.base={FOR:8,DES:12,CON:12,INT:16,SAB:10,PRE:10};c.attrTec='INT'", {'pv': 47}),
  ('Técnica N5: PE 6×5 + mod INT 3 = 33 (LR p.21, p.78)', B+"c.niveis=Array(5).fill('tecnica');c.base={FOR:8,DES:12,CON:12,INT:16,SAB:10,PRE:10};c.attrTec='INT'", {'pe': 33}),
  ('Técnica N5: BT +3 e CD amaldiçoada 10+2+3+3=18 (LR p.48, p.280)', B+"c.niveis=Array(5).fill('tecnica');c.base={FOR:8,DES:12,CON:12,INT:16,SAB:10,PRE:10};c.attrTec='INT'", {'bt': 3, 'cdTec': 18}),
  ('Técnica N5: ataque amaldiçoado 3+2+3=8 (LR p.279)', B+"c.niveis=Array(5).fill('tecnica');c.base={FOR:8,DES:12,CON:12,INT:16,SAB:10,PRE:10};c.attrTec='INT'", {'atkTec': 8}),
  ('Valor fixo: Técnica N5 com CON 12: 10+4×5+5 = 35 (LR p.78)', B+"c.niveis=Array(5).fill('tecnica');c.pvModo='fixo';c.base={FOR:8,DES:12,CON:12,INT:16,SAB:10,PRE:10}", {'pv': 35}),
  ('Restringido N9, CON 14: PV 16+8×12+9×2=130 e estamina 36 (LR p.114)', B+"c.origem='restringido';c.niveis=Array(9).fill('restringido');c.base={FOR:14,DES:14,CON:14,INT:10,SAB:10,PRE:10}", {'pv': 130, 'pe': 36}),
  ('Multiclasse Lutador 3 + Suporte 2, CON 10, PRE 14: PV 12+2×10+2×8=48 (LR p.49, p.102)', B+"c.niveis=['lutador','lutador','lutador','suporte','suporte'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:14};c.attrTec='PRE'", {'pv': 48}),
  ('Multiclasse: PE 4×3 + 5×2 + PRE 2 = 24 (LR p.21, p.46)', B+"c.niveis=['lutador','lutador','lutador','suporte','suporte'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:14};c.attrTec='PRE'", {'pe': 24}),
  ('Defesa N6, DES 15: 10+2+3 = 15 (LR p.19)', B+"c.niveis=Array(6).fill('lutador');c.base={FOR:10,DES:15,CON:10,INT:10,SAB:10,PRE:10}", {'def': 15}),
  ('Atenção = 10 + Percepção: N1 SAB 14 treinado: 10+2+2 = 14 (LR p.19)', B+"c.niveis=['lutador'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:14,PRE:10};c.pericias={'Percepção':{t:1,o:0}}", {'aten': 14}),
  ('Mestre em perícia com BT 3: +4 (metade do BT a mais, arredondado para baixo) (LR p.278)', B+"c.niveis=Array(5).fill('lutador');c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.pericias={'Atletismo':{t:2,o:0}}", {'per:Atletismo': 2+4}),
  ('Grau por nível: N7 terceiro, N8 segundo, N14 primeiro (LR p.45)', B+"c.niveis=Array(8).fill('lutador')", {'grau': '2° Grau'}),
  ('Exaustão 3: perde 20 PV máximos ou 1/4, o maior (LR p.324)', B+"c.niveis=Array(10).fill('lutador');c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.rec.exa=3", {'pv': 12+9*10-25}),
  ('Alma a 60%: Danificado, −3 em todos os testes (LR p.312)', B+"c.niveis=['lutador'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.rec.alma=7", {'per:Atletismo': -3, 'almaEst': 'Danificado'}),
  ('Alma a 40%: Instável, −6 e Exposto (LR p.312)', B+"c.niveis=['lutador'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.rec.alma=4", {'per:Atletismo': -6, 'exposto': True}),
  ('Enredado e Desprevenido: só o mais severo na Defesa, −3 (LR p.317)', B+"c.niveis=['lutador'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.conds=[{n:'Enredado',r:0,perm:1},{n:'Desprevenido',r:0,perm:1}]", {'def': 7}),
  ('Envenenado: −2 em ataques, TRs e perícias (LR p.318)', B+"c.niveis=['lutador'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.conds=[{n:'Envenenado',r:0,perm:1}]", {'per:Atletismo': -2, 'tr:Vontade': -2}),
  ('Cego deixa Surpreso e Lento: Desprevenido, −3 Defesa e metade do deslocamento (LR p.319)', B+"c.niveis=['lutador'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.conds=[{n:'Cego',r:0,perm:1}]", {'def': 7, 'desl': 4.5}),
  ('Reação Rápida do Restringido (p.121) não mexe na Iniciativa', B+"c.origem='restringido';c.niveis=['restringido'];c.base={FOR:10,DES:10,CON:10,INT:18,SAB:10,PRE:10};c.habs=[{n:'Reação Rápida',t:'',src:'Livro de Regras p.121'}]", {'ini': 0}),
  ('Reação Rápida do Especialista em Técnica (p.83) soma INT ou SAB', B+"c.niveis=['tecnica'];c.base={FOR:10,DES:10,CON:10,INT:18,SAB:10,PRE:10};c.habs=[{n:'Reação Rápida',t:'',src:'Livro de Regras p.83'}]", {'ini': 4}),
  ('Tempestade de Ideias treina a perícia escolhida (LR p.165)', B+"c.niveis=['lutador'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.talentos=[{n:'Tempestade de Ideias',t:'',src:'Livro de Regras p.165',ch:['INT','Medicina']}]", {'per:Medicina': 2}),
  ('Multiclasse (LR p.47): Corpo Calejado com Lutador 3 + Técnica 2 conta Lutador 3+1 = 4 → PV 12+2×10+2×8+4 = 52', B+"c.niveis=['lutador','lutador','lutador','tecnica','tecnica'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.habs=[{n:'Corpo Calejado',t:'',src:'Livro de Regras p.57'}]", {'pv': 52}),
  ('Aprimoramento Especializado: CD de especialização + metade do atributo chave, 10+0+3+2+1 = 16 (LR p.71)', B+"c.niveis=['combate'];c.attrEsp='FOR';c.base={FOR:16,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.habs=[{n:'Aprimoramento Especializado',t:'',src:'Livro de Regras p.71'}]", {'cdEsp': 16}),
  ('Energia Focalizada em Vontade, SAB 16: 3 + 1 = 4 (LR p.84)', B+"c.niveis=['tecnica'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:16,PRE:10};c.habs=[{n:'Energia Focalizada',t:'',src:'Livro de Regras p.84',ch:['Vontade']}]", {'tr:Vontade': 4}),
  ('Aura Controlada, Aura 3: Furtividade +1 (LR p.174)', B+"c.niveis=['tecnica'];c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.apt={AU:3,CL:0,BAR:0,DOM:0,ER:0};c.aptidoes=[{n:'Aura Controlada',t:'',src:'Livro de Regras p.174'}]", {'per:Furtividade': 1}),
  ('Treino de Agilidade completo: deslocamento 9+1,5+4,5 = 15 (LR p.339)', B+"c.niveis=['lutador'];c.base={FOR:10,DES:16,CON:10,INT:10,SAB:10,PRE:10};c.treinos={agilidade:4}", {'desl': 15}),
  ('Controlador N12 (BT 4) com Invocações Resistentes e Móveis: invocação PV 10+20 = 30, Deslocamento 9+1,5+1,5+1,5 = 13,5 (LR p.93)', B+"c.nome='Ctrl';c.niveis=Array(12).fill('controlador');c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.habs=[{n:'Invocações Resistentes'},{n:'Invocações Móveis'}];save(c);const s=newSummon();s.dono='Ctrl';save(s);window._s=s", {'inv:pv': 30, 'inv:desl': 13.5}),
  ('Fantoche Supremo, Controlador N12 (BT 4): +20 PV, +8 Defesa, +4,5 m (LR p.99)', B+"c.nome='CtrlF';c.niveis=Array(12).fill('controlador');c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.habs=[{n:'Fantoche Supremo'}];save(c);const s=newSummon();s.dono='CtrlF';s.fantoche=true;save(s);window._s=s", {'inv:pv': 30, 'inv:def': 18, 'inv:desl': 13.5}),
  ('Melhoria de Controlador: Mobilidade com Controlador N18: 1,5 × 6 = +9 m → 18 m (LR p.100)', B+"c.nome='CtrlM';c.niveis=Array(18).fill('controlador');c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.habs=[{n:'Melhoria de Controlador'}];save(c);const s=newSummon();s.dono='CtrlM';s.melhoria='mobilidade';save(s);window._s=s", {'inv:desl': 18}),
  ('Melhoria de Controlador: Resistência com Controlador N12: Defesa +2 +1 = +3 (LR p.100)', B+"c.nome='CtrlR';c.niveis=Array(12).fill('controlador');c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.habs=[{n:'Melhoria de Controlador'}];save(c);const s=newSummon();s.dono='CtrlR';s.melhoria='resistencia';save(s);window._s=s", {'inv:def': 13}),
  ('Dádivas do Céu, Restringido N8: Vigor Infindável +8 PV; Percepção Aguçada: Percepção 4+1 (Versatilidade) +3 +2 = 10; Atenção 10 + Percepção 10 + 4 (metade do nível) = 24 (LR p.126, p.19)', B+"c.origem='restringido';c.niveis=Array(8).fill('restringido');c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.dadivas=['vigor','percepcao']", {'pv': 16+7*12+8, 'aten': 24, 'per:Percepção': 10}),
  ('Dádivas do Céu: Agilidade Exímia, deslocamento +3 m e Reflexos +2 (LR p.126)', B+"c.origem='restringido';c.niveis=Array(8).fill('restringido');c.base={FOR:10,DES:10,CON:10,INT:10,SAB:10,PRE:10};c.dadivas=['agilidade']", {'desl': 9+3+3}),
]
async def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8792'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    falhas = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(); await pg.goto('http://localhost:8792/index.html'); await pg.wait_for_timeout(1500)
        for nome, setup, exp in CASOS:
            r = await pg.evaluate("""(s)=>{const c=newChar(); eval(s); const k=calcChar(c);
              const get=key=>key.startsWith('inv:')?calcSummon(window._s)[key.slice(4)].total:key==='pv'?k.pv.total:key==='pe'?k.pe.total:key==='def'?k.def.total:key==='desl'?k.desl.total:key==='ini'?k.ini.total:key==='aten'?k.aten.total:key==='bt'?k.bt:key==='grau'?k.grau:key==='cdTec'?k.cdTec.total:key==='cdEsp'?k.cdEsp.total:key==='atkTec'?k.atkTec.total:key==='almaEst'?k.almaEst:key==='exposto'?k.condAtivas.has('Exposto'):key.startsWith('per:')?k.per[key.slice(4)].total:key.startsWith('tr:')?k.tr[key.slice(3)].total:null;
              return Object.fromEntries(%s.map(x=>[x,get(x)]));}""" % json.dumps(list(exp)), setup)
            ok = all((abs((r[k] or 0) - v) < 0.01) if isinstance(v, (int, float)) and not isinstance(v, bool) else r[k] == v for k, v in exp.items()); falhas += not ok
            print(('OK   ' if ok else 'FALHA'), nome, '' if ok else f'→ esperado {exp}, obtido {r}')
        await b.close()
    srv.kill(); print(f'\n{len(CASOS) - falhas}/{len(CASOS)} casos corretos'); sys.exit(1 if falhas else 0)
asyncio.run(main())

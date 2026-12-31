import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';

const PDF = path.join(import.meta.dirname, '..', 'fixtures', 'homebrew.pdf');
const DOCX = path.join(import.meta.dirname, '..', 'fixtures', 'homebrew.docx');
let erros: string[] = [];
const CRIATURAS = path.join(import.meta.dirname, '..', 'fixtures', 'criaturas.json');
test.beforeEach(async ({ page, context }) => { await context.route('**/data/criaturas.json', r => r.fulfill({ path: CRIATURAS, contentType: 'application/json' })); erros = []; page.on('pageerror', e => erros.push(e.message)); });
test.afterEach(() => { expect(erros, 'erros de JavaScript na página').toEqual([]); });

/** ficha rápida: escolhe a especialização e o nível, dá o nome e abre */
async function criarFicha(page: Page, nome = 'Megumi', sp = 'tecnica', nivel = '9') {
  await page.goto('/feiticeiros'); await page.getByRole('button', { name: 'Ficha rápida' }).first().click();
  await page.locator('#rapN').fill(nivel); await page.locator(`[data-a=rapidaV][data-id=${sp}]`).click();
  await page.waitForURL('**/fim'); await page.locator('[data-b=nome]').fill(nome); await page.getByText('Abrir a ficha').click();
  await page.waitForURL('**/feiticeiro/**'); await expect(page.locator('.fh')).toBeVisible();
  return page.url().split('/').pop()!;
}
const aba = (page: Page, k: string) => page.locator(`.co3>.ab [data-k=${k}]`).click();
async function addDoc(page: Page, o: { url?: string; arq?: string }) {
  await page.locator('[data-a=docsF]').click(); await page.getByRole('button', { name: 'Adicionar documento' }).click();
  if (o.url) { await page.locator('[name=u]').fill(o.url); await page.locator('[name=n]').fill('Minha HB'); } else { await page.locator('[data-a=docM][data-k=pdf]').click(); await page.locator('#janela input[type=file]').setInputFiles(o.arq!); }
  await page.locator('form[data-s=doc] button.pr').click();
}

test('criação: as sete etapas abrem e a ficha rápida sai sem erro de regra', async ({ page }) => {
  await page.goto('/feiticeiros'); await page.getByRole('button', { name: 'Ficha rápida' }).first().click(); await page.locator('#rapN').fill('5'); await page.locator('[data-a=rapidaV][data-id=lutador]').click(); await page.waitForURL('**/fim');
  for (const k of ['conceito', 'atributos', 'especializacao', 'pericias', 'tecnica', 'habilidades', 'fim']) { await page.locator(`.pas [data-k=${k}]`).click(); await expect(page).toHaveURL(new RegExp('/' + k)); await expect(page.locator('#tela h1').first()).toBeVisible(); await expect(page.getByText('Esta página não abriu')).toHaveCount(0); }
});
test('criação: habilidade escolhida no assistente aparece na ficha', async ({ page }) => {
  const id = await criarFicha(page, 'Nanami', 'lutador', '4'); await page.goto(`/criar/${id}/habilidades`); await page.locator('[data-a=poeH].pr').first().click();
  await page.goto('/feiticeiro/' + id); await aba(page, 'habilidades'); await expect(page.locator('.co3')).toContainText('1 de 3');
});
test('ficha em jogo: a Defesa mostra de onde vem, com a página', async ({ page }) => {
  await criarFicha(page); await page.locator('[data-a=deOnde][data-k=defesa]').click(); const j = page.locator('#janela'); await expect(j).toContainText('Metade do nível'); await expect(j).toContainText('p. 19'); await expect(j).toContainText('15');
});
test('ficha em jogo: dano, condição e recarga guardam tudo', async ({ page }) => {
  await criarFicha(page); await page.locator('[data-a=vida]').first().click(); await page.locator('#janela [name=v]').fill('30'); await page.getByRole('button', { name: 'Aplicar dano' }).click(); await expect(page.locator('.bb .ba').first()).toContainText('62 / 92');
  await page.locator('[data-a=conds]').first().click(); await page.locator('[data-a=poeC]').first().click(); await page.keyboard.press('Escape'); await expect(page.locator('.fh')).toContainText('Abalado');
  await page.waitForTimeout(900); await page.reload(); await expect(page.locator('.bb .ba').first()).toContainText('62 / 92'); await expect(page.locator('.fh')).toContainText('Abalado');
});
test('rolagem: ataque rola acerto e dano', async ({ page }) => { await criarFicha(page); await page.locator('[data-a=atacar]').first().click(); await expect(page.getByText(/^(Dano|Crítico)$/).last()).toBeVisible(); });

test('forja: o feitiço montado vai para a ficha', async ({ page }) => {
  const id = await criarFicha(page); await page.goto('/forja/' + id); await page.locator('#ff-nome').fill('Vazio'); await expect(page.locator('.ff-card, #ff-card').first()).toContainText('3d8'); await page.locator('[data-a=ff-salvar]').click(); await page.waitForTimeout(900);
  await page.goto('/feiticeiro/' + id); await aba(page, 'feiticos'); await expect(page.locator('.co3')).toContainText('Vazio');
});
test('forja: domínio, Liberação Máxima e confronto abrem ligados à ficha', async ({ page }) => { const id = await criarFicha(page); for (const [k, t] of [['expansao', 'Expansão de Domínio'], ['liberacao', 'Liberação Máxima'], ['confronto', 'Confronto de Domínios']]) { await page.goto(`/forja/${k}/${id}`); await expect(page.getByRole('heading', { name: t, level: 1 })).toBeVisible(); await expect(page.locator('fieldset').first()).toBeVisible(); } });
test('forja: equipamento montado entra no inventário e nas contas da ficha', async ({ page }) => {
  const id = await criarFicha(page); await page.goto('/forja/equipamento/' + id); await page.locator('[data-a=eqCusto][data-k="2"]').click(); await expect(page.locator('#eq-res')).toContainText('2d10'); await page.locator('[data-a=eqProp][data-k=Marcial]').click(); await expect(page.locator('#eq-res')).toContainText('2d8'); await page.locator('[data-eq=nome]').fill('Presa'); await page.locator('[data-a=eqPoe]').click(); await expect(page.getByText('Presa no inventário')).toBeVisible(); await eixo(page);
  await page.waitForTimeout(500); await page.goto('/feiticeiro/' + id); await expect(page.locator('.co3')).toContainText('Presa');
});
test('ameaças: um modelo vira ameaça com as contas do Grimório', async ({ page }) => { await page.goto('/ameacas'); await page.locator('[data-a=modA]').nth(3).click(); await expect(page.locator('.am')).toContainText('308 / 308'); await page.waitForTimeout(700); await page.goto('/ameacas'); await expect(page.locator('#tela')).not.toContainText('Nenhuma por aqui'); });
test('livro: a busca acha a regra com a página', async ({ page }) => { await page.goto('/livro'); await page.locator('[data-f=buscaL]').fill('agarrar'); await expect(page.locator('#rl')).toContainText('Livro, p. 301'); });

test('documento: link do Drive abre ao lado da ficha', async ({ page }) => {
  await criarFicha(page); await addDoc(page, { url: 'https://drive.google.com/file/d/1MfEcgkS99v23DgzxgBLwQ8Dd7n6KNk2t/view?usp=sharing' });
  await expect(page.locator('#dcl iframe')).toHaveAttribute('src', 'https://drive.google.com/file/d/1MfEcgkS99v23DgzxgBLwQ8Dd7n6KNk2t/preview'); await expect(page.locator('.fh')).toBeVisible();
});
test('documento: link do Google Docs abre ao lado da ficha', async ({ page }) => {
  await criarFicha(page); await addDoc(page, { url: 'https://docs.google.com/document/d/1OR5ccCXlUpoupd9AqZNWcENUsXL-y99ZQqym-_AYx5Y/edit?usp=sharing' });
  await expect(page.locator('#dcl iframe')).toHaveAttribute('src', 'https://docs.google.com/document/d/1OR5ccCXlUpoupd9AqZNWcENUsXL-y99ZQqym-_AYx5Y/preview');
});
test('documento: .docx vira texto, sem rodar código do arquivo', async ({ page }) => {
  let alerta = false; page.on('dialog', d => { alerta = true; void d.dismiss(); });
  await criarFicha(page); await addDoc(page, { arq: DOCX }); await expect(page.getByText('Muralha Rubra: parede de fogo de 6 m')).toBeVisible(); expect(alerta).toBe(false);
});
test('documento: PDF abre, acha um texto e lembra a página', async ({ page }) => {
  await criarFicha(page); await addDoc(page, { arq: PDF }); await expect(page.locator('#dcl')).toContainText('de 2'); await page.locator('#dcl [name=q]').fill('Fagulha'); await page.locator('#dcl [name=q]').press('Enter');
  await expect(page.getByText('Achei na página 2')).toBeVisible(); await expect(page.locator('[data-c=docP]')).toHaveValue('2'); await page.waitForTimeout(900); await page.reload(); await expect(page.locator('[data-c=docP]')).toHaveValue('2');
});

test('registro de erros: guarda a falha, mostra o relatório e limpa', async ({ page }) => {
  await page.goto('/livro'); await expect(page.locator('#rl details').first()).toBeVisible(); await page.evaluate(() => { console.warn('salvar', new Error('falha de teste de ana@mail.com')); }); await page.goto('/creditos'); await page.getByRole('link', { name: 'Ver o registro de erros' }).click();
  await expect(page.locator('#tela')).toContainText('falha de teste de (e-mail)'); await expect(page.getByRole('link', { name: 'Avisar no GitHub' })).toHaveAttribute('href', /issues\/new\?title=/); await eixo(page); await page.locator('[data-a=erLimpa]').click(); await expect(page.locator('#tela')).toContainText('Nenhum erro guardado');
});
test('registro de erros: uma falha solta avisa a pessoa e fica guardada', async ({ page }) => {
  await page.goto('/livro'); await expect(page.locator('#rl details').first()).toBeVisible(); await page.evaluate(() => { setTimeout(() => { throw new Error('quebrou de propósito'); }); }); await expect(page.getByText('Algo falhou nesta página.')).toBeVisible(); await page.goto('/erros'); await expect(page.locator('#tela')).toContainText('quebrou de propósito'); expect(erros).toEqual(['quebrou de propósito']); erros = [];
});
const eixo = async (page: Page) => { await page.waitForTimeout(400); const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('iframe').analyze(); expect(r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 4).map(n => n.target.join(' ')).join(' | ')}`)).toEqual([]); };
for (const rota of ['/grimorio', '/grimorio/vulto/1', '/', '/feiticeiros', '/campanhas', '/ameacas', '/homebrew', '/livro', '/grau', '/conta', '/creditos', '/erros', '/trazer-fichas']) test(`acessibilidade sem violações em ${rota}`, async ({ page }) => { await page.goto(rota); await expect(page.locator('#tela h1, #tela h2').first()).toBeVisible(); await eixo(page); });
test('acessibilidade sem violações na ficha, na criação e na forja', async ({ page }) => {
  const id = await criarFicha(page); for (const k of ['combate', 'feiticos', 'habilidades', 'inventario', 'evolucao', 'descricao']) { await aba(page, k); await eixo(page); }
  for (const k of ['conceito', 'atributos', 'especializacao', 'pericias', 'tecnica', 'habilidades']) { await page.goto(`/criar/${id}/${k}`); await expect(page.locator('#tela h1').first()).toBeVisible(); await eixo(page); }
  await page.goto('/forja/' + id); await expect(page.locator('#ff-nome')).toBeVisible(); await eixo(page);
});
test('celular: nenhuma tela rola para o lado em 360 px', async ({ page }) => {
  test.setTimeout(60_000); await page.setViewportSize({ width: 360, height: 760 }); const id = await criarFicha(page); const cabe = async (r: string) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), r).toBeLessThanOrEqual(0); await cabe('ficha');
  for (const r of ['/', '/feiticeiros', '/campanhas', '/ameacas', '/homebrew', '/livro', '/grau', '/conta', '/trazer-fichas', `/criar/${id}/conceito`, `/criar/${id}/atributos`, `/criar/${id}/pericias`, `/criar/${id}/habilidades`, `/forja/${id}`, `/forja/expansao/${id}`, `/forja/confronto/${id}`, `/forja/equipamento/${id}`]) { await page.goto(r); await expect(page.locator('#tela h1, #tela h2').first()).toBeVisible(); await page.waitForTimeout(150); await cabe(r); }
});
test('leitura: no celular nenhum texto fica amontoado, todo botão tem 44 px e nada cobre o próximo passo', async ({ page }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 393, height: 851 }); const id = await criarFicha(page); const ruins: string[] = [];
  for (const r of ['/livro', '/grimorio', '/grimorio/vulto/2', '/feiticeiros', `/criar/${id}/conceito`, `/criar/${id}/habilidades`, `/criar/${id}/pericias`, `/feiticeiro/${id}`, `/forja/${id}`, `/forja/equipamento/${id}`]) {
    await page.goto(r); await expect(page.locator('#tela h1, #tela h2').first()).toBeAttached(); await page.waitForTimeout(250);
    ruins.push(...await page.evaluate(rota => { document.querySelectorAll<HTMLDetailsElement>('#tela details').forEach(d => { d.open = true; }); const visto = (x: Element) => { const q = x.getBoundingClientRect(); return q.width > 0 && q.height > 0; }, L: string[] = [];
      document.querySelectorAll('#tela p,#tela li').forEach(x => { if (visto(x) && !x.querySelector('p,li,label,button') && (x.textContent ?? '').trim().length > 420) L.push(`${rota} texto longo: ${x.textContent!.trim().slice(0, 50)}`); });
      document.querySelectorAll('#tela button,#tela a.bt,#tela select').forEach(x => { if (visto(x) && x.getBoundingClientRect().height < 43.5) L.push(`${rota} botão baixo: ${x.getAttribute('aria-label') ?? x.textContent!.trim()}`); }); return L; }, r)); }
  expect(ruins).toEqual([]);
  await page.goto(`/criar/${id}/conceito`); await expect(page.locator('ul.top li').first()).toContainText('Bônus em Atributo'); await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.getByRole('button', { name: 'Próximo: Atributos' }).click(); await expect(page).toHaveURL(/atributos$/);
});
test('apoio: o botão de doação está no fim de toda página, também na criação e em cada aba da ficha', async ({ page }) => {
  test.setTimeout(60_000); await page.setViewportSize({ width: 393, height: 851 }); const id = await criarFicha(page), b = page.locator('#pe').getByRole('link', { name: 'Apoiar pelo LivePix' });
  const ve = async (r: string) => { await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(250); await expect(b, r).toBeInViewport(); await expect(b).toHaveAttribute('href', 'https://livepix.gg/luckolucy'); await b.click({ trial: true, timeout: 3000 }); };
  await ve('ficha'); for (const k of ['pericias', 'combate', 'inventario']) { await page.evaluate(() => scrollTo(0, 0)); await page.locator(`[data-a=aba][data-k=${k}]:visible`).first().click(); await ve(k); }
  for (const r of ['/', '/feiticeiros', '/campanhas', '/ameacas', '/homebrew', '/livro', '/grau', '/conta', '/creditos', '/erros', '/grimorio', '/grimorio/vulto/2', `/criar/${id}/conceito`, `/criar/${id}/fim`, `/forja/${id}`]) { await page.goto(r); await expect(page.locator('#tela h1').first()).toBeAttached(); await page.waitForTimeout(200); await ve(r); }
});
test('carregamento: o relógio aparece antes do JavaScript, gira e sai quando a tela abre', async ({ page }) => {
  let solta = () => {}; const trava = new Promise<void>(r => { solta = r; }); await page.route('**/assets/index-*.js', async r => { await trava; await r.continue(); });
  await page.goto('/feiticeiros', { waitUntil: 'commit' }); const rel = page.locator('#tela .rel'); await expect(rel).toBeVisible(); await expect(rel).toHaveAttribute('role', 'status'); const ang = () => page.locator('#tela .rel .vo').evaluate(x => getComputedStyle(x).transform);
  await page.waitForTimeout(700); const a = await ang(); await page.waitForTimeout(500); expect(await ang()).not.toBe(a); solta(); await expect(page.locator('#tela h1')).toBeVisible(); await expect(rel).toHaveCount(0);
});
test('grimório: procura, abre a ficha pronta, rola uma ação e guarda nas ameaças', async ({ page }) => {
  await page.goto('/ameacas'); await page.getByRole('link', { name: 'Fichas prontas do Grimório' }).click(); await expect(page.locator('.gmc')).toHaveCount(1);
  await page.locator('[data-f=gmQ]').fill('inventada'); await expect(page.locator('.gmc')).toHaveCount(1); await page.locator('.gmc li a').first().click(); await expect(page.locator('h1')).toHaveText('Vulto do Corredor'); await expect(page.locator('.am')).toContainText('200 / 200');
  await page.locator('.rolagens [data-a=kAtq]').first().click(); await expect(page.locator('#ult')).toContainText('+14'); await expect(page.locator('#ult')).toContainText('2d8+6'); await page.getByRole('button', { name: 'Tirar 5 PV' }).click(); await expect(page.locator('.am')).toContainText('195 / 200');
  await page.getByRole('button', { name: 'Guardar nas minhas ameaças' }).click(); await expect(page).toHaveURL(/\/ameaca\//); await page.getByText('1. Números da ficha').click(); const d = page.locator('[data-b="fixo/def"]'); await d.fill('30'); await d.blur(); await expect(page.locator('.am')).toContainText('30'); await page.reload(); await expect(page.locator('.am')).toContainText('200 / 200');
});
test('habilidades base: estão na ficha pelo nível, somam, pedem escolha e contam os usos', async ({ page }) => {
  await criarFicha(page, 'Nanami', 'combate', '5'); await aba(page, 'habilidades'); const b = page.locator('#base'); await expect(b.locator('summary')).toHaveCount(4); await expect(b).toContainText('Falta escolher 1'); await expect(b).toContainText('Somado: +2 nas CDs');
  const df = page.locator('.dfs .es'), antes = Number(await df.textContent()); await b.getByText('Repertório do Especialista').click(); await b.getByRole('button', { name: 'Estilo Defensivo' }).click(); await expect(df).toHaveText(String(antes + 3)); await expect(b).not.toContainText('Falta escolher');
  await page.getByRole('button', { name: 'Aumentar nível' }).click(); await expect(b.locator('summary')).toHaveCount(5); await expect(b).toContainText('Renovação pelo Sangue'); await eixo(page);
  await aba(page, 'combate'); await expect(page.getByText('Pontos de Preparo')).toBeVisible(); const v = page.locator('.stp[aria-label="Pontos de Preparo"] b'), cheio = await v.textContent(); await page.getByRole('button', { name: 'Diminuir pontos de preparo' }).click(); await expect(v).not.toHaveText(cheio!); await page.waitForTimeout(700); await page.reload(); await expect(v).not.toHaveText(cheio!);
});
test('exportar e importar: a cópia baixada devolve a ficha', async ({ page, browser }) => {
  await criarFicha(page, 'Megumi'); await page.waitForTimeout(900); await page.goto('/feiticeiros'); const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-a=expTudo]').first().click()]); const arq = await dl.path();
  const cx = await browser.newContext(), p2 = await cx.newPage(); await p2.goto('http://localhost:4173/feiticeiros'); await p2.waitForTimeout(400); const [fc] = await Promise.all([p2.waitForEvent('filechooser'), p2.getByRole('button', { name: 'Importar' }).first().click()]); await fc.setFiles(arq); await expect(p2.getByText('Importado: 1 ficha')).toBeVisible(); await expect(p2.getByText('Megumi').first()).toBeVisible(); await cx.close();
});
test('offline: a ficha continua abrindo sem internet depois da primeira visita', async ({ page, context }) => { const id = await criarFicha(page); await page.waitForTimeout(1500); await context.setOffline(true); await page.reload(); await expect(page.locator('.fh')).toContainText('Defesa'); expect(page.url()).toContain(id); await context.setOffline(false); });

test('trazer fichas: lê o navegador do site antigo sem alterar nem duplicar', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => new Promise<void>((ok, erro) => {
    const r = indexedDB.open('santuario-dados', 1);
    r.onupgradeneeded = () => { for (const l of ['ents', 'hist', 'base', 'kv', 'img']) r.result.createObjectStore(l); };
    r.onerror = () => erro(r.error);
    r.onsuccess = () => { const t = r.result.transaction('ents', 'readwrite'), o = t.objectStore('ents');
      o.put({ id: 'antiga01', kind: 'char', nome: 'Nobara', niveis: ['lutador'], habs: [{ n: 'Prego', t: 'Ressonância' }], updated: 5 }, 'antiga01');
      o.put({ id: 'ameaca01', kind: 'threat', nome: 'Dedo', notas: 'sente medo', updated: 5 }, 'ameaca01');
      o.put({ id: 'apagada1', kind: 'char', nome: 'Apagada', deleted: true, updated: 9 }, 'apagada1');
      t.oncomplete = () => { r.result.close(); ok(); }; };
  }));
  await page.evaluate(() => localStorage.setItem('fm:dev', 'x'));
  await page.reload();
  await expect(page.getByText('Copiamos 2 itens')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Copiamos 2 itens')).toBeVisible();
  await page.locator('[data-a=migVer]').click();
  await expect(page.getByText('Achamos 1 ficha, 1 ameaça.')).toBeVisible();
  await page.locator('[data-a=trAqui]').click(); await expect(page.getByText('1 já estava aqui')).toBeVisible();
  await page.goto('/ameacas'); await page.getByText('Dedo').first().click(); await expect(page.locator('.am')).toBeVisible(); await expect(page.locator('#tela')).toContainText('sente medo');
  await page.goto('/feiticeiros'); await page.locator('.cfi', { hasText: 'Nobara' }).getByRole('link', { name: 'Ficha' }).click();
  await aba(page, 'habilidades'); await expect(page.locator('.co3')).toContainText('Prego'); await expect(page.locator('.co3')).toContainText('Ressonância');
  expect(await page.evaluate(() => new Promise(ok => { const r = indexedDB.open('santuario-dados'); r.onsuccess = () => { const q = r.result.transaction('ents').objectStore('ents').count(); q.onsuccess = () => ok(q.result); }; }))).toBe(3);
});

test('as telas guardadas pelo site antigo somem e o resto fica', async ({ page }) => {
  await page.goto('/favicon.svg'); await page.evaluate(async () => { await caches.open('fm-v9-35'); await caches.open('outro'); }); await page.goto('/livro');
  await expect.poll(async () => page.evaluate(async () => { const k = await caches.keys(); return [k.includes('fm-v9-35'), k.includes('outro'), k.some(x => x.startsWith('fm-site-'))]; }).catch(() => null)).toEqual([false, true, true]);
});

test('trazer fichas: imagens separadas e arquivos anexados vêm junto', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const abre = (n: string, ls: string[]) => new Promise<IDBDatabase>(ok => { const r = indexedDB.open(n, 1); r.onupgradeneeded = () => ls.forEach(l => r.result.createObjectStore(l)); r.onsuccess = () => ok(r.result); });
    const poe = (d: IDBDatabase, l: string, k: string, v: unknown) => new Promise<void>(ok => { const t = d.transaction(l, 'readwrite'); t.objectStore(l).put(v, k); t.oncomplete = () => ok(); });
    const h = 'a'.repeat(16), d = await abre('santuario-dados-u-abc', ['ents', 'hist', 'base', 'kv', 'img']);
    await poe(d, 'ents', 'pj000001', { id: 'pj000001', kind: 'char', nome: 'Maki', niveis: ['restringido'], avatar: 'fmimg:' + h, updated: 1,
      docs: [{ id: 'doc1', nome: 'Minha HB', tipo: 'texto' }, { id: 'doc2', nome: 'Nota', tipo: 'nota', texto: 'texto da nota' }] });
    await poe(d, 'img', h, 'data:image/gif;base64,R0lGODlhAQABAAAAACw='); d.close();
    const f = await abre('santuario-docs', ['f']); await poe(f, 'f', 'doc1', new File(['Conteúdo do anexo'], 'hb.txt', { type: 'text/plain' })); f.close();
    localStorage.setItem('fm:ns', 'u-abc');
  });
  await page.reload();
  await expect(page.getByText('Entre na sua conta')).toBeVisible();
  await page.goto('/feiticeiros'); await page.locator('.cfi', { hasText: 'Maki' }).getByRole('link', { name: 'Ficha' }).click();
  await expect(page.locator('.fh img').first()).toHaveAttribute('src', /^data:image\/gif/);
  await page.locator('[data-a=docsF]').click(); await page.locator('.gk', { hasText: 'Minha HB' }).getByRole('button', { name: 'Abrir ao lado' }).click(); await expect(page.locator('#dcl')).toContainText('Conteúdo do anexo');
  await page.locator('[data-c=docT]').selectOption('doc2'); await expect(page.locator('#dcl pre')).toHaveText('texto da nota');
});

test('trazer fichas: recebe o link do primeiro endereço e recusa link forjado', async ({ page }) => {
  const h = Buffer.from(JSON.stringify({ velha001: { id: 'velha001', kind: 'char', nome: 'Tōdō', niveis: ['lutador'], updated: 1 } })).toString('base64url');
  await page.goto('/#migrar=' + h, { referer: 'https://exemplo.com/' });
  await expect(page.getByText('nada foi trazido')).toBeVisible();
  await page.goto('about:blank');
  await page.goto('/#migrar=' + h, { referer: 'https://santuario-fm-onigiri.web.app/' });
  await expect(page.getByText('Trouxemos 1 item')).toBeVisible();
  await page.goto('/feiticeiros');
  await expect(page.locator('.cfi', { hasText: 'Tōdō' })).toBeVisible();
});
test('dados de vida: rolam na ficha e a vida por nível pode ser rolada', async ({ page }) => {
  await criarFicha(page); await page.locator('[data-a=mexe][data-k=pv][data-n="-5"]').click(); await page.locator('.dv [data-a=dadoV]').click(); await expect(page.locator('.dv [data-a=dadoV]')).toContainText('8 de 9'); await expect(page.locator('#ult')).toContainText('Dado de vida');
  await aba(page, 'evolucao'); await page.locator('[data-b=pvModo]').selectOption('rolado'); await page.locator('[data-a=rolaPvs]').click(); await expect(page.locator('[data-a=rolaPvs]')).toHaveCount(0); await page.waitForTimeout(900); await page.reload(); await aba(page, 'evolucao'); await expect(page.locator('[data-c=pvR]').first()).not.toHaveValue('');
});
test('dano na alma: teste, vida máxima, estado e cura na ficha', async ({ page }) => {
  await criarFicha(page); await page.locator('[data-a=alma].ba').click(); const j = page.locator('#janela'); await j.locator('[name=v]').fill('30'); await j.locator('[name=g]').selectOption('0'); await j.getByRole('button', { name: 'Aplicar na alma' }).click();
  await expect(page.locator('.bb .ba').first()).toContainText('62 / 62'); await expect(page.locator('[data-a=alma].ba')).toContainText('62 / 92'); await expect(page.locator('.co1')).toContainText('Danificada');
  await page.locator('[data-a=alma].ba').click(); await j.locator('[name=v]').fill('10'); await j.locator('[name=cd]').fill('1'); await j.getByRole('button', { name: 'Aplicar na alma' }).click(); await expect(page.locator('#ult')).toContainText('TR de Integridade');
});
test('dano na alma: a criatura também tem a barra', async ({ page }) => {
  await page.goto('/grimorio/vulto'); await expect(page.locator('[data-a=kAlma]').first()).toContainText('200 / 200'); await page.locator('[data-a=kAlma]').first().click(); const j = page.locator('#janela'); await j.locator('[name=v]').fill('120'); await j.locator('[name=g]').selectOption('0'); await j.getByRole('button', { name: 'Aplicar na alma' }).click();
  await expect(page.locator('[data-a=kAlma]').first()).toContainText('80 / 200'); await expect(page.locator('[data-a=kDano]').first()).toContainText('80 / 80'); await expect(page.locator('.am').first()).toContainText('Instável');
});
test('vida e alma passam do máximo na ficha e na criatura', async ({ page }) => {
  await criarFicha(page); const v = page.locator('.bb .ba').first(); await page.locator('[data-a=mexe][data-k=pv][data-n="5"]').click(); await expect(v).toContainText('97 / 92'); await page.locator('[data-a=mexe][data-k=alma][data-n="5"]').click(); await expect(page.locator('[data-a=alma].ba')).toContainText('97 / 92'); await expect(v).toContainText('102 / 97');
  const en = page.locator('[data-a=energia].ba'), m = Number((await en.innerText()).split('/')[1]); await page.locator('[data-a=mexe][data-k=pe][data-n="5"]').click(); await expect(en).toContainText(`${m + 5} / ${m}`);
  await page.goto('/grimorio/vulto'); await page.locator('[data-a=kPv][data-n="5"]').first().click(); await expect(page.locator('[data-a=kDano]').first()).toContainText('205 / 200'); await page.locator('[data-a=kAl][data-n="5"]').first().click(); await expect(page.locator('[data-a=kAlma]').first()).toContainText('205 / 200');
});
test('editar números: vida, energia, resistência, atributo e criatura mudam no toque', async ({ page }) => {
  await criarFicha(page); const j = page.locator('#janela'), poe = async (v: string) => { await j.locator('[name=n]').fill(v); await j.getByRole('button', { name: 'Guardar' }).click(); };
  await page.locator('[data-a=vida].ba').click(); await j.locator('[data-a=deOnde]').click(); await poe('120'); await expect(page.locator('.bb .ba').first()).toContainText('120 / 120');
  await page.locator('[data-a=energia].ba').click(); await j.locator('[data-a=deOnde]').click(); await poe('200'); await expect(page.locator('[data-a=energia].ba')).toContainText('200 / 200');
  await page.locator('[data-b="extras/aj/tr/Vontade"]').fill('5'); await page.locator('[data-b="extras/aj/tr/Vontade"]').press('Tab'); await page.locator('td.n [data-k=Vontade]').click(); await expect(j).toContainText('Ajuste à mão'); await page.keyboard.press('Escape');
  await page.locator('[data-a=edNum]').click(); await page.locator('.at.FOR').click(); await expect(j).toContainText('Força'); await poe('30'); await expect(page.locator('.at.FOR')).toContainText('FOR 30'); await page.locator('[data-a=inic]').click(); await poe('15'); await expect(page.locator('[data-a=inic]')).toContainText('+15');
  await page.locator('[data-a=vida].ba').click(); await j.locator('[data-a=ajuZ]').click(); await page.keyboard.press('Escape'); await expect(page.locator('.bb .ba').first()).toContainText('92 / 92'); await page.locator('[data-a=edNum]').click(); await page.waitForTimeout(900); await page.reload(); await expect(page.locator('.at.FOR')).toContainText('FOR 30');
  await page.goto('/grimorio/vulto'); await page.locator('[data-a=ednK]').first().click(); await page.locator('[data-a=kConta][data-k=def]').first().click(); await poe('25'); await expect(page.locator('[data-a=kConta][data-k=def]').first()).toContainText('25'); await page.locator('[data-t="TR de Vontade"]').first().click(); await poe('9'); await expect(page.locator('[data-t="TR de Vontade"]').first()).toContainText('+9');
});
test('filtro da aba, e o que chega por link não executa nada', async ({ page }) => {
  await criarFicha(page, 'Nobara', 'lutador', '9'); await aba(page, 'habilidades'); const it = page.locator('#abaC :is(details,.hs>article,.gk):visible'); expect(await it.count()).toBeGreaterThan(2); await page.locator('[data-f=filtF]').fill('zzzz'); await expect(it).toHaveCount(0); await page.locator('[data-f=filtF]').fill('empolga'); await expect(it.filter({ hasText: 'Empolgação' }).first()).toBeVisible();
  await page.goto('/ver/zz-1'); await expect(page.locator('#tela')).toContainText('Este link não vale mais');
});
test('pasta do computador: recebe cópia de tudo sozinha e devolve o que falta no aparelho', async ({ page }) => {
  await page.addInitScript(() => { (window as unknown as { showDirectoryPicker: unknown }).showDirectoryPicker = () => navigator.storage.getDirectory(); });
  const lista = () => page.evaluate(async () => { const r = await navigator.storage.getDirectory(), L: string[] = []; const d = await r.getDirectoryHandle('Feiticeiros').catch(() => null); if (d) for await (const k of (d as unknown as { keys(): AsyncIterable<string> }).keys()) L.push(k); return L; });
  const id = await criarFicha(page, 'Maki'); await page.goto('/conta'); await expect(page.locator('#usoA')).toContainText('usados'); await page.locator('[data-a=paE]').click(); await expect(page.locator('#espaco')).toContainText('última cópia'); expect(await lista()).toEqual([`Maki - ${id.slice(0, 8)}.json`]);
  await page.goto('/feiticeiro/' + id); await page.locator('[data-b=nome]').fill('Maki Zenin'); await page.locator('[data-b=nome]').blur(); await expect.poll(lista, { timeout: 12_000 }).toEqual([`Maki Zenin - ${id.slice(0, 8)}.json`]);
  await page.goto('/feiticeiros'); await page.locator('[data-a=delF]').click(); await page.locator('[data-f=confN]').fill('Maki Zenin'); await page.locator('#janela').getByRole('button', { name: 'Apagar ficha' }).click(); await expect(page.locator('.cfi')).toHaveCount(0);
  await page.goto('/conta'); await page.locator('[data-a=paT]').click(); await expect(page.getByText('1 item veio da pasta')).toBeVisible(); await page.goto('/feiticeiros'); await expect(page.locator('.cfi', { hasText: 'Maki Zenin' })).toBeVisible();
});
test('perícia e resistência de Mestre continuam numa linha só', async ({ page }) => {
  await criarFicha(page); await page.locator('[data-b="pericias/Medicina/t"]').selectOption('2'); await page.locator('[data-b="trs/Vontade"]').selectOption('2'); await expect(page.locator('[data-b="pericias/Medicina/t"]')).toHaveValue('2');
  for (const w of [1280, 390]) { await page.setViewportSize({ width: w, height: 900 }); expect(await page.locator('.pt.pp tbody tr').evaluateAll(L => L.filter(x => { const t = [...x.children].map(c => c.getBoundingClientRect().top); return Math.max(...t) - Math.min(...t) > 2; }).map(x => x.textContent))).toEqual([]); }
});
test('vantagem e desvantagem valem em todo d20: perícia, ataque, botão d20 e conta escrita', async ({ page }) => {
  await criarFicha(page, 'Maki', 'lutador'); const u = page.locator('#ult'), seg = (k: string) => page.locator(`#mesa [data-a=modo][data-k=${k}]`), arma = async (k: string) => { if (!await seg(k).isVisible()) await page.locator('[data-a=dadosA]').click(); await seg(k).click(); };
  const confere = async (k: string, faz: () => Promise<void>) => { await arma(k); await expect(seg(k)).toHaveAttribute('aria-pressed', 'true'); await faz(); await expect(u).toContainText(k === 'v' ? /vantagem/i : /desvantagem/i); const d = (await u.locator('.rp').first().locator('.rf i').allInnerTexts()).map(Number), b = Number((await u.locator('.rp').first().locator('strong').innerText())); expect(d).toHaveLength(2); await expect(seg('n')).toHaveAttribute('aria-pressed', 'true'); return { d, b }; };
  for (const k of ['v', 'd']) { const m = (d: number[]) => k === 'v' ? Math.max(...d) : Math.min(...d);
    for (let i = 0; i < 4; i++) { const r = await confere(k, () => page.locator('#mesa [data-a=dado][data-n="20"]').click()); expect(r.b).toBe(m(r.d)); }
    for (const t of ['1d20+5', 'd20 + 5']) { const r = await confere(k, async () => { await page.locator('#mesa [name=x]').fill(t); await page.locator('#mesa form button').click(); }); expect(r.b).toBe(m(r.d) + 5); }
    await confere(k, () => page.locator('[data-a=rolaP][data-k=Atletismo]').evaluate((e: HTMLElement) => e.click())); await confere(k, () => page.locator('[data-a=atacar]').first().evaluate((e: HTMLElement) => e.click())); }
  await page.locator('#mesa [data-a=dado][data-n="20"]').click(); await expect(u.locator('.rf i')).toHaveCount(1);
});
test('painel de dados: com o histórico cheio nada encolhe, em tela alta, baixa e de celular', async ({ page }) => {
  await criarFicha(page); const alt = () => page.locator('.gav > *:not(.hist)').evaluateAll(L => L.map(x => Math.round(x.getBoundingClientRect().height)));
  for (const [width, height] of [[1280, 900], [1280, 560], [390, 844], [360, 600]]) {
    await page.setViewportSize({ width, height }); await page.reload(); await page.locator('[data-a=dadosA]').click(); await page.locator('#mesa [data-a=modo][data-k=v]').click(); const antes = await alt();
    for (let i = 0; i < 15; i++) await page.locator('#mesa [data-a=dado][data-n="8"]').click();
    expect(await alt()).toEqual(antes); expect((await page.locator('#mesa .seg button').first().boundingBox())!.height).toBeGreaterThanOrEqual(42); expect((await page.locator('#mesa .hist').boundingBox())!.height).toBeGreaterThan(90);
    await page.locator('#mesa [data-a=modo][data-k=d]').click(); await expect(page.locator('#mesa [data-a=modo][data-k=d]')).toHaveAttribute('aria-pressed', 'true');
  }
});

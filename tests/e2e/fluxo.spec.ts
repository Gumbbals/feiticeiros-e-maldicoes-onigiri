import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';

const PDF = path.join(import.meta.dirname, '..', 'fixtures', 'homebrew.pdf');
const DOCX = path.join(import.meta.dirname, '..', 'fixtures', 'homebrew.docx');

async function criarFicha(page: import('@playwright/test').Page) {
  await page.goto('/personagens');
  await page.getByRole('button', { name: 'Criar personagem' }).click();
  await expect(page).toHaveURL(/\/personagem\//);
  await expect(page.getByLabel('Nome do personagem')).toHaveValue('Novo feiticeiro');
}

test('criar ficha, mudar atributos e ver o cálculo com página', async ({ page }) => {
  await criarFicha(page);
  await page.getByLabel('Constituição', { exact: true }).fill('14');
  await expect(page.getByText('PV (14 máx.)')).toBeVisible();
  await page.getByRole('group', { name: /PV máximo/ }).or(page.locator('summary', { hasText: 'PV máximo' })).first().click();
  await expect(page.getByText('LR p.20').first()).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: /^Salvo$/ })).toBeVisible();
  await page.reload();
  await expect(page.getByText('PV (14 máx.)')).toBeVisible();
});

test('rolagem com vantagem usa o maior d20', async ({ page }) => {
  await criarFicha(page);
  await page.getByLabel('Vantagem', { exact: true }).check();
  await page.getByRole('button', { name: /Atletismo/ }).click();
  const linha = page.getByRole('list', { name: 'Últimas rolagens' }).locator('li').first();
  await expect(linha).toContainText('Atletismo');
  await expect(linha).toContainText('vantagem');
});

test('documento: link do Drive vira visualização ao lado da ficha', async ({ page }) => {
  await criarFicha(page);
  await page.getByLabel('Link do PDF, Drive ou Docs').fill('https://drive.google.com/file/d/1MfEcgkS99v23DgzxgBLwQ8Dd7n6KNk2t/view?usp=sharing');
  await page.getByRole('button', { name: 'Ligar' }).click();
  await expect(page.locator('iframe[title="Arquivo do Drive"]')).toHaveAttribute('src', 'https://drive.google.com/file/d/1MfEcgkS99v23DgzxgBLwQ8Dd7n6KNk2t/preview');
});

test('documento: link do Google Docs abre a visualização incorporada', async ({ page }) => {
  await criarFicha(page);
  await page.getByLabel('Link do PDF, Drive ou Docs').fill('https://docs.google.com/document/d/1OR5ccCXlUpoupd9AqZNWcENUsXL-y99ZQqym-_AYx5Y/edit?usp=sharing');
  await page.getByRole('button', { name: 'Ligar' }).click();
  await expect(page.locator('iframe[title="Documento do Google"]')).toHaveAttribute('src', 'https://docs.google.com/document/d/1OR5ccCXlUpoupd9AqZNWcENUsXL-y99ZQqym-_AYx5Y/preview');
});

test('documento: .docx enviado vira texto, sem rodar código do arquivo', async ({ page }) => {
  let alerta = false; page.on('dialog', d => { alerta = true; void d.dismiss(); });
  await criarFicha(page);
  await page.locator('input[type=file]').setInputFiles(DOCX);
  await expect(page.getByText('Muralha Rubra: parede de fogo de 6 m')).toBeVisible();
  expect(alerta).toBe(false);
  await expect(page.locator('.texto img')).toHaveCount(0);
});

test('documento: PDF enviado abre, troca de página, busca e lembra a página', async ({ page }) => {
  await criarFicha(page);
  await page.locator('input[type=file]').setInputFiles(PDF);
  await expect(page.getByText('de 2')).toBeVisible();
  await page.getByLabel('Procurar no PDF').fill('Fagulha');
  await page.getByRole('button', { name: 'Procurar' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Encontrado nas páginas' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Página 2 do PDF' })).toBeVisible();
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.getByRole('img', { name: 'Página 2 do PDF' })).toBeVisible();
});

for (const rota of ['/', '/personagens', '/trazer-fichas', '/acervo']) {
  test(`acessibilidade sem violações em ${rota}`, async ({ page }) => {
    await page.goto(rota);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(r.violations.map(v => v.id)).toEqual([]);
  });
}
test('acessibilidade sem violações na ficha', async ({ page }) => {
  await criarFicha(page);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('iframe').analyze();
  expect(r.violations.map(v => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});
test('celular: sem rolagem horizontal e aba Documento', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await criarFicha(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('tab', { name: 'Documento' }).click();
  await expect(page.getByLabel('Link do PDF, Drive ou Docs')).toBeVisible();
});

test('exportar e importar fichas', async ({ page }) => {
  await criarFicha(page);
  await page.getByLabel('Nome do personagem').fill('Megumi');
  await expect(page.getByRole('status').filter({ hasText: /^Salvo$/ })).toBeVisible();
  await page.goto('/personagens');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar fichas' }).click()]);
  const caminho = await dl.path();
  await page.getByRole('link', { name: 'Megumi' }).click();
  page.once('dialog', d => void d.accept());
  await page.getByRole('button', { name: 'Apagar personagem' }).click();
  await expect(page).toHaveURL(/\/personagens$/);
  await page.locator('input[type=file]').setInputFiles(caminho);
  await expect(page.getByText('1 ficha(s) importada(s)')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Megumi' })).toBeVisible();
});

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
  await expect(page.getByText('Copiamos 2 item(ns)')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Copiamos 2 item(ns)')).toBeVisible();
  await page.getByRole('link', { name: 'Conferir e baixar cópia' }).click();
  await expect(page.getByText('1 ameaças, 1 personagens')).toBeVisible();
  await page.getByRole('button', { name: 'Guardar tudo neste navegador' }).click();
  await expect(page.getByText('1 personagem(ns) já estavam aqui')).toBeVisible();
  await page.getByRole('link', { name: 'Ver acervo' }).click();
  await page.getByText('Dedo').click();
  await expect(page.getByText('sente medo')).toBeVisible();
  await page.goto('/trazer-fichas');
  await page.getByRole('link', { name: 'Ver personagens', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Nobara' })).toBeVisible();
  await page.getByRole('link', { name: 'Nobara' }).click();
  await page.getByText('Habilidades', { exact: true }).click();
  await page.locator('summary', { hasText: 'Prego' }).click();
  await expect(page.getByText('Ressonância')).toBeVisible();
  expect(await page.evaluate(() => new Promise(ok => { const r = indexedDB.open('santuario-dados'); r.onsuccess = () => { const q = r.result.transaction('ents').objectStore('ents').count(); q.onsuccess = () => ok(q.result); }; }))).toBe(3);
});

test('o service worker do site antigo é removido', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => { await caches.open('fm-v9-35'); await caches.open('outro'); await navigator.serviceWorker.register('/sw.js'); });
  await expect.poll(async () => page.evaluate(async () => [(await navigator.serviceWorker.getRegistrations()).length, await caches.keys()]).catch(() => null)).toEqual([0, ['outro']]);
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
  await page.goto('/personagens');
  await page.getByRole('link', { name: 'Maki' }).click();
  await expect(page.getByText('Conteúdo do anexo')).toBeVisible();
  await page.getByRole('tab', { name: 'Nota' }).click();
  await expect(page.locator('pre')).toHaveText('texto da nota'); await expect(page.locator('pre')).toBeVisible();
  await expect(page.getByAltText('Imagem da ficha antiga')).toHaveCount(1);
});

test('trazer fichas: recebe o link do primeiro endereço e recusa link forjado', async ({ page }) => {
  const h = Buffer.from(JSON.stringify({ velha001: { id: 'velha001', kind: 'char', nome: 'Tōdō', niveis: ['lutador'], updated: 1 } })).toString('base64url');
  await page.goto('/#migrar=' + h, { referer: 'https://exemplo.com/' });
  await expect(page.getByText('nada foi trazido')).toBeVisible();
  await page.goto('about:blank');
  await page.goto('/#migrar=' + h, { referer: 'https://santuario-fm-onigiri.web.app/' });
  await expect(page.getByText('Trouxemos 1 item(ns)')).toBeVisible();
  await page.goto('/personagens');
  await expect(page.getByRole('link', { name: 'Tōdō' })).toBeVisible();
});

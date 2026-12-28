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

for (const rota of ['/', '/personagens']) {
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

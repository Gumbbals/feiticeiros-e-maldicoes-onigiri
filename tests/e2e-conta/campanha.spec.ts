/* Duas pessoas com conta, no emulador do Firebase e com as mesmas regras publicadas: nada aqui toca nos dados de verdade. */
import { test, expect, type Browser, type Page } from '@playwright/test';

async function pessoa(b: Browser, nome: string) {
  const cx = await b.newContext({ baseURL: 'http://localhost:4173' }); await cx.addInitScript(() => { (window as unknown as { __CONFIG: object }).__CONFIG = { apiKey: 'demo', projectId: 'demo-fm', authDomain: 'demo-fm.firebaseapp.com' }; });
  const p = await cx.newPage(); p.on('pageerror', e => { throw new Error(`${nome}: ${e.message}`); }); p.on('console', m => { if (/warn|error/.test(m.type()) && !/404/.test(m.text())) console.log(`[${nome}]`, m.text().slice(0, 300)); });
  const mail = `${nome.toLowerCase()}-${Date.now()}@teste.dev`; await p.goto('/conta'); await p.locator('[data-a=modoC][data-k=criar]').click(); await p.locator('[name=n]').fill(nome); await p.locator('[name=e]').fill(mail); await p.locator('[name=s]').fill('segredo123'); await p.locator('form[data-s=conta] button.pr').click();
  await expect(p).toHaveURL(/feiticeiros$/, { timeout: 15_000 }); await expect(p.locator('.eu')).toContainText(nome); return { p, cx, mail };
}
async function ficha(p: Page, nome: string) {
  await p.goto('/feiticeiros'); await p.getByRole('button', { name: 'Ficha rápida' }).first().click(); await p.locator('#rapN').fill('5'); await p.locator('[data-a=rapidaV][data-id=lutador]').click(); await p.waitForURL('**/fim'); await p.locator('[data-b=nome]').fill(nome); await p.getByText('Abrir a ficha').click(); await expect(p.locator('.fh')).toBeVisible(); return p.url().split('/').pop()!;
}
async function abreCampanha(b: Browser) {
  const ana = await pessoa(b, 'Ana'), bia = await pessoa(b, 'Bia'); await ana.p.goto('/campanhas'); await ana.p.locator('[data-a=novaC]').first().click(); await ana.p.locator('form[data-s=camp] [name=n]').fill('Noite em Kyoto'); await ana.p.locator('form[data-s=camp] button.pr').click();
  await expect(ana.p.getByRole('heading', { name: 'Noite em Kyoto' })).toBeVisible(); const id = ana.p.url().split('/').pop()!, f = await ficha(bia.p, 'Yuta');
  await bia.p.goto('/convite/' + id); await bia.p.locator('[data-a=aceita]').click(); await expect(bia.p).toHaveURL(new RegExp('/campanha/' + id)); await bia.p.locator('[data-a=poeFC]').first().click(); await bia.p.locator('[data-a=poeFC2]').first().click();
  await expect(ana.p.locator('.cfi', { hasText: 'Yuta' })).toBeVisible({ timeout: 15_000 }); return { ana, bia, id, f };
}

test('conta: a ficha feita num aparelho aparece no outro, e apagar some nos dois', async ({ browser }) => {
  const a = await pessoa(browser, 'Caio'); await ficha(a.p, 'Panda'); await expect(a.p.locator('#salvo')).toContainText(/^\s*Salvo\s*$/, { timeout: 15_000 });
  const cx = await browser.newContext({ baseURL: 'http://localhost:4173' }); await cx.addInitScript(() => { (window as unknown as { __CONFIG: object }).__CONFIG = { apiKey: 'demo', projectId: 'demo-fm', authDomain: 'demo-fm.firebaseapp.com' }; }); const p = await cx.newPage();
  await p.goto('/conta'); await p.locator('[name=e]').fill(a.mail); await p.locator('[name=s]').fill('segredo123'); await p.locator('form[data-s=conta] button.pr').click(); await expect(p.locator('.cfi', { hasText: 'Panda' })).toBeVisible({ timeout: 15_000 });
  await p.locator('.cfi', { hasText: 'Panda' }).locator('[data-a=delF]').click(); await p.locator('#janela').getByRole('button', { name: 'Apagar ficha' }).click(); await expect(p.locator('.cfi')).toHaveCount(0); await a.p.goto('/feiticeiros'); await expect(a.p.locator('.cfi')).toHaveCount(0, { timeout: 15_000 });
});
test('conta: excluir pede a senha, apaga na nuvem e deixa as fichas no aparelho', async ({ browser }) => {
  const { p, mail } = await pessoa(browser, 'Duda'); await ficha(p, 'Toge'); await expect(p.locator('#salvo')).toContainText(/^\s*Salvo\s*$/, { timeout: 15_000 }); await p.goto('/conta'); const abre = async (s: string) => { await p.locator('[data-a=excC]').click(); await p.locator('form[data-s=excC] [name=s]').fill(s); await p.locator('form[data-s=excC] button.pr').click(); };
  await abre('errada99'); await expect(p.getByText('E-mail ou senha não conferem.')).toBeVisible(); await p.keyboard.press('Escape'); await abre('segredo123'); await expect(p.getByText('Conta excluída.')).toBeVisible({ timeout: 20_000 });
  await p.goto('/feiticeiros'); await expect(p.locator('.cfi', { hasText: 'Toge' })).toBeVisible(); await p.goto('/conta'); await p.locator('[name=e]').fill(mail); await p.locator('[name=s]').fill('segredo123'); await p.locator('form[data-s=conta] button.pr').click(); await expect(p.getByText('E-mail ou senha não conferem.')).toBeVisible();
});
test('campanha: convite, ficha do jogador, vida e rolagens chegam ao Narrador', async ({ browser }) => {
  const { ana, bia, id, f } = await abreCampanha(browser); await bia.p.goto('/feiticeiro/' + f); const v = await bia.p.locator('.bb .ba').first().innerText(), max = +v.split('/')[1];
  // Lutador nível 5: 7 de dano menos 2 do Reflexo Evasivo
  await bia.p.locator('[data-a=vida]').first().click(); await bia.p.locator('#janela [name=v]').fill('7'); await bia.p.getByRole('button', { name: 'Aplicar dano' }).click(); await expect(ana.p.locator('.cfi', { hasText: 'Yuta' })).toContainText(`${max - 5}/${max}`, { timeout: 15_000 });
  await bia.p.locator('[data-a=atacar]').first().click(); await ana.p.locator('[data-a=abC][data-k=rol]').click(); await expect(ana.p.locator('.res').first()).toContainText('Desarmado', { timeout: 15_000 });
  await ana.p.goto('/escudo/' + id); await expect(ana.p.locator('#tela')).toContainText('Yuta', { timeout: 15_000 }); await bia.p.goto('/campanha/' + id); await expect(bia.p.locator(`a[href="/escudo/${id}"]`)).toHaveCount(0);
});
test('mesa virtual: a cena só aparece quando o Narrador mostra, e a peça do jogador anda para todos', async ({ browser }) => {
  const { ana, bia, id } = await abreCampanha(browser); await ana.p.goto('/mesa/' + id); await bia.p.goto('/mesa/' + id); await expect(ana.p.locator('.rail')).toBeVisible({ timeout: 15_000 });
  const abre = async (k: string) => { const b = ana.p.locator(`.rail [data-k=${k}]`); if (await b.getAttribute('aria-pressed') !== 'true') await b.click(); await expect(ana.p.locator('#vpan .vco')).toBeVisible(); };
  const cria = async (n: string) => { await abre('cenas'); await ana.p.locator('[data-a=vNova]').first().click(); await ana.p.locator('form[data-s=vCena] [name=n]').fill(n); await ana.p.locator('form[data-s=vCena] button.pr').click(); await expect(ana.p.locator('.cena', { hasText: n })).toHaveCount(1, { timeout: 15_000 }); };
  await cria('Beco'); await expect(bia.p.locator('#vno')).toContainText('Beco', { timeout: 15_000 });
  await cria('Porão'); await bia.p.waitForTimeout(1500); await expect(bia.p.locator('body')).not.toContainText('Porão'); await ana.p.locator('.cena', { hasText: 'Porão' }).locator('[data-a=vMos]').click(); await expect(bia.p.locator('#vno')).toContainText('Porão', { timeout: 15_000 });
  await abre('pecas'); await ana.p.locator('[data-a=vSub][data-k=bib]').click(); await ana.p.locator('[data-a=vPoe][data-k^=F]').click(); const pa = ana.p.locator('[data-pc]'), pb = bia.p.locator('[data-pc]'); await expect(pb).toBeVisible({ timeout: 15_000 });
  const antes = await pa.getAttribute('style'); await pb.focus(); await bia.p.keyboard.press('ArrowRight'); await expect(pa).not.toHaveAttribute('style', antes!, { timeout: 15_000 });
});

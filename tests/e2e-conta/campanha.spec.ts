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
  await p.locator('.cfi', { hasText: 'Panda' }).locator('[data-a=delF]').click(); await expect(p.locator('#janela [data-a=confirmaSim]')).toBeDisabled(); await p.locator('[data-f=confN]').fill('panda'); await p.locator('#janela').getByRole('button', { name: 'Apagar ficha' }).click(); await expect(p.locator('.cfi')).toHaveCount(0); await a.p.goto('/feiticeiros'); await expect(a.p.locator('.cfi')).toHaveCount(0, { timeout: 15_000 });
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

test('link da ficha: abre sem conta e só para ver; quem narra edita quando o jogador deixa', async ({ browser }) => {
  const { ana, bia, f } = await abreCampanha(browser); await bia.p.goto('/feiticeiro/' + f); await bia.p.locator('[data-a=opcoes]').click(); await bia.p.locator('[data-c=medF]').check(); await bia.p.locator('#janela [data-a=linkX]').click(); await bia.p.locator('#janela [data-a=linkM]').click(); await expect(bia.p.locator('#janela')).toContainText('/ver/f-' + f, { timeout: 15_000 });
  const cx = await browser.newContext({ baseURL: 'http://localhost:4173' }); await cx.addInitScript(() => { (window as unknown as { __CONFIG: object }).__CONFIG = { apiKey: 'demo', projectId: 'demo-fm', authDomain: 'demo-fm.firebaseapp.com' }; }); const v = await cx.newPage(); await v.goto('/ver/f-' + f);
  await expect(v.locator('.fh')).toBeVisible({ timeout: 15_000 }); await expect(v.locator('.vto')).toContainText('Ficha de Bia'); await expect(v.locator('[data-b=nome]')).toBeDisabled(); await v.locator('[data-a=atacar]').first().click(); await expect(v.locator('#ult')).toContainText('Desarmado');
  await ana.p.reload(); await ana.p.locator('.cfi', { hasText: 'Yuta' }).getByText('Abrir ficha').click(); await expect(ana.p.locator('.vto')).toContainText('Você narra', { timeout: 15_000 }); await ana.p.locator('[data-a=mexe][data-k=pv][data-n="-5"]').click();
  const max = +(await ana.p.locator('.bb .ba').first().innerText()).split('/')[1]; await expect(bia.p.locator('.bb .ba').first()).toContainText(`${max - 5} / ${max}`, { timeout: 20_000 }); await expect(v.locator('.bb .ba').first()).toContainText(`${max - 5} / ${max}`, { timeout: 20_000 });
  await bia.p.locator('#janela [data-a=linkM]').click(); await expect(v.locator('#tela')).toContainText('Este link não vale mais', { timeout: 20_000 });
});
test('link de homebrew: outra pessoa vê o autor e guarda uma cópia', async ({ browser }) => {
  const a = await pessoa(browser, 'Kento'), b = await pessoa(browser, 'Ino'); await a.p.goto('/homebrew'); await a.p.locator('[data-a=novoH]').click(); await a.p.locator('[data-a=novoH2][data-k=habilidade]').click(); await a.p.locator('[data-b=nome]').fill('Proporção'); await a.p.locator('[data-b=tx]').fill('Marca o ponto 7:3 do alvo.'); await a.p.locator('[data-b=tx]').blur();
  await a.p.locator('[data-a=linkX]').click(); await a.p.locator('#janela [data-a=linkM]').click(); const u = (await a.p.locator('#janela .caixa').innerText()).trim(); await b.p.goto(u); await expect(b.p.locator('#tela')).toContainText('Autor: Kento', { timeout: 15_000 }); await expect(b.p.locator('#tela')).toContainText('7:3'); await b.p.locator('[data-a=guardaL]').click(); await expect(b.p).toHaveURL(/\/hb\//); await expect(b.p.locator('[data-b=nome]')).toHaveValue('Proporção');
});
test('escudo aberto: o jogador lê investigação e combate, e não vê o que é segredo', async ({ browser }) => {
  const { ana, bia, id } = await abreCampanha(browser); await ana.p.goto('/escudo/' + id); await ana.p.locator('[data-a=abE][data-k=cfg]').click(); await ana.p.locator('[data-c=cfgE][data-k=aberto]').check(); await ana.p.locator('[data-a=abE][data-k=casos]').click(); await ana.p.locator('[data-a=muN]').click(); await ana.p.locator('[data-f=muI][data-k=nome]').fill('O hotel vazio'); await ana.p.locator('[data-f=muI][data-k=pistas]').fill('Resíduos no elevador');
  await ana.p.locator('[data-a=abE][data-k=comb]').click(); await ana.p.locator('[data-a=novoCb]').first().click(); await ana.p.locator('[data-a=iniP]').first().click(); await ana.p.locator('[data-a=abreCb]').click(); await ana.p.locator('[data-a=iniF]').click(); await ana.p.locator('[data-a=iniVez]').click(); await ana.p.locator('[data-a=iniVolta]').click(); await expect(ana.p.locator('.ini .l').first()).toHaveClass(/vez/);
  await expect(bia.p.locator('#lkE a')).toBeVisible({ timeout: 15_000 }); await bia.p.locator('#lkE a').click(); await expect(bia.p.locator('[data-a=abE][data-k=notas]')).toHaveCount(0); await bia.p.locator('[data-a=abE][data-k=casos]').click(); await bia.p.locator('[data-a=muA]').click(); await expect(bia.p.locator('#ecp')).toContainText('Resíduos no elevador'); await expect(bia.p.locator('#ecp textarea')).toHaveCount(0);
  await bia.p.locator('[data-a=abE][data-k=comb]').click(); await expect(bia.p.locator('.ini .l')).toHaveCount(2, { timeout: 15_000 }); await expect(bia.p.locator('.ini')).toContainText('Yuta'); await expect(bia.p.locator('.ini .l').filter({ hasNotText: 'Yuta' })).not.toContainText('PV');
});
test('espaço: a imagem inteira fica no aparelho, a miniatura vai para a conta, e a conta cheia não perde a ficha', async ({ browser }) => {
  const cfg = (teto = 0) => [(t: number) => { (window as unknown as { __CONFIG: object }).__CONFIG = { apiKey: 'demo', projectId: 'demo-fm', authDomain: 'demo-fm.firebaseapp.com', ...(t ? { teto: t } : {}) }; }, teto] as const;
  const a = await pessoa(browser, 'Nanami'), id = await ficha(a.p, 'Kento'), av = (p: Page) => p.evaluate(i => new Promise<string>((ok, no) => { const r = indexedDB.open('fm-onigiri'); r.onerror = no; r.onsuccess = () => { const q = r.result.transaction('personagens').objectStore('personagens').get(i); q.onsuccess = () => { r.result.close(); ok(q.result?.extras?.avatar || ''); }; }; }), id);
  const png = Buffer.from(await a.p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 500; const x = c.getContext('2d')!; for (let i = 0; i < 9000; i++) { x.fillStyle = `hsl(${i * 47 % 360} 80% ${20 + i % 60}%)`; x.fillRect(i * 71 % 500, i * 131 % 500, 9, 9); } return c.toDataURL('image/png').split(',')[1]; }), 'base64');
  await a.p.locator('[data-a=foto]').first().click(); await a.p.locator('#janela input[type=file]').setInputFiles({ name: 'k.png', mimeType: 'image/png', buffer: png }); await expect.poll(async () => (await av(a.p)).length).toBeGreaterThan(20000); const inteira = await av(a.p); await expect(a.p.locator('#salvo')).toContainText(/^\s*Salvo\s*$/, { timeout: 15_000 });
  const cx = await browser.newContext({ baseURL: 'http://localhost:4173' }); await cx.addInitScript(...cfg()); const p = await cx.newPage(); await p.goto('/conta'); await p.locator('[name=e]').fill(a.mail); await p.locator('[name=s]').fill('segredo123'); await p.locator('form[data-s=conta] button.pr').click(); await expect(p.locator('.cfi', { hasText: 'Kento' })).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => av(p)).toMatch(/^data:image\/webp;o=[a-z0-9]+;base64,/); expect((await av(p)).length).toBeLessThan(inteira.length * .75); await p.goto('/feiticeiro/' + id); await p.locator('[data-b=nome]').fill('Kento Nanami'); await p.locator('[data-b=nome]').blur(); await expect(p.locator('#salvo')).toContainText(/^\s*Salvo\s*$/, { timeout: 15_000 });
  await a.p.goto('/feiticeiros'); await expect(a.p.locator('.cfi', { hasText: 'Kento Nanami' })).toBeVisible({ timeout: 15_000 }); expect(await av(a.p)).toBe(inteira);
  await cx.close(); await a.cx.addInitScript(...cfg(1000)); await a.p.goto('/conta'); await expect(a.p.locator('#espaco')).toContainText('Na conta', { timeout: 15_000 }); const novo = await ficha(a.p, 'Haibara'); await expect(a.p.locator('#salvo')).toContainText('conta cheia', { timeout: 15_000 });
  await a.p.goto('/conta'); await expect(a.p.locator('#espaco')).toContainText('só neste aparelho', { timeout: 15_000 }); await a.p.goto('/feiticeiro/' + novo); await expect(a.p.locator('.fh')).toBeVisible();
});

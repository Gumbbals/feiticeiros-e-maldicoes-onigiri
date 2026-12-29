/* Vigia do site no ar: sem conta, então nada é gravado fora deste navegador de teste. */
import { test, expect } from '@playwright/test';
test('o site no ar abre, faz uma ficha rápida e tem as artes', async ({ page, request }) => {
  const erros: string[] = []; page.on('pageerror', e => erros.push(e.message));
  for (const [u, tipo] of [['/data/livro.json', /json/], ['/sw.js', /javascript/], ['/img2/hero.webp', /image/], ['/__/firebase/init.json', /json/]] as const) { const r = await request.get(u); expect(r.ok(), u).toBe(true); expect(r.headers()['content-type'], u).toMatch(tipo); }
  await page.goto('/feiticeiros'); await page.getByRole('button', { name: 'Ficha rápida' }).first().click(); await page.locator('[data-a=rapidaV][data-id=lutador]').click(); await page.waitForURL('**/fim'); await page.locator('[data-b=nome]').fill('Vigia'); await page.getByText('Abrir a ficha').click(); await expect(page.locator('.fh')).toContainText('Defesa'); expect(erros).toEqual([]);
});

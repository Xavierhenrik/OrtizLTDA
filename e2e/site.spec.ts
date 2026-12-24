import { expect, test } from '@playwright/test';

test.beforeEach(() => fetch('http://127.0.0.1:54321/__test/reset'));

test('visitante abre um projeto e percorre as fotos', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Ver Projetos' }).click();
  await page.getByRole('link', { name: /Casa de exemplo/ }).click();
  await expect(page).toHaveURL(/\/projetos\/10000000-/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Casa de exemplo');

  await expect(page.getByRole('img', { name: 'Casa de exemplo, foto 1 de 3' })).toBeVisible();
  await page.getByRole('button', { name: 'Próxima foto' }).click();
  await expect(page.getByText('Foto 2 de 3')).toBeVisible();

  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('img', { name: 'Casa de exemplo, foto 3 de 3' })).toBeVisible();
});

test('a próxima foto já está baixada antes do clique', async ({ page }) => {
  await page.goto('/projetos/10000000-0000-4000-8000-000000000002');
  const next = page.locator('.galeria-foto[src*="foto-2"]');
  await expect.poll(() => next.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test('projetos e fotos chegam no HTML, sem depender de JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/projetos');
  await expect(page.getByRole('heading', { name: 'Casa de exemplo' })).toBeVisible();
  await expect(page.locator('.projeto-card__img').first()).toBeVisible();
  await context.close();
});

test('descrição aparece inteira no celular', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/projetos/10000000-0000-4000-8000-000000000002');
  const description = page.locator('.projeto-detalhe-descricao');
  await expect(description).toBeVisible();
  expect(await description.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
});

test('endereço inexistente mostra a página 404 do site', async ({ page }) => {
  for (const path of ['/projetos/nao-existe', '/projetos/99999999-0000-4000-8000-000000000000', '/nada']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
  }
});

test('sitemap lista os projetos', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  expect(xml).toContain('/projetos/10000000-0000-4000-8000-000000000001');
  expect(await (await request.get('/robots.txt')).text()).toContain('sitemap.xml');
});

test('voltar do projeto devolve a lista na mesma posição', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 500 });
  await page.goto('/projetos');
  await page.getByRole('link', { name: /Galpão de exemplo/ }).scrollIntoViewIfNeeded();
  const position = await page.evaluate(() => window.scrollY);
  expect(position).toBeGreaterThan(0);

  await page.getByRole('link', { name: /Galpão de exemplo/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Galpão de exemplo');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(position);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(position - 2);
});

test('preferência de acessibilidade continua valendo na visita seguinte', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir opções de acessibilidade' }).click();
  await page.getByRole('button', { name: 'Alto contraste' }).click();
  await page.getByRole('button', { name: 'Aumentar fonte' }).click();

  await page.goto('/projetos');
  const root = page.locator('html');
  await expect(root).toHaveClass(/high-contrast/);
  await expect(root).toHaveAttribute('style', /--a11y-font-scale: 1\.0625/);
});

test('página do projeto leva a marca e a foto para o link compartilhado', async ({ page }) => {
  await page.goto('/projetos/10000000-0000-4000-8000-000000000002');
  await expect(page).toHaveTitle('Casa de exemplo | Ortiz Ltda');
  const meta = (property: string) => page.locator(`meta[property="og:${property}"]`);
  await expect(meta('site_name')).toHaveAttribute('content', 'Ortiz Ltda');
  await expect(meta('title')).toHaveAttribute('content', 'Casa de exemplo | Ortiz Ltda');
  await expect(meta('image')).toHaveAttribute('content', /foto-1\.png/);
});

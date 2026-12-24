import { expect, test } from '@playwright/test';

test.beforeEach(() => fetch('http://127.0.0.1:54321/__test/reset'));

test('visitante abre um projeto e percorre as fotos', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Ver Projetos' }).click();
  await page.getByRole('button', { name: 'Ver detalhes do projeto: Casa de exemplo' }).click();

  const photo = page.getByRole('img', { name: /Casa de exemplo/ });
  await expect(photo).toHaveAttribute('src', /foto-1/);
  await page.getByRole('button', { name: 'Próxima imagem' }).click();
  await expect(photo).toHaveAttribute('src', /foto-2/);
});

test('descrição aparece inteira no celular', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/projetos');
  await page.getByRole('button', { name: 'Ver detalhes do projeto: Casa de exemplo' }).click();

  const column = page.locator('.projetos-modal-col--info');
  await expect(column).toBeVisible();
  expect(await column.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);

  await page.locator('.projetos-modal-inner').evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(page.getByRole('button', { name: 'Fechar detalhes do projeto' })).toBeInViewport();
});

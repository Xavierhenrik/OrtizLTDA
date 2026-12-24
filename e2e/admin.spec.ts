import { expect, test, type Page } from '@playwright/test';

const SUPABASE = 'http://127.0.0.1:54321';
const PHOTO = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);
const photo = (name: string) => ({ name, mimeType: 'image/png', buffer: PHOTO });

type State = { projects: { id: string; title: string; image_urls: string[] }[]; files: string[] };
const control = async (action: string) =>
  (await fetch(`${SUPABASE}/__test/${action}`)).json() as Promise<State>;

async function login(page: Page, email = 'admin@example.test', password = 'senha-de-teste') {
  await page.goto('/');
  await page.getByRole('button', { name: 'Admin' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

const card = (page: Page, title: string) => page.locator('.project-card-admin').filter({ hasText: title });
const form = (page: Page) => page.getByRole('dialog');

test.beforeEach(() => control('reset'));

test('painel exige login de administrador', async ({ page }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL('/');

  await login(page, 'admin@example.test', 'errada');
  await expect(page.getByText('Email ou senha inválidos')).toBeVisible();

  await login(page, 'comum@example.test');
  await expect(page.getByText('Acesso negado')).toBeVisible();
});

test('cria, edita e exclui um projeto com as imagens', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Novo projeto' }).click();
  await form(page).getByLabel('Título').fill('Deck novo');
  await form(page).getByLabel('Descrição').fill('Deck em madeira.');
  await page.locator('#images').setInputFiles([photo('a.png'), photo('b.png')]);
  await form(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(form(page).getByText('2/2')).toBeVisible();
  await form(page).getByRole('button', { name: 'Fechar' }).click();

  await card(page, 'Deck novo').getByRole('button', { name: 'Editar' }).click();
  await form(page).getByRole('button', { name: 'Remover imagem' }).first().click();
  await form(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(form(page).getByText('1/1')).toBeVisible();
  await expect(form(page).getByRole('button', { name: 'Salvar' })).toBeEnabled();
  await form(page).getByRole('button', { name: 'Fechar' }).click();

  const created = (await control('state')).projects.find((project) => project.title === 'Deck novo')!;
  expect(created.image_urls).toHaveLength(1);
  const folder = `projects/${created.id}/`;
  const files = (await control('state')).files.filter((file) => file.startsWith(folder));
  expect(files).toEqual([expect.stringMatching(/\.webp$/)]);

  // As páginas públicas são estáticas: precisam refletir a escrita sem novo deploy.
  const publicPage = await page.context().newPage();
  await publicPage.goto('/projetos');
  await expect(publicPage.getByRole('heading', { name: 'Deck novo' })).toBeVisible();
  expect((await publicPage.goto(`/projetos/${created.id}`))?.status()).toBe(200);

  await card(page, 'Deck novo').getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(card(page, 'Deck novo')).toHaveCount(0);
  expect((await control('state')).files.filter((file) => file.startsWith(folder))).toEqual([]);
  expect((await publicPage.goto(`/projetos/${created.id}`))?.status()).toBe(404);
});

test('falha no envio não duplica o projeto ao salvar de novo', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Novo projeto' }).click();
  await form(page).getByLabel('Título').fill('Galpão novo');
  await form(page).getByLabel('Descrição').fill('Galpão.');
  await page.locator('#images').setInputFiles(photo('a.png'));

  await control('fail-uploads?times=1');
  await form(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(form(page).getByRole('alert')).toBeVisible();
  await form(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(form(page).getByText('1/1')).toBeVisible();

  const { projects } = await control('state');
  expect(projects.filter((project) => project.title === 'Galpão novo')).toHaveLength(1);
});

test('Esc durante o envio não fecha o formulário', async ({ page }) => {
  await login(page);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/api/projects/*/images', async (route) => {
    await held;
    await route.continue();
  });

  await card(page, 'Casa de exemplo').getByRole('button', { name: 'Editar' }).click();
  await page.locator('#images').setInputFiles(photo('nova.png'));
  await form(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(form(page).getByText('Salvando')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(form(page)).toBeVisible();

  release();
  await expect(form(page).getByText('4/4')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(form(page)).toBeHidden();
});

test('API recusa imagens que não são do projeto', async ({ page }) => {
  await login(page);
  await expect(page).toHaveURL('/admin');
  const [warehouse, house] = (await control('state')).projects;
  const response = await page.request.put(`/api/projects/${house.id}`, {
    multipart: {
      title: 'Casa',
      description: 'Casa',
      category: 'residencial',
      keepImageUrls: JSON.stringify(warehouse.image_urls),
    },
  });
  expect(response.status()).toBe(409);
  expect((await control('state')).projects.find(({ id }) => id === house.id)!.image_urls).toHaveLength(3);
});

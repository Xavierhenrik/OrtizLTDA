import { afterEach, expect, it, vi } from 'vitest';
import { PartialUploadError, UncertainResultError, createProject, uploadImages } from './api-client';
import type { Project } from './project';

const project: Project = {
  id: '1',
  title: 'Casa',
  description: 'Casa',
  category: 'residencial',
  imageUrls: [],
  updatedAt: 'v1',
};
const files = Array.from({ length: 9 }, (_, i) => new File(['x'], `${i}.jpg`));
const afterFirstBatch = {
  ...project,
  imageUrls: files.slice(0, 8).map((file) => file.name),
  updatedAt: 'v2',
};

afterEach(() => vi.unstubAllGlobals());

it('quando um lote falha, devolve quantas subiram e o estado real do projeto', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json(afterFirstBatch))
    .mockResolvedValueOnce(new Response('Request Entity Too Large', { status: 413 }));
  vi.stubGlobal('fetch', fetch);
  const onProgress = vi.fn();

  const error = await uploadImages(project, files, onProgress).catch((cause: unknown) => cause);

  expect(error).toBeInstanceOf(PartialUploadError);
  expect(error).toMatchObject({ uploadedCount: 8, project: afterFirstBatch });
  expect((error as Error).message).toContain('413');
  expect(onProgress.mock.calls).toEqual([[{ completed: 8, total: 9 }]]);
});

it.each([
  ['queda antes da resposta', () => Promise.reject(new TypeError('Failed to fetch'))],
  ['queda no meio do corpo', async () => new Response('{"id":"1","ti', { status: 201 })],
  ['erro 500 da própria rota', async () => Response.json({ message: 'Erro inesperado.' }, { status: 500 })],
])('criar com %s é resultado incerto, para não duplicar o projeto', async (_, respond) => {
  vi.stubGlobal('fetch', respond);
  const input = { title: 'Casa', description: 'Casa', category: 'residencial' as const };
  await expect(createProject(input)).rejects.toBeInstanceOf(UncertainResultError);
});

it('recusa da API continua com a mensagem dela', async () => {
  vi.stubGlobal('fetch', async () =>
    Response.json({ message: 'Título: preencha o campo.' }, { status: 400 })
  );
  const input = { title: '', description: 'Casa', category: 'residencial' as const };
  await expect(createProject(input)).rejects.toThrow('Título: preencha o campo.');
});

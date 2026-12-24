import { afterEach, expect, it, vi } from 'vitest';
import { PartialUploadError, uploadImages } from './api-client';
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

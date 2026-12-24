import { afterEach, describe, expect, it, vi } from 'vitest';
import { BatchUploadError, batchFiles, findOversizedFiles, uploadImagesInBatches } from './client-upload';

const fileOf = (name: string, bytes: number) => new File([new Uint8Array(bytes)], name);

describe('batchFiles', () => {
  it('fecha o lote ao atingir a quantidade máxima', () => {
    const files = Array.from({ length: 5 }, (_, i) => fileOf(`${i}.jpg`, 1));
    expect(batchFiles(files, 2, 100).map((batch) => batch.length)).toEqual([2, 2, 1]);
  });

  it('fecha o lote antes de passar do total de bytes e preserva a ordem', () => {
    const files = [fileOf('a', 60), fileOf('b', 40), fileOf('c', 1)];
    const names = batchFiles(files, 8, 100).map((batch) => batch.map((file) => file.name));
    expect(names).toEqual([['a', 'b'], ['c']]);
  });

  it('não cria lote vazio', () => {
    expect(batchFiles([fileOf('grande', 200)], 8, 100)).toHaveLength(1);
    expect(batchFiles([])).toEqual([]);
  });
});

it('findOversizedFiles aceita arquivo exatamente no limite', () => {
  const files = [fileOf('ok', 100), fileOf('grande', 101)];
  expect(findOversizedFiles(files, 100).map((file) => file.name)).toEqual(['grande']);
});

describe('uploadImagesInBatches', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('informa quantas imagens subiram quando um lote posterior falha', async () => {
    const files = Array.from({ length: 9 }, (_, i) => fileOf(`${i}.jpg`, 1));
    const uploaded = files.slice(0, 8).map((file) => `https://cdn/${file.name}`);
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ imageUrls: uploaded, uploadedUrls: uploaded }))
        .mockResolvedValueOnce(new Response(null, { status: 413 }))
    );

    const error = await uploadImagesInBatches('p1', files).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(BatchUploadError);
    expect(error).toMatchObject({ uploadedCount: 8, imageUrls: uploaded });
  });
});

import { describe, expect, it } from 'vitest';
import { batchFiles } from './batch-files';

const fileOf = (name: string, bytes: number) => new File([new Uint8Array(bytes)], name);

describe('batchFiles', () => {
  it('fecha o lote ao atingir a quantidade máxima', () => {
    const files = Array.from({ length: 5 }, (_, i) => fileOf(`${i}.jpg`, 1));
    expect(batchFiles(files, 2, 100).map((batch) => batch.length)).toEqual([2, 2, 1]);
  });

  it('fecha o lote antes de passar do limite de bytes, mantendo a ordem', () => {
    const files = [fileOf('a', 60), fileOf('b', 60), fileOf('c', 40)];
    const names = batchFiles(files, 8, 100).map((batch) => batch.map((file) => file.name));
    expect(names).toEqual([['a'], ['b', 'c']]);
  });

  it('não cria lote vazio', () => {
    expect(batchFiles([fileOf('grande', 200)], 8, 100)).toHaveLength(1);
    expect(batchFiles([])).toEqual([]);
  });
});

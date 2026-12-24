import { describe, expect, it } from 'vitest';
import { formatImportStats, groupFilesByFolder, processIncomingImageFiles } from './image-files';

function fileOf(path: string, type = 'image/jpeg') {
  const file = new File(['x'], path.split('/').pop()!, { type });
  Object.defineProperty(file, 'webkitRelativePath', { value: path.includes('/') ? path : '' });
  return file;
}

describe('processIncomingImageFiles', () => {
  it('ignora arquivos de sistema e o que não é imagem', () => {
    const { files, stats } = processIncomingImageFiles([
      fileOf('foto.jpg'),
      fileOf('.DS_Store', ''),
      fileOf('contrato.pdf', 'application/pdf'),
    ]);
    expect(files.map((file) => file.name)).toEqual(['foto.jpg']);
    expect(stats).toMatchObject({ total: 3, accepted: 1, ignored: 2, duplicates: 0 });
  });

  it('reconhece a extensão quando o sistema não informa o tipo', () => {
    expect(processIncomingImageFiles([fileOf('FOTO.JPG', '')]).stats.accepted).toBe(1);
  });

  it('ordena pela sequência numérica, não pela alfabética', () => {
    const { files } = processIncomingImageFiles([fileOf('foto10.jpg'), fileOf('foto2.jpg')]);
    expect(files.map((file) => file.name)).toEqual(['foto2.jpg', 'foto10.jpg']);
  });

  it('descarta repetidos e conta as pastas de origem', () => {
    const { stats } = processIncomingImageFiles([
      fileOf('obra/a.jpg'),
      fileOf('obra/a.jpg'),
      fileOf('casa/a.jpg'),
    ]);
    expect(stats).toMatchObject({ accepted: 2, duplicates: 1, folderCount: 2 });
  });
});

it('groupFilesByFolder usa a pasta de topo e agrupa soltos na raiz', () => {
  const groups = groupFilesByFolder([fileOf('obra/dia1/a.jpg'), fileOf('b.jpg')]);
  expect([...groups.keys()]).toEqual(['obra', '']);
});

it('formatImportStats distingue pasta repetida de pasta sem imagens', () => {
  const none = { total: 2, accepted: 0, ignored: 0, duplicates: 0, folderCount: 0 };
  expect(formatImportStats({ ...none, duplicates: 2 })).toBe('Nenhuma imagem nova (2 duplicados)');
  expect(formatImportStats({ ...none, ignored: 2 })).toBe('Nenhuma imagem válida encontrada (2 ignorados)');
});

import { expect, it } from 'vitest';
import { pathFromPublicUrl, sanitizeFilename } from './image-storage';
import { toProject } from './project';

const row = {
  id: '1',
  title: 'Casa',
  description: 'Casa',
  category: 'residencial',
  image_urls: ['a.jpg', 7, null],
  created_at: '2026-01-01T00:00:00.123456+00:00',
  updated_at: '2026-01-01T00:00:00.123456+00:00',
};

it('toProject ignora entradas inválidas do jsonb e preserva a versão exata', () => {
  expect(toProject(row)).toMatchObject({ imageUrls: ['a.jpg'], updatedAt: row.updated_at });
  expect(toProject({ ...row, image_urls: null }).imageUrls).toEqual([]);
});

it('pathFromPublicUrl só reconhece arquivos do bucket do projeto', () => {
  const base = 'https://x.supabase.co/storage/v1/object/public';
  expect(pathFromPublicUrl(`${base}/project-images/projects/1/a.jpg`)).toBe('projects/1/a.jpg');
  expect(pathFromPublicUrl(`${base}/outro-bucket/a.jpg`)).toBeNull();
});

it('sanitizeFilename não deixa o nome escapar da pasta do projeto', () => {
  expect(sanitizeFilename('../../obra ção.jpg')).toBe('.._.._obra___o.jpg');
});

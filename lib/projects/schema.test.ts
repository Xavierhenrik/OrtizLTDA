import { describe, expect, it } from 'vitest';
import { createProjectSchema, updateProjectSchema } from './schema';

const valid = { title: ' Casa ', description: 'Casa de madeira', category: 'residencial' };

describe('createProjectSchema', () => {
  it('remove espaços das pontas e descarta campos que o cliente não pode definir', () => {
    expect(createProjectSchema.parse({ ...valid, id: 'x', created_at: 'x' })).toEqual({
      ...valid,
      title: 'Casa',
    });
  });

  it.each([
    ['título só com espaços', { title: '   ' }],
    ['título longo demais', { title: 'a'.repeat(161) }],
    ['descrição ausente', { description: undefined }],
    ['categoria desconhecida', { category: 'piscinas' }],
  ])('recusa %s', (_, change) => {
    expect(createProjectSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });
});

it('updateProjectSchema exige a versão lida pelo formulário', () => {
  expect(updateProjectSchema.safeParse({ ...valid, imageUrls: [] }).success).toBe(false);
});

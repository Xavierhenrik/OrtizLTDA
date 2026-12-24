import { createClient } from '@supabase/supabase-js';
import { expect, it } from 'vitest';
import { addProjectImages, updateProject } from './service';

const URL_BASE = 'https://exemplo.supabase.co';
const ID = '10000000-0000-4000-8000-000000000001';
const row = {
  id: ID,
  title: 'Casa',
  description: 'Casa',
  category: 'residencial',
  image_urls: [],
  created_at: 'v1',
  updated_at: '2026-01-01T00:00:00.123456+00:00',
};

/** supabase-js real sobre um fetch falso: registra as chamadas e deixa cada teste decidir o PATCH. */
function setup(patch: () => Response) {
  const calls: { method: string; url: URL }[] = [];
  const supabase = createClient(URL_BASE, 'chave-falsa', {
    auth: { persistSession: false },
    global: {
      fetch: async (input, init) => {
        const method = init?.method ?? 'GET';
        calls.push({ method, url: new URL(String(input)) });
        if (method === 'PATCH') return patch();
        return Response.json(method === 'GET' ? [row] : {});
      },
    },
  });
  return { supabase, calls };
}

const photo = () => [new File(['x'], 'a.webp', { type: 'image/webp' })];
const removed = (calls: { method: string }[]) => calls.some(({ method }) => method === 'DELETE');

it('conflito de versão desfaz o envio das fotos', async () => {
  const { supabase, calls } = setup(() => Response.json([]));
  await expect(addProjectImages(supabase, ID, photo())).rejects.toMatchObject({ status: 409 });
  expect(removed(calls)).toBe(true);
});

it('resposta perdida não apaga as fotos, porque o banco pode ter gravado', async () => {
  const { supabase, calls } = setup(() => new Response('gateway timeout', { status: 504 }));
  await expect(addProjectImages(supabase, ID, photo())).rejects.toBeDefined();
  expect(removed(calls)).toBe(false);
});

it('o UPDATE só alcança a versão que o formulário carregou', async () => {
  const { supabase, calls } = setup(() => Response.json([row]));
  const { title, description } = row;
  const input = {
    title,
    description,
    category: 'residencial' as const,
    imageUrls: [],
    updatedAt: row.updated_at,
  };
  await updateProject(supabase, ID, input);
  const update = calls.find(({ method }) => method === 'PATCH');
  expect(update?.url.searchParams.get('updated_at')).toBe(`eq.${row.updated_at}`);
});

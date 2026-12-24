/**
 * Roda as migrations reais num Postgres embutido (PGlite) e testa as permissões com os papéis da API.
 * O preâmbulo recria só o que o Supabase entrega pronto: papéis, auth.uid(), storage e grants padrão.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

const MIGRATIONS_DIR = 'supabase/migrations';
const ADMIN = '00000000-0000-4000-8000-000000000001';
const COMMON = '00000000-0000-4000-8000-000000000002';

const SUPABASE_PREAMBLE = `
  create role anon; create role authenticated;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create table storage.buckets (
    id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated;
  grant all on storage.objects to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
`;

let db: PGlite;

/** Executa como a API do Supabase faria: papel do banco mais o id do usuário no token. */
function as(role: 'anon' | 'authenticated', userId: string, sql: string) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId]);
    await tx.exec(`set local role ${role}`);
    return tx.query<Record<string, unknown>>(sql);
  });
}

const INSERT_PROJECT = `insert into public.projects (title, description, category)
  values ('Casa', 'Casa de madeira', 'residencial') returning id`;
const INSERT_OBJECT = `insert into storage.objects (bucket_id, name) values ('project-images', 'projects/x/a.jpg')`;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_PREAMBLE);
  for (const file of readdirSync(MIGRATIONS_DIR).sort()) {
    await db.exec(readFileSync(`${MIGRATIONS_DIR}/${file}`, 'utf8'));
  }
  await db.exec(`
    insert into auth.users values ('${ADMIN}'), ('${COMMON}');
    update public.profiles set is_admin = true where id = '${ADMIN}';
  `);
}, 60_000);

describe('profiles', () => {
  it('nasce sem privilégio de admin', async () => {
    const { rows } = await as('authenticated', COMMON, 'select id, is_admin from public.profiles');
    expect(rows).toEqual([{ id: COMMON, is_admin: false }]);
  });

  it.each([
    ['alterar o próprio perfil', `update public.profiles set is_admin = true where id = '${COMMON}'`],
    ['recriar o perfil', `insert into public.profiles values ('${COMMON}', true)`],
    ['apagar o perfil', `delete from public.profiles where id = '${COMMON}'`],
  ])('impede o usuário de %s', async (_, sql) => {
    await expect(as('authenticated', COMMON, sql)).rejects.toThrow(/permission denied/);
  });
});

describe('projects', () => {
  it('admin escreve e visitante lê', async () => {
    await as('authenticated', ADMIN, INSERT_PROJECT);
    const { rows } = await as('anon', '', 'select title from public.projects');
    expect(rows).toEqual([{ title: 'Casa' }]);
  });

  it('visitante não escreve', async () => {
    await expect(as('anon', '', INSERT_PROJECT)).rejects.toThrow();
  });

  it('usuário comum não cria, altera nem exclui', async () => {
    await expect(as('authenticated', COMMON, INSERT_PROJECT)).rejects.toThrow(/row-level security/);
    // UPDATE e DELETE barrados por RLS não dão erro: simplesmente não encontram linhas.
    const updated = await as('authenticated', COMMON, `update public.projects set title = 'x' returning id`);
    const deleted = await as('authenticated', COMMON, 'delete from public.projects returning id');
    expect([updated.rows, deleted.rows]).toEqual([[], []]);
  });
});

describe('storage', () => {
  it('só admin envia arquivo', async () => {
    await expect(as('authenticated', COMMON, INSERT_OBJECT)).rejects.toThrow(/row-level security/);
    await expect(as('anon', '', INSERT_OBJECT)).rejects.toThrow();
    await expect(as('authenticated', ADMIN, INSERT_OBJECT)).resolves.toBeDefined();
  });
});

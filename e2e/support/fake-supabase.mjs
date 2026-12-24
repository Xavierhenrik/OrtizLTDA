/**
 * Supabase em memória: só os endpoints que o app usa (Auth, PostgREST e Storage).
 *
 * Serve para o e2e e para `npm run dev:fake`, sem conta, Docker ou segredo.
 * NÃO reproduz RLS: a regra de quem pode escrever é testada contra Postgres real em supabase/tests.
 */
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';

const PORT = Number(process.env.FAKE_SUPABASE_PORT ?? 54321);
const BUCKET_PATH = '/storage/v1/object';
const PUBLIC_PATH = `${BUCKET_PATH}/public/project-images/`;

export const ADMIN = { id: '00000000-0000-4000-8000-000000000001', email: 'admin@example.test' };
const COMMON = { id: '00000000-0000-4000-8000-000000000002', email: 'comum@example.test' };
const TEST_PASSWORD = 'senha-de-teste';

// PNG 8x8 válido: o otimizador do Next precisa conseguir decodificar.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR42mPY0eCBFTEMLQkAnvNgAQMJdcwAAAAASUVORK5CYII=',
  'base64'
);

let db;

function seed() {
  const origin = `http://127.0.0.1:${PORT}`;
  const files = new Map();
  const project = (n, title, description, category, photos) => {
    const id = `10000000-0000-4000-8000-00000000000${n}`;
    const image_urls = Array.from({ length: photos }, (_, i) => {
      const path = `projects/${id}/foto-${i + 1}.png`;
      files.set(path, { body: PIXEL, type: 'image/png' });
      return `${origin}${PUBLIC_PATH}${path}`;
    });
    const at = `2026-01-0${n}T12:00:00.123456+00:00`;
    return { id, title, description, category, image_urls, created_at: at, updated_at: at };
  };
  db = {
    files,
    failUploads: 0,
    profiles: [
      { id: ADMIN.id, is_admin: true },
      { id: COMMON.id, is_admin: false },
    ],
    projects: [
      project(1, 'Galpão de exemplo', 'Estrutura em madeira tratada.', 'comercial', 2),
      project(
        2,
        'Casa de exemplo',
        `Casa construída em madeira. ${'Detalhe da obra. '.repeat(20)}`,
        'residencial',
        3
      ),
    ],
  };
}

function send(res, status, body, headers = {}) {
  const isBuffer = Buffer.isBuffer(body);
  res.writeHead(status, {
    'content-type': 'application/json',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': '*',
    ...headers,
  });
  res.end(body === undefined ? undefined : isBuffer ? body : JSON.stringify(body));
}

const base64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

function createSession(user) {
  const expires_at = Math.floor(Date.now() / 1000) + 3600;
  const claims = { sub: user.id, email: user.email, role: 'authenticated', exp: expires_at };
  return {
    access_token: `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url(claims)}.assinatura`,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at,
    refresh_token: randomUUID(),
    user: toUser(user),
  };
}

const toUser = ({ id, email }) => ({
  id,
  email,
  aud: 'authenticated',
  role: 'authenticated',
  app_metadata: {},
  user_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
});

function userFromRequest(req) {
  try {
    const payload = req.headers.authorization.split('.')[1];
    const { sub } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return [ADMIN, COMMON].find((user) => user.id === sub);
  } catch {
    return undefined;
  }
}

function handleAuth(req, res, url, body) {
  if (url.pathname.endsWith('/token')) {
    const { email, password } = JSON.parse(body.toString() || '{}');
    const user = [ADMIN, COMMON].find((u) => u.email === email);
    if (!user || password !== TEST_PASSWORD) {
      return send(res, 400, { code: 'invalid_credentials', message: 'Invalid login credentials' });
    }
    return send(res, 200, createSession(user));
  }
  if (url.pathname.endsWith('/user')) {
    const user = userFromRequest(req);
    return user ? send(res, 200, toUser(user)) : send(res, 401, { message: 'invalid JWT' });
  }
  return send(res, 204);
}

function handleRest(req, res, url, body) {
  const table = url.pathname.split('/').pop();
  const filters = [...url.searchParams].filter(([, value]) => value.startsWith('eq.'));
  const matches = (row) => filters.every(([column, value]) => String(row[column]) === value.slice(3));
  let rows = db[table].filter(matches);

  if (req.method === 'POST') {
    const now = new Date().toISOString();
    const row = { id: randomUUID(), image_urls: [], created_at: now, updated_at: now, ...JSON.parse(body) };
    db[table].push(row);
    rows = [row];
  } else if (req.method === 'PATCH') {
    rows.forEach((row) => Object.assign(row, JSON.parse(body)));
  } else if (req.method === 'DELETE') {
    db[table] = db[table].filter((row) => !rows.includes(row));
  } else if (url.searchParams.get('order')?.startsWith('created_at.desc')) {
    rows = [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  if (req.headers.accept?.includes('vnd.pgrst.object')) {
    return rows.length === 1
      ? send(res, 200, rows[0])
      : send(res, 406, {
          code: 'PGRST116',
          message: 'JSON object requested, multiple (or no) rows returned',
          details: `The result contains ${rows.length} rows`,
        });
  }
  return send(res, 200, rows);
}

function handleStorage(req, res, url, body) {
  const path = decodeURIComponent(url.pathname);

  if (path.startsWith(PUBLIC_PATH)) {
    const file = db.files.get(path.slice(PUBLIC_PATH.length));
    return file ? send(res, 200, file.body, { 'content-type': file.type }) : send(res, 404, {});
  }
  if (path === `${BUCKET_PATH}/list/project-images`) {
    const { prefix } = JSON.parse(body);
    const names = [...db.files.keys()].filter((key) => key.startsWith(`${prefix}/`));
    return send(
      res,
      200,
      names.map((key) => ({ name: key.slice(prefix.length + 1), id: key }))
    );
  }
  if (req.method === 'DELETE') {
    const { prefixes } = JSON.parse(body);
    prefixes.forEach((key) => db.files.delete(key));
    return send(
      res,
      200,
      prefixes.map((name) => ({ name }))
    );
  }
  if (db.failUploads > 0) {
    db.failUploads -= 1;
    return send(res, 500, { statusCode: '500', message: 'falha simulada' });
  }
  const key = path.slice(`${BUCKET_PATH}/project-images/`.length);
  db.files.set(key, { body, type: req.headers['content-type'] ?? 'application/octet-stream' });
  return send(res, 200, { Id: randomUUID(), Key: `project-images/${key}` });
}

/** Controle usado pelos testes: reiniciar os dados, simular falha e inspecionar o estado. */
function handleControl(res, url) {
  if (url.pathname === '/__test/reset') seed();
  if (url.pathname === '/__test/fail-uploads') db.failUploads = Number(url.searchParams.get('times') ?? 1);
  return send(res, 200, { projects: db.projects, files: [...db.files.keys()] });
}

seed();

createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (req.method === 'OPTIONS') return send(res, 204);
  if (url.pathname.startsWith('/__test/')) return handleControl(res, url);
  if (url.pathname.startsWith('/auth/v1/')) return handleAuth(req, res, url, body);
  if (url.pathname.startsWith('/rest/v1/')) return handleRest(req, res, url, body);
  if (url.pathname.startsWith('/storage/v1/')) return handleStorage(req, res, url, body);
  return send(res, 404, {});
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Supabase falso em http://127.0.0.1:${PORT} (login: ${ADMIN.email} / ${TEST_PASSWORD})`);
});

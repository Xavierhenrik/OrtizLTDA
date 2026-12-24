import { NextRequest } from 'next/server';
import { afterEach, expect, it, vi } from 'vitest';
import { createProxySupabase } from './proxy';

const COOKIE = 'sb-exemplo-auth-token';
const user = { id: '1', aud: 'authenticated', email: 'admin@example.test' };

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const sessionOf = (name: string, expiresIn: number) => {
  const expires_at = Math.floor(Date.now() / 1000) + expiresIn;
  return {
    access_token: `${encode({ alg: 'HS256' })}.${encode({ sub: user.id, exp: expires_at, name })}.assinatura`,
    refresh_token: name,
    token_type: 'bearer',
    expires_in: expiresIn,
    expires_at,
    user,
  };
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('token renovado chega à página seguinte e ao navegador', async () => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://exemplo.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'chave-falsa');
  vi.stubGlobal('fetch', async (input: string | URL | Request) =>
    String(input).includes('/token') ? Response.json(sessionOf('novo', 3600)) : Response.json(user)
  );
  const expired = `base64-${encode(sessionOf('antigo', -60))}`;
  const request = new NextRequest('https://site.test/admin', { headers: { cookie: `${COOKIE}=${expired}` } });

  const { supabase, getResponse } = createProxySupabase(request);
  await supabase.auth.getUser();

  const sent = getResponse().cookies.get(COOKIE);
  expect(sent?.value).toBeDefined();
  expect(sent?.value).not.toBe(expired);
  expect(sent?.httpOnly).toBe(true);
  expect(request.cookies.get(COOKIE)?.value).toBe(sent?.value);
  expect(getResponse().headers.get('x-middleware-request-cookie')).toContain(sent?.value);
});

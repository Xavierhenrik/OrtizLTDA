import type { CookieOptionsWithName } from '@supabase/ssr';

/**
 * Nenhum código do navegador precisa ler a sessão, então o cookie é httpOnly: um script de terceiro
 * injetado na página não consegue copiar o token.
 */
export const SESSION_COOKIE: CookieOptionsWithName = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.VERCEL === '1',
};

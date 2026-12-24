import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { supabaseEnv } from '@/lib/env';
import { SESSION_COOKIE } from '@/lib/supabase/cookies';

/** Cliente com a sessão de quem fez a requisição. Usar em rotas e páginas do painel. */
export async function createServerSupabase() {
  const cookieStore = await cookies();
  const { url, anonKey } = supabaseEnv();

  return createServerClient(url, anonKey, {
    cookieOptions: SESSION_COOKIE,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components não podem gravar cookies; quem renova a sessão é o proxy.ts.
        }
      },
    },
  });
}

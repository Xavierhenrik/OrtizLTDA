import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { supabaseEnv } from '@/lib/env';
import { SESSION_COOKIE } from '@/lib/supabase/cookies';

/**
 * Cliente para o proxy.ts. Quando o Supabase renova o token, o cookie novo precisa ir para os dois
 * lados: na requisição, para a página que vem a seguir, e na resposta, para o navegador.
 */
export function createProxySupabase(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, anonKey } = supabaseEnv();

  const supabase = createServerClient(url, anonKey, {
    cookieOptions: SESSION_COOKIE,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });

  // Função porque `response` é trocado durante a renovação.
  return { supabase, getResponse: () => response };
}

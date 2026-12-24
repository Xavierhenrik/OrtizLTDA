import { NextResponse, type NextRequest } from 'next/server';
import { getAdminUser } from '@/lib/auth-admin';
import { createProxySupabase } from '@/lib/supabase/proxy';

/** Só evita mostrar o painel a quem não entrou. A autorização de fato está nas rotas de API e na RLS. */
export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === '/admin/logout') return NextResponse.next();

  const { supabase, getResponse } = createProxySupabase(request);
  const { isAdmin } = await getAdminUser(supabase);
  if (isAdmin) return getResponse();

  const redirect = NextResponse.redirect(new URL('/', request.url));
  getResponse()
    .cookies.getAll()
    .forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = { matcher: ['/admin/:path*'] };

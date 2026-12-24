import { NextResponse, type NextRequest } from 'next/server';
import { getAdminUser } from '@/lib/auth-admin';
import { createMiddlewareSupabase } from '@/lib/supabase/middleware';

/** Só evita mostrar o painel a quem não entrou. A autorização de fato está nas rotas de API e na RLS. */
export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === '/admin/logout') return NextResponse.next();

  const { supabase, response } = createMiddlewareSupabase(request);
  const { isAdmin } = await getAdminUser(supabase);
  return isAdmin ? response : NextResponse.redirect(new URL('/', request.url));
}

export const config = { matcher: ['/admin/:path*'] };

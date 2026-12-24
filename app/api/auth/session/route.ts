import { NextResponse } from 'next/server';
import { getAdminUser } from '@/lib/auth-admin';
import { createServerSupabase } from '@/lib/supabase/server';

/** Diz ao botão "Admin" se deve abrir o painel ou o login. O cookie de sessão não é legível no navegador. */
export async function GET() {
  const { isAdmin } = await getAdminUser(await createServerSupabase());
  return NextResponse.json({ isAdmin }, { headers: { 'Cache-Control': 'no-store' } });
}

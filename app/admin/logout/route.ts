import { createServerSupabase } from '@/lib/supabase/server';

/** POST, e não GET: um link em outro site não pode encerrar a sessão do administrador. */
export async function POST() {
  await createServerSupabase().auth.signOut();
  // 303 faz o navegador seguir com GET. Caminho relativo: atrás de proxy, request.url traz o host interno.
  return new Response(null, { status: 303, headers: { Location: '/' } });
}

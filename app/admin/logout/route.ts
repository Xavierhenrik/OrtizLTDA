import { createServerSupabase } from '@/lib/supabase/server';

/** POST, e não GET: um link em outro site não pode encerrar a sessão do administrador. */
export async function POST() {
  const supabase = await createServerSupabase();
  // Escopo local apaga o cookie mesmo com o Supabase fora do ar. As sessões de outros aparelhos continuam.
  await supabase.auth.signOut({ scope: 'local' });
  // 303 faz o navegador seguir com GET. Caminho relativo: atrás de proxy, request.url traz o host interno.
  return new Response(null, { status: 303, headers: { Location: '/' } });
}

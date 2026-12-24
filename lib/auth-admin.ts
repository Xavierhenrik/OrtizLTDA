import { isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';

/** Em falha do Supabase nega o acesso, em vez de lançar, e deixa o motivo no log. */
export async function getAdminUser(supabase: SupabaseClient) {
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();
  if (userErr || !user) {
    if (isAuthRetryableFetchError(userErr)) console.error('Supabase Auth indisponível', userErr);
    return { user: null, isAdmin: false as const };
  }

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .maybeSingle();

  if (profileErr) console.error('Falha ao ler o perfil', profileErr);
  if (profileErr || !profile?.is_admin) {
    return { user, isAdmin: false as const };
  }

  return { user, isAdmin: true as const };
}

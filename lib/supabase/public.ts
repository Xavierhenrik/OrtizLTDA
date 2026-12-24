import { createClient } from '@supabase/supabase-js';

/**
 * Cliente anônimo para leitura pública no servidor. Não lê cookies, e é isso que permite
 * gerar as páginas de projeto estaticamente: `cookies()` tornaria a rota dinâmica.
 */
export function createPublicSupabase() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

import { supabaseEnv } from '@/lib/env';
import { createClient } from '@supabase/supabase-js';

/**
 * Cliente anônimo para leitura pública no servidor. Não lê cookies, e é isso que permite
 * gerar as páginas de projeto estaticamente: `cookies()` tornaria a rota dinâmica.
 */
export function createPublicSupabase() {
  const { url, anonKey } = supabaseEnv();
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

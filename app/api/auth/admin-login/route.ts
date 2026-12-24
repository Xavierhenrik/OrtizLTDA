import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminUser } from '@/lib/auth-admin';
import { AppError } from '@/lib/errors';
import { errorResponse, readJson } from '@/lib/http';
import { createServerSupabase } from '@/lib/supabase/server';

const credentialsSchema = z.object({ email: z.string().trim().min(1), password: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const credentials = credentialsSchema.safeParse(await readJson(request));
    // Mesma resposta para e-mail inexistente e senha errada: não revela quais contas existem.
    const invalid = new AppError(401, 'Email ou senha inválidos');
    if (!credentials.success) throw invalid;

    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.signInWithPassword(credentials.data);
    if (error?.status === 429) {
      throw new AppError(429, 'Muitas tentativas. Aguarde alguns minutos e tente de novo.');
    }
    // Sem status (falha de rede) ou 5xx o problema é nosso: não culpar a senha de quem digitou certo.
    if (error && (!error.status || error.status >= 500)) throw error;
    if (error) throw invalid;

    const { isAdmin } = await getAdminUser(supabase);
    if (!isAdmin) {
      await supabase.auth.signOut({ scope: 'local' });
      throw new AppError(403, 'Acesso negado');
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}

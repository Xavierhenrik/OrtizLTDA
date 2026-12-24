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
    if (error) throw invalid;

    const { isAdmin } = await getAdminUser(supabase);
    if (!isAdmin) {
      await supabase.auth.signOut();
      throw new AppError(403, 'Acesso negado');
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}

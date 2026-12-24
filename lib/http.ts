import type { SupabaseClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getAdminUser } from '@/lib/auth-admin';
import { AppError } from '@/lib/errors';
import { createServerSupabase } from '@/lib/supabase/server';

export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json({ message: error.message }, { status: error.status });
  }
  if (error instanceof ZodError) {
    const message = error.issues.map((issue) => issue.message).join(' ');
    return NextResponse.json({ message }, { status: 400 });
  }
  console.error(error);
  return NextResponse.json({ message: 'Erro inesperado. Tente novamente.' }, { status: 500 });
}

/** Corpo ausente ou malformado é erro de quem chamou, não do servidor. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError(400, 'Corpo da requisição inválido.');
  }
}

type RouteContext<Params> = { params: Promise<Params> };
type AdminHandler<Params> = (
  request: Request,
  context: { params: Params; supabase: SupabaseClient }
) => Promise<Response>;

/** Envolve uma rota de escrita: exige administrador e traduz erros em resposta HTTP. */
export function adminRoute<Params = Record<string, never>>(handler: AdminHandler<Params>) {
  return async (request: Request, { params }: RouteContext<Params>) => {
    try {
      const supabase = await createServerSupabase();
      const { user, isAdmin } = await getAdminUser(supabase);
      if (!user) throw new AppError(401, 'Sua sessão expirou. Entre de novo.');
      if (!isAdmin) throw new AppError(403, 'Acesso negado.');
      return await handler(request, { params: await params, supabase });
    } catch (error) {
      return errorResponse(error);
    }
  };
}

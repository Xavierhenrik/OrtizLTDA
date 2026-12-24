import { cache } from 'react';
import { PROJECT_COLUMNS, toProject, type ProjectRow } from '@/lib/projects/project';
import { projectIdSchema } from '@/lib/projects/schema';
import { createPublicSupabase } from '@/lib/supabase/public';

/**
 * Em falha, lança em vez de devolver lista vazia: assim o Next mantém no ar a última página boa,
 * e o visitante não vê "nenhum projeto" por causa de uma queda do banco.
 */
export async function listProjects(supabase = createPublicSupabase()) {
  const { data, error } = await supabase
    .from('projects')
    .select(PROJECT_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) throw new Error('Falha ao listar projetos', { cause: error });
  return (data as ProjectRow[]).map(toProject);
}

/** `cache` evita a segunda consulta: a página e o generateMetadata pedem o mesmo projeto. */
export const getProject = cache(async (id: string) => {
  // Id malformado vira erro de sintaxe no Postgres; para o visitante é só uma página que não existe.
  if (!projectIdSchema.safeParse(id).success) return null;
  const { data, error } = await createPublicSupabase()
    .from('projects')
    .select(PROJECT_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error('Falha ao carregar projeto', { cause: error });
  return data ? toProject(data as ProjectRow) : null;
});

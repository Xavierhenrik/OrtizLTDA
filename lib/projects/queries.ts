import { cache } from 'react';
import { projectToApi, type ProjectRow } from '@/lib/project-map';
import { createPublicSupabase } from '@/lib/supabase/public';

const PROJECT_COLUMNS = 'id, title, description, category, image_urls, created_at, updated_at';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * Em falha, lança em vez de devolver lista vazia: assim o Next mantém no ar a última página boa,
 * e o visitante não vê "nenhum projeto" por causa de uma queda do banco.
 */
export async function listProjects() {
  const { data, error } = await createPublicSupabase()
    .from('projects')
    .select(PROJECT_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) throw new Error('Falha ao listar projetos', { cause: error });
  return (data as ProjectRow[]).map(projectToApi);
}

/** `cache` evita a segunda consulta: a página e o generateMetadata pedem o mesmo projeto. */
export const getProject = cache(async (id: string) => {
  // Id malformado vira erro de sintaxe no Postgres; para o visitante é só uma página que não existe.
  if (!UUID.test(id)) return null;
  const { data, error } = await createPublicSupabase()
    .from('projects')
    .select(PROJECT_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error('Falha ao carregar projeto', { cause: error });
  return data ? projectToApi(data as ProjectRow) : null;
});

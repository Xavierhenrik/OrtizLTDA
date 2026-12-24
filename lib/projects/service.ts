/**
 * Regras de escrita de projetos. Não conhece HTTP nem React: recebe um cliente do Supabase já com a
 * sessão do administrador, e a RLS do banco continua valendo por baixo.
 *
 * Ordem adotada em toda escrita: primeiro o banco, depois apagar arquivos. Se algo falhar no meio,
 * sobra um arquivo sem uso, nunca um projeto apontando para uma foto que não existe.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '@/lib/errors';
import { removeAllProjectImages, removeImages, uploadImages } from '@/lib/projects/image-storage';
import { PROJECT_COLUMNS, toProject, type Project, type ProjectRow } from '@/lib/projects/project';
import type { CreateProjectInput, UpdateProjectInput } from '@/lib/projects/schema';

const STALE_MESSAGE = 'Este projeto foi alterado em outra aba. Feche, recarregue a página e tente de novo.';

async function loadProject(supabase: SupabaseClient, id: string): Promise<Project> {
  const { data, error } = await supabase.from('projects').select(PROJECT_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'Projeto não encontrado.');
  return toProject(data as ProjectRow);
}

/**
 * Concorrência otimista: só grava se o registro ainda estiver na versão lida.
 * Sem isso, duas abas abertas fariam a última a salvar apagar as fotos da primeira.
 */
async function updateIfUnchanged(
  supabase: SupabaseClient,
  id: string,
  version: string,
  values: Record<string, unknown>
): Promise<Project> {
  const { data, error } = await supabase
    .from('projects')
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('updated_at', version)
    .select(PROJECT_COLUMNS)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(409, STALE_MESSAGE);
  return toProject(data as ProjectRow);
}

export async function createProject(supabase: SupabaseClient, input: CreateProjectInput): Promise<Project> {
  const { data, error } = await supabase.from('projects').insert(input).select(PROJECT_COLUMNS).single();
  if (error) throw error;
  return toProject(data as ProjectRow);
}

export async function updateProject(
  supabase: SupabaseClient,
  id: string,
  { imageUrls, updatedAt, ...fields }: UpdateProjectInput
): Promise<Project> {
  const current = await loadProject(supabase, id);
  if (imageUrls.some((url) => !current.imageUrls.includes(url))) throw new AppError(409, STALE_MESSAGE);

  const saved = await updateIfUnchanged(supabase, id, updatedAt, { ...fields, image_urls: imageUrls });
  await removeImages(
    supabase,
    current.imageUrls.filter((url) => !imageUrls.includes(url))
  );
  return saved;
}

export async function addProjectImages(
  supabase: SupabaseClient,
  id: string,
  files: File[]
): Promise<Project> {
  if (files.length === 0) throw new AppError(400, 'Nenhuma imagem enviada.');
  const current = await loadProject(supabase, id);
  const uploaded = await uploadImages(supabase, id, files);
  try {
    return await updateIfUnchanged(supabase, id, current.updatedAt, {
      image_urls: [...current.imageUrls, ...uploaded],
    });
  } catch (error) {
    // Só o conflito garante que nada foi gravado. Numa queda de conexão o banco pode ter confirmado,
    // e apagar deixaria o projeto com fotos quebradas.
    if (error instanceof AppError) await removeImages(supabase, uploaded);
    throw error;
  }
}

/** Pode ser repetida: se a primeira tentativa caiu no meio, a segunda termina a limpeza. */
export async function deleteProject(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw error;
  await removeAllProjectImages(supabase, id);
}

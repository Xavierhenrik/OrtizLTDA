import type { SupabaseClient } from '@supabase/supabase-js';

const BUCKET = 'project-images';
const PUBLIC_PREFIX = `/storage/v1/object/public/${BUCKET}/`;
const LIST_PAGE = 100;
/** Mesmo prazo de minimumCacheTTL no next.config.mjs. */
const ONE_WEEK = '604800';

const projectFolder = (projectId: string) => `projects/${projectId}`;

export function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

/** Extrai o caminho no bucket a partir da URL pública; `null` se a URL não for deste bucket. */
export function pathFromPublicUrl(publicUrl: string): string | null {
  const start = publicUrl.indexOf(PUBLIC_PREFIX);
  return start === -1 ? null : publicUrl.slice(start + PUBLIC_PREFIX.length);
}

/** Envia tudo ou nada: se um arquivo falhar, os anteriores são removidos. */
export async function uploadImages(
  supabase: SupabaseClient,
  projectId: string,
  files: File[]
): Promise<string[]> {
  const bucket = supabase.storage.from(BUCKET);
  const urls: string[] = [];

  for (const [index, file] of files.entries()) {
    const path = `${projectFolder(projectId)}/${Date.now()}-${index}-${sanitizeFilename(file.name)}`;
    // O nome nunca é reutilizado, então o cache não serve foto trocada. O prazo limita outra coisa: por
    // quanto tempo o link direto de uma foto excluída ainda pode abrir.
    const { error } = await bucket.upload(path, await file.arrayBuffer(), {
      contentType: file.type || 'application/octet-stream',
      cacheControl: ONE_WEEK,
    });
    if (error) {
      await removeImages(supabase, urls);
      throw error;
    }
    urls.push(bucket.getPublicUrl(path).data.publicUrl);
  }

  return urls;
}

/** Falha de limpeza não desfaz a operação principal: fica no log com os caminhos. */
async function removePaths(supabase: SupabaseClient, paths: string[]): Promise<boolean> {
  if (paths.length === 0) return true;
  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) console.error('Falha ao remover arquivos do storage', paths, error);
  return !error;
}

export async function removeImages(supabase: SupabaseClient, urls: string[]): Promise<void> {
  await removePaths(
    supabase,
    urls.map(pathFromPublicUrl).filter((path) => path !== null)
  );
}

/** Apaga a pasta inteira do projeto, inclusive sobras de envios interrompidos. */
export async function removeAllProjectImages(supabase: SupabaseClient, projectId: string): Promise<void> {
  const folder = projectFolder(projectId);
  for (;;) {
    const { data, error } = await supabase.storage.from(BUCKET).list(folder, { limit: LIST_PAGE });
    if (error) {
      console.error('Falha ao listar arquivos do storage', folder, error);
      return;
    }
    // Sempre relê a primeira página, porque a anterior acabou de ser removida.
    const removed = await removePaths(
      supabase,
      data.map((file) => `${folder}/${file.name}`)
    );
    if (!removed || data.length < LIST_PAGE) return;
  }
}

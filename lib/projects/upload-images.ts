import type { SupabaseClient } from '@supabase/supabase-js';
import { sanitizeFilename } from '@/lib/project-map';
import { PROJECT_IMAGES_BUCKET, projectImagePathFromPublicUrl } from '@/lib/supabase-storage';

const STORAGE_LIST_PAGE = 100;

export async function uploadProjectImageFiles(
  supabase: SupabaseClient,
  projectId: string,
  files: File[]
): Promise<{ urls: string[]; error?: string }> {
  const urls: string[] = [];

  for (const [index, file] of files.entries()) {
    const buf = Buffer.from(await file.arrayBuffer());
    const name = `${Date.now()}-${index}-${sanitizeFilename(file.name)}`;
    const storagePath = `projects/${projectId}/${name}`;
    const { error: upErr } = await supabase.storage.from(PROJECT_IMAGES_BUCKET).upload(storagePath, buf, {
      contentType: file.type || 'application/octet-stream',
      // O nome inclui timestamp e nunca é reutilizado, então o arquivo pode ficar em cache por um ano.
      cacheControl: '31536000',
      upsert: false,
    });

    if (upErr) {
      console.error(upErr);
      // O cliente reenvia o lote inteiro: sem isto, os arquivos já enviados ficariam órfãos.
      await removeProjectImagesByUrl(supabase, urls);
      return { urls: [], error: 'Erro ao enviar imagens' };
    }

    const { data: pub } = supabase.storage.from(PROJECT_IMAGES_BUCKET).getPublicUrl(storagePath);
    urls.push(pub.publicUrl);
  }

  return { urls };
}

/** Falha de limpeza não invalida a operação principal: fica registrada no log com os caminhos. */
async function removePaths(supabase: SupabaseClient, paths: string[]): Promise<boolean> {
  if (paths.length === 0) return true;
  const { error } = await supabase.storage.from(PROJECT_IMAGES_BUCKET).remove(paths);
  if (error) console.error('Falha ao remover arquivos do storage', paths, error);
  return !error;
}

export async function removeProjectImagesByUrl(supabase: SupabaseClient, urls: string[]) {
  const paths = urls.map(projectImagePathFromPublicUrl).filter((p): p is string => Boolean(p));
  return removePaths(supabase, paths);
}

/** Remove tudo que existe na pasta do projeto, inclusive sobras de envios interrompidos. */
export async function removeAllProjectImages(supabase: SupabaseClient, projectId: string) {
  const folder = `projects/${projectId}`;
  for (;;) {
    const { data, error } = await supabase.storage
      .from(PROJECT_IMAGES_BUCKET)
      .list(folder, { limit: STORAGE_LIST_PAGE });
    if (error) {
      console.error('Falha ao listar arquivos do storage', folder, error);
      return false;
    }
    if (!data?.length) return true;
    // Sempre relê a primeira página, porque a anterior acabou de ser removida.
    const removed = await removePaths(
      supabase,
      data.map((file) => `${folder}/${file.name}`)
    );
    if (!removed) return false;
    if (data.length < STORAGE_LIST_PAGE) return true;
  }
}

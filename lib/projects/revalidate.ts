import { revalidatePath } from 'next/cache';

/** Toda escrita em projetos precisa chamar isto: as páginas públicas são estáticas. */
export function revalidateProjectPages(projectId: string) {
  revalidatePath('/projetos');
  revalidatePath(`/projetos/${projectId}`);
  revalidatePath('/sitemap.xml');
}

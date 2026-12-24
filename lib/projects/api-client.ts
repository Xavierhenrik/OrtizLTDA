/** Chamadas do painel à API. Roda no navegador. */
import { batchFiles } from '@/lib/projects/batch-files';
import type { Project } from '@/lib/projects/project';
import type { CreateProjectInput, UpdateProjectInput } from '@/lib/projects/schema';

export type UploadProgress = { completed: number; total: number };

/** Parte das imagens subiu. Leva o estado real do projeto para o formulário continuar de onde parou. */
export class PartialUploadError extends Error {
  constructor(
    message: string,
    public readonly uploadedCount: number,
    public readonly project: Project
  ) {
    super(message);
    this.name = 'PartialUploadError';
  }
}

async function request(url: string, init: RequestInit): Promise<Response> {
  const response = await fetch(url, init);
  if (response.ok) return response;
  // Um 413 da Vercel, por exemplo, não vem em JSON.
  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  throw new Error(body?.message ?? `Erro ${response.status}. Tente novamente.`);
}

const sendJson = async (url: string, method: string, body: unknown) => {
  const headers = { 'Content-Type': 'application/json' };
  const response = await request(url, { method, headers, body: JSON.stringify(body) });
  return (await response.json()) as Project;
};

export const createProject = (input: CreateProjectInput) => sendJson('/api/projects', 'POST', input);

export const updateProject = (id: string, input: UpdateProjectInput) =>
  sendJson(`/api/projects/${id}`, 'PUT', input);

export async function deleteProject(id: string): Promise<void> {
  await request(`/api/projects/${id}`, { method: 'DELETE' });
}

/** Envia em lotes, um depois do outro: cada lote acrescenta à lista que o anterior gravou. */
export async function uploadImages(
  project: Project,
  files: File[],
  onProgress: (progress: UploadProgress) => void
): Promise<Project> {
  let current = project;
  let completed = 0;

  for (const batch of batchFiles(files)) {
    const body = new FormData();
    batch.forEach((file) => body.append('images', file));
    try {
      const response = await request(`/api/projects/${project.id}/images`, { method: 'POST', body });
      current = (await response.json()) as Project;
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Falha de rede.';
      throw new PartialUploadError(reason, completed, current);
    }
    completed += batch.length;
    onProgress({ completed, total: files.length });
  }

  return current;
}

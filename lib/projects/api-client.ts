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

/** A resposta se perdeu: o servidor pode ou não ter gravado. Repetir às cegas duplicaria dados. */
export class UncertainResultError extends Error {
  constructor() {
    super(
      'A conexão caiu e não dá para saber se tudo foi gravado. Feche, confira o projeto na lista e abra de novo.'
    );
    this.name = 'UncertainResultError';
  }
}

class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const lost = () => {
  throw new UncertainResultError();
};

async function request(url: string, init: RequestInit): Promise<Response> {
  const response = await fetch(url, init).catch(lost);
  if (response.ok) return response;
  // Um 413 da Vercel, por exemplo, não vem em JSON.
  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  // 5xx sem o nosso formato vem da plataforma (tempo esgotado, por exemplo), não da rota.
  if (!body?.message && response.status >= 500) throw new UncertainResultError();
  throw new ApiError(body?.message ?? `Erro ${response.status}. Tente novamente.`, response.status);
}

/** A conexão também pode cair no meio do corpo, depois de o servidor já ter gravado. */
const readProject = (response: Response) => response.json().catch(lost) as Promise<Project>;

const sendJson = async (url: string, method: string, body: unknown) => {
  const headers = { 'Content-Type': 'application/json' };
  return readProject(await request(url, { method, headers, body: JSON.stringify(body) }));
};

/**
 * Criar é a única escrita sem versão para barrar a repetição. Por isso qualquer 5xx conta como
 * incerto: o banco pode ter gravado antes de a rota falhar.
 */
export async function createProject(input: CreateProjectInput): Promise<Project> {
  try {
    return await sendJson('/api/projects', 'POST', input);
  } catch (error) {
    if (error instanceof ApiError && error.status >= 500) throw new UncertainResultError();
    throw error;
  }
}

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
      current = await readProject(response);
    } catch (error) {
      if (error instanceof UncertainResultError) throw error;
      const reason = error instanceof Error ? error.message : 'Falha de rede.';
      throw new PartialUploadError(reason, completed, current);
    }
    completed += batch.length;
    onProgress({ completed, total: files.length });
  }

  return current;
}

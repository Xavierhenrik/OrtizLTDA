export const MAX_FILES_PER_BATCH = 8;

/**
 * A Vercel recusa corpos acima de 4,5 MB com 413, antes de o handler rodar.
 * A folga cobre os cabeçalhos do multipart.
 */
export const MAX_BATCH_BYTES = 4 * 1024 * 1024;

export type BatchUploadProgress = {
  completed: number;
  total: number;
  batchIndex: number;
  batchTotal: number;
};

export function findOversizedFiles(files: File[], maxBytes = MAX_BATCH_BYTES): File[] {
  return files.filter((file) => file.size > maxBytes);
}

/** Agrupa mantendo a ordem, sem passar da quantidade nem do total de bytes por lote. */
export function batchFiles(
  files: File[],
  maxFiles = MAX_FILES_PER_BATCH,
  maxBytes = MAX_BATCH_BYTES
): File[][] {
  const batches: File[][] = [];
  let current: File[] = [];
  let currentBytes = 0;

  for (const file of files) {
    const isFull = current.length >= maxFiles || currentBytes + file.size > maxBytes;
    if (current.length > 0 && isFull) {
      batches.push(current);
      current = [];
      currentBytes = 0;
    }
    current.push(file);
    currentBytes += file.size;
  }

  if (current.length > 0) batches.push(current);
  return batches;
}

type BatchUploadResponse = {
  imageUrls: string[];
  uploadedUrls: string[];
};

export class BatchUploadError extends Error {
  uploadedCount: number;
  imageUrls: string[];

  constructor(message: string, uploadedCount: number, imageUrls: string[]) {
    super(message);
    this.name = 'BatchUploadError';
    this.uploadedCount = uploadedCount;
    this.imageUrls = imageUrls;
  }
}

export async function uploadImagesInBatches(
  projectId: string,
  files: File[],
  onProgress?: (progress: BatchUploadProgress) => void
): Promise<BatchUploadResponse> {
  if (!files.length) {
    return { imageUrls: [], uploadedUrls: [] };
  }

  const batches = batchFiles(files);
  const uploadedUrls: string[] = [];
  let imageUrls: string[] = [];

  for (const [index, batch] of batches.entries()) {
    const formData = new FormData();
    for (const file of batch) {
      formData.append('images', file);
    }

    try {
      const response = await fetch(`/api/projects/${projectId}/images`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = (await response.json()) as BatchUploadResponse;
      imageUrls = data.imageUrls;
      uploadedUrls.push(...data.uploadedUrls);
    } catch {
      throw new BatchUploadError('Falha ao enviar lote de imagens', uploadedUrls.length, imageUrls);
    }

    onProgress?.({
      completed: uploadedUrls.length,
      total: files.length,
      batchIndex: index + 1,
      batchTotal: batches.length,
    });
  }

  return { imageUrls, uploadedUrls };
}

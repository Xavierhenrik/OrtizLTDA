const MAX_FILES = 8;

/**
 * A Vercel recusa corpos acima de 4,5 MB com 413, antes de a rota rodar.
 * A folga cobre os cabeçalhos do multipart.
 */
const MAX_BYTES = 4 * 1024 * 1024;

/** Agrupa mantendo a ordem, sem passar da quantidade nem do total de bytes por lote. */
export function batchFiles(files: File[], maxFiles = MAX_FILES, maxBytes = MAX_BYTES): File[][] {
  const batches: File[][] = [];
  let bytes = 0;

  for (const file of files) {
    const last = batches.at(-1);
    if (last && last.length < maxFiles && bytes + file.size <= maxBytes) {
      last.push(file);
      bytes += file.size;
    } else {
      batches.push([file]);
      bytes = file.size;
    }
  }

  return batches;
}

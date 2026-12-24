const MAX_SIDE = 2000;
const QUALITY = 0.82;

export class UnreadableImageError extends Error {
  constructor(public readonly fileName: string) {
    super(`Não foi possível ler ${fileName}`);
    this.name = 'UnreadableImageError';
  }
}

/** Reduz mantendo a proporção; nunca amplia. */
export function fitWithin(width: number, height: number, maxSide = MAX_SIDE) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));

/**
 * Redimensiona e recomprime no navegador, antes do envio.
 *
 * Redesenhar no canvas também descarta os metadados do arquivo, entre eles a localização GPS
 * que o celular grava na foto da obra.
 */
export async function compressImage(file: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UnreadableImageError(file.name);
  }

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d')!;
  try {
    Object.assign(canvas, fitWithin(bitmap.width, bitmap.height));
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  } finally {
    bitmap.close();
  }

  // Navegador sem encoder WebP devolve PNG em silêncio, que ficaria maior que o original.
  let blob = await toBlob(canvas, 'image/webp');
  if (blob?.type !== 'image/webp') {
    // JPEG não tem transparência: sem um fundo branco por baixo, ela viraria preto.
    context.globalCompositeOperation = 'destination-over';
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    blob = await toBlob(canvas, 'image/jpeg');
  }
  if (!blob) throw new UnreadableImageError(file.name);

  const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + `.${extension}`, { type: blob.type });
}

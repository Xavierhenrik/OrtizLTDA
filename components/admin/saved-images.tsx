import { faArrowLeft, faArrowRight, faXmark } from '@fortawesome/free-solid-svg-icons';
import Image from 'next/image';
import { Icon } from '@/components/icon';

type SavedImagesProps = {
  urls: string[];
  onChange: (urls: string[]) => void;
};

function swap(urls: string[], from: number, to: number): string[] {
  const next = [...urls];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** Fotos já publicadas. A primeira é a capa do projeto. */
export function SavedImages({ urls, onChange }: SavedImagesProps) {
  if (urls.length === 0) return null;

  return (
    <div className="admin-images-block">
      <span className="admin-images-block-title">No site hoje</span>
      <ul className="admin-existing-grid" aria-label="Imagens do projeto">
        {urls.map((url, index) => (
          <li className="admin-gallery-item" key={url}>
            <div className="admin-gallery-thumb-wrap">
              <Image src={url} alt="" width={96} height={96} className="admin-gallery-thumb" sizes="96px" />
              <button
                type="button"
                className="admin-gallery-remove"
                onClick={() => onChange(urls.filter((other) => other !== url))}
                aria-label={`Remover imagem ${index + 1}`}
              >
                <Icon icon={faXmark} />
              </button>
            </div>
            <div className="admin-gallery-order">
              <button
                type="button"
                className="admin-gallery-order-btn"
                disabled={index === 0}
                onClick={() => onChange(swap(urls, index, index - 1))}
                aria-label={`Mover imagem ${index + 1} para antes`}
              >
                <Icon icon={faArrowLeft} />
              </button>
              <span className="admin-gallery-order-label">
                {index + 1}/{urls.length}
              </span>
              <button
                type="button"
                className="admin-gallery-order-btn"
                disabled={index === urls.length - 1}
                onClick={() => onChange(swap(urls, index, index + 1))}
                aria-label={`Mover imagem ${index + 1} para depois`}
              >
                <Icon icon={faArrowRight} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

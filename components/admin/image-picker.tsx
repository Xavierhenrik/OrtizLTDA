'use client';

import { faCloudArrowUp, faFileImage, faFolderOpen, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Icon } from '@/components/icon';
import {
  dedupeImageFiles,
  formatImportStats,
  groupFilesByFolder,
  imageFileKey,
  naturalCompare,
  processIncomingImageFiles,
} from '@/lib/projects/image-files';

const PREVIEWS_PER_FOLDER = 12;

type ImagePickerProps = {
  files: File[];
  onChange: (files: File[]) => void;
  disabled: boolean;
};

function Preview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    imageRef.current!.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <li className="admin-pending-item">
      <div className="admin-pending-thumb-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element -- arquivo local, não passa pelo otimizador */}
        <img ref={imageRef} alt="" className="admin-pending-thumb" />
        <button
          type="button"
          className="admin-pending-remove"
          onClick={onRemove}
          aria-label={`Remover ${file.name}`}
        >
          <Icon icon={faXmark} />
        </button>
      </div>
      <span className="admin-pending-name" title={file.webkitRelativePath || file.name}>
        {file.name}
      </span>
    </li>
  );
}

/** Escolha de fotos novas por clique, pasta ou arrastar e soltar. O envio acontece ao salvar. */
export function ImagePicker({ files, onChange, disabled }: ImagePickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [summary, setSummary] = useState('');

  function add(incoming: FileList) {
    if (disabled || incoming.length === 0) return;
    const { files: accepted, stats } = processIncomingImageFiles(incoming);
    const next = dedupeImageFiles([...files, ...accepted]);
    const added = next.length - files.length;
    const repeated = accepted.length - added;
    setSummary(formatImportStats({ ...stats, accepted: added, duplicates: stats.duplicates + repeated }));
    onChange(next);
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) add(event.target.files);
    // Sem limpar, escolher o mesmo arquivo de novo não dispara o evento.
    event.target.value = '';
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setIsDragging(false);
    add(event.dataTransfer.files);
  }

  const groups = [...groupFilesByFolder(files)].sort(([a], [b]) => naturalCompare(a, b));

  return (
    <>
      <div
        className={`admin-dropzone${isDragging ? ' admin-dropzone--active' : ''}`}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDrop={onDrop}
      >
        <input
          ref={fileInputRef}
          id="images"
          type="file"
          accept="image/*"
          multiple
          tabIndex={-1}
          className="admin-file-input"
          aria-labelledby="images-label"
          onChange={onInputChange}
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          webkitdirectory=""
          tabIndex={-1}
          className="admin-file-input"
          aria-hidden
          onChange={onInputChange}
        />
        <div className="admin-dropzone-icon" aria-hidden>
          <Icon icon={faCloudArrowUp} />
        </div>
        <p className="admin-dropzone-title">Adicionar imagens</p>
        <p className="admin-dropzone-text">
          Arraste arquivos aqui ou use os botões para enviar <strong>várias imagens</strong> ou uma pasta
          inteira de uma vez.
        </p>
        <div className="admin-dropzone-actions">
          <button
            type="button"
            className="btn-ortiz-outline admin-dropzone-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Icon icon={faFileImage} /> Escolher arquivos
          </button>
          <button
            type="button"
            className="btn-ortiz-outline admin-dropzone-btn"
            onClick={() => folderInputRef.current?.click()}
          >
            <Icon icon={faFolderOpen} /> Escolher pasta
          </button>
        </div>
      </div>

      <p className="admin-import-stats" role="status">
        {files.length > 0 || summary.startsWith('Nenhuma') ? summary : ''}
      </p>

      {files.length > 0 ? (
        <div className="admin-images-block admin-images-block--pending">
          <span className="admin-images-block-title">Novas (envio ao salvar)</span>
          {groups.map(([folder, group]) => (
            <div key={folder} className="admin-pending-folder-group">
              {groups.length > 1 || folder ? (
                <span className="admin-pending-folder-title">{folder || '(raiz)'}</span>
              ) : null}
              <ul className="admin-pending-attachments">
                {group.slice(0, PREVIEWS_PER_FOLDER).map((file) => (
                  <Preview
                    key={imageFileKey(file)}
                    file={file}
                    onRemove={() => onChange(files.filter((other) => other !== file))}
                  />
                ))}
              </ul>
              {group.length > PREVIEWS_PER_FOLDER ? (
                <p className="admin-pending-more">e mais {group.length - PREVIEWS_PER_FOLDER} imagens</p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}

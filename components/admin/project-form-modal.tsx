'use client';

import { faFloppyDisk, faSpinner } from '@fortawesome/free-solid-svg-icons';
import { useState, type FormEvent } from 'react';
import { ImagePicker } from '@/components/admin/image-picker';
import { SavedImages } from '@/components/admin/saved-images';
import { Icon } from '@/components/icon';
import { Modal } from '@/components/modal';
import {
  PartialUploadError,
  createProject,
  updateProject,
  uploadImages,
  type UploadProgress,
} from '@/lib/projects/api-client';
import { PROJECT_CATEGORIES } from '@/lib/projects/categories';
import { UnreadableImageError, compressImage } from '@/lib/projects/compress-image';
import { DESCRIPTION_MAX, TITLE_MAX, type Project } from '@/lib/projects/project';
import type { CreateProjectInput } from '@/lib/projects/schema';

type ProjectFormModalProps = {
  project: Project | null;
  onClose: () => void;
  onSaved: () => void;
};

type Fields = { title: string; description: string; category: string };

const fieldsOf = (project: Project | null): Fields => ({
  title: project?.title ?? '',
  description: project?.description ?? '',
  category: project?.category ?? PROJECT_CATEGORIES[0].value,
});

/** Uma por vez: decodificar várias fotos de câmera juntas esgota a memória do navegador. */
async function compressAll(files: File[]): Promise<File[]> {
  const compressed: File[] = [];
  for (const file of files) compressed.push(await compressImage(file));
  return compressed;
}

function messageOf(error: unknown): string {
  if (error instanceof UnreadableImageError) {
    return `O navegador não conseguiu ler ${error.fileName}. Converta para JPG ou PNG, ou remova para salvar.`;
  }
  return error instanceof Error ? error.message : 'Erro ao salvar projeto.';
}

export function ProjectFormModal({ project, onClose, onSaved }: ProjectFormModalProps) {
  /** Último estado confirmado pelo servidor; `null` enquanto o projeto não existe. */
  const [saved, setSaved] = useState(project);
  const [fields, setFields] = useState(() => fieldsOf(project));
  const [imageUrls, setImageUrls] = useState(project?.imageUrls ?? []);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState('');

  const isSaving = status === 'saving';
  const isDirty =
    pendingFiles.length > 0 ||
    JSON.stringify([fields, imageUrls]) !== JSON.stringify([fieldsOf(saved), saved?.imageUrls ?? []]);

  function requestClose() {
    if (isSaving) return;
    if (isDirty && !window.confirm('Descartar as alterações que não foram salvas?')) return;
    onClose();
  }

  function edit(change: Partial<Fields>) {
    setFields((current) => ({ ...current, ...change }));
    setStatus('idle');
  }

  function accept(next: Project) {
    setSaved(next);
    setImageUrls(next.imageUrls);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setStatus('saving');
    setError('');

    try {
      // Antes de gravar: uma foto ilegível não deve deixar um projeto pela metade.
      const files = await compressAll(pendingFiles);

      // A API valida de novo; aqui o <select> já restringe a categoria.
      const input = fields as CreateProjectInput;
      const current = saved
        ? await updateProject(saved.id, { ...input, imageUrls, updatedAt: saved.updatedAt })
        : await createProject(input);

      // Guarda o id já aqui: se o envio das fotos falhar, o próximo Salvar edita em vez de criar outro.
      accept(current);
      setFields(fieldsOf(current));

      if (files.length > 0) {
        setProgress({ completed: 0, total: files.length });
        accept(await uploadImages(current, files, setProgress));
        setPendingFiles([]);
      }
      setStatus('saved');
      onSaved();
    } catch (cause) {
      if (cause instanceof PartialUploadError) {
        accept(cause.project);
        setPendingFiles((files) => files.slice(cause.uploadedCount));
        setError(
          `O projeto foi salvo, mas faltam imagens. ${cause.message} Clique em Salvar para enviar o restante.`
        );
        onSaved();
      } else {
        setError(messageOf(cause));
      }
      setStatus('idle');
    } finally {
      setProgress(null);
    }
  }

  return (
    <Modal
      labelledBy="projeto-form-titulo"
      backdropClassName="admin-modal"
      className="admin-modal-inner"
      onClose={requestClose}
    >
      <div className="modal-header">
        <h2 id="projeto-form-titulo">{saved ? 'Editar Projeto' : 'Novo Projeto'}</h2>
        <button
          type="button"
          className="close-btn"
          onClick={requestClose}
          aria-label="Fechar"
          disabled={isSaving}
        >
          &times;
        </button>
      </div>
      <form onSubmit={onSubmit}>
        <fieldset className="admin-modal-body" disabled={isSaving}>
          <div className="admin-modal-col admin-modal-col--fields">
            <div className="form-group">
              <label htmlFor="title">Título</label>
              <input
                id="title"
                value={fields.title}
                onChange={(event) => edit({ title: event.target.value })}
                maxLength={TITLE_MAX}
                required
                data-autofocus
              />
            </div>
            <div className="form-group">
              <label htmlFor="description">Descrição</label>
              <textarea
                id="description"
                value={fields.description}
                onChange={(event) => edit({ description: event.target.value })}
                maxLength={DESCRIPTION_MAX}
                required
              />
            </div>
            <div className="form-group form-group--last-field">
              <label htmlFor="category">Categoria</label>
              <select
                id="category"
                value={fields.category}
                onChange={(event) => edit({ category: event.target.value })}
              >
                {PROJECT_CATEGORIES.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="admin-modal-col admin-modal-col--images">
            <div className="form-group form-group--images">
              <span className="form-label-block" id="images-label">
                Imagens
              </span>
              <SavedImages
                urls={imageUrls}
                onChange={(urls) => {
                  setImageUrls(urls);
                  setStatus('idle');
                }}
              />
              <ImagePicker
                files={pendingFiles}
                onChange={(files) => {
                  setPendingFiles(files);
                  setStatus('idle');
                }}
                disabled={isSaving}
              />
            </div>
          </div>
        </fieldset>
        {error ? (
          <p className="admin-error-banner admin-error-banner--modal" role="alert">
            {error}
          </p>
        ) : null}
        <div className="modal-footer">
          <p className="admin-save-status" role="status">
            {progress ? `Enviando imagens ${progress.completed}/${progress.total}` : null}
            {status === 'saved' ? 'Projeto salvo.' : null}
          </p>
          <button
            type="button"
            className="btn-ortiz-outline btn-modal-cancel"
            onClick={requestClose}
            disabled={isSaving}
          >
            {isDirty ? 'Cancelar' : 'Concluir'}
          </button>
          <button
            type="submit"
            className="btn-ortiz-primary btn-ortiz-static btn-modal-save"
            disabled={isSaving}
          >
            <Icon icon={isSaving ? faSpinner : faFloppyDisk} spin={isSaving} />{' '}
            {isSaving ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

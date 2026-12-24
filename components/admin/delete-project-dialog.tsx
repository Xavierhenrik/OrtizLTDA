'use client';

import { faTrash } from '@fortawesome/free-solid-svg-icons';
import { useState } from 'react';
import { Icon } from '@/components/icon';
import { Modal } from '@/components/modal';
import { UncertainResultError, deleteProject } from '@/lib/projects/api-client';
import type { Project } from '@/lib/projects/project';

type DeleteProjectDialogProps = {
  project: Project;
  onClose: () => void;
  onDeleted: () => void;
};

export function DeleteProjectDialog({ project, onClose, onDeleted }: DeleteProjectDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  async function confirmDelete() {
    setIsDeleting(true);
    setError('');
    try {
      await deleteProject(project.id);
      onDeleted();
    } catch (cause) {
      // Repetir a exclusão é seguro: a API termina o que tiver ficado pela metade.
      const isUncertain = cause instanceof UncertainResultError;
      const message = cause instanceof Error ? cause.message : 'Erro ao excluir projeto.';
      setError(isUncertain ? 'A conexão caiu. Clique em Excluir de novo para confirmar.' : message);
      setIsDeleting(false);
    }
  }

  return (
    <Modal
      role="alertdialog"
      labelledBy="excluir-titulo"
      describedBy="excluir-texto"
      backdropClassName="admin-confirm-backdrop"
      className="admin-confirm-dialog"
      onClose={() => {
        if (!isDeleting) onClose();
      }}
    >
      <h2 id="excluir-titulo" className="admin-confirm-title">
        Excluir projeto?
      </h2>
      <p id="excluir-texto" className="admin-confirm-text">
        O projeto <strong>{project.title}</strong> será removido permanentemente, incluindo as imagens no
        armazenamento. Esta ação não pode ser desfeita.
      </p>
      {error ? (
        <p className="admin-error-banner" role="alert">
          {error}
        </p>
      ) : null}
      <div className="admin-confirm-actions">
        <button
          type="button"
          className="btn-ortiz-outline btn-modal-cancel"
          onClick={onClose}
          disabled={isDeleting}
          data-autofocus
        >
          Cancelar
        </button>
        <button
          type="button"
          className="btn-ortiz-danger admin-confirm-delete-btn"
          onClick={confirmDelete}
          disabled={isDeleting}
        >
          <Icon icon={faTrash} /> {isDeleting ? 'Excluindo…' : 'Excluir'}
        </button>
      </div>
    </Modal>
  );
}

'use client';

import {
  faArrowLeft,
  faPenToSquare,
  faPlus,
  faRightFromBracket,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { DeleteProjectDialog } from '@/components/admin/delete-project-dialog';
import { ProjectFormModal } from '@/components/admin/project-form-modal';
import { Icon } from '@/components/icon';
import { categoryLabel } from '@/lib/projects/categories';
import type { Project } from '@/lib/projects/project';

export function AdminDashboard({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Project | 'new' | null>(null);
  const [lastSaved, setLastSaved] = useState<Project>();
  const [deleting, setDeleting] = useState<Project | null>(null);

  // A lista vem do servidor: depois de uma escrita, basta pedir a página de novo.
  const refresh = () => router.refresh();

  /** Logo após salvar, a lista ainda pode ser a antiga: vale a versão mais nova das duas. */
  const newest = (project: Project) =>
    lastSaved?.id === project.id && lastSaved.updatedAt > project.updatedAt ? lastSaved : project;

  return (
    <main id="conteudo-principal" tabIndex={-1} className="admin-shell">
      <div className="admin-toolbar">
        <h1>Painel administrativo</h1>
        <div className="admin-toolbar-actions">
          <Link href="/" className="btn-ortiz-outline">
            <Icon icon={faArrowLeft} /> Voltar ao site
          </Link>
          <form action="/admin/logout" method="post">
            <button type="submit" className="btn-ortiz-outline">
              <Icon icon={faRightFromBracket} /> Sair
            </button>
          </form>
          <button
            type="button"
            className="btn-ortiz-primary btn-ortiz-static"
            onClick={() => setEditing('new')}
          >
            <Icon icon={faPlus} /> Novo projeto
          </button>
        </div>
      </div>

      <div className="projects-grid-admin">
        {projects.map((project) => (
          <article className="project-card-admin" key={project.id}>
            {project.imageUrls[0] ? (
              <Image
                src={project.imageUrls[0]}
                alt=""
                width={400}
                height={200}
                className="project-image"
                sizes="(max-width: 900px) 100vw, 280px"
              />
            ) : (
              <div className="project-image project-image--empty" aria-hidden />
            )}
            <div className="project-info">
              <h2 className="project-title">{project.title}</h2>
              <div className="project-category">{categoryLabel(project.category)}</div>
              <div className="project-actions">
                <button
                  type="button"
                  className="btn-ortiz-success"
                  onClick={() => setEditing(newest(project))}
                >
                  <Icon icon={faPenToSquare} /> Editar
                </button>
                <button type="button" className="btn-ortiz-danger" onClick={() => setDeleting(project)}>
                  <Icon icon={faTrash} /> Excluir
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Montar só quando abre dá a cada projeto um formulário com estado próprio. */}
      {editing ? (
        <ProjectFormModal
          project={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(project) => {
            setLastSaved(project);
            refresh();
          }}
        />
      ) : null}
      {deleting ? (
        <DeleteProjectDialog
          project={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null);
            refresh();
          }}
        />
      ) : null}
    </main>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProjectGallery } from '@/components/project-gallery';
import { categoryLabel } from '@/lib/projects/categories';
import { getProject, listProjects } from '@/lib/projects/queries';
import { OPEN_GRAPH } from '@/lib/site';

type Props = { params: Promise<{ id: string }> };

export const revalidate = 86400;

export async function generateStaticParams() {
  return (await listProjects()).map((project) => ({ id: project.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProject((await params).id);
  if (!project) return { title: 'Projeto não encontrado' };

  const description = project.description.replace(/\s+/g, ' ').trim().slice(0, 160);
  return {
    title: project.title,
    description,
    alternates: { canonical: `/projetos/${project.id}` },
    // Título e descrição são herdados dos campos acima.
    openGraph: project.imageUrls.length > 0 ? { ...OPEN_GRAPH, images: project.imageUrls[0] } : OPEN_GRAPH,
  };
}

export default async function ProjetoPage({ params }: Props) {
  const project = await getProject((await params).id);
  if (!project) notFound();

  return (
    <main id="conteudo-principal" tabIndex={-1} className="projetos-shell projeto-detalhe">
      <Link href="/projetos" className="projeto-voltar">
        &larr; Todos os projetos
      </Link>
      <div className="projeto-detalhe-corpo">
        <div className="projeto-detalhe-texto">
          <h1>{project.title}</h1>
          <p className="categoria">{categoryLabel(project.category)}</p>
          <p className="projeto-detalhe-descricao">{project.description}</p>
        </div>
        {project.imageUrls.length > 0 ? (
          <ProjectGallery title={project.title} imageUrls={project.imageUrls} />
        ) : (
          <p className="projetos-vazio">Nenhuma imagem disponível para este projeto.</p>
        )}
      </div>
    </main>
  );
}

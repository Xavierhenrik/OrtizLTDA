import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { categoryLabel } from '@/lib/projects/categories';
import { listProjects } from '@/lib/projects/queries';

/** Capas visíveis sem rolar a página num desktop comum: três cartões por linha. */
const COVERS_ABOVE_FOLD = 3;

export const metadata: Metadata = {
  title: 'Projetos',
  description: 'Obras em madeira realizadas pela Construtora Ortiz em Lages e região.',
  alternates: { canonical: '/projetos' },
};

// As escritas do painel já revalidam a página na hora; o prazo é só uma rede de segurança.
export const revalidate = 86400;

export default async function ProjetosPage() {
  const projects = await listProjects();

  return (
    <main id="conteudo-principal" tabIndex={-1} className="projetos-shell">
      <h1 className="titulo-pagina">Projetos Realizados</h1>
      <div className="projetos-lista">
        {projects.length === 0 ? <p className="projetos-vazio">Nenhum projeto cadastrado ainda.</p> : null}
        {projects.map((project, position) => (
          <Link href={`/projetos/${project._id}`} className="projeto-card" key={project._id}>
            {project.imageUrls.length > 0 ? (
              <Image
                src={project.imageUrls[0]}
                alt=""
                width={320}
                height={200}
                className="projeto-card__img"
                sizes="(max-width: 480px) 100vw, 320px"
                priority={position < COVERS_ABOVE_FOLD}
              />
            ) : (
              <div className="projeto-card__noimg" aria-hidden />
            )}
            <div className="info">
              <h2>{project.title}</h2>
              <p className="categoria">{categoryLabel(project.category)}</p>
              <p className="descricao">{project.description}</p>
              <span className="ler-mais">Ver projeto</span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}

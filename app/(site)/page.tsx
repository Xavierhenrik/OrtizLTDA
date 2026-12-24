import { Icon } from '@/components/icon';
import { faBriefcase, faComments } from '@fortawesome/free-solid-svg-icons';
import { SITE } from '@/lib/site';
import Link from 'next/link';

/** O conteúdo é fixo, mas o ano do rodapé não. */
export const revalidate = 86400;

export default function HomePage() {
  return (
    <main id="conteudo-principal" tabIndex={-1}>
      <section className="hero">
        <div className="hero-content">
          <h1 className="hero-title">Mais do que obras, nós entregamos confiança</h1>
          <p className="hero-subtitle">
            Com madeira, alma e excelência, construímos espaços que duram gerações.
          </p>
          <div className="botoes-hero">
            <a
              href={SITE.whatsapp}
              className="btn-ortiz-outline btn-ortiz-hero"
              target="_blank"
              rel="noreferrer"
            >
              <Icon icon={faComments} /> Fale Conosco
            </a>
            <Link href="/projetos" className="btn-ortiz-outline btn-ortiz-hero">
              <Icon icon={faBriefcase} /> Ver Projetos
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

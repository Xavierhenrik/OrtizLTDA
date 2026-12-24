import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = { title: 'Página não encontrada' };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="conteudo-principal" tabIndex={-1} className="hero">
        <div className="hero-content">
          <h1 className="hero-title">Página não encontrada</h1>
          <p className="hero-subtitle">O endereço pode ter mudado ou o projeto não está mais no ar.</p>
          <div className="botoes-hero">
            <Link href="/projetos" className="btn-ortiz-outline btn-ortiz-hero">
              Ver projetos
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

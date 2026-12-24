'use client';

export default function ProjetosError({ retry }: { retry: () => void }) {
  return (
    <main id="conteudo-principal" tabIndex={-1} className="projetos-shell">
      <h1 className="titulo-pagina">Não foi possível carregar os projetos</h1>
      <p className="projetos-vazio">Tente de novo em alguns instantes.</p>
      <p className="projetos-vazio">
        <button type="button" className="btn-ortiz-outline" onClick={retry}>
          Tentar de novo
        </button>
      </p>
    </main>
  );
}

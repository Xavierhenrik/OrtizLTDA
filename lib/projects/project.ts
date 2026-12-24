/** Linha da tabela `projects`, como o Postgres devolve. */
export type ProjectRow = {
  id: string;
  title: string;
  description: string;
  category: string;
  image_urls: unknown;
  created_at: string;
  updated_at: string;
};

/** Projeto como o resto da aplicação enxerga. */
export type Project = {
  id: string;
  title: string;
  description: string;
  category: string;
  imageUrls: string[];
  /** Texto original do banco: funciona como versão do registro. Passar por `Date` perderia microssegundos. */
  updatedAt: string;
};

export const TITLE_MAX = 160;
export const DESCRIPTION_MAX = 5000;

export const PROJECT_COLUMNS = 'id, title, description, category, image_urls, created_at, updated_at';

export function toProject(row: ProjectRow): Project {
  // image_urls é jsonb: o banco garante JSON válido, não que seja uma lista de textos.
  const imageUrls = Array.isArray(row.image_urls)
    ? row.image_urls.filter((url): url is string => typeof url === 'string')
    : [];
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    imageUrls,
    updatedAt: row.updated_at,
  };
}

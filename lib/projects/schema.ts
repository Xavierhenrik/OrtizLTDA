import { z } from 'zod';
import { PROJECT_CATEGORIES } from '@/lib/projects/categories';
import { DESCRIPTION_MAX, TITLE_MAX } from '@/lib/projects/project';

const text = (label: string, max: number) =>
  z
    .string({ error: `${label}: informe um texto.` })
    .trim()
    .min(1, `${label}: preencha o campo.`)
    .max(max, `${label}: use até ${max} caracteres.`);

export const projectIdSchema = z.uuid('Projeto não encontrado.');

export const createProjectSchema = z.object({
  title: text('Título', TITLE_MAX),
  description: text('Descrição', DESCRIPTION_MAX),
  category: z.enum(
    PROJECT_CATEGORIES.map((category) => category.value),
    { error: 'Categoria: escolha uma das opções.' }
  ),
});

export const updateProjectSchema = createProjectSchema.extend({
  /** Imagens que ficam, já na ordem final. As que faltarem são apagadas do storage. */
  imageUrls: z.array(z.string()),
  /** Versão que o formulário carregou. */
  updatedAt: z.string().min(1),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

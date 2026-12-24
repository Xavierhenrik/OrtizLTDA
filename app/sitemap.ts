import type { MetadataRoute } from 'next';
import { listProjects } from '@/lib/projects/queries';
import { SITE } from '@/lib/site';

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await listProjects();
  return [
    { url: SITE.url },
    { url: `${SITE.url}/projetos` },
    ...projects.map((project) => ({
      url: `${SITE.url}/projetos/${project._id}`,
      lastModified: project.updatedAt,
    })),
  ];
}

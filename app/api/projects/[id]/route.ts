import { NextResponse } from 'next/server';
import { adminRoute, readJson } from '@/lib/http';
import { revalidateProjectPages } from '@/lib/projects/revalidate';
import { projectIdSchema, updateProjectSchema } from '@/lib/projects/schema';
import { deleteProject, updateProject } from '@/lib/projects/service';

type Params = { id: string };

export const PUT = adminRoute<Params>(async (request, { params, supabase }) => {
  const id = projectIdSchema.parse(params.id);
  const project = await updateProject(supabase, id, updateProjectSchema.parse(await readJson(request)));
  revalidateProjectPages(id);
  return NextResponse.json(project);
});

export const DELETE = adminRoute<Params>(async (_request, { params, supabase }) => {
  const id = projectIdSchema.parse(params.id);
  await deleteProject(supabase, id);
  revalidateProjectPages(id);
  return new NextResponse(null, { status: 204 });
});

import { NextResponse } from 'next/server';
import { adminRoute, readJson } from '@/lib/http';
import { revalidateProjectPages } from '@/lib/projects/revalidate';
import { createProjectSchema } from '@/lib/projects/schema';
import { createProject } from '@/lib/projects/service';

export const POST = adminRoute(async (request, { supabase }) => {
  const project = await createProject(supabase, createProjectSchema.parse(await readJson(request)));
  revalidateProjectPages(project.id);
  return NextResponse.json(project, { status: 201 });
});

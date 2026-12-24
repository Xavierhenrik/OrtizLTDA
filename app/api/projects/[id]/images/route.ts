import { NextResponse } from 'next/server';
import { adminRoute } from '@/lib/http';
import { revalidateProjectPages } from '@/lib/projects/revalidate';
import { projectIdSchema } from '@/lib/projects/schema';
import { addProjectImages } from '@/lib/projects/service';

export const POST = adminRoute<{ id: string }>(async (request, { params, supabase }) => {
  const id = projectIdSchema.parse(params.id);
  const form = await request.formData();
  const files = form.getAll('images').filter((entry) => entry instanceof File && entry.size > 0) as File[];
  const project = await addProjectImages(supabase, id, files);
  revalidateProjectPages(id);
  return NextResponse.json(project);
});

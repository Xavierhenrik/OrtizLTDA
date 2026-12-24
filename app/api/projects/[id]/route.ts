import { NextResponse } from 'next/server';
import { revalidateProjectPages } from '@/lib/projects/revalidate';
import { createServerSupabase } from '@/lib/supabase/server';
import { getAdminUser } from '@/lib/auth-admin';
import {
  extractProjectFormFields,
  extractProjectImageFiles,
  parseKeepImageUrls,
} from '@/lib/projects/form-parse';
import { projectToApi, type ProjectRow } from '@/lib/project-map';
import {
  removeAllProjectImages,
  removeProjectImagesByUrl,
  uploadProjectImageFiles,
} from '@/lib/projects/upload-images';

export const runtime = 'nodejs';

type Ctx = { params: { id: string } };

export async function PUT(request: Request, { params }: Ctx) {
  const id = params.id;
  try {
    const supabase = createServerSupabase();
    const auth = await getAdminUser(supabase);
    if (!auth.isAdmin) {
      return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });
    }

    const formData = await request.formData();
    const { title, description, category } = extractProjectFormFields(formData);
    const files = extractProjectImageFiles(formData);

    const hasExplicitKeep = formData.has('keepImageUrls');
    let keepUrlsFromClient: string[] | undefined;
    if (hasExplicitKeep) {
      const parsed = parseKeepImageUrls(formData);
      if (!parsed.ok) {
        return NextResponse.json({ message: 'Lista de imagens inválida' }, { status: 400 });
      }
      keepUrlsFromClient = parsed.urls;
    }

    const { data: row, error: rowErr } = await supabase
      .from('projects')
      .select('image_urls')
      .eq('id', id)
      .single();

    if (rowErr) {
      console.error(rowErr);
      return NextResponse.json({ message: 'Erro ao carregar projeto' }, { status: 500 });
    }

    const existingFromDb = Array.isArray(row?.image_urls) ? (row.image_urls as string[]) : [];

    // Uma URL estranha indica formulário desatualizado ou de outro projeto. Filtrar em silêncio
    // gravaria uma lista menor e apagaria do storage as fotos que ficaram de fora.
    if (keepUrlsFromClient?.some((url) => !existingFromDb.includes(url))) {
      return NextResponse.json(
        { message: 'As imagens deste projeto mudaram. Recarregue a página e tente de novo.' },
        { status: 409 }
      );
    }

    const uploaded: string[] = [];
    if (files.length > 0) {
      const { urls, error: uploadError } = await uploadProjectImageFiles(supabase, id, files);
      if (uploadError) {
        return NextResponse.json({ message: uploadError }, { status: 500 });
      }
      uploaded.push(...urls);
    }

    let mergedImageUrls: string[] | undefined;
    if (hasExplicitKeep && keepUrlsFromClient !== undefined) {
      mergedImageUrls = [...keepUrlsFromClient, ...uploaded];
    } else if (files.length > 0) {
      mergedImageUrls = [...existingFromDb, ...uploaded];
    }

    const patch: Record<string, unknown> = {
      title,
      description,
      category,
      updated_at: new Date().toISOString(),
    };
    if (mergedImageUrls !== undefined) {
      patch.image_urls = mergedImageUrls;
    }

    const { data: final, error } = await supabase
      .from('projects')
      .update(patch)
      .eq('id', id)
      .select('id, title, description, category, image_urls, created_at, updated_at')
      .single();

    if (error || !final) {
      console.error(error);
      await removeProjectImagesByUrl(supabase, uploaded);
      return NextResponse.json({ message: 'Erro ao atualizar projeto' }, { status: 500 });
    }

    if (mergedImageUrls !== undefined) {
      const kept = new Set(mergedImageUrls);
      await removeProjectImagesByUrl(
        supabase,
        existingFromDb.filter((url) => !kept.has(url))
      );
    }

    revalidateProjectPages(id);
    return NextResponse.json(projectToApi(final as ProjectRow));
  } catch (e) {
    console.error(e);
    return NextResponse.json({ message: 'Erro ao atualizar projeto' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const id = params.id;
  try {
    const supabase = createServerSupabase();
    const auth = await getAdminUser(supabase);
    if (!auth.isAdmin) {
      return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });
    }

    const { data: deleted, error } = await supabase.from('projects').delete().eq('id', id).select('id');

    if (error) {
      console.error(error);
      return NextResponse.json({ message: 'Erro ao deletar projeto' }, { status: 500 });
    }

    if (!deleted?.length) {
      return NextResponse.json({ message: 'Projeto não encontrado' }, { status: 404 });
    }

    await removeAllProjectImages(supabase, id);

    revalidateProjectPages(id);
    return NextResponse.json({ message: 'Projeto deletado com sucesso' });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ message: 'Erro ao deletar projeto' }, { status: 500 });
  }
}

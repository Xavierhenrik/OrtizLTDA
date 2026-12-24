import { redirect } from 'next/navigation';
import { AdminDashboard } from '@/components/admin/admin-dashboard';
import { SiteHeader } from '@/components/site-header';
import { getAdminUser } from '@/lib/auth-admin';
import { listProjects } from '@/lib/projects/queries';
import { createServerSupabase } from '@/lib/supabase/server';

export default async function AdminPage() {
  // Lê com a sessão do admin, e não com o cliente público, para nunca receber lista em cache.
  const supabase = await createServerSupabase();
  const { isAdmin } = await getAdminUser(supabase);
  if (!isAdmin) redirect('/');

  return (
    <>
      <SiteHeader />
      <AdminDashboard projects={await listProjects(supabase)} />
    </>
  );
}

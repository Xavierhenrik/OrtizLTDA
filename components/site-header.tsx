'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';

// Login e cliente do Supabase só interessam ao administrador: ficam fora do JS do visitante.
const AdminLoginModal = dynamic(() =>
  import('@/components/admin-login-modal').then((module) => module.AdminLoginModal)
);

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);

  const onAdminNav = useCallback(async () => {
    if (pathname === '/admin') {
      router.push('/admin');
      return;
    }

    try {
      const { createBrowserSupabase } = await import('@/lib/supabase/browser');
      const supabase = createBrowserSupabase();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', session.user.id)
          .maybeSingle();
        if (profile?.is_admin) {
          router.push('/admin');
          return;
        }
      }
    } catch {
      void 0;
    }
    setAdminLoginOpen(true);
  }, [pathname, router]);

  return (
    <header className="header-sticky">
      <div className="logo-area">
        <div className="logo-bg">
          <Link href="/" className="logo-link" aria-label="Ortiz Ltda — Início">
            <span className="logo-mark">
              <Image
                src="/logo-construtora-ortiz.png"
                alt="Construtora Ortiz Ltda"
                width={1024}
                height={504}
                sizes="240px"
                priority
                className="logo-img"
              />
            </span>
          </Link>
          <span className="slogan">Ortiz Ltda — Tradição e Precisão em Construção de Madeira</span>
        </div>
      </div>
      <nav aria-label="Principal">
        <ul>
          <li>
            <Link
              href="/"
              className={pathname === '/' ? 'active' : undefined}
              aria-current={pathname === '/' ? 'page' : undefined}
            >
              Início
            </Link>
          </li>
          <li>
            <Link
              href="/projetos"
              className={pathname.startsWith('/projetos') ? 'active' : undefined}
              aria-current={pathname === '/projetos' ? 'page' : undefined}
            >
              Projetos
            </Link>
          </li>
          <li>
            <button
              type="button"
              className={pathname.startsWith('/admin') ? 'active' : undefined}
              onClick={onAdminNav}
            >
              Admin
            </button>
          </li>
        </ul>
      </nav>
      {adminLoginOpen ? <AdminLoginModal open onClose={() => setAdminLoginOpen(false)} /> : null}
    </header>
  );
}

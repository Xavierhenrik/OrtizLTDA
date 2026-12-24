import type { Metadata } from 'next';

/** Dados da empresa usados em mais de um lugar: cabeçalho, rodapé, metadados e sitemap. */
export const SITE = {
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ortiz-ltda.vercel.app',
  name: 'Ortiz Ltda',
  tagline: 'Tradição e Precisão em Construção de Madeira',
  description: 'Tradição e precisão em construção de madeira',
  email: 'ConstrutoraortizLtda@gmail.com',
  phone: '(49) 9992-8749',
  whatsapp: 'https://wa.me/554999928749',
  instagram: 'https://www.instagram.com/construtoraortizltda',
  serviceArea: 'Lages e região',
} as const;

/** O Next não mescla o openGraph de páginas aninhadas: quem define o seu precisa partir deste. */
export const OPEN_GRAPH = {
  siteName: SITE.name,
  locale: 'pt_BR',
  type: 'website',
  images: [{ url: '/hero-real.jpg', width: 1280, height: 720 }],
} satisfies Metadata['openGraph'];

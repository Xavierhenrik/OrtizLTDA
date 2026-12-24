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

const THIRTY_ONE_DAYS = 60 * 60 * 24 * 31;

/** Libera no otimizador de imagens só o storage público do Supabase configurado no ambiente. */
function storageImagePattern() {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return [];
  const { protocol, hostname, port } = new URL(base);
  return [
    {
      protocol: protocol.replace(':', ''),
      hostname,
      port,
      pathname: '/storage/v1/object/public/**',
    },
  ];
}

// Sem script-src: exigiria nonce por requisição e tornaria dinâmicas as páginas estáticas.
const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: SECURITY_HEADERS }];
  },
  images: {
    remotePatterns: storageImagePattern(),
    // Cada foto enviada tem nome único, então a versão otimizada nunca fica desatualizada.
    minimumCacheTTL: THIRTY_ONE_DAYS,
  },
};

export default nextConfig;

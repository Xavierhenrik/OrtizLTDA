const THIRTY_ONE_DAYS = 60 * 60 * 24 * 31;

/** Libera no otimizador de imagens só o storage público do Supabase configurado no ambiente. */
function storageImages() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return {};
  const { protocol, hostname, port } = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
  return {
    remotePatterns: [
      { protocol: protocol.replace(':', ''), hostname, port, pathname: '/storage/v1/object/public/**' },
    ],
    // O Next recusa IP local para evitar SSRF. Só o Supabase falso dos testes roda aqui.
    dangerouslyAllowLocalIP: hostname === '127.0.0.1',
  };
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
  // Sem isto, o next dev cria um AGENTS.md na raiz.
  agentRules: false,
  async headers() {
    return [{ source: '/:path*', headers: SECURITY_HEADERS }];
  },
  images: {
    ...storageImages(),
    // Cada foto enviada tem nome único, então a versão otimizada nunca fica desatualizada.
    minimumCacheTTL: THIRTY_ONE_DAYS,
  },
};

export default nextConfig;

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

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: storageImagePattern(),
    // Cada foto enviada tem nome único, então a versão otimizada nunca fica desatualizada.
    minimumCacheTTL: THIRTY_ONE_DAYS,
  },
};

export default nextConfig;

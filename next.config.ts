import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // As imagens já chegam prontas (redimensionadas no navegador) do Supabase Storage.
    unoptimized: true,
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
  // Endereços antigos levam às seções novas.
  async redirects() {
    return [
      { source: "/rabisco", destination: "/rabiscos", permanent: false },
      { source: "/rodas", destination: "/rabiscos", permanent: false },
      { source: "/rodas/:caminho*", destination: "/rabiscos/:caminho*", permanent: false },
      { source: "/realismo", destination: "/comunidades", permanent: false },
    ];
  },
  experimental: {
    serverActions: { bodySizeLimit: "6mb" }, // uploads de imagem via Server Actions
  },
};

export default nextConfig;

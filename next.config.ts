import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // As imagens já chegam prontas (redimensionadas no navegador) do Supabase Storage.
    unoptimized: true,
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
  experimental: {
    serverActions: { bodySizeLimit: "6mb" }, // uploads de imagem via Server Actions
  },
};

export default nextConfig;

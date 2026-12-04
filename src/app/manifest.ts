import type { MetadataRoute } from "next";

// Manifest do app: permite "instalar" o Vokki e é a base do APK (Trusted Web Activity).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Vokki",
    short_name: "Vokki",
    description: "Comunidade de RP, ideias e amigos.",
    lang: "pt-BR",
    start_url: "/inicio",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#2a2823",
    theme_color: "#2a2823",
    icons: [
      { src: "/icones/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icones/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icones/icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

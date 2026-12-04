import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./temas.css";
import { RegistrarSW } from "@/components/RegistrarSW";

// Fontes guardadas no projeto (src/app/fontes, licença OFL): o build não depende
// mais de baixar nada do Google Fonts, o que já fez um deploy falhar.
const cormorant = localFont({
  src: "./fontes/cormorant-garamond.woff2",
  weight: "300 700",
  variable: "--font-cormorant",
  display: "swap",
});

const inter = localFont({
  src: "./fontes/inter.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "./fontes/jetbrains-mono.woff2",
  weight: "400",
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Vokki",
  description: "Comunidade de RP, ideias e amigos.",
  applicationName: "Vokki",
  appleWebApp: { capable: true, title: "Vokki", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#2a2823" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body
        className={`${cormorant.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      >
        {children}
        <RegistrarSW />
      </body>
    </html>
  );
}

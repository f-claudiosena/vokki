"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HomeIcon, UserIcon, FriendsIcon, MessageCircleIcon, ImageIcon, GamesIcon, PaletteIcon, ShieldIcon, LogoutIcon,
} from "@/components/Icons";
import { SearchBox } from "@/components/SearchBox";
import { NOMES } from "@/lib/nomes";

const ITENS = [
  { href: "/inicio", rotulo: "Início", Icone: HomeIcon },
  { href: "/perfil", rotulo: "Perfil", Icone: UserIcon },
  { href: "/amigos", rotulo: "Amigos", Icone: FriendsIcon },
  { href: "/recados", rotulo: "Recados", Icone: MessageCircleIcon },
  { href: "/galeria", rotulo: "Galeria", Icone: ImageIcon },
  { href: "/jogos", rotulo: "Jogos", Icone: GamesIcon },
  { href: "/temas", rotulo: "Temas", Icone: PaletteIcon },
  { href: "/conta", rotulo: "Conta e privacidade", Icone: ShieldIcon },
];

// Itens que também aparecem na barra inferior do celular (lá ficam escondidos da lista).
const NA_BARRA = new Set(["/inicio", "/perfil", "/amigos", "/recados", "/galeria"]);

const ABAS = [
  { href: "/rabiscos", rotulo: NOMES.rodas.titulo },
  { href: "/comunidades", rotulo: NOMES.comunidades.titulo },
  { href: "/facetas", rotulo: NOMES.facetas.titulo },
];

function ativo(pathname: string, href: string) {
  if (href === "/perfil") return pathname === "/perfil" || pathname === "/perfil/editar";
  return pathname === href || pathname.startsWith(href + "/");
}

export function TopTabs() {
  const pathname = usePathname();
  return (
    <nav className="top-tabs" aria-label="Seções criativas">
      {ABAS.map((a) => (
        <Link key={a.href} href={a.href} className={`top-tab ${ativo(pathname, a.href) ? "active" : ""}`}
          aria-current={ativo(pathname, a.href) ? "page" : undefined}>
          {a.rotulo}
        </Link>
      ))}
    </nav>
  );
}

export function Sidebar({ signOut }: { signOut: () => Promise<void> }) {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      <nav className="nav-list" aria-label="Navegação principal">
        {ITENS.map(({ href, rotulo, Icone }) => (
          <Link key={href} href={href}
            className={`nav-item ${NA_BARRA.has(href) ? "nav-item-barra" : ""} ${ativo(pathname, href) ? "active" : ""}`}
            aria-current={ativo(pathname, href) ? "page" : undefined}>
            <Icone size={18} />
            {rotulo}
          </Link>
        ))}
        <form action={signOut}>
          <button className="nav-item nav-item-danger" type="submit">
            <LogoutIcon size={18} />
            Sair
          </button>
        </form>
      </nav>
      <SearchBox />
    </aside>
  );
}

/** Barra inferior fixa no celular (as 5 seções mais usadas). */
export function BottomNav() {
  const pathname = usePathname();
  const itens = [ITENS[0], ITENS[2], ITENS[3], ITENS[4], ITENS[1]];
  return (
    <nav className="bottom-nav" aria-label="Navegação">
      {itens.map(({ href, rotulo, Icone }) => (
        <Link key={href} href={href} className={`bottom-nav-item ${ativo(pathname, href) ? "active" : ""}`}
          aria-current={ativo(pathname, href) ? "page" : undefined}>
          <Icone size={20} />
          <span>{rotulo}</span>
        </Link>
      ))}
    </nav>
  );
}

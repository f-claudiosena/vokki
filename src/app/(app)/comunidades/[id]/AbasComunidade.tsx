"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AbasComunidade({ id, dono, mod }: { id: string; dono: boolean; mod: boolean }) {
  const path = usePathname();
  const base = `/comunidades/${id}`;
  const abas = [
    { href: base, rotulo: "Tópicos", ativo: path === base || path.startsWith(`${base}/t/`) || path === `${base}/novo` },
    { href: `${base}/membros`, rotulo: mod ? "Membros e pedidos" : "Membros", ativo: path === `${base}/membros` },
    ...(dono ? [{ href: `${base}/config`, rotulo: "Configurações", ativo: path === `${base}/config` }] : []),
  ];
  return (
    <nav className="segmented com-abas" aria-label="Seções da comunidade">
      {abas.map((a) => (
        <Link key={a.href} href={a.href} className={a.ativo ? "active" : ""} aria-current={a.ativo ? "page" : undefined}>
          {a.rotulo}
        </Link>
      ))}
    </nav>
  );
}

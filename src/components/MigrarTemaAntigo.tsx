"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { temaDoLegado } from "@/lib/temas";
import { salvarTema } from "@/app/(app)/temas/actions";

/** Leva para a conta o tema que a versão antiga guardava só neste navegador. */
export function MigrarTemaAntigo() {
  const router = useRouter();
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem("vokki_theme");
    } catch {
      return;
    }
    const tema = temaDoLegado(raw);
    if (!tema) return;
    salvarTema(tema).then((r) => {
      if (!r.error) {
        try { localStorage.removeItem("vokki_theme"); } catch {}
        router.refresh();
      }
    });
  }, [router]);
  return null;
}

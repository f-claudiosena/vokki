"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Atualiza "visto por último" ao abrir e a cada 2 min, só com a aba visível.
 * Vai direto do navegador ao Supabase (o RLS só deixa mudar o próprio perfil),
 * sem passar pelo servidor da Vercel: não gasta execuções do plano gratuito.
 */
export function LastSeen({ me }: { me: string }) {
  useEffect(() => {
    const supabase = createClient();
    let ultimo = 0;
    const tick = () => {
      if (document.visibilityState !== "visible" || Date.now() - ultimo < 60_000) return;
      ultimo = Date.now();
      supabase.from("profiles").update({ last_seen: new Date().toISOString() }).eq("id", me).then(() => {});
    };
    tick();
    const id = setInterval(tick, 120_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [me]);
  return null;
}

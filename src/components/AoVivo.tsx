"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Atualiza a página quando chega mensagem nova numa roda, via Supabase Realtime.
 * Não fica perguntando ao servidor: só recarrega quando algo muda (o RLS de
 * "messages" decide quem recebe o aviso). Se o tempo real cair, volta a
 * conferir a cada minuto, só com a aba visível.
 */
export function AoVivo({ rodaId }: { rodaId: string }) {
  const router = useRouter();
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let conectado = false;

    // Junta várias mensagens seguidas numa recarga só.
    const atualizar = () => {
      if (espera.current) return;
      espera.current = setTimeout(() => {
        espera.current = null;
        router.refresh();
      }, 800);
    };

    const canal = supabase
      .channel(`roda-${rodaId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `topic_id=eq.${rodaId}` }, atualizar)
      .subscribe((status) => {
        conectado = status === "SUBSCRIBED";
      });

    const reserva = setInterval(() => {
      if (!conectado && document.visibilityState === "visible") router.refresh();
    }, 60_000);

    // Ao voltar para a aba, busca o que chegou enquanto estava fora.
    const aoVoltar = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", aoVoltar);

    return () => {
      clearInterval(reserva);
      document.removeEventListener("visibilitychange", aoVoltar);
      if (espera.current) clearTimeout(espera.current);
      supabase.removeChannel(canal);
    };
  }, [rodaId, router]);

  return null;
}

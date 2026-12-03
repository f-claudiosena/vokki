"use client";

import { useEffect } from "react";
import { atualizarVisto } from "@/app/(app)/presenca-actions";

/** Atualiza "visto por último" ao abrir e a cada 2 min, só com a aba visível. */
export function LastSeen() {
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") atualizarVisto().catch(() => {});
    };
    tick();
    const id = setInterval(tick, 120_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return null;
}

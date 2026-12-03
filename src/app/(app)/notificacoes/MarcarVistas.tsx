"use client";

import { useEffect } from "react";
import { marcarVistas } from "./actions";

/**
 * Registra a visita ao SAIR da página: assim os itens novos continuam
 * destacados enquanto você lê, e o sino zera depois.
 */
export function MarcarVistas() {
  useEffect(() => {
    const marcar = () => marcarVistas().catch(() => {});
    const aoOcultar = () => document.visibilityState === "hidden" && marcar();
    document.addEventListener("visibilitychange", aoOcultar);
    return () => {
      document.removeEventListener("visibilitychange", aoOcultar);
      marcar();
    };
  }, []);
  return null;
}

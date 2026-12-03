"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { excluirRecado } from "./actions";

export function ApagarRecado({ id }: { id: string }) {
  const [pendente, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className="icon-btn-quiet"
      aria-label="Apagar recado"
      disabled={pendente}
      onClick={() => {
        if (!confirm("Apagar este recado?")) return;
        start(async () => {
          const r = await excluirRecado(id);
          if (r.error) alert(r.error);
          router.refresh();
        });
      }}
    >
      ×
    </button>
  );
}

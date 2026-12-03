"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * Botão que chama uma Server Action (já com os argumentos via .bind no servidor),
 * mostra o erro, se houver, e atualiza a página.
 */
export function BotaoAcao({
  acao,
  children,
  confirmar,
  className = "btn btn-secondary btn-inline btn-small",
  depois,
  rotulo,
}: {
  acao: () => Promise<{ error: string | null }>;
  children: React.ReactNode;
  confirmar?: string;
  className?: string;
  /** Para onde ir quando der certo (ex.: depois de apagar). */
  depois?: string;
  rotulo?: string;
}) {
  const [pendente, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      disabled={pendente}
      aria-label={rotulo}
      onClick={() => {
        if (confirmar && !confirm(confirmar)) return;
        start(async () => {
          const r = await acao();
          if (r.error) {
            alert(r.error);
            return;
          }
          if (depois) router.push(depois);
          router.refresh();
        });
      }}
    >
      {pendente ? "…" : children}
    </button>
  );
}

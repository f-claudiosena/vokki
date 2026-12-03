"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/** <form> que chama uma Server Action, mostra o erro e (opcionalmente) se limpa. */
export function FormAcao({
  acao,
  children,
  className,
  limpar,
  rotulo,
}: {
  acao: (fd: FormData) => Promise<{ error: string | null }>;
  children: (pendente: boolean) => React.ReactNode;
  className?: string;
  limpar?: boolean;
  rotulo?: string;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();

  return (
    <form
      ref={form}
      className={className}
      aria-label={rotulo}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setErro(null);
        start(async () => {
          const r = await acao(fd);
          if (r?.error) return setErro(r.error);
          if (limpar) {
            form.current?.reset();
            form.current?.querySelectorAll<HTMLElement>("[contenteditable]").forEach((el) => (el.innerHTML = ""));
          }
          router.refresh();
        });
      }}
    >
      {children(pendente)}
      {erro && <p className="auth-error" role="alert">{erro}</p>}
    </form>
  );
}

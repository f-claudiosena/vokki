"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  aceitarAmizade,
  desfazerAmizade,
  pedirAmizade,
  removerPedido,
} from "@/app/(app)/amigos/actions";

type Status = "nenhuma" | "enviado" | "recebido" | "amigos";

/** Botões de amizade conforme a situação atual. */
export function FriendButton({ outro, status, pedidoId }: { outro: string; status: Status; pedidoId?: string }) {
  const [pendente, start] = useTransition();
  const router = useRouter();

  const rodar = (fn: () => Promise<{ error: string | null }>, confirmar?: string) => {
    if (confirmar && !confirm(confirmar)) return;
    start(async () => {
      const r = await fn();
      if (r.error) alert(r.error);
      router.refresh();
    });
  };

  if (status === "nenhuma")
    return (
      <button className="btn btn-primary btn-inline" disabled={pendente} onClick={() => rodar(() => pedirAmizade(outro))}>
        {pendente ? "Enviando…" : "Adicionar amigo"}
      </button>
    );

  if (status === "enviado")
    return (
      <button
        className="btn btn-secondary btn-inline"
        disabled={pendente}
        onClick={() => rodar(() => removerPedido(pedidoId!), "Cancelar o pedido de amizade?")}
      >
        {pendente ? "…" : "Pedido enviado · cancelar"}
      </button>
    );

  if (status === "recebido")
    return (
      <span className="btn-row">
        <button className="btn btn-primary btn-inline" disabled={pendente} onClick={() => rodar(() => aceitarAmizade(pedidoId!))}>
          Aceitar
        </button>
        <button className="btn btn-secondary btn-inline" disabled={pendente} onClick={() => rodar(() => removerPedido(pedidoId!))}>
          Recusar
        </button>
      </span>
    );

  return (
    <button
      className="btn btn-secondary btn-inline"
      disabled={pendente}
      onClick={() => rodar(() => desfazerAmizade(outro), "Desfazer a amizade?")}
    >
      {pendente ? "…" : "Amigos · desfazer"}
    </button>
  );
}

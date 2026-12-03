import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Relacao =
  | { status: "nenhuma" }
  | { status: "enviado" | "recebido" | "amigos"; id: string };

type Linha = { id: string; requester_id: string; addressee_id: string; status: string; created_at?: string };

/** IDs dos amigos aceitos (em qualquer direção do pedido). */
export async function friendIds(supabase: SupabaseClient, me: string): Promise<string[]> {
  const { data } = await supabase
    .from("friends")
    .select("requester_id, addressee_id")
    .eq("status", "accepted")
    .or(`requester_id.eq.${me},addressee_id.eq.${me}`);
  const ids = new Set((data ?? []).map((f) => (f.requester_id === me ? f.addressee_id : f.requester_id)));
  return [...ids];
}

/** Situação da amizade entre mim e outra pessoa. Tolera linhas duplicadas antigas. */
export async function relacao(supabase: SupabaseClient, me: string, outro: string): Promise<Relacao> {
  const { data } = await supabase
    .from("friends")
    .select("id, requester_id, addressee_id, status")
    .or(
      `and(requester_id.eq.${me},addressee_id.eq.${outro}),and(requester_id.eq.${outro},addressee_id.eq.${me})`
    );
  const linhas = (data ?? []) as Linha[];
  const aceita = linhas.find((l) => l.status === "accepted");
  if (aceita) return { status: "amigos", id: aceita.id };
  const recebida = linhas.find((l) => l.status === "pending" && l.addressee_id === me);
  if (recebida) return { status: "recebido", id: recebida.id };
  const enviada = linhas.find((l) => l.status === "pending" && l.requester_id === me);
  if (enviada) return { status: "enviado", id: enviada.id };
  return { status: "nenhuma" };
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

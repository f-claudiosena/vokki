"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { relacao, UUID } from "@/lib/friends";

type Resultado = { error: string | null };

async function sessao() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, me: user?.id ?? null };
}

function atualizar(outro?: string) {
  revalidatePath("/amigos");
  revalidatePath("/notificacoes");
  if (outro) revalidatePath(`/perfil/${outro}`);
  revalidatePath("/", "layout"); // contador do sino
}

/** Envia pedido. Se a outra pessoa já tinha me pedido, aceita na hora. */
export async function pedirAmizade(outro: string): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  if (!UUID.test(outro) || outro === me) return { error: "Pessoa inválida." };

  const atual = await relacao(supabase, me, outro);
  if (atual.status === "amigos" || atual.status === "enviado") return { error: null };
  if (atual.status === "recebido") {
    const { error } = await supabase.from("friends").update({ status: "accepted" }).eq("id", atual.id);
    atualizar(outro);
    return { error: error ? "Não foi possível aceitar o pedido." : null };
  }

  const { error } = await supabase
    .from("friends")
    .insert([{ requester_id: me, addressee_id: outro, status: "pending" }]);
  atualizar(outro);
  return { error: error ? "Não foi possível enviar o pedido." : null };
}

/** Aceita um pedido que EU recebi. */
export async function aceitarAmizade(pedidoId: string): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const { data, error } = await supabase
    .from("friends")
    .update({ status: "accepted" })
    .eq("id", pedidoId)
    .eq("addressee_id", me)
    .eq("status", "pending")
    .select("requester_id")
    .maybeSingle();
  atualizar(data?.requester_id);
  return { error: error ? "Não foi possível aceitar." : null };
}

/** Recusa um pedido recebido ou cancela um pedido enviado. */
export async function removerPedido(pedidoId: string): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const { error } = await supabase
    .from("friends")
    .delete()
    .eq("id", pedidoId)
    .eq("status", "pending")
    .or(`requester_id.eq.${me},addressee_id.eq.${me}`);
  atualizar();
  return { error: error ? "Não foi possível remover o pedido." : null };
}

/** Desfaz a amizade (apaga todas as linhas entre as duas pessoas). */
export async function desfazerAmizade(outro: string): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  if (!UUID.test(outro)) return { error: "Pessoa inválida." };
  const { error } = await supabase
    .from("friends")
    .delete()
    .or(
      `and(requester_id.eq.${me},addressee_id.eq.${outro}),and(requester_id.eq.${outro},addressee_id.eq.${me})`
    );
  atualizar(outro);
  return { error: error ? "Não foi possível desfazer a amizade." : null };
}

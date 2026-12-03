"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isEmptyHTML, sanitizeHTML } from "@/lib/sanitize";
import { UUID } from "@/lib/friends";

type Resultado = { error: string | null };

export async function enviarRecado(para: string, html: string): Promise<Resultado> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };
  if (!UUID.test(para)) return { error: "Escolha para quem enviar." };
  if (para === user.id) return { error: "Você não pode mandar recado para si mesmo." };

  const content = sanitizeHTML(html).slice(0, 10_000);
  if (isEmptyHTML(content)) return { error: "Escreva uma mensagem." };

  const { data: destino } = await supabase.from("profiles").select("id").eq("id", para).maybeSingle();
  if (!destino) return { error: "Essa pessoa não existe mais." };

  const { error } = await supabase.from("recados").insert([{ sender_id: user.id, receiver_id: para, content }]);
  if (error) return { error: "Não foi possível enviar o recado." };
  revalidatePath("/recados");
  revalidatePath("/notificacoes");
  return { error: null };
}

/** Quem enviou ou quem recebeu pode apagar o recado. */
export async function excluirRecado(id: string): Promise<Resultado> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };
  const { error } = await supabase
    .from("recados")
    .delete()
    .eq("id", id)
    .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);
  if (error) return { error: "Não foi possível apagar." };
  revalidatePath("/recados");
  return { error: null };
}

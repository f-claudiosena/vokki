"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { UUID } from "@/lib/friends";

type Resultado = { error: string | null };

/** Bloqueia: desfaz amizade/pedidos e impede recados, pedidos e comentários entre os dois. */
export async function bloquear(outro: string): Promise<Resultado> {
  if (!UUID.test(outro)) return { error: "Pessoa inválida." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };
  if (outro === user.id) return { error: "Você não pode bloquear a si mesmo." };

  const { error } = await supabase.from("bloqueios").insert([{ quem: user.id, bloqueado: outro }]);
  if (error && error.code !== "23505") return { error: "Não foi possível bloquear." };
  await supabase.from("friends").delete().or(
    `and(requester_id.eq.${user.id},addressee_id.eq.${outro}),and(requester_id.eq.${outro},addressee_id.eq.${user.id})`
  );
  revalidatePath(`/perfil/${outro}`);
  revalidatePath("/inicio");
  revalidatePath("/recados");
  revalidatePath("/amigos");
  return { error: null };
}

export async function desbloquear(outro: string): Promise<Resultado> {
  if (!UUID.test(outro)) return { error: "Pessoa inválida." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };
  const { error } = await supabase.from("bloqueios").delete().eq("quem", user.id).eq("bloqueado", outro);
  if (error) return { error: "Não foi possível desbloquear." };
  revalidatePath(`/perfil/${outro}`);
  revalidatePath("/conta");
  return { error: null };
}

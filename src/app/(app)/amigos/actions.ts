"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function acceptFriend(requestId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("friends").update({ status: "accepted" }).eq("id", requestId);
  revalidatePath("/amigos");
}

export async function addFriend(targetId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  // Se já existe um pedido reverso, aceita direto
  const { data: reverseReq } = await supabase
    .from("friends")
    .select("*")
    .eq("requester_id", targetId)
    .eq("addressee_id", user.id)
    .maybeSingle();

  if (reverseReq) {
    await supabase.from("friends").update({ status: "accepted" }).eq("id", reverseReq.id);
  } else {
    await supabase
      .from("friends")
      .insert([{ requester_id: user.id, addressee_id: targetId, status: "pending" }]);
  }
  revalidatePath("/amigos");
}
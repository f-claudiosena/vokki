"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function sendRecado(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const receiverId = String(formData.get("receiver_id") || "");
  const content = String(formData.get("content") || "");
  if (!receiverId || !content.trim()) return;

  await supabase
    .from("recados")
    .insert([{ sender_id: user.id, receiver_id: receiverId, content }]);

  revalidatePath("/recados");
}
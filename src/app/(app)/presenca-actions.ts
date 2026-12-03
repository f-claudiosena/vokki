"use server";

import { createClient } from "@/lib/supabase/server";

export async function atualizarVisto() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("profiles").update({ last_seen: new Date().toISOString() }).eq("id", user.id);
}

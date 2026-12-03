import type { SupabaseClient } from "@supabase/supabase-js";

/** IDs das pessoas que eu bloqueei (o conteúdo delas fica oculto para mim). */
export async function meusBloqueios(supabase: SupabaseClient, me: string): Promise<Set<string>> {
  const { data } = await supabase.from("bloqueios").select("bloqueado").eq("quem", me);
  return new Set((data ?? []).map((b) => b.bloqueado as string));
}

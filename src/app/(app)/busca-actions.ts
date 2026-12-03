"use server";

import { createClient } from "@/lib/supabase/server";

export type ResultadoBusca = {
  pessoas: { id: string; name: string; avatar_url: string | null }[];
  comunidades: { id: string; name: string; cover_url: string | null }[];
};

/** Escapa os curingas do ILIKE (% e _) para que o termo seja buscado literalmente. */
function literal(termo: string) {
  return termo.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export async function buscar(termo: string): Promise<ResultadoBusca> {
  const t = termo.trim().slice(0, 60);
  if (t.length < 2) return { pessoas: [], comunidades: [] };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { pessoas: [], comunidades: [] };

  const padrao = `%${literal(t)}%`;
  const [pessoas, comunidades] = await Promise.all([
    supabase.from("profiles").select("id, name, avatar_url").ilike("name", padrao).neq("id", user.id).limit(5),
    supabase.from("communities").select("id, name, cover_url").ilike("name", padrao).limit(5),
  ]);
  return { pessoas: pessoas.data ?? [], comunidades: comunidades.data ?? [] };
}

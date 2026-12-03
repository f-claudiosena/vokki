import "server-only";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

export const COOKIE_VISTO = "vokki_notif_visto";

/** Momento da última visita às notificações (padrão: 7 dias atrás). */
export async function ultimaVisita(): Promise<string> {
  const valor = (await cookies()).get(COOKIE_VISTO)?.value;
  if (valor && !isNaN(Date.parse(valor))) return new Date(valor).toISOString();
  return new Date(Date.now() - 7 * 864e5).toISOString();
}

/** Quantas novidades mostrar no sino. */
export async function contarNovidades(supabase: SupabaseClient, me: string): Promise<number> {
  const desde = await ultimaVisita();
  const [pedidos, recados, comentarios] = await Promise.all([
    supabase.from("friends").select("id", { count: "exact", head: true })
      .eq("addressee_id", me).eq("status", "pending"),
    supabase.from("recados").select("id", { count: "exact", head: true })
      .eq("receiver_id", me).gt("created_at", desde),
    supabase.from("comments").select("id, posts!inner(user_id)", { count: "exact", head: true })
      .eq("posts.user_id", me).neq("user_id", me).gt("created_at", desde),
  ]);
  return (pedidos.count ?? 0) + (recados.count ?? 0) + (comentarios.count ?? 0);
}

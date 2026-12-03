import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";

export type Profile = {
  id: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
  profile_display: "facetas" | "mundo" | null;
  joined_topics: string[] | null;
  last_seen: string | null;
  created_at: string;
};

const TENTATIVAS = 5;

/** Nome desejado: o informado no cadastro, o do Google ou o início do e-mail. */
function nomeDesejado(user: User): string {
  const meta = user.user_metadata ?? {};
  const candidato = (meta.name || meta.full_name || meta.user_name || user.email?.split("@")[0] || "usuario") as string;
  return candidato.trim().slice(0, 40) || "usuario";
}

/**
 * Garante que o usuário logado tenha um perfil.
 *
 * Corrige um bug da versão antiga: ela criava o perfil sempre com o início do e-mail
 * (ignorando o nome do cadastro) e, se esse nome já existisse, o usuário ficava preso
 * na tela de login. Aqui usamos o nome escolhido e, em caso de conflito com
 * `unique_username`, acrescentamos um sufixo numérico.
 */
export async function ensureProfile(supabase: SupabaseClient, user: User): Promise<Profile | null> {
  const { data: existente } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (existente) return existente as Profile;

  const base = nomeDesejado(user);
  for (let i = 0; i < TENTATIVAS; i++) {
    const name = i === 0 ? base : `${base.slice(0, 34)}${Math.floor(1000 + Math.random() * 9000)}`;
    const { data, error } = await supabase
      .from("profiles")
      .insert({ id: user.id, name, bio: "", joined_topics: [] })
      .select("*")
      .single();
    if (!error) return data as Profile;
    if (error.code === "23505" && /name|username/i.test(error.message)) continue; // nome em uso
    if (error.code === "23505") {
      // outro request criou o perfil ao mesmo tempo
      const { data: criado } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      return (criado as Profile) ?? null;
    }
    console.error("Falha ao criar perfil:", error.message);
    return null;
  }
  return null;
}

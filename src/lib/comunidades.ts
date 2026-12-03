import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Privacidade = "publica" | "moderada" | "privada";
export type Papel = "owner" | "moderator" | "member" | "pending" | "banned" | null;
export type Regra = "todos" | "membros" | "moderadores";

export type Comunidade = {
  id: string;
  creator_id: string;
  name: string;
  description: string | null;
  cover_url: string | null;
  background_url: string | null;
  is_adult: boolean | null;
  privacy: Privacidade;
  theme_color: string | null;
  created_at: string;
  rules: string;
  perm_topicos: Regra;
  perm_enquetes: Regra;
  perm_eventos: Regra;
  perm_responder: Regra;
};

export const PAPEL_ROTULO: Record<string, string> = {
  owner: "Dono",
  moderator: "Moderador",
  member: "Membro",
  pending: "Aguardando aprovação",
  banned: "Banido",
};

export const PRIVACIDADE_ROTULO: Record<Privacidade, string> = {
  publica: "Pública",
  moderada: "Moderada",
  privada: "Privada",
};

export const PRIVACIDADE_AJUDA: Record<Privacidade, string> = {
  publica: "Qualquer pessoa vê e entra na hora.",
  moderada: "Qualquer pessoa vê; para participar, um moderador aprova.",
  privada: "Só membros veem o conteúdo; a entrada precisa de aprovação.",
};

/** Mesma regra da função vokki_pode do banco, para decidir o que mostrar. */
export function pode(com: Comunidade, papel: Papel, regra: Regra): boolean {
  if (papel === "banned" || papel === "pending") return false;
  const mod = papel === "owner" || papel === "moderator";
  if (regra === "moderadores") return mod;
  if (regra === "membros") return mod || papel === "member";
  return com.privacy !== "privada" || mod || papel === "member";
}

export const ehMod = (p: Papel) => p === "owner" || p === "moderator";
export const ehMembro = (p: Papel) => ehMod(p) || p === "member";

/** Carrega a comunidade e o meu papel nela. */
export async function contexto(supabase: SupabaseClient, id: string, me: string) {
  const [{ data: com }, { data: linha }] = await Promise.all([
    supabase.from("communities").select("*").eq("id", id).maybeSingle(),
    supabase.from("community_members").select("role").eq("community_id", id).eq("user_id", me).maybeSingle(),
  ]);
  if (!com) return null;
  const c = {
    rules: "",
    perm_topicos: "membros",
    perm_enquetes: "membros",
    perm_eventos: "moderadores",
    perm_responder: "membros",
    ...com,
  } as Comunidade;
  const papel: Papel = c.creator_id === me ? "owner" : ((linha?.role as Papel) ?? null);
  const podeVer = c.privacy !== "privada" || ehMembro(papel);
  return { com: c, papel, podeVer };
}

/** Mensagem amigável a partir do erro de uma função do banco. */
export function erroRpc(e: { message?: string; code?: string } | null): string | null {
  if (!e) return null;
  if (e.code === "PGRST202" || /function .* does not exist|Could not find the function/i.test(e.message ?? "")) {
    return "Recurso ainda não ativado no banco (falta rodar o SQL da fase 3).";
  }
  return e.message || "Algo deu errado.";
}

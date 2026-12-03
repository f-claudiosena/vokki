"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { arquivoDe } from "@/lib/storage";

export type ExcluirState = { error: string | null };

/**
 * Exclui a conta: primeiro os arquivos de imagem da pessoa (o Storage só deixa
 * o dono apagar), depois tudo no banco numa transação (vokki_excluir_minha_conta).
 */
export async function excluirConta(_prev: ExcluirState, fd: FormData): Promise<ExcluirState> {
  if (String(fd.get("confirmar") ?? "").trim().toUpperCase() !== "EXCLUIR") {
    return { error: "Digite EXCLUIR para confirmar." };
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const me = user.id;

  const [galeria, posts, facetas, perfil] = await Promise.all([
    supabase.from("gallery_items").select("image_url").eq("user_id", me),
    supabase.from("posts").select("image_url").eq("user_id", me).not("image_url", "is", null),
    supabase.from("facetas").select("image_url").eq("user_id", me).not("image_url", "is", null),
    supabase.from("profiles").select("avatar_url").eq("id", me).maybeSingle(),
  ]);
  const urls = [
    ...(galeria.data ?? []).map((r) => r.image_url),
    ...(posts.data ?? []).map((r) => r.image_url),
    ...(facetas.data ?? []).map((r) => r.image_url),
  ];
  const daGaleria = urls.map((u) => arquivoDe(u, "gallery")).filter((x): x is string => !!x);
  const avatar = arquivoDe(perfil.data?.avatar_url, "avatars");

  const falhou = { error: "Não foi possível excluir a conta agora. Tente de novo ou peça pelo e-mail de contato da Política de Privacidade." };

  // 1) Ensaio: o banco faz a exclusão completa e desfaz. Se algo impediria, paramos aqui, sem perder nada.
  const ensaio = await supabase.rpc("vokki_excluir_minha_conta", { p_simular: true });
  if (!ensaio.error?.message.includes("simulacao_ok")) return falhou;

  // 2) Arquivos de imagem (precisa ser antes: depois a sessão deixa de existir).
  if (daGaleria.length) await supabase.storage.from("gallery").remove(daGaleria);
  if (avatar) await supabase.storage.from("avatars").remove([avatar]);

  // 3) Exclusão de verdade.
  const { error } = await supabase.rpc("vokki_excluir_minha_conta", { p_simular: false });
  if (error) return falhou;
  await supabase.auth.signOut();
  redirect("/login?conta=excluida");
}

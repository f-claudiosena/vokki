"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isEmptyHTML, sanitizeHTML } from "@/lib/sanitize";
import { lerTags, novoCodigo, participa } from "@/lib/rodas";
import { erroRpc } from "@/lib/comunidades";

type Resultado = { error: string | null };

async function sessao() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, me: user?.id ?? null };
}

export async function criarRoda(fd: FormData): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const title = String(fd.get("title") ?? "").trim().slice(0, 120);
  if (title.length < 3) return { error: "Dê um título com pelo menos 3 letras." };
  const linha = {
    user_id: me,
    title,
    description: String(fd.get("description") ?? "").trim().slice(0, 1000),
    is_public: fd.get("visibilidade") === "publica",
    tags: lerTags(String(fd.get("tags") ?? "")),
  };

  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const { data, error } = await supabase.from("topics").insert([{ ...linha, code: novoCodigo() }]).select("id").single();
    if (!error && data) {
      revalidatePath("/rabiscos");
      redirect(`/rabiscos/${data.id}`);
    }
    if (error?.code !== "23505") {
      return { error: /column .* does not exist|schema cache/i.test(error?.message ?? "")
        ? "Recurso ainda não ativado no banco (falta rodar o SQL da fase 3)."
        : "Não foi possível criar o rabisco." };
    }
  }
  return { error: "Não foi possível gerar um código. Tente de novo." };
}

export async function entrarPorCodigo(fd: FormData): Promise<Resultado> {
  const { supabase } = await sessao();
  const codigo = String(fd.get("codigo") ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(codigo)) return { error: "O código tem 6 letras ou números." };
  const { data, error } = await supabase.rpc("vokki_entrar_roda", { p_codigo: codigo });
  if (error) return { error: erroRpc(error) };
  revalidatePath("/rabiscos");
  redirect(`/rabiscos/${data}`);
}

export async function enviarMensagem(roda: string, fd: FormData): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const content = sanitizeHTML(String(fd.get("content") ?? "")).slice(0, 10_000);
  if (isEmptyHTML(content)) return { error: "Escreva alguma coisa." };

  let personagem: string | null = String(fd.get("faceta") ?? "") || null;
  if (personagem) {
    const { data } = await supabase.from("facetas").select("id").eq("id", personagem).eq("user_id", me).maybeSingle();
    if (!data) personagem = null;
  }
  const { error } = await supabase
    .from("messages")
    .insert([{ topic_id: roda, user_id: me, author_character_id: personagem, content }]);
  if (error) {
    return { error: /null value.*author_character_id/i.test(error.message)
      ? "Escolha uma faceta (falar como você mesmo exige o SQL da fase 3)."
      : "Não foi possível enviar." };
  }
  revalidatePath(`/rabiscos/${roda}`);
  return { error: null };
}

export async function apagarMensagem(roda: string, id: string): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const { data, error } = await supabase.from("messages").delete().eq("id", id).eq("user_id", me).select("id");
  if (error || !data?.length) return { error: "Não foi possível apagar." };
  revalidatePath(`/rabiscos/${roda}`);
  return { error: null };
}

export async function alternarVisibilidade(roda: string, publica: boolean): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const { data, error } = await supabase.from("topics").update({ is_public: publica }).eq("id", roda).eq("user_id", me).select("id");
  if (error || !data?.length) return { error: "Não foi possível mudar." };
  revalidatePath(`/rabiscos/${roda}`);
  revalidatePath("/rabiscos");
  return { error: null };
}

export async function apagarRoda(roda: string): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const { data: dono } = await supabase.from("topics").select("id").eq("id", roda).eq("user_id", me).maybeSingle();
  if (!dono) return { error: "Só quem criou pode apagar." };
  await supabase.from("messages").delete().eq("topic_id", roda);
  const { error } = await supabase.from("topics").delete().eq("id", roda).eq("user_id", me);
  if (error) return { error: "Não foi possível apagar o rabisco." };
  revalidatePath("/rabiscos");
  return { error: null };
}

export async function sairRoda(roda: string): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const { data: perfil } = await supabase.from("profiles").select("joined_topics").eq("id", me).single();
  if (!participa(perfil?.joined_topics, roda)) return { error: null };
  const restantes = (perfil!.joined_topics as unknown[]).filter((t) => String(t) !== String(roda));
  const { error } = await supabase.from("profiles").update({ joined_topics: restantes }).eq("id", me);
  if (error) return { error: "Não foi possível sair." };
  revalidatePath("/rabiscos");
  return { error: null };
}

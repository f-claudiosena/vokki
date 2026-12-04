"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isEmptyHTML, sanitizeHTML } from "@/lib/sanitize";
import { LIMITES, lerLink, type Musica } from "@/lib/musica";

type Resultado = { error: string | null };
const TIPOS_IMG: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
const REACOES = ["like", "dislike", "fire"] as const;

async function sessao() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, me: user?.id ?? null };
}

function arquivoDoStorage(url: string | null | undefined) {
  const nome = url?.split("/gallery/").pop();
  return nome && nome !== url ? decodeURIComponent(nome) : null;
}

export async function publicarPost(formData: FormData): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada. Entre novamente." };

  const content = sanitizeHTML(String(formData.get("content") ?? "")).slice(0, 20_000);
  const imagem = formData.get("image");
  const temImagem = imagem instanceof File && imagem.size > 0;
  const visibilidade = formData.get("visibilidade") === "publico" ? "publico" : "amigos";

  const lida = lerMusica(formData);
  if ("error" in lida) return lida;
  const musica = lida.musica;
  if (isEmptyHTML(content) && !temImagem && !musica) return { error: "Escreva algo, adicione uma imagem ou uma música." };

  let image_url: string | null = null;
  if (temImagem) {
    const ext = TIPOS_IMG[imagem.type];
    if (!ext) return { error: "Formato de imagem não suportado." };
    if (imagem.size > 5 * 1024 * 1024) return { error: "A imagem passa de 5 MB." };
    const path = `post_${me}_${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("gallery").upload(path, imagem, { contentType: imagem.type });
    if (error) return { error: "Não foi possível enviar a imagem." };
    image_url = supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl;
  }

  const basico = { user_id: me, content: isEmptyHTML(content) ? "" : content, image_url };
  let { error } = await supabase.from("posts").insert([{ ...basico, visibilidade, musica }]);
  // Banco sem as colunas novas (sql/20261207_feed_musica.sql ainda não rodado).
  let inativo = false;
  if (error && colunaFaltando(error)) {
    if (musica || visibilidade === "publico") inativo = true;
    else ({ error } = await supabase.from("posts").insert([basico]));
  }
  if (error) {
    const arq = arquivoDoStorage(image_url);
    if (arq) await supabase.storage.from("gallery").remove([arq]);
    if (inativo) return { error: "Música e posts públicos ainda não foram ativados no banco." };
    return { error: "Não foi possível publicar." };
  }
  revalidatePath("/inicio");
  return { error: null };
}

const colunaFaltando = (e: { code?: string; message?: string }) =>
  e.code === "PGRST204" || e.code === "42703" || /column .* does not exist|could not find the .* column/i.test(e.message ?? "");

/** Lê os campos de música do formulário. Sem título, o post não tem música. */
function lerMusica(fd: FormData): { musica: Musica | null } | { error: string } {
  const campo = (n: string) => String(fd.get(n) ?? "").replace(/\r\n?/g, "\n").trim();
  const titulo = campo("musica_titulo");
  const artista = campo("musica_artista");
  const trecho = campo("musica_trecho").replace(/\n{3,}/g, "\n\n");
  const link = campo("musica_link");
  if (!titulo) {
    if (artista || trecho || link) return { error: "Informe o nome da música." };
    return { musica: null };
  }
  if (titulo.length > LIMITES.titulo) return { error: `O nome da música pode ter até ${LIMITES.titulo} caracteres.` };
  if (artista.length > LIMITES.artista) return { error: `O nome do artista pode ter até ${LIMITES.artista} caracteres.` };
  if (trecho.length > LIMITES.trecho) return { error: `O trecho da letra pode ter até ${LIMITES.trecho} caracteres.` };
  const musica: Musica = { titulo };
  if (artista) musica.artista = artista;
  if (trecho) musica.trecho = trecho;
  if (link) {
    const lido = lerLink(link);
    if (!lido) return { error: "Link não reconhecido. Use o link de uma música do Spotify, YouTube ou Deezer." };
    musica.fonte = lido.fonte;
    musica.faixa = lido.faixa;
  }
  return { musica };
}

export async function excluirPost(postId: string): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const { data: post } = await supabase
    .from("posts").select("image_url").eq("id", postId).eq("user_id", me).maybeSingle();
  if (!post) return { error: "Post não encontrado." };
  const { error } = await supabase.from("posts").delete().eq("id", postId).eq("user_id", me);
  if (error) return { error: "Não foi possível excluir." };
  const arq = arquivoDoStorage(post.image_url);
  if (arq) await supabase.storage.from("gallery").remove([arq]);
  revalidatePath("/inicio");
  return { error: null };
}

/**
 * Liga/desliga uma reação. "Curti" e "não curti" se excluem;
 * o fogo é independente. Remove duplicatas antigas do mesmo tipo.
 */
export async function reagir(postId: string, tipo: string): Promise<Resultado> {
  if (!REACOES.includes(tipo as (typeof REACOES)[number])) return { error: "Reação inválida." };
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };

  const { data: minhas } = await supabase
    .from("reactions").select("id, type").eq("post_id", postId).eq("user_id", me);
  const mesmas = (minhas ?? []).filter((r) => r.type === tipo).map((r) => r.id);

  if (mesmas.length) {
    await supabase.from("reactions").delete().in("id", mesmas);
  } else {
    const oposta = tipo === "like" ? "dislike" : tipo === "dislike" ? "like" : null;
    const remover = (minhas ?? []).filter((r) => r.type === oposta).map((r) => r.id);
    if (remover.length) await supabase.from("reactions").delete().in("id", remover);
    const { error } = await supabase.from("reactions").insert([{ post_id: postId, user_id: me, type: tipo }]);
    if (error) return { error: "Não foi possível reagir." };
  }
  revalidatePath("/inicio");
  return { error: null };
}

export async function comentar(postId: string, texto: string): Promise<Resultado> {
  const content = texto.trim().slice(0, 1000);
  if (!content) return { error: "Escreva um comentário." };
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  // Comentários são texto puro: o React escapa na exibição.
  const { error } = await supabase.from("comments").insert([{ post_id: postId, user_id: me, content }]);
  if (error) return { error: "Não foi possível comentar." };
  revalidatePath("/inicio");
  return { error: null };
}

export async function excluirComentario(id: string): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const { error } = await supabase.from("comments").delete().eq("id", id).eq("user_id", me);
  if (error) return { error: "Não foi possível excluir." };
  revalidatePath("/inicio");
  return { error: null };
}

/** Republica sempre o post original (nunca um repost de repost) e só uma vez. */
export async function repostar(postId: string): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const { data: alvo } = await supabase
    .from("posts").select("id, parent_post_id, user_id").eq("id", postId).maybeSingle();
  if (!alvo) return { error: "Post não encontrado." };
  const original = alvo.parent_post_id ?? alvo.id;

  const { data: ja } = await supabase
    .from("posts").select("id").eq("user_id", me).eq("parent_post_id", original).limit(1);
  if (ja?.length) return { error: "Você já republicou este post." };

  const { error } = await supabase.from("posts").insert([{ user_id: me, content: "", parent_post_id: original }]);
  if (error) return { error: "Não foi possível republicar." };
  revalidatePath("/inicio");
  return { error: null };
}

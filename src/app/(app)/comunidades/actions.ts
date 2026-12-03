"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isEmptyHTML, safeHexColor, sanitizeHTML } from "@/lib/sanitize";
import { erroRpc } from "@/lib/comunidades";

type Resultado = { error: string | null };
const TIPOS_IMG: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
const PRIV = ["publica", "moderada", "privada"];
const REGRAS = ["membros", "moderadores"];

async function sessao() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, me: user?.id ?? null };
}

const atualizar = (id: string) => revalidatePath(`/comunidades/${id}`, "layout");

async function subirImagem(
  supabase: Awaited<ReturnType<typeof createClient>>,
  arquivo: FormDataEntryValue | null,
  prefixo: string
): Promise<{ url?: string; error?: string }> {
  if (!(arquivo instanceof File) || arquivo.size === 0) return {};
  const ext = TIPOS_IMG[arquivo.type];
  if (!ext) return { error: "Formato de imagem não suportado." };
  if (arquivo.size > 3 * 1024 * 1024) return { error: "Cada imagem pode ter até 3 MB." };
  const path = `${prefixo}_${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("gallery").upload(path, arquivo, { contentType: arquivo.type });
  if (error) return { error: "Não foi possível enviar a imagem." };
  return { url: supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl };
}

function lerCampos(fd: FormData) {
  const privacy = String(fd.get("privacy"));
  const regra = (k: string, padrao: string, extra: string[] = []) => {
    const v = String(fd.get(k) ?? padrao);
    return [...REGRAS, ...extra].includes(v) ? v : padrao;
  };
  return {
    name: String(fd.get("name") ?? "").trim().slice(0, 80),
    description: String(fd.get("description") ?? "").trim().slice(0, 2000),
    privacy: PRIV.includes(privacy) ? privacy : "publica",
    is_adult: fd.get("is_adult") === "on",
    theme_color: safeHexColor(String(fd.get("theme_color") ?? "")),
    rules: sanitizeHTML(String(fd.get("rules") ?? "")).slice(0, 10_000),
    perm_topicos: regra("perm_topicos", "membros"),
    perm_enquetes: regra("perm_enquetes", "membros"),
    perm_eventos: regra("perm_eventos", "moderadores"),
    perm_responder: regra("perm_responder", "membros", ["todos"]),
  };
}

export async function criarComunidade(fd: FormData): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const campos = lerCampos(fd);
  if (campos.name.length < 3) return { error: "O nome precisa de pelo menos 3 letras." };
  if (isEmptyHTML(campos.rules)) campos.rules = "";

  const capa = await subirImagem(supabase, fd.get("cover"), `community_cover_${me}`);
  if (capa.error) return { error: capa.error };
  const fundo = await subirImagem(supabase, fd.get("background"), `community_bg_${me}`);
  if (fundo.error) return { error: fundo.error };

  const { data, error } = await supabase
    .from("communities")
    .insert([{ ...campos, creator_id: me, cover_url: capa.url ?? null, background_url: fundo.url ?? null }])
    .select("id")
    .single();
  if (error || !data) {
    return { error: /column .* does not exist|schema cache/i.test(error?.message ?? "")
      ? "Recurso ainda não ativado no banco (falta rodar o SQL da fase 3)."
      : "Não foi possível criar a comunidade." };
  }
  await supabase.from("community_members").insert([{ community_id: data.id, user_id: me, role: "owner" }]);
  revalidatePath("/comunidades");
  redirect(`/comunidades/${data.id}`);
}

export async function salvarComunidade(id: string, fd: FormData): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const campos = lerCampos(fd);
  if (campos.name.length < 3) return { error: "O nome precisa de pelo menos 3 letras." };
  if (isEmptyHTML(campos.rules)) campos.rules = "";

  const extra: Record<string, string | null> = {};
  const capa = await subirImagem(supabase, fd.get("cover"), `community_cover_${me}`);
  if (capa.error) return { error: capa.error };
  if (capa.url) extra.cover_url = capa.url;
  const fundo = await subirImagem(supabase, fd.get("background"), `community_bg_${me}`);
  if (fundo.error) return { error: fundo.error };
  if (fundo.url) extra.background_url = fundo.url;
  if (fd.get("remover_fundo") === "on") extra.background_url = null;

  const { data, error } = await supabase
    .from("communities")
    .update({ ...campos, ...extra })
    .eq("id", id)
    .eq("creator_id", me)
    .select("id");
  if (error) return { error: "Não foi possível salvar." };
  if (!data?.length) return { error: "Só o dono pode mudar as configurações." };
  atualizar(id);
  return { error: null };
}

export async function entrarComunidade(id: string): Promise<Resultado> {
  const { supabase } = await sessao();
  const { error } = await supabase.rpc("vokki_entrar_comunidade", { p_com: id });
  atualizar(id);
  return { error: erroRpc(error) };
}

export async function sairComunidade(id: string): Promise<Resultado> {
  const { supabase } = await sessao();
  const { error } = await supabase.rpc("vokki_sair_comunidade", { p_com: id });
  atualizar(id);
  return { error: erroRpc(error) };
}

export async function moderarMembro(id: string, usuario: string, acao: string): Promise<Resultado> {
  const { supabase } = await sessao();
  const { error } = await supabase.rpc("vokki_moderar_membro", { p_com: id, p_user: usuario, p_acao: acao });
  atualizar(id);
  return { error: erroRpc(error) };
}

export async function criarTopico(id: string, fd: FormData): Promise<Resultado> {
  const { supabase, me } = await sessao();
  if (!me) return { error: "Sessão expirada." };
  const tipo = String(fd.get("tipo"));
  const conteudo = sanitizeHTML(String(fd.get("content") ?? "")).slice(0, 30_000);
  const evento = String(fd.get("event_date") ?? "");
  const prazo = String(fd.get("poll_closes_at") ?? "");
  const fuso = String(fd.get("fuso") ?? "-03:00");
  const comFuso = (v: string) => (v ? new Date(`${v}:00${/^[+-]\d{2}:\d{2}$/.test(fuso) ? fuso : "-03:00"}`).toISOString() : null);

  const { data, error } = await supabase.rpc("vokki_criar_topico", {
    p_com: id,
    p_tipo: tipo,
    p_titulo: String(fd.get("title") ?? ""),
    p_conteudo: isEmptyHTML(conteudo) ? "" : conteudo,
    p_evento: comFuso(evento),
    p_opcoes: fd.getAll("opcao").map((o) => String(o).trim()).filter(Boolean).slice(0, 12),
    p_multipla: fd.get("poll_multiple") === "on",
    p_prazo: comFuso(prazo),
  });
  if (error) return { error: erroRpc(error) };
  atualizar(id);
  redirect(`/comunidades/${id}/t/${data}`);
}

export async function responderTopico(id: string, topico: string, fd: FormData): Promise<Resultado> {
  const { supabase } = await sessao();
  const conteudo = sanitizeHTML(String(fd.get("content") ?? "")).slice(0, 20_000);
  if (isEmptyHTML(conteudo)) return { error: "Escreva uma resposta." };
  const { error } = await supabase.rpc("vokki_responder", { p_topico: topico, p_conteudo: conteudo });
  atualizar(id);
  return { error: erroRpc(error) };
}

export async function moderarTopico(id: string, topico: string, acao: string): Promise<Resultado> {
  const { supabase } = await sessao();
  const { error } = await supabase.rpc("vokki_moderar_topico", { p_topico: topico, p_acao: acao });
  atualizar(id);
  return { error: erroRpc(error) };
}

export async function apagarResposta(id: string, resposta: string): Promise<Resultado> {
  const { supabase } = await sessao();
  const { error } = await supabase.rpc("vokki_apagar_resposta", { p_resposta: resposta });
  atualizar(id);
  return { error: erroRpc(error) };
}

export async function votar(id: string, opcao: string): Promise<Resultado> {
  const { supabase } = await sessao();
  const { error } = await supabase.rpc("vokki_votar", { p_opcao: opcao });
  atualizar(id);
  return { error: erroRpc(error) };
}

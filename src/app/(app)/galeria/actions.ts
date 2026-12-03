"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type GalleryFormState = { error: string | null; ok?: number };

const TIPOS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
const LIMITE = 5 * 1024 * 1024;

export async function addGalleryItem(
  _prev: GalleryFormState,
  formData: FormData
): Promise<GalleryFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada. Entre novamente." };

  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return { error: "Escolha uma imagem." };
  const ext = TIPOS[file.type];
  if (!ext) return { error: "Formato não suportado. Use JPG, PNG, WEBP ou GIF." };
  if (file.size > LIMITE) return { error: "A imagem passa de 5 MB." };

  const description = String(formData.get("description") || "").trim().slice(0, 500);
  // Nome único: evita que dois envios no mesmo milissegundo se sobrescrevam.
  const path = `mundo_${user.id}_${crypto.randomUUID()}.${ext}`;

  const { error: upErr } = await supabase.storage
    .from("gallery")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (upErr) return { error: "Não foi possível enviar a imagem. Tente de novo." };

  const imageUrl = supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl;
  const { error } = await supabase
    .from("gallery_items")
    .insert([{ user_id: user.id, image_url: imageUrl, description }]);
  if (error) {
    await supabase.storage.from("gallery").remove([path]);
    return { error: "A imagem subiu, mas não foi salva na galeria. Tente de novo." };
  }

  revalidatePath("/galeria");
  return { error: null, ok: Date.now() };
}

export async function deleteGalleryItem(itemId: string): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };

  const { data: item } = await supabase
    .from("gallery_items")
    .select("image_url")
    .eq("id", itemId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!item) return { error: "Imagem não encontrada." };

  const { error } = await supabase.from("gallery_items").delete().eq("id", itemId).eq("user_id", user.id);
  if (error) return { error: "Não foi possível excluir." };

  const arquivo = String(item.image_url).split("/gallery/").pop();
  if (arquivo) await supabase.storage.from("gallery").remove([decodeURIComponent(arquivo)]);

  revalidatePath("/galeria");
  return { error: null };
}

export type GalleryComment = {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  author: { name: string; avatar_url: string | null } | null;
};

export async function listGalleryComments(itemId: string): Promise<GalleryComment[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("gallery_comments")
    .select("id, content, created_at, user_id, author:profiles!gallery_comments_user_id_fkey(name, avatar_url)")
    .eq("gallery_item_id", itemId)
    .order("created_at", { ascending: true });
  return (data ?? []) as unknown as GalleryComment[];
}

export async function addGalleryComment(itemId: string, content: string): Promise<{ error: string | null }> {
  const texto = content.trim().slice(0, 1000);
  if (!texto) return { error: "Escreva algo." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };
  const { error } = await supabase
    .from("gallery_comments")
    .insert([{ gallery_item_id: itemId, user_id: user.id, content: texto }]);
  return { error: error ? "Não foi possível comentar." : null };
}

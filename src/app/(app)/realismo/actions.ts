"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addRealismo(
  prevState: { error: string | null },
  formData: FormData
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };

  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const image = formData.get("image") as File | null;

  if (!title) return { error: "Título é obrigatório." };
  if (!image) return { error: "Imagem é obrigatória." };

  const { error: upErr } = await supabase.storage
    .from("realismo")
    .upload(`realismo_${user.id}_${Date.now()}.jpg`, image, { upsert: true });
  if (upErr) return { error: upErr.message };

  const imageUrl = supabase.storage.from("realismo").getPublicUrl(`realismo_${user.id}_${Date.now()}.jpg`).data.publicUrl;

  const { error } = await supabase
    .from("realismos")
    .insert([{ user_id: user.id, title, description, image_url: imageUrl }]);
  if (error) return { error: error.message };

  revalidatePath("/realismo");
  return { error: null };
}

export async function getRealismos() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("realismos")
    .select("*")
    .order("created_at", { ascending: false });
  return { data, error };
}
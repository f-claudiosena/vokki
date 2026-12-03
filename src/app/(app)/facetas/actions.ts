"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type FacetaFormState = {
  error: string | null;
};

type SheetBlock = { name: string; type: "item" | "personagem"; image_url: string | null };

async function uploadIfPresent(
  supabase: Awaited<ReturnType<typeof createClient>>,
  file: File | null,
  prefix: string,
  userId: string
) {
  if (!file || file.size === 0) return null;
  const path = `${prefix}_${userId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await supabase.storage
    .from("gallery")
    .upload(path, file, { upsert: true, contentType: "image/jpeg" });
  if (error) throw new Error(error.message);
  return supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl;
}

// Lê os blocos do FormData. Cada bloco manda 4 campos com o MESMO nome
// (block_name, block_type, block_image, block_existing_image) — o
// FormData preserva a ordem de inserção, então dá pra zipar os arrays
// pelo índice sem precisar de um id por linha.
async function parseBlocks(
  supabase: Awaited<ReturnType<typeof createClient>>,
  formData: FormData,
  userId: string
): Promise<SheetBlock[]> {
  const names = formData.getAll("block_name") as string[];
  const types = formData.getAll("block_type") as string[];
  const images = formData.getAll("block_image") as File[];
  const existing = formData.getAll("block_existing_image") as string[];

  const blocks: SheetBlock[] = [];
  for (let i = 0; i < names.length; i++) {
    const name = (names[i] || "").trim();
    if (!name) continue;
    let imageUrl: string | null = existing[i] || null;
    const file = images[i];
    if (file && file.size > 0) {
      imageUrl = await uploadIfPresent(supabase, file, "block", userId);
    }
    blocks.push({
      name,
      type: types[i] === "personagem" ? "personagem" : "item",
      image_url: imageUrl,
    });
  }
  return blocks;
}

export async function createFaceta(
  _prevState: FacetaFormState,
  formData: FormData
): Promise<FacetaFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada, entre novamente." };

  const name = String(formData.get("name") || "").trim();
  if (!name) return { error: "Preencha o nome." };

  const mainImage = formData.get("image") as File | null;
  if (!mainImage || mainImage.size === 0) return { error: "Envie uma imagem principal." };

  const hasSheet = formData.get("has_sheet") === "true";

  try {
    const imageUrl = await uploadIfPresent(supabase, mainImage, "faceta", user.id);

    const payload: Record<string, unknown> = { user_id: user.id, name, image_url: imageUrl, has_sheet: hasSheet };
    if (hasSheet) {
      payload.sheet_bio = String(formData.get("sheet_bio") || "");
      payload.sheet_blocks = await parseBlocks(supabase, formData, user.id);
    }

    const { data: inserted, error } = await supabase
      .from("facetas")
      .insert([payload])
      .select("id")
      .single();

    if (error) {
      // Mensagem customizada pela trigger de limite (20 personagens)
      // já vem pronta pra mostrar ao usuário.
      return { error: error.message };
    }

    revalidatePath("/facetas");
    redirect(`/facetas/${inserted.id}`);
  } catch (err) {
    if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
    return { error: err instanceof Error ? err.message : "Erro ao enviar imagem." };
  }
}

export async function updateFaceta(
  facetaId: string,
  _prevState: FacetaFormState,
  formData: FormData
): Promise<FacetaFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada, entre novamente." };

  const name = String(formData.get("name") || "").trim();
  if (!name) return { error: "Preencha o nome." };

  const mainImage = formData.get("image") as File | null;
  const hasSheet = formData.get("has_sheet") === "true";

  try {
    const payload: Record<string, unknown> = { name, has_sheet: hasSheet };

    const newImageUrl = await uploadIfPresent(supabase, mainImage, "faceta", user.id);
    if (newImageUrl) payload.image_url = newImageUrl;

    if (hasSheet) {
      payload.sheet_bio = String(formData.get("sheet_bio") || "");
      payload.sheet_blocks = await parseBlocks(supabase, formData, user.id);
    } else {
      payload.sheet_bio = null;
      payload.sheet_blocks = [];
    }

    const { error } = await supabase
      .from("facetas")
      .update(payload)
      .eq("id", facetaId)
      .eq("user_id", user.id);

    if (error) return { error: error.message };

    revalidatePath(`/facetas/${facetaId}`);
    revalidatePath("/facetas");
    redirect(`/facetas/${facetaId}`);
  } catch (err) {
    if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
    return { error: err instanceof Error ? err.message : "Erro ao enviar imagem." };
  }
}

export async function deleteFaceta(facetaId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.from("facetas").delete().eq("id", facetaId).eq("user_id", user.id);

  revalidatePath("/facetas");
  redirect("/facetas");
}

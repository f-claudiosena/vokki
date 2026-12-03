"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createCommunity(
  prevState: { error: string | null },
  formData: FormData
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };

  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const type = formData.get("type") as "publica" | "moderada" | "privada";
  const cover = formData.get("cover") as File | null;

  if (!name) return { error: "Nome é obrigatório." };
  if (!type) return { error: "Tipo é obrigatório." };

  let coverUrl = null;
  if (cover) {
    const { error: upErr } = await supabase.storage
      .from("communities")
      .upload(`cover_${user.id}_${Date.now()}.jpg`, cover, { upsert: true });
    if (upErr) return { error: upErr.message };
    coverUrl = supabase.storage.from("communities").getPublicUrl(`cover_${user.id}_${Date.now()}.jpg`).data.publicUrl;
  }

  const { data: community, error } = await supabase
    .from("communities")
    .insert([{ name, description, type, cover_url: coverUrl, owner_id: user.id }])
    .select()
    .single();

  if (error) return { error: error.message };

  // Add owner as member
  await supabase.from("community_members").insert([
    { community_id: community.id, user_id: user.id, role: "owner" },
  ]);

  revalidatePath("/comunidades");
  return { error: null };
}

export async function joinCommunity(communityId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("community_members").insert([
    { community_id: communityId, user_id: user.id, role: "member" },
  ]);
  revalidatePath("/comunidades");
}

export async function leaveCommunity(communityId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("community_members").delete().eq("community_id", communityId).eq("user_id", user.id);
  revalidatePath("/comunidades");
}

export async function getCommunities() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("communities")
    .select("*, community_members(count)")
    .order("created_at", { ascending: false });
  return { data, error };
}

export async function getCommunity(communityId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("communities")
    .select("*, community_members(count)")
    .eq("id", communityId)
    .single();
  return { data, error };
}
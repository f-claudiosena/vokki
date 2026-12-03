"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type EditProfileState = {
  error: string | null;
  success: boolean;
};

export async function updateProfile(
  _prevState: EditProfileState,
  formData: FormData
): Promise<EditProfileState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada, entre novamente.", success: false };

  const name = String(formData.get("name") || "").trim();
  const bio = String(formData.get("bio") || "");
  const profileDisplay = String(formData.get("profileDisplay") || "facetas");
  const avatarFile = formData.get("avatar") as File | null;

  if (!name) return { error: "O nome não pode ficar vazio.", success: false };

  let avatarUrl: string | undefined;
  if (avatarFile && avatarFile.size > 0) {
    const path = `avatar_${user.id}_${Date.now()}.jpg`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, avatarFile, { upsert: true, contentType: "image/jpeg" });
    if (uploadError) return { error: "Erro ao enviar imagem: " + uploadError.message, success: false };
    avatarUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      name,
      bio,
      profile_display: profileDisplay,
      ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
    })
    .eq("id", user.id);

  if (updateError) {
    if (updateError.message.includes("unique_username")) {
      return { error: "Este nome de usuário já está em uso.", success: false };
    }
    return { error: "Erro ao salvar: " + updateError.message, success: false };
  }

  revalidatePath("/", "layout");
  return { error: null, success: true };
}

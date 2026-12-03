import { createClient } from "@/lib/supabase/server";
import { EditProfileForm } from "./EditProfileForm";

export default async function EditarPerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, bio, avatar_url, profile_display")
    .eq("id", user!.id)
    .single();

  if (!profile) return null;

  return (
    <div>
      <div className="view-header">
        <div className="view-title">Editar perfil</div>
      </div>
      <EditProfileForm profile={profile} />
    </div>
  );
}

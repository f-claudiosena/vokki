import Link from "next/link";
import { sanitizeHTML } from "@/lib/sanitize";
import { createClient } from "@/lib/supabase/server";

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user!.id)
    .single();

  if (!profile) return null;

  const { data: facetas } = await supabase
    .from("facetas")
    .select("id, name, image_url, has_sheet")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="view-header">
        <div className="view-title">Seu perfil</div>
        <Link href="/perfil/editar" className="btn btn-secondary" style={{ width: "auto" }}>
          Editar perfil
        </Link>
      </div>

      <div className="profile-card">
        <div className="profile-top">
          <div className="profile-avatar">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatar_url} alt={profile.name} />
            ) : (
              <div className="profile-avatar-placeholder">
                {profile.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="profile-info">
            <h2>{profile.name}</h2>
            <div className="meta">
              membro desde{" "}
              {new Date(profile.created_at).toLocaleDateString("pt-BR", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </div>
          </div>
        </div>
        {profile.bio ? (
          <div
            className="profile-bio"
            dangerouslySetInnerHTML={{ __html: sanitizeHTML(profile.bio) }}
          />
        ) : (
          <div className="profile-bio empty">Sem bio ainda.</div>
        )}
      </div>

      <div
        style={{
          marginTop: "2rem",
          marginBottom: "1rem",
          fontFamily: "var(--font-serif)",
          fontSize: "1.4rem",
          fontWeight: 500,
        }}
      >
        Personagens (Facetas)
      </div>
      <div className="gallery-grid">
        {(facetas ?? []).map((f) => (
          <Link key={f.id} href={`/facetas/${f.id}`} className="gallery-card">
            <div className="gallery-card-image">
              {f.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.image_url} alt={f.name} />
              ) : (
                <div className="gallery-card-image-placeholder">
                  {f.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="gallery-card-info">
              <div className="gallery-card-name">{f.name}</div>
              <div className="gallery-card-meta">{f.has_sheet ? "com ficha" : "personagem"}</div>
            </div>
          </Link>
        ))}
        {facetas && facetas.length === 0 && (
          <p style={{ color: "var(--ink-soft)" }}>Nenhum personagem criado.</p>
        )}
      </div>
    </div>
  );
}

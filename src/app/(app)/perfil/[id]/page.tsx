import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sanitizeHTML } from "@/lib/sanitize";
import { formatDate } from "@/lib/format";
import { addFriend, acceptFriend } from "../../amigos/actions";

export default async function PerfilUsuarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: targetProfile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !targetProfile) notFound();
  if (targetProfile.id === user!.id) {
    return (
      <div>
        <div className="view-header">
          <div className="view-title">Seu perfil</div>
        </div>
        <p style={{ color: "var(--ink-soft)" }}>
          Este é o seu próprio perfil.{" "}
          <Link href="/perfil" className="back-btn" style={{ marginLeft: "0.5rem" }}>
            Ver meu perfil
          </Link>
        </p>
      </div>
    );
  }

  const { data: f1 } = await supabase
    .from("friends")
    .select("*")
    .eq("requester_id", user!.id)
    .eq("addressee_id", id)
    .maybeSingle();
  const { data: f2 } = await supabase
    .from("friends")
    .select("*")
    .eq("requester_id", id)
    .eq("addressee_id", user!.id)
    .maybeSingle();
  const friendship = f1 || f2;

  const showMundo = targetProfile.profile_display === "mundo";

  let displaySectionHTML = <></>;
  if (showMundo) {
    const { data: galleryItems } = await supabase
      .from("gallery_items")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: false });
    displaySectionHTML = (
      <>
        <div
          style={{
            marginTop: "2rem",
            marginBottom: "1rem",
            fontFamily: "var(--font-serif)",
            fontSize: "1.4rem",
            fontWeight: 500,
          }}
        >
          Seu mundo
        </div>
        {galleryItems && galleryItems.length > 0 ? (
          <div className="profile-display-grid mundo-mode">
            {galleryItems.map((g) => (
              <Link key={g.id} href={`/galeria?img=${g.id}`} className="gallery-card-mundo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.image_url} alt="" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>Nenhuma imagem na galeria.</p>
          </div>
        )}
      </>
    );
  } else {
    const { data: facetas } = await supabase
      .from("facetas")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: false });
    displaySectionHTML = (
      <>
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
        {facetas && facetas.length > 0 ? (
          <div className="profile-display-grid facetas-mode">
            {facetas.map((f) => (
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
                  <div className="gallery-card-meta">
                    {f.has_sheet ? "com ficha" : "personagem"}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>Nenhum personagem criado.</p>
          </div>
        )}
      </>
    );
  }

  let actionsHTML = <></>;
  if (!friendship) {
    actionsHTML = (
      <form action={addFriend.bind(null, id)}>
        <button className="btn btn-primary" style={{ width: "auto" }}>
          Adicionar
        </button>
      </form>
    );
  } else if (friendship.status === "pending") {
    if (friendship.requester_id === user!.id) {
      actionsHTML = (
        <button className="btn btn-secondary" disabled>
          Pedido enviado
        </button>
      );
    } else {
      actionsHTML = (
        <form action={acceptFriend.bind(null, friendship.id)}>
          <button className="btn btn-primary" style={{ width: "auto" }}>
            Aceitar
          </button>
        </form>
      );
    }
  } else if (friendship.status === "accepted") {
    actionsHTML = (
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <button className="btn btn-secondary" disabled>
          Amigos
        </button>
        <Link href={`/recados?para=${id}`} className="btn btn-primary" style={{ width: "auto" }}>
          Enviar recado
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="view-header">
        <div className="view-title">Perfil</div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
          <Link href="/amigos" className="btn btn-secondary" style={{ width: "auto" }}>
            ← Voltar
          </Link>
          {actionsHTML}
        </div>
      </div>

      <div className="profile-card">
        <div className="profile-top">
          <div className="profile-avatar">
            {targetProfile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={targetProfile.avatar_url} alt={targetProfile.name} />
            ) : (
              <div className="profile-avatar-placeholder">
                {targetProfile.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="profile-info">
            <h2>{targetProfile.name}</h2>
            <div className="meta">membro desde {formatDate(targetProfile.created_at)}</div>
          </div>
        </div>
        {targetProfile.bio ? (
          <div
            className="profile-bio"
            dangerouslySetInnerHTML={{ __html: sanitizeHTML(targetProfile.bio) }}
          />
        ) : (
          <div className="profile-bio empty">Sem bio ainda.</div>
        )}
      </div>

      {displaySectionHTML}
    </div>
  );
}
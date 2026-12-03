import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeImageUrl, sanitizeHTML } from "@/lib/sanitize";
import { formatDate } from "@/lib/format";
import { relacao, UUID } from "@/lib/friends";
import { Avatar } from "@/components/Avatar";
import { FriendButton } from "@/components/FriendButton";

export default async function PerfilUsuarioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (id === user!.id) redirect("/perfil");

  const { data: perfil } = await supabase
    .from("profiles")
    .select("id, name, bio, avatar_url, profile_display, last_seen, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!perfil) notFound();

  const mundo = perfil.profile_display === "mundo";
  const [rel, vitrine] = await Promise.all([
    relacao(supabase, user!.id, id),
    mundo
      ? supabase.from("gallery_items").select("id, image_url, description").eq("user_id", id)
          .order("created_at", { ascending: false }).limit(9)
      : supabase.from("facetas").select("id, name, image_url, has_sheet").eq("user_id", id)
          .order("created_at", { ascending: false }),
  ]);

  const visto = perfil.last_seen ? new Date(perfil.last_seen) : null;
  const online = visto && Date.now() - visto.getTime() < 5 * 60_000;

  return (
    <div>
      <div className="profile-card">
        <div className="profile-top">
          <Avatar src={perfil.avatar_url} name={perfil.name} size={110} className="profile-avatar" />
          <div className="profile-info">
            <h2>{perfil.name}</h2>
            <div className="meta">
              {online ? <span className="online-dot">online agora</span>
                : visto ? `visto em ${formatDate(perfil.last_seen)}` : null}
              {" · "}membro desde {formatDate(perfil.created_at)}
            </div>
            <div className="btn-row profile-actions">
              <FriendButton outro={id} status={rel.status} pedidoId={"id" in rel ? rel.id : undefined} />
              <Link href={`/recados?para=${id}`} className="btn btn-secondary btn-inline">Enviar recado</Link>
              <Link href={`/galeria?u=${id}`} className="btn btn-secondary btn-inline">Galeria</Link>
            </div>
          </div>
        </div>
        {perfil.bio ? (
          <div className="profile-bio" dangerouslySetInnerHTML={{ __html: sanitizeHTML(perfil.bio) }} />
        ) : (
          <div className="profile-bio empty">Sem bio ainda.</div>
        )}
      </div>

      <h2 className="section-title">{mundo ? "Mundo" : "Personagens (Facetas)"}</h2>
      {!vitrine.data?.length ? (
        <div className="empty-state">
          <p>{mundo ? "Nenhuma imagem na galeria." : "Nenhum personagem criado."}</p>
        </div>
      ) : mundo ? (
        <div className="profile-display-grid mundo-mode">
          {(vitrine.data as { id: string; image_url: string; description: string | null }[]).map((g) => {
            const src = safeImageUrl(g.image_url);
            return (
              <Link key={g.id} href={`/galeria?u=${id}`} className="gallery-card-mundo">
                {src && <img src={src} alt={g.description || ""} loading="lazy" />}
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="profile-display-grid facetas-mode">
          {(vitrine.data as { id: string; name: string; image_url: string | null; has_sheet: boolean }[]).map((f) => {
            const src = safeImageUrl(f.image_url);
            return (
              <Link key={f.id} href={`/facetas/${f.id}`} className="gallery-card">
                <div className="gallery-card-image">
                  {src ? <img src={src} alt={f.name} loading="lazy" />
                    : <div className="gallery-card-image-placeholder">{f.name.charAt(0).toUpperCase()}</div>}
                </div>
                <div className="gallery-card-info">
                  <div className="gallery-card-name">{f.name}</div>
                  <div className="gallery-card-meta">{f.has_sheet ? "com ficha" : "personagem"}</div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

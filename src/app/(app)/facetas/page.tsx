import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function FacetasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: facetas, error } = await supabase
    .from("facetas")
    .select("id, name, image_url, has_sheet")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="view-header">
        <div className="view-title">Facetas</div>
        <Link href="/facetas/nova" className="btn btn-primary" style={{ width: "auto" }}>
          + Criar personagem
        </Link>
      </div>

      {error && <p className="auth-error">Erro ao carregar: {error.message}</p>}

      <div className="gallery-grid">
        {(facetas ?? []).map((faceta) => (
          <Link
            key={faceta.id}
            href={`/facetas/${faceta.id}`}
            className="gallery-card"
          >
            <div className="gallery-card-image">
              {faceta.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={faceta.image_url} alt={faceta.name} />
              ) : (
                <div className="gallery-card-image-placeholder">
                  {faceta.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="gallery-card-name">{faceta.name}</div>
          </Link>
        ))}

        {facetas && facetas.length === 0 && (
          <p style={{ color: "var(--ink-soft)" }}>
            Nenhum personagem criado ainda.
          </p>
        )}
      </div>
    </div>
  );
}

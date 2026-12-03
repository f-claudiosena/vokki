import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sanitizeHTML } from "@/lib/sanitize";
import { deleteFaceta } from "../actions";

export default async function FacetaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: faceta } = await supabase
    .from("facetas")
    .select("*")
    .eq("id", id)
    .single();

  if (!faceta) notFound();

  const isOwner = faceta.user_id === user!.id;
  const boundDelete = deleteFaceta.bind(null, faceta.id);

  return (
    <div>
      <div className="view-header">
        <div className="view-title">Personagem</div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {isOwner && (
            <>
              <Link href={`/facetas/${faceta.id}/editar`} className="btn btn-secondary" style={{ width: "auto" }}>
                Editar
              </Link>
              <form action={boundDelete}>
                <button
                  type="submit"
                  className="btn btn-secondary"
                  style={{ width: "auto", color: "var(--danger)" }}
                >
                  Excluir
                </button>
              </form>
            </>
          )}
          <Link href="/facetas" className="btn btn-secondary" style={{ width: "auto" }}>
            ← Voltar
          </Link>
        </div>
      </div>

      <div className="profile-card">
        <div className="profile-top">
          <div className="profile-avatar square">
            {faceta.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={faceta.image_url} alt={faceta.name} />
            ) : (
              <div className="profile-avatar-placeholder">
                {faceta.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="profile-info">
            <h2>{faceta.name}</h2>
            <div className="meta">{faceta.has_sheet ? "Ficha completa" : "Personagem"}</div>
          </div>
        </div>

        {faceta.has_sheet && faceta.sheet_bio ? (
          <div
            className="profile-bio"
            dangerouslySetInnerHTML={{ __html: sanitizeHTML(faceta.sheet_bio) }}
          />
        ) : (
          <div className="profile-bio empty">Sem descrição na ficha.</div>
        )}
      </div>

      {faceta.has_sheet && faceta.sheet_blocks && faceta.sheet_blocks.length > 0 && (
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
            Blocos & Itens
          </div>
          <div className="sheet-blocks-grid">
            {faceta.sheet_blocks.map(
              (b: { name: string; type: string; image_url: string | null }, i: number) => (
                <div className="sheet-block-card" key={i}>
                  <div className="sheet-block-img">
                    {b.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={b.image_url} alt={b.name} />
                    ) : (
                      <div className="gallery-card-image-placeholder">
                        {b.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="sheet-block-name">{b.name}</div>
                  <div className="sheet-block-type">
                    {b.type === "personagem" ? "Personagem" : "Item"}
                  </div>
                </div>
              )
            )}
          </div>
        </>
      )}
    </div>
  );
}

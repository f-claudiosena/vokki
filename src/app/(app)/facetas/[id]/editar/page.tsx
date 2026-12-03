import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FacetaForm } from "../../FacetaForm";
import { updateFaceta } from "../../actions";

export default async function EditarFacetaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: faceta } = await supabase.from("facetas").select("*").eq("id", id).single();
  if (!faceta) notFound();
  if (faceta.user_id !== user!.id) redirect(`/facetas/${id}`);

  const boundAction = updateFaceta.bind(null, id);

  return (
    <div>
      <div className="view-header">
        <div className="view-title">Editar personagem</div>
      </div>
      <FacetaForm action={boundAction} existing={faceta} cta="Salvar alterações" />
    </div>
  );
}

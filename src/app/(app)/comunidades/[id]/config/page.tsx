import { createClient } from "@/lib/supabase/server";
import { contexto } from "@/lib/comunidades";
import { ComunidadeForm } from "../../ComunidadeForm";
import { salvarComunidade } from "../../actions";

export default async function ConfigComunidadePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { com, papel } = (await contexto(supabase, id, user!.id))!;

  if (papel !== "owner") {
    return <div className="empty-state"><h3>Só o dono</h3><p>Apenas o dono muda as configurações da comunidade.</p></div>;
  }

  return (
    <ComunidadeForm
      editando
      salvar={salvarComunidade.bind(null, id)}
      inicial={{
        name: com.name,
        description: com.description ?? "",
        privacy: com.privacy,
        is_adult: !!com.is_adult,
        theme_color: com.theme_color ?? "#a8893f",
        rules: com.rules ?? "",
        perm_topicos: com.perm_topicos,
        perm_enquetes: com.perm_enquetes,
        perm_eventos: com.perm_eventos,
        perm_responder: com.perm_responder,
        cover_url: com.cover_url,
        background_url: com.background_url,
      }}
    />
  );
}

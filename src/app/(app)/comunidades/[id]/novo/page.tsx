import { createClient } from "@/lib/supabase/server";
import { contexto, pode } from "@/lib/comunidades";
import { criarTopico } from "../../actions";
import { TopicoForm } from "./TopicoForm";

export default async function NovoTopicoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { com, papel } = (await contexto(supabase, id, user!.id))!;

  const tipos = (
    [
      ["topico", com.perm_topicos],
      ["enquete", com.perm_enquetes],
      ["evento", com.perm_eventos],
    ] as const
  )
    .filter(([, regra]) => pode(com, papel, regra))
    .map(([t]) => t);

  if (!tipos.length) {
    return (
      <div className="empty-state">
        <h3>Sem permissão</h3>
        <p>{papel === null ? "Participe da comunidade para publicar." : "Nesta comunidade, só moderadores publicam."}</p>
      </div>
    );
  }
  return <TopicoForm tipos={[...tipos]} criar={criarTopico.bind(null, id)} />;
}

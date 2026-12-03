import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { aceiteValido, IDADE_MINIMA } from "@/lib/site";
import { AceiteForm } from "./AceiteForm";
import { sairDaConta } from "./actions";

export const metadata = { title: "Boas-vindas · Vokki" };

export default async function BemVindoPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const meta = user.user_metadata ?? {};
  if (!meta.vokki_menor && aceiteValido(meta.vokki_aceite)) redirect("/inicio");

  const jaAceitou = !!meta.vokki_aceite;

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand">
          <div className="brand-mark">Vokki</div>
          <div className="brand-tagline">ideias · simples · sua</div>
        </div>
        {meta.vokki_menor ? (
          <div className="aceite-texto">
            <h1 className="aceite-titulo">Acesso não permitido</h1>
            <p>O Vokki é só para maiores de {IDADE_MINIMA} anos.</p>
          </div>
        ) : (
          <>
            <div className="aceite-texto">
              <h1 className="aceite-titulo">{jaAceitou ? "Os termos mudaram" : "Antes de começar"}</h1>
              <p>
                O Vokki é uma comunidade para maiores de {IDADE_MINIMA} anos. Confirme sua idade e
                aceite as regras para continuar.
              </p>
            </div>
            <AceiteForm />
          </>
        )}
        <form action={sairDaConta}>
          <button type="submit" className="btn btn-secondary aceite-sair">Sair</button>
        </form>
      </div>
    </div>
  );
}

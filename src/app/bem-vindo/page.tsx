import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { aceiteValido, IDADE_MINIMA } from "@/lib/site";
import { situacaoIdade } from "@/lib/idade";
import { AceiteForm } from "./AceiteForm";
import { AvisoExplicito } from "@/components/AvisoExplicito";
import { sairDaConta } from "./actions";

export const metadata = { title: "Boas-vindas · Vokki" };

export default async function BemVindoPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const meta = user.user_metadata ?? {};
  const situacao = await situacaoIdade(supabase, user);
  const termosOk = aceiteValido(meta.vokki_aceite);
  if (situacao === "maior" && termosOk) redirect("/inicio");

  const jaAceitou = !!meta.vokki_aceite;
  const pedirIdade = situacao === "pendente";

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand">
          <div className="brand-mark">Vokki</div>
          <div className="brand-tagline">ideias · simples · sua</div>
        </div>
        {situacao === "menor" ? (
          <div className="aceite-texto">
            <h1 className="aceite-titulo">Acesso não permitido</h1>
            <p>O Vokki é só para maiores de {IDADE_MINIMA} anos.</p>
            <p>Se você acha que isso é um engano, escreva para o contato que aparece nos Termos de uso.</p>
          </div>
        ) : (
          <>
            <div className="aceite-texto">
              <h1 className="aceite-titulo">{pedirIdade ? "Antes de começar" : jaAceitou ? "Os termos mudaram" : "Antes de começar"}</h1>
              <p>
                {pedirIdade
                  ? `O Vokki é uma comunidade para maiores de ${IDADE_MINIMA} anos. Confirme sua idade${termosOk ? "" : " e aceite as regras"} para continuar.`
                  : "Leia e aceite a nova versão das regras para continuar."}
              </p>
              {pedirIdade && (
                <p className="search-hint">
                  Informe a data verdadeira: se for menor de {IDADE_MINIMA}, a conta fica bloqueada e não dá para trocar
                  depois. Informar idade falsa viola os Termos e leva à exclusão da conta.
                </p>
              )}
            </div>
            <AvisoExplicito variante="entrada" />
            <AceiteForm pedirIdade={pedirIdade} pedirTermos={!termosOk} />
          </>
        )}
        <form action={sairDaConta}>
          <button type="submit" className="btn btn-secondary aceite-sair">Sair</button>
        </form>
      </div>
    </div>
  );
}

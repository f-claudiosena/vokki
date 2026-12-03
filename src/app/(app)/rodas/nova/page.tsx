import Link from "next/link";
import { NOMES } from "@/lib/nomes";
import { NovaRodaForm } from "./NovaRodaForm";

export const metadata = { title: `Nova ${NOMES.rodas.singular} · Vokki` };

export default function NovaRodaPage() {
  return (
    <div>
      <div className="view-header">
        <div>
          <div className="view-title">Nova {NOMES.rodas.singular}</div>
          <div className="view-subtitle">Um espaço curto de conversa sobre um assunto.</div>
        </div>
        <Link href="/rodas" className="btn btn-secondary btn-inline">Cancelar</Link>
      </div>
      <NovaRodaForm />
    </div>
  );
}

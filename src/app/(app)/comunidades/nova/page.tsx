import Link from "next/link";
import { ComunidadeForm } from "../ComunidadeForm";
import { criarComunidade } from "../actions";

export const metadata = { title: "Nova comunidade · Vokki" };

export default function NovaComunidadePage() {
  return (
    <div>
      <div className="view-header">
        <div>
          <div className="view-title">Nova comunidade</div>
          <div className="view-subtitle">Você será o dono e poderá nomear moderadores depois.</div>
        </div>
        <Link href="/comunidades" className="btn btn-secondary btn-inline">Cancelar</Link>
      </div>
      <ComunidadeForm salvar={criarComunidade} />
    </div>
  );
}

import { FacetaForm } from "../FacetaForm";
import { createFaceta } from "../actions";

export default function NovaFacetaPage() {
  return (
    <div>
      <div className="view-header">
        <div className="view-title">Novo personagem</div>
      </div>
      <FacetaForm action={createFaceta} cta="Criar personagem" />
    </div>
  );
}

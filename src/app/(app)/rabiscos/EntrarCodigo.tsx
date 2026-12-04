"use client";

import { FormAcao } from "@/components/FormAcao";
import { entrarPorCodigo } from "./actions";

export function EntrarCodigo() {
  return (
    <FormAcao acao={entrarPorCodigo} className="codigo-form" rotulo="Entrar com código">
      {(pendente) => (
        <div className="codigo-linha">
          <input name="codigo" className="form-input codigo-input" placeholder="CÓDIGO" maxLength={6} required
            aria-label="Código do rabisco privado" autoCapitalize="characters" autoComplete="off" />
          <button className="btn btn-secondary btn-inline" type="submit" disabled={pendente}>
            {pendente ? "…" : "Entrar"}
          </button>
        </div>
      )}
    </FormAcao>
  );
}

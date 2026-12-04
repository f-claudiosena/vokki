"use client";

import { useActionState } from "react";
import { aceitarTermos, type AceiteState } from "./actions";

const inicial: AceiteState = { error: null };

export function AceiteForm({ pedirIdade, pedirTermos }: { pedirIdade: boolean; pedirTermos: boolean }) {
  const [state, action, pendente] = useActionState(aceitarTermos, inicial);
  const hoje = new Date().toISOString().slice(0, 10);
  return (
    <form action={action} className="auth-form">
      {pedirIdade && <div className="form-group">
        <label className="form-label" htmlFor="nascimento">Data de nascimento</label>
        <input id="nascimento" className="form-input" type="date" name="nascimento" required min="1900-01-01" max={hoje} />
        <span className="search-hint">Usada só para conferir a idade. Não guardamos a data.</span>
      </div>}
      {pedirTermos && <label className="aceite-check">
        <input type="checkbox" name="termos" required />
        <span>
          Li e aceito os <a href="/termos" target="_blank" rel="noopener">Termos de uso</a> e a{" "}
          <a href="/privacidade" target="_blank" rel="noopener">Política de Privacidade</a>.
        </span>
      </label>}
      {state.error && <p className="auth-error" role="alert">{state.error}</p>}
      <button className="btn btn-primary" type="submit" disabled={pendente}>
        {pendente ? "Salvando…" : "Continuar"}
      </button>
    </form>
  );
}

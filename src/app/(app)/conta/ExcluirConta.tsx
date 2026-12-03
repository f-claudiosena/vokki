"use client";

import { useActionState } from "react";
import { excluirConta, type ExcluirState } from "./actions";

const inicial: ExcluirState = { error: null };

export function ExcluirConta() {
  const [state, action, pendente] = useActionState(excluirConta, inicial);
  return (
    <form action={action} className="auth-form conta-excluir">
      <div className="form-group">
        <label className="form-label" htmlFor="confirmar-exclusao">Para confirmar, digite EXCLUIR</label>
        <input id="confirmar-exclusao" name="confirmar" className="form-input" autoComplete="off" required />
      </div>
      {state.error && <p className="auth-error" role="alert">{state.error}</p>}
      <button className="btn btn-primary perigo" type="submit" disabled={pendente}>
        {pendente ? "Excluindo…" : "Excluir minha conta"}
      </button>
    </form>
  );
}

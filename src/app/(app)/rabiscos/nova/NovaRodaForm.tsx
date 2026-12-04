"use client";

import { FormAcao } from "@/components/FormAcao";
import { criarRoda } from "../actions";

export function NovaRodaForm() {
  return (
    <FormAcao acao={criarRoda} className="panel form-stack" rotulo="Novo rabisco">
      {(pendente) => (
        <>
          <div className="form-group">
            <label className="form-label" htmlFor="r-titulo">Assunto</label>
            <input id="r-titulo" name="title" className="form-input" required minLength={3} maxLength={120}
              placeholder="Ex.: Qual o melhor filme de terror dos anos 80?" />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="r-desc">Descrição (opcional)</label>
            <textarea id="r-desc" name="description" className="form-input" rows={3} maxLength={1000} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="r-tags">Hashtags</label>
            <input id="r-tags" name="tags" className="form-input" placeholder="#filmes #terror #anos80" />
            <small className="search-hint">Até 6, separadas por espaço. Ajudam outras pessoas a achar a conversa.</small>
          </div>
          <fieldset>
            <legend className="form-label">Quem pode ver</legend>
            <div className="radio-cards">
              <label className="radio-card">
                <input type="radio" name="visibilidade" value="publica" defaultChecked />
                <span><strong>Público</strong><small>Aparece em Explorar e qualquer pessoa participa.</small></span>
              </label>
              <label className="radio-card">
                <input type="radio" name="visibilidade" value="privada" />
                <span><strong>Privado</strong><small>Só quem receber o código de 6 letras entra.</small></span>
              </label>
            </div>
          </fieldset>
          <div className="edit-actions">
            <button className="btn btn-primary btn-inline" type="submit" disabled={pendente}>
              {pendente ? "Criando…" : "Criar rabisco"}
            </button>
          </div>
        </>
      )}
    </FormAcao>
  );
}

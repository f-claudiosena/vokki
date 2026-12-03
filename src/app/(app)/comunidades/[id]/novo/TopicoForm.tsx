"use client";

import { useState, useTransition } from "react";
import { EditorHTML } from "@/components/EditorHTML";

type Tipo = "topico" | "enquete" | "evento";
const ROTULO: Record<Tipo, string> = { topico: "Tópico", enquete: "Enquete", evento: "Evento" };

function fusoLocal() {
  const m = -new Date().getTimezoneOffset();
  const s = m >= 0 ? "+" : "-";
  const a = Math.abs(m);
  return `${s}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
}

export function TopicoForm({
  tipos,
  criar,
}: {
  tipos: Tipo[];
  criar: (fd: FormData) => Promise<{ error: string | null }>;
}) {
  const [tipo, setTipo] = useState<Tipo>(tipos[0]);
  const [opcoes, setOpcoes] = useState(["", ""]);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("tipo", tipo);
    fd.set("fuso", fusoLocal());
    setErro(null);
    start(async () => {
      const r = await criar(fd);
      if (r?.error) setErro(r.error);
    });
  }

  return (
    <form className="panel form-stack" onSubmit={enviar}>
      {tipos.length > 1 && (
        <div className="segmented" role="radiogroup" aria-label="Tipo">
          {tipos.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={tipo === t} className={tipo === t ? "active" : ""}
              onClick={() => setTipo(t)}>
              {ROTULO[t]}
            </button>
          ))}
        </div>
      )}

      <div className="form-group">
        <label className="form-label" htmlFor="t-titulo">{tipo === "enquete" ? "Pergunta" : "Título"}</label>
        <input id="t-titulo" name="title" className="form-input" required maxLength={200} />
      </div>

      {tipo === "evento" && (
        <div className="form-group">
          <label className="form-label" htmlFor="t-data">Data e hora</label>
          <input id="t-data" name="event_date" type="datetime-local" className="form-input" required />
        </div>
      )}

      {tipo === "enquete" && (
        <fieldset className="form-group">
          <legend className="form-label">Opções</legend>
          {opcoes.map((o, i) => (
            <div className="poll-option-input-row" key={i}>
              <input name="opcao" className="form-input" value={o} maxLength={200} placeholder={`Opção ${i + 1}`}
                aria-label={`Opção ${i + 1}`} required={i < 2}
                onChange={(e) => setOpcoes((os) => os.map((x, j) => (j === i ? e.target.value : x)))} />
              {opcoes.length > 2 && (
                <button type="button" className="icon-btn-quiet" aria-label={`Remover opção ${i + 1}`}
                  onClick={() => setOpcoes((os) => os.filter((_, j) => j !== i))}>×</button>
              )}
            </div>
          ))}
          {opcoes.length < 12 && (
            <button type="button" className="btn btn-secondary btn-inline btn-small" onClick={() => setOpcoes((os) => [...os, ""])}>
              + Opção
            </button>
          )}
          <label className="check-row"><input type="checkbox" name="poll_multiple" /> Permitir votar em mais de uma opção</label>
          <div className="form-group">
            <label className="form-label" htmlFor="t-prazo">Encerra em (opcional)</label>
            <input id="t-prazo" name="poll_closes_at" type="datetime-local" className="form-input" />
          </div>
        </fieldset>
      )}

      <div className="form-group">
        <span className="form-label">{tipo === "topico" ? "Mensagem" : "Detalhes (opcional)"}</span>
        <EditorHTML name="content" rotulo="Conteúdo" placeholder="Escreva aqui…" />
      </div>

      {erro && <p className="auth-error" role="alert">{erro}</p>}
      <div className="edit-actions">
        <button type="submit" className="btn btn-primary btn-inline" disabled={pendente}>
          {pendente ? "Publicando…" : `Publicar ${ROTULO[tipo].toLowerCase()}`}
        </button>
      </div>
    </form>
  );
}

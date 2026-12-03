"use client";

import { useState, useTransition } from "react";
import { Modal } from "@/components/Modal";
import { denunciar } from "@/app/(app)/denuncias/actions";
import { MOTIVOS, ROTULO_TIPO, type TipoDenuncia } from "@/lib/denuncias";

/** Botão discreto "Denunciar" que abre o formulário de motivo. */
export function Denunciar({
  tipo,
  alvoId,
  className = "icon-btn-quiet denunciar-btn",
  texto = "Denunciar",
}: {
  tipo: TipoDenuncia;
  alvoId: string;
  className?: string;
  texto?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();

  function fechar() {
    setAberto(false);
    setErro(null);
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setAberto(true)}
        aria-label={`Denunciar ${ROTULO_TIPO[tipo].toLowerCase()}`} title="Denunciar">
        {texto}
      </button>
      <Modal open={aberto} onClose={fechar} title={`Denunciar ${ROTULO_TIPO[tipo].toLowerCase()}`}>
        {enviado ? (
          <div className="auth-form">
            <p>Obrigado. A denúncia foi enviada e será analisada. Quem você denunciou não fica sabendo.</p>
            <p className="search-hint">Se quiser, você também pode bloquear a pessoa no perfil dela.</p>
            <button type="button" className="btn btn-primary" onClick={fechar}>Fechar</button>
          </div>
        ) : (
          <form
            className="auth-form"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              setErro(null);
              start(async () => {
                const r = await denunciar(tipo, alvoId, fd);
                if (r.error) return setErro(r.error);
                setEnviado(true);
              });
            }}
          >
            <fieldset className="denuncia-motivos">
              <legend className="form-label">Qual o problema?</legend>
              {MOTIVOS.map((m) => (
                <label key={m.id} className="denuncia-motivo">
                  <input type="radio" name="motivo" value={m.id} required />
                  <span>{m.rotulo}</span>
                </label>
              ))}
            </fieldset>
            <div className="form-group">
              <label className="form-label" htmlFor={`den-${tipo}-${alvoId}`}>Detalhes (opcional)</label>
              <textarea id={`den-${tipo}-${alvoId}`} name="detalhe" className="form-input" rows={3} maxLength={1000} />
            </div>
            {erro && <p className="auth-error" role="alert">{erro}</p>}
            <button className="btn btn-primary" type="submit" disabled={pendente}>
              {pendente ? "Enviando…" : "Enviar denúncia"}
            </button>
          </form>
        )}
      </Modal>
    </>
  );
}

"use client";

import { FormAcao } from "@/components/FormAcao";
import { EditorHTML } from "@/components/EditorHTML";

export function MensagemForm({
  enviar,
  facetas,
}: {
  enviar: (fd: FormData) => Promise<{ error: string | null }>;
  facetas: { id: string; name: string }[];
}) {
  return (
    <FormAcao acao={enviar} className="panel roda-composer" limpar rotulo="Nova mensagem">
      {(pendente) => (
        <>
          <EditorHTML name="content" rotulo="Mensagem" placeholder="Escreva sua mensagem…" compacto />
          <div className="roda-composer-acoes">
            {facetas.length > 0 && (
              <label className="falar-como">
                <span>Falar como</span>
                <select name="faceta" className="form-input" defaultValue="">
                  <option value="">Eu mesmo</option>
                  {facetas.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </label>
            )}
            <button className="btn btn-primary btn-inline" type="submit" disabled={pendente}>
              {pendente ? "Enviando…" : "Enviar"}
            </button>
          </div>
        </>
      )}
    </FormAcao>
  );
}

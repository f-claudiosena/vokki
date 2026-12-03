"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EditorHTML, type EditorHTMLRef } from "@/components/EditorHTML";

export function RespostaForm({ responder }: { responder: (fd: FormData) => Promise<{ error: string | null }> }) {
  const editor = useRef<EditorHTMLRef>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();
  const router = useRouter();

  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.set("content", editor.current?.html() ?? "");
        start(async () => {
          const r = await responder(fd);
          if (r.error) return setErro(r.error);
          editor.current?.limpar();
          setErro(null);
          router.refresh();
        });
      }}
    >
      <h2 className="panel-title">Responder</h2>
      <EditorHTML ref={editor} name="content" rotulo="Sua resposta" placeholder="Escreva sua resposta…" compacto />
      {erro && <p className="auth-error" role="alert">{erro}</p>}
      <div className="edit-actions">
        <button className="btn btn-primary btn-inline" type="submit" disabled={pendente}>
          {pendente ? "Enviando…" : "Responder"}
        </button>
      </div>
    </form>
  );
}

"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { enviarRecado } from "./actions";

export function RecadoComposer({
  para,
  paraNome,
  amigos,
}: {
  para?: string;
  paraNome?: string;
  amigos: { id: string; name: string }[];
}) {
  const router = useRouter();
  const editor = useRef<HTMLDivElement>(null);
  const [destino, setDestino] = useState(para ?? "");
  const [msg, setMsg] = useState<{ tipo: "erro" | "ok"; texto: string } | null>(null);
  const [pendente, start] = useTransition();

  function cmd(c: string) {
    editor.current?.focus();
    if (c === "createLink") {
      const url = window.prompt("Endereço do link (https://…):", "https://");
      if (url && /^https?:\/\//i.test(url)) document.execCommand("createLink", false, url);
      return;
    }
    document.execCommand(c, false);
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const html = editor.current?.innerHTML ?? "";
    start(async () => {
      const r = await enviarRecado(destino, html);
      if (r.error) return setMsg({ tipo: "erro", texto: r.error });
      if (editor.current) editor.current.innerHTML = "";
      setMsg({ tipo: "ok", texto: "Recado enviado!" });
      router.refresh();
    });
  }

  return (
    <form className="panel" onSubmit={enviar}>
      <h2 className="panel-title">{paraNome ? `Recado para ${paraNome}` : "Novo recado"}</h2>

      {!para && (
        <div className="form-group">
          <label className="form-label" htmlFor="recado-para">Para</label>
          <select id="recado-para" className="form-input" value={destino} onChange={(e) => setDestino(e.target.value)} required>
            <option value="" disabled>Escolha um amigo</option>
            {amigos.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
      )}

      <div className="toolbar" role="toolbar" aria-label="Formatação">
        <button type="button" className="tool-btn" onClick={() => cmd("bold")} aria-label="Negrito"><b>B</b></button>
        <button type="button" className="tool-btn" onClick={() => cmd("italic")} aria-label="Itálico"><i>I</i></button>
        <button type="button" className="tool-btn" onClick={() => cmd("underline")} aria-label="Sublinhado"><u>U</u></button>
        <div className="tool-divider" />
        <button type="button" className="tool-btn" onClick={() => cmd("insertUnorderedList")}>• Lista</button>
        <button type="button" className="tool-btn" onClick={() => cmd("createLink")}>Link</button>
      </div>
      <div
        ref={editor}
        className="recado-composer-input"
        contentEditable={!pendente}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Mensagem"
        data-placeholder="Escreva seu recado…"
        onInput={() => msg && setMsg(null)}
      />

      {msg && <p className={msg.tipo === "erro" ? "auth-error" : "auth-success"} role="status">{msg.texto}</p>}

      <div className="edit-actions">
        <button className="btn btn-primary btn-inline" type="submit" disabled={pendente}>
          {pendente ? "Enviando…" : "Enviar"}
        </button>
      </div>
    </form>
  );
}

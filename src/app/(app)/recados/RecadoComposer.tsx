"use client";

// RecadoComposer — composer de recados com editor simples (contenteditable).
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function RecadoComposer({
  receiverId,
  receiverName,
  friends,
}: {
  receiverId?: string;
  receiverName?: string;
  friends: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [selectedId, setSelectedId] = useState(receiverId || "");
  const [busy, setBusy] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);

  function runCmd(cmd: string, val?: string) {
    editorRef.current?.focus();
    if (cmd === "createLink") {
      const url = window.prompt("Endereço do link:", "https://");
      if (url) document.execCommand("createLink", false, url);
    } else if (cmd === "formatBlock") {
      document.execCommand("formatBlock", false, val);
    } else {
      document.execCommand(cmd, false, undefined);
    }
    if (editorRef.current) setContent(editorRef.current.innerHTML);
  }

  async function send() {
    if (busy) return;
    const target = selectedId || friends[0]?.id;
    if (!target) return;
    if (!content.trim() || content === "<br>") {
      alert("Escreva uma mensagem.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase
      .from("recados")
      .insert([{ sender_id: user.id, receiver_id: target, content }]);
    if (error) {
      alert("Erro ao enviar recado: " + error.message);
    } else {
      if (editorRef.current) editorRef.current.innerHTML = "";
      setContent("");
      alert("Recado enviado!");
      router.refresh();
    }
    setBusy(false);
  }

  const needsSelect = !receiverId;

  return (
    <div className="modal" style={{ margin: "0 0 1.5rem", maxWidth: "100%", maxHeight: "none", animation: "none" }}>
      <h3 style={{ marginBottom: "1rem", fontFamily: "var(--font-serif)", fontSize: "1.4rem" }}>
        {receiverName ? `Recado para ${receiverName}` : "Novo recado"}
      </h3>

      {needsSelect && (
        <div className="form-group">
          <label className="form-label">Para</label>
          <select className="form-input" value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
            {friends.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <input type="hidden" name="receiver_id" value={selectedId} />

      <div className="form-group">
        <label className="form-label">Mensagem</label>
        <div className="toolbar">
          <button type="button" className="tool-btn" onClick={() => runCmd("bold")}>
            <b>B</b>
          </button>
          <button type="button" className="tool-btn" onClick={() => runCmd("italic")}>
            <i>I</i>
          </button>
          <button type="button" className="tool-btn" onClick={() => runCmd("underline")}>
            <u>U</u>
          </button>
          <div className="tool-divider" />
          <button type="button" className="tool-btn" onClick={() => runCmd("insertUnorderedList")}>
            • Lista
          </button>
          <button type="button" className="tool-btn" onClick={() => runCmd("createLink")}>
            🔗 Link
          </button>
        </div>
        <div
          ref={editorRef}
          className="recado-composer-input"
          contentEditable
          suppressContentEditableWarning
          data-placeholder="Escreva seu recado..."
          onInput={(e) => setContent((e.target as HTMLDivElement).innerHTML)}
        />
      </div>

      <div className="edit-actions">
        <button className="btn btn-primary" style={{ width: "auto" }} onClick={send} disabled={busy}>
          {busy ? "Enviando..." : "Enviar"}
        </button>
      </div>
    </div>
  );
}
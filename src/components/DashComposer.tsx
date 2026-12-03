"use client";

// DashComposer — composer do dashboard (Início). Portado do
// renderDashboard() do index.html original.
import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { processGalleryImage } from "@/lib/image-processing";
import { sanitizeHTML } from "@/lib/sanitize";
import { Avatar } from "./Avatar";
import { ImageIcon, ChevronDownIcon } from "./Icons";

export function DashComposer({
  currentUserId,
  currentUserName,
  currentUserAvatar,
}: {
  currentUserId: string;
  currentUserName: string;
  currentUserAvatar: string | null;
}) {
  const router = useRouter();
  const [simpleHtml, setSimpleHtml] = useState("");
  const [advancedHtml, setAdvancedHtml] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const simpleRef = useRef<HTMLDivElement>(null);
  const advancedRef = useRef<HTMLDivElement>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const blob = await processGalleryImage(file);
      setPendingBlob(blob);
      setPreviewUrl(URL.createObjectURL(blob));
    } catch (err) {
      alert(err);
    }
  }

  function toggleAdvanced() {
    const next = !showAdvanced;
    if (next && simpleRef.current) {
      setAdvancedHtml(simpleRef.current.innerHTML);
    } else if (!next && advancedRef.current) {
      setSimpleHtml(advancedRef.current.innerHTML);
    }
    setShowAdvanced(next);
  }

  function runCmd(cmd: string, val?: string) {
    advancedRef.current?.focus();
    if (cmd === "createLink") {
      const url = window.prompt("Endereço do link:", "https://");
      if (url) document.execCommand("createLink", false, url);
    } else if (cmd === "formatBlock") {
      document.execCommand("formatBlock", false, val);
    } else {
      document.execCommand(cmd, false, undefined);
    }
    if (advancedRef.current) setAdvancedHtml(advancedRef.current.innerHTML);
  }

  async function publish() {
    if (busy) return;
    const content = showAdvanced ? advancedHtml : simpleHtml;
    if ((!content.trim() || content === "<br>") && !pendingBlob) {
      alert("Escreva algo ou adicione uma imagem.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    try {
      let imageUrl: string | null = null;
      if (pendingBlob) {
        const path = `post_${currentUserId}_${Date.now()}.jpg`;
        const { error: upErr } = await supabase.storage
          .from("gallery")
          .upload(path, pendingBlob, { upsert: true, contentType: "image/jpeg" });
        if (upErr) throw new Error(upErr.message);
        imageUrl = supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase
        .from("posts")
        .insert([{ user_id: currentUserId, content, image_url: imageUrl }]);
      if (error) throw new Error(error.message);
      setSimpleHtml("");
      setAdvancedHtml("");
      setPreviewUrl(null);
      setPendingBlob(null);
      if (simpleRef.current) simpleRef.current.innerHTML = "";
      if (advancedRef.current) advancedRef.current.innerHTML = "";
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erro ao publicar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="dash-composer">
      <div className="dash-composer-top">
        <Avatar src={currentUserAvatar} name={currentUserName} size={42} />
        <div
          ref={simpleRef}
          className="dash-composer-input"
          contentEditable
          suppressContentEditableWarning
          data-placeholder="O que você está pensando?"
          onInput={(e) => setSimpleHtml((e.target as HTMLDivElement).innerHTML)}
        />
      </div>

      {previewUrl && (
        <div className="dash-img-preview show">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="Pré-visualização" />
          <button
            className="remove-img-btn"
            onClick={() => {
              setPreviewUrl(null);
              setPendingBlob(null);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
          >
            ×
          </button>
        </div>
      )}

      <div className="dash-composer-actions">
        <div className="dash-action-group">
          <button
            className="dash-icon-btn"
            title="Adicionar imagem"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImageIcon size={18} />
          </button>
          <button className="dash-toggle-advanced" onClick={toggleAdvanced}>
            <ChevronDownIcon size={14} />
            Opções avançadas (HTML5)
          </button>
        </div>
        <button className="btn btn-primary" style={{ width: "auto" }} onClick={publish} disabled={busy}>
          {busy ? "Publicando..." : "Publicar"}
        </button>
      </div>

      {showAdvanced && (
        <div className="dash-advanced-area show">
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
            <button type="button" className="tool-btn" onClick={() => runCmd("formatBlock", "h2")}>
              Título
            </button>
            <button type="button" className="tool-btn" onClick={() => runCmd("formatBlock", "p")}>
              Texto
            </button>
            <div className="tool-divider" />
            <button type="button" className="tool-btn" onClick={() => runCmd("justifyLeft")}>
              ⬅
            </button>
            <button type="button" className="tool-btn" onClick={() => runCmd("justifyCenter")}>
              ⬌
            </button>
            <button type="button" className="tool-btn" onClick={() => runCmd("justifyRight")}>
              ➡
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
            ref={advancedRef}
            className="composer-editor"
            contentEditable
            suppressContentEditableWarning
            data-placeholder="Escreva em HTML5..."
            onInput={(e) => setAdvancedHtml((e.target as HTMLDivElement).innerHTML)}
            dangerouslySetInnerHTML={{ __html: sanitizeHTML(advancedHtml) }}
          />
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleFileChange}
      />
    </div>
  );
}
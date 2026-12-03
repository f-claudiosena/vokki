"use client";

// Caixa de publicação do Início: um editor só, com barra de formatação opcional.
import { useEffect, useRef, useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { publicarPost } from "@/app/(app)/inicio/actions";
import { reduzirImagem } from "@/lib/image-processing";
import { Avatar } from "./Avatar";
import { ImageIcon, ChevronDownIcon } from "./Icons";

export function DashComposer({ currentUserName, currentUserAvatar }: { currentUserName: string; currentUserAvatar: string | null }) {
  const router = useRouter();
  const editor = useRef<HTMLDivElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const [formatar, setFormatar] = useState(false);
  const [imagem, setImagem] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const pronta = await reduzirImagem(f);
      if (pronta.size > 5 * 1024 * 1024) throw new Error("A imagem passa de 5 MB.");
      setImagem(pronta);
      setPreview(URL.createObjectURL(pronta));
      setErro(null);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Imagem inválida.");
    }
  }

  function tirarImagem() {
    setImagem(null);
    setPreview(null);
    if (arquivoRef.current) arquivoRef.current.value = "";
  }

  function cmd(c: string, v?: string) {
    editor.current?.focus();
    if (c === "createLink") {
      const url = window.prompt("Endereço do link (https://…):", "https://");
      if (url && /^https?:\/\//i.test(url)) document.execCommand("createLink", false, url);
      return;
    }
    document.execCommand(c, false, v);
  }

  function publicar() {
    const html = editor.current?.innerHTML ?? "";
    const vazio = !editor.current?.textContent?.trim() && !/<img/i.test(html);
    if (vazio && !imagem) return setErro("Escreva algo ou adicione uma imagem.");
    const fd = new FormData();
    fd.set("content", html);
    if (imagem) fd.set("image", imagem);
    start(async () => {
      const r = await publicarPost(fd);
      if (r.error) return setErro(r.error);
      if (editor.current) editor.current.innerHTML = "";
      tirarImagem();
      setErro(null);
      router.refresh();
    });
  }

  return (
    <div className="dash-composer">
      <div className="dash-composer-top">
        <Avatar src={currentUserAvatar} name={currentUserName} size={42} />
        <div
          ref={editor}
          className={`dash-composer-input ${formatar ? "composer-editor" : ""}`}
          contentEditable={!pendente}
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Escrever publicação"
          data-placeholder="O que você está pensando?"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) publicar();
          }}
        />
      </div>

      {formatar && (
        <div className="toolbar" role="toolbar" aria-label="Formatação">
          <button type="button" className="tool-btn" onClick={() => cmd("bold")} aria-label="Negrito"><b>B</b></button>
          <button type="button" className="tool-btn" onClick={() => cmd("italic")} aria-label="Itálico"><i>I</i></button>
          <button type="button" className="tool-btn" onClick={() => cmd("underline")} aria-label="Sublinhado"><u>U</u></button>
          <div className="tool-divider" />
          <button type="button" className="tool-btn" onClick={() => cmd("formatBlock", "h2")}>Título</button>
          <button type="button" className="tool-btn" onClick={() => cmd("formatBlock", "p")}>Texto</button>
          <div className="tool-divider" />
          <button type="button" className="tool-btn" onClick={() => cmd("justifyCenter")}>Centralizar</button>
          <button type="button" className="tool-btn" onClick={() => cmd("insertUnorderedList")}>• Lista</button>
          <button type="button" className="tool-btn" onClick={() => cmd("createLink")}>Link</button>
        </div>
      )}

      {preview && (
        <div className="dash-img-preview show">
          <img src={preview} alt="Pré-visualização da imagem" />
          <button type="button" className="remove-img-btn" onClick={tirarImagem} aria-label="Remover imagem">×</button>
        </div>
      )}

      {erro && <p className="auth-error" role="alert">{erro}</p>}

      <div className="dash-composer-actions">
        <div className="dash-action-group">
          <button type="button" className="dash-icon-btn" title="Adicionar imagem" aria-label="Adicionar imagem"
            onClick={() => arquivoRef.current?.click()}>
            <ImageIcon size={18} />
          </button>
          <button type="button" className="dash-toggle-advanced" aria-pressed={formatar} onClick={() => setFormatar((v) => !v)}>
            <ChevronDownIcon size={14} />
            {formatar ? "Ocultar formatação" : "Formatação"}
          </button>
        </div>
        <button type="button" className="btn btn-primary btn-inline" onClick={publicar} disabled={pendente}>
          {pendente ? "Publicando…" : "Publicar"}
        </button>
      </div>

      <input ref={arquivoRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={escolher} />
    </div>
  );
}

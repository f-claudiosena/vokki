"use client";

// Caixa de publicação do Início: um editor só, com barra de formatação opcional.
import { useEffect, useRef, useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { publicarPost } from "@/app/(app)/inicio/actions";
import { reduzirImagem } from "@/lib/image-processing";
import { LIMITES } from "@/lib/musica";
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
  const [musicaAberta, setMusicaAberta] = useState(false);
  const [musica, setMusica] = useState({ titulo: "", artista: "", trecho: "", link: "" });
  const [visibilidade, setVisibilidade] = useState<"amigos" | "publico">("amigos");
  const [pendente, start] = useTransition();

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) await usarArquivo(f);
  }

  /** Anexa a imagem ao post (vinda do botão, do Ctrl+V ou de arrastar e soltar). */
  async function usarArquivo(f: File) {
    if (!f.type.startsWith("image/")) return setErro("Só dá para anexar imagens.");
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
    const vazio = !editor.current?.textContent?.trim();
    const comMusica = musicaAberta && !!musica.titulo.trim();
    if (musicaAberta && !comMusica && (musica.artista || musica.trecho || musica.link)) return setErro("Informe o nome da música.");
    if (vazio && !imagem && !comMusica) return setErro("Escreva algo, adicione uma imagem ou uma música.");
    const fd = new FormData();
    fd.set("content", html);
    fd.set("visibilidade", visibilidade);
    if (imagem) fd.set("image", imagem);
    if (comMusica) {
      fd.set("musica_titulo", musica.titulo);
      fd.set("musica_artista", musica.artista);
      fd.set("musica_trecho", musica.trecho);
      fd.set("musica_link", musica.link);
    }
    start(async () => {
      const r = await publicarPost(fd);
      if (r.error) return setErro(r.error);
      if (editor.current) editor.current.innerHTML = "";
      tirarImagem();
      setMusica({ titulo: "", artista: "", trecho: "", link: "" });
      setMusicaAberta(false);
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
          data-placeholder="O que você está pensando? (dá para colar uma imagem com Ctrl+V)"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) publicar();
          }}
          onPaste={(e) => {
            // Imagem colada (Ctrl+V) vira a foto do post, em vez de ir para o meio do texto
            // (onde seria removida ao publicar).
            const arquivo = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
            if (arquivo) {
              e.preventDefault();
              void usarArquivo(arquivo);
              return;
            }
            // Texto copiado de páginas com imagens: cola só o texto.
            if (/<img/i.test(e.clipboardData.getData("text/html"))) {
              e.preventDefault();
              document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
            }
          }}
          onDragOver={(e) => {
            if (Array.from(e.dataTransfer.items).some((i) => i.kind === "file")) e.preventDefault();
          }}
          onDrop={(e) => {
            const arquivo = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith("image/"));
            if (arquivo) {
              e.preventDefault();
              void usarArquivo(arquivo);
            }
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

      {musicaAberta && (
        <fieldset className="musica-campos">
          <legend>🎵 Música que você está ouvindo</legend>
          <div className="form-row">
            <input className="form-input" placeholder="Nome da música *" aria-label="Nome da música" maxLength={LIMITES.titulo}
              value={musica.titulo} onChange={(e) => setMusica({ ...musica, titulo: e.target.value })} />
            <input className="form-input" placeholder="Artista" aria-label="Artista" maxLength={LIMITES.artista}
              value={musica.artista} onChange={(e) => setMusica({ ...musica, artista: e.target.value })} />
          </div>
          <textarea className="form-input" rows={3} placeholder="Um trecho da letra (opcional)" aria-label="Trecho da letra"
            maxLength={LIMITES.trecho} value={musica.trecho} onChange={(e) => setMusica({ ...musica, trecho: e.target.value })} />
          <span className="search-hint">{musica.trecho.length}/{LIMITES.trecho} · só alguns versos, não a letra inteira</span>
          <input className="form-input" type="url" inputMode="url" placeholder="Link do Spotify, YouTube ou Deezer (opcional)"
            aria-label="Link da música" value={musica.link} onChange={(e) => setMusica({ ...musica, link: e.target.value })} />
          <span className="search-hint">Com o link, o post mostra o player oficial para quem quiser ouvir.</span>
        </fieldset>
      )}

      {erro && <p className="auth-error" role="alert">{erro}</p>}

      <div className="dash-composer-actions">
        <div className="dash-action-group">
          <button type="button" className="dash-icon-btn" title="Adicionar imagem" aria-label="Adicionar imagem"
            onClick={() => arquivoRef.current?.click()}>
            <ImageIcon size={18} />
          </button>
          <button type="button" className={`dash-icon-btn ${musicaAberta ? "ativo" : ""}`} title="Adicionar música"
            aria-label="Adicionar música" aria-pressed={musicaAberta} onClick={() => setMusicaAberta((v) => !v)}>
            <span aria-hidden="true">🎵</span>
          </button>
          <button type="button" className="dash-toggle-advanced" aria-pressed={formatar} onClick={() => setFormatar((v) => !v)}>
            <ChevronDownIcon size={14} />
            {formatar ? "Ocultar formatação" : "Formatação"}
          </button>
        </div>
        <div className="dash-action-group">
          <select className="visibilidade-select" aria-label="Quem pode ver" value={visibilidade}
            onChange={(e) => setVisibilidade(e.target.value === "publico" ? "publico" : "amigos")}
            title={visibilidade === "publico" ? "Qualquer pessoa logada pode ver, e o post pode aparecer no Em alta" : "Só seus amigos veem"}>
            <option value="amigos">👥 Amigos</option>
            <option value="publico">🌐 Público</option>
          </select>
          <button type="button" className="btn btn-primary btn-inline" onClick={publicar} disabled={pendente}>
            {pendente ? "Publicando…" : "Publicar"}
          </button>
        </div>
      </div>

      <input ref={arquivoRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={escolher} />
    </div>
  );
}

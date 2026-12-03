"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/Modal";
import { Avatar } from "@/components/Avatar";
import { safeImageUrl } from "@/lib/safe";
import { reduzirImagem } from "@/lib/image-processing";
import { Denunciar } from "@/components/Denunciar";
import {
  addGalleryComment,
  addGalleryItem,
  deleteGalleryItem,
  listGalleryComments,
  type GalleryComment,
  type GalleryFormState,
} from "./actions";

export type GalleryItem = {
  id: string;
  image_url: string;
  description: string | null;
  user_id: string;
  created_at: string;
};

type Dono = { name: string; avatar_url: string | null };

const inicial: GalleryFormState = { error: null };

export function GalleryView({
  items,
  podeEditar,
  meuId,
  dono,
}: {
  items: GalleryItem[];
  podeEditar: boolean;
  meuId: string;
  dono: Dono;
}) {
  const [enviando, setEnviando] = useState(false);
  const [aberto, setAberto] = useState<GalleryItem | null>(null);

  return (
    <>
      <div className="gallery-grid">
        {podeEditar && (
          <button type="button" className="gallery-card gallery-add" onClick={() => setEnviando(true)}>
            <span className="gallery-add-plus" aria-hidden>+</span>
            <span>Adicionar imagem</span>
          </button>
        )}
        {items.map((item) => (
          <GalleryCard key={item.id} item={item} podeEditar={podeEditar} onOpen={() => setAberto(item)} />
        ))}
      </div>

      {items.length === 0 && !podeEditar && (
        <div className="empty-state">
          <h3>Galeria vazia</h3>
          <p>Ainda não há imagens por aqui.</p>
        </div>
      )}

      <UploadModal open={enviando} onClose={() => setEnviando(false)} />
      {aberto && <Lightbox item={aberto} dono={dono} meuId={meuId} onClose={() => setAberto(null)} />}
    </>
  );
}

function GalleryCard({
  item,
  podeEditar,
  onOpen,
}: {
  item: GalleryItem;
  podeEditar: boolean;
  onOpen: () => void;
}) {
  const [pendente, start] = useTransition();
  const router = useRouter();
  const src = safeImageUrl(item.image_url);

  return (
    <div className="gallery-card" style={{ opacity: pendente ? 0.4 : 1 }}>
      <button type="button" className="gallery-card-open" onClick={onOpen} aria-label="Ver imagem">
        <div className="gallery-card-image">
          {src ? <img src={src} alt={item.description || "Imagem da galeria"} loading="lazy" /> : null}
        </div>
        {item.description && (
          <div className="gallery-card-info">
            <div className="gallery-card-meta">{item.description}</div>
          </div>
        )}
      </button>
      {podeEditar && (
        <button
          type="button"
          className="gallery-card-delete"
          aria-label="Excluir imagem"
          disabled={pendente}
          onClick={() => {
            if (!confirm("Excluir esta imagem?")) return;
            start(async () => {
              const r = await deleteGalleryItem(item.id);
              if (r.error) alert(r.error);
              router.refresh();
            });
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}

function UploadModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [state, action, pending] = useActionState(addGalleryItem, inicial);
  const [preview, setPreview] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      form.current?.reset();
      setPreview(null);
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  return (
    <Modal open={open} onClose={onClose} title="Nova imagem">
      <form ref={form} action={action} className="auth-form">
        <label className="upload-zone">
          <div className="upload-preview">
            {preview ? <img src={preview} alt="Pré-visualização" /> : <span className="upload-preview-placeholder">+</span>}
          </div>
          <span>Clique para escolher</span>
          <span className="upload-hint">JPG, PNG, WEBP ou GIF · até 5 MB</span>
          <input
            type="file"
            name="image"
            accept="image/jpeg,image/png,image/webp,image/gif"
            required
            hidden
            onChange={async (e) => {
              const input = e.currentTarget;
              const f = input.files?.[0];
              setPreview(f ? URL.createObjectURL(f) : null);
              if (!f) return;
              // Reduz no navegador antes de enviar: poupa espaço no Storage e banda.
              try {
                const pronta = await reduzirImagem(f);
                if (pronta !== f) {
                  const dt = new DataTransfer();
                  dt.items.add(pronta);
                  input.files = dt.files;
                }
              } catch {
                /* se falhar, envia o original; o servidor ainda checa tipo e tamanho */
              }
            }}
          />
        </label>
        <div className="form-group">
          <label className="form-label" htmlFor="gal-desc">Descrição</label>
          <textarea id="gal-desc" className="form-input" name="description" rows={2} maxLength={500} placeholder="Opcional" />
        </div>
        {state.error && <p className="auth-error" role="alert">{state.error}</p>}
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Enviando…" : "Publicar"}
        </button>
      </form>
    </Modal>
  );
}

function Lightbox({
  item,
  dono,
  meuId,
  onClose,
}: {
  item: GalleryItem;
  dono: Dono;
  meuId: string;
  onClose: () => void;
}) {
  const [comentarios, setComentarios] = useState<GalleryComment[] | null>(null);
  const [texto, setTexto] = useState("");
  const [pendente, start] = useTransition();

  useEffect(() => {
    let vivo = true;
    listGalleryComments(item.id).then((c) => vivo && setComentarios(c));
    return () => {
      vivo = false;
    };
  }, [item.id]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const enviar = () =>
    start(async () => {
      const r = await addGalleryComment(item.id, texto);
      if (r.error) return alert(r.error);
      setTexto("");
      setComentarios(await listGalleryComments(item.id));
    });

  const src = safeImageUrl(item.image_url);

  return (
    <div
      className="lightbox-overlay show"
      role="dialog"
      aria-modal="true"
      aria-label="Imagem da galeria"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="lightbox-box">
        <div className="lightbox-image-side">{src && <img src={src} alt={item.description || ""} />}</div>
        <div className="lightbox-info-side">
          <div className="lightbox-info-header">
            <Avatar src={dono.avatar_url} name={dono.name} size={36} />
            <strong>{dono.name}</strong>
            {item.user_id !== meuId && <Denunciar tipo="imagem" alvoId={item.id} />}
            <button type="button" className="lightbox-close" onClick={onClose} aria-label="Fechar">×</button>
          </div>
          {item.description && <p className="lightbox-description">{item.description}</p>}
          <div className="lightbox-comments">
            {comentarios === null && <p className="search-hint">Carregando comentários…</p>}
            {comentarios?.length === 0 && <p className="search-hint">Nenhum comentário ainda.</p>}
            {comentarios?.map((c) => (
              <div key={c.id} className="comment-item">
                <Avatar src={c.author?.avatar_url} name={c.author?.name} size={30} />
                <div className="comment-item-body">
                  <div className="comment-item-author">{c.user_id === meuId ? "Você" : c.author?.name}</div>
                  <div className="comment-item-content">{c.content}</div>
                </div>
                {c.user_id !== meuId && <Denunciar tipo="comentario_imagem" alvoId={c.id} texto="⚑" />}
              </div>
            ))}
          </div>
          <form
            className="lightbox-comment-input"
            onSubmit={(e) => {
              e.preventDefault();
              enviar();
            }}
          >
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Escreva um comentário…"
              maxLength={1000}
              aria-label="Comentário"
            />
            <button className="btn btn-primary" style={{ width: "auto" }} disabled={pendente || !texto.trim()}>
              Enviar
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

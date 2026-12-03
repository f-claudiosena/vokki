"use client";

import { useActionState, useRef, useState, type ChangeEvent } from "react";
import { RichTextEditor } from "@/components/RichTextEditor";
import { BlockList } from "@/components/BlockList";
import { processGalleryImage } from "@/lib/image-processing";
import type { FacetaFormState } from "./actions";

type Faceta = {
  id: string;
  name: string;
  image_url: string | null;
  has_sheet: boolean;
  sheet_bio: string | null;
  sheet_blocks: { name: string; type: string; image_url: string | null }[] | null;
};

const initialState: FacetaFormState = { error: null };

export function FacetaForm({
  action,
  existing,
  cta,
}: {
  action: (state: FacetaFormState, formData: FormData) => Promise<FacetaFormState>;
  existing?: Faceta;
  cta: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [preview, setPreview] = useState<string | null>(existing?.image_url ?? null);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [hasSheet, setHasSheet] = useState(!!existing?.has_sheet);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const blob = await processGalleryImage(file);
      setImageBlob(blob);
      setPreview(URL.createObjectURL(blob));
    } catch (err) {
      alert(err);
    }
  }

  async function handleSubmit(formData: FormData) {
    if (imageBlob) {
      formData.set("image", new File([imageBlob], "faceta.jpg", { type: "image/jpeg" }));
    }
    formData.set("has_sheet", String(hasSheet));
    formAction(formData);
  }

  return (
    <form action={handleSubmit} className="modal" style={{ maxWidth: "620px", margin: "0 auto", padding: "2rem" }}>
      <div className="form-group">
        <label className="form-label">Imagem principal</label>
        <div className="upload-zone" onClick={() => fileInputRef.current?.click()}>
          <div className="upload-preview">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" />
            ) : (
              <div className="upload-preview-placeholder">+</div>
            )}
          </div>
          <div className="upload-hint">
            <strong>Clique para enviar</strong>
            <br />
            Será cortada ao centro em <strong>1:1</strong>. Máximo <strong>3 MB</strong>.
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleFileChange}
          />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Nome do personagem</label>
        <input className="form-input" type="text" name="name" maxLength={60} defaultValue={existing?.name ?? ""} />
      </div>

      <div className="form-group">
        <label className="form-label">Tipo de ficha</label>
        <div className="mode-toggle">
          <button
            type="button"
            className={`mode-btn ${!hasSheet ? "active" : ""}`}
            onClick={() => setHasSheet(false)}
          >
            Sem ficha
          </button>
          <button
            type="button"
            className={`mode-btn ${hasSheet ? "active" : ""}`}
            onClick={() => setHasSheet(true)}
          >
            Com ficha
          </button>
        </div>
      </div>

      {hasSheet && (
        <>
          <div className="form-group">
            <label className="form-label">Descrição da ficha (HTML5 permitido)</label>
            <RichTextEditor
              name="sheet_bio"
              initialValue={existing?.sheet_bio ?? ""}
              placeholder="Descreva o personagem, história, atributos..."
            />
          </div>
          <div className="form-group">
            <label className="form-label">Blocos (Itens ou Personagens ligados)</label>
            <BlockList initialBlocks={existing?.sheet_blocks ?? []} />
          </div>
        </>
      )}

      {state.error && <p className="auth-error">{state.error}</p>}

      <div className="edit-actions">
        <button className="btn btn-primary" type="submit" disabled={pending} style={{ width: "auto" }}>
          {pending ? "Salvando..." : cta}
        </button>
      </div>
    </form>
  );
}

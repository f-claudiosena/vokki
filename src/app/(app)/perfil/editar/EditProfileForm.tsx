"use client";

import { useActionState, useRef, useState, type ChangeEvent } from "react";
import { RichTextEditor } from "@/components/RichTextEditor";
import { processAvatarImage } from "@/lib/image-processing";
import { updateProfile, type EditProfileState } from "./actions";

type Profile = {
  id: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
  profile_display: string | null;
};

const initialState: EditProfileState = { error: null, success: false };

export function EditProfileForm({ profile }: { profile: Profile }) {
  const [state, formAction, pending] = useActionState(updateProfile, initialState);
  const [preview, setPreview] = useState<string | null>(profile.avatar_url);
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const blob = await processAvatarImage(file);
      setAvatarBlob(blob);
      setPreview(URL.createObjectURL(blob));
    } catch (err) {
      alert(err);
    }
  }

  async function handleSubmit(formData: FormData) {
    if (avatarBlob) {
      formData.set("avatar", new File([avatarBlob], "avatar.jpg", { type: "image/jpeg" }));
    }
    formAction(formData);
  }

  return (
    <form action={handleSubmit} className="profile-card" style={{ padding: "2rem" }}>
      <div className="form-group">
        <label className="form-label">Nome (único)</label>
        <input className="form-input" type="text" name="name" defaultValue={profile.name} />
      </div>

      <div className="form-group">
        <label className="form-label">Imagem de perfil</label>
        <div className="upload-zone" onClick={() => fileInputRef.current?.click()}>
          <div className="upload-preview">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" />
            ) : (
              <div className="upload-preview-placeholder">{profile.name.charAt(0).toUpperCase()}</div>
            )}
          </div>
          <div className="upload-hint">
            <strong>Clique para enviar</strong>
            <br />
            Formato <strong>1:1</strong> (quadrado). Será redimensionada para <strong>196 × 196</strong>.
            <br />
            Máximo <strong>2 MB</strong>.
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
        <label className="form-label">Bio (HTML5 permitido)</label>
        <RichTextEditor name="bio" initialValue={profile.bio ?? ""} placeholder="Escreva sobre você..." />
      </div>

      <div className="form-group">
        <label className="form-label">O que mostrar no seu perfil</label>
        <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.9rem", marginBottom: "0.5rem", cursor: "pointer" }}>
          <input
            type="radio"
            name="profileDisplay"
            value="facetas"
            defaultChecked={profile.profile_display !== "mundo"}
          />
          Mostrar suas facetas (personagens)
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.9rem", cursor: "pointer" }}>
          <input
            type="radio"
            name="profileDisplay"
            value="mundo"
            defaultChecked={profile.profile_display === "mundo"}
          />
          Mostrar seu mundo (galeria)
        </label>
      </div>

      {state.error && <p className="auth-error">{state.error}</p>}
      {state.success && <p className="auth-success">Perfil atualizado.</p>}

      <div className="edit-actions">
        <button className="btn btn-primary" type="submit" disabled={pending} style={{ width: "auto" }}>
          {pending ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </form>
  );
}

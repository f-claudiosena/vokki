"use client";

import { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createCommunity, joinCommunity, leaveCommunity, getCommunities } from "./actions";
import Image from "next/image";

interface Community {
  id: string;
  name: string;
  description: string | null;
  type: "publica" | "moderada" | "privada";
  cover_url: string | null;
  owner_id: string;
  created_at: string;
  member_count?: number;
}

interface FormData {
  name: string;
  description: string;
  type: "publica" | "moderada" | "privada";
  cover: File | null;
}

interface Profile {
  id: string;
  name: string;
  avatar_url: string | null;
}

export default function ComunidadesPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [formData, setFormData] = useState<FormData>({
    name: "",
    description: "",
    type: "publica",
    cover: null,
  });

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFormData((prev: FormData) => ({ ...prev, cover: file }));
  };

  const handleChange = (field: keyof FormData) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData((prev: FormData) => ({ ...prev, [field]: e.target.value as any }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("name", formData.name);
    fd.append("description", formData.description);
    fd.append("type", formData.type);
    if (formData.cover) fd.append("cover", formData.cover);
    
    const result = await createCommunity({ error: null }, fd);
    if (result.error) {
      setError(result.error);
    } else {
      router.push("/comunidades");
    }
  };

  useEffect(() => {
    const fetchCommunities = async () => {
      const { data, error } = await getCommunities();
      if (error) {
        setError("Erro ao carregar comunidades.");
      } else {
        setCommunities(data || []);
      }
    };
    fetchCommunities();
  }, []);

  const handleJoin = (communityId: string) => {
    joinCommunity(communityId);
  };

  const handleLeave = (communityId: string) => {
    leaveCommunity(communityId);
  };

  return (
    <div className="p-4">
      <div className="view-header">
        <div className="view-title">Comunidades</div>
        <div className="view-subtitle">Seus espaços de interação</div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="comunidades-form">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Nome</label>
            <input
              type="text"
              value={formData.name}
              onChange={handleChange("name")}
              className="form-input"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Descrição</label>
            <textarea
              value={formData.description}
              onChange={handleChange("description")}
              className="form-input"
              rows={4}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Tipo</label>
            <select
              value={formData.type}
              onChange={handleChange("type")}
              className="form-input"
              required
            >
              <option value="publica">Pública</option>
              <option value="moderada">Moderada</option>
              <option value="privada">Privada</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Capa</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="form-input"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Criar Comunidade
          </button>
        </form>
      </div>

      {communities.length > 0 && (
        <div className="comunidades-list">
          {communities.map((c) => (
            <div key={c.id} className="comunidade-card">
              <div className="comunidade-image-wrapper">
                <Image
                  src={c.cover_url || "/placeholder.png"}
                  alt={c.name}
                  fill
                  className="comunidade-image"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
              </div>
              <div className="comunidade-info">
                <h3 className="comunidade-title">{c.name}</h3>
                <p className="comunidade-description">{c.description}</p>
                <div className="comunidade-type">
                  <span className="badge">{c.type}</span>
                </div>
                <div className="comunidade-actions">
                  {c.owner_id === profile?.id ? (
                    <button 
                      onClick={() => leaveCommunity(c.id)} 
                      className="btn btn-secondary"
                    >
                      Sair
                    </button>
                  ) : (
                    <button 
                      onClick={() => joinCommunity(c.id)} 
                      className="btn btn-primary"
                    >
                      Entrar
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {communities.length === 0 && !error && (
        <div className="empty-state">
          <h3>Nenhuma comunidade criada ainda</h3>
          <p>Seja o primeiro a criar uma comunidade e convidar outros a se juntar.</p>
        </div>
      )}
    </div>
  );
}

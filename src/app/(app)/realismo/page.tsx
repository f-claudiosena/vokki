"use client";

import { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { addRealismo, getRealismos } from "./actions";
import Image from "next/image";

interface Realismo {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  user_id: string;
  created_at: string;
}

interface FormData {
  title: string;
  description: string;
  image: File | null;
}

export default function RealismoPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [realismos, setRealismos] = useState<Realismo[]>([]);
  const [formData, setFormData] = useState<FormData>({
    title: "",
    description: "",
    image: null,
  });

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFormData((prev) => ({ ...prev, image: file }));
  };

  const handleChange = (field: keyof FormData) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("title", formData.title);
    fd.append("description", formData.description);
    if (formData.image) fd.append("image", formData.image);
    
    const result = await addRealismo({ error: null }, fd);
    if (result.error) {
      setError(result.error);
    } else {
      router.push("/realismo");
    }
  };

  useEffect(() => {
    const fetchRealismos = async () => {
      const { data, error } = await getRealismos();
      if (error) {
        setError("Erro ao carregar realismos.");
      } else {
        setRealismos(data || []);
      }
    };
    fetchRealismos();
  }, []);

  return (
    <div className="p-4">
      <div className="view-header">
        <div className="view-title">Realismo</div>
        <div className="view-subtitle">Sua visão do mundo</div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="realismo-form">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Título</label>
            <input
              type="text"
              value={formData.title}
              onChange={handleChange("title")}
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
            <label className="form-label">Imagem</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="form-input"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Publicar
          </button>
        </form>
      </div>

      {realismos.length > 0 && (
        <div className="realismo-grid">
          {realismos.map((r) => (
            <div key={r.id} className="realismo-card">
              <div className="realismo-image-wrapper">
                <Image
                  src={r.image_url}
                  alt={r.title}
                  fill
                  className="realismo-image"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
              </div>
              <div className="realismo-info">
                <h3 className="realismo-title">{r.title}</h3>
                <p className="realismo-description">{r.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {realismos.length === 0 && !error && (
        <div className="empty-state">
          <h3>Nenhum realismo publicado ainda</h3>
          <p>Seja o primeiro a publicar sua visão do mundo.</p>
        </div>
      )}
    </div>
  );
}

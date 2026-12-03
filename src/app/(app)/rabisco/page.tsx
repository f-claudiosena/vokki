"use client";

import { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

interface Rabisco {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  user_id: string;
  created_at: string;
}

interface FormData {
  title: string;
  content: string;
  image: File | null;
}

export default function RabiscoPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [rabiscos, setRabiscos] = useState<Rabisco[]>([]);
  const [formData, setFormData] = useState<FormData>({
    title: "",
    content: "",
    image: null,
  });

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFormData((prev: FormData) => ({ ...prev, image: file }));
  };

  const handleChange = (field: keyof FormData) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev: FormData) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // In a real app, this would call a server action
    // For now, we'll just show a success message
    setError("Funcionalidade de rascunho em desenvolvimento.");
  };

  useEffect(() => {
    // Fetch rascunhos from database
    // This would be implemented with a server action
  }, []);

  return (
    <div className="p-4">
      <div className="view-header">
        <div className="view-title">Rabisco</div>
        <div className="view-subtitle">Seus rascunhos e anotações</div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="rabisco-form">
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
            <label className="form-label">Conteúdo</label>
            <textarea
              value={formData.content}
              onChange={handleChange("content")}
              className="form-input"
              rows={6}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Imagem (opcional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="form-input"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Salvar Rascunho
          </button>
        </form>
      </div>

      {rabiscos.length > 0 && (
        <div className="rabiscos-list">
          {rabiscos.map((r) => (
            <div key={r.id} className="rabisco-card">
              <h3 className="rabisco-title">{r.title}</h3>
              <p className="rabisco-content">{r.content}</p>
              {r.image_url && (
                <div className="rabisco-image-wrapper">
                  <Image
                    src={r.image_url}
                    alt={r.title}
                    fill
                    className="rabisco-image"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {rabiscos.length === 0 && !error && (
        <div className="empty-state">
          <h3>Nenhum rascunho salvo ainda</h3>
          <p>Comece a escrever suas ideias e anotações.</p>
        </div>
      )}
    </div>
  );
}
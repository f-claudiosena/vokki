"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { addGameScore, getGameScores } from "./actions";

interface GameScore {
  id: string;
  user_id: string;
  game_id: string;
  score: number;
  created_at: string;
  profiles: {
    name: string;
    avatar_url: string | null;
  };
}

interface FormData {
  score: string;
  gameId: string;
}

export default function JogosPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [scores, setScores] = useState<GameScore[]>([]);
  const [formData, setFormData] = useState<FormData>({
    score: "",
    gameId: "",
  });

  const handleChange = (field: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev: FormData) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("score", formData.score);
    fd.append("gameId", formData.gameId);
    
    const result = await addGameScore({ error: null }, fd);
    if (result.error) {
      setError(result.error);
    } else {
      router.push("/jogos");
    }
  };

  useEffect(() => {
    const fetchScores = async () => {
      const { data, error } = await getGameScores("sample-game-id");
      if (error) {
        setError("Erro ao carregar pontuações.");
      } else {
        setScores(data || []);
      }
    };
    fetchScores();
  }, []);

  return (
    <div className="p-4">
      <div className="view-header">
        <div className="view-title">Jogos</div>
        <div className="view-subtitle">Suas pontuações e jogos</div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="jogos-form">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Jogo ID</label>
            <input
              type="text"
              value={formData.gameId}
              onChange={handleChange("gameId")}
              className="form-input"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Pontuação</label>
            <input
              type="number"
              value={formData.score}
              onChange={handleChange("score")}
              className="form-input"
              required
              min="0"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Salvar Pontuação
          </button>
        </form>
      </div>

      {scores.length > 0 && (
        <div className="scores-list">
          {scores.map((s) => (
            <div key={s.id} className="score-card">
              <div className="score-info">
                <div className="score-game">Jogo: {s.game_id}</div>
                <div className="score-points">Pontuação: {s.score}</div>
                <div className="score-user">Usuário: {s.profiles.name}</div>
                <div className="score-date">Data: {new Date(s.created_at).toLocaleDateString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {scores.length === 0 && !error && (
        <div className="empty-state">
          <h3>Nenhuma pontuação registrada ainda</h3>
          <p>Registre suas pontuações em seus jogos favoritos.</p>
        </div>
      )}
    </div>
  );
}
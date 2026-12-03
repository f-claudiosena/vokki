"use client";

// ThemeManager — página de Temas. Portado do renderTemas() do
// index.html original, com pré-visualização e salvamento em localStorage.
import { useEffect, useState } from "react";
import { Modal } from "./Modal";
import { safeHexColor } from "@/lib/sanitize";

type ThemeId = "default" | "gothic" | "naruto" | "grifinoria" | "sonserina" | "custom";

const THEMES: { id: ThemeId; name: string; desc: string; style: React.CSSProperties; icon: string }[] = [
  {
    id: "default",
    name: "Padrão (Camomila)",
    desc: "original",
    style: { background: "#f7f4ed", color: "#a8893f" },
    icon: "C",
  },
  {
    id: "gothic",
    name: "Tema Gótico",
    desc: "escuro com corvos",
    style: { background: "#1a1a1a", color: "#8a2be2" },
    icon: "G",
  },
  {
    id: "naruto",
    name: "Tema Naruto",
    desc: "fundo anime",
    style: {
      background: "url('https://i.pinimg.com/736x/06/d2/51/06d25130f5c84e4e6f33e91d2f5a8e08.jpg') center/cover",
      color: "#fff",
    },
    icon: "N",
  },
  {
    id: "grifinoria",
    name: "Grifinória",
    desc: "vermelho e dourado",
    style: {
      background: "linear-gradient(160deg, #740001 45%, #d3a625 45%, #d3a625 55%, #740001 55%)",
      color: "#fbf4e4",
    },
    icon: "G",
  },
  {
    id: "sonserina",
    name: "Sonserina",
    desc: "verde e prata",
    style: {
      background: "linear-gradient(160deg, #0d2818 45%, #5d5d5d 45%, #5d5d5d 55%, #0d2818 55%)",
      color: "#f0f4ef",
    },
    icon: "S",
  },
  {
    id: "custom",
    name: "Cores Personalizadas",
    desc: "escolher hex",
    style: { background: "linear-gradient(135deg, #c9a96e 50%, #f7f4ed 50%)", color: "#fff" },
    icon: "+",
  },
];

function readSavedTheme(): ThemeId {
  if (typeof window === "undefined") return "default";
  const raw = localStorage.getItem("vokki_theme");
  if (!raw) return "default";
  try {
    const parsed = JSON.parse(raw);
    if (parsed.type === "custom") return "custom";
  } catch {
    // não é JSON — é o nome do tema
  }
  return (["gothic", "naruto", "grifinoria", "sonserina"].includes(raw) ? raw : "default") as ThemeId;
}

/** Aplica o tema salvo neste navegador ao abrir qualquer página logada. */
export function ThemeApplier() {
  useEffect(() => {
    const tema = readSavedTheme();
    if (tema !== "custom") return applyTheme(tema);
    try {
      const { colors } = JSON.parse(localStorage.getItem("vokki_theme") || "{}");
      applyTheme("custom", {
        primary: safeHexColor(colors?.primary, "#c9a96e"),
        secondary: safeHexColor(colors?.secondary, "#f7f4ed"),
      });
    } catch {
      applyTheme("default");
    }
  }, []);
  return null;
}

function applyTheme(theme: ThemeId, colors?: { primary: string; secondary: string }) {
  const body = document.body;
  body.classList.remove("theme-gothic", "theme-naruto", "theme-grifinoria", "theme-sonserina", "theme-custom");
  const root = document.documentElement;
  root.style.removeProperty("--chamomile");
  root.style.removeProperty("--chamomile-deep");
  root.style.removeProperty("--chamomile-soft");
  root.style.removeProperty("--bg");

  if (theme === "gothic") body.classList.add("theme-gothic");
  else if (theme === "naruto") body.classList.add("theme-naruto");
  else if (theme === "grifinoria") body.classList.add("theme-grifinoria");
  else if (theme === "sonserina") body.classList.add("theme-sonserina");
  else if (theme === "custom" && colors) {
    body.classList.add("theme-custom");
    root.style.setProperty("--chamomile", colors.primary);
    root.style.setProperty("--chamomile-deep", colors.primary);
    root.style.setProperty("--chamomile-soft", colors.primary + "33");
    root.style.setProperty("--bg", colors.secondary);
  }
}

export function ThemeManager() {
  const [selected, setSelected] = useState<ThemeId>("default");
  const [customOpen, setCustomOpen] = useState(false);
  const [primary, setPrimary] = useState("#c9a96e");
  const [secondary, setSecondary] = useState("#f7f4ed");

  useEffect(() => {
    const saved = readSavedTheme();
    setSelected(saved);
    if (saved === "custom") {
      const raw = localStorage.getItem("vokki_theme");
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed.colors) {
            setPrimary(parsed.colors.primary);
            setSecondary(parsed.colors.secondary);
            applyTheme("custom", parsed.colors);
          }
        } catch {}
      }
    } else {
      applyTheme(saved);
    }
  }, []);

  function selectTheme(id: ThemeId) {
    setSelected(id);
    if (id === "custom") {
      setCustomOpen(true);
    } else {
      applyTheme(id);
    }
  }

  function saveTheme() {
    if (selected === "custom") {
      setCustomOpen(true);
      return;
    }
    if (selected === "default") {
      localStorage.removeItem("vokki_theme");
    } else {
      localStorage.setItem("vokki_theme", selected);
    }
    applyTheme(selected);
    alert("Tema salvo com sucesso!");
  }

  function saveCustom() {
    const colors = { primary, secondary };
    localStorage.setItem("vokki_theme", JSON.stringify({ type: "custom", colors }));
    applyTheme("custom", colors);
    setCustomOpen(false);
    alert("Tema salvo com sucesso!");
  }

  return (
    <div>
      <div className="view-header">
        <div className="view-title">Temas</div>
        <button className="btn btn-primary" style={{ width: "auto" }} onClick={saveTheme}>
          Salvar Tema
        </button>
      </div>
      <p style={{ marginBottom: "1.5rem", color: "var(--ink-soft)", fontSize: "0.9rem" }}>
        Clique em um tema para pré-visualizar. Se gostar, clique em "Salvar Tema" no topo.
      </p>
      <div className="gallery-grid">
        {THEMES.map((t) => (
          <div
            key={t.id}
            className={`gallery-card theme-card ${selected === t.id ? "selected" : ""}`}
            style={{ cursor: "pointer" }}
            onClick={() => selectTheme(t.id)}
          >
            <div className="gallery-card-image" style={{ ...t.style, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div className="gallery-card-image-placeholder" style={{ textShadow: "2px 2px 4px rgba(0,0,0,0.5)" }}>
                {t.icon}
              </div>
            </div>
            <div className="gallery-card-info">
              <div className="gallery-card-name">{t.name}</div>
              <div className="gallery-card-meta">{t.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={customOpen} onClose={() => setCustomOpen(false)} title="Cores Personalizadas">
        <div style={{ display: "flex", gap: "1.5rem", justifyContent: "center", margin: "1.5rem 0" }}>
          <div style={{ textAlign: "center" }}>
            <label className="form-label" style={{ marginBottom: "0.5rem" }}>
              Cor Primária (Botões)
            </label>
            <input
              type="color"
              value={primary}
              onChange={(e) => setPrimary(e.target.value)}
              style={{ width: "100px", height: "100px", border: "none", borderRadius: "0.5rem", cursor: "pointer", background: "none" }}
            />
          </div>
          <div style={{ textAlign: "center" }}>
            <label className="form-label" style={{ marginBottom: "0.5rem" }}>
              Cor Secundária (Fundo)
            </label>
            <input
              type="color"
              value={secondary}
              onChange={(e) => setSecondary(e.target.value)}
              style={{ width: "100px", height: "100px", border: "none", borderRadius: "0.5rem", cursor: "pointer", background: "none" }}
            />
          </div>
        </div>
        <div className="edit-actions">
          <button className="btn btn-secondary" onClick={() => setCustomOpen(false)}>
            Cancelar
          </button>
          <button className="btn btn-primary" style={{ width: "auto" }} onClick={saveCustom}>
            Salvar Cores
          </button>
        </div>
      </Modal>
    </div>
  );
}
// Catálogo de temas. A aparência de cada um está em src/app/temas.css
// (seletor [data-tema="id"]). Todos usam arte original feita em CSS/SVG:
// paletas e padrões "inspirados", sem imagens ou logos oficiais.

export type Tema = {
  id: string;
  nome: string;
  /** Frase curta que sugere a inspiração, sem usar marcas. */
  inspiracao: string;
  escuro: boolean;
  /** Três cores para a miniatura: fundo, superfície, destaque. */
  amostra: [string, string, string];
};

export const TEMAS: Tema[] = [
  { id: "padrao", nome: "Camomila", inspiracao: "O clássico do Vokki: creme e dourado", escuro: false, amostra: ["#f7f4ed", "#ffffff", "#c9a96e"] },
  { id: "folha", nome: "Ninja da Folha", inspiracao: "Laranja vibrante, espirais e espírito de ninja", escuro: false, amostra: ["#fff1e0", "#fffaf3", "#f47a1f"] },
  { id: "infinito", nome: "Infinito Azul", inspiracao: "Olhos que veem tudo, azul elétrico no escuro", escuro: true, amostra: ["#070b14", "#0e1522", "#4cc3ff"] },
  { id: "agua", nome: "Respiração da Água", inspiracao: "Ondas calmas e o xadrez verde e preto", escuro: false, amostra: ["#e8f3f2", "#fbfdfd", "#1f8a70"] },
  { id: "glicinia", nome: "Flor de Glicínia", inspiracao: "Cachos lilás que espantam o que vem da noite", escuro: false, amostra: ["#f6f0fa", "#fffcff", "#a678d4"] },
  { id: "mar", nome: "Mar Aberto", inspiracao: "Sol, mar azul e um chapéu de palha ao vento", escuro: false, amostra: ["#e6f5fc", "#ffffff", "#e63b2e"] },
  { id: "punk", nome: "Punk Rosa", inspiracao: "Neon rosa, atitude de rua e golpes certeiros", escuro: true, amostra: ["#140a12", "#1f1119", "#ff3ea5"] },
  { id: "tordo", nome: "Tordo em Chamas", inspiracao: "A garota que pegou fogo: brasas e coragem", escuro: true, amostra: ["#121011", "#1c1819", "#ff7a1a"] },
  { id: "maravilhas", nome: "País das Maravilhas", inspiracao: "Cartas, chá às seis e um coelho atrasado", escuro: false, amostra: ["#eef7f6", "#fffdf8", "#3aa6b9"] },
  { id: "biblioteca", nome: "Biblioteca Encantada", inspiracao: "Pergaminho, velas e a aluna que leu tudo", escuro: false, amostra: ["#efe4cf", "#faf3e3", "#8b2e2e"] },
  { id: "leao", nome: "Leão Dourado", inspiracao: "Coragem em vermelho e ouro", escuro: true, amostra: ["#1e0707", "#2b0c0c", "#d3a625"] },
  { id: "serpente", nome: "Serpente de Prata", inspiracao: "Ambição em verde-escuro e prata", escuro: true, amostra: ["#071a12", "#0f2419", "#2e8b57"] },
  { id: "gotico", nome: "Noite Gótica", inspiracao: "Lua cheia, estrelas e violeta profundo", escuro: true, amostra: ["#0b0a10", "#15131c", "#9d5cff"] },
];

export const TEMA_PADRAO = "padrao";
export const IDS_TEMAS = new Set([...TEMAS.map((t) => t.id), "custom"]);

/** Cores escolhidas no tema personalizado. */
export type CoresCustom = { primaria: string; fundo: string };
export type TemaSalvo = { id: string; cores?: CoresCustom };

const HEX = /^#[0-9a-f]{6}$/i;

/** Luminância relativa (0 = preto, 1 = branco). */
function luminancia(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Normaliza o que veio do banco/navegador para um tema válido. */
export function resolverTema(bruto: unknown): { id: string; escuro: boolean; estilo?: Record<string, string> } {
  const t = (bruto ?? {}) as Partial<TemaSalvo>;
  if (t.id === "custom" && t.cores && HEX.test(t.cores.primaria) && HEX.test(t.cores.fundo)) {
    return {
      id: "custom",
      escuro: luminancia(t.cores.fundo) < 0.18,
      estilo: { "--c-pri": t.cores.primaria, "--c-fundo": t.cores.fundo },
    };
  }
  const tema = TEMAS.find((x) => x.id === t.id) ?? TEMAS[0];
  return { id: tema.id, escuro: tema.escuro };
}

/** Converte o valor antigo do localStorage ("gothic", JSON custom…) para o novo formato. */
export function temaDoLegado(raw: string | null): TemaSalvo | null {
  if (!raw) return null;
  const mapa: Record<string, string> = { gothic: "gotico", naruto: "folha", grifinoria: "leao", sonserina: "serpente" };
  if (mapa[raw]) return { id: mapa[raw] };
  try {
    const j = JSON.parse(raw);
    if (j?.type === "custom" && HEX.test(j.colors?.primary) && HEX.test(j.colors?.secondary)) {
      return { id: "custom", cores: { primaria: j.colors.primary, fundo: j.colors.secondary } };
    }
  } catch {}
  return null;
}

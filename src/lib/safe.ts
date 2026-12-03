// Validações leves de URL e cor, sem dependências: podem ir para o navegador.

/** Aceita só URLs https (imagens vindas do Storage) — evita injeção em src/url(). */
export function safeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Aceita só cores hex (#rgb / #rrggbb) — usada em temas e cor da comunidade. */
export function safeHexColor(cor: string | null | undefined, padrao = "#a8893f"): string {
  return cor && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(cor) ? cor : padrao;
}

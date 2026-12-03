import "server-only";

/** Extrai hashtags de um texto livre: "#Filmes, terror  #RPG" → ["filmes","terror","rpg"]. */
export function lerTags(texto: string): string[] {
  const tags = texto
    .toLowerCase()
    .split(/[\s,;]+/)
    .map((t) => t.replace(/^#+/, "").normalize("NFC").replace(/[^\p{L}\p{N}_-]/gu, ""))
    .filter((t) => t.length >= 2 && t.length <= 30);
  return [...new Set(tags)].slice(0, 6);
}

/** Código de 6 caracteres sem letras/números ambíguos (0/O, 1/I). */
export function novoCodigo(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function participa(joined: unknown, id: string | number): boolean {
  return Array.isArray(joined) && joined.map(String).includes(String(id));
}

/** Nome do arquivo no Storage a partir da URL pública (ou null se não for do bucket). */
export function arquivoDe(url: string | null | undefined, bucket: "gallery" | "avatars"): string | null {
  if (!url) return null;
  const marca = `/storage/v1/object/public/${bucket}/`;
  const i = url.indexOf(marca);
  if (i < 0) return null;
  const nome = decodeURIComponent(url.slice(i + marca.length).split("?")[0]);
  return nome && !nome.includes("..") ? nome : null;
}

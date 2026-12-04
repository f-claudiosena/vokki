// Tipos de conteúdo que podem ser denunciados e motivos (iguais aos do SQL).

export const TIPOS_DENUNCIA = [
  "post", "comentario", "recado", "mensagem", "imagem", "comentario_imagem",
  "topico", "resposta", "perfil", "roda", "comunidade",
] as const;
export type TipoDenuncia = (typeof TIPOS_DENUNCIA)[number];

export const MOTIVOS: { id: string; rotulo: string }[] = [
  { id: "menor", rotulo: "Envolve menor de idade (sexualização ou exploração)" },
  { id: "sexual", rotulo: "Pornografia ou nudez" },
  { id: "intimo", rotulo: "Imagem íntima sem consentimento" },
  { id: "odio", rotulo: "Ódio, racismo ou ameaça" },
  { id: "assedio", rotulo: "Assédio ou perseguição" },
  { id: "dados", rotulo: "Expõe dados pessoais" },
  { id: "golpe", rotulo: "Golpe, link malicioso ou ilegal" },
  { id: "violencia", rotulo: "Violência real ou incentivo à automutilação" },
  { id: "spam", rotulo: "Spam" },
  { id: "outro", rotulo: "Outro motivo" },
];
export const ROTULO_MOTIVO = Object.fromEntries(MOTIVOS.map((m) => [m.id, m.rotulo]));

export const ROTULO_TIPO: Record<TipoDenuncia, string> = {
  post: "Post", comentario: "Comentário", recado: "Recado", mensagem: "Mensagem de rabisco",
  imagem: "Imagem da galeria", comentario_imagem: "Comentário em imagem", topico: "Tópico de comunidade",
  resposta: "Resposta em comunidade", perfil: "Perfil", roda: "Rabisco", comunidade: "Comunidade",
};

/** Tipos que a administração consegue remover direto (perfil e comunidade: suspender o dono). */
export const REMOVIVEIS = new Set<TipoDenuncia>([
  "post", "comentario", "recado", "mensagem", "imagem", "comentario_imagem", "topico", "resposta", "roda",
]);

/**
 * De onde vem cada tipo: tabela, quem é o dono e quais colunas formam o trecho.
 * Usado para guardar uma cópia do conteúdo no momento da denúncia.
 */
export const ORIGEM: Record<TipoDenuncia, { tabela: string; dono: string; texto: string[]; imagem?: string }> = {
  post: { tabela: "posts", dono: "user_id", texto: ["content"], imagem: "image_url" },
  comentario: { tabela: "comments", dono: "user_id", texto: ["content"] },
  recado: { tabela: "recados", dono: "sender_id", texto: ["content"] },
  mensagem: { tabela: "messages", dono: "user_id", texto: ["content"] },
  imagem: { tabela: "gallery_items", dono: "user_id", texto: ["description"], imagem: "image_url" },
  comentario_imagem: { tabela: "gallery_comments", dono: "user_id", texto: ["content"] },
  topico: { tabela: "community_topics", dono: "user_id", texto: ["title", "content"] },
  resposta: { tabela: "community_topic_replies", dono: "user_id", texto: ["content"] },
  perfil: { tabela: "profiles", dono: "id", texto: ["name", "bio"], imagem: "avatar_url" },
  roda: { tabela: "topics", dono: "user_id", texto: ["title", "description"] },
  comunidade: { tabela: "communities", dono: "creator_id", texto: ["name", "description"], imagem: "cover_url" },
};

/** Texto puro a partir de HTML de usuário (para o trecho guardado na denúncia). */
export function textoPuro(html: string, max = 600) {
  return html
    .replace(/<(br|\/p|\/div|\/li)[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

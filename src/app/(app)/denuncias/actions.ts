"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { MOTIVOS, ORIGEM, TIPOS_DENUNCIA, textoPuro, type TipoDenuncia } from "@/lib/denuncias";
import { UUID } from "@/lib/friends";

type Resultado = { error: string | null };

/**
 * Registra uma denúncia. O trecho e o dono do conteúdo são lidos aqui no servidor,
 * com a sessão de quem denuncia (só o que essa pessoa consegue ver).
 */
export async function denunciar(tipo: string, alvoId: string, fd: FormData): Promise<Resultado> {
  if (!TIPOS_DENUNCIA.includes(tipo as TipoDenuncia) || !/^[\w-]{1,64}$/.test(alvoId)) {
    return { error: "Conteúdo inválido." };
  }
  const motivo = String(fd.get("motivo") ?? "");
  if (!MOTIVOS.some((m) => m.id === motivo)) return { error: "Escolha um motivo." };
  const detalhe = String(fd.get("detalhe") ?? "").trim().slice(0, 1000);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };

  const o = ORIGEM[tipo as TipoDenuncia];
  const colunas = [o.dono, ...o.texto, ...(o.imagem ? [o.imagem] : [])].join(", ");
  const { data: alvo } = await supabase.from(o.tabela).select(colunas).eq("id", alvoId).maybeSingle();
  if (!alvo) return { error: "Esse conteúdo não existe mais." };
  const linha = alvo as unknown as Record<string, unknown>;
  const dono = String(linha[o.dono] ?? "");
  if (dono === user.id) return { error: "Você não pode denunciar o próprio conteúdo." };

  const trecho = textoPuro(o.texto.map((c) => String(linha[c] ?? "")).filter(Boolean).join("\n"));
  const imagem = o.imagem && typeof linha[o.imagem] === "string" ? String(linha[o.imagem]).slice(0, 500) : null;

  const { error } = await supabase.from("denuncias").insert([{
    autor_id: user.id,
    tipo,
    alvo_id: alvoId,
    alvo_usuario: UUID.test(dono) ? dono : null,
    motivo,
    detalhe,
    trecho,
    imagem,
  }]);
  if (error?.code === "23505") return { error: null }; // já denunciado por você: tudo certo
  if (error) return { error: "Não foi possível enviar a denúncia. Tente de novo." };
  revalidatePath("/admin");
  return { error: null };
}

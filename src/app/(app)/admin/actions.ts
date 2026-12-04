"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { REMOVIVEIS, type TipoDenuncia } from "@/lib/denuncias";
import { arquivoDe } from "@/lib/storage";
import { UUID } from "@/lib/friends";

type Resultado = { error: string | null };

// Todas as funções conferem no banco se quem chamou é administrador.
const semPermissao = (e: { code?: string } | null) => (e?.code === "42501" ? "Sem permissão." : "Não foi possível concluir.");

export async function fecharDenuncia(id: string, status: "resolvida" | "descartada"): Promise<Resultado> {
  if (!UUID.test(id)) return { error: "Denúncia inválida." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("vokki_admin_fechar", { p_id: id, p_status: status });
  revalidatePath("/admin");
  return { error: error ? semPermissao(error) : null };
}

/** Remove o conteúdo denunciado (e o arquivo de imagem, se houver) e fecha a denúncia. */
export async function removerConteudo(denunciaId: string, tipo: string, alvoId: string, imagem: string | null): Promise<Resultado> {
  if (!REMOVIVEIS.has(tipo as TipoDenuncia)) return { error: "Esse tipo não é removível. Suspenda a conta, se for o caso." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("vokki_admin_remover", { p_tipo: tipo, p_id: alvoId });
  if (error) return { error: semPermissao(error) };
  const arq = arquivoDe(imagem, "gallery");
  if (arq && (tipo === "imagem" || tipo === "post")) await supabase.storage.from("gallery").remove([arq]);
  await supabase.rpc("vokki_admin_fechar", { p_id: denunciaId, p_status: "resolvida" });
  revalidatePath("/admin");
  return { error: null };
}

export async function suspenderConta(usuario: string, dias: number): Promise<Resultado> {
  if (!UUID.test(usuario)) return { error: "Pessoa inválida." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("vokki_admin_suspender", { p_user: usuario, p_dias: dias });
  revalidatePath("/admin");
  return { error: error ? semPermissao(error) : null };
}

/** Marca a conta como de menor de idade: fica bloqueada no aviso de idade e é desconectada. */
export async function marcarMenor(usuario: string): Promise<Resultado> {
  if (!UUID.test(usuario)) return { error: "Pessoa inválida." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("vokki_admin_marcar_menor", { p_user: usuario });
  revalidatePath("/admin");
  if (error?.code === "PGRST202") return { error: "Rode o sql/20261206_idade.sql no Supabase primeiro." };
  return { error: error ? semPermissao(error) : null };
}

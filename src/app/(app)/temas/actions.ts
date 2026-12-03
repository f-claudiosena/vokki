"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { resolverTema, type TemaSalvo } from "@/lib/temas";

/** Salva o tema na conta (metadados do usuário no Supabase Auth): vale em qualquer aparelho. */
export async function salvarTema(tema: TemaSalvo): Promise<{ error: string | null }> {
  const valido = resolverTema(tema);
  const salvo: TemaSalvo = valido.id === "custom" ? { id: "custom", cores: tema.cores } : { id: valido.id };
  if (tema.id !== salvo.id) return { error: "Tema inválido." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ data: { vokki_tema: salvo } });
  if (error) return { error: "Não foi possível salvar o tema." };
  revalidatePath("/", "layout");
  return { error: null };
}

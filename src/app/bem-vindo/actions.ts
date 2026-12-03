"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { IDADE_MINIMA, TERMOS_VERSAO, idade } from "@/lib/site";

export type AceiteState = { error: string | null };

export async function aceitarTermos(_prev: AceiteState, fd: FormData): Promise<AceiteState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (user.user_metadata?.vokki_menor) return { error: `O Vokki é só para maiores de ${IDADE_MINIMA} anos.` };

  const anos = idade(String(fd.get("nascimento") ?? ""));
  if (anos === null) return { error: "Informe uma data de nascimento válida." };
  if (fd.get("termos") !== "on") return { error: "Para continuar, aceite os Termos de uso e a Política de Privacidade." };

  if (anos < IDADE_MINIMA) {
    // A data não é guardada; fica só a marcação de que a conta não pode usar o site.
    await supabase.auth.updateUser({ data: { vokki_menor: true } });
    return { error: `O Vokki é só para maiores de ${IDADE_MINIMA} anos. Sua conta não pode usar o site.` };
  }

  const { error } = await supabase.auth.updateUser({
    data: { vokki_aceite: { versao: TERMOS_VERSAO, em: new Date().toISOString() } },
  });
  if (error) return { error: "Não foi possível salvar. Tente de novo." };
  redirect("/inicio");
}

export async function sairDaConta() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

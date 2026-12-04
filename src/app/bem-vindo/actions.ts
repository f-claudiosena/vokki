"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TERMOS_VERSAO, aceiteValido, idade } from "@/lib/site";
import { confirmarIdade, situacaoIdade } from "@/lib/idade";

export type AceiteState = { error: string | null };

export async function aceitarTermos(_prev: AceiteState, fd: FormData): Promise<AceiteState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const situacao = await situacaoIdade(supabase, user);
  if (situacao === "menor") redirect("/bem-vindo");
  const precisaTermos = !aceiteValido(user.user_metadata?.vokki_aceite);

  if (situacao === "pendente") {
    const nascimento = String(fd.get("nascimento") ?? "");
    const anos = idade(nascimento);
    if (anos === null) return { error: "Informe uma data de nascimento válida." };
    if (precisaTermos && fd.get("termos") !== "on") {
      return { error: "Para continuar, aceite os Termos de uso e a Política de Privacidade." };
    }
    // A data não é guardada: o banco calcula a idade e guarda só se é maior ou não.
    const maior = await confirmarIdade(supabase, nascimento, anos);
    if (maior === null) return { error: "Não foi possível salvar. Tente de novo." };
    if (!maior) redirect("/bem-vindo"); // mostra o aviso de bloqueio
  } else if (precisaTermos && fd.get("termos") !== "on") {
    return { error: "Para continuar, aceite os Termos de uso e a Política de Privacidade." };
  }

  if (precisaTermos) {
    const { error } = await supabase.auth.updateUser({
      data: { vokki_aceite: { versao: TERMOS_VERSAO, em: new Date().toISOString() } },
    });
    if (error) return { error: "Não foi possível salvar. Tente de novo." };
  }
  redirect("/inicio");
}

export async function sairDaConta() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

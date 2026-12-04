import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { aceiteValido } from "@/lib/site";

export type SituacaoIdade = "maior" | "menor" | "pendente";

// Função ainda não criada no banco (sql/20261206_idade.sql não foi rodado).
const semFuncao = (e: { code?: string } | null) => e?.code === "PGRST202" || e?.code === "42883";

/**
 * Situação de idade da conta. Vem da tabela vokki_idade, que o usuário não consegue
 * alterar. Enquanto o SQL da idade não for rodado, usa a marcação antiga (user_metadata).
 */
export async function situacaoIdade(supabase: SupabaseClient, user: User): Promise<SituacaoIdade> {
  const meta = user.user_metadata ?? {};
  if (meta.vokki_menor) return "menor";
  const { data, error } = await supabase.rpc("vokki_maior_de_idade");
  if (error) {
    if (semFuncao(error)) return aceiteValido(meta.vokki_aceite) ? "maior" : "pendente";
    return "pendente";
  }
  if (data === true) return "maior";
  if (data === false) return "menor";
  return "pendente";
}

/** Confirma a idade no banco. Devolve true (maior), false (menor) ou null (erro). */
export async function confirmarIdade(supabase: SupabaseClient, nascimento: string, anos: number): Promise<boolean | null> {
  const { data, error } = await supabase.rpc("vokki_confirmar_idade", { p_nascimento: nascimento });
  if (!error) return data === true;
  if (!semFuncao(error)) return null;
  // Banco antigo: guarda só a marcação de menor, como antes.
  const maior = anos >= 18;
  if (!maior) await supabase.auth.updateUser({ data: { vokki_menor: true } });
  return maior;
}

import { createClient } from "@/lib/supabase/server";
import { resolverTema, type TemaSalvo } from "@/lib/temas";
import { ThemeManager } from "@/components/ThemeManager";

export const metadata = { title: "Temas · Vokki" };

export default async function TemasPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const bruto = user?.user_metadata?.vokki_tema as TemaSalvo | undefined;
  const r = resolverTema(bruto);
  const atual: TemaSalvo = r.id === "custom" ? { id: "custom", cores: bruto!.cores } : { id: r.id };
  return <ThemeManager atual={atual} />;
}

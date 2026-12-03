import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// "Baixar meus dados" (LGPD, art. 18): um JSON com tudo o que a pessoa publicou.
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });
  const me = user.id;

  const consultas = {
    perfil: supabase.from("profiles").select("*").eq("id", me).maybeSingle(),
    posts: supabase.from("posts").select("*").eq("user_id", me),
    comentarios: supabase.from("comments").select("*").eq("user_id", me),
    reacoes: supabase.from("reactions").select("*").eq("user_id", me),
    recados_enviados: supabase.from("recados").select("*").eq("sender_id", me),
    recados_recebidos: supabase.from("recados").select("*").eq("receiver_id", me),
    amizades: supabase.from("friends").select("*").or(`requester_id.eq.${me},addressee_id.eq.${me}`),
    galeria: supabase.from("gallery_items").select("*").eq("user_id", me),
    comentarios_galeria: supabase.from("gallery_comments").select("*").eq("user_id", me),
    facetas: supabase.from("facetas").select("*").eq("user_id", me),
    comunidades_criadas: supabase.from("communities").select("*").eq("creator_id", me),
    participacao_comunidades: supabase.from("community_members").select("*").eq("user_id", me),
    topicos: supabase.from("community_topics").select("*").eq("user_id", me),
    respostas: supabase.from("community_topic_replies").select("*").eq("user_id", me),
    rodas_criadas: supabase.from("topics").select("*").eq("user_id", me),
    mensagens: supabase.from("messages").select("*").eq("user_id", me),
    bloqueios: supabase.from("bloqueios").select("*").eq("quem", me),
    denuncias_feitas: supabase.from("denuncias").select("*").eq("autor_id", me),
  };
  const nomes = Object.keys(consultas) as (keyof typeof consultas)[];
  const resultados = await Promise.all(nomes.map((n) => consultas[n]));

  const dados: Record<string, unknown> = {
    gerado_em: new Date().toISOString(),
    conta: {
      id: me,
      email: user.email,
      criada_em: user.created_at,
      login_por: user.app_metadata?.provider,
      preferencias: { tema: user.user_metadata?.vokki_tema ?? null, aceite_dos_termos: user.user_metadata?.vokki_aceite ?? null },
    },
  };
  nomes.forEach((n, i) => (dados[n] = resultados[i].data ?? []));

  return new NextResponse(JSON.stringify(dados, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="vokki-meus-dados-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

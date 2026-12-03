import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { sanitizeHTML, stripHTML } from "@/lib/sanitize";
import { formatDate } from "@/lib/format";
import { contexto, pode } from "@/lib/comunidades";
import { Avatar } from "@/components/Avatar";

type Topico = {
  id: string;
  title: string;
  content: string | null;
  type: "topico" | "evento" | "enquete";
  event_date: string | null;
  created_at: string;
  user_id: string;
  is_pinned?: boolean;
  is_locked?: boolean;
  author: { name: string; avatar_url: string | null } | null;
  replies: { count: number }[] | null;
};

const TIPOS = [
  { v: "", t: "Tudo" },
  { v: "topico", t: "Tópicos" },
  { v: "enquete", t: "Enquetes" },
  { v: "evento", t: "Eventos" },
];
const ROTULO_TIPO = { topico: "Tópico", enquete: "Enquete", evento: "Evento" };

function dataHora(ts: string | null) {
  if (!ts) return "";
  const d = new Date(ts);
  return isNaN(d.getTime()) ? "" : d.toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Fortaleza" });
}

export default async function ComunidadePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tipo?: string }>;
}) {
  const [{ id }, { tipo }] = await Promise.all([params, searchParams]);
  const filtro = ["topico", "enquete", "evento"].includes(tipo ?? "") ? tipo! : "";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const ctx = (await contexto(supabase, id, user!.id))!;
  const { com, papel, podeVer } = ctx;

  if (!podeVer) {
    return (
      <div className="empty-state">
        <h3>Comunidade privada</h3>
        <p>{papel === "pending" ? "Seu pedido está aguardando aprovação." : "Peça para entrar para ver os tópicos."}</p>
      </div>
    );
  }

  const { data } = await supabase
    .from("community_topics")
    .select("*, author:profiles!community_topics_user_id_fkey(name, avatar_url), replies:community_topic_replies(count)")
    .eq("community_id", id)
    .order("created_at", { ascending: false })
    .limit(200);
  const todos = ((data ?? []) as Topico[]).map((t) => ({
    ...t,
    author: Array.isArray(t.author) ? t.author[0] ?? null : t.author,
  }));
  const lista = todos
    .filter((t) => !filtro || t.type === filtro)
    .sort((a, b) => Number(!!b.is_pinned) - Number(!!a.is_pinned));

  const agora = Date.now();
  const eventos = todos
    .filter((t) => t.type === "evento" && t.event_date && Date.parse(t.event_date) >= agora - 864e5)
    .sort((a, b) => Date.parse(a.event_date!) - Date.parse(b.event_date!))
    .slice(0, 5);

  // Mais ativos nos últimos 7 dias (tópicos + respostas).
  const desde = new Date(agora - 7 * 864e5).toISOString();
  const ids = todos.map((t) => t.id);
  const { data: respostas } = ids.length
    ? await supabase.from("community_topic_replies").select("user_id").in("topic_id", ids).gte("created_at", desde)
    : { data: [] as { user_id: string }[] };
  const placar = new Map<string, number>();
  for (const t of todos) if (t.created_at >= desde) placar.set(t.user_id, (placar.get(t.user_id) ?? 0) + 1);
  for (const r of respostas ?? []) placar.set(r.user_id, (placar.get(r.user_id) ?? 0) + 1);
  const topIds = [...placar.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const { data: perfis } = topIds.length
    ? await supabase.from("profiles").select("id, name, avatar_url").in("id", topIds.map(([u]) => u))
    : { data: [] as { id: string; name: string; avatar_url: string | null }[] };

  const podeCriar =
    pode(com, papel, com.perm_topicos) || pode(com, papel, com.perm_enquetes) || pode(com, papel, com.perm_eventos);

  return (
    <div className="com-grid">
      <div>
        <div className="section-head">
          <nav className="chips" aria-label="Filtrar por tipo">
            {TIPOS.map((t) => (
              <Link key={t.v} href={t.v ? `?tipo=${t.v}` : "?"} className={`chip ${filtro === t.v ? "active" : ""}`}
                aria-current={filtro === t.v ? "true" : undefined}>
                {t.t}
              </Link>
            ))}
          </nav>
          {podeCriar && <Link href={`/comunidades/${id}/novo`} className="btn btn-primary btn-inline btn-small">Novo</Link>}
        </div>

        {lista.length === 0 ? (
          <div className="empty-state">
            <h3>Nada por aqui ainda</h3>
            <p>{podeCriar ? "Comece a conversa criando o primeiro tópico." : papel === null ? "Participe da comunidade para criar tópicos." : "Os moderadores ainda não publicaram nada."}</p>
          </div>
        ) : (
          lista.map((t) => (
            <Link key={t.id} href={`/comunidades/${id}/t/${t.id}`} className={`community-topic-row ${t.is_pinned ? "fixado" : ""}`}>
              <div className="topic-row-top">
                <span className={`tipo-tag ${t.type}`}>{ROTULO_TIPO[t.type] ?? "Tópico"}</span>
                {t.is_pinned && <span className="tipo-tag fixado">Fixado</span>}
                {t.is_locked && <span className="tipo-tag trancado">Trancado</span>}
              </div>
              <h3 className="topic-row-title">{t.title}</h3>
              {t.type === "evento" && t.event_date && <p className="topic-row-event">📅 {dataHora(t.event_date)}</p>}
              {t.content && <p className="topic-row-preview">{stripHTML(t.content).slice(0, 140)}</p>}
              <p className="topic-row-meta">
                {t.author?.name ?? "Alguém"} · {formatDate(t.created_at)} · {t.replies?.[0]?.count ?? 0} respostas
              </p>
            </Link>
          ))
        )}
      </div>

      <aside className="com-side">
        {com.rules && (
          <section className="community-sidebar-box">
            <h4>Regras</h4>
            <div className="com-rules" dangerouslySetInnerHTML={{ __html: sanitizeHTML(com.rules) }} />
          </section>
        )}
        <section className="community-sidebar-box">
          <h4>Próximos eventos</h4>
          {eventos.length === 0 ? <p className="search-hint">Nenhum evento marcado.</p> : eventos.map((e) => (
            <Link key={e.id} href={`/comunidades/${id}/t/${e.id}`} className="community-sidebar-item side-link">
              <span><strong>{e.title}</strong><br /><small>{dataHora(e.event_date)}</small></span>
            </Link>
          ))}
        </section>
        <section className="community-sidebar-box">
          <h4>Mais ativos (7 dias)</h4>
          {topIds.length === 0 ? <p className="search-hint">Ninguém ainda.</p> : topIds.map(([uid, n]) => {
            const p = perfis?.find((x) => x.id === uid);
            return (
              <Link key={uid} href={`/perfil/${uid}`} className="community-sidebar-item side-link">
                <Avatar src={p?.avatar_url} name={p?.name} size={26} />
                <span className="grow">{p?.name ?? "Alguém"}</span>
                <small>{n}</small>
              </Link>
            );
          })}
        </section>
      </aside>
    </div>
  );
}

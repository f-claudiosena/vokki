import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sanitizeHTML } from "@/lib/sanitize";
import { formatDate } from "@/lib/format";
import { contexto, ehMod, pode } from "@/lib/comunidades";
import { Avatar } from "@/components/Avatar";
import { BotaoAcao } from "@/components/BotaoAcao";
import { Denunciar } from "@/components/Denunciar";
import { apagarResposta, moderarTopico, responderTopico, votar } from "../../../actions";
import { RespostaForm } from "./RespostaForm";

type Autor = { name: string; avatar_url: string | null } | null;
const um = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

function dataHora(ts: string | null | undefined) {
  if (!ts) return "";
  const d = new Date(ts);
  return isNaN(d.getTime()) ? "" : d.toLocaleString("pt-BR", { dateStyle: "full", timeStyle: "short", timeZone: "America/Fortaleza" });
}

export default async function TopicoPage({ params }: { params: Promise<{ id: string; tid: string }> }) {
  const { id, tid } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const me = user!.id;
  const { com, papel, podeVer } = (await contexto(supabase, id, me))!;
  if (!podeVer) notFound();

  const { data: t } = await supabase
    .from("community_topics")
    .select("*, author:profiles!community_topics_user_id_fkey(name, avatar_url)")
    .eq("id", tid)
    .eq("community_id", id)
    .maybeSingle();
  if (!t) notFound();

  const [{ data: respostas }, { data: opcoes }] = await Promise.all([
    supabase
      .from("community_topic_replies")
      .select("id, content, created_at, user_id, author:profiles!community_topic_replies_user_id_fkey(name, avatar_url)")
      .eq("topic_id", tid)
      .order("created_at", { ascending: true }),
    t.type === "enquete"
      ? supabase.from("community_poll_options").select("id, option_text, votes:community_poll_votes(user_id)").eq("topic_id", tid).order("id")
      : Promise.resolve({ data: null }),
  ]);

  const mod = ehMod(papel);
  const autor = um<Autor>(t.author);
  const encerrada = t.poll_closes_at ? Date.parse(t.poll_closes_at) < Date.now() : false;
  const podeVotar = !encerrada && pode(com, papel, "membros");
  const totalVotos = (opcoes ?? []).reduce((s, o) => s + (o.votes?.length ?? 0), 0);
  const votantes = new Set((opcoes ?? []).flatMap((o) => (o.votes ?? []).map((v: { user_id: string }) => v.user_id))).size;
  const podeResponder = (!t.is_locked || mod) && pode(com, papel, com.perm_responder);
  const base = `/comunidades/${id}`;

  return (
    <div>
      <article className="panel topico">
        <div className="topic-row-top">
          <span className={`tipo-tag ${t.type}`}>{t.type === "enquete" ? "Enquete" : t.type === "evento" ? "Evento" : "Tópico"}</span>
          {t.is_pinned && <span className="tipo-tag fixado">Fixado</span>}
          {t.is_locked && <span className="tipo-tag trancado">Trancado</span>}
        </div>
        <h2 className="topico-titulo">{t.title}</h2>
        <Link href={t.user_id === me ? "/perfil" : `/perfil/${t.user_id}`} className="post-author-link">
          <Avatar src={autor?.avatar_url} name={autor?.name} size={34} />
          <span>
            <span className="message-author">{autor?.name ?? "Alguém"}</span>
            <span className="message-time">{formatDate(t.created_at)}</span>
          </span>
        </Link>

        {t.type === "evento" && t.event_date && (
          <p className="evento-data"><span aria-hidden>📅</span> {dataHora(t.event_date)}</p>
        )}
        {t.content && <div className="message-body topico-corpo" dangerouslySetInnerHTML={{ __html: sanitizeHTML(t.content) }} />}

        {t.type === "enquete" && (
          <section className="enquete" aria-label="Enquete">
            {(opcoes ?? []).map((o) => {
              const n = o.votes?.length ?? 0;
              const pct = totalVotos ? Math.round((n / totalVotos) * 100) : 0;
              const meu = (o.votes ?? []).some((v: { user_id: string }) => v.user_id === me);
              const barra = (
                <>
                  <span className="enquete-linha">
                    <span>{meu && "✓ "}{o.option_text}</span>
                    <span>{pct}% · {n}</span>
                  </span>
                  <span className="community-poll-bar-track"><span className="community-poll-bar-fill" style={{ width: `${pct}%` }} /></span>
                </>
              );
              return podeVotar ? (
                <BotaoAcao key={o.id} acao={votar.bind(null, id, String(o.id))} className={`enquete-opcao ${meu ? "minha" : ""}`}
                  rotulo={`${meu ? "Tirar voto de" : "Votar em"} ${o.option_text}`}>
                  {barra}
                </BotaoAcao>
              ) : (
                <div key={o.id} className={`enquete-opcao ${meu ? "minha" : ""}`}>{barra}</div>
              );
            })}
            <p className="search-hint">
              {votantes} {votantes === 1 ? "pessoa votou" : "pessoas votaram"}
              {t.poll_multiple ? " · várias opções permitidas" : ""}
              {t.poll_closes_at ? ` · ${encerrada ? "encerrada em" : "encerra em"} ${dataHora(t.poll_closes_at)}` : ""}
              {!podeVotar && !encerrada ? " · só membros votam" : ""}
            </p>
          </section>
        )}

        {(mod || t.user_id === me) && (
          <div className="btn-row mod-bar">
            {mod && (
              <>
                <BotaoAcao acao={moderarTopico.bind(null, id, tid, t.is_pinned ? "desafixar" : "fixar")}>
                  {t.is_pinned ? "Desafixar" : "Fixar"}
                </BotaoAcao>
                <BotaoAcao acao={moderarTopico.bind(null, id, tid, t.is_locked ? "destrancar" : "trancar")}>
                  {t.is_locked ? "Destrancar" : "Trancar"}
                </BotaoAcao>
              </>
            )}
            <BotaoAcao acao={moderarTopico.bind(null, id, tid, "apagar")} confirmar="Apagar este tópico e todas as respostas?"
              depois={base} className="btn btn-secondary btn-inline btn-small perigo">
              Apagar
            </BotaoAcao>
          </div>
        )}
        {t.user_id !== me && (
          <p className="denunciar-linha"><Denunciar tipo="topico" alvoId={tid} texto="Denunciar tópico" /></p>
        )}
      </article>

      <h3 className="section-label" id="t-respostas">{respostas?.length ?? 0} respostas</h3>
      <div aria-labelledby="t-respostas">
        {(respostas ?? []).map((r) => {
          const a = um<Autor>(r.author);
          return (
            <div className="recado-card resposta" key={r.id}>
              <header className="recado-header">
                <Link href={r.user_id === me ? "/perfil" : `/perfil/${r.user_id}`} className="post-author-link">
                  <Avatar src={a?.avatar_url} name={a?.name} size={32} />
                  <span>
                    <span className="message-author">{a?.name ?? "Alguém"}</span>
                    <span className="message-time">{formatDate(r.created_at)}</span>
                  </span>
                </Link>
                {(mod || r.user_id === me) && (
                  <BotaoAcao acao={apagarResposta.bind(null, id, String(r.id))} confirmar="Apagar esta resposta?"
                    className="icon-btn-quiet" rotulo="Apagar resposta">×</BotaoAcao>
                )}
                {r.user_id !== me && <Denunciar tipo="resposta" alvoId={String(r.id)} texto="⚑" />}
              </header>
              <div className="recado-content" dangerouslySetInnerHTML={{ __html: sanitizeHTML(r.content) }} />
            </div>
          );
        })}
      </div>

      {podeResponder ? (
        <RespostaForm responder={responderTopico.bind(null, id, tid)} />
      ) : (
        <p className="search-hint centro">
          {t.is_locked ? "Tópico trancado pelos moderadores." : papel === null ? "Participe da comunidade para responder." : "Você não pode responder aqui."}
        </p>
      )}
      <p><Link href={base} className="back-btn">← Voltar aos tópicos</Link></p>
    </div>
  );
}

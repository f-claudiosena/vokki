import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeImageUrl, sanitizeHTML } from "@/lib/sanitize";
import { formatDate } from "@/lib/format";
import { participa } from "@/lib/rodas";
import { Avatar } from "@/components/Avatar";
import { BotaoAcao } from "@/components/BotaoAcao";
import { AoVivo } from "@/components/AoVivo";
import { Denunciar } from "@/components/Denunciar";
import { meusBloqueios } from "@/lib/bloqueios";
import { alternarVisibilidade, apagarMensagem, apagarRoda, enviarMensagem, sairRoda } from "../actions";
import { MensagemForm } from "./MensagemForm";

type Msg = {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  author_character_id: string | null;
  facetas: { name: string; image_url: string | null } | { name: string; image_url: string | null }[] | null;
};

function horario(ts: string) {
  const d = new Date(ts);
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Fortaleza" });
}

export default async function RodaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[\w-]{1,64}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const me = user!.id;

  const [{ data: roda }, { data: perfil }] = await Promise.all([
    supabase.from("topics").select("*").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("joined_topics").eq("id", me).single(),
  ]);
  if (!roda) notFound();

  const dono = roda.user_id === me;
  const entrou = participa(perfil?.joined_topics, roda.id);
  if (!dono && !entrou && !roda.is_public) {
    return (
      <div className="empty-state">
        <h3>Rabisco privado</h3>
        <p>Peça o código de 6 letras a quem criou e use “Entrar” na página de Rabiscos.</p>
        <p><Link href="/rabiscos" className="back-btn">← Rabiscos</Link></p>
      </div>
    );
  }

  const [{ data: msgs }, { data: minhasFacetas }, { data: criador }, bloqueados] = await Promise.all([
    supabase.from("messages").select("id, user_id, content, created_at, author_character_id, facetas(name, image_url)")
      .eq("topic_id", id).order("created_at", { ascending: true }).limit(300),
    supabase.from("facetas").select("id, name").eq("user_id", me).order("name"),
    supabase.from("profiles").select("name").eq("id", roda.user_id).maybeSingle(),
    meusBloqueios(supabase, me),
  ]);
  const mensagens = (msgs ?? []) as Msg[];
  const ids = [...new Set(mensagens.map((m) => m.user_id))];
  const { data: pessoas } = ids.length
    ? await supabase.from("profiles").select("id, name, avatar_url").in("id", ids)
    : { data: [] as { id: string; name: string; avatar_url: string | null }[] };
  const pessoa = new Map((pessoas ?? []).map((p) => [p.id, p]));

  return (
    <div className="roda">
      <AoVivo rodaId={String(roda.id)} />
      <header className="panel roda-header">
        <div className="topic-row-top">
          <span className={`tipo-tag ${roda.is_public ? "topico" : "trancado"}`}>{roda.is_public ? "Público" : "Privado"}</span>
          <span className="search-hint">por {dono ? "você" : criador?.name ?? "alguém"} · {formatDate(roda.created_at)}</span>
        </div>
        <h1 className="topico-titulo">{roda.title}</h1>
        {roda.description && <p className="roda-desc">{roda.description}</p>}
        {!!roda.tags?.length && (
          <p className="tags">{(roda.tags as string[]).map((t) => <Link key={t} href={`/rabiscos?tag=${encodeURIComponent(t)}`} className="tag">#{t}</Link>)}</p>
        )}
        {(dono || entrou) && roda.code && (
          <p className="roda-codigo">Código para convidar: <strong className="codigo">{roda.code}</strong></p>
        )}
        <div className="btn-row mod-bar">
          {dono ? (
            <>
              {"is_public" in roda && (
                <BotaoAcao acao={alternarVisibilidade.bind(null, String(roda.id), !roda.is_public)}
                  confirmar={roda.is_public ? "Tornar privado? Só quem tem o código verá." : "Tornar público? Aparecerá em Explorar."}>
                  {roda.is_public ? "Tornar privado" : "Tornar público"}
                </BotaoAcao>
              )}
              <BotaoAcao acao={apagarRoda.bind(null, String(roda.id))} confirmar="Apagar o rabisco e todas as mensagens?"
                depois="/rabiscos" className="btn btn-secondary btn-inline btn-small perigo">Apagar rabisco</BotaoAcao>
            </>
          ) : entrou ? (
            <BotaoAcao acao={sairRoda.bind(null, String(roda.id))} confirmar="Sair deste rabisco?" depois="/rabiscos">Sair do rabisco</BotaoAcao>
          ) : null}
          {!dono && <Denunciar tipo="roda" alvoId={String(roda.id)} texto="Denunciar rabisco" />}
        </div>
      </header>

      <ol className="chat" aria-label="Mensagens">
        {mensagens.length === 0 && <li className="search-hint centro">Ninguém falou ainda. Comece a conversa!</li>}
        {mensagens.map((m) => {
          const faceta = Array.isArray(m.facetas) ? m.facetas[0] : m.facetas;
          const p = pessoa.get(m.user_id);
          const nome = m.author_character_id ? faceta?.name ?? "Personagem removido" : p?.name ?? "Alguém";
          const foto = m.author_character_id ? safeImageUrl(faceta?.image_url) : p?.avatar_url;
          const minha = m.user_id === me;
          if (bloqueados.has(m.user_id)) {
            return <li key={m.id} className="chat-msg chat-oculta search-hint">Mensagem de alguém que você bloqueou.</li>;
          }
          return (
            <li key={m.id} className={`chat-msg ${minha ? "minha" : ""}`}>
              <Avatar src={foto} name={nome} size={34} />
              <div className="chat-bolha">
                <div className="chat-autor">
                  {nome}
                  {m.author_character_id && p && <span className="chat-por"> · por {minha ? "você" : p.name}</span>}
                  <time className="chat-hora" dateTime={m.created_at}>{horario(m.created_at)}</time>
                  {minha && (
                    <BotaoAcao acao={apagarMensagem.bind(null, String(roda.id), String(m.id))} confirmar="Apagar mensagem?"
                      className="icon-btn-quiet" rotulo="Apagar mensagem">×</BotaoAcao>
                  )}
                  {!minha && <Denunciar tipo="mensagem" alvoId={String(m.id)} texto="⚑" />}
                </div>
                <div className="message-body chat-texto" dangerouslySetInnerHTML={{ __html: sanitizeHTML(m.content) }} />
              </div>
            </li>
          );
        })}
      </ol>

      <MensagemForm enviar={enviarMensagem.bind(null, String(roda.id))} facetas={minhasFacetas ?? []} />
      <p><Link href="/rabiscos" className="back-btn">← Rabiscos</Link></p>
    </div>
  );
}

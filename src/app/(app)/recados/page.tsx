import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { sanitizeHTML } from "@/lib/sanitize";
import { formatDate } from "@/lib/format";
import { friendIds, UUID } from "@/lib/friends";
import { Avatar } from "@/components/Avatar";
import { RecadoComposer } from "./RecadoComposer";
import { ApagarRecado } from "./ApagarRecado";
import { Denunciar } from "@/components/Denunciar";
import { meusBloqueios } from "@/lib/bloqueios";

export const metadata = { title: "Recados · Vokki" };

type Pessoa = { name: string; avatar_url: string | null };
const um = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

export default async function RecadosPage({ searchParams }: { searchParams: Promise<{ para?: string; aba?: string }> }) {
  const { para: paraBruto, aba } = await searchParams;
  const enviados = aba === "enviados";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const me = user!.id;
  const para = paraBruto && UUID.test(paraBruto) && paraBruto !== me ? paraBruto : undefined;

  const [ids, bloqueados] = await Promise.all([friendIds(supabase, me), meusBloqueios(supabase, me)]);
  const [{ data: todos, error }, { data: amigos }, { data: alvo }] = await Promise.all([
    supabase
      .from("recados")
      .select(
        `id, content, created_at, sender_id, receiver_id,
         sender:profiles!recados_sender_id_fkey(name, avatar_url),
         receiver:profiles!recados_receiver_id_fkey(name, avatar_url)`
      )
      .eq(enviados ? "sender_id" : "receiver_id", me)
      .order("created_at", { ascending: false })
      .limit(100),
    ids.length
      ? supabase.from("profiles").select("id, name").in("id", ids).order("name")
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
    para
      ? supabase.from("profiles").select("name").eq("id", para).maybeSingle()
      : Promise.resolve({ data: null as { name: string } | null }),
  ]);
  // Recados de quem eu bloqueei ficam ocultos.
  const recados = (todos ?? []).filter((r) => !bloqueados.has(enviados ? r.receiver_id : r.sender_id));

  return (
    <div>
      <div className="view-header">
        <div className="view-title">Recados</div>
      </div>

      {(para && alvo) || amigos?.length ? (
        <RecadoComposer
          key={para ?? "livre"}
          para={para && alvo ? para : undefined}
          paraNome={alvo?.name}
          amigos={amigos ?? []}
        />
      ) : null}

      <nav className="segmented" aria-label="Caixa de recados">
        <Link href="/recados" className={!enviados ? "active" : ""} aria-current={!enviados ? "page" : undefined}>Recebidos</Link>
        <Link href="/recados?aba=enviados" className={enviados ? "active" : ""} aria-current={enviados ? "page" : undefined}>Enviados</Link>
      </nav>

      {error && <p className="auth-error" role="alert">Não foi possível carregar os recados.</p>}

      {!recados?.length ? (
        <div className="empty-state">
          <h3>{enviados ? "Você ainda não enviou recados" : "Nenhum recado por aqui ainda"}</h3>
          <p>{amigos?.length ? "Escreva para um amigo usando o formulário acima." : "Adicione amigos para trocar recados."}</p>
        </div>
      ) : (
        recados.map((r) => {
          const outro = um<Pessoa>(enviados ? r.receiver : r.sender);
          const outroId = enviados ? r.receiver_id : r.sender_id;
          return (
            <article className="recado-card" key={r.id}>
              <header className="recado-header">
                <Link href={`/perfil/${outroId}`} className="post-author-link">
                  <Avatar src={outro?.avatar_url} name={outro?.name} size={42} />
                  <span>
                    <span className="message-author">{enviados ? "Para" : "De"}: {outro?.name ?? "Alguém"}</span>
                    <span className="message-time"><time dateTime={r.created_at}>{formatDate(r.created_at)}</time></span>
                  </span>
                </Link>
                <span className="btn-row">
                  {!enviados && <Denunciar tipo="recado" alvoId={r.id} />}
                  <ApagarRecado id={r.id} />
                </span>
              </header>
              <div className="recado-content" dangerouslySetInnerHTML={{ __html: sanitizeHTML(r.content) }} />
              {!enviados && (
                <Link href={`/recados?para=${r.sender_id}`} className="btn btn-secondary btn-inline btn-small">Responder</Link>
              )}
            </article>
          );
        })
      )}
    </div>
  );
}

import { createClient } from "@/lib/supabase/server";
import { sanitizeHTML } from "@/lib/sanitize";
import { formatDate } from "@/lib/format";
import { RecadoComposer } from "./RecadoComposer";
import { Avatar } from "@/components/Avatar";

type SearchParams = Promise<{ para?: string }>;

export default async function RecadosPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { para } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: recados } = await supabase
    .from("recados")
    .select(
      `*,
       sender:profiles!recados_sender_id_fkey(name, avatar_url),
       receiver:profiles!recados_receiver_id_fkey(name, avatar_url)`
    )
    .or(`sender_id.eq.${user!.id},receiver_id.eq.${user!.id}`)
    .order("created_at", { ascending: false });

  // Busca amigos para o seletor do composer
  const { data: friendships } = await supabase
    .from("friends")
    .select("*")
    .or(`requester_id.eq.${user!.id},addressee_id.eq.${user!.id}`)
    .eq("status", "accepted");

  const friendIds = (friendships || []).map((f) =>
    f.requester_id === user!.id ? f.addressee_id : f.requester_id
  );

  let friends: { id: string; name: string }[] = [];
  if (friendIds.length > 0) {
    const { data: friendProfiles } = await supabase
      .from("profiles")
      .select("id, name")
      .in("id", friendIds);
    friends = (friendProfiles || []).map((p) => ({ id: p.id, name: p.name }));
  }

  // Se veio ?para=, resolve o nome do destinatário
  let receiverName: string | undefined;
  if (para) {
    const { data: target } = await supabase
      .from("profiles")
      .select("name")
      .eq("id", para)
      .maybeSingle();
    receiverName = target?.name;
  }

  const showComposer = para ? !!receiverName : friends.length > 0;

  const recadosList = (recados || []).map((r) => {
    const sender = Array.isArray(r.sender) ? r.sender[0] : r.sender;
    const receiver = Array.isArray(r.receiver) ? r.receiver[0] : r.receiver;
    const isReceived = r.receiver_id === user!.id;
    const other = isReceived ? sender : receiver;
    const otherName = other?.name || "Usuário";
    const label = isReceived ? "De" : "Para";
    return { r, other, otherName, label, isReceived };
  });

  return (
    <div>
      <div className="view-header">
        <div className="view-title">Recados</div>
      </div>

      {showComposer && (
        <RecadoComposer receiverId={para} receiverName={receiverName} friends={friends} />
      )}

      <div className="recado-tabs">
        <span style={{ fontSize: "0.8rem", color: "var(--ink-soft)" }}>
          {recadosList.length} {recadosList.length === 1 ? "recado" : "recados"}
        </span>
      </div>

      {recadosList.length === 0 ? (
        <div className="empty-state">
          <h3>Nenhum recado por aqui ainda</h3>
          <p>
            {friends.length === 0
              ? "Adicione amigos para trocar recados."
              : "Envie um recado para um amigo acima."}
          </p>
        </div>
      ) : (
        recadosList.map(({ r, other, otherName, label, isReceived }) => (
          <div className="recado-card" key={r.id}>
            <div className="recado-header">
              <Avatar src={other?.avatar_url} name={otherName} size={42} />
              <div style={{ flex: 1 }}>
                <div className="message-author">
                  {label}: {otherName}
                </div>
                <div className="message-time">{formatDate(r.created_at)}</div>
              </div>
            </div>
            <div
              className="recado-content"
              dangerouslySetInnerHTML={{ __html: sanitizeHTML(r.content) }}
            />
            {isReceived && (
              <a
                href={`/recados?para=${r.sender_id}`}
                className="btn btn-secondary"
                style={{ width: "auto", fontSize: "0.7rem", padding: "0.4rem 0.8rem" }}
              >
                Responder
              </a>
            )}
          </div>
        ))
      )}
    </div>
  );
}
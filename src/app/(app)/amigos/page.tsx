import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { acceptFriend } from "./actions";
import { Avatar } from "@/components/Avatar";

export default async function AmigosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: friendships } = await supabase
    .from("friends")
    .select("*")
    .or(`requester_id.eq.${user!.id},addressee_id.eq.${user!.id}`);

  const friends: { id: string; name: string; avatar_url: string | null; created_at: string }[] = [];
  const pending: { id: string; requester_id: string; name: string; avatar_url: string | null }[] = [];

  const allProfileIds = new Set<string>();
  (friendships || []).forEach((f) => {
    const isRequester = f.requester_id === user!.id;
    const friendId = isRequester ? f.addressee_id : f.requester_id;
    if (friendId) allProfileIds.add(friendId);
  });

  const profilesMap: Record<string, { name: string; avatar_url: string | null }> = {};
  if (allProfileIds.size > 0) {
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, name, avatar_url")
      .in("id", Array.from(allProfileIds));
    (profilesData || []).forEach((p) => {
      profilesMap[p.id] = p;
    });
  }

  (friendships || []).forEach((f) => {
    const isRequester = f.requester_id === user!.id;
    const friendId = isRequester ? f.addressee_id : f.requester_id;
    const friendProfile = profilesMap[friendId] || { name: "Usuário", avatar_url: null };

    if (f.status === "accepted") {
      friends.push({
        id: friendId,
        name: friendProfile.name,
        avatar_url: friendProfile.avatar_url,
        created_at: f.created_at,
      });
    } else if (f.status === "pending" && !isRequester) {
      pending.push({
        id: f.id,
        requester_id: f.requester_id,
        name: friendProfile.name,
        avatar_url: friendProfile.avatar_url,
      });
    }
  });

  return (
    <div>
      <div className="view-header">
        <div className="view-title">Amigos</div>
        <div className="view-subtitle">
          {friends.length} {friends.length === 1 ? "amigo" : "amigos"}
        </div>
      </div>

      {pending.length > 0 && (
        <div style={{ marginBottom: "2rem" }}>
          <div className="view-subtitle" style={{ marginBottom: "1rem" }}>
            Solicitações pendentes
          </div>
          {pending.map((p) => (
            <div
              className="friend-card"
              key={p.id}
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "0.75rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <Avatar src={p.avatar_url} name={p.name} size={52} />
                <span className="friend-name">{p.name}</span>
              </div>
              <form action={acceptFriend.bind(null, p.id)}>
                <button
                  className="btn btn-primary"
                  style={{ width: "auto", padding: "0.4rem 0.8rem", fontSize: "0.7rem" }}
                >
                  Aceitar
                </button>
              </form>
            </div>
          ))}
        </div>
      )}

      {friends.length === 0 ? (
        <div className="empty-state">
          <h3>Você ainda não tem amigos</h3>
          <p>
            Encontre pessoas pelo perfil delas e envie um pedido de amizade para
            começar a compartilhar.
          </p>
        </div>
      ) : (
        <div className="friends-list">
          {friends.map((f) => (
            <Link key={f.id} href={`/perfil/${f.id}`} className="friend-card">
              <Avatar src={f.avatar_url} name={f.name} size={60} />
              <div className="friend-name">{f.name}</div>
              <div className="friend-since">Amigos desde {formatDate(f.created_at)}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
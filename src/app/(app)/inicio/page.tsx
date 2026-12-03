import { createClient } from "@/lib/supabase/server";
import { DashComposer } from "@/components/DashComposer";
import { PostCard } from "@/components/PostCard";

export default async function InicioPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, avatar_url")
    .eq("id", user!.id)
    .single();

  // Busca amigos aceitos
  const { data: f1 } = await supabase
    .from("friends")
    .select("addressee_id")
    .eq("requester_id", user!.id)
    .eq("status", "accepted");
  const { data: f2 } = await supabase
    .from("friends")
    .select("requester_id")
    .eq("addressee_id", user!.id)
    .eq("status", "accepted");

  const friendIds = [
    ...(f1 || []).map((f) => f.addressee_id),
    ...(f2 || []).map((f) => f.requester_id),
    user!.id,
  ];

  const { data: posts, error } = await supabase
    .from("posts")
    .select(
      `*,
       author:profiles!posts_user_id_fkey(name, avatar_url),
       reactions(type, user_id),
       comments(id, content, created_at, user_id, author:profiles!comments_user_id_fkey(name, avatar_url)),
       parent_post:posts!parent_post_id(id, content, image_url, created_at, user_id, author:profiles!posts_user_id_fkey(name, avatar_url))`
    )
    .in("user_id", friendIds)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div>
      <DashComposer
        currentUserId={user!.id}
        currentUserName={profile?.name ?? "Você"}
        currentUserAvatar={profile?.avatar_url ?? null}
      />

      {error && <p className="auth-error">Erro ao carregar: {error.message}</p>}

      {!posts || posts.length === 0 ? (
        <div className="empty-state">
          <h3>Seu feed está vazio</h3>
          <p>
            Faça sua primeira postagem ou adicione amigos para ver o que eles estão
            compartilhando.
          </p>
        </div>
      ) : (
        <div>
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={user!.id}
              currentUserName={profile?.name ?? "Você"}
              currentUserAvatar={profile?.avatar_url ?? null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
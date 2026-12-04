import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { sanitizeHTML } from "@/lib/sanitize";
import { friendIds } from "@/lib/friends";
import { meusBloqueios } from "@/lib/bloqueios";
import { DashComposer } from "@/components/DashComposer";
import { PostCard, type Autor, type FeedPost } from "@/components/PostCard";
import { AvisoExplicito } from "@/components/AvisoExplicito";

export const metadata = { title: "Início · Vokki" };

const POR_PAGINA = 20;

type Bruto = {
  id: string;
  user_id: string;
  content: string | null;
  image_url: string | null;
  created_at: string;
  author: Autor | Autor[] | null;
  reactions: { type: string; user_id: string }[] | null;
  comments: { id: string; content: string; created_at: string; user_id: string; author: Autor | Autor[] | null }[] | null;
  parent_post: Omit<Bruto, "reactions" | "comments" | "parent_post"> | Omit<Bruto, "reactions" | "comments" | "parent_post">[] | null;
};

const um = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

export default async function InicioPage({ searchParams }: { searchParams: Promise<{ antes?: string }> }) {
  const { antes } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const me = user!.id;

  const [{ data: perfil }, amigos, bloqueados] = await Promise.all([
    supabase.from("profiles").select("name, avatar_url").eq("id", me).single(),
    friendIds(supabase, me),
    meusBloqueios(supabase, me),
  ]);

  let consulta = supabase
    .from("posts")
    .select(
      `id, user_id, content, image_url, created_at,
       author:profiles!posts_user_id_fkey(name, avatar_url),
       reactions(type, user_id),
       comments(id, content, created_at, user_id, author:profiles!comments_user_id_fkey(name, avatar_url)),
       parent_post:posts!parent_post_id(id, user_id, content, image_url, created_at, author:profiles!posts_user_id_fkey(name, avatar_url))`
    )
    .in("user_id", [...amigos, me])
    .order("created_at", { ascending: false })
    .limit(POR_PAGINA + 1);
  const cursor = antes && !isNaN(Date.parse(antes)) ? antes : null;
  if (cursor) consulta = consulta.lt("created_at", cursor);

  const { data, error } = await consulta;
  const brutos = (data ?? []) as unknown as Bruto[];
  const temMais = brutos.length > POR_PAGINA;

  const posts: FeedPost[] = brutos.slice(0, POR_PAGINA).map((p) => {
    const pai = um(p.parent_post);
    return {
      id: p.id,
      user_id: p.user_id,
      html: sanitizeHTML(p.content),
      image_url: p.image_url,
      created_at: p.created_at,
      author: um(p.author),
      reactions: p.reactions ?? [],
      comments: (p.comments ?? [])
        .filter((c) => !bloqueados.has(c.user_id))
        .map((c) => ({ ...c, author: um(c.author) }))
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
      parent: pai
        ? { id: pai.id, user_id: pai.user_id, html: sanitizeHTML(pai.content), image_url: pai.image_url, created_at: pai.created_at, author: um(pai.author) }
        : null,
    };
  });

  return (
    <div>
      {!cursor && <AvisoExplicito variante="inicio" />}
      {!cursor && <DashComposer currentUserName={perfil?.name ?? "Você"} currentUserAvatar={perfil?.avatar_url ?? null} />}

      {error && <p className="auth-error" role="alert">Não foi possível carregar o feed. Atualize a página.</p>}

      {posts.length === 0 && !error ? (
        <div className="empty-state">
          <h3>{cursor ? "Não há publicações mais antigas" : "Seu feed está vazio"}</h3>
          <p>{cursor ? "Você chegou ao começo." : "Publique algo ou adicione amigos para ver o que eles compartilham."}</p>
        </div>
      ) : (
        posts.map((post) => <PostCard key={post.id} post={post} me={me} />)
      )}

      <nav className="pager" aria-label="Paginação do feed">
        {cursor && <Link href="/inicio" className="btn btn-secondary btn-inline">← Mais recentes</Link>}
        {temMais && (
          <Link href={`/inicio?antes=${encodeURIComponent(posts[posts.length - 1].created_at)}`} className="btn btn-secondary btn-inline">
            Publicações anteriores →
          </Link>
        )}
      </nav>
    </div>
  );
}

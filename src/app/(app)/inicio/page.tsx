import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { sanitizeHTML } from "@/lib/sanitize";
import { friendIds } from "@/lib/friends";
import { meusBloqueios } from "@/lib/bloqueios";
import { DashComposer } from "@/components/DashComposer";
import { PostCard, type Autor, type FeedPost, type Origem } from "@/components/PostCard";
import { musicaValida } from "@/lib/musica";
import { AvisoExplicito } from "@/components/AvisoExplicito";

export const metadata = { title: "Início · Vokki" };

const POR_PAGINA = 20;

type Bruto = {
  id: string;
  user_id: string;
  content: string | null;
  image_url: string | null;
  visibilidade?: string | null;
  musica?: unknown;
  created_at: string;
  author: Autor | Autor[] | null;
  reactions: { type: string; user_id: string }[] | null;
  comments: { id: string; content: string; created_at: string; user_id: string; author: Autor | Autor[] | null }[] | null;
  parent_post: Omit<Bruto, "reactions" | "comments" | "parent_post"> | Omit<Bruto, "reactions" | "comments" | "parent_post">[] | null;
};

const um = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

/** Campos do post. Sem o SQL do feed (sql/20261207_feed_musica.sql), as colunas novas ficam de fora. */
const campos = (novos: boolean) =>
  `id, user_id, content, image_url, created_at, ${novos ? "visibilidade, musica," : ""}
   author:profiles!posts_user_id_fkey(name, avatar_url),
   reactions(type, user_id),
   comments(id, content, created_at, user_id, author:profiles!comments_user_id_fkey(name, avatar_url)),
   parent_post:posts!parent_post_id(id, user_id, content, image_url, ${novos ? "musica," : ""} created_at, author:profiles!posts_user_id_fkey(name, avatar_url))`;

const colunaFaltando = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42703" || e.code === "PGRST204" || /column .* does not exist/i.test(e.message ?? ""));

/** Quantos posts em alta entram no meio do feed (só na primeira página), e a cada quantos posts seguidos. */
const EM_ALTA_MAX = 5;
const EM_ALTA_A_CADA = 3;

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
  const seguidos = [...amigos, me];
  const cursor = antes && !isNaN(Date.parse(antes)) ? antes : null;

  const buscarSeguidos = (novos: boolean) => {
    let q = supabase.from("posts").select(campos(novos))
      .in("user_id", seguidos)
      .order("created_at", { ascending: false })
      .limit(POR_PAGINA + 1);
    if (cursor) q = q.lt("created_at", cursor);
    return q;
  };
  let novos = true;
  let { data, error } = await buscarSeguidos(true);
  if (colunaFaltando(error)) {
    novos = false;
    ({ data, error } = await buscarSeguidos(false));
  }
  const brutos = (data ?? []) as unknown as Bruto[];
  const temMais = brutos.length > POR_PAGINA;
  const daPagina = brutos.slice(0, POR_PAGINA);

  // Em alta: posts públicos com mais interação nos últimos 7 dias (só na primeira página).
  let idsEmAlta = new Set<string>();
  let deFora: Bruto[] = [];
  if (!cursor && novos) {
    const { data: alta } = await supabase.rpc("vokki_em_alta", { p_limite: 15 });
    const ordem = ((alta ?? []) as { post_id: string }[]).map((r) => r.post_id);
    idsEmAlta = new Set(ordem);
    const jaNoFeed = new Set(daPagina.map((p) => p.id));
    const faltam = ordem.filter((id) => !jaNoFeed.has(id));
    if (faltam.length) {
      const { data: extras } = await supabase.from("posts").select(campos(true)).in("id", faltam);
      const porId = new Map(((extras ?? []) as unknown as Bruto[]).map((p) => [p.id, p]));
      deFora = faltam
        .map((id) => porId.get(id))
        .filter((p): p is Bruto => !!p && p.user_id !== me && !amigos.includes(p.user_id) && !bloqueados.has(p.user_id))
        .slice(0, EM_ALTA_MAX);
    }
  }

  const paraPost = (p: Bruto, origem: Origem): FeedPost => {
    const pai = um(p.parent_post);
    return {
      id: p.id,
      user_id: p.user_id,
      html: sanitizeHTML(p.content),
      image_url: p.image_url,
      musica: musicaValida(p.musica),
      publico: p.visibilidade === "publico",
      origem,
      created_at: p.created_at,
      author: um(p.author),
      reactions: p.reactions ?? [],
      comments: (p.comments ?? [])
        .filter((c) => !bloqueados.has(c.user_id))
        .map((c) => ({ ...c, author: um(c.author) }))
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
      parent: pai
        ? { id: pai.id, user_id: pai.user_id, html: sanitizeHTML(pai.content), image_url: pai.image_url,
            musica: musicaValida(pai.musica), created_at: pai.created_at, author: um(pai.author) }
        : null,
    };
  };

  // Mistura: a cada 3 posts de quem você segue, entra 1 em alta de outras pessoas.
  const posts: FeedPost[] = [];
  let k = 0;
  daPagina.forEach((p, i) => {
    posts.push(paraPost(p, p.user_id === me ? "voce" : idsEmAlta.has(p.id) ? "em_alta" : "seguindo"));
    if ((i + 1) % EM_ALTA_A_CADA === 0 && k < deFora.length) posts.push(paraPost(deFora[k++], "em_alta"));
  });
  while (k < deFora.length) posts.push(paraPost(deFora[k++], "em_alta"));
  // O cursor da próxima página segue só os posts de quem você segue.
  const ultimoSeguido = daPagina[daPagina.length - 1]?.created_at;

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
          <Link href={`/inicio?antes=${encodeURIComponent(ultimoSeguido!)}`} className="btn btn-secondary btn-inline">
            Publicações anteriores →
          </Link>
        )}
      </nav>
    </div>
  );
}

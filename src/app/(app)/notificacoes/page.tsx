import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { stripHTML } from "@/lib/sanitize";
import { formatDate } from "@/lib/format";
import { ultimaVisita } from "@/lib/notificacoes";
import { Avatar } from "@/components/Avatar";
import { FriendButton } from "@/components/FriendButton";
import { MarcarVistas } from "./MarcarVistas";

export const metadata = { title: "Notificações · Vokki" };

type Pessoa = { name: string; avatar_url: string | null };
const um = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);
const resumo = (html: string | null | undefined, n = 80) => {
  const t = stripHTML(html);
  return t.length > n ? t.slice(0, n) + "…" : t;
};

type Item = {
  chave: string;
  em: string;
  pessoaId: string;
  pessoa: Pessoa | null;
  texto: React.ReactNode;
  href: string;
};

export default async function NotificacoesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const me = user!.id;
  const desde = await ultimaVisita();

  const [pedidos, recados, comentarios] = await Promise.all([
    supabase
      .from("friends")
      .select("id, requester_id, created_at, requester:profiles!friends_requester_id_fkey(name, avatar_url)")
      .eq("addressee_id", me)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    supabase
      .from("recados")
      .select("id, content, created_at, sender_id, sender:profiles!recados_sender_id_fkey(name, avatar_url)")
      .eq("receiver_id", me)
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("comments")
      .select("id, content, created_at, user_id, author:profiles!comments_user_id_fkey(name, avatar_url), posts!inner(user_id, content)")
      .eq("posts.user_id", me)
      .neq("user_id", me)
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  // Se o nome da chave estrangeira for outro, busca os perfis separadamente.
  type Pedido = { id: string; requester_id: string; created_at: string; pessoa: Pessoa | null };
  let listaPedidos: Pedido[] = (pedidos.data ?? []).map((p) => ({
    id: p.id, requester_id: p.requester_id, created_at: p.created_at, pessoa: um<Pessoa>(p.requester),
  }));
  if (pedidos.error) {
    const { data } = await supabase
      .from("friends").select("id, requester_id, created_at")
      .eq("addressee_id", me).eq("status", "pending").order("created_at", { ascending: false });
    const ids = (data ?? []).map((d) => d.requester_id);
    const { data: perfis } = ids.length
      ? await supabase.from("profiles").select("id, name, avatar_url").in("id", ids)
      : { data: [] as (Pessoa & { id: string })[] };
    listaPedidos = (data ?? []).map((d) => ({
      ...d,
      pessoa: perfis?.find((p) => p.id === d.requester_id) ?? null,
    }));
  }

  const itens: Item[] = [
    ...(recados.data ?? []).map((r) => ({
      chave: `r${r.id}`,
      em: r.created_at,
      pessoaId: r.sender_id,
      pessoa: um<Pessoa>(r.sender),
      texto: <>deixou um recado: <q>{resumo(r.content)}</q></>,
      href: "/recados",
    })),
    ...(comentarios.data ?? []).map((c) => ({
      chave: `c${c.id}`,
      em: c.created_at,
      pessoaId: c.user_id,
      pessoa: um<Pessoa>(c.author),
      texto: (
        <>
          comentou <q>{resumo(c.content, 60)}</q> na sua publicação
          {resumo(um<{ content: string }>(c.posts)?.content, 40) && <> <q>{resumo(um<{ content: string }>(c.posts)?.content, 40)}</q></>}
        </>
      ),
      href: "/inicio",
    })),
  ].sort((a, b) => b.em.localeCompare(a.em));

  return (
    <div>
      <MarcarVistas />
      <div className="view-header">
        <div className="view-title">Notificações</div>
      </div>

      {listaPedidos.length > 0 && (
        <section className="section-block" aria-labelledby="t-pedidos">
          <h2 className="section-label" id="t-pedidos">Pedidos de amizade</h2>
          {listaPedidos.map((p) => (
            <div className="person-row" key={p.id}>
              <Link href={`/perfil/${p.requester_id}`} className="person-row-main">
                <Avatar src={p.pessoa?.avatar_url} name={p.pessoa?.name} size={44} />
                <span>
                  <span className="person-row-name">{p.pessoa?.name ?? "Alguém"}</span>
                  <span className="person-row-meta">quer ser seu amigo · {formatDate(p.created_at)}</span>
                </span>
              </Link>
              <FriendButton outro={p.requester_id} status="recebido" pedidoId={p.id} />
            </div>
          ))}
        </section>
      )}

      <section aria-labelledby="t-atividade">
        <h2 className="section-label" id="t-atividade">Atividade</h2>
        {itens.length === 0 ? (
          <div className="empty-state">
            <h3>Nada por enquanto</h3>
            <p>Recados e comentários nas suas publicações aparecem aqui.</p>
          </div>
        ) : (
          <ul className="notif-list">
            {itens.map((i) => (
              <li key={i.chave} className={`notif-item ${i.em > desde ? "nova" : ""}`}>
                <Link href={`/perfil/${i.pessoaId}`} aria-label={i.pessoa?.name ?? "Perfil"}>
                  <Avatar src={i.pessoa?.avatar_url} name={i.pessoa?.name} size={38} />
                </Link>
                <Link href={i.href} className="notif-text">
                  <strong>{i.pessoa?.name ?? "Alguém"}</strong> {i.texto}
                  <span className="notif-time">{formatDate(i.em)}{i.em > desde ? " · nova" : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

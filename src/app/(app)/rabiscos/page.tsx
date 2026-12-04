import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { NOMES } from "@/lib/nomes";
import { EntrarCodigo } from "./EntrarCodigo";

export const metadata = { title: `${NOMES.rodas.titulo} · Vokki` };

type Roda = {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
  is_public?: boolean;
  user_id: string;
  created_at: string;
  messages: { count: number }[] | null;
};

function CartaoRoda({ r, me }: { r: Roda; me: string }) {
  return (
    <Link href={`/rabiscos/${r.id}`} className="forum-topic roda-card">
      <div className="topic-row-top">
        <span className={`tipo-tag ${r.is_public ? "topico" : "trancado"}`}>{r.is_public ? "Público" : "Privado"}</span>
        {r.user_id === me && <span className="tipo-tag fixado">Sua</span>}
      </div>
      <h3 className="topic-row-title">{r.title}</h3>
      {r.description && <p className="topic-row-preview">{r.description.slice(0, 140)}</p>}
      {!!r.tags?.length && <p className="tags">{r.tags.map((t) => <span key={t} className="tag">#{t}</span>)}</p>}
      <p className="topic-row-meta">{r.messages?.[0]?.count ?? 0} mensagens · criada em {formatDate(r.created_at)}</p>
    </Link>
  );
}

export default async function RodasPage({ searchParams }: { searchParams: Promise<{ aba?: string; tag?: string; q?: string }> }) {
  const { aba, tag: tagBruta, q } = await searchParams;
  const minhasAba = aba === "minhas";
  const tag = (tagBruta ?? "").toLowerCase().replace(/^#/, "").slice(0, 30);
  const termo = (q ?? "").trim().slice(0, 60);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const me = user!.id;
  const campos = "*, messages(count)";

  let rodas: Roda[] = [];
  let erroBanco = false;
  if (minhasAba) {
    const { data: perfil } = await supabase.from("profiles").select("joined_topics").eq("id", me).single();
    const entrou = Array.isArray(perfil?.joined_topics) ? perfil!.joined_topics.map(String) : [];
    const [{ data: minhas }, { data: outras }] = await Promise.all([
      supabase.from("topics").select(campos).eq("user_id", me).order("created_at", { ascending: false }),
      entrou.length
        ? supabase.from("topics").select(campos).in("id", entrou).order("created_at", { ascending: false })
        : Promise.resolve({ data: [] as Roda[] }),
    ]);
    const vistos = new Set<string>();
    rodas = [...(minhas ?? []), ...(outras ?? [])].filter((r) => !vistos.has(String(r.id)) && vistos.add(String(r.id)));
  } else {
    let consulta = supabase.from("topics").select(campos).eq("is_public", true).order("created_at", { ascending: false }).limit(60);
    if (tag) consulta = consulta.contains("tags", [tag]);
    if (termo) consulta = consulta.ilike("title", `%${termo.replace(/[\\%_]/g, (x) => `\\${x}`)}%`);
    const { data, error } = await consulta;
    erroBanco = !!error;
    rodas = (data ?? []) as Roda[];
  }

  // Hashtags mais usadas entre as rodas públicas recentes.
  const { data: recentes } = await supabase.from("topics").select("tags").eq("is_public", true).order("created_at", { ascending: false }).limit(200);
  const contagem = new Map<string, number>();
  for (const r of recentes ?? []) for (const t of (r.tags as string[] | null) ?? []) contagem.set(t, (contagem.get(t) ?? 0) + 1);
  const populares = [...contagem.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);

  return (
    <div>
      <div className="view-header">
        <div>
          <div className="view-title">{NOMES.rodas.titulo}</div>
          <div className="view-subtitle">{NOMES.rodas.descricao}</div>
        </div>
        <Link href="/rabiscos/nova" className="btn btn-primary btn-inline">Novo rabisco</Link>
      </div>

      <div className="section-head">
        <nav className="segmented" aria-label="Rabiscos">
          <Link href="/rabiscos" className={!minhasAba ? "active" : ""} aria-current={!minhasAba ? "page" : undefined}>Explorar</Link>
          <Link href="/rabiscos?aba=minhas" className={minhasAba ? "active" : ""} aria-current={minhasAba ? "page" : undefined}>Minhas</Link>
        </nav>
        <EntrarCodigo />
      </div>

      {!minhasAba && (
        <>
          <form className="inline-search wide" role="search">
            {tag && <input type="hidden" name="tag" value={tag} />}
            <input name="q" type="search" className="form-input" placeholder="Buscar pelo assunto" defaultValue={termo} aria-label="Buscar rabisco" />
          </form>
          {populares.length > 0 && (
            <nav className="tags tag-cloud" aria-label="Hashtags populares">
              {tag && <Link href="/rabiscos" className="tag ativa">#{tag} ×</Link>}
              {populares.filter(([t]) => t !== tag).map(([t, n]) => (
                <Link key={t} href={`/rabiscos?tag=${encodeURIComponent(t)}`} className="tag">#{t} <small>{n}</small></Link>
              ))}
            </nav>
          )}
        </>
      )}

      {erroBanco ? (
        <div className="empty-state">
          <h3>Rabiscos públicos ainda não ativados</h3>
          <p>Falta rodar o SQL da fase 3 no Supabase. Seus rabiscos aparecem em “Minhas”.</p>
        </div>
      ) : rodas.length === 0 ? (
        <div className="empty-state">
          <h3>{minhasAba ? "Você ainda não está em nenhum rabisco" : tag ? `Nenhum rabisco com #${tag}` : "Nenhum rabisco público ainda"}</h3>
          <p>Crie uma sobre um assunto que você gosta.</p>
        </div>
      ) : (
        <div className="forum-list">{rodas.map((r) => <CartaoRoda key={r.id} r={r} me={me} />)}</div>
      )}
    </div>
  );
}

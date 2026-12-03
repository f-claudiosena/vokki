import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { safeImageUrl } from "@/lib/sanitize";
import { NOMES } from "@/lib/nomes";
import { PAPEL_ROTULO, PRIVACIDADE_ROTULO, type Privacidade } from "@/lib/comunidades";

export const metadata = { title: `${NOMES.comunidades.titulo} · Vokki` };

type Card = { id: string; name: string; cover_url: string | null; privacy: Privacidade; description: string | null; is_adult: boolean | null };

function CartaoComunidade({ c, papel }: { c: Card; papel?: string }) {
  const src = safeImageUrl(c.cover_url);
  return (
    <Link href={`/comunidades/${c.id}`} className="gallery-card">
      <div className="gallery-card-image">
        {src ? <img src={src} alt="" loading="lazy" /> : <div className="gallery-card-image-placeholder">{c.name.charAt(0).toUpperCase()}</div>}
      </div>
      <div className="gallery-card-info community-card-info">
        <div className="gallery-card-name">{c.name}</div>
        <div className="gallery-card-meta">
          <span className={`community-badge ${c.privacy}`}>{PRIVACIDADE_ROTULO[c.privacy] ?? c.privacy}</span>
          {c.is_adult ? <span className="community-badge privada">+18</span> : null}
          {papel && papel !== "member" ? <span className="community-badge">{PAPEL_ROTULO[papel]}</span> : null}
        </div>
      </div>
    </Link>
  );
}

export default async function ComunidadesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const termo = (q ?? "").trim().slice(0, 60);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const me = user!.id;

  const campos = "id, name, cover_url, privacy, description, is_adult";
  const [{ data: vinculos }, { data: criadas }] = await Promise.all([
    supabase.from("community_members").select(`role, community:communities(${campos})`).eq("user_id", me),
    supabase.from("communities").select(campos).eq("creator_id", me),
  ]);

  const minhas = new Map<string, { c: Card; papel: string }>();
  for (const c of (criadas ?? []) as Card[]) minhas.set(c.id, { c, papel: "owner" });
  for (const v of vinculos ?? []) {
    const c = (Array.isArray(v.community) ? v.community[0] : v.community) as Card | null;
    if (c && !minhas.has(c.id) && v.role !== "banned") minhas.set(c.id, { c, papel: v.role });
  }

  let descobrir = supabase.from("communities").select(campos).order("created_at", { ascending: false }).limit(24);
  if (termo) descobrir = descobrir.ilike("name", `%${termo.replace(/[\\%_]/g, (x) => `\\${x}`)}%`);
  const { data: outras } = await descobrir;
  const lista = ((outras ?? []) as Card[]).filter((c) => termo || !minhas.has(c.id));

  return (
    <div>
      <div className="view-header">
        <div>
          <div className="view-title">{NOMES.comunidades.titulo}</div>
          <div className="view-subtitle">{NOMES.comunidades.descricao}</div>
        </div>
        <Link href="/comunidades/nova" className="btn btn-primary btn-inline">Criar comunidade</Link>
      </div>

      {minhas.size > 0 && !termo && (
        <section className="section-block" aria-labelledby="t-minhas">
          <h2 className="section-label" id="t-minhas">Minhas comunidades</h2>
          <div className="gallery-grid">
            {[...minhas.values()].map(({ c, papel }) => <CartaoComunidade key={c.id} c={c} papel={papel} />)}
          </div>
        </section>
      )}

      <section aria-labelledby="t-descobrir">
        <div className="section-head">
          <h2 className="section-label" id="t-descobrir">{termo ? `Resultados para “${termo}”` : "Descobrir"}</h2>
          <form className="inline-search" role="search">
            <input name="q" type="search" className="form-input" placeholder="Buscar comunidade" defaultValue={termo} aria-label="Buscar comunidade" />
          </form>
        </div>
        {lista.length === 0 ? (
          <div className="empty-state">
            <h3>{termo ? "Nenhuma comunidade encontrada" : "Nada novo por aqui"}</h3>
            <p>Que tal criar a primeira?</p>
          </div>
        ) : (
          <div className="gallery-grid">
            {lista.map((c) => <CartaoComunidade key={c.id} c={c} papel={minhas.get(c.id)?.papel} />)}
          </div>
        )}
      </section>
    </div>
  );
}

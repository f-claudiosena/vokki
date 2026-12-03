import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { Avatar } from "@/components/Avatar";
import { FriendButton } from "@/components/FriendButton";

export const metadata = { title: "Amigos · Vokki" };

type Pessoa = { id: string; name: string; avatar_url: string | null };

export default async function AmigosPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const me = user!.id;

  const { data: linhas } = await supabase
    .from("friends")
    .select("id, requester_id, addressee_id, status, created_at")
    .or(`requester_id.eq.${me},addressee_id.eq.${me}`)
    .order("created_at", { ascending: false });

  const outroDe = (l: { requester_id: string; addressee_id: string }) =>
    l.requester_id === me ? l.addressee_id : l.requester_id;

  const ids = [...new Set((linhas ?? []).map(outroDe))];
  const pessoas = new Map<string, Pessoa>();
  if (ids.length) {
    const { data } = await supabase.from("profiles").select("id, name, avatar_url").in("id", ids);
    (data ?? []).forEach((p) => pessoas.set(p.id, p));
  }

  // Remove duplicatas antigas: uma entrada por pessoa, priorizando "amigos".
  const amigos = new Map<string, { pessoa: Pessoa; desde: string }>();
  const recebidos: { id: string; pessoa: Pessoa; em: string }[] = [];
  const enviados: { id: string; pessoa: Pessoa; em: string }[] = [];
  for (const l of linhas ?? []) {
    const pessoa = pessoas.get(outroDe(l));
    if (!pessoa) continue;
    if (l.status === "accepted") {
      if (!amigos.has(pessoa.id)) amigos.set(pessoa.id, { pessoa, desde: l.created_at });
    }
  }
  for (const l of linhas ?? []) {
    const pessoa = pessoas.get(outroDe(l));
    if (!pessoa || l.status !== "pending" || amigos.has(pessoa.id)) continue;
    if (l.addressee_id === me) recebidos.push({ id: l.id, pessoa, em: l.created_at });
    else enviados.push({ id: l.id, pessoa, em: l.created_at });
  }
  const lista = [...amigos.values()].sort((a, b) => a.pessoa.name.localeCompare(b.pessoa.name, "pt-BR"));

  return (
    <div>
      <div className="view-header">
        <div>
          <div className="view-title">Amigos</div>
          <div className="view-subtitle">
            {lista.length} {lista.length === 1 ? "amigo" : "amigos"}
          </div>
        </div>
      </div>

      {recebidos.length > 0 && (
        <section className="section-block" aria-labelledby="t-recebidos">
          <h2 className="section-label" id="t-recebidos">Pedidos recebidos</h2>
          {recebidos.map((p) => (
            <div className="person-row" key={p.id}>
              <Link href={`/perfil/${p.pessoa.id}`} className="person-row-main">
                <Avatar src={p.pessoa.avatar_url} name={p.pessoa.name} size={44} />
                <span>
                  <span className="person-row-name">{p.pessoa.name}</span>
                  <span className="person-row-meta">pediu em {formatDate(p.em)}</span>
                </span>
              </Link>
              <FriendButton outro={p.pessoa.id} status="recebido" pedidoId={p.id} />
            </div>
          ))}
        </section>
      )}

      {enviados.length > 0 && (
        <section className="section-block" aria-labelledby="t-enviados">
          <h2 className="section-label" id="t-enviados">Pedidos enviados</h2>
          {enviados.map((p) => (
            <div className="person-row" key={p.id}>
              <Link href={`/perfil/${p.pessoa.id}`} className="person-row-main">
                <Avatar src={p.pessoa.avatar_url} name={p.pessoa.name} size={44} />
                <span>
                  <span className="person-row-name">{p.pessoa.name}</span>
                  <span className="person-row-meta">aguardando resposta</span>
                </span>
              </Link>
              <FriendButton outro={p.pessoa.id} status="enviado" pedidoId={p.id} />
            </div>
          ))}
        </section>
      )}

      {lista.length === 0 ? (
        <div className="empty-state">
          <h3>Você ainda não tem amigos</h3>
          <p>Use a busca para encontrar pessoas e envie um pedido de amizade pelo perfil delas.</p>
        </div>
      ) : (
        <section aria-label="Lista de amigos">
          <div className="friends-list">
            {lista.map(({ pessoa, desde }) => (
              <Link key={pessoa.id} href={`/perfil/${pessoa.id}`} className="friend-card">
                <Avatar src={pessoa.avatar_url} name={pessoa.name} size={60} />
                <div className="friend-name">{pessoa.name}</div>
                <div className="friend-since">desde {formatDate(desde)}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

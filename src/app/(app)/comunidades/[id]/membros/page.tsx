import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { contexto, ehMod, PAPEL_ROTULO } from "@/lib/comunidades";
import { Avatar } from "@/components/Avatar";
import { BotaoAcao } from "@/components/BotaoAcao";
import { moderarMembro } from "../../actions";

type Linha = { user_id: string; role: string; pessoa: { name: string; avatar_url: string | null; last_seen: string | null } | null };
const ORDEM: Record<string, number> = { owner: 0, moderator: 1, member: 2, pending: 3, banned: 4 };

export default async function MembrosPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const me = user!.id;
  const { com, papel, podeVer } = (await contexto(supabase, id, me))!;
  const mod = ehMod(papel);

  if (!podeVer) {
    return <div className="empty-state"><h3>Comunidade privada</h3><p>Só membros veem a lista.</p></div>;
  }

  const { data } = await supabase
    .from("community_members")
    .select("user_id, role, pessoa:profiles!community_members_user_id_fkey(name, avatar_url, last_seen)")
    .eq("community_id", id)
    .limit(500);
  const linhas = ((data ?? []) as unknown as Linha[])
    .map((l) => ({ ...l, pessoa: Array.isArray(l.pessoa) ? l.pessoa[0] ?? null : l.pessoa, role: l.user_id === com.creator_id ? "owner" : l.role }))
    .filter((l) => mod || ["owner", "moderator", "member"].includes(l.role))
    .sort((a, b) => (ORDEM[a.role] ?? 9) - (ORDEM[b.role] ?? 9) || (a.pessoa?.name ?? "").localeCompare(b.pessoa?.name ?? "", "pt-BR"));

  const grupos = [
    { chave: "pending", titulo: "Pedidos de entrada" },
    { chave: "equipe", titulo: "Equipe" },
    { chave: "member", titulo: "Membros" },
    { chave: "banned", titulo: "Banidos" },
  ];
  const doGrupo = (g: string) =>
    linhas.filter((l) => (g === "equipe" ? l.role === "owner" || l.role === "moderator" : l.role === g));

  const acoes = (l: Linha) => {
    if (!mod || l.user_id === me || l.role === "owner") return null;
    if (papel === "moderator" && l.role === "moderator") return null;
    const b = (acao: string, texto: string, confirmar?: string, perigo?: boolean) => (
      <BotaoAcao key={acao} acao={moderarMembro.bind(null, id, l.user_id, acao)} confirmar={confirmar}
        className={`btn btn-secondary btn-inline btn-small ${perigo ? "perigo" : ""}`}>{texto}</BotaoAcao>
    );
    const nome = l.pessoa?.name ?? "esta pessoa";
    switch (l.role) {
      case "pending":
        return [
          <BotaoAcao key="ok" acao={moderarMembro.bind(null, id, l.user_id, "aprovar")} className="btn btn-primary btn-inline btn-small">Aprovar</BotaoAcao>,
          b("recusar", "Recusar"),
        ];
      case "member":
        return [
          papel === "owner" && b("promover", "Tornar moderador", `Tornar ${nome} moderador?`),
          b("remover", "Remover", `Remover ${nome} da comunidade?`),
          b("banir", "Banir", `Banir ${nome}? A pessoa não poderá voltar.`, true),
        ];
      case "moderator":
        return [b("rebaixar", "Tirar moderação", `Tirar a moderação de ${nome}?`), b("banir", "Banir", `Banir ${nome}?`, true)];
      case "banned":
        return [b("desbanir", "Desbanir", `Desbanir ${nome}? A pessoa poderá entrar de novo.`)];
    }
    return null;
  };

  const online = (ts: string | null | undefined) => ts && Date.now() - Date.parse(ts) < 5 * 60_000;

  return (
    <div>
      {grupos.map(({ chave, titulo }) => {
        const lista = doGrupo(chave);
        if (!lista.length) return null;
        return (
          <section className="section-block" key={chave} aria-label={titulo}>
            <h2 className="section-label">{titulo} · {lista.length}</h2>
            {lista.map((l) => (
              <div className="person-row" key={l.user_id}>
                <Link href={l.user_id === me ? "/perfil" : `/perfil/${l.user_id}`} className="person-row-main">
                  <Avatar src={l.pessoa?.avatar_url} name={l.pessoa?.name} size={40} />
                  <span>
                    <span className="person-row-name">{l.pessoa?.name ?? "Alguém"}{l.user_id === me ? " (você)" : ""}</span>
                    <span className="person-row-meta">
                      {PAPEL_ROTULO[l.role] ?? l.role}{online(l.pessoa?.last_seen) ? " · online" : ""}
                    </span>
                  </span>
                </Link>
                <span className="btn-row">{acoes(l)}</span>
              </div>
            ))}
          </section>
        );
      })}
      {mod && (
        <p className="search-hint">
          Moderadores aprovam pedidos, removem e banem membros, fixam, trancam e apagam tópicos.
          {papel === "owner" ? " Só você (dono) nomeia moderadores e muda as configurações." : ""}
        </p>
      )}
    </div>
  );
}

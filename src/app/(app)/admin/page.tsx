import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BotaoAcao } from "@/components/BotaoAcao";
import { formatDate } from "@/lib/format";
import { safeImageUrl } from "@/lib/safe";
import { REMOVIVEIS, ROTULO_MOTIVO, ROTULO_TIPO, type TipoDenuncia } from "@/lib/denuncias";
import { fecharDenuncia, marcarMenor, removerConteudo, suspenderConta } from "./actions";

export const metadata = { title: "Denúncias · Vokki" };

type Denuncia = {
  id: string; autor_id: string | null; tipo: TipoDenuncia; alvo_id: string; alvo_usuario: string | null;
  motivo: string; detalhe: string; trecho: string; imagem: string | null; status: string; created_at: string;
};

const LINK: Partial<Record<TipoDenuncia, (id: string) => string>> = {
  perfil: (id) => `/perfil/${id}`,
  roda: (id) => `/rabiscos/${id}`,
  comunidade: (id) => `/comunidades/${id}`,
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const supabase = await createClient();
  const { data: admin } = await supabase.rpc("vokki_eh_admin");
  if (admin !== true) notFound();

  const { status: s } = await searchParams;
  const status = s === "resolvida" || s === "descartada" ? s : "aberta";
  const { data, error } = await supabase.rpc("vokki_admin_denuncias", { p_status: status });
  const denuncias = (data ?? []) as Denuncia[];

  const ids = [...new Set(denuncias.map((d) => d.alvo_usuario).filter((x): x is string => !!x))];
  const { data: pessoas } = ids.length
    ? await supabase.from("profiles").select("id, name").in("id", ids)
    : { data: [] as { id: string; name: string }[] };
  const nome = new Map((pessoas ?? []).map((p) => [p.id, p.name]));

  return (
    <div>
      <div className="view-header">
        <div>
          <div className="view-title">Denúncias</div>
          <div className="view-subtitle">Casos de menor de idade: remova, suspenda e comunique à SaferNet (denuncie.org.br).</div>
        </div>
      </div>
      <nav className="segmented" aria-label="Situação">
        {(["aberta", "resolvida", "descartada"] as const).map((x) => (
          <Link key={x} href={x === "aberta" ? "/admin" : `/admin?status=${x}`} className={status === x ? "active" : ""}
            aria-current={status === x ? "page" : undefined}>{x === "aberta" ? "Abertas" : x === "resolvida" ? "Resolvidas" : "Descartadas"}</Link>
        ))}
      </nav>
      {error && <p className="auth-error" role="alert">Não foi possível carregar. O SQL do lançamento já foi rodado?</p>}
      {!denuncias.length && !error && <div className="empty-state"><p>Nenhuma denúncia {status === "aberta" ? "aberta" : "aqui"}.</p></div>}

      {denuncias.map((d) => {
        const img = safeImageUrl(d.imagem);
        const link = LINK[d.tipo]?.(d.alvo_id);
        const grave = d.motivo === "menor" || d.motivo === "intimo";
        return (
          <article key={d.id} className={`panel denuncia ${grave ? "grave" : ""}`}>
            <header className="topic-row-top">
              <span className={`tipo-tag ${grave ? "trancado" : "topico"}`}>{ROTULO_MOTIVO[d.motivo] ?? d.motivo}</span>
              <span className="search-hint">{ROTULO_TIPO[d.tipo]} · {formatDate(d.created_at)}</span>
            </header>
            <p>
              Autor do conteúdo:{" "}
              {d.alvo_usuario ? <Link href={`/perfil/${d.alvo_usuario}`}>{nome.get(d.alvo_usuario) ?? "perfil"}</Link> : "conta já excluída"}
              {link && <> · <Link href={link}>abrir</Link></>}
            </p>
            {d.trecho && <blockquote className="denuncia-trecho">{d.trecho}</blockquote>}
            {img && (
              <details className="denuncia-imagem">
                <summary>Mostrar imagem (pode ser sensível)</summary>
                <img src={img} alt="Imagem denunciada" loading="lazy" />
              </details>
            )}
            {d.detalhe && <p className="search-hint">Comentário de quem denunciou: {d.detalhe}</p>}
            {status === "aberta" && (
              <div className="btn-row mod-bar">
                {REMOVIVEIS.has(d.tipo) && (
                  <BotaoAcao acao={removerConteudo.bind(null, d.id, d.tipo, d.alvo_id, d.imagem)} confirmar="Remover este conteúdo?"
                    className="btn btn-secondary btn-inline btn-small perigo">Remover conteúdo</BotaoAcao>
                )}
                {d.alvo_usuario && (
                  <>
                    <BotaoAcao acao={suspenderConta.bind(null, d.alvo_usuario, 7)} confirmar="Suspender a conta por 7 dias?">Suspender 7 dias</BotaoAcao>
                    <BotaoAcao acao={suspenderConta.bind(null, d.alvo_usuario, 36500)} confirmar="Banir a conta permanentemente?"
                      className="btn btn-secondary btn-inline btn-small perigo">Banir</BotaoAcao>
                    {d.motivo === "menor" && (
                      <BotaoAcao acao={marcarMenor.bind(null, d.alvo_usuario)}
                        confirmar="Marcar esta conta como de menor de idade? Ela fica bloqueada e é desconectada."
                        className="btn btn-secondary btn-inline btn-small perigo">Marcar como menor</BotaoAcao>
                    )}
                  </>
                )}
                <BotaoAcao acao={fecharDenuncia.bind(null, d.id, "resolvida")}>Marcar resolvida</BotaoAcao>
                <BotaoAcao acao={fecharDenuncia.bind(null, d.id, "descartada")}>Descartar</BotaoAcao>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

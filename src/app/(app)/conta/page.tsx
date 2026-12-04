import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Avatar } from "@/components/Avatar";
import { BotaoAcao } from "@/components/BotaoAcao";
import { formatDate } from "@/lib/format";
import { desbloquear } from "../bloqueios/actions";
import { ExcluirConta } from "./ExcluirConta";

export const metadata = { title: "Conta e privacidade · Vokki" };

type Bloqueado = { bloqueado: string; created_at: string; perfil: { name: string; avatar_url: string | null } | { name: string; avatar_url: string | null }[] | null };

export default async function ContaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const me = user!.id;

  const [{ data: bloqueios }, { data: admin }] = await Promise.all([
    supabase.from("bloqueios").select("bloqueado, created_at, perfil:profiles!bloqueios_bloqueado_fkey(name, avatar_url)")
      .eq("quem", me).order("created_at", { ascending: false }),
    supabase.rpc("vokki_eh_admin"),
  ]);
  const aceite = user!.user_metadata?.vokki_aceite as { em?: string } | undefined;

  return (
    <div>
      <div className="view-header">
        <div>
          <div className="view-title">Conta e privacidade</div>
          <div className="view-subtitle">{user!.email}</div>
        </div>
      </div>

      {admin === true && (
        <section className="panel conta-secao">
          <h2 className="section-label">Administração</h2>
          <p><Link href="/admin" className="btn btn-primary btn-inline">Ver denúncias</Link></p>
        </section>
      )}

      <section className="panel conta-secao">
        <h2 className="section-label">App para Android</h2>
        <p>
          Use o Vokki como app no celular, em tela cheia. <Link href="/app">Baixar o app e ver como instalar</Link>.
        </p>
      </section>

      <section className="panel conta-secao">
        <h2 className="section-label">Regras e privacidade</h2>
        <p>
          Você aceitou os <Link href="/termos">Termos de uso</Link> e a{" "}
          <Link href="/privacidade">Política de Privacidade</Link>
          {aceite?.em ? ` em ${formatDate(aceite.em)}` : ""}.
        </p>
      </section>

      <section className="panel conta-secao">
        <h2 className="section-label">Pessoas bloqueadas</h2>
        {!bloqueios?.length ? (
          <p className="search-hint">Ninguém bloqueado. Para bloquear, use o botão no perfil da pessoa.</p>
        ) : (
          <ul className="lista-bloqueios">
            {(bloqueios as unknown as Bloqueado[]).map((b) => {
              const p = Array.isArray(b.perfil) ? b.perfil[0] : b.perfil;
              return (
                <li key={b.bloqueado}>
                  <Link href={`/perfil/${b.bloqueado}`} className="post-author-link">
                    <Avatar src={p?.avatar_url} name={p?.name} size={32} />
                    <span>{p?.name ?? "Alguém"}</span>
                  </Link>
                  <BotaoAcao acao={desbloquear.bind(null, b.bloqueado)}>Desbloquear</BotaoAcao>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="panel conta-secao">
        <h2 className="section-label">Seus dados</h2>
        <p>Baixe uma cópia de tudo o que você publicou no Vokki (arquivo JSON).</p>
        <p><a href="/conta/exportar" className="btn btn-secondary btn-inline" download>Baixar meus dados</a></p>
      </section>

      <section className="panel conta-secao perigo-zona">
        <h2 className="section-label">Excluir conta</h2>
        <p>
          Apaga para sempre seu perfil, posts, recados, imagens, Facetas, rabiscos e mensagens.
          Comunidades que você criou passam para um moderador ou membro; sem ninguém, são apagadas.
          Não dá para desfazer.
        </p>
        <ExcluirConta />
      </section>
    </div>
  );
}

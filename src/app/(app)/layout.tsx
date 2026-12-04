import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";
import { contarNovidades } from "@/lib/notificacoes";
import { signOut } from "./actions";
import { BellIcon } from "@/components/Icons";
import { Avatar } from "@/components/Avatar";
import { BottomNav, Sidebar, TopTabs } from "@/components/AppNav";
import { LastSeen } from "@/components/LastSeen";
import { resolverTema } from "@/lib/temas";
import { MigrarTemaAntigo } from "@/components/MigrarTemaAntigo";
import { aceiteValido } from "@/lib/site";
import { situacaoIdade } from "@/lib/idade";

// Envolve todas as páginas logadas. Roda no servidor: garante o perfil uma vez
// e conta as novidades do sino (pedidos, recados e comentários).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  // Confirmação de 18+ e aceite da versão atual dos Termos, uma vez por conta.
  // A idade vem do banco (o usuário não consegue alterá-la pelo navegador).
  if (!aceiteValido(user.user_metadata?.vokki_aceite) || (await situacaoIdade(supabase, user)) !== "maior") redirect("/bem-vindo");

  const profile = await ensureProfile(supabase, user);

  const pendentes = await contarNovidades(supabase, user.id);

  const salvo = user.user_metadata?.vokki_tema;
  const tema = resolverTema(salvo);

  return (
    <div
      className="app-root"
      data-tema={tema.id}
      data-escuro={tema.escuro ? "" : undefined}
      style={tema.estilo as React.CSSProperties | undefined}
    >
      <div className="tema-fx" aria-hidden="true" />
      {!salvo && <MigrarTemaAntigo />}
      <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
      <header className="app-header">
        <Link href="/inicio" className="app-brand" aria-label="Vokki — início">Vokki</Link>
        <TopTabs />
        <div className="user-mini">
          <Link href="/notificacoes" className="notif-btn"
            aria-label={pendentes ? `Notificações: ${pendentes} nova(s)` : "Notificações"}>
            <BellIcon size={22} />
            {pendentes ? <span className="notif-count">{pendentes > 9 ? "9+" : pendentes}</span> : null}
          </Link>
          <Link href="/perfil" className="user-mini-link">
            <span className="user-mini-name">{profile?.name ?? "Perfil"}</span>
            <Avatar src={profile?.avatar_url} name={profile?.name} size={38} />
          </Link>
        </div>
      </header>

      <div className="app-shell">
        <Sidebar signOut={signOut} />
        <main className="main-content" id="conteudo">
          {profile ? children : (
            <div className="empty-state">
              <h3>Não foi possível carregar seu perfil</h3>
              <p>Tente sair e entrar novamente. Se o problema continuar, fale com o suporte.</p>
            </div>
          )}
        </main>
      </div>

      <BottomNav />
      <LastSeen me={user.id} />
    </div>
  );
}

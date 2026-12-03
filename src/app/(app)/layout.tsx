import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";
import { signOut } from "./actions";
import { BellIcon } from "@/components/Icons";
import { Avatar } from "@/components/Avatar";
import { BottomNav, Sidebar, TopTabs } from "@/components/AppNav";
import { LastSeen } from "@/components/LastSeen";
import { ThemeApplier } from "@/components/ThemeManager";

// Envolve todas as páginas logadas. Roda no servidor: garante o perfil uma vez
// e conta as notificações pendentes (pedidos de amizade).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await ensureProfile(supabase, user);

  const { count: pendentes } = await supabase
    .from("friends")
    .select("id", { count: "exact", head: true })
    .eq("addressee_id", user.id)
    .eq("status", "pending");

  return (
    <div className="app-root">
      <ThemeApplier />
      <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
      <header className="app-header">
        <Link href="/inicio" className="app-brand" aria-label="Vokki — início">Vokki</Link>
        <TopTabs />
        <div className="user-mini">
          <Link href="/amigos" className="notif-btn"
            aria-label={pendentes ? `${pendentes} pedido(s) de amizade` : "Notificações"}>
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
      <LastSeen />
    </div>
  );
}

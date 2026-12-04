import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeHexColor, safeImageUrl } from "@/lib/sanitize";
import { UUID } from "@/lib/friends";
import { contexto, ehMod, PAPEL_ROTULO, PRIVACIDADE_ROTULO } from "@/lib/comunidades";
import { BotaoAcao } from "@/components/BotaoAcao";
import { entrarComunidade, sairComunidade } from "../actions";
import { AbasComunidade } from "./AbasComunidade";
import { Denunciar } from "@/components/Denunciar";
import { AvisoExplicito } from "@/components/AvisoExplicito";

export default async function ComunidadeLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const ctx = await contexto(supabase, id, user!.id);
  if (!ctx) notFound();
  const { com, papel } = ctx;

  const { count } = await supabase
    .from("community_members")
    .select("id", { count: "exact", head: true })
    .eq("community_id", id)
    .in("role", ["owner", "moderator", "member"]);

  const cor = safeHexColor(com.theme_color);
  const fundo = safeImageUrl(com.background_url);
  const capa = safeImageUrl(com.cover_url);

  let botao: React.ReactNode = null;
  if (papel === null)
    botao = (
      <BotaoAcao acao={entrarComunidade.bind(null, id)} className="btn btn-primary btn-inline">
        {com.privacy === "publica" ? "Participar" : "Pedir para entrar"}
      </BotaoAcao>
    );
  else if (papel === "pending")
    botao = (
      <BotaoAcao acao={sairComunidade.bind(null, id)} confirmar="Cancelar o pedido de entrada?">
        Pedido enviado · cancelar
      </BotaoAcao>
    );
  else if (papel === "member" || papel === "moderator")
    botao = (
      <BotaoAcao acao={sairComunidade.bind(null, id)} confirmar={`Sair de ${com.name}?`}>
        Sair
      </BotaoAcao>
    );

  return (
    <div className="com" style={{ ["--com-cor" as string]: cor }}>
      <header
        className="com-hero"
        style={fundo ? { backgroundImage: `linear-gradient(rgba(0,0,0,.25), rgba(0,0,0,.45)), url("${fundo}")` } : undefined}
        data-com-fundo={fundo ? "imagem" : "cor"}
      >
        <div className="community-cover">
          {capa ? <img src={capa} alt="" /> : <div className="community-cover-placeholder">{com.name.charAt(0).toUpperCase()}</div>}
        </div>
        <div className="com-hero-info">
          <h1 className="community-name">{com.name}</h1>
          <div className="community-meta-row">
            <span className={`community-badge ${com.privacy}`}>{PRIVACIDADE_ROTULO[com.privacy]}</span>
            {com.is_adult ? <span className="community-badge privada">+18</span> : null}
            <span className="com-hero-count">{count ?? 0} {count === 1 ? "membro" : "membros"}</span>
            {papel && papel !== "member" && <span className="community-badge">{PAPEL_ROTULO[papel]}</span>}
          </div>
          {com.description && <p className="com-hero-desc">{com.description}</p>}
          {papel === "banned" ? <p className="com-hero-desc">Você foi removido desta comunidade.</p> : botao}
          {papel !== "owner" && <Denunciar tipo="comunidade" alvoId={id} texto="Denunciar comunidade" className="icon-btn-quiet denunciar-btn com-denunciar" />}
        </div>
      </header>

      <AbasComunidade id={id} dono={papel === "owner"} mod={ehMod(papel)} />
      <div className="com-body">
        {com.is_adult ? <AvisoExplicito variante="comunidade18" /> : null}
        {children}
      </div>
      <p className="com-voltar"><Link href="/comunidades">← Todas as comunidades</Link></p>
    </div>
  );
}

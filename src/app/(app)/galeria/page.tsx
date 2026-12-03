import { createClient } from "@/lib/supabase/server";
import { GalleryView, type GalleryItem } from "./GalleryView";

export default async function GaleriaPage({
  searchParams,
}: {
  searchParams: Promise<{ u?: string }>;
}) {
  const { u } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const alvo = u && /^[0-9a-f-]{36}$/i.test(u) ? u : user!.id;
  const minha = alvo === user!.id;

  const [{ data: items }, { data: dono }] = await Promise.all([
    supabase
      .from("gallery_items")
      .select("id, image_url, description, user_id, created_at")
      .eq("user_id", alvo)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("name, avatar_url").eq("id", alvo).maybeSingle(),
  ]);

  return (
    <div>
      <div className="view-header">
        <div>
          <div className="view-title">{minha ? "Minha galeria" : `Galeria de ${dono?.name ?? "—"}`}</div>
          <div className="view-subtitle">{minha ? "Seu mundo em imagens" : "Mundo em imagens"}</div>
        </div>
      </div>
      <GalleryView
        items={(items ?? []) as GalleryItem[]}
        podeEditar={minha}
        meuId={user!.id}
        dono={{ name: dono?.name ?? "", avatar_url: dono?.avatar_url ?? null }}
      />
    </div>
  );
}

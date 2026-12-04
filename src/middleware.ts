import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Roda em todas as rotas, exceto arquivos estáticos, imagens, o manifest do app,
     * o service worker e o .well-known (verificação do app Android),
     * pra não gastar tempo renovando sessão em pedidos que nem
     * precisam de autenticação.
     */
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|\\.well-known/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)",
  ],
};

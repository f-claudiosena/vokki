import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Roda a cada requisição (via middleware.ts). Responsável por renovar o
// token de sessão antes que ele expire — é o equivalente, no mundo
// servidor, ao "autoRefreshToken" que o supabase-js fazia sozinho no
// navegador na versão antiga do site.
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // NÃO remova esta chamada — é ela que de fato renova o token.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Páginas abertas a quem não entrou: login, retorno do OAuth, termos, privacidade,
  // a página de download do app e a página sem internet.
  const caminho = request.nextUrl.pathname;
  const isAuthRoute =
    caminho.startsWith("/login") ||
    caminho.startsWith("/auth") ||
    caminho === "/termos" ||
    caminho === "/privacidade" ||
    caminho === "/app" ||
    caminho === "/offline";

  if (!user && !isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && request.nextUrl.pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/inicio";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Use este cliente dentro de Server Components, Server Actions e Route
// Handlers. Ele lê/escreve a sessão do usuário através dos cookies da
// requisição, então cada chamada precisa ser feita dentro de um contexto
// de requisição do Next (não dá pra criar uma instância global e reusar).
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // "setAll" chamado a partir de um Server Component (sem
            // permissão de escrever cookie). Pode ignorar se o middleware
            // (middleware.ts) já estiver renovando a sessão a cada request.
          }
        },
      },
    }
  );
}

import { createBrowserClient } from "@supabase/ssr";

// Use este cliente só dentro de Client Components ("use client"),
// por exemplo pra coisas em tempo real ou upload de arquivo direto do navegador.
// Para carregar dados de página (Server Components) ou fazer login/gravações,
// use server.ts ou uma Server Action — não este arquivo.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

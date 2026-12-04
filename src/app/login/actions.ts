"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

// Com o captcha ligado no Supabase, login e cadastro precisam do resultado do Turnstile.
const CAPTCHA_LIGADO = !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SEM_CAPTCHA = "Confirme a verificação \"não sou robô\" e tente de novo.";

function lerCaptcha(fd: FormData): string | undefined {
  return String(fd.get("captcha") ?? "").trim() || undefined;
}
const erroDeCaptcha = (e: { message?: string }) => /captcha/i.test(e.message ?? "");

export type AuthState = {
  error: string | null;
  info?: string | null;
};

export async function login(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  if (!email || !password) {
    return { error: "Preencha e-mail e senha." };
  }
  const captchaToken = lerCaptcha(formData);
  if (CAPTCHA_LIGADO && !captchaToken) return { error: SEM_CAPTCHA };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken } });

  if (error) {
    if (erroDeCaptcha(error)) return { error: SEM_CAPTCHA };
    return { error: "E-mail ou senha incorretos." };
  }

  redirect("/inicio");
}

export async function register(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const name = String(formData.get("name") || "").trim();

  if (!email || !password || !name) {
    return { error: "Preencha todos os campos." };
  }
  if (password.length < 6) {
    return { error: "A senha precisa ter pelo menos 6 caracteres." };
  }
  const captchaToken = lerCaptcha(formData);
  if (CAPTCHA_LIGADO && !captchaToken) return { error: SEM_CAPTCHA };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name }, captchaToken },
  });

  if (error) {
    if (erroDeCaptcha(error)) return { error: SEM_CAPTCHA };
    const msg = /already registered/i.test(error.message)
      ? "Este e-mail já tem conta. Use a aba Entrar."
      : error.message;
    return { error: msg };
  }

  // Se a confirmação de e-mail estiver ativada no projeto Supabase,
  // "data.session" vem nulo aqui — o usuário só consegue entrar depois
  // de clicar no link recebido por e-mail.
  if (!data.session) {
    return {
      error: null,
      info: "Conta criada! Confira seu e-mail e clique no link de confirmação para entrar.",
    };
  }

  redirect("/inicio");
}

export async function signInWithGoogle() {
  // Usa a origem da própria requisição: funciona em localhost, nas
  // pré-visualizações da Vercel e no domínio final sem configurar nada.
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const origin = host ? `${proto}://${host}` : process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback`,
    },
  });

  if (error || !data.url) {
    redirect("/login?erro=google");
  }

  redirect(data.url);
}

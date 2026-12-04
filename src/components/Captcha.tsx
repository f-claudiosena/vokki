"use client";

import { useEffect, useRef, useState } from "react";

// Cloudflare Turnstile: o "não sou robô" grátis, que o Supabase confere no login e no cadastro.
// Sem NEXT_PUBLIC_TURNSTILE_SITE_KEY o componente não aparece e nada muda.
export const CAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window { turnstile?: Turnstile }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let carregando: Promise<void> | null = null;

function carregarScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  carregando ??= new Promise((ok, falha) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => { carregando = null; falha(new Error("captcha")); };
    document.head.appendChild(s);
  });
  return carregando;
}

/**
 * Mostra o desafio e coloca o resultado num campo escondido "captcha" do formulário.
 * Mude `reiniciar` (por exemplo, a cada resposta do servidor) para pedir um desafio
 * novo: cada resultado só vale uma vez.
 */
export function Captcha({ reiniciar }: { reiniciar?: unknown }) {
  const caixa = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [token, setToken] = useState("");
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    if (!CAPTCHA_SITE_KEY) return;
    let vivo = true;
    carregarScript()
      .then(() => {
        if (!vivo || !caixa.current || !window.turnstile) return;
        widget.current = window.turnstile.render(caixa.current, {
          sitekey: CAPTCHA_SITE_KEY,
          language: "pt-br",
          theme: "auto",
          callback: (t: string) => setToken(t),
          "expired-callback": () => setToken(""),
          "error-callback": () => setToken(""),
        });
      })
      .catch(() => vivo && setFalhou(true));
    return () => {
      vivo = false;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, []);

  useEffect(() => {
    if (reiniciar === undefined || !widget.current || !window.turnstile) return;
    setToken("");
    window.turnstile.reset(widget.current);
  }, [reiniciar]);

  if (!CAPTCHA_SITE_KEY) return null;
  return (
    <div className="captcha">
      <div ref={caixa} />
      <input type="hidden" name="captcha" value={token} />
      {falhou && <p className="auth-error" role="alert">Não foi possível carregar a verificação. Recarregue a página.</p>}
    </div>
  );
}

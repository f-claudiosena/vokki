"use client";

import { useActionState, useState } from "react";
import { login, register, signInWithGoogle, type AuthState } from "./actions";
import { Captcha } from "@/components/Captcha";
import { AvisoExplicito } from "@/components/AvisoExplicito";

const initialState: AuthState = { error: null };

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

export default function LoginPage() {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [loginState, loginAction, loginPending] = useActionState(login, initialState);
  const [registerState, registerAction, registerPending] = useActionState(register, initialState);

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand">
          <div className="brand-mark">Vokki</div>
          <div className="brand-tagline">ideias · simples · sua</div>
        </div>

        <AvisoExplicito variante="entrada" />

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${tab === "login" ? "active" : ""}`}
            onClick={() => setTab("login")}
          >
            Entrar
          </button>
          <button
            type="button"
            className={`auth-tab ${tab === "register" ? "active" : ""}`}
            onClick={() => setTab("register")}
          >
            Criar conta
          </button>
        </div>

        {tab === "login" ? (
          <>
            <form action={loginAction} className="auth-form">
              <div className="form-group">
                <label className="form-label">E-mail</label>
                <input className="form-input" type="email" name="email" required />
              </div>
              <div className="form-group">
                <label className="form-label">Senha</label>
                <input className="form-input" type="password" name="password" required />
              </div>
              <Captcha reiniciar={loginState} />
              {loginState.error && <p className="auth-error" role="alert">{loginState.error}</p>}
              <button className="btn btn-primary" type="submit" disabled={loginPending}>
                {loginPending ? "Entrando..." : "Entrar"}
              </button>
            </form>
            <div className="divider">ou continue com</div>
            <form action={signInWithGoogle}>
              <button type="submit" className="google-btn">
                <GoogleIcon />
                Entrar com Google
              </button>
            </form>
          </>
        ) : (
          <>
            <form action={registerAction} className="auth-form">
              <div className="form-group">
                <label className="form-label">Nome</label>
                <input className="form-input" type="text" name="name" required />
              </div>
              <div className="form-group">
                <label className="form-label">E-mail</label>
                <input className="form-input" type="email" name="email" required />
              </div>
              <div className="form-group">
                <label className="form-label">Senha</label>
                <input className="form-input" type="password" name="password" required minLength={6} />
              </div>
              <Captcha reiniciar={registerState} />
              {registerState.error && <p className="auth-error" role="alert">{registerState.error}</p>}
              {registerState.info && <p className="auth-success">{registerState.info}</p>}
              <button className="btn btn-primary" type="submit" disabled={registerPending}>
                {registerPending ? "Criando..." : "Criar conta"}
              </button>
            </form>
            <div className="divider">ou cadastre-se com</div>
            <form action={signInWithGoogle}>
              <button type="submit" className="google-btn">
                <GoogleIcon />
                Cadastrar com Google
              </button>
            </form>
          </>
        )}
        <a href="/app" className="link-app">📱 Baixar o app para Android</a>
        <p className="auth-legal">
          O Vokki é só para maiores de 18 anos. Ao entrar ou criar uma conta, você concorda com os{" "}
          <a href="/termos">Termos de uso</a> e a <a href="/privacidade">Política de Privacidade</a>.
        </p>
      </div>
    </div>
  );
}

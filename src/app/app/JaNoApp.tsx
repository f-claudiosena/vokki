"use client";

import { useEffect, useState } from "react";

/** Avisa quem já está usando o app instalado (aberto pelo APK ou pela tela de início). */
export function JaNoApp() {
  const [noApp, setNoApp] = useState(false);
  useEffect(() => {
    setNoApp(
      window.matchMedia("(display-mode: standalone)").matches ||
        document.referrer.startsWith("android-app://")
    );
  }, []);
  if (!noApp) return null;
  return <p className="auth-success app-centro">Você já está usando o app do Vokki. 🎉</p>;
}

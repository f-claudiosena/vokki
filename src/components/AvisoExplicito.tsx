"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const CHAVE = "vokki_aviso_explicito_visto";

/**
 * Aviso curto de que o Vokki não permite conteúdo sexual explícito.
 * - "entrada": tela de login/cadastro, sempre visível.
 * - "inicio": topo do Início; a pessoa pode fechar (fica salvo neste navegador).
 * - "comunidade18": dentro de comunidades +18, explica o corte de cena.
 */
export function AvisoExplicito({ variante }: { variante: "entrada" | "inicio" | "comunidade18" }) {
  const fechavel = variante === "inicio";
  const [visivel, setVisivel] = useState(!fechavel);

  useEffect(() => {
    if (fechavel) setVisivel(localStorage.getItem(CHAVE) !== "1");
  }, [fechavel]);

  if (!visivel) return null;

  const regras = <Link href="/termos#conteudo-explicito">Ler as regras</Link>;

  return (
    <div className={`aviso-explicito aviso-${variante}`} role="note">
      {variante === "comunidade18" ? (
        <p>
          <strong>Comunidade +18:</strong> violência, terror, drama e romance são permitidos.{" "}
          <strong>Sexo explícito não</strong>, em texto ou imagem: use o “corte de cena”. Conteúdo
          explícito é apagado sem aviso prévio. {regras}
        </p>
      ) : (
        <p>
          <strong>O Vokki não permite conteúdo sexual explícito</strong>, em texto ou imagem, nem em
          comunidades privadas ou +18. Esse conteúdo é <strong>apagado sem aviso prévio</strong> e a
          conta pode ser suspensa. {regras}
        </p>
      )}
      {fechavel && (
        <button
          type="button"
          className="aviso-fechar"
          aria-label="Fechar aviso"
          onClick={() => { localStorage.setItem(CHAVE, "1"); setVisivel(false); }}
        >
          ×
        </button>
      )}
    </div>
  );
}

import Link from "next/link";
import { CONTATO_EMAIL, TERMOS_DATA } from "@/lib/site";

/** Moldura das páginas públicas de texto (Termos, Privacidade). */
export function Documento({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="doc-tela">
      <article className="doc">
        <header className="doc-topo">
          <Link href="/" className="brand-mark doc-marca">Vokki</Link>
          <nav className="doc-links" aria-label="Documentos">
            <Link href="/termos">Termos de uso</Link>
            <Link href="/privacidade">Privacidade</Link>
          </nav>
        </header>
        <h1>{titulo}</h1>
        <p className="doc-data">Atualizado em {TERMOS_DATA}</p>
        {children}
      </article>
    </div>
  );
}

export function Contato() {
  return CONTATO_EMAIL
    ? <a href={`mailto:${CONTATO_EMAIL}`}>{CONTATO_EMAIL}</a>
    : <strong>(e-mail de contato ainda não definido)</strong>;
}

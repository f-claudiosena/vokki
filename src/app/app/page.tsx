import Link from "next/link";
import { JaNoApp } from "./JaNoApp";
import { APK_URL } from "@/lib/site";

export const metadata = { title: "Baixar o app · Vokki" };

export default function AppPage() {
  return (
    <div className="auth-screen">
      <div className="auth-card app-card">
        <div className="brand">
          <img src="/icones/icone-192.png" alt="" width={72} height={72} className="app-icone" />
          <div className="brand-mark">Vokki</div>
          <div className="brand-tagline">para android</div>
        </div>

        <JaNoApp />

        <a href={APK_URL} className="btn btn-primary app-baixar" download>
          Baixar o app (APK)
        </a>
        <p className="search-hint app-centro">Grátis · Android 5 ou mais novo · precisa do Google Chrome</p>

        <h2 className="app-subtitulo">Como instalar</h2>
        <ol className="app-passos">
          <li>Toque em <strong>Baixar o app</strong> e espere o download terminar.</li>
          <li>Abra o arquivo <strong>vokki.apk</strong>, pela notificação ou pela pasta Downloads.</li>
          <li>
            Se o Android avisar que não pode instalar apps desconhecidos, toque em{" "}
            <strong>Configurações</strong>, ative <strong>Permitir desta fonte</strong> e volte.
          </li>
          <li>Toque em <strong>Instalar</strong>. Depois, abra o Vokki e entre na sua conta.</li>
        </ol>

        <h2 className="app-subtitulo">Dúvidas comuns</h2>
        <ul className="app-passos">
          <li>
            <strong>“App desconhecido” ou aviso do Play Protect:</strong> aparece porque o Vokki ainda
            não está na Play Store. Toque em <strong>Mais detalhes → Instalar assim mesmo</strong>.
            Baixe sempre por esta página, nunca de outros sites.
          </li>
          <li>
            <strong>Atualizações:</strong> o app mostra sempre a versão mais nova do Vokki, sem
            precisar baixar de novo.
          </li>
          <li>
            <strong>Apareceu uma barra de endereço no topo?</strong> Instale ou atualize o Google
            Chrome pela Play Store.
          </li>
          <li>
            <strong>iPhone:</strong> abra o Vokki no Safari, toque em <strong>Compartilhar</strong> e
            depois em <strong>Adicionar à Tela de Início</strong>.
          </li>
        </ul>

        <p className="auth-legal">
          <Link href="/login">Voltar para o Vokki</Link> · <Link href="/termos">Termos de uso</Link> ·{" "}
          <Link href="/privacidade">Privacidade</Link>
        </p>
      </div>
    </div>
  );
}

import { TentarDeNovo } from "./TentarDeNovo";

export const metadata = { title: "Sem conexão · Vokki" };
export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand">
          <div className="brand-mark">Vokki</div>
          <div className="brand-tagline">ideias · simples · sua</div>
        </div>
        <div className="aceite-texto">
          <h1 className="aceite-titulo">Sem conexão</h1>
          <p>Parece que você está sem internet. Confira o Wi-Fi ou os dados móveis e tente de novo.</p>
        </div>
        <TentarDeNovo />
      </div>
    </div>
  );
}

import Link from "next/link";
import { Contato, Documento } from "@/components/Documento";

export const metadata = { title: "Privacidade · Vokki" };

export default function PrivacidadePage() {
  return (
    <Documento titulo="Política de Privacidade">
      <p>
        Esta política explica quais dados o Vokki guarda, para quê e como você controla tudo isso,
        conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).
      </p>

      <h2>1. Quem cuida dos seus dados</h2>
      <p>
        O Vokki é mantido por uma pessoa física, que é a controladora dos dados. Contato para
        qualquer assunto de privacidade: <Contato />.
      </p>

      <h2>2. O que guardamos</h2>
      <ul>
        <li><strong>Conta:</strong> e-mail, nome e foto. Se você entra com o Google, recebemos dele nome, e-mail e foto.</li>
        <li><strong>O que você publica:</strong> perfil, posts, comentários, recados, imagens, comunidades, rabiscos, mensagens e Facetas.</li>
        <li><strong>Uso:</strong> horário do último acesso (o “visto por último”) e suas preferências, como o tema.</li>
        <li><strong>Registros técnicos:</strong> nossos provedores registram dados como endereço IP e navegador para segurança e funcionamento.</li>
        <li><strong>Idade:</strong> pedimos sua data de nascimento só para conferir se você tem 18 anos ou mais. <strong>Não guardamos a data</strong>, apenas a confirmação e o dia em que você aceitou os termos.</li>
      </ul>
      <p>
        <strong>Não coletamos CPF, documentos, dados de pagamento nem localização.</strong>{" "}
        Não vendemos dados, não mostramos anúncios e não usamos rastreadores de terceiros.
      </p>

      <h2>3. Para que usamos</h2>
      <ul>
        <li>Fazer o site funcionar: sua conta, suas publicações e as conversas (execução do contrato, art. 7º, V).</li>
        <li>Segurança e moderação: investigar denúncias, impedir abusos e proteger outras pessoas (legítimo interesse, art. 7º, IX).</li>
        <li>Cumprir a lei e ordens judiciais (obrigação legal, art. 7º, II).</li>
      </ul>

      <h2>4. Com quem compartilhamos</h2>
      <ul>
        <li><strong>Supabase</strong> (banco de dados, login e arquivos) e <strong>Vercel</strong> (hospedagem). Os servidores ficam fora do Brasil, o que é uma transferência internacional de dados (art. 33 da LGPD). Esses serviços seguem padrões de segurança reconhecidos.</li>
        <li><strong>Google</strong>, apenas se você escolher entrar com a conta Google.</li>
        <li><strong>Spotify, YouTube e Deezer</strong>, só quando você toca em &quot;Ouvir&quot; numa música postada. Antes disso, nada é carregado deles. Ao tocar, o player oficial recebe dados técnicos (como endereço IP e navegador) e segue a política de privacidade do próprio serviço.</li>
        <li><strong>Cloudflare Turnstile</strong>, a verificação &quot;não sou robô&quot; do login e do cadastro. Ela analisa dados técnicos do navegador (como endereço IP) só para separar pessoas de robôs, sem publicidade.</li>
        <li><strong>Autoridades</strong>, quando a lei exigir, por exemplo por ordem judicial ou em casos de abuso contra menores.</li>
      </ul>

      <h2>5. Quem vê o quê</h2>
      <p>
        Perfis são vistos por pessoas logadas. No Início, você escolhe quem vê cada post:{" "}
        <strong>👥 Amigos</strong> (o padrão) mostra só para seus amigos; <strong>🌐 Público</strong> mostra
        para qualquer pessoa logada, e o post pode aparecer no <strong>Em alta</strong> quando recebe
        curtidas, comentários ou republicações.
        Rabiscos privados são vistos só por quem participa. Comunidades seguem a privacidade escolhida
        pelos donos. Para investigar uma denúncia, a administração pode ver o conteúdo denunciado.
      </p>

      <h2>6. Cookies</h2>
      <p>
        Usamos apenas cookies essenciais: o da sessão (para você continuar logado) e um que marca
        quais notificações você já viu. Nenhum cookie de publicidade.
      </p>

      <h2>7. Por quanto tempo</h2>
      <p>
        Enquanto sua conta existir. Ao excluir a conta, apagamos seus dados e suas publicações.
        Cópias de segurança (backups) são criptografadas e apagadas automaticamente em até 30 dias.
      </p>

      <h2>8. Segurança</h2>
      <p>
        Conexões criptografadas (HTTPS), regras de acesso no próprio banco de dados (cada pessoa só
        altera o que é dela), senhas guardadas pelo provedor de login sem que ninguém consiga lê-las
        e backups criptografados.
      </p>

      <h2>9. Seus direitos</h2>
      <ul>
        <li><strong>Ver e baixar seus dados:</strong> botão “Baixar meus dados” em <Link href="/conta">Conta</Link>.</li>
        <li><strong>Corrigir:</strong> edite seu perfil a qualquer momento.</li>
        <li><strong>Excluir:</strong> botão “Excluir minha conta” em <Link href="/conta">Conta</Link>.</li>
        <li><strong>Tirar dúvidas ou fazer outros pedidos:</strong> <Contato />. Respondemos em até 15 dias.</li>
        <li>Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</li>
      </ul>

      <h2>10. Menores de idade</h2>
      <p>O Vokki não é permitido para menores de 18 anos. Contas de menores são excluídas quando identificadas.</p>

      <h2>11. Mudanças</h2>
      <p>Se esta política mudar, avisaremos no site antes de a mudança valer.</p>
    </Documento>
  );
}

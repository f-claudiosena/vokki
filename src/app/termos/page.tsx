import Link from "next/link";
import { Contato, Documento } from "@/components/Documento";
import { IDADE_MINIMA } from "@/lib/site";

export const metadata = { title: "Termos de uso · Vokki" };

export default function TermosPage() {
  return (
    <Documento titulo="Termos de uso">
      <p>
        Bem-vindo ao Vokki. Ao criar uma conta ou usar o site, você concorda com estes termos.
        Leia com atenção: eles existem para manter a comunidade segura.
      </p>

      <h2>1. O que é o Vokki</h2>
      <p>
        O Vokki é uma rede social gratuita, sem anúncios e sem fins lucrativos, mantida por uma
        pessoa física como projeto pessoal. Fazemos o possível para manter o site no ar e seus
        dados seguros, mas o serviço é oferecido “como está”, sem garantia de funcionamento
        contínuo. Recursos podem mudar ou ser encerrados.
      </p>

      <h2>2. Idade mínima: {IDADE_MINIMA} anos</h2>
      <p>
        O Vokki é <strong>exclusivo para maiores de {IDADE_MINIMA} anos</strong>. Ao entrar, você
        confirma que tem {IDADE_MINIMA} anos ou mais. Contas de menores de idade são excluídas
        quando identificadas.
      </p>

      <h2>3. Sua conta</h2>
      <ul>
        <li>Você é responsável pelo que acontece na sua conta. Não compartilhe sua senha.</li>
        <li>Não se passe por outra pessoa real. Personagens de RP (Facetas) são permitidos, desde que fique claro que são ficção.</li>
        <li>Não crie contas para fugir de uma suspensão.</li>
      </ul>

      <h2>4. O que é proibido</h2>
      <ul>
        <li>
          <strong>Qualquer conteúdo sexual envolvendo menores de idade</strong>, ou personagens
          apresentados como menores, em imagem, desenho, texto ou ficção. Tolerância zero: a conta
          é excluída e o caso é comunicado às autoridades (SaferNet Brasil e Polícia Federal).
        </li>
        <li>
          <strong>Pornografia e nudez com conotação sexual</strong>: imagens, vídeos ou textos com
          descrição sexual explícita, inclusive em RP.
        </li>
        <li>Imagens íntimas de qualquer pessoa sem o consentimento dela, inclusive montagens e deepfakes.</li>
        <li>Discurso de ódio, racismo, ameaças, assédio e perseguição.</li>
        <li>Divulgar dados pessoais de outras pessoas (endereço, telefone, documentos).</li>
        <li>Golpes, spam, links maliciosos e venda de produtos ou serviços ilegais.</li>
        <li>Incentivo à automutilação, ao suicídio ou à violência real.</li>
        <li>Publicar conteúdo que viole direitos autorais de terceiros. Ao postar uma música, use só um trecho curto da letra (alguns versos), com o nome da música e do artista, nunca a letra inteira nem arquivos de áudio.</li>
      </ul>

      <h2 id="conteudo-explicito">5. Conteúdo explícito e temas maduros no RP</h2>
      <p>
        <strong>O Vokki não permite conteúdo sexual explícito</strong>, em texto ou em imagem, em
        nenhum lugar do site: perfis, posts, galeria, recados, rabiscos e comunidades,{" "}
        <strong>inclusive as privadas e as marcadas como +18</strong>. Uma comunidade ser privada
        não muda essa regra: o conteúdo continua hospedado no Vokki.
      </p>

      <h3>O que é permitido em comunidades e rabiscos +18</h3>
      <ul>
        <li>Violência ficcional, lutas, terror, suspense e temas sombrios.</li>
        <li>Drama, romance, ciúme, flerte, beijos e tensão entre personagens.</li>
        <li>Cenas sugestivas, desde que o ato sexual fique <strong>subentendido</strong>.</li>
        <li>Palavrões e linguagem forte dentro da história.</li>
      </ul>

      <h3>O que não é permitido, em nenhuma comunidade</h3>
      <ul>
        <li>Descrever atos sexuais de forma explícita (RP erótico, “hot”, “+18 explícito”).</li>
        <li>Imagens, desenhos, montagens ou links com nudez de conotação sexual ou pornografia.</li>
        <li>Qualquer conteúdo sexual, sugestivo ou romântico com personagens menores de idade ou com aparência infantil, mesmo que a história diga que são adultos.</li>
        <li>Usar a comunidade para combinar conteúdo explícito em outro lugar com menores de idade.</li>
      </ul>

      <h3>Como fazer o “corte de cena”</h3>
      <p>
        Quando a história chegar a uma cena íntima, os jogadores param antes do conteúdo explícito,
        marcam a passagem de tempo e continuam depois. Por exemplo:
      </p>
      <blockquote>
        “…ela fechou a porta atrás deles. <strong>[corte de cena]</strong> Na manhã seguinte, a
        chuva ainda batia na janela quando o telefone tocou.”
      </blockquote>
      <p>
        O que aconteceu fica para a imaginação. A história segue, e todos continuam dentro das regras.
      </p>

      <h3>O que acontece se a regra for quebrada</h3>
      <ul>
        <li><strong>Conteúdo sexual explícito é apagado sem aviso prévio.</strong></li>
        <li>A conta de quem publicou pode ser suspensa ou banida, conforme a gravidade e a repetição.</li>
        <li>Comunidades que toleram ou incentivam esse conteúdo podem ser apagadas, e os donos e moderadores também respondem por isso.</li>
        <li>Conteúdo envolvendo menores leva à exclusão imediata da conta e à comunicação às autoridades.</li>
      </ul>
      <p>
        Viu algo assim? Use o botão <strong>Denunciar</strong>. A denúncia é anônima para quem foi denunciado.
      </p>

      <h2>6. Moderação</h2>
      <ul>
        <li>Use o botão <strong>Denunciar</strong> em qualquer publicação, mensagem, imagem ou perfil. Você também pode <strong>bloquear</strong> pessoas.</li>
        <li>Podemos remover conteúdo, suspender ou excluir contas que violem estes termos. Conteúdo sexual explícito e outros casos graves são removidos <strong>sem aviso prévio</strong>.</li>
        <li>Donos e moderadores de comunidades também podem remover conteúdo e membros dentro das suas comunidades, e devem fazer isso quando virem conteúdo proibido.</li>
      </ul>

      <h2>7. Seu conteúdo</h2>
      <p>
        O que você publica continua sendo seu. Você nos autoriza apenas a guardar e exibir esse
        conteúdo no Vokki, para as pessoas que você escolheu. Ao excluir algo ou a sua conta,
        deixamos de exibi-lo.
      </p>

      <h2>8. Encerrar a conta</h2>
      <p>
        Você pode baixar seus dados e excluir sua conta a qualquer momento na página{" "}
        <Link href="/conta">Conta</Link>. Veja a <Link href="/privacidade">Política de Privacidade</Link> para
        saber como tratamos seus dados.
      </p>

      <h2>9. Mudanças nestes termos</h2>
      <p>
        Se os termos mudarem, você verá a nova versão e precisará aceitá-la no próximo acesso.
      </p>

      <h2>10. Contato e lei aplicável</h2>
      <p>
        Dúvidas ou pedidos: <Contato />. Estes termos seguem as leis brasileiras.
      </p>
    </Documento>
  );
}

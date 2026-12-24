import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Política de Privacidade — Juan Lavecchia',
  description: 'Como este site coleta, usa e protege seus dados pessoais (LGPD).',
};

const UPDATED_AT = '21 de dezembro de 2026';

const h2: React.CSSProperties = {
  fontSize: '1.25rem',
  fontWeight: 700,
  color: 'var(--text-primary, inherit)',
  margin: '40px 0 12px',
};
const p: React.CSSProperties = { color: 'var(--text-muted)', lineHeight: 1.75, margin: '0 0 12px' };
const li: React.CSSProperties = { color: 'var(--text-muted)', lineHeight: 1.75, marginBottom: '6px' };

export default function PrivacidadePage() {
  return (
    <div style={{ background: 'var(--page-bg)', minHeight: '100vh' }}>
      <article style={{ maxWidth: '820px', margin: '0 auto', padding: '80px 24px 96px' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px' }}>Política de Privacidade</h1>
        <p style={{ ...p, fontSize: '0.85rem' }}>Última atualização: {UPDATED_AT}</p>

        <p style={p}>
          Este site pertence a Juan Lavecchia Coelho da Silva (&quot;eu&quot;), profissional autônomo de TI em Juiz de Fora
          (MG), e funciona como portfólio e canal de contato para serviços de desenvolvimento web, montagem de PCs
          e manutenção de computadores. Esta política explica quais dados pessoais são tratados aqui, para quê, e
          quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, LGPD).
        </p>

        <h2 style={h2}>1. Quem é o controlador dos dados</h2>
        <p style={p}>
          Eu mesmo, Juan Lavecchia Coelho da Silva. Para qualquer assunto sobre seus dados, use o e-mail
          juanlavecchia23@gmail.com, a <Link href="/contato" style={{ color: 'var(--accent-cyan)' }}>página de contato</Link> ou
          o WhatsApp do site.
        </p>

        <h2 style={h2}>2. Dados que trato e para quê</h2>
        <ul style={{ paddingLeft: '20px', margin: '0 0 12px' }}>
          <li style={li}>
            <strong>Formulário de contato:</strong> nome, e-mail e mensagem. Finalidade: responder ao seu contato.
            Base legal: seu consentimento ao enviar o formulário e procedimentos preliminares a um contrato.
          </li>
          <li style={li}>
            <strong>Formulários de Montagem de PC e Manutenção:</strong> nome, contato (telefone, WhatsApp ou
            e-mail) e as informações técnicas que você preencher (objetivos, especificações, orçamento, prazo,
            itens do serviço). Finalidade: montar o orçamento e atender o pedido. Base legal: procedimentos
            preliminares a um contrato, a pedido do titular.
          </li>
          <li style={li}>
            <strong>Avaliações (feedback):</strong> nome e e-mail da sua conta Google (usados no login), nota,
            serviço e comentário. O nome, a nota, o serviço e o comentário ficam visíveis publicamente na seção de
            avaliações. O e-mail não é exibido. Base legal: seu consentimento ao publicar a avaliação.
          </li>
          <li style={li}>
            <strong>Estatísticas de uso (Google Analytics 4):</strong> páginas visitadas, tempo no site,
            dispositivo, navegador e localização aproximada, por meio de cookies. Só é ativado se você clicar em
            &quot;Aceitar&quot; no aviso de cookies. Base legal: consentimento.
          </li>
          <li style={li}>
            <strong>Dados técnicos de segurança:</strong> endereço IP, usado temporariamente para limitar abusos
            (spam e ataques automatizados) nos formulários. Base legal: legítimo interesse na segurança do site.
          </li>
        </ul>
        <p style={p}>
          Não vendo seus dados, não os uso para publicidade de terceiros e não peço dados sensíveis, documentos
          nem dados de pagamento por este site.
        </p>

        <h2 style={h2}>3. Com quem os dados são compartilhados</h2>
        <p style={p}>
          Para o site funcionar, uso prestadores que tratam dados em meu nome (operadores). Alguns ficam fora do
          Brasil, então pode haver transferência internacional de dados.
        </p>
        <ul style={{ paddingLeft: '20px', margin: '0 0 12px' }}>
          <li style={li}>Vercel: hospedagem do site e registros técnicos de funcionamento.</li>
          <li style={li}>Supabase: banco de dados onde ficam os formulários e as avaliações.</li>
          <li style={li}>Resend: envio dos e-mails de aviso para mim com o conteúdo dos formulários.</li>
          <li style={li}>CallMeBot (WhatsApp): aviso curto para mim quando chega um novo pedido, quando habilitado.</li>
          <li style={li}>Google: login com Google nas avaliações e, com seu consentimento, Google Analytics.</li>
          <li style={li}>GitHub: o site consulta a API pública do GitHub no seu navegador para exibir estatísticas de projetos.</li>
        </ul>

        <h2 style={h2}>4. Cookies e armazenamento local</h2>
        <ul style={{ paddingLeft: '20px', margin: '0 0 12px' }}>
          <li style={li}>
            <strong>Essenciais:</strong> sessão de login (somente se você entrar com Google) e a preferência de
            tema claro/escuro. Não dependem de consentimento.
          </li>
          <li style={li}>
            <strong>Analíticos (Google Analytics):</strong> só com seu aceite. Você pode mudar a escolha a qualquer
            momento pelo botão &quot;Cookies&quot; no rodapé.
          </li>
        </ul>

        <h2 style={h2}>5. Por quanto tempo guardo os dados</h2>
        <p style={p}>
          Guardo os dados dos formulários pelo tempo necessário para atender seu pedido e cumprir eventuais
          obrigações legais ou de garantia do serviço. Avaliações ficam publicadas até você pedir a remoção. Dados
          do Google Analytics seguem o prazo de retenção configurado na minha conta do Google Analytics. Quando a
          finalidade termina, os dados são apagados ou anonimizados.
        </p>

        <h2 style={h2}>6. Seus direitos</h2>
        <p style={p}>
          Pela LGPD você pode, a qualquer momento: confirmar se trato seus dados; acessá-los; corrigir dados
          incompletos ou desatualizados; pedir anonimização, bloqueio ou eliminação; pedir portabilidade; saber com
          quem compartilho; e revogar o consentimento. Para exercer qualquer direito, fale comigo pelos canais da
          seção 1. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
        </p>

        <h2 style={h2}>7. Como protejo os dados</h2>
        <p style={p}>
          O site usa HTTPS, cabeçalhos de segurança, validação de dados no servidor, limite de requisições contra
          abuso, acesso ao banco restrito ao servidor e controle de acesso por linha (RLS) no Supabase. Nenhum
          sistema é 100% seguro, mas trabalho para reduzir os riscos e, se houver um incidente que possa causar dano
          relevante, aviso os titulares e a ANPD conforme a lei.
        </p>

        <h2 style={h2}>8. Crianças e adolescentes</h2>
        <p style={p}>
          Este site não é direcionado a menores de 18 anos. Se você é menor, peça a um responsável para usar os
          formulários por você.
        </p>

        <h2 style={h2}>9. Mudanças nesta política</h2>
        <p style={p}>
          Posso atualizar esta página quando o site mudar. A data no topo mostra a versão mais recente.
        </p>
      </article>
    </div>
  );
}

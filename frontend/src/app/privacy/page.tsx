import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Política de Privacidade - Ticketify',
  description: 'Saiba como a Ticketify coleta, utiliza e protege seus dados pessoais.',
};

const sections = [
  {
    id: '1',
    title: 'Dados que Coletamos',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
    items: [
      {
        subtitle: 'Dados de cadastro',
        text: 'Nome completo, endereço de e-mail, CPF e senha (armazenada de forma criptografada com bcrypt). Esses dados são necessários para criação e manutenção da sua conta.',
      },
      {
        subtitle: 'Dados de transação',
        text: 'Histórico de compras, valores pagos, métodos de pagamento utilizados e ingressos adquiridos. Não armazenamos dados de cartão de crédito — o processamento é feito integralmente pelo Mercado Pago.',
      },
      {
        subtitle: 'Dados de navegação',
        text: 'Endereço IP, tipo de navegador, sistema operacional, páginas acessadas e tempo de permanência. Utilizamos cookies essenciais para funcionamento da plataforma.',
      },
      {
        subtitle: 'Dados de segurança',
        text: 'Fingerprint do dispositivo, padrões de acesso e pontuação de confiança, utilizados exclusivamente para detecção e prevenção de fraudes.',
      },
    ],
  },
  {
    id: '2',
    title: 'Como Utilizamos seus Dados',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
    items: [
      {
        subtitle: 'Prestação de serviços',
        text: 'Processar compras de ingressos, gerar QR Codes, enviar confirmações por e-mail e disponibilizar ingressos digitais.',
      },
      {
        subtitle: 'Segurança e prevenção a fraudes',
        text: 'Monitorar atividades suspeitas, validar identidades e proteger a integridade das transações na plataforma.',
      },
      {
        subtitle: 'Melhoria da plataforma',
        text: 'Analisar padrões de uso (de forma agregada e anônima) para aprimorar funcionalidades e experiência do usuário.',
      },
      {
        subtitle: 'Comunicações',
        text: 'Enviar notificações sobre seus pedidos, atualizações de eventos e, com seu consentimento, comunicações promocionais.',
      },
    ],
  },
  {
    id: '3',
    title: 'Compartilhamento de Dados',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>,
    items: [
      {
        subtitle: 'Mercado Pago',
        text: 'Compartilhamos dados necessários para processamento de pagamentos (nome, e-mail, CPF e valor da transação).',
      },
      {
        subtitle: 'Organizadores de eventos',
        text: 'Ao comprar um ingresso, o organizador do evento terá acesso ao seu nome e e-mail para fins de gestão do evento e comunicação.',
      },
      {
        subtitle: 'Autoridades competentes',
        text: 'Podemos compartilhar dados quando exigido por lei, ordem judicial ou para proteger os direitos e segurança dos usuários.',
      },
      {
        subtitle: 'Não vendemos seus dados',
        text: 'A Ticketify nunca vende, aluga ou comercializa dados pessoais de seus usuários a terceiros para fins de marketing.',
      },
    ],
  },
  {
    id: '4',
    title: 'Seus Direitos (LGPD)',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
    items: [
      {
        subtitle: 'Acesso e confirmação',
        text: 'Você pode acessar todos os dados pessoais que mantemos sobre você a qualquer momento através do seu perfil.',
      },
      {
        subtitle: 'Correção',
        text: 'Pode solicitar a correção de dados incompletos, inexatos ou desatualizados.',
      },
      {
        subtitle: 'Eliminação',
        text: 'Pode solicitar a exclusão dos seus dados pessoais. Dados necessários para cumprimento de obrigações legais serão mantidos pelo prazo exigido por lei.',
      },
      {
        subtitle: 'Portabilidade',
        text: 'Tem o direito de solicitar a portabilidade dos seus dados para outro fornecedor de serviço.',
      },
      {
        subtitle: 'Revogação de consentimento',
        text: 'Pode revogar o consentimento para tratamento de dados a qualquer momento, entrando em contato com nosso suporte.',
      },
    ],
  },
  {
    id: '5',
    title: 'Segurança dos Dados',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>,
    items: [
      {
        subtitle: 'Criptografia',
        text: 'Todas as comunicações utilizam HTTPS/TLS. Senhas são criptografadas com bcrypt e nunca armazenadas em texto puro.',
      },
      {
        subtitle: 'Autenticação',
        text: 'Utilizamos tokens JWT com expiração e oferecemos autenticação em duas etapas (2FA) para proteção adicional.',
      },
      {
        subtitle: 'Monitoramento',
        text: 'Sistema de detecção de fraudes em tempo real que monitora padrões suspeitos e protege sua conta automaticamente.',
      },
    ],
  },
  {
    id: '6',
    title: 'Cookies',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>,
    items: [
      {
        subtitle: 'Cookies essenciais',
        text: 'Utilizados para manter sua sessão ativa, lembrar preferências (como tema escuro/claro) e garantir o funcionamento básico da plataforma.',
      },
      {
        subtitle: 'Armazenamento local',
        text: 'Armazenamos seu token de autenticação e preferências no localStorage do navegador para manter você conectado.',
      },
    ],
  },
  {
    id: '7',
    title: 'Contato',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
    items: [
      {
        subtitle: 'Encarregado de dados (DPO)',
        text: 'Para exercer seus direitos ou esclarecer dúvidas sobre o tratamento de dados pessoais, entre em contato pelo e-mail: privacidade@ticketify.com.br',
      },
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-violet-600 to-indigo-800 text-white py-16">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Política de Privacidade</h1>
          <p className="text-violet-100">
            Última atualização: 01 de março de 2026
          </p>
        </div>
      </section>

      {/* Intro */}
      <section className="py-10 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="bg-violet-50 dark:bg-violet-900/20 rounded-2xl p-6 border border-violet-100 dark:border-violet-800/30">
            <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
              A Ticketify valoriza a privacidade dos seus usuários. Esta política descreve como coletamos,
              utilizamos, armazenamos e protegemos seus dados pessoais, em conformidade com a
              Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="pb-16 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 max-w-3xl space-y-10">
          {sections.map((s) => (
            <div key={s.id} id={`privacy-${s.id}`} className="scroll-mt-24">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                  {s.icon}
                </div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">{s.title}</h2>
              </div>

              <div className="space-y-4 pl-12">
                {s.items.map((item, i) => (
                  <div key={i} className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 border border-transparent dark:border-gray-700/40">
                    <h3 className="font-semibold text-gray-900 dark:text-white text-sm mb-1">{item.subtitle}</h3>
                    <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

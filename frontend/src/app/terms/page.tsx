import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Termos de Uso - Ticketify',
  description: 'Termos e condições de uso da plataforma Ticketify.',
};

const sections = [
  {
    id: '1',
    title: 'Aceitação dos Termos',
    content: [
      'Ao acessar e utilizar a plataforma Ticketify, você concorda com estes Termos de Uso e com nossa Política de Privacidade. Caso não concorde com qualquer disposição, não utilize nossos serviços.',
      'A Ticketify reserva-se o direito de alterar estes termos a qualquer momento, notificando os usuários por e-mail ou através da plataforma. O uso continuado após alterações implica aceitação dos novos termos.',
    ],
  },
  {
    id: '2',
    title: 'Cadastro e Conta',
    content: [
      'Para utilizar os serviços da Ticketify, o usuário deve criar uma conta fornecendo informações verdadeiras e atualizadas, incluindo nome completo, e-mail válido e CPF.',
      'O usuário é responsável pela segurança de sua senha e por todas as atividades realizadas em sua conta. Recomendamos a ativação da autenticação em duas etapas (2FA) para maior proteção.',
      'Cada pessoa física pode possuir apenas uma conta na plataforma. Contas duplicadas poderão ser suspensas ou removidas.',
    ],
  },
  {
    id: '3',
    title: 'Compra de Ingressos',
    content: [
      'A Ticketify atua como intermediária entre organizadores de eventos e compradores de ingressos. A responsabilidade pela realização do evento é exclusivamente do organizador.',
      'Ao efetuar a compra, o usuário receberá um ingresso digital com QR Code único. A duplicação, revenda não autorizada ou falsificação de ingressos é estritamente proibida e poderá resultar no cancelamento do ingresso e bloqueio da conta.',
      'Os preços dos ingressos são definidos pelos organizadores. A Ticketify cobra uma taxa de serviço sobre cada transação, que será informada ao comprador antes da finalização da compra.',
    ],
  },
  {
    id: '4',
    title: 'Organizadores de Eventos',
    content: [
      'Para criar eventos na plataforma, o usuário deve solicitar o status de organizador e ter sua solicitação aprovada pela equipe da Ticketify.',
      'O organizador é integralmente responsável pelo evento publicado, incluindo: informações divulgadas, realização do evento, cumprimento das obrigações legais e atendimento aos participantes.',
      'A Ticketify reserva-se o direito de remover eventos que violem estes termos, a legislação vigente ou que contenham informações falsas ou enganosas.',
      'O repasse dos valores das vendas ao organizador seguirá os prazos estabelecidos pelo Mercado Pago, parceiro de processamento de pagamentos.',
    ],
  },
  {
    id: '5',
    title: 'Cancelamentos e Reembolsos',
    content: [
      'As políticas de cancelamento e reembolso estão detalhadas em nossa Política de Reembolso. O comprador tem direito ao reembolso integral em caso de cancelamento do evento pelo organizador.',
      'Solicitações de reembolso devem ser feitas através da plataforma e serão analisadas conforme nossa política vigente.',
    ],
  },
  {
    id: '6',
    title: 'Propriedade Intelectual',
    content: [
      'Todo o conteúdo da plataforma Ticketify, incluindo logotipo, design, textos, imagens e código-fonte, é de propriedade exclusiva da Ticketify ou de seus licenciadores.',
      'É proibida a reprodução, distribuição ou modificação de qualquer conteúdo da plataforma sem autorização prévia por escrito.',
    ],
  },
  {
    id: '7',
    title: 'Conduta do Usuário',
    content: [
      'O usuário se compromete a não utilizar a plataforma para fins ilegais, fraudulentos ou que prejudiquem outros usuários.',
      'É expressamente proibido: utilizar bots ou scripts automatizados para compra de ingressos, realizar engenharia reversa da plataforma, tentar acessar contas de outros usuários, publicar conteúdo ofensivo ou discriminatório.',
      'A Ticketify poderá suspender ou encerrar contas que violem estas regras, sem aviso prévio e sem direito a reembolso de valores pendentes.',
    ],
  },
  {
    id: '8',
    title: 'Limitação de Responsabilidade',
    content: [
      'A Ticketify não se responsabiliza por: cancelamento ou alteração de eventos pelos organizadores, problemas de acesso à internet que impeçam o uso da plataforma, danos indiretos decorrentes do uso ou impossibilidade de uso dos serviços.',
      'A plataforma é fornecida "como está", sem garantias implícitas ou explícitas de disponibilidade ininterrupta ou ausência de erros.',
    ],
  },
  {
    id: '9',
    title: 'Legislação Aplicável',
    content: [
      'Estes Termos de Uso são regidos pelas leis da República Federativa do Brasil, em especial o Código de Defesa do Consumidor (Lei nº 8.078/1990) e o Marco Civil da Internet (Lei nº 12.965/2014).',
      'Eventuais disputas serão submetidas ao foro da comarca do domicílio do usuário consumidor, conforme previsto na legislação brasileira.',
    ],
  },
];

export default function TermsPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-violet-600 to-indigo-800 text-white py-16">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Termos de Uso</h1>
          <p className="text-violet-100">
            Última atualização: 01 de março de 2026
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="py-12 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 max-w-3xl">
          {/* Table of Contents */}
          <nav className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-6 mb-10 border border-transparent dark:border-gray-700/40">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm uppercase tracking-wider">Sumário</h2>
            <ol className="space-y-1.5">
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#section-${s.id}`} className="text-sm text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 transition-colors">
                    {s.id}. {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {/* Sections */}
          <div className="space-y-10">
            {sections.map((s) => (
              <div key={s.id} id={`section-${s.id}`} className="scroll-mt-24">
                <div className="flex items-start gap-3 mb-4">
                  <span className="shrink-0 w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 flex items-center justify-center font-bold text-sm">
                    {s.id}
                  </span>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white pt-0.5">{s.title}</h2>
                </div>
                <div className="pl-11 space-y-3">
                  {s.content.map((p, i) => (
                    <p key={i} className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">
                      {p}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

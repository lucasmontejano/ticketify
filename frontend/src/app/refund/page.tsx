import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Política de Reembolso - Ticketify',
  description: 'Entenda as condições de cancelamento e reembolso de ingressos na Ticketify.',
};

const situations = [
  {
    title: 'Evento cancelado pelo organizador',
    icon: '🚫',
    refund: '100% do valor pago',
    deadline: 'Automático em até 7 dias úteis',
    description: 'Quando o organizador cancela o evento, todos os compradores recebem reembolso integral automaticamente, sem necessidade de solicitação.',
    highlight: true,
  },
  {
    title: 'Evento adiado pelo organizador',
    icon: '📅',
    refund: '100% do valor pago (opcional)',
    deadline: 'Até 7 dias após o anúncio',
    description: 'Se o evento for adiado, seu ingresso permanece válido para a nova data. Caso prefira, pode solicitar reembolso integral dentro do prazo.',
    highlight: false,
  },
  {
    title: 'Desistência do comprador (até 7 dias)',
    icon: '↩️',
    refund: '100% do valor pago',
    deadline: 'Até 7 dias após a compra',
    description: 'Conforme o Código de Defesa do Consumidor (Art. 49), o comprador tem direito ao arrependimento em até 7 dias corridos após a compra, com reembolso integral.',
    highlight: true,
  },
  {
    title: 'Desistência após 7 dias',
    icon: '⏰',
    refund: 'Sujeito à análise',
    deadline: 'Até 48h antes do evento',
    description: 'Após o prazo de 7 dias, o reembolso fica sujeito à política do organizador do evento. Não são aceitas solicitações de reembolso com menos de 48h antes do evento.',
    highlight: false,
  },
  {
    title: 'Alteração significativa no evento',
    icon: '⚠️',
    refund: '100% do valor pago',
    deadline: 'Até 48h após o anúncio',
    description: 'Se houver mudança no local, atração principal ou redução significativa da programação, o comprador pode solicitar reembolso integral.',
    highlight: false,
  },
];

const steps = [
  {
    number: '1',
    title: 'Acesse Meus Ingressos',
    description: 'Entre na sua conta e vá até a seção "Meus Ingressos" no menu principal.',
  },
  {
    number: '2',
    title: 'Selecione o ingresso',
    description: 'Encontre o ingresso que deseja cancelar e clique em "Solicitar Cancelamento".',
  },
  {
    number: '3',
    title: 'Confirme a solicitação',
    description: 'Informe o motivo do cancelamento e confirme. Você receberá um e-mail de confirmação.',
  },
  {
    number: '4',
    title: 'Aguarde o processamento',
    description: 'O reembolso será processado em até 7 dias úteis pelo mesmo método de pagamento utilizado na compra.',
  },
];

export default function RefundPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-violet-600 to-indigo-800 text-white py-16">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Política de Reembolso</h1>
          <p className="text-violet-100">
            Transparência e justiça em todas as transações.
          </p>
        </div>
      </section>

      {/* Important notice */}
      <section className="py-10 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="bg-amber-50 dark:bg-amber-900/20 rounded-2xl p-6 border border-amber-200 dark:border-amber-800/30 flex gap-4">
            <div className="shrink-0 text-2xl">💡</div>
            <div>
              <h2 className="font-semibold text-amber-900 dark:text-amber-200 mb-1">Informação importante</h2>
              <p className="text-amber-800 dark:text-amber-300 text-sm leading-relaxed">
                A Ticketify atua como intermediária entre organizadores e compradores. Os reembolsos são processados
                pelo Mercado Pago e o prazo para estorno pode variar conforme a operadora do cartão (até 2 faturas).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Situations */}
      <section className="pb-12 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Situações de Reembolso</h2>

          <div className="space-y-4">
            {situations.map((s) => (
              <div
                key={s.title}
                className={`rounded-2xl p-5 border ${
                  s.highlight
                    ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800/30'
                    : 'bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700/30'
                }`}
              >
                <div className="flex items-start gap-4">
                  <span className="text-2xl shrink-0">{s.icon}</span>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{s.title}</h3>
                    <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed mb-3">{s.description}</p>
                    <div className="flex flex-wrap gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-white dark:bg-gray-800 px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-600">
                        <svg className="w-3.5 h-3.5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        {s.refund}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-white dark:bg-gray-800 px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-600">
                        <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        {s.deadline}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How to request */}
      <section className="py-12 bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Como Solicitar Reembolso</h2>
            <p className="text-gray-600 dark:text-gray-400 text-sm">Processo simples em 4 passos</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {steps.map((step) => (
              <div key={step.number} className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm flex gap-4 border border-transparent dark:border-gray-700/40">
                <div className="shrink-0 w-10 h-10 rounded-full bg-violet-600 text-white flex items-center justify-center font-bold text-sm">
                  {step.number}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-1 text-sm">{step.title}</h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Refund methods */}
      <section className="py-12 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Prazos por Método de Pagamento</h2>

          <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800">
                  <th className="text-left px-5 py-3 font-semibold text-gray-900 dark:text-white">Método</th>
                  <th className="text-left px-5 py-3 font-semibold text-gray-900 dark:text-white">Prazo de Estorno</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                <tr className="bg-white dark:bg-gray-900">
                  <td className="px-5 py-3 text-gray-700 dark:text-gray-300">Pix</td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-400">Até 3 dias úteis</td>
                </tr>
                <tr className="bg-gray-50 dark:bg-gray-800/50">
                  <td className="px-5 py-3 text-gray-700 dark:text-gray-300">Cartão de crédito</td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-400">Até 2 faturas seguintes</td>
                </tr>
                <tr className="bg-white dark:bg-gray-900">
                  <td className="px-5 py-3 text-gray-700 dark:text-gray-300">Boleto bancário</td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-400">Até 7 dias úteis (via conta bancária)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-12 bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 text-center max-w-2xl">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Precisa de ajuda?</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6 text-sm">
            Se você tem dúvidas sobre reembolso ou precisa de suporte para sua solicitação, estamos aqui para ajudar.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="mailto:suporte@ticketify.com.br"
              className="inline-flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold px-6 py-3 rounded-full transition-all duration-200"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              Falar com Suporte
            </a>
            <Link
              href="/faq"
              className="inline-flex items-center justify-center gap-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold px-6 py-3 rounded-full transition-all duration-200"
            >
              Ver FAQ
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Planos e Preços - Ticketify',
  description: 'Conheça os planos e taxas da Ticketify para organizadores de eventos.',
};

const plans = [
  {
    name: 'Grátis',
    description: 'Ideal para quem está começando',
    price: 'R$ 0',
    period: '/mês',
    highlight: false,
    features: [
      { text: 'Até 3 eventos simultâneos', included: true },
      { text: 'Até 100 ingressos por evento', included: true },
      { text: 'Painel de vendas básico', included: true },
      { text: 'Validação por QR Code', included: true },
      { text: 'Suporte por e-mail', included: true },
      { text: 'Relatórios avançados', included: false },
      { text: 'Suporte prioritário', included: false },
      { text: 'Domínio personalizado', included: false },
    ],
    fee: '8% + R$ 1,50 por ingresso',
    cta: 'Começar Grátis',
    ctaHref: '/register',
  },
  {
    name: 'Pro',
    description: 'Para organizadores frequentes',
    price: 'R$ 79',
    period: '/mês',
    highlight: true,
    features: [
      { text: 'Eventos ilimitados', included: true },
      { text: 'Ingressos ilimitados', included: true },
      { text: 'Painel de vendas completo', included: true },
      { text: 'Validação por QR Code', included: true },
      { text: 'Suporte prioritário', included: true },
      { text: 'Relatórios avançados', included: true },
      { text: 'Cupons de desconto', included: true },
      { text: 'Domínio personalizado', included: false },
    ],
    fee: '5% + R$ 0,99 por ingresso',
    cta: 'Assinar Pro',
    ctaHref: '/register',
  },
  {
    name: 'Enterprise',
    description: 'Para grandes produtoras',
    price: 'Sob consulta',
    period: '',
    highlight: false,
    features: [
      { text: 'Eventos ilimitados', included: true },
      { text: 'Ingressos ilimitados', included: true },
      { text: 'Painel de vendas completo', included: true },
      { text: 'Validação por QR Code', included: true },
      { text: 'Gerente de conta dedicado', included: true },
      { text: 'Relatórios personalizados', included: true },
      { text: 'Cupons de desconto', included: true },
      { text: 'Domínio personalizado', included: true },
    ],
    fee: 'Taxa negociável',
    cta: 'Falar com Vendas',
    ctaHref: '/contact',
  },
];

const faqs = [
  {
    q: 'Posso trocar de plano a qualquer momento?',
    a: 'Sim! Você pode fazer upgrade ou downgrade do seu plano a qualquer momento. A diferença será calculada proporcionalmente.',
  },
  {
    q: 'As taxas são cobradas do organizador ou do comprador?',
    a: 'As taxas de serviço são adicionadas ao valor do ingresso e pagas pelo comprador. O organizador recebe o valor integral do ingresso.',
  },
  {
    q: 'Existe fidelidade ou contrato mínimo?',
    a: 'Não! Todos os planos são sem fidelidade. Você pode cancelar a qualquer momento sem multas.',
  },
  {
    q: 'Como recebo o dinheiro das vendas?',
    a: 'Os valores são processados pelo Mercado Pago e transferidos para sua conta conforme o prazo de liberação da plataforma (geralmente 14 dias após o evento).',
  },
];

export default function PricingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-violet-600 to-indigo-800 text-white py-16">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Planos e Preços</h1>
          <p className="text-lg text-violet-100">
            Comece grátis. Escale quando precisar. Sem surpresas.
          </p>
        </div>
      </section>

      {/* Plans */}
      <section className="py-14 bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`relative rounded-2xl p-6 flex flex-col ${
                  plan.highlight
                    ? 'bg-white dark:bg-gray-800 shadow-xl ring-2 ring-violet-500 scale-[1.02]'
                    : 'bg-white dark:bg-gray-800 shadow-sm border border-transparent dark:border-gray-700/40'
                }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="bg-violet-600 text-white text-xs font-semibold px-4 py-1 rounded-full">
                      Mais Popular
                    </span>
                  </div>
                )}

                <div className="text-center mb-6 pt-2">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">{plan.name}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{plan.description}</p>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-gray-900 dark:text-white">{plan.price}</span>
                    <span className="text-gray-500 dark:text-gray-400 text-sm">{plan.period}</span>
                  </div>
                </div>

                {/* Fee badge */}
                <div className="bg-violet-50 dark:bg-violet-900/20 rounded-xl px-4 py-2.5 text-center mb-5">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Taxa por ingresso:</span>
                  <p className="text-sm font-semibold text-violet-700 dark:text-violet-300">{plan.fee}</p>
                </div>

                {/* Features */}
                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((f) => (
                    <li key={f.text} className="flex items-start gap-2.5">
                      {f.included ? (
                        <svg className="w-4 h-4 mt-0.5 shrink-0 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                      ) : (
                        <svg className="w-4 h-4 mt-0.5 shrink-0 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      )}
                      <span className={`text-sm ${f.included ? 'text-gray-700 dark:text-gray-300' : 'text-gray-400 dark:text-gray-600'}`}>
                        {f.text}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={plan.ctaHref}
                  className={`block text-center font-semibold py-3 rounded-full transition-all duration-200 ${
                    plan.highlight
                      ? 'bg-violet-600 hover:bg-violet-700 text-white shadow-md'
                      : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-14 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-8">Perguntas sobre Preços</h2>
          <div className="space-y-4">
            {faqs.map((f) => (
              <div key={f.q} className="bg-gray-50 dark:bg-gray-800/50 rounded-2xl p-5 border border-transparent dark:border-gray-700/40">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1.5 text-sm">{f.q}</h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

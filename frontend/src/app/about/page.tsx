import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sobre Nós - Ticketify',
  description: 'Conheça a Ticketify, a plataforma brasileira de venda de ingressos online.',
};

const values = [
  {
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
    ),
    title: 'Segurança',
    description: 'Cada ingresso possui QR Code criptografado e proteção avançada contra fraudes, garantindo transações seguras para compradores e organizadores.',
  },
  {
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
    ),
    title: 'Simplicidade',
    description: 'Interface intuitiva que permite criar eventos e comprar ingressos em poucos cliques, sem complicações ou burocracia.',
  },
  {
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
    ),
    title: 'Comunidade',
    description: 'Conectamos organizadores e participantes, fortalecendo a cena cultural e de entretenimento em todo o Brasil.',
  },
  {
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
    ),
    title: 'Acessibilidade',
    description: 'Pagamento via Pix, cartão de crédito e boleto. Ingressos digitais acessíveis de qualquer dispositivo, a qualquer hora.',
  },
];

const stats = [
  { value: '1.000+', label: 'Eventos Realizados' },
  { value: '50k+', label: 'Ingressos Vendidos' },
  { value: '5.000+', label: 'Usuários Ativos' },
  { value: '100+', label: 'Cidades Atendidas' },
];

const team = [
  { name: 'Lucas Mendes', role: 'CEO & Fundador', initials: 'LM', color: 'bg-violet-600' },
  { name: 'Ana Beatriz', role: 'CTO', initials: 'AB', color: 'bg-indigo-600' },
  { name: 'Rafael Costa', role: 'Head de Produto', initials: 'RC', color: 'bg-amber-500' },
  { name: 'Juliana Santos', role: 'Head de Operações', initials: 'JS', color: 'bg-emerald-600' },
];

export default function AboutPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-violet-600 to-indigo-800 text-white py-20">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-5">Sobre a Ticketify</h1>
          <p className="text-lg md:text-xl text-violet-100 leading-relaxed">
            Nascemos com a missão de democratizar o acesso a eventos no Brasil, conectando
            organizadores e participantes através de uma plataforma segura, intuitiva e acessível.
          </p>
        </div>
      </section>

      {/* Nossa História */}
      <section className="py-16 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Nossa História</h2>
            <div className="w-16 h-1 bg-violet-600 mx-auto rounded-full" />
          </div>
          <div className="prose prose-lg dark:prose-invert mx-auto text-gray-600 dark:text-gray-300 space-y-5 text-center">
            <p>
              A Ticketify foi fundada em 2024 por um grupo de entusiastas de tecnologia e cultura
              que enxergaram a necessidade de uma plataforma de ingressos verdadeiramente brasileira —
              pensada para as necessidades locais, com métodos de pagamento nacionais e suporte em português.
            </p>
            <p>
              Desde então, ajudamos milhares de organizadores a realizar eventos de todos os tamanhos,
              desde shows intimistas em bares até grandes festivais ao ar livre, sempre priorizando
              a experiência do usuário e a segurança nas transações.
            </p>
          </div>
        </div>
      </section>

      {/* Nossos Valores */}
      <section className="py-16 bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Nossos Valores</h2>
            <div className="w-16 h-1 bg-violet-600 mx-auto rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {values.map((v) => (
              <div
                key={v.title}
                className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200 flex gap-5 border border-transparent dark:border-gray-700/40"
              >
                <div className="shrink-0 w-12 h-12 rounded-xl bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                  {v.icon}
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-1">{v.title}</h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">{v.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="text-3xl md:text-4xl font-bold text-violet-600 mb-1">{s.value}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Equipe */}
      <section className="py-16 bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Nossa Equipe</h2>
            <div className="w-16 h-1 bg-violet-600 mx-auto rounded-full" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {team.map((t) => (
              <div key={t.name} className="text-center">
                <div className={`w-20 h-20 ${t.color} rounded-full flex items-center justify-center text-white text-xl font-bold mx-auto mb-3 shadow-lg`}>
                  {t.initials}
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white">{t.name}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

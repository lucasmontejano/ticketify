import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Política de Cookies - Ticketify',
  description: 'Saiba como a Ticketify utiliza cookies e tecnologias de armazenamento.',
};

const cookieTypes = [
  {
    name: 'Cookies Essenciais',
    required: true,
    description: 'Necessários para o funcionamento básico da plataforma. Sem eles, a Ticketify não funciona corretamente.',
    cookies: [
      { name: 'Token de autenticação', purpose: 'Manter sua sessão ativa', storage: 'localStorage', duration: 'Até logout ou expiração (24h)' },
      { name: 'Dados do usuário', purpose: 'Exibir informações do perfil sem re-consultar o servidor', storage: 'localStorage', duration: 'Até logout' },
      { name: 'Preferência de tema', purpose: 'Lembrar sua escolha entre modo claro e escuro', storage: 'localStorage', duration: 'Permanente' },
    ],
  },
  {
    name: 'Cookies de Segurança',
    required: true,
    description: 'Utilizados para proteger sua conta e prevenir fraudes na plataforma.',
    cookies: [
      { name: 'Device fingerprint', purpose: 'Identificar o dispositivo para detecção de fraudes', storage: 'sessionStorage', duration: 'Sessão do navegador' },
      { name: 'Token parcial 2FA', purpose: 'Manter estado durante verificação em duas etapas', storage: 'Memória', duration: 'Até conclusão do login' },
    ],
  },
  {
    name: 'Cookies de Funcionalidade',
    required: false,
    description: 'Melhoram a experiência de uso, mas a plataforma funciona sem eles.',
    cookies: [
      { name: 'Filtros de busca', purpose: 'Lembrar suas preferências de filtro na página de eventos', storage: 'URL params', duration: 'Navegação atual' },
      { name: 'Última página visitada', purpose: 'Redirecionar após login para a página desejada', storage: 'sessionStorage', duration: 'Sessão do navegador' },
    ],
  },
];

export default function CookiesPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-violet-600 to-indigo-800 text-white py-16">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Política de Cookies</h1>
          <p className="text-violet-100">
            Última atualização: 01 de março de 2026
          </p>
        </div>
      </section>

      {/* Intro */}
      <section className="py-10 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-6 border border-blue-100 dark:border-blue-800/30">
            <h2 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">O que são cookies?</h2>
            <p className="text-blue-800 dark:text-blue-300 text-sm leading-relaxed">
              Cookies são pequenos arquivos de dados armazenados no seu navegador. A Ticketify utiliza cookies
              e tecnologias similares (como localStorage e sessionStorage) para garantir o funcionamento,
              segurança e melhor experiência na plataforma. Não utilizamos cookies de rastreamento publicitário.
            </p>
          </div>
        </div>
      </section>

      {/* Cookie types */}
      <section className="pb-12 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 max-w-3xl space-y-8">
          {cookieTypes.map((type) => (
            <div key={type.name} className="border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden">
              {/* Header */}
              <div className="bg-gray-50 dark:bg-gray-800 px-6 py-4 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">{type.name}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-300 mt-0.5">{type.description}</p>
                </div>
                <span className={`shrink-0 text-xs font-medium px-3 py-1 rounded-full ${
                  type.required
                    ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                }`}>
                  {type.required ? 'Obrigatório' : 'Opcional'}
                </span>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-6 py-2.5 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Cookie</th>
                      <th className="text-left px-6 py-2.5 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Finalidade</th>
                      <th className="text-left px-6 py-2.5 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell">Armazenamento</th>
                      <th className="text-left px-6 py-2.5 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell">Duração</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {type.cookies.map((c) => (
                      <tr key={c.name} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="px-6 py-3 font-medium text-gray-900 dark:text-white">{c.name}</td>
                        <td className="px-6 py-3 text-gray-600 dark:text-gray-400">{c.purpose}</td>
                        <td className="px-6 py-3 text-gray-500 dark:text-gray-500 hidden md:table-cell">
                          <code className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">{c.storage}</code>
                        </td>
                        <td className="px-6 py-3 text-gray-500 dark:text-gray-500 hidden md:table-cell">{c.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Managing cookies */}
      <section className="py-12 bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Como gerenciar cookies</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-transparent dark:border-gray-700/40">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2 text-sm">No navegador</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                Você pode configurar seu navegador para bloquear ou excluir cookies a qualquer momento
                através das configurações de privacidade. Note que bloquear cookies essenciais pode
                impedir o funcionamento da plataforma.
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-transparent dark:border-gray-700/40">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2 text-sm">Na Ticketify</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                Ao fazer logout, seus dados de autenticação são removidos automaticamente.
                Para limpar todas as preferências salvas, utilize a opção &ldquo;Limpar dados do site&rdquo;
                nas configurações do navegador.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Links */}
      <section className="py-10 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 text-center max-w-2xl">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Para mais informações sobre como tratamos seus dados, consulte nossa{' '}
            <Link href="/privacy" className="text-violet-600 dark:text-violet-400 hover:underline">Política de Privacidade</Link>.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Dúvidas? Entre em contato pelo{' '}
            <Link href="/contact" className="text-violet-600 dark:text-violet-400 hover:underline">nosso formulário</Link>{' '}
            ou pelo e-mail <a href="mailto:privacidade@ticketify.com.br" className="text-violet-600 dark:text-violet-400 hover:underline">privacidade@ticketify.com.br</a>.
          </p>
        </div>
      </section>
    </div>
  );
}

// src/app/page.tsx
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-violet-600 to-indigo-800 dark:from-violet-900 dark:to-indigo-950 text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              Compre e Venda Ingressos Online
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-violet-100">
              A plataforma completa para gerenciar eventos e vender ingressos
              com segurança e praticidade.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/events">
                <Button className="bg-white text-violet-700 hover:bg-gray-50 text-lg px-8 py-3 w-full sm:w-auto font-semibold shadow-2xl hover:shadow-2xl transition-all ring-2 ring-white/50">
                  Ver Eventos
                </Button>
              </Link>
              <Link href="/register">
                <Button className="bg-amber-500 hover:bg-amber-600 text-white text-lg px-8 py-3 w-full sm:w-auto font-semibold shadow-lg hover:shadow-xl transition-shadow">
                  Criar Conta Grátis
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Por que usar o Ticketify?
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Tudo que você precisa para vender ingressos online de forma profissional
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="text-center hover:shadow-lg transition-shadow">
              <div className="text-5xl mb-4">🎫</div>
              <h3 className="text-2xl font-bold mb-3 text-gray-900 dark:text-white">
                Ingressos Seguros
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                QR Code único e criptografado para cada ingresso.
                Proteção contra fraudes e duplicação.
              </p>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow">
              <div className="text-5xl mb-4">💳</div>
              <h3 className="text-2xl font-bold mb-3 text-gray-900 dark:text-white">
                Pagamento Fácil
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Integração com Mercado Pago. Aceite cartão de crédito,
                boleto e Pix com total segurança.
              </p>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow">
              <div className="text-5xl mb-4">📊</div>
              <h3 className="text-2xl font-bold mb-3 text-gray-900 dark:text-white">
                Dashboard Completo
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Acompanhe vendas em tempo real, gerencie participantes
                e tenha relatórios detalhados.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Como Funciona?
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-400">
              Em 3 passos simples você já está vendendo
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="text-center">
              <div className="w-16 h-16 bg-violet-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                1
              </div>
              <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">
                Crie sua Conta
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Cadastro rápido e gratuito. Comece em menos de 2 minutos.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-violet-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                2
              </div>
              <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">
                Crie seu Evento
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Configure ingressos, preços e toda informação do evento.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-violet-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                3
              </div>
              <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">
                Comece a Vender
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Divulgue seu link e receba o pagamento automaticamente.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-5xl font-bold text-violet-600 mb-2">1000+</div>
              <div className="text-gray-600 dark:text-gray-400 text-lg">Eventos Realizados</div>
            </div>
            <div>
              <div className="text-5xl font-bold text-violet-600 mb-2">50k+</div>
              <div className="text-gray-600 dark:text-gray-400 text-lg">Ingressos Vendidos</div>
            </div>
            <div>
              <div className="text-5xl font-bold text-violet-600 mb-2">5k+</div>
              <div className="text-gray-600 dark:text-gray-400 text-lg">Usuários Ativos</div>
            </div>
            <div>
              <div className="text-5xl font-bold text-amber-500 mb-2">4.9⭐</div>
              <div className="text-gray-600 dark:text-gray-400 text-lg">Avaliação Média</div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              O que dizem nossos clientes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <Card>
              <div className="mb-4">
                <div className="text-amber-400 text-2xl">⭐⭐⭐⭐⭐</div>
              </div>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                &ldquo;Plataforma incrível! Consegui vender todos os ingressos do meu
                evento em menos de uma semana. Interface simples e intuitiva.&rdquo;
              </p>
              <div className="flex items-center">
                <div className="w-12 h-12 bg-violet-600 rounded-full flex items-center justify-center text-white font-bold">
                  M
                </div>
                <div className="ml-3">
                  <p className="font-bold text-gray-900 dark:text-white">Maria Silva</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Produtora de Eventos</p>
                </div>
              </div>
            </Card>

            <Card>
              <div className="mb-4">
                <div className="text-amber-400 text-2xl">⭐⭐⭐⭐⭐</div>
              </div>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                &ldquo;Uso o Ticketify para todos os meus shows. O sistema de
                validação na entrada é muito prático e evita problemas.&rdquo;
              </p>
              <div className="flex items-center">
                <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold">
                  J
                </div>
                <div className="ml-3">
                  <p className="font-bold text-gray-900 dark:text-white">João Costa</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Músico</p>
                </div>
              </div>
            </Card>

            <Card>
              <div className="mb-4">
                <div className="text-amber-400 text-2xl">⭐⭐⭐⭐⭐</div>
              </div>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                &ldquo;Comprar ingressos nunca foi tão fácil! Recebo tudo por email
                e o QR Code funciona perfeitamente na entrada.&rdquo;
              </p>
              <div className="flex items-center">
                <div className="w-12 h-12 bg-amber-500 rounded-full flex items-center justify-center text-white font-bold">
                  A
                </div>
                <div className="ml-3">
                  <p className="font-bold text-gray-900 dark:text-white">Ana Santos</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Compradora</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-violet-600 dark:bg-violet-900 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Pronto para começar?
          </h2>
          <p className="text-xl md:text-2xl mb-8 text-violet-100 max-w-2xl mx-auto">
            Crie sua conta gratuitamente e comece a vender ingressos hoje mesmo!
          </p>
          <Link href="/register">
            <Button className="bg-white text-violet-700 hover:bg-gray-100 text-lg px-8 py-3">
              Criar Conta Grátis
            </Button>
          </Link>
          <p className="mt-4 text-violet-200">
            Sem taxa de adesão • Sem mensalidade • Comece agora
          </p>
        </div>
      </section>
    </div>
  );
}

// src/app/events/page.tsx
import Link from 'next/link';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

export const metadata = {
  title: 'Eventos - Ticketify',
  description: 'Encontre os melhores eventos da sua região',
};

export default function EventsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Eventos Disponíveis
          </h1>
          <p className="text-gray-600 text-lg">
            Descubra eventos incríveis acontecendo perto de você
          </p>
        </div>
      </div>

      {/* Filters (Placeholder) */}
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-wrap gap-3">
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">
              Todos
            </button>
            <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200">
              Shows
            </button>
            <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200">
              Teatro
            </button>
            <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200">
              Esportes
            </button>
            <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200">
              Festas
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-12">
        {/* Empty State */}
        <div className="max-w-2xl mx-auto">
          <Card className="text-center py-16">
            <div className="text-6xl mb-6">🎭</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Em Breve: Eventos Incríveis!
            </h2>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Nossa plataforma está sendo preparada para trazer os melhores 
              eventos da sua região. Fique ligado!
            </p>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
              <p className="text-sm text-blue-800 mb-3">
                <strong>Você é um organizador de eventos?</strong>
              </p>
              <p className="text-sm text-blue-700 mb-4">
                Crie sua conta e seja um dos primeiros a publicar eventos na plataforma!
              </p>
              <Link href="/register">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  Criar Conta de Organizador
                </Button>
              </Link>
            </div>

            <div className="text-sm text-gray-500 space-y-2">
              <p>💡 Dica: Cadastre-se agora para ser notificado quando novos eventos forem publicados</p>
            </div>
          </Card>
        </div>

        {/* Placeholder Event Cards (para visualização do design) */}
        <div className="mt-12">
          <h3 className="text-xl font-bold text-gray-900 mb-6">
            Pré-visualização do Design:
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Example Card 1 */}
            <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer opacity-50">
              <div className="h-48 bg-gradient-to-br from-purple-500 to-pink-500"></div>
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
                    SHOW
                  </span>
                  <span className="text-xs text-gray-500">15 Mar 2025</span>
                </div>
                <h3 className="font-bold text-lg text-gray-900 mb-2">
                  Rock Festival 2025
                </h3>
                <p className="text-sm text-gray-600 mb-3">
                  São Paulo - SP
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-blue-600">
                    A partir de R$ 50
                  </span>
                  <Button className="text-sm">Ver Mais</Button>
                </div>
              </div>
            </Card>

            {/* Example Card 2 */}
            <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer opacity-50">
              <div className="h-48 bg-gradient-to-br from-blue-500 to-cyan-500"></div>
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded">
                    ESPORTE
                  </span>
                  <span className="text-xs text-gray-500">20 Mar 2025</span>
                </div>
                <h3 className="font-bold text-lg text-gray-900 mb-2">
                  Campeonato de Futsal
                </h3>
                <p className="text-sm text-gray-600 mb-3">
                  Rio de Janeiro - RJ
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-blue-600">
                    A partir de R$ 30
                  </span>
                  <Button className="text-sm">Ver Mais</Button>
                </div>
              </div>
            </Card>

            {/* Example Card 3 */}
            <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer opacity-50">
              <div className="h-48 bg-gradient-to-br from-orange-500 to-red-500"></div>
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-1 rounded">
                    TEATRO
                  </span>
                  <span className="text-xs text-gray-500">25 Mar 2025</span>
                </div>
                <h3 className="font-bold text-lg text-gray-900 mb-2">
                  Peça: O Auto da Compadecida
                </h3>
                <p className="text-sm text-gray-600 mb-3">
                  Belo Horizonte - MG
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-blue-600">
                    A partir de R$ 40
                  </span>
                  <Button className="text-sm">Ver Mais</Button>
                </div>
              </div>
            </Card>
          </div>
          <p className="text-center text-sm text-gray-500 mt-6">
            ⬆️ Assim ficarão os eventos quando forem publicados
          </p>
        </div>
      </div>
    </div>
  );
}

'use client';

import Button from '@/components/ui/Button';

const categoryColors: Record<string, { text: string; bg: string }> = {
  SHOW: { text: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-900/30' },
  TEATRO: { text: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-900/30' },
  ESPORTES: { text: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-900/30' },
  FESTAS: { text: 'text-pink-600 dark:text-pink-400', bg: 'bg-pink-50 dark:bg-pink-900/30' },
  CONFERENCIA: { text: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/30' },
  WORKSHOP: { text: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-50 dark:bg-teal-900/30' },
  OUTRO: { text: 'text-gray-600 dark:text-gray-400', bg: 'bg-gray-50 dark:bg-gray-800' },
};

const categoryLabels: Record<string, string> = {
  SHOW: 'Show',
  TEATRO: 'Teatro',
  ESPORTES: 'Esportes',
  FESTAS: 'Festas',
  CONFERENCIA: 'Conferência',
  WORKSHOP: 'Workshop',
  OUTRO: 'Outro',
};

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateLong(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export interface EventPreviewData {
  name: string;
  description: string;
  venue: string;
  city: string;
  state: string;
  category: string;
  event_date: string;
  image_url: string;
  ticket_types: { name: string; description: string; price: string; total_quantity: string }[];
}

const placeholderClass = 'animate-pulse text-gray-300 dark:text-gray-600';

export default function EventPreview({ data }: { data: EventPreviewData }) {
  const colors = categoryColors[data.category] || categoryColors.OUTRO;
  const validTickets = data.ticket_types.filter(tt => tt.name.trim() && tt.price);
  const prices = validTickets.map(tt => parseFloat(tt.price)).filter(p => !isNaN(p) && p >= 0);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const totalQty = validTickets.reduce((sum, tt) => sum + (parseInt(tt.total_quantity) || 0), 0);
  const hasMultipleTypes = validTickets.length > 1;

  return (
    <div className="space-y-8">
      {/* Card Preview */}
      <div>
        <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
          Como aparece na listagem
        </h3>
        <div className="max-w-sm">
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-md dark:shadow-gray-950/40 overflow-hidden">
            {data.image_url ? (
              <img src={data.image_url} alt={data.name || 'Evento'} className="h-48 w-full object-cover" />
            ) : (
              <div className="h-48 bg-gradient-to-br from-violet-500 to-pink-500" />
            )}
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-medium ${colors.text} ${colors.bg} px-2 py-1 rounded`}>
                  {categoryLabels[data.category] || data.category || 'Categoria'}
                </span>
                <span className={`text-xs ${data.event_date ? 'text-gray-500 dark:text-gray-400' : placeholderClass}`}>
                  {formatDate(data.event_date) || 'Data do evento'}
                </span>
              </div>
              <h3 className={`font-bold text-lg mb-1 line-clamp-1 ${data.name ? 'text-gray-900 dark:text-white' : placeholderClass}`}>
                {data.name || 'Nome do Evento'}
              </h3>
              <p className={`text-sm mb-3 ${data.city || data.state ? 'text-gray-600 dark:text-gray-400' : placeholderClass}`}>
                {data.city || 'Cidade'} - {data.state || 'UF'}
              </p>
              <div className="flex items-center justify-between">
                <div>
                  {hasMultipleTypes && (
                    <span className="text-xs text-gray-500 dark:text-gray-400 block">A partir de</span>
                  )}
                  <span className="text-lg font-bold text-violet-600 dark:text-violet-400">
                    {formatPrice(minPrice)}
                  </span>
                </div>
                <Button className="text-sm">Ver Mais</Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detail Preview */}
      <div>
        <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
          Como aparece na página do evento
        </h3>
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow-md dark:shadow-gray-950/40 overflow-hidden p-4 space-y-4">
          {/* Hero */}
          {data.image_url ? (
            <img src={data.image_url} alt={data.name || 'Evento'} className="w-full h-44 object-cover rounded-lg" />
          ) : (
            <div className="w-full h-44 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-lg" />
          )}

          {/* Category badge + title */}
          <div>
            <span className={`text-xs font-medium ${colors.text} ${colors.bg} px-2 py-1 rounded-full`}>
              {categoryLabels[data.category] || data.category || 'Categoria'}
            </span>
            <h2 className={`text-xl font-bold mt-2 ${data.name ? 'text-gray-900 dark:text-white' : placeholderClass}`}>
              {data.name || 'Nome do Evento'}
            </h2>
          </div>

          {/* Info rows */}
          <div className="space-y-2 text-sm">
            <p className={`flex items-center gap-2 ${data.venue || data.city ? 'text-gray-600 dark:text-gray-400' : placeholderClass}`}>
              <span>📍</span>
              {data.venue || 'Local'} — {data.city || 'Cidade'}, {data.state || 'UF'}
            </p>
            <p className={`flex items-center gap-2 ${data.event_date ? 'text-gray-600 dark:text-gray-400' : placeholderClass}`}>
              <span>📅</span>
              {formatDateLong(data.event_date) || 'Data e hora do evento'}
            </p>
            <p className={`flex items-center gap-2 ${totalQty > 0 ? 'text-gray-600 dark:text-gray-400' : placeholderClass}`}>
              <span>🎫</span>
              {totalQty > 0 ? `${totalQty} ingressos disponíveis` : 'Quantidade de ingressos'}
            </p>
          </div>

          {/* Description */}
          {data.description && (
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-1">Sobre o Evento</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-line line-clamp-6">
                {data.description}
              </p>
            </div>
          )}

          {/* Ticket types */}
          {validTickets.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-2">Tipos de Ingresso</h3>
              <div className="space-y-2">
                {validTickets.map((tt, i) => (
                  <div key={i} className="border border-violet-200 dark:border-violet-800 rounded-lg p-3 flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-sm text-gray-900 dark:text-white">{tt.name}</p>
                      {tt.description && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{tt.description}</p>
                      )}
                      {tt.total_quantity && (
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                          {tt.total_quantity} disponíveis
                        </p>
                      )}
                    </div>
                    <p className="text-sm font-bold text-violet-600 dark:text-violet-400">
                      {!isNaN(parseFloat(tt.price)) ? formatPrice(parseFloat(tt.price)) : 'R$ 0,00'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

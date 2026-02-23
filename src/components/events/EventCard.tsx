'use client';

import Link from 'next/link';
import Button from '@/components/ui/Button';
import type { Event } from '@/lib/api-client';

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

const gradients = [
  'from-violet-500 to-pink-500',
  'from-indigo-500 to-cyan-500',
  'from-amber-500 to-red-500',
  'from-green-500 to-teal-500',
  'from-indigo-500 to-violet-500',
  'from-rose-500 to-amber-500',
];

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function EventCard({ event, index = 0 }: { event: Event; index?: number }) {
  const colors = categoryColors[event.category] || categoryColors.OUTRO;
  const gradient = gradients[index % gradients.length];
  const soldOut = event.available_tickets <= 0;

  const hasMultipleTypes = event.ticket_types && event.ticket_types.length > 1;

  return (
    <Link href={`/events/${event.id}`}>
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow-md dark:shadow-gray-950/40 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
        {event.image_url ? (
          <img src={event.image_url} alt={event.name} className="h-48 w-full object-cover" />
        ) : (
          <div className={`h-48 bg-gradient-to-br ${gradient}`} />
        )}
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className={`text-xs font-medium ${colors.text} ${colors.bg} px-2 py-1 rounded`}>
              {categoryLabels[event.category] || event.category}
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(event.event_date)}</span>
          </div>
          <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-1 line-clamp-1">{event.name}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
            {event.city} - {event.state}
          </p>
          <div className="flex items-center justify-between">
            <div>
              {hasMultipleTypes && (
                <span className="text-xs text-gray-500 dark:text-gray-400 block">A partir de</span>
              )}
              <span className="text-lg font-bold text-violet-600 dark:text-violet-400">
                {formatPrice(event.price)}
              </span>
            </div>
            {soldOut ? (
              <span className="text-sm font-medium text-red-600 dark:text-red-400">Esgotado</span>
            ) : (
              <Button className="text-sm">Ver Mais</Button>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

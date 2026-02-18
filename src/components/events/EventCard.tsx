'use client';

import Link from 'next/link';
import Button from '@/components/ui/Button';
import type { Event } from '@/lib/api-client';

const categoryColors: Record<string, { text: string; bg: string }> = {
  SHOW: { text: 'text-blue-600', bg: 'bg-blue-50' },
  TEATRO: { text: 'text-purple-600', bg: 'bg-purple-50' },
  ESPORTES: { text: 'text-green-600', bg: 'bg-green-50' },
  FESTAS: { text: 'text-pink-600', bg: 'bg-pink-50' },
  CONFERENCIA: { text: 'text-orange-600', bg: 'bg-orange-50' },
  WORKSHOP: { text: 'text-teal-600', bg: 'bg-teal-50' },
  OUTRO: { text: 'text-gray-600', bg: 'bg-gray-50' },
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
  'from-purple-500 to-pink-500',
  'from-blue-500 to-cyan-500',
  'from-orange-500 to-red-500',
  'from-green-500 to-teal-500',
  'from-indigo-500 to-purple-500',
  'from-rose-500 to-orange-500',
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

  return (
    <Link href={`/events/${event.id}`}>
      <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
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
            <span className="text-xs text-gray-500">{formatDate(event.event_date)}</span>
          </div>
          <h3 className="font-bold text-lg text-gray-900 mb-1 line-clamp-1">{event.name}</h3>
          <p className="text-sm text-gray-600 mb-3">
            {event.city} - {event.state}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold text-blue-600">
              {formatPrice(event.price)}
            </span>
            {soldOut ? (
              <span className="text-sm font-medium text-red-600">Esgotado</span>
            ) : (
              <Button className="text-sm">Ver Mais</Button>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

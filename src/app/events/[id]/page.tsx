'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Event } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [event, setEvent] = useState<Event | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchEvent() {
      try {
        const data = await api.events.getById(params.id as string);
        setEvent(data.event);
      } catch {
        setError('Evento não encontrado.');
      } finally {
        setIsLoading(false);
      }
    }
    fetchEvent();
  }, [params.id]);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto animate-pulse space-y-6">
          <div className="h-64 bg-gray-200 rounded-lg" />
          <div className="h-8 bg-gray-200 rounded w-2/3" />
          <div className="h-4 bg-gray-200 rounded w-1/3" />
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">{error || 'Evento não encontrado'}</h1>
        <Link href="/events">
          <Button>Voltar para Eventos</Button>
        </Link>
      </div>
    );
  }

  const soldOut = event.available_tickets <= 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Back */}
          <Link href="/events" className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            ← Voltar para Eventos
          </Link>

          {/* Image */}
          {event.image_url ? (
            <img src={event.image_url} alt={event.name} className="w-full h-80 object-cover rounded-lg mb-6" />
          ) : (
            <div className="w-full h-80 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg mb-6" />
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Info */}
            <div className="md:col-span-2 space-y-6">
              <div>
                <span className="text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                  {event.category}
                </span>
                <h1 className="text-3xl font-bold text-gray-900 mt-3">{event.name}</h1>
              </div>

              <div className="space-y-3 text-gray-600">
                <p className="flex items-center gap-2">
                  <span>📍</span> {event.venue} — {event.city}, {event.state}
                </p>
                <p className="flex items-center gap-2">
                  <span>📅</span> {formatDate(event.event_date)}
                </p>
                <p className="flex items-center gap-2">
                  <span>🎫</span> {event.available_tickets} ingressos disponíveis de {event.total_tickets}
                </p>
              </div>

              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-3">Sobre o Evento</h2>
                <p className="text-gray-600 whitespace-pre-line">{event.description}</p>
              </div>
            </div>

            {/* Purchase sidebar */}
            <div>
              <Card className="sticky top-24">
                <div className="text-center">
                  <p className="text-sm text-gray-500 mb-1">A partir de</p>
                  <p className="text-3xl font-bold text-blue-600 mb-4">{formatPrice(event.price)}</p>

                  {soldOut ? (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                      Ingressos esgotados
                    </div>
                  ) : user ? (
                    <Button
                      className="w-full text-lg py-3"
                      onClick={() => router.push(`/events/${event.id}/checkout`)}
                    >
                      Comprar Ingresso
                    </Button>
                  ) : (
                    <div className="space-y-3">
                      <Link href="/login">
                        <Button className="w-full">Entrar para Comprar</Button>
                      </Link>
                      <p className="text-xs text-gray-500">
                        Você precisa estar logado para comprar ingressos
                      </p>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

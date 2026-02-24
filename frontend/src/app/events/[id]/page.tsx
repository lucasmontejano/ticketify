'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Event, type TicketType } from '@/lib/api-client';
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
  const [waitlistCount, setWaitlistCount] = useState(0);
  const [waitlistPosition, setWaitlistPosition] = useState<number>(-1);
  const [waitlistLoading, setWaitlistLoading] = useState(false);

  useEffect(() => {
    async function fetchEvent() {
      try {
        const data = await api.events.getById(params.id as string);
        setEvent(data.event);
        // Fetch waitlist count
        const wc = await api.waitlist.getCount(params.id as string);
        setWaitlistCount(wc.count);
      } catch {
        setError('Evento não encontrado.');
      } finally {
        setIsLoading(false);
      }
    }
    fetchEvent();
  }, [params.id]);

  useEffect(() => {
    if (!user || !event) return;
    api.waitlist.getPosition(event.id).then(r => setWaitlistPosition(r.position)).catch(() => {});
  }, [user, event]);

  const handleJoinWaitlist = async () => {
    if (!event) return;
    setWaitlistLoading(true);
    try {
      const res = await api.waitlist.join(event.id);
      setWaitlistPosition(res.position);
      setWaitlistCount(c => c + 1);
    } catch { /* ignore */ }
    setWaitlistLoading(false);
  };

  const handleLeaveWaitlist = async () => {
    if (!event) return;
    setWaitlistLoading(true);
    try {
      await api.waitlist.leave(event.id);
      setWaitlistPosition(-1);
      setWaitlistCount(c => Math.max(0, c - 1));
    } catch { /* ignore */ }
    setWaitlistLoading(false);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto animate-pulse space-y-6">
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-lg" />
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">{error || 'Evento não encontrado'}</h1>
        <Link href="/events">
          <Button>Voltar para Eventos</Button>
        </Link>
      </div>
    );
  }

  const soldOut = event.available_tickets <= 0;
  const ticketTypes = event.ticket_types?.filter(tt => tt.is_active) || [];
  const minPrice = ticketTypes.length > 0
    ? Math.min(...ticketTypes.map(tt => tt.price))
    : event.price;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <Link href="/events" className="text-violet-600 dark:text-violet-400 hover:underline text-sm mb-4 inline-block">
            ← Voltar para Eventos
          </Link>

          {event.image_url ? (
            <img src={event.image_url} alt={event.name} className="w-full h-80 object-cover rounded-lg mb-6" />
          ) : (
            <div className="w-full h-80 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-lg mb-6" />
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
              <div>
                <span className="text-sm font-medium text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/30 px-3 py-1 rounded-full">
                  {event.category}
                </span>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mt-3">{event.name}</h1>
              </div>

              <div className="space-y-3 text-gray-600 dark:text-gray-400">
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
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">Sobre o Evento</h2>
                <p className="text-gray-600 dark:text-gray-400 whitespace-pre-line">{event.description}</p>
              </div>

              {ticketTypes.length > 0 && (
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">Tipos de Ingresso</h2>
                  <div className="space-y-3">
                    {ticketTypes.map(tt => (
                      <TicketTypeCard key={tt.id} ticketType={tt} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <Card className="sticky top-24">
                <div className="text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">A partir de</p>
                  <p className="text-3xl font-bold text-violet-600 dark:text-violet-400 mb-4">{formatPrice(minPrice)}</p>

                  {soldOut ? (
                    <div className="space-y-4">
                      <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
                        Ingressos esgotados
                      </div>
                      {user ? (
                        waitlistPosition > 0 ? (
                          <div className="space-y-2">
                            <div className="bg-violet-50 dark:bg-violet-900/30 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-400 px-4 py-3 rounded-lg text-sm">
                              Você está na posição <strong>{waitlistPosition}</strong> da lista de espera
                            </div>
                            <button
                              onClick={handleLeaveWaitlist}
                              disabled={waitlistLoading}
                              className="text-sm text-gray-500 hover:text-red-500 underline"
                            >
                              Sair da Lista de Espera
                            </button>
                          </div>
                        ) : (
                          <Button
                            className="w-full"
                            onClick={handleJoinWaitlist}
                            disabled={waitlistLoading}
                          >
                            {waitlistLoading ? 'Aguarde...' : 'Entrar na Lista de Espera'}
                          </Button>
                        )
                      ) : (
                        <Link href="/login">
                          <Button className="w-full">Entrar para Lista de Espera</Button>
                        </Link>
                      )}
                      {waitlistCount > 0 && (
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {waitlistCount} pessoa{waitlistCount !== 1 ? 's' : ''} na lista de espera
                        </p>
                      )}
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
                      <p className="text-xs text-gray-500 dark:text-gray-400">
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

function TicketTypeCard({ ticketType }: { ticketType: TicketType }) {
  const soldOut = ticketType.available_quantity <= 0;
  return (
    <div className={`border rounded-lg p-4 ${soldOut ? 'opacity-60 border-gray-200 dark:border-gray-700' : 'border-violet-200 dark:border-violet-800'}`}>
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white">{ticketType.name}</h3>
          {ticketType.description && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{ticketType.description}</p>
          )}
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            {ticketType.available_quantity} disponíveis
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-violet-600 dark:text-violet-400">
            {formatPrice(ticketType.price)}
          </p>
          {soldOut && (
            <span className="text-xs text-red-600 dark:text-red-400 font-medium">Esgotado</span>
          )}
        </div>
      </div>
    </div>
  );
}

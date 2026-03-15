'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Ticket } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

function formatEventDate(dateStr?: string): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

type TicketFilter = 'ALL' | 'UPCOMING' | 'PAST' | 'USED';

function TicketCard({ ticket }: { ticket: Ticket }) {
  const eventDate = ticket.event?.event_date ? new Date(ticket.event.event_date) : null;
  const isPast = eventDate ? eventDate < new Date() : false;

  return (
    <Link href={`/tickets/${ticket.id}`}>
      <Card className="hover:shadow-lg transition-shadow cursor-pointer">
        <div className="flex gap-4">
          <div className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-bold text-gray-900 dark:text-white truncate">{ticket.event?.name || 'Evento'}</h3>
                {ticket.event?.event_date && (
                  <p className="text-sm text-violet-600 dark:text-violet-400 font-medium">{formatEventDate(ticket.event.event_date)}</p>
                )}
                {ticket.event?.venue && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                    {[ticket.event.venue, ticket.event.city, ticket.event.state].filter(Boolean).join(', ')}
                  </p>
                )}
              </div>
              <div className="flex-shrink-0 text-right">
                {ticket.is_used ? (
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400">Utilizado</span>
                ) : isPast ? (
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">Evento realizado</span>
                ) : (
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">Ativo</span>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between mt-2">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {ticket.ticket_type_name || 'Ingresso'} &middot; #{ticket.code.slice(0, 8)}
              </p>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export default function TicketsPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<TicketFilter>('ALL');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    async function fetchTickets() {
      try {
        const data = await api.tickets.listMine({ per_page: 100 });
        setTickets(data.tickets || []);
      } catch {
        setTickets([]);
      } finally {
        setIsLoading(false);
      }
    }
    fetchTickets();
  }, [user, authLoading, router]);

  const filteredTickets = useMemo(() => {
    const now = new Date();
    let result = tickets;

    switch (filter) {
      case 'UPCOMING':
        result = result.filter(t => {
          const eventDate = t.event?.event_date ? new Date(t.event.event_date) : null;
          return !t.is_used && eventDate && eventDate >= now;
        });
        break;
      case 'PAST':
        result = result.filter(t => {
          const eventDate = t.event?.event_date ? new Date(t.event.event_date) : null;
          return eventDate && eventDate < now;
        });
        break;
      case 'USED':
        result = result.filter(t => t.is_used);
        break;
    }

    if (search.trim()) {
      const term = search.trim().toLowerCase();
      result = result.filter(t =>
        (t.event?.name && t.event.name.toLowerCase().includes(term)) ||
        (t.event?.venue && t.event.venue.toLowerCase().includes(term)) ||
        t.code.toLowerCase().includes(term)
      );
    }

    return result;
  }, [tickets, filter, search]);

  const filters: { key: TicketFilter; label: string }[] = [
    { key: 'ALL', label: 'Todos' },
    { key: 'UPCOMING', label: 'Próximos' },
    { key: 'PAST', label: 'Anteriores' },
    { key: 'USED', label: 'Utilizados' },
  ];

  if (authLoading || isLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
          {[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Meus Ingressos</h1>
              <p className="text-gray-600 dark:text-gray-400 text-lg">Seus ingressos confirmados</p>
            </div>
            <Link href="/compras">
              <Button variant="secondary" className="text-sm">
                Minhas Compras
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          {tickets.length === 0 ? (
            <Card className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Nenhum ingresso encontrado</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">Você ainda não possui ingressos confirmados.</p>
              <div className="flex gap-3 justify-center">
                <Link href="/events">
                  <Button>Explorar Eventos</Button>
                </Link>
                <Link href="/compras">
                  <Button variant="secondary">Ver Compras</Button>
                </Link>
              </div>
            </Card>
          ) : (
            <>
              <div className="mb-6 space-y-4">
                <div className="relative">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input type="text" placeholder="Buscar por nome do evento ou local..." value={search} onChange={e => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent" />
                </div>
                <div className="flex gap-2 flex-wrap">
                  {filters.map(f => (
                    <button key={f.key} onClick={() => setFilter(f.key)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                        filter === f.key
                          ? 'bg-violet-600 text-white'
                          : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}>
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredTickets.length === 0 ? (
                <Card className="text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400">Nenhum ingresso encontrado com os filtros selecionados.</p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {filteredTickets.map(ticket => (
                    <TicketCard key={ticket.id} ticket={ticket} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, type Event } from '@/lib/api-client';
import Card from '@/components/ui/Card';

interface Revenue {
  total_revenue: number;
  total_tickets: number;
  total_events: number;
}

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function DashboardPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [revenue, setRevenue] = useState<Revenue | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [eventsRes, revenueRes] = await Promise.all([
          api.events.listMine(),
          api.dashboard.getRevenue(),
        ]);
        setEvents(eventsRes.events || []);
        setRevenue(revenueRes.revenue);
      } catch {
        // Silently fail
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Eventos</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{revenue?.total_events || 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Ingressos Vendidos</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{revenue?.total_tickets || 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Receita Total</p>
          <p className="text-3xl font-bold text-green-600 dark:text-green-400">{formatPrice(revenue?.total_revenue || 0)}</p>
        </Card>
      </div>

      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Meus Eventos</h2>
        {events.length === 0 ? (
          <Card className="text-center py-8">
            <p className="text-gray-600 dark:text-gray-400 mb-4">Você ainda não criou nenhum evento.</p>
            <Link href="/events/create" className="text-violet-600 dark:text-violet-400 hover:underline font-medium">
              Criar Primeiro Evento
            </Link>
          </Card>
        ) : (
          <div className="space-y-3">
            {events.map(event => (
              <Link key={event.id} href={`/dashboard/events/${event.id}`}>
                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-gray-900 dark:text-white truncate">{event.name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {event.city}, {event.state} — {new Date(event.event_date).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 sm:text-right sm:flex-col sm:items-end sm:gap-1">
                      <p className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {event.total_tickets - event.available_tickets}/{event.total_tickets} vendidos
                      </p>
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${
                        event.is_active
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                      }`}>
                        {event.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

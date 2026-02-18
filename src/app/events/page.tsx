'use client';

import { useEffect, useState, useCallback } from 'react';
import { api, type Event } from '@/lib/api-client';
import EventCard from '@/components/events/EventCard';
import EventFilters from '@/components/events/EventFilters';

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchEvents = useCallback(async (params: { page: number; category: string; city?: string; search?: string }) => {
    setIsLoading(true);
    try {
      const data = await api.events.list(params);
      setEvents(data.events || []);
      setTotal(data.total);
    } catch {
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents({ page, category });
  }, [page, category, fetchEvents]);

  const handleFilterChange = (filters: { category: string; city: string; search: string }) => {
    setCategory(filters.category);
    setPage(1);
    fetchEvents({ page: 1, ...filters });
  };

  const totalPages = Math.ceil(total / 12);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Eventos Disponíveis</h1>
          <p className="text-gray-600 text-lg">Descubra eventos incríveis acontecendo perto de você</p>
        </div>
      </div>

      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <EventFilters onFilterChange={handleFilterChange} currentCategory={category} />
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow-md overflow-hidden animate-pulse">
                <div className="h-48 bg-gray-200" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-1/3" />
                  <div className="h-5 bg-gray-200 rounded w-2/3" />
                  <div className="h-4 bg-gray-200 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="max-w-2xl mx-auto text-center py-16">
            <div className="text-6xl mb-6">🎭</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Nenhum evento encontrado</h2>
            <p className="text-gray-600 mb-6">
              {category ? 'Tente mudar os filtros de busca.' : 'Em breve novos eventos serão publicados!'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {events.map((event, i) => (
                <EventCard key={event.id} event={event} index={i} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 bg-white border rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50"
                >
                  Anterior
                </button>
                <span className="px-4 py-2 text-sm text-gray-600">
                  Página {page} de {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 bg-white border rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50"
                >
                  Próxima
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

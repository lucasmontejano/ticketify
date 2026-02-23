'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Order } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import Card from '@/components/ui/Card';

const statusLabels: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Aguardando Pagamento', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' },
  PROCESSING: { label: 'Processando', color: 'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400' },
  CONFIRMED: { label: 'Confirmado', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  REJECTED: { label: 'Rejeitado', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
  CANCELLED: { label: 'Cancelado', color: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400' },
  REFUNDED: { label: 'Reembolsado', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400' },
  CHARGEBACK: { label: 'Chargeback', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
};

type StatusFilter = 'ALL' | 'CONFIRMED' | 'PENDING' | 'CANCELLED';

const statusFilters: { key: StatusFilter; label: string; statuses: string[] }[] = [
  { key: 'ALL', label: 'Todos', statuses: [] },
  { key: 'CONFIRMED', label: 'Confirmados', statuses: ['CONFIRMED'] },
  { key: 'PENDING', label: 'Pendentes', statuses: ['PENDING', 'PROCESSING'] },
  { key: 'CANCELLED', label: 'Cancelados', statuses: ['CANCELLED', 'REJECTED', 'REFUNDED', 'CHARGEBACK'] },
];

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatEventDate(dateStr?: string): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function getSecondaryStatus(order: Order): { label: string; color: string } | null {
  const eventPassed = order.event_date ? new Date(order.event_date) < new Date() : false;

  if (order.status === 'CONFIRMED' && eventPassed) {
    return { label: 'Evento realizado', color: 'text-gray-500 dark:text-gray-400' };
  }
  if (order.status === 'CONFIRMED' && !eventPassed) {
    return { label: 'Aguardando evento', color: 'text-green-600 dark:text-green-400' };
  }
  if (order.status === 'CANCELLED') {
    return { label: 'Pedido cancelado', color: 'text-gray-500 dark:text-gray-400' };
  }
  if (order.status === 'REJECTED') {
    return { label: 'Pagamento rejeitado', color: 'text-red-500 dark:text-red-400' };
  }
  if (order.status === 'REFUNDED') {
    return { label: 'Valor reembolsado', color: 'text-purple-500 dark:text-purple-400' };
  }
  if (order.status === 'CHARGEBACK') {
    return { label: 'Ingressos invalidados', color: 'text-red-500 dark:text-red-400' };
  }
  if (order.status === 'PENDING' && eventPassed) {
    return { label: 'Evento já ocorreu', color: 'text-amber-500 dark:text-amber-400' };
  }
  return null;
}

export default function OrdersPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    async function fetchOrders() {
      try {
        const data = await api.orders.listMine();
        setOrders(data.orders || []);
      } catch {
        setOrders([]);
      } finally {
        setIsLoading(false);
      }
    }
    fetchOrders();
  }, [user, authLoading, router]);

  const filteredOrders = useMemo(() => {
    let result = orders;

    // Filter by status
    const activeFilter = statusFilters.find(f => f.key === statusFilter);
    if (activeFilter && activeFilter.statuses.length > 0) {
      result = result.filter(o => activeFilter.statuses.includes(o.status));
    }

    // Filter by search text
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      result = result.filter(o =>
        (o.event_name && o.event_name.toLowerCase().includes(term)) ||
        (o.event_venue && o.event_venue.toLowerCase().includes(term)) ||
        o.id.toLowerCase().includes(term)
      );
    }

    return result;
  }, [orders, statusFilter, search]);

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
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Meus Ingressos</h1>
          <p className="text-gray-600 dark:text-gray-400 text-lg">Acompanhe seus pedidos e ingressos</p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          {orders.length === 0 ? (
            <Card className="text-center py-12">
              <div className="text-5xl mb-4">🎫</div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Nenhum pedido encontrado</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">Você ainda não comprou nenhum ingresso.</p>
              <Link href="/events">
                <button className="px-6 py-2 bg-violet-600 text-white rounded-lg font-medium hover:bg-violet-700">
                  Ver Eventos
                </button>
              </Link>
            </Card>
          ) : (
            <>
              {/* Search and filters */}
              <div className="mb-6 space-y-4">
                <div className="relative">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Buscar por nome do evento ou local..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                  />
                </div>
                <div className="flex gap-2 flex-wrap">
                  {statusFilters.map(filter => (
                    <button
                      key={filter.key}
                      onClick={() => setStatusFilter(filter.key)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                        statusFilter === filter.key
                          ? 'bg-violet-600 text-white'
                          : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <Card className="text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400">Nenhum pedido encontrado com os filtros selecionados.</p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map(order => {
                    const status = statusLabels[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400' };
                    const secondary = getSecondaryStatus(order);
                    const location = [order.event_venue, order.event_city, order.event_state].filter(Boolean).join(', ');
                    return (
                      <Link key={order.id} href={`/orders/${order.id}`}>
                        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                          <div className="flex gap-4">
                            {/* Event image or placeholder */}
                            <div className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden">
                              {order.event_image_url ? (
                                <img
                                  src={order.event_image_url}
                                  alt={order.event_name || 'Evento'}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                                  <span className="text-2xl">🎫</span>
                                </div>
                              )}
                            </div>

                            {/* Order info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h3 className="font-bold text-gray-900 dark:text-white truncate">
                                    {order.event_name || 'Evento'}
                                  </h3>
                                  {order.event_date && (
                                    <p className="text-sm text-violet-600 dark:text-violet-400 font-medium">
                                      {formatEventDate(order.event_date)}
                                    </p>
                                  )}
                                  {location && (
                                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                                      {location}
                                    </p>
                                  )}
                                </div>
                                <div className="flex-shrink-0 text-right">
                                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>
                                    {status.label}
                                  </span>
                                  {secondary && (
                                    <p className={`text-xs mt-1 ${secondary.color}`}>
                                      {secondary.label}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center justify-between mt-2">
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                  {order.quantity}x {order.ticket_type_name || 'Ingresso'} &middot; Pedido #{order.id.slice(0, 8)}
                                </p>
                                <p className="text-lg font-bold text-gray-900 dark:text-white">
                                  {formatPrice(order.amount)}
                                </p>
                              </div>
                            </div>
                          </div>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

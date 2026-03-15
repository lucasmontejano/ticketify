'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Order, APIError } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { useCart, type CartBundle } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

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

function OrderCard({ order }: { order: Order }) {
  const status = statusLabels[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400' };
  const location = [order.event_venue, order.event_city, order.event_state].filter(Boolean).join(', ');

  return (
    <Link href={`/orders/${order.id}`}>
      <Card className="hover:shadow-lg transition-shadow cursor-pointer">
        <div className="flex gap-4">
          <div className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden">
            {order.event_image_url ? (
              <img src={order.event_image_url} alt={order.event_name || 'Evento'} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                </svg>
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-bold text-gray-900 dark:text-white truncate">{order.event_name || 'Evento'}</h3>
                {order.event_date && (
                  <p className="text-sm text-violet-600 dark:text-violet-400 font-medium">{formatEventDate(order.event_date)}</p>
                )}
                {location && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{location}</p>
                )}
              </div>
              <div className="flex-shrink-0 text-right">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>{status.label}</span>
              </div>
            </div>
            <div className="flex items-center justify-between mt-2">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {order.quantity}x {order.ticket_type_name || 'Ingresso'} &middot; Pedido #{order.id.slice(0, 8)}
              </p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{formatPrice(order.amount)}</p>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function BundleCard({ bundle, orders }: { bundle: CartBundle; orders: Order[] }) {
  const { removeBundle } = useCart();
  const { showToast } = useToast();
  const [payingAll, setPayingAll] = useState(false);

  const bundleOrders = orders.filter(o => bundle.orderIds.includes(o.id));
  const unpaidOrders = bundleOrders.filter(o => o.status === 'PENDING' || o.status === 'PROCESSING');
  const processingOrders = bundleOrders.filter(o => o.status === 'PROCESSING');
  const pendingOrders = bundleOrders.filter(o => o.status === 'PENDING');
  const allSettled = bundleOrders.length > 0 && unpaidOrders.length === 0;
  const paymentInitiated = processingOrders.length > 0 && pendingOrders.length === 0;

  useEffect(() => {
    if (allSettled && bundleOrders.length > 0) {
      removeBundle(bundle.id);
    }
  }, [allSettled, bundleOrders.length, bundle.id, removeBundle]);

  if (bundleOrders.length === 0 || allSettled) return null;

  const bundleTotal = unpaidOrders.reduce((s, o) => s + o.amount, 0);

  const handlePayAll = async () => {
    if (paymentInitiated) {
      showToast('Pagamento já foi iniciado. Aguarde a confirmação automática (pode levar até 30 segundos).', 'error');
      return;
    }
    setPayingAll(true);
    try {
      const orderIds = pendingOrders.map(o => o.id);
      const pref = await api.payments.createBundlePreference(orderIds);
      const width = 800;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      window.open(pref.init_point, 'mercadopago_bundle', `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`);
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao abrir pagamento', 'error');
    } finally {
      setPayingAll(false);
    }
  };

  const createdDate = new Date(bundle.createdAt).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });

  return (
    <div className="bg-gradient-to-r from-violet-50 to-indigo-50 dark:from-violet-900/20 dark:to-indigo-900/20 border border-violet-200 dark:border-violet-800/40 rounded-2xl overflow-hidden">
      <div className="px-5 py-3.5 border-b border-violet-200/60 dark:border-violet-800/30 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-violet-200 dark:bg-violet-800/50 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-violet-900 dark:text-violet-200">Compra do Carrinho</p>
          <p className="text-xs text-violet-600 dark:text-violet-400">{createdDate} &middot; {bundleOrders.length} pedido{bundleOrders.length > 1 ? 's' : ''}</p>
        </div>
        <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
          {pendingOrders.length} pendente{pendingOrders.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="divide-y divide-violet-100 dark:divide-violet-800/20">
        {bundle.items.map((item, i) => {
          const matchingOrder = bundleOrders[i];
          const orderStatus = matchingOrder ? statusLabels[matchingOrder.status] : null;
          return (
            <div key={i} className="px-5 py-3 flex items-center gap-3">
              <div className="w-7 h-7 rounded-md bg-white dark:bg-gray-800 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{item.eventTitle}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {item.quantity}x {item.ticketTypeName}
                </p>
                {item.ticketTypeDescription && (
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{item.ticketTypeDescription}</p>
                )}
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{formatPrice(item.price * item.quantity)}</p>
                {orderStatus && matchingOrder && (
                  <Link href={`/orders/${matchingOrder.id}`} className="hover:underline">
                    <span className={`text-xs ${orderStatus.color} px-1.5 py-0.5 rounded-full`}>{orderStatus.label}</span>
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {unpaidOrders.length > 0 && (
        <div className="px-5 py-4 border-t border-violet-200/60 dark:border-violet-800/30">
          {paymentInitiated && (
            <div className="mb-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 rounded-lg px-3 py-2 flex items-start gap-2">
              <svg className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                Pagamento já foi iniciado. A confirmação é automática e pode levar até 30 segundos. Atualize a página para verificar.
              </p>
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Total pendente: {formatPrice(bundleTotal)}</p>
            </div>
            {!paymentInitiated && (
              <Button onClick={handlePayAll} disabled={payingAll} className="text-sm px-5 py-2">
                {payingAll ? 'Abrindo...' : pendingOrders.length > 1 ? 'Pagar Tudo' : 'Pagar com Mercado Pago'}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ComprasPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { getBundles } = useCart();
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

  const bundles = useMemo(() => {
    if (typeof window === 'undefined') return [];
    return getBundles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getBundles, orders]);

  const bundledOrderIds = useMemo(() => {
    const ids = new Set<string>();
    bundles.forEach(b => {
      const hasPending = b.orderIds.some(id => {
        const order = orders.find(o => o.id === id);
        return order && (order.status === 'PENDING' || order.status === 'PROCESSING');
      });
      if (hasPending) {
        b.orderIds.forEach(id => ids.add(id));
      }
    });
    return ids;
  }, [bundles, orders]);

  const filteredOrders = useMemo(() => {
    let result = orders;

    const activeFilter = statusFilters.find(f => f.key === statusFilter);
    if (activeFilter && activeFilter.statuses.length > 0) {
      result = result.filter(o => activeFilter.statuses.includes(o.status));
    }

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

  const standAloneOrders = filteredOrders.filter(o => !bundledOrderIds.has(o.id));
  const activeBundles = bundles.filter(b =>
    b.orderIds.some(id => {
      const order = orders.find(o => o.id === id);
      return order && (order.status === 'PENDING' || order.status === 'PROCESSING');
    })
  );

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
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Minhas Compras</h1>
              <p className="text-gray-600 dark:text-gray-400 text-lg">Acompanhe seus pedidos e pagamentos</p>
            </div>
            <Link href="/orders">
              <Button variant="secondary" className="text-sm">
                Meus Ingressos
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          {orders.length === 0 ? (
            <Card className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Nenhuma compra encontrada</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">Você ainda não realizou nenhuma compra.</p>
              <Link href="/events">
                <Button>Explorar Eventos</Button>
              </Link>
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
                  {statusFilters.map(filter => (
                    <button key={filter.key} onClick={() => setStatusFilter(filter.key)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                        statusFilter === filter.key
                          ? 'bg-violet-600 text-white'
                          : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}>
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>

              {activeBundles.length > 0 && statusFilter !== 'CONFIRMED' && statusFilter !== 'CANCELLED' && (
                <div className="space-y-4 mb-6">
                  {activeBundles.map(bundle => (
                    <BundleCard key={bundle.id} bundle={bundle} orders={orders} />
                  ))}
                </div>
              )}

              {filteredOrders.length === 0 && activeBundles.length === 0 ? (
                <Card className="text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400">Nenhuma compra encontrada com os filtros selecionados.</p>
                </Card>
              ) : standAloneOrders.length > 0 ? (
                <div className="space-y-4">
                  {standAloneOrders.map(order => (
                    <OrderCard key={order.id} order={order} />
                  ))}
                </div>
              ) : filteredOrders.length > 0 && standAloneOrders.length === 0 && activeBundles.length === 0 ? (
                <Card className="text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400">Nenhuma compra encontrada com os filtros selecionados.</p>
                </Card>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

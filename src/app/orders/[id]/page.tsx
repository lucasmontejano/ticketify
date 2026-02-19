'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Order, type Ticket, APIError } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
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

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/login'); return; }

    async function fetchOrder() {
      try {
        const data = await api.orders.getById(params.id as string);
        setOrder(data.order);
        if (data.order.status === 'CONFIRMED') {
          const ticketData = await api.tickets.listMine();
          setTickets((ticketData.tickets || []).filter(t => t.order_id === data.order.id));
        }
      } catch {
        setError('Pedido não encontrado.');
      } finally {
        setIsLoading(false);
      }
    }
    fetchOrder();
  }, [params.id, user, authLoading, router]);

  const handleCancel = async () => {
    if (!order) return;
    setIsCancelling(true);
    try {
      await api.orders.cancel(order.id);
      setOrder({ ...order, status: 'CANCELLED' });
    } catch (err) {
      setError(err instanceof APIError ? err.message : 'Erro ao cancelar pedido.');
    } finally {
      setIsCancelling(false);
    }
  };

  const handlePayment = async () => {
    if (!order) return;
    try {
      const data = await api.payments.createPreference(order.id);
      window.location.href = data.init_point;
    } catch (err) {
      setError(err instanceof APIError ? err.message : 'Erro ao processar pagamento.');
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
          <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <p className="text-gray-600 dark:text-gray-400">{error || 'Pedido não encontrado'}</p>
        <Link href="/orders"><Button className="mt-4">Voltar</Button></Link>
      </div>
    );
  }

  const status = statusLabels[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400' };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Link href="/orders" className="text-violet-600 dark:text-violet-400 hover:underline text-sm mb-4 inline-block">
            ← Voltar para Meus Ingressos
          </Link>

          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Detalhes do Pedido</h1>

          <Card className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">Pedido #{order.id.slice(0, 8)}</p>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>
                {status.label}
              </span>
            </div>

            <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-4">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Quantidade</span>
                <span className="font-medium text-gray-900 dark:text-white">{order.quantity}x</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Total</span>
                <span className="text-xl font-bold text-gray-900 dark:text-white">{formatPrice(order.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Data do Pedido</span>
                <span className="text-gray-900 dark:text-gray-200">
                  {new Date(order.created_at).toLocaleDateString('pt-BR', {
                    day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          </Card>

          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded mb-6">{error}</div>
          )}

          {order.status === 'PENDING' && (
            <div className="space-y-3 mb-6">
              <Button className="w-full py-3 text-lg" onClick={handlePayment}>
                Pagar com Mercado Pago
              </Button>
              <Button
                variant="danger"
                className="w-full"
                onClick={handleCancel}
                disabled={isCancelling}
              >
                {isCancelling ? 'Cancelando...' : 'Cancelar Pedido'}
              </Button>
            </div>
          )}

          {order.status === 'CONFIRMED' && tickets.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Seus Ingressos</h2>
              <div className="space-y-3">
                {tickets.map(ticket => {
                  const isExpired = !ticket.is_used && ticket.event?.event_date
                    ? new Date(ticket.event.event_date) < new Date()
                    : false;
                  const badge = ticket.is_used
                    ? { label: 'Utilizado', sublabel: 'Utilizado', color: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' }
                    : isExpired
                      ? { label: 'Expirado', sublabel: 'Expirado', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' }
                      : { label: 'Ativo', sublabel: 'Válido', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' };
                  return (
                    <Link key={ticket.id} href={`/tickets/${ticket.id}`}>
                      <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">Ingresso #{ticket.code.slice(0, 8)}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              {badge.sublabel}
                            </p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${badge.color}`}>
                            {badge.label}
                          </span>
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

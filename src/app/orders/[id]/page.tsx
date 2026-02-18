'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Order, type Ticket, APIError } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

const statusLabels: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800' },
  PROCESSING: { label: 'Processando', color: 'bg-blue-100 text-blue-800' },
  APPROVED: { label: 'Aprovado', color: 'bg-green-100 text-green-800' },
  REJECTED: { label: 'Rejeitado', color: 'bg-red-100 text-red-800' },
  CANCELLED: { label: 'Cancelado', color: 'bg-gray-100 text-gray-800' },
  REFUNDED: { label: 'Reembolsado', color: 'bg-purple-100 text-purple-800' },
  CHARGEBACK: { label: 'Chargeback', color: 'bg-red-100 text-red-800' },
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
        if (data.order.status === 'APPROVED') {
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
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-48 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <p className="text-gray-600">{error || 'Pedido não encontrado'}</p>
        <Link href="/orders"><Button className="mt-4">Voltar</Button></Link>
      </div>
    );
  }

  const status = statusLabels[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-800' };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Link href="/orders" className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            ← Voltar para Meus Ingressos
          </Link>

          <h1 className="text-3xl font-bold text-gray-900 mb-6">Detalhes do Pedido</h1>

          <Card className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-gray-500">Pedido #{order.id.slice(0, 8)}</p>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>
                {status.label}
              </span>
            </div>

            <div className="space-y-3 border-t pt-4">
              <div className="flex justify-between">
                <span className="text-gray-600">Quantidade</span>
                <span className="font-medium text-gray-900">{order.quantity}x</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total</span>
                <span className="text-xl font-bold text-gray-900">{formatPrice(order.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Data do Pedido</span>
                <span className="text-gray-900">
                  {new Date(order.created_at).toLocaleDateString('pt-BR', {
                    day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          </Card>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">{error}</div>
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

          {order.status === 'APPROVED' && tickets.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">Seus Ingressos</h2>
              <div className="space-y-3">
                {tickets.map(ticket => (
                  <Link key={ticket.id} href={`/tickets/${ticket.id}`}>
                    <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900">Ingresso #{ticket.code.slice(0, 8)}</p>
                          <p className="text-sm text-gray-500">
                            {ticket.is_used ? 'Utilizado' : 'Válido'}
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          ticket.is_used ? 'bg-gray-100 text-gray-600' : 'bg-green-100 text-green-800'
                        }`}>
                          {ticket.is_used ? 'Usado' : 'Ativo'}
                        </span>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

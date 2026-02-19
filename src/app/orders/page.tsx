'use client';

import { useEffect, useState } from 'react';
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

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function OrdersPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
            <div className="space-y-4">
              {orders.map(order => {
                const status = statusLabels[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400' };
                return (
                  <Link key={order.id} href={`/orders/${order.id}`}>
                    <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">Pedido #{order.id.slice(0, 8)}</p>
                          <p className="font-bold text-gray-900 dark:text-white">
                            {order.quantity}x Ingresso
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {new Date(order.created_at).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>
                            {status.label}
                          </span>
                          <p className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                            {formatPrice(order.amount)}
                          </p>
                        </div>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

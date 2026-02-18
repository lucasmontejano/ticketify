'use client';

import { useEffect, useState } from 'react';
import { api, type AdminOrder } from '@/lib/api-client';
import Card from '@/components/ui/Card';

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  PROCESSING: 'bg-blue-100 text-blue-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  CANCELLED: 'bg-gray-100 text-gray-600',
  REFUNDED: 'bg-purple-100 text-purple-800',
  CHARGEBACK: 'bg-red-200 text-red-900',
};

const statusLabels: Record<string, string> = {
  PENDING: 'Pendente',
  PROCESSING: 'Processando',
  APPROVED: 'Aprovado',
  REJECTED: 'Rejeitado',
  CANCELLED: 'Cancelado',
  REFUNDED: 'Reembolsado',
  CHARGEBACK: 'Chargeback',
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api.admin.listOrders()
      .then(res => setOrders(res.orders || []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 rounded w-1/4 animate-pulse" />
        {[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-200 rounded-lg animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Pedidos</h1>

      {orders.length === 0 ? (
        <Card className="text-center py-8">
          <p className="text-gray-500">Nenhum pedido encontrado.</p>
        </Card>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left p-3 font-medium text-gray-600">ID</th>
                <th className="text-left p-3 font-medium text-gray-600">Qtd</th>
                <th className="text-left p-3 font-medium text-gray-600">Valor</th>
                <th className="text-left p-3 font-medium text-gray-600">Status</th>
                <th className="text-left p-3 font-medium text-gray-600">Fraud Score</th>
                <th className="text-left p-3 font-medium text-gray-600">Data</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr key={order.id} className={`border-b last:border-0 hover:bg-gray-50 ${order.is_high_risk ? 'bg-red-50' : ''}`}>
                  <td className="p-3 font-mono text-xs text-gray-600">{order.id.slice(0, 8)}...</td>
                  <td className="p-3 text-gray-900">{order.quantity}</td>
                  <td className="p-3 text-gray-900">{formatPrice(order.amount)}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[order.status] || 'bg-gray-100 text-gray-600'}`}>
                      {statusLabels[order.status] || order.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`font-mono ${
                      order.fraud_score >= 70 ? 'text-red-600 font-bold' :
                      order.fraud_score >= 40 ? 'text-yellow-600' : 'text-green-600'
                    }`}>
                      {order.fraud_score.toFixed(0)}
                    </span>
                    {order.is_high_risk && (
                      <span className="ml-1 text-xs text-red-600">ALTO RISCO</span>
                    )}
                  </td>
                  <td className="p-3 text-gray-500 whitespace-nowrap">
                    {new Date(order.created_at).toLocaleString('pt-BR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

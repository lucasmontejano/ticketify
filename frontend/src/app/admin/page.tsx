'use client';

import { useEffect, useState } from 'react';
import { api, type AdminStats } from '@/lib/api-client';
import Card from '@/components/ui/Card';

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api.admin.getStats()
      .then(res => setStats(res.stats))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />)}
        </div>
      </div>
    );
  }

  const statCards = [
    { label: 'Usuários', value: stats?.total_users || 0, color: 'text-gray-900 dark:text-white' },
    { label: 'Eventos Ativos', value: stats?.total_events || 0, color: 'text-gray-900 dark:text-white' },
    { label: 'Pedidos', value: stats?.total_orders || 0, color: 'text-gray-900 dark:text-white' },
    { label: 'Ingressos', value: stats?.total_tickets || 0, color: 'text-gray-900 dark:text-white' },
    { label: 'Receita Total', value: formatPrice(stats?.total_revenue || 0), color: 'text-green-600 dark:text-green-400' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Painel Administrativo</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map(card => (
          <Card key={card.label}>
            <p className="text-sm text-gray-500 dark:text-gray-400">{card.label}</p>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

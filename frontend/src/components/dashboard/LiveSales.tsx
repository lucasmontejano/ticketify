'use client';

import { useEffect, useState, useRef } from 'react';
import Card from '@/components/ui/Card';

interface SaleEvent {
  event_id: string;
  order_id: string;
  quantity: number;
  amount: number;
  ticket_type: string;
  timestamp: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function LiveSales({ eventId }: { eventId: string }) {
  const [sales, setSales] = useState<SaleEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    // EventSource doesn't support custom headers, so we use a query param
    const url = `${API_URL}/v1/dashboard/events/${eventId}/live?token=${encodeURIComponent(token)}`;
    const es = new EventSource(url);
    eventSourceRef.current = es;

    es.addEventListener('ping', () => {
      setConnected(true);
    });

    es.addEventListener('sale', (e) => {
      const sale: SaleEvent = JSON.parse(e.data);
      setSales(prev => [sale, ...prev].slice(0, 50)); // Keep last 50
    });

    es.onerror = () => {
      setConnected(false);
    };

    return () => {
      es.close();
    };
  }, [eventId]);

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Vendas em Tempo Real</h3>
        <span className={`flex items-center gap-1.5 text-xs font-medium ${
          connected ? 'text-green-600 dark:text-green-400' : 'text-gray-400 dark:text-gray-500'
        }`}>
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
          {connected ? 'Ao vivo' : 'Conectando...'}
        </span>
      </div>

      {sales.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-6">
          Aguardando novas vendas...
        </p>
      ) : (
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {sales.map((sale, i) => (
            <div
              key={`${sale.order_id}-${i}`}
              className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50 text-sm"
            >
              <div>
                <span className="font-medium text-gray-900 dark:text-white">
                  {sale.quantity}x {sale.ticket_type || 'Ingresso'}
                </span>
                <span className="text-gray-400 dark:text-gray-500 ml-2 text-xs">
                  {new Date(sale.timestamp).toLocaleTimeString('pt-BR')}
                </span>
              </div>
              <span className="font-semibold text-green-600 dark:text-green-400">
                +{formatPrice(sale.amount)}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

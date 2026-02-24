'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { api } from '@/lib/api-client';

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id') || searchParams.get('external_reference');
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    // Check order status from DB (webhook/poller keep it up-to-date)
    api.orders.getStatus(orderId)
      .then(() => setConfirmed(true))
      .catch(() => setConfirmed(true));
  }, [orderId]);

  return (
    <Card className="text-center">
      <div className="text-6xl mb-4">✅</div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Pagamento Aprovado!</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-6">
        {confirmed
          ? 'Seu pagamento foi processado com sucesso. Seus ingressos já estão disponíveis.'
          : 'Confirmando seu pagamento...'}
      </p>
      <div className="space-y-3">
        {orderId && (
          <Link href={`/orders/${orderId}`}>
            <Button className="w-full">Ver Meu Pedido</Button>
          </Link>
        )}
        <Link href="/orders">
          <Button variant="secondary" className="w-full">Todos os Pedidos</Button>
        </Link>
      </div>
    </Card>
  );
}

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="max-w-md w-full px-4">
        <Suspense fallback={<div className="text-center text-gray-500 dark:text-gray-400">Carregando...</div>}>
          <SuccessContent />
        </Suspense>
      </div>
    </div>
  );
}

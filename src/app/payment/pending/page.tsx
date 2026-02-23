'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

function PendingContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id');

  return (
    <Card className="text-center">
      <div className="text-6xl mb-4">⏳</div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Pagamento Pendente</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-6">
        Seu pagamento está sendo processado. Para Pix ou boleto, siga as instruções
        enviadas por email. Você receberá uma confirmação quando o pagamento for aprovado.
      </p>
      <div className="space-y-3">
        {orderId && (
          <Link href={`/orders/${orderId}`}>
            <Button className="w-full">Acompanhar Pedido</Button>
          </Link>
        )}
        <Link href="/orders">
          <Button variant="secondary" className="w-full">Todos os Pedidos</Button>
        </Link>
      </div>
    </Card>
  );
}

export default function PaymentPendingPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="max-w-md w-full px-4">
        <Suspense fallback={<div className="text-center text-gray-500 dark:text-gray-400">Carregando...</div>}>
          <PendingContent />
        </Suspense>
      </div>
    </div>
  );
}

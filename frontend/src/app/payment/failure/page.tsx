'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

function FailureContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id');

  return (
    <Card className="text-center">
      <div className="text-6xl mb-4">❌</div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Pagamento Não Aprovado</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-6">
        Houve um problema com seu pagamento. Tente novamente ou use outro método de pagamento.
      </p>
      <div className="space-y-3">
        {orderId && (
          <Link href={`/orders/${orderId}`}>
            <Button className="w-full">Tentar Novamente</Button>
          </Link>
        )}
        <Link href="/events">
          <Button variant="secondary" className="w-full">Ver Eventos</Button>
        </Link>
      </div>
    </Card>
  );
}

export default function PaymentFailurePage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="max-w-md w-full px-4">
        <Suspense fallback={<div className="text-center text-gray-500 dark:text-gray-400">Carregando...</div>}>
          <FailureContent />
        </Suspense>
      </div>
    </div>
  );
}

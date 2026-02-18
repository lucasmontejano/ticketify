'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id');

  return (
    <Card className="text-center">
      <div className="text-6xl mb-4">✅</div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Pagamento Aprovado!</h1>
      <p className="text-gray-600 mb-6">
        Seu pagamento foi processado com sucesso. Seus ingressos já estão disponíveis.
      </p>
      <div className="space-y-3">
        {orderId && (
          <Link href={`/orders/${orderId}`}>
            <Button className="w-full">Ver Meus Ingressos</Button>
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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md w-full px-4">
        <Suspense fallback={<div className="text-center text-gray-500">Carregando...</div>}>
          <SuccessContent />
        </Suspense>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Event, APIError } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [event, setEvent] = useState<Event | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    async function fetchEvent() {
      try {
        const data = await api.events.getById(params.id as string);
        setEvent(data.event);
      } catch {
        setError('Evento não encontrado.');
      } finally {
        setIsLoading(false);
      }
    }
    fetchEvent();
  }, [params.id, user, router]);

  const handleSubmit = async () => {
    if (!event) return;
    setIsSubmitting(true);
    setError('');
    try {
      const data = await api.orders.create({ event_id: event.id, quantity });
      router.push(`/orders/${data.order.id}`);
    } catch (err) {
      if (err instanceof APIError) {
        setError(err.message);
      } else {
        setError('Erro ao criar pedido.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-48 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <p className="text-gray-600">{error || 'Evento não encontrado'}</p>
      </div>
    );
  }

  const maxQty = Math.min(4, event.available_tickets);
  const total = event.price * quantity;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Link href={`/events/${event.id}`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            ← Voltar para o Evento
          </Link>

          <h1 className="text-3xl font-bold text-gray-900 mb-6">Checkout</h1>

          <Card className="mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-2">{event.name}</h2>
            <p className="text-gray-600 mb-1">{event.venue} — {event.city}, {event.state}</p>
            <p className="text-gray-600">
              {new Date(event.event_date).toLocaleDateString('pt-BR', {
                day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
              })}
            </p>
          </Card>

          <Card className="mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Quantidade de Ingressos</h3>

            <div className="flex items-center gap-4 mb-6">
              <button
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center text-lg font-bold disabled:opacity-50 hover:bg-gray-50"
              >
                -
              </button>
              <span className="text-2xl font-bold text-gray-900 w-12 text-center">{quantity}</span>
              <button
                onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
                disabled={quantity >= maxQty}
                className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center text-lg font-bold disabled:opacity-50 hover:bg-gray-50"
              >
                +
              </button>
              <span className="text-sm text-gray-500">Máximo {maxQty} por compra</span>
            </div>

            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between text-gray-600">
                <span>{quantity}x Ingresso</span>
                <span>{formatPrice(event.price)} cada</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-gray-900">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>
          </Card>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
              {error}
            </div>
          )}

          <Button
            className="w-full py-3 text-lg"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Processando...' : `Comprar ${formatPrice(total)}`}
          </Button>

          <p className="text-center text-sm text-gray-500 mt-4">
            Você será redirecionado para o pagamento via Mercado Pago
          </p>
        </div>
      </div>
    </div>
  );
}

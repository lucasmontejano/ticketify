'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Event, type TicketType } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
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
  const [selectedType, setSelectedType] = useState<TicketType | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const { addItem } = useCart();
  const { showToast } = useToast();

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    async function fetchEvent() {
      try {
        const data = await api.events.getById(params.id as string);
        setEvent(data.event);
        // Auto-select the first active ticket type
        const activeTypes = data.event.ticket_types?.filter(tt => tt.is_active && tt.available_quantity > 0) || [];
        if (activeTypes.length > 0) {
          setSelectedType(activeTypes[0]);
        }
      } catch {
        setError('Evento não encontrado.');
      } finally {
        setIsLoading(false);
      }
    }
    fetchEvent();
  }, [params.id, user, router]);

  const handleSubmit = () => {
    if (!event || !selectedType) return;
    addItem({
      eventId: event.id,
      eventTitle: event.name,
      eventDate: event.event_date,
      ticketTypeId: selectedType.id,
      ticketTypeName: selectedType.name,
      ticketTypeDescription: selectedType.description || undefined,
      price: selectedType.price,
      quantity,
    });
    showToast('Adicionado ao carrinho!');
    router.push('/carrinho');
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
          <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded" />
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <p className="text-gray-600 dark:text-gray-400">{error || 'Evento não encontrado'}</p>
      </div>
    );
  }

  const ticketTypes = event.ticket_types?.filter(tt => tt.is_active) || [];
  const maxQty = selectedType ? Math.min(4, selectedType.available_quantity) : 0;
  const unitPrice = selectedType?.price || 0;
  const total = unitPrice * quantity;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Link href={`/events/${event.id}`} className="text-violet-600 dark:text-violet-400 hover:underline text-sm mb-4 inline-block">
            ← Voltar para o Evento
          </Link>

          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Checkout</h1>

          <Card className="mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{event.name}</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-1">{event.venue} — {event.city}, {event.state}</p>
            <p className="text-gray-600 dark:text-gray-400">
              {new Date(event.event_date).toLocaleDateString('pt-BR', {
                day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
              })}
            </p>
          </Card>

          {ticketTypes.length > 0 && (
            <Card className="mb-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Tipo de Ingresso</h3>
              <div className="space-y-3">
                {ticketTypes.map(tt => {
                  const isSoldOut = tt.available_quantity <= 0;
                  const isSelected = selectedType?.id === tt.id;
                  return (
                    <button
                      key={tt.id}
                      onClick={() => {
                        if (!isSoldOut) {
                          setSelectedType(tt);
                          setQuantity(1);
                        }
                      }}
                      disabled={isSoldOut}
                      className={`w-full text-left p-4 rounded-lg border-2 transition-colors ${
                        isSelected
                          ? 'border-violet-500 bg-violet-50 dark:bg-violet-900/20'
                          : isSoldOut
                          ? 'border-gray-200 dark:border-gray-700 opacity-50 cursor-not-allowed'
                          : 'border-gray-200 dark:border-gray-700 hover:border-violet-300 dark:hover:border-violet-700'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">{tt.name}</p>
                          {tt.description && (
                            <p className="text-sm text-gray-500 dark:text-gray-400">{tt.description}</p>
                          )}
                          <p className="text-xs text-gray-400 mt-1">
                            {isSoldOut ? 'Esgotado' : `${tt.available_quantity} disponíveis`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-violet-600 dark:text-violet-400">
                            {formatPrice(tt.price)}
                          </p>
                          {isSelected && (
                            <span className="text-xs text-violet-600 dark:text-violet-400 font-medium">Selecionado</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          {selectedType && (
            <Card className="mb-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Quantidade de Ingressos</h3>

              <div className="flex items-center gap-4 mb-6">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="w-10 h-10 rounded-full border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 flex items-center justify-center text-lg font-bold disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  -
                </button>
                <span className="text-2xl font-bold text-gray-900 dark:text-white w-12 text-center">{quantity}</span>
                <button
                  onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
                  disabled={quantity >= maxQty}
                  className="w-10 h-10 rounded-full border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 flex items-center justify-center text-lg font-bold disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  +
                </button>
                <span className="text-sm text-gray-500 dark:text-gray-400">Máximo {maxQty} por compra</span>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-2">
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>{quantity}x {selectedType.name}</span>
                  <span>{formatPrice(unitPrice)} cada</span>
                </div>
                <div className="flex justify-between text-xl font-bold text-gray-900 dark:text-white">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>
            </Card>
          )}

          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded mb-6">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => {
                if (!event || !selectedType) return;
                addItem({
                  eventId: event.id,
                  eventTitle: event.name,
                  eventDate: event.event_date,
                  ticketTypeId: selectedType.id,
                  ticketTypeName: selectedType.name,
                  ticketTypeDescription: selectedType.description || undefined,
                  price: selectedType.price,
                  quantity,
                });
                showToast('Adicionado ao carrinho!');
                router.push(`/events/${event.id}`);
              }}
              disabled={!selectedType}
              className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-violet-600 dark:text-violet-400 border-2 border-violet-300 dark:border-violet-700 rounded-xl hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
              </svg>
              Continuar Comprando
            </button>
            <Button
              className="flex-1 py-3 text-lg"
              onClick={handleSubmit}
              disabled={!selectedType}
            >
              <span className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
                </svg>
                {`Ir para o Carrinho — ${formatPrice(total)}`}
              </span>
            </Button>
          </div>

          <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-4">
            <strong>Ir para o Carrinho:</strong> adiciona ao carrinho e leva ao pagamento. <strong>Continuar Comprando:</strong> adiciona ao carrinho e volta ao evento.
          </p>
        </div>
      </div>
    </div>
  );
}

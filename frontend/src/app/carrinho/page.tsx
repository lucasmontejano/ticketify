'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCart, type CartItem } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api, APIError } from '@/lib/api-client';
import Button from '@/components/ui/Button';

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
  });
}

function CartItemCard({
  item,
  onUpdateQuantity,
  onRemove,
}: {
  item: CartItem;
  onUpdateQuantity: (qty: number) => void;
  onRemove: () => void;
}) {
  return (
    <div className="px-5 py-4">
      <div className="flex items-start gap-4">
        <div className="w-9 h-9 rounded-lg bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 mt-0.5">
          <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 dark:text-white">{item.ticketTypeName}</p>
          {item.ticketTypeDescription && (
            <div className="mt-1.5 flex items-start gap-1.5">
              <svg className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{item.ticketTypeDescription}</p>
            </div>
          )}
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{formatPrice(item.price)} / unidade</p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-semibold text-gray-900 dark:text-white">{formatPrice(item.price * item.quantity)}</p>
          <button onClick={onRemove} className="text-xs text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors mt-1">
            Remover
          </button>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2">
        <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">Qtd:</span>
        <div className="flex items-center border border-gray-200 dark:border-gray-700 rounded-lg">
          <button onClick={() => onUpdateQuantity(item.quantity - 1)} disabled={item.quantity <= 1}
            className="px-2.5 py-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 disabled:opacity-30 text-sm">-</button>
          <span className="px-2.5 text-sm font-medium text-gray-900 dark:text-white min-w-[24px] text-center">{item.quantity}</span>
          <button onClick={() => onUpdateQuantity(item.quantity + 1)} disabled={item.quantity >= 4}
            className="px-2.5 py-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 disabled:opacity-30 text-sm">+</button>
        </div>
      </div>
    </div>
  );
}

// ─── Post-checkout view ──────────────────────────────────────────────
interface CreatedOrder {
  id: string;
  eventTitle: string;
  ticketTypeName: string;
  ticketTypeDescription?: string;
  quantity: number;
  amount: number;
}

function PostCheckoutView({ orders }: { orders: CreatedOrder[] }) {
  const { showToast } = useToast();
  const [paymentInitiated, setPaymentInitiated] = useState(false);
  const [paying, setPaying] = useState(false);

  const handlePay = async () => {
    setPaying(true);
    try {
      const orderIds = orders.map(o => o.id);
      const pref = orderIds.length === 1
        ? await api.payments.createPreference(orderIds[0])
        : await api.payments.createBundlePreference(orderIds);
      const width = 800;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      window.open(pref.init_point, 'mercadopago_bundle', `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`);
      setPaymentInitiated(true);
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao abrir pagamento', 'error');
    } finally {
      setPaying(false);
    }
  };

  const total = orders.reduce((s, o) => s + o.amount, 0);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Success header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Pedidos criados com sucesso!</h1>
          <p className="text-gray-500 dark:text-gray-400">
            Complete o pagamento clicando no botão abaixo.
          </p>
        </div>

        {/* Order list */}
        <div className="space-y-3 mb-6">
          {orders.map(order => (
            <div key={order.id} className="bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl shadow-sm p-5">
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-lg bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 mt-0.5">
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white">{order.eventTitle}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {order.quantity}x {order.ticketTypeName}
                  </p>
                  {order.ticketTypeDescription && (
                    <div className="mt-1 flex items-start gap-1.5">
                      <svg className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{order.ticketTypeDescription}</p>
                    </div>
                  )}
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Pedido #{order.id.slice(0, 8)}</p>
                </div>
                <div className="shrink-0">
                  <p className="font-bold text-gray-900 dark:text-white">{formatPrice(order.amount)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Payment initiated warning */}
        {paymentInitiated && (
          <div className="mb-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 rounded-xl px-4 py-3 flex items-start gap-3">
            <svg className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <div>
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">Pagamento já iniciado</p>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                O pagamento via Mercado Pago já foi aberto. Aguarde a confirmação ou acesse <strong>Minhas Compras</strong> para acompanhar o status.
              </p>
            </div>
          </div>
        )}

        {/* Pay + navigate */}
        <div className="bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <span className="text-lg font-semibold text-gray-900 dark:text-white">Total</span>
            <span className="text-2xl font-bold text-violet-600 dark:text-violet-400">{formatPrice(total)}</span>
          </div>

          <div className="flex gap-3">
            <Link href="/compras" className="px-4 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 flex items-center">
              Minhas Compras
            </Link>
            {!paymentInitiated ? (
              <Button className="flex-1 text-lg py-3" onClick={handlePay} disabled={paying}>
                {paying ? 'Abrindo...' : orders.length > 1 ? 'Pagar Tudo com Mercado Pago' : 'Pagar com Mercado Pago'}
              </Button>
            ) : (
              <Link href="/compras" className="flex-1">
                <Button className="w-full text-lg py-3">
                  Acompanhar Compra
                </Button>
              </Link>
            )}
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-3">
            Seus pedidos foram salvos. Você também pode pagar depois em <strong>Minhas Compras</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Main cart page ──────────────────────────────────────────────────
export default function CartPage() {
  const { user } = useAuth();
  const { items, removeItem, updateQuantity, clearCart, getTotal, saveBundle } = useCart();
  const { showToast } = useToast();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [progress, setProgress] = useState(0);
  const [createdOrders, setCreatedOrders] = useState<CreatedOrder[] | null>(null);

  // Post-checkout view
  if (createdOrders) {
    return <PostCheckoutView orders={createdOrders} />;
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Carrinho</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-6">Você precisa estar logado para usar o carrinho.</p>
        <Link href="/login"><Button>Entrar</Button></Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Seu carrinho está vazio</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-6">Adicione ingressos de eventos para começar.</p>
        <Link href="/events"><Button>Explorar Eventos</Button></Link>
      </div>
    );
  }

  // Group items by event
  const grouped = items.reduce<Record<string, CartItem[]>>((acc, item) => {
    if (!acc[item.eventId]) acc[item.eventId] = [];
    acc[item.eventId].push(item);
    return acc;
  }, {});

  const totalTickets = items.reduce((s, i) => s + i.quantity, 0);

  const emailNotVerified = user && !user.email_verified;

  const handleCheckout = async () => {
    if (emailNotVerified) {
      showToast('Verifique seu email antes de realizar compras.', 'error');
      return;
    }
    setIsCheckingOut(true);
    setProgress(0);
    const created: CreatedOrder[] = [];
    const errors: string[] = [];
    const snapshotItems = [...items]; // snapshot before clearing

    for (let i = 0; i < snapshotItems.length; i++) {
      const item = snapshotItems[i];
      try {
        const data = await api.orders.create({
          event_id: item.eventId,
          ticket_type_id: item.ticketTypeId,
          quantity: item.quantity,
        });
        created.push({
          id: data.order.id,
          eventTitle: item.eventTitle,
          ticketTypeName: item.ticketTypeName,
          ticketTypeDescription: item.ticketTypeDescription,
          quantity: item.quantity,
          amount: data.order.amount,
        });
      } catch (err) {
        errors.push(`${item.eventTitle} - ${item.ticketTypeName}: ${err instanceof Error ? err.message : 'Erro'}`);
      }
      setProgress(Math.round(((i + 1) / snapshotItems.length) * 100));
    }

    if (errors.length > 0) {
      showToast(`${errors.length} erro${errors.length > 1 ? 's' : ''} ao criar pedidos`, 'error');
      setIsCheckingOut(false);
      return;
    }

    // Save bundle for the orders page
    saveBundle(created.map(o => o.id), snapshotItems);
    clearCart();

    // Transition to post-checkout view (no redirect)
    setCreatedOrders(created);
    setIsCheckingOut(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Carrinho</h1>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {totalTickets} ingresso{totalTickets > 1 ? 's' : ''}
          </span>
        </div>

        <div className="space-y-6">
          {Object.entries(grouped).map(([eventId, eventItems]) => (
            <div key={eventId} className="bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-gray-50 dark:bg-gray-800/80 border-b border-gray-100 dark:border-gray-700/40">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link href={`/events/${eventId}`} className="hover:underline">
                      <h2 className="font-semibold text-gray-900 dark:text-white truncate">{eventItems[0].eventTitle}</h2>
                    </Link>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(eventItems[0].eventDate)}</p>
                  </div>
                  <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
                    {eventItems.length} tipo{eventItems.length > 1 ? 's' : ''}
                  </span>
                </div>
              </div>
              <div className="divide-y divide-gray-100 dark:divide-gray-700/40">
                {eventItems.map(item => (
                  <CartItemCard key={`${item.eventId}-${item.ticketTypeId}`} item={item}
                    onUpdateQuantity={(qty) => updateQuantity(item.eventId, item.ticketTypeId, qty)}
                    onRemove={() => removeItem(item.eventId, item.ticketTypeId)} />
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Email verification warning */}
        {emailNotVerified && (
          <div className="mt-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 rounded-xl px-4 py-3 flex items-start gap-3">
            <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <div>
              <p className="text-sm font-medium text-red-800 dark:text-red-300">Email não verificado</p>
              <p className="text-xs text-red-700 dark:text-red-400 mt-0.5">
                Verifique seu email para poder finalizar a compra.{' '}
                <Link href="/verificar-conta" className="underline font-medium hover:no-underline">Verificar agora</Link>
              </p>
            </div>
          </div>
        )}

        {/* Verification disclaimer */}
        <div className="mt-6 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 rounded-xl px-4 py-3 flex items-start gap-3">
          <svg className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <div>
            <p className="text-sm font-medium text-amber-800 dark:text-amber-300">Verifique seus itens antes de finalizar</p>
            <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
              Confira o tipo de ingresso (ex: Meia Entrada, Premium, Pista, Camarote), a quantidade e o evento de cada item. Após a compra, não será possível alterar o tipo de ingresso selecionado.
            </p>
          </div>
        </div>

        {/* Summary */}
        <div className="mt-4 bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl shadow-sm p-6">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Resumo do pedido</h3>
          <div className="space-y-2 mb-4">
            {items.map(item => (
              <div key={`${item.eventId}-${item.ticketTypeId}`} className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400 truncate mr-4">
                  {item.quantity}x {item.ticketTypeName}
                  <span className="text-gray-400 dark:text-gray-500"> — {item.eventTitle}</span>
                </span>
                <span className="text-gray-900 dark:text-white font-medium shrink-0">{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-4 flex items-center justify-between mb-5">
            <span className="text-lg font-semibold text-gray-900 dark:text-white">Total</span>
            <span className="text-2xl font-bold text-violet-600 dark:text-violet-400">{formatPrice(getTotal())}</span>
          </div>

          {isCheckingOut && (
            <div className="mb-4">
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div className="bg-violet-600 h-2 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-center">Criando pedidos... {progress}%</p>
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={clearCart} disabled={isCheckingOut}
              className="px-4 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-red-500 dark:hover:text-red-400 border border-gray-200 dark:border-gray-700 rounded-xl hover:border-red-200 dark:hover:border-red-800 transition-all duration-200 disabled:opacity-50">
              Limpar Carrinho
            </button>
            <Link href="/events"
              className="px-4 py-2.5 text-sm font-medium text-violet-600 dark:text-violet-400 border border-violet-200 dark:border-violet-800 rounded-xl hover:bg-violet-50 dark:hover:bg-violet-900/30 transition-all duration-200 flex items-center">
              Continuar Comprando
            </Link>
            <Button className="flex-1 text-lg py-3" onClick={handleCheckout} disabled={isCheckingOut}>
              {isCheckingOut ? 'Processando...' : 'Finalizar Compra'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

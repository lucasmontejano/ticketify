import { useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { api, APIError } from '@/lib/api-client';
import { useCart, type CartItem } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatPrice } from '@/lib/utils';
import Button from '@/components/ui/Button';

interface CreatedOrder {
  id: string;
  eventTitle: string;
  ticketTypeName: string;
  ticketTypeDescription?: string;
  quantity: number;
  amount: number;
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
    <View className="px-4 py-3">
      <View className="flex-row items-start">
        <View className="w-9 h-9 rounded-lg bg-violet-100 items-center justify-center mr-3 mt-0.5">
          <Ionicons name="ticket-outline" size={18} color="#534AB7" />
        </View>
        <View className="flex-1 mr-3">
          <Text className="font-semibold text-gray-900">{item.ticketTypeName}</Text>
          {item.ticketTypeDescription ? (
            <Text className="text-xs text-gray-500 mt-1">{item.ticketTypeDescription}</Text>
          ) : null}
          <Text className="text-sm text-gray-500 mt-1">{formatPrice(item.price)} / unidade</Text>
        </View>
        <View className="items-end">
          <Text className="font-semibold text-gray-900">{formatPrice(item.price * item.quantity)}</Text>
          <Pressable onPress={onRemove} hitSlop={8}>
            <Text className="text-xs text-gray-400 mt-1">Remover</Text>
          </Pressable>
        </View>
      </View>
      <View className="flex-row items-center justify-end mt-2">
        <Text className="text-xs text-gray-500 mr-2">Qtd:</Text>
        <View className="flex-row items-center border border-gray-200 rounded-lg">
          <Pressable
            onPress={() => onUpdateQuantity(item.quantity - 1)}
            disabled={item.quantity <= 1}
            className="px-3 py-1"
            style={{ opacity: item.quantity <= 1 ? 0.3 : 1 }}
          >
            <Text className="text-gray-500">-</Text>
          </Pressable>
          <Text className="px-2 text-sm font-medium text-gray-900">{item.quantity}</Text>
          <Pressable
            onPress={() => onUpdateQuantity(item.quantity + 1)}
            disabled={item.quantity >= 4}
            className="px-3 py-1"
            style={{ opacity: item.quantity >= 4 ? 0.3 : 1 }}
          >
            <Text className="text-gray-500">+</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function PostCheckoutView({ orders }: { orders: CreatedOrder[] }) {
  const { showToast } = useToast();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [paying, setPaying] = useState(false);

  const total = orders.reduce((s, o) => s + o.amount, 0);

  const handlePay = async () => {
    setPaying(true);
    try {
      const orderIds = orders.map(o => o.id);
      const pref = orderIds.length === 1
        ? await api.payments.createPreference(orderIds[0])
        : await api.payments.createBundlePreference(orderIds);
      await WebBrowser.openBrowserAsync(pref.init_point);
      router.replace({ pathname: '/payment/pending', params: { orderId: orderIds[0] } });
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao abrir pagamento', 'error');
    } finally {
      setPaying(false);
    }
  };

  return (
    <View className="flex-1 bg-gray-50" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Success header */}
        <View className="items-center mb-6 mt-4">
          <View className="w-16 h-16 rounded-full bg-green-100 items-center justify-center mb-4">
            <Ionicons name="checkmark" size={32} color="#16a34a" />
          </View>
          <Text className="text-2xl font-bold text-gray-900 mb-2">Pedidos criados!</Text>
          <Text className="text-gray-500 text-center">Complete o pagamento abaixo.</Text>
        </View>

        {/* Order list */}
        {orders.map(order => (
          <View key={order.id} className="bg-white rounded-xl p-4 mb-3" style={{ elevation: 1 }}>
            <View className="flex-row items-start">
              <View className="w-9 h-9 rounded-lg bg-violet-100 items-center justify-center mr-3">
                <Ionicons name="ticket-outline" size={18} color="#534AB7" />
              </View>
              <View className="flex-1">
                <Text className="font-semibold text-gray-900">{order.eventTitle}</Text>
                <Text className="text-sm text-gray-500">{order.quantity}x {order.ticketTypeName}</Text>
                <Text className="text-xs text-gray-400 mt-1">Pedido #{order.id.slice(0, 8)}</Text>
              </View>
              <Text className="font-bold text-gray-900">{formatPrice(order.amount)}</Text>
            </View>
          </View>
        ))}

        {/* Total + Pay */}
        <View className="bg-white rounded-xl p-5 mt-3" style={{ elevation: 1 }}>
          <View className="flex-row justify-between items-center mb-5">
            <Text className="text-lg font-semibold text-gray-900">Total</Text>
            <Text className="text-2xl font-bold text-violet-600">{formatPrice(total)}</Text>
          </View>

          <Button onPress={handlePay} loading={paying}>
            {orders.length > 1 ? 'Pagar Tudo com Mercado Pago' : 'Pagar com Mercado Pago'}
          </Button>

          <Pressable
            onPress={() => router.replace('/(tabs)/orders')}
            className="mt-3 py-3 items-center"
          >
            <Text className="text-violet-600 font-semibold">Ir para Minhas Compras</Text>
          </Pressable>

          <Text className="text-xs text-gray-400 text-center mt-2">
            Você também pode pagar depois em Minhas Compras.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

export default function CartScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { items, removeItem, updateQuantity, clearCart, getTotal, saveBundle } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [progress, setProgress] = useState(0);
  const [createdOrders, setCreatedOrders] = useState<CreatedOrder[] | null>(null);

  if (createdOrders) {
    return <PostCheckoutView orders={createdOrders} />;
  }

  if (items.length === 0) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center px-6" style={{ paddingTop: insets.top }}>
        <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center mb-4">
          <Ionicons name="cart-outline" size={32} color="#9ca3af" />
        </View>
        <Text className="text-xl font-bold text-gray-900 mb-2">Carrinho vazio</Text>
        <Text className="text-gray-500 text-center mb-6">Adicione ingressos de eventos para começar.</Text>
        <Button onPress={() => router.replace('/(tabs)')}>Explorar Eventos</Button>
      </View>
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
      showToast('Verifique seu email antes de comprar', 'error');
      router.push('/settings/verify-email');
      return;
    }
    setIsCheckingOut(true);
    setProgress(0);
    const created: CreatedOrder[] = [];
    const errors: string[] = [];
    const snapshotItems = [...items];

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
        errors.push(`${item.eventTitle}: ${err instanceof Error ? err.message : 'Erro'}`);
      }
      setProgress(Math.round(((i + 1) / snapshotItems.length) * 100));
    }

    if (errors.length > 0) {
      showToast(`${errors.length} erro(s) ao criar pedidos`, 'error');
      setIsCheckingOut(false);
      return;
    }

    await saveBundle(created.map(o => o.id), snapshotItems);
    clearCart();
    setCreatedOrders(created);
    setIsCheckingOut(false);
  };

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View
        className="bg-white px-4 pb-4 flex-row items-center justify-between border-b border-gray-100"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="flex-row items-center">
          <Pressable onPress={() => router.back()} className="mr-3">
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </Pressable>
          <Text className="text-xl font-bold text-gray-900">Carrinho</Text>
        </View>
        <Text className="text-sm text-gray-500">
          {totalTickets} ingresso{totalTickets > 1 ? 's' : ''}
        </Text>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 16 }}>
        {Object.entries(grouped).map(([eventId, eventItems]) => (
          <View key={eventId} className="bg-white rounded-xl mb-4 overflow-hidden" style={{ elevation: 1 }}>
            {/* Event header */}
            <View className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex-row items-center">
              <View className="w-8 h-8 rounded-lg bg-violet-100 items-center justify-center mr-3">
                <Ionicons name="calendar-outline" size={16} color="#534AB7" />
              </View>
              <View className="flex-1">
                <Text className="font-semibold text-gray-900" numberOfLines={1}>
                  {eventItems[0].eventTitle}
                </Text>
              </View>
            </View>
            {/* Items */}
            {eventItems.map(item => (
              <CartItemCard
                key={`${item.eventId}-${item.ticketTypeId}`}
                item={item}
                onUpdateQuantity={(qty) => updateQuantity(item.eventId, item.ticketTypeId, qty)}
                onRemove={() => removeItem(item.eventId, item.ticketTypeId)}
              />
            ))}
          </View>
        ))}

        {/* Email verification warning */}
        {emailNotVerified && (
          <Pressable
            onPress={() => router.push('/settings/verify-email')}
            className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex-row items-start mb-4"
          >
            <Ionicons name="mail-outline" size={18} color="#dc2626" style={{ marginTop: 2, marginRight: 8 }} />
            <View className="flex-1">
              <Text className="text-sm font-medium text-red-800">Email não verificado</Text>
              <Text className="text-xs text-red-700 mt-1">
                Verifique seu email para poder finalizar a compra. Toque aqui para verificar.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#dc2626" style={{ marginTop: 2 }} />
          </Pressable>
        )}

        {/* Warning */}
        <View className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex-row items-start mb-4">
          <Ionicons name="warning-outline" size={18} color="#d97706" style={{ marginTop: 2, marginRight: 8 }} />
          <View className="flex-1">
            <Text className="text-sm font-medium text-amber-800">Verifique antes de finalizar</Text>
            <Text className="text-xs text-amber-700 mt-1">
              Confira o tipo de ingresso, quantidade e evento. Após a compra, não é possível alterar o tipo.
            </Text>
          </View>
        </View>

        {/* Summary */}
        <View className="bg-white rounded-xl p-5" style={{ elevation: 1 }}>
          <Text className="text-sm font-semibold text-gray-900 mb-3">Resumo</Text>
          {items.map(item => (
            <View key={`${item.eventId}-${item.ticketTypeId}`} className="flex-row justify-between mb-2">
              <Text className="text-sm text-gray-600 flex-1 mr-3" numberOfLines={1}>
                {item.quantity}x {item.ticketTypeName}
              </Text>
              <Text className="text-sm font-medium text-gray-900">{formatPrice(item.price * item.quantity)}</Text>
            </View>
          ))}

          <View className="border-t border-gray-200 mt-3 pt-4 flex-row justify-between items-center mb-5">
            <Text className="text-lg font-semibold text-gray-900">Total</Text>
            <Text className="text-2xl font-bold text-violet-600">{formatPrice(getTotal())}</Text>
          </View>

          {isCheckingOut && (
            <View className="mb-4">
              <View className="w-full bg-gray-200 rounded-full h-2">
                <View className="bg-violet-600 h-2 rounded-full" style={{ width: `${progress}%` }} />
              </View>
              <Text className="text-xs text-gray-500 text-center mt-1">Criando pedidos... {progress}%</Text>
            </View>
          )}

          <View className="flex-row gap-3">
            <Pressable
              onPress={clearCart}
              disabled={isCheckingOut}
              className="px-4 py-3 border border-gray-200 rounded-lg"
              style={{ opacity: isCheckingOut ? 0.5 : 1 }}
            >
              <Text className="text-sm font-medium text-gray-600">Limpar</Text>
            </Pressable>
            <View className="flex-1">
              <Button onPress={handleCheckout} disabled={isCheckingOut} loading={isCheckingOut}>
                {isCheckingOut ? 'Processando...' : 'Finalizar Compra'}
              </Button>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

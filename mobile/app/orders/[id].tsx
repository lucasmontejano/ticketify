import { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, Pressable, RefreshControl, AppState } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, type Order, APIError } from '@/lib/api-client';
import { useToast } from '@/contexts/ToastContext';
import { formatPrice, formatDate } from '@/lib/utils';
import Skeleton from '@/components/ui/Skeleton';

const statusConfig: Record<string, { label: string; bg: string; text: string; icon: string; iconColor: string; iconBg: string }> = {
  PENDING: { label: 'Pendente', bg: 'bg-yellow-100', text: 'text-yellow-800', icon: 'time', iconColor: '#d97706', iconBg: 'bg-amber-100' },
  PROCESSING: { label: 'Processando', bg: 'bg-violet-100', text: 'text-violet-800', icon: 'sync', iconColor: '#534AB7', iconBg: 'bg-violet-100' },
  CONFIRMED: { label: 'Confirmado', bg: 'bg-green-100', text: 'text-green-800', icon: 'checkmark-circle', iconColor: '#16a34a', iconBg: 'bg-green-100' },
  REJECTED: { label: 'Rejeitado', bg: 'bg-red-100', text: 'text-red-800', icon: 'close-circle', iconColor: '#dc2626', iconBg: 'bg-red-100' },
  CANCELLED: { label: 'Cancelado', bg: 'bg-gray-100', text: 'text-gray-800', icon: 'close-circle', iconColor: '#6b7280', iconBg: 'bg-gray-100' },
  REFUNDED: { label: 'Reembolsado', bg: 'bg-purple-100', text: 'text-purple-800', icon: 'arrow-undo', iconColor: '#534AB7', iconBg: 'bg-purple-100' },
  CHARGEBACK: { label: 'Chargeback', bg: 'bg-red-100', text: 'text-red-800', icon: 'warning', iconColor: '#dc2626', iconBg: 'bg-red-100' },
};

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paying, setPaying] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!id) return;
    try {
      const data = await api.orders.getById(id);
      setOrder(data.order);
    } catch {
      showToast('Erro ao carregar pedido', 'error');
    }
  }, [id]);

  useEffect(() => {
    (async () => {
      await fetchOrder();
      setIsLoading(false);
    })();
  }, [fetchOrder]);

  // Refresh when app returns to foreground (e.g. after MercadoPago)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') fetchOrder();
    });
    return () => sub.remove();
  }, [fetchOrder]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchOrder();
    setRefreshing(false);
  };

  const handlePay = async () => {
    if (!order) return;
    setPaying(true);
    try {
      const pref = await api.payments.createPreference(order.id);
      await WebBrowser.openBrowserAsync(pref.init_point);
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao abrir pagamento', 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    try {
      await api.orders.cancel(order.id);
      showToast('Pedido cancelado', 'success');
      fetchOrder();
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao cancelar pedido', 'error');
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-gray-50 p-4" style={{ paddingTop: insets.top }}>
        <Skeleton className="w-full h-48 mb-4" />
        <Skeleton className="w-full h-32 mb-4" />
        <Skeleton className="w-full h-20" />
      </View>
    );
  }

  if (!order) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center px-6" style={{ paddingTop: insets.top }}>
        <Ionicons name="alert-circle-outline" size={48} color="#9ca3af" />
        <Text className="text-gray-500 mt-4 text-center">Pedido não encontrado</Text>
        <Pressable onPress={() => router.back()} className="mt-4">
          <Text className="text-violet-600 font-semibold">Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const status = statusConfig[order.status] || statusConfig.PENDING;
  const isPending = order.status === 'PENDING';
  const location = [order.event_venue, order.event_city, order.event_state].filter(Boolean).join(', ');
  const createdAt = new Date(order.created_at).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  return (
    <View className="flex-1 bg-gray-50" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="flex-row items-center px-4 py-3 bg-white border-b border-gray-100">
        <Pressable onPress={() => router.back()} className="mr-3 p-1">
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </Pressable>
        <Text className="text-lg font-bold text-gray-900 flex-1">Detalhes do Pedido</Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: isPending ? 100 : 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#534AB7']} />}
      >
        {/* Status card */}
        <View className="bg-white rounded-xl p-5 mb-3 items-center" style={{ elevation: 1 }}>
          <View className={`w-16 h-16 rounded-full ${status.iconBg} items-center justify-center mb-3`}>
            <Ionicons name={status.icon as any} size={36} color={status.iconColor} />
          </View>
          <View className={`px-4 py-1.5 rounded-full ${status.bg} mb-2`}>
            <Text className={`text-sm font-semibold ${status.text}`}>{status.label}</Text>
          </View>
          <Text className="text-2xl font-bold text-gray-900">{formatPrice(order.amount)}</Text>
          <Text className="text-sm text-gray-400 mt-1">{createdAt}</Text>
        </View>

        {/* Event info */}
        <View className="bg-white rounded-xl p-4 mb-3" style={{ elevation: 1 }}>
          <Text className="text-xs font-semibold text-gray-400 uppercase mb-3">Evento</Text>
          <Pressable
            onPress={() => router.push(`/events/${order.event_id}`)}
            className="flex-row items-center"
          >
            <View className="w-10 h-10 rounded-lg bg-violet-500 items-center justify-center mr-3">
              <Ionicons name="calendar-outline" size={20} color="#ffffff" />
            </View>
            <View className="flex-1">
              <Text className="font-bold text-gray-900" numberOfLines={2}>{order.event_name || 'Evento'}</Text>
              {order.event_date && (
                <Text className="text-sm text-violet-600 font-medium">{formatDate(order.event_date)}</Text>
              )}
              {location ? <Text className="text-sm text-gray-500" numberOfLines={1}>{location}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
          </Pressable>
        </View>

        {/* Order details */}
        <View className="bg-white rounded-xl p-4 mb-3" style={{ elevation: 1 }}>
          <Text className="text-xs font-semibold text-gray-400 uppercase mb-3">Detalhes</Text>

          <View className="flex-row justify-between mb-2">
            <Text className="text-gray-500">Ingresso</Text>
            <Text className="text-gray-900 font-medium">{order.ticket_type_name || 'Ingresso'}</Text>
          </View>
          <View className="flex-row justify-between mb-2">
            <Text className="text-gray-500">Quantidade</Text>
            <Text className="text-gray-900 font-medium">{order.quantity}</Text>
          </View>
          <View className="flex-row justify-between mb-2">
            <Text className="text-gray-500">Preço unitário</Text>
            <Text className="text-gray-900 font-medium">{formatPrice(order.amount / order.quantity)}</Text>
          </View>
          <View className="border-t border-gray-100 mt-2 pt-2 flex-row justify-between">
            <Text className="text-gray-900 font-bold">Total</Text>
            <Text className="text-gray-900 font-bold text-lg">{formatPrice(order.amount)}</Text>
          </View>
        </View>

        {/* Order ID */}
        <View className="bg-white rounded-xl p-4 mb-3" style={{ elevation: 1 }}>
          <Text className="text-xs font-semibold text-gray-400 uppercase mb-2">Identificação</Text>
          <Text className="text-gray-500 text-xs font-mono" selectable>{order.id}</Text>
        </View>

        {/* Cancel button for pending orders */}
        {isPending && (
          <Pressable onPress={handleCancel} className="items-center py-3 mt-2">
            <Text className="text-red-500 font-medium text-sm">Cancelar pedido</Text>
          </Pressable>
        )}
      </ScrollView>

      {/* Fixed bottom pay button for pending orders */}
      {isPending && (
        <View
          className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-3"
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        >
          <Pressable
            onPress={handlePay}
            disabled={paying}
            className={`rounded-xl py-4 items-center ${paying ? 'bg-violet-400' : 'bg-violet-600'}`}
          >
            <Text className="text-white font-bold text-base">
              {paying ? 'Abrindo pagamento...' : 'Pagar com Mercado Pago'}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

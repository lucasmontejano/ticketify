import { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, FlatList, Pressable, RefreshControl, TextInput, AppState } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { api, type Order, APIError } from '@/lib/api-client';
import { useToast } from '@/contexts/ToastContext';
import { formatPrice } from '@/lib/utils';
import Skeleton from '@/components/ui/Skeleton';

const statusLabels: Record<string, { label: string; bg: string; text: string }> = {
  PENDING: { label: 'Pendente', bg: 'bg-yellow-100', text: 'text-yellow-800' },
  PROCESSING: { label: 'Processando', bg: 'bg-violet-100', text: 'text-violet-800' },
  CONFIRMED: { label: 'Confirmado', bg: 'bg-green-100', text: 'text-green-800' },
  REJECTED: { label: 'Rejeitado', bg: 'bg-red-100', text: 'text-red-800' },
  CANCELLED: { label: 'Cancelado', bg: 'bg-gray-100', text: 'text-gray-800' },
  REFUNDED: { label: 'Reembolsado', bg: 'bg-purple-100', text: 'text-purple-800' },
  CHARGEBACK: { label: 'Chargeback', bg: 'bg-red-100', text: 'text-red-800' },
};

type StatusFilter = 'ALL' | 'CONFIRMED' | 'PENDING' | 'CANCELLED';

const filters: { key: StatusFilter; label: string; statuses: string[] }[] = [
  { key: 'ALL', label: 'Todos', statuses: [] },
  { key: 'CONFIRMED', label: 'Confirmados', statuses: ['CONFIRMED'] },
  { key: 'PENDING', label: 'Pendentes', statuses: ['PENDING', 'PROCESSING'] },
  { key: 'CANCELLED', label: 'Cancelados', statuses: ['CANCELLED', 'REJECTED', 'REFUNDED', 'CHARGEBACK'] },
];

function formatEventDate(dateStr?: string): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function OrderCard({ order, onPay }: { order: Order; onPay: (id: string) => void }) {
  const router = useRouter();
  const status = statusLabels[order.status] || { label: order.status, bg: 'bg-gray-100', text: 'text-gray-800' };
  const location = [order.event_venue, order.event_city].filter(Boolean).join(', ');
  const isPending = order.status === 'PENDING';

  return (
    <Pressable
      onPress={() => router.push(`/orders/${order.id}`)}
      className="bg-white rounded-xl p-4 mb-3"
      style={{ elevation: 1 }}
    >
      <View className="flex-row">
        {/* Icon */}
        <View className="w-12 h-12 rounded-lg bg-violet-500 items-center justify-center mr-3">
          <Ionicons name="ticket-outline" size={24} color="#ffffff" />
        </View>
        {/* Details */}
        <View className="flex-1">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 mr-2">
              <Text className="font-bold text-gray-900" numberOfLines={1}>{order.event_name || 'Evento'}</Text>
              {order.event_date && (
                <Text className="text-sm text-violet-600 font-medium">{formatEventDate(order.event_date)}</Text>
              )}
              {location ? (
                <Text className="text-sm text-gray-500" numberOfLines={1}>{location}</Text>
              ) : null}
            </View>
            <View className={`px-3 py-1 rounded-full ${status.bg}`}>
              <Text className={`text-xs font-medium ${status.text}`}>{status.label}</Text>
            </View>
          </View>
          <View className="flex-row items-center justify-between mt-2">
            <Text className="text-sm text-gray-500">
              {order.quantity}x {order.ticket_type_name || 'Ingresso'}
            </Text>
            <Text className="text-lg font-bold text-gray-900">{formatPrice(order.amount)}</Text>
          </View>
          {isPending && (
            <Pressable
              onPress={(e) => { e.stopPropagation(); onPay(order.id); }}
              className="bg-violet-600 rounded-lg py-2 px-4 mt-3 items-center"
            >
              <Text className="text-white font-semibold text-sm">Pagar com Mercado Pago</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export default function OrdersScreen() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const fetchOrders = async () => {
    try {
      const data = await api.orders.listMine({ per_page: 50 });
      setOrders(data.orders || []);
    } catch {
      showToast('Erro ao carregar pedidos', 'error');
    }
  };

  useEffect(() => {
    (async () => {
      await fetchOrders();
      setIsLoading(false);
    })();
  }, []);

  // Refresh orders when app returns to foreground (e.g. after MercadoPago)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        fetchOrders();
      }
    });
    return () => sub.remove();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchOrders();
    setRefreshing(false);
  };

  const handlePay = async (orderId: string) => {
    try {
      const pref = await api.payments.createPreference(orderId);
      await WebBrowser.openBrowserAsync(pref.init_point);
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao abrir pagamento', 'error');
    }
  };

  const filteredOrders = useMemo(() => {
    let result = orders;
    const activeFilter = filters.find(f => f.key === statusFilter);
    if (activeFilter && activeFilter.statuses.length > 0) {
      result = result.filter(o => activeFilter.statuses.includes(o.status));
    }
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      result = result.filter(o =>
        (o.event_name && o.event_name.toLowerCase().includes(term)) ||
        (o.event_venue && o.event_venue.toLowerCase().includes(term)) ||
        o.id.toLowerCase().includes(term)
      );
    }
    return result;
  }, [orders, statusFilter, search]);

  if (isLoading) {
    return (
      <View className="flex-1 bg-gray-50 p-4">
        {[1, 2, 3].map(i => <Skeleton key={i} className="w-full h-24 mb-3" />)}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Search + filters */}
      <View className="bg-white px-4 pb-3 border-b border-gray-100">
        <View className="flex-row items-center bg-gray-100 rounded-xl px-3 py-2 mb-3">
          <Ionicons name="search-outline" size={18} color="#9ca3af" />
          <TextInput
            placeholder="Buscar por evento ou local..."
            value={search}
            onChangeText={setSearch}
            className="flex-1 ml-2 text-gray-900"
            placeholderTextColor="#9ca3af"
          />
        </View>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={filters}
          keyExtractor={f => f.key}
          renderItem={({ item: filter }) => (
            <Pressable
              onPress={() => setStatusFilter(filter.key)}
              className={`px-4 py-2 rounded-full mr-2 ${
                statusFilter === filter.key
                  ? 'bg-violet-600'
                  : 'bg-gray-100'
              }`}
            >
              <Text className={`text-sm font-medium ${
                statusFilter === filter.key ? 'text-white' : 'text-gray-700'
              }`}>
                {filter.label}
              </Text>
            </Pressable>
          )}
        />
      </View>

      {orders.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center mb-4">
            <Ionicons name="bag-outline" size={32} color="#9ca3af" />
          </View>
          <Text className="text-xl font-bold text-gray-900 mb-2">Nenhuma compra</Text>
          <Text className="text-gray-500 text-center">Você ainda não realizou nenhuma compra.</Text>
        </View>
      ) : filteredOrders.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-gray-500">Nenhuma compra com os filtros selecionados.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={o => o.id}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#534AB7']} />}
          renderItem={({ item }) => <OrderCard order={item} onPay={handlePay} />}
        />
      )}
    </View>
  );
}

import { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, type Event, type TicketType } from '@/lib/api-client';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { formatDate, formatPrice } from '@/lib/utils';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';

export default function CheckoutScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const router = useRouter();
  const { showToast } = useToast();
  const { addItem } = useCart();
  const insets = useSafeAreaInsets();

  const [event, setEvent] = useState<Event | null>(null);
  const [selectedType, setSelectedType] = useState<TicketType | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!eventId) return;
    (async () => {
      try {
        const data = await api.events.getById(eventId);
        setEvent(data.event);
        const activeTypes = data.event.ticket_types?.filter(tt => tt.is_active && tt.available_quantity > 0) || [];
        if (activeTypes.length > 0) {
          setSelectedType(activeTypes[0]);
        }
      } catch {
        showToast('Erro ao carregar evento', 'error');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [eventId]);

  const handleAddToCart = (goToCart: boolean) => {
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
    if (goToCart) {
      router.push('/cart');
    } else {
      router.back();
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <View className="p-6">
          <Skeleton className="w-32 h-6 mb-4" />
          <Skeleton className="w-full h-20 mb-4" />
          <Skeleton className="w-full h-40 mb-4" />
          <Skeleton className="w-full h-32" />
        </View>
      </View>
    );
  }

  if (!event) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <Text className="text-gray-400 text-lg">Evento não encontrado</Text>
      </View>
    );
  }

  const ticketTypes = event.ticket_types?.filter(tt => tt.is_active) || [];
  const maxQty = selectedType ? Math.min(4, selectedType.available_quantity) : 0;
  const unitPrice = selectedType?.price || 0;
  const total = unitPrice * quantity;

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View
        className="bg-white px-4 pb-4 flex-row items-center border-b border-gray-100"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Pressable onPress={() => router.back()} className="mr-3">
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </Pressable>
        <Text className="text-xl font-bold text-gray-900">Checkout</Text>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 16 }}>
        {/* Event info */}
        <View className="bg-white rounded-xl p-4 mb-4" style={{ elevation: 1 }}>
          <Text className="text-lg font-bold text-gray-900 mb-1">{event.name}</Text>
          <Text className="text-gray-500 text-sm">{event.venue} — {event.city}, {event.state}</Text>
          <Text className="text-gray-500 text-sm mt-1">{formatDate(event.event_date)}</Text>
        </View>

        {/* Ticket type selection */}
        {ticketTypes.length > 0 && (
          <View className="bg-white rounded-xl p-4 mb-4" style={{ elevation: 1 }}>
            <Text className="text-lg font-bold text-gray-900 mb-3">Tipo de Ingresso</Text>
            {ticketTypes.map(tt => {
              const isSoldOut = tt.available_quantity <= 0;
              const isSelected = selectedType?.id === tt.id;
              return (
                <Pressable
                  key={tt.id}
                  onPress={() => {
                    if (!isSoldOut) {
                      setSelectedType(tt);
                      setQuantity(1);
                    }
                  }}
                  disabled={isSoldOut}
                  className={`p-4 rounded-xl border-2 mb-3 ${
                    isSelected
                      ? 'border-violet-500 bg-violet-50'
                      : isSoldOut
                      ? 'border-gray-200 opacity-50'
                      : 'border-gray-200'
                  }`}
                >
                  <View className="flex-row justify-between items-center">
                    <View className="flex-1 mr-3">
                      <Text className="font-semibold text-gray-900">{tt.name}</Text>
                      {tt.description ? (
                        <Text className="text-gray-500 text-sm mt-1">{tt.description}</Text>
                      ) : null}
                      <Text className="text-xs text-gray-400 mt-1">
                        {isSoldOut ? 'Esgotado' : `${tt.available_quantity} disponíveis`}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-lg font-bold text-violet-600">{formatPrice(tt.price)}</Text>
                      {isSelected && (
                        <Text className="text-xs text-violet-600 font-medium">Selecionado</Text>
                      )}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Quantity picker */}
        {selectedType && (
          <View className="bg-white rounded-xl p-4 mb-4" style={{ elevation: 1 }}>
            <Text className="text-lg font-bold text-gray-900 mb-4">Quantidade</Text>
            <View className="flex-row items-center justify-center mb-4">
              <Pressable
                onPress={() => setQuantity(q => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className={`w-10 h-10 rounded-full border border-gray-300 items-center justify-center ${quantity <= 1 ? 'opacity-40' : ''}`}
              >
                <Text className="text-lg font-bold text-gray-700">-</Text>
              </Pressable>
              <Text className="text-2xl font-bold text-gray-900 mx-6">{quantity}</Text>
              <Pressable
                onPress={() => setQuantity(q => Math.min(maxQty, q + 1))}
                disabled={quantity >= maxQty}
                className={`w-10 h-10 rounded-full border border-gray-300 items-center justify-center ${quantity >= maxQty ? 'opacity-40' : ''}`}
              >
                <Text className="text-lg font-bold text-gray-700">+</Text>
              </Pressable>
            </View>
            <Text className="text-center text-sm text-gray-400 mb-4">Máximo {maxQty} por compra</Text>

            <View className="border-t border-gray-200 pt-4">
              <View className="flex-row justify-between mb-2">
                <Text className="text-gray-600">{quantity}x {selectedType.name}</Text>
                <Text className="text-gray-600">{formatPrice(unitPrice)} cada</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-xl font-bold text-gray-900">Total</Text>
                <Text className="text-xl font-bold text-violet-600">{formatPrice(total)}</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom actions */}
      <View
        className="px-4 py-4 bg-white border-t border-gray-100"
        style={{ paddingBottom: insets.bottom + 8 }}
      >
        <View className="flex-row gap-3">
          <Pressable
            onPress={() => handleAddToCart(false)}
            disabled={!selectedType}
            className="flex-row items-center justify-center px-4 py-3 rounded-lg border-2 border-violet-300"
            style={{ opacity: !selectedType ? 0.5 : 1 }}
          >
            <Ionicons name="arrow-back" size={18} color="#534AB7" />
            <Text className="text-violet-600 font-semibold ml-1">Continuar</Text>
          </Pressable>
          <View className="flex-1">
            <Button
              onPress={() => handleAddToCart(true)}
              disabled={!selectedType}
            >
              {`Carrinho — ${formatPrice(total)}`}
            </Button>
          </View>
        </View>
      </View>
    </View>
  );
}

import { useState, useEffect } from 'react';
import { View, Text, ScrollView, Image, Share, Pressable, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, type Event, APIError } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatDate, formatPrice } from '@/lib/utils';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [event, setEvent] = useState<Event | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Waitlist state
  const [waitlistCount, setWaitlistCount] = useState(0);
  const [waitlistPosition, setWaitlistPosition] = useState<number | null>(null);
  const [waitlistLoading, setWaitlistLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const data = await api.events.getById(id);
        setEvent(data.event);

        // If sold out, fetch waitlist info
        if (data.event.available_tickets <= 0) {
          api.waitlist.getCount(id).then(d => setWaitlistCount(d.count)).catch(() => {});
          if (user) {
            api.waitlist.getPosition(id).then(d => setWaitlistPosition(d.position)).catch(() => setWaitlistPosition(null));
          }
        }
      } catch {
        showToast('Erro ao carregar evento', 'error');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [id]);

  const handleShare = async () => {
    if (!event) return;
    try {
      await Share.share({
        message: `Confira o evento "${event.name}" no Ticketify!`,
      });
    } catch {
      // User cancelled
    }
  };

  const handleJoinWaitlist = async () => {
    if (!id) return;
    setWaitlistLoading(true);
    try {
      const data = await api.waitlist.join(id);
      setWaitlistPosition(data.position);
      setWaitlistCount(prev => prev + 1);
      showToast('Você entrou na lista de espera!');
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao entrar na fila', 'error');
    } finally {
      setWaitlistLoading(false);
    }
  };

  const handleLeaveWaitlist = async () => {
    if (!id) return;
    setWaitlistLoading(true);
    try {
      await api.waitlist.leave(id);
      setWaitlistPosition(null);
      setWaitlistCount(prev => Math.max(0, prev - 1));
      showToast('Você saiu da lista de espera');
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao sair da fila', 'error');
    } finally {
      setWaitlistLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <Skeleton className="w-full h-56" />
        <View className="p-6">
          <Skeleton className="w-24 h-6 mb-3" />
          <Skeleton className="w-64 h-8 mb-2" />
          <Skeleton className="w-40 h-5 mb-4" />
          <Skeleton className="w-full h-24 mb-4" />
          <Skeleton className="w-32 h-8" />
        </View>
      </View>
    );
  }

  if (!event) {
    return (
      <View className="flex-1 bg-white items-center justify-center" style={{ paddingTop: insets.top }}>
        <Text className="text-gray-400 text-lg">Evento não encontrado</Text>
        <Pressable onPress={() => router.back()} className="mt-4">
          <Text className="text-violet-600 font-semibold">Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const soldOut = event.available_tickets <= 0;
  const categoryLabels: Record<string, string> = {
    SHOW: 'Shows e Música', TEATRO: 'Teatro', ESPORTES: 'Esportes',
    FESTAS: 'Festas e Baladas', STAND_UP: 'Stand-Up Comedy', FESTIVAL: 'Festivais',
    CONFERENCIA: 'Conferências', WORKSHOP: 'Workshops', PALESTRA: 'Palestras',
    CURSO: 'Cursos', INFANTIL: 'Infantil', GASTRONOMIA: 'Gastronomia',
    EXPOSICAO: 'Exposições e Arte', RELIGIOSO: 'Religioso', CARNAVAL: 'Carnaval',
    BALADA: 'Balada', OUTRO: 'Outros',
  };

  return (
    <View className="flex-1 bg-white">
      <ScrollView>
        {/* Hero */}
        {event.image_url ? (
          <Image source={{ uri: event.image_url }} className="w-full h-56" resizeMode="cover" />
        ) : (
          <View className="w-full h-56 bg-violet-500" />
        )}

        {/* Back + Share overlay */}
        <View
          className="absolute flex-row justify-between w-full px-4"
          style={{ top: insets.top + 8 }}
        >
          <Pressable
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full bg-white/90 items-center justify-center"
            style={{ elevation: 2 }}
          >
            <Ionicons name="arrow-back" size={22} color="#111827" />
          </Pressable>
          <Pressable
            onPress={handleShare}
            className="w-10 h-10 rounded-full bg-white/90 items-center justify-center"
            style={{ elevation: 2 }}
          >
            <Ionicons name="share-outline" size={22} color="#111827" />
          </Pressable>
        </View>

        <View className="p-6">
          {/* Category badge */}
          <View className="bg-violet-100 self-start px-3 py-1 rounded-full mb-3">
            <Text className="text-violet-700 text-xs font-medium">
              {categoryLabels[event.category] || event.category}
            </Text>
          </View>

          {/* Title */}
          <Text className="text-2xl font-bold text-gray-900 mb-2">{event.name}</Text>

          {/* Date and venue */}
          <View className="flex-row items-center mb-2">
            <Ionicons name="calendar-outline" size={16} color="#6b7280" />
            <Text className="text-gray-600 ml-2">{formatDate(event.event_date)}</Text>
          </View>
          <View className="flex-row items-center mb-2">
            <Ionicons name="location-outline" size={16} color="#6b7280" />
            <Text className="text-gray-600 ml-2">{event.venue}</Text>
          </View>
          <View className="flex-row items-center mb-4">
            <Ionicons name="map-outline" size={16} color="#6b7280" />
            <Text className="text-gray-600 ml-2">{event.city} - {event.state}</Text>
          </View>

          {/* Description */}
          <Text className="text-gray-700 leading-6 mb-6">{event.description}</Text>

          {/* Ticket types */}
          {event.ticket_types && event.ticket_types.length > 0 ? (
            <View className="mb-6">
              <Text className="text-lg font-bold text-gray-900 mb-3">Ingressos</Text>
              {event.ticket_types
                .filter(t => t.is_active)
                .sort((a, b) => a.sort_order - b.sort_order)
                .map(tt => (
                  <View
                    key={tt.id}
                    className="border border-gray-200 rounded-xl p-4 mb-3"
                  >
                    <View className="flex-row justify-between items-center">
                      <View className="flex-1 mr-4">
                        <Text className="font-semibold text-gray-900">{tt.name}</Text>
                        {tt.description ? (
                          <Text className="text-gray-500 text-sm mt-1">{tt.description}</Text>
                        ) : null}
                        <Text className="text-xs text-gray-400 mt-1">
                          {tt.available_quantity} disponíveis
                        </Text>
                      </View>
                      <Text className="text-lg font-bold text-violet-600">
                        {formatPrice(tt.price)}
                      </Text>
                    </View>
                  </View>
                ))}
            </View>
          ) : (
            <View className="mb-6">
              <Text className="text-2xl font-bold text-violet-600">{formatPrice(event.price)}</Text>
            </View>
          )}

          {/* Waitlist section (when sold out) */}
          {soldOut && (
            <View className="bg-gray-50 rounded-xl p-4 mb-4">
              <View className="flex-row items-center mb-3">
                <Ionicons name="people-outline" size={20} color="#6b7280" />
                <Text className="text-gray-700 ml-2 font-medium">Lista de Espera</Text>
                <View className="bg-gray-200 px-2 py-0.5 rounded-full ml-2">
                  <Text className="text-xs text-gray-600">{waitlistCount} na fila</Text>
                </View>
              </View>

              {waitlistPosition !== null ? (
                <View>
                  <View className="bg-violet-50 rounded-lg p-3 mb-3">
                    <Text className="text-violet-700 text-center font-medium">
                      Você está na posição #{waitlistPosition}
                    </Text>
                  </View>
                  <Button variant="secondary" onPress={handleLeaveWaitlist} loading={waitlistLoading}>
                    Sair da Lista
                  </Button>
                </View>
              ) : (
                <Button onPress={handleJoinWaitlist} loading={waitlistLoading}>
                  Entrar na Lista de Espera
                </Button>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View
        className="px-6 py-4 bg-white border-t border-gray-100"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        {soldOut ? (
          <View className="bg-gray-100 rounded-lg py-3 items-center">
            <Text className="text-gray-500 font-semibold">Esgotado</Text>
          </View>
        ) : (
          <Button onPress={() => router.push({ pathname: '/events/checkout', params: { eventId: id } })}>
            Comprar Ingresso
          </Button>
        )}
      </View>
    </View>
  );
}

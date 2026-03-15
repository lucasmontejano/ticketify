import { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { api, type Ticket, APIError } from '@/lib/api-client';
import { useToast } from '@/contexts/ToastContext';
import { formatDate } from '@/lib/utils';
import Skeleton from '@/components/ui/Skeleton';
import Button from '@/components/ui/Button';

function getTicketStatus(ticket: Ticket): { label: string; color: string; bgColor: string; icon: string } {
  if (ticket.is_used) {
    return { label: 'Utilizado', color: '#6b7280', bgColor: '#f3f4f6', icon: 'checkmark-done' };
  }
  if (ticket.is_transferred) {
    return { label: 'Transferido', color: '#6b7280', bgColor: '#f3f4f6', icon: 'swap-horizontal' };
  }
  if (ticket.event?.event_date && new Date(ticket.event.event_date) < new Date()) {
    return { label: 'Expirado', color: '#9ca3af', bgColor: '#f3f4f6', icon: 'time' };
  }
  return { label: 'Ativo', color: '#16a34a', bgColor: '#dcfce7', icon: 'checkmark-circle' };
}

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const data = await api.tickets.getById(id);
        setTicket(data.ticket);
      } catch {
        showToast('Erro ao carregar ingresso', 'error');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [id]);

  if (isLoading) {
    return (
      <View className="flex-1 bg-gray-50" style={{ paddingTop: insets.top }}>
        <View className="p-6">
          <Skeleton className="w-full h-64 mb-4" />
          <Skeleton className="w-48 h-6 mb-2" />
          <Skeleton className="w-32 h-5 mb-4" />
          <Skeleton className="w-full h-20" />
        </View>
      </View>
    );
  }

  if (!ticket) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center" style={{ paddingTop: insets.top }}>
        <Text className="text-gray-400 text-lg">Ingresso não encontrado</Text>
        <Pressable onPress={() => router.back()} className="mt-4">
          <Text className="text-violet-600 font-semibold">Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const status = getTicketStatus(ticket);
  const qrData = `TICKETIFY:${ticket.id}:${ticket.code}`;
  const isActive = status.label === 'Ativo';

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
        <Text className="text-xl font-bold text-gray-900 flex-1">Ingresso</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* QR Code Card */}
        <View className="bg-white rounded-2xl p-6 items-center" style={{ elevation: 2 }}>
          {/* Status badge */}
          <View
            className="px-4 py-1.5 rounded-full mb-5 flex-row items-center"
            style={{ backgroundColor: status.bgColor }}
          >
            <Ionicons name={status.icon as any} size={16} color={status.color} />
            <Text className="ml-1.5 font-semibold text-sm" style={{ color: status.color }}>
              {status.label}
            </Text>
          </View>

          {/* QR Code */}
          <View className="bg-white p-4 rounded-xl border-2 border-gray-100 mb-4">
            <QRCode
              value={qrData}
              size={200}
              color={isActive ? '#111827' : '#d1d5db'}
              backgroundColor="#ffffff"
            />
          </View>

          {/* Instruction */}
          {isActive && (
            <Text className="text-sm text-violet-600 font-semibold mt-3 mb-1 text-center">
              Apresente este QR code na entrada
            </Text>
          )}

          {/* Code */}
          <Text className="text-sm text-gray-400 font-mono">
            #{ticket.code}
          </Text>
        </View>

        {/* Event Info */}
        <View className="bg-white rounded-2xl p-5 mt-4" style={{ elevation: 2 }}>
          <Text className="text-lg font-bold text-gray-900 mb-3">
            {ticket.event?.name || 'Evento'}
          </Text>

          {ticket.event?.event_date && (
            <View className="flex-row items-center mb-2">
              <Ionicons name="calendar-outline" size={18} color="#534AB7" />
              <Text className="text-gray-700 ml-2">{formatDate(ticket.event.event_date)}</Text>
            </View>
          )}

          {ticket.event?.venue && (
            <View className="flex-row items-center mb-2">
              <Ionicons name="location-outline" size={18} color="#534AB7" />
              <Text className="text-gray-700 ml-2">{ticket.event.venue}</Text>
            </View>
          )}

          {(ticket.event?.city || ticket.event?.state) && (
            <View className="flex-row items-center">
              <Ionicons name="map-outline" size={18} color="#534AB7" />
              <Text className="text-gray-700 ml-2">
                {[ticket.event.city, ticket.event.state].filter(Boolean).join(' - ')}
              </Text>
            </View>
          )}
        </View>

        {/* Ticket Metadata */}
        <View className="bg-white rounded-2xl p-5 mt-4" style={{ elevation: 2 }}>
          <Text className="text-base font-bold text-gray-900 mb-3">Detalhes</Text>

          <View className="flex-row justify-between py-2 border-b border-gray-100">
            <Text className="text-gray-500">Tipo</Text>
            <Text className="text-gray-900 font-medium">{ticket.ticket_type_name || 'Ingresso'}</Text>
          </View>

          <View className="flex-row justify-between py-2 border-b border-gray-100">
            <Text className="text-gray-500">Codigo</Text>
            <Text className="text-gray-900 font-medium">#{ticket.code.slice(0, 12)}</Text>
          </View>

          <View className="flex-row justify-between py-2 border-b border-gray-100">
            <Text className="text-gray-500">Comprado em</Text>
            <Text className="text-gray-900 font-medium">{formatDate(ticket.created_at)}</Text>
          </View>

          {ticket.is_used && ticket.used_at && (
            <View className="flex-row justify-between py-2 border-b border-gray-100">
              <Text className="text-gray-500">Utilizado em</Text>
              <Text className="text-gray-900 font-medium">{formatDate(ticket.used_at)}</Text>
            </View>
          )}

          <View className="flex-row justify-between py-2">
            <Text className="text-gray-500">Pedido</Text>
            <Text className="text-gray-900 font-medium">#{ticket.order_id.slice(0, 8)}</Text>
          </View>
        </View>

        {/* Transfer button */}
        {isActive && (
          <View className="mt-4">
            <Button
              variant="secondary"
              onPress={() => router.push(`/tickets/${ticket.id}/transfer`)}
            >
              Transferir Ingresso
            </Button>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

import { View, Text, Image, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import type { Event } from '@/lib/api-client';
import { formatDate, formatPrice } from '@/lib/utils';

const categoryLabels: Record<string, string> = {
  SHOW: 'Shows e Música',
  TEATRO: 'Teatro',
  ESPORTES: 'Esportes',
  FESTAS: 'Festas e Baladas',
  STAND_UP: 'Stand-Up Comedy',
  FESTIVAL: 'Festivais',
  CONFERENCIA: 'Conferências',
  WORKSHOP: 'Workshops',
  PALESTRA: 'Palestras',
  CURSO: 'Cursos',
  INFANTIL: 'Infantil',
  GASTRONOMIA: 'Gastronomia',
  EXPOSICAO: 'Exposições e Arte',
  RELIGIOSO: 'Religioso',
  CARNAVAL: 'Carnaval',
  BALADA: 'Balada',
  OUTRO: 'Outros',
};

const categoryColors: Record<string, string> = {
  SHOW: 'bg-violet-100 text-violet-700',
  TEATRO: 'bg-purple-100 text-purple-700',
  ESPORTES: 'bg-green-100 text-green-700',
  FESTAS: 'bg-pink-100 text-pink-700',
  STAND_UP: 'bg-yellow-100 text-yellow-700',
  FESTIVAL: 'bg-orange-100 text-orange-700',
  CONFERENCIA: 'bg-amber-100 text-amber-700',
  WORKSHOP: 'bg-teal-100 text-teal-700',
  PALESTRA: 'bg-blue-100 text-blue-700',
  CURSO: 'bg-indigo-100 text-indigo-700',
  INFANTIL: 'bg-rose-100 text-rose-700',
  GASTRONOMIA: 'bg-red-100 text-red-700',
  EXPOSICAO: 'bg-cyan-100 text-cyan-700',
  RELIGIOSO: 'bg-slate-100 text-slate-700',
  CARNAVAL: 'bg-fuchsia-100 text-fuchsia-700',
  BALADA: 'bg-pink-100 text-pink-700',
  OUTRO: 'bg-gray-100 text-gray-700',
};

const gradientColors = [
  ['#8b5cf6', '#ec4899'],
  ['#6366f1', '#06b6d4'],
  ['#f59e0b', '#ef4444'],
  ['#22c55e', '#14b8a6'],
  ['#6366f1', '#8b5cf6'],
  ['#f43f5e', '#f59e0b'],
];

export default function EventCard({ event, index = 0 }: { event: Event; index?: number }) {
  const router = useRouter();
  const colors = gradientColors[index % gradientColors.length];
  const soldOut = event.available_tickets <= 0;
  const hasMultipleTypes = event.ticket_types && event.ticket_types.length > 1;
  const badgeClass = categoryColors[event.category] || categoryColors.OUTRO;

  return (
    <Pressable
      onPress={() => router.push(`/events/${event.id}`)}
      className="bg-white rounded-xl overflow-hidden mb-4 shadow-sm"
      style={{ elevation: 2 }}
    >
      {event.image_url ? (
        <Image
          source={{ uri: event.image_url }}
          className="w-full h-44"
          resizeMode="cover"
        />
      ) : (
        <View
          className="w-full h-44"
          style={{ backgroundColor: colors[0] }}
        />
      )}
      <View className="p-4">
        <View className="flex-row items-center justify-between mb-2">
          <View className={`px-2 py-1 rounded ${badgeClass.split(' ')[0]}`}>
            <Text className={`text-xs font-medium ${badgeClass.split(' ')[1]}`}>
              {categoryLabels[event.category] || event.category}
            </Text>
          </View>
          <Text className="text-xs text-gray-500">{formatDate(event.event_date)}</Text>
        </View>
        <Text className="font-bold text-lg text-gray-900 mb-1" numberOfLines={1}>
          {event.name}
        </Text>
        <Text className="text-sm text-gray-500 mb-3">
          {event.city} - {event.state}
        </Text>
        <View className="flex-row items-center justify-between">
          <View>
            {hasMultipleTypes && (
              <Text className="text-xs text-gray-400">A partir de</Text>
            )}
            <Text className="text-lg font-bold text-violet-600">
              {formatPrice(event.price)}
            </Text>
          </View>
          {soldOut ? (
            <Text className="text-sm font-medium text-red-500">Esgotado</Text>
          ) : (
            <View className="bg-violet-600 rounded-lg px-4 py-2">
              <Text className="text-white text-sm font-semibold">Ver Mais</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

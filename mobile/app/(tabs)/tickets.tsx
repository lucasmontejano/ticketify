import { useState, useEffect, useMemo } from 'react';
import { View, Text, FlatList, Pressable, RefreshControl, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, type Ticket } from '@/lib/api-client';
import { useToast } from '@/contexts/ToastContext';
import Skeleton from '@/components/ui/Skeleton';

type TicketFilter = 'ALL' | 'UPCOMING' | 'PAST' | 'USED';

const filterOptions: { key: TicketFilter; label: string }[] = [
  { key: 'ALL', label: 'Todos' },
  { key: 'UPCOMING', label: 'Próximos' },
  { key: 'PAST', label: 'Passados' },
  { key: 'USED', label: 'Utilizados' },
];

function getTicketStatus(ticket: Ticket): { label: string; bg: string; text: string } {
  if (ticket.is_used) return { label: 'Utilizado', bg: 'bg-gray-100', text: 'text-gray-600' };
  if (ticket.event?.event_date && new Date(ticket.event.event_date) < new Date()) {
    return { label: 'Evento realizado', bg: 'bg-gray-100', text: 'text-gray-600' };
  }
  return { label: 'Ativo', bg: 'bg-green-100', text: 'text-green-700' };
}

function TicketCard({ ticket }: { ticket: Ticket }) {
  const router = useRouter();
  const status = getTicketStatus(ticket);
  const eventDate = ticket.event?.event_date
    ? new Date(ticket.event.event_date).toLocaleDateString('pt-BR', {
        day: '2-digit', month: 'short', year: 'numeric',
      })
    : '';
  const location = [ticket.event?.venue, ticket.event?.city].filter(Boolean).join(', ');

  return (
    <Pressable
      onPress={() => router.push(`/tickets/${ticket.id}`)}
      className="bg-white rounded-xl p-4 mb-3"
      style={{ elevation: 1 }}
    >
      <View className="flex-row">
        <View className="w-12 h-12 rounded-lg bg-violet-100 items-center justify-center mr-3">
          <Ionicons name="qr-code-outline" size={24} color="#7c3aed" />
        </View>
        <View className="flex-1">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 mr-2">
              <Text className="font-bold text-gray-900" numberOfLines={1}>
                {ticket.event?.name || 'Evento'}
              </Text>
              {eventDate ? (
                <Text className="text-sm text-violet-600 font-medium">{eventDate}</Text>
              ) : null}
              {location ? (
                <Text className="text-sm text-gray-500" numberOfLines={1}>{location}</Text>
              ) : null}
            </View>
            <View className={`px-3 py-1 rounded-full ${status.bg}`}>
              <Text className={`text-xs font-medium ${status.text}`}>{status.label}</Text>
            </View>
          </View>
          <View className="flex-row items-center mt-2">
            <Ionicons name="ticket-outline" size={14} color="#9ca3af" />
            <Text className="text-sm text-gray-500 ml-1">
              {ticket.ticket_type_name || 'Ingresso'}
            </Text>
            <Text className="text-sm text-gray-400 ml-3">
              #{ticket.code.slice(0, 8)}
            </Text>
            <View className="flex-1" />
            <Ionicons name="chevron-forward" size={16} color="#9ca3af" />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export default function TicketsScreen() {
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<TicketFilter>('ALL');

  const fetchTickets = async () => {
    try {
      const data = await api.tickets.listMine({ per_page: 50 });
      setTickets(data.tickets || []);
    } catch {
      showToast('Erro ao carregar ingressos', 'error');
    }
  };

  useEffect(() => {
    (async () => {
      await fetchTickets();
      setIsLoading(false);
    })();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTickets();
    setRefreshing(false);
  };

  const filteredTickets = useMemo(() => {
    const now = new Date();
    let result = tickets;

    switch (filter) {
      case 'UPCOMING':
        result = result.filter(t => !t.is_used && t.event?.event_date && new Date(t.event.event_date) >= now);
        break;
      case 'PAST':
        result = result.filter(t => !t.is_used && t.event?.event_date && new Date(t.event.event_date) < now);
        break;
      case 'USED':
        result = result.filter(t => t.is_used);
        break;
    }

    if (search.trim()) {
      const term = search.trim().toLowerCase();
      result = result.filter(t =>
        (t.event?.name && t.event.name.toLowerCase().includes(term)) ||
        (t.event?.venue && t.event.venue.toLowerCase().includes(term)) ||
        t.code.toLowerCase().includes(term)
      );
    }

    return result;
  }, [tickets, filter, search]);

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
            placeholder="Buscar por evento ou código..."
            value={search}
            onChangeText={setSearch}
            className="flex-1 ml-2 text-gray-900"
            placeholderTextColor="#9ca3af"
          />
        </View>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={filterOptions}
          keyExtractor={f => f.key}
          renderItem={({ item: f }) => (
            <Pressable
              onPress={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-full mr-2 ${
                filter === f.key ? 'bg-violet-600' : 'bg-gray-100'
              }`}
            >
              <Text className={`text-sm font-medium ${
                filter === f.key ? 'text-white' : 'text-gray-700'
              }`}>
                {f.label}
              </Text>
            </Pressable>
          )}
        />
      </View>

      {tickets.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center mb-4">
            <Ionicons name="ticket-outline" size={32} color="#9ca3af" />
          </View>
          <Text className="text-xl font-bold text-gray-900 mb-2">Nenhum ingresso</Text>
          <Text className="text-gray-500 text-center">Seus ingressos confirmados aparecerão aqui.</Text>
        </View>
      ) : filteredTickets.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-gray-500">Nenhum ingresso com os filtros selecionados.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredTickets}
          keyExtractor={t => t.id}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7c3aed']} />}
          renderItem={({ item }) => <TicketCard ticket={item} />}
        />
      )}
    </View>
  );
}

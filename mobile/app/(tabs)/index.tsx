import { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, FlatList, RefreshControl, ActivityIndicator, TextInput, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import EventCard from '@/components/events/EventCard';
import Skeleton from '@/components/ui/Skeleton';
import { api, type Event } from '@/lib/api-client';
import { useToast } from '@/contexts/ToastContext';

const categories = [
  { key: '', label: 'Todos' },
  { key: 'SHOW', label: 'Shows' },
  { key: 'TEATRO', label: 'Teatro' },
  { key: 'ESPORTES', label: 'Esportes' },
  { key: 'FESTAS', label: 'Festas' },
  { key: 'STAND_UP', label: 'Stand-Up' },
  { key: 'FESTIVAL', label: 'Festivais' },
  { key: 'CONFERENCIA', label: 'Conferências' },
  { key: 'WORKSHOP', label: 'Workshops' },
  { key: 'PALESTRA', label: 'Palestras' },
  { key: 'CURSO', label: 'Cursos' },
  { key: 'INFANTIL', label: 'Infantil' },
  { key: 'GASTRONOMIA', label: 'Gastronomia' },
  { key: 'EXPOSICAO', label: 'Exposições' },
  { key: 'RELIGIOSO', label: 'Religioso' },
  { key: 'CARNAVAL', label: 'Carnaval' },
  { key: 'BALADA', label: 'Balada' },
  { key: 'OUTRO', label: 'Outros' },
];

export default function EventsScreen() {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [showPast, setShowPast] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const { showToast } = useToast();
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchEvents = useCallback(async (pageNum: number, append = false) => {
    try {
      const data = await api.events.list({
        page: pageNum,
        category: category || undefined,
        search: search.trim() || undefined,
        past: showPast || undefined,
      });
      const newEvents = data.events || [];
      if (append) {
        setEvents(prev => [...prev, ...newEvents]);
      } else {
        setEvents(newEvents);
      }
      setHasMore(newEvents.length >= (data.per_page || 10));
    } catch {
      showToast('Erro ao carregar eventos', 'error');
    }
  }, [category, search, showPast]);

  // Initial load and filter changes
  useEffect(() => {
    setIsLoading(true);
    setPage(1);
    setHasMore(true);
    fetchEvents(1).finally(() => setIsLoading(false));
  }, [category, showPast]);

  // Debounced search
  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      setIsLoading(true);
      setPage(1);
      setHasMore(true);
      fetchEvents(1).finally(() => setIsLoading(false));
    }, 400);
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [search]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setPage(1);
    setHasMore(true);
    await fetchEvents(1);
    setIsRefreshing(false);
  };

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    const nextPage = page + 1;
    await fetchEvents(nextPage, true);
    setPage(nextPage);
    setIsLoadingMore(false);
  };

  const renderHeader = () => (
    <View className="bg-white px-4 pb-3 border-b border-gray-100 mb-4">
      {/* Search bar */}
      <View className="flex-row items-center bg-gray-100 rounded-xl px-3 py-2 mb-3">
        <Ionicons name="search-outline" size={18} color="#9ca3af" />
        <TextInput
          placeholder="Buscar eventos..."
          value={search}
          onChangeText={setSearch}
          className="flex-1 ml-2 text-gray-900"
          placeholderTextColor="#9ca3af"
        />
        {search ? (
          <Pressable onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color="#9ca3af" />
          </Pressable>
        ) : null}
      </View>

      {/* Category pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
        {categories.map(c => (
          <Pressable
            key={c.key}
            onPress={() => setCategory(c.key)}
            className={`px-4 py-2 rounded-full mr-2 ${
              category === c.key ? 'bg-violet-600' : 'bg-gray-100'
            }`}
          >
            <Text className={`text-sm font-medium ${
              category === c.key ? 'text-white' : 'text-gray-700'
            }`}>
              {c.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Past events toggle */}
      <Pressable
        onPress={() => setShowPast(!showPast)}
        className="flex-row items-center py-1"
      >
        <Ionicons
          name={showPast ? 'checkbox' : 'square-outline'}
          size={20}
          color={showPast ? '#534AB7' : '#9ca3af'}
        />
        <Text className={`ml-2 text-sm ${showPast ? 'text-violet-600 font-medium' : 'text-gray-500'}`}>
          Ver Anteriores
        </Text>
      </Pressable>
    </View>
  );

  if (isLoading) {
    return (
      <View className="flex-1 bg-gray-50">
        {renderHeader()}
        <View className="px-4">
          {[0, 1, 2].map(i => (
            <View key={i} className="bg-white rounded-xl overflow-hidden mb-4" style={{ elevation: 2 }}>
              <Skeleton className="w-full h-44" />
              <View className="p-4">
                <Skeleton className="w-20 h-5 mb-2" />
                <Skeleton className="w-48 h-6 mb-2" />
                <Skeleton className="w-32 h-4 mb-3" />
                <View className="flex-row justify-between">
                  <Skeleton className="w-24 h-6" />
                  <Skeleton className="w-20 h-8" />
                </View>
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <FlatList
      data={events}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => <EventCard event={item} index={index} />}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
      style={{ backgroundColor: '#f9fafb' }}
      ListHeaderComponent={renderHeader}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          colors={['#534AB7']}
          tintColor="#534AB7"
        />
      }
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.3}
      ListFooterComponent={
        isLoadingMore ? (
          <View className="py-4 items-center">
            <ActivityIndicator size="small" color="#534AB7" />
          </View>
        ) : null
      }
      ListEmptyComponent={
        <View className="flex-1 items-center justify-center py-20">
          <Text className="text-gray-400 text-lg">Nenhum evento encontrado</Text>
          <Text className="text-gray-400 text-sm mt-1">Puxe para atualizar</Text>
        </View>
      }
    />
  );
}

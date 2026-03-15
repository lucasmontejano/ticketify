import { useState, useRef } from 'react';
import { View, Text, Dimensions, FlatList, type ViewToken } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Button from '@/components/ui/Button';

const { width } = Dimensions.get('window');

const slides = [
  {
    icon: 'calendar' as const,
    title: 'Descubra Eventos',
    description: 'Encontre shows, festivais, workshops e muito mais perto de você.',
    color: '#534AB7',
    bg: '#EEEDFE',
  },
  {
    icon: 'shield-checkmark' as const,
    title: 'Compre com Segurança',
    description: 'Pagamento via Mercado Pago com proteção antifraude integrada.',
    color: '#16a34a',
    bg: '#dcfce7',
  },
  {
    icon: 'qr-code' as const,
    title: 'Ingresso Digital',
    description: 'Acesse seu QR Code direto no app. Sem filas, sem papel.',
    color: '#2563eb',
    bg: '#dbeafe',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems[0]) {
        setCurrentIndex(viewableItems[0].index || 0);
      }
    }
  ).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const handleFinish = async () => {
    await AsyncStorage.setItem('onboarding_complete', 'true');
    router.replace('/(auth)/login');
  };

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      handleFinish();
    }
  };

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <FlatList
        ref={flatListRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => (
          <View style={{ width }} className="flex-1 items-center justify-center px-8">
            <View
              className="w-28 h-28 rounded-full items-center justify-center mb-8"
              style={{ backgroundColor: item.bg }}
            >
              <Ionicons name={item.icon} size={56} color={item.color} />
            </View>
            <Text className="text-2xl font-bold text-gray-900 mb-3 text-center">
              {item.title}
            </Text>
            <Text className="text-gray-500 text-center text-base leading-6">
              {item.description}
            </Text>
          </View>
        )}
      />

      {/* Dots */}
      <View className="flex-row items-center justify-center mb-6">
        {slides.map((_, i) => (
          <View
            key={i}
            className="mx-1 rounded-full"
            style={{
              width: currentIndex === i ? 24 : 8,
              height: 8,
              backgroundColor: currentIndex === i ? '#534AB7' : '#d1d5db',
            }}
          />
        ))}
      </View>

      {/* Buttons */}
      <View className="px-6 pb-4">
        <Button onPress={handleNext}>
          {currentIndex === slides.length - 1 ? 'Começar' : 'Próximo'}
        </Button>
        {currentIndex < slides.length - 1 && (
          <Button variant="secondary" onPress={handleFinish} className="mt-3">
            Pular
          </Button>
        )}
      </View>
    </View>
  );
}

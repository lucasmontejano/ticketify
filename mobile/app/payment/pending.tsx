import { useState, useEffect, useRef } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api-client';
import Button from '@/components/ui/Button';

export default function PaymentPendingScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<string>('PENDING');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!orderId) return;

    const checkStatus = async () => {
      try {
        const data = await api.orders.getStatus(orderId);
        setStatus(data.status);

        if (data.status === 'PAID' || data.status === 'CONFIRMED') {
          if (intervalRef.current) clearInterval(intervalRef.current);
          router.replace('/payment/success');
        } else if (data.status === 'CANCELLED' || data.status === 'EXPIRED') {
          if (intervalRef.current) clearInterval(intervalRef.current);
          router.replace('/payment/failure');
        }
      } catch {
        // Keep polling
      }
    };

    checkStatus();
    intervalRef.current = setInterval(checkStatus, 10000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [orderId]);

  return (
    <View
      className="flex-1 bg-white items-center justify-center px-6"
      style={{ paddingTop: insets.top }}
    >
      <View className="w-20 h-20 rounded-full bg-amber-100 items-center justify-center mb-6">
        <Ionicons name="time" size={44} color="#d97706" />
      </View>

      <Text className="text-2xl font-bold text-gray-900 mb-2 text-center">
        Pagamento Pendente
      </Text>
      <Text className="text-gray-500 text-center mb-6">
        Estamos aguardando a confirmação do seu pagamento. Isso pode levar alguns instantes.
      </Text>

      <View className="flex-row items-center mb-8">
        <ActivityIndicator size="small" color="#d97706" />
        <Text className="text-amber-600 ml-2 text-sm">Verificando status...</Text>
      </View>

      <View className="w-full gap-3">
        <Button variant="secondary" onPress={() => router.replace('/(tabs)/orders')}>
          Ver Pedidos
        </Button>
      </View>
    </View>
  );
}

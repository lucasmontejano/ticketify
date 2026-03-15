import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from '@/components/ui/Button';

export default function PaymentSuccessScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-white items-center justify-center px-6"
      style={{ paddingTop: insets.top }}
    >
      <View className="w-20 h-20 rounded-full bg-green-100 items-center justify-center mb-6">
        <Ionicons name="checkmark" size={44} color="#16a34a" />
      </View>

      <Text className="text-2xl font-bold text-gray-900 mb-2 text-center">
        Pagamento Confirmado!
      </Text>
      <Text className="text-gray-500 text-center mb-8">
        Seu pagamento foi processado com sucesso. Seus ingressos já estão disponíveis.
      </Text>

      <View className="w-full gap-3">
        <Button onPress={() => router.replace('/(tabs)/tickets')}>
          Ver Meus Ingressos
        </Button>
        <Button variant="secondary" onPress={() => router.replace('/(tabs)/orders')}>
          Ver Pedidos
        </Button>
      </View>
    </View>
  );
}

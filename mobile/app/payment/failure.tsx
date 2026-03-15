import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from '@/components/ui/Button';

export default function PaymentFailureScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-white items-center justify-center px-6"
      style={{ paddingTop: insets.top }}
    >
      <View className="w-20 h-20 rounded-full bg-red-100 items-center justify-center mb-6">
        <Ionicons name="close" size={44} color="#dc2626" />
      </View>

      <Text className="text-2xl font-bold text-gray-900 mb-2 text-center">
        Pagamento Falhou
      </Text>
      <Text className="text-gray-500 text-center mb-8">
        Não foi possível processar seu pagamento. Você pode tentar novamente a partir dos seus pedidos.
      </Text>

      <View className="w-full gap-3">
        <Button onPress={() => router.replace('/(tabs)/orders')}>
          Tentar Novamente
        </Button>
        <Button variant="secondary" onPress={() => router.replace('/(tabs)')}>
          Voltar ao Início
        </Button>
      </View>
    </View>
  );
}

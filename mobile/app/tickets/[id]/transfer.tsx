import { useState } from 'react';
import { View, Text, Alert, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, APIError } from '@/lib/api-client';
import { useToast } from '@/contexts/ToastContext';
import { maskCPF, isValidCPF } from '@/lib/utils';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

export default function TransferTicketScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [cpf, setCpf] = useState('');
  const [transferring, setTransferring] = useState(false);

  const handleTransfer = () => {
    const rawCpf = cpf.replace(/[^\d]/g, '');
    if (!isValidCPF(rawCpf)) {
      showToast('CPF inválido', 'error');
      return;
    }

    Alert.alert(
      'Confirmar Transferência',
      `Tem certeza que deseja transferir este ingresso para o CPF ${maskCPF(rawCpf)}? Esta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Transferir',
          style: 'destructive',
          onPress: async () => {
            setTransferring(true);
            try {
              await api.tickets.transfer(id!, rawCpf);
              showToast('Ingresso transferido com sucesso!');
              router.replace('/(tabs)/tickets');
            } catch (err) {
              showToast(err instanceof APIError ? err.message : 'Erro ao transferir', 'error');
            } finally {
              setTransferring(false);
            }
          },
        },
      ]
    );
  };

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
        <Text className="text-xl font-bold text-gray-900">Transferir Ingresso</Text>
      </View>

      <View className="p-6">
        <View className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex-row items-start">
          <Ionicons name="warning-outline" size={20} color="#d97706" style={{ marginTop: 2, marginRight: 8 }} />
          <View className="flex-1">
            <Text className="text-sm font-medium text-amber-800">Atenção</Text>
            <Text className="text-xs text-amber-700 mt-1">
              A transferência é irreversível. O ingresso será vinculado ao CPF informado.
            </Text>
          </View>
        </View>

        <Input
          label="CPF do destinatário"
          value={maskCPF(cpf)}
          onChangeText={t => setCpf(t.replace(/[^\d]/g, ''))}
          placeholder="000.000.000-00"
          keyboardType="number-pad"
          maxLength={14}
        />

        <Button onPress={handleTransfer} loading={transferring} className="mt-4">
          Transferir Ingresso
        </Button>
      </View>
    </View>
  );
}

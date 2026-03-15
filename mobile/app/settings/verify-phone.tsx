import { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, APIError } from '@/lib/api-client';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

export default function VerifyPhoneScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { user, updateUser } = useAuth();

  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  const startCooldown = () => {
    setCooldown(60);
    cooldownRef.current = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) {
          if (cooldownRef.current) clearInterval(cooldownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSend = async () => {
    setSending(true);
    try {
      await api.auth.sendPhoneVerification();
      setSent(true);
      startCooldown();
      showToast('Código enviado por SMS!');
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao enviar SMS', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async () => {
    if (!code.trim()) {
      showToast('Insira o código', 'error');
      return;
    }
    setVerifying(true);
    try {
      await api.auth.verifyPhone(code.trim());
      if (user) {
        updateUser({ ...user, phone_verified: true });
      }
      showToast('Telefone verificado com sucesso!');
      router.back();
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Código inválido', 'error');
    } finally {
      setVerifying(false);
    }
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
        <Text className="text-xl font-bold text-gray-900">Verificar Telefone</Text>
      </View>

      <View className="p-6">
        <View className="items-center mb-6">
          <View className="w-16 h-16 rounded-full bg-violet-100 items-center justify-center mb-4">
            <Ionicons name="call" size={32} color="#7c3aed" />
          </View>
          <Text className="text-gray-700 text-center">
            {user?.phone_number
              ? `Enviaremos um código SMS para ${user.phone_number}`
              : 'Cadastre um número de telefone para verificar'}
          </Text>
        </View>

        {!sent ? (
          <Button onPress={handleSend} loading={sending}>
            Enviar Código SMS
          </Button>
        ) : (
          <View>
            <Input
              label="Código de verificação"
              value={code}
              onChangeText={setCode}
              placeholder="000000"
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
            />

            <Button onPress={handleVerify} loading={verifying} className="mt-2">
              Verificar
            </Button>

            <Pressable
              onPress={handleSend}
              disabled={cooldown > 0 || sending}
              className="mt-4 items-center"
            >
              <Text className={`text-sm ${cooldown > 0 ? 'text-gray-400' : 'text-violet-600 font-medium'}`}>
                {cooldown > 0 ? `Reenviar em ${cooldown}s` : 'Reenviar código'}
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

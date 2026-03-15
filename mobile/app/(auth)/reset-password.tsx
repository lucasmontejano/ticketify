import { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { api, APIError } from '@/lib/api-client';
import { isValidPassword } from '@/lib/utils';
import { Ionicons } from '@expo/vector-icons';

export default function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!password || !confirmPassword) {
      setError('Preencha todos os campos');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas não conferem');
      return;
    }
    if (!isValidPassword(password)) {
      setError('Senha: mín. 8 caracteres, maiúscula, minúscula e número');
      return;
    }
    if (!token) {
      setError('Token de redefinição inválido');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await api.auth.resetPassword(token, password);
      setSuccess(true);
    } catch (err) {
      if (err instanceof APIError) {
        setError(err.message);
      } else {
        setError('Erro ao conectar com servidor');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <View
        className="flex-1 bg-white items-center justify-center px-6"
        style={{ paddingTop: insets.top }}
      >
        <View className="w-16 h-16 rounded-full bg-green-100 items-center justify-center mb-4">
          <Ionicons name="checkmark" size={32} color="#16a34a" />
        </View>
        <Text className="text-2xl font-bold text-gray-900 mb-2 text-center">
          Senha redefinida!
        </Text>
        <Text className="text-gray-500 text-center mb-8">
          Sua senha foi alterada com sucesso. Faça login com a nova senha.
        </Text>
        <Button onPress={() => router.replace('/(auth)/login')}>
          Ir para Login
        </Button>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-white"
      style={{ paddingTop: insets.top }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="items-center mb-8">
          <Text className="text-3xl font-bold text-violet-600">Ticketify</Text>
          <Text className="text-gray-500 mt-2">Redefinir senha</Text>
        </View>

        <Input
          label="Nova senha"
          value={password}
          onChangeText={(text) => { setPassword(text); setError(''); }}
          placeholder="Sua nova senha"
          secureTextEntry
        />

        <Input
          label="Confirmar nova senha"
          value={confirmPassword}
          onChangeText={(text) => { setConfirmPassword(text); setError(''); }}
          placeholder="Confirme a nova senha"
          secureTextEntry
        />

        <Text className="text-xs text-gray-400 mb-4">
          Mínimo 8 caracteres, com maiúscula, minúscula e número.
        </Text>

        {error ? (
          <View className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-4">
            <Text className="text-red-600 text-sm">{error}</Text>
          </View>
        ) : null}

        <Button onPress={handleSubmit} loading={isLoading}>
          {isLoading ? 'Redefinindo...' : 'Redefinir Senha'}
        </Button>

        <Pressable
          onPress={() => router.replace('/(auth)/login')}
          className="mt-6 items-center"
        >
          <Text className="text-violet-600 font-semibold">Voltar ao Login</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

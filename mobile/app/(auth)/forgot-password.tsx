import { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { api, APIError } from '@/lib/api-client';
import { isValidEmail } from '@/lib/utils';
import { Ionicons } from '@expo/vector-icons';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError('Informe seu email');
      return;
    }
    if (!isValidEmail(email.trim())) {
      setError('Email inválido');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await api.auth.forgotPassword(email.trim());
      setSent(true);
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

  if (sent) {
    return (
      <View
        className="flex-1 bg-white items-center justify-center px-6"
        style={{ paddingTop: insets.top }}
      >
        <View className="w-16 h-16 rounded-full bg-green-100 items-center justify-center mb-4">
          <Ionicons name="mail" size={32} color="#16a34a" />
        </View>
        <Text className="text-2xl font-bold text-gray-900 mb-2 text-center">
          Email enviado!
        </Text>
        <Text className="text-gray-500 text-center mb-8">
          Se existe uma conta com o email {email}, você receberá um link para redefinir sua senha.
        </Text>
        <Button onPress={() => router.replace('/(auth)/login')}>
          Voltar ao Login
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
          <Text className="text-gray-500 mt-2">Recuperar senha</Text>
        </View>

        <Text className="text-sm text-gray-500 text-center mb-6">
          Informe o email da sua conta e enviaremos um link para redefinir sua senha.
        </Text>

        <Input
          label="Email"
          value={email}
          onChangeText={(text) => { setEmail(text); setError(''); }}
          placeholder="seuemail@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
        />

        {error ? (
          <View className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-4">
            <Text className="text-red-600 text-sm">{error}</Text>
          </View>
        ) : null}

        <Button onPress={handleSubmit} loading={isLoading} className="mt-2">
          {isLoading ? 'Enviando...' : 'Enviar Link'}
        </Button>

        <Pressable
          onPress={() => router.back()}
          className="mt-6 items-center"
        >
          <Text className="text-gray-500">
            Lembrou a senha?{' '}
            <Text className="text-violet-600 font-semibold">Fazer login</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

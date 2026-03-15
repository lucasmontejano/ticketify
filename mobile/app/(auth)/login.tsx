import { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api, APIError } from '@/lib/api-client';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // 2FA state
  const [requires2FA, setRequires2FA] = useState(false);
  const [partialToken, setPartialToken] = useState('');
  const [totpCode, setTotpCode] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Preencha todos os campos');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const data = await api.auth.login({ email: email.trim(), password });

      if (data.requires_2fa && data.partial_token) {
        setRequires2FA(true);
        setPartialToken(data.partial_token);
        setIsLoading(false);
        return;
      }

      await login(data.token, data.user);
      router.replace('/login-success');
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

  const handle2FA = async () => {
    if (!totpCode.trim()) {
      setError('Insira o código 2FA');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const data = await api.auth.validate2FA(partialToken, totpCode.trim());
      await login(data.token, data.user);
      router.replace('/login-success');
    } catch (err) {
      if (err instanceof APIError) {
        setError(err.message);
      } else {
        setError('Erro ao validar código 2FA');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (requires2FA) {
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
            <Text className="text-gray-500 mt-2">Verificação em duas etapas</Text>
          </View>

          <Text className="text-sm text-gray-500 text-center mb-4">
            Insira o código do seu aplicativo autenticador
          </Text>

          <Input
            label="Código 2FA"
            value={totpCode}
            onChangeText={(text) => { setTotpCode(text); setError(''); }}
            placeholder="000000"
            maxLength={8}
            keyboardType="number-pad"
            autoFocus
          />

          <Text className="text-xs text-gray-400 mb-4">
            Ou use um dos seus códigos de backup
          </Text>

          {error ? (
            <View className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-4">
              <Text className="text-red-600 text-sm">{error}</Text>
            </View>
          ) : null}

          <Button onPress={handle2FA} loading={isLoading}>
            {isLoading ? 'Verificando...' : 'Verificar'}
          </Button>

          <Pressable
            onPress={() => { setRequires2FA(false); setPartialToken(''); setTotpCode(''); setError(''); }}
            className="mt-4 items-center"
          >
            <Text className="text-gray-500 text-sm">Voltar ao login</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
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
          <Text className="text-gray-500 mt-2">Faça login na sua conta</Text>
        </View>

        <Input
          label="Email"
          value={email}
          onChangeText={(text) => { setEmail(text); setError(''); }}
          placeholder="seuemail@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Input
          label="Senha"
          value={password}
          onChangeText={(text) => { setPassword(text); setError(''); }}
          placeholder="Sua senha"
          secureTextEntry
        />

        {error ? (
          <View className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-4">
            <Text className="text-red-600 text-sm">{error}</Text>
          </View>
        ) : null}

        <Button onPress={handleLogin} loading={isLoading} className="mt-2">
          {isLoading ? 'Entrando...' : 'Entrar'}
        </Button>

        <Pressable
          onPress={() => router.push('/(auth)/forgot-password')}
          className="mt-4 items-center"
        >
          <Text className="text-violet-600 text-sm font-medium">Esqueceu a senha?</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(auth)/register')}
          className="mt-4 items-center"
        >
          <Text className="text-gray-500">
            Não tem conta?{' '}
            <Text className="text-violet-600 font-semibold">Criar conta</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

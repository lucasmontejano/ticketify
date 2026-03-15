import { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useToast } from '@/contexts/ToastContext';
import { api, APIError } from '@/lib/api-client';
import { isValidEmail, isValidCPF, isValidBrazilianPhone, maskCPF, maskPhone, phoneToE164 } from '@/lib/utils';

export default function RegisterScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [cpf, setCpf] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) newErrors.name = 'Nome é obrigatório';
    if (!isValidEmail(email)) newErrors.email = 'Email inválido';
    if (!isValidCPF(cpf)) newErrors.cpf = 'CPF inválido';
    if (!isValidBrazilianPhone(phone)) newErrors.phone = 'Número de celular inválido';

    if (password.length < 8) {
      newErrors.password = 'Senha deve ter no mínimo 8 caracteres';
    } else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      newErrors.password = 'Senha deve conter maiúscula, minúscula e número';
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Senhas não coincidem';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;

    setIsLoading(true);
    setErrors({});

    try {
      await api.auth.register({
        name: name.trim(),
        email: email.trim(),
        cpf: cpf.replace(/[^\d]/g, ''),
        password,
        phone_number: phoneToE164(phone),
      });

      showToast('Conta criada com sucesso! Faça login.');
      router.replace('/(auth)/login');
    } catch (err) {
      if (err instanceof APIError) {
        setErrors({ general: err.message });
      } else {
        setErrors({ general: 'Erro ao conectar com servidor' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-white"
      style={{ paddingTop: insets.top }}
    >
      <ScrollView
        contentContainerStyle={{ padding: 24, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="items-center mb-6 mt-4">
          <Text className="text-3xl font-bold text-violet-600">Ticketify</Text>
          <Text className="text-gray-500 mt-2">Crie sua conta</Text>
        </View>

        <Input
          label="Nome Completo"
          value={name}
          onChangeText={(text) => { setName(text); clearError('name'); }}
          error={errors.name}
          placeholder="João Silva"
          autoCapitalize="words"
        />

        <Input
          label="Email"
          value={email}
          onChangeText={(text) => { setEmail(text); clearError('email'); }}
          error={errors.email}
          placeholder="joao@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Input
          label="CPF"
          value={cpf}
          onChangeText={(text) => { setCpf(maskCPF(text)); clearError('cpf'); }}
          error={errors.cpf}
          placeholder="123.456.789-00"
          keyboardType="number-pad"
          maxLength={14}
        />

        <Input
          label="Celular"
          value={phone}
          onChangeText={(text) => { setPhone(maskPhone(text)); clearError('phone'); }}
          error={errors.phone}
          placeholder="(11) 99999-9999"
          keyboardType="phone-pad"
          maxLength={15}
        />

        <Input
          label="Senha"
          value={password}
          onChangeText={(text) => { setPassword(text); clearError('password'); }}
          error={errors.password}
          placeholder="Mínimo 8 caracteres"
          secureTextEntry
        />

        <Input
          label="Confirmar Senha"
          value={confirmPassword}
          onChangeText={(text) => { setConfirmPassword(text); clearError('confirmPassword'); }}
          error={errors.confirmPassword}
          placeholder="Digite a senha novamente"
          secureTextEntry
        />

        {errors.general ? (
          <View className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-4">
            <Text className="text-red-600 text-sm">{errors.general}</Text>
          </View>
        ) : null}

        <Button onPress={handleRegister} loading={isLoading} className="mt-2">
          {isLoading ? 'Criando conta...' : 'Criar Conta'}
        </Button>

        <Pressable
          onPress={() => router.push('/(auth)/login')}
          className="mt-6 items-center"
        >
          <Text className="text-gray-500">
            Já tem conta?{' '}
            <Text className="text-violet-600 font-semibold">Fazer login</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

import { useState } from 'react';
import { View, Text, ScrollView, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { api, APIError } from '@/lib/api-client';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

type Step = 'overview' | 'setup' | 'verify' | 'disable';

export default function TwoFactorScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { user, updateUser } = useAuth();

  const [step, setStep] = useState<Step>('overview');
  const [loading, setLoading] = useState(false);

  // Setup state
  const [qrUrl, setQrUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);

  // Verify state
  const [verifyCode, setVerifyCode] = useState('');

  // Disable state
  const [disablePassword, setDisablePassword] = useState('');

  const handleSetup = async () => {
    setLoading(true);
    try {
      const data = await api.auth.setup2FA();
      setQrUrl(data.url);
      setSecret(data.secret);
      setBackupCodes(data.backup_codes);
      setStep('setup');
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao configurar 2FA', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!verifyCode.trim()) {
      showToast('Insira o código', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.auth.verify2FA(verifyCode.trim());
      if (user) updateUser({ ...user, totp_enabled: true });
      showToast('2FA ativada com sucesso!');
      router.back();
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Código inválido', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async () => {
    if (!disablePassword) {
      showToast('Insira sua senha', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.auth.disable2FA(disablePassword);
      if (user) updateUser({ ...user, totp_enabled: false });
      showToast('2FA desativada');
      router.back();
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao desativar 2FA', 'error');
    } finally {
      setLoading(false);
    }
  };

  const renderHeader = () => (
    <View
      className="bg-white px-4 pb-4 flex-row items-center border-b border-gray-100"
      style={{ paddingTop: insets.top + 12 }}
    >
      <Pressable onPress={() => step === 'overview' ? router.back() : setStep('overview')} className="mr-3">
        <Ionicons name="arrow-back" size={24} color="#111827" />
      </Pressable>
      <Text className="text-xl font-bold text-gray-900">Autenticação 2FA</Text>
    </View>
  );

  // Setup step — show QR + backup codes
  if (step === 'setup') {
    return (
      <View className="flex-1 bg-gray-50">
        {renderHeader()}
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <View className="bg-white rounded-xl p-6 items-center" style={{ elevation: 2 }}>
            <Text className="text-lg font-bold text-gray-900 mb-2">Escaneie o QR Code</Text>
            <Text className="text-sm text-gray-500 text-center mb-4">
              Use o Google Authenticator ou outro app compatível.
            </Text>

            <View className="bg-white p-4 rounded-xl border-2 border-gray-100 mb-4">
              <QRCode value={qrUrl} size={200} />
            </View>

            <Text className="text-xs text-gray-400 text-center mb-1">Chave manual:</Text>
            <Text className="text-sm font-mono text-gray-700 text-center mb-6" selectable>
              {secret}
            </Text>
          </View>

          {backupCodes.length > 0 && (
            <View className="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-4" style={{ elevation: 1 }}>
              <Text className="font-bold text-amber-800 mb-2">Códigos de Backup</Text>
              <Text className="text-xs text-amber-700 mb-3">
                Guarde esses códigos em um lugar seguro. Cada código pode ser usado uma vez.
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {backupCodes.map((code, i) => (
                  <View key={i} className="bg-white px-3 py-1.5 rounded border border-amber-200">
                    <Text className="font-mono text-sm text-gray-900" selectable>{code}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View className="mt-6">
            <Button onPress={() => setStep('verify')}>
              Próximo: Verificar Código
            </Button>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Verify step
  if (step === 'verify') {
    return (
      <View className="flex-1 bg-gray-50">
        {renderHeader()}
        <View className="p-6">
          <Text className="text-gray-700 text-center mb-6">
            Insira o código de 6 dígitos do seu aplicativo autenticador para confirmar a configuração.
          </Text>

          <Input
            label="Código 2FA"
            value={verifyCode}
            onChangeText={setVerifyCode}
            placeholder="000000"
            keyboardType="number-pad"
            maxLength={6}
            autoFocus
          />

          <Button onPress={handleVerify} loading={loading} className="mt-4">
            Ativar 2FA
          </Button>
        </View>
      </View>
    );
  }

  // Disable step
  if (step === 'disable') {
    return (
      <View className="flex-1 bg-gray-50">
        {renderHeader()}
        <View className="p-6">
          <View className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
            <Text className="text-red-800 font-medium mb-1">Atenção</Text>
            <Text className="text-red-700 text-sm">
              Desativar a autenticação em duas etapas reduz a segurança da sua conta.
            </Text>
          </View>

          <Input
            label="Sua senha"
            value={disablePassword}
            onChangeText={setDisablePassword}
            placeholder="Confirme sua senha"
            secureTextEntry
          />

          <Button variant="danger" onPress={handleDisable} loading={loading} className="mt-4">
            Desativar 2FA
          </Button>
        </View>
      </View>
    );
  }

  // Overview
  return (
    <View className="flex-1 bg-gray-50">
      {renderHeader()}
      <View className="p-6">
        <View className="items-center mb-6">
          <View className={`w-16 h-16 rounded-full ${user?.totp_enabled ? 'bg-green-100' : 'bg-gray-100'} items-center justify-center mb-4`}>
            <Ionicons
              name="shield-checkmark"
              size={32}
              color={user?.totp_enabled ? '#16a34a' : '#9ca3af'}
            />
          </View>
          <Text className="text-lg font-bold text-gray-900 mb-1">
            {user?.totp_enabled ? '2FA Ativada' : '2FA Desativada'}
          </Text>
          <Text className="text-gray-500 text-center text-sm">
            {user?.totp_enabled
              ? 'Sua conta está protegida com autenticação em duas etapas.'
              : 'Adicione uma camada extra de segurança à sua conta.'}
          </Text>
        </View>

        {user?.totp_enabled ? (
          <Button variant="danger" onPress={() => setStep('disable')}>
            Desativar 2FA
          </Button>
        ) : (
          <Button onPress={handleSetup} loading={loading}>
            Configurar 2FA
          </Button>
        )}
      </View>
    </View>
  );
}

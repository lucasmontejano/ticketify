import { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, Pressable, AppState } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, APIError } from '@/lib/api-client';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { user, updateUser } = useAuth();

  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [checking, setChecking] = useState(true); // start true — checking on mount
  const [verified, setVerified] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const markVerified = useCallback(() => {
    setVerified(true);
    if (pollRef.current) clearInterval(pollRef.current);
    if (user) updateUser({ ...user, email_verified: true });
    showToast('Email verificado com sucesso!');
    setTimeout(() => router.back(), 1500);
  }, [user, updateUser, showToast, router]);

  const checkStatus = useCallback(async () => {
    try {
      const status = await api.auth.getVerificationStatus();
      if (status.email_verified) {
        markVerified();
        return true;
      }
    } catch {
      // ignore polling errors
    }
    return false;
  }, [markVerified]);

  // Check status immediately on mount
  useEffect(() => {
    checkStatus().finally(() => setChecking(false));
  }, []);

  // Poll every 5s after email is sent
  useEffect(() => {
    if (!sent || verified) return;
    pollRef.current = setInterval(checkStatus, 5000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [sent, verified, checkStatus]);

  // Also check when app returns to foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !verified) {
        checkStatus();
      }
    });
    return () => sub.remove();
  }, [verified, checkStatus]);

  const startCooldown = () => {
    setCooldown(60);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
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
      const res = await api.auth.sendVerificationEmail();
      // Dev mode: backend returns the token when SMTP isn't configured — auto-verify
      if (res.token) {
        try {
          await api.auth.verifyEmail(res.token);
          markVerified();
          return;
        } catch {
          // If auto-verify fails, fall through to normal flow
        }
      }
      setSent(true);
      startCooldown();
      showToast('Email de verificação enviado!');
    } catch (err) {
      if (err instanceof APIError) {
        // If backend says already verified, update local state
        if (err.message.includes('já verificado')) {
          markVerified();
          return;
        }
        showToast(err.message, 'error');
      } else {
        showToast('Erro ao enviar email', 'error');
      }
    } finally {
      setSending(false);
    }
  };

  const handleCheckStatus = async () => {
    setChecking(true);
    const isVerified = await checkStatus();
    if (!isVerified) {
      showToast('Email ainda não verificado. Verifique sua caixa de entrada.', 'error');
    }
    setChecking(false);
  };

  if (verified || user?.email_verified) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center px-6" style={{ paddingTop: insets.top }}>
        <View className="w-16 h-16 rounded-full bg-green-100 items-center justify-center mb-4">
          <Ionicons name="checkmark-circle" size={36} color="#16a34a" />
        </View>
        <Text className="text-xl font-bold text-gray-900 mb-2">Email Verificado</Text>
        <Text className="text-gray-500 text-center mb-6">Seu email foi verificado com sucesso.</Text>
        <Button onPress={() => router.back()}>Voltar</Button>
      </View>
    );
  }

  // Still checking on mount
  if (checking && !sent) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center" style={{ paddingTop: insets.top }}>
        <Text className="text-gray-500">Verificando status...</Text>
      </View>
    );
  }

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
        <Text className="text-xl font-bold text-gray-900">Verificar Email</Text>
      </View>

      <View className="p-6">
        <View className="items-center mb-6">
          <View className="w-16 h-16 rounded-full bg-violet-100 items-center justify-center mb-4">
            <Ionicons name="mail" size={32} color="#7c3aed" />
          </View>
          <Text className="text-gray-700 text-center">
            Enviaremos um link de verificação para{'\n'}
            <Text className="font-bold">{user?.email}</Text>
          </Text>
        </View>

        {!sent ? (
          <Button onPress={handleSend} loading={sending}>
            Enviar Email de Verificação
          </Button>
        ) : (
          <View>
            <View className="bg-green-50 border border-green-200 rounded-xl px-4 py-4 mb-6 items-center">
              <Ionicons name="mail-open-outline" size={28} color="#16a34a" />
              <Text className="text-green-800 font-medium text-center mt-2">
                Email enviado!
              </Text>
              <Text className="text-green-700 text-sm text-center mt-1">
                Verifique sua caixa de entrada e clique no link de verificação.
                Verifique também a pasta de spam.
              </Text>
              <Text className="text-green-600 text-xs text-center mt-2">
                Verificando automaticamente...
              </Text>
            </View>

            <Button onPress={handleCheckStatus} loading={checking}>
              Já Verifiquei
            </Button>

            <Pressable
              onPress={handleSend}
              disabled={cooldown > 0 || sending}
              className="items-center mt-4"
            >
              <Text className={`text-sm ${cooldown > 0 ? 'text-gray-400' : 'text-violet-600 font-medium'}`}>
                {cooldown > 0 ? `Reenviar em ${cooldown}s` : 'Reenviar email'}
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

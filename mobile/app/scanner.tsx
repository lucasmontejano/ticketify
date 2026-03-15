import { useState, useRef, useCallback, useEffect } from 'react';
import { View, Text, Pressable, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, APIError, type Ticket } from '@/lib/api-client';
import { useTheme } from '@/contexts/ThemeContext';
import Button from '@/components/ui/Button';

// Lazy-load expo-camera to avoid crash when native module isn't built
let CameraView: any = null;
let useCameraPermissions: any = null;
let cameraAvailable = false;

try {
  const cam = require('expo-camera');
  CameraView = cam.CameraView;
  useCameraPermissions = cam.useCameraPermissions;
  cameraAvailable = true;
} catch {
  // expo-camera native module not available
}

type ScanResult =
  | { status: 'success'; ticket: Ticket; message: string }
  | { status: 'already_used'; ticket: Ticket; message: string }
  | { status: 'not_found'; message: string }
  | { status: 'error'; message: string };

export default function ScannerScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const permResult = cameraAvailable ? useCameraPermissions() : [null, () => {}];
  const [permission, requestPermission] = permResult;
  const [scanning, setScanning] = useState(true);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const processingRef = useRef(false);

  const bgMain = isDark ? 'bg-gray-900' : 'bg-gray-50';
  const bgCard = isDark ? 'bg-gray-800' : 'bg-white';
  const textPrimary = isDark ? 'text-gray-100' : 'text-gray-900';
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-500';

  const handleBarCodeScanned = useCallback(async ({ data }: { data: string }) => {
    if (processingRef.current || loading) return;
    processingRef.current = true;
    setLoading(true);
    setScanning(false);

    try {
      const res = await api.tickets.validateByCode(data);
      if (res.valid) {
        setResult({ status: 'success', ticket: res.ticket, message: res.message });
      } else {
        setResult({ status: 'already_used', ticket: res.ticket, message: res.message });
      }
    } catch (err) {
      if (err instanceof APIError && err.status === 404) {
        setResult({ status: 'not_found', message: 'Ingresso não encontrado.' });
      } else {
        setResult({ status: 'error', message: err instanceof APIError ? err.message : 'Erro ao validar ingresso.' });
      }
    } finally {
      setLoading(false);
    }
  }, [loading]);

  const handleReset = () => {
    processingRef.current = false;
    setResult(null);
    setScanning(true);
  };

  if (!cameraAvailable) {
    return (
      <SafeAreaView className={`flex-1 ${bgMain} justify-center items-center px-6`}>
        <Ionicons name="camera-outline" size={64} color="#534AB7" />
        <Text className={`text-lg font-bold ${textPrimary} mt-4 text-center`}>
          Câmera não disponível
        </Text>
        <Text className={`${textSecondary} mt-2 text-center`}>
          É necessário rebuildar o app para usar o scanner. Execute: npx expo run:android
        </Text>
        <Pressable onPress={() => router.back()} className="mt-6">
          <Text className="text-violet-600 font-medium">Voltar</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (!permission) {
    return <View className={`flex-1 ${bgMain}`} />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView className={`flex-1 ${bgMain} justify-center items-center px-6`}>
        <Ionicons name="camera-outline" size={64} color="#534AB7" />
        <Text className={`text-lg font-bold ${textPrimary} mt-4 text-center`}>
          Permissão de Câmera
        </Text>
        <Text className={`${textSecondary} mt-2 text-center`}>
          Precisamos de acesso à câmera para escanear os QR codes dos ingressos.
        </Text>
        <View className="mt-6 w-full">
          <Button onPress={requestPermission}>Permitir Câmera</Button>
        </View>
        <Pressable onPress={() => router.back()} className="mt-4">
          <Text className="text-violet-600 font-medium">Voltar</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const statusColors = {
    success: { bg: '#dcfce7', border: '#86efac', icon: 'checkmark-circle' as const, iconColor: '#16a34a' },
    already_used: { bg: '#fef3c7', border: '#fcd34d', icon: 'warning' as const, iconColor: '#d97706' },
    not_found: { bg: '#fecaca', border: '#f87171', icon: 'close-circle' as const, iconColor: '#dc2626' },
    error: { bg: '#fecaca', border: '#f87171', icon: 'close-circle' as const, iconColor: '#dc2626' },
  };

  return (
    <SafeAreaView className={`flex-1 ${bgMain}`}>
      {/* Header */}
      <View className="flex-row items-center px-4 py-3">
        <Pressable onPress={() => router.back()} className="mr-3">
          <Ionicons name="arrow-back" size={24} color={isDark ? '#e5e7eb' : '#111827'} />
        </Pressable>
        <Text className={`text-xl font-bold ${textPrimary}`}>Validar Ingressos</Text>
      </View>

      {scanning && (
        <View className="flex-1">
          <Text className={`${textSecondary} text-center px-4 mb-3`}>
            Aponte a câmera para o QR code do ingresso
          </Text>
          <View className="flex-1 mx-4 rounded-xl overflow-hidden">
            <CameraView
              style={{ flex: 1 }}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={handleBarCodeScanned}
            />
            {/* Scan overlay */}
            <View className="absolute inset-0 items-center justify-center">
              <View className="w-64 h-64 border-2 border-white rounded-2xl" style={{ opacity: 0.7 }} />
            </View>
          </View>
        </View>
      )}

      {loading && (
        <View className="flex-1 items-center justify-center">
          <View className="animate-spin w-10 h-10 border-4 border-violet-200 border-t-violet-600 rounded-full" />
          <Text className={`${textSecondary} mt-4`}>Validando ingresso...</Text>
        </View>
      )}

      {result && !loading && (
        <View className="flex-1 px-4 pt-4">
          <View
            className="rounded-xl p-6"
            style={{
              backgroundColor: isDark ? '#1f2937' : statusColors[result.status].bg,
              borderWidth: 2,
              borderColor: statusColors[result.status].border,
            }}
          >
            <View className="items-center mb-4">
              <Ionicons
                name={statusColors[result.status].icon}
                size={64}
                color={statusColors[result.status].iconColor}
              />
              <Text
                className="mt-3 text-xl font-bold text-center"
                style={{ color: statusColors[result.status].iconColor }}
              >
                {result.message}
              </Text>
            </View>

            {'ticket' in result && result.ticket && (
              <View className={`${bgCard} rounded-lg p-4 mt-2`}>
                {result.ticket.event?.name && (
                  <View className="mb-2">
                    <Text className={`text-xs ${textSecondary}`}>Evento</Text>
                    <Text className={`font-medium ${textPrimary}`}>{result.ticket.event.name}</Text>
                  </View>
                )}
                {result.ticket.ticket_type_name && (
                  <View className="mb-2">
                    <Text className={`text-xs ${textSecondary}`}>Tipo</Text>
                    <Text className={`font-medium ${textPrimary}`}>{result.ticket.ticket_type_name}</Text>
                  </View>
                )}
                <View className="mb-2">
                  <Text className={`text-xs ${textSecondary}`}>Código</Text>
                  <Text className={`font-mono ${textPrimary}`}>{result.ticket.code.slice(0, 16)}...</Text>
                </View>
                {result.ticket.is_used && result.ticket.used_at && (
                  <View>
                    <Text className={`text-xs ${textSecondary}`}>Utilizado em</Text>
                    <Text className={`${textPrimary}`}>
                      {new Date(result.ticket.used_at).toLocaleString('pt-BR')}
                    </Text>
                  </View>
                )}
              </View>
            )}

            <View className="mt-6">
              <Button onPress={handleReset}>Escanear Próximo</Button>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

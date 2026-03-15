import '../global.css';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '@/contexts/AuthContext';
import { CartProvider } from '@/contexts/CartContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';

function AppContent() {
  const { isDark } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          animationDuration: 300,
        }}
      />
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    // Inicializar notificações apenas se o módulo nativo estiver disponível
    // (requer rebuild nativo: npx expo run:android)
    async function initNotifications() {
      try {
        const Notifications = await import('expo-notifications');
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'Ticketify',
            importance: Notifications.AndroidImportance.MAX,
          });
        }

        const { registerForPushNotificationsAsync } = await import('@/lib/notifications');
        const token = await registerForPushNotificationsAsync();
        if (token) {
          console.log('Push token registrado:', token);
        }

        const sub1 = Notifications.addNotificationReceivedListener((n) => {
          console.log('Notificação recebida:', n.request.content.title);
        });
        const sub2 = Notifications.addNotificationResponseReceivedListener((r) => {
          console.log('Notificação tocada:', r.notification.request.content.data);
        });

        return () => { sub1.remove(); sub2.remove(); };
      } catch {
        console.log('expo-notifications não disponível (rebuild nativo necessário)');
      }
    }

    let cleanup: (() => void) | undefined;
    initNotifications().then((fn) => { cleanup = fn; });
    return () => { cleanup?.(); };
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <ToastProvider>
              <AppContent />
            </ToastProvider>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

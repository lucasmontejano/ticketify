import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

// Configure how notifications appear when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Solicita permissões e obtém o token de push notification do Expo.
 * Retorna o token string ou null se falhar.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  // Push notifications não funcionam em emuladores/simuladores
  if (!Device.isDevice) {
    console.log('Notificações push requerem um dispositivo físico.');
    return null;
  }

  // Verificar permissões existentes
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  // Solicitar permissão se ainda não concedida
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Permissão para notificações push não foi concedida.');
    return null;
  }

  // Obter o token de push do Expo
  try {
    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData.data;
    console.log('Expo Push Token:', token);
    return token;
  } catch (error) {
    console.error('Erro ao obter push token:', error);
    return null;
  }
}

/**
 * Agenda uma notificação local (ex: lembrete de evento).
 * @param title - Título da notificação
 * @param body - Corpo da notificação
 * @param seconds - Segundos até a notificação ser disparada (padrão: 1)
 * @param data - Dados extras para a notificação
 */
export async function schedulePushNotification(
  title: string,
  body: string,
  seconds: number = 1,
  data?: Record<string, unknown>,
): Promise<string> {
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: data ?? {},
      sound: true,
    },
    trigger: seconds > 0
      ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, repeats: false }
      : null,
  });
  return id;
}

/**
 * Agenda um lembrete para um evento.
 * @param eventName - Nome do evento
 * @param eventId - ID do evento (para navegação ao tocar)
 * @param secondsBefore - Segundos antes do evento para notificar
 */
export async function scheduleEventReminder(
  eventName: string,
  eventId: string,
  secondsBefore: number,
): Promise<string> {
  return schedulePushNotification(
    'Lembrete de Evento',
    `O evento "${eventName}" está chegando! Não esqueça de se preparar.`,
    secondsBefore,
    { eventId, type: 'event_reminder' },
  );
}

/**
 * Cancela todas as notificações agendadas.
 */
export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Cancela uma notificação agendada específica.
 */
export async function cancelNotification(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

/**
 * Configura o canal de notificação para Android.
 * Deve ser chamado na inicialização do app.
 */
export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Padrão',
      description: 'Notificações gerais do Ticketify',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#7c3aed',
      sound: 'default',
    });
  }
}

import { Linking } from 'react-native';

/**
 * Opens a URL in an in-app browser if expo-web-browser is available,
 * otherwise falls back to Linking.openURL (external browser).
 *
 * expo-web-browser requires a native rebuild (npx expo run:android).
 */
export async function openURL(url: string): Promise<void> {
  try {
    const WebBrowser = await import('expo-web-browser');
    await WebBrowser.openBrowserAsync(url);
  } catch {
    await Linking.openURL(url);
  }
}

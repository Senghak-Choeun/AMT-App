import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  KantumruyPro_400Regular,
  KantumruyPro_500Medium,
  KantumruyPro_600SemiBold,
  KantumruyPro_700Bold,
} from '@expo-google-fonts/kantumruy-pro';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { hideAsync, preventAutoHideAsync } from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { AppStack } from '@/components/navigation/AppStack';
import { hydrateAppStore, hydrateDarkMode } from '@/store/useAppStore';

import '@/global.css';

preventAutoHideAsync().catch(() => undefined);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function RootLayout() {
  const [appStoreHydrated, setAppStoreHydrated] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    Inter: Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
    'Inter-ExtraBold': Inter_800ExtraBold,
    JakartaSans: PlusJakartaSans_400Regular,
    'JakartaSans-Medium': PlusJakartaSans_500Medium,
    'JakartaSans-SemiBold': PlusJakartaSans_600SemiBold,
    'JakartaSans-Bold': PlusJakartaSans_700Bold,
    'JakartaSans-ExtraBold': PlusJakartaSans_800ExtraBold,
    Komtumruy: KantumruyPro_400Regular,
    'Komtumruy-Medium': KantumruyPro_500Medium,
    'Komtumruy-SemiBold': KantumruyPro_600SemiBold,
    'Komtumruy-Bold': KantumruyPro_700Bold,
  });

  useEffect(() => {
    void Promise.all([hydrateAppStore(), hydrateDarkMode()])
      .catch((error: unknown) => {
        console.error('Failed to restore saved app state', error);
      })
      .finally(() => setAppStoreHydrated(true));
  }, []);

  useEffect(() => {
    if (appStoreHydrated && (fontsLoaded || fontError)) {
      hideAsync().catch(() => undefined);
    }
  }, [appStoreHydrated, fontError, fontsLoaded]);

  useEffect(() => {
    const openNotification = (notification: Notifications.Notification) => {
      const notificationId = notification.request.content.data?.notificationId;
      if (typeof notificationId === 'string') {
        router.push({ pathname: '/notification/[id]', params: { id: notificationId } });
      } else {
        const url = notification.request.content.data?.url;
        if (typeof url === 'string') router.push(url as never);
      }
      Notifications.clearLastNotificationResponse();
    };

    const lastResponse = Notifications.getLastNotificationResponse();
    if (lastResponse) openNotification(lastResponse.notification);
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      openNotification(response.notification);
    });
    return () => subscription.remove();
  }, []);

  if (!appStoreHydrated || (!fontsLoaded && !fontError)) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AppStack />
    </SafeAreaProvider>
  );
}

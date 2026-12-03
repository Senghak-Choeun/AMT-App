import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HomeHeader } from '@/components/home/HomeHeader';
import { ServiceIcon } from '@/components/home/ServiceIcon';
import { homeServiceCatalog } from '@/components/home/serviceCatalog';
import { useHomeScreenData } from '@/hooks/useHomeScreenData';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import { RequestsHubContent } from '@/components/requests/RequestsHubContent';
import { AppText } from '@/components/AppText';

export default function ServicesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ hub?: string | string[] }>();
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const token = useAppStore((state) => state.token);
  const storedUnreadCount = useAppStore((state) => state.unreadNotificationCount);
  const toggleLocale = useAppStore((state) => state.toggleLocale);
  const copy = getTranslations(locale);
  const { data } = useHomeScreenData(token);
  const horizontalPadding = 16;
  const columnGap = 8;
  const [gridWidth, setGridWidth] = useState(0);
  const [showHubFromServices, setShowHubFromServices] = useState(false);
  const cardWidth = gridWidth > 0
    ? Math.max(0, (gridWidth - columnGap * 3) / 4)
    : '23%';

  function openService(key: string) {
    if (key === 'events') router.push('/events');
    else if (key === 'requests') setShowHubFromServices(true);
    else if (key === 'book-room') router.push('/my-bookings' as never);
  }

  const openedFromHome = params.hub === 'requests';
  if (openedFromHome || showHubFromServices) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: darkMode ? '#000000' : '#F4F6FA' }} edges={['top']}>
        <RequestsHubContent onBack={() => { if (openedFromHome) router.back(); else setShowHubFromServices(false); }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: darkMode ? '#000000' : '#FFFFFF' }} edges={['top']}>
      <HomeHeader
        unreadCount={storedUnreadCount ?? data?.unreadCount ?? 0}
        greeting={copy.greeting}
        languageLabel={copy.language}
        notificationsLabel={copy.tabNotifications}
        onToggleLanguage={toggleLocale}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingTop: 16, paddingBottom: 24 }}
      >
        <AppText role="screenTitle" style={{ color: darkMode ? '#F9FAFB' : '#111827' }}>
          {copy.allServices}
        </AppText>
        <AppText role="body" style={{ marginTop: 4, color: darkMode ? '#9CA3AF' : '#667085' }}>
          {copy.servicesDescription}
        </AppText>
        <View
          onLayout={({ nativeEvent }) => setGridWidth(nativeEvent.layout.width)}
          style={{
            width: '100%',
            alignSelf: 'stretch',
            marginTop: 18,
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'flex-start',
            columnGap,
            rowGap: 16,
          }}
        >
          {homeServiceCatalog.map((service) => (
            <Pressable
              key={service.key}
              accessibilityRole="button"
              accessibilityLabel={copy[service.labelKey]}
              accessibilityState={{ disabled: !service.enabled }}
              onPress={() => openService(service.key)}
              disabled={!service.enabled}
              style={{
                width: cardWidth,
                minHeight: 116,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: darkMode ? '#27272A' : '#E8EDF3',
                backgroundColor: darkMode ? '#111827' : '#FFFFFF',
                paddingHorizontal: 6,
                paddingVertical: 7,
                opacity: service.enabled ? 1 : 0.42,
                shadowColor: '#17212B',
                shadowOpacity: 0.04,
                shadowRadius: 4,
                shadowOffset: { width: 0, height: 2 },
                elevation: 1,
              }}
            >
              <View
                style={{
                  width: 54,
                  height: 54,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 10,
                  backgroundColor: service.color,
                }}
              >
                <ServiceIcon name={service.icon} color="#FFFFFF" size={19} />
              </View>
              <AppText
                role="serviceLabel"
                numberOfLines={2}
                ellipsizeMode="tail"
                style={{ marginTop: 8, minHeight: 36, color: darkMode ? '#F9FAFB' : '#344054', textAlign: 'center' }}
              >
                {copy[service.labelKey]}
              </AppText>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

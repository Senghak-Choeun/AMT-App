import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HomeHeader } from '@/components/home/HomeHeader';
import { ServiceIcon } from '@/components/home/ServiceIcon';
import { homeServiceCatalog } from '@/components/home/serviceCatalog';
import { useHomeScreenData } from '@/hooks/useHomeScreenData';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

export default function ServicesScreen() {
  const router = useRouter();
  const locale = useAppStore((state) => state.locale);
  const token = useAppStore((state) => state.token);
  const storedProfile = useAppStore((state) => state.profile);
  const toggleLocale = useAppStore((state) => state.toggleLocale);
  const copy = getTranslations(locale);
  const { data } = useHomeScreenData(token);
  const horizontalPadding = 16;
  const columnGap = 10;
  const [gridWidth, setGridWidth] = useState(0);
  const cardWidth = gridWidth > 0
    ? Math.max(0, (gridWidth - columnGap * 2 - 6) / 3)
    : '30%';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }} edges={['top']}>
      <HomeHeader
        profile={storedProfile ?? data?.profile ?? null}
        unreadCount={data?.unreadCount ?? 0}
        greeting={copy.greeting}
        languageLabel={copy.language}
        searchLabel={copy.searchServices}
        notificationsLabel={copy.tabNotifications}
        languageValue={locale === 'kh' ? 'ខ្មែរ' : 'EN'}
        onToggleLanguage={toggleLocale}
        onSearchPress={() => router.push('/(tabs)/services')}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingTop: 16, paddingBottom: 24 }}
      >
        <Text className="font-khmer" style={{ color: '#17212B', fontSize: 21, lineHeight: 29, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>
          {copy.allServices}
        </Text>
        <Text className="mt-1 font-khmer" style={{ color: '#697586', fontSize: 13, lineHeight: 19, fontFamily: locale === 'kh' ? 'Komtumruy-SemiBold' : 'JakartaSans-SemiBold' }}>
          {copy.servicesDescription}
        </Text>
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
            rowGap: 12,
          }}
        >
          {homeServiceCatalog.map((service) => (
            <View
              key={service.key}
              style={{
                width: cardWidth,
                aspectRatio: 1.45,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: '#E8EDF3',
                backgroundColor: '#FFFFFF',
                paddingHorizontal: 6,
                paddingVertical: 7,
                shadowColor: '#17212B',
                shadowOpacity: 0.04,
                shadowRadius: 4,
                shadowOffset: { width: 0, height: 2 },
                elevation: 1,
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 10,
                  backgroundColor: service.color,
                }}
              >
                <ServiceIcon name={service.icon} color="#FFFFFF" size={19} />
              </View>
              <Text
                numberOfLines={2}
                className="font-khmer"
                style={{ marginTop: 5, color: '#344054', fontSize: 10, lineHeight: 15, textAlign: 'center' }}
              >
                {copy[service.labelKey]}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

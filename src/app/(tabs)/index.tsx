// import { useRouter } from 'expo-router';
// import { useEffect, useRef } from 'react';
// import {
//   ActivityIndicator,
//   Pressable,
//   RefreshControl,
//   ScrollView,
//   Text,
//   View,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';

// import { HomeBanner } from '@/components/home/HomeBanner';
// import { HighlightsCarousel } from '@/components/home/HighlightsCarousel';
// import { HomeHeader } from '@/components/home/HomeHeader';
// import { NewsCard } from '@/components/home/NewsCard';
// import { ServiceCard } from '@/components/home/ServiceCard';
// import { getHomeServices } from '@/components/home/serviceCatalog';
// import { useHomeScreenData } from '@/hooks/useHomeScreenData';
// import { getTranslations } from '@/i18n';
// import { getFallbackHomeNews } from '@/services/home';
// import { useAppStore } from '@/store/useAppStore';

// export default function HomeScreen() {
//   const router = useRouter();
//   const locale = useAppStore((state) => state.locale);
//   const token = useAppStore((state) => state.token);
//   const toggleLocale = useAppStore((state) => state.toggleLocale);
//   const copy = getTranslations(locale);
//   const { data, error, isLoading, isRefreshing, refresh } = useHomeScreenData(token);
//   const isKhmer = locale === 'kh';
//   const hadToken = useRef(Boolean(token));

//   useEffect(() => {
//     if (token && !hadToken.current) router.replace('/(tabs)');
//     hadToken.current = Boolean(token);
//   }, [router, token]);

//   const services = getHomeServices(copy);
//   const openService = () => {
//     router.push('/(tabs)/services');
//   };

//   const dateFor = (date: string) => {
//     const parsed = new Date(date);
//     if (Number.isNaN(parsed.getTime())) return '';
//     return parsed.toLocaleDateString(isKhmer ? 'km-KH' : 'en-US', {
//       month: 'numeric',
//       day: 'numeric',
//       year: 'numeric',
//     });
//   };

//   const latestNews = data?.events.length
//     ? data.events.slice(0, 3).map((event) => ({
//       id: event.id,
//       title: event.title,
//       description: event.description,
//       dateLabel: dateFor(event.start_at),
//       hasAttachments: event.images.length > 0,
//     }))
//     : isLoading
//       ? []
//       : getFallbackHomeNews(copy);

//   return (
//     <SafeAreaView className="flex-1 bg-white" edges={['top']}>
//       <HomeHeader
//         profile={data?.profile ?? null}
//         unreadCount={data?.unreadCount ?? 0}
//         greeting={copy.greeting}
//         languageLabel={copy.language}
//         notificationsLabel={copy.tabNotifications}
//         languageValue={isKhmer ? 'ខ្មែរ' : 'EN'}
//         onToggleLanguage={toggleLocale}
//         onNotificationsPress={() => router.push('/(tabs)/notifications')}
//       />
//       <ScrollView
//         style={{ flex: 1, backgroundColor: '#F8FAFC' }}
//         contentContainerStyle={{ paddingBottom: 24 }}
//         refreshControl={
//           <RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} tintColor="#1769AA" />
//         }
//         showsVerticalScrollIndicator={false}
//       >
//         {!token ? (
//           <View className="mx-5 mb-3 flex-row items-center justify-between rounded-2xl bg-[#EAF3FC] p-3">
//             <Text className="mr-2 flex-1 font-khmer text-base leading-5 text-slate-700">
//               {copy.signInRequired}
//             </Text>
//             <Pressable
//               accessibilityRole="button"
//               className="rounded-xl bg-primary px-3 py-2"
//               onPress={() => router.push('/(auth)/sign-in')}
//             >
//               <Text className="font-khmer text-base text-white">{copy.signIn}</Text>
//             </Pressable>
//           </View>
//         ) : null}

//         {error ? (
//           <View className="mx-5 mb-3 rounded-2xl border border-red-100 bg-red-50 p-3">
//             <Text className="font-khmer text-base text-red-700">{copy.homeErrorTitle}</Text>
//             <Text numberOfLines={2} className="mt-1 text-[16px] text-red-600">{error}</Text>
//             <Pressable className="mt-2 self-start" onPress={() => void refresh()}>
//               <Text className="font-khmer text-base text-primary">{copy.tryAgain}</Text>
//             </Pressable>
//           </View>
//         ) : null}

//         <HomeBanner
//           title={copy.homeBannerTitle}
//           subtitle={copy.homeBannerSubtitle}
//           logoLabel={copy.amtLogoLabel}
//         />

//         {isLoading ? (
//           <View className="items-center py-5">
//             <ActivityIndicator color="#1769AA" />
//           </View>
//         ) : (
//           <HighlightsCarousel events={data?.events ?? []} token={token} locale={locale} />
//         )}

//         <View className="mx-5 mt-4 rounded-2xl bg-white px-3 pb-3 pt-3">
//           <View className="mb-3 flex-row items-center justify-between">
//             <Text className="font-khmer text-base text-slate-900">{copy.homeServicesTitle}</Text>
//             <Pressable onPress={() => router.push('/(tabs)/services')}>
//               <Text className="font-khmer text-[16px] text-primary">{copy.seeAll}</Text>
//             </Pressable>
//           </View>
//           <View className="flex-row flex-wrap justify-between gap-y-3">
//             {services.map((service) => (
//               <ServiceCard key={service.key} service={service} onPress={openService} />
//             ))}
//           </View>
//         </View>

//         <View className="mx-5 mt-4">
//           <View className="mb-2 flex-row items-center justify-between">
//             <Text className="font-khmer text-base text-slate-900">{copy.homeNewsTitle}</Text>
//           </View>

//           {isLoading ? (
//             <View className="items-center py-6">
//               <ActivityIndicator color="#1769AA" />
//               <Text className="mt-2 font-khmer text-base text-slate-500">{copy.loading}</Text>
//             </View>
//           ) : latestNews.length > 0 ? (
//             latestNews.map((item) => (
//               <NewsCard
//                 key={item.id}
//                 title={item.title}
//                 description={item.description}
//                 dateLabel={item.dateLabel}
//                 logoLabel={copy.amtLogoLabel}
//                 organizationLabel={copy.amtShortName}
//                 hasAttachments={item.hasAttachments}
//               />
//             ))
//           ) : error || !token ? null : (
//             <View className="rounded-2xl bg-white p-4">
//               <Text className="font-khmer text-base text-slate-500">{copy.emptyNews}</Text>
//             </View>
//           )}
//           {!isLoading && latestNews.length > 0 ? (
//             <Pressable
//               className="items-center py-3"
//               accessibilityRole="button"
//               onPress={() => router.push('/(tabs)/notifications')}
//             >
//               <Text className="font-khmer text-[16px] text-primary">{copy.seeAll}</Text>
//             </Pressable>
//           ) : null}
//         </View>
//       </ScrollView>
//     </SafeAreaView>
//   );
// }


import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HomeBanner } from '@/components/home/HomeBanner';
import { HighlightsCarousel } from '@/components/home/HighlightsCarousel';
import { HomeHeader } from '@/components/home/HomeHeader';
import { NewsCard } from '@/components/home/NewsCard';
import { ServiceCard } from '@/components/home/ServiceCard';
import { getHomeServices } from '@/components/home/serviceCatalog';
import { useHomeScreenData } from '@/hooks/useHomeScreenData';
import { getTranslations } from '@/i18n';
import { getFallbackHomeNews } from '@/services/home';
import { useAppStore } from '@/store/useAppStore';
import { AppText } from '@/components/AppText';

export default function HomeScreen() {
  const router = useRouter();
  const locale = useAppStore((state) => state.locale);
  const token = useAppStore((state) => state.token);
  const toggleLocale = useAppStore((state) => state.toggleLocale);
  const storedUnreadCount = useAppStore((state) => state.unreadNotificationCount);
  const darkMode = useAppStore((state) => state.darkMode);
  const copy = getTranslations(locale);
  const { data, error, isLoading, isRefreshing, refresh } = useHomeScreenData(token);
  const isKhmer = locale === 'kh';
  const hadToken = useRef(Boolean(token));
  const [errorDismissed, setErrorDismissed] = useState(false);

  useEffect(() => {
    if (token && !hadToken.current) router.replace('/(tabs)');
    hadToken.current = Boolean(token);
  }, [router, token]);

  const services = getHomeServices(copy);
  const openService = (key: string) => {
    if (key === 'events') router.push('/events');
    else if (key === 'requests') router.push({ pathname: '/(tabs)/services', params: { hub: 'requests' } });
    else if (key === 'book-room') router.push('/my-bookings' as never);
    else router.push('/(tabs)/services');
  };

  const dateFor = (date?: string) => {
    if (!date) return '';
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleDateString(isKhmer ? 'km-KH' : 'en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const events = data?.events ?? [];

  const latestNews =
    events.length > 0
      ? events.slice(0, 3).map((event) => ({
          id: event.id,
          title: event.title,
          description: event.description,
          dateLabel: dateFor(event.start_at),
          hasAttachments: (event.images?.length ?? 0) > 0,
        }))
      : isLoading
        ? []
        : getFallbackHomeNews(copy);

  return (
    // Explicit style so layout does not depend on NativeWind being applied on native.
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
        style={{ flex: 1, backgroundColor: darkMode ? '#000000' : '#F8FAFC' }}
        contentContainerStyle={{ paddingBottom: 116, flexGrow: 1 }}
        removeClippedSubviews={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void refresh()}
            tintColor="#1769AA"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {!token ? (
          <View className="mx-5 mb-3 flex-row items-center justify-between rounded-2xl bg-[#EAF3FC] p-3">
            <Text className="mr-2 flex-1 font-khmer text-base leading-5 text-slate-700">
              {copy.signInRequired}
            </Text>
            <Pressable
              accessibilityRole="button"
              className="rounded-xl bg-primary px-3 py-2"
              onPress={() => router.push('/(auth)/sign-in')}
            >
              <Text className="font-khmer text-base text-white">{copy.signIn}</Text>
            </Pressable>
          </View>
        ) : null}

        {error && !errorDismissed ? (
          <View style={{ marginHorizontal: 20, marginTop: 8, marginBottom: 12, borderRadius: 16, borderWidth: 1, borderColor: '#FEE2E2', backgroundColor: '#FEF2F2', padding: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <AppText role="cardTitle" style={{ color: '#B42318' }}>{copy.homeErrorTitle}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" hitSlop={10} onPress={() => setErrorDismissed(true)}><AppText role="caption" style={{ color: '#B42318' }}>×</AppText></Pressable>
            </View>
            <AppText style={{ marginTop: 4, color: '#B42318' }}>
              {copy.homeErrorHelp}
            </AppText>
            <Pressable className="mt-2 self-start" onPress={() => void refresh()}>
              <AppText role="button" style={{ color: '#0866FF' }}>{copy.tryAgain}</AppText>
            </Pressable>
          </View>
        ) : null}

        <HomeBanner
          title={copy.homeBannerTitle}
          subtitle={copy.homeBannerSubtitle}
          logoLabel={copy.amtLogoLabel}
        />

        {isLoading ? (
          <View style={{ alignItems: 'center', paddingVertical: 20 }}>
            <ActivityIndicator color="#1769AA" />
          </View>
        ) : (
          <HighlightsCarousel events={events} token={token} locale={locale} />
        )}

        <View className="mx-5 mt-4 rounded-2xl bg-white px-3 pb-3 pt-3">
          <View className="mb-3 flex-row items-center justify-between">
            <AppText role="sectionTitle" style={{ color: darkMode ? '#F9FAFB' : '#111827' }}>{copy.homeServicesTitle}</AppText>
            <Pressable onPress={() => router.push('/(tabs)/services')}>
              <AppText role="button" style={{ color: '#0866FF' }}>{copy.seeAll}</AppText>
            </Pressable>
          </View>
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {services.map((service) => (
              <ServiceCard key={service.key} service={service} onPress={() => openService(service.key)} />
            ))}
          </View>
        </View>

        <View className="mx-5 mt-4">
          <View className="mb-2 flex-row items-center justify-between">
            <AppText role="sectionTitle" style={{ color: darkMode ? '#F9FAFB' : '#111827' }}>{copy.homeNewsTitle}</AppText>
          </View>

          {isLoading ? (
            <View style={{ alignItems: 'center', paddingVertical: 24 }}>
              <ActivityIndicator color="#1769AA" />
              <Text className="mt-2 font-khmer text-base text-slate-500">{copy.loading}</Text>
            </View>
          ) : latestNews.length > 0 ? (
            latestNews.map((item) => (
              <NewsCard
                key={item.id}
                title={item.title}
                description={item.description}
                dateLabel={item.dateLabel}
                logoLabel={copy.amtLogoLabel}
                organizationLabel={copy.amtShortName}
                hasAttachments={item.hasAttachments}
              />
            ))
          ) : !token ? null : (
            <View className="rounded-2xl bg-white p-4">
              <Text className="font-khmer text-base text-slate-500">{copy.emptyNews}</Text>
            </View>
          )}
          {!isLoading && latestNews.length > 0 ? (
            <View className="flex-row items-center justify-center gap-6 py-3">
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/events')}
              >
                <Text className="font-khmer text-[16px] text-primary">{copy.seeAll}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/(tabs)/notifications')}
              >
                <Text className="font-khmer text-[16px] text-primary">{copy.tabNotifications}</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';

import { getUnreadNotificationCount } from '@/services/api';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

export default function NotificationsScreen() {
  const locale = useAppStore((state) => state.locale);
  const token = useAppStore((state) => state.token);
  const copy = getTranslations(locale);
  const [countResult, setCountResult] = useState<{ token: string; count: number } | null>(null);

  useEffect(() => {
    let active = true;
    if (!token) return () => { active = false; };
    void getUnreadNotificationCount(token)
      .then((response) => {
        if (active) setCountResult({ token, count: response.unreadCount });
      })
      .catch(() => {
        if (active) setCountResult({ token, count: 0 });
      });
    return () => { active = false; };
  }, [token]);

  const unreadCount = token && countResult?.token === token ? countResult.count : null;

  return (
    <SafeAreaView className="flex-1 bg-[#F8FAFC] px-5 pt-4" edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <Text className="font-khmer text-xl text-slate-900">{copy.tabNotifications}</Text>
        <Text className="mt-1 font-khmer text-sm text-slate-500">{copy.notificationsDescription}</Text>
        {!token ? (
          <Text className="mt-6 rounded-2xl bg-white p-4 font-khmer text-sm text-slate-600">
            {copy.signInRequired}
          </Text>
        ) : unreadCount === null ? (
          <View className="mt-8 items-center"><ActivityIndicator color="#1769AA" /></View>
        ) : unreadCount === 0 ? (
          <Text className="mt-6 rounded-2xl bg-white p-4 font-khmer text-sm text-slate-600">
            {copy.notificationsNone}
          </Text>
        ) : (
          <View className="mt-6 rounded-2xl bg-white p-4">
            <Text className="font-khmer text-sm text-slate-700">{copy.unreadNotifications}: {unreadCount}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

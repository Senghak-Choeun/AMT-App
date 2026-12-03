import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getNotification, markNotificationRead } from '@/services/api';
import type { AppNotification } from '@/services/service.dto';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

type Attachment = { name: string; url: string };

function getAttachments(data: Record<string, unknown>): Attachment[] {
  const value = data.attachments;
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    if (typeof item === 'string') return [{ name: item.split('/').pop() || `Attachment ${index + 1}`, url: item }];
    if (!item || typeof item !== 'object') return [];
    const file = item as Record<string, unknown>;
    const url = typeof file.url === 'string' ? file.url : typeof file.download_url === 'string' ? file.download_url : '';
    if (!url) return [];
    return [{ name: typeof file.name === 'string' ? file.name : typeof file.filename === 'string' ? file.filename : `Attachment ${index + 1}`, url }];
  });
}

export default function NotificationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const token = useAppStore((state) => state.token);
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const copy = getTranslations(locale);
  const [item, setItem] = useState<AppNotification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError(false);
    try {
      const notification = await getNotification(token, id);
      setItem(notification);
      if (!notification.readAt) {
        const read = await markNotificationRead(token, id).catch(() => null);
        if (read) {
          setItem(read);
          useAppStore.getState().decreaseUnreadForNotification(id);
        }
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const attachments = item ? getAttachments(item.data ?? {}) : [];
  const dateText = item ? new Date(item.createdAt).toLocaleString(locale === 'kh' ? 'km-KH' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: darkMode ? '#000000' : '#FFFFFF' }} edges={['top']}>
      <View style={{ height: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: darkMode ? '#27272A' : '#EAECF0' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={copy.close} onPress={() => router.back()} hitSlop={10}>
          <MaterialCommunityIcons name="arrow-left" size={23} color={darkMode ? '#F9FAFB' : '#101828'} />
        </Pressable>
      </View>
      {loading && !item ? (
        <ActivityIndicator style={{ marginTop: 48 }} color="#1769AA" />
      ) : error && !item ? (
        <View style={{ padding: 24, alignItems: 'center', gap: 12 }}>
          <Text style={{ color: darkMode ? '#9CA3AF' : '#667085', textAlign: 'center', fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>{copy.notificationDetailError}</Text>
          <Pressable onPress={() => void load()}><Text style={{ color: '#1769AA', fontFamily: locale === 'kh' ? 'Komtumruy-SemiBold' : 'JakartaSans-SemiBold' }}>{copy.notificationRetry}</Text></Pressable>
        </View>
      ) : item ? (
        <>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 108 }} showsVerticalScrollIndicator={false}>
            <Text style={{ color: darkMode ? '#F9FAFB' : '#17212B', fontSize: 18, lineHeight: 27, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>{item.title}</Text>
            <View style={{ marginTop: 16, marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: darkMode ? '#27272A' : '#EAECF0', paddingBottom: 12 }}>
              <View style={{ width: 38, height: 38, borderRadius: 20, backgroundColor: darkMode ? '#1E3A5F' : '#EAF3FC', alignItems: 'center', justifyContent: 'center' }}>
                <MaterialCommunityIcons name="seal" size={24} color="#1769AA" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: darkMode ? '#F9FAFB' : '#17212B', fontSize: 16, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>{copy.amtShortName}</Text>
                <Text style={{ marginTop: 3, color: darkMode ? '#9CA3AF' : '#667085', fontSize: 16, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>{dateText}</Text>
              </View>
            </View>
            {item.message.split(/\n+/).filter(Boolean).map((paragraph, index) => (
              <Text key={`${index}-${paragraph.slice(0, 12)}`} style={{ marginTop: 10, color: darkMode ? '#D1D5DB' : '#475467', fontSize: 16, lineHeight: 21, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>{paragraph}</Text>
            ))}
            {attachments.length ? (
              <View style={{ marginTop: 20 }}>
                <Text style={{ marginBottom: 9, color: darkMode ? '#F9FAFB' : '#344054', fontSize: 16, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>{copy.notificationAttachment}</Text>
                {attachments.map((attachment) => (
                  <Pressable key={attachment.url} onPress={() => void Linking.openURL(attachment.url)} style={{ minHeight: 54, borderWidth: 1, borderColor: darkMode ? '#374151' : '#EAECF0', borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <MaterialCommunityIcons name="file-document-outline" size={21} color="#1686D9" />
                    <Text numberOfLines={2} style={{ flex: 1, color: darkMode ? '#D1D5DB' : '#475467', fontSize: 16, fontFamily: 'Inter' }}>{attachment.name}</Text>
                    <MaterialCommunityIcons name="download-outline" size={21} color={darkMode ? '#D1D5DB' : '#344054'} />
                  </Pressable>
                ))}
              </View>
            ) : null}
          </ScrollView>
          <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, backgroundColor: darkMode ? '#000000' : '#FFFFFF' }}>
            <Pressable onPress={() => router.back()} style={{ height: 44, borderRadius: 12, backgroundColor: '#2D7FE8', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontSize: 16, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>{copy.close}</Text>
            </Pressable>
          </View>
        </>
      ) : null}
    </SafeAreaView>
  );
}

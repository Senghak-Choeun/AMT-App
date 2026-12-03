import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, RefreshControl, Text, View, type ListViewToken } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getNotifications, getUnreadNotificationCount, markNotificationRead } from '@/services/api';
import type { AppNotification } from '@/services/service.dto';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import { AppText } from '@/components/AppText';

type Filter = 'all' | 'unread' | 'events';
type DateFilter = 'all' | 'day' | 'week' | 'month' | 'year';
const PAGE_SIZE = 20;
const NOTIFICATION_VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 30, minimumViewTime: 300 } as const;

function formatTime(dateValue: string, locale: 'en' | 'kh'): string {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (elapsedMinutes < 60) return locale === 'kh' ? `${elapsedMinutes} នាទីមុន` : `${elapsedMinutes}m ago`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return locale === 'kh' ? `${elapsedHours} ម៉ោងមុន` : `${elapsedHours}h ago`;
  const elapsedDays = Math.floor(elapsedHours / 24);
  if (elapsedDays < 7) return locale === 'kh' ? `${elapsedDays} ថ្ងៃមុន` : `${elapsedDays}d ago`;
  const elapsedWeeks = Math.floor(elapsedDays / 7);
  if (elapsedWeeks < 5) return locale === 'kh' ? `${elapsedWeeks} សប្តាហ៍មុន` : `${elapsedWeeks}w ago`;
  return date.toLocaleDateString(locale === 'kh' ? 'km-KH' : 'en-US', { month: 'short', day: 'numeric' });
}

function isToday(dateValue: string): boolean {
  const date = new Date(dateValue);
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
}

function NotificationIcon({ type }: { type: string }) {
  const style = type.startsWith('event.')
    ? { name: 'calendar-month-outline' as const, color: '#25C56B' }
    : type.startsWith('attendance.')
      ? { name: 'lightbulb-on-outline' as const, color: '#C43DF2' }
      : { name: 'file-document-outline' as const, color: '#3F80F6' };
  return (
    <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: style.color, alignItems: 'center', justifyContent: 'center' }}>
      <MaterialCommunityIcons name={style.name} size={23} color="#FFFFFF" />
    </View>
  );
}

function NotificationRow({ item, locale, darkMode, onPress }: { item: AppNotification; locale: 'en' | 'kh'; darkMode: boolean; onPress: () => void }) {
  const unread = !item.readAt;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ marginHorizontal: 16, marginTop: 10, borderRadius: 16, backgroundColor: darkMode ? '#111827' : '#FFFFFF', padding: 13, flexDirection: 'row', gap: 11, shadowColor: '#101828', shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 }}
    >
      <NotificationIcon type={item.type} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {unread ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#287AE7' }} /> : null}
          <AppText role="cardTitle" numberOfLines={1} style={{ flex: 1, color: darkMode ? '#F9FAFB' : '#111827' }}>{item.title}</AppText>
          <AppText role="caption" style={{ color: darkMode ? '#9CA3AF' : '#667085' }}>{formatTime(item.createdAt, locale)}</AppText>
        </View>
        {item.message.trim() !== item.title.trim() ? <AppText numberOfLines={2} style={{ marginTop: 4, color: darkMode ? '#D1D5DB' : '#475467' }}>{item.message}</AppText> : null}
      </View>
    </Pressable>
  );
}

export default function NotificationsScreen() {
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const token = useAppStore((state) => state.token);
  const copy = getTranslations(locale);
  const setUnreadCount = useAppStore((state) => state.setUnreadNotificationCount);
  const unreadCount = useAppStore((state) => state.unreadNotificationCount);
  const [filter, setFilter] = useState<Filter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const requestSequence = useRef(0);
  const readPendingIds = useRef(new Set<string>());

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    void getUnreadNotificationCount(token).then((result) => {
      if (active) setUnreadCount(result.unreadCount);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [setUnreadCount, token]);

  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const currentToken = useAppStore.getState().token;
    if (!currentToken) return;
    viewableItems.forEach((viewToken) => {
      const item = viewToken.item as AppNotification | null;
      if (!item || item.readAt || readPendingIds.current.has(item.id)) return;
      readPendingIds.current.add(item.id);
      void markNotificationRead(currentToken, item.id).then((updated) => {
        setItems((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
        useAppStore.getState().decreaseUnreadForNotification(item.id);
      }).catch(() => undefined).finally(() => readPendingIds.current.delete(item.id));
    });
  }, []);

  const loadPage = useCallback(async (reset: boolean) => {
    if (!token || (!reset && (loading || loadingMore || refreshing))) return;
    const requestId = reset ? ++requestSequence.current : requestSequence.current;
    if (reset) setLoading(true);
    else setLoadingMore(true);
    setError(false);
    const skip = reset ? 0 : items.length;
    const since = dateFilter === 'all' ? undefined : (() => {
      const date = new Date();
      if (dateFilter === 'day') date.setDate(date.getDate() - 1);
      if (dateFilter === 'week') date.setDate(date.getDate() - 7);
      if (dateFilter === 'month') date.setMonth(date.getMonth() - 1);
      if (dateFilter === 'year') date.setFullYear(date.getFullYear() - 1);
      return date.toISOString();
    })();
    try {
      const page = await getNotifications(token, {
        skip,
        limit: PAGE_SIZE,
        ...(filter === 'unread' ? { read: false } : {}),
        ...(filter === 'events' ? { type: 'event.published' } : {}),
        ...(since ? { since } : {}),
      });
      if (requestId !== requestSequence.current) return;
      setItems((current) => reset ? page : [...current, ...page]);
      setHasMore(page.length === PAGE_SIZE);
    } catch {
      if (requestId !== requestSequence.current) return;
      setError(true);
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    }
  }, [dateFilter, filter, items.length, loading, loadingMore, refreshing, token]);

  useEffect(() => {
    void Promise.resolve().then(() => loadPage(true));
    // The request callback also depends on pagination state; only restart it when the query changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFilter, filter, token]);

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: copy.notificationFilterAll },
    { id: 'unread', label: copy.notificationFilterUnread },
    { id: 'events', label: copy.notificationFilterEvents },
  ];
  const dateFilters: { id: DateFilter; label: string }[] = [
    { id: 'all', label: copy.dateFilterAll },
    { id: 'day', label: copy.dateFilterDay },
    { id: 'week', label: copy.dateFilterWeek },
    { id: 'month', label: copy.dateFilterMonth },
    { id: 'year', label: copy.dateFilterYear },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: darkMode ? '#000000' : '#F7F7F8' }} edges={['top']}>
      <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: darkMode ? '#27272A' : '#EAECF0', backgroundColor: darkMode ? '#09090B' : '#FFFFFF' }}>
        <MaterialCommunityIcons name="arrow-left" size={22} color={darkMode ? '#F9FAFB' : '#101828'} onPress={() => router.back()} />
        <Text style={{ flex: 1, marginLeft: 20, color: darkMode ? '#F9FAFB' : '#101828', fontSize: 17, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>{copy.tabNotifications}</Text>
        {unreadCount ? <View style={{ marginRight: 12, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: '#EAF3FC' }}><Text style={{ color: '#1769AA', fontSize: 16, fontFamily: 'Inter-SemiBold' }}>{unreadCount}</Text></View> : null}
        <Pressable accessibilityRole="button" accessibilityLabel={copy.dateFilterTitle} onPress={() => setDateMenuOpen(true)} hitSlop={8}>
          <MaterialCommunityIcons name="filter-variant" size={22} color={dateFilter === 'all' ? '#344054' : '#1769AA'} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', alignSelf: 'center', marginTop: 14, borderRadius: 24, backgroundColor: darkMode ? '#111827' : '#FFFFFF', padding: 4, shadowColor: '#101828', shadowOpacity: 0.1, shadowRadius: 8, elevation: 2 }}>
        {filters.map((item) => (
          <Pressable key={item.id} onPress={() => setFilter(item.id)} style={{ paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, backgroundColor: filter === item.id ? '#1976D2' : 'transparent' }}>
            <AppText role="button" style={{ color: filter === item.id ? '#FFFFFF' : darkMode ? '#9CA3AF' : '#667085' }}>{item.label}</AppText>
          </Pressable>
        ))}
      </View>
      <View style={{ marginTop: 18, marginHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#E5E7EB', paddingBottom: 7 }}>
        <Text style={{ color: darkMode ? '#9CA3AF' : '#63708A', fontSize: 16, fontFamily: locale === 'kh' ? 'Komtumruy-SemiBold' : 'JakartaSans-SemiBold' }}>{items[0] && isToday(items[0].createdAt) ? copy.notificationToday : copy.notificationEarlier}</Text>
      </View>
      {!token ? (
        <Text style={{ margin: 20, borderRadius: 16, backgroundColor: darkMode ? '#111827' : '#FFFFFF', padding: 16, color: darkMode ? '#9CA3AF' : '#667085', fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>{copy.signInRequired}</Text>
      ) : error && items.length === 0 ? (
        <View style={{ margin: 20, alignItems: 'center', gap: 12 }}>
          <Text style={{ color: '#667085', textAlign: 'center', fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>{copy.notificationLoadError}</Text>
          <Pressable onPress={() => void loadPage(true)}><Text style={{ color: '#1769AA', fontFamily: locale === 'kh' ? 'Komtumruy-SemiBold' : 'JakartaSans-SemiBold' }}>{copy.notificationRetry}</Text></Pressable>
        </View>
      ) : loading && items.length === 0 ? (
        <ActivityIndicator style={{ marginTop: 42 }} color="#1769AA" />
      ) : items.length === 0 ? (
        <Text style={{ margin: 20, borderRadius: 16, backgroundColor: darkMode ? '#111827' : '#FFFFFF', padding: 16, color: darkMode ? '#9CA3AF' : '#667085', fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>{copy.notificationsNone}</Text>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <NotificationRow item={item} locale={locale} darkMode={darkMode} onPress={() => router.push({ pathname: '/notification/[id]', params: { id: item.id } })} />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          onEndReached={() => { if (hasMore && !loadingMore && !loading) void loadPage(false); }}
          onEndReachedThreshold={0.45}
          viewabilityConfig={NOTIFICATION_VIEWABILITY_CONFIG}
          onViewableItemsChanged={onViewableItemsChanged}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); setHasMore(true); void loadPage(true); }} tintColor="#1769AA" />}
          ListFooterComponent={loadingMore ? <ActivityIndicator style={{ padding: 18 }} color="#1769AA" /> : !hasMore ? <Text style={{ paddingVertical: 18, textAlign: 'center', color: '#667085', fontSize: 16, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>{copy.notificationEnd}</Text> : undefined}
        />
      )}
      <Modal transparent visible={dateMenuOpen} animationType="fade" onRequestClose={() => setDateMenuOpen(false)}>
        <Pressable onPress={() => setDateMenuOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.18)' }}>
          <Pressable onPress={() => undefined} style={{ position: 'absolute', top: 56, right: 12, width: 212, paddingVertical: 6, borderRadius: 14, backgroundColor: darkMode ? '#111827' : '#FFFFFF', shadowColor: '#101828', shadowOpacity: 0.16, shadowRadius: 12, elevation: 8 }}>
            {dateFilters.map((item) => (
              <Pressable key={item.id} onPress={() => { setDateFilter(item.id); setDateMenuOpen(false); }} style={{ minHeight: 42, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, color: dateFilter === item.id ? '#60A5FA' : darkMode ? '#F9FAFB' : '#344054', fontSize: 16, fontFamily: locale === 'kh' ? 'Komtumruy-SemiBold' : 'JakartaSans-SemiBold' }}>{item.label}</Text>
                {dateFilter === item.id ? <MaterialCommunityIcons name="check" size={18} color="#1769AA" /> : null}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

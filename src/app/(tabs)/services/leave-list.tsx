import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';

import { ErrorBanner, PrimaryButton, RequestCard, RequestHeader, RequestScreen, StatusBadge, requestColors } from '@/components/requests/RequestUI';
import { EDITABLE_STATUSES, REQUEST_STATUSES, type RequestStatus } from '@/features/requests/requestConfig';
import type { LeaveRequest } from '@/features/requests/requestTypes';
import { getTranslations } from '@/i18n';
import { cancelLeaveRequest, listLeaveRequests } from '@/services/leaveService';
import { ApiRequestError } from '@/services/apiClient';
import { useAppStore } from '@/store/useAppStore';

const PAGE_SIZE = 20;
const statusKeys = {
  all: 'requestStatusAll', pending: 'requestStatusPending', approved: 'requestStatusApproved',
  rejected: 'requestStatusRejected', cancelled: 'requestStatusCancelled',
} as const;
const leaveKeys = { sick: 'leaveTypeSick', personal: 'leaveTypePersonal', family_emergency: 'leaveTypeFamilyEmergency', other: 'leaveTypeOther' } as const;

function dateLabel(value: string, locale: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).toLocaleDateString(locale === 'kh' ? 'km-KH' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function LeaveRequestList() {
  const token = useAppStore((state) => state.token);
  const setToken = useAppStore((state) => state.setToken);
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const t = getTranslations(locale);
  const [filter, setFilter] = useState<RequestStatus | 'all'>('all');
  const [items, setItems] = useState<LeaveRequest[]>([]);
  const skipRef = useRef(0);
  const loadingRef = useRef(false);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState<LeaveRequest | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async (reset = false) => {
    if (!token || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError('');
    const offset = reset ? 0 : skipRef.current;
    try {
      const page = await listLeaveRequests(token, { ...(filter === 'all' ? {} : { status: filter }), skip: offset, limit: PAGE_SIZE });
      setItems((current) => reset ? page : [...current, ...page]);
      skipRef.current = offset + page.length;
      setHasMore(page.length === PAGE_SIZE);
    } catch (e) {
      if (e instanceof ApiRequestError && e.status === 401) {
        setToken(null);
        router.replace('/(auth)/sign-in');
      } else setError(e instanceof Error ? e.message : t.requestLoadFailed);
    } finally {
      setLoading(false);
      loadingRef.current = false;
      setRefreshing(false);
    }
  }, [filter, setToken, t.requestLoadFailed, token]);

  useFocusEffect(useCallback(() => { void load(true); }, [load]));

  const refresh = () => { if (!loadingRef.current) { setRefreshing(true); void load(true); } };
  const openDetail = (request: LeaveRequest) => router.push({ pathname: '/(tabs)/services/leave-detail', params: { request: JSON.stringify(request) } });
  const openEdit = (request: LeaveRequest) => router.push({ pathname: '/(tabs)/services/leave-form', params: { request: JSON.stringify(request) } });

  async function confirmCancel() {
    if (!token || !cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      await cancelLeaveRequest(token, cancelTarget.id);
      setCancelTarget(null);
      await load(true);
    } catch (e) {
      if (e instanceof ApiRequestError && e.status === 401) {
        setToken(null);
        router.replace('/(auth)/sign-in');
      } else setError(e instanceof Error ? e.message : t.requestCancelFailed);
      setCancelTarget(null);
    } finally { setCancelling(false); }
  }

  const chips = ['all', ...REQUEST_STATUSES] as const;
  return (
    <RequestScreen>
      <RequestHeader title={t.myLeaveRequests} backLabel={t.back} onBack={() => router.back()} />
      <View style={{ flex: 1 }}>
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={requestColors.blue} />}
          onEndReached={() => { if (hasMore && !loading && !error) void load(); }}
          onEndReachedThreshold={0.35}
          contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 22, flexGrow: 1 }}
          ListHeaderComponent={(
            <>
              {error ? <ErrorBanner message={error} retryLabel={t.retry} onRetry={() => void load(true)} /> : null}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', marginBottom: 12, columnGap: 5, paddingRight: 8 }}>
                {chips.map((status) => (
                  <Pressable key={status} accessibilityRole="button" accessibilityState={{ selected: filter === status }} onPress={() => { skipRef.current = 0; setFilter(status); }} style={{ minHeight: 42, flexShrink: 0, paddingHorizontal: 12, borderRadius: 20, justifyContent: 'center', backgroundColor: filter === status ? requestColors.blue : darkMode ? '#1F2937' : '#E8EDF5' }}>
                    <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ color: filter === status ? '#FFFFFF' : darkMode ? '#D1D5DB' : '#546174', fontFamily: 'Inter-Medium', fontSize: 14 }}>{t[statusKeys[status]]}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          )}
          ListEmptyComponent={loading ? <ActivityIndicator style={{ marginTop: 42 }} color={requestColors.blue} /> : (
            <View style={{ alignItems: 'center', paddingVertical: 42 }}>
              <MaterialCommunityIcons name="file-document-outline" size={36} color="#A9B5C8" />
              <Text style={{ marginTop: 10, color: '#65748A', fontFamily: 'JakartaSans', fontSize: 16 }}>{t.noLeaveRequests}</Text>
            </View>
          )}
          renderItem={({ item }) => (
            <RequestCard style={{ padding: 12 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={t.leaveRequestDetails} onPress={() => openDetail(item)}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t[leaveKeys[item.leave_type]]}</Text>
                  <StatusBadge status={item.status} label={t[statusKeys[item.status]]} />
                </View>
                <Text style={{ color: darkMode ? '#9CA3AF' : '#65748A', fontFamily: 'JakartaSans', fontSize: 16, marginTop: 4 }}>{dateLabel(item.start_date, locale)} – {dateLabel(item.end_date, locale)}</Text>
                <Text numberOfLines={2} style={{ color: darkMode ? '#D1D5DB' : '#39485E', fontFamily: 'JakartaSans', fontSize: 16, lineHeight: 15, marginTop: 6 }}>{item.reason}</Text>
                {item.review_comment ? <Text style={{ marginTop: 7, padding: 8, backgroundColor: darkMode ? '#1F2937' : '#F4F6FA', borderRadius: 8, color: darkMode ? '#D1D5DB' : '#536176', fontFamily: 'JakartaSans', fontSize: 16 }}>{t.reviewNote}: {item.review_comment}</Text> : null}
              </Pressable>
              {EDITABLE_STATUSES.includes(item.status) ? (
                <View style={{ flexDirection: 'row', marginTop: 10, columnGap: 8 }}>
                  <Pressable accessibilityRole="button" onPress={() => openEdit(item)} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 9, borderWidth: 1, borderColor: '#DDE5F0' }}><Text style={{ color: requestColors.blue, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t.edit}</Text></Pressable>
                  <Pressable accessibilityRole="button" onPress={() => setCancelTarget(item)} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 9, borderWidth: 1, borderColor: '#F0D7D5' }}><Text style={{ color: '#D63731', fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t.cancelRequest}</Text></Pressable>
                </View>
              ) : null}
            </RequestCard>
          )}
          ListFooterComponent={loading && items.length > 0 ? <ActivityIndicator style={{ marginVertical: 12 }} color={requestColors.blue} /> : hasMore && items.length > 0 ? <Text style={{ textAlign: 'center', color: '#8C96A6', fontFamily: 'JakartaSans', fontSize: 16, paddingVertical: 8 }}>{t.scrollForMore}</Text> : undefined}
        />
        <View style={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 8 }}>
          <PrimaryButton label={`＋  ${t.newLeaveRequest}`} onPress={() => router.push('/(tabs)/services/leave-form')} />
        </View>
      </View>
      <Modal transparent animationType="slide" visible={Boolean(cancelTarget)} onRequestClose={() => setCancelTarget(null)}>
        <Pressable onPress={() => setCancelTarget(null)} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#10182866' }}>
          <Pressable style={{ backgroundColor: darkMode ? '#111827' : '#FFFFFF', paddingHorizontal: 18, paddingTop: 18, paddingBottom: 24, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
            <View style={{ alignSelf: 'center', width: 38, height: 4, borderRadius: 3, backgroundColor: '#D5DAE2', marginBottom: 16 }} />
            <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t.cancelRequestQuestion}</Text>
            <Text style={{ color: darkMode ? '#9CA3AF' : '#69778A', fontFamily: 'JakartaSans', fontSize: 16, marginTop: 7, marginBottom: 16 }}>{t.cancelRequestExplanation}</Text>
            <PrimaryButton label={cancelling ? t.cancelling : t.yesCancel} onPress={() => void confirmCancel()} loading={cancelling} />
            <Pressable accessibilityRole="button" onPress={() => setCancelTarget(null)} style={{ minHeight: 44, marginTop: 8, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: darkMode ? '#1F2937' : '#EDF0F5' }}><Text style={{ color: darkMode ? '#F9FAFB' : '#516076', fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t.keepIt}</Text></Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </RequestScreen>
  );
}

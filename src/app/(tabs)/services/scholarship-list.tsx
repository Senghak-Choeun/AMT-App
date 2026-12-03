import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';

import { ErrorBanner, PrimaryButton, RequestCard, RequestHeader, RequestScreen, StatusBadge, requestColors } from '@/components/requests/RequestUI';
import type { ScholarshipRegistration } from '@/features/requests/requestTypes';
import { getTranslations } from '@/i18n';
import { ApiRequestError } from '@/services/apiClient';
import { listScholarshipRegistrations } from '@/services/scholarshipService';
import { useAppStore } from '@/store/useAppStore';

const PAGE_SIZE = 20;
const statusKeys = { pending: 'requestStatusPending', approved: 'requestStatusApproved', rejected: 'requestStatusRejected', cancelled: 'requestStatusCancelled' } as const;
const typeKeys = { need_based: 'scholarshipNeedBased', merit: 'scholarshipMerit' } as const;

function dateLabel(value: string, locale: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).toLocaleDateString(locale === 'kh' ? 'km-KH' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : value;
}

export default function ScholarshipRegistrationList() {
  const token = useAppStore((state) => state.token);
  const setToken = useAppStore((state) => state.setToken);
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const t = getTranslations(locale);
  const [items, setItems] = useState<ScholarshipRegistration[]>([]);
  const skipRef = useRef(0);
  const loadingRef = useRef(false);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (reset = false) => {
    if (!token || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError('');
    const offset = reset ? 0 : skipRef.current;
    try {
      const page = await listScholarshipRegistrations(token, { skip: offset, limit: PAGE_SIZE });
      setItems((current) => reset ? page : [...current, ...page]);
      skipRef.current = offset + page.length;
      setHasMore(page.length === PAGE_SIZE);
    } catch (e) {
      if (e instanceof ApiRequestError && e.status === 401) { setToken(null); router.replace('/(auth)/sign-in'); }
      else setError(e instanceof Error ? e.message : t.requestLoadFailed);
    } finally { setLoading(false); loadingRef.current = false; setRefreshing(false); }
  }, [setToken, t.requestLoadFailed, token]);

  useFocusEffect(useCallback(() => { void load(true); }, [load]));
  const refresh = () => { if (!loadingRef.current) { setRefreshing(true); void load(true); } };

  return (
    <RequestScreen>
      <RequestHeader title={t.myScholarshipRegistrations} backLabel={t.back} onBack={() => router.back()} />
      <View style={{ flex: 1 }}>
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={requestColors.blue} />}
          onEndReached={() => { if (hasMore && !loading && !error) void load(); }}
          onEndReachedThreshold={0.35}
          contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 18, flexGrow: 1 }}
          ListHeaderComponent={error ? <ErrorBanner message={error} retryLabel={t.retry} onRetry={() => void load(true)} /> : undefined}
          ListEmptyComponent={loading ? <ActivityIndicator style={{ marginTop: 42 }} color={requestColors.blue} /> : (
            <View style={{ alignItems: 'center', paddingVertical: 42 }}>
              <MaterialCommunityIcons name="school-outline" size={38} color="#A9B5C8" />
              <Text style={{ marginTop: 10, color: darkMode ? '#9CA3AF' : '#65748A', fontFamily: 'JakartaSans', fontSize: 16 }}>{t.noScholarshipRegistrations}</Text>
            </View>
          )}
          renderItem={({ item }) => (
            <RequestCard style={{ padding: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ flex: 1, color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 16, marginRight: 8 }}>{t[typeKeys[item.scholarship_type]]}</Text>
                <StatusBadge status={item.status} label={t[statusKeys[item.status]]} />
              </View>
              <Text style={{ color: darkMode ? '#9CA3AF' : '#65748A', fontFamily: 'JakartaSans', fontSize: 16, marginTop: 6 }}>{t.academicYear}: {item.academic_year} · {t.submittedOn} {dateLabel(item.created_at.slice(0, 10), locale)}</Text>
              <View style={{ flexDirection: 'row', marginTop: 7 }}>
                <View style={{ flex: 1 }}><Text style={{ color: darkMode ? '#9CA3AF' : '#8793A4', fontFamily: 'JakartaSans', fontSize: 16 }}>{t.fullName}</Text><Text style={{ color: darkMode ? '#F9FAFB' : '#39485E', fontFamily: 'JakartaSans-SemiBold', fontSize: 16 }}>{item.full_name}</Text></View>
                {item.scholarship_type === 'merit' ? <View style={{ flex: 1 }}><Text style={{ color: darkMode ? '#9CA3AF' : '#8793A4', fontFamily: 'JakartaSans', fontSize: 16 }}>{t.academicAverage}</Text><Text style={{ color: darkMode ? '#F9FAFB' : '#39485E', fontFamily: 'JakartaSans-SemiBold', fontSize: 16 }}>{item.academic_average ?? '—'}</Text></View> : null}
              </View>
              <Text numberOfLines={2} style={{ color: darkMode ? '#D1D5DB' : '#617087', fontFamily: 'JakartaSans', fontSize: 16, lineHeight: 14, marginTop: 7 }}>{item.status === 'pending' ? t.scholarshipPendingNote : `${t.reviewNote}: ${item.review_comment ?? t.noReviewComment}`}</Text>
            </RequestCard>
          )}
          ListFooterComponent={loading && items.length > 0 ? <ActivityIndicator style={{ marginVertical: 12 }} color={requestColors.blue} /> : hasMore && items.length > 0 ? <Text style={{ textAlign: 'center', color: '#8C96A6', fontFamily: 'JakartaSans', fontSize: 16, paddingVertical: 8 }}>{t.scrollForMore}</Text> : undefined}
        />
        <View style={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 8 }}>
          <PrimaryButton label={`＋  ${t.newScholarshipRegistration}`} onPress={() => router.push('/(tabs)/services/scholarship-form')} />
        </View>
      </View>
    </RequestScreen>
  );
}

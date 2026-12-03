import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import { ErrorBanner, PrimaryButton, RequestCard, RequestHeader, RequestScreen, SecondaryButton, StatusBadge, requestColors } from '@/components/requests/RequestUI';
import { EDITABLE_STATUSES } from '@/features/requests/requestConfig';
import type { LeaveRequest } from '@/features/requests/requestTypes';
import { getTranslations } from '@/i18n';
import { ApiRequestError } from '@/services/apiClient';
import { cancelLeaveRequest, getLeaveRequest } from '@/services/leaveService';
import { useAppStore } from '@/store/useAppStore';

const statusKeys = { pending: 'requestStatusPending', approved: 'requestStatusApproved', rejected: 'requestStatusRejected', cancelled: 'requestStatusCancelled' } as const;
const leaveKeys = { sick: 'leaveTypeSick', personal: 'leaveTypePersonal', family_emergency: 'leaveTypeFamilyEmergency', other: 'leaveTypeOther' } as const;

function parseRequest(value?: string | string[]): LeaveRequest | null {
  if (!value || Array.isArray(value)) return null;
  try { return JSON.parse(value) as LeaveRequest; } catch { return null; }
}

function dateLabel(value: string, locale: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).toLocaleDateString(locale === 'kh' ? 'km-KH' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : value;
}

export default function LeaveRequestDetail() {
  const params = useLocalSearchParams<{ request?: string | string[] }>();
  const initial = useMemo(() => parseRequest(params.request), [params.request]);
  const token = useAppStore((state) => state.token);
  const setToken = useAppStore((state) => state.setToken);
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const t = getTranslations(locale);
  const [item, setItem] = useState<LeaveRequest | null>(initial);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    if (!token || !initial || !/^[a-f0-9]{24}$/.test(initial.id)) return;
    setLoading(true);
    setBanner('');
    try { setItem(await getLeaveRequest(token, initial.id)); }
    catch (e) {
      if (e instanceof ApiRequestError && e.status === 401) { setToken(null); router.replace('/(auth)/sign-in'); }
      else setBanner(e instanceof Error ? e.message : t.requestLoadFailed);
    } finally { setLoading(false); }
  }, [initial, setToken, t.requestLoadFailed, token]);

  useEffect(() => {
    const task = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(task);
  }, [load]);

  async function confirmCancel() {
    if (!token || !item || cancelling) return;
    setCancelling(true);
    try {
      setItem(await cancelLeaveRequest(token, item.id));
      setCancelOpen(false);
    } catch (e) {
      if (e instanceof ApiRequestError && e.status === 401) { setToken(null); router.replace('/(auth)/sign-in'); }
      else setBanner(e instanceof Error ? e.message : t.requestCancelFailed);
      setCancelOpen(false);
    } finally { setCancelling(false); }
  }

  if (!item) return <RequestScreen><RequestHeader title={t.leaveRequestTitle} backLabel={t.back} onBack={() => router.back()} /><View style={{ flex: 1, justifyContent: 'center' }}>{loading ? <ActivityIndicator color={requestColors.blue} /> : <ErrorBanner message={banner || t.requestNotFound} retryLabel={t.retry} onRetry={() => void load()} />}</View></RequestScreen>;
  const canEdit = EDITABLE_STATUSES.includes(item.status);
  return (
    <RequestScreen>
      <RequestHeader title={t.requestDetails} backLabel={t.back} onBack={() => router.back()} />
      <View style={{ flex: 1, paddingHorizontal: 14, paddingTop: 8 }}>
        {banner ? <ErrorBanner message={banner} retryLabel={t.retry} onRetry={() => void load()} /> : null}
        <RequestCard style={{ padding: 13 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t[leaveKeys[item.leave_type]]}</Text>
            <StatusBadge status={item.status} label={t[statusKeys[item.status]]} />
          </View>
          <View style={{ flexDirection: 'row', marginTop: 15 }}>
            <Info label={t.startDate} value={dateLabel(item.start_date, locale)} />
            <Info label={t.endDate} value={dateLabel(item.end_date, locale)} />
          </View>
          <Info label={t.reason} value={item.reason} style={{ marginTop: 12 }} />
          {item.attachment_urls.length ? <View style={{ marginTop: 14 }}>
            <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 16, marginBottom: 7 }}>{t.attachments}</Text>
            {item.attachment_urls.map((url) => <View key={url} style={{ minHeight: 38, flexDirection: 'row', alignItems: 'center', backgroundColor: darkMode ? '#1F2937' : '#F1F4FA', paddingHorizontal: 8, borderRadius: 8, marginBottom: 5 }}><MaterialCommunityIcons name="paperclip" size={15} color={requestColors.blue} /><Text numberOfLines={1} style={{ marginLeft: 6, color: darkMode ? '#D1D5DB' : '#42516A', fontFamily: 'JakartaSans', fontSize: 16 }}>{decodeURIComponent(url.split('/').at(-1) ?? url)}</Text></View>)}
          </View> : null}
        </RequestCard>
        <RequestCard>
          <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 16, marginBottom: 8 }}>{t.progress}</Text>
          <ProgressRow icon="check-circle" title={t.submitted} detail={dateLabel(item.created_at.slice(0, 10), locale)} complete />
          <ProgressRow icon="clock-outline" title={item.status === 'pending' ? t.waitingForReview : t.reviewComplete} detail={item.review_comment ?? (item.status === 'pending' ? t.waitingForReviewDetail : t.noReviewComment)} complete={item.status !== 'pending'} last />
        </RequestCard>
        {canEdit ? <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <View style={{ flex: 1 }}><SecondaryButton label={t.edit} onPress={() => router.push({ pathname: '/(tabs)/services/leave-form', params: { request: JSON.stringify(item) } })} /></View>
          <View style={{ flex: 1 }}><SecondaryButton label={t.cancelRequest} destructive onPress={() => setCancelOpen(true)} /></View>
        </View> : null}
      </View>
      <Modal transparent animationType="slide" visible={cancelOpen} onRequestClose={() => setCancelOpen(false)}>
        <Pressable onPress={() => setCancelOpen(false)} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#10182866' }}>
          <Pressable style={{ backgroundColor: darkMode ? '#111827' : '#FFFFFF', paddingHorizontal: 18, paddingTop: 18, paddingBottom: 24, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
            <View style={{ alignSelf: 'center', width: 38, height: 4, borderRadius: 3, backgroundColor: '#D5DAE2', marginBottom: 16 }} />
            <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t.cancelRequestQuestion}</Text>
            <Text style={{ color: darkMode ? '#9CA3AF' : '#69778A', fontFamily: 'JakartaSans', fontSize: 16, marginTop: 7, marginBottom: 16 }}>{t.cancelRequestExplanation}</Text>
            <PrimaryButton label={t.yesCancel} onPress={() => void confirmCancel()} loading={cancelling} />
            <Pressable accessibilityRole="button" onPress={() => setCancelOpen(false)} style={{ minHeight: 44, marginTop: 8, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: darkMode ? '#1F2937' : '#EDF0F5' }}><Text style={{ color: darkMode ? '#F9FAFB' : '#516076', fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t.keepIt}</Text></Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </RequestScreen>
  );
}

function Info({ label, value, style }: { label: string; value: string; style?: object }) {
  const darkMode = useAppStore((state) => state.darkMode);
  return <View style={[{ flex: 1 }, style]}><Text style={{ color: darkMode ? '#9CA3AF' : '#8390A2', fontFamily: 'JakartaSans-SemiBold', fontSize: 16, marginBottom: 3 }}>{label}</Text><Text style={{ color: darkMode ? '#F9FAFB' : '#38485F', fontFamily: 'JakartaSans', fontSize: 16, lineHeight: 15 }}>{value}</Text></View>;
}

function ProgressRow({ icon, title, detail, complete, last }: { icon: keyof typeof MaterialCommunityIcons.glyphMap; title: string; detail: string; complete?: boolean; last?: boolean }) {
  const darkMode = useAppStore((state) => state.darkMode);
  return <View style={{ minHeight: 46, flexDirection: 'row', alignItems: 'flex-start' }}><View style={{ width: 26, alignItems: 'center' }}><MaterialCommunityIcons name={icon} size={17} color={complete ? '#315FE8' : '#C7A56A'} />{!last ? <View style={{ width: 1, height: 25, backgroundColor: darkMode ? '#374151' : '#DDE4EE' }} /> : null}</View><View style={{ paddingLeft: 5, paddingTop: 1 }}><Text style={{ color: darkMode ? '#F9FAFB' : '#34445C', fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{title}</Text><Text style={{ color: darkMode ? '#9CA3AF' : '#8190A4', fontFamily: 'JakartaSans', fontSize: 16, marginTop: 2 }}>{detail}</Text></View></View>;
}
